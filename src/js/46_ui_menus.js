'use strict';
// ===== 能力強化・装備・ショップ・図鑑・きろく・アカウント =====

function statRows(s, prev) {
  const diff = (k) => prev && prev[k] !== s[k] ? ` <span class="${s[k] > prev[k] ? 'up' : 'down'}">(${s[k] > prev[k] ? '+' : ''}${s[k] - prev[k]})</span>` : '';
  return `<div class="statbox">
    <div class="r"><span>❤️ HP</span><span>${s.maxHp}${diff('maxHp')}</span></div>
    <div class="r"><span>⚔️ 攻撃力</span><span>${s.atk}${diff('atk')}</span></div>
    <div class="r"><span>💨 素早さ</span><span>${s.spd}${diff('spd')}</span></div>
    <div class="r"><span>✨ 会心率</span><span>${8 + s.crit}%</span></div>
    ${s.exp ? `<div class="r"><span>📘 経験値ボーナス</span><span>+${s.exp}%</span></div>` : ''}
    ${s.coin ? `<div class="r"><span>🪙 コインボーナス</span><span>+${s.coin}%</span></div>` : ''}
    ${s.resist ? `<div class="r"><span>🛡 状態異常への強さ</span><span>${s.resist}%</span></div>` : ''}
  </div>`;
}

Screens.stats = {
  render(el) {
    const d = Save.data;
    const tmp = { hp: 0, atk: 0, spd: 0 };
    let exch = 0;
    const draw = () => {
      const used = tmp.hp + tmp.atk + tmp.spd;
      const left = d.pts - used;
      const before = Game.stats(d);
      const fake = JSON.parse(JSON.stringify(d));
      fake.alloc.hp += tmp.hp; fake.alloc.atk += tmp.atk; fake.alloc.spd += tmp.spd;
      const after = Game.stats(fake);
      const row = (k, nm, per, note) => `<div class="alloc-row"><div class="nm">${nm}<small>1ポイントで ${per}　${note}</small></div>
        <button class="btn small" data-act="minus" data-k="${k}" ${tmp[k] <= 0 ? 'disabled' : ''}>－</button>
        <div class="val">${d.alloc[k]}${tmp[k] ? ` <span class="up">+${tmp[k]}</span>` : ''}</div>
        <button class="btn small green" data-act="plus" data-k="${k}" ${left <= 0 ? 'disabled' : ''}>＋</button></div>`;
      U.$('#st-body', el).innerHTML = `
        <div class="two-col">
          <div>${statRows(after, used ? before : null)}
            <p style="font-size:13px;color:#fff;text-shadow:0 1px 2px #000">装備やキャラの「とくせい」もふくめた数値です。</p></div>
          <div class="panel">
            <div class="pts-big">のこりポイント <span>${left}</span></div>
            ${row('hp', '❤️ HP', 'HP +10', 'まちがえても負けにくくなる')}
            ${row('atk', '⚔️ 攻撃力', '攻撃 +2', '少ない問題数で倒せる')}
            ${row('spd', '💨 素早さ', '素早さ +1', '敵の連続攻撃をふせぐ・2回攻撃')}
            <div class="actions"><button class="btn" data-act="cancel" ${used ? '' : 'disabled'}>リセット</button><button class="btn primary big" data-act="apply" ${used ? '' : 'disabled'}>決定</button></div>
            <hr style="border:none;border-top:2px dashed var(--line);margin:16px 0">
            <div style="font-weight:800;margin-bottom:6px">🪙 ポイントをコインに交換（1ポイント → ${CONFIG.POINT_TO_COIN}コイン）</div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <button class="btn small" data-act="exm" ${exch <= 0 ? 'disabled' : ''}>－</button>
              <span style="font-weight:800;font-size:20px;min-width:40px;text-align:center">${exch}</span>
              <button class="btn small" data-act="exp" ${exch >= left ? 'disabled' : ''}>＋</button>
              <button class="btn gold" data-act="exchange" ${exch <= 0 ? 'disabled' : ''}>${exch * CONFIG.POINT_TO_COIN}コインに交換</button>
            </div>
            <hr style="border:none;border-top:2px dashed var(--line);margin:16px 0">
            <div style="font-size:14px">いまの割りふり：HP ${d.alloc.hp} / 攻撃 ${d.alloc.atk} / 素早さ ${d.alloc.spd}</div>
            <button class="btn small" style="margin-top:6px" data-act="reset">↺ 割りふりをやりなおす（${CONFIG.RESET_STATS_COST}コイン）</button>
          </div>
        </div>`;
    };
    el.innerHTML = `${UI.bg(Game.currentBiome(d))}${UI.titleBar('能力強化')}<div class="content" id="st-body" style="max-width:960px;margin:0 auto;width:100%"></div>`;
    draw();
    UI.bind(el, {
      back: () => UI.go('home'),
      plus: t => { const k = t.dataset.k; if (d.pts - tmp.hp - tmp.atk - tmp.spd > 0) { tmp[k]++; exch = Math.min(exch, d.pts - tmp.hp - tmp.atk - tmp.spd); draw(); } },
      minus: t => { const k = t.dataset.k; if (tmp[k] > 0) { tmp[k]--; draw(); } },
      cancel: () => { tmp.hp = tmp.atk = tmp.spd = 0; draw(); },
      apply: () => {
        const used = tmp.hp + tmp.atk + tmp.spd;
        if (!used) return;
        d.alloc.hp += tmp.hp; d.alloc.atk += tmp.atk; d.alloc.spd += tmp.spd; d.pts -= used;
        tmp.hp = tmp.atk = tmp.spd = 0;
        Save.write(true); Sound.levelup(); UI.toast('能力が上がった！'); draw();
      },
      exp: () => { if (exch < d.pts - tmp.hp - tmp.atk - tmp.spd) { exch++; draw(); } },
      exm: () => { if (exch > 0) { exch--; draw(); } },
      exchange: async () => {
        if (exch <= 0) return;
        if (!await UI.confirm(`能力ポイント ${exch} を ${exch * CONFIG.POINT_TO_COIN} コインに交換しますか？<br>（交換したポイントはもどりません）`, { yes: '交換する' })) return;
        d.pts -= exch; d.coins += exch * CONFIG.POINT_TO_COIN; exch = 0;
        Save.write(true); Sound.coin(); UI.refreshCoins(); draw();
      },
      reset: async () => {
        const total = d.alloc.hp + d.alloc.atk + d.alloc.spd;
        if (!total) return UI.toast('まだポイントを割りふっていません');
        if (d.coins < CONFIG.RESET_STATS_COST) return UI.toast('コインが足りません');
        if (!await UI.confirm(`${CONFIG.RESET_STATS_COST}コインを使って、割りふった ${total} ポイントをもどしますか？`, { yes: 'もどす' })) return;
        d.coins -= CONFIG.RESET_STATS_COST; d.pts += total; d.alloc = { hp: 0, atk: 0, spd: 0 };
        Save.write(true); UI.refreshCoins(); draw();
      },
    });
  },
};

