'use strict';
// ===== 画面の切りかえ・ダイアログ・お知らせ =====
const Screens = {};

const UI = {
  root: null,
  cur: null,
  curName: '',

  init() {
    this.root = document.getElementById('app');
    // ミッションを達成したらお知らせ
    Game.onMission = list => list.forEach((m, i) => setTimeout(() => {
      UI.toast(`🎯 ミッション達成！<br><small>${U.esc(Game.missionText(m))}（ミッション画面で受け取ろう）</small>`, 2600);
      Sound.coin();
    }, 300 + i * 900));
    // ボタンを押したら小さな音
    document.addEventListener('pointerdown', e => {
      Sound.unlock();
      if (e.target.closest('.btn, .menu-btn, .tab, .card, .choice, .tile, .stage-node, .ch-card')) Sound.click();
    });
  },

  go(name, params) {
    if (this.cur && this.cur.leave) { try { this.cur.leave(); } catch (e) { console.error(e); } }
    Voice.stop();
    const scr = Screens[name];
    if (!scr) throw new Error('no screen: ' + name);
    this.cur = scr;
    this.curName = name;
    this.root.innerHTML = '';
    const el = document.createElement('div');
    el.className = 'screen screen-' + name;
    this.root.appendChild(el);
    scr.el = el;
    Music.play(this.musicFor(name, params || {}));
    scr.render(el, params || {});
  },

  // 画面ごとの曲
  musicFor(name, p) {
    if (name === 'battle') {
      if (p.mode === 'review') return 'map';
      if (p.mode === 'tower') return p.floor % TOWER.bossEvery === 0 ? 'boss' : 'battle';
      const g = p.mode === 'main' ? Game.chapter(p.gid) : Game.extra(p.gid);
      const st = g && g.stages[p.index];
      if (st && st.boss) return 'boss';
      return p.mode === 'extra' ? 'star' : 'battle';
    }
    if (name === 'speed') return p.play ? 'battle' : 'map';
    if (['chapters', 'stages', 'daily', 'review', 'missions'].includes(name)) return p.mode === 'extra' ? 'star' : 'map';
    if (name === 'extras' || name === 'tower') return 'star';
    return 'home';
  },

  // 新しくもらった称号をお知らせ
  showAch(list) {
    (list || []).forEach((a, i) => setTimeout(() => {
      UI.toast(`🏅 称号「<b>${a.name}</b>」を手に入れた！<br><small>${a.desc}　+${a.coins}コイン</small>`, 3400);
      Sound.coin();
    }, 600 + i * 1200));
    if (list && list.length) setTimeout(() => UI.refreshCoins(), 700);
  },
  checkAch() {
    if (!Save.data) return;
    const got = Game.checkAch(Save.data);
    if (got.length) { Save.write(); this.showAch(got); }
  },

  // data-act="xxx" のついた要素を押したとき handlers.xxx(要素, イベント) を呼ぶ
  bind(el, handlers) {
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-act]');
      if (!t || !el.contains(t) || t.disabled) return;
      const f = handlers[t.dataset.act];
      if (f) f(t, e);
    });
  },

  modal(html, opt = {}) {
    const root = document.getElementById('modal-root');
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal ${opt.cls || ''}">${html}</div>`;
    root.appendChild(bg);
    const m = bg.firstChild;
    const api = {
      el: m,
      close() { bg.remove(); if (opt.onClose) opt.onClose(); },
    };
    if (opt.handlers) UI.bind(m, Object.assign({ close: () => api.close() }, opt.handlers));
    else UI.bind(m, { close: () => api.close() });
    if (opt.dismiss !== false) bg.addEventListener('click', e => { if (e.target === bg) api.close(); });
    return api;
  },

  alert(msg, title) {
    return new Promise(res => {
      this.modal(`${title ? `<h3>${title}</h3>` : ''}<p>${msg}</p><div class="mbtns"><button class="btn primary" data-act="close">OK</button></div>`, { onClose: res });
    });
  },

  confirm(msg, opt = {}) {
    return new Promise(res => {
      let ans = false;
      const m = this.modal(`${opt.title ? `<h3>${opt.title}</h3>` : ''}<p>${msg}</p>
        <div class="mbtns"><button class="btn" data-act="no">${opt.no || 'やめる'}</button><button class="btn ${opt.danger ? 'gray' : 'primary'}" data-act="yes">${opt.yes || 'はい'}</button></div>`,
      { onClose: () => res(ans), handlers: { yes: () => { ans = true; m.close(); }, no: () => m.close() } });
    });
  },

  toast(msg, ms) {
    const root = document.getElementById('toast-root');
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = msg;
    root.appendChild(t);
    setTimeout(() => t.remove(), ms || 2600);
  },

  // 上のバー（レベル・コインなど）
  topbar(opt = {}) {
    const d = Save.data;
    const c = Game.char(d.profile.avatar);
    const need = Game.expNeed(d.lv);
    return `<div class="topbar">
      ${opt.back ? `<button class="btn small" data-act="back">◀ もどる</button>` : ''}
      <div class="lvbox"><div class="mini">${Art.char(c.look, { still: true })}</div>
        <div><div class="nm">${U.esc(d.profile.nick || d.profile.name)}${this.titleTag(d)}</div>
        <div class="lv">Lv.${d.lv}　<span style="opacity:.8">あと${need - d.exp}EXP</span></div>
        <div class="bar"><i style="width:${Math.floor(d.exp / need * 100)}%"></i></div></div></div>
      <div style="flex:1"></div>
      <span class="chip"><span class="coin"></span><span class="coins-num">${U.num(d.coins)}</span></span>
      <span class="chip sync" id="sync-badge"></span>
    </div>`;
  },

  syncBadge() {
    const el = document.getElementById('sync-badge');
    if (!el) return;
    const map = { local: ['local', '📱 この端末に保存'], ok: ['ok', '☁ 保存ずみ'], saving: ['saving', '☁ 保存中…'], error: ['error', '⚠ 未送信'] };
    const st = Sync.mode === 'local' ? 'local' : (Sync.dirty && Sync.status === 'ok' ? 'saving' : Sync.status);
    const [cls, txt] = map[st] || map.local;
    el.className = 'chip sync ' + cls;
    el.textContent = txt;
  },

  // 名前の横に出す称号
  titleTag(d) {
    const a = d.profile.title && d.ach[d.profile.title] && ACHIEVEMENTS.find(x => x.id === d.profile.title);
    return a ? ` <span class="ttl-tag">🏅${U.esc(a.name)}</span>` : '';
  },

  titleBar(title, opt = {}) {
    return `<div class="title-bar"><button class="btn small" data-act="${opt.backAct || 'back'}">◀ もどる</button><h2>${title}</h2>
      ${opt.right || `<span class="chip"><span class="coin"></span><span class="coins-num">${U.num(Save.data.coins)}</span></span>`}</div>`;
  },

  refreshCoins() {
    U.$$('.coins-num').forEach(e => { e.textContent = U.num(Save.data.coins); });
  },

  bg(biome) {
    return `<div class="bg">${Art.scene(biome)}</div>`;
  },

  // ストーリーの文章を1つずつ表示（タップで次へ）
  story(lines, opt = {}) {
    return new Promise(res => {
      const wrap = document.createElement('div');
      wrap.className = 'story';
      let i = 0;
      const draw = () => {
        wrap.innerHTML = `${opt.title ? `<div class="story-title">${opt.title}</div>` : ''}
          <div class="story-box">${U.fmt(lines[i])}<span class="next">▼ タップで次へ（${i + 1}/${lines.length}）</span></div>`;
      };
      draw();
      wrap.addEventListener('click', () => {
        i++;
        if (i >= lines.length) { wrap.remove(); res(); } else { Sound.flip(); draw(); }
      });
      (opt.parent || document.body).appendChild(wrap);
    });
  },
};
