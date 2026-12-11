'use strict';
// ===== ガチャ =====
const rarLabel = r => (r === 'SP' ? '✦ まぼろしのおとも' : r);

Screens.gacha = {
  tab: 'char',
  render(el, params) {
    if (params && params.tab) this.tab = params.tab;
    const d = Save.data;
    const isChar = this.tab === 'char';
    const T = Game.rates(this.tab);
    const show = isChar
      ? ['c114', 'c018', 'c115'].map(id => Game.char(id)).filter(Boolean).map(c => Art.char(c.look)).join('')
      : EQUIPS.filter(e => e.rarity === 'SSR').map(e => Art.equip(e)).join('');
    el.innerHTML = `${UI.bg('star')}
      ${UI.titleBar('ガチャ')}
      <div class="content" style="max-width:900px;margin:0 auto;width:100%">
        <div class="tabs"><span class="tab ${isChar ? 'on' : ''}" data-act="tab" data-t="char">👤 キャラクターガチャ</span><span class="tab ${!isChar ? 'on' : ''}" data-act="tab" data-t="equip">⚔️ 武器・防具ガチャ</span></div>
        <div class="gacha-banner ${isChar ? 'char' : 'equip'}">
          <div class="gb-text"><h3>${isChar ? 'キャラクターガチャ' : '武器・防具ガチャ'}</h3>
            <p>${isChar ? `新しい仲間をアバターにしよう！<br>キャラごとに「とくせい」があるよ。<br>全${CHARACTERS.length}人をコンプリートしよう！<br><b class="gb-new">NEW</b> どうぶつの仲間 ${CHARACTERS.filter(isBeast).length}人 登場！` : '手に入れた装備は「装備」から身につけられる！<br>同じ装備が出ると +1 強化！'}</p>
            <p style="font-size:13px">R ${T.R}%　SR ${T.SR}%　SSR ${T.SSR}%</p></div>
          <div class="gb-art">${show}</div>
        </div>
        <div class="gacha-btns">
          <button class="btn gold big" data-act="pull1" ${d.coins < CONFIG.GACHA_COST ? 'disabled' : ''}>1回 <span class="price"><span class="coin"></span>${CONFIG.GACHA_COST}</span></button>
          <button class="btn purple big" data-act="pull5" ${d.coins < CONFIG.GACHA5_COST ? 'disabled' : ''}>5回 <span class="price"><span class="coin"></span>${CONFIG.GACHA5_COST}</span><small style="display:block;font-size:11px">SR以上1つ確定！</small></button>
        </div>
        ${d.tickets.char || d.tickets.ssr ? `<div class="gacha-btns tickets">
          ${d.tickets.char ? `<button class="btn green" data-act="tick1">🎫 チケットで1回（のこり${d.tickets.char}まい）</button>` : ''}
          ${d.tickets.ssr ? `<button class="btn gold" data-act="tickS">🌟 SSR確定チケット（のこり${d.tickets.ssr}まい）</button>` : ''}
        </div>` : ''}
        <div class="rates">${isChar ? `キャラが重なったときはコインになります（R ${Game.DUP_COINS.R} / SR ${Game.DUP_COINS.SR} / SSR ${Game.DUP_COINS.SSR}）。` : `装備が重なったときは +1 強化（最大 +${Game.MAX_PLUS}）。最大のときはコインになります。`}</div>
        <div style="text-align:center;margin-top:10px"><button class="btn small" data-act="list">📋 出るものの一覧</button></div>
      </div>`;
    UI.bind(el, {
      back: () => UI.go('home'),
      tab: t => { this.tab = t.dataset.t; UI.go('gacha'); },
      pull1: () => this.pull(1),
      pull5: () => this.pull(5),
      tick1: () => this.pullTicket('char'),
      tickS: () => this.pullTicket('ssr'),
      list: () => this.showList(),
    });
  },

  showList() {
    const kind = this.tab;
    const T = Game.rates(kind);
    const rows = ['SSR', 'SR', 'R'].filter(r => T[r]).map(r => {
      const pool = Game.gachaPool(kind, r);
      return `<div style="margin:8px 0"><span class="rar ${r}">${r}</span> ${T[r]}%<br>
        <span style="font-size:14px">${pool.map(x => x.name).join('、')}</span></div>`;
    }).join('');
    UI.modal(`<h3>出るものの一覧</h3>${rows}<div class="mbtns"><button class="btn" data-act="close">とじる</button></div>`);
  },

  async pull(n) {
    const d = Save.data;
    const cost = n === 1 ? CONFIG.GACHA_COST : CONFIG.GACHA5_COST;
    if (d.coins < cost) return UI.toast('コインが足りません');
    d.coins -= cost;
    const results = [];
    for (let i = 0; i < n; i++) results.push(Game.pull(d, this.tab, false));
    // 5回のときは SR 以上を1つ確定
    if (n === 5 && !results.some(r => r.rar !== 'R')) {
      const last = results.pop();
      this.undo(d, last);
      results.push(Game.pull(d, this.tab, true));
    }
    Save.write(true);
    Music.stop();
    await this.play(results);
    UI.go('gacha');
    UI.checkAch();
  },

  // ★のごほうびのチケットで引く（いま開いているガチャ）
  async pullTicket(type) {
    const d = Save.data;
    if (!(d.tickets[type] > 0)) return;
    d.tickets[type]--;
    const res = Game.pull(d, this.tab, false, type === 'ssr' ? 'SSR' : null);
    Save.write(true);
    Music.stop();
    await this.play([res]);
    UI.go('gacha');
    UI.checkAch();
  },

  // 5回確定のための取り消し（R だけが対象）
  undo(d, r) {
    d.gacha.pulls--;
    if (r.kind === 'char') {
      if (r.isNew) delete d.chars[r.item.id];
      else { d.chars[r.item.id]--; d.coins -= r.dup.coins; }
    } else if (r.kind === 'equip') {
      const e = d.equips[r.item.id];
      if (r.isNew) delete d.equips[r.item.id];
      else if (r.dup.plus) { e.n--; e.plus--; }
      else { e.n--; d.coins -= r.dup.coins; }
    }
  },

  artOf(r) {
    if (r.kind === 'pet') return Art.pet(r.item.look);
    return r.kind === 'char' ? Art.char(r.item.look) : Art.equip(r.item);
  },

  stars(rar) {
    if (rar === 'R') return '';
    const cnt = rar === 'SR' ? 18 : 40;
    let h = '';
    for (let k = 0; k < cnt; k++) {
      const a = Math.random() * Math.PI * 2, dist = 150 + Math.random() * 300;
      const col = rar === 'SR' ? '#ffe066' : rar === 'SP' ? U.pick(['#fff', '#ffe680', '#ffc8dc', '#c8f0ff']) : `hsl(${Math.floor(Math.random() * 360)},100%,70%)`;
      h += `<i style="left:50%;top:50%;background:${col};--dx:${Math.cos(a) * dist}px;--dy:${Math.sin(a) * dist}px;animation-delay:${Math.random() * .3}s"></i>`;
    }
    return h;
  },

  fluffs() {
    let h = '';
    for (let k = 0; k < 26; k++) {
      const s = 8 + Math.random() * 18;
      h += `<i style="left:${Math.random() * 100}%;width:${s}px;height:${s}px;animation-delay:${(Math.random() * 3).toFixed(2)}s;animation-duration:${(3 + Math.random() * 3).toFixed(1)}s"></i>`;
    }
    return `<div class="fluffs">${h}</div>`;
  },

  async play(results) {
    const st = document.createElement('div');
    st.className = 'gacha-stage';
    document.body.appendChild(st);
    const tap = () => new Promise(res => { const f = () => { st.removeEventListener('click', f); res(); }; st.addEventListener('click', f); });
    const flash = async (ms) => {
      const f = U.$('.flash', st);
      f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
      await U.sleep(ms || 200);
    };
    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      const sp = r.kind === 'pet';          // 秘密のおとも（SSR の中でも特別な演出）
      const v = sp ? 'SP' : r.rar;          // 演出の種類
      // ★演出：SSR はときどき SR に見せてから昇格。おともは SR → SSR → 特別 の2段階昇格。
      let tease = r.rar;
      if (r.rar === 'SSR' && Math.random() < 0.35) tease = 'SR';
      if (sp) tease = 'SR';
      st.className = 'gacha-stage';
      st.innerHTML = `<div class="burst"></div><div class="orb ${tease === 'R' ? '' : tease}"></div><div class="flash"></div><div class="hint">タップしてひらく！${results.length > 1 ? `（${i + 1}/${results.length}）` : ''}</div>`;
      await tap();
      Sound.charge();
      const orb = U.$('.orb', st);
      orb.style.animationDuration = '.12s';
      U.$('.hint', st).textContent = '…！';
      await U.sleep(1100);
      if (tease !== r.rar) {
        await flash(250);
        orb.className = 'orb SSR';
        U.$('.hint', st).textContent = '!? 色が変わった！';
        Sound.gachaSR();
        await U.sleep(1100);
      }
      if (sp) {
        // 特別な演出：暗くなって、虹の玉が真珠のような光に変わる
        st.classList.add('sp-dark');
        orb.className = 'orb SP';
        U.$('.hint', st).textContent = '……まだ何かある！？';
        Sound.spCharge();
        await U.sleep(1600);
        U.$('.hint', st).textContent = 'ふわっ……';
        st.insertAdjacentHTML('beforeend', this.fluffs());
        await U.sleep(1300);
      }
      await flash(200);
      ({ R: Sound.gachaR, SR: Sound.gachaSR, SSR: Sound.gachaSSR, SP: Sound.gachaSP })[v]();
      let info = '';
      if (r.isNew) info = '<div class="new">NEW!</div>';
      else if (r.dup && r.dup.plus) info = `<div class="dup">かさなった！ ${r.kind === 'pet' ? 'おともの「わざ」' : '装備'}が +${r.dup.plus} に強化された！</div>`;
      else if (r.dup && r.dup.coins) info = `<div class="dup">かさなった！ ${r.dup.coins}コインになった</div>`;
      const big = sp ? '<div class="bigtxt SP">✦ SECRET ✦</div>' : r.rar !== 'R' ? `<div class="bigtxt ${r.rar}">${r.rar}${r.rar === 'SSR' ? '!!' : '!'}</div>` : '';
      const petInfo = sp ? `<div class="pet-skill">まぼろしのおとも があらわれた！<br>わざ「${Game.petName(r.item)}」：${Game.petText(r.item, 0)}<br>「装備」→「おとも」で連れていけるよ</div>` : '';
      st.innerHTML = `<div class="burst ${v} on"></div>${sp ? this.fluffs() : ''}<div class="stars">${this.stars(v)}</div>
        ${big}
        <div class="reveal ${sp ? 'pet-reveal' : ''}"><div class="art">${this.artOf(r)}</div><span class="rar ${v}">${rarLabel(v)}</span><div class="nm">${U.esc(r.item.name)}</div>${info}${petInfo}</div>
        <div class="flash on"></div><div class="hint">タップで${i + 1 < results.length ? '次へ' : 'とじる'}</div>`;
      if (r.rar === 'SSR') document.body.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(8px,-6px)' }, { transform: 'translate(-8px,6px)' }, { transform: 'translate(0,0)' }], { duration: 400 });
      await U.sleep(sp ? 900 : 500);
      await tap();
    }
    if (results.length > 1) {
      st.className = 'gacha-stage';
      st.innerHTML = `<div class="burst R on" style="opacity:.4"></div>
        <div class="gacha-results">${results.map(r => `<div class="card r-${r.kind === 'pet' ? 'SP' : r.rar}"><div class="art">${this.artOf(r)}</div><span class="rar ${r.kind === 'pet' ? 'SP' : r.rar}">${rarLabel(r.kind === 'pet' ? 'SP' : r.rar)}</span><div class="nm">${U.esc(r.item.name)}</div>${r.isNew ? '<div class="ds" style="color:#e74c3c;font-weight:800">NEW!</div>' : '<div class="ds">かさなり</div>'}</div>`).join('')}</div>
        <div class="hint">タップでとじる</div>`;
      await U.sleep(300);
      await tap();
    }
    st.remove();
  },
};