Screens.equip = {
  slot: 'weapon',
  render(el) {
    const d = Save.data;
    const c = Game.char(d.profile.avatar);
    const hasPet = Object.keys(d.pets).length > 0;
    if (this.slot === 'pet' && !hasPet) this.slot = 'weapon';
    const isPet = this.slot === 'pet';
    const list = isPet ? PETS.filter(p => d.pets[p.id]) : EQUIPS.filter(e => e.slot === this.slot && d.equips[e.id]);
    const total = isPet ? PETS.length : EQUIPS.filter(e => e.slot === this.slot).length;
    const pet = Game.curPet(d);
    const cards = isPet
      ? (list.length ? list.map(p => {
        const own = d.pets[p.id], on = d.pet === p.id;
        return `<div class="card r-SP ${on ? 'sel' : ''}" data-act="takepet" data-id="${p.id}">
          ${on ? '<span class="eq">いっしょ</span>' : ''}
          <div class="art">${Art.pet(p.look)}</div><span class="rar SP">おとも</span>
          <div class="nm">${p.name}${own.plus ? ` <span style="color:#e67e22">+${own.plus}</span>` : ''}</div>
          <div class="ds">「${Game.petName(p)}」${Game.petText(p, own.plus)}</div></div>`;
      }).join('') : '')
      : list.map(e => {
        const own = d.equips[e.id];
        const on = d.equip[this.slot] === e.id;
        return `<div class="card r-${e.rarity} ${on ? 'sel' : ''}" data-act="wear" data-id="${e.id}">
          ${on ? '<span class="eq">装備中</span>' : ''}
          <div class="art">${Art.equip(e)}</div><span class="rar ${e.rarity}">${e.rarity}</span>
          <div class="nm">${e.name}${own.plus ? ` <span style="color:#e67e22">+${own.plus}</span>` : ''}</div>
          <div class="ds">${Game.equipText(e, own.plus)}</div></div>`;
      }).join('');
    el.innerHTML = `${UI.bg(Game.currentBiome(d))}${UI.titleBar('装備')}
      <div class="content" style="max-width:1000px;margin:0 auto;width:100%"><div class="two-col">
        <div class="panel">
          <div style="height:220px;display:flex;justify-content:center;position:relative">${Art.char(c.look)}
            ${pet ? `<div style="position:absolute;right:4%;bottom:20%;width:30%">${Art.pet(pet.def.look)}</div>` : ''}</div>
          ${statRows(Game.stats(d))}
          <div class="statbox" style="margin-top:8px">
            <div class="r"><span>武器</span><span>${this.label(d, d.equip.weapon)}</span></div>
            <div class="r"><span>防具</span><span>${this.label(d, d.equip.armor)}</span></div>
            <div class="r"><span>おとも</span><span>${pet ? `${pet.def.name}${pet.plus ? ' +' + pet.plus : ''}` : 'なし'}</span></div>
          </div>
        </div>
        <div>
          <div class="tabs"><span class="tab ${this.slot === 'weapon' ? 'on' : ''}" data-act="tab" data-s="weapon">⚔️ 武器</span><span class="tab ${this.slot === 'armor' ? 'on' : ''}" data-act="tab" data-s="armor">🛡 防具</span>${hasPet ? `<span class="tab ${isPet ? 'on' : ''}" data-act="tab" data-s="pet">🐾 おとも</span>` : ''}</div>
          <p style="text-align:center;color:#fff;text-shadow:0 1px 2px #000;margin:0 0 8px">${isPet ? `持っているおとも ${list.length} / ${total}　（タップでいっしょに戦う・もう一度タップで休ませる）` : `持っている装備 ${list.length} / ${total}　（タップで装備）`}</p>
          <div class="grid-list">${cards}</div>
          <div style="text-align:center;margin-top:12px"><button class="btn gold" data-act="gacha">🎁 ${isPet ? 'キャラクターガチャへ' : '武器・防具ガチャへ'}</button></div>
        </div>
      </div></div>`;
    UI.bind(el, {
      back: () => UI.go('home'),
      tab: t => { this.slot = t.dataset.s; UI.go('equip'); },
      wear: t => { d.equip[this.slot] = t.dataset.id; Save.write(); Sound.coin(); UI.go('equip'); },
      takepet: t => { d.pet = d.pet === t.dataset.id ? '' : t.dataset.id; Save.write(); Sound.flip(); UI.go('equip'); },
      gacha: () => UI.go('gacha', { tab: isPet ? 'char' : 'equip' }),
    });
  },
  label(d, id) {
    if (!id) return 'なし';
    const e = Game.equipDef(id);
    const p = d.equips[id] ? d.equips[id].plus : 0;
    return `${e.name}${p ? ' +' + p : ''}`;
  },
};

