/**
 * English Quest  先生用スクリプト（Google Apps Script）
 *
 * このスクリプトは、スプレッドシートの「拡張機能 → Apps Script」に貼りつけて使います。
 * くわしい手順は README.md（または「先生用_準備の手順.md」）を見てください。
 *
 * 使い方は2とおり
 *   B（おすすめ）… ゲームは GitHub の公開ページ。このスクリプトは記録の受け取り口（doPost）だけ。
 *                  貼りつけるのはこの Code.gs だけでよい。
 *   A           … index（ゲーム本体の HTML）もここに貼り、このスクリプトのURLでゲームを開く（doGet）。
 *
 * シート
 *   ・生徒一覧            … 生徒ごとの成績（正答率・プレイ時間・進み具合）。並べかえ・フィルタは自由に使ってOK。
 *   ・組ごとのまとめ      … 組ごとの平均（自動で計算）
 *   ・セーブデータ        … ゲームの記録そのもの。さわらないでください（消すとその生徒は最初からになります）。
 */

const SHEET_LIST = '生徒一覧';
const SHEET_SUM = '組ごとのまとめ';
const SHEET_SAVE = 'セーブデータ';
const CHUNK = 40000;            // 1つのセルに入れる文字数（セルの上限は5万文字）
const MARK = '~';               // データの先頭につける印（数式とまちがえられないように）
const MAX_BAD = 10;             // あいことばを続けてまちがえられる回数（これをこえると30分お休み）
const BAD_SEC = 30 * 60;
const MAX_JSON = 400000;        // 1人の記録の大きさの上限（文字数）
const SUM_CLASSES = 8;           // 「組ごとのまとめ」に出す組の数（ゲームの CONFIG.CLASS_COUNT と同じ）

const LIST_HEAD = ['キー', '組', '番号', '名前', 'ニックネーム', 'あいことば', 'レベル',
  'メインの進み', 'メイン進捗率(%)', 'エクストラの進み', 'エクストラ進捗率(%)',
  '解答数', '正答数', '正答率(%)',
  '第1章 助動詞', '第2章 不定詞', '第3章 不定詞・動名詞', '第4章 1年復習', '第5章 2年1学期復習', '第6章 比較', '第7章 受け身',
  'エクストラ正答率(%)', '単語神経衰弱(日)', 'プレイ時間(分)', 'キャラ数', '最終プレイ'];
const SAVE_HEAD = ['キー', 'あいことば', '最終更新', '保存回数', '名前', 'データ（さわらない）'];

