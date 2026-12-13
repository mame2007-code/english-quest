'use strict';
// ===== バトル =====
const MARKS = ['ア', 'イ', 'ウ', 'エ', 'オ', 'カ'];
const hasJa = s => /[ぁ-んァ-ヶ一-龠ー]/.test(s);

Screens.battle = {
  B: null,
  timerId: 0,

  leave() { clearInterval(this.timerId); clearTimeout(this.startId); document.removeEventListener('keydown', this.keyHandler); },

  render(el, { mode, gid, index, floor, hp }) {
    const d = Save.data;
    const isTower = mode === 'tower';
    const g = mode === 'main' ? Game.chapter(gid) : mode === 'review' ? REVIEW_AREA : isTower ? Game.towerGroup(floor) : Game.extra(gid);
    const ctx = { mode, group: g, index, floor };
    let reviewList = null;
    if (mode === 'review') {
      // まちがえた回数が多い問題を優先して、最大8問
      const all = Game.missList(d).sort((a, b) => (d.miss[b.id] || 0) - (d.miss[a.id] || 0));
      reviewList = U.shuffle(all.slice(0, Game.REVIEW_MAX * 2)).slice(0, Game.REVIEW_MAX);
      if (!reviewList.length) { setTimeout(() => UI.go('review'), 0); return; }
      ctx.need = reviewList.length;
    }
    const st = g.stages[index];
    const E = Game.makeEnemy(ctx);
    const ps = Game.stats(d);
    const P = { hp: isTower && hp != null ? U.clamp(hp, 1, ps.maxHp) : ps.maxHp, maxHp: ps.maxHp, atk: ps.atk, spd: ps.spd, crit: ps.crit, resist: ps.resist, status: null, stTurns: 0, power: 1 };
    const B = this.B = {
      d, g, ctx, st, E, P, mode, gid, index,
      used: new Set(), correct: 0, wrong: 0, turn: 0, expGain: 0, bonusCoins: 0, combo: 0, reviewList, sp: d.sp || 0,
      startTime: performance.now(), busy: false, phase: E.kind === 'read' ? 'read' : 'grammar', bossHits: 0, q: null, sub: null,
      pet: Game.curPet(d), floor,
      towerList: isTower ? Game.towerQuestions(d).filter(q => q.k !== 'read') : null,
    };
    if (!d.seen[E.id]) { d.seen[E.id] = 1; }
    // 長文：使う文章のリスト
    if (E.kind === 'read') this.setupReading(st.pools.flatMap(p => Game.questions(p)), st.offset || 0);
    if (E.kind === 'boss') B.bossList = Game.questions(g.bossPool);

    const c = Game.char(d.profile.avatar);
    el.classList.add('battle');
    el.innerHTML = `
      <div class="bt-scene" id="bt-scene">
        ${UI.bg(g.biome)}
        ${isTower ? `<div class="bt-floor${E.boss ? ' boss' : ''}">🗼 ${floor}階${E.boss ? '　BOSS' : ''}</div>` : ''}
        <div class="bt-info"><div class="en"><span>${E.boss ? '👑 ' : ''}${E.name}</span><span id="e-hpnum"></span></div>
          <div class="hpbar" id="e-hp"><i></i>${E.seg ? `<div class="segs">${'<span></span>'.repeat(Math.round(E.maxHp / E.seg))}</div>` : ''}</div></div>
        <div class="bt-enemy ${E.boss ? 'boss' : ''}" id="bt-enemy">${Art.monster(E.look)}</div>
        <div class="bt-player" id="bt-player"><div class="pc">${Art.char(c.look)}</div>
          ${B.pet ? `<div class="bt-pet" id="bt-pet" title="${U.esc(B.pet.def.name)}">${Art.pet(B.pet.def.look)}</div>` : ''}
          <div class="bt-pinfo"><div class="hpnum"><span>${U.esc(d.profile.nick || d.profile.name)} Lv.${d.lv}</span><span id="p-st"></span></div>
          <div class="hpnum"><span>HP</span><span id="p-hpnum"></span></div><div class="hpbar me" id="p-hp"><i></i></div></div></div>
        <div class="bt-tools">${E.kind === 'grammar' || E.kind === 'boss' ? `<button class="btn small sp-btn" id="sp-btn" data-act="special" disabled>⚡ 必殺技 <span id="sp-g">0/${SPECIAL.need}</span></button>` : ''}<button class="btn small" data-act="items">🎒 どうぐ</button><button class="btn small gray" data-act="flee">にげる</button></div>
        <div class="bt-flash" id="bt-flash"></div>
      </div>
      <div class="bt-panel" id="bt-panel">
        <div class="bt-head"><span class="kind" id="q-kind"></span><span id="q-count"></span><span class="grow"></span>
          ${mode === 'extra' ? '<span class="timer" id="q-timer">⏱ 0.0秒</span>' : ''}</div>
        <div class="bt-body" id="bt-body"></div>
      </div>`;
    this.updateBars();
    UI.bind(el, {
      items: () => this.openItems(),
      special: () => this.special(),
      flee: async () => {
        if (B.busy) return;
        if (await UI.confirm(isTower ? '塔から出ますか？（この挑戦はここで終わりです。正解した分の経験値はもらえます）' : 'にげますか？（正解した分の経験値はもらえます）', { yes: isTower ? '塔を出る' : 'にげる' })) {
          Game.gainExp(d, B.expGain);
          Save.write(true);
          this.backToStages();
        }
      },
    });
    this.keyHandler = e => this.onKey(e);
    document.addEventListener('keydown', this.keyHandler);
    // 登場
    const en = U.$('#bt-enemy', el);
    en.animate([{ transform: 'translateX(-50%) scale(.3)', opacity: 0 }, { transform: 'translateX(-50%) scale(1)', opacity: 1 }], { duration: 450, easing: 'ease-out' });
    this.msg(E.boss ? `${E.name} があらわれた！` : `${E.name} があらわれた！`);
    this.startId = setTimeout(() => this.nextQuestion(), 700);
    if (mode === 'main' && gid === 'ch1' && index === 0 && !d.flags.tutorial) {
      d.flags.tutorial = true;
      Save.writeLocalOnly();
      setTimeout(() => this.tutorial(), 900);
    }
  },

  backToStages() {
    const B = this.B;
    if (B.mode === 'review') UI.go('review');
    else if (B.mode === 'tower') UI.go('tower');
    else UI.go('stages', { mode: B.mode, gid: B.gid });
  },

  tutorial() {
    UI.modal(`<h3>⚔️ バトルのあそびかた</h3>
      <div class="howto">
        <div><b>①</b> 問題に答えよう。<b>正解すると敵にダメージ</b>、まちがえると敵の攻撃を受けるよ。</div>
        <div><b>②</b> 答えたあとは、<b>正しい答え・和訳・解説</b>が出るよ。しっかり読もう！</div>
        <div><b>③</b> <b>連続で正解</b>すると、こうげき力がアップ！（最大＋20％）</div>
        <div><b>④</b> こまったら「🎒どうぐ」。やくそうでHP回復、ヒントメガネでまちがいの選択肢を1つ消せるよ。</div>
        <div><b>⑤</b> 正解すると <b>⚡必殺技ゲージ</b> がたまる（次のバトルにも持ちこせる）。${SPECIAL.need}回正解でたまったら、ボタンをおして大ダメージ！</div>
        <div><b>⑥</b> まちがえた問題は、ホームの「ふくしゅう」でもう一度ちょうせんできるよ。</div>
      </div>
      <div class="mbtns"><button class="btn primary big" data-act="close">わかった！</button></div>`, { dismiss: false });
  },

  setupReading(list, offset) {
    const B = this.B;
    B.reading = { list, pi: offset % Math.max(1, list.length), qi: 0 };
  },

  onKey(e) {
    const B = this.B;
    if (!B) return;
    if (document.getElementById('modal-root').children.length) return;   // どうぐ・にげる の画面を開いているとき
    const ex = U.$('.explain', this.el);
    if (ex && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); U.$('[data-act=next]', ex).click(); return; }
    if (B.busy) return;
    if (/^[1-6]$/.test(e.key)) {
      const ch = U.$$('.choice:not(.removed)', this.el).find(b => b.dataset.n === String(+e.key - 1));
      if (ch) ch.click();
    }
  },

  updateBars() {
    const { E, P } = this.B;
    const el = this.el;
    U.$('#e-hp > i', el).style.width = (E.hp / E.maxHp * 100) + '%';
    U.$('#e-hpnum', el).textContent = E.seg ? `残り ${Math.ceil(E.hp / E.seg)}` : `${E.hp} / ${E.maxHp}`;
    const ph = U.$('#p-hp', el);
    U.$('i', ph).style.width = (P.hp / P.maxHp * 100) + '%';
    ph.classList.toggle('low', P.hp / P.maxHp < 0.3);
    U.$('#p-hpnum', el).textContent = `${P.hp} / ${P.maxHp}`;
    U.$('#p-st', el).innerHTML = (P.status ? `<span class="st-tag" style="background:${STATUS[P.status].color}">${STATUS[P.status].name}</span>` : '') +
      (P.power > 1 ? `<span class="st-tag" style="background:#e74c3c">力UP</span>` : '');
  },

  msg(text) {
    const m = document.createElement('div');
    m.className = 'bt-msg';
    m.textContent = text;
    U.$('#bt-scene', this.el).appendChild(m);
    setTimeout(() => m.remove(), 1300);
  },

  popNum(text, opt = {}) {
    const n = document.createElement('div');
    n.className = 'dmg ' + (opt.cls || '');
    n.innerHTML = text;
    n.style.left = opt.left || '50%';
    n.style.top = opt.top || '30%';
    U.$('#bt-scene', this.el).appendChild(n);
    setTimeout(() => n.remove(), 1200);
  },

  // ---------- 出題 ----------
  nextQuestion() {
    const B = this.B;
    B.busy = false;
    B.turn++;
    let q, sub = null, kindLabel;
    if (B.phase === 'read' || B.phase === 'bossread') {
      const R = B.reading;
      q = R.list[R.pi];
      sub = q.qs[R.qi];
      kindLabel = '長文読解';
    } else {
      const list = B.reviewList || B.towerList || Game.questions(B.mode === 'main' ? B.g.pool : B.st.pool);
      q = Game.pickQuestion(list, B.used, B.d);
      B.used.add(q.id);
      kindLabel = { mc: '文法', order: '並べかえ', type: '打ちこみ' }[q.k] || '文法';
    }
    B.q = q; B.sub = sub;
    B.qStart = performance.now();
    this.updateSp();
    U.$('#q-kind', this.el).textContent = kindLabel;
    const E = B.E;
    let cnt;
    if (E.kind === 'boss') cnt = B.phase === 'bossread' ? '最後の一撃！文章問題' : `バリア 残り${5 - B.bossHits}`;
    else if (E.kind === 'read') cnt = `第${B.reading.qi + 1}問 / ${q.qs.length}問`;
    else if (E.kind === 'review') cnt = `ふくしゅう のこり${Math.ceil(E.hp / E.seg)}問　<small>${U.esc(Game.poolGroup(q.pool))}</small>`;
    else cnt = B.mode === 'tower' ? `${B.floor}階　${B.turn}問目` : `${B.turn}問目`;
    U.$('#q-count', this.el).innerHTML = cnt;
    this.el.classList.toggle('reading', !!sub);
    const body = U.$('#bt-body', this.el);
    body.scrollTop = 0;
    if (sub) this.renderReading(body, q, sub);
    else if (q.k === 'order') this.renderOrder(body, q);
    else if (q.k === 'type') this.renderType(body, q);
    else this.renderMC(body, q);
    // おとも（キララ）のヒント
    if (Game.petHas(B.pet, 'hint') && (sub || q.k === 'mc') && Math.random() < 0.25 + 0.05 * B.pet.plus) {
      const right = sub ? (sub.a || 0) : (q.a || 0);
      const wrongs = U.$$('.choice', body).filter(b => +b.dataset.ci !== right);
      if (wrongs.length >= 2) {
        setTimeout(() => {
          U.pick(wrongs).classList.add('removed');
          this.petHop();
          UI.toast(`${B.pet.def.name}が、まちがいの選択肢を1つ消してくれた！`, 1800);
        }, 400);
      }
    }
    // タイマー（エクストラ）
    clearInterval(this.timerId);
    const tm = U.$('#q-timer', this.el);
    if (tm) this.timerId = setInterval(() => { tm.textContent = '⏱ ' + ((performance.now() - B.qStart) / 1000).toFixed(1) + '秒'; }, 100);
  },

  choicesHtml(c) {
    const order = U.shuffle(c.map((_, i) => i));
    this.B.order = order;
    const ja = c.some(hasJa);
    return `<div class="choices ${ja || c.some(s => s.length > 28) ? 'one' : ''}">${order.map((ci, k) => `
      <button class="choice ${hasJa(c[ci]) ? 'ja' : ''}" data-act="pick" data-n="${k}" data-ci="${ci}"><span class="mk">${MARKS[k]}</span><span class="tx">${U.esc(c[ci])}</span></button>`).join('')}</div>`;
  },

  renderMC(body, q) {
    body.innerHTML = `<div class="q-lead">( ) に入る最も適切なものを選ぼう</div>
      <div class="q-text ${hasJa(q.q) && !/[a-z]{3}/i.test(q.q) ? '' : 'en'}">${U.fmt(q.q)}</div>
      ${q.j ? `<div class="q-ja">${U.esc(q.j)}</div>` : ''}
      ${this.choicesHtml(q.c)}`;
    if (!/\(\s*\)/.test(q.q)) U.$('.q-lead', body).textContent = '最も適切なものを選ぼう';
    this.bindPick(body, ci => ci === (q.a || 0));
  },

  renderReading(body, q, sub) {
    const paras = q.p.split(/\n+/).map(s => `<p>${U.fmt(s)}</p>`).join('');
    body.innerHTML = `<div class="passage">${q.title ? `<h4>${U.esc(q.title)}</h4>` : ''}${paras}</div>
      <div class="qside"><div class="q-lead">次の問いに答えよう</div>
        <div class="q-text" style="font-size:19px">${U.fmt(sub.q)}</div>${this.choicesHtml(sub.c)}</div>`;
    this.bindPick(body, ci => ci === (sub.a || 0));
  },

  bindPick(body, isOk) {
    U.$$('.choice', body).forEach(b => b.addEventListener('click', () => {
      if (this.B.busy) return;
      const ci = +b.dataset.ci;
      const ok = isOk(ci);
      U.$$('.choice', body).forEach(x => {
        x.disabled = true;
        if (isOk(+x.dataset.ci)) x.classList.add('correct');
      });
      if (!ok) b.classList.add('wrong');
      this.answer(ok, { picked: ci });
    }));
  },

  orderTokens(s) {
    const m = s.trim().match(/^(.*?)([.?!])?$/);
    return { words: m[1].split(/\s+/), punct: m[2] || '' };
  },

  renderOrder(body, q) {
    const { words, punct } = this.orderTokens(q.o);
    const tiles = U.shuffle(words.concat(q.x || []));
    const picked = [];
    body.innerHTML = `<div class="q-lead">日本語に合うように、単語を正しい順にならべよう${q.x ? '（使わない単語が1つあります）' : ''}</div>
      <div class="q-text">${U.esc(q.j || '')}</div>
      <div style="display:flex;align-items:flex-end;gap:6px"><div class="order-ans" id="o-ans" style="flex:1"></div><span style="font-size:26px;font-weight:800">${punct}</span></div>
      <div class="order-pool" id="o-pool">${tiles.map((w, i) => `<button class="tile" data-i="${i}">${U.esc(w)}</button>`).join('')}</div>
      <div class="actions"><button class="btn" id="o-reset">↺ やりなおす</button><button class="btn primary" id="o-ok">こたえる</button></div>`;
    const ans = U.$('#o-ans', body), pool = U.$('#o-pool', body);
    const draw = () => {
      ans.innerHTML = picked.map((i, k) => `<button class="tile" data-k="${k}">${U.esc(tiles[i])}</button>`).join('');
      U.$$('.tile', pool).forEach(t => t.classList.toggle('used', picked.includes(+t.dataset.i)));
    };
    pool.addEventListener('click', e => {
      const t = e.target.closest('.tile'); if (!t || this.B.busy) return;
      const i = +t.dataset.i; if (picked.includes(i)) return;
      picked.push(i); Sound.flip(); draw();
    });
    ans.addEventListener('click', e => {
      const t = e.target.closest('.tile'); if (!t || this.B.busy) return;
      picked.splice(+t.dataset.k, 1); draw();
    });
    U.$('#o-reset', body).onclick = () => { if (!this.B.busy) { picked.length = 0; draw(); } };
    U.$('#o-ok', body).onclick = () => {
      if (this.B.busy) return;
      const need = words.length;
      if (picked.length !== need) { UI.toast(`単語を${need}こならべてね（いま${picked.length}こ）${picked.length > need && q.x ? '<br>使わない単語が1つあるよ' : ''}`); return; }
      const mine = picked.map(i => tiles[i]).join(' ');
      const okList = [words.join(' ')].concat((q.alt || []).map(a => this.orderTokens(a).words.join(' ')));
      const ok = okList.includes(mine);
      this.answer(ok, { mine: mine + punct });
    };
  },

  renderType(body, q) {
    let n = 0;
    const qHtml = U.esc(q.q).replace(/\(\s*\)/g, () => `<span class="blank num">${'①②③④⑤⑥'[n++]}</span>`);
    body.innerHTML = `<div class="q-lead">日本語に合うように、空らんに入る英語を打ちこもう</div>
      <div class="q-text en">${qHtml}</div>
      ${q.j ? `<div class="q-ja">${U.esc(q.j)}</div>` : ''}
      ${q.ans.map((_, i) => `<div class="type-row"><span class="lbl">${'①②③④⑤⑥'[i]}</span><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-i="${i}"></div>`).join('')}
      <div class="actions"><button class="btn primary" id="t-ok">こたえる</button></div>`;
    const inputs = U.$$('input', body);
    setTimeout(() => inputs[0] && inputs[0].focus(), 50);
    const submit = () => {
      if (this.B.busy) return;
      const vals = inputs.map(i => i.value);
      if (vals.some(v => !v.trim())) { UI.toast('すべての空らんに入れてね'); return; }
      const res = q.ans.map((alts, i) => alts.some(a => U.normAnswer(a) === U.normAnswer(vals[i])));
      inputs.forEach((inp, i) => { inp.disabled = true; inp.style.borderColor = res[i] ? '#27ae60' : '#e74c3c'; });
      this.answer(res.every(Boolean), { vals });
    };
    inputs.forEach((inp, i) => inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (inputs[i + 1]) inputs[i + 1].focus(); else submit(); }
    }));
    U.$('#t-ok', body).onclick = submit;
  },

  // ---------- 答えたあと ----------
  async answer(ok, info) {
    const B = this.B;
    if (B.busy) return;
    B.busy = true;
    clearInterval(this.timerId);
    const elapsed = (performance.now() - B.qStart) / 1000;
    const qid = B.sub ? B.q.id + '#' + B.reading.qi : B.q.id;
    Game.record(B.d, B.gid, qid, ok);
    let timeInfo = null;
    if (B.mode === 'extra') {
      const r = B.d.xt[qid] || (B.d.xt[qid] = { b: 0, l: 0, n: 0 });
      const prevBest = r.b;
      r.l = Math.round(elapsed * 10) / 10; r.n++;
      const newBest = ok && (!r.b || elapsed < r.b);
      if (newBest) r.b = Math.round(elapsed * 10) / 10;
      timeInfo = { t: elapsed, best: r.b, prevBest, newBest };
    }
    if (ok) { B.correct++; B.combo++; Sound.correct(); } else { B.wrong++; B.combo = 0; Sound.wrong(); }
    B.P.combo = B.combo;
    if (B.combo > (B.d.st.maxCombo || 0)) B.d.st.maxCombo = B.combo;
    if (ok) Game.mission(B.d, 'combo', B.combo);
    if (ok && U.$('#sp-btn', this.el) && B.phase === 'grammar') {
      const before = B.sp;
      B.sp = B.d.sp = Math.min(SPECIAL.need, B.sp + 1);   // ゲージは次のバトルにも持ちこす
      if (B.sp === SPECIAL.need && before < SPECIAL.need) setTimeout(() => this.msg('⚡ 必殺技ゲージがたまった！'), 200);
    }
    this.updateSp();
    this.comboBadge();
    await U.sleep(350);
    if (ok) { await this.playerAttack(); await this.petAfterCorrect(); }
    else await this.enemyAttack();
    if (B.P.hp > 0 && B.E.hp > 0) await this.statusTick();
    this.updateBars();
    this.showExplain(ok, info, timeInfo);
  },

  async playerAttack() {
    const B = this.B, { E, P } = B;
    const en = U.$('#bt-enemy', this.el);
    B.expGain += 2;
    if (P.status === 'para' && Math.random() < 0.3) {
      this.msg('しびれて動けない！');
      await U.sleep(900);
      return;
    }
    void en;
    const doHit = (dmg, crit, label) => this.hitFx(dmg, crit, label);
    if (E.kind === 'boss') {
      const crit = Math.random() < 0.08 + P.crit / 100;
      if (crit) B.bonusCoins += 20;
      if (B.phase === 'grammar') {
        B.bossHits++;
        await doHit(E.seg, crit, crit ? `${E.seg}` : null);
        if (B.bossHits >= 5) {
          E.hp = E.seg;
          this.updateBars();
          this.msg('バリアがこわれた！');
          await U.sleep(900);
          B.phase = 'bossread';
          this.setupReading(B.bossList, Math.floor(Math.random() * B.bossList.length));
        }
      } else {
        await doHit(E.hp, true, `${E.hp}`);
      }
      return;
    }
    if (E.kind === 'read' || E.kind === 'review') {
      const crit = Math.random() < 0.08 + P.crit / 100;
      if (crit) B.bonusCoins += 20;
      await doHit(Math.min(E.hp, E.seg), crit);
      return;
    }
    const h = Game.playerHit(P, E);
    await doHit(h.dmg, h.crit);
    if (E.hp > 0 && Math.random() < Game.doubleChance(E, P)) {
      this.msg('すばやさを生かして、もう一撃！');
      await U.sleep(300);
      const h2 = Game.playerHit(P, E);
      await doHit(Math.max(1, Math.round(h2.dmg * 0.5)), h2.crit);
    }
  },

  // 敵にダメージを与える演出
  async hitFx(dmg, crit, label, color) {
    const E = this.B.E;
    const en = U.$('#bt-enemy', this.el);
    const sl = document.createElement('div');
    const c = color || (crit ? '#ffe066' : '#fff');
    sl.innerHTML = `<svg class="slash" viewBox="0 0 100 100"><path d="M12,88 L88,12" stroke="${c}" stroke-width="${crit ? 9 : 6}" stroke-linecap="round"/>${crit ? `<path d="M12,12 L88,88" stroke="${c}" stroke-width="9" stroke-linecap="round"/>` : ''}</svg>`;
    const svg = sl.firstChild;
    U.$('#bt-scene', this.el).appendChild(svg);
    setTimeout(() => svg.classList.add('fade'), 10);
    setTimeout(() => svg.remove(), 900);
    crit ? Sound.crit() : Sound.hit();
    en.classList.remove('hit'); void en.offsetWidth; en.classList.add('hit');
    E.hp = Math.max(0, E.hp - dmg);
    this.popNum(`${crit ? '<small>CRITICAL!</small>' : ''}${label || dmg}`, { cls: crit ? 'crit' : '', top: '24%' });
    this.updateBars();
    await U.sleep(650);
  },

  // ---------- おとも ----------
  petHop() {
    const p = U.$('#bt-pet', this.el);
    if (!p) return;
    p.classList.remove('act'); void p.offsetWidth; p.classList.add('act');
  },

  async petAfterCorrect() {
    const B = this.B, pet = B.pet;
    if (!pet) return;
    const lv = pet.plus;
    if (Game.petHas(pet, 'heal') && B.P.hp > 0 && B.P.hp < B.P.maxHp) {
      const h = Math.min(B.P.maxHp - B.P.hp, Math.max(1, Math.round(B.P.maxHp * (0.06 + 0.01 * lv))));
      B.P.hp += h;
      this.petHop(); Sound.heal();
      this.popNum(`+${h}`, { cls: 'heal', left: '110px', top: '45%' });
      this.updateBars();
      await U.sleep(550);
    }
    if (Game.petHas(pet, 'assist') && B.E.hp > 0 && Math.random() < 0.25 + 0.03 * lv) {
      this.petHop();
      this.msg(`${pet.def.name}もいっしょにアタック！`);
      await U.sleep(500);
      if (B.E.kind === 'grammar') {
        const h = Game.playerHit(B.P, B.E);
        await this.hitFx(Math.max(1, Math.round(h.dmg * 0.4)), false, null, '#ffb3d1');
      } else {
        B.bonusCoins += 10;
        this.popNum('+10コイン', { cls: 'heal', top: '24%' });
        await U.sleep(500);
      }
    }
  },

  async enemyAttack() {
    const B = this.B, { E, P } = B;
    const en = U.$('#bt-enemy', this.el);
    const pl = U.$('#bt-player', this.el);
    if (E.kind === 'review') {
      this.msg('だいじょうぶ、もう一度！');
      await U.sleep(900);
      return;
    }
    const n = Game.enemyActions(E, P);
    if (n > 1) { this.msg(`${E.name}の${n}回連続攻撃！`); await U.sleep(700); }
    for (let i = 0; i < n && P.hp > 0; i++) {
      en.classList.remove('attack'); void en.offsetWidth; en.classList.add('attack');
      await U.sleep(220);
      if (Game.petHas(B.pet, 'guard') && Math.random() < 0.15 + 0.03 * B.pet.plus) {
        this.petHop(); Sound.flip();
        this.msg(`${B.pet.def.name}がまもってくれた！`);
        await U.sleep(900);
        continue;
      }
      const h = Game.enemyHit(E, n > 1 ? 0.75 : 1);
      P.hp = Math.max(0, P.hp - h.dmg);
      Sound.hurt();
      const fl = U.$('#bt-flash', this.el); fl.classList.remove('red'); void fl.offsetWidth; fl.classList.add('red');
      const sc = U.$('#bt-scene', this.el); sc.classList.remove('bt-shake'); void sc.offsetWidth; sc.classList.add('bt-shake');
      pl.classList.remove('hurt'); void pl.offsetWidth; pl.classList.add('hurt');
      this.popNum(`${h.crit ? '<small>痛恨の一撃！</small>' : ''}-${h.dmg}`, { cls: 'me', left: '110px', top: '45%' });
      // 状態異常
      if (E.status && !P.status && P.hp > 0 && Math.random() < E.rate * (1 - P.resist / 100)) {
        P.status = E.status; P.stTurns = 5;
        await U.sleep(400);
        this.msg(`${STATUS[E.status].name}になった！`);
      }
      this.updateBars();
      await U.sleep(650);
    }
  },

  async statusTick() {
    const P = this.B.P;
    if (!P.status) return;
    const rate = P.status === 'poison' ? 0.06 : P.status === 'burn' ? 0.03 : 0;
    if (rate) {
      const dmg = Math.max(1, Math.round(P.maxHp * rate));
      P.hp = Math.max(1, P.hp - dmg);
      this.popNum(`-${dmg}`, { cls: 'me', left: '110px', top: '55%' });
      this.updateBars();
      await U.sleep(500);
    }
    P.stTurns--;
    if (P.stTurns <= 0) {
      this.msg(`${STATUS[P.status].name}が治った！`);
      P.status = null;
      this.updateBars();
      await U.sleep(600);
    }
  },

  showExplain(ok, info, timeInfo) {
    const B = this.B, q = B.q, sub = B.sub;
    let ansHtml = '', tr = '', ex = '';
    if (sub) {
      ansHtml = `<span class="en">${U.esc(sub.c[sub.a || 0])}</span>`;
      if (!ok && info.picked != null) ansHtml += `<p style="color:#e74c3c">あなたの答え：${U.esc(sub.c[info.picked])}</p>`;
      ex = sub.e || '';
      tr = '';
    } else if (q.k === 'order') {
      ansHtml = `<span class="en">${U.esc(q.o)}</span>` + (!ok ? `<p style="color:#e74c3c">あなたの答え：${U.esc(info.mine)}</p>` : '');
      tr = q.t || q.j || ''; ex = q.e || '';
    } else if (q.k === 'type') {
      const full = this.fillBlanks(q.q, q.ans.map(a => a[0]));
      ansHtml = q.ans.map((a, i) => `<span class="en">${'①②③④⑤⑥'[i]} ${U.esc(a.join(' / '))}</span>`).join('　') + `<p class="en" style="font-size:17px">${U.esc(full)}</p>`;
      if (!ok) ansHtml += `<p style="color:#e74c3c">あなたの答え：${info.vals.map(v => U.esc(v)).join(' / ')}</p>`;
      tr = q.t || q.j || ''; ex = q.e || '';
    } else {
      const full = this.fillBlanks(q.q, [q.c[q.a || 0]]);
      const k = B.order.indexOf(q.a || 0);
      ansHtml = `<span class="en">${MARKS[k]}　${U.esc(q.c[q.a || 0])}</span>` + (/\(\s*\)/.test(q.q) ? `<p class="en" style="font-size:17px">${U.esc(full)}</p>` : '');
      if (!ok && info.picked != null) ansHtml += `<p style="color:#e74c3c">あなたの答え：${MARKS[B.order.indexOf(info.picked)]}　${U.esc(q.c[info.picked])}</p>`;
      tr = q.t || q.j || ''; ex = q.e || '';
    }
    // 読み上げる英文（日本語がまざる問題や長文はなし）
    let sayText = '';
    if (!sub) {
      if (q.k === 'order') sayText = q.o;
      else if (q.k === 'type') sayText = this.fillBlanks(q.q, q.ans.map(a => a[0]));
      else sayText = /\(\s*\)/.test(q.q) ? this.fillBlanks(q.q, [q.c[q.a || 0]]) : q.c[q.a || 0];
      if (hasJa(sayText) || !/[a-z]/i.test(sayText) || !Voice.can()) sayText = '';
    }
    let tm = '';
    if (timeInfo) {
      tm = `<div class="sec tm"><h5>タイム</h5><p>今回 <b style="color:#7d5bd8">${U.fmtSec(timeInfo.t)}</b>　ベスト ${timeInfo.best ? U.fmtSec(timeInfo.best) : '―'} ${timeInfo.newBest && timeInfo.prevBest ? '<b>🎉 ベスト更新！</b>' : ''}</p></div>`;
    }
    const box = document.createElement('div');
    box.className = 'explain';
    box.innerHTML = `<div class="ex-body">
        <div class="verdict ${ok ? 'ok' : 'ng'}"><span class="mark">${ok ? '○' : '×'}</span>${ok ? '正解！' : 'ざんねん…'}</div>
        <div class="sec ans"><h5>正しい答え${sayText ? ' <button class="btn small say-btn" data-act="say">🔊 読み上げ</button>' : ''}</h5><div>${ansHtml}</div></div>
        ${tr ? `<div class="sec tr"><h5>和訳</h5><p>${U.esc(tr)}</p></div>` : ''}
        ${ex ? `<div class="sec ex"><h5>解説</h5><p>${U.fmt(ex)}</p></div>` : ''}
        ${sub && q.t ? `<details class="sec tr"><summary style="font-weight:800;cursor:pointer">📖 本文の和訳を見る</summary><p>${U.esc(q.t).replace(/\n/g, '<br>')}</p></details>` : ''}
        ${tm}
      </div>
      <div class="ex-foot"><button class="btn primary big" data-act="next">${this.nextLabel()} ▶</button></div>`;
    this.el.appendChild(box);
    if (sayText) {
      U.$('[data-act=say]', box).addEventListener('click', () => Voice.say(sayText));
      if (B.d.opt.voice) setTimeout(() => Voice.say(sayText), 250);
    }
    U.$('[data-act=next]', box).addEventListener('click', () => {
      Voice.stop();
      box.remove();
      this.afterExplain(ok);
    });
  },

  fillBlanks(text, words) {
    let i = 0;
    return text.replace(/\(\s*\)/g, () => words[i++] || words[words.length - 1]).replace(/\*\*|__/g, '');
  },

  nextLabel() {
    const { E, P } = this.B;
    if (E.hp <= 0) return '勝利！';
    if (P.hp <= 0) return 'つぎへ';
    return '次の問題へ';
  },

  afterExplain(ok) {
    const B = this.B;
    if (B.E.hp <= 0) return this.victory();
    if (B.P.hp <= 0) return this.defeat();
    // 長文の進行
    if (B.sub) {
      const R = B.reading;
      R.qi++;
      const cur = R.list[R.pi];
      if (R.qi >= cur.qs.length || (B.phase === 'bossread' && !ok)) {
        R.pi = (R.pi + 1) % R.list.length;
        R.qi = 0;
        if (B.E.hp > 0) UI.toast('つぎの文章に進みます');
      }
    }
    this.nextQuestion();
  },

  // ---------- 勝ち・負け ----------
  async victory() {
    const B = this.B, d = B.d;
    const en = U.$('#bt-enemy', this.el);
    en.classList.add('dead');
    Music.stop();
    Sound.victory();
    await U.sleep(900);
    const isRev = B.mode === 'review', isTower = B.mode === 'tower';
    const progObj = B.mode === 'main' ? d.main : d.extra;
    const prog = isRev || isTower ? 0 : progObj[B.gid] || 0;
    const first = !isRev && !isTower && B.index >= prog;
    if (isRev) d.st.reviews = (d.st.reviews || 0) + 1;
    const perfect = B.E.kind === 'boss' && B.wrong === 0;
    if (perfect) d.st.perfectBoss = (d.st.perfectBoss || 0) + 1;
    const rw = Game.rewards(B.ctx, first, d);
    const exp = rw.exp + B.expGain;
    const coins = rw.coins + B.bonusCoins;
    const lv0 = d.lv;
    d.coins += coins;
    const ups = Game.gainExp(d, exp);
    if (first) progObj[B.gid] = B.index + 1;
    d.st.wins++;
    // ステージの★（まちがいの数で決まる。いちばんよい記録をのこす）
    let starHtml = '', starRw = [];
    if (B.mode === 'main' || B.mode === 'extra') {
      const key = `${B.gid}-${B.index}`, s = Game.starsFor(B.wrong), old = d.stars[key] || 0;
      if (s > old) d.stars[key] = s;
      starRw = Game.claimStarRewards(d);
      starHtml = `<div class="res-stars">${[1, 2, 3].map(k => `<i class="${k <= s ? 'on' : ''}" style="animation-delay:${0.15 + k * 0.25}s">★</i>`).join('')}</div>
        <p class="res-star-note">${s === 3 ? 'ノーミス！' : s === 2 ? 'まちがい2問以内' : 'まちがい3問以上'}${s > old && old ? '　<b>★ 記録更新！</b>' : ''}${s < 3 ? `<br><small>${s === 2 ? 'ノーミスで ★3' : 'まちがい2問以内で ★2、ノーミスで ★3'}</small>` : ''}</p>`;
    }
    // ミッション
    Game.mission(d, 'win', 1);
    if (starHtml && Game.starsFor(B.wrong) === 3) Game.mission(d, 'star3', 1);
    if (isTower) Game.mission(d, 'tower', 1);
    // 宝箱
    const chest = Game.rollChest(d, B.ctx, B.mode === 'main' || B.mode === 'extra' ? Game.starsFor(B.wrong) : 0, B.E.boss);
    // 無限の塔：記録と、ボスを倒したときの回復
    let towerHtml = '', healed = 0;
    if (isTower) {
      const newBest = B.floor > d.tower.best;
      d.tower.best = Math.max(d.tower.best, B.floor);
      d.tower.floors = (d.tower.floors || 0) + 1;
      if (B.E.boss) { healed = Math.min(B.P.maxHp - B.P.hp, Math.round(B.P.maxHp * TOWER.healOnBoss)); B.P.hp += healed; }
      towerHtml = `<p class="tw-res">🗼 ${B.floor}階を突破！${newBest ? '　<b>🏆 新記録！</b>' : `（最高 ${d.tower.best}階）`}</p>
        <p style="margin:2px 0">のこりHP <b>${B.P.hp} / ${B.P.maxHp}</b>${healed ? `　<span style="color:#27ae60">（ボスを倒して +${healed} 回復！）</span>` : ''}</p>
        ${(B.floor + 1) % TOWER.bossEvery === 0 ? '<p style="color:#c0392b;font-weight:800">⚠ 次の階はボス！</p>' : ''}`;
    }
    let rec = '';
    if (B.mode === 'extra') {
      const t = (performance.now() - B.startTime) / 1000;
      const key = `${B.gid}-${B.index}`;
      const best = d.xs[key];
      if (!best || t < best) { d.xs[key] = Math.round(t * 10) / 10; rec = `<p>クリアタイム <b>${U.fmtSec(t)}</b> 🎉 ベスト記録！</p>`; }
      else rec = `<p>クリアタイム ${U.fmtSec(t)}（ベスト ${U.fmtSec(best)}）</p>`;
    }
    const achs = Game.checkAch(d);
    Save.write(true);
    UI.showAch(achs);
    this.showStarRewards(starRw);
    const groupDone = first && B.index === B.g.stages.length - 1;
    const hasNext = isTower || B.index + 1 < B.g.stages.length;
    const ov = document.createElement('div');
    ov.className = 'result';
    ov.innerHTML = `<div class="panel">
      <h2>WIN!</h2>
      <p style="margin:4px 0">${B.E.name}を倒した！　正解 ${B.correct}問 / まちがい ${B.wrong}問</p>
      ${first ? '<p style="color:#e67e22;font-weight:800">✨ 初回クリアボーナス！</p>' : ''}
      ${isRev ? `<p style="color:#27ae60;font-weight:800">📘 にがてな問題を ${B.E.need}問 こくふくした！</p>` : ''}
      ${perfect ? '<p style="color:#e67e22;font-weight:800">🌟 ノーミスでボスを倒した！</p>' : ''}
      ${starHtml}${towerHtml}
      ${chest ? `<div class="chest-box" data-act="chest"><div class="chest">🎁</div><div class="chest-tx">宝箱が出た！ タップして開けよう</div></div>` : ''}
      <div class="rw"><div>EXP +${exp}</div><div>🪙 +${coins}</div></div>
      ${B.bonusCoins ? `<p style="font-size:13px">（会心の一撃ボーナス +${B.bonusCoins}コインをふくむ）</p>` : ''}
      ${ups ? `<div class="lvup">LEVEL UP!  Lv.${lv0} → Lv.${d.lv}　能力ポイント +${ups * CONFIG.POINTS_PER_LEVEL}</div>` : ''}
      ${rec}
      <div class="acts">
        ${hasNext && !groupDone ? `<button class="btn primary big" data-act="next">${isTower ? `▶ ${B.floor + 1}階へのぼる` : '▶ 次の敵へすすむ'}</button>` : ''}
        <button class="btn blue" data-act="stages">${isRev ? 'ふくしゅうの間へ' : isTower ? '塔を出る' : 'ステージ選択へ'}</button>
        <button class="btn" data-act="home">ホームへもどる</button>
      </div></div>`;
    this.el.appendChild(ov);
    if (ups) Sound.levelup();
    const go = async (where) => {
      if (groupDone) {
        ov.remove();
        await UI.story(B.g.clear, { title: (B.mode === 'main' ? `第${B.g.no}章 クリア！` : `${B.g.name} クリア！`), parent: this.el });
        // 魔王を倒したら、修了証
        if (B.mode === 'main' && B.gid === CHAPTERS[CHAPTERS.length - 1].id) return UI.go('cert', { fresh: true });
      }
      if (where === 'next' && isTower) UI.go('battle', { mode: 'tower', gid: 'tower', index: 0, floor: B.floor + 1, hp: B.P.hp });
      else if (where === 'next') UI.go('battle', { mode: B.mode, gid: B.gid, index: B.index + 1 });
      else if (where === 'stages') this.backToStages();
      else UI.go('home');
    };
    UI.bind(ov, {
      next: () => go('next'), stages: () => go('stages'), home: () => go('home'),
      chest: t => {
        if (t.classList.contains('open')) return;
        t.classList.add('open');
        Sound.levelup();
        U.$('.chest', t).textContent = chest.ticket ? '🎫' : chest.coins ? '🪙' : '🎒';
        U.$('.chest-tx', t).innerHTML = `<b>${Game.rewardText(chest)}</b> を手に入れた！`;
        UI.refreshCoins();
      },
    });
  },

  async defeat() {
    const B = this.B, d = B.d;
    Music.stop();
    Sound.lose();
    d.st.loses++;
    const ups = Game.gainExp(d, B.expGain);
    const achs = Game.checkAch(d);
    Save.write(true);
    UI.showAch(achs);
    const ov = document.createElement('div');
    ov.className = 'result';
    const isTower = B.mode === 'tower';
    ov.innerHTML = `<div class="panel">
      <h2 class="lose">やられてしまった…</h2>
      ${isTower ? `<p class="tw-res">🗼 ${B.floor}階でちからつきた…（最高記録 ${d.tower.best}階）</p>` : ''}
      <p>正解 ${B.correct}問 / まちがい ${B.wrong}問</p>
      <p>正解した分の経験値 <b>+${B.expGain}</b> はもらえたよ。</p>
      ${ups ? `<div class="lvup">LEVEL UP! Lv.${d.lv}</div>` : ''}
      <p style="font-size:14px;color:#5a5070">ヒント：能力強化でHPを上げたり、ショップで回復アイテムを買ったりしよう。<br>素早さを上げると、敵の連続攻撃をへらせるよ。</p>
      <div class="acts">
        <button class="btn primary big" data-act="retry">${isTower ? '🗼 塔の入り口へ' : '↺ もう一度たたかう'}</button>
        ${isTower ? '' : '<button class="btn blue" data-act="stages">ステージ選択へ</button>'}
        <button class="btn" data-act="home">ホームへもどる</button>
      </div></div>`;
    this.el.appendChild(ov);
    UI.bind(ov, {
      retry: () => isTower ? UI.go('tower') : UI.go('battle', { mode: B.mode, gid: B.gid, index: B.index }),
      stages: () => this.backToStages(),
      home: () => UI.go('home'),
    });
  },

  // ---------- 必殺技 ----------
  updateSp() {
    const B = this.B, btn = U.$('#sp-btn', this.el);
    if (!B || !btn) return;
    const ready = B.sp >= SPECIAL.need && !B.busy && B.phase === 'grammar';
    btn.disabled = !ready;
    btn.classList.toggle('ready', ready);
    btn.style.setProperty('--p', Math.round(B.sp / SPECIAL.need * 100) + '%');
    U.$('#sp-g', btn).textContent = B.sp >= SPECIAL.need ? 'OK!' : `${B.sp}/${SPECIAL.need}`;
  },

  async special() {
    const B = this.B;
    if (!B || B.busy || B.sp < SPECIAL.need || B.phase !== 'grammar') return;
    if (U.$('.explain', this.el) || document.getElementById('modal-root').children.length) return;
    B.busy = true;
    B.sp = B.d.sp = 0;
    this.updateSp();
    B.d.st.specials = (B.d.st.specials || 0) + 1;
    Game.mission(B.d, 'special', 1);
    // 演出
    const sc = U.$('#bt-scene', this.el);
    const fx = document.createElement('div');
    fx.className = 'sp-fx';
    fx.innerHTML = '<span>⚡ 必殺技！ ⚡</span>';
    sc.appendChild(fx);
    U.$('#bt-player', this.el).classList.add('sp-jump');
    Sound.charge();
    await U.sleep(900);
    fx.remove();
    U.$('#bt-player', this.el).classList.remove('sp-jump');
    const E = B.E;
    if (E.kind === 'boss') {
      B.bossHits++;
      await this.hitFx(E.seg, true, '必殺！', '#7ad7ff');
      if (B.bossHits >= 5) {
        E.hp = E.seg;
        this.updateBars();
        this.msg('バリアがこわれた！');
        await U.sleep(900);
        B.phase = 'bossread';
        this.setupReading(B.bossList, Math.floor(Math.random() * B.bossList.length));
        this.nextQuestion();
        return;
      }
    } else {
      const h = Game.playerHit(B.P, E);
      await this.hitFx(Math.max(1, Math.min(Math.round(h.dmg * SPECIAL.mul), Math.round(E.maxHp * SPECIAL.cap))), true, null, '#7ad7ff');
    }
    if (E.hp <= 0) { clearInterval(this.timerId); this.updateBars(); return this.victory(); }
    B.busy = false;
    this.updateSp();
  },

  // ★のごほうびのお知らせ
  showStarRewards(list) {
    (list || []).forEach((r, i) => setTimeout(() => {
      UI.toast(`⭐ ★を${r.need}こ集めた！<br><small>ごほうび：${Game.starRewardText(r)}</small>`, 3400);
      Sound.coin();
    }, 400 + i * 1200));
    if (list && list.length) setTimeout(() => UI.refreshCoins(), 500);
  },

  // 連続正解の表示
  comboBadge() {
    const B = this.B;
    let el = U.$('#bt-combo', this.el);
    if (B.combo < 2) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'bt-combo';
      el.className = 'bt-combo';
      U.$('#bt-scene', this.el).appendChild(el);
    }
    const bonus = B.E.kind === 'grammar' ? Math.round((Game.comboMul(B.combo) - 1) * 100) : 0;
    el.innerHTML = `<b>${B.combo}</b> COMBO!${bonus ? `<small>こうげき +${bonus}%</small>` : ''}`;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    if (B.combo === 5 || B.combo === 10) Sound.levelup();
  },

  // ---------- どうぐ ----------
  openItems() {
    const B = this.B, d = B.d;
    if (B.busy) { UI.toast('いまは使えません'); return; }
    const owned = ITEMS.filter(it => (d.items[it.id] || 0) > 0);
    const m = UI.modal(`<h3>🎒 どうぐ</h3>
      ${owned.length ? owned.map(it => `<div class="shop-row">${Art.item(it.icon, it.color)}<div><div class="nm">${it.name} ×${d.items[it.id]}</div><div class="ds">${it.desc}</div></div>
        <button class="btn small green" data-act="use" data-id="${it.id}">使う</button></div>`).join('') : '<p style="text-align:center">どうぐを持っていません。<br>ショップで買えます。</p>'}
      <div class="mbtns"><button class="btn" data-act="close">とじる</button></div>`, {
      handlers: {
        use: t => {
          const it = Game.item(t.dataset.id);
          const r = this.useItem(it);
          if (r) { d.items[it.id]--; Save.write(); m.close(); }
        },
      },
    });
  },

  useItem(it) {
    const B = this.B, P = B.P, u = it.use;
    if (u.hint) {
      const wrongs = U.$$('.choice:not(.removed):not(:disabled)', this.el).filter(b => {
        const ci = +b.dataset.ci;
        const right = B.sub ? (B.sub.a || 0) : (B.q.a || 0);
        return ci !== right;
      });
      if (!wrongs.length || wrongs.length < 2) { UI.toast('この問題では使えません'); return false; }
      U.pick(wrongs).classList.add('removed');
      UI.toast('まちがいの選択肢を1つ消した！');
      return true;
    }
    if (u.power) {
      if (P.power > 1) { UI.toast('もう使っています'); return false; }
      P.power = u.power; this.updateBars(); UI.toast('攻撃力が上がった！'); Sound.heal(); return true;
    }
    let did = false;
    if (u.cure && P.status && u.cure.includes(P.status)) { UI.toast(`${STATUS[P.status].name}が治った！`); P.status = null; did = true; }
    if (u.heal) {
      if (P.hp < P.maxHp) {
        const h = Math.min(P.maxHp - P.hp, Math.round(P.maxHp * u.heal));
        P.hp += h; did = true;
        this.popNum(`+${h}`, { cls: 'heal', left: '110px', top: '45%' });
      }
    }
    if (!did) { UI.toast('いまは使っても効果がありません'); return false; }
    Sound.heal();
    this.updateBars();
    return true;
  },
};
