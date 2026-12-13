'use strict';
// ===== 英文の読み上げ（ブラウザの音声読み上げを使う。使えない端末ではボタンを出さない） =====
// できるだけネイティブに近い声になるように：
//  ・端末にある英語の声に点数をつけて、いちばん自然な声をえらぶ
//    （Edge の「Natural」、Apple の「Premium／Enhanced」、Google の声 など。古い機械っぽい声やおもしろ声は使わない）
//  ・会話は話し手ごとに区切って読む（「Mother:」「A:」「(On the phone)」「—」「=」は読まない）
//  ・「May 5」は「May fifth」のように、英語らしい読み方に直す
//  ・アカウント画面で、声と速さを自分でえらべる（opt.voiceName・opt.voiceSlow）
const Voice = {
  ok: typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined',
  voices: [],
  loaded: false,

  init() {
    if (!this.ok) return;
    const load = () => {
      const vs = speechSynthesis.getVoices() || [];
      if (vs.length) { this.voices = vs; this.loaded = true; }
    };
    load();
    try { speechSynthesis.addEventListener('voiceschanged', load); } catch (e) { speechSynthesis.onvoiceschanged = load; }
  },

  // 使わない声（Apple のおもしろ声・とても機械っぽい声）
  BAD: /\b(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Organ|Pipe Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Junior|Ralph|Fred|Kathy|Princess|Grandma|Grandpa|Eddy|Flo|Reed|Rocko|Sandy|Shelley)\b|espeak/i,

  score(v) {
    const name = v.name || '', lang = String(v.lang || '').replace('_', '-');
    if (!/^en\b/i.test(lang) || this.BAD.test(name)) return -1;
    let s = 0;
    if (/^en-US/i.test(lang)) s += 30;                     // 教科書はアメリカ英語
    else if (/^en-(GB|CA|AU|NZ|IE)/i.test(lang)) s += 18;
    else s += 5;
    if (/natural|neural/i.test(name)) s += 120;            // Edge などの自然な声（いちばん人に近い）
    if (/premium/i.test(name)) s += 90;                    // Apple の高音質の声
    if (/enhanced|siri/i.test(name)) s += 70;
    if (/online/i.test(name)) s += 40;
    if (/^Google/i.test(name)) s += 55;                    // Chrome・Chromebook の声
    if (/\b(Samantha|Ava|Allison|Susan|Zoe|Evan|Nathan|Joelle|Noelle|Tom|Alex|Aaron|Nicky)\b/.test(name)) s += 25;
    if (/\b(Aria|Jenny|Guy|Andrew|Emma|Brian|Michelle|Christopher|Eric|Roger|Steffan|Ana|AvaMultilingual|EmmaMultilingual)\b/.test(name)) s += 15;
    if (/Desktop|Microsoft (David|Zira|Mark)\b/i.test(name)) s -= 25;   // 古い Windows の声
    if (v.localService === false) s += 5;                  // ネットの声はたいてい高音質
    return s;
  },

  // 英語の声を、自然な順にならべる
  english() {
    if (!this.loaded) this.init();
    return this.voices.map(v => ({ v, s: this.score(v) })).filter(x => x.s >= 0).sort((a, b) => b.s - a.s).map(x => x.v);
  },

  voice() {
    const list = this.english();
    const want = Save.data && Save.data.opt && Save.data.opt.voiceName;
    return (want && list.find(v => v.name === want)) || list[0] || null;
  },

  // 声がまだ読みこめていないときは「使えるかも」とする（ボタンは出しておく）
  can() {
    if (!this.ok) return false;
    if (!this.loaded) this.init();
    return !this.loaded || this.english().length > 0;
  },

  // 画面に出す声の名前（「Microsoft Aria Online (Natural) - English (United States)」→「Aria（自然な声）」）
  label(v) {
    let n = String(v.name || '').replace(/\s*[-–]\s*English.*$/i, '').replace(/^(Microsoft|Apple)\s+/i, '');
    const tag = /natural|neural/i.test(v.name) ? '（自然な声）' : /premium|enhanced/i.test(v.name) ? '（高音質）' : '';
    n = n.replace(/\s*Online\s*/i, ' ').replace(/\s*\((Natural|Neural|Premium|Enhanced)\)/ig, '').trim();
    const where = /en-GB/i.test(v.lang) ? '🇬🇧' : /en-AU/i.test(v.lang) ? '🇦🇺' : /en-CA/i.test(v.lang) ? '🇨🇦' : /en-US/i.test(v.lang) ? '🇺🇸' : '';
    return `${where} ${n}${tag}`.trim();
  },

  // 読み上げる文を、話し手ごと・文ごとに区切って、読みやすい形にする
  parts(text) {
    const MONTH = '(January|February|March|April|May|June|July|August|September|October|November|December)';
    const ord = n => {
      const words = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth'];
      if (n <= 20) return words[n];
      if (n === 30) return 'thirtieth';
      return (n < 30 ? 'twenty-' : 'thirty-') + words[n % 10];
    };
    let s = String(text || '')
      .replace(/\*\*|__/g, '')
      .replace(/\([^)]*\)/g, ' ')                                   // 空らん ( ) と (On the phone) などの場面の説明
      .replace(/[①-⑳]/g, ' ')
      .replace(/(^|\n)\s*[A-Z][A-Za-z.]{0,12}\s*:\s*/g, '\n')       // Mother: / A: などの話し手
      .replace(new RegExp(`\\b${MONTH} (\\d{1,2})(st|nd|rd|th)?\\b`, 'g'), (m, mo, d) => (+d >= 1 && +d <= 31 ? `${mo} ${ord(+d)}` : m));
    return s.split(/\n|\s[—–]\s|[—–]|\s=\s|→/)
      .map(p => p.replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim())
      .filter(p => /[a-z0-9]/i.test(p));
  },

  // 前のバージョンとの互換用
  clean(text) { return this.parts(text).join(' '); },

  rate(r) {
    if (r) return r;
    return Save.data && Save.data.opt && Save.data.opt.voiceSlow ? 0.72 : 0.92;
  },

  say(text, rate) {
    if (!this.ok) return;
    try {
      const v = this.voice();
      if (this.loaded && !v) { UI.toast('この端末には英語の読み上げの声がありません'); return; }
      const parts = this.parts(text);
      if (!parts.length) return;
      speechSynthesis.cancel();
      const r = this.rate(rate);
      // cancel のすぐあとに speak すると読まない端末があるので、少しだけ待つ
      setTimeout(() => {
        try {
          parts.forEach(p => {
            const u = new SpeechSynthesisUtterance(p);
            u.lang = (v && v.lang) || 'en-US';
            try { if (v) u.voice = v; } catch (e) { /* */ }
            u.rate = r;
            u.pitch = 1;
            speechSynthesis.speak(u);
          });
          speechSynthesis.resume();
        } catch (e) { /* 読み上げできない端末 */ }
      }, 60);
    } catch (e) { /* 読み上げできない端末 */ }
  },
  stop() { if (this.ok) try { speechSynthesis.cancel(); } catch (e) { /* */ } },
};
