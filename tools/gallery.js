// キャラクターの見た目の一覧ページを作る（先生の確認用。生徒には配らない）
// 使い方：node tools/gallery.js → preview/gallery.html
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const JS = path.join(ROOT, 'src', 'js');
const pick = ['00_config.js', '01_util.js', '03_art_chars.js', '04_art_monsters.js', '05_art_scenes.js', '06_art_pets.js', '07_pixel.js', '10_data_game.js'];
const js = pick.map(f => fs.readFileSync(path.join(JS, f), 'utf8')).join('\n;\n').replace(/<\/script/gi, '<\\/script');
const css = fs.readFileSync(path.join(ROOT, 'src', 'css', 'style.css'), 'utf8');

const html = `<!DOCTYPE html>
<html lang="ja"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>キャラクター一覧</title>
<link href="https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@400;700;800&display=swap" rel="stylesheet">
<style>${css}
html, body { overflow: auto; height: auto; background: #1b1838; color: #fff; }
.wrap { max-width: 1200px; margin: 0 auto; padding: 20px 16px 60px; }
h1 { text-align: center; margin: 6px 0 4px; }
.lead { text-align: center; opacity: .85; margin: 0 0 18px; font-size: 14px; }
h2 { margin: 28px 0 12px; display: flex; align-items: center; gap: 10px; }
.gal { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; }
.gal .card { cursor: default; color: var(--ink); }
.gal .card .art { height: 210px; }
.gal .meta { font-size: 12px; color: var(--ink2); text-align: left; margin-top: 4px; line-height: 1.5; }
.secret { background: rgba(255,230,128,.15); border: 2px dashed #ffe680; border-radius: 14px; padding: 8px 12px; font-size: 13px; }
</style></head><body><div class="wrap">
<h1>English Quest キャラクター一覧</h1>
<p class="lead">図鑑に出るキャラクターとおともの見た目です（先生の確認用）。</p>
<div id="out"></div>
</div>
<script>
${js}
;(function(){
  const out = document.getElementById('out');
  const groups = [['R', 'R（レア）'], ['SR', 'SR（スーパーレア）'], ['SSR', 'SSR（ダブルスーパーレア）']];
  let h = '';
  for (const [r, label] of groups) {
    const list = CHARACTERS.filter(c => c.rarity === r);
    h += '<h2><span class="rar ' + r + '">' + r + '</span>' + label + '　' + list.length + '人</h2><div class="gal">';
    for (const c of list) {
      h += '<div class="card r-' + r + '"><span class="no">No.' + String(c.no).padStart(3, '0') + '</span>' + (c.starter ? '<span class="eq">最初に選べる</span>' : '') +
        '<div class="art">' + Art.char(c.look) + '</div><span class="rar ' + r + '">' + r + '</span><div class="nm">' + c.name + '</div>' +
        '<div class="meta">' + c.desc + '<br><b>とくせい：</b>' + bonusText(c.bonus) + '</div></div>';
    }
    h += '</div>';
  }
  h += '<h2><span class="rar SP">おとも</span>まぼろしのおとも（SSR 5% の中にまぎれている・約0.5%）　' + PETS.length + '体</h2>';
  h += '<p class="secret">生徒には秘密のキャラクターです。ガチャの画面・確率・一覧には出てきません。手に入れると「装備」と「図鑑」に「おとも」のタブが出て、バトルでいっしょに戦います。</p><div class="gal">';
  for (const p of PETS) {
    const sk = (p.skills || [p.skill]).map(s => PET_SKILL[s].name + '（' + PET_SKILL[s].text(0) + '）').join('<br>');
    h += '<div class="card r-SP"><span class="no">おともNo.' + String(p.no).padStart(2, '0') + '</span><div class="art">' + Art.pet(p.look) + '</div><div class="nm">' + p.name + '</div>' +
      '<div class="meta">' + p.desc + '<br><b>わざ：</b><br>' + sk + '</div></div>';
  }
  h += '</div>';
  out.innerHTML = h;
  function bonusText(b) {
    if (!b) return 'なし';
    const t = [];
    if (b.atkP) t.push('攻撃力+' + b.atkP + '%'); if (b.hpP) t.push('HP+' + b.hpP + '%'); if (b.spd) t.push('素早さ+' + b.spd);
    if (b.crit) t.push('会心率+' + b.crit + '%'); if (b.exp) t.push('経験値+' + b.exp + '%'); if (b.coin) t.push('コイン+' + b.coin + '%'); if (b.resist) t.push('状態異常に強い');
    return t.join('、') || 'なし';
  }
})();
</script></body></html>`;

fs.mkdirSync(path.join(ROOT, 'preview'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'preview', 'gallery.html'), html, 'utf8');
// 確認用のサーバー（dist を表示している）でも見られるようにする： node tools/gallery.js --dist
if (process.argv.includes('--dist')) fs.writeFileSync(path.join(ROOT, 'dist', 'gallery.html'), html, 'utf8');
console.log('OK: preview/gallery.html');
