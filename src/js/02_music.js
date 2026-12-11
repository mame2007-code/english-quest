'use strict';
// ===== 音楽（BGM）：音のファイルを使わず、楽譜からその場で鳴らす =====
// 楽譜の書き方：1つの記号が8分音符1つ分。「C5」などの音名、「-」は前の音をのばす、「.」は休み。
// ドラムは k=バスドラム s=スネア h=ハイハット .=休み。小節の区切りの「|」は読みやすくするためだけのもの。
const SONGS = {
  // ホーム・タイトル（明るく）
  home: { bpm: 112,
    lead: 'E5 - G5 - C6 - B5 A5 | G5 - E5 - . - C5 E5 | F5 - A5 - C6 - A5 F5 | G5 - - - D5 E5 F5 D5 |' +
          'E5 - G5 - C6 - D6 E6 | C6 - A5 - E5 - A5 C6 | A5 - F5 - G5 - B5 D6 | C6 - - - . - . .',
    bass: 'C3 . C3 . G2 . C3 . | A2 . A2 . E2 . A2 . | F2 . F2 . C3 . F2 . | G2 . G2 . D3 . G2 . |' +
          'C3 . C3 . G2 . C3 . | A2 . A2 . E2 . A2 . | F2 . F2 . G2 . G2 . | C3 . G2 . C3 . . .',
    drum: 'k . h . s . h . | k . h . s . h . | k . h . s . h . | k . h . s . h h |' +
          'k . h . s . h . | k . h . s . h . | k . h . s . h . | k . s . k . . .' },
  // 章・ステージを選ぶ（おだやか）
  map: { bpm: 96,
    lead: 'A4 - C5 - F5 - E5 - | G5 - - - E5 - C5 - | D5 - F5 - A5 - G5 F5 | E5 - - - . - . . |' +
          'D5 - F5 - Bb5 - A5 G5 | A5 - - - F5 - C5 - | Bb4 - D5 - G5 - E5 - | F5 - - - . - . .',
    bass: 'F2 - - - C3 - - - | C2 - - - G2 - - - | D2 - - - A2 - - - | C2 - - - G2 - - - |' +
          'Bb1 - - - F2 - - - | F2 - - - C3 - - - | G2 - - - C2 - - - | F2 - - - - - - -',
    drum: 'k . h . . . h . | k . h . . . h . | k . h . . . h . | k . h . . . h . |' +
          'k . h . . . h . | k . h . . . h . | k . h . . . h . | k . . . . . . .' },
  // ふつうのバトル（元気に）
  battle: { bpm: 150,
    lead: 'A4 - C5 E5 A5 - G5 E5 | F5 - E5 C5 A4 - C5 F5 | G5 - F5 D5 B4 - D5 G5 | G#5 - - - E5 - B4 - |' +
          'A5 - G5 A5 E5 - C5 E5 | F5 - A5 F5 C5 - A4 C5 | D5 E5 F5 G5 B5 - G5 - | E5 - - - G#4 - B4 -',
    bass: 'A2 A2 A3 A2 A2 A2 A3 A2 | F2 F2 F3 F2 F2 F2 F3 F2 | G2 G2 G3 G2 G2 G2 G3 G2 | E2 E2 E3 E2 E2 E2 E3 E2 |' +
          'A2 A2 A3 A2 A2 A2 A3 A2 | F2 F2 F3 F2 F2 F2 F3 F2 | G2 G2 G3 G2 G2 G2 G3 G2 | E2 E2 E3 E2 E2 E2 E3 E2',
    drum: 'k h s h k k s h | k h s h k k s h | k h s h k k s h | k h s h k s s s |' +
          'k h s h k k s h | k h s h k k s h | k h s h k k s h | k s k s k s s s' },
  // ボス
  boss: { bpm: 164,
    lead: 'D5 - D5 F5 A5 - G#5 A5 | Bb5 - A5 G5 F5 - D5 F5 | E5 - G5 C6 E6 - D6 C6 | C#6 - A5 - E5 - C#5 - |' +
          'D6 - C6 A5 F5 - A5 D6 | D6 - Bb5 F5 D5 - F5 Bb5 | C6 - E6 C6 G5 - E5 G5 | A5 - C#6 - E6 - A6 -',
    bass: 'D2 D3 D2 D3 D2 D3 D2 D3 | Bb1 Bb2 Bb1 Bb2 Bb1 Bb2 Bb1 Bb2 | C2 C3 C2 C3 C2 C3 C2 C3 | A1 A2 A1 A2 A1 A2 A1 A2 |' +
          'D2 D3 D2 D3 D2 D3 D2 D3 | Bb1 Bb2 Bb1 Bb2 Bb1 Bb2 Bb1 Bb2 | C2 C3 C2 C3 C2 C3 C2 C3 | A1 A2 A1 A2 A1 A2 A1 A2',
    drum: 'k h s h k k s h | k h s h k k s h | k h s h k k s h | k s k s k s s s |' +
          'k h s h k k s h | k h s h k k s h | k h s h k k s h | k k s k k s s s' },
  // エクストラ（星と時の、ふしぎな感じ）
  star: { bpm: 132,
    lead: 'B4 - E5 - G5 - F#5 E5 | G5 - - - E5 - C5 - | D5 - F#5 - A5 - G5 F#5 | F#5 - - - D#5 - B4 - |' +
          'E5 - G5 - B5 - A5 G5 | C6 - B5 - G5 - E5 - | F#5 - A5 - D6 - C6 A5 | B5 - - - . - . .',
    bass: 'E2 . E3 . E2 . E3 . | C2 . C3 . C2 . C3 . | D2 . D3 . D2 . D3 . | B1 . B2 . B1 . B2 . |' +
          'E2 . E3 . E2 . E3 . | C2 . C3 . C2 . C3 . | D2 . D3 . D2 . D3 . | B1 . B2 . B1 . B2 .',
    drum: 'k . h s . k h . | k . h s . k h . | k . h s . k h . | k . h s . k h h |' +
          'k . h s . k h . | k . h s . k h . | k . h s . k h . | k . s . s s s .' },
};