Screens.shop = {
  render(el) {
    const d = Save.data;
    el.innerHTML = `${UI.bg(Game.currentBiome(d))}${UI.titleBar('ショップ')}
      <div class="content" style="max-width:760px;margin:0 auto;width:100%">
        <div class="panel" style="margin-bottom:12px;text-align:center;font-weight:800">いらっしゃいませ！ バトル中に「🎒どうぐ」から使えるよ。</div>
        ${ITEMS.map(it => `<div class="shop-row">${Art.item(it.icon, it.color)}
          <div><div class="nm">${it.name}</div><div class="ds">${it.desc}</div><div class="have">持っている数：${d.items[it.id] || 0}</div></div>
          <div style="display:grid;gap:6px;justify-items:end"><span class="price"><span class="coin"></span>${it.price}</span>
            <div style="display:flex;gap:6px"><button class="btn small green" data-act="buy" data-id="${it.id}" data-n="1">1こ買う</button>
            <button class="btn small" data-act="buy" data-id="${it.id}" data-n="5">5こ</button></div></div></div>`).join('')}
      </div>`;
    UI.bind(el, {
      back: () => UI.go('home'),
      buy: t => {
        const it = Game.item(t.dataset.id), n = +t.dataset.n;
        const cost = it.price * n;
        if (d.coins < cost) return UI.toast('コインが足りません');
        if ((d.items[it.id] || 0) + n > 99) return UI.toast('これ以上持てません（99こまで）');
        d.coins -= cost; d.items[it.id] = (d.items[it.id] || 0) + n;
        Save.write(); Sound.coin(); UI.toast(`${it.name}を${n}こ買った！`);
        UI.go('shop');
      },
    });
  },
};

