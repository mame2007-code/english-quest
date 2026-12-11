'use strict';
// ===== スピードチャレンジ（60秒で、できるだけ多く正解する） =====
Screens.speed = {
  range: 'all',
  timerId: 0,

  leave() { clearInterval(this.timerId); if (this.S) this.S.end = true; document.removeEventListener('keydown', this.keyHandler); },

  render(el, params) {
    if (params && params.play) return this.play(el);
    const d = Save.data;
    const ranges = Game.speedRanges(d);
    if (!ranges.some(r => r.id === this.range)) this.range = 'all';
    el.innerHTML = `${UI.bg('sky')}${UI.titleBar('スピードチャレンジ')}
      <div class="content" style="max-width:760px;margin:0 auto;width:100%">
        <div class="panel">
          <div class="sp-top">
            <div class="tw-best sp-best"><small>最高記録</small><b>${d.speed.top}</b><span>点</span></div>
            <ul class="rv-note" style="flex:1;margin:0">
              <li><b>${SPEED.sec}秒</b>で、記号問題にできるだけたくさん正解しよう。</li>
              <li>正解で <b>${SPEED.base}点</b>。連続で正解すると点がふえる（最大 +${SPEED.comboAdd * 10}点）。</li>
              <li>まちがえると、のこり時間が <b>${SPEED.penalty}秒へる</b>。</li>
              <li>終わったら、まちがえた問題の答えと解説が見られるよ。</li>
              <li>キーボードの 1〜4 でも答えられる。</li>
            </ul>
          </div>
          <h4 style="margin:12px 0 6px">出す問題のはんい</h4>
          <div class="sp-ranges">${ranges.map(r => `<button class="btn ${this.range === r.id ? 'blue' : ''}" data-act="range" data-id="${r.id}">${U.esc(r.name)}<small>最高 ${d.speed.best[r.id] || 0}点</small></button>`).join('')}</div>
          <div class="actions"><button class="btn primary big" data-act="start">⏱️ スタート！</button></div>
        </div>
      </div>`;
    UI.bind(el, {
      back: () => UI.go('home'),
      range: t => { this.range = t.dataset.id; UI.go('speed'); },
      start: () => UI.go('speed', { play: true }),
    });
  },

  play(el) {
    const d = Save.data;
    const pool = Game.speedPool(d, this.range);
    const S = this.S = { score: 0, ok: 0, ng: 0, combo: 0, maxCombo: 0, left: SPEED.sec, used: new Set(), wrongs: [], busy: false, q: null, end: false };
    el.classList.add('speed-play');
    el.innerHTML = `${UI.bg('sky')}
      <div class="sp-hud">
        <div class="sp-time"><div class="sp-tbar"><i id="sp-tbar"></i></div><span id="sp-left">${SPEED.sec}</span></div>
        <div class="sp-score"><small>SCORE</small><b id="sp-score">0</b></div>
        <div class="sp-combo" id="sp-combo"></div>
        <button class="btn small gray sp-quit" data-act="quit">やめる</button>
      </div>
      <div class="sp-card" id="sp-card"><div class="sp-count">3</div></div>`;
    this.keyHandler = e => {
      if (!/^[1-4]$/.test(e.key)) return;
      const b = U.$$('.choice', el).find(x => x.dataset.n === String(+e.key - 1));
      if (b) b.click();
    };
    document.addEventListener('keydown', this.keyHandler);
    UI.bind(el, {
      quit: async () => {
        if (S.end) return;
        if (await UI.confirm('やめますか？（この回の記録とごほうびはなしになります）', { yes: 'やめる', no: 'つづける' })) { S.end = true; UI.go('speed'); }
      },
    });
    // 3・2・1 のカウントダウン
    (async () => {
      for (const n of [3, 2, 1]) {
        if (UI.cur !== this) return;
        U.$('#sp-card', el).innerHTML = `<div class="sp-count">${n}</div>`;
        Sound.flip();
        await U.sleep(600);
      }
      if (UI.cur !== this) return;
      Sound.levelup();
      this.t0 = performance.now();
      this.timerId = setInterval(() => this.tick(), 100);
      this.next(pool);
    })();
  },

  tick() {
    const S = this.S;
    if (!S || S.end) return;
    const left = Math.max(0, S.left - (performance.now() - this.t0) / 1000);
    U.$('#sp-left', this.el).textContent = Math.ceil(left);
    const bar = U.$('#sp-tbar', this.el);
    bar.style.width = (left / SPEED.sec * 100) + '%';
    bar.classList.toggle('low', left <= 10);
    if (left <= 0) this.finish();
  },

  next(pool) {
    const S = this.S, d = Save.data;
    if (S.end) return;
    const q = S.q = Game.pickQuestion(pool, S.used, d);
    S.used.add(q.id);
    S.pool = pool;
    const order = U.shuffle(q.c.map((_, i) => i));
    const ja = q.c.some(hasJa) || q.c.some(s => s.length > 24);
    U.$('#sp-card', this.el).innerHTML = `
      <div class="q-text ${hasJa(q.q) && !/[a-z]{3}/i.test(q.q) ? '' : 'en'}">${U.fmt(q.q)}</div>
      ${q.j ? `<div class="q-ja">${U.esc(q.j)}</div>` : ''}
      <div class="choices ${ja ? 'one' : ''}">${order.map((ci, k) => `<button class="choice ${hasJa(q.c[ci]) ? 'ja' : ''}" data-n="${k}" data-ci="${ci}"><span class="mk">${MARKS[k]}</span><span class="tx">${U.esc(q.c[ci])}</span></button>`).join('')}</div>`;
    U.$$('.choice', this.el).forEach(b => b.addEventListener('click', () => this.answer(b)));
    S.busy = false;
  },

  async answer(b) {
    const S = this.S, d = Save.data, q = S.q;
    if (S.busy || S.end) return;
    S.busy = true;
    const right = q.a || 0, ok = +b.dataset.ci === right;
    Game.record(d, q.pool, q.id, ok);
    U.$$('.choice', this.el).forEach(x => { x.disabled = true; if (+x.dataset.ci === right) x.classList.add('correct'); });
    const card = U.$('#sp-card', this.el);
    if (ok) {
      S.ok++; S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      const pt = Game.speedPoint(S.combo);
      S.score += pt;
      Sound.correct();
      this.pop(`+${pt}`, 'ok');
      if (S.combo > (d.st.maxCombo || 0)) d.st.maxCombo = S.combo;
      Game.mission(d, 'combo', S.combo);
      card.classList.remove('ok', 'ng'); void card.offsetWidth; card.classList.add('ok');
      U.$('#sp-score', this.el).textContent = S.score;
      U.$('#sp-combo', this.el).innerHTML = S.combo >= 2 ? `<b>${S.combo}</b> COMBO` : '';
      await U.sleep(260);
    } else {
      S.ng++; S.combo = 0;
      S.wrongs.push({ q, picked: +b.dataset.ci });
      b.classList.add('wrong');
      S.left -= SPEED.penalty;
      Sound.wrong();
      this.pop(`-${SPEED.penalty}秒`, 'ng');
      card.classList.remove('ok', 'ng'); void card.offsetWidth; card.classList.add('ng');
      U.$('#sp-combo', this.el).innerHTML = '';
      this.tick();
      await U.sleep(1100);     // 正しい答えを見る時間
    }
    if (!S.end) this.next(S.pool);
  },

  pop(text, cls) {
    const p = document.createElement('div');
    p.className = 'sp-pop ' + cls;
    p.textContent = text;
    U.$('.sp-hud', this.el).appendChild(p);
    setTimeout(() => p.remove(), 900);
  },

  finish() {
    const S = this.S, d = Save.data;
    if (S.end) return;
    S.end = true;
    clearInterval(this.timerId);
    Music.stop();
    Sound.victory();
    const prev = d.speed.best[this.range] || 0;
    const newBest = S.score > prev;
    if (newBest) d.speed.best[this.range] = S.score;
    d.speed.top = Math.max(d.speed.top, S.score);
    d.speed.plays++;
    const coins = Game.speedReward(S.ok, newBest && S.score > 0);
    d.coins += coins;
    const exp = S.ok * 2;
    const lv0 = d.lv, ups = Game.gainExp(d, exp);
    Game.mission(d, 'speed', S.score);
    const achs = Game.checkAch(d);
    Save.write(true);
    UI.showAch(achs);
    const wl = S.wrongs.map(w => {
      const q = w.q;
      return `<details class="sp-w"><summary><span class="en">${U.fmt(q.q.split('\n').pop())}</span><br>
        <span style="color:#27ae60">○ ${U.esc(q.c[q.a || 0])}</span>　<span style="color:#e74c3c">× ${U.esc(q.c[w.picked])}</span></summary>
        ${q.j ? `<p>${U.esc(q.j)}</p>` : ''}${q.e ? `<p>${U.fmt(q.e)}</p>` : ''}</details>`;
    }).join('');
    const ov = document.createElement('div');
    ov.className = 'result';
    ov.innerHTML = `<div class="panel">
      <h2>TIME UP!</h2>
      <div class="sp-final">${S.score}<small>点</small></div>
      ${newBest && S.score > 0 ? '<p style="color:#e67e22;font-weight:800">🏆 自己ベスト更新！（ボーナス +' + SPEED.bestBonus + 'コイン）</p>' : `<p>このはんいの最高記録：${prev}点</p>`}
      <p>正解 ${S.ok}問 / まちがい ${S.ng}問 / 最大 ${S.maxCombo}連続</p>
      <div class="rw"><div>EXP +${exp}</div><div>🪙 +${coins}</div></div>
      ${ups ? `<div class="lvup">LEVEL UP!  Lv.${lv0} → Lv.${d.lv}</div>` : ''}
      ${wl ? `<h4 style="margin:10px 0 4px">まちがえた問題（タップで解説）</h4><div class="sp-wlist">${wl}</div>
        <p style="font-size:13px;margin:4px 0">まちがえた問題は「ふくしゅう」にも入ったよ。</p>` : (S.ok ? '<p style="color:#27ae60;font-weight:800">🎉 ノーミス！</p>' : '')}
      <div class="acts">
        <button class="btn primary big" data-act="again">↺ もう一回</button>
        <button class="btn blue" data-act="menu">はんいを変える</button>
        <button class="btn" data-act="home">ホームへもどる</button>
      </div></div>`;
    this.el.appendChild(ov);
    if (ups) Sound.levelup();
    UI.bind(ov, { again: () => UI.go('speed', { play: true }), menu: () => UI.go('speed'), home: () => UI.go('home') });
  },
};
