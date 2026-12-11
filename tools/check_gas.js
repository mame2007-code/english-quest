'use strict';
// 先生用スクリプト（gas/Code.gs）を、スプレッドシートのまねをする仮の部品で動かすテスト
// 使い方：node tools/check_gas.js
const fs = require('fs'), vm = require('vm');
const code = fs.readFileSync(require('path').join(__dirname, '..', 'gas', 'Code.gs'), 'utf8');

function makeSheet(name) {
  const rows = []; const fmt = {};
  const sh = {
    name, rows,
    getLastRow() { let n = 0; rows.forEach((r, i) => { if (r && r.some(v => v !== '' && v != null)) n = i + 1; }); return n; },
    getLastColumn() { return Math.max(0, ...rows.map(r => (r ? r.length : 0))); },
    getRange(r, c, nr = 1, nc = 1) {
      if (typeof r === 'string') return { setValue() { return this; }, setFontWeight() { return this; }, setFormula() {}, setNumberFormat() {} };
      const api = {
        getValues() { const out = []; for (let i = 0; i < nr; i++) { const row = []; for (let j = 0; j < nc; j++) row.push(((rows[r - 1 + i] || [])[c - 1 + j]) ?? ''); out.push(row); } return out; },
        getValue() { return api.getValues()[0][0]; },
        setValues(v) {
          for (let i = 0; i < nr; i++) { rows[r - 1 + i] = rows[r - 1 + i] || []; for (let j = 0; j < nc; j++) {
            let val = v[i][j];
            // 本物と同じように、文字の書式でないセルの「1-2」は日付に変わる
            if (typeof val === 'string' && /^\d{1,2}-\d{1,2}$/.test(val) && fmt[(r + i) + ':' + (c + j)] !== '@') val = new Date(2026, +val.split('-')[0] - 1, +val.split('-')[1]);
            rows[r - 1 + i][c - 1 + j] = val; } }
          return api;
        },
        setNumberFormat(f) { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) fmt[(r + i) + ':' + (c + j)] = f; return api; },
        clearContent() { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (rows[r - 1 + i]) rows[r - 1 + i][c - 1 + j] = ''; },
        setFontWeight() { return api; }, setBackground() { return api; },
        sort(spec) { const part = rows.slice(r - 1, r - 1 + nr); part.sort((a, b) => (a[1] - b[1]) || (a[2] - b[2])); part.forEach((p, i) => { rows[r - 1 + i] = p; }); },
      };
      return api;
    },
    setFrozenRows() {}, clear() {},
  };
  return sh;
}
const sheets = {};
const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = makeSheet(n)), toast() {} };
const ctx = {
  SpreadsheetApp: { getActiveSpreadsheet: () => ss, getUi: () => ({}) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  HtmlService: {}, console, Date, String, Number, Math, JSON,
};
vm.createContext(ctx); vm.runInContext(code, ctx);
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK  ' : 'NG  ') + m); if (!c) fails++; };

ctx.setup();
const mk = (rev, extra = '') => JSON.stringify({ v: 1, rev, profile: { name: 'テスト' }, pad: extra });
const sum = (rev, key = '1-2') => ({ key, rev, cls: +key.split('-')[0], num: +key.split('-')[1], name: 'テスト', nick: 'て', pin: '0123', lv: 3, chRates: [1, 2, 3, '', '', '', ''] });
let r = ctx.eqSave('1-2', '0123', mk(5), sum(5));
ok(r.ok, '初めての保存');
r = ctx.eqSave('1-2', '0123', mk(6), sum(6));
ok(r.ok && sheets['セーブデータ'].getLastRow() === 2, '2回目の保存が同じ行に入る（行がふえない）');
ok(sheets['生徒一覧'].getLastRow() === 2, '生徒一覧も1行のまま');
ok(ctx.eqFind('1-2').exists, 'eqFind で見つかる');
r = ctx.eqLoad('1-2', '0123');
ok(r.ok && JSON.parse(r.data).rev === 6, 'eqLoad で読みこめる');
ok(ctx.eqLoad('1-2', '9999').reason === 'pin', 'あいことばちがいは読めない');
ok(ctx.eqSave('1-2', '9999', mk(7), sum(7)).reason === 'pin', 'あいことばちがいは保存できない');
r = ctx.eqSave('1-2', '0123', mk(3), sum(3));
ok(!r.ok && r.reason === 'old', '古い記録（rev 3 < 6）は上書きしない');
ok(JSON.parse(ctx.eqLoad('1-2', '0123').data).rev === 6, '上書きされていない');
// 長いデータ（セルを分ける）
const big = mk(10, 'x'.repeat(95000));
ok(ctx.eqSave('1-2', '0123', big, sum(10)).ok, '長いデータを保存');
ok(ctx.eqLoad('1-2', '0123').data === big, '長いデータをそのまま読める');
const small = mk(11);
ctx.eqSave('1-2', '0123', small, sum(11));
ok(ctx.eqLoad('1-2', '0123').data === small, '短くなったとき、前の残りが混ざらない');
// ほかの生徒
ctx.eqSave('2-10', '1111', mk(1), sum(1, '2-10'));
ctx.eqSave('1-1', '2222', mk(1), sum(1, '1-1'));
ok(sheets['セーブデータ'].getLastRow() === 4, '3人で3行');
ok(ctx.eqLoad('2-10', '1111').ok && ctx.eqLoad('1-1', '2222').ok && ctx.eqLoad('1-2', '0123').ok, '並べかえたあとも全員読める');
ok(String(sheets['生徒一覧'].rows[1][0]) === '1-1', '生徒一覧が組・番号順');
ok(ctx.eqSave('1-2', '0123', small.replace('"rev":11', '"rev":11'), sum(11)).ok, '同じ rev はOK');
ok(ctx.eqFind('5-5').exists === false, 'ない記録');
console.log(fails ? `失敗 ${fails}` : 'すべてOK');
