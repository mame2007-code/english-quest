'use strict';
// ===== 絵：モンスター =====
// Art.monster(look)  look = { type, c(体の色), d(暗い色), l(明るい色), e(目の色), a(アクセント), crown, horn, ... }
(function () {
  const S = Art.shade;
  const LINE = '#2b1d1d';

  function eyes(x1, x2, y, r, L, style) {
    const ec = L.e || '#222';
    let s = '';
    for (const x of [x1, x2]) {
      if (style === 'glow') {
        s += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.8}" fill="${ec}" opacity="0.4"/><ellipse cx="${x}" cy="${y}" rx="${r * 0.6}" ry="${r * 0.5}" fill="${ec}"/>`;
      } else {
        s += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.15}" fill="#fff" stroke="${LINE}" stroke-width="2"/>`;
        s += `<circle cx="${x + (x < 100 ? 1.5 : -1.5)}" cy="${y + 1}" r="${r * 0.55}" fill="${ec}"/>`;
        s += `<circle cx="${x - r * 0.25}" cy="${y - r * 0.3}" r="${r * 0.2}" fill="#fff"/>`;
      }
    }
    if (L.angry) {
      s += `<path d="M${x1 - r - 2},${y - r - 6} L${x1 + r},${y - r + 1}" stroke="${LINE}" stroke-width="4" stroke-linecap="round"/>`;
      s += `<path d="M${x2 + r + 2},${y - r - 6} L${x2 - r},${y - r + 1}" stroke="${LINE}" stroke-width="4" stroke-linecap="round"/>`;
    }
    return `<g class="eyes">${s}</g>`;
  }

  function fangMouth(x, y, w) {
    return `<path d="M${x - w},${y} Q${x},${y + w * 0.9} ${x + w},${y}" fill="#5a1a22" stroke="${LINE}" stroke-width="2"/>
      <path d="M${x - w * 0.6},${y + 1} l4,8 4,-8z M${x + w * 0.6 - 8},${y + 1} l4,8 4,-8z" fill="#fff"/>`;
  }

  const T = {
    slime(L) {
      return `<path d="M28,172 C28,108 68,58 100,58 C132,58 172,108 172,172 C172,184 150,188 100,188 C50,188 28,184 28,172 Z" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <ellipse cx="72" cy="96" rx="16" ry="9" fill="${L.l}" opacity="0.8" transform="rotate(-35 72 96)"/>
        ${eyes(80, 120, 130, 10, L)}
        <path d="M88,154 Q100,164 112,154" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>`;
    },
    bat(L) {
      return `<path d="M70,100 C40,70 14,80 6,100 C20,98 26,110 22,122 C34,112 44,120 44,132 C54,120 64,122 72,128 Z" fill="${L.d}"/>
        <path d="M130,100 C160,70 186,80 194,100 C180,98 174,110 178,122 C166,112 156,120 156,132 C146,120 136,122 128,128 Z" fill="${L.d}"/>
        <path d="M72,72 L78,40 L92,66 Z M128,72 L122,40 L108,66 Z" fill="${L.c}"/>
        <circle cx="100" cy="108" r="40" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <ellipse cx="100" cy="122" rx="22" ry="16" fill="${L.l}" opacity="0.6"/>
        ${eyes(84, 116, 100, 9, Object.assign({}, L, { angry: true }))}
        <path d="M88,124 l4,10 4,-10z M104,124 l4,10 4,-10z" fill="#fff" stroke="${LINE}" stroke-width="1"/>
        <path d="M84,166 L92,150 M116,166 L108,150" stroke="${L.d}" stroke-width="5" stroke-linecap="round"/>`;
    },
    mushroom(L) {
      return `<rect x="66" y="98" width="68" height="82" rx="26" fill="#f6ead2" stroke="#cdb894" stroke-width="3"/>
        <path d="M24,108 C24,50 66,26 100,26 C134,26 176,50 176,108 C150,118 50,118 24,108 Z" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <circle cx="70" cy="62" r="11" fill="${L.l}"/><circle cx="118" cy="52" r="9" fill="${L.l}"/><circle cx="146" cy="84" r="8" fill="${L.l}"/><circle cx="46" cy="92" r="6" fill="${L.l}"/>
        ${eyes(86, 114, 134, 8, L)}
        <path d="M92,156 Q100,162 108,156" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="80" cy="184" rx="14" ry="6" fill="#cdb894"/><ellipse cx="120" cy="184" rx="14" ry="6" fill="#cdb894"/>`;
    },
    beast(L) {
      let s = `<ellipse cx="100" cy="164" rx="62" ry="28" fill="${L.d}"/>
        <rect x="52" y="160" width="20" height="28" rx="8" fill="${L.d}"/><rect x="128" y="160" width="20" height="28" rx="8" fill="${L.d}"/>`;
      if (L.ears === 'long') {
        s += `<ellipse cx="70" cy="44" rx="12" ry="36" fill="${L.c}" stroke="${L.d}" stroke-width="2" transform="rotate(-12 70 44)"/><ellipse cx="130" cy="44" rx="12" ry="36" fill="${L.c}" stroke="${L.d}" stroke-width="2" transform="rotate(12 130 44)"/>`;
        s += `<ellipse cx="70" cy="46" rx="5" ry="24" fill="#ffb3c6" transform="rotate(-12 70 46)"/><ellipse cx="130" cy="46" rx="5" ry="24" fill="#ffb3c6" transform="rotate(12 130 46)"/>`;
      } else {
        s += `<path d="M48,92 L52,46 L86,70 Z" fill="${L.c}" stroke="${L.d}" stroke-width="3"/><path d="M152,92 L148,46 L114,70 Z" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>`;
      }
      s += `<ellipse cx="100" cy="110" rx="60" ry="50" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>`;
      if (L.mane) s += `<path d="M40,96 C30,130 50,160 70,150 C60,130 56,112 60,96 Z M160,96 C170,130 150,160 130,150 C140,130 144,112 140,96 Z" fill="${L.a}"/>`;
      s += `<ellipse cx="100" cy="134" rx="28" ry="19" fill="${L.l}"/><ellipse cx="100" cy="126" rx="9" ry="6" fill="${LINE}"/>`;
      s += eyes(78, 122, 100, 9, L);
      if (L.horn) s += `<path d="M92,64 L100,20 L108,64 Z" fill="${L.a}" stroke="${S(L.a, -0.3)}" stroke-width="2"/>`;
      if (L.tusk) s += `<path d="M82,140 C76,150 76,160 82,166 C84,156 88,150 90,144 Z M118,140 C124,150 124,160 118,166 C116,156 112,150 110,144 Z" fill="#fff8e6" stroke="#bfae8c" stroke-width="1.5"/>`;
      s += `<path d="M90,142 Q100,150 110,142" fill="none" stroke="${LINE}" stroke-width="2.5" stroke-linecap="round"/>`;
      return s;
    },
    bee(L) {
      return `<ellipse cx="66" cy="70" rx="28" ry="18" fill="#e6f6ff" opacity="0.8" stroke="#9cc" stroke-width="2" transform="rotate(-30 66 70)"/>
        <ellipse cx="134" cy="70" rx="28" ry="18" fill="#e6f6ff" opacity="0.8" stroke="#9cc" stroke-width="2" transform="rotate(30 134 70)"/>
        <ellipse cx="100" cy="128" rx="46" ry="50" fill="${L.c}" stroke="${LINE}" stroke-width="3"/>
        <path d="M58,118 Q100,128 142,118 L144,134 Q100,144 56,134 Z M62,150 Q100,160 138,150 L132,164 Q100,174 68,164 Z" fill="${LINE}"/>
        <path d="M94,176 L100,196 L106,176 Z" fill="${LINE}"/>
        <path d="M86,82 C80,60 70,50 62,48 M114,82 C120,60 130,50 138,48" fill="none" stroke="${LINE}" stroke-width="3"/>
        <circle cx="62" cy="48" r="5" fill="${LINE}"/><circle cx="138" cy="48" r="5" fill="${LINE}"/>
        ${eyes(84, 116, 102, 9, Object.assign({}, L, { angry: true }))}`;
    },
    golem(L) {
      return `<rect x="22" y="96" width="34" height="64" rx="12" fill="${L.d}" stroke="${S(L.d, -0.3)}" stroke-width="3"/>
        <rect x="144" y="96" width="34" height="64" rx="12" fill="${L.d}" stroke="${S(L.d, -0.3)}" stroke-width="3"/>
        <rect x="60" y="160" width="30" height="30" rx="6" fill="${L.d}"/><rect x="110" y="160" width="30" height="30" rx="6" fill="${L.d}"/>
        <rect x="46" y="80" width="108" height="92" rx="18" fill="${L.c}" stroke="${S(L.c, -0.35)}" stroke-width="3"/>
        <rect x="68" y="30" width="64" height="56" rx="14" fill="${L.c}" stroke="${S(L.c, -0.35)}" stroke-width="3"/>
        ${eyes(86, 114, 58, 8, L, 'glow')}
        <path d="M60,104 L76,118 L70,134 M132,100 L120,122 L136,140" fill="none" stroke="${S(L.c, -0.35)}" stroke-width="3"/>
        <circle cx="100" cy="124" r="12" fill="${L.a}" opacity="0.9"/>
        ${L.moss ? `<path d="M46,96 C60,84 80,92 92,82 C104,92 130,80 154,94 L154,104 C130,92 104,100 92,92 C80,100 60,92 46,106 Z" fill="#5cbf5c"/>` : ''}`;
    },
    snake(L) {
      return `<ellipse cx="100" cy="174" rx="70" ry="16" fill="${L.d}"/>
        <ellipse cx="100" cy="164" rx="62" ry="18" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <ellipse cx="104" cy="140" rx="46" ry="16" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <path d="M120,134 C130,110 120,90 104,82" fill="none" stroke="${L.c}" stroke-width="26" stroke-linecap="round"/>
        <ellipse cx="96" cy="68" rx="40" ry="30" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <path d="M70,160 l10,-6 10,6 10,-6 10,6 10,-6 10,6" fill="none" stroke="${L.l}" stroke-width="3"/>
        ${eyes(80, 112, 62, 8, Object.assign({}, L, { angry: true }))}
        <path d="M96,94 L96,112 L90,120 M96,112 L102,120" fill="none" stroke="#e0304a" stroke-width="3" stroke-linecap="round"/>`;
    },
    plant(L) {
      let petals = '';
      for (let i = 0; i < 8; i++) petals += `<ellipse cx="100" cy="46" rx="18" ry="30" fill="${i % 2 ? L.c : S(L.c, 0.15)}" stroke="${L.d}" stroke-width="2" transform="rotate(${i * 45} 100 84)"/>`;
      return `<path d="M100,120 C96,150 104,170 100,190" stroke="#3f8f3f" stroke-width="12" fill="none"/>
        <path d="M100,160 C70,140 40,150 30,170 C60,176 80,170 100,164 Z" fill="#4fae4f"/><path d="M100,150 C130,130 164,140 172,162 C142,168 120,160 100,154 Z" fill="#4fae4f"/>
        ${petals}
        <circle cx="100" cy="84" r="34" fill="${L.l}" stroke="${L.d}" stroke-width="3"/>
        ${eyes(86, 114, 76, 7, Object.assign({}, L, { angry: true }))}
        <path d="M80,94 Q100,116 120,94 Z" fill="#6a1a2a"/><path d="M84,95 l4,6 4,-6z M96,96 l4,7 4,-7z M108,95 l4,6 4,-6z" fill="#fff"/>
        ${L.spikes ? `<g stroke="#2e6b2e" stroke-width="3">${[40, 70, 130, 160].map(x => `<path d="M${x},160 l-6,-8 M${x},166 l8,-6"/>`).join('')}</g>` : ''}`;
    },
    skeleton(L) {
      return `<rect x="96" y="104" width="8" height="60" fill="#e9e4d8"/>
        ${[112, 126, 140].map(y => `<path d="M72,${y} Q100,${y + 8} 128,${y}" fill="none" stroke="#e9e4d8" stroke-width="6" stroke-linecap="round"/>`).join('')}
        <path d="M76,108 L48,150 M124,108 L152,150" stroke="#e9e4d8" stroke-width="7" stroke-linecap="round"/>
        <path d="M90,164 L80,192 M110,164 L120,192" stroke="#e9e4d8" stroke-width="7" stroke-linecap="round"/>
        <g transform="translate(152 150) rotate(30)"><rect x="-3" y="-70" width="7" height="62" fill="#b8c0cc" stroke="#6b7482"/><rect x="-11" y="-10" width="22" height="5" fill="${L.a}"/></g>
        <circle cx="100" cy="66" r="38" fill="#f2eee4" stroke="#bdb5a3" stroke-width="3"/>
        <rect x="80" y="92" width="40" height="18" rx="5" fill="#f2eee4" stroke="#bdb5a3" stroke-width="3"/>
        <path d="M90,94 L90,110 M100,94 L100,110 M110,94 L110,110" stroke="#bdb5a3" stroke-width="2"/>
        <ellipse cx="84" cy="64" rx="11" ry="13" fill="#2b2230"/><ellipse cx="116" cy="64" rx="11" ry="13" fill="#2b2230"/>
        <circle cx="84" cy="66" r="4" fill="${L.e}"/><circle cx="116" cy="66" r="4" fill="${L.e}"/>
        <path d="M96,82 L100,74 L104,82 Z" fill="#2b2230"/>
        ${L.wrap ? `<path d="M64,50 Q100,40 136,56 M62,76 Q100,66 138,84 M70,124 Q100,116 132,130" stroke="#d8c9a8" stroke-width="7" fill="none" opacity="0.9"/>` : ''}`;
    },
    ghost(L) {
      return `<path d="M44,110 C44,56 70,34 100,34 C130,34 156,56 156,110 L156,170 Q146,186 136,170 Q126,186 116,170 Q106,186 96,170 Q86,186 76,170 Q66,186 56,170 Q48,182 44,170 Z" fill="${L.c}" opacity="0.92" stroke="${L.d}" stroke-width="3"/>
        <path d="M44,120 C28,128 24,144 30,152 C36,142 42,138 48,138 Z M156,120 C172,128 176,144 170,152 C164,142 158,138 152,138 Z" fill="${L.c}" opacity="0.92"/>
        <ellipse cx="82" cy="94" rx="10" ry="14" fill="${LINE}"/><ellipse cx="118" cy="94" rx="10" ry="14" fill="${LINE}"/>
        <circle cx="79" cy="89" r="3.5" fill="#fff"/><circle cx="115" cy="89" r="3.5" fill="#fff"/>
        <ellipse cx="100" cy="128" rx="12" ry="10" fill="${LINE}"/>
        <ellipse cx="66" cy="114" rx="8" ry="4" fill="#ff9fb3" opacity="0.5"/><ellipse cx="134" cy="114" rx="8" ry="4" fill="#ff9fb3" opacity="0.5"/>`;
    },
    mole(L) {
      return `<ellipse cx="100" cy="190" rx="70" ry="10" fill="#7a5a3a"/>
        <path d="M40,190 C36,110 64,62 100,62 C136,62 164,110 160,190 Z" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <ellipse cx="100" cy="150" rx="36" ry="34" fill="${L.l}"/>
        <path d="M40,140 l-14,-6 m14,12 l-16,2 m16,8 l-14,8" stroke="#f3d1b8" stroke-width="6" stroke-linecap="round"/>
        <path d="M160,140 l14,-6 m-14,12 l16,2 m-16,8 l14,8" stroke="#f3d1b8" stroke-width="6" stroke-linecap="round"/>
        <rect x="64" y="90" width="72" height="20" rx="10" fill="#222"/><circle cx="84" cy="100" r="11" fill="#333"/><circle cx="116" cy="100" r="11" fill="#333"/>
        <circle cx="80" cy="96" r="3" fill="#fff"/><circle cx="112" cy="96" r="3" fill="#fff"/>
        <ellipse cx="100" cy="124" rx="12" ry="9" fill="#ff8fa3"/>
        <path d="M92,138 Q100,144 108,138" fill="none" stroke="${LINE}" stroke-width="2.5"/>`;
    },
    knight(L) {
      return `${L.cape ? `<path d="M62,92 L40,190 L160,190 L138,92 Z" fill="${L.cape}"/>` : ''}
        <rect x="70" y="150" width="24" height="40" rx="6" fill="${S(L.c, -0.25)}"/><rect x="106" y="150" width="24" height="40" rx="6" fill="${S(L.c, -0.25)}"/>
        <path d="M58,96 Q100,82 142,96 L136,160 Q100,170 64,160 Z" fill="${L.c}" stroke="${S(L.c, -0.4)}" stroke-width="3"/>
        <path d="M100,98 L100,160" stroke="${S(L.c, -0.4)}" stroke-width="2"/>
        <circle cx="56" cy="100" r="16" fill="${L.c}" stroke="${S(L.c, -0.4)}" stroke-width="3"/><circle cx="144" cy="100" r="16" fill="${L.c}" stroke="${S(L.c, -0.4)}" stroke-width="3"/>
        <g transform="translate(150 140) rotate(20)"><rect x="-4" y="-96" width="9" height="88" fill="#e6edf5" stroke="#7d8898"/><rect x="-14" y="-10" width="28" height="7" fill="${L.a}"/><rect x="-3" y="-4" width="7" height="18" fill="#3a2a2a"/></g>
        <path d="M30,110 L74,110 L74,140 C74,160 52,172 52,172 C52,172 30,160 30,140 Z" fill="${L.a}" stroke="${S(L.a, -0.4)}" stroke-width="3"/>
        <path d="M52,118 L52,160 M38,136 L66,136" stroke="#fff" stroke-width="4"/>
        <path d="M66,80 C66,34 82,20 100,20 C118,20 134,34 134,80 C134,92 66,92 66,80 Z" fill="${L.c}" stroke="${S(L.c, -0.4)}" stroke-width="3"/>
        <rect x="74" y="56" width="52" height="9" rx="4" fill="#1a1420"/>
        <circle cx="88" cy="60" r="3.5" fill="${L.e}"/><circle cx="112" cy="60" r="3.5" fill="${L.e}"/>
        <path d="M100,20 C110,4 130,4 136,14 C124,12 112,16 104,26 Z" fill="${L.a}"/>`;
    },
    crab(L) {
      return `<path d="M60,150 L30,176 M70,158 L46,188 M140,150 L170,176 M130,158 L154,188" stroke="${L.d}" stroke-width="7" stroke-linecap="round"/>
        <path d="M100,140 C150,140 170,90 150,52 C146,42 134,42 132,52 C138,74 128,100 110,110" fill="none" stroke="${L.c}" stroke-width="16" stroke-linecap="round"/>
        <path d="M150,52 L144,24 L162,44 Z" fill="${L.a}"/>
        <ellipse cx="100" cy="144" rx="58" ry="34" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <path d="M50,128 C24,120 14,96 26,80 C34,92 44,96 56,92 C48,104 50,116 58,124 Z" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <path d="M150,128 C176,120 186,96 174,80 C166,92 156,96 144,92 C152,104 150,116 142,124 Z" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        ${eyes(84, 116, 130, 8, Object.assign({}, L, { angry: true }))}
        <path d="M86,156 Q100,164 114,156" fill="none" stroke="${LINE}" stroke-width="3"/>`;
    },
    yeti(L) {
      return `<path d="M36,190 C24,120 50,60 100,60 C150,60 176,120 164,190 Z" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <path d="M36,120 C14,140 16,170 30,176 C34,160 40,150 48,146 Z M164,120 C186,140 184,170 170,176 C166,160 160,150 152,146 Z" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <ellipse cx="100" cy="108" rx="34" ry="30" fill="${L.l}"/>
        ${eyes(86, 114, 100, 7, L)}
        ${fangMouth(100, 120, 14)}
        <path d="M56,74 l6,10 m14,-18 l2,12 m48,-12 l-2,12 m16,-4 l-6,10" stroke="${L.d}" stroke-width="3" stroke-linecap="round"/>`;
    },
    flame(L) {
      return `<path d="M100,10 C120,40 160,60 158,118 C156,164 128,190 100,190 C72,190 44,164 42,118 C40,80 66,70 72,40 C84,62 92,60 100,10 Z" fill="${L.c}"/>
        <path d="M100,50 C112,72 140,86 138,124 C136,156 118,174 100,174 C82,174 64,156 62,124 C62,100 80,90 84,70 C92,84 96,80 100,50 Z" fill="${L.a}"/>
        <path d="M100,96 C108,110 124,118 122,140 C120,158 110,166 100,166 C90,166 80,158 78,140 C78,124 92,118 100,96 Z" fill="${L.l}"/>
        ${eyes(86, 114, 128, 8, L)}
        <path d="M92,150 Q100,158 108,150" fill="none" stroke="${LINE}" stroke-width="3"/>`;
    },
    dragon(L) {
      return `<path d="M60,100 C20,60 6,90 4,118 C20,108 30,118 28,134 C40,122 50,128 54,140 Z" fill="${L.d}"/>
        <path d="M140,100 C180,60 194,90 196,118 C180,108 170,118 172,134 C160,122 150,128 146,140 Z" fill="${L.d}"/>
        <path d="M150,170 C186,170 194,140 184,126 C182,146 170,156 146,156 Z" fill="${L.c}"/>
        <ellipse cx="100" cy="150" rx="50" ry="40" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <ellipse cx="100" cy="156" rx="30" ry="28" fill="${L.l}"/>
        <path d="M82,140 Q100,146 118,140 M80,154 Q100,160 120,154 M84,168 Q100,174 116,168" fill="none" stroke="${S(L.l, -0.2)}" stroke-width="2"/>
        <rect x="66" y="176" width="22" height="16" rx="6" fill="${L.d}"/><rect x="112" y="176" width="22" height="16" rx="6" fill="${L.d}"/>
        <path d="M62,52 C54,30 58,14 66,6 C68,22 76,34 84,40 Z M138,52 C146,30 142,14 134,6 C132,22 124,34 116,40 Z" fill="${L.a}"/>
        <ellipse cx="100" cy="76" rx="46" ry="40" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <ellipse cx="100" cy="98" rx="26" ry="16" fill="${L.l}"/>
        <circle cx="92" cy="96" r="3" fill="${LINE}"/><circle cx="108" cy="96" r="3" fill="${LINE}"/>
        ${eyes(80, 120, 68, 10, Object.assign({}, L, { angry: true }))}
        <path d="M78,108 l4,8 4,-8z M114,108 l4,8 4,-8z" fill="#fff"/>
        <path d="M92,40 L100,26 L108,40 Z" fill="${L.a}"/>`;
    },
    cloud(L) {
      return `<g fill="${L.c}" stroke="${L.d}" stroke-width="3">
          <circle cx="60" cy="118" r="34"/><circle cx="100" cy="92" r="44"/><circle cx="142" cy="116" r="36"/><rect x="40" y="110" width="124" height="46" rx="23"/>
        </g>
        <rect x="44" y="114" width="116" height="40" rx="20" fill="${L.c}"/>
        ${eyes(84, 116, 112, 9, L)}
        <path d="M90,134 Q100,142 110,134" fill="none" stroke="${LINE}" stroke-width="3"/>
        ${L.bolt ? `<path d="M90,160 L78,190 L96,180 L88,200 L112,170 L96,176 L104,160 Z" fill="${L.a}" stroke="#b8860b" stroke-width="2"/>` : ''}
        <ellipse cx="66" cy="128" rx="8" ry="4" fill="#ff9fb3" opacity="0.5"/><ellipse cx="134" cy="128" rx="8" ry="4" fill="#ff9fb3" opacity="0.5"/>`;
    },
    bird(L) {
      if (L.penguin) {
        return `<ellipse cx="100" cy="120" rx="54" ry="66" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
          <ellipse cx="100" cy="134" rx="36" ry="48" fill="#fff"/>
          <path d="M46,110 C30,130 32,154 40,160 C44,140 50,130 56,124 Z M154,110 C170,130 168,154 160,160 C156,140 150,130 144,124 Z" fill="${L.c}"/>
          ${eyes(84, 116, 94, 8, L)}
          <path d="M90,108 L110,108 L100,122 Z" fill="${L.a}"/>
          <ellipse cx="84" cy="188" rx="14" ry="6" fill="${L.a}"/><ellipse cx="116" cy="188" rx="14" ry="6" fill="${L.a}"/>
          ${L.helmet ? `<path d="M56,74 C56,40 76,30 100,30 C124,30 144,40 144,74 Z" fill="#b8c4d6" stroke="#6b7a8f" stroke-width="2"/><path d="M98,30 L100,12 L102,30Z" fill="#e33"/>` : ''}`;
      }
      return `<path d="M60,150 C30,170 20,150 22,136 C34,144 44,142 56,136 Z" fill="${L.d}"/>
        <path d="M150,124 C186,96 190,130 186,150 C176,138 166,138 152,146 Z" fill="${L.a}"/>
        <path d="M150,140 C180,130 196,150 190,168 C180,156 168,154 152,158 Z" fill="${L.d}"/>
        <ellipse cx="100" cy="124" rx="56" ry="52" fill="${L.c}" stroke="${L.d}" stroke-width="3"/>
        <ellipse cx="96" cy="142" rx="34" ry="28" fill="${L.l}"/>
        <path d="M44,118 C20,104 14,130 24,146 C34,136 46,136 58,140 Z" fill="${L.d}"/>
        <path d="M88,74 C84,50 96,40 104,30 C104,50 112,56 116,74 Z" fill="${L.a}"/>
        ${eyes(82, 118, 108, 9, Object.assign({}, L, { angry: !!L.angry }))}
        <path d="M88,122 L112,122 L100,140 Z" fill="#f2b33d" stroke="#b77e1a" stroke-width="2"/>
        <path d="M84,174 L80,190 M84,182 L74,190 M116,174 L120,190 M116,182 L126,190" stroke="#f2b33d" stroke-width="4" stroke-linecap="round"/>`;
    },
  };

  Art.monster = function (look, opt = {}) {
    const L = Object.assign({ c: '#7bd36b', d: '#3f8f3f', l: '#c9f5b8', e: '#222', a: '#ffcf3f' }, look);
    const f = T[L.type] || T.slime;
    let extra = '';
    if (L.crown) extra += `<g transform="translate(100 ${L.crownY || 30}) scale(0.9)"><path d="M-34,10 L-30,-18 L-16,-2 L0,-26 L16,-2 L30,-18 L34,10 Z" fill="#f6c945" stroke="#b8861a" stroke-width="2.5"/><circle cy="-4" r="5" fill="#e74c6c"/></g>`;
    const cls = 'mon' + (opt.cls ? ' ' + opt.cls : '');
    return `<svg class="${cls}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="100" cy="192" rx="66" ry="7" fill="rgba(0,0,0,.2)"/>
      <g class="mon-body">${f(L)}${extra}</g></svg>`;
  };
})();
