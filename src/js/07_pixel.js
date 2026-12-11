'use strict';
// ===== 絵をドット絵に変える =====
// SVG の絵を大きめに描いてから、色の数をへらし、ブロックごとにいちばん多い色をえらんで小さくする。
// 色のさかいめに内側の線、外側に1ドットのふちどりをつける。
// 呼吸・まばたきは2〜3コマのパラパラまんがで動かす。
// 作ったドット絵はこの端末に保存しておき、次からはすぐに出す。
const Pixel = (() => {
  const VER = 'eqpx4_';
  const mem = new Map();
  const jobs = new Map();
  let running = false;
  let canStore = true;

  function loadSvg(svg, W, H) {
    const s = svg.replace('<svg ', `<svg width="${W}" height="${H}" `);
    return new Promise((res, rej) => {
      const img = new Image();
      const url = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
      img.onload = () => { URL.revokeObjectURL(url); res(img); };
      img.onerror = e => { URL.revokeObjectURL(url); rej(e); };
      img.src = url;
    });
  }

  // 色をへらす（メディアンカット）
  function palette(px, n) {
    let boxes = [px];
    while (boxes.length < n) {
      let bi = -1, best = -1, ch = 0;
      boxes.forEach((b, i) => {
        if (b.length < 2) return;
        for (let c = 0; c < 3; c++) {
          let lo = 255, hi = 0;
          for (const p of b) { if (p[c] < lo) lo = p[c]; if (p[c] > hi) hi = p[c]; }
          const r = (hi - lo) * Math.sqrt(b.length);
          if (r > best) { best = r; bi = i; ch = c; }
        }
      });
      if (bi < 0) break;
      const b = boxes[bi].sort((a, c) => a[ch] - c[ch]);
      const mid = b.length >> 1;
      boxes.splice(bi, 1, b.slice(0, mid), b.slice(mid));
    }
    return boxes.filter(b => b.length).map(b => {
      let r = 0, g = 0, bl = 0;
      for (const p of b) { r += p[0]; g += p[1]; bl += p[2]; }
      return [Math.round(r / b.length), Math.round(g / b.length), Math.round(bl / b.length)];
    });
  }

  const lum = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];

  async function render(svg, outW, outH, opt = {}) {
    const ss = opt.ss || 4, W = outW * ss, H = outH * ss;
    const img = await loadSvg(svg, W, H);
    const big = document.createElement('canvas');
    big.width = W; big.height = H;
    const bx = big.getContext('2d');
    bx.drawImage(img, 0, 0, W, H);
    const d = bx.getImageData(0, 0, W, H).data;
    const aMin = opt.alpha || 140;
    // 1. パレット
    const sample = [];
    const stride = Math.max(3, Math.floor(W * H / 40000));
    for (let i = 0; i < d.length; i += 4 * stride) if (d[i + 3] >= aMin) sample.push([d[i], d[i + 1], d[i + 2]]);
    if (!sample.length) sample.push([0, 0, 0]);
    const pal = palette(sample, opt.colors || 24);
    const memo = new Map();
    const nearest = (r, g, b) => {
      const k = (r >> 2) << 12 | (g >> 2) << 6 | (b >> 2);
      let v = memo.get(k);
      if (v !== undefined) return v;
      let bi = 0, bd = 1e9;
      for (let i = 0; i < pal.length; i++) {
        const p = pal[i], dr = p[0] - r, dg = p[1] - g, db = p[2] - b;
        const dd = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
        if (dd < bd) { bd = dd; bi = i; }
      }
      memo.set(k, bi);
      return bi;
    };
    const palW = pal.map(c => { const l = lum(c); return 1 + (l < 70 ? 1.6 : 0) + (l > 238 ? 0.9 : 0); });
    // 2. ブロックごとにいちばん多い色
    const idx = new Int16Array(outW * outH).fill(-1);
    const hist = new Float32Array(pal.length);
    const need = ss * ss * (opt.fill || 0.42);
    for (let y = 0; y < outH; y++) {
      for (let x = 0; x < outW; x++) {
        hist.fill(0);
        let op = 0;
        for (let yy = 0; yy < ss; yy++) {
          for (let xx = 0; xx < ss; xx++) {
            const i = ((y * ss + yy) * W + (x * ss + xx)) * 4;
            if (d[i + 3] < aMin) continue;
            op++;
            const k = nearest(d[i], d[i + 1], d[i + 2]);
            hist[k] += palW[k];
          }
        }
        if (op < need) continue;
        let bk = 0, bv = -1;
        for (let k = 0; k < pal.length; k++) if (hist[k] > bv) { bv = hist[k]; bk = k; }
        idx[y * outW + x] = bk;
      }
    }
    // 3. 内側の線：明るさが大きくちがう色のさかいめでは、暗いほうをもう一段暗くする
    if (opt.inner !== false) {
      const Lm = pal.map(lum);
      const src = idx.slice();
      const darkIdx = new Map();
      for (let y = 0; y < outH; y++) {
        for (let x = 0; x < outW; x++) {
          const k = src[y * outW + x];
          if (k < 0 || Lm[k] <= 40) continue;
          let edge = false;
          for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= outW || ny >= outH) continue;
            const n = src[ny * outW + nx];
            if (n < 0 || n === k) continue;
            if (Lm[n] - Lm[k] > (opt.edge || 85)) { edge = true; break; }
          }
          if (!edge) continue;
          if (!darkIdx.has(k)) { const c = pal[k]; darkIdx.set(k, pal.length); pal.push([Math.round(c[0] * 0.55), Math.round(c[1] * 0.5), Math.round(c[2] * 0.6)]); }
          idx[y * outW + x] = darkIdx.get(k);
        }
      }
    }
    // 4. 外側のふちどり
    const out = document.createElement('canvas');
    out.width = outW; out.height = outH;
    const ox = out.getContext('2d');
    const od = ox.createImageData(outW, outH);
    const at = (x, y) => (x < 0 || y < 0 || x >= outW || y >= outH) ? -1 : idx[y * outW + x];
    for (let y = 0; y < outH; y++) {
      for (let x = 0; x < outW; x++) {
        const o = (y * outW + x) * 4;
        const k = at(x, y);
        if (k >= 0) {
          const c = pal[k];
          od.data[o] = c[0]; od.data[o + 1] = c[1]; od.data[o + 2] = c[2]; od.data[o + 3] = 255;
        } else if (opt.outline !== false) {
          const nb = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].filter(v => v >= 0);
          if (nb.length) {
            const c = pal[nb[0]];
            od.data[o] = Math.round(c[0] * 0.28 + 18); od.data[o + 1] = Math.round(c[1] * 0.22 + 10); od.data[o + 2] = Math.round(c[2] * 0.28 + 24); od.data[o + 3] = 255;
          }
        }
      }
    }
    ox.putImageData(od, 0, 0);
    return out;
  }

  // 呼吸・まばたきのコマ
  function frames(svg) {
    const breath = svg.replace(/<g class="breathe">/g, '<g class="breathe" transform="translate(0,-3)">')
      .replace(/<g class="pet-float">/g, '<g class="pet-float" transform="translate(0,-5)">')
      .replace(/<g class="mon-body">/g, '<g class="mon-body" transform="translate(100,192) scale(1.03,0.96) translate(-100,-192)">')
      .replace(/<g class="spkA">/g, '<g class="spkA" display="none">').replace(/<g class="spkB" display="none">/g, '<g class="spkB">');
    const blink = svg.replace(/<g class="eyes">/g, '<g class="eyes" style="transform-box:fill-box;transform-origin:center;transform:scaleY(0.12)">');
    return /class="eyes"/.test(svg) ? [svg, breath, blink] : [svg, breath];
  }

  // ゲームのセーブがこまらないよう、ドット絵の保存は 2.5MB までにする
  const BUDGET = 2.5 * 1024 * 1024;
  let used = -1;
  // 前の版で作ったドット絵は消す（容量をあけるため）
  try {
    if (typeof localStorage !== 'undefined') {
      const old = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && /^eqpx\d+_/.test(k) && !k.startsWith(VER)) old.push(k); }
      old.forEach(k => localStorage.removeItem(k));
    }
  } catch (e) { /* */ }
  function usedBytes() {
    if (used >= 0) return used;
    used = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(VER)) used += (localStorage.getItem(k) || '').length;
      }
    } catch (e) { /* */ }
    return used;
  }
  function store(key, urls) {
    if (!canStore) return;
    const v = JSON.stringify(urls);
    if (usedBytes() + v.length > BUDGET) return;
    try { localStorage.setItem(VER + key, v); used += v.length; } catch (e) { canStore = false; }
  }
  function restore(key) {
    try { const v = localStorage.getItem(VER + key); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }

  function images(urls, w, h) {
    return urls.map((u, i) => `<image class="f${i}" href="${u}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/>`).join('');
  }

  // 画面に出すための SVG（できていなければ空っぽで返し、できしだい中身を入れる）
  function svgTag(src, w, h, opt = {}) {
    const anim = opt.still ? 'still' : 'anim';
    const key = U.hash(src) + '_' + w + 'x' + h + '_' + anim + (opt.colors || '');
    let urls = mem.get(key);
    if (!urls) { urls = restore(key); if (urls) mem.set(key, urls); }
    if (!urls && !jobs.has(key)) jobs.set(key, { src, w, h, opt, still: !!opt.still });
    const cls = `pxs ${opt.cls || ''} ${opt.still ? '' : 'anim'}`;
    const tag = `<svg class="${cls}" viewBox="0 0 ${w} ${h}" data-pxk="${key}" preserveAspectRatio="${opt.par || 'xMidYMax meet'}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${urls ? images(urls, w, h) : ''}</svg>`;
    if (!urls) kick();
    return tag;
  }

  function fill(key) {
    const urls = mem.get(key);
    if (!urls) return;
    document.querySelectorAll(`svg[data-pxk="${key}"]`).forEach(el => {
      if (!el.childElementCount) {
        const w = el.viewBox.baseVal.width, h = el.viewBox.baseVal.height;
        el.innerHTML = images(urls, w, h);
      }
    });
  }

  async function kick() {
    if (running) return;
    running = true;
    await new Promise(r => setTimeout(r, 0));
    while (jobs.size) {
      // 画面に出ているものを先に作る
      let pickKey = null;
      for (const k of jobs.keys()) { if (document.querySelector(`svg[data-pxk="${k}"]`)) { pickKey = k; break; } }
      if (!pickKey) pickKey = jobs.keys().next().value;
      const j = jobs.get(pickKey);
      jobs.delete(pickKey);
      try {
        const fr = j.still ? [j.src] : frames(j.src);
        const urls = [];
        for (const f of fr) urls.push((await render(f, j.w, j.h, j.opt)).toDataURL());
        mem.set(pickKey, urls);
        store(pickKey, urls);
        fill(pickKey);
      } catch (e) { console.warn('pixel render failed', e); }
      await new Promise(r => setTimeout(r, 0));
    }
    running = false;
  }

  // 新しく画面に出た空っぽの絵をうめる（キャッシュにあるもの）
  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
    const mo = new MutationObserver(() => {
      document.querySelectorAll('svg[data-pxk]:empty').forEach(el => { const k = el.dataset.pxk; if (mem.has(k)) fill(k); });
    });
    const start = () => mo.observe(document.body, { childList: true, subtree: true });
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  }

  // あとで使いそうな絵を先に作っておく
  function prewarm(list) {
    for (const f of list) { try { f(); } catch (e) { /* */ } }
  }

  return { render, svgTag, prewarm };
})();

