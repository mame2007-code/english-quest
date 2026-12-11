// データの書きまちがいチェック＋バトルのバランス確認
// 使い方：node tools/check.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const JS = path.join(__dirname, '..', 'src', 'js');
const ctx = { console, Math, JSON, Date, performance: { now: () => Date.now() }, setTimeout, setInterval, clearInterval };
ctx.window = ctx;
vm.createContext(ctx);
const files = fs.readdirSync(JS).filter(f => f.endsWith('.js') && !f.startsWith('99_')).sort();
let code = files.map(f => fs.readFileSync(path.join(JS, f), 'utf8')).join('\n;\n');
code += '\n;this.__exp = { CONFIG, U, Art, CHARACTERS, EQUIPS, ITEMS, MONSTERS, CHAPTERS, EXTRAS, QUESTIONS, VOCAB, Game, Save, Summary, PETS, PET_SKILL, ACHIEVEMENTS, SONGS, Music, REVIEW_AREA, STAR_REWARDS, TOWER, LOGIN_REWARDS, MISSIONS, MISSION_COINS, MISSION_BONUS, CHEST, SPEED };';
vm.runInContext(code, ctx, { filename: 'game.js' });
const { CONFIG, U, Art, CHARACTERS, EQUIPS, MONSTERS, CHAPTERS, EXTRAS, QUESTIONS, VOCAB, Game, Save, Summary, PETS, PET_SKILL, ACHIEVEMENTS, SONGS, Music, REVIEW_AREA, STAR_REWARDS, TOWER, LOGIN_REWARDS, MISSIONS, MISSION_COINS, MISSION_BONUS, CHEST, SPEED } = ctx.__exp;

let errors = 0, warns = 0;
const err = (m) => { errors++; console.log('ERROR: ' + m); };
const warn = (m) => { warns++; console.log('warn : ' + m); };

// ---------- 問題 ----------
const blanks = s => (s.match(/\(\s*\)/g) || []).length;
let total = 0;
for (const pool of Object.keys(QUESTIONS)) {
  const list = Game.questions(pool);
  const ids = new Set();
  list.forEach((q, i) => {
    total++;
    const where = `${pool}[${i}] ${String(q.q || q.o || q.title || '').slice(0, 40)}`;
    if (ids.has(q.id)) err(`${where}: 同じ問題がある（ID重複）`);
    ids.add(q.id);
    if (q.k === 'mc') {
      if (!Array.isArray(q.c) || q.c.length < 2) err(`${where}: 選択肢がない`);
      else {
        if (new Set(q.c).size !== q.c.length) err(`${where}: 選択肢が重複`);
        const a = q.a || 0;
        if (a < 0 || a >= q.c.length) err(`${where}: 正解の番号がおかしい`);
      }
      if (!q.e) err(`${where}: 解説がない`);
      if (!q.t && !q.j) err(`${where}: 和訳がない`);
      if (blanks(q.q) > 1) warn(`${where}: 記号問題に空らんが2つ以上`);
    } else if (q.k === 'order') {
      const m = q.o.trim().match(/^(.*?)([.?!])?$/);
      const words = m[1].split(/\s+/);
      if (!m[2]) warn(`${where}: 文末の . ? ! がない`);
      if (!q.j) err(`${where}: 日本語がない`);
      if (!q.e) err(`${where}: 解説がない`);
      (q.x || []).forEach(x => { if (words.includes(x)) err(`${where}: 使わない語「${x}」が正解の文にもある`); });
      if (words.length < 3) warn(`${where}: 単語が少なすぎる`);
    } else if (q.k === 'type') {
      if (blanks(q.q) !== q.ans.length) err(`${where}: 空らんの数(${blanks(q.q)})と答えの数(${q.ans.length})がちがう`);
      q.ans.forEach((alts, k) => { if (!alts.length || alts.some(a => !String(a).trim())) err(`${where}: 空らん${k + 1}の答えが空`); });
      if (!q.e) err(`${where}: 解説がない`);
      if (!q.j && !q.t) err(`${where}: 和訳がない`);
    } else if (q.k === 'read') {
      if (!q.t) err(`${where}: 全訳がない`);
      if (!q.qs || !q.qs.length) err(`${where}: 問いがない`);
      (q.qs || []).forEach((s, k) => {
        if (!s.c || s.c.length < 2) err(`${where} 問${k + 1}: 選択肢がない`);
        else if (new Set(s.c).size !== s.c.length) err(`${where} 問${k + 1}: 選択肢が重複`);
        if (!s.e) err(`${where} 問${k + 1}: 解説がない`);
      });
      const nums = (q.p.match(/[①②③④⑤]/g) || []);
      nums.forEach(n => { if (!q.qs.some(s => s.q.includes(n))) warn(`${where}: 本文の${n}に対応する問いがない`); });
    }
  });
}
console.log(`問題の数：${total}（グループ ${Object.keys(QUESTIONS).length}）`);

