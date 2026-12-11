'use strict';
// ===== 先生が変えてよい設定 =====
const CONFIG = {
  TITLE: 'English Quest',
  SUBTITLE: '〜ことばの勇者と七つの大地〜',
  VERSION: '1.0.0',
  SAVE_KEY: 'englishQuest_save_v1', // この端末に保存するときの名前（変えると端末の記録が読めなくなる）
  GRADE: 2,                          // 学年（表示用）
  CLASS_COUNT: 8,                    // 組の数
  NUMBER_MAX: 45,                    // 出席番号の最大
  GACHA_COST: 300,                   // ガチャ1回のコイン（1章でおよそ6回分かせげる）
  GACHA5_COST: 1500,                 // 5回まとめて（SR以上1つ確定）
  POINT_TO_COIN: 40,                 // 能力ポイント1 → コイン
  POINTS_PER_LEVEL: 3,               // レベルアップでもらえる能力ポイント
  REPLAY_RATE: 0.5,                  // クリア済みの敵をもう一度倒したときの報酬の割合
  DAILY_PAIRS: 6,                    // 単語神経衰弱のペアの数
  DAILY_COINS: 150,
  DAILY_EXP: 30,
  RESET_STATS_COST: 200,             // 能力ポイントの振りなおし
  AUTO_SYNC_SEC: 90,                 // 先生のシートへ自動で送る間隔（秒）
  IDLE_SEC: 120,                     // この秒数さわらないとプレイ時間を数えない
  EXTRA_UNLOCK_CHAPTER: 'ch3',       // この章をクリアするとエクストラが開く
};
