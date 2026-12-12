'use strict';
// 動作確認用：先生のスクリプト（B の受け取り口）のまねをするサーバー
// 使い方：node tools/mock_sheet_server.js  →  ゲームを …/dist/index.html?s=http://localhost:8777/exec で開く
// 本物と同じように、POST のあと別のアドレスへ飛ばしてから答えを返す
const http = require('http');
const { ctx, sheets } = require('./gas_mock').load();
ctx.setup();
const PORT = +process.argv[2] || 8777;
const waiting = {};
let n = 0;
http.createServer((req, res) => {
  const cors = { 'Access-Control-Allow-Origin': '*' };
  if (req.method === 'POST' && req.url.startsWith('/exec')) {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => {
      const out = ctx.doPost({ postData: { contents: body } });
      const id = ++n; waiting[id] = out.text;
      const r = JSON.parse(out.text);
      console.log('POST', (JSON.parse(body).fn || '?'), JSON.stringify(r).slice(0, 120));
      res.writeHead(302, Object.assign({ Location: `/echo?id=${id}` }, cors)); res.end();
    });
    return;
  }
  if (req.method === 'GET' && req.url.startsWith('/echo')) {
    const id = new URL(req.url, 'http://x').searchParams.get('id');
    res.writeHead(200, Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors));
    res.end(waiting[id] || '{}'); delete waiting[id];
    return;
  }
  if (req.url.startsWith('/sheets')) {   // 確認用：シートの中身
    res.writeHead(200, Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors));
    const view = {};
    for (const k in sheets) view[k] = sheets[k].rows.map(r => (r || []).map(v => (typeof v === 'string' && v.length > 60 ? v.slice(0, 60) + '…' : v)));
    res.end(JSON.stringify(view));
    return;
  }
  res.writeHead(404, cors); res.end();
}).listen(PORT, () => console.log('mock sheet server http://localhost:' + PORT + '/exec'));
