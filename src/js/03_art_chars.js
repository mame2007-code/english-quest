'use strict';
// ===== 絵：キャラクター（SVGをプログラムで組み立てる） =====
// look の項目（なくてもよいものは省略できる）
//   body: human / robot / cat / beast（どうぶつ。species: dog / shiba / bear / panda / koala / rabbit / fox / wolf / lion / tiger / penguin / owl / hamster / frog / sheep / tanuki / dragon / unicorn / cat）
//   どうぶつの色：fur(毛) fur2(おなか・口もと) mark(もよう) maneColors(たてがみの色の配列)  服：outfitType = collar / vest / armor / robe
//   tier: R / SR / SSR（10_data_game.js が入れる。SR は金、SSR は虹の飾りがつく）
//   skin, hair, hair2(毛先の色), eye, outfit, outfit2(2つ目の服の色), accent(ふちどり・小物), legs, boots, cape, capeIn(マントの内側)
//   hairStyle: short / spiky / messy / long / wavy / bob / twin / pony / bun / braid / hood / none     ahoge: true（頭のてっぺんのはね毛）
//   eyes: round / sharp / sleepy / happy / cat / star      mouth: smile / open / smirk / cat / fang / o
//   outfitType: tunic / armor / robe / dress / ninja / kimono / jacket / coat / idol / apron / pirate / miko / gi
//   ears: cat / fox / wolf / tiger / bunny / squirrel     horns: dragon / small
//   hat: wizard / crown / tiara / headband / halo / flower / helmet / cap / ribbon / leaf / star / strawhat / pirate / goggles / beret / none
//   face: glasses / mask / patch      wings: fairy / angel / dragon / bat      tail: cat / fox / wolf / tiger / dragon
//   prop: sword / katana / staff / wand / bow / book / hammer / spear / pen / bread / rod / bat / flask / harp / mic / axe / fan / wrench / broom / scepter / flamesword / darksword / gauntlet / none
//   shield: true（左手に盾）  bag: true（ななめがけのかばん）  scarf: 色
const Art = {};

