'use strict';
// ===== 効果音（音のファイルを使わず、その場で作る） =====
const Sound = (() => {
  let ctx = null;
  let enabled = true;

  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, opt = {}) {
    if (!enabled) return;
    const a = ac();
    if (!a) return;
    const t0 = a.currentTime + (opt.delay || 0);
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = opt.type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t0 + dur);
    const vol = (opt.vol || 0.08);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noise(dur, opt = {}) {
    if (!enabled) return;
    const a = ac();
    if (!a) return;
    const t0 = a.currentTime + (opt.delay || 0);
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = opt.freq || 1800;
    const g = a.createGain();
    g.gain.value = opt.vol || 0.12;
    src.connect(f).connect(g).connect(a.destination);
    src.start(t0);
  }

  const notes = (list, step, opt) => list.forEach((f, i) => tone(f, opt.dur || 0.12, Object.assign({}, opt, { delay: i * step })));

  const S = {
    click() { tone(880, 0.05, { type: 'triangle', vol: 0.05 }); },
    correct() { notes([784, 1175], 0.09, { type: 'triangle', vol: 0.09, dur: 0.16 }); },
    wrong() { tone(200, 0.28, { type: 'sawtooth', to: 120, vol: 0.06 }); },
    hit() { noise(0.15, { freq: 2500, vol: 0.15 }); tone(300, 0.1, { type: 'square', to: 120, vol: 0.05 }); },
    crit() { noise(0.25, { freq: 4000, vol: 0.2 }); notes([1046, 1568], 0.05, { type: 'square', vol: 0.05 }); },
    hurt() { noise(0.2, { freq: 900, vol: 0.18 }); tone(160, 0.2, { type: 'square', to: 80, vol: 0.06 }); },
    heal() { notes([523, 659, 784, 1046], 0.07, { type: 'sine', vol: 0.08 }); },
    levelup() { notes([523, 659, 784, 1046, 1318], 0.08, { type: 'square', vol: 0.06, dur: 0.14 }); },
    victory() { notes([659, 784, 988, 1318], 0.12, { type: 'square', vol: 0.06, dur: 0.2 }); },
    lose() { notes([392, 330, 262, 196], 0.18, { type: 'triangle', vol: 0.08, dur: 0.3 }); },
    flip() { tone(1200, 0.04, { type: 'triangle', vol: 0.04 }); },
    coin() { notes([988, 1318], 0.06, { type: 'square', vol: 0.04 }); },
    gachaR() { notes([523, 659, 784], 0.1, { type: 'triangle', vol: 0.08, dur: 0.2 }); },
    gachaSR() { notes([523, 659, 784, 1046, 1318], 0.09, { type: 'square', vol: 0.06, dur: 0.22 }); },
    gachaSSR() {
      notes([523, 659, 784, 1046, 1318, 1568, 2093], 0.08, { type: 'square', vol: 0.06, dur: 0.25 });
      notes([262, 330, 392, 523], 0.16, { type: 'triangle', vol: 0.08, dur: 0.5, delay: 0 });
    },
    charge() { tone(200, 1.2, { type: 'sawtooth', to: 1600, vol: 0.04 }); },
    // 特殊枠（おとも）：ふしぎなベルの音 → 大きなファンファーレ
    spCharge() {
      notes([1568, 1319, 1175, 1568, 1976, 2349], 0.22, { type: 'sine', vol: 0.07, dur: 0.5 });
      tone(110, 1.6, { type: 'triangle', to: 220, vol: 0.05 });
    },
    gachaSP() {
      notes([523, 659, 784, 1046, 1318, 1568, 2093, 2637], 0.07, { type: 'square', vol: 0.05, dur: 0.25 });
      notes([1046, 1318, 1568, 2093], 0.25, { type: 'sine', vol: 0.08, dur: 0.6, delay: 0 });
      notes([262, 392, 523, 784], 0.2, { type: 'triangle', vol: 0.08, dur: 0.7 });
    },
    setEnabled(v) { enabled = !!v; },
    unlock() { ac(); },
    ctx() { return ac(); },
  };
  return S;
})();