// ===== ゲームの絵をドット絵にする =====
// もとのベクターの絵は Art.charSvg / Art.monsterSvg / Art.petSvg / Art.equipSvg / Art.itemSvg で使える。
(function () {
  if (typeof document === 'undefined') return;
  const SIZE = { char: [96, 130], mon: [80, 80], pet: [54, 59], equip: [36, 36], item: [26, 26] };
  Art.charSvg = Art.char;
  Art.monsterSvg = Art.monster;
  Art.petSvg = Art.pet;
  Art.equipSvg = Art.equip;
  Art.itemSvg = Art.item;
  Art.char = (look, opt = {}) => Pixel.svgTag(Art.charSvg(look, { still: true, pixel: true }), ...SIZE.char, { cls: 'chr ' + (opt.cls || '') + (opt.aura ? ' aura-' + opt.aura : ''), still: opt.still, colors: 32 });
  Art.monster = (look, opt = {}) => Pixel.svgTag(Art.monsterSvg(look), ...SIZE.mon, { cls: 'mon ' + (opt.cls || ''), still: opt.still, colors: 22 });
  Art.pet = (look, opt = {}) => Pixel.svgTag(Art.petSvg(look), ...SIZE.pet, { cls: 'pet ' + (opt.cls || ''), still: opt.still, colors: 16 });
  Art.equip = (eq, opt = {}) => Pixel.svgTag(Art.equipSvg(eq, opt), ...SIZE.equip, { cls: 'icon ' + (opt.cls || ''), still: true, colors: 12 });
  Art.item = (icon, color) => Pixel.svgTag(Art.itemSvg(icon, color), ...SIZE.item, { cls: 'icon', still: true, colors: 10 });
  // 背景：止まっている部分はドット絵に、雪・火の粉・星のまたたきは四角いドットにして動かす
  Art.sceneSvg = Art.scene;
  const FX = /<circle class="(snowfall|ember|twinkle)" style="[^"]*"[^>]*\/>/g;
  Art.scene = biome => {
    const src = Art.sceneSvg(biome);
    const fx = (src.match(FX) || []).map(c => c.replace(/<circle /, '<rect ').replace(/cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/, (m, x, y, r) => {
      const s = Math.max(4, Math.round(r * 2 / 4) * 4);
      return `x="${Math.round((x - s / 2) / 4) * 4}" y="${Math.round((y - s / 2) / 4) * 4}" width="${s}" height="${s}"`;
    })).join('');
    const base = src.replace(FX, '');
    return Pixel.svgTag(base, 300, 150, { cls: 'scene', still: true, colors: 40, outline: false, inner: false, par: 'xMidYMid slice', alpha: 1, fill: 0.01 }) +
      (fx ? `<svg class="scene fx" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${fx}</svg>` : '');
  };
})();
