'use strict';
// ===== やりこみ要素：ステージの★・★のごほうび・無限の塔 =====

// ★の数（ステージごと）：クリア＝★1、まちがい2問以下＝★2、ノーミス＝★3
// ★の合計でもらえるごほうび（上から順に。足すときは下に）
const STAR_REWARDS = [
  { need: 10, coins: 300 },
  { need: 20, ticket: 1 },
  { need: 35, coins: 600 },
  { need: 50, ticket: 2 },
  { need: 70, items: { potion: 3, hint: 3 } },
  { need: 90, ticket: 3 },
  { need: 110, coins: 1500 },
  { need: 130, ticket: 3 },
  { need: 150, coins: 2000 },
  { need: 170, ticket: 5 },
  { need: 198, sticket: 1 },
];

// 無限の塔：階をのぼるほど敵が強くなる。HP は次の階へ持ちこし。5階ごとにボス。
const TOWER = {
  unlock: 'ch1',                 // この章をクリアすると挑戦できる
  bossEvery: 5,
  biomes: ['grass', 'jungle', 'cave', 'snow', 'desert', 'volcano', 'sky', 'star', 'time'],
  healOnBoss: 0.3,               // ボスを倒すと最大HPの30%回復
};

// 称号（11_data_ach.js のつづき）
ACHIEVEMENTS.push(
  { id: 'star30', name: '★あつめ', desc: 'ステージの★を合計30こ集める', coins: 150, test: d => Game.totalStars(d) >= 30 },
  { id: 'star100', name: '★コレクター', desc: 'ステージの★を合計100こ集める', coins: 400, test: d => Game.totalStars(d) >= 100 },
  { id: 'starall', name: 'パーフェクトスター', desc: 'ステージの★をすべて集める', coins: 1000, test: d => Game.totalStars(d) >= Game.maxStars() },
  { id: 'chap3', name: '完ぺきな草原', desc: '第1章のステージをすべて★3にする', coins: 200, test: d => Game.chapterStars(d, CHAPTERS[0]) >= CHAPTERS[0].stages.length * 3 },
  { id: 'tower5', name: '塔の挑戦者', desc: '無限の塔で5階まで行く', coins: 100, test: d => d.tower.best >= 5 },
  { id: 'tower15', name: '塔のぼりの名人', desc: '無限の塔で15階まで行く', coins: 300, test: d => d.tower.best >= 15 },
  { id: 'tower30', name: '天までとどけ', desc: '無限の塔で30階まで行く', coins: 600, test: d => d.tower.best >= 30 },
  { id: 'tower50', name: '無限の勇者', desc: '無限の塔で50階まで行く', coins: 1000, test: d => d.tower.best >= 50 },
  { id: 'review5', name: 'ふくしゅう名人', desc: 'ふくしゅうの間で5回ふくしゅうする', coins: 150, test: d => (d.st.reviews || 0) >= 5 },
  { id: 'rate80', name: '正確な勇者', desc: '200問以上答えて、正答率80%以上', coins: 300, test: d => d.st.ans >= 200 && d.st.ok / d.st.ans >= 0.8 },
  { id: 'gacha30', name: 'ガチャ好き', desc: 'ガチャを合計30回まわす', coins: 100, test: d => d.gacha.pulls >= 30 },
);