Screens.book = {
  tab: 'char',
  render(el) {
    const d = Save.data;
    if (this.tab === 'pet' && !Object.keys(d.pets).length) this.tab = 'char';
    let body = '', count = '';
    if (this.tab === 'char') {
      const own = CHARACTERS.filter(c => d.chars[c.id]).length;
      count = `${own} / ${CHARACTERS.length}`;
      body = CHARACTERS.map(c => {
        const has = d.chars[c.id];
        return `<div class="card r-${c.rarity} ${has ? '' : 'unknown'}" data-act="${has ? 'char' : 'none'}" data-id="${c.id}">
          <span class="no">No.${String(c.no).padStart(3, '0')}</span>${has && d.profile.avatar === c.id ? '<span class="eq">アバター</span>' : ''}
          <div class="art ${has ? '' : 'silhouette'}">${Art.char(c.look, { still: !has })}</div>
          <span class="rar ${c.rarity}">${c.rarity}</span><div class="nm">${has ? c.name : '？？？'}</div>
          ${has && has > 1 ? `<div class="cnt">×${has}</div>` : ''}</div>`;
      }).join('');
    } else if (this.tab === 'pet') {
      const own = PETS.filter(p => d.pets[p.id]).length;
      count = `${own} / ${PETS.length}`;
      body = PETS.map(p => {
        const has = d.pets[p.id];
        return `<div class="card ${has ? 'r-SP' : 'unknown'}" data-act="${has ? 'pet' : 'none'}" data-id="${p.id}">
          <span class="no">おともNo.${String(p.no).padStart(2, '0')}</span>${has && d.pet === p.id ? '<span class="eq">いっしょ</span>' : ''}
          <div class="art ${has ? '' : 'silhouette'}">${Art.pet(p.look)}</div>
          <span class="rar SP">✦ まぼろし</span><div class="nm">${has ? p.name : '？？？'}</div></div>`;
      }).join('');
    } else if (this.tab === 'mon') {
      const seen = MONSTERS.filter(m => d.seen[m.id]).length;
      count = `${seen} / ${MONSTERS.length}`;
      body = MONSTERS.map((m, i) => {
        const has = d.seen[m.id];
        return `<div class="card ${has ? '' : 'unknown'}" data-act="${has ? 'mon' : 'none'}" data-id="${m.id}">
          <span class="no">No.${String(i + 1).padStart(3, '0')}</span>${m.boss ? '<span class="eq">BOSS</span>' : ''}
          <div class="art ${has ? '' : 'silhouette'}">${Art.monster(m.look)}</div><div class="nm">${has ? m.name : '？？？'}</div></div>`;
      }).join('');
    } else {
      const own = EQUIPS.filter(e => d.equips[e.id]).length;
      count = `${own} / ${EQUIPS.length}`;
      body = EQUIPS.map((e, i) => {
        const has = d.equips[e.id];
        return `<div class="card ${has ? 'r-' + e.rarity : 'unknown'}" data-act="${has ? 'eqp' : 'none'}" data-id="${e.id}">
          <span class="no">No.${String(i + 1).padStart(3, '0')}</span>
          <div class="art ${has ? '' : 'silhouette'}">${Art.equip(e)}</div><span class="rar ${e.rarity}">${e.rarity}</span><div class="nm">${has ? e.name : '？？？'}</div></div>`;
      }).join('');
    }
    el.innerHTML = `${UI.bg('star')}${UI.titleBar('図鑑', { right: `<span class="chip">${count}</span>` })}
      <div class="content">
        <div class="tabs"><span class="tab ${this.tab === 'char' ? 'on' : ''}" data-act="tab" data-t="char">👤 キャラクター</span>
          ${Object.keys(d.pets).length ? `<span class="tab ${this.tab === 'pet' ? 'on' : ''}" data-act="tab" data-t="pet">🐾 おとも</span>` : ''}
          <span class="tab ${this.tab === 'mon' ? 'on' : ''}" data-act="tab" data-t="mon">👾 モンスター</span>
          <span class="tab ${this.tab === 'eq' ? 'on' : ''}" data-act="tab" data-t="eq">⚔️ 装備</span></div>
        ${this.tab === 'char' ? `<div class="comp">${['R', 'SR', 'SSR'].map(r => {
          const all = CHARACTERS.filter(c => c.rarity === r), got = all.filter(c => d.chars[c.id]).length;
          return `<div><span class="rar ${r}">${r}</span> ${got} / ${all.length}<div class="bar"><i style="width:${got / all.length * 100}%"></i></div></div>`;
        }).join('')}${(() => {
          const all = CHARACTERS.filter(isBeast), got = all.filter(c => d.chars[c.id]).length;
          return `<div>🐾 どうぶつ ${got} / ${all.length}<div class="bar"><i style="width:${got / all.length * 100}%"></i></div></div>`;
        })()}</div>` : ''}
        <div class="grid-list">${body}</div>
      </div>`;
    UI.bind(el, {
      back: () => UI.go('home'),
      tab: t => { this.tab = t.dataset.t; UI.go('book'); },
      none: () => UI.toast('まだ見つけていません'),
      char: t => this.charDetail(t.dataset.id),
      pet: t => {
        const p = Game.pet(t.dataset.id), own = d.pets[p.id];
        const m = UI.modal(`<h3>おともNo.${String(p.no).padStart(2, '0')} ${p.name}</h3>
          <div class="detail-art" style="height:200px">${Art.pet(p.look)}</div>
          <p style="text-align:center"><span class="rar SP">✦ まぼろしのおとも</span>${own.plus ? ` <b>+${own.plus}</b>` : ''}<br>${p.desc}<br>わざ「<b>${Game.petName(p)}</b>」：${Game.petText(p, own.plus)}</p>
          <div class="mbtns"><button class="btn" data-act="close">とじる</button>
          ${d.pet === p.id ? '<button class="btn gray" disabled>いっしょに戦っています</button>' : '<button class="btn primary" data-act="take">いっしょに戦う</button>'}</div>`, {
          handlers: { take: () => { d.pet = p.id; Save.write(true); m.close(); UI.toast(`${p.name}がなかまになった！`); UI.go('book'); } },
        });
      },
      mon: t => {
        const m = Game.mon(t.dataset.id);
        UI.modal(`<h3>${m.name}</h3><div class="detail-art">${Art.monster(m.look)}</div><p style="text-align:center">${m.desc}</p>
          ${m.status ? `<p style="text-align:center">こうげきで <b style="color:${STATUS[m.status].color}">${STATUS[m.status].name}</b> にしてくることがある</p>` : ''}
          <div class="mbtns"><button class="btn" data-act="close">とじる</button></div>`);
      },
      eqp: t => {
        const e = Game.equipDef(t.dataset.id);
        UI.modal(`<h3>${e.name}</h3><div style="height:140px;display:flex;justify-content:center">${Art.equip(e)}</div><p style="text-align:center"><span class="rar ${e.rarity}">${e.rarity}</span> ${e.slot === 'weapon' ? '武器' : '防具'}<br>${e.desc}<br><b>${Game.equipText(e, d.equips[e.id].plus)}</b></p>
          <div class="mbtns"><button class="btn" data-act="close">とじる</button></div>`);
      },
    });
  },
  charDetail(id) {
    const d = Save.data;
    const c = Game.char(id);
    const m = UI.modal(`<h3>No.${String(c.no).padStart(3, '0')} ${c.name}</h3>
      <div class="detail-art">${Art.char(c.look)}</div>
      <p style="text-align:center"><span class="rar ${c.rarity}">${c.rarity}</span><br>${c.desc}<br>とくせい：<b>${Game.bonusText(c.bonus)}</b></p>
      <div class="mbtns"><button class="btn" data-act="close">とじる</button>
      ${d.profile.avatar === c.id ? '<button class="btn gray" disabled>アバターにしています</button>' : '<button class="btn primary" data-act="set">アバターにする</button>'}</div>`, {
      handlers: { set: () => { d.profile.avatar = c.id; Save.write(true); m.close(); UI.toast(`${c.name}をアバターにした！`); UI.go(UI.curName); } },
    });
  },
};

