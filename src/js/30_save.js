'use strict';
// ===== セーブ（この端末 ＋ 先生のスプレッドシート） =====
// データの形が変わっても古いセーブが使えるよう、足りない項目は defaults() でうめる。
const SAVE_VERSION = 1;

const Save = {
  data: null,

  defaults() {
    return {
      v: SAVE_VERSION, rev: 0, created: 0, updated: 0,
      profile: { cls: 1, num: 1, name: '', nick: '', pin: '', avatar: 'c001', title: '' },   // title＝名前の横に出す称号
      lv: 1, exp: 0, pts: 0, alloc: { hp: 0, atk: 0, spd: 0 }, coins: 300,
      chars: {},                       // { c001: 1 }  持っている数
      equips: {},                      // { w01: { n:1, plus:0 } }
      equip: { weapon: 'w01', armor: 'a01' },
      pets: {},                        // おとも { p01: { n:1, plus:0 } }
      pet: '',                         // 連れているおとも
      items: { herb: 3, antidote: 1, hint: 2 },
      main: {},                        // { ch1: 3 }  その章で倒した敵の数（順番に進む）
      extra: {},                       // { ex1: 2 }
      seen: {},                        // 出会ったモンスター
      daily: { last: '', count: 0 },
      st: { ans: 0, ok: 0, time: 0, ch: {}, q: {}, wins: 0, loses: 0, dAns: 0, dOk: 0, maxCombo: 0, fixed: 0, perfectBoss: 0, reviews: 0, specials: 0, chests: 0, missionDays: 0 },
      miss: {},                        // まちがえた問題 { qid: まちがえた回数 }（正解すると消える）
      ach: {},                         // 称号 { id: 手に入れた日 }
      stars: {},                       // ステージの★ { 'ch1-0': 3 }
      starRw: {},                      // 受け取った★のごほうび { 10: true }
      tickets: { char: 0, ssr: 0 },    // ガチャチケット（ssr＝キャラSSR確定）
      tower: { best: 0, runs: 0, floors: 0 },   // 無限の塔（いちばん上の階・挑戦回数・のぼった階の合計）
      login: { last: '', days: 0 },    // ログインボーナス（最後にもらった日・もらった日数）
      mission: { day: '', list: [], bonus: false },   // 今日のデイリーミッション
      speed: { best: {}, plays: 0, top: 0 },          // スピードチャレンジ（範囲ごとの最高点・回数・全体の最高点）
      xt: {},                          // エクストラ：問題ごとのタイム { qid: { b:ベスト, l:前回, n:回数 } }
      xs: {},                          // エクストラ：ステージのクリアタイム { 'ex1-0': 秒 }
      sp: 0,                           // 必殺技ゲージ（バトルをまたいで持ちこす）
      opt: { sound: true, music: true, voice: false },   // voice＝答えのあとに英文を自動で読み上げる
      gacha: { pulls: 0 },
      flags: { prologue: false },
    };
  },

  migrate(d) {
    U.fillDefaults(d, this.defaults());
    // ふくしゅう機能より前のセーブ：今までにまちがえたことのある問題をリストに入れる
    if (!d.flags.missInit) {
      for (const [qid, s] of Object.entries(d.st.q || {})) if (s[1] < s[0] && !qid.includes('#')) d.miss[qid] = s[0] - s[1];
      d.flags.missInit = true;
    }
    // ★より前のセーブ：クリアずみのステージは★1にする
    if (!d.flags.starInit) {
      for (const ch of CHAPTERS) for (let i = 0; i < Math.min(d.main[ch.id] || 0, ch.stages.length); i++) d.stars[`${ch.id}-${i}`] = d.stars[`${ch.id}-${i}`] || 1;
      for (const ex of EXTRAS) for (let i = 0; i < Math.min(d.extra[ex.id] || 0, ex.stages.length); i++) d.stars[`${ex.id}-${i}`] = d.stars[`${ex.id}-${i}`] || 1;
      d.flags.starInit = true;
    }
    // ここに今後のバージョンアップ用の変換を書く（例：if (d.v < 2) { ...; d.v = 2; }）
    d.v = SAVE_VERSION;
    return d;
  },

  key(d) {
    const p = (d || this.data).profile;
    return `${p.cls}-${p.num}`;
  },

  newGame(profile, starter) {
    const d = this.defaults();
    d.created = Date.now();
    d.profile = Object.assign(d.profile, profile, { avatar: starter });
    d.chars[starter] = 1;
    d.equips = { w01: { n: 1, plus: 0 }, a01: { n: 1, plus: 0 } };
    this.data = d;
    this.write();
    return d;
  },

  readLocal() {
    try {
      const raw = localStorage.getItem(CONFIG.SAVE_KEY);
      if (!raw) return null;
      return this.migrate(JSON.parse(raw));
    } catch (e) {
      console.warn('local save read failed', e);
      return null;
    }
  },

  load() {
    this.data = this.readLocal();
    return this.data;
  },

  use(d) {
    this.data = this.migrate(d);
    this.writeLocalOnly();
    Sound.setEnabled(this.data.opt.sound);
    Music.setEnabled(this.data.opt.music);
  },

  writeLocalOnly() {
    try { localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* 容量不足など */ }
  },

  // 大事な変化のあとに呼ぶ（先生のシートにも送る）
  write(syncNow) {
    if (!this.data) return;
    this.data.rev++;
    this.data.updated = Date.now();
    this.writeLocalOnly();
    Sync.dirty = true;
    if (syncNow) Sync.push();
  },

  clearLocal() {
    try { localStorage.removeItem(CONFIG.SAVE_KEY); } catch (e) { /* */ }
    this.data = null;
  },
};

