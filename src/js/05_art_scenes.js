'use strict';
// ===== 絵：背景・アイテム・装備のアイコン =====
(function () {
  const S = Art.shade;

  function sky(id, top, bottom) {
    return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
      <rect width="1200" height="600" fill="url(#${id})"/>`;
  }
  function cloud(x, y, s, col, cls) {
    return `<g class="${cls || 'drift'}" transform="translate(${x} ${y}) scale(${s})" fill="${col || '#fff'}" opacity="0.9">
      <ellipse cx="0" cy="0" rx="60" ry="26"/><ellipse cx="40" cy="-14" rx="40" ry="30"/><ellipse cx="80" cy="0" rx="50" ry="24"/></g>`;
  }
  function hills(col, y, amp, seed) {
    let d = `M0,600 L0,${y}`;
    for (let x = 0; x <= 1200; x += 100) {
      const yy = y + Math.sin((x + seed) / 140) * amp + Math.cos((x + seed * 2) / 70) * amp * 0.3;
      d += ` Q${x + 50},${yy - amp * 0.5} ${x + 100},${yy}`;
    }
    d += ' L1200,600 Z';
    return `<path d="${d}" fill="${col}"/>`;
  }
  function tree(x, y, s, leaf, trunk) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-8" y="-10" width="16" height="60" fill="${trunk || '#7a4f2a'}"/>
      <circle cx="0" cy="-30" r="40" fill="${leaf}"/><circle cx="-30" cy="-6" r="28" fill="${S(leaf, -0.1)}"/><circle cx="30" cy="-6" r="28" fill="${S(leaf, -0.1)}"/><circle cx="-10" cy="-44" r="18" fill="${S(leaf, 0.2)}"/></g>`;
  }
  function pine(x, y, s, col, snow) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-6" y="40" width="12" height="20" fill="#5a3a22"/>
      <path d="M0,-60 L40,10 L-40,10 Z M0,-30 L48,44 L-48,44 Z" fill="${col}"/>
      ${snow ? `<path d="M0,-60 L14,-36 L4,-40 L-6,-34 L-14,-36 Z M0,-30 L18,-2 L4,-8 L-8,-2 L-18,-2 Z" fill="#fff"/>` : ''}</g>`;
  }
  function flowers(n, y0, y1, seed) {
    const r = U.seeded(seed);
    let s = '';
    const cols = ['#ff6b8a', '#ffd84a', '#ffffff', '#b38bff', '#ff9a3c'];
    for (let i = 0; i < n; i++) {
      const x = r() * 1200, y = y0 + r() * (y1 - y0), c = cols[Math.floor(r() * cols.length)];
      s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(3 + r() * 3).toFixed(1)}" fill="${c}"/>`;
    }
    return s;
  }
  function stars(n, h, seed, cls) {
    const r = U.seeded(seed);
    let s = '';
    for (let i = 0; i < n; i++) {
      s += `<circle class="${cls || ''}" style="animation-delay:${(r() * 3).toFixed(2)}s" cx="${(r() * 1200).toFixed(0)}" cy="${(r() * h).toFixed(0)}" r="${(0.8 + r() * 2).toFixed(1)}" fill="#fff"/>`;
    }
    return s;
  }
  function particles(n, cls, col, seed, size) {
    const r = U.seeded(seed);
    let s = '';
    for (let i = 0; i < n; i++) {
      s += `<circle class="${cls}" style="animation-delay:${(r() * 8).toFixed(2)}s;animation-duration:${(6 + r() * 6).toFixed(1)}s" cx="${(r() * 1200).toFixed(0)}" cy="${(r() * 600).toFixed(0)}" r="${(size * (0.6 + r())).toFixed(1)}" fill="${col}"/>`;
    }
    return s;
  }

  const B = {
    grass() {
      return sky('gs', '#6ec6ff', '#d8f3ff') +
        `<circle cx="1040" cy="100" r="56" fill="#fff6b0" opacity="0.9"/>` +
        cloud(140, 110, 1, '#fff') + cloud(620, 70, 0.8, '#fff') + cloud(900, 160, 0.6, '#fff') +
        hills('#9edb7c', 360, 40, 10) + hills('#78c95e', 420, 30, 300) +
        tree(180, 360, 1.1, '#4fae4f') + tree(1020, 380, 1.3, '#58b85a') + tree(1110, 400, 0.9, '#4fae4f') +
        hills('#5fb84a', 480, 18, 700) + flowers(60, 470, 590, 'grass');
    },
    jungle() {
      let leaves = '';
      const r = U.seeded('jg');
      for (let i = 0; i < 14; i++) {
        const x = r() * 1200, y = r() * 200 - 40, rot = r() * 360, s = 0.8 + r();
        leaves += `<path transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rot.toFixed(0)}) scale(${s.toFixed(2)})" d="M0,0 C30,-40 90,-30 110,0 C90,30 30,40 0,0 Z" fill="${i % 2 ? '#2f8a3a' : '#3fa34a'}"/>`;
      }
      return sky('gj', '#5fbf7a', '#d6f0c0') +
        `<g opacity="0.55">${[80, 300, 520, 760, 980, 1140].map(x => `<rect x="${x}" y="0" width="${40}" height="600" fill="#5a7a3a"/>`).join('')}</g>` +
        hills('#3c8f45', 380, 50, 50) + leaves +
        [150, 420, 860, 1090].map(x => `<path d="M${x},0 C${x + 20},120 ${x - 20},220 ${x + 10},320" stroke="#2c6b2c" stroke-width="6" fill="none"/>`).join('') +
        hills('#2e7a38', 470, 24, 400) +
        `<g fill="#56c060">${[60, 260, 640, 940, 1160].map(x => `<path d="M${x},600 C${x - 40},520 ${x - 10},480 ${x + 10},470 C${x + 20},500 ${x + 40},540 ${x},600 Z"/>`).join('')}</g>` +
        `<rect width="1200" height="600" fill="#e8ffe0" opacity="0.12"/>`;
    },
    cave() {
      let st = '';
      for (let x = 0; x < 1200; x += 70) st += `<path d="M${x},0 L${x + 35},${60 + (x * 7) % 80} L${x + 70},0 Z" fill="#2a2238"/>`;
      let crystals = '';
      const r = U.seeded('cv');
      for (let i = 0; i < 9; i++) {
        const x = r() * 1200, y = 470 + r() * 90, c = ['#7af0ff', '#c58bff', '#7affc1'][i % 3];
        crystals += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><path d="M0,0 L10,-50 L20,0 Z M14,0 L26,-34 L34,0 Z" fill="${c}" opacity="0.85"/><circle class="twinkle" cx="10" cy="-30" r="22" fill="${c}" opacity="0.15"/></g>`;
      }
      return sky('gc', '#1b1528', '#3d3157') +
        `<path d="M0,600 L0,420 Q200,380 400,430 T800,420 T1200,410 L1200,600 Z" fill="#2c2540"/>` + st +
        `<path d="M0,600 L0,480 Q300,450 600,490 T1200,470 L1200,600 Z" fill="#3a3152"/>` + crystals +
        [200, 1000].map(x => `<g transform="translate(${x} 260)"><rect x="-5" y="0" width="10" height="40" fill="#6b4a2a"/><path class="flicker" d="M0,-30 C14,-12 10,0 0,2 C-10,0 -14,-12 0,-30 Z" fill="#ffb347"/><circle cx="0" cy="-8" r="40" fill="#ffb347" opacity="0.12"/></g>`).join('');
    },
    desert() {
      return sky('gd', '#ffb86b', '#ffe8b0') +
        `<circle cx="960" cy="130" r="70" fill="#fff3c4"/><circle cx="960" cy="130" r="100" fill="#fff3c4" opacity="0.3"/>` +
        `<path d="M520,380 L640,240 L760,380 Z" fill="#e0a858"/><path d="M640,240 L760,380 L700,380 Z" fill="#c48a40"/>` +
        hills('#f2c27a', 390, 40, 90) + hills('#e8b060', 450, 30, 500) +
        [160, 1060].map((x, i) => `<g transform="translate(${x} ${430 + i * 20})"><rect x="-12" y="-80" width="24" height="90" rx="12" fill="#5aa35a"/><path d="M-12,-40 L-34,-40 L-34,-64" stroke="#5aa35a" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M12,-30 L32,-30 L32,-54" stroke="#5aa35a" stroke-width="16" fill="none" stroke-linecap="round"/></g>`).join('') +
        hills('#dba050', 520, 16, 900);
    },
    snow() {
      return sky('gw', '#9fc6e8', '#eef6ff') +
        `<path d="M0,400 L180,180 L300,320 L460,140 L640,360 L820,200 L1000,330 L1200,170 L1200,400 Z" fill="#c9d9ea"/>` +
        `<path d="M180,180 L220,230 L190,226 L160,240 Z M460,140 L500,190 L466,184 L430,200 Z M820,200 L856,246 L826,240 L796,250 Z M1200,170 L1170,214 L1140,206 Z" fill="#fff"/>` +
        hills('#eaf2fb', 400, 30, 20) +
        pine(120, 400, 1.2, '#2f6b4f', true) + pine(260, 420, 0.9, '#2f6b4f', true) + pine(980, 410, 1.1, '#2f6b4f', true) + pine(1120, 430, 1.3, '#2f6b4f', true) +
        hills('#ffffff', 480, 18, 600) + particles(40, 'snowfall', '#fff', 'sn', 3);
    },
    volcano() {
      return sky('gv', '#3a1020', '#c2452d') +
        `<path d="M300,420 L540,120 L660,120 L900,420 Z" fill="#4a2a2a"/><path d="M540,120 C570,150 600,130 600,170 C610,140 640,160 660,120 Z" fill="#ff7a1a"/>` +
        `<path d="M590,130 C580,220 620,260 600,420" stroke="#ff7a1a" stroke-width="12" fill="none" opacity="0.9"/>` +
        `<ellipse cx="600" cy="110" rx="140" ry="40" fill="#ff9a3c" opacity="0.3"/>` +
        hills('#3a1e1e', 410, 30, 40) + hills('#2a1414', 470, 20, 300) +
        `<path d="M0,540 Q300,510 600,545 T1200,530 L1200,600 L0,600 Z" fill="#ff6a1a" opacity="0.85"/>` +
        particles(30, 'ember', '#ffb347', 'vl', 2.5);
    },
    sky() {
      return sky('gk', '#4a8fff', '#cfe8ff') +
        cloud(80, 120, 1.2) + cloud(500, 60, 0.9) + cloud(900, 140, 1.1) + cloud(300, 300, 0.7) +
        `<g transform="translate(820 260)"><path d="M-160,40 L160,40 L100,120 L0,170 L-100,120 Z" fill="#8a6a4a"/><rect x="-140" y="10" width="280" height="34" rx="10" fill="#6fcf6f"/>
          <rect x="-60" y="-110" width="120" height="120" fill="#e9f0ff"/><rect x="-90" y="-60" width="34" height="70" fill="#dbe5ff"/><rect x="56" y="-60" width="34" height="70" fill="#dbe5ff"/>
          <path d="M-70,-110 L0,-180 L70,-110 Z M-100,-60 L-73,-100 L-46,-60 Z M46,-60 L73,-100 L100,-60 Z" fill="#6a7ff0"/><rect x="-14" y="-30" width="28" height="40" rx="14" fill="#5b4a7a"/></g>` +
        `<g transform="translate(220 450)"><path d="M-120,0 L120,0 L60,70 L-60,70 Z" fill="#8a6a4a"/><rect x="-110" y="-20" width="220" height="26" rx="10" fill="#6fcf6f"/></g>` +
        cloud(-40, 540, 1.6, '#fff', 'drift2') + cloud(600, 560, 1.4, '#fff', 'drift2') + cloud(1050, 540, 1.5, '#fff', 'drift2');
    },
    star() {
      return sky('gt', '#0b0b2e', '#3b2a6e') + stars(90, 420, 'st', 'twinkle') +
        `<path d="M0,200 C300,120 500,260 800,160 C1000,100 1100,160 1200,140" stroke="#7affc1" stroke-width="40" fill="none" opacity="0.15"/>` +
        `<g transform="translate(600 430)"><rect x="-220" y="-20" width="440" height="30" fill="#c9c3e6"/><rect x="-240" y="10" width="480" height="20" fill="#b3abd6"/>
          ${[-180, -100, -20, 60, 140].map(x => `<rect x="${x}" y="-170" width="40" height="150" fill="#e4e0f5"/>`).join('')}
          <path d="M-240,-170 L0,-260 L240,-170 Z" fill="#d8d2f0"/><circle cx="0" cy="-205" r="22" fill="#ffe680"/></g>` +
        hills('#1e1a40', 470, 16, 30) + hills('#151230', 520, 10, 200);
    },
    time() {
      return sky('gti', '#3a1f5c', '#c58bd6') + stars(40, 300, 'tm', 'twinkle') +
        `<g transform="translate(600 300)"><rect x="-90" y="-260" width="180" height="560" fill="#5b3e7a"/><rect x="-70" y="-240" width="140" height="520" fill="#6c4b8f"/>
          <circle cx="0" cy="-130" r="66" fill="#f4ecd8" stroke="#c9a74a" stroke-width="8"/>
          <g class="clockhand"><path d="M0,-130 L0,-180" stroke="#3a2a2a" stroke-width="6" stroke-linecap="round"/></g><path d="M0,-130 L34,-130" stroke="#3a2a2a" stroke-width="6" stroke-linecap="round"/>
          <circle cx="0" cy="-130" r="6" fill="#3a2a2a"/>
          ${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(a => `<rect x="-2" y="-190" width="4" height="10" fill="#3a2a2a" transform="rotate(${a} 0 -130)"/>`).join('')}</g>` +
        [140, 1060].map(x => `<g transform="translate(${x} 400) scale(1.4)"><circle r="40" fill="none" stroke="#e0c07a" stroke-width="6" opacity="0.6"/><path d="M0,0 L0,-30 M0,0 L20,0" stroke="#e0c07a" stroke-width="4"/></g>`).join('') +
        hills('#2a1840', 480, 18, 80);
    },
  };

  Art.scene = function (biome) {
    const f = B[biome] || B.grass;
    return `<svg class="scene" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${f()}</svg>`;
  };

  // ===== アイテムのアイコン =====
  const ITEM_ICON = {
    bottle(c) {
      return `<path d="M26,10 L38,10 L38,22 C50,26 54,36 54,44 C54,56 44,60 32,60 C20,60 10,56 10,44 C10,36 14,26 26,22 Z" fill="${c}" stroke="#335" stroke-width="2.5"/>
        <rect x="24" y="4" width="16" height="8" rx="2" fill="#a0784a"/><ellipse cx="24" cy="38" rx="5" ry="9" fill="#fff" opacity="0.5"/>`;
    },
    herb() {
      return `<path d="M32,58 C32,40 30,30 32,14" stroke="#3a7a3a" stroke-width="4" fill="none"/>
        <path d="M32,30 C18,28 10,18 12,8 C24,10 30,18 32,30 Z M32,38 C46,36 54,26 52,16 C40,18 34,26 32,38 Z" fill="#5cc46a" stroke="#2e7a3a" stroke-width="2"/>`;
    },
    glasses() {
      return `<g fill="#bfe8ff" stroke="#335" stroke-width="3"><circle cx="20" cy="34" r="12"/><circle cx="44" cy="34" r="12"/></g><path d="M32,34 L32,34 M30,32 Q32,28 34,32" stroke="#335" stroke-width="3" fill="none"/><path d="M14,28 l4,4" stroke="#fff" stroke-width="3"/>`;
    },
    seed() {
      return `<ellipse cx="32" cy="36" rx="16" ry="20" fill="#ff7a4a" stroke="#933" stroke-width="2.5"/><path d="M32,16 C36,8 44,6 48,8 C44,14 38,16 32,16" fill="#5cc46a"/><ellipse cx="26" cy="30" rx="4" ry="7" fill="#fff" opacity="0.5"/>`;
    },
  };
  Art.item = function (icon, color) {
    const f = ITEM_ICON[icon] || ITEM_ICON.bottle;
    return `<svg class="icon" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${f(color || '#ff5d73')}</svg>`;
  };

  // ===== 装備のアイコン =====
  Art.equip = function (eq, opt = {}) {
    const c = eq.color || '#cfd8e4', a = eq.accent || '#f6c945';
    let s = '';
    switch (eq.icon) {
      case 'sword':
        s = `<g transform="rotate(45 50 50)"><rect x="45" y="6" width="10" height="64" fill="${c}" stroke="#556" stroke-width="2"/><path d="M45,6 L50,-6 L55,6 Z" fill="${c}" stroke="#556" stroke-width="2"/>
          <rect x="34" y="68" width="32" height="7" rx="2" fill="${a}"/><rect x="46" y="74" width="8" height="16" fill="#6b4a2a"/><circle cx="50" cy="93" r="5" fill="${a}"/></g>`; break;
      case 'staff':
        s = `<g transform="rotate(30 50 50)"><rect x="47" y="20" width="6" height="76" rx="3" fill="#8a5a33"/><circle cx="50" cy="16" r="14" fill="${c}" stroke="#fff" stroke-width="2"/><circle cx="46" cy="12" r="4" fill="#fff"/></g>`; break;
      case 'bow':
        s = `<path d="M30,10 Q90,50 30,90" fill="none" stroke="${c}" stroke-width="7"/><path d="M30,10 L30,90" stroke="#eee" stroke-width="2"/><path d="M20,50 L80,50" stroke="#6b4a2a" stroke-width="3"/><path d="M80,50 l-10,-6 0,12z" fill="${a}"/>`; break;
      case 'hammer':
        s = `<g transform="rotate(35 50 50)"><rect x="46" y="30" width="8" height="66" fill="#8a5a33"/><rect x="26" y="10" width="48" height="26" rx="5" fill="${c}" stroke="#445" stroke-width="2"/></g>`; break;
      case 'twin':
        s = `<g transform="rotate(35 50 50)"><rect x="34" y="14" width="8" height="56" fill="${c}" stroke="#556" stroke-width="2"/><rect x="28" y="68" width="20" height="6" fill="${a}"/></g>
          <g transform="rotate(-35 50 50)"><rect x="58" y="14" width="8" height="56" fill="${c}" stroke="#556" stroke-width="2"/><rect x="52" y="68" width="20" height="6" fill="${a}"/></g>`; break;
      case 'pen':
        s = `<g transform="rotate(35 50 50)"><path d="M50,4 C70,24 66,62 52,86 L48,86 C34,62 30,24 50,4 Z" fill="${c}" stroke="#fff" stroke-width="2"/><path d="M50,10 L50,86" stroke="#fff" stroke-width="1.5"/><path d="M46,86 L50,98 L54,86 Z" fill="#333"/></g>`; break;
      case 'armor':
        s = `<path d="M22,26 Q50,12 78,26 L72,86 Q50,94 28,86 Z" fill="${c}" stroke="#445" stroke-width="2.5"/><circle cx="22" cy="30" r="12" fill="${c}" stroke="#445" stroke-width="2.5"/><circle cx="78" cy="30" r="12" fill="${c}" stroke="#445" stroke-width="2.5"/><path d="M50,24 L50,88" stroke="${a}" stroke-width="4"/>`; break;
      case 'robe':
        s = `<path d="M34,16 Q50,8 66,16 L84,90 Q50,98 16,90 Z" fill="${c}" stroke="#445" stroke-width="2.5"/><path d="M16,90 Q50,98 84,90 L82,80 Q50,88 18,80 Z" fill="${a}"/><path d="M42,16 L50,32 L58,16" fill="none" stroke="${a}" stroke-width="3"/>`; break;
      case 'shield':
        s = `<path d="M18,14 L82,14 L82,48 C82,74 50,92 50,92 C50,92 18,74 18,48 Z" fill="${c}" stroke="#445" stroke-width="3"/><path d="M50,22 L50,80 M28,44 L72,44" stroke="${a}" stroke-width="6"/>`; break;
      case 'cape':
        s = `<path d="M30,12 L70,12 L88,90 Q50,80 12,90 Z" fill="${c}" stroke="#445" stroke-width="2.5"/><rect x="28" y="8" width="44" height="10" rx="4" fill="${a}"/>`; break;
      case 'clothes':
      default:
        s = `<path d="M30,14 L42,10 Q50,20 58,10 L70,14 L88,34 L76,44 L70,38 L70,88 L30,88 L30,38 L24,44 L12,34 Z" fill="${c}" stroke="#445" stroke-width="2.5"/><path d="M30,60 L70,60" stroke="${a}" stroke-width="5"/>`;
    }
    return `<svg class="icon ${opt.cls || ''}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${s}</svg>`;
  };
})();