Art.shade = function (hex, amt) {
  let c = String(hex).replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const n = parseInt(c, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((f - r) * p + r); g = Math.round((f - g) * p + g); b = Math.round((f - b) * p + b);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
};

(function () {
  const S = Art.shade;
  const r1 = n => Math.round(n * 10) / 10;
  const LASH = '#2a1c26';
  let UID = 0;

  // ---------- 小さな道具 ----------
  function lin(id, c1, c2, opt = {}) {
    return `<linearGradient id="${id}" x1="${opt.x1 || 0}" y1="${opt.y1 || 0}" x2="${opt.x2 != null ? opt.x2 : 0}" y2="${opt.y2 != null ? opt.y2 : 1}">
      <stop offset="0" stop-color="${c1}"/>${opt.mid ? `<stop offset="0.5" stop-color="${opt.mid}"/>` : ''}<stop offset="1" stop-color="${c2}"/></linearGradient>`;
  }
  // セル画ふうの影：左上が明るく、右下に影がくっきり入る（ドット絵にしても立体に見える）
  function cel(id, base, opt = {}) {
    const hi = S(base, opt.hi != null ? opt.hi : 0.24), mid = S(base, 0.03), sh = S(base, opt.sh != null ? opt.sh : -0.22), dp = S(base, (opt.sh != null ? opt.sh : -0.22) - 0.1);
    const a = opt.a != null ? opt.a : 0.16, b = opt.b != null ? opt.b : 0.64;
    return `<linearGradient id="${id}" x1="0" y1="0" x2="${opt.x2 != null ? opt.x2 : 1}" y2="${opt.y2 != null ? opt.y2 : 0.5}">
      <stop offset="0" stop-color="${hi}"/><stop offset="${a}" stop-color="${hi}"/><stop offset="${a}" stop-color="${mid}"/><stop offset="${b}" stop-color="${mid}"/><stop offset="${b}" stop-color="${sh}"/><stop offset="1" stop-color="${dp}"/></linearGradient>`;
  }
  const mir = s => `<g transform="translate(200 0) scale(-1 1)">${s}</g>`;
  let PX = false; // ドット絵用に描くとき true（細い線を消し、目や口を太くする）
  const P = (d, fill, stroke, w, extra) => `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${PX ? Math.max(w || 2, 2.6) : (w || 2)}" stroke-linejoin="round" stroke-linecap="round"` : ''}${extra ? ' ' + extra : ''}/>`;
  const line = (d, c, w, extra) => {
    if (PX && (w || 2) < 1.6) return '';
    if (PX && extra) extra = extra.replace(/stroke-dasharray="[^"]*"/, '');
    return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w || 2}" stroke-linecap="round" stroke-linejoin="round"${extra ? ' ' + extra : ''}/>`;
  };

  // 曲がった毛束（根元 x1,y1 → 毛先 x2,y2、太さ w、曲がり bend）
  function lock(x1, y1, x2, y2, w, bend) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    const lx = x1 + nx * w / 2, ly = y1 + ny * w / 2, rx = x1 - nx * w / 2, ry = y1 - ny * w / 2;
    const mx = (x1 + x2) / 2 + nx * bend, my = (y1 + y2) / 2 + ny * bend;
    return `M${r1(lx)},${r1(ly)} Q${r1(mx + nx * w * 0.5)},${r1(my + ny * w * 0.5)} ${r1(x2)},${r1(y2)} Q${r1(mx - nx * w * 0.5)},${r1(my - ny * w * 0.5)} ${r1(rx)},${r1(ry)} Z`;
  }

  // ---------- 髪 ----------
  const FRINGE = {
    normal: [[64, 46, 56, 90, 24, -5], [81, 38, 75, 86, 24, -3], [100, 36, 99, 88, 24, 0], [119, 38, 125, 86, 24, 3], [136, 46, 144, 90, 24, 5]],
    spiky: [[62, 48, 50, 88, 22, -7], [80, 40, 70, 84, 22, -4], [100, 38, 100, 86, 22, 0], [120, 40, 130, 84, 22, 4], [138, 48, 150, 88, 22, 7]],
    swept: [[64, 44, 50, 86, 26, -2], [84, 36, 64, 88, 28, -5], [104, 34, 84, 90, 28, -5], [124, 38, 108, 88, 26, -4], [140, 48, 136, 90, 22, 2]],
    parted: [[96, 34, 60, 92, 34, -9], [104, 34, 140, 92, 34, 9], [100, 38, 100, 70, 14, 0]],
  };
  const SIDE = {
    short: [[52, 68, 48, 124, 20, -4]],
    long: [[52, 68, 44, 176, 22, -7]],
    bob: [[52, 66, 52, 142, 24, -3]],
  };
  const BACK = {
    short: [[60, 90, 54, 142, 32, -4], [140, 90, 146, 142, 32, 4]],
    long: [[60, 70, 44, 208, 36, -8], [80, 64, 70, 216, 36, -4], [100, 62, 100, 220, 38, 0], [120, 64, 130, 216, 36, 4], [140, 70, 156, 208, 36, 8]],
    wavy: [[60, 70, 40, 212, 40, -16], [80, 64, 66, 220, 38, 10], [100, 62, 100, 224, 40, -10], [120, 64, 134, 220, 38, -10], [140, 70, 160, 212, 40, 16]],
    bob: [[58, 70, 50, 156, 34, -6], [80, 64, 74, 160, 34, -2], [100, 62, 100, 162, 36, 0], [120, 64, 126, 160, 34, 2], [142, 70, 150, 156, 34, 6]],
  };
  const STYLE = {
    short: { front: 'normal', side: 'short', back: 'short' },
    spiky: { front: 'spiky', side: 'short', back: 'short', top: true },
    messy: { front: 'swept', side: 'short', back: 'short' },
    long: { front: 'normal', side: 'long', back: 'long' },
    wavy: { front: 'parted', side: 'long', back: 'wavy' },
    bob: { front: 'hime', side: 'bob', back: 'bob' },
    twin: { front: 'normal', side: 'short', back: 'short', twin: true },
    pony: { front: 'swept', side: 'short', back: 'short', pony: true },
    bun: { front: 'normal', side: 'short', back: 'short', bun: true },
    braid: { front: 'parted', side: 'short', back: 'short', braid: true },
  };

  function hairBack(L, g) {
    const st = STYLE[L.hairStyle];
    if (!st) return '';
    const H = g.u('hair'), O = S(L.hair, -0.5);
    let s = '';
    for (const a of BACK[st.back] || []) s += P(lock(...a), H, O, 1.8);
    if (st.twin) {
      s += P(lock(46, 58, 18, 198, 38, -20), H, O, 1.8) + P(lock(154, 58, 182, 198, 38, 20), H, O, 1.8);
      s += P(lock(40, 90, 24, 170, 18, -8), g.u('hair2'), O, 1.4) + P(lock(160, 90, 176, 170, 18, 8), g.u('hair2'), O, 1.4);
    }
    if (st.pony) {
      s += P(lock(128, 36, 176, 170, 36, 28), H, O, 1.8) + P(lock(132, 46, 162, 150, 16, 14), g.u('hair2'), O, 1.2);
    }
    if (st.braid) {
      for (let i = 0; i < 6; i++) {
        const y = 118 + i * 14, x = 142 + i * 1.2;
        s += `<ellipse cx="${r1(x)}" cy="${y}" rx="${9 - i * 0.5}" ry="9" fill="${H}" stroke="${O}" stroke-width="1.6"/>`;
        s += line(`M${r1(x - 6)},${y - 3} Q${r1(x)},${y + 2} ${r1(x + 6)},${y - 3}`, S(L.hair, -0.3), 1.2);
      }
      s += P('M136,198 l6,14 6,-14 z', H, O, 1.4);
    }
    return s;
  }

  function hairFront(L, g) {
    if (L.hairStyle === 'none') return '';
    if (L.hairStyle === 'hood') return hood(L, g);
    const st = STYLE[L.hairStyle] || STYLE.short;
    const H = g.u('hair'), O = S(L.hair, -0.5), hl = S(L.hair, 0.55);
    let s = '';
    // 頭のてっぺん（ベース）
    s += P('M46,104 C40,50 68,20 100,20 C132,20 160,50 154,104 C146,80 128,62 100,60 C72,62 54,80 46,104 Z', H, O, 2);
    if (st.top) {
      for (const a of [[78, 40, 58, 0, 24, -6], [100, 36, 100, -12, 26, 0], [122, 40, 144, 0, 24, 6], [64, 54, 30, 30, 22, -4], [136, 54, 170, 30, 22, 4]]) s += P(lock(...a), H, O, 1.8);
      s += P('M46,104 C40,50 68,24 100,24 C132,24 160,50 154,104 C146,80 128,62 100,60 C72,62 54,80 46,104 Z', H, 'none');
    }
    if (st.bun) {
      for (const x of [58, 142]) {
        s += `<circle cx="${x}" cy="36" r="17" fill="${H}" stroke="${O}" stroke-width="2"/>`;
        s += line(`M${x - 10},30 Q${x},24 ${x + 10},32 M${x - 8},42 Q${x + 2},38 ${x + 10},44`, S(L.hair, -0.3), 1.3);
      }
      s += P('M46,104 C40,50 68,20 100,20 C132,20 160,50 154,104 C146,80 128,62 100,60 C72,62 54,80 46,104 Z', H, O, 2);
    }
    // 横の毛
    for (const a of SIDE[st.side] || []) {
      s += P(lock(...a), H, O, 1.8);
      s += mir(P(lock(...a), H, O, 1.8));
    }
    // 前髪
    if (st.front === 'hime') {
      s += P('M46,100 C44,54 70,30 100,30 C130,30 156,54 154,100 L148,100 L146,82 L132,84 L118,80 L100,84 L82,80 L68,84 L54,82 L52,100 Z', H, O, 2);
    } else {
      for (const a of FRINGE[st.front]) s += P(lock(...a), H, O, 1.8);
    }
    // つやの輪・毛の流れ
    s += line('M62,50 Q100,30 138,50', hl, 4.5, 'opacity="0.55" stroke-dasharray="12 6"');
    s += line('M84,40 Q80,58 78,70 M116,40 Q120,58 122,70', S(L.hair, -0.25), 1.2, 'opacity="0.7"');
    if (L.ahoge) s += line('M100,22 C96,6 112,2 112,12 C112,18 104,16 106,10', H, 4) + line('M100,22 C96,6 112,2 112,12 C112,18 104,16 106,10', O, 1.2, 'opacity="0.8"');
    // 髪どめ
    if (st.twin) s += `<circle cx="44" cy="62" r="6" fill="${L.accent}" stroke="${S(L.accent, -0.4)}" stroke-width="1.5"/><circle cx="156" cy="62" r="6" fill="${L.accent}" stroke="${S(L.accent, -0.4)}" stroke-width="1.5"/>`;
    if (st.pony) s += `<circle cx="130" cy="40" r="6" fill="${L.accent}" stroke="${S(L.accent, -0.4)}" stroke-width="1.5"/>`;
    return s;
  }

  function hood(L, g) {
    const C = g.u('out'), O = S(L.outfit, -0.5);
    let s = P('M40,108 C34,44 70,14 100,14 C130,14 166,44 160,108 C150,78 128,62 100,62 C72,62 50,78 40,108 Z', C, O, 2.2);
    s += line('M44,100 C54,72 76,58 100,58 C124,58 146,72 156,100', L.accent, 4);
    for (const a of [[78, 58, 72, 86, 20, -3], [100, 58, 100, 88, 22, 0], [122, 58, 128, 86, 20, 3]]) s += P(lock(...a), g.u('hair'), S(L.hair, -0.5), 1.6);
    return s;
  }
  function hoodBack(L, g) {
    if (L.hairStyle !== 'hood') return '';
    return P('M36,112 C30,40 70,10 100,10 C130,10 170,40 164,112 L160,150 L40,150 Z', S(L.outfit, -0.15), S(L.outfit, -0.5), 2);
  }

  // ---------- 動物の耳・角 ----------
  function ears(L, g) {
    const t = L.ears;
    if (!t) return '';
    const H = g.u('hair'), O = S(L.hair, -0.5), inner = L.earIn || '#ffc2d4';
    let one = '';
    switch (t) {
      case 'cat': one = P('M54,58 L56,18 L86,40 Z', H, O, 2) + P('M60,50 L61,28 L78,41 Z', inner); break;
      case 'fox': one = P('M50,62 L48,8 L88,40 Z', H, O, 2) + P('M56,52 L55,22 L78,41 Z', inner) + P('M48,8 L52,24 L58,16 Z', '#fff'); break;
      case 'wolf': one = P('M52,62 L50,14 L64,24 L86,42 Z', H, O, 2) + P('M58,52 L57,26 L76,42 Z', S(L.hair, 0.35)); break;
      case 'tiger': one = P('M54,52 C48,30 58,20 76,30 C82,34 84,40 84,44 Z', H, O, 2) + P('M60,46 C58,34 64,30 74,35 Z', '#fff') + line('M56,42 l6,-2', LASH, 2); break;
      case 'bunny': one = `<ellipse cx="76" cy="-4" rx="12" ry="38" fill="${H}" stroke="${O}" stroke-width="2" transform="rotate(-12 76 -4)"/><ellipse cx="76" cy="-2" rx="6" ry="28" fill="${inner}" transform="rotate(-12 76 -2)"/>`; break;
      case 'squirrel': one = P('M58,54 C50,30 60,18 74,26 C80,30 84,38 84,44 Z', H, O, 2) + P('M64,46 C60,34 66,28 74,32 Z', inner) + P('M66,24 l-2,-10 6,6 z', H, O, 1.4); break;
      case 'bear': one = `<circle cx="60" cy="36" r="15" fill="${H}" stroke="${O}" stroke-width="2"/><circle cx="60" cy="37" r="8" fill="${inner}"/>`; break;
      case 'elf': one = P('M52,90 L14,70 C22,86 34,100 50,110 Z', L.skin, S(L.skin, -0.45), 2) + P('M48,94 L26,80 C32,90 40,98 48,104 Z', S(L.skin, -0.12)); break;
      default: one = '';
    }
    return one + mir(one);
  }
  function horns(L) {
    if (!L.horns) return '';
    const c = L.hornColor || '#f3e6c8', o = S(c, -0.5);
    const one = L.horns === 'small'
      ? P('M66,46 C60,34 62,24 68,18 C70,28 76,36 80,40 Z', c, o, 1.8)
      : P('M62,52 C46,40 44,18 56,2 C58,20 66,32 80,40 Z', c, o, 2) + line('M54,22 l6,2 M52,34 l8,1', o, 1.2);
    return one + mir(one);
  }

  // ---------- 顔 ----------
  function eyeOne(L, g) {
    const t = L.eyes || 'round', ec = L.eye || '#3b6fd8', dk = S(ec, -0.6), I = g.u('iris');
    const skin = L.skin;
    if (t === 'happy') {
      return line('M69,103 Q80,89 91,103', LASH, 3.6) + line('M69,103 l-4,-1', LASH, 2.2) + line('M72,108 Q80,111 88,108', S(skin, -0.25), 1.2);
    }
    let s = '';
    s += P('M69,100 C69,90 75,86 81,86 C87,86 91,91 91,99 C91,108 87,112 80,112 C74,112 69,108 69,100 Z', '#fff');
    const ry = t === 'sharp' ? 8.4 : 9.8;
    s += `<ellipse cx="80.5" cy="${t === 'sharp' ? 102 : 100.5}" rx="7.8" ry="${ry}" fill="url(#${I})"/>`;
    s += `<ellipse cx="80.5" cy="${t === 'sharp' ? 102 : 100.5}" rx="7.8" ry="${ry}" fill="none" stroke="${dk}" stroke-width="1.1" opacity="0.8"/>`;
    if (t === 'cat') s += `<ellipse cx="80.5" cy="101" rx="${PX ? 2.6 : 1.8}" ry="7" fill="${dk}"/>`;
    else s += `<ellipse cx="80.5" cy="101.5" rx="${PX ? 4.6 : 3.8}" ry="${PX ? 6 : 5.2}" fill="${dk}"/>`;
    // ひかり
    if (t === 'star') s += P('M77,92 l1.4,3 3.2,.4 -2.4,2.2 .7,3.2 -2.9,-1.6 -2.9,1.6 .7,-3.2 -2.4,-2.2 3.2,-.4z', '#fff');
    else s += PX ? `<rect x="74" y="92" width="6.5" height="6.5" fill="#fff"/>` : `<ellipse cx="77" cy="96" rx="3.2" ry="3.6" fill="#fff"/>`;
    if (!PX) s += `<circle cx="84.5" cy="105" r="1.6" fill="#fff" opacity="0.9"/><circle cx="84" cy="94.6" r="0.9" fill="#fff"/>`;
    else s += `<rect x="82.5" y="103" width="3.6" height="3.6" fill="#fff" opacity="0.85"/>`;
    // まぶた
    if (t === 'sleepy') s += P('M66,86 L94,86 L94,97 C88,94 74,94 67,98 Z', skin) + line('M67,98 C74,94 86,93 93,96', LASH, 3.2);
    else if (t === 'sharp') s += P('M66,86 L94,86 L94,94 C86,92 74,92 66,97 Z', skin) + line('M66,97 C74,92 85,91 93,95', LASH, 3.6) + line('M66,97 l-3,-4', LASH, 2.4);
    else s += line('M68,97 C70,88 78,85 84,86 C88,87 91,90 92,94', LASH, PX ? 4.6 : 3.4) + line('M69,95 l-4,-3', LASH, PX ? 3.4 : 2.4);
    s += line('M73,110 Q80,113.5 87,110', S(ec, -0.35), 1.2, 'opacity="0.7"');
    // まゆ
    const bc = S(L.hair || '#3a2a2a', -0.3);
    if (t === 'sharp') s += line('M67,82 L90,87', bc, 3);
    else if (t === 'sleepy') s += line('M70,86 Q80,84 89,86', bc, 2.2);
    else s += line('M70,84 Q80,80 89,83', bc, 2.4);
    return s;
  }

  function face(L, g) {
    const skin = L.skin, so = S(skin, -0.45);
    let s = '';
    if (L.eyes === 'wink') {
      const Lr = Object.assign({}, L, { eyes: 'round' }), Lh = Object.assign({}, L, { eyes: 'happy' });
      s += `<g class="eyes">${eyeOne(Lr, g)}${mir(eyeOne(Lh, g))}</g>`;
    } else s += `<g class="eyes">${eyeOne(L, g)}${mir(eyeOne(L, g))}</g>`;
    s += line('M99.4,111.5 q1.2,1.6 2.4,0.2', S(skin, -0.32), 1.4);
    const mw = PX ? 3.4 : 2.2;
    switch (L.mouth) {
      case 'open': s += P('M92.5,119 Q100,131 107.5,119 Z', '#b8423e', '#6a2a2a', 1.5) + P('M95.5,125 Q100,122.5 104.5,125 Q100,128.5 95.5,125 Z', '#ff8f8f'); break;
      case 'smirk': s += line('M94,123 Q101,125 107,118', so, mw); break;
      case 'cat': s += line('M92,120 Q96,125 100,120 Q104,125 108,120', so, mw); break;
      case 'fang': s += line('M93,121 Q100,127 107,121', so, mw) + P('M102.5,122.6 l2,4 1.6,-4.4 z', '#fff', so, 0.8); break;
      case 'o': s += `<ellipse cx="100" cy="122" rx="3.4" ry="4" fill="#b8423e" stroke="#6a2a2a" stroke-width="1.2"/>`; break;
      default: s += line('M93.5,121 Q100,126.5 106.5,121', so, mw);
    }
    const blush = `<ellipse cx="66" cy="114" rx="8.5" ry="4.6" fill="#ff8fa3" opacity="0.42"/>` + line('M61,114 l2.5,-3 M66,115 l2.5,-3 M71,114 l2.5,-3', '#ff6f8a', 1, 'opacity="0.55"');
    s += blush + mir(blush);
    if (L.face === 'glasses') s += `<g fill="rgba(200,230,255,.25)" stroke="#3a3050" stroke-width="2.6"><circle cx="80" cy="100" r="14"/><circle cx="120" cy="100" r="14"/></g>` + line('M94,99 Q100,96 106,99', '#3a3050', 2.4) + line('M74,92 l5,-2', '#fff', 2, 'opacity="0.7"');
    if (L.face === 'mask') s += P('M50,108 Q100,100 150,108 L148,128 Q100,150 52,128 Z', g.u('out'), S(L.outfit, -0.5), 2) + line('M60,116 Q100,108 140,116', S(L.outfit, 0.25), 1.5, 'opacity="0.6"');
    if (L.face === 'patch') s += P('M108,90 L132,90 L130,110 Q120,114 110,110 Z', '#1e1a24', '#000', 1.5) + line('M52,82 L108,92 M132,92 L150,98', '#1e1a24', 2.4);
    return s;
  }

  function head(L, g) {
    const skin = L.skin, so = S(skin, -0.45), sd = S(skin, -0.1);
    let s = '';
    const ear = P('M50,96 C43,93 41,104 45,110 C47,115 52,115 54,110 Z', skin, so, 1.8) + P('M48,100 C46,102 46,106 48,108', 'none', S(skin, -0.25), 1.2);
    s += ear + mir(ear);
    s += P('M50,88 C50,50 74,30 100,30 C126,30 150,50 150,88 C150,114 132,134 100,138 C68,134 50,114 50,88 Z', skin, so, 2.2);
    if (!PX) s += P('M54,86 Q100,66 146,86 L146,94 Q100,78 54,94 Z', sd, null, 0, 'opacity="0.75"');
    s += face(L, g);
    return s;
  }

  // ---------- 帽子・頭のかざり ----------
  function hat(L, g) {
    const a = L.accent, ao = S(a, -0.45), O = L.outfit, oo = S(O, -0.5);
    const G = g.u('gold'), go = '#9a6a10';
    switch (L.hat) {
      case 'wizard':
        return P('M54,50 C70,36 96,6 120,-30 C122,-4 136,26 148,48 Z', g.u('out'), oo, 2.2) +
          P('M120,-30 C128,-24 138,-26 144,-18 C136,-18 128,-20 122,-24 Z', g.u('out'), oo, 1.6) +
          `<ellipse cx="100" cy="50" rx="70" ry="14" fill="${S(O, -0.12)}" stroke="${oo}" stroke-width="2.2"/>` +
          P('M60,44 C80,36 120,36 142,44 L144,52 C120,44 80,44 58,52 Z', a, ao, 1.6) +
          P('M110,12 l3,7 7.5,.6 -5.6,5 1.8,7.4 -6.7,-4 -6.7,4 1.8,-7.4 -5.6,-5 7.5,-.6z', g.u('gold'), go, 1.2);
      case 'crown':
        return P('M62,42 L66,8 L82,26 L100,0 L118,26 L134,8 L138,42 Z', G, go, 2) + P('M62,42 L138,42 L138,50 L62,50 Z', G, go, 2) +
          `<circle cx="100" cy="30" r="5.5" fill="#e74c6c" stroke="#8a1a3a" stroke-width="1.4"/><circle cx="80" cy="36" r="3.6" fill="#4aa3ff"/><circle cx="120" cy="36" r="3.6" fill="#4aa3ff"/>` +
          `<circle cx="66" cy="8" r="3" fill="#fff6c4"/><circle cx="100" cy="0" r="3.4" fill="#fff6c4"/><circle cx="134" cy="8" r="3" fill="#fff6c4"/>` + line('M70,46 L130,46', '#fff6c4', 1.5, 'opacity="0.7"');
      case 'tiara':
        return P('M64,52 Q100,36 136,52 L132,56 Q100,42 68,56 Z', G, go, 1.6) + P('M92,44 L100,26 L108,44 Z', G, go, 1.6) +
          `<circle cx="100" cy="40" r="4" fill="${a}" stroke="${ao}" stroke-width="1"/><circle cx="80" cy="48" r="2.4" fill="#fff"/><circle cx="120" cy="48" r="2.4" fill="#fff"/>`;
      case 'headband':
        return P('M46,60 Q100,44 154,60 L154,70 Q100,54 46,70 Z', a, ao, 1.8) + P('M150,62 C166,56 178,52 186,56 C178,60 172,66 170,72 C178,74 184,80 186,86 C172,84 160,76 152,70 Z', a, ao, 1.6) +
          `<rect x="92" y="52" width="16" height="11" rx="2" fill="${g.u('metal')}" stroke="#5d6775" stroke-width="1.4"/>`;
      case 'halo':
        return `<ellipse cx="100" cy="6" rx="36" ry="9" fill="none" stroke="#fff1a0" stroke-width="7" opacity="0.5"/><ellipse cx="100" cy="6" rx="34" ry="8" fill="none" stroke="url(#${g.id('gold')})" stroke-width="4.5"/><ellipse cx="100" cy="6" rx="34" ry="8" fill="none" stroke="#fff" stroke-width="1.2" opacity="0.8"/>`;
      case 'flower': {
        const one = (x, y, c, sz) => `<g transform="translate(${x} ${y}) scale(${sz})">${[0, 72, 144, 216, 288].map(r => `<ellipse cx="0" cy="-8" rx="6" ry="9" fill="${c}" stroke="${S(c, -0.35)}" stroke-width="1.2" transform="rotate(${r})"/>`).join('')}<circle r="4.5" fill="#ffd84a" stroke="#c09010" stroke-width="1"/></g>`;
        return one(138, 46, a, 1) + one(122, 34, '#fff', 0.7) + `<path d="M146,58 q8,4 12,-2" fill="#5cc46a" stroke="#2e7a3a" stroke-width="1.2"/>`;
      }
      case 'helmet':
        return P('M42,90 C42,32 72,16 100,16 C128,16 158,32 158,90 L148,90 C146,62 128,46 100,46 C72,46 54,62 52,90 Z', g.u('metal'), '#5d6775', 2.2) +
          line('M100,18 L100,46', '#5d6775', 1.6) + P('M96,18 L100,-8 L104,18 Z', a, ao, 1.4) + P('M100,-8 C122,-6 132,10 126,26 C120,14 110,6 100,6 Z', a, ao, 1.6) + line('M58,40 Q70,26 88,22', '#fff', 2.4, 'opacity="0.7"');
      case 'cap':
        return P('M46,68 C46,30 74,20 100,20 C126,20 154,30 154,68 Z', a, ao, 2) + P('M96,64 L180,62 Q178,76 154,78 L98,74 Z', S(a, -0.2), ao, 2) +
          `<circle cx="100" cy="22" r="5" fill="${S(a, -0.3)}"/>` + line('M100,22 L100,66 M70,28 Q66,48 66,66 M130,28 Q134,48 134,66', ao, 1.2, 'opacity="0.6"') + `<rect x="88" y="40" width="24" height="14" rx="4" fill="#fff" opacity="0.85"/>`;
      case 'beret':
        return P('M46,62 C40,34 70,20 104,22 C138,24 166,40 158,62 C150,56 120,50 100,52 C80,52 58,56 46,62 Z', a, ao, 2) + `<circle cx="108" cy="20" r="4" fill="${S(a, -0.3)}"/>`;
      case 'ribbon':
        return `<g transform="translate(140 36)">${P('M0,0 C-10,-14 -28,-14 -28,-2 C-28,10 -12,10 0,0 Z', a, ao, 1.6)}${P('M0,0 C10,-14 28,-14 28,-2 C28,10 12,10 0,0 Z', a, ao, 1.6)}${P('M-2,2 L-8,18 L0,12 L8,18 L2,2 Z', a, ao, 1.4)}<circle r="5" fill="${S(a, -0.15)}" stroke="${ao}" stroke-width="1.4"/></g>`;
      case 'leaf':
        return P('M100,26 C104,4 124,-4 138,2 C130,18 116,26 100,26 Z', '#5cc46a', '#2e7a3a', 1.6) + line('M100,26 L130,4', '#2e7a3a', 1.4);
      case 'star':
        return P('M136,36 l5.5,11.5 12.5,1.6 -9.2,8.6 2.4,12.4 -11.2,-6.2 -11.2,6.2 2.4,-12.4 -9.2,-8.6 12.5,-1.6z', G, go, 1.6) + `<circle cx="133" cy="48" r="2" fill="#fff"/>`;
      case 'strawhat':
        return `<ellipse cx="100" cy="52" rx="76" ry="16" fill="#f2d68a" stroke="#a07a2a" stroke-width="2"/>` + P('M62,50 C62,22 80,14 100,14 C120,14 138,22 138,50 Z', '#f2d68a', '#a07a2a', 2) +
          P('M62,40 C80,34 120,34 138,40 L138,48 C120,42 80,42 62,48 Z', a, ao, 1.4) + line('M70,26 Q100,18 130,26 M40,56 Q100,66 160,56', '#c9a24a', 1.2, 'opacity="0.7"');
      case 'pirate':
        return P('M40,60 C50,26 80,14 100,14 C120,14 150,26 160,60 C140,50 120,46 100,46 C80,46 60,50 40,60 Z', '#2a2230', '#000', 2) + P('M40,60 C30,52 30,40 44,36 M160,60 C170,52 170,40 156,36', 'none', '#000', 2) +
          line('M46,50 Q100,30 154,50', G, 3) + `<circle cx="100" cy="32" r="7" fill="#fff"/><circle cx="97" cy="31" r="1.6"/><circle cx="103" cy="31" r="1.6"/>`;
      case 'beanie':
        return P('M44,78 C42,30 72,14 100,14 C128,14 158,30 156,78 Z', g.u('acc'), ao, 2) + line('M52,48 Q100,28 148,48', '#fff', 3.4, 'opacity="0.75"') +
          P('M42,70 Q100,54 158,70 L158,86 Q100,70 42,86 Z', S(a, -0.18), ao, 2) + `<circle cx="100" cy="10" r="13" fill="#fff" stroke="#c9c9d6" stroke-width="2"/>`;
      case 'santa':
        return P('M48,64 C58,22 110,6 138,26 C150,36 160,52 170,70 L160,72 C150,58 140,48 128,44 C100,40 70,48 48,64 Z', '#d8323a', '#7a1a1a', 2) +
          P('M42,64 Q100,46 160,62 L160,78 Q100,62 42,80 Z', '#fff', '#c9c9d6', 2) + `<circle cx="168" cy="76" r="10" fill="#fff" stroke="#c9c9d6" stroke-width="2"/>`;
      case 'earmuffs':
        return line('M48,96 C46,24 154,24 152,96', S(a, -0.35), 6) + `<circle cx="46" cy="104" r="15" fill="${S(a, 0.35)}" stroke="${ao}" stroke-width="2"/><circle cx="154" cy="104" r="15" fill="${S(a, 0.35)}" stroke="${ao}" stroke-width="2"/>`;
      case 'antlers': {
        const one = line('M74,40 C70,22 60,10 48,4', '#8a5a33', 6) + line('M66,24 C58,22 50,26 42,30', '#8a5a33', 5) + line('M58,12 C56,4 58,-2 62,-8', '#8a5a33', 4);
        return one + mir(one);
      }
      case 'tophat':
        return P('M72,46 L74,-22 L126,-22 L128,46 Z', '#2a2230', '#000', 2) + `<ellipse cx="100" cy="-22" rx="26" ry="6" fill="#3a3040" stroke="#000" stroke-width="2"/>` +
          P('M73,30 L127,30 L127,40 L73,40 Z', a, ao, 1.4) + `<ellipse cx="100" cy="46" rx="48" ry="10" fill="#2a2230" stroke="#000" stroke-width="2"/>` + line('M80,-14 L80,26', '#5a5060', 2.4);
      case 'chef':
        return `<circle cx="74" cy="20" r="17" fill="#fff" stroke="#c9c9d6" stroke-width="2"/><circle cx="126" cy="20" r="17" fill="#fff" stroke="#c9c9d6" stroke-width="2"/><circle cx="100" cy="6" r="21" fill="#fff" stroke="#c9c9d6" stroke-width="2"/>` +
          P('M64,54 L136,54 L134,28 L66,28 Z', '#fff', '#c9c9d6', 2);
      case 'bandana':
        return P('M44,76 C42,34 72,18 100,18 C128,18 158,34 156,76 Q100,58 44,76 Z', a, ao, 2) + P('M150,64 C164,64 176,72 184,84 C172,82 162,78 154,74 Z', a, ao, 1.6) +
          [[76, 40], [100, 32], [124, 40], [88, 56], [114, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('');
      case 'nurse':
        return P('M68,50 L132,50 L126,26 L74,26 Z', '#fff', '#c9c9d6', 2) + `<rect x="96" y="30" width="8" height="16" fill="#e74c3c"/><rect x="92" y="34" width="16" height="8" fill="#e74c3c"/>`;
      case 'goggles':
        return P('M46,62 Q100,48 154,62 L154,70 Q100,56 46,70 Z', '#6b4a32', '#3a2a1a', 1.6) +
          `<circle cx="80" cy="56" r="11" fill="${g.u('metal')}" stroke="#4a3a2a" stroke-width="2"/><circle cx="80" cy="56" r="7" fill="${a}" opacity="0.85"/><circle cx="120" cy="56" r="11" fill="${g.u('metal')}" stroke="#4a3a2a" stroke-width="2"/><circle cx="120" cy="56" r="7" fill="${a}" opacity="0.85"/><circle cx="77" cy="53" r="2" fill="#fff"/><circle cx="117" cy="53" r="2" fill="#fff"/>`;
      default: return '';
    }
  }

  // ---------- 体 ----------
  const TORSO = 'M70,146 C80,139 90,137 100,137 C110,137 120,139 130,146 L137,190 C124,196 112,198 100,198 C88,198 76,196 63,190 Z';
  const ROBE = 'M70,146 C80,139 90,137 100,137 C110,137 120,139 130,146 L146,216 C130,224 116,226 100,226 C84,226 70,224 54,216 Z';

  function outfit(L, g) {
    const C = g.u('out'), O = S(L.outfit, -0.5), C2 = g.u('out2'), O2 = S(L.outfit2, -0.45), a = L.accent, ao = S(a, -0.45);
    const fold = (d) => line(d, S(L.outfit, -0.3), 1.3, 'opacity="0.7"');
    let s = '';
    switch (L.outfitType) {
      case 'armor':
        s += P(TORSO, C, O, 2.2);
        s += P('M66,178 L134,178 L138,198 C122,204 78,204 62,198 Z', C, O, 2);
        for (const x of [66, 86, 106]) s += P(`M${x},182 L${x + 26},182 L${x + 26},198 C${x + 18},202 ${x + 8},202 ${x},198 Z`, g.u('metal'), '#5d6775', 1.6);
        s += P('M76,146 C86,140 114,140 124,146 L121,176 C112,183 88,183 79,176 Z', g.u('metal'), '#5d6775', 2);
        s += line('M100,144 L100,180', '#7d8a9e', 1.4) + line('M82,150 Q86,162 84,172', '#fff', 2, 'opacity="0.6"');
        s += `<circle cx="100" cy="158" r="6" fill="${a}" stroke="${ao}" stroke-width="1.6"/><circle cx="98" cy="156" r="1.8" fill="#fff" opacity="0.8"/>`;
        s += `<rect x="64" y="174" width="72" height="8" rx="3" fill="${S(L.outfit, -0.45)}" stroke="${O}" stroke-width="1.4"/><rect x="93" y="172" width="14" height="12" rx="2" fill="${g.u('gold')}" stroke="#9a6a10" stroke-width="1.4"/>`;
        break;
      case 'robe':
        s += P(ROBE, C, O, 2.2);
        s += P('M54,216 C70,224 84,226 100,226 C116,226 130,224 146,216 L144,206 C128,214 116,216 100,216 C84,216 72,214 56,206 Z', a, ao, 1.6);
        s += P('M92,140 L100,226 L108,140 L104,138 L100,180 L96,138 Z', a, ao, 1.4);
        s += `<rect x="66" y="168" width="68" height="9" rx="4" fill="${S(a, -0.1)}" stroke="${ao}" stroke-width="1.4"/>` + P('M100,172 l-6,22 6,-4 6,4 z', a, ao, 1.2);
        s += fold('M80,182 Q76,200 70,214 M120,182 Q124,200 130,214');
        break;
      case 'dress':
      case 'idol':
      case 'apron':
        s += P('M80,170 L120,170 L148,208 C130,216 70,216 52,208 Z', L.outfitType === 'idol' ? C2 : C, L.outfitType === 'idol' ? O2 : O, 2.2);
        if (L.outfitType === 'idol') s += P('M84,172 L116,172 L136,196 C120,202 80,202 64,196 Z', C, O, 1.8);
        s += P('M52,208 Q58,200 64,208 Q70,200 76,208 Q82,200 88,208 Q94,200 100,208 Q106,200 112,208 Q118,200 124,208 Q130,200 136,208 Q142,200 148,208 C130,218 70,218 52,208 Z', '#fff', '#c9c0d0', 1.4);
        s += P('M76,146 C86,140 114,140 124,146 L121,172 L79,172 Z', C, O, 2.2);
        s += `<rect x="78" y="166" width="44" height="8" rx="3" fill="${a}" stroke="${ao}" stroke-width="1.4"/>`;
        s += P('M88,141 L100,154 L112,141', '#fff', '#c9c0d0', 1.4);
        s += P('M100,156 C92,148 84,152 88,160 C91,164 98,160 100,156 C102,160 109,164 112,160 C116,152 108,148 100,156 Z', a, ao, 1.4) + `<circle cx="100" cy="157" r="3" fill="${S(a, -0.15)}"/>`;
        s += fold('M78,182 Q72,196 66,206 M122,182 Q128,196 134,206 M100,180 L100,208');
        if (L.outfitType === 'idol') s += [[70, 190], [128, 192], [100, 196]].map(([x, y]) => P(`M${x},${y - 5} l1.6,3.4 3.7,.5 -2.7,2.5 .7,3.7 -3.3,-1.8 -3.3,1.8 .7,-3.7 -2.7,-2.5 3.7,-.5z`, g.u('gold'), '#9a6a10', 0.8)).join('');
        if (L.outfitType === 'apron') s += P('M82,152 L118,152 L128,206 C112,212 88,212 72,206 Z', '#fffaf2', '#c9b8a6', 1.6) + `<rect x="90" y="178" width="20" height="14" rx="3" fill="none" stroke="#c9b8a6" stroke-width="1.4"/>` + line('M84,152 L80,140 M116,152 L120,140', '#c9b8a6', 3);
        break;
      case 'ninja':
        s += P(TORSO, C, O, 2.2);
        s += P('M78,142 L118,186 L110,190 L72,148 Z', S(L.outfit, -0.2)) + P('M122,142 L82,186 L90,190 L128,148 Z', S(L.outfit, -0.25));
        s += `<rect x="62" y="176" width="76" height="11" rx="3" fill="${a}" stroke="${ao}" stroke-width="1.6"/>` + P('M126,182 L138,204 L130,206 L122,186 Z', a, ao, 1.4);
        break;
      case 'kimono':
      case 'miko':
        if (L.outfitType === 'miko') {
          s += P('M66,176 L134,176 L146,216 C130,222 116,224 100,224 C84,224 70,222 54,216 Z', C, O, 2.2) + fold('M84,182 L80,220 M100,182 L100,224 M116,182 L120,220');
          s += P('M70,146 C80,139 90,137 100,137 C110,137 120,139 130,146 L134,180 L66,180 Z', C2, O2, 2.2);
          s += P('M86,140 L106,176 L114,176 L94,140 Z', a) + P('M114,140 L94,176 L86,176 L106,140 Z', S(a, -0.1));
          s += `<rect x="64" y="172" width="72" height="8" rx="2" fill="${C}" stroke="${O}" stroke-width="1.4"/>`;
        } else {
          s += P('M70,146 C80,139 90,137 100,137 C110,137 120,139 130,146 L142,214 C128,222 114,224 100,224 C86,224 72,222 58,214 Z', C, O, 2.2);
          s += P('M86,140 L106,178 L112,176 L92,140 Z', '#fff') + P('M114,140 L94,178 L88,176 L108,140 Z', '#f2ecf5');
          s += `<rect x="62" y="168" width="76" height="16" rx="2" fill="${a}" stroke="${ao}" stroke-width="1.6"/>` + line('M62,176 L138,176', S(a, -0.35), 2);
          s += P('M120,168 C134,160 142,170 134,178 C142,186 132,194 122,184 Z', a, ao, 1.4);
          if (L.pattern) s += [[76, 196], [118, 204], [94, 212], [128, 154]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.6)">${[0, 72, 144, 216, 288].map(r => `<ellipse cx="0" cy="-6" rx="4.5" ry="6.5" fill="${L.pattern}" transform="rotate(${r})"/>`).join('')}<circle r="2.4" fill="#ffd84a"/></g>`).join('');
          s += fold('M78,190 Q74,204 70,216 M122,190 Q126,204 130,216');
        }
        break;
      case 'sailor':
        s += P(TORSO, C2, O2, 2.2);
        if (!L.pants) s += P('M64,178 L136,178 L146,206 C130,214 70,214 54,206 Z', C, O, 2.2) + line('M80,182 L72,208 M100,182 L100,212 M120,182 L128,208', S(L.outfit, -0.3), 1.8);
        else s += `<rect x="63" y="180" width="74" height="8" rx="3" fill="${C}" stroke="${O}" stroke-width="1.6"/>`;
        s += P('M74,140 L126,140 L134,160 L118,166 L100,172 L82,166 L66,160 Z', C, O, 2) + line('M70,156 L82,162 L100,168 L118,162 L130,156', '#fff', 2.2);
        s += P('M94,166 L106,166 L113,184 L100,179 L87,184 Z', a, ao, 1.6);
        break;
      case 'hoodie':
        s += P(TORSO, C, O, 2.2);
        s += P('M70,142 C76,128 124,128 130,142 L124,150 C116,142 84,142 76,150 Z', S(L.outfit, -0.12), O, 1.8);
        s += P('M78,170 L122,170 L126,188 L74,188 Z', S(L.outfit, -0.12), O, 1.8) + line('M94,148 L92,166 M106,148 L108,166', '#fff', 2.4);
        s += `<rect x="63" y="186" width="74" height="8" rx="3" fill="${S(L.outfit, -0.25)}" stroke="${O}" stroke-width="1.4"/>`;
        break;
      case 'winter':
        s += P('M66,146 C78,136 122,136 134,146 L140,202 C124,210 76,210 60,202 Z', C, O, 2.2);
        s += line('M64,166 Q100,173 136,166 M62,186 Q100,193 138,186', S(L.outfit, -0.28), 2) + line('M100,144 L100,206', S(L.outfit, -0.35), 2);
        s += [70, 80, 90, 100, 110, 120, 130].map(x => `<circle cx="${x}" cy="141" r="7" fill="#fff" stroke="#d0d0e0" stroke-width="1.4"/>`).join('');
        s += [62, 72, 82, 92, 102, 112, 122, 132, 140].map(x => `<circle cx="${x}" cy="${204 + (x === 62 || x === 140 ? -3 : 0)}" r="6" fill="#fff" stroke="#d0d0e0" stroke-width="1.2"/>`).join('');
        break;
      case 'chef':
        s += P(TORSO, '#ffffff', '#a8a8bc', 2.2);
        s += [156, 170, 184].map(y => `<circle cx="90" cy="${y}" r="2.8" fill="#c9c9d6"/><circle cx="110" cy="${y}" r="2.8" fill="#c9c9d6"/>`).join('');
        s += P('M86,140 L114,140 L100,156 Z', a, ao, 1.6) + line('M63,190 C76,196 88,198 100,198 C112,198 124,196 137,190', a, 2.6);
        break;
      case 'gi':
        s += P(TORSO, C, O, 2.2);
        s += P('M86,140 L104,178 L112,176 L94,140 Z', S(L.outfit, -0.12), O, 1.2) + P('M114,140 L96,178 L88,176 L106,140 Z', S(L.outfit, -0.06), O, 1.2);
        s += `<rect x="62" y="174" width="76" height="10" rx="3" fill="${a}" stroke="${ao}" stroke-width="1.6"/>` + P('M96,182 L88,204 L96,204 L100,186 L104,204 L112,204 L104,182 Z', a, ao, 1.4);
        break;
      case 'jacket':
      case 'coat':
      case 'pirate': {
        const long = L.outfitType !== 'jacket';
        s += P(TORSO, C2, O2, 2.2);
        const panel = long ? 'M70,146 C78,140 86,138 92,139 L96,214 C84,214 70,212 56,208 Z' : 'M70,146 C78,140 86,138 92,139 L96,198 C84,198 74,196 63,190 Z';
        s += P(panel, C, O, 2.2) + mir(P(panel, C, O, 2.2));
        s += P('M92,139 L84,160 L90,162 L96,150 Z', S(L.outfit, 0.15), O, 1.4) + mir(P('M92,139 L84,160 L90,162 L96,150 Z', S(L.outfit, 0.15), O, 1.4));
        if (L.outfitType === 'pirate') { s += line(panel.replace(/Z$/, ''), g.u('gold'), 2.4) + mir(line(panel.replace(/Z$/, ''), g.u('gold'), 2.4)); s += P('M64,174 L136,174 L134,184 L66,184 Z', '#c0392b', '#6a1a1a', 1.4); }
        else s += [158, 172, 186].map(y => `<circle cx="88" cy="${y}" r="2.6" fill="${g.u('gold')}" stroke="#9a6a10" stroke-width="1"/>`).join('');
        if (L.outfitType === 'coat') s += `<rect x="64" y="174" width="72" height="7" rx="3" fill="${S(L.outfit, -0.4)}"/><rect x="94" y="172" width="12" height="11" rx="2" fill="${g.u('gold')}" stroke="#9a6a10" stroke-width="1.2"/>`;
        s += P('M100,140 L94,148 L100,156 L106,148 Z', a, ao, 1.2);
        break;
      }
      default: // tunic
        s += P(TORSO, C, O, 2.2);
        s += P('M86,140 L100,160 L114,140', 'none', a, 3);
        s += `<rect x="62" y="178" width="76" height="8" rx="3" fill="${S(L.outfit, -0.45)}" stroke="${O}" stroke-width="1.2"/><rect x="93" y="176" width="14" height="12" rx="2" fill="${g.u('gold')}" stroke="#9a6a10" stroke-width="1.4"/>`;
        s += line('M63,190 C76,196 88,198 100,198 C112,198 124,196 137,190', a, 2.6);
        s += fold('M82,152 Q86,166 82,176 M118,152 Q114,166 118,176');
    }
    if (L.bag) s += line('M72,146 L128,196', '#7a5230', 4) + P('M118,186 L140,186 L142,204 L120,206 Z', '#a0703a', '#5a3a1a', 1.6) + `<circle cx="130" cy="194" r="2.4" fill="${g.u('gold')}"/>`;
    if (L.scarf) s += P('M74,142 C86,150 114,150 126,142 L128,134 C114,142 86,142 72,134 Z', L.scarf, S(L.scarf, -0.45), 1.8);
    return s;
  }

  function sleeveType(L) {
    if (['robe', 'kimono', 'miko'].includes(L.outfitType)) return 'bell';
    if (['dress', 'idol', 'apron'].includes(L.outfitType)) return 'puff';
    return 'normal';
  }

  // 左腕（右腕は左右反転して使う）
  function armL(L, g, opt) {
    const t = sleeveType(L);
    const col = t === 'bell' && L.outfitType === 'miko' ? g.u('out2') : g.u('out');
    const O = S(t === 'bell' && L.outfitType === 'miko' ? L.outfit2 : L.outfit, -0.5);
    const skin = L.skin, so = S(skin, -0.45);
    let s = '';
    if (t === 'puff') {
      s += P('M70,150 C62,158 58,170 57,184 L67,186 C68,174 72,164 78,156 Z', skin, so, 1.8);
      s += `<ellipse cx="72" cy="150" rx="12" ry="10" fill="${col}" stroke="${O}" stroke-width="2"/>` + line('M64,154 Q72,158 80,154', L.accent, 1.6);
    } else if (t === 'bell') {
      s += P('M72,144 C60,152 50,170 44,198 L74,198 C74,180 78,162 86,152 Z', col, O, 2) + line('M44,198 L74,198', L.accent, 3.4);
      if (fancy(L)) s += line('M45,193 L74,193', g.u('gold'), 3) + line('M44,198 L74,198', g.u('gold'), 2.6);
    } else {
      s += P('M72,144 C62,150 56,166 54,184 L69,186 C70,172 74,160 82,152 Z', col, O, 2);
      if (fancy(L)) s += P('M53,178 L70,180 L69,189 L52,187 Z', g.u('gold'), '#9a6a10', 1.4) + `<circle cx="61" cy="183.5" r="2.4" fill="${L.accent}"/>`;
      else s += P('M53,180 L70,182 L69,188 L52,186 Z', L.outfitType === 'armor' ? g.u('metal') : L.accent, S(L.accent, -0.45), 1.4);
      // SSR の肩かざり
      if (L.tier === 'SSR' && ['armor', 'coat', 'pirate', 'jacket', 'tunic', 'gi', 'ninja', 'winter', 'hoodie'].includes(L.outfitType) && !L.cape) {
        s += P('M62,150 C64,140 76,136 86,142 L84,152 C78,150 70,152 64,158 Z', g.u('gold'), '#9a6a10', 1.6) + line('M64,158 L62,164 M69,155 L68,162 M74,153 L74,160', '#c98a10', 2.4);
      }
    }
    if (!opt.noHand) {
      if (L.prop === 'gauntlet') s += P('M52,184 C48,190 50,200 60,201 C70,201 72,193 70,186 Z', g.u('metal'), '#5d6775', 1.8) + line('M54,190 L68,190 M54,195 L68,195', '#5d6775', 1.2);
      else s += P('M54,186 C51,192 53,199 60,200 C67,200 70,194 69,188 C68,184 58,182 54,186 Z', skin, so, 1.8) + line('M66,188 Q70,192 66,195', so, 1.2);
    }
    return s;
  }

  function legs(L, g) {
    if (['robe', 'kimono', 'miko'].includes(L.outfitType)) {
      const one = P('M80,214 L98,214 L99,222 C99,227 95,229 88,229 L78,229 C73,229 73,224 77,221 Z', g.u('boots'), S(L.boots, -0.5), 1.8);
      return one + mir(one);
    }
    const lg = L.legs, lo = S(lg, -0.45);
    const one = P('M83,188 L98,188 L98,214 L84,214 Z', lg, lo, 1.8) +
      P('M79,206 L99,206 L100,222 C100,227 96,229 89,229 L77,229 C72,229 72,224 76,221 Z', g.u('boots'), S(L.boots, -0.5), 1.8) +
      P('M79,206 L99,206 L99,211 L79,211 Z', S(L.boots, 0.15), S(L.boots, -0.5), 1.2) + line('M80,226 L94,226', S(L.boots, 0.3), 1.2, 'opacity="0.6"');
    return one + mir(one);
  }

  // ---------- 背中（マント・羽・しっぽ） ----------
  function backLayer(L, g) {
    let s = '';
    if (L.wings === 'angel') {
      const w = P('M74,150 C40,120 10,120 4,140 C14,140 18,146 14,154 C24,152 28,158 24,166 C34,164 38,170 34,178 C46,176 56,172 70,166 Z', '#fff', '#b8c4dc', 1.8) +
        line('M60,150 C44,140 30,140 18,146 M60,160 C46,154 36,156 26,162', '#d0d8ea', 1.4);
      s += w + mir(w);
    } else if (L.wings === 'fairy') {
      const w = `<path d="M80,150 C50,110 14,118 22,148 C28,166 56,162 80,156 Z" fill="${S(L.accent, 0.55)}" opacity="0.75" stroke="${S(L.accent, -0.2)}" stroke-width="1.6"/><path d="M80,158 C56,170 34,184 46,196 C58,204 72,184 82,162 Z" fill="${S(L.accent, 0.45)}" opacity="0.7" stroke="${S(L.accent, -0.2)}" stroke-width="1.6"/>`;
      s += w + mir(w);
    } else if (L.wings === 'dragon' || L.wings === 'bat') {
      const c = L.wingColor || S(L.outfit, -0.2);
      const w = P('M78,150 C54,108 18,96 2,108 C14,114 16,124 10,132 C22,130 28,138 24,148 C34,144 42,150 40,160 C52,156 62,160 70,166 Z', c, S(c, -0.5), 2) +
        line('M78,150 L10,132 M76,156 L24,148 M72,162 L40,160', S(c, -0.4), 1.4);
      s += w + mir(w);
    }
    if (L.tail) {
      const H = g.u('hair'), O = S(L.hair, -0.5);
      switch (L.tail) {
        case 'cat': s += line('M128,196 C160,200 170,180 160,160 C156,150 164,144 170,150', S(L.hair, -0.5), 11) + line('M128,196 C160,200 170,180 160,160 C156,150 164,144 170,150', L.hair, 7.5); break;
        case 'fox': s += P('M126,194 C170,204 192,170 176,132 C170,160 156,176 128,180 Z', H, O, 2) + P('M176,132 C186,146 186,158 182,166 C176,156 174,146 176,132 Z', '#fff', O, 1.4); break;
        case 'wolf': s += P('M126,196 C160,210 186,192 184,168 C170,184 152,188 128,184 Z', H, O, 2); break;
        case 'tiger': s += line('M128,198 C162,204 176,184 168,164 C164,154 172,148 178,154', S(L.hair, -0.5), 11) + line('M128,198 C162,204 176,184 168,164 C164,154 172,148 178,154', L.hair, 7.5) + line('M146,202 l4,-6 M160,196 l6,-3 M168,182 l7,1', LASH, 2.4); break;
        case 'dragon': s += P('M124,200 C160,214 184,196 190,170 L180,176 L182,164 L172,172 C164,186 148,192 126,188 Z', L.wingColor || S(L.outfit, -0.2), S(L.wingColor || L.outfit, -0.5), 2); break;
      }
    }
    if (L.cape) {
      s += P('M64,144 C80,136 120,136 136,144 L160,220 C140,228 60,228 40,220 Z', L.capeIn || S(L.cape, -0.35), S(L.cape, -0.55), 2);
      s += P('M68,144 C82,138 118,138 132,144 L152,218 C134,224 66,224 48,218 Z', g.u('cape'), S(L.cape, -0.5), 2);
      s += line('M78,160 Q72,190 66,216 M122,160 Q128,190 134,216 M100,160 L100,222', S(L.cape, -0.3), 1.4, 'opacity="0.6"');
      if (fancy(L)) {
        const edge = 'M48,218 C66,224 134,224 152,218';
        s += line(edge, '#9a6a10', 6) + line(edge, g.u('gold'), 3.8);
        if (L.tier === 'SSR') s += line('M68,146 L48,218 M132,146 L152,218', g.u('gold'), 3, 'opacity="0.95"');
      }
    }
    if (L.scarf && L.outfitType === 'ninja') s += P('M124,142 C150,138 168,150 186,146 C174,160 156,160 140,156 Z', L.scarf, S(L.scarf, -0.45), 1.6);
    return s;
  }

  // ---------- 持ち物（右手 139,190 が持つところ） ----------
  function prop(L, g) {
    const a = L.accent, ao = S(a, -0.45), M = g.u('metal'), G = g.u('gold');
    const at = (rot, inner) => `<g transform="translate(139 190) rotate(${rot})">${inner}</g>`;
    switch (L.prop) {
      case 'sword': case 'flamesword': case 'darksword': {
        const blade = L.prop === 'flamesword' ? g.u('flame') : L.prop === 'darksword' ? g.u('dark') : M;
        const bo = L.prop === 'darksword' ? '#2a0a3a' : L.prop === 'flamesword' ? '#8a1a00' : '#5d6775';
        let glow = '';
        if (L.prop === 'flamesword') glow = P('M-8,-20 C-14,-50 -2,-70 -4,-100 C6,-80 14,-60 8,-20 Z', '#ffb347', null, 0, 'opacity="0.45"');
        if (L.prop === 'darksword') glow = P('M-9,-16 L-7,-98 L0,-114 L7,-98 L9,-16 Z', '#a05aff', null, 0, 'opacity="0.35"');
        return at(16, glow + P('M-5,-14 L-5,-94 L0,-106 L5,-94 L5,-14 Z', blade, bo, 1.8) + line('M0,-18 L0,-92', S(L.prop === 'darksword' ? '#a05aff' : '#ffffff', 0), 1.4, 'opacity="0.7"') +
          P('M-17,-16 C-10,-12 10,-12 17,-16 L15,-10 C8,-7 -8,-7 -15,-10 Z', G, '#9a6a10', 1.6) + `<circle cx="0" cy="-13" r="3.6" fill="${a}" stroke="${ao}" stroke-width="1"/>` +
          P('M-3,-8 L3,-8 L3,10 L-3,10 Z', '#5a3a2a', '#2a1a10', 1.4) + line('M-3,-4 L3,-1 M-3,2 L3,5', '#8a6a4a', 1.2) + `<circle cx="0" cy="13" r="4.2" fill="${G}" stroke="#9a6a10" stroke-width="1.4"/>`);
      }
      case 'katana':
        return at(22, P('M-2,-12 C-6,-52 -2,-84 6,-108 C4,-82 4,-46 3,-12 Z', M, '#5d6775', 1.4) + line('M1,-16 C-2,-50 1,-80 5,-100', '#fff', 1, 'opacity="0.8"') +
          `<ellipse cx="0" cy="-10" rx="10" ry="3.4" fill="${G}" stroke="#9a6a10" stroke-width="1.2"/>` + P('M-3,-8 L3,-8 L3,16 L-3,16 Z', '#2c2c3c', '#000', 1.2) + line('M-3,-2 L3,2 M-3,6 L3,10', a, 1.4));
      case 'staff':
        return at(6, P('M-3,-120 L3,-120 L4,22 L-4,22 Z', '#8a5a33', '#4a2a10', 1.6) + line('M-1,-110 L-1,18', '#b07a4a', 1, 'opacity="0.7"') +
          `<circle cy="-128" r="17" fill="${a}" opacity="0.3"/><circle cy="-128" r="11" fill="${g.u('acc')}" stroke="${ao}" stroke-width="1.8"/><circle cx="-4" cy="-132" r="3.4" fill="#fff" opacity="0.9"/>` +
          P('M-12,-118 C-14,-130 -8,-140 -2,-142 M12,-118 C14,-130 8,-140 2,-142', 'none', '#8a5a33', 3.4));
      case 'scepter':
        return at(10, P('M-3,-96 L3,-96 L4,18 L-4,18 Z', G, '#9a6a10', 1.6) + `<circle cy="-104" r="14" fill="${a}" opacity="0.3"/>` +
          P('M0,-122 L10,-104 L0,-88 L-10,-104 Z', g.u('acc'), ao, 1.6) + P('M-14,-96 C-14,-106 -6,-110 0,-110 C6,-110 14,-106 14,-96', 'none', G, 3) + `<circle cx="-3" cy="-108" r="2.6" fill="#fff"/>`);
      case 'wand':
        return at(20, P('M-2.5,-48 L2.5,-48 L3,8 L-3,8 Z', '#fff', '#c9a0dc', 1.4) + P('M0,-72 l5.5,12 12.8,1.4 -9.6,8.6 2.8,12.6 -11.5,-6.6 -11.5,6.6 2.8,-12.6 -9.6,-8.6 12.8,-1.4z', g.u('acc'), ao, 1.6) +
          `<circle cx="-3" cy="-62" r="2.4" fill="#fff"/>` + line('M-6,-46 Q-14,-40 -12,-32', '#ff9ad0', 2) + line('M6,-46 Q14,-40 12,-32', '#9ad0ff', 2));
      case 'bow':
        return `<g transform="translate(142 186)">${P('M-6,-66 C26,-36 26,36 -6,66 C14,36 14,-36 -6,-66 Z', '#8a5a33', '#4a2a10', 1.6)}${line('M-6,-66 L-6,66', '#eee', 1.4)}${P('M-4,-8 L4,-8 L4,8 L-4,8 Z', a, ao, 1)}</g>`;
      case 'book':
        return at(-10, P('M-18,-26 L18,-26 L18,18 L-18,18 Z', g.u('acc'), ao, 1.8) + P('M-14,-22 L14,-22 L14,14 L-14,14 Z', 'none', '#fff', 1, 'opacity="0.5"') +
          P('M-6,-12 l3,-6 3,6 6,1 -4.5,4 1,6 -5.5,-3 -5.5,3 1,-6 -4.5,-4z', G, '#9a6a10', 0.8) + P('M18,-26 L22,-22 L22,22 L18,18 Z', '#f3ecdc', '#c9b8a6', 1.2));
      case 'hammer':
        return at(14, P('M-3,-70 L3,-70 L4,14 L-4,14 Z', '#8a5a33', '#4a2a10', 1.6) + P('M-22,-92 L22,-92 L22,-66 L-22,-66 Z', M, '#4a5565', 2) + line('M-18,-86 L18,-86', '#fff', 1.6, 'opacity="0.6"') + `<rect x="-6" y="-92" width="12" height="26" fill="${a}" opacity="0.8"/>`);
      case 'axe':
        return at(14, P('M-3,-80 L3,-80 L4,14 L-4,14 Z', '#8a5a33', '#4a2a10', 1.6) + P('M2,-86 C30,-92 40,-66 34,-48 C24,-56 14,-58 2,-56 Z', M, '#4a5565', 2) + P('M-2,-86 C-18,-84 -24,-70 -20,-60 C-14,-64 -8,-64 -2,-62 Z', M, '#4a5565', 1.6) + line('M8,-80 C24,-82 30,-68 28,-58', '#fff', 1.4, 'opacity="0.6"'));
      case 'spear':
        return at(5, P('M-2.5,-132 L2.5,-132 L3,22 L-3,22 Z', '#7a5230', '#3a2210', 1.4) + P('M0,-160 L10,-136 L0,-126 L-10,-136 Z', M, '#4a5565', 1.6) + line('M0,-154 L0,-130', '#fff', 1, 'opacity="0.8"') +
          `<rect x="-6" y="-128" width="12" height="6" rx="1" fill="${G}" stroke="#9a6a10" stroke-width="1"/>` + P('M-6,-122 C-14,-110 -10,-100 -4,-96 M6,-122 C14,-110 10,-100 4,-96', 'none', a, 2.4));
      case 'pen':
        return at(18, P('M0,-104 C22,-86 18,-40 3,-8 L-3,-8 C-14,-40 -18,-86 0,-104 Z', g.u('acc'), ao, 1.8) + line('M0,-98 C2,-70 1,-40 0,-10', '#fff', 1.4) + line('M-6,-70 L0,-62 M-8,-50 L0,-42 M6,-80 L1,-72', '#fff', 1, 'opacity="0.8"') + P('M-3,-8 L0,12 L3,-8 Z', '#333', '#111', 1));
      case 'bread':
        return at(30, P('M-8,-58 C2,-64 10,-56 9,-44 L7,10 C6,18 -6,18 -7,10 L-10,-44 C-11,-52 -12,-56 -8,-58 Z', '#e0a050', '#8a5a1a', 1.6) + line('M-6,-40 L5,-34 M-6,-24 L5,-18 M-6,-8 L5,-2', '#fff1c1', 2));
      case 'rod':
        return at(-4, P('M-2,-140 L2,-140 L3,16 L-3,16 Z', '#8a6a4a', '#4a3a2a', 1.2) + line('M0,-140 C30,-120 34,-60 30,-20', '#ddd', 1) + `<circle cx="30" cy="-18" r="4" fill="#e74c3c" stroke="#8a1a1a" stroke-width="1"/>` + `<rect x="-4" y="-6" width="8" height="12" rx="2" fill="${a}"/>`);
      case 'bat':
        return at(24, P('M-3,10 L3,10 L6,-50 C9,-72 4,-86 0,-88 C-4,-86 -9,-72 -6,-50 Z', '#e8c08a', '#8a6a3a', 1.6) + line('M-3,0 L3,0 M-3,4 L3,4', '#3a2a2a', 1.6));
      case 'flask':
        return at(-6, P('M-5,-32 L5,-32 L5,-20 C18,-14 20,4 12,12 C6,18 -6,18 -12,12 C-20,4 -18,-14 -5,-20 Z', 'rgba(255,255,255,.85)', '#5a6a8a', 1.6) + P('M-15,0 C-10,-4 10,-4 15,0 C14,10 8,16 0,16 C-8,16 -14,10 -15,0 Z', g.u('acc'), null) + `<rect x="-6" y="-38" width="12" height="7" rx="2" fill="#a0703a"/><circle cx="-6" cy="4" r="2" fill="#fff"/>`);
      case 'harp':
        return `<g transform="translate(144 176)">${P('M-14,24 C-22,-10 -10,-40 14,-46 C10,-30 16,-10 22,4 Z', 'none', G, 4)}${line('M-12,20 L18,0 M-14,10 L16,-12 M-14,0 L14,-24 M-12,-10 L12,-34', '#fff', 1, 'opacity="0.8"')}<circle cx="14" cy="-46" r="4" fill="${a}"/></g>`;
      case 'mic':
        return at(-20, P('M-2.5,-30 L2.5,-30 L3,10 L-3,10 Z', '#5a5a6a', '#2a2a3a', 1.2) + `<circle cy="-38" r="9" fill="${M}" stroke="#4a5565" stroke-width="1.6"/>` + line('M-6,-42 L6,-34 M-6,-34 L6,-42', '#7d8a9e', 1) + P('M-8,-28 L8,-28 L6,-24 L-6,-24 Z', a, ao, 1));
      case 'fan':
        return at(-30, P('M0,0 L-34,-40 C-20,-54 20,-54 34,-40 Z', '#fff', '#c9b8a6', 1.6) + P('M0,0 L-28,-34 C-16,-44 16,-44 28,-34 Z', a, null, 0, 'opacity="0.55"') + line('M0,0 L-24,-46 M0,0 L-8,-52 M0,0 L8,-52 M0,0 L24,-46', '#c9b8a6', 1) + `<circle r="3" fill="${G}"/>`);
      case 'wrench':
        return at(16, P('M-3,-60 L3,-60 L4,12 L-4,12 Z', M, '#4a5565', 1.6) + P('M-12,-76 C-12,-60 12,-60 12,-76 L6,-80 L6,-70 L-6,-70 L-6,-80 Z', M, '#4a5565', 1.8) + `<rect x="-5" y="-6" width="10" height="18" rx="2" fill="${a}" stroke="${ao}" stroke-width="1"/>`);
      case 'umbrella':
        return at(4, line('M0,14 L0,-100', '#5a4a3a', 3.2) + P('M-50,-92 C-44,-130 44,-130 50,-92 Q38,-100 25,-92 Q12,-100 0,-92 Q-12,-100 -25,-92 Q-38,-100 -50,-92 Z', g.u('acc'), ao, 2) +
          line('M0,-124 L-25,-92 M0,-124 L25,-92', S(a, -0.3), 1.8) + `<circle cy="-126" r="3" fill="${G}"/>` + line('M0,14 Q0,24 -8,24 Q-14,24 -14,18', '#5a4a3a', 4));
      case 'lantern':
        return at(0, line('M0,2 L0,-22', '#5a4a3a', 2.6) + `<circle cy="-38" r="24" fill="${a}" opacity="0.28"/>` + P('M-13,-52 L13,-52 L15,-22 L-15,-22 Z', '#ffe9a0', '#8a6a1a', 2) +
          `<rect x="-15" y="-56" width="30" height="6" rx="2" fill="#5a4a3a"/><rect x="-15" y="-24" width="30" height="5" rx="2" fill="#5a4a3a"/>` + P('M0,-46 C5,-40 4,-32 0,-30 C-4,-32 -5,-40 0,-46 Z', '#ff8a2a'));
      case 'brush':
        return at(20, P('M-2.5,-70 L2.5,-70 L3,12 L-3,12 Z', '#c8a46a', '#6a4a2a', 1.6) + `<rect x="-4" y="-76" width="8" height="8" fill="${M}"/>` + P('M-5,-76 C-8,-88 -3,-100 0,-104 C3,-100 8,-88 5,-76 Z', a, ao, 1.6));
      case 'trident':
        return at(5, P('M-2.5,-126 L2.5,-126 L3,22 L-3,22 Z', '#7a5230', '#3a2210', 1.4) +
          P('M-16,-150 L-13,-126 L13,-126 L16,-150 L9,-134 L4,-154 L0,-134 L-4,-154 L-9,-134 Z', G, '#9a6a10', 1.8) + `<circle cy="-122" r="4" fill="${a}"/>`);
      case 'cards':
        return `<g transform="translate(139 186)">${[-24, 0, 24].map((r, i) => `<g transform="rotate(${r})"><rect x="-11" y="-44" width="22" height="30" rx="3" fill="#fff" stroke="#5a5070" stroke-width="1.8"/>${i === 1 ? P('M0,-34 C-6,-40 -12,-30 0,-22 C12,-30 6,-40 0,-34 Z', '#e74c3c') : `<path d="M0,-36 l5,7 -5,7 -5,-7z" fill="${i ? '#2a2a3a' : '#e74c3c'}"/>`}</g>`).join('')}</g>`;
      case 'present':
        return `<g transform="translate(139 180)">${P('M-17,-16 L17,-16 L17,14 L-17,14 Z', g.u('acc'), ao, 2)}${P('M-3,-16 L3,-16 L3,14 L-3,14 Z', '#fff')}${P('M-17,-3 L17,-3 L17,3 L-17,3 Z', '#fff')}${P('M0,-16 C-10,-30 -20,-20 -8,-16 Z M0,-16 C10,-30 20,-20 8,-16 Z', '#fff', '#c9c9d6', 1.6)}</g>`;
      case 'racket':
        return at(18, P('M-3,-40 L3,-40 L3,12 L-3,12 Z', '#5a4a3a', '#2a1a10', 1.4) + `<ellipse cy="-66" rx="20" ry="26" fill="rgba(255,255,255,.35)" stroke="${a}" stroke-width="5"/>` +
          line('M-10,-86 L-10,-46 M0,-90 L0,-42 M10,-86 L10,-46 M-18,-72 L18,-72 M-18,-60 L18,-60', '#ddd', 1.6));
      case 'scroll':
        return at(-24, P('M-6,-48 L6,-48 L6,6 L-6,6 Z', '#f3e6c8', '#a08a5a', 1.6) + `<rect x="-10" y="-52" width="20" height="6" rx="3" fill="#8a5a33"/><rect x="-10" y="4" width="20" height="6" rx="3" fill="#8a5a33"/>` + `<rect x="-2" y="-40" width="4" height="36" fill="${a}" opacity="0.6"/>`);
      case 'orb':
        return `<g transform="translate(140 168)"><circle r="24" fill="${a}" opacity="0.25"/><circle r="15" fill="url(#${g.id('acc')})" stroke="${ao}" stroke-width="2"/><circle cx="-5" cy="-6" r="4.5" fill="#fff" opacity="0.9"/></g>`;
      case 'cup':
        return `<g transform="translate(140 182)">${P('M-13,-8 L13,-8 C13,6 7,12 0,12 C-7,12 -13,6 -13,-8 Z', '#fff', '#8a8aa0', 1.8)}${P('M13,-4 C21,-4 21,6 12,6', 'none', '#8a8aa0', 2.4)}<ellipse cx="0" cy="-8" rx="13" ry="3.4" fill="${a}"/>${line('M-4,-14 Q-8,-22 -3,-28 M4,-14 Q0,-22 5,-28', '#ffffff', 2, 'opacity="0.8"')}</g>`;
      case 'carrot':
        return at(28, P('M-9,-50 C-4,-52 4,-52 9,-50 L1,12 L-1,12 Z', '#ff8a2a', '#a04a10', 1.8) + line('M-5,-36 l5,2 M-4,-20 l5,2', '#c05a1a', 1.6) + P('M0,-50 C-12,-66 -10,-74 -4,-72 C-2,-62 2,-62 4,-72 C10,-74 12,-66 0,-50 Z', '#5cc46a', '#2e7a3a', 1.6));
      case 'bouquet':
        return at(-12, P('M-14,-30 L14,-30 L3,12 L-3,12 Z', '#fff6c4', '#c9a24a', 1.6) + [[-8, -38, '#ff6b9a'], [8, -38, '#ffd84a'], [0, -48, '#ff9ad0'], [-12, -50, '#b58cff'], [12, -50, '#ff6b9a']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}" stroke="${S(c, -0.4)}" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="2.4" fill="#fff6c4"/>`).join(''));
      case 'ball':
        return `<g transform="translate(150 186)"><circle r="15" fill="#fff" stroke="#3a3a4a" stroke-width="2"/><path d="M0,-6 l5.7,4.1 -2.2,6.7 -7,0 -2.2,-6.7z" fill="#3a3a4a"/>${line('M0,-6 L0,-15 M5.7,-1.9 L14,-4 M3.5,4.8 L8,12 M-3.5,4.8 L-8,12 M-5.7,-1.9 L-14,-4', '#3a3a4a', 1.6)}</g>`;
      case 'flag':
        return at(4, line('M0,14 L0,-112', '#8a8aa0', 3.4) + `<circle cy="-114" r="4" fill="${G}"/>` + P('M2,-108 C20,-116 34,-100 52,-106 L52,-74 C34,-68 20,-84 2,-76 Z', g.u('acc'), ao, 1.8) + P('M24,-98 l2.4,5 5.4,.6 -4,3.6 1.2,5.2 -5,-2.8 -5,2.8 1.2,-5.2 -4,-3.6 5.4,-.6z', '#fff'));
      case 'broom':
        return at(10, P('M-2.5,-110 L2.5,-110 L3,14 L-3,14 Z', '#8a5a33', '#4a2a10', 1.2) + P('M-4,14 C-16,24 -20,40 -18,48 L18,48 C20,40 16,24 4,14 Z', '#e0c070', '#8a6a1a', 1.6) + line('M-10,30 L-12,46 M0,28 L0,46 M10,30 L12,46', '#a08030', 1.2) + `<rect x="-6" y="10" width="12" height="6" fill="${a}"/>`);
      case 'bone':
        return at(24, P('M-4,-44 L4,-44 L4,-2 L-4,-2 Z', '#fffaf0', '#b8a890', 1.6) + [[-6, -48], [6, -48], [-6, 2], [6, 2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#fffaf0" stroke="#b8a890" stroke-width="1.6"/>`).join('') + P('M-3,-44 L3,-44 L3,-2 L-3,-2 Z', '#fffaf0'));
      case 'fish':
        return at(-60, P('M-30,0 C-20,-14 4,-14 14,0 C4,14 -20,14 -30,0 Z', '#7ab8e8', '#2a5a8a', 1.8) + P('M14,0 L28,-11 L26,0 L28,11 Z', '#5a9ad8', '#2a5a8a', 1.6) + `<circle cx="-20" cy="-3" r="3" fill="#fff"/><circle cx="-20" cy="-3" r="1.5" fill="#1a2a3a"/>` + line('M-10,-8 Q-6,0 -10,8', '#2a5a8a', 1.6) + line('M-16,-6 Q2,-12 8,-4', '#fff', 1.8, 'opacity="0.7"'));
      case 'acorn':
        return `<g transform="translate(140 180)">${P('M-11,-4 C-11,10 -5,17 0,19 C5,17 11,10 11,-4 Z', '#c8864a', '#6a3a1a', 1.8)}${P('M-14,-3 C-14,-12 -6,-16 0,-16 C6,-16 14,-12 14,-3 Z', '#8a5a33', '#4a2a10', 1.8)}${line('M-10,-8 L10,-8 M-12,-4 L12,-4', '#6a3a1a', 1.6)}${line('M0,-16 L2,-22', '#4a2a10', 2.6)}${line('M-6,2 Q-6,10 -2,14', '#fff1c1', 2, 'opacity="0.7"')}</g>`;
      case 'bamboo':
        return at(6, P('M-4,-120 L4,-120 L5,20 L-5,20 Z', '#7ac46a', '#2e6a2a', 1.8) + line('M-5,-84 L5,-84 M-5,-46 L5,-46 M-5,-8 L5,-8', '#2e6a2a', 2.4) + line('M-1,-116 L-1,16', '#c4f0a0', 1.6, 'opacity="0.8"') +
          P('M4,-100 C18,-110 28,-108 34,-104 C24,-98 14,-96 4,-96 Z', '#5cc46a', '#2e7a3a', 1.4) + P('M-4,-62 C-18,-72 -28,-70 -34,-66 C-24,-60 -14,-58 -4,-58 Z', '#5cc46a', '#2e7a3a', 1.4));
      default: return '';
    }
  }

  function shieldL(L, g) {
    if (!L.shield) return '';
    const a = L.accent, ao = S(a, -0.5);
    return `<g transform="translate(58 182)">${P('M-22,-26 L22,-26 L22,0 C22,18 0,30 0,30 C0,30 -22,18 -22,0 Z', g.u('metal'), '#4a5565', 2)}${P('M-16,-20 L16,-20 L16,0 C16,13 0,22 0,22 C0,22 -16,13 -16,0 Z', a, ao, 1.4)}${line('M0,-16 L0,18 M-12,-4 L12,-4', '#fff', 2.6, 'opacity="0.85"')}</g>`;
  }

  // ---------- レアリティの飾り（SR：金色、SSR：虹色） ----------
  // 足もとの魔法陣（体より先に描く）
  function tierGround(L) {
    if (L.tier === 'SSR') {
      const runes = [0, 45, 90, 135, 180, 225, 270, 315].map(a => {
        const r = a * Math.PI / 180, x = r1(100 + Math.cos(r) * 64), y = r1(225 + Math.sin(r) * 12.2);
        return P(`M${x},${r1(y - 4)} L${r1(x + 4)},${y} L${x},${r1(y + 4)} L${r1(x - 4)},${y} Z`, ['#ff7ac8', '#ffd84a', '#6ae0ff', '#b98cff'][a / 45 % 4]);
      }).join('');
      return `<ellipse cx="100" cy="225" rx="74" ry="14" fill="none" stroke="#ffd84a" stroke-width="4.4"/>` +
        `<ellipse cx="100" cy="225" rx="54" ry="9.6" fill="none" stroke="#ff9ad6" stroke-width="3"/>` +
        `<ellipse cx="100" cy="225" rx="64" ry="12.2" fill="none" stroke="#8ae6ff" stroke-width="2" stroke-dasharray="7 5"/>` + runes;
    }
    if (L.tier === 'SR') {
      return `<ellipse cx="100" cy="225" rx="66" ry="12.4" fill="none" stroke="#f6c945" stroke-width="4"/>` +
        `<ellipse cx="100" cy="225" rx="50" ry="8.8" fill="none" stroke="#fff3b0" stroke-width="2.4"/>`;
    }
    return '';
  }
  // まわりのキラキラ（2組を交互に光らせる）
  const star4 = (x, y, r, c) => P(`M${x},${y - r} L${r1(x + r * 0.3)},${r1(y - r * 0.3)} L${x + r},${y} L${r1(x + r * 0.3)},${r1(y + r * 0.3)} L${x},${y + r} L${r1(x - r * 0.3)},${r1(y + r * 0.3)} L${x - r},${y} L${r1(x - r * 0.3)},${r1(y - r * 0.3)} Z`, c) +
    `<circle cx="${x}" cy="${y}" r="${r1(r * 0.3)}" fill="#fff"/>`;
  function tierSparkle(L) {
    let A, B, cols;
    if (L.tier === 'SSR') {
      A = [[20, 14, 14], [180, 60, 11], [12, 126, 10], [186, 150, 14], [26, 192, 10]];
      B = [[176, 4, 12], [18, 66, 11], [188, 102, 10], [12, 172, 13], [172, 200, 10]];
      cols = ['#ffe066', '#ff9ad6', '#8ae6ff', '#ffe066', '#c9a8ff'];
    } else if (L.tier === 'SR') {
      A = [[20, 28, 12], [182, 128, 10]];
      B = [[180, 22, 10], [16, 148, 12]];
      cols = ['#ffe066', '#fff3b0'];
    } else return '';
    const set = (arr, k) => arr.map(([x, y, r], i) => star4(x, y, r, cols[(i + k) % cols.length])).join('');
    return `<g class="spkA">${set(A, 0)}</g><g class="spkB" display="none">${set(B, 2)}</g>`;
  }
  // 金のふち（袖口・マント・すそ）を使うか
  const fancy = L => L.tier === 'SR' || L.tier === 'SSR';
  // SSR のすその金のふち（服の形ごと）
  const HEM = {
    tunic: 'M63,190 C76,196 88,198 100,198 C112,198 124,196 137,190', armor: 'M62,198 C78,204 122,204 138,198', ninja: 'M63,190 C76,196 88,198 100,198 C112,198 124,196 137,190',
    gi: 'M63,190 C76,196 88,198 100,198 C112,198 124,196 137,190', hoodie: 'M63,190 C76,196 88,198 100,198 C112,198 124,196 137,190',
    robe: 'M56,206 C72,214 84,216 100,216 C116,216 128,214 144,206', kimono: 'M58,214 C72,222 86,224 100,224 C114,224 128,222 142,214',
    miko: 'M54,216 C70,222 84,224 100,224 C116,224 130,222 146,216', dress: 'M52,208 Q100,200 148,208', idol: 'M64,196 C80,202 120,202 136,196', apron: 'M52,208 Q100,200 148,208',
    coat: 'M56,208 C70,212 84,214 96,214 M104,214 C116,214 130,212 144,208', pirate: 'M56,208 C70,212 84,214 96,214 M104,214 C116,214 130,212 144,208',
    jacket: 'M63,190 C74,196 84,198 96,198 M104,198 C116,198 126,196 137,190', winter: 'M60,196 Q100,204 140,196', sailor: 'M74,140 L126,140',
  };
  function hemTrim(L, g) {
    if (L.tier !== 'SSR') return '';
    const d = HEM[L.outfitType] || HEM.tunic;
    if (L.outfitType === 'sailor' || L.outfitType === 'chef') return '';
    return line(d, '#9a6a10', 5.4) + line(d, g.u('gold'), 3.4);
  }
  // マントの留め金（SR 以上）
  function capeClasp(L, g) {
    if (!L.cape || !fancy(L)) return '';
    const one = `<circle cx="72" cy="146" r="7" fill="${g.u('gold')}" stroke="#9a6a10" stroke-width="1.8"/><circle cx="72" cy="146" r="3.4" fill="${L.accent}" stroke="${S(L.accent, -0.45)}" stroke-width="1"/><circle cx="70.5" cy="144.5" r="1.4" fill="#fff"/>`;
    return one + mir(one);
  }

  // ---------- 人のキャラ ----------
  function human(L, g) {
    let s = `<ellipse cx="100" cy="228" rx="54" ry="8" fill="rgba(0,0,0,.22)"/>` + tierGround(L);
    // 背中側（マント・羽・しっぽ・うしろ髪）は足より先に描く
    s += `<g class="breathe">${backLayer(L, g)}${hoodBack(L, g)}${hairBack(L, g)}</g>`;
    s += legs(L, g);
    s += `<g class="breathe">`;
    s += outfit(L, g) + hemTrim(L, g) + capeClasp(L, g);
    s += armL(L, g, {}) + shieldL(L, g);
    s += P('M91,126 L109,126 L109,142 C104,145 96,145 91,142 Z', L.skin, S(L.skin, -0.45), 1.6) + P('M91,128 L109,128 L109,134 C104,138 96,138 91,134 Z', S(L.skin, -0.15));
    s += `<g class="head">${horns(L)}${head(L, g)}${ears(L, g)}${hairFront(L, g)}${hat(L, g)}</g>`;
    s += mir(armL(L, g, { noHand: true }));
    s += prop(L, g);
    // 右手（持ち物の上から）
    if (L.prop === 'gauntlet') s += mir(P('M52,184 C48,190 50,200 60,201 C70,201 72,193 70,186 Z', g.u('metal'), '#5d6775', 1.8));
    else if (L.prop !== 'bow' && L.prop !== 'harp') s += P('M146,186 C149,192 147,199 140,200 C133,200 130,194 131,188 C132,184 142,182 146,186 Z', L.skin, S(L.skin, -0.45), 1.8);
    else s += P('M146,186 C149,192 147,199 140,200 C133,200 130,194 131,188 C132,184 142,182 146,186 Z', L.skin, S(L.skin, -0.45), 1.8);
    s += `</g>`;
    return s + tierSparkle(L);
  }

  // ---------- ロボット ----------
  function robot(L, g) {
    const M = g.u('out'), mo = S(L.outfit, -0.5), M2 = g.u('out2'), a = L.accent, glow = g.u('acc');
    let s = `<ellipse cx="100" cy="228" rx="54" ry="8" fill="rgba(0,0,0,.22)"/>` + tierGround(L);
    const leg = P('M80,186 L96,186 L95,210 L81,210 Z', M2, S(L.outfit2, -0.5), 1.8) + P('M72,208 L100,208 C102,214 102,222 98,226 L74,226 C70,222 70,214 72,208 Z', M, mo, 2) + line('M76,214 L96,214', S(L.outfit, 0.3), 1.4);
    s += leg + mir(leg);
    s += `<g class="breathe">`;
    if (L.wings) s += backLayer(L, g);
    if (L.cape) s += backLayer(Object.assign({}, L, { wings: null }), g);
    const arm = `<circle cx="60" cy="152" r="11" fill="${M2}" stroke="${S(L.outfit2, -0.5)}" stroke-width="1.8"/>` + P('M50,156 L64,156 L62,178 L52,178 Z', M, mo, 1.8) + `<circle cx="56" cy="180" r="6" fill="${M2}" stroke="${S(L.outfit2, -0.5)}" stroke-width="1.4"/>` + P('M48,184 C46,192 50,200 58,200 C66,200 68,192 64,184 Z', M, mo, 1.8);
    s += arm;
    s += P('M64,140 C64,134 70,132 76,132 L124,132 C130,132 136,134 136,140 L136,184 C136,192 130,196 124,196 L76,196 C70,196 64,192 64,184 Z', M, mo, 2.2);
    s += P('M74,142 L126,142 L124,168 L76,168 Z', M2, S(L.outfit2, -0.45), 1.4);
    s += `<circle cx="100" cy="155" r="12" fill="${a}" opacity="0.35"/><circle cx="100" cy="155" r="7.5" fill="${glow}" stroke="${S(a, -0.4)}" stroke-width="1.4"/><circle cx="97.5" cy="152.5" r="2.4" fill="#fff"/>`;
    s += line('M76,178 L124,178 M76,184 L124,184', S(L.outfit, -0.3), 1.6) + line('M70,142 Q68,166 72,188', '#fff', 2, 'opacity="0.45"');
    s += `<g class="head">`;
    s += line('M100,40 L100,12', S(L.outfit, -0.4), 4) + `<circle cx="100" cy="10" r="10" fill="${a}" opacity="0.35"/><circle cx="100" cy="10" r="6.5" fill="${glow}" stroke="${S(a, -0.4)}" stroke-width="1.4"/>`;
    const pod = P('M42,74 C36,74 34,80 34,88 C34,96 36,102 42,102 L50,102 L50,74 Z', M2, S(L.outfit2, -0.5), 1.8) + line('M38,82 L46,82 M38,88 L46,88 M38,94 L46,94', S(L.outfit2, -0.4), 1.2);
    s += pod + mir(pod);
    s += P('M50,58 C50,42 64,36 78,36 L122,36 C136,36 150,42 150,58 L150,108 C150,124 138,132 122,132 L78,132 C62,132 50,124 50,108 Z', M, mo, 2.4);
    s += line('M58,48 Q70,40 90,40', '#fff', 3, 'opacity="0.6"');
    if (L.hat && L.hat !== 'none' && L.hat !== 'helmet') s += `<g transform="translate(0 ${['crown', 'halo', 'tophat', 'chef'].includes(L.hat) ? 2 : -10})">${hat(L, g)}</g>`;
    s += P('M60,64 C60,58 64,56 70,56 L130,56 C136,56 140,58 140,64 L140,102 C140,108 136,110 130,110 L70,110 C64,110 60,108 60,102 Z', g.u('visor'), '#0a1020', 2);
    s += `<g class="eyes">`;
    if (L.eyes === 'happy') s += line('M74,88 Q82,76 90,88 M110,88 Q118,76 126,88', glow, 5.5);
    else s += `<rect x="72" y="72" width="18" height="22" rx="8" fill="${glow}"/><rect x="110" y="72" width="18" height="22" rx="8" fill="${glow}"/><rect x="75" y="75" width="6" height="7" rx="3" fill="#fff"/><rect x="113" y="75" width="6" height="7" rx="3" fill="#fff"/>`;
    s += `</g>`;
    s += line('M88,102 Q100,108 112,102', glow, 3, 'opacity="0.9"');
    s += `<ellipse cx="66" cy="116" rx="6" ry="3" fill="#ff8fa3" opacity="0.55"/><ellipse cx="134" cy="116" rx="6" ry="3" fill="#ff8fa3" opacity="0.55"/>`;
    s += `</g>`;
    s += mir(arm);
    s += prop(L, g);
    s += `</g>`;
    return s + tierSparkle(L);
  }

  // ---------- ねこ ----------
  function cat(L, g) {
    const F = g.u('skin'), fo = S(L.skin, -0.35), p1 = L.hair, p2 = L.eye === '#3a3030' ? '#3a3030' : (L.patch2 || '#3a3030');
    let s = `<ellipse cx="100" cy="228" rx="58" ry="8" fill="rgba(0,0,0,.22)"/>` + tierGround(L);
    s += `<g class="breathe">`;
    if (L.wings) s += backLayer(Object.assign({}, L, { tail: null, cape: null }), g);
    s += line('M146,206 C182,204 190,168 172,148 C166,142 172,134 180,140', fo, 12) + line('M146,206 C182,204 190,168 172,148 C166,142 172,134 180,140', p1, 8.5);
    s += P('M52,188 C52,160 74,148 100,148 C126,148 148,160 148,188 C148,212 128,222 100,222 C72,222 52,212 52,188 Z', F, fo, 2.2);
    s += P('M78,170 C78,160 90,156 100,156 C110,156 122,160 122,170 C122,196 112,212 100,212 C88,212 78,196 78,170 Z', '#fff', null, 0, 'opacity="0.7"');
    s += P('M118,172 C126,166 138,170 140,180 C134,186 124,186 118,180 Z', p2, null, 0, 'opacity="0.85"');
    const paw = P('M70,212 C64,212 60,218 62,224 C64,228 80,228 84,224 C86,218 80,212 70,212 Z', F, fo, 1.8) + line('M70,220 L70,226 M76,220 L76,226', fo, 1.2);
    s += paw + mir(paw);
    if (L.outfit) s += P('M66,166 Q100,184 134,166 L130,178 Q100,194 70,178 Z', L.outfit, S(L.outfit, -0.5), 1.8) + `<circle cx="100" cy="186" r="8" fill="${g.u('gold')}" stroke="#9a6a10" stroke-width="1.6"/>` + line('M96,186 L104,186', '#9a6a10', 1.4);
    const arm = P('M58,174 C50,180 50,194 58,198 C64,200 70,194 70,186 Z', F, fo, 1.8);
    s += arm + mir(arm);
    s += `<g class="head">`;
    s += P('M44,74 L48,16 L90,46 Z', p1, S(p1, -0.5), 2) + P('M52,62 L54,30 L78,48 Z', '#ffb3c6');
    s += P('M156,74 L152,16 L110,46 Z', p2, S(p2, -0.5), 2) + P('M148,62 L146,30 L122,48 Z', '#ffb3c6');
    s += P('M38,96 C38,58 66,40 100,40 C134,40 162,58 162,96 C162,128 136,146 100,146 C64,146 38,128 38,96 Z', F, fo, 2.4);
    s += P('M50,74 C58,50 84,42 98,46 C88,62 72,72 50,86 Z', p1, null, 0, 'opacity="0.95"') + P('M150,72 C142,52 122,44 108,46 C118,60 132,68 150,82 Z', p2, null, 0, 'opacity="0.95"');
    s += `<g class="eyes">`;
    for (const x of [78, 122]) s += `<ellipse cx="${x}" cy="98" rx="10" ry="12" fill="#7fd36f" stroke="#2a5a2a" stroke-width="1.4"/><ellipse cx="${x}" cy="100" rx="3" ry="10" fill="#1f2a1f"/><circle cx="${x - 3.5}" cy="93" r="3" fill="#fff"/><circle cx="${x + 3}" cy="105" r="1.4" fill="#fff"/>`;
    s += `</g>`;
    s += P('M95,114 L105,114 L100,120 Z', '#ff8fa3', '#c0506a', 1);
    s += line('M89,123 Q94.5,129 100,122 Q105.5,129 111,123', S(L.skin, -0.6), 2.2);
    s += line('M36,110 L70,114 M36,122 L70,120 M164,110 L130,114 M164,122 L130,120', '#b9a99a', 1.6);
    s += `<ellipse cx="64" cy="116" rx="8" ry="4.5" fill="#ff8fa3" opacity="0.4"/><ellipse cx="136" cy="116" rx="8" ry="4.5" fill="#ff8fa3" opacity="0.4"/>`;
    s += hat(L, g);
    s += `</g></g>`;
    return s + tierSparkle(L);
  }

  // ---------- どうぶつ（body: 'beast'） ----------
  // species で形が決まる。look の ear / snout / tail などで上書きできる。
  //   fur(毛の色) fur2(おなか・口もとの色) mark(もよう・耳の内側などの濃い色) eye(目の色)
  //   outfitType: collar / vest / armor / robe / none（服） scarf / cape / hat / prop / wings は人と同じ
  const SPECIES = {
    dog: { ear: 'floppy', snout: 'dog', tail: 'curl', belly: true },
    shiba: { ear: 'pointy', snout: 'dog', tail: 'curl', belly: true, cheeks: true },
    bear: { ear: 'round', snout: 'bear', tail: 'puff', belly: true },
    panda: { ear: 'round', snout: 'bear', tail: 'puff', patch: 'panda', darkLimbs: true },
    koala: { ear: 'fluffy', snout: 'koala', tail: 'none', belly: true },
    rabbit: { ear: 'long', snout: 'rabbit', tail: 'puff', belly: true },
    fox: { ear: 'pointy', snout: 'fox', tail: 'fluffy', belly: true, cheeks: true, earTip: true },
    wolf: { ear: 'pointy', snout: 'dog', tail: 'fluffy', belly: true, cheeks: true, brow: true },
    lion: { ear: 'round', snout: 'cat', tail: 'tuft', belly: true, mane: 'lion' },
    tiger: { ear: 'round', snout: 'cat', tail: 'stripe', belly: true, stripes: true, cheeks: true },
    penguin: { ear: 'none', snout: 'beak', tail: 'none', tux: true, arm: 'flipper', feet: 'bird' },
    owl: { ear: 'tuft', snout: 'beak', tail: 'feather', belly: 'feather', arm: 'wing', feet: 'bird', eyeRing: true },
    hamster: { ear: 'small', snout: 'hamster', tail: 'none', belly: true, puff: true },
    frog: { ear: 'none', snout: 'frog', tail: 'none', belly: true, frog: true },
    sheep: { ear: 'sheep', snout: 'sheep', tail: 'puff', wool: true },
    tanuki: { ear: 'round', snout: 'dog', tail: 'ringed', patch: 'mask', belly: true },
    dragon: { ear: 'fin', snout: 'dragon', tail: 'dragon', belly: 'scales', horns: 'dragon' },
    unicorn: { ear: 'pointy', snout: 'horse', tail: 'mane', mane: 'horse', horn: true },
    cat: { ear: 'pointy', snout: 'cat', tail: 'thin', belly: true },
  };
  const HEAD_B = 'M40,96 C40,58 68,40 100,40 C132,40 160,58 160,96 C160,128 134,146 100,146 C66,146 40,128 40,96 Z';
  const BODY_B = 'M56,190 C56,162 76,146 100,146 C124,146 144,162 144,190 C144,214 126,223 100,223 C74,223 56,214 56,190 Z';

  function beast(L, g) {
    const sp = Object.assign({}, SPECIES[L.species] || SPECIES.dog, L.parts || {});
    const F = g.u('fur'), fc = L.fur, fo = S(fc, -0.5), F2 = g.u('fur2'), f2 = L.fur2, f2o = S(f2, -0.4);
    const M = g.u('mark'), mk = L.mark, mo = S(mk, -0.45);
    const ink = '#2a1c26';
    const ex = sp.frog ? 72 : 78, ey = sp.frog ? 58 : 98;   // 左目の場所
    let s = `<ellipse cx="100" cy="228" rx="58" ry="8" fill="rgba(0,0,0,.22)"/>` + tierGround(L);
    s += `<g class="breathe">`;
    // うしろ：羽・マント
    if (L.wings) s += backLayer(Object.assign({}, L, { tail: null, cape: null, scarf: null }), g);
    if (L.cape) s += backLayer(Object.assign({}, L, { tail: null, wings: null, scarf: null }), g);
    // しっぽ
    const thick = (d, c, w) => line(d, S(c, -0.5), w + 3.6) + line(d, c, w);
    switch (sp.tail) {
      case 'curl': s += thick('M136,200 C162,202 172,178 158,164 C146,154 132,166 142,176 C148,182 156,176 154,168', fc, 11) + line('M148,186 C156,184 160,176 158,170', f2, 3.4); break;
      case 'fluffy': s += P('M128,204 C170,214 198,182 186,136 C178,162 162,180 132,186 Z', F, fo, 2) + P('M186,136 C196,150 196,166 190,176 C182,164 180,150 186,136 Z', L.tailTip || f2, f2o, 1.6); break;
      case 'puff': s += `<circle cx="146" cy="206" r="14" fill="${F2}" stroke="${f2o}" stroke-width="2"/>`; break;
      case 'thin': s += thick('M138,206 C172,206 182,176 168,156 C162,148 168,140 176,146', fc, 8.5); break;
      case 'tuft': s += thick('M138,206 C170,208 180,186 176,166', fc, 7.5) + `<circle cx="176" cy="160" r="10" fill="${M}" stroke="${mo}" stroke-width="2"/>`; break;
      case 'stripe': s += thick('M138,206 C172,206 182,176 168,156 C162,148 168,140 176,146', fc, 9.5) + line('M152,204 l3,-8 M166,194 l8,-3 M172,174 l8,2', mk, 3.4); break;
      case 'ringed':
        s += P('M126,206 C166,220 196,192 186,150 C176,174 160,186 130,188 Z', F, fo, 2);
        s += line('M150,206 C154,200 156,194 156,188 M170,198 C170,190 168,184 166,180 M184,178 C180,174 176,170 172,168', mk, 5.5);
        break;
      case 'dragon': s += P('M124,206 C162,222 190,202 194,170 L184,176 L186,162 L174,172 C166,188 148,194 126,192 Z', F, fo, 2) + P('M148,196 l6,-10 4,8 M164,192 l8,-10 2,10', M, mo, 1.4); break;
      case 'feather': for (const [x2, y2] of [[132, 230], [150, 226], [164, 216]]) s += P(lock(128, 200, x2, y2, 14, 3), M, mo, 1.8); break;
      case 'mane': {
        const cs = L.maneColors || [L.mark];
        [[130, 196, 172, 232, 18, -10], [132, 192, 186, 214, 16, -14], [130, 188, 190, 186, 14, -12]].forEach((a, i) => { s += P(lock(...a), cs[i % cs.length], S(cs[i % cs.length], -0.45), 1.8); });
        break;
      }
    }
    // 足
    const limb = sp.darkLimbs ? M : F, lo = sp.darkLimbs ? mo : fo;
    const foot = sp.feet === 'bird'
      ? P('M60,224 L66,214 L74,212 L82,214 L88,224 L80,222 L74,228 L68,222 Z', '#f5a623', '#a0601a', 1.8)
      : P('M72,208 C62,208 58,216 60,223 C62,229 82,229 86,223 C88,215 82,208 72,208 Z', limb, lo, 2) + `<ellipse cx="73" cy="224" rx="7" ry="3" fill="${sp.darkLimbs ? S(mk, 0.25) : f2}"/>`;
    s += foot + mir(foot);
    // 体
    if (sp.wool) {
      s += [[64, 176], [62, 200], [80, 216], [100, 220], [120, 216], [138, 200], [136, 176], [100, 160], [76, 160], [124, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="${F2}" stroke="${f2o}" stroke-width="2"/>`).join('');
      s += P('M70,180 C70,166 84,158 100,158 C116,158 130,166 130,180 C130,204 118,214 100,214 C82,214 70,204 70,180 Z', F2);
    } else {
      s += P(BODY_B, sp.tux ? M : F, sp.tux ? mo : fo, 2.4);
      if (sp.tux) s += P('M72,180 C72,160 86,152 100,152 C114,152 128,160 128,180 C128,206 116,218 100,218 C84,218 72,206 72,180 Z', F2, null);
      else if (sp.belly) s += P('M80,180 C80,164 90,158 100,158 C110,158 120,164 120,180 C120,202 112,214 100,214 C88,214 80,202 80,180 Z', F2, null);
      if (sp.belly === 'scales') s += line('M84,172 Q100,178 116,172 M82,186 Q100,192 118,186 M84,200 Q100,206 116,200', f2o, 2.4);
      if (sp.belly === 'feather') s += [[92, 170], [108, 170], [100, 182], [90, 194], [110, 194], [100, 205]].map(([x, y]) => line(`M${x - 5},${y - 3} L${x},${y + 2} L${x + 5},${y - 3}`, S(f2, -0.3), 2.2)).join('');
      if (sp.stripes) s += line('M60,176 L72,180 M58,192 L72,194 M62,206 L74,204 M140,176 L128,180 M142,192 L128,194 M138,206 L126,204', mk, 4);
    }
    // 服
    const C = g.u('out'), O = S(L.outfit || '#888888', -0.5), a = L.accent, ao = S(a, -0.45);
    switch (L.outfitType) {
      case 'vest': {
        const pn = 'M60,176 C62,158 76,150 92,150 L95,212 C80,212 66,206 60,194 Z';
        s += P(pn, C, O, 2) + mir(P(pn, C, O, 2));
        s += line('M92,152 L95,210', a, 3) + line('M108,152 L105,210', a, 3);
        s += [168, 184, 198].map(y => `<circle cx="88" cy="${y}" r="2.8" fill="${g.u('gold')}" stroke="#9a6a10" stroke-width="1"/>`).join('');
        break;
      }
      case 'armor':
        s += P('M64,166 C68,152 84,148 100,148 C116,148 132,152 136,166 L132,200 C122,210 78,210 68,200 Z', g.u('metal'), '#5d6775', 2.2);
        s += P('M76,160 C84,154 116,154 124,160 L122,190 C112,196 88,196 78,190 Z', C, O, 1.8);
        s += `<circle cx="100" cy="174" r="8" fill="${g.u('gold')}" stroke="#9a6a10" stroke-width="1.6"/><circle cx="100" cy="174" r="4" fill="${a}"/>` + line('M70,166 Q74,180 72,194', '#fff', 2.4, 'opacity="0.6"');
        s += `<rect x="64" y="200" width="72" height="8" rx="3" fill="${S(L.outfit || '#888888', -0.4)}" stroke="${O}" stroke-width="1.4"/><rect x="93" y="198" width="14" height="12" rx="2" fill="${g.u('gold')}" stroke="#9a6a10" stroke-width="1.4"/>`;
        break;
      case 'robe':
        s += P('M58,158 C70,150 84,148 100,148 C116,148 130,150 142,158 L152,222 C130,230 70,230 48,222 Z', C, O, 2.2);
        s += P('M48,222 C70,230 130,230 152,222 L150,212 C128,220 72,220 50,212 Z', a, ao, 1.6);
        s += P('M93,150 L100,226 L107,150 Z', a, ao, 1.4) + fold2(L);
        break;
      case 'collar':
        s += P('M62,154 Q100,176 138,154 L136,166 Q100,188 64,166 Z', a, ao, 1.8);
        s += `<circle cx="100" cy="178" r="8" fill="${g.u('gold')}" stroke="#9a6a10" stroke-width="1.6"/>` + line('M95,179 L105,179', '#9a6a10', 1.6);
        break;
    }
    if (L.outfitType && L.outfitType !== 'collar' && L.outfitType !== 'none') s += hemTrim(Object.assign({}, L, { outfitType: L.outfitType === 'robe' ? 'miko' : 'armor' }), g);
    if (L.scarf) s += P('M60,152 C80,168 120,168 140,152 L141,164 C120,182 80,182 59,164 Z', L.scarf, S(L.scarf, -0.45), 1.8) + P('M116,172 L128,198 L116,200 L108,176 Z', L.scarf, S(L.scarf, -0.45), 1.6);
    s += capeClasp(L, g);
    // 腕（左）
    const armOf = () => {
      if (sp.arm === 'flipper') return P('M62,160 C46,170 38,192 44,206 C54,202 64,190 70,176 Z', sp.tux ? M : F, sp.tux ? mo : fo, 2);
      if (sp.arm === 'wing') return P('M62,158 C44,166 38,190 42,208 L50,202 L52,210 L58,200 L62,206 C68,192 70,176 68,164 Z', M, mo, 2) + line('M54,176 L50,196 M62,174 L58,196', S(mk, 0.25), 2);
      return P('M62,166 C50,172 48,192 56,200 C63,205 72,198 72,188 Z', limb, lo, 2) + `<ellipse cx="58" cy="198" rx="5" ry="3" fill="${sp.darkLimbs ? S(mk, 0.25) : f2}"/>`;
    };
    s += armOf();
    // 頭
    s += `<g class="head">`;
    if (sp.mane === 'lion') {
      const n = 18, pt = (k, rx, ry) => { const t = k / n * Math.PI * 2; return `${r1(100 + Math.cos(t) * rx)},${r1(94 + Math.sin(t) * ry)}`; };
      let d = 'M' + pt(0, 70, 64);
      for (let i = 0; i < n; i++) d += ` Q${pt(i + 0.5, 88, 82)} ${pt(i + 1, 70, 64)}`;
      s += P(d + ' Z', M, mo, 2.2);
      s += `<circle cx="100" cy="94" r="64" fill="${S(mk, 0.2)}"/>`;
    }
    const earBack = () => {
      switch (sp.ear) {
        case 'pointy': return P('M46,84 L50,20 L94,48 Z', F, fo, 2.2) + P('M55,70 L57,36 L82,51 Z', L.earIn || '#ffb8c8') + (sp.earTip ? P('M50,20 L52,40 L66,30 Z', M) : '');
        case 'round': return sp.patch === 'panda' ? `<circle cx="54" cy="52" r="18" fill="${M}" stroke="${mo}" stroke-width="2.2"/>`
          : `<circle cx="54" cy="52" r="18" fill="${F}" stroke="${fo}" stroke-width="2.2"/><circle cx="55" cy="54" r="9" fill="${L.earIn || S(fc, -0.25)}"/>`;
        case 'small': return `<circle cx="60" cy="50" r="13" fill="${F}" stroke="${fo}" stroke-width="2"/><circle cx="61" cy="52" r="6.5" fill="${L.earIn || '#ffb8c8'}"/>`;
        case 'fluffy': return `<circle cx="46" cy="64" r="26" fill="${F}" stroke="${fo}" stroke-width="2.2"/><circle cx="47" cy="66" r="15" fill="${F2}"/>`;
        case 'long': return `<ellipse cx="72" cy="12" rx="14" ry="40" fill="${F}" stroke="${fo}" stroke-width="2.2" transform="rotate(-10 72 12)"/><ellipse cx="72" cy="16" rx="7" ry="29" fill="${L.earIn || '#ffb8c8'}" transform="rotate(-10 72 16)"/>`;
        case 'tuft': return P('M48,74 L38,24 L82,50 Z', F, fo, 2.2) + P('M50,62 L45,36 L70,52 Z', M);
        case 'sheep': return `<ellipse cx="36" cy="92" rx="18" ry="9" fill="${F}" stroke="${fo}" stroke-width="2" transform="rotate(24 36 92)"/><ellipse cx="38" cy="92" rx="10" ry="4.5" fill="${L.earIn || '#ffb8c8'}" transform="rotate(24 38 92)"/>`;
        case 'fin': return P('M46,92 L10,64 L22,86 L6,92 L22,100 L12,112 L46,108 Z', M, mo, 2);
        default: return '';
      }
    };
    const eb = earBack();
    s += eb + mir(eb);
    if (sp.frog) { const bump = `<circle cx="${ex}" cy="${ey}" r="22" fill="${F}" stroke="${fo}" stroke-width="2.2"/>`; s += bump + mir(bump); }
    s += P(HEAD_B, sp.tux ? M : F, sp.tux ? mo : fo, 2.4);
    if (sp.frog) { const bump = `<circle cx="${ex}" cy="${ey}" r="20" fill="${F}"/>`; s += bump + mir(bump); }
    // 顔のもよう
    if (sp.tux) s += P('M52,106 C52,82 70,70 86,78 C94,82 100,88 100,88 C100,88 106,82 114,78 C130,70 148,82 148,106 C148,130 128,142 100,142 C72,142 52,130 52,106 Z', F2);
    if (sp.cheeks) { const ck = P('M42,104 C46,128 66,142 90,144 C84,134 80,124 80,114 C68,116 54,112 42,104 Z', F2); s += ck + mir(ck); }
    if (sp.puff) { const pf = `<circle cx="58" cy="118" r="20" fill="${F2}"/>`; s += pf + mir(pf); }
    if (sp.stripes) s += line('M100,44 L100,62 M86,46 L89,60 M114,46 L111,60', mk, 4.4) + line('M42,92 L56,96 M44,106 L58,106', mk, 4) + mir(line('M42,92 L56,96 M44,106 L58,106', mk, 4));
    if (sp.patch === 'panda') { const pt = `<ellipse cx="${ex - 1}" cy="${ey + 2}" rx="15" ry="18" fill="${M}" transform="rotate(28 ${ex - 1} ${ey + 2})"/>`; s += pt + mir(pt); }
    if (sp.patch === 'mask') { const pt = P(`M44,${ey - 2} C54,${ey - 16} 78,${ey - 14} 94,${ey - 2} C96,${ey + 6} 92,${ey + 14} 84,${ey + 14} C70,${ey + 14} 56,${ey + 12} 44,${ey + 6} Z`, M); s += pt + mir(pt); }
    if (sp.eyeRing) { const rg = `<circle cx="${ex}" cy="${ey}" r="21" fill="${F2}" stroke="${f2o}" stroke-width="2"/>`; s += rg + mir(rg) + P('M74,70 L100,86 L126,70', 'none', M, 5); }
    if (sp.wool) s += [[60, 62, 16], [76, 48, 18], [100, 42, 20], [124, 48, 18], [140, 62, 16], [88, 62, 14], [112, 62, 14]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${F2}" stroke="${f2o}" stroke-width="2"/>`).join('') + P('M66,70 Q100,52 134,70 Q100,62 66,70 Z', F2);
    if (sp.mane === 'horse') {
      const cs = L.maneColors || [L.mark];
      [[104, 38, 66, 84, 26, -12], [112, 40, 150, 100, 26, 12], [120, 44, 166, 136, 22, 10], [96, 40, 84, 76, 18, -6]].forEach((a, i) => { s += P(lock(...a), cs[i % cs.length], S(cs[i % cs.length], -0.45), 1.8); });
    }
    // 目
    const eye = () => {
      const t = L.eyes || 'round', ec = L.eye || '#3a2a2a', dk = S(ec, -0.65);
      if (t === 'happy') return line(`M${ex - 10},${ey + 3} Q${ex},${ey - 10} ${ex + 10},${ey + 3}`, ink, 4.6);
      let e = `<ellipse cx="${ex}" cy="${ey}" rx="10" ry="12" fill="${dk}"/>` + `<ellipse cx="${ex}" cy="${ey + 4}" rx="7.4" ry="7" fill="${ec}"/>`;
      e += PX ? `<rect x="${ex - 6.5}" y="${ey - 9}" width="7" height="7" fill="#fff"/><rect x="${ex + 2}" y="${ey + 4}" width="3.6" height="3.6" fill="#fff"/>`
        : `<circle cx="${ex - 3.5}" cy="${ey - 5}" r="3.6" fill="#fff"/><circle cx="${ex + 3.6}" cy="${ey + 5.4}" r="1.8" fill="#fff"/>`;
      if (t === 'star') e += P(`M${ex - 3},${ey - 9} l1.6,3.4 3.6,.5 -2.7,2.4 .8,3.6 -3.3,-1.8 -3.3,1.8 .8,-3.6 -2.7,-2.4 3.6,-.5z`, '#fff');
      if (t === 'sleepy') e += P(`M${ex - 13},${ey - 14} L${ex + 13},${ey - 14} L${ex + 13},${ey - 1} C${ex + 6},${ey - 4} ${ex - 6},${ey - 4} ${ex - 13},${ey} Z`, sp.patch === 'panda' ? mk : (sp.tux ? f2 : fc)) + line(`M${ex - 12},${ey} C${ex - 5},${ey - 4} ${ex + 6},${ey - 4} ${ex + 12},${ey - 1}`, ink, 3.4);
      if (t === 'sharp' || sp.brow) e += line(`M${ex - 13},${ey - 14} L${ex + 10},${ey - 8}`, ink, 3.8);
      return e;
    };
    s += `<g class="eyes">${eye()}${mir(eye())}</g>`;
    // 口もと
    const nose = (y, w) => `<ellipse cx="100" cy="${y}" rx="${w}" ry="${r1(w * 0.72)}" fill="#2a2026"/><ellipse cx="${r1(100 - w * 0.3)}" cy="${r1(y - w * 0.25)}" rx="${r1(w * 0.32)}" ry="${r1(w * 0.22)}" fill="#fff" opacity="0.85"/>`;
    const smile = (y) => line(`M100,${y - 6} L100,${y} M91,${y + 1} Q95.5,${y + 6} 100,${y} Q104.5,${y + 6} 109,${y + 1}`, S(fc, -0.6), 2.4);
    const tongue = (y) => L.mouth === 'open' ? P(`M95,${y + 3} Q100,${y + 13} 105,${y + 3} Z`, '#ff7a8a', '#b8423e', 1.2) : '';
    switch (sp.snout) {
      case 'dog': s += P('M78,120 C78,108 89,104 100,104 C111,104 122,108 122,120 C122,131 111,137 100,137 C89,137 78,131 78,120 Z', F2, null) + nose(112, 8) + smile(124) + tongue(124); break;
      case 'bear': s += P('M76,121 C76,108 88,104 100,104 C112,104 124,108 124,121 C124,133 112,139 100,139 C88,139 76,133 76,121 Z', F2, null) + nose(113, 9) + smile(126) + tongue(126); break;
      case 'koala': s += `<ellipse cx="100" cy="114" rx="11" ry="15" fill="#3a3036"/><ellipse cx="96" cy="107" rx="3.4" ry="4" fill="#fff" opacity="0.7"/>` + smile(134); break;
      case 'fox': s += nose(114, 6) + smile(124) + tongue(124); break;
      case 'cat': s += P('M94,113 L106,113 L100,120 Z', '#ff8fa3', '#c0506a', 1.2) + smile(126) + line('M40,112 L68,116 M40,124 L68,122', S(fc, -0.35), 2) + mir(line('M40,112 L68,116 M40,124 L68,122', S(fc, -0.35), 2)) + tongue(126); break;
      case 'rabbit': s += P('M95,113 L105,113 L100,118 Z', '#ff8fa3', '#c0506a', 1.2) + line('M100,118 L100,122 M93,124 Q96.5,127 100,122 Q103.5,127 107,124', S(fc, -0.5), 2.2) + `<rect x="96.5" y="123" width="7" height="7" rx="1.5" fill="#fff" stroke="#c9c0d0" stroke-width="1.2"/>`; break;
      case 'beak': s += P('M86,110 Q100,102 114,110 L100,130 Z', '#f5a623', '#a0601a', 1.8) + line('M90,114 Q100,118 110,114', '#a0601a', 1.8); break;
      case 'hamster': s += P('M96,112 L104,112 L100,116 Z', '#ff8fa3', '#c0506a', 1.2) + line('M100,116 L100,119 M94,121 Q97,124 100,119 Q103,124 106,121', S(fc, -0.5), 2.2); break;
      case 'frog': s += line('M64,112 Q100,138 136,112', S(fc, -0.55), 3.6) + `<circle cx="94" cy="102" r="2.2" fill="${S(fc, -0.5)}"/><circle cx="106" cy="102" r="2.2" fill="${S(fc, -0.5)}"/>` + (L.mouth === 'open' ? P('M80,120 Q100,136 120,120 Q100,128 80,120 Z', '#ff7a8a') : ''); break;
      case 'sheep': s += P('M93,112 Q100,108 107,112 Q104,118 100,118 Q96,118 93,112 Z', '#3a3036') + smile(126); break;
      case 'dragon': s += `<ellipse cx="100" cy="120" rx="22" ry="14" fill="${F2}"/><ellipse cx="93" cy="114" rx="2.4" ry="3" fill="${S(fc, -0.55)}"/><ellipse cx="107" cy="114" rx="2.4" ry="3" fill="${S(fc, -0.55)}"/>` + line('M90,126 Q100,132 110,126', S(fc, -0.55), 2.4) + P('M103.5,127.5 l2,4.5 1.8,-5 z', '#fff', S(fc, -0.4), 0.8); break;
      case 'horse': s += `<ellipse cx="100" cy="122" rx="25" ry="17" fill="${F2}"/><ellipse cx="91" cy="119" rx="3" ry="4" fill="${S(f2, -0.5)}"/><ellipse cx="109" cy="119" rx="3" ry="4" fill="${S(f2, -0.5)}"/>` + line('M90,131 Q100,136 110,131', S(f2, -0.55), 2.4); break;
    }
    // ほっぺ
    const bl = `<ellipse cx="${ex - 18}" cy="${ey + 18}" rx="8" ry="4.5" fill="#ff8fa3" opacity="0.5"/>`;
    if (!sp.frog) s += bl + mir(bl);
    // 角
    if (sp.horn) s += P('M92,46 L100,-6 L108,46 Z', g.u('gold'), '#9a6a10', 2) + line('M94,34 L106,30 M96,20 L104,16 M98,6 L102,4', '#c98a10', 2.2);
    if (sp.horns || L.horns) s += `<g transform="translate(0 8)">${horns(Object.assign({}, L, { horns: L.horns || sp.horns }))}</g>`;
    if (L.face === 'glasses') s += `<g fill="rgba(200,230,255,.25)" stroke="#3a3050" stroke-width="3"><circle cx="${ex}" cy="${ey}" r="15"/><circle cx="${200 - ex}" cy="${ey}" r="15"/></g>` + line(`M${ex + 15},${ey - 1} Q100,${ey - 5} ${185 - ex},${ey - 1}`, '#3a3050', 2.6);
    if (sp.ear === 'floppy') {
      const fl = P('M54,50 C30,46 16,74 20,104 C22,122 38,130 46,118 C54,104 56,80 66,60 Z', M, mo, 2.2);
      s += fl + mir(fl);
    }
    // 帽子：人の頭より少し大きいので、ひろげてのせる
    if (L.hat && L.hat !== 'none') s += `<g transform="translate(100 -36.7) scale(1.15) translate(-100 36.7)">${hat(L, g)}</g>`;
    s += `</g>`;
    s += prop(L, g);
    s += mir(armOf());
    s += `</g>`;
    return s + tierSparkle(L);
  }
  const fold2 = L => line('M80,176 Q74,198 66,218 M120,176 Q126,198 134,218', S(L.outfit || '#888888', -0.3), 1.6, 'opacity="0.7"');

  // ---------- 全体 ----------
  Art.char = function (look, opt = {}) {
    const L = Object.assign({ body: 'human', hairStyle: 'short', eyes: 'round', outfitType: 'tunic', hat: 'none', prop: 'none', mouth: 'smile', skin: '#ffe0c8', hair: '#5a3a2a', eye: '#3b6fd8', outfit: '#4a7fd8', accent: '#f2c94c' }, look);
    if (L.hat === 'catEars') { L.ears = 'cat'; L.hat = 'none'; }
    if (L.hat === 'bunnyEars') { L.ears = 'bunny'; L.hat = 'none'; }
    if (L.hat === 'horns') { L.horns = 'dragon'; L.hat = 'none'; }
    L.outfit2 = L.outfit2 || (['jacket', 'coat', 'pirate'].includes(L.outfitType) ? '#f6f2ea' : S(L.outfit, 0.45));
    L.legs = L.legs || S(L.outfit, -0.35);
    L.boots = L.boots || '#6b4a32';
    L.hair2 = L.hair2 || S(L.hair, -0.12);
    if (L.body === 'beast') {
      L.fur = L.fur || '#c8864a';
      L.fur2 = L.fur2 || '#fff4e4';
      L.mark = L.mark || S(L.fur, -0.4);
      if (!look.outfit) L.outfit = L.accent;
    }
    PX = !!opt.pixel;
    const pre = 'q' + (++UID).toString(36) + '_';
    const g = { id: n => pre + n, u: n => `url(#${pre}${n})` };
    const defs = [
      cel(g.id('hair'), L.hair, { hi: 0.2, sh: -0.2, a: 0.14, b: 0.7, x2: 0.7, y2: 1 }),
      lin(g.id('hair2'), S(L.hair2, 0.1), S(L.hair2, -0.25)),
      cel(g.id('out'), L.outfit),
      cel(g.id('out2'), L.outfit2, { hi: 0.18, sh: -0.14 }),
      lin(g.id('skin'), S(L.skin, 0.1), S(L.skin, -0.08)),
      cel(g.id('fur'), L.fur || L.skin, { hi: 0.22, sh: -0.12, a: 0.14, b: 0.8, x2: 1, y2: 1 }),
      cel(g.id('fur2'), L.fur2 || '#fff8ee', { hi: 0.3, sh: -0.07, a: 0.1, b: 0.82, x2: 1, y2: 1 }),
      cel(g.id('mark'), L.mark || '#3a3036', { hi: 0.18, sh: -0.18, a: 0.14, b: 0.8, x2: 1, y2: 1 }),
      lin(g.id('iris'), S(L.eye, -0.45), S(L.eye, 0.35), { mid: L.eye }),
      lin(g.id('metal'), '#f6f9fc', '#8e9cb0', { mid: '#cfd8e4' }),
      lin(g.id('gold'), '#fff3b0', '#c98a10', { mid: '#f6c945' }),
      cel(g.id('boots'), L.boots, { hi: 0.22, sh: -0.25 }),
      lin(g.id('acc'), S(L.accent, 0.45), S(L.accent, -0.2)),
      cel(g.id('cape'), L.cape || '#b33a3a', { hi: 0.16, sh: -0.24, a: 0.12, b: 0.6 }),
      lin(g.id('visor'), '#2a3c5c', '#0e1628'),
      lin(g.id('flame'), '#fff3a0', '#e0401a', { mid: '#ff9a2a' }),
      lin(g.id('dark'), '#c8a0ff', '#2a0a4a', { mid: '#6a2ab8' }),
    ].join('');
    let inner;
    if (L.body === 'robot') inner = robot(L, g);
    else if (L.body === 'cat') inner = cat(L, g);
    else if (L.body === 'beast') inner = beast(L, g);
    else inner = human(L, g);
    let aura = '';
    if (opt.aura) {
      const c = opt.aura === 'SSR' ? '#ffe680' : opt.aura === 'SR' ? '#ffd27a' : '#bfe0ff';
      aura = `<radialGradient id="${pre}aura"><stop offset="0" stop-color="${c}" stop-opacity="0.85"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="100" cy="120" r="120" fill="url(#${pre}aura)"/>`;
    }
    const cls = 'chr' + (opt.cls ? ' ' + opt.cls : '') + (opt.still ? ' still' : '');
    return `<svg class="${cls}" viewBox="0 -34 200 272" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${aura}${inner}</svg>`;
  };
})();