// 長文の語数
for (const pool of ['ex1rb', 'ex1ra', 'ex2rb', 'ex3rb', 'ex3ra']) {
  for (const q of Game.questions(pool)) console.log(`  ${pool} 「${q.title}」 ${q.p.split(/\s+/).length}語 / 問い${q.qs.length}`);
}

// ---------- 章・ステージ ----------
for (const ch of CHAPTERS) {
  const n = Game.questions(ch.pool).length;
  if (n < 30) warn(`${ch.id}: 問題が少ない(${n})`);
  if (!QUESTIONS[ch.bossPool] || QUESTIONS[ch.bossPool].length < 2) err(`${ch.id}: ボスの文章問題が足りない`);
  const order = Game.questions(ch.pool).filter(q => q.k === 'order').length;
  console.log(`  ${ch.id} ${ch.name}: 問題 ${n}（並べかえ ${order}、${Math.round(order / n * 100)}%） ボス文章 ${QUESTIONS[ch.bossPool].length}`);
  ch.stages.forEach(st => { if (!Game.mon(st.mon)) err(`${ch.id}: モンスター ${st.mon} がない`); });
}
for (const ex of EXTRAS) {
  ex.stages.forEach((st, i) => {
    if (!Game.mon(st.mon)) err(`${ex.id}: モンスター ${st.mon} がない`);
    const pools = st.pools || [st.pool];
    pools.forEach(p => { if (!QUESTIONS[p]) err(`${ex.id}-${i}: 問題グループ ${p} がない`); });
    if (st.kind === 'read') {
      const totalQ = pools.flatMap(p => Game.questions(p)).reduce((s, q) => s + q.qs.length, 0);
      if (totalQ < st.need) err(`${ex.id}-${i}: 問いの数が足りない`);
    } else {
      const n = Game.questions(st.pool).length;
      if (n < st.need * 2) warn(`${ex.id}-${i}: 問題が少ない(${n})`);
    }
  });
}

// ---------- 絵 ----------
for (const c of CHARACTERS) { try { const s = Art.char(c.look); if (s.includes('undefined')) err(`キャラ ${c.id} の絵に undefined`); } catch (e) { err(`キャラ ${c.id} の絵: ${e.message}`); } }
for (const m of MONSTERS) { try { const s = Art.monster(m.look); if (s.includes('undefined') || s.includes('NaN')) err(`モンスター ${m.id} の絵に undefined/NaN`); } catch (e) { err(`モンスター ${m.id}: ${e.message}`); } }
for (const e of EQUIPS) { const s = Art.equip(e); if (s.includes('undefined')) err(`装備 ${e.id} の絵に undefined`); }
for (const b of ['grass', 'jungle', 'cave', 'desert', 'snow', 'volcano', 'sky', 'star', 'time']) { const s = Art.scene(b); if (s.includes('undefined') || s.includes('NaN')) err(`背景 ${b} に undefined/NaN`); }
for (const p of PETS) {
  const s = Art.pet(p.look);
  if (s.includes('undefined') || s.includes('NaN')) err(`おとも ${p.id} の絵に undefined/NaN`);
  for (const s of Game.petSkills(p)) if (!PET_SKILL[s]) err(`おとも ${p.id} のわざ ${s} がない`);
}
{
  // 秘密のおともが出る確率（実際にガチャを引いてみる）
  const d = Save.defaults(); let pets = 0, ssr = 0; const N = 200000;
  for (let i = 0; i < N; i++) { d.coins = 0; const r = Game.pull(d, 'char', false); if (r.rar === 'SSR') ssr++; if (r.kind === 'pet') pets++; }
  console.log(`  キャラガチャ ${N / 10000}万回：SSR ${(ssr / N * 100).toFixed(2)}%（そのうち秘密のおとも ${(pets / N * 100).toFixed(2)}%）`);
}
for (const kind of ['char', 'equip']) {
  const T = Game.rates(kind), sum = Object.values(T).reduce((a, b) => a + b, 0);
  if (sum !== 100) err(`${kind} ガチャの確率の合計が ${sum}%`);
  // 実際に10万回まわして確率を確かめる
  const cnt = {};
  for (let i = 0; i < 100000; i++) { const r = Game.rollRarity(false, kind); cnt[r] = (cnt[r] || 0) + 1; }
  console.log(`  ${kind}ガチャ 10万回：` + Object.keys(T).map(k => `${k} ${(cnt[k] / 1000).toFixed(1)}%`).join(' / '));
}
const nos = CHARACTERS.map(c => c.no);
if (new Set(nos).size !== nos.length) err('キャラの No が重複');
const ids = [...CHARACTERS, ...EQUIPS, ...MONSTERS, ...PETS].map(x => x.id);
if (new Set(ids).size !== ids.length) err('ID が重複');

