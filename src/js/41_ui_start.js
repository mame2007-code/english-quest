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
          ? 'この端末から今の記録を外して、べつの人で始めます。<br>今の記録は先生のシートに保存されているので、あとで「組・番号・あいことば」を入れると続きから遊べます。'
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
      }
    } catch (e) { /* つながらないときはこの端末の記録で遊ぶ */ }
  },
};

Screens.register = {
  render(el) {
    const clsOpts = Array.from({ length: CONFIG.CLASS_COUNT }, (_, i) => `<option value="${i + 1}">${i + 1}組</option>`).join('');
    const numOpts = Array.from({ length: CONFIG.NUMBER_MAX }, (_, i) => `<option value="${i + 1}">${i + 1}番</option>`).join('');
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
          <div class="note">🔑 あいことば（数字4けた）は、「決定」を押すとゲームが自動で決めます。</div>
          <div class="actions"><button class="btn" data-act="back">もどる</button><button class="btn primary big" data-act="ok">決定</button></div>
        </div>
      </div></div>`;
    const v = id => U.$('#' + id, el).value.trim();
    UI.bind(el, {
      back: () => UI.go('title'),
      ok: async (btn) => {
        const profile = { cls: +v('f-cls'), num: +v('f-num'), name: v('f-name'), nick: v('f-nick'), pin: '' };
        if (!profile.name) return UI.alert('名前を入れてください。');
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
              const pin = await Screens.register.askPin();
              if (!pin) return;
              const r = await Sync.fetch(key, pin);
              if (r && r.ok && r.data) {
                Save.use(JSON.parse(r.data));
                UI.toast('記録を読みこみました！');
                UI.go('home');
              } else if (r && r.reason === 'pin') {
                UI.alert('あいことばがちがいます。わからないときは先生に聞いてください。');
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
        profile.pin = Screens.register.newPin();
        await Screens.register.showPin(profile);
        UI.go('starter', { profile });
      },
    });
  },

  // あいことばをランダムに決める（1234・1111・0987 のような当てやすい数字は使わない）
  newPin() {
    const weak = p => {
      const d = p.split('').map(Number);
      const step = d[1] - d[0];
      return (Math.abs(step) <= 1 && d.every((x, i) => i === 0 || x - d[i - 1] === step))  // 1111・1234・4321
        || (d[0] === d[2] && d[1] === d[3])                                                // 1212
        || /^(19|20)\d\d$/.test(p);                                                        // 2010 など年号
    };
    const rand = () => {
      const a = new Uint32Array(1);
      if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else a[0] = Math.floor(Math.random() * 1e9);
      return a[0];
    };
    let p;
    do { p = String(1000 + rand() % 9000); } while (weak(p));   // 1000〜9999（先頭が0だと書きまちがえやすいので使わない）
    return p;
  },

  showPin(profile) {
    return new Promise(res => {
      UI.modal(`<h3>🔑 あなたのあいことば</h3>
        <p style="text-align:center">${profile.cls}組 ${profile.num}番　${U.esc(profile.name)}</p>
        <div class="pin-big">${profile.pin}</div>
        <p>${Sync.mode === 'gas' ? 'ほかの端末で続きから遊ぶときに使います。' : 'あなたの記録を守る、大切な数字です。'}<b>メモしておこう。</b><br>
        <span class="note">わすれても、ホームの「アカウント」でいつでも見られます。ほかの人には教えないでね。</span></p>
        <div class="mbtns"><button class="btn primary big" data-act="close">メモした！</button></div>`,
      { dismiss: false, onClose: res });
    });
  },

  // ほかの端末の記録を読みこむときに、あいことばを入れてもらう
  askPin() {
    return new Promise(res => {
      let ans = null;
      const m = UI.modal(`<h3>🔑 あいことばを入れてください</h3>
        <div class="form"><input id="ask-pin" inputmode="numeric" maxlength="4" placeholder="数字4けた" autocomplete="off" style="text-align:center;font-size:28px;letter-spacing:8px"></div>
        <p class="note">わからないときは、前の端末の「アカウント」で見るか、先生に聞いてください。</p>
        <div class="mbtns"><button class="btn" data-act="no">やめる</button><button class="btn primary" data-act="yes">OK</button></div>`,
      { onClose: () => res(ans), handlers: {
        yes: () => {
          const v = U.$('#ask-pin', m.el).value.trim();
          if (!/^\d{4}$/.test(v)) { UI.toast('数字4けたで入れてください'); return; }
          ans = v; m.close();
        },
        no: () => m.close(),
      } });
      setTimeout(() => { const i = U.$('#ask-pin', m.el); if (i) i.focus(); }, 50);
    });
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
