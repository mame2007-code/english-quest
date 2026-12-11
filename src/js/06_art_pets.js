'use strict';
// ===== 絵：おとも（小さくてモフモフ、浮いている） =====
// look = { body(体の色), fur(明るい毛の色), ear: sheep/bunny/fox/cat/round, accent, eye, acc: halo/ribbon/leaf/star/coin }
(function () {
  const S = Art.shade;

  function ears(L) {
    const b = L.body, f = L.fur, a = L.accent;
    switch (L.ear) {
      case 'sheep':
        return `<circle cx="30" cy="44" r="13" fill="${f}" stroke="${S(b, -0.12)}" stroke-width="2"/><circle cx="90" cy="44" r="13" fill="${f}" stroke="${S(b, -0.12)}" stroke-width="2"/>
          <path d="M26,44 q4,-6 8,0 M86,44 q4,-6 8,0" fill="none" stroke="${S(b, -0.2)}" stroke-width="2"/>`;
      case 'bunny':
        return `<ellipse cx="44" cy="22" rx="9" ry="24" fill="${b}" transform="rotate(-14 44 22)"/><ellipse cx="44" cy="24" rx="4.5" ry="16" fill="${a}" opacity="0.6" transform="rotate(-14 44 24)"/>
          <ellipse cx="76" cy="22" rx="9" ry="24" fill="${b}" transform="rotate(14 76 22)"/><ellipse cx="76" cy="24" rx="4.5" ry="16" fill="${a}" opacity="0.6" transform="rotate(14 76 24)"/>`;
      case 'fox':
        return `<path d="M30,46 L34,10 L58,34 Z" fill="${b}"/><path d="M36,38 L38,20 L50,32 Z" fill="${f}"/>
          <path d="M90,46 L86,10 L62,34 Z" fill="${b}"/><path d="M84,38 L82,20 L70,32 Z" fill="${f}"/>`;
      case 'cat':
        return `<path d="M32,44 L36,18 L56,34 Z" fill="${b}"/><path d="M38,38 L40,26 L50,34 Z" fill="${a}" opacity="0.6"/>
          <path d="M88,44 L84,18 L64,34 Z" fill="${b}"/><path d="M82,38 L80,26 L70,34 Z" fill="${a}" opacity="0.6"/>`;
      default: // round
        return `<circle cx="36" cy="34" r="10" fill="${b}"/><circle cx="36" cy="34" r="5" fill="${a}" opacity="0.5"/>
          <circle cx="84" cy="34" r="10" fill="${b}"/><circle cx="84" cy="34" r="5" fill="${a}" opacity="0.5"/>`;
    }
  }

  function acc(L) {
    const a = L.accent;
    switch (L.acc) {
      case 'halo': return `<ellipse cx="60" cy="14" rx="20" ry="5" fill="none" stroke="#ffe066" stroke-width="3.5"/>`;
      case 'ribbon': return `<g transform="translate(78 36)"><path d="M0,0 L-12,-8 L-11,8 Z M0,0 L12,-8 L11,8 Z" fill="${a}"/><circle r="4" fill="${S(a, -0.2)}"/></g>`;
      case 'leaf': return `<path d="M60,32 C62,18 74,12 82,14 C78,24 70,30 60,32 Z" fill="#5cc46a"/><path d="M60,32 L76,18" stroke="#2e7a3a" stroke-width="1.5"/>`;
      case 'star': return `<path d="M60,14 l4,9 10,1 -7,7 2,10 -9,-5 -9,5 2,-10 -7,-7 10,-1z" fill="#ffd84a" stroke="#d9a520" stroke-width="1.5"/>`;
      case 'coin': return `<g transform="translate(92 86) rotate(-15)"><ellipse rx="11" ry="15" fill="#f6c945" stroke="#b8861a" stroke-width="2"/><ellipse rx="6" ry="9" fill="none" stroke="#b8861a" stroke-width="1.5"/></g>`;
      default: return '';
    }
  }

  Art.pet = function (look, opt = {}) {
    const L = Object.assign({ body: '#ffffff', fur: '#f4f4ff', ear: 'round', accent: '#ff9ab0', eye: '#4a4a7a' }, look);
    const b = L.body;
    let fluff = '';
    for (let i = 0; i < 18; i++) {
      const t = i / 18 * Math.PI * 2;
      fluff += `<circle cx="${(60 + 37 * Math.cos(t)).toFixed(1)}" cy="${(66 + 33 * Math.sin(t)).toFixed(1)}" r="${i % 2 ? 10 : 12}" fill="${b}"/>`;
    }
    let tail = '';
    if (L.ear === 'fox') tail = `<path d="M92,84 C120,80 122,48 106,40 C112,60 102,72 88,74 Z" fill="${b}"/><path d="M110,46 C114,52 114,58 110,62 C108,56 106,50 110,46 Z" fill="${L.fur}"/>`;
    const svg = `<svg class="pet ${opt.cls || ''}" viewBox="0 0 120 132" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse class="pet-shadow" cx="60" cy="124" rx="24" ry="4.5" fill="rgba(0,0,0,.2)"/>
      <g class="pet-float">
        <path class="wl" d="M26,66 C6,50 2,64 6,74 C10,70 16,72 18,78 C20,74 24,74 28,76 Z" fill="#fff" stroke="#d8e0f0" stroke-width="1.5"/>
        <path class="wr" d="M94,66 C114,50 118,64 114,74 C110,70 104,72 102,78 C100,74 96,74 92,76 Z" fill="#fff" stroke="#d8e0f0" stroke-width="1.5"/>
        ${tail}${ears(L)}
        <g>${fluff}</g>
        <ellipse cx="60" cy="66" rx="38" ry="34" fill="${b}"/>
        <ellipse cx="48" cy="48" rx="16" ry="9" fill="${L.fur}" opacity="0.9"/>
        <ellipse cx="60" cy="84" rx="20" ry="12" fill="${L.fur}" opacity="0.8"/>
        <g class="eyes">
          <ellipse cx="47" cy="66" rx="6" ry="7.5" fill="${L.eye}"/><ellipse cx="73" cy="66" rx="6" ry="7.5" fill="${L.eye}"/>
          <circle cx="45" cy="63" r="2.4" fill="#fff"/><circle cx="71" cy="63" r="2.4" fill="#fff"/>
          <circle cx="49" cy="69" r="1.2" fill="#fff"/><circle cx="75" cy="69" r="1.2" fill="#fff"/>
        </g>
        <ellipse cx="38" cy="76" rx="6" ry="3.5" fill="${L.accent}" opacity="0.5"/><ellipse cx="82" cy="76" rx="6" ry="3.5" fill="${L.accent}" opacity="0.5"/>
        <path d="M55,75 Q57.5,79 60,75 Q62.5,79 65,75" fill="none" stroke="${S(L.eye, -0.2)}" stroke-width="2" stroke-linecap="round"/>
        ${acc(L)}
      </g></svg>`;
    return svg;
  };
})();