// ---------- 単語 ----------
const ja = VOCAB.map(v => v[1]), en = VOCAB.map(v => v[0]);
ja.forEach((j, i) => { if (ja.indexOf(j) !== i) err(`単語：日本語「${j}」が重複`); });
en.forEach((w, i) => { if (en.indexOf(w) !== i) err(`単語：英語「${w}」が重複`); });
console.log(`単語の数：${VOCAB.length}`);

// ---------- セーブの古いデータ対応 ----------
const old = { profile: { cls: 2, num: 5, name: 'テスト', nick: 'T', pin: '1234', avatar: 'c001' }, lv: 3, chars: { c001: 1 } };
const mig = Save.migrate(JSON.parse(JSON.stringify(old)));
if (!mig.st || !mig.items || mig.lv !== 3) err('古いセーブの読みこみ（migrate）に失敗');
const sum = Summary.make(mig);
if (!sum.key || sum.chRates.length !== CHAPTERS.length) err('先生用のまとめ（Summary）がおかしい');

// ---------- バトルのバランス（シミュレーション） ----------
console.log('\n=== バランス（正答率75%・ふつうに育てた場合の目安） ===');
const sim = { lv: 1, exp: 0, coins: 300, alloc: { hp: 0, atk: 0, spd: 0 }, pts: 0 };
function fakeSave() {
  const d = Save.defaults();
  d.lv = sim.lv; d.alloc = sim.alloc; d.equips = { w01: { n: 1, plus: 0 }, a01: { n: 1, plus: 0 } };
  d.profile.avatar = 'c001';
  return d;
}
function spendPoints() {
  while (sim.pts > 0) { const k = ['hp', 'atk', 'spd'][(sim.lv + sim.pts) % 3]; sim.alloc[k]++; sim.pts--; }
}
function battle(ctx, acc) {
  const d = fakeSave();
  const E = Game.makeEnemy(ctx), s = Game.stats(d);
  const P = { hp: s.maxHp, maxHp: s.maxHp, atk: s.atk, spd: s.spd, crit: s.crit, resist: 0, power: 1 };
  let q = 0, ok = 0, bossHits = 0;
  while (E.hp > 0 && P.hp > 0 && q < 60) {
    q++;
    if (Math.random() < acc) {
      ok++;
      if (E.kind === 'boss') { bossHits++; E.hp -= bossHits <= 6 ? E.seg : 0; }
      else if (E.kind === 'read') E.hp -= E.seg;
      else {
        E.hp -= Game.playerHit(P, E).dmg;
        if (E.hp > 0 && Math.random() < Game.doubleChance(E, P)) E.hp -= Math.round(Game.playerHit(P, E).dmg * 0.5);
      }
    } else {
      const n = Game.enemyActions(E, P);
      for (let i = 0; i < n; i++) P.hp -= Game.enemyHit(E, n > 1 ? 0.75 : 1).dmg;
    }
  }
  return { win: E.hp <= 0, q, ok };
}
const rows = [];
for (const ch of CHAPTERS) {
  let coins = 0, lost = 0, oks = [], lvStart = sim.lv;
  ch.stages.forEach((st, i) => {
    const ctx = { mode: 'main', group: ch, index: i };
    let tries = 0, r;
    do { r = battle(ctx, 0.75); tries++; if (!r.win) lost++; sim.exp += r.ok * 2; } while (!r.win && tries < 5);
    const runs = []; for (let k = 0; k < 200; k++) runs.push(battle(ctx, 1).ok);
    oks.push((runs.reduce((a, b) => a + b, 0) / runs.length).toFixed(1));
    const rw = Game.rewards(ctx, true, fakeSave());
    coins += rw.coins;
    const d = fakeSave(); d.exp = sim.exp;
    const up = Game.gainExp(d, rw.exp);
    sim.lv = d.lv; sim.exp = d.exp; sim.pts += up * CONFIG.POINTS_PER_LEVEL;
    spendPoints();
  });
  const E = Game.makeEnemy({ mode: 'main', group: ch, index: 3 });
  rows.push(`${ch.id}: Lv${lvStart}→${sim.lv}  倒すのに必要な正解数(全問正解時) [${oks.join(', ')}]  敵の攻撃${E.atk}  負けた回数 ${lost}  コイン ${coins}（ガチャ ${(coins / CONFIG.GACHA_COST).toFixed(1)}回分）`);
}
rows.forEach(r => console.log(r));