// ===== 先生への記録のまとめ =====
const Summary = {
  rate(a) { return a && a[0] ? Math.round(a[1] / a[0] * 1000) / 10 : ''; },
  make(d) {
    const p = d.profile;
    let mainCleared = 0, mainTotal = 0, cur = '';
    for (const ch of CHAPTERS) {
      const n = Math.min(d.main[ch.id] || 0, ch.stages.length);
      mainCleared += n; mainTotal += ch.stages.length;
      if (!cur && n < ch.stages.length) cur = `第${ch.no}章 ${n}/${ch.stages.length}`;
    }
    if (!cur) cur = 'すべてクリア';
    let exCleared = 0, exTotal = 0;
    const exParts = [];
    for (const ex of EXTRAS) {
      const n = Math.min(d.extra[ex.id] || 0, ex.stages.length);
      exCleared += n; exTotal += ex.stages.length;
      exParts.push(`${ex.name} ${n}/${ex.stages.length}`);
    }
    const exStat = [0, 0];
    for (const ex of EXTRAS) { const a = d.st.ch[ex.id]; if (a) { exStat[0] += a[0]; exStat[1] += a[1]; } }
    const s = {
      key: Save.key(d), rev: d.rev || 0, cls: p.cls, num: p.num, name: p.name, nick: p.nick, pin: p.pin,
      lv: d.lv,
      mainProg: cur,
      mainPct: Math.round(mainCleared / mainTotal * 1000) / 10,
      extraProg: exParts.join(' / '),
      extraPct: Math.round(exCleared / exTotal * 1000) / 10,
      ans: d.st.ans, ok: d.st.ok,
      rate: d.st.ans ? Math.round(d.st.ok / d.st.ans * 1000) / 10 : '',
      chRates: CHAPTERS.map(ch => this.rate(d.st.ch[ch.id])),
      exRate: this.rate(exStat),
      daily: d.daily.count,
      playMin: Math.floor((d.st.time || 0) / 60),
      chars: Object.keys(d.chars).length,
      updated: new Date(d.updated || Date.now()).toISOString(),
    };
    return s;
  },
};

