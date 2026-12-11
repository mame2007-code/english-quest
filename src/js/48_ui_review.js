'use strict';
// ===== ふくしゅうの間（まちがえた問題をもう一度）・修了証 =====

Screens.review = {
  render(el) {
    const d = Save.data;
    const list = Game.missList(d);
    // 章ごとの数
    const groups = {};
    for (const q of list) { const g = Game.poolGroup(q.pool); groups[g] = (groups[g] || 0) + 1; }
    const rows = Object.keys(groups).map(g => `<div class="r"><span>${g}</span><span>${groups[g]}問</span></div>`).join('');
    const n = Math.min(list.length, Game.REVIEW_MAX);
    el.innerHTML = `${UI.bg('star')}${UI.titleBar('ふくしゅうの間')}
      <div class="content" style="max-width:760px;margin:0 auto;width:100%">
        <div class="panel review-panel">
          <div class="review-head">
            <div class="rv-mon">${Art.monster(Game.mon('r01').look)}</div>
            <div><h3 style="margin:0 0 6px">おさらいスライム</h3>
              <p style="margin:0">「まちがえた問題を、もう一度出してあげるよ。正解したら、リストから消えるよ！」</p></div>
          </div>
          ${list.length ? `
            <div class="pts-big" style="margin:12px 0 6px">にがてな問題 <span>${list.length}</span> 問</div>
            <div class="statbox">${rows}</div>
            <ul class="rv-note">
              <li>1回のふくしゅうで、まちがえた回数が多い問題から <b>最大${Game.REVIEW_MAX}問</b> 出ます。</li>
              <li>おさらいスライムは <b>こうげきしてきません</b>。ゆっくり考えよう。</li>
              <li>ぜんぶ正解すると、<b>1問につき${Game.REVIEW_COIN}コイン</b> もらえます。</li>
            </ul>
            <div class="actions"><button class="btn primary big" data-act="start">📘 ふくしゅうする（${n}問）</button></div>`
          : `<p class="rv-empty">🎉 いま、にがてな問題はありません！<br>バトルでまちがえた問題は、ここに集まります。</p>`}
          <p style="font-size:13px;color:#5a5070;margin-top:12px">これまでに こくふくした問題：<b>${d.st.fixed || 0}問</b></p>
        </div>
      </div>`;
    UI.bind(el, {
      back: () => UI.go('home'),
      start: () => UI.go('battle', { mode: 'review', gid: 'review', index: 0 }),
    });
  },
};

// 第7章（魔王）をクリアしたらもらえる修了証
Screens.cert = {
  render(el, params) {
    const d = Save.data, p = d.profile;
    const c = Game.char(p.avatar);
    const cleared = Game.chapterCleared(d, CHAPTERS[CHAPTERS.length - 1]);
    if (!cleared) { setTimeout(() => UI.go('home'), 0); return; }
    const ach = ACHIEVEMENTS.filter(a => d.ach[a.id]).length;
    const date = d.ach.ch7 || U.today();
    const [y, m, dd] = date.split('-').map(Number);
    el.innerHTML = `${UI.bg('sky')}${UI.titleBar('修了証', { right: '<span></span>' })}
      <div class="content cert-wrap">
        <div class="cert">
          <div class="cert-in">
            <div class="cert-title">修 了 証</div>
            <div class="cert-name">${p.cls}組 ${p.num}番　<b>${U.esc(p.name)}</b> さん</div>
            <div class="cert-char">${Art.char(c.look)}</div>
            <p class="cert-text">あなたは「${CONFIG.TITLE}」で 7つの大地をめぐり、<br>助動詞・不定詞・動名詞・1年生と2年生の復習・比較・受け身を学んで、<br>文法魔王グラマドンを倒しました。<br>その努力をたたえ、ここに「<b>ことばの勇者</b>」の称号をおくります。</p>
            <div class="cert-stats">
              <div><small>レベル</small><b>${d.lv}</b></div>
              <div><small>答えた問題</small><b>${d.st.ans}</b></div>
              <div><small>正答率</small><b>${U.pct(d.st.ok, d.st.ans)}</b></div>
              <div><small>勉強した時間</small><b>${U.fmtPlay(d.st.time)}</b></div>
              <div><small>称号</small><b>${ach}</b></div>
            </div>
            <div class="cert-date">${y}年${m}月${dd}日</div>
            <div class="cert-seal">ことば<br>の勇者</div>
          </div>
        </div>
        <p class="cert-next">${Game.extraOpen(d) ? 'エクストラストーリー「星の神殿」「時の塔」にも挑戦してみよう！' : ''}</p>
      </div>`;
    if (params && params.fresh) { Sound.levelup(); }
    UI.bind(el, { back: () => UI.go(params && params.fresh ? 'home' : 'records') });
  },
};