// ===== きろく（成績・タイム） =====
Screens.records = {
  tab: 'score',
  render(el) {
    const d = Save.data;
    let body;
    if (this.tab === 'score') {
      const rows = CHAPTERS.map(ch => {
        const a = d.st.ch[ch.id] || [0, 0];
        return `<tr><td>第${ch.no}章 ${ch.name}<br><small>${ch.topic}</small></td><td class="n">${a[0]}問</td><td class="n">${U.pct(a[1], a[0])}</td><td class="n">${Math.min(d.main[ch.id] || 0, ch.stages.length)}/${ch.stages.length}<br><small>★${Game.chapterStars(d, ch)}</small></td></tr>`;
      }).concat(EXTRAS.map(ex => {
        const a = d.st.ch[ex.id] || [0, 0];
        return `<tr><td>EX ${ex.name}<br><small>${ex.sub}</small></td><td class="n">${a[0]}問</td><td class="n">${U.pct(a[1], a[0])}</td><td class="n">${Math.min(d.extra[ex.id] || 0, ex.stages.length)}/${ex.stages.length}<br><small>★${Game.chapterStars(d, ex)}</small></td></tr>`;
      })).join('');
      body = `<div class="panel">
        <div class="statbox" style="margin-bottom:12px">
          <div class="r"><span>プレイ時間</span><span>${U.fmtPlay(d.st.time)}</span></div>
          <div class="r"><span>答えた問題（バトル）</span><span>${d.st.ans}問</span></div>
          <div class="r"><span>正答率</span><span>${U.pct(d.st.ok, d.st.ans)}</span></div>
          <div class="r"><span>勝ち / 負け</span><span>${d.st.wins} / ${d.st.loses}</span></div>
          <div class="r"><span>単語神経衰弱</span><span>${d.daily.count}日</span></div>
          <div class="r"><span>いちばん長い連続正解</span><span>${d.st.maxCombo || 0}問</span></div>
          <div class="r"><span>こくふくした問題（ふくしゅう）</span><span>${d.st.fixed || 0}問</span></div>
          <div class="r"><span>ステージの★</span><span>${Game.totalStars(d)} / ${Game.maxStars()}</span></div>
          <div class="r"><span>無限の塔（最高記録）</span><span>${d.tower.best}階</span></div>
        </div>
        ${Game.chapterCleared(d, CHAPTERS[CHAPTERS.length - 1]) ? '<div class="actions" style="margin-bottom:12px"><button class="btn gold" data-act="cert">📜 修了証を見る</button></div>' : ''}
        <table class="rec"><tr><th>ステージ</th><th>解答数</th><th>正答率</th><th>進み・★</th></tr>${rows}</table></div>`;
    } else if (this.tab === 'ach') {
      const got = ACHIEVEMENTS.filter(a => d.ach[a.id]).length;
      body = `<div class="panel">
        <p style="margin:0 0 8px;font-size:14px">手に入れた称号は「名前の横につける」で、ホームの名前の横に出せるよ。</p>
        <div class="comp" style="margin-bottom:10px"><div>🏅 ${got} / ${ACHIEVEMENTS.length}<div class="bar"><i style="width:${got / ACHIEVEMENTS.length * 100}%"></i></div></div></div>
        <div class="ach-list">${ACHIEVEMENTS.map(a => {
          const has = d.ach[a.id];
          const on = d.profile.title === a.id;
          return `<div class="ach ${has ? 'got' : ''} ${on ? 'on' : ''}"><span class="medal">${has ? '🏅' : '🔒'}</span><div><div class="nm">${a.name}</div><div class="ds">${a.desc}</div></div>
            <div class="rw">${has ? `<small>${has}</small><button class="btn small ${on ? 'green' : ''}" data-act="title" data-id="${a.id}">${on ? 'つけている' : '名前の横につける'}</button>` : `🪙${a.coins}`}</div></div>`;
        }).join('')}</div></div>`;
    } else {
      const idx = this.questionIndex();
      const stageRows = EXTRAS.flatMap(ex => ex.stages.map((st, i) => {
        const t = d.xs[`${ex.id}-${i}`];
        return `<tr><td>${ex.name} ${i + 1}<br><small>${st.label}</small></td><td class="n">${t ? U.fmtSec(t) : '―'}</td></tr>`;
      })).join('');
      const qs = Object.keys(d.xt).map(id => {
        const r = d.xt[id], info = idx[id];
        return { id, r, label: info ? info.label : id, pool: info ? info.pool : '' };
      }).sort((a, b) => a.pool.localeCompare(b.pool));
      const qRows = qs.map(x => `<tr><td>${U.esc(x.label)}</td><td class="n">${x.r.b ? U.fmtSec(x.r.b) : '―'}</td><td class="n">${U.fmtSec(x.r.l)}</td><td class="n">${x.r.n}回</td></tr>`).join('');
      body = `<div class="panel">
        <h3>エクストラ：ステージのクリアタイム（ベスト）</h3>
        <table class="rec"><tr><th>ステージ</th><th>ベスト</th></tr>${stageRows}</table>
        <h3 style="margin-top:16px">エクストラ：問題ごとのタイム</h3>
        ${qRows ? `<table class="rec"><tr><th>問題</th><th>ベスト（正解時）</th><th>前回</th><th>回数</th></tr>${qRows}</table>` : '<p style="text-align:center">まだ記録がありません。</p>'}
      </div>`;
    }
    el.innerHTML = `${UI.bg(Game.currentBiome(d))}${UI.titleBar('きろく')}
      <div class="content" style="max-width:900px;margin:0 auto;width:100%">
        <div class="tabs"><span class="tab ${this.tab === 'score' ? 'on' : ''}" data-act="tab" data-t="score">📊 成績</span><span class="tab ${this.tab === 'ach' ? 'on' : ''}" data-act="tab" data-t="ach">🏅 称号</span><span class="tab ${this.tab === 'time' ? 'on' : ''}" data-act="tab" data-t="time">⏱ エクストラのタイム</span></div>
        ${body}</div>`;
    UI.bind(el, {
      back: () => UI.go('home'), tab: t => { this.tab = t.dataset.t; UI.go('records'); }, cert: () => UI.go('cert'),
      title: t => { d.profile.title = d.profile.title === t.dataset.id ? '' : t.dataset.id; Save.write(true); UI.go('records'); },
    });
  },
  questionIndex() {
    const idx = {};
    for (const pool of Object.keys(QUESTIONS)) {
      for (const q of Game.questions(pool)) {
        if (q.qs) q.qs.forEach((s, i) => { idx[q.id + '#' + i] = { pool, label: `【${q.title || '長文'}】${s.q}`.slice(0, 60) }; });
        else idx[q.id] = { pool, label: (q.q || q.o || '').replace(/\n/g, ' ').slice(0, 60) };
      }
    }
    return idx;
  },
};

