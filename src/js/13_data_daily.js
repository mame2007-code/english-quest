'use strict';
// ===== 毎日のおたのしみ：ログインボーナス・デイリーミッション・宝箱・スピードチャレンジ =====

// ログインボーナス（7日で1周。1日目から順番に）
const LOGIN_REWARDS = [
  { coins: 100 },
  { items: { herb: 2 } },
  { coins: 150 },
  { items: { hint: 2 } },
  { coins: 200 },
  { items: { potion: 1, power: 1 } },
  { ticket: 1 },
];

// デイリーミッション：毎日3つ（全員同じ）。need は [かんたん, ふつう, むずかしい]。
//  max: true … 合計ではなく「いちばんよい記録」で数える
//  ok(d) … このミッションが出せるかどうか（まだ遊べない場所のミッションは出さない）
const MISSIONS = [
  { id: 'ok', icon: '✏️', text: n => `問題に ${n}問 正解する`, need: [15, 25, 40] },
  { id: 'win', icon: '⚔️', text: n => `バトルに ${n}回 勝つ`, need: [2, 4, 6] },
  { id: 'star3', icon: '⭐', text: n => `ノーミス（★3）で ${n}回 勝つ`, need: [1, 2, 3] },
  { id: 'combo', icon: '🔥', text: n => `${n}問 連続で正解する`, need: [5, 8, 12], max: true },
  { id: 'fix', icon: '📘', text: n => `にがてな問題を ${n}問 こくふくする`, need: [2, 4, 6], ok: (d, n) => Game.missList(d).length >= n },
  { id: 'tower', icon: '🗼', text: n => `無限の塔で ${n}階 のぼる`, need: [2, 4, 6], ok: d => Game.towerOpen(d) },
  { id: 'speed', icon: '⏱️', text: n => `スピードチャレンジで ${n}点 以上とる`, need: [80, 130, 180], max: true },
  { id: 'daily', icon: '🃏', text: () => '単語神経衰弱をクリアする', need: [1, 1, 1] },
  { id: 'special', icon: '⚡', text: n => `必殺技を ${n}回 つかう`, need: [1, 2, 3] },
];
const MISSION_COINS = [80, 120, 170];     // かんたん・ふつう・むずかしい のごほうび
const MISSION_BONUS = { ticket: 1 };      // 3つ全部クリアしたときのごほうび

// 宝箱：バトルに勝つと、ときどき出る（ボスは必ず）
const CHEST = {
  rate: 0.25, star3Bonus: 0.15,
  table: [
    { w: 40, coins: [60, 160] },
    { w: 18, items: { herb: 2 } },
    { w: 10, items: { potion: 1 } },
    { w: 12, items: { hint: 2 } },
    { w: 10, items: { power: 1 } },
    { w: 10, ticket: 1 },
  ],
};

// スピードチャレンジ：60秒でできるだけ多く正解する
const SPEED = {
  sec: 60,
  penalty: 3,           // まちがえると残り時間が3秒へる
  base: 10,             // 1問の点
  comboAdd: 2,          // 連続正解1問ごとに +2点（最大 +20）
  coinPerOk: 5, coinMax: 200, bestBonus: 50,
};

// 必殺技：正解でゲージがたまる。たまったらボタンで大ダメージ。
//  cap … 1回で与えるダメージは敵の最大HPのこの割合まで（必殺技だけで倒して、問題に答えずに終わらないように）
const SPECIAL = { need: 5, mul: 2.5, cap: 0.6 };

// 称号（つづき）
ACHIEVEMENTS.push(
  { id: 'login7', name: '一週間の勇者', desc: 'ログインボーナスを7日もらう', coins: 150, test: d => d.login.days >= 7 },
  { id: 'login20', name: 'ことばの常連', desc: 'ログインボーナスを20日もらう', coins: 400, test: d => d.login.days >= 20 },
  { id: 'mission1', name: 'ミッションクリア！', desc: 'その日のデイリーミッションを3つ全部クリアする', coins: 100, test: d => (d.st.missionDays || 0) >= 1 },
  { id: 'mission10', name: '毎日の達人', desc: 'デイリーミッションを全部クリアした日が10日', coins: 400, test: d => (d.st.missionDays || 0) >= 10 },
  { id: 'speed150', name: 'スピードスター', desc: 'スピードチャレンジで150点以上とる', coins: 150, test: d => d.speed.top >= 150 },
  { id: 'speed300', name: '光速の勇者', desc: 'スピードチャレンジで300点以上とる', coins: 400, test: d => d.speed.top >= 300 },
  { id: 'special10', name: '必殺の使い手', desc: '必殺技を10回つかう', coins: 150, test: d => (d.st.specials || 0) >= 10 },
  { id: 'chest10', name: 'たからさがし', desc: '宝箱を10こ開ける', coins: 150, test: d => (d.st.chests || 0) >= 10 },
  { id: 'chest50', name: 'トレジャーハンター', desc: '宝箱を50こ開ける', coins: 400, test: d => (d.st.chests || 0) >= 50 },
);
