'use strict';
// 先生用スクリプト（gas/Code.gs）を、スプレッドシートのまねをする仮の部品で動かすテスト
// 使い方：node tools/check_gas.js
const { ctx, sheets, cacheData } = require('./gas_mock').load();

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
// ---------- B：公開ページから届く（doPost） ----------
const post = (fn, ...args) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ fn, args }) } }).text);
r = post('eqFind', '1-2');
ok(r.result && r.result.exists && r.result.name === 'テ＊＊', 'doPost の eqFind：名前は1文字目だけ');
r = post('eqLoad', '1-2', '0123');
ok(r.result && r.result.ok && JSON.parse(r.result.data).rev === 11, 'doPost の eqLoad で読める');
r = post('eqSave', '3-7', '0305', mk(1), sum(1, '3-7'));
ok(r.result && r.result.ok, 'doPost の eqSave で保存できる');
ok(post('nothing').error === 'fn', 'ない関数は呼べない');
ok(post('eqSave', '1-2', '0123', mk(12), sum(12, '9-9')).result.reason === 'bad', 'キーとまとめの組・番号がちがうと保存しない');
ok(post('eqSave', 'abc', '0123', mk(1), null).result.reason === 'bad', '「組-番号」の形でないキーは保存しない');
ok(post('eqSave', '4-4', '12', mk(1), null).result.reason === 'bad', '4けたでないあいことばは保存しない');
ok(ctx.doGet().text.indexOf('受け取り口') >= 0, 'index がないとき doGet は案内の文を出す');
// あいことばの当てずっぽうを防ぐ
for (let i = 0; i < 10; i++) ctx.eqLoad('2-10', String(1000 + i));
ok(ctx.eqLoad('2-10', '1111').reason === 'locked', '10回まちがえると、正しいあいことばでも30分読めない');
ok(ctx.eqLoad('1-1', '2222').ok, 'ほかの生徒は読める');
delete cacheData['bad:2-10'];
ok(ctx.eqLoad('2-10', '1111').ok, '時間がたつと読める');
ctx.eqLoad('2-10', '9999'); ctx.eqLoad('2-10', '1111');
ok(!cacheData['bad:2-10'], '正しく読めたら、まちがえた回数はリセット');
// ---------- 組ごとのまとめ ----------
const sumRows = sheets['組ごとのまとめ'].rows;
ok(sumRows[2] && sumRows[2][0] === '組' && sumRows[2][1] === '人数', 'まとめの見出しが3行目');
ok(sumRows[3][0] === 1 && /COUNTIF\('生徒一覧'!B:B,A4\)/.test(sumRows[3][1]), '1組の人数の式が4行目を見ている');
ok(/AVERAGEIF\('生徒一覧'!B:B,A4,'生徒一覧'!N:N\)/.test(sumRows[3][4]), '1組の正答率の式');
ok(sumRows[10][0] === 8 && /A11\)/.test(sumRows[10][1]), '8組が11行目');
ok(sumRows[11][0] === '全体', '最後に全体の行');
ok(!sumRows.flat().some(v => /QUERY/.test(String(v))), 'QUERY は使っていない');
console.log(fails ? `失敗 ${fails}` : 'すべてOK');