// ===== アカウント =====
Screens.account = {
  render(el) {
    const d = Save.data, p = d.profile;
    const owned = CHARACTERS.filter(c => d.chars[c.id]);
    const vlist = Voice.can() ? Voice.english().slice(0, 12) : [];
    const voiceOpts = `<option value="">おまかせ（自然な声）</option>` +
      vlist.map(v => `<option value="${U.esc(v.name)}" ${d.opt.voiceName === v.name ? 'selected' : ''}>${U.esc(Voice.label(v))}</option>`).join('');
    const syncTxt = Sync.mode === 'gas'
      ? `先生のスプレッドシートに記録しています。${Sync.lastOk ? `（最後に送った時刻 ${new Date(Sync.lastOk).toLocaleTimeString('ja-JP')}）` : ''}`
      : 'この端末（ブラウザ）だけに記録しています。ブラウザの記録を消すとデータも消えるので注意してください。';
    el.innerHTML = `${UI.bg(Game.currentBiome(d))}${UI.titleBar('アカウント')}
      <div class="content" style="max-width:900px;margin:0 auto;width:100%;display:grid;gap:12px">
        <div class="panel"><h3>プロフィール</h3>
          <div class="statbox">
            <div class="r"><span>組・番号</span><span>${p.cls}組 ${p.num}番</span></div>
            <div class="r"><span>名前</span><span>${U.esc(p.name)}</span></div>
            <div class="r"><span>ニックネーム</span><span>${U.esc(p.nick)} <button class="btn small" data-act="nick">変える</button></span></div>
            <div class="r"><span>あいことば（誕生日）</span><span id="pin">＊＊＊＊ <button class="btn small" data-act="pin">見る</button></span></div>
          </div>
          <p style="font-size:13px;color:#5a5070">名前・組・番号をまちがえたときは、先生に伝えてください。</p>
        </div>
        <div class="panel"><h3>アバター</h3>
          <div class="grid-list">${owned.map(c => `<div class="card r-${c.rarity} ${p.avatar === c.id ? 'sel' : ''}" data-act="ava" data-id="${c.id}">
            ${p.avatar === c.id ? '<span class="eq">使用中</span>' : ''}<div class="art">${Art.char(c.look, { still: true })}</div><div class="nm">${c.name}</div><div class="ds">${Game.bonusText(c.bonus)}</div></div>`).join('')}</div>
        </div>
        <div class="panel"><h3>設定</h3>
          <div class="statbox">
            <div class="r"><span>効果音</span><span><button class="btn small ${d.opt.sound ? 'green' : ''}" data-act="sound">${d.opt.sound ? 'ON' : 'OFF'}</button></span></div>
            <div class="r"><span>音楽（BGM）</span><span><button class="btn small ${d.opt.music ? 'green' : ''}" data-act="music">${d.opt.music ? 'ON' : 'OFF'}</button></span></div>
            ${Voice.can() ? `<div class="r"><span>答えのあと、英文を自動で読み上げる<br><small style="font-weight:400">（🔊ボタンでいつでも聞けます）</small></span><span><button class="btn small ${d.opt.voice ? 'green' : ''}" data-act="voice">${d.opt.voice ? 'ON' : 'OFF'}</button></span></div>
            <div class="r"><span>読み上げの声</span><span style="display:flex;gap:6px;align-items:center"><select id="voice-sel" style="max-width:min(190px,42vw);font:inherit;font-size:14px;padding:4px;border-radius:8px">${voiceOpts}</select> <button class="btn small" data-act="voiceTry">🔊</button></span></div>
            <div class="r"><span>読み上げの速さ</span><span><button class="btn small ${d.opt.voiceSlow ? '' : 'green'}" data-act="voiceNormal">ふつう</button> <button class="btn small ${d.opt.voiceSlow ? 'green' : ''}" data-act="voiceSlow">ゆっくり</button></span></div>` : ''}
          </div>
        </div>
        <div class="panel"><h3>記録の保存</h3>
          <p>${syncTxt}</p>
          ${Sync.mode === 'gas' ? `<p style="font-size:14px">ほかの端末で続きを遊ぶときは、はじめの画面で同じ「組・番号・誕生日」を入れてください。</p>
            <div class="actions"><button class="btn blue" data-act="sync">☁ 今すぐ先生に送る</button></div>` : ''}
          <p style="font-size:12px;color:#5a5070;text-align:right">ver ${CONFIG.VERSION}</p>
        </div>
      </div>`;
    UI.bind(el, {
      back: () => UI.go('home'),
      ava: t => { p.avatar = t.dataset.id; Save.write(true); UI.go('account'); },
      pin: () => { U.$('#pin', el).textContent = Screens.register.pinText(p.pin); },
      nick: () => {
        const m = UI.modal(`<h3>ニックネームを変える</h3><div class="form"><input id="nn" maxlength="10" value="${U.esc(p.nick)}"></div>
          <div class="mbtns"><button class="btn" data-act="close">やめる</button><button class="btn primary" data-act="ok">決定</button></div>`, {
          handlers: { ok: () => { const v = U.$('#nn', m.el).value.trim(); if (v) { p.nick = v; Save.write(true); } m.close(); UI.go('account'); } },
        });
      },
      sound: () => { d.opt.sound = !d.opt.sound; Sound.setEnabled(d.opt.sound); Save.write(); UI.go('account'); },
      music: () => { d.opt.music = !d.opt.music; Music.setEnabled(d.opt.music); Save.write(); UI.go('account'); },
      voice: () => { d.opt.voice = !d.opt.voice; Save.write(); if (d.opt.voice) Voice.say('Good job!'); UI.go('account'); },
      voiceTry: () => Voice.say('Hello! May I help you? — Yes, please. I am looking for a T-shirt.'),
      voiceNormal: () => { d.opt.voiceSlow = false; Save.write(); Voice.say('This is my normal speed.'); UI.go('account'); },
      voiceSlow: () => { d.opt.voiceSlow = true; Save.write(); Voice.say('This is my slow speed.'); UI.go('account'); },
      sync: async () => {
        Sync.dirty = true;
        const ok = await Sync.push();
        UI.toast(ok ? '先生のシートに送りました！' : '送れませんでした。インターネットにつながっているか確かめてください。');
        UI.go('account');
      },
    });
    const vs = U.$('#voice-sel', el);
    if (vs) vs.addEventListener('change', () => { d.opt.voiceName = vs.value; Save.write(); Voice.say('Hello! Nice to meet you.'); });
  },
};
