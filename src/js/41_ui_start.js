'use strict';
// ===== タイトル・名前の登録・最初のキャラ選び =====

Screens.title = {
  render(el) {
    const d = Save.data;
    const starters = CHARACTERS.filter(c => c.starter);
    const biome = d ? Game.currentBiome(d) : 'grass';
    el.classList.add('title-screen');
    el.innerHTML = `${UI.bg(biome)}
      <div class="logo"><h1>${CONFIG.TITLE}</h1><div class="sub">${CONFIG.SUBTITLE}</div><div class="grade">中学${CONFIG.GRADE}年生 英語 冬休みの冒険</div></div>
      <div class="title-chars">${starters.map(c => Art.char(c.look)).join('')}</div>
      <div class="title-actions">
        ${d ? `<div class="who">${d.profile.cls}組 ${d.profile.num}番　${U.esc(d.profile.nick || d.profile.name)}（Lv.${d.lv}）</div>
          <button class="btn primary big" data-act="cont">▶ つづきから</button>
          <button class="btn small" data-act="other">べつの人で遊ぶ</button>`
        : `<button class="btn primary big" data-act="start">▶ はじめる</button>`}
      </div>
      <div class="version">ver ${CONFIG.VERSION}　${Sync.mode === 'gas' ? '☁ 先生のシートに記録します' : '📱 この端末に記録します'}</div>`;
    UI.bind(el, {
      start: () => UI.go('register'),
      cont: async () => {
        await Screens.title.syncFromServer();
        if (!Save.data.flags.prologue) { await Screens.register.prologue(); }
        UI.go('home');
      },
      other: async () => {
        const msg = Sync.mode === 'gas'
          ? 'この端末から今の記録を外して、べつの人で始めます。<br>今の記録は先生のシートに保存されているので、あとで「組・番号・誕生日」を入れると続きから遊べます。'
          : 'この端末の今の記録は<b>消えてしまいます</b>。本当にべつの人で始めますか？';
        if (!await UI.confirm(msg, { yes: 'べつの人で遊ぶ', danger: true })) return;
        if (Sync.mode === 'gas') {
          Sync.dirty = true;
          const ok = await Sync.push();
          if (!ok) { await UI.alert('先生のシートに保存できませんでした。インターネットにつながっているか確かめてください。'); return; }
        }
        Save.clearLocal();
        UI.go('register');
      },
    });
  },

  // ほかの端末で進めていたら、新しいほうの記録を使う
  async syncFromServer() {
    if (Sync.mode !== 'gas' || !Save.data) return;
    try {
      const r = await Sync.fetch(Save.key(), Save.data.profile.pin);
      if (r && r.ok && r.data) {
        const server = JSON.parse(r.data);
        if ((server.rev || 0) > (Save.data.rev || 0)) {
          Save.use(server);
          UI.toast('ほかの端末で進めた記録を読みこみました');
        } else if ((server.rev || 0) < (Save.data.rev || 0)) {
          Sync.dirty = true; Sync.push();
        }
      } else if (r && !r.exists) {
        Sync.dirty = true; Sync.push();
      } else if (r && (r.reason === 'pin' || r.reason === 'locked')) {
        Sync.stopped = true; Sync.status = 'error';
        UI.toast('先生のシートの記録と「あいことば（誕生日）」がちがいます。先生に相談してください。', 6000);
      }
    } catch (e) { /* つながらないときはこの端末の記録で遊ぶ */ }
  },
};