// ---------- 生徒がゲームを開いたとき ----------
function doGet() {
  try {
    return HtmlService.createHtmlOutputFromFile('index')
      .setTitle('English Quest')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (e) {
    // B の使い方（index を貼っていない）のとき
    return ContentService.createTextOutput('English Quest の記録の受け取り口です。ゲームは先生が配ったリンクから開いてください。');
  }
}

// ---------- B：公開ページのゲームから記録が届いたとき ----------
function doPost(e) {
  let out;
  try {
    const req = JSON.parse(e.postData.contents);
    const fns = { eqFind: eqFind, eqLoad: eqLoad, eqSave: eqSave };
    const f = Object.prototype.hasOwnProperty.call(fns, req.fn) ? fns[req.fn] : null;
    out = f ? { result: f.apply(null, req.args || []) } : { error: 'fn' };
  } catch (err) {
    out = { error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- 最初に1回だけ実行する ----------
function setup() {
  sheet_(SHEET_LIST, LIST_HEAD);
  sheet_(SHEET_SAVE, SAVE_HEAD);
  makeSummarySheet_();
  SpreadsheetApp.getActiveSpreadsheet().toast('English Quest の準備ができました！', 'English Quest', 5);
}

// スプレッドシートを開いたときのメニュー
function onOpen() {
  SpreadsheetApp.getUi().createMenu('English Quest')
    .addItem('シートを準備する（最初に1回）', 'setup')
    .addItem('組ごとのまとめを作り直す', 'rebuildSummary')
    .addToUi();
}

// ---------- ゲームから呼ばれる ----------
function eqFind(key) {
  if (!okKey_(key)) return { exists: false };
  const sh = sheet_(SHEET_SAVE, SAVE_HEAD);
  const r = findRow_(sh, key);
  if (r < 0) return { exists: false };
  // 名前は最初の1文字だけ返す（だれでも名前を調べられないように）
  return { exists: true, name: maskName_(sh.getRange(r, 5).getValue()) };
}

function eqLoad(key, pin) {
  if (!okKey_(key)) return { ok: false, exists: false };
  if (isLocked_(key)) return { ok: false, exists: true, reason: 'locked' };
  const sh = sheet_(SHEET_SAVE, SAVE_HEAD);
  const r = findRow_(sh, key);
  if (r < 0) return { ok: false, exists: false };
  const lastCol = Math.max(sh.getLastColumn(), 6);
  const row = sh.getRange(r, 1, 1, lastCol).getValues()[0];
  if (!samePin_(row[1], pin)) { addBad_(key); return { ok: false, exists: true, reason: 'pin' }; }
  clearBad_(key);
  let data = '';
  for (let c = 5; c < row.length; c++) {
    const v = String(row[c] || '');
    if (!v) break;
    data += v.charAt(0) === MARK ? v.slice(1) : v;
  }
  return { ok: true, exists: true, data: data };
}

function eqSave(key, pin, json, sum) {
  if (!okKey_(key) || !/^\d{4}$/.test(String(pin)) || typeof json !== 'string' || json.length > MAX_JSON) return { ok: false, reason: 'bad' };
  if (sum && String(sum.key) !== String(key)) return { ok: false, reason: 'bad' };
  if (isLocked_(key)) return { ok: false, reason: 'locked' };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_(SHEET_SAVE, SAVE_HEAD);
    let r = findRow_(sh, key);
    let count = 0;
    if (r > 0) {
      const stored = sh.getRange(r, 2).getValue();
      if (String(stored) !== '' && !samePin_(stored, pin)) { addBad_(key); return { ok: false, reason: 'pin' }; }
      // 古い端末の記録で、ほかの端末の新しい記録を上書きしないようにする
      const storedRev = revOf_(sh.getRange(r, 6).getValue());
      const newRev = sum && sum.rev != null ? Number(sum.rev) : revOf_(json);
      if (storedRev > newRev) return { ok: false, reason: 'old', rev: storedRev };
      count = Number(sh.getRange(r, 4).getValue()) || 0;
    } else {
      r = sh.getLastRow() + 1;
    }
    const chunks = [];
    for (let i = 0; i < json.length; i += CHUNK) chunks.push(MARK + json.slice(i, i + CHUNK));
    const row = [key, String(pin), new Date(), count + 1, sum && sum.name ? sum.name : ''].concat(chunks);
    // 「1-2」などが日付に変わらないように、キーとあいことばは文字として入れる
    sh.getRange(r, 1, 1, 2).setNumberFormat('@');
    sh.getRange(r, 1, 1, row.length).setValues([row]);
    const lastCol = sh.getLastColumn();
    if (lastCol > row.length) sh.getRange(r, row.length + 1, 1, lastCol - row.length).clearContent();
    if (sum) writeList_(sum);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// ---------- 生徒一覧に書く ----------
function writeList_(s) {
  const sh = sheet_(SHEET_LIST, LIST_HEAD);
  const rates = s.chRates || [];
  const row = [s.key, s.cls, s.num, s.name, s.nick, String(s.pin), s.lv,
    s.mainProg, s.mainPct, s.extraProg, s.extraPct,
    s.ans, s.ok, s.rate];
  for (let i = 0; i < 7; i++) row.push(rates[i] === undefined ? '' : rates[i]);
  row.push(s.exRate, s.daily, s.playMin, s.chars, new Date());
  let r = findRow_(sh, s.key);
  const isNew = r < 0;
  if (isNew) r = sh.getLastRow() + 1;
  sh.getRange(r, 1).setNumberFormat('@');
  sh.getRange(r, 6).setNumberFormat('@');
  sh.getRange(r, 1, 1, row.length).setValues([row]);
  sh.getRange(r, row.length).setNumberFormat('yyyy/mm/dd hh:mm');
  if (isNew && sh.getLastRow() > 2) {
    sh.getRange(2, 1, sh.getLastRow() - 1, LIST_HEAD.length).sort([{ column: 2, ascending: true }, { column: 3, ascending: true }]);
  }
}

// ---------- 組ごとのまとめ ----------
function makeSummarySheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_SUM);
  if (!sh) sh = ss.insertSheet(SHEET_SUM);
  sh.clear();
  sh.getRange(1, 1).setValue('組ごとの平均（「生徒一覧」から自動で計算されます。まだ記録のない組は空らん）');
  // 生徒一覧の列：B 組 / G レベル / I メイン進捗率 / N 正答率 / O〜U 第1〜7章 / V エクストラ / X プレイ時間
  // （QUERY は、だれもまだ解いていない章の列があるとエラーになるので、1マスずつ AVERAGEIF で計算する）
  const L = "'" + SHEET_LIST + "'!";
  const cols = [['平均レベル', 'G'], ['メイン進捗率(%)', 'I'], ['正答率(%)', 'N'],
    ['第1章', 'O'], ['第2章', 'P'], ['第3章', 'Q'], ['第4章', 'R'], ['第5章', 'S'], ['第6章', 'T'], ['第7章', 'U'],
    ['エクストラ(%)', 'V'], ['プレイ時間(分)', 'X']];
  const head = ['組', '人数'].concat(cols.map(c => c[0]));
  const rows = [head];
  for (let k = 1; k <= SUM_CLASSES; k++) {
    const r = rows.length + 3;   // このシートでの行番号（1行目が説明、2行目が空き、3行目が表の見出し、4行目から1組）
    const row = [k, '=COUNTIF(' + L + 'B:B,A' + r + ')'];
    cols.forEach(c => row.push('=IFERROR(AVERAGEIF(' + L + 'B:B,A' + r + ',' + L + c[1] + ':' + c[1] + '),"")'));
    rows.push(row);
  }
  const all = ['全体', '=COUNT(' + L + 'B2:B)'];
  cols.forEach(c => all.push('=IFERROR(AVERAGE(' + L + c[1] + '2:' + c[1] + '),"")'));
  rows.push(all);
  sh.getRange(3, 1, rows.length, head.length).setValues(rows);
  sh.getRange(3, 1, 1, head.length).setFontWeight('bold').setBackground('#ffe9c4');
  sh.getRange(3 + rows.length - 1, 1, 1, head.length).setFontWeight('bold');
  sh.getRange(4, 3, rows.length - 1, head.length - 2).setNumberFormat('0.0');
}

// メニューと「▷実行」から呼べる名前（_ がついた関数は実行の一覧に出ないため）
function rebuildSummary() {
  makeSummarySheet_();
  SpreadsheetApp.getActiveSpreadsheet().toast('組ごとのまとめを作り直しました', 'English Quest', 5);
}

// ---------- 小さな道具 ----------
function sheet_(name, head) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#ffe9c4');
    sh.setFrozenRows(1);
  }
  return sh;
}

function findRow_(sh, key) {
  const last = sh.getLastRow();
  if (last < 2) return -1;
  const keys = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < keys.length; i++) if (String(keys[i][0]) === String(key)) return i + 2;
  return -1;
}

// 保存されたデータ（JSON）の rev（保存した回数の番号）を取り出す
function revOf_(text) {
  const m = String(text || '').match(/"rev":(\d+)/);
  return m ? Number(m[1]) : 0;
}

// 「組-番号」の形か（1-1 〜 99-99）
function okKey_(key) {
  return /^\d{1,2}-\d{1,2}$/.test(String(key));
}

function maskName_(name) {
  const s = String(name || '');
  return s ? s.charAt(0) + '＊＊' : '';
}

// あいことばを何度もまちがえたら、しばらくその記録を読めなくする（当てずっぽうを防ぐ）
function isLocked_(key) {
  return Number(CacheService.getScriptCache().get('bad:' + key) || 0) >= MAX_BAD;
}
function addBad_(key) {
  const c = CacheService.getScriptCache();
  c.put('bad:' + key, String(Number(c.get('bad:' + key) || 0) + 1), BAD_SEC);
}
function clearBad_(key) {
  CacheService.getScriptCache().remove('bad:' + key);
}

function samePin_(a, b) {
  const norm = v => String(v).trim().padStart(4, '0');
  return norm(a) === norm(b);
}
