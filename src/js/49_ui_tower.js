'use strict';
// ===== 無限の塔（どこまでのぼれるかに挑戦） =====

Screens.tower = {
  render(el) {
    const d = Save.data, T = d.tower;
    const open = Game.towerOpen(d);
    // 10階ごとのチェックポイント（そこまで行ったことがあれば、そこから始められる）
    const starts = [1];
    for (let f = 10; f <= T.best; f += 10) starts.push(f + 1);
    const pools = CHAPTERS.filter(ch => Game.chapterCleared(d, ch));
    const nextAch = ACHIEVEMENTS.filter(a => /^tower/.test(a.id) && !d.ach[a.id])[0];
    // これから出てくる5階分
    const from = starts[starts.length - 1];
    const preview = [0, 1, 2, 3, 4].map(k => {
      const f = from + k, g = Game.towerGroup(f), m = Game.mon(g.stages[0].mon);
      return `<div class="tw-fl ${g.stages[0].boss ? 'boss' : ''}"><div class="fn">${f}階${g.stages[0].boss ? ' BOSS' : ''}</div>${Art.monster(m.look)}<div class="mn">${d.seen[m.id] ? m.name : '？？？'}</div></div>`;
    }).join('');
    el.innerHTML = `${UI.bg('time')}${UI.titleBar('無限の塔')}
      <div class="content" style="max-width:820px;margin:0 auto;width:100%">
        <div class="panel tower-panel">
          ${open ? `
          <div class="tw-top">
            <div class="tw-best"><small>最高記録</small><b>${T.best}</b><span>階</span></div>
            <div class="statbox" style="flex:1">
              <div class="r"><span>挑戦した回数</span><span>${T.runs}回</span></div>
              <div class="r"><span>のぼった階の合計</span><span>${T.floors || 0}階</span></div>
              <div class="r"><span>出る問題</span><span style="text-align:right">${pools.map(ch => `第${ch.no}章`).join('・') || '第1章'}</span></div>
              ${nextAch ? `<div class="r"><span>次の称号</span><span>🏅 ${nextAch.name}（${nextAch.desc.replace('無限の塔で', '')}）</span></div>` : ''}
            </div>
          </div>
          <ul class="rv-note">
            <li>1階ずつ敵を倒して、上をめざそう。<b>HPは次の階に持ちこし</b>です。</li>
            <li><b>${TOWER.bossEvery}階ごとにボス</b>。倒すとHPが少し回復します。</li>
            <li>上の階ほど敵は強く、もらえる経験値とコインも多くなります。</li>
            <li>問題は、<b>クリアした章ぜんぶ</b>から出ます。章を進めるほど問題がふえるよ。</li>
            <li>10階ごとに、次からその上の階から始められるようになります。</li>
          </ul>
          <div class="tw-preview">${preview}</div>
          <div class="actions tw-starts">${starts.slice().reverse().map((f, k) => `<button class="btn ${k === 0 ? 'primary big' : ''}" data-act="start" data-f="${f}">🗼 ${f}階から挑戦</button>`).join('')}</div>`
          : `<p class="rv-empty">🔒 メインストーリーの<b>第1章</b>をクリアすると、挑戦できるようになります。</p>`}
        </div>
      </div>`;
    UI.bind(el, {
      back: () => UI.go('home'),
      start: t => {
        const f = +t.dataset.f;
        d.tower.runs++;
        Save.write();
        UI.go('battle', { mode: 'tower', gid: 'tower', index: 0, floor: f });
      },
    });
  },
};
