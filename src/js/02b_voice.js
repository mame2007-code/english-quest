'use strict';
// ===== 英文の読み上げ（ブラウザの音声読み上げを使う。使えない端末ではボタンを出さない） =====
const Voice = {
  ok: typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined',
  voice() {
    const vs = speechSynthesis.getVoices();
    return vs.find(v => /^en-US/i.test(v.lang) && /Google|Samantha|Microsoft/i.test(v.name)) || vs.find(v => /^en-US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  },
  // 読み上げる文をきれいにする（太字の記号・会話の — など）
  clean(text) {
    return String(text || '').replace(/\*\*|__/g, '').replace(/\(\s*\)/g, ' ').replace(/[—–]/g, ', ').replace(/\s+/g, ' ').trim();
  },
  say(text, rate) {
    if (!this.ok) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(this.clean(text));
      u.lang = 'en-US';
      u.rate = rate || 0.9;
      const v = this.voice();
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { /* 読み上げできない端末 */ }
  },
  stop() { if (this.ok) try { speechSynthesis.cancel(); } catch (e) { /* */ } },
};
