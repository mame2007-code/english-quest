'use strict';
// ===== 称号（条件をみたすと自動でもらえる。コインのごほうびつき） =====
// id は一度決めたら変えない。新しい称号は下に足す。
const ACHIEVEMENTS = [
  { id: 'win1', name: 'はじめの一歩', desc: 'はじめてバトルに勝つ', coins: 50, test: d => d.st.wins >= 1 },
  { id: 'win30', name: 'たたかいになれた勇者', desc: 'バトルに30回勝つ', coins: 150, test: d => d.st.wins >= 30 },
  { id: 'win100', name: '百戦錬磨', desc: 'バトルに100回勝つ', coins: 300, test: d => d.st.wins >= 100 },
  { id: 'ok100', name: 'ことばの見習い', desc: '問題に合計100問正解する', coins: 100, test: d => d.st.ok >= 100 },
  { id: 'ok300', name: 'ことばの使い手', desc: '問題に合計300問正解する', coins: 200, test: d => d.st.ok >= 300 },
  { id: 'ok1000', name: 'ことばの達人', desc: '問題に合計1000問正解する', coins: 500, test: d => d.st.ok >= 1000 },
  { id: 'combo5', name: 'れんぞく正解！', desc: 'バトルで5問連続で正解する', coins: 100, test: d => d.st.maxCombo >= 5 },
  { id: 'combo10', name: 'とまらない勇者', desc: 'バトルで10問連続で正解する', coins: 200, test: d => d.st.maxCombo >= 10 },
  { id: 'combo20', name: 'パーフェクトマスター', desc: 'バトルで20問連続で正解する', coins: 400, test: d => d.st.maxCombo >= 20 },
  { id: 'ch1', name: '草原の勇者', desc: '第1章（助動詞）をクリアする', coins: 150, test: d => Game.chapterCleared(d, CHAPTERS[0]) },
  { id: 'ch2', name: '密林の勇者', desc: '第2章（不定詞）をクリアする', coins: 150, test: d => Game.chapterCleared(d, CHAPTERS[1]) },
  { id: 'ch3', name: '迷宮の勇者', desc: '第3章（不定詞・動名詞）をクリアする', coins: 150, test: d => Game.chapterCleared(d, CHAPTERS[2]) },
  { id: 'ch4', name: '雪山の勇者', desc: '第4章（1年生の復習）をクリアする', coins: 150, test: d => Game.chapterCleared(d, CHAPTERS[3]) },
  { id: 'ch5', name: '砂漠の勇者', desc: '第5章（2年1学期の復習）をクリアする', coins: 150, test: d => Game.chapterCleared(d, CHAPTERS[4]) },
  { id: 'ch6', name: '火山の勇者', desc: '第6章（比較）をクリアする', coins: 150, test: d => Game.chapterCleared(d, CHAPTERS[5]) },
  { id: 'ch7', name: 'ことばの勇者', desc: '第7章（受け身）をクリアして、魔王を倒す', coins: 500, test: d => Game.chapterCleared(d, CHAPTERS[6]) },
  { id: 'ex1', name: '星の神殿の守り手', desc: 'エクストラ「星の神殿」をクリアする', coins: 300, test: d => (d.extra.ex1 || 0) >= EXTRAS[0].stages.length },
  { id: 'ex2', name: '時をこえる者', desc: 'エクストラ「時の塔・基礎編」をクリアする', coins: 300, test: d => (d.extra.ex2 || 0) >= EXTRAS[1].stages.length },
  { id: 'ex3', name: '真のことばの勇者', desc: 'エクストラ「時の塔・応用編」をクリアする', coins: 500, test: d => (d.extra.ex3 || 0) >= EXTRAS[2].stages.length },
  { id: 'boss0', name: 'ノーミスボス討伐', desc: 'ボスを1問もまちがえずに倒す', coins: 200, test: d => d.st.perfectBoss >= 1 },
  { id: 'fix10', name: 'にがてこくふく', desc: 'まちがえた問題に10問正解しなおす', coins: 100, test: d => d.st.fixed >= 10 },
  { id: 'fix50', name: 'あきらめない心', desc: 'まちがえた問題に50問正解しなおす', coins: 300, test: d => d.st.fixed >= 50 },
  { id: 'daily3', name: '三日坊主じゃない', desc: '単語神経衰弱を3日クリアする', coins: 100, test: d => d.daily.count >= 3 },
  { id: 'daily7', name: '毎日コツコツ', desc: '単語神経衰弱を7日クリアする', coins: 200, test: d => d.daily.count >= 7 },
  { id: 'daily14', name: '単語マスター', desc: '単語神経衰弱を14日クリアする', coins: 400, test: d => d.daily.count >= 14 },
  { id: 'chars10', name: 'なかまが集まった', desc: 'キャラクターを10人集める', coins: 100, test: d => Object.keys(d.chars).length >= 10 },
  { id: 'chars30', name: 'にぎやかなパーティー', desc: 'キャラクターを30人集める', coins: 200, test: d => Object.keys(d.chars).length >= 30 },
  { id: 'chars60', name: 'キャラクター博士', desc: 'キャラクターを60人集める', coins: 400, test: d => Object.keys(d.chars).length >= 60 },
  { id: 'lv10', name: 'Lv.10 到達', desc: 'レベル10になる', coins: 100, test: d => d.lv >= 10 },
  { id: 'lv20', name: 'Lv.20 到達', desc: 'レベル20になる', coins: 200, test: d => d.lv >= 20 },
  { id: 'lv30', name: 'Lv.30 到達', desc: 'レベル30になる', coins: 300, test: d => d.lv >= 30 },
  { id: 'time60', name: 'がんばり屋', desc: '合計60分遊ぶ（勉強する）', coins: 100, test: d => d.st.time >= 3600 },
  { id: 'time300', name: '冬休みの努力家', desc: '合計5時間遊ぶ（勉強する）', coins: 300, test: d => d.st.time >= 18000 },
];

// どうぶつの仲間（2026-12 追加）
const isBeast = c => c.look && c.look.body === 'beast';
ACHIEVEMENTS.push(
  { id: 'beast3', name: 'どうぶつ好き', desc: 'どうぶつの仲間を3人集める', coins: 150, test: d => CHARACTERS.filter(c => isBeast(c) && d.chars[c.id]).length >= 3 },
  { id: 'beastAll', name: 'どうぶつ王国の友だち', desc: 'どうぶつの仲間を全員集める', coins: 500, test: d => CHARACTERS.filter(isBeast).every(c => d.chars[c.id]) },
);
