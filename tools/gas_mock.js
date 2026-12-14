'use strict';
// 先生用スクリプト（gas/Code.gs）を、スプレッドシートのまねをする仮の部品で動かす（check_gas.js と mock_sheet_server.js が使う）
const fs = require('fs'), vm = require('vm');

function load() {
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
        setValue(v) { return api.setValues([[v]]); },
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
  HtmlService: { createHtmlOutputFromFile() { throw new Error('no index'); } },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
  CacheService: { getScriptCache: () => cache },
  console, Date, String, Number, Math, JSON, Object,
};
const cacheData = {};
const cache = { get: k => (k in cacheData ? cacheData[k] : null), put: (k, v) => { cacheData[k] = String(v); }, remove: k => { delete cacheData[k]; } };
vm.createContext(ctx); vm.runInContext(code, ctx);
return { ctx, sheets, cacheData };
}
module.exports = { load };
