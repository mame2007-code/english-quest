// ビルド：src/ の CSS と JS を1つの HTML にまとめて dist/index.html を作る
// 使い方：node tools/build.js
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

function readAll(dir, ext) {
  return fs.readdirSync(dir)
    .filter(f => f.endsWith(ext))
    .sort()
    .map(f => ({ name: f, text: fs.readFileSync(path.join(dir, f), 'utf8') }));
}

const template = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
const css = readAll(path.join(SRC, 'css'), '.css').map(f => `/* ${f.name} */\n${f.text}`).join('\n');
const js = readAll(path.join(SRC, 'js'), '.js')
  .map(f => `// ===== ${f.name} =====\n${f.text}`)
  .join('\n')
  .replace(/<\/script/gi, '<\\/script');

const html = template
  .replace('/*@CSS*/', () => css)
  .replace('/*@JS*/', () => js);

fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'index.html'), html, 'utf8');
// Google Apps Script に貼り付ける用（中身は同じ）
fs.writeFileSync(path.join(ROOT, 'gas', 'index.html'), html, 'utf8');
console.log(`OK: dist/index.html (${(html.length / 1024).toFixed(0)} KB)`);