const Music = (() => {
  let enabled = true, cur = '', song = null, timer = 0, step = 0, nextAt = 0, out = null;
  const LOOK = 0.25;

  function midi(n) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
    if (!m) return null;
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return 12 * (+m[3] + 1) + base;
  }
  const freq = m => 440 * Math.pow(2, (m - 69) / 12);

  // 楽譜 → [{ at:何番目, f:周波数, len:長さ }]
  function parse(text) {
    const toks = text.replace(/\|/g, ' ').trim().split(/\s+/);
    const ev = [];
    toks.forEach((t, i) => {
      if (t === '-' && ev.length && ev[ev.length - 1].at + ev[ev.length - 1].len === i) { ev[ev.length - 1].len++; return; }
      const m = midi(t);
      if (m != null) ev.push({ at: i, f: freq(m), len: 1 });
    });
    return { ev, n: toks.length };
  }
  function prep(s) {
    if (s._p) return s._p;
    const lead = parse(s.lead), bass = parse(s.bass);
    const drum = s.drum.replace(/\|/g, ' ').trim().split(/\s+/);
    s._p = { lead, bass, drum, n: Math.max(lead.n, bass.n, drum.length), sec: 60 / s.bpm / 2 };
    return s._p;
  }

  function outNode(a) {
    if (!out || out.context !== a) {
      out = a.createGain();
      out.gain.value = 0.55;
      out.connect(a.destination);
    }
    return out;
  }

  function note(a, t, f, dur, type, vol) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(vol * 0.55, t + Math.min(0.12, dur * 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(outNode(a));
    o.start(t); o.stop(t + dur + 0.02);
  }

  let noiseBuf = null;
  function hit(a, t, kind) {
    if (kind === 'k') {
      const o = a.createOscillator(), g = a.createGain();
      o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      o.connect(g).connect(outNode(a)); o.start(t); o.stop(t + 0.16);
      return;
    }
    if (!noiseBuf || noiseBuf.sampleRate !== a.sampleRate) {
      noiseBuf = a.createBuffer(1, a.sampleRate * 0.2, a.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noiseBuf;
    f.type = kind === 'h' ? 'highpass' : 'bandpass';
    f.frequency.value = kind === 'h' ? 7000 : 1800;
    const len = kind === 'h' ? 0.04 : 0.12;
    g.gain.setValueAtTime(kind === 'h' ? 0.035 : 0.09, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(outNode(a));
    src.start(t); src.stop(t + len + 0.02);
  }

  function tick() {
    if (!song || document.hidden) return;
    const a = Sound.ctx();
    if (!a || a.state !== 'running') return;
    const p = prep(song);
    if (nextAt < a.currentTime) nextAt = a.currentTime + 0.05;   // 止まっていたら、いまから
    while (nextAt < a.currentTime + LOOK) {
      const i = step % p.n;
      for (const e of p.lead.ev) if (e.at === i) note(a, nextAt, e.f, e.len * p.sec * 0.95, 'square', 0.028);
      for (const e of p.bass.ev) if (e.at === i) note(a, nextAt, e.f, e.len * p.sec * 0.9, 'triangle', 0.07);
      const d = p.drum[i];
      if (d && d !== '.') hit(a, nextAt, d);
      nextAt += p.sec;
      step++;
    }
  }

  return {
    // name の曲を流す（同じ曲ならそのまま）
    play(name) {
      if (name === cur && timer) return;
      this.stop();
      cur = name;
      if (!enabled || !SONGS[name]) return;
      song = SONGS[name];
      step = 0; nextAt = 0;
      timer = setInterval(tick, 60);
      tick();
    },
    stop() {
      clearInterval(timer); timer = 0; song = null;
      if (out) {   // 鳴っている音をすぐ消す
        try { const a = out.context; out.gain.setValueAtTime(out.gain.value, a.currentTime); out.gain.linearRampToValueAtTime(0, a.currentTime + 0.08); } catch (e) { /* */ }
        out = null;
      }
    },
    current() { return cur; },
    setEnabled(v) {
      enabled = !!v;
      const name = cur;
      if (!enabled) { this.stop(); cur = name; } else if (name) { cur = ''; this.play(name); }
    },
    _songs: SONGS, _parse: parse,
  };
})();
