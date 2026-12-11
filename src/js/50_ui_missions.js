'use strict';
// ===== デイリーミッション（毎日3つ）＋ログインボーナスのカレンダー =====
Screens.missions = {
  render(el) {
    const d = Save.data;
    const M = Game.missionsToday(d);
    const all = Game.missionAllDone(d);
    const rows = M.list.map((m, i) => {
      const def = Game.missionDef(m.id), done = m.prog >= m.n;
      return `<div class="ms-row ${m.claimed ? 'claimed' : done ? 'done' : ''}">
        <div class="ms-ic">${def.icon}</div>
        <div class="ms-main"><div class="ms-tx">${U.esc(Game.missionText(m))}<span class="ms-lv lv${m.tier}">${['かんたん', 'ふつう', 'むずかしい'][m.tier]}</span></div>
          <div class="bar"><i style="width:${Math.round(m.prog / m.n * 100)}%"></i></div>
          <div class="ms-num">${def.max ? `記録 ${m.prog} / ${m.n}` : `${m.prog} / ${m.n}`}</div></div>
        <div class="ms-rw">${m.claimed ? '<span class="ms-ok">✅ 受け取りずみ</span>'
          : done ? `<button class="btn gold" data-act="claim" data-i="${i}">🪙${MISSION_COINS[m.tier]} 受け取る</button>`
          : `<span class="ms-coin">🪙${MISSION_COINS[m.tier]}</span>`}</div>
      </div>`;
    }).join('');
    const loginIdx = d.login.days ? (d.login.days - 1) % LOGIN_REWARDS.length : -1;
    el.innerHTML = `${UI.bg('sky')}${UI.titleBar('デイリーミッション')}
      <div class="content" style="max-width:760px;margin:0 auto;width:100%">
        <div class="panel">
          <h3 style="margin-top:0">🎯 今日のミッション <small style="font-weight:400;font-size:13px">（${M.day.replace(/-/g, '/')}・毎日0時に新しくなる）</small></h3>
          ${rows}
          <div class="ms-bonus ${M.bonus ? 'claimed' : all ? 'done' : ''}">
            <span>🎫 3つ全部クリアのボーナス：<b>${Game.rewardText(MISSION_BONUS)}</b></span>
            ${M.bonus ? '<span class="ms-ok">✅ 受け取りずみ</span>' : all ? '<button class="btn gold" data-act="bonus">受け取る</button>' : `<span>${M.list.filter(m => m.claimed).length} / 3</span>`}
          </div>
          <p class="ms-note">ミッションは「メインストーリー」「ふくしゅう」「無限の塔」「スピードチャレンジ」「単語神経衰弱」で進みます。</p>
        </div>
        <div class="panel" style="margin-top:12px">
          <h3 style="margin-top:0">🎁 ログインボーナス <small style="font-weight:400;font-size:13px">（これまでに ${d.login.days}日）</small></h3>
          <div class="lb-grid">${LOGIN_REWARDS.map((r, i) => `<div class="lb-day ${i <= loginIdx ? 'got' : ''} ${i === loginIdx ? 'today' : ''}">
            <small>${i + 1}日目</small><b>${r.ticket ? '🎫' : r.coins ? '🪙' : '🎒'}</b><span>${Game.rewardText(r)}</span></div>`).join('')}</div>
          <p class="ms-note">1日1回、ホームを開くともらえます。7日目のあとは、また1日目から。</p>
        </div>
      </div>`;
    UI.bind(el, {
      back: () => UI.go('home'),
      claim: t => {
        const c = Game.claimMission(d, +t.dataset.i);
        if (!c) return;
        Sound.coin();
        UI.toast(`🪙 ${c}コイン 受け取った！`);
        Save.write(true);
        UI.go('missions');
        UI.checkAch();
      },
      bonus: () => {
        if (!Game.claimMissionBonus(d)) return;
        Sound.levelup();
        UI.toast(`🎉 ミッションを全部クリア！<br>${Game.rewardText(MISSION_BONUS)} をもらった！（ガチャで使えるよ）`, 3200);
        Save.write(true);
        UI.go('missions');
        UI.checkAch();
      },
    });
  },
};