Screens.register = {
  render(el) {
    const clsOpts = Array.from({ length: CONFIG.CLASS_COUNT }, (_, i) => `<option value="${i + 1}">${i + 1}組</option>`).join('');
    const numOpts = Array.from({ length: CONFIG.NUMBER_MAX }, (_, i) => `<option value="${i + 1}">${i + 1}番</option>`).join('');
    const monOpts = '<option value="">--</option>' + Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${i + 1}月</option>`).join('');
    const dayOpts = '<option value="">--</option>' + Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}日</option>`).join('');
    el.innerHTML = `${UI.bg('grass')}
      <div class="center-wrap"><div class="panel">
        <h3>ぼうけんの記録をつくろう</h3>
        <div class="form">
          <div class="row">
            <label>組<select id="f-cls">${clsOpts}</select></label>
            <label>出席番号<select id="f-num">${numOpts}</select></label>
          </div>
          <label>名前（本名）<input id="f-name" maxlength="20" placeholder="例：山田 花子" autocomplete="off"><span class="note">先生が記録を確認するときに使います。ほかの人には表示されません。</span></label>
          <label>ニックネーム（ゲームの中で表示される名前・なくてもOK）<input id="f-nick" maxlength="10" placeholder="例：はなちゃん" autocomplete="off"></label>
          <div style="font-weight:800">🔑 あいことば ＝ あなたの誕生日</div>
          <div class="row" style="margin-top:-6px">
            <label><select id="f-mon" aria-label="誕生日の月">${monOpts}</select></label>
            <label><select id="f-day" aria-label="誕生日の日">${dayOpts}</select></label>
          </div>
          <div class="note">${Sync.mode === 'gas' ? 'ほかの端末で続きから遊ぶときに、組・番号といっしょに使います。' : 'あなたの記録を守るあいことばになります。'}</div>
          <div class="actions"><button class="btn" data-act="back">もどる</button><button class="btn primary big" data-act="ok">決定</button></div>
        </div>
      </div></div>`;
    const v = id => U.$('#' + id, el).value.trim();
    UI.bind(el, {
      back: () => UI.go('title'),
      ok: async (btn) => {
        Sync.stopped = false;
        const profile = { cls: +v('f-cls'), num: +v('f-num'), name: v('f-name'), nick: v('f-nick'), pin: '' };
        if (!profile.name) return UI.alert('名前を入れてください。');
        const pin = Screens.register.birthPin(v('f-mon'), v('f-day'));
        if (pin === null) return UI.alert('誕生日（月と日）をえらんでください。');
        if (pin === false) return UI.alert('その日付はありません。誕生日をもう一度えらんでください。');
        profile.pin = pin;
        if (!profile.nick) profile.nick = profile.name;
        const key = `${profile.cls}-${profile.num}`;
        if (Sync.mode === 'gas') {
          btn.disabled = true; btn.textContent = '確認中…';
          try {
            const f = await Sync.find(key);
            if (f && f.exists) {
              btn.disabled = false; btn.textContent = '決定';
              const yes = await UI.confirm(`${profile.cls}組 ${profile.num}番 の記録がすでにあります。<br>（記録の名前：${U.esc(f.name || '')}）<br><br>この記録の続きから遊びますか？`, { yes: '続きから遊ぶ' });
              if (!yes) return;
              const r = await Sync.fetch(key, profile.pin);
              if (r && r.ok && r.data) {
                Save.use(JSON.parse(r.data));
                UI.toast('記録を読みこみました！');
                UI.go('home');
              } else if (r && r.reason === 'pin') {
                UI.alert('誕生日（あいことば）がちがいます。組・番号・誕生日をもう一度確かめてください。わからないときは先生に聞いてください。');
              } else if (r && r.reason === 'locked') {
                UI.alert('あいことばを何度もまちがえたので、この記録はしばらく読みこめません。30分ほど待つか、先生に相談してください。');
              } else {
                UI.alert('記録を読みこめませんでした。もう一度ためしてください。');
              }
              return;
            }
          } catch (e) {
            await UI.alert('先生のシートにつながりませんでした。<br>この端末に記録して始めます（つながったら自動で送ります）。');
          }
          btn.disabled = false; btn.textContent = '決定';
        }
        UI.go('starter', { profile });
      },
    });
  },

  // 誕生日 → あいことば（3月5日 → "0305"）。えらんでいない → null、ない日付 → false
  birthPin(mon, day) {
    if (!mon || !day) return null;
    const m = +mon, d = +day;
    const last = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
    if (!last || d < 1 || d > last) return false;
    return String(m).padStart(2, '0') + String(d).padStart(2, '0');
  },

  // あいことばを見せるときの形（"0305" → "3月5日"。誕生日の形でない古い記録はそのまま）
  pinText(pin) {
    const s = String(pin || '');
    const m = /^(\d\d)(\d\d)$/.exec(s);
    if (m && Screens.register.birthPin(+m[1], +m[2])) return `${+m[1]}月${+m[2]}日`;
    return s;
  },

  async prologue() {
    await UI.story(PROLOGUE, { title: CONFIG.TITLE + '<small>プロローグ</small>' });
    Save.data.flags.prologue = true;
    Save.write();
  },
};

Screens.starter = {
  render(el, { profile }) {
    const starters = CHARACTERS.filter(c => c.starter);
    let sel = null;
    el.innerHTML = `${UI.bg('grass')}
      <div class="center-wrap"><div class="panel" style="width:min(820px,100%)">
        <h3>いっしょに冒険するキャラクターをえらぼう</h3>
        <div class="starter-list">${starters.map(c => `
          <div class="starter" data-act="sel" data-id="${c.id}">
            ${Art.char(c.look)}
            <div><span class="tag">${c.type}</span><div class="nm">${c.name}</div><div class="ds">${c.desc}</div>
            <div class="ds">とくせい：${Game.bonusText(c.bonus)}</div></div>
          </div>`).join('')}</div>
        <p class="note" style="text-align:center;font-size:13px;color:#5a5070">ほかのキャラクターも、ガチャで手に入れるとアバターにできるよ。</p>
        <div class="actions"><button class="btn" data-act="back">もどる</button><button class="btn primary big" data-act="ok" disabled>このキャラにする</button></div>
      </div></div>`;
    UI.bind(el, {
      sel: t => {
        sel = t.dataset.id;
        U.$$('.starter', el).forEach(s => s.classList.toggle('sel', s.dataset.id === sel));
        const b = U.$('[data-act=ok]', el); b.disabled = false; b.classList.remove('gray');
      },
      back: () => UI.go('register'),
      ok: async () => {
        if (!sel) return;
        Save.newGame(profile, sel);
        Sync.dirty = true; Sync.push();
        await Screens.register.prologue();
        UI.go('home', { first: true });
      },
    });
  },
};
