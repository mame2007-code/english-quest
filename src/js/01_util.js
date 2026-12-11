'use strict';
// ===== 小さな便利関数 =====
const U = {
  $(sel, root) { return (root || document).querySelector(sel); },
  $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); },
  esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  rand(a, b) { return a + Math.random() * (b - a); },
  randInt(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
  pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
  shuffle(arr, rnd) {
    const r = rnd || Math.random;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },
  clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
  // 文字列から短いID（問題の記録用。問題文が同じなら同じIDになる）
  hash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
  },
  // 同じ種(seed)なら同じ順番になる乱数（デイリーの単語を全員同じにするため）
  seeded(seed) {
    let s = parseInt(U.hash(String(seed)), 36) | 0;
    return () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
  today() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  },
  fmtSec(sec) {
    sec = Math.max(0, sec || 0);
    if (sec < 60) return sec.toFixed(1) + '秒';
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + '分' + String(s).padStart(2, '0') + '秒';
  },
  fmtPlay(sec) {
    const m = Math.floor((sec || 0) / 60);
    const h = Math.floor(m / 60);
    return h > 0 ? `${h}時間${m % 60}分` : `${m}分`;
  },
  pct(ok, n) { return n ? Math.round(ok / n * 100) + '%' : '―'; },
  sleep(ms) { return new Promise(r => setTimeout(r, ms)); },
  // 足りない項目だけをうめる（アップデートで項目が増えても古いセーブが使えるように）
  fillDefaults(target, defaults) {
    for (const k of Object.keys(defaults)) {
      const dv = defaults[k];
      if (target[k] === undefined || target[k] === null) {
        target[k] = JSON.parse(JSON.stringify(dv));
      } else if (dv && typeof dv === 'object' && !Array.isArray(dv) && typeof target[k] === 'object') {
        U.fillDefaults(target[k], dv);
      }
    }
    return target;
  },
  // 問題文の書き方 → HTML
  //   ( ) → 空欄、(①) → 番号つき空欄、**語** → 太字、__語__ → 下線、改行 → <br>
  fmt(s) {
    let h = U.esc(s);
    h = h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    h = h.replace(/__(.+?)__/g, '<u>$1</u>');
    h = h.replace(/\(\s*\)/g, '<span class="blank">　　　</span>');
    h = h.replace(/\(\s*([①②③④⑤⑥⑦⑧⑨])\s*\)/g, '<span class="blank num">$1</span>');
    h = h.replace(/\n/g, '<br>');
    return h;
  },
  // 英語の答えをくらべるための形にそろえる
  normAnswer(s) {
    return String(s || '')
      .normalize('NFKC')                    // 全角の英字（ｄｏｎ’ｔ など）を半角に
      .replace(/[’‘`´]/g, "'")
      .replace(/[　\s]+/g, ' ')
      .trim()
      .replace(/[.。!?！？,，]+$/g, '')
      .toLowerCase();
  },
  num(n) { return Math.round(n).toLocaleString('ja-JP'); },
};