// ---------- 称号・音楽・ふくしゅう ----------
{
  const aid = ACHIEVEMENTS.map(a => a.id);
  if (new Set(aid).size !== aid.length) err('称号の id が重複');
  const d0 = Save.migrate(Save.defaults());
  for (const a of ACHIEVEMENTS) { try { if (a.test(d0)) err(`称号 ${a.id} が最初から手に入ってしまう`); } catch (e) { err(`称号 ${a.id}: ${e.message}`); } }
  for (const [name, s] of Object.entries(SONGS)) {
    const n = t => t.replace(/\|/g, ' ').trim().split(/\s+/).length;
    const L = n(s.lead), B = n(s.bass), D = n(s.drum);
    if (L !== B || L !== D || L % 8) err(`曲 ${name} の長さがそろっていない（メロディ${L} ベース${B} ドラム${D}）`);
    for (const t of (s.lead + ' ' + s.bass).replace(/\|/g, ' ').trim().split(/\s+/)) if (!/^(-|\.|[A-G][#b]?\d)$/.test(t)) err(`曲 ${name} に読めない音「${t}」`);
    for (const t of s.drum.replace(/\|/g, ' ').trim().split(/\s+/)) if (!/^[ksh.]$/.test(t)) err(`曲 ${name} のドラムに読めない記号「${t}」`);
  }
  // ふくしゅう：まちがえた問題がリストに入り、正解すると消える
  const d1 = Save.migrate(Save.defaults());
  const q = Game.questions('ch1')[0];
  Game.record(d1, 'ch1', q.id, false);
  if (Game.missList(d1).length !== 1) err('ふくしゅう：まちがえた問題がリストに入らない');
  Game.record(d1, 'review', q.id, true);
  if (Game.missList(d1).length !== 0 || d1.st.fixed !== 1) err('ふくしゅう：正解してもリストから消えない');
  Game.record(d1, 'ch1r', 'x#0', false);
  if (Object.keys(d1.miss).length) err('ふくしゅう：長文の問いがリストに入ってしまう');
  // 古いセーブ：まちがえたことのある問題がリストに入る
  const old = { lv: 1, st: { ans: 3, ok: 1, q: { [q.id]: [3, 1] } }, flags: {} };
  if (Object.keys(Save.migrate(old).miss).length !== 1) err('古いセーブのふくしゅうリストが作れない');
  if (!Game.mon(REVIEW_AREA.stages[0].mon)) err('ふくしゅうのモンスターがない');
  const e = Game.makeEnemy({ mode: 'review', group: REVIEW_AREA, index: 0, need: 5 });
  if (e.kind !== 'review' || e.maxHp !== e.seg * 5) err('ふくしゅうの敵の HP がおかしい');
}



// ---------- ★・無限の塔 ----------
{
  if (Game.starsFor(0) !== 3 || Game.starsFor(2) !== 2 || Game.starsFor(3) !== 1) err('★の決め方がおかしい');
  const max = Game.maxStars();
  for (let i = 1; i < STAR_REWARDS.length; i++) if (STAR_REWARDS[i].need <= STAR_REWARDS[i - 1].need) err('★のごほうびが小さい順になっていない');
  if (STAR_REWARDS[STAR_REWARDS.length - 1].need > max) err(`★のごほうび ${STAR_REWARDS[STAR_REWARDS.length - 1].need} が★の最大 ${max} をこえている`);
  for (const r of STAR_REWARDS) if (r.items) for (const k of Object.keys(r.items)) if (!Game.item(k)) err(`★のごほうびのアイテム ${k} がない`);
  const d = Save.migrate(Save.defaults());
  CHAPTERS[0].stages.forEach((_, i) => { d.stars[`ch1-${i}`] = 3; });
  const c0 = d.coins, got = Game.claimStarRewards(d);
  if (got.length !== STAR_REWARDS.filter(r => r.need <= 21).length || d.coins !== c0 + 300 || d.tickets.char !== 1) err('★のごほうびがうまくもらえない');
  if (Game.claimStarRewards(d).length) err('★のごほうびが2回もらえてしまう');
  if (!ACHIEVEMENTS.find(a => a.id === 'chap3').test(d)) err('称号「完ぺきな草原」がもらえない');
  // 古いセーブ：クリアずみのステージは★1
  const old = Save.migrate({ main: { ch1: 3 }, extra: { ex1: 1 }, flags: {} });
  if (Game.totalStars(old) !== 4) err('古いセーブの★がおかしい');
  // 塔：どの階でも敵が作れる
  for (let f = 1; f <= 120; f++) {
    const g = Game.towerGroup(f);
    const e = Game.makeEnemy({ mode: 'tower', group: g, index: 0, floor: f });
    if (!(e.maxHp > 0 && e.atk > 0) || e.kind !== 'grammar') { err(`塔 ${f}階の敵がおかしい`); break; }
    if ((f % TOWER.bossEvery === 0) !== !!e.boss) { err(`塔 ${f}階のボスの配置がおかしい`); break; }
    const rw = Game.rewards({ mode: 'tower', group: g, index: 0, floor: f }, false, d);
    if (!(rw.exp > 0 && rw.coins > 0)) { err(`塔 ${f}階のごほうびがおかしい`); break; }
  }
  if (Game.towerQuestions(Save.defaults()).length < 30) err('塔の問題が少なすぎる');
  // 塔のバランス：レベルごとに、どこまでのぼれるか（正答率80%）
  console.log('\n=== 無限の塔（正答率80%・HP持ちこし。100回の平均と最高） ===');
  for (const lv of [4, 10, 15, 20, 25, 30]) {
    const d2 = Save.defaults();
    d2.lv = lv; d2.equips = { w01: { n: 1, plus: 0 }, a01: { n: 1, plus: 0 } }; d2.profile.avatar = 'c001';
    const per = (lv - 1) * CONFIG.POINTS_PER_LEVEL;
    d2.alloc = { hp: Math.ceil(per / 3), atk: Math.ceil(per / 3), spd: per - 2 * Math.ceil(per / 3) };
    const s = Game.stats(d2);
    const res = [];
    for (let k = 0; k < 100; k++) {
      let hp = s.maxHp, f = 0;
      while (hp > 0 && f < 200) {
        f++;
        const E = Game.makeEnemy({ mode: 'tower', group: Game.towerGroup(f), index: 0, floor: f });
        const P = { hp, maxHp: s.maxHp, atk: s.atk, spd: s.spd, crit: s.crit, power: 1 };
        let q = 0;
        while (E.hp > 0 && P.hp > 0 && q < 80) {
          q++;
          if (Math.random() < 0.8) { E.hp -= Game.playerHit(P, E).dmg; if (E.hp > 0 && Math.random() < Game.doubleChance(E, P)) E.hp -= Math.round(Game.playerHit(P, E).dmg * 0.5); }
          else { const n = Game.enemyActions(E, P); for (let i = 0; i < n; i++) P.hp -= Game.enemyHit(E, n > 1 ? 0.75 : 1).dmg; }
        }
        hp = P.hp;
        if (E.hp <= 0 && E.boss) hp = Math.min(s.maxHp, hp + Math.round(s.maxHp * TOWER.healOnBoss));
      }
      res.push(hp > 0 ? f : f - 1);
    }
    console.log(`Lv${lv}: 平均 ${(res.reduce((a, b) => a + b, 0) / res.length).toFixed(1)}階  最高 ${Math.max(...res)}階`);
  }
}



// ---------- ログインボーナス・デイリーミッション・宝箱・スピードチャレンジ ----------
{
  for (const r of LOGIN_REWARDS.concat(CHEST.table, [MISSION_BONUS])) if (r.items) for (const k of Object.keys(r.items)) if (!Game.item(k)) err(`ごほうびのアイテム ${k} がない`);
  const d = Save.migrate(Save.defaults());
  // ログインボーナス：1日1回だけ、7日で1周
  const c0 = d.coins;
  const g1 = Game.loginToday(d);
  if (!g1 || g1.idx !== 0 || d.coins !== c0 + LOGIN_REWARDS[0].coins) err('ログインボーナスの1日目がおかしい');
  if (Game.loginToday(d)) err('ログインボーナスが同じ日に2回もらえる');
  for (let i = 0; i < 6; i++) { d.login.last = 'x'; Game.loginToday(d); }
  if (d.tickets.char !== 1) err('ログインボーナス7日目のチケットがもらえない');
  d.login.last = 'x'; if (Game.loginToday(d).idx !== 0) err('ログインボーナスが8日目に1日目にもどらない');
  // ミッション：3つ・同じものが出ない
  const M = Game.missionsToday(d);
  if (M.list.length !== 3 || new Set(M.list.map(m => m.id)).size !== 3) err('デイリーミッションが3つにならない');
  for (const m of MISSIONS) if (!(m.need.length === 3 && m.text(m.need[0]))) err(`ミッション ${m.id} の書き方がおかしい`);
  // どのミッションも進められる
  for (const m of MISSIONS) {
    const d2 = Save.migrate(Save.defaults());
    d2.mission = { day: U.today(), list: [{ id: m.id, n: 2, tier: 1, prog: 0, claimed: false }], bonus: false };
    Game.mission(d2, m.id, 1); Game.mission(d2, m.id, 3);
    if (d2.mission.list[0].prog !== 2) err(`ミッション ${m.id} が進まない`);
    const c = d2.coins;
    if (Game.claimMission(d2, 0) !== MISSION_COINS[1] || d2.coins !== c + MISSION_COINS[1]) err(`ミッション ${m.id} のごほうびがもらえない`);
    if (Game.claimMission(d2, 0)) err('ミッションのごほうびが2回もらえる');
  }
  // 正解するとミッション ok が進む（Game.record から）
  const d3 = Save.migrate(Save.defaults());
  d3.mission = { day: U.today(), list: [{ id: 'ok', n: 2, tier: 0, prog: 0, claimed: false }, { id: 'fix', n: 1, tier: 0, prog: 0, claimed: false }, { id: 'win', n: 1, tier: 0, prog: 1, claimed: false }], bonus: false };
  const q0 = Game.questions('ch1')[0];
  Game.record(d3, 'ch1', q0.id, false); Game.record(d3, 'ch1', q0.id, true);
  if (d3.mission.list[0].prog !== 1 || d3.mission.list[1].prog !== 1) err('正解・こくふくでミッションが進まない');
  Game.record(d3, 'ch1', q0.id, true);
  [0, 1, 2].forEach(i => Game.claimMission(d3, i));
  const t0 = d3.tickets.char;
  if (!Game.claimMissionBonus(d3) || d3.tickets.char !== t0 + 1 || d3.st.missionDays !== 1) err('ミッション全部クリアのボーナスがおかしい');
  if (Game.claimMissionBonus(d3)) err('ミッションのボーナスが2回もらえる');
  // 宝箱：ボスは必ず、ふくしゅうは出ない
  for (let i = 0; i < 50; i++) if (!Game.rollChest(d, { mode: 'main' }, 1, true)) { err('ボスの宝箱が出ない'); break; }
  if (Game.rollChest(d, { mode: 'review' }, 3, true)) err('ふくしゅうで宝箱が出てしまう');
  // スピードチャレンジ
  if (Game.speedPool(Save.defaults(), 'all').length < 20) err('スピードチャレンジの問題が少ない');
  if (Game.speedPoint(1) !== SPEED.base || Game.speedPoint(50) !== SPEED.base + SPEED.comboAdd * 10) err('スピードチャレンジの点がおかしい');
  if (!Save.defaults().opt.hasOwnProperty('voice')) err('読み上げの設定がない');
}


console.log(`\nエラー ${errors} / 注意 ${warns}`);
process.exit(errors ? 1 : 0);
