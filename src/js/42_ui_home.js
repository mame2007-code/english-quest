'use strict';
// ===== ホーム画面 =====
const TIPS = [
  'Let\'s study English together!',
  'まちがえた問題は、あとでまた出てくるよ。',
  '解説までしっかり読むと、どんどん強くなれる！',
  '能力強化で HP・攻撃力・素早さ を上げよう。',
  '素早さが高いと、2回攻撃できることがあるよ。',
  'ショップの「ヒントメガネ」は、まよったときに便利！',
  '図鑑のシルエットのキャラ、だれだろう？',
  'You can do it! きみならできる！',
  'Practice makes perfect. 練習が完ぺきをつくる！',
  '毎日の単語神経衰弱で、コインをゲットしよう。',
];

Screens.home = {
  render(el, params) {
    const d = Save.data;
    const c = Game.char(d.profile.avatar);
    const chIdx = Game.currentChapterIndex(d);
    const ch = CHAPTERS[chIdx];
    const dailyDone = d.daily.last === U.today();
    const exOpen = Game.extraOpen(d);
    const missN = Game.missList(d).length;
    const towerOpen = Game.towerOpen(d);
    const M = Game.missionsToday(d), claim = Game.missionClaimable(d), tk = d.tickets.char + d.tickets.ssr;
    el.innerHTML = `${UI.bg(ch.biome)}
      ${UI.topbar()}
      <div class="home-main">
        <div class="hero">
          <div class="bubble" id="bubble">${this.bubbleText(d)}</div>
          <div class="hero-char" data-act="poke">${Art.char(c.look)}</div>
          ${Game.curPet(d) ? `<div class="hero-pet">${Art.pet(Game.curPet(d).def.look)}</div>` : ''}
          <div class="stage-name">いまの場所：第${ch.no}章 ${ch.name}</div>
        </div>
        <nav class="menu">
          <button class="menu-btn wide2 m-main" data-act="main"><span class="ic">⚔️</span><span>メインストーリー<br><small>第${ch.no}章 ${ch.name}（${ch.topic}）</small></span></button>
          <button class="menu-btn m-review" data-act="review"><span class="ic">📘</span>ふくしゅう<small>${missN ? `にがて ${missN}問` : 'にがてなし！'}</small>${missN ? `<span class="badge">${Math.min(missN, 99)}</span>` : ''}</button>
          <button class="menu-btn m-tower ${towerOpen ? '' : 'locked'}" data-act="tower"><span class="ic">${towerOpen ? '🗼' : '🔒'}</span>無限の塔<small>${towerOpen ? `最高 ${d.tower.best}階` : '第1章クリアで解放'}</small></button>
          <button class="menu-btn m-speed" data-act="speed"><span class="ic">⏱️</span>スピード<small>${d.speed.top ? `最高 ${d.speed.top}点` : '60秒チャレンジ'}</small></button>
          <button class="menu-btn m-extra ${exOpen ? '' : 'locked'}" data-act="extra"><span class="ic">${exOpen ? '🌟' : '🔒'}</span>エクストラ<small>${exOpen ? '応用・3年生' : '第3章クリアで解放'}</small></button>
          <button class="menu-btn m-mission" data-act="missions"><span class="ic">🎯</span>ミッション<small>今日 ${M.list.filter(m => m.prog >= m.n).length}/${M.list.length}</small>${claim ? `<span class="badge">${claim}</span>` : ''}</button>
          <button class="menu-btn m-daily" data-act="daily"><span class="ic">🃏</span>神経衰弱<small>今日の単語</small>${dailyDone ? '' : '<span class="badge">!</span>'}</button>
          <button class="menu-btn m-gacha" data-act="gacha"><span class="ic">🎁</span>ガチャ<small>${tk ? `チケット ${tk}まい` : 'キャラ・装備'}</small>${tk ? `<span class="badge">${tk}</span>` : ''}</button>
          <button class="menu-btn m-stat" data-act="stats"><span class="ic">💪</span>能力強化<small>ポイント ${d.pts}</small>${d.pts > 0 ? `<span class="badge">${d.pts}</span>` : ''}</button>
          <button class="menu-btn m-equip" data-act="equip"><span class="ic">🛡️</span>装備<small>武器・防具</small></button>
          <button class="menu-btn m-shop" data-act="shop"><span class="ic">🛒</span>ショップ<small>回復アイテム</small></button>
          <button class="menu-btn m-book" data-act="book"><span class="ic">📖</span>図鑑<small>${Object.keys(d.chars).length}/${CHARACTERS.length}</small></button>
          <button class="menu-btn m-acc" data-act="records"><span class="ic">📊</span>きろく<small>成績・タイム</small></button>
          <button class="menu-btn m-acc" data-act="account"><span class="ic">⚙️</span>アカウント<small>アバター・設定</small></button>
        </nav>
      </div>`;
    UI.syncBadge();
    UI.bind(el, {
      main: () => UI.go('chapters'),
      review: () => UI.go('review'),
      speed: () => UI.go('speed'),
      missions: () => UI.go('missions'),
      tower: () => towerOpen ? UI.go('tower') : UI.alert('メインストーリーの第1章（助動詞）をクリアすると、無限の塔に挑戦できます。', '🔒 まだ遊べません'),
      daily: () => UI.go('daily'),
      extra: () => exOpen ? UI.go('extras') : UI.alert('メインストーリーの第3章（不定詞・動名詞）をクリアすると、エクストラストーリーが解放されます。', '🔒 まだ遊べません'),
      gacha: () => UI.go('gacha'),
      stats: () => UI.go('stats'),
      equip: () => UI.go('equip'),
      shop: () => UI.go('shop'),
      book: () => UI.go('book'),
      records: () => UI.go('records'),
      account: () => UI.go('account'),
      poke: () => {
        const b = U.$('#bubble', el);
        b.textContent = U.pick(TIPS);
        const ch = U.$('.hero-char svg', el);
        ch.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-24px)' }, { transform: 'translateY(0)' }], { duration: 400, easing: 'ease-out' });
        Sound.flip();
      },
    });
    UI.checkAch();
    if (!(params && params.first)) this.loginBonus(d);
    if (params && params.first) {
      setTimeout(() => UI.alert('まずは「メインストーリー」から始めよう！<br>最初にもらった300コインで、ガチャを1回まわすこともできるよ。', 'ようこそ！'), 300);
    }
  },

  // ログインボーナス（その日はじめてホームに来たとき）
  loginBonus(d) {
    const got = Game.loginToday(d);
    if (!got) return;
    Save.write();
    const cells = LOGIN_REWARDS.map((r, i) => `<div class="lb-day ${i < got.idx ? 'got' : ''} ${i === got.idx ? 'today' : ''}">
      <small>${i + 1}日目</small><b>${r.ticket ? '🎫' : r.coins ? '🪙' : '🎒'}</b><span>${Game.rewardText(r)}</span></div>`).join('');
    setTimeout(() => {
      Sound.coin();
      UI.modal(`<h3>🎁 ログインボーナス</h3>
        <p style="text-align:center;margin:0 0 8px">今日で <b>${d.login.days}日目</b>！ 毎日来ると、7日目にガチャチケットがもらえるよ。</p>
        <div class="lb-grid">${cells}</div>
        <p class="lb-got">きょうのごほうび：<b>${Game.rewardText(got.r)}</b></p>
        <div class="mbtns"><button class="btn primary big" data-act="close">うけとる</button></div>`, { onClose: () => { UI.go('home'); UI.checkAch(); } });
    }, 350);
  },

  bubbleText(d) {
    if (d.pts > 0) return `能力ポイントが ${d.pts} あるよ！「能力強化」で使おう！`;
    if (Game.missionClaimable(d)) return 'ミッションのごほうびが受け取れるよ！「ミッション」を見てみよう！';
    if (d.daily.last !== U.today()) return '今日の単語神経衰弱がまだだよ！';
    if (d.coins >= CONFIG.GACHA_COST && d.gacha.pulls === 0) return 'コインがたまったら、ガチャを回してみよう！';
    return U.pick(TIPS);
  },
};
