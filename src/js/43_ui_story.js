'use strict';
// ===== 章・ステージの選択 =====

function topicClass(range) {
  if (range === '復習') return 'rv';
  if (range === '3学期の予習') return 'pv';
  return '';
}

// ★の合計と、次のごほうび
function starPanel(d) {
  const total = Game.totalStars(d), max = Game.maxStars();
  const next = STAR_REWARDS.find(r => !d.starRw[r.need]);
  const prev = STAR_REWARDS.filter(r => r.need <= total).pop();
  const lo = prev ? prev.need : 0, hi = next ? next.need : max;
  const pct = next ? U.clamp((total - lo) / Math.max(1, hi - lo) * 100, 0, 100) : 100;
  return `<div class="star-panel" data-act="starlist">
    <div class="sp-total">★ <b>${total}</b><small> / ${max}</small></div>
    <div class="sp-next">${next ? `次のごほうび：<b>★${next.need}</b>　${Game.starRewardText(next)}` : 'すべてのごほうびをもらった！'}
      <div class="bar"><i style="width:${pct}%"></i></div></div>
    <span class="sp-more">一覧 ▶</span>
  </div>`;
}
function showStarList(d) {
  const total = Game.totalStars(d);
  UI.modal(`<h3>⭐ ★のごほうび</h3>
    <p style="text-align:center;margin:0 0 8px">ステージをクリアすると★1、まちがい2問以内で★2、ノーミスで★3。<br>いま <b>★${total}</b> こ</p>
    <div class="statbox">${STAR_REWARDS.map(r => `<div class="r ${d.starRw[r.need] ? 'got' : ''}"><span>${d.starRw[r.need] ? '✅' : total >= r.need ? '🎁' : '⬜'} ★${r.need}</span><span>${Game.starRewardText(r)}</span></div>`).join('')}</div>
    <div class="mbtns"><button class="btn" data-act="close">とじる</button></div>`);
}
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);

Screens.chapters = {
  render(el) {
    const d = Save.data;
    const got = Game.claimStarRewards(d);    // 前のセーブで条件をみたしていた分
    if (got.length) { Save.write(); Screens.battle.showStarRewards(got); }
    el.innerHTML = `${UI.bg(Game.currentBiome(d))}
      ${UI.titleBar('メインストーリー')}
      <div class="content"><div class="chapter-list">
        ${starPanel(d)}
        ${CHAPTERS.map((ch, i) => {
          const open = Game.chapterUnlocked(d, i);
          const n = Math.min(d.main[ch.id] || 0, ch.stages.length);
          const done = n >= ch.stages.length;
          return `<div class="ch-card ${open ? '' : 'locked'}" data-act="${open ? 'open' : 'lock'}" data-id="${ch.id}">
            <div class="thumb">${Art.scene(ch.biome)}</div>
            <div><div class="no">第${ch.no}章</div><div class="nm">${ch.name}</div>
              <span class="tp ${topicClass(ch.range)}">${ch.range}：${ch.topic}</span></div>
            <div class="prog">${open ? (done ? '<span class="clear">クリア</span>' : `${n} / ${ch.stages.length}`) : ''}
              ${open && n ? `<div class="ch-stars">★ ${Game.chapterStars(d, ch)} / ${ch.stages.length * 3}</div>` : ''}</div>
          </div>`;
        }).join('')}
      </div></div>`;
    UI.bind(el, {
      back: () => UI.go('home'),
      starlist: () => showStarList(d),
      open: t => UI.go('stages', { mode: 'main', gid: t.dataset.id }),
      lock: () => UI.toast('前の章をクリアすると進めます'),
    });
  },
};

Screens.extras = {
  render(el) {
    const d = Save.data;
    el.innerHTML = `${UI.bg('star')}
      ${UI.titleBar('エクストラストーリー')}
      <div class="content"><div class="chapter-list">
        <div class="panel dark" style="font-size:14px;line-height:1.7">
          ・敵のHPと攻撃力が高くなっています。<br>
          ・文法は「自分で打ちこむ穴うめ問題」と「入試（大阪府 B問題）をもとにした問題」です。<br>
          ・文章問題は、基礎編（A4の2/3くらいの長さ・3問）と応用編（入試レベル）があります。<br>
          ・<b style="color:#ffe066">1問ごとのタイム</b>を記録します。「きろく」で見られます。
        </div>
        ${EXTRAS.map(ex => {
          const open = Game.extraUnlocked(d, ex);
          const n = Math.min(d.extra[ex.id] || 0, ex.stages.length);
          const done = n >= ex.stages.length;
          return `<div class="ch-card ${open ? '' : 'locked'}" data-act="${open ? 'open' : 'lock'}" data-id="${ex.id}">
            <div class="thumb">${Art.scene(ex.biome)}</div>
            <div><div class="no">EXTRA</div><div class="nm">${ex.name}</div><span class="tp pv">${ex.sub}</span></div>
            <div class="prog">${open ? (done ? '<span class="clear">クリア</span>' : `${n} / ${ex.stages.length}`) : ''}
              ${open && n ? `<div class="ch-stars">★ ${Game.chapterStars(d, ex)} / ${ex.stages.length * 3}</div>` : ''}</div>
          </div>`;
        }).join('')}
      </div></div>`;
    UI.bind(el, {
      back: () => UI.go('home'),
      open: t => UI.go('stages', { mode: 'extra', gid: t.dataset.id }),
      lock: () => UI.toast('「時の塔・基礎編」をクリアすると進めます'),
    });
  },
};

