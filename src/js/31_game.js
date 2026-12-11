'use strict';
// ===== ゲームのルール（数値の計算） =====
const Game = {
  // 章ごとの「その時点のプレイヤーのだいたいの強さ」。敵の強さはここから決める。
  REF_ATK: [23, 31, 39, 46, 52, 58, 64],
  REF_HP: [110, 150, 185, 215, 240, 265, 295],
  REF_SPD: [11, 14, 17, 19, 21, 23, 25],
  BASE: { hp: 100, atk: 20, spd: 10 },
  PER_POINT: { hp: 10, atk: 2, spd: 1 },
  RARITY_RATE: { R: 60, SR: 32, SSR: 8 },            // 武器・防具ガチャ
  CHAR_RATE: { R: 63, SR: 32, SSR: 5 },               // キャラクターガチャ（SSR の中に、秘密のおともが1体まぎれている）
  DUP_COINS: { R: 30, SR: 100, SSR: 300 },
  PET_IN_SSR: 0.1,
  MAX_PLUS: 5,

  expNeed(lv) { return 60 + 12 * (lv - 1); },

  char(id) { return CHARACTERS.find(c => c.id === id); },
  pet(id) { return PETS.find(p => p.id === id); },
  // いま連れているおとも { def, plus }（いなければ null）
  curPet(d) {
    const id = d.pet;
    if (!id || !d.pets[id]) return null;
    return { def: this.pet(id), plus: d.pets[id].plus || 0 };
  },
  petSkills(def) { return def.skills || (def.skill ? [def.skill] : []); },
  petHas(pet, s) { return !!pet && this.petSkills(pet.def).includes(s); },
  petName(def) { return this.petSkills(def).map(s => PET_SKILL[s].name).join('＋'); },
  petText(def, plus) { return this.petSkills(def).map(s => PET_SKILL[s].text(plus || 0)).join('／'); },
  equipDef(id) { return EQUIPS.find(e => e.id === id); },
  item(id) { return ITEMS.find(i => i.id === id); },
  mon(id) { return MONSTERS.find(m => m.id === id); },
  chapter(id) { return CHAPTERS.find(c => c.id === id); },
  extra(id) { return EXTRAS.find(c => c.id === id); },

  // 装備の数値（+1ごとに基本の20%ずつ上がる）
  equipValue(def, plus) {
    const m = 1 + 0.2 * (plus || 0);
    const r = {};
    for (const k of ['atk', 'hp', 'spd', 'crit', 'exp', 'resist']) {
      if (def[k]) r[k] = k === 'spd' || k === 'crit' ? Math.round(def[k] * (def[k] > 0 ? m : 1)) : Math.round(def[k] * m);
    }
    return r;
  },

  stats(d) {
    const base = {
      maxHp: this.BASE.hp + d.alloc.hp * this.PER_POINT.hp,
      atk: this.BASE.atk + d.alloc.atk * this.PER_POINT.atk,
      spd: this.BASE.spd + d.alloc.spd * this.PER_POINT.spd,
      crit: 0, exp: 0, coin: 0, resist: 0,
    };
    for (const slot of ['weapon', 'armor']) {
      const id = d.equip[slot];
      if (!id || !d.equips[id]) continue;
      const v = this.equipValue(this.equipDef(id), d.equips[id].plus);
      base.atk += v.atk || 0; base.maxHp += v.hp || 0; base.spd += v.spd || 0;
      base.crit += v.crit || 0; base.exp += v.exp || 0; base.resist += v.resist || 0;
    }
    const c = this.char(d.profile.avatar);
    const b = (c && c.bonus) || {};
    base.maxHp = Math.round(base.maxHp * (1 + (b.hpP || 0) / 100));
    base.atk = Math.round(base.atk * (1 + (b.atkP || 0) / 100));
    base.spd += b.spd || 0;
    base.crit += b.crit || 0; base.exp += b.exp || 0; base.coin += b.coin || 0; base.resist += b.resist || 0;
    const pet = this.curPet(d);
    if (this.petHas(pet, 'lucky')) { base.coin += 15 + 3 * pet.plus; base.crit += 4 + pet.plus; }
    base.spd = Math.max(1, base.spd);
    base.resist = Math.min(80, base.resist);
    return base;
  },

  bonusText(b) {
    if (!b) return 'なし';
    const t = [];
    if (b.atkP) t.push(`攻撃力+${b.atkP}%`);
    if (b.hpP) t.push(`HP+${b.hpP}%`);
    if (b.spd) t.push(`素早さ+${b.spd}`);
    if (b.crit) t.push(`会心率+${b.crit}%`);
    if (b.exp) t.push(`経験値+${b.exp}%`);
    if (b.coin) t.push(`コイン+${b.coin}%`);
    if (b.resist) t.push(`状態異常に強い`);
    return t.join('、') || 'なし';
  },

  equipText(def, plus) {
    const v = this.equipValue(def, plus);
    const t = [];
    if (v.atk) t.push(`攻撃+${v.atk}`);
    if (v.hp) t.push(`HP+${v.hp}`);
    if (v.spd) t.push(`素早さ${v.spd > 0 ? '+' : ''}${v.spd}`);
    if (v.crit) t.push(`会心+${v.crit}%`);
    if (v.exp) t.push(`経験値+${v.exp}%`);
    if (v.resist) t.push(`状態異常に強い`);
    return t.join(' ');
  },

  // 経験値を足す。上がったレベルの数を返す
  gainExp(d, n) {
    d.exp += n;
    let up = 0;
    while (d.exp >= this.expNeed(d.lv)) {
      d.exp -= this.expNeed(d.lv);
      d.lv++;
      d.pts += CONFIG.POINTS_PER_LEVEL;
      up++;
    }
    return up;
  },

  // ---------- 進みぐあい ----------
  chapterUnlocked(d, idx) {
    if (idx === 0) return true;
    const prev = CHAPTERS[idx - 1];
    return (d.main[prev.id] || 0) >= prev.stages.length;
  },
  chapterCleared(d, ch) { return (d.main[ch.id] || 0) >= ch.stages.length; },
  extraOpen(d) {
    const ch = this.chapter(CONFIG.EXTRA_UNLOCK_CHAPTER);
    return this.chapterCleared(d, ch);
  },
  extraUnlocked(d, ex) {
    if (!this.extraOpen(d)) return false;
    if (ex.requires) {
      const r = this.extra(ex.requires);
      return (d.extra[r.id] || 0) >= r.stages.length;
    }
    return true;
  },
  // ホームの背景＝いちばん進んでいる章
  currentBiome(d) {
    let biome = CHAPTERS[0].biome;
    CHAPTERS.forEach((ch, i) => { if (this.chapterUnlocked(d, i)) biome = ch.biome; });
    return biome;
  },
  currentChapterIndex(d) {
    let idx = 0;
    CHAPTERS.forEach((ch, i) => { if (this.chapterUnlocked(d, i)) idx = i; });
    return idx;
  },

  // ---------- 敵 ----------
  // ctx = { mode:'main'|'extra', group(章 or エクストラ), index }
  makeEnemy(ctx) {
    const g = ctx.group, st = g.stages[ctx.index];
    const m = this.mon(st.mon);
    const tier = g.tier;
    const ref = this.REF_ATK[tier];
    const hpMul = ctx.mode === 'extra' || ctx.mode === 'tower' ? g.hpMul : 1;
    const atkMul = ctx.mode === 'extra' || ctx.mode === 'tower' ? g.atkMul : 1;
    const isBoss = !!st.boss;
    const kind = ctx.mode === 'review' ? 'review' : ctx.mode === 'tower' ? 'grammar' : st.kind || (isBoss && ctx.mode === 'main' ? 'boss' : 'grammar');
    let maxHp, seg = 0;
    if (kind === 'review') {
      seg = 10;
      maxHp = seg * ctx.need;
    } else if (kind === 'boss') {
      seg = Math.round(ref * 1.1);
      maxHp = seg * 6;                 // 文法5問＋文章1問
    } else if (kind === 'read') {
      seg = Math.round(ref * 1.3 * hpMul);
      maxHp = seg * st.need;
    } else {
      maxHp = Math.round(st.need * ref * 0.97 * hpMul);
    }
    const atk = this.REF_HP[tier] / 6.5 * m.atk * (1 + 0.03 * ctx.index) * (isBoss ? 1.3 : 1) * atkMul;
    return {
      id: m.id, name: m.name, look: m.look, boss: isBoss, kind,
      maxHp, hp: maxHp, seg,
      atk: Math.round(atk),
      spd: Math.round(this.REF_SPD[tier] * m.spd * 10) / 10,
      status: m.status || null, rate: m.rate || 0,
      refAtk: ref, need: kind === 'boss' ? 5 : kind === 'review' ? ctx.need : st.need,
    };
  },

  rewards(ctx, first, d) {
    if (ctx.mode === 'review') return { exp: 6 * ctx.need, coins: this.REVIEW_COIN * ctx.need };
    if (ctx.mode === 'tower') {
      const f = ctx.floor, boss = f % TOWER.bossEvery === 0;
      return { exp: Math.round((12 + 3 * f) * (boss ? 2 : 1)), coins: Math.round((40 + 8 * f) * (boss ? 2 : 1) / 5) * 5 };
    }
    const tier = ctx.group.tier, i = ctx.index, st = ctx.group.stages[i];
    let exp = (15 + 8 * tier + 2 * i) * (st.boss ? 3 : 1);
    let coins = st.boss ? 520 + 15 * tier : 210 + 5 * tier + 5 * i;
    if (ctx.mode === 'extra') { exp *= 1.5; coins *= 1.2; }
    if (!first) { exp *= CONFIG.REPLAY_RATE; coins *= CONFIG.REPLAY_RATE; }
    const s = this.stats(d);
    exp *= 1 + s.exp / 100;
    coins *= 1 + s.coin / 100;
    return { exp: Math.round(exp), coins: Math.round(coins / 5) * 5 };
  },

  // ---------- ダメージ ----------
  // 連続正解ボーナス：2連続から5%ずつ、最大+20%
  comboMul(combo) { return 1 + 0.05 * U.clamp((combo || 0) - 1, 0, 4); },
  playerHit(p, e) {
    let atk = p.atk * (p.power || 1) * (p.status === 'burn' ? 0.7 : 1) * this.comboMul(p.combo);
    const eff = U.clamp(atk, e.refAtk * 0.7, e.refAtk * 1.5);
    let dmg = eff * U.rand(0.85, 1.15);
    const crit = Math.random() < 0.08 + p.crit / 100;
    if (crit) dmg *= 1.8;
    return { dmg: Math.max(1, Math.round(dmg)), crit };
  },
  // mul：連続攻撃のときは1回あたりを弱くする
  enemyHit(e, mul) {
    let dmg = e.atk * (mul || 1) * U.rand(0.85, 1.15);
    const crit = Math.random() < 0.06;
    if (crit) dmg *= 1.5;
    return { dmg: Math.max(1, Math.round(dmg)), crit };
  },
  // まちがえたとき、敵が何回行動するか（素早さの比で決まる）
  enemyActions(e, p) {
    const r = e.spd / Math.max(1, p.spd);
    if (r >= 2.6) return 3;
    if (r >= 1.6) return 2;
    return 1;
  },
  // 正解したとき、プレイヤーがもう1回攻撃できる確率
  doubleChance(e, p) {
    return U.clamp((p.spd / Math.max(1, e.spd) - 1.2) * 0.5, 0, 0.5);
  },

  // ---------- 問題 ----------
  _cache: {},
  questions(pool) {
    if (this._cache[pool]) return this._cache[pool];
    const list = (QUESTIONS[pool] || []).map(q => {
      const base = q.q || q.o || q.title || '';
      return Object.assign({ pool, id: pool + ':' + U.hash(base + '|' + (q.p || '').slice(0, 40)) }, q, { k: q.k || (q.o ? 'order' : q.p ? 'read' : q.ans ? 'type' : 'mc') });
    });
    this._cache[pool] = list;
    return list;
  },
  // すべての問題（長文以外）を id から引けるようにする
  qIndex() {
    if (this._qi) return this._qi;
    const idx = {};
    for (const pool of Object.keys(QUESTIONS)) for (const q of this.questions(pool)) if (q.k !== 'read') idx[q.id] = q;
    return (this._qi = idx);
  },
  // ふくしゅうする問題（いまもある問題だけ。問題文を直した古い id は数えない）
  missList(d) {
    const idx = this.qIndex();
    return Object.keys(d.miss).filter(id => idx[id]).map(id => idx[id]);
  },
  // 問題がどの章（エクストラ）のものか
  poolGroup(pool) {
    const base = pool.replace(/r$/, '');
    const ch = CHAPTERS.find(c => c.pool === base || c.bossPool === pool);
    if (ch) return `第${ch.no}章 ${ch.topic}`;
    if (/^ex1/.test(pool)) return 'エクストラ 星の神殿';
    if (/^ex[23]/.test(pool)) return 'エクストラ 時の塔';
    return 'そのほか';
  },
  // 称号：新しくもらえたものを返す（コインもここで足す）
  checkAch(d) {
    const got = [];
    for (const a of ACHIEVEMENTS) if (!d.ach[a.id] && a.test(d)) { d.ach[a.id] = U.today(); d.coins += a.coins; got.push(a); }
    return got;
  },
  // ---------- ★ ----------
  starsFor(wrong) { return wrong === 0 ? 3 : wrong <= 2 ? 2 : 1; },
  totalStars(d) { return Object.values(d.stars).reduce((a, b) => a + b, 0); },
  maxStars() { return 3 * (CHAPTERS.concat(EXTRAS).reduce((a, g) => a + g.stages.length, 0)); },
  chapterStars(d, g) { return g.stages.reduce((a, _, i) => a + (d.stars[`${g.id}-${i}`] || 0), 0); },
  // ★のごほうびを受け取る（まだのもの全部）→ 受け取ったものを返す
  claimStarRewards(d) {
    const total = this.totalStars(d), got = [];
    for (const r of STAR_REWARDS) {
      if (total < r.need || d.starRw[r.need]) continue;
      d.starRw[r.need] = true;
      if (r.coins) d.coins += r.coins;
      if (r.ticket) d.tickets.char += r.ticket;
      if (r.sticket) d.tickets.ssr += r.sticket;
      if (r.items) for (const [k, n] of Object.entries(r.items)) d.items[k] = Math.min(99, (d.items[k] || 0) + n);
      got.push(r);
    }
    return got;
  },
  starRewardText(r) {
    const t = [];
    if (r.coins) t.push(`${r.coins}コイン`);
    if (r.ticket) t.push(`ガチャチケット×${r.ticket}`);
    if (r.sticket) t.push(`SSR確定チケット×${r.sticket}`);
    if (r.items) for (const [k, n] of Object.entries(r.items)) t.push(`${this.item(k).name}×${n}`);
    return t.join('、');
  },

  // ---------- 無限の塔 ----------
  towerOpen(d) { return this.chapterCleared(d, this.chapter(TOWER.unlock)); },
  // 出題：クリアした章の問題すべて（まだ1つもなければ第1章）
  towerPools(d) {
    const cl = CHAPTERS.filter(ch => this.chapterCleared(d, ch)).map(ch => ch.pool);
    return cl.length ? cl : [CHAPTERS[0].pool];
  },
  towerQuestions(d) { return this.towerPools(d).flatMap(p => this.questions(p)); },
  // floor 階の敵（毎回同じ敵になるように、階の番号から決める）
  towerGroup(floor) {
    const boss = floor % TOWER.bossEvery === 0;
    const r = U.seeded('tower-' + floor);
    const mons = MONSTERS.filter(m => !m.review && (boss ? m.boss : !m.boss));
    const m = mons[Math.floor(r() * mons.length)];
    const tier = Math.min(6, Math.floor((floor - 1) / 4));
    const over = Math.max(0, floor - 28);              // 28階より上は、さらに強くなる
    return {
      id: 'tower', name: `無限の塔 ${floor}階`, biome: TOWER.biomes[Math.floor((floor - 1) / 5) % TOWER.biomes.length], tier,
      hpMul: 1 + 0.03 * over, atkMul: 1 + 0.03 * over, intro: [], clear: [],
      stages: [{ mon: m.id, need: boss ? 5 : 3 + (floor % 2), boss }],
    };
  },
  REVIEW_MAX: 8,
  REVIEW_COIN: 20,

  // 出題する問題をえらぶ（まだ見ていない問題・まちがえた問題が出やすい）
  pickQuestion(list, used, d) {
    let cand = list.filter(q => !used.has(q.id));
    if (!cand.length) { used.clear(); cand = list.slice(); }
    const w = cand.map(q => {
      const s = d.st.q[q.id];
      if (!s) return 3;
      if (s[1] < s[0]) return 2.5;
      return 1;
    });
    let total = w.reduce((a, b) => a + b, 0), r = Math.random() * total;
    for (let i = 0; i < cand.length; i++) { r -= w[i]; if (r <= 0) return cand[i]; }
    return cand[cand.length - 1];
  },

  record(d, groupId, qid, ok) {
    d.st.ans++; if (ok) d.st.ok++;
    // まちがえた問題のリスト（ふくしゅう用）。正解したらリストから外す。長文の問いは入れない。
    if (!qid.includes('#')) {
      if (!ok) d.miss[qid] = (d.miss[qid] || 0) + 1;
      else if (d.miss[qid]) { delete d.miss[qid]; d.st.fixed = (d.st.fixed || 0) + 1; if (this.mission) this.mission(d, 'fix', 1); }
    }
    if (ok && this.mission) this.mission(d, 'ok', 1);
    const c = d.st.ch[groupId] || (d.st.ch[groupId] = [0, 0]);
    c[0]++; if (ok) c[1]++;
    const q = d.st.q[qid] || (d.st.q[qid] = [0, 0]);
    q[0]++; if (ok) q[1]++;
  },

  // ---------- ガチャ ----------
  rates(kind) { return kind === 'char' ? this.CHAR_RATE : this.RARITY_RATE; },
  rollRarity(minSR, kind) {
    const T = this.rates(kind);
    let r = Math.random() * 100;
    let rar = 'R';
    for (const k of ['SP', 'SSR', 'SR', 'R']) {
      if (!T[k]) continue;
      if (r < T[k]) { rar = k; break; }
      r -= T[k];
    }
    if (minSR && rar === 'R') rar = 'SR';
    return rar;
  },
  // 出るもの（secret: true なら、秘密のおともも入れる）
  gachaPool(kind, rar, secret) {
    if (kind === 'char') return CHARACTERS.filter(c => c.rarity === rar).concat(secret && rar === 'SSR' ? PETS : []);
    return EQUIPS.filter(e => e.rarity === rar && e.id !== 'w01' && e.id !== 'a01');
  },
  // 1回引く → 結果を d に反映して返す
  pull(d, kind, minSR, force) {
    const rar = force || this.rollRarity(minSR, kind);
    // 秘密のおともは SSR の中の 10%（全体の約0.5%）。キャラが増えても確率は変わらない。
    const petHit = kind === 'char' && rar === 'SSR' && PETS.length && Math.random() < this.PET_IN_SSR;
    const item = petHit ? U.pick(PETS) : U.pick(this.gachaPool(kind, rar));
    const isPet = PETS.includes(item);
    const res = { kind: isPet ? 'pet' : kind, rar, item, isNew: false, dup: null };
    if (isPet) {
      const p = d.pets[item.id];
      if (!p) {
        d.pets[item.id] = { n: 1, plus: 0 };
        if (!d.pet) d.pet = item.id;     // はじめてのおともは自動で連れていく
        res.isNew = true;
      } else if (p.plus < this.MAX_PLUS) {
        p.n++; p.plus++;
        res.dup = { plus: p.plus };
      } else {
        p.n++;
        res.dup = { coins: this.DUP_COINS.SSR };
        d.coins += this.DUP_COINS.SSR;
      }
    } else if (kind === 'char') {
      if (d.chars[item.id]) {
        d.chars[item.id]++;
        res.dup = { coins: this.DUP_COINS[rar] };
        d.coins += this.DUP_COINS[rar];
      } else {
        d.chars[item.id] = 1;
        res.isNew = true;
      }
    } else {
      const e = d.equips[item.id];
      if (!e) {
        d.equips[item.id] = { n: 1, plus: 0 };
        res.isNew = true;
      } else if (e.plus < this.MAX_PLUS) {
        e.n++; e.plus++;
        res.dup = { plus: e.plus };
      } else {
        e.n++;
        res.dup = { coins: this.DUP_COINS[rar] };
        d.coins += this.DUP_COINS[rar];
      }
    }
    d.gacha.pulls++;
    return res;
  },
};
