'use strict';
// ===== デイリーミッション：単語神経衰弱 =====
Screens.daily = {
  render(el, params) {
    const d = Save.data;
    const today = U.today();
    const doneToday = d.daily.last === today;
    const practice = !!(params && params.practice);
    // 今日の単語（同じ日なら全員同じ単語）
    const rnd = practice ? Math.random : U.seeded('daily-' + today);
    const pairs = [];
    const usedJa = new Set();
    for (const w of U.shuffle(VOCAB, rnd)) {
      if (usedJa.has(w[1])) continue;
      usedJa.add(w[1]);
      pairs.push(w);
      if (pairs.length >= CONFIG.DAILY_PAIRS) break;
    }
    const cards = U.shuffle(pairs.flatMap((w, i) => [{ p: i, t: w[0], l: 'en' }, { p: i, t: w[1], l: 'ja' }]), rnd);
    let open = [], got = 0, miss = 0, tries = 0, lock = false;
    const t0 = performance.now();
    el.innerHTML = `${UI.bg('sky')}${UI.titleBar('デイリーミッション')}
      <div class="content">
        <div class="daily-head">
          <span class="chip">🃏 単語神経衰弱 ${practice ? '（れんしゅう）' : `（${today}）`}</span>
          <span class="chip">ミス <span id="miss">0</span></span>
          <span class="chip">そろった <span id="got">0</span>/${pairs.length}</span>
        </div>
        <div class="panel dark" style="text-align:center;margin:0 auto 12px;max-width:760px;font-size:14px">
          英語と、意味が合う日本語のカードをそろえよう！ ${!practice && !doneToday ? `<br>今日はじめてクリアすると <b style="color:#ffe066">${CONFIG.DAILY_COINS}コイン＋${CONFIG.DAILY_EXP}EXP</b>（ミス3回以下でさらに＋50コイン）` : '<br>今日の報酬はもらいずみ。何回でもれんしゅうできるよ。'}
        </div>
        <div class="memory" id="memory">${cards.map((c, i) => `<div class="mcard" data-i="${i}"><div class="in"><div class="f">?</div><div class="b ${c.l}">${U.esc(c.t)}</div></div></div>`).join('')}</div>
      </div>`;
    const els = U.$$('.mcard', el);
    U.$('#memory', el).addEventListener('click', async e => {
      const m = e.target.closest('.mcard');
      if (!m || lock) return;
      const i = +m.dataset.i;
      if (m.classList.contains('open') || m.classList.contains('got')) return;
      m.classList.add('open'); Sound.flip();
      open.push(i);
      if (open.length < 2) return;
      tries++;
      const [a, b] = open.map(k => cards[k]);
      open = open.slice();
      const pairIdx = open;
      open = [];
      if (a.p === b.p && a.l !== b.l) {
        got++;
        pairIdx.forEach(k => { els[k].classList.remove('open'); els[k].classList.add('got'); });
        Sound.correct();
        U.$('#got', el).textContent = got;
        if (got === pairs.length) this.finish(el, pairs, miss, tries, (performance.now() - t0) / 1000, practice);
      } else {
        miss++;
        U.$('#miss', el).textContent = miss;
        lock = true;
        pairIdx.forEach(k => els[k].classList.add('miss'));
        Sound.wrong();
        await U.sleep(850);
        pairIdx.forEach(k => els[k].classList.remove('open', 'miss'));
        lock = false;
      }
    });
    UI.bind(el, { back: () => UI.go('home') });
  },

  async finish(el, pairs, miss, tries, sec, practice) {
    const d = Save.data;
    const today = U.today();
    d.st.dAns += tries; d.st.dOk += pairs.length;
    let reward = '';
    if (!practice && d.daily.last !== today) {
      const coins = CONFIG.DAILY_COINS + (miss <= 3 ? 50 : 0);
      d.daily.last = today; d.daily.count++;
      Game.mission(d, 'daily', 1);
      d.coins += coins;
      const ups = Game.gainExp(d, CONFIG.DAILY_EXP);
      reward = `<div class="rw"><div>🪙 +${coins}</div><div>EXP +${CONFIG.DAILY_EXP}</div></div>${ups ? `<div class="lvup">LEVEL UP! Lv.${d.lv}</div>` : ''}`;
    }
    Save.write(true);
    UI.checkAch();
    await U.sleep(500);
    Sound.victory();
    const ov = document.createElement('div');
    ov.className = 'result';
    ov.innerHTML = `<div class="panel"><h2>CLEAR!</h2>
      <p>タイム ${U.fmtSec(sec)}　ミス ${miss}回</p>${reward}
      <div style="font-weight:800;margin-top:8px">今日の単語をおさらいしよう</div>
      <div class="word-list">${pairs.map(w => `<div><span>${U.esc(w[0])}</span>${U.esc(w[1])}</div>`).join('')}</div>
      <div class="acts"><button class="btn blue" data-act="again">もう一回（ちがう単語でれんしゅう）</button><button class="btn primary" data-act="home">ホームへもどる</button></div></div>`;
    el.appendChild(ov);
    UI.bind(ov, { again: () => UI.go('daily', { practice: true }), home: () => UI.go('home') });
  },
};
