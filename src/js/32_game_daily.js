'use strict';
// ===== 毎日のおたのしみの計算（ログインボーナス・ミッション・宝箱・スピードチャレンジ） =====
Object.assign(Game, {
  onMission: null,   // ミッションを達成したときに画面がお知らせを出す（40_ui_core.js で設定）

  // ごほうびを渡す { coins, items:{}, ticket, sticket }
  grant(d, r) {
    if (!r) return;
    if (r.coins) d.coins += r.coins;
    if (r.ticket) d.tickets.char += r.ticket;
    if (r.sticket) d.tickets.ssr += r.sticket;
    if (r.items) for (const [k, n] of Object.entries(r.items)) d.items[k] = Math.min(99, (d.items[k] || 0) + n);
  },
  rewardText(r) { return this.starRewardText(r); },

  // ---------- ログインボーナス ----------
  // 今日はじめてなら、ごほうびを渡して { idx: 何日目(0〜6), r: ごほうび } を返す
  loginToday(d) {
    const t = U.today();
    if (d.login.last === t) return null;
    d.login.last = t;
    d.login.days++;
    const idx = (d.login.days - 1) % LOGIN_REWARDS.length;
    const r = LOGIN_REWARDS[idx];
    this.grant(d, r);
    return { idx, r };
  },

  // ---------- デイリーミッション ----------
  missionDef(id) { return MISSIONS.find(m => m.id === id); },
  // 今日のミッション（日がかわったら作りなおす。同じ日なら全員同じ）
  missionsToday(d) {
    const t = U.today();
    if (d.mission.day === t && d.mission.list.length) return d.mission;
    const rnd = U.seeded('mission-' + t);
    const tiers = U.shuffle([0, 1, 2], rnd);
    const list = [];
    for (const m of U.shuffle(MISSIONS, rnd)) {
      if (list.length >= 3) break;
      const tier = tiers[list.length], n = m.need[tier];
      if (m.ok && !m.ok(d, n)) continue;
      list.push({ id: m.id, n, tier, prog: 0, claimed: false });
    }
    d.mission = { day: t, list, bonus: false };
    return d.mission;
  },
  missionText(m) { const def = this.missionDef(m.id); return def ? def.text(m.n) : m.id; },
  // できごとを数える（type はミッションの id）。達成したミッションを返す
  mission(d, type, v) {
    if (!d || !d.mission) return [];
    const M = this.missionsToday(d), done = [];
    for (const m of M.list) {
      if (m.id !== type || m.prog >= m.n) continue;
      const def = this.missionDef(m.id);
      m.prog = Math.min(m.n, def.max ? Math.max(m.prog, v || 0) : m.prog + (v == null ? 1 : v));
      if (m.prog >= m.n) done.push(m);
    }
    if (done.length && this.onMission) this.onMission(done);
    return done;
  },
  claimMission(d, i) {
    const m = this.missionsToday(d).list[i];
    if (!m || m.claimed || m.prog < m.n) return 0;
    m.claimed = true;
    d.coins += MISSION_COINS[m.tier];
    return MISSION_COINS[m.tier];
  },
  missionAllDone(d) { return this.missionsToday(d).list.every(m => m.claimed); },
  claimMissionBonus(d) {
    const M = this.missionsToday(d);
    if (M.bonus || !this.missionAllDone(d)) return false;
    M.bonus = true;
    this.grant(d, MISSION_BONUS);
    d.st.missionDays = (d.st.missionDays || 0) + 1;
    return true;
  },
  // 受け取れるごほうびの数（ホームのしるし用）
  missionClaimable(d) {
    const M = this.missionsToday(d);
    return M.list.filter(m => m.prog >= m.n && !m.claimed).length + (!M.bonus && this.missionAllDone(d) ? 1 : 0);
  },

  // ---------- 宝箱 ----------
  // 勝ったときに呼ぶ。出たら中身を渡して返す（出なければ null）
  rollChest(d, ctx, stars, boss) {
    if (ctx.mode === 'review') return null;
    const p = boss ? 1 : CHEST.rate + (stars === 3 ? CHEST.star3Bonus : 0);
    if (Math.random() >= p) return null;
    const total = CHEST.table.reduce((a, e) => a + e.w, 0);
    let x = Math.random() * total, e = CHEST.table[0];
    for (const t of CHEST.table) { x -= t.w; if (x < 0) { e = t; break; } }
    const r = {};
    if (e.coins) r.coins = Math.round(U.randInt(e.coins[0], e.coins[1]) / 10) * 10;
    if (e.items) r.items = Object.assign({}, e.items);
    if (e.ticket) r.ticket = e.ticket;
    this.grant(d, r);
    d.st.chests = (d.st.chests || 0) + 1;
    return r;
  },

  // ---------- スピードチャレンジ ----------
  speedRanges(d) {
    return [{ id: 'all', name: 'すべて（遊べる章ぜんぶ）' }].concat(
      CHAPTERS.filter((ch, i) => this.chapterUnlocked(d, i)).map(ch => ({ id: ch.id, name: `第${ch.no}章 ${ch.topic}` })));
  },
  speedPool(d, range) {
    const chs = range === 'all' ? CHAPTERS.filter((ch, i) => this.chapterUnlocked(d, i)) : [this.chapter(range)].filter(Boolean);
    return chs.flatMap(ch => this.questions(ch.pool)).filter(q => q.k === 'mc');
  },
  speedPoint(combo) { return SPEED.base + SPEED.comboAdd * U.clamp((combo || 0) - 1, 0, 10); },
  speedReward(correct, newBest) { return Math.min(SPEED.coinMax, correct * SPEED.coinPerOk) + (newBest ? SPEED.bestBonus : 0); },
});