Screens.stages = {
  async render(el, { mode, gid }) {
    const d = Save.data;
    const g = mode === 'main' ? Game.chapter(gid) : Game.extra(gid);
    const prog = (mode === 'main' ? d.main : d.extra)[gid] || 0;
    const title = mode === 'main' ? `第${g.no}章 ${g.name}` : g.name;
    el.innerHTML = `${UI.bg(g.biome)}
      ${UI.titleBar(title)}
      <div class="content">
        <div style="text-align:center;margin-bottom:6px">
          <span class="chip">${mode === 'main' ? `${g.range}：${g.topic}` : g.sub}</span>
          <span class="chip">★ ${Game.chapterStars(d, g)} / ${g.stages.length * 3}</span>
          <button class="btn small" data-act="intro">📜 ストーリー</button>
        </div>
        <div class="stage-path">
        ${g.stages.map((st, i) => {
          const m = Game.mon(st.mon);
          const done = i < prog, open = i <= prog, next = i === prog;
          const seen = d.seen[m.id];
          let q;
          if (st.boss && mode === 'main') q = '文法5問＋文章問題';
          else if (st.kind === 'read') q = `${st.label}（${st.need}問正解）`;
          else q = mode === 'extra' ? `${st.label}（${st.need}問）` : `目安 ${st.need}問`;
          const best = mode === 'extra' && d.xs[`${gid}-${i}`] ? `<div class="best">⏱ ベスト ${U.fmtSec(d.xs[`${gid}-${i}`])}</div>` : '';
          return `<div class="stage-node ${st.boss ? 'boss' : ''} ${done ? 'done' : ''} ${open ? '' : 'locked'} ${next ? 'next' : ''}" data-act="${open ? 'go' : 'lock'}" data-i="${i}">
            <div class="snum">${st.boss ? 'BOSS' : i + 1}</div>
            ${Art.monster(m.look)}
            <div class="snm">${open || seen ? m.name : '？？？'}</div>
            <div class="sq">${q}</div>${best}
            ${done ? `<div class="sstars s${d.stars[`${gid}-${i}`] || 1}">${starStr(d.stars[`${gid}-${i}`] || 1)}</div>` : ''}
          </div>`;
        }).join('')}
        </div>
      </div>`;
    const key = 'intro_' + gid;
    UI.bind(el, {
      back: () => UI.go(mode === 'main' ? 'chapters' : 'extras'),
      intro: () => UI.story(g.intro, { title: title }),
      lock: () => UI.toast('前の敵を倒すと進めます'),
      go: t => this.confirm(mode, g, +t.dataset.i),
    });
    if (!d.flags[key]) {
      d.flags[key] = true;
      Save.write();
      await UI.story(g.intro, { title: title });
    }
  },

  confirm(mode, g, i) {
    const d = Save.data;
    const st = g.stages[i];
    const m = Game.mon(st.mon);
    const ctx = { mode, group: g, index: i };
    const prog = (mode === 'main' ? d.main : d.extra)[g.id] || 0;
    const first = i >= prog;
    const rw = Game.rewards(ctx, first, d);
    const e = Game.makeEnemy(ctx);
    const p = Game.stats(d);
    const acts = Game.enemyActions(e, p);
    let rule;
    if (e.kind === 'boss') rule = '文法問題を5問正解するとバリアがこわれ、最後に短い文章問題が出ます。文章問題に正解すると倒せます。';
    else if (e.kind === 'read') rule = `長文を読んで答えます。${st.need}問正解すると倒せます。`;
    else {
      const eff = U.clamp(p.atk, e.refAtk * 0.7, e.refAtk * 1.5);
      const est = Math.max(1, Math.ceil(e.maxHp / (eff * 1.05)));
      rule = `いまの攻撃力（${p.atk}）だと、だいたい <b>${est}問</b> 正解すると倒せます。`;
    }
    const md = UI.modal(`<h3>${m.name}</h3>
      <div style="height:170px;display:flex;justify-content:center">${Art.monster(m.look)}</div>
      <p style="text-align:center;margin:4px 0">${m.desc}</p>
      <div class="statbox">
        <div class="r"><span>ルール</span><span style="font-weight:400;text-align:right;max-width:70%">${rule}</span></div>
        <div class="r"><span>敵のHP / 攻撃力</span><span>${e.maxHp} / ${e.atk}</span></div>
        <div class="r"><span>まちがえたときの敵の行動</span><span>${acts}回${acts > 1 ? '（素早さで負けている！）' : ''}</span></div>
        ${m.status ? `<div class="r"><span>状態異常</span><span style="color:${STATUS[m.status].color}">${STATUS[m.status].name}</span></div>` : ''}
        <div class="r"><span>${first ? '初回クリア報酬' : 'クリア報酬（2回目以降）'}</span><span>EXP ${rw.exp} / コイン ${rw.coins}</span></div>
        <div class="r"><span>★</span><span>${d.stars[`${g.id}-${i}`] ? `いまの記録 ${starStr(d.stars[`${g.id}-${i}`])}` : 'まだ'}　<small>（ノーミスで★3）</small></span></div>
      </div>
      <div class="mbtns"><button class="btn" data-act="close">やめる</button><button class="btn primary big" data-act="fight">⚔️ たたかう</button></div>`,
    { handlers: { fight: () => { md.close(); UI.go('battle', { mode, gid: g.id, index: i }); } } });
  },
};