// ===== 先生のスプレッドシート（Google Apps Script）との通信 =====
const Sync = {
  mode: 'local',     // 'gas' = 先生のスプレッドシートにつながっている
  status: 'local',   // local / saving / ok / error
  dirty: false,
  lastOk: 0,
  busy: false,

  url: '',           // B：先生のスクリプトの URL（公開ページから送るとき）
  stopped: false,    // あいことばがちがうと言われたら、この画面では送るのをやめる（他人の記録をロックしないように）
  leaving: false,

  init() {
    if (window.google && google.script && google.script.run) {
      this.mode = 'gas';                 // A：先生のスクリプトの中でゲームが開かれている
    } else {
      this.url = this.sheetUrl();
      this.mode = this.url ? 'gas' : 'local';   // B：公開ページから先生のシートへ送る
    }
    this.status = this.mode === 'gas' ? 'ok' : 'local';
    if (this.mode === 'gas') {
      // みんなが同時に送らないように、送る時刻を少しずつずらす
      const sec = CONFIG.AUTO_SYNC_SEC * (0.8 + Math.random() * 0.4);
      setInterval(() => { if (this.dirty) this.push(); }, sec * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.dirty) { this.leaving = true; this.push().finally(() => { this.leaving = false; }); }
      });
    }
  },

  // 先生のスクリプトの URL。先生が配るリンク（…/english-quest/?s=AKfy…）の s を覚えておく
  sheetUrl() {
    const KEY = CONFIG.SAVE_KEY + '_sheet';
    let url = '';
    try {
      const q = new URLSearchParams(location.search);
      const s = (q.get('s') || '').trim();
      if (/^[A-Za-z0-9_-]{20,120}$/.test(s)) url = `https://script.google.com/macros/s/${s}/exec`;
      else if (/^https:\/\/script\.google\.com\/[^\s"'<>]+\/exec$/.test(s)) url = s;
      else if (/^http:\/\/(localhost|127\.0\.0\.1):\d+\/[^\s"'<>]*$/.test(s)) url = s;   // 動作確認用
      if (url) {
        localStorage.setItem(KEY, url);
        // アドレス欄からは消しておく（画面を写したときに URL が広まらないように）
        q.delete('s');
        history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
      } else {
        url = localStorage.getItem(KEY) || '';
      }
    } catch (e) { /* */ }
    return url;
  },

  call(fn, ...args) {
    if (this.mode !== 'gas') return Promise.reject(new Error('local'));
    if (this.url) return this.post(fn, args);
    return new Promise((resolve, reject) => {
      google.script.run.withSuccessHandler(resolve).withFailureHandler(reject)[fn](...args);
    });
  },

  // B：公開ページから先生のスクリプトへ送る
  async post(fn, args) {
    const body = JSON.stringify({ fn, args });
    const ctrl = window.AbortController ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 30000) : 0;
    try {
      const res = await fetch(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // こうすると、よけいな確認の通信がいらない
        body,
        redirect: 'follow',
        keepalive: this.leaving && body.length < 60000,               // 画面を閉じるときも送りきる
        signal: ctrl ? ctrl.signal : undefined,
      });
      const j = await res.json();
      if (j.error) throw new Error(j.error);
      return j.result;
    } finally {
      if (timer) clearTimeout(timer);
    }
  },

  async push() {
    if (this.mode !== 'gas' || !Save.data || this.busy || this.stopped) return false;
    this.busy = true;
    this.status = 'saving';
    UI.syncBadge && UI.syncBadge();
    const d = Save.data;
    this.dirty = false;
    try {
      const r = await this.call('eqSave', Save.key(d), d.profile.pin, JSON.stringify(d), Summary.make(d));
      if (r && r.ok) {
        this.status = 'ok';
        this.lastOk = Date.now();
      } else {
        this.status = 'error';
        this.dirty = true;
        if (r && r.reason === 'pin') { this.stopped = true; UI.toast('先生のシートの記録と「あいことば（誕生日）」がちがいます。先生に相談してください。', 6000); }
        if (r && r.reason === 'locked') this.stopped = true;
        if (r && r.reason === 'old') { this.busy = false; await this.loadNewer(); return this.status === 'ok'; }
      }
    } catch (e) {
      this.status = 'error';
      this.dirty = true;
    }
    this.busy = false;
    UI.syncBadge && UI.syncBadge();
    return this.status === 'ok';
  },

  // ほかの端末で進めた新しい記録がシートにあるとき（古いまま開いていた画面から上書きしないように）
  async loadNewer() {
    this.dirty = false;
    try {
      const r = await this.fetch(Save.key(), Save.data.profile.pin);
      if (!r || !r.ok || !r.data) throw new Error('load');
      Save.use(JSON.parse(r.data));
      this.status = 'ok';
      this.lastOk = Date.now();
      UI.syncBadge && UI.syncBadge();
      await UI.alert('ほかの端末で進めた、新しい記録を読みこみました。', '☁ 記録を読みこみました');
      UI.go('home');
    } catch (e) {
      this.status = 'error';
      UI.syncBadge && UI.syncBadge();
    }
  },

  // サーバーに同じ組・番号の記録があるか
  async find(key) {
    return this.call('eqFind', key);
  },

  async fetch(key, pin) {
    return this.call('eqLoad', key, pin);
  },
};

// ===== プレイ時間（さわっていない時間は数えない） =====
const PlayTime = {
  lastInput: Date.now(),
  init() {
    const mark = () => { this.lastInput = Date.now(); };
    ['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, mark, { passive: true }));
    setInterval(() => {
      if (!Save.data || document.hidden) return;
      if (Date.now() - this.lastInput > CONFIG.IDLE_SEC * 1000) return;
      Save.data.st.time = (Save.data.st.time || 0) + 5;
      if (Save.data.st.time % 30 === 0) { Save.writeLocalOnly(); Sync.dirty = true; }
    }, 5000);
  },
};
