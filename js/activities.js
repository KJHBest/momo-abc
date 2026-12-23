/* =========================================================
   activities: 단어 카드, 퀴즈, 철자 맞추기, 따라 쓰기, 결과
   ========================================================= */

/** 화면이 막 바뀐 뒤 잠깐은 누르기를 받지 않음: 두 번 톡톡 눌러도 다음 화면까지 눌리지 않게 (거르는 곳은 Game.init) */
const tapLock = () => { window._tapLock = performance.now() + 600; };

const Overlay = {
  id: 0,     // 창이 열리고 닫힐 때마다 1씩 커짐: 기다렸다가 말하기 전에 "아직 그 창인가?" 확인용
  clean: [], // 창이 닫히거나 바뀔 때 멈출 것들 (돌아가는 3D 모형 등)
  sweep() { this.clean.splice(0).forEach(f => { try { f(); } catch (e) { } }); },
  open(html, cls = '') {
    this.sweep(); this.id++;
    const o = $('#overlay'), p = $('#overlay .panel');
    p.className = 'panel ' + cls; p.removeAttribute('style'); p.innerHTML = html; p.scrollTop = 0; o.classList.add('show');
    p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
    $$('.screen').forEach(s => { s.inert = true; }); tapLock(); // 뒤 화면은 키보드로도 눌리지 않게
    return p;
  },
  close() { this.sweep(); this.id++; $('#overlay').classList.remove('show'); $$('.screen').forEach(s => { s.inert = false; }); Speech.stop(); tapLock(); },
  /** 창이 그대로일 때만 나중에 실행 */
  later(f, ms) { const my = this.id, t = setTimeout(() => { if (this.id === my) f(); }, ms); this.clean.push(() => clearTimeout(t)); return t; },
};
/** 창을 닫고 거리로 돌아갈 때: 모모가 다시 움직일 수 있게 */
function freeScene() { if (window.Scene3D) Scene3D.busy = false; }
const X_BTN = `<button class="icon-btn x-btn" aria-label="닫기">${ICON.close}</button>`;

/** 맞힌 자리에서 별과 종이 조각이 팡! (짧게) */
function sparkle(at, n = 16) {
  const r = at.getBoundingClientRect(), app = $('#app'), a = app.getBoundingClientRect(), box = el('div', 'spark-box');
  box.style.left = (r.left + r.width / 2 - a.left) + 'px'; box.style.top = (r.top + r.height / 2 - a.top) + 'px';
  const cols = ['#ffc629', '#ee4d3f', '#3f8fe0', '#2fae66', '#ff8fc0', '#a487f0'], R = Math.max(r.width, r.height) * .5;
  for (let i = 0; i < n; i++) {
    const s = el('i', i % 3 ? '' : 'st', i % 3 ? '' : ICON.star), g = (i + Math.random() * .7) / n * Math.PI * 2, d = R * (.85 + Math.random() * .75);
    s.style.setProperty('--x', Math.cos(g) * d + 'px'); s.style.setProperty('--y', Math.sin(g) * d + 'px'); s.style.setProperty('--k', cols[i % 6]); s.style.setProperty('--r', Math.round(Math.random() * 720 - 360) + 'deg'); s.style.animationDelay = Math.random() * .08 + 's';
    box.appendChild(s);
  }
  app.appendChild(box); setTimeout(() => box.remove(), 1200);
}

/* =========================================================
   문제 만들기 (화면과 상관없는 규칙만): 답이 될 수 있는 그림·글자가 둘이 되지 않게
   ========================================================= */
// 그림에 함께 보이거나 아이가 달리 부를 이름 (js/data.js 의 LOOKS 에 더해서 씀)
const LOOKS_ALSO = {
  alligator: ['crocodile'], iguana: ['lizard', 'gecko'], panda: ['bear'], koala: ['bear'], yak: ['ox', 'cow', 'bull', 'buffalo'], ox: ['cow', 'bull', 'buffalo', 'yak'], cow: ['ox', 'milk'], wolf: ['dog'], hen: ['rooster', 'bird'], chick: ['duck'], duck: ['chick'], otter: ['beaver', 'seal'], horse: ['pony'], turtle: ['tortoise'], octopus: ['squid'], mouse: ['rat'], monkey: ['banana', 'ape'], rabbit: ['carrot'],
  zoo: ['giraffe'], nest: ['egg'], pan: ['egg'], quilt: ['blanket', 'bed'], quarter: ['coin', 'money'], xray: ['fish', 'bone'], ink: ['feather', 'pen', 'bottle'], feather: ['pen', 'ink'], pen: ['pencil', 'ink'], zipper: ['vest', 'jacket', 'clothes'], coat: ['zip', 'clothes'], shirt: ['zipper'], net: ['butterfly'], web: ['spider'], spider: ['web', 'bug'], bee: ['bug', 'insect'], vase: ['flower', 'plant'], rose: ['flower', 'red', 'plant'], queen: ['princess', 'girl'], king: ['prince', 'boy'], astronaut: ['spaceman', 'boy'], elf: ['boy'], nose: ['boy', 'kid'], volcano: ['mountain'], log: ['wood', 'tree'], leaf: ['ladybug', 'green'], tree: ['apple', 'swing'], swing: ['tree'], moon: ['star'], star: ['moon'], rainbow: ['cloud'], violin: ['guitar'], guitar: ['violin'], igloo: ['house', 'ice'], van: ['bus'], bus: ['van'], milk: ['bottle', 'cow'], yarn: ['wool', 'thread'], juice: ['cup'], jar: ['strawberry', 'jam', 'bottle'], door: ['gate', 'house'],
  hat: ['cap'], cap: ['hat'], drip: ['tap', 'water'], tap: ['drip', 'water', 'sink'], ring: ['diamond'], shoe: ['boot', 'sneaker'], boot: ['shoe'], pop: ['balloon'], balloon: ['pop'], bed: ['pillow', 'sleep'], pillow: ['bed'], cube: ['block', 'box', 'dice'], block: ['cube', 'box', 'dice'], dice: ['cube', 'block'], grass: ['hay', 'green'], hay: ['grass', 'nest'], kit: ['bag', 'box'], plate: ['fork', 'spoon', 'bowl'], tray: ['cookie', 'plate'], photo: ['frame', 'picture'], frame: ['photo', 'picture'], fun: ['slide', 'run', 'rollercoaster', 'train'], slide: ['fun', 'play'], light: ['lamp', 'bulb'], horn: ['trumpet'], rock: ['stone'], fog: ['tree', 'snow', 'cloud'], snow: ['fog'], gate: ['fence', 'door'], farm: ['house', 'barn'], fan: ['wind'], can: ['tomato'], mop: ['bucket', 'broom'], dip: ['pot', 'soup'], bowl: ['soup', 'hot'], fin: ['fish', 'sea'], truck: ['car'], sock: ['shoe'], wing: ['feather', 'angel'], win: ['boy', 'kid', 'gold'], jog: ['boy', 'kid', 'tree'], run: ['girl', 'kid'], play: ['boy', 'block'], knight: ['king', 'night'], sleep: ['night'], night: ['sleep'], window: ['house'], pig: ['pink'], clap: ['hand'], stop: ['hand', 'sign'], thumb: ['hand'], brush: ['pen', 'pencil'], red: ['berry', 'tomato', 'bucket'], blue: ['bucket', 'berry'], wheel: ['bike'], bike: ['wheel'], bug: ['fly', 'bee', 'spider'], fly: ['bee'],
  insect: ['ant', 'butterfly', 'beetle', 'magnifier'], cricket: ['grasshopper', 'ant', 'music'], nut: ['walnut', 'peanut', 'almond'], high: ['building', 'house'], yellow: ['bucket'], sea: ['boat', 'ship'], mail: ['gift', 'box', 'stamp'], mule: ['pony', 'box'], rag: ['hand', 'towel'], zip: ['coat', 'clothes', 'hand'], mute: ['speaker', 'horn', 'sound'], swan: ['goose'], purse: ['handbag'],
};
// 같은 소리로 치는 글자들
const SAME_SND = { ea: 'ee', ai: 'ay', ow: 'oa', ss: 's', ll: 'l', ff: 'f', zz: 'z', ck: 'k', c: 'k', q: 'k', qu: 'k', ph: 'f', wh: 'w', tch: 'ch', dge: 'j', ir: 'er', ur: 'er', yoo: 'oo' };
const sameSnd = k => SAME_SND[k] || k;
const VOWELS = 'aeiou';

const Quiz = {
  /** 그림이 가질 수 있는 이름 전부 */
  names(w) { return new Set([w.id, w.word, ...(LOOKS[w.id] || []), ...(LOOKS_ALSO[w.id] || [])]); },
  clash(a, b) { const A = this.names(a); for (const n of this.names(b)) if (A.has(n)) return true; return false; },
  /** 단어의 첫소리 (x-ray 는 '에' 소리) */
  firstSnd(w) { if (w.id === 'xray') return 'e'; const t = tilesOf(w).find(t => t.s); return sameSnd(t ? t.s : w.word[0]); },
  /** 글자 문제에서 이 그림도 답이 될 수 있나? (글자·소리·다른 이름까지) */
  letterFits(w, L, rule) {
    if (rule === 'has') return [...this.names(w)].some(n => n.includes(L));
    if (L === 'j' && this.names(w).has('giraffe')) return true; // giraffe 는 g 로 쓰지만 j 소리
    return this.firstSnd(w) === sameSnd(L) || [...this.names(w)].some(n => n[0] === L || (!WORDS[n] && sameSnd(n[0]) === sameSnd(L)) || (WORDS[n] && n !== w.id && this.firstSnd(WORDS[n]) === sameSnd(L)));
  },
  letterPool(s, target) { const all = [...new Set(CHAPTERS.flatMap(c => c.type === 'story' ? [] : c.stages.flatMap(x => x.words)))].map(id => WORDS[id]).filter(Boolean); return all.filter(w => !this.letterFits(w, s.letter, s.rule) && !this.clash(w, target)); },
  /** 첫소리 문제의 틀린 그림: 이미 모은 단어를 먼저 (낯익은 그림 = 답이 되지 않게) */
  letterChoices(s, target) {
    const pool = this.letterPool(s, target), abc = new Set(Object.values(ALPHA_WORDS).flat()), known = pool.filter(w => Store.hasWord(w.id)), rest = pool.filter(w => abc.has(w.id) && !Store.hasWord(w.id));
    return this.fill([target], [...shuffle(known), ...shuffle(rest)], 3);
  },
  /** 듣고 고르기: 하나는 이 역에서 방금 모은 그림, 하나는 같은 노선의 다른 무늬 */
  listenChoices(ch, s, target) {
    const w = id => WORDS[id], mine = shuffle(s.words.filter(id => id !== target.id)).map(w), others = shuffle(ch.stages.filter(x => x !== s).flatMap(x => x.words).filter(id => !s.words.includes(id))).map(w);
    const T = tilesOf(target).map(t => t.t), near = o => { const O = tilesOf(o).map(t => t.t); return O.length === T.length ? O.filter((t, i) => t !== T[i]).length : 9; };
    const out = this.fill([target], mine, 2);
    return this.fill(out, [...others.filter(o => near(o) === 1), ...others.filter(o => near(o) === 2), ...others], 3);
  },
  fill(out, pool, n) { out = out.slice(); for (const w of pool) { if (out.length >= n) break; if (w && !out.some(o => o === w || o.word === w.word || this.clash(o, w))) out.push(w); } return out; },

  /* ---- 어떤 글자 소리일까? ---- */
  /** 역이 가르치는 글자 {t:보이는 글자, snd:소리 열쇠} */
  target(s) { const k = s.id.split('-')[1], M = { a_e: 'ay', i_e: 'igh', o_e: 'oa', u_e: 'yoo' }; return { t: k, snd: M[k] || k }; },
  sayOf(g) { // 녹음이 없으면: 이어 읽기는 두 소리를 차례로, 단어 가족은 기기 음성
    return !Speech.has('en/snd/' + g.snd) && BLENDS.includes(g.snd) ? [{ snd: g.snd[0] }, { snd: g.snd[1] }] : [{ snd: g.snd }];
  },
  /** 두 글자 묶음이 헷갈리거나 같은 소리인지 */
  tooNear(a, b) {
    if (a.t === b.t || sameSnd(a.snd) === sameSnd(b.snd)) return true;
    const x = a.t, y = b.t;
    if (BLENDS.includes(x) && BLENDS.includes(y)) { const soft = { l: 'r', b: 'p', g: 'c', d: 't' }, n = c => soft[c] || c; return n(x[0]) + n(x[1]) === n(y[0]) + n(y[1]); } // bl·br·pl 처럼 귀로 가르기 어려운 짝
    if (RIMES.includes(x) && RIMES.includes(y)) { const v = x[0] + y[0]; return x[1] === y[1] ? /ae|ea|ei|ie|ou|uo/.test(v) : x[0] === y[0] && /[ptdg][ptdg]/.test(x[1] + y[1]); } // -at·-et, -at·-ap
    return /^(ck|ng)(ck|ng)$/.test(x + y);
  },
  soundChoices(ch, s) {
    const ur = (g, x) => { if (x.id === 'lv-ir') g.t = pick(['ir', 'ur']), g.snd = g.t; return g; }, own = ur(this.target(s), s); let me = own;
    // 절반은 앞에서 끝낸 역의 소리를 물어봄: 오늘 글자만 보고 찍을 수 없게 + 복습
    const old = ch.stages.filter(x => x !== s && Store.stars(x.id) > 0 && this.target(x).t.length > 1); if (own.t.length > 1 && old.length && Math.random() < .5) { const x = pick(old); me = { ...ur(this.target(x), x), from: x }; }
    const pool = me.t.length === 1 ? ['a', 'e', 'i'].map(t => ({ t, snd: t })) : ch.stages.map(x => this.target(x)).filter(g => g.t.length > 1), out = [me]; if (me !== own && !this.tooNear(me, own)) out.push(own);
    for (const g of shuffle(pool)) { if (out.length >= 3) break; if (!out.some(o => this.tooNear(o, g))) out.push(g); }
    return out;
  },

  /* ---- 철자 ---- */
  /** 이 역까지 배운 소리 조각 ('sh', 'a=ay' …) */
  taught(ch, s) {
    const T = new Set('abcdefghijklmnopqrstuvwxyz'), M = { a_e: ['a=ay'], i_e: ['i=igh'], o_e: ['o=oa'], u_e: ['u=yoo', 'u=oo'], ir: ['ir', 'ur', 'er'] };
    if (ch.id !== 'short' && ch.id !== 'abc') ['ss', 'll', 'ff', 'zz'].forEach(t => T.add(t));
    for (const c of CHAPTERS) { if (c.type === 'story') break; if (c.type !== 'alphabet') for (const x of c.stages) { const k = x.id.split('-')[1]; if (c.id === 'digraph' || c.id === 'long') (M[k] || [k]).forEach(t => T.add(t)); if (x === s) return T; } if (c === ch) return T; }
    return T;
  },
  /** 조각마다 아이가 채울 칸인지. 소리 없는 글자·아직 안 배운 글자·소리가 겹치는 짝은 미리 채워 둠 */
  spellPlan(ch, s, w) {
    const T = this.taught(ch, s), mask = hlMask(w.word, s.hl, s.hlMode); let pos = 0;
    const out = tilesOf(w).map(t => { const hl = mask.slice(pos, pos + t.t.length).some(Boolean); pos += t.t.length; const why = t.s === '' ? 'silent' : T.has(t.s === t.t ? t.t : t.t + '=' + t.s) ? '' : 'new'; return { ...t, hl, why }; });
    out.forEach((a, i) => out.forEach((b, j) => { if (j > i && !a.why && !b.why && a.t !== b.t && sameSnd(a.s) === sameSnd(b.s)) (b.hl && !a.hl ? a : b).why = 'twin'; })); // cake 의 c·k
    return out;
  },
  spellable(ch, s, words) {
    const l = shuffle(words).map(w => ({ w, p: this.spellPlan(ch, s, w) })).filter(x => x.p.length <= 5 && x.p.filter(t => !t.why).length >= 2);
    return [...l.filter(x => x.p.every(t => t.why !== 'new')), ...l.filter(x => x.p.some(t => t.why === 'new'))].map(x => x.w);
  },
  /** 섞어 넣을 틀린 글자: 배운 것 중에서, 단어 안의 어떤 소리와도 겹치지 않는 것 */
  spellExtras(ch, s, plan) {
    const T = this.taught(ch, s), has = new Set(plan.map(t => t.t)), snd = new Set(plan.filter(t => t.s).map(t => sameSnd(t.s)));
    return ['a', 'e', 'i', 'o', 'u', 'b', 'd', 'g', 'm', 'n', 'p', 's', 't', 'sh', 'ch', 'th', 'ee', 'ai', 'oa'].filter(t => T.has(t) && !has.has(t) && !snd.has(sameSnd(t)));
  },

  /** 한 역의 도전 다섯 문제 */
  steps(ch, s, words) {
    if (ch.type === 'alphabet') { const l = shuffle(words); return [...l.slice(0, 3).map(w => ({ kind: 'letter', w })), { kind: 'trace', c: s.letter.toUpperCase(), w: l[0] }, { kind: 'trace', c: s.letter, w: l[1] || l[0] }]; }
    const sp = this.spellable(ch, s, words).slice(0, 2), l = shuffle(words), first = [...l.filter(w => !sp.includes(w)), ...l.filter(w => sp.includes(w))]; // 철자에 나올 단어는 되도록 듣기에서 피함
    const hear = first.slice(0, 4 - sp.length).map(w => ({ kind: 'listen', w }));
    return [{ kind: 'sound', w: pick(words) }, ...hear, ...sp.map(w => ({ kind: 'spell', w }))];
  },
};

const Activities = {
  /* ---------- 단어 카드 ---------- */
  wordCard(ch, s, w, onClose) {
    const isAlpha = ch.type === 'alphabet';
    const mask = hlMask(w.word, s.hl, s.hlMode);
    const tiles = tilesOf(w);
    const long = w.word.length > 7 ? ' long' : '';
    let wait = !Store.hasWord(w.id), want = false; // 처음 만난 단어는 소리를 한 번 들은 뒤에 모으기
    const p = lineVars(Overlay.open(`
      <div class="card">
        <div class="toy-stage"><div class="big-pic"></div></div>
        <div class="side">
          ${isAlpha ? `<div class="letter-pair"><b>${s.letter.toUpperCase()}</b><b>${s.letter}</b></div>` : ''}
          <div class="word-box"><div class="the-word${long}">${wordHTML(w.word, mask)}</div>
          ${Speech.koText() ? `<div class="ko-mean">${w.ko}</div>` : ''}</div>
          ${isAlpha ? '' : `<div class="tiles n${tiles.length}"></div>`}
          <div class="say-row">
            <button class="btn blue" data-a="word">${ICON.speaker}<span>단어 듣기</span></button>
            ${isAlpha ? `<button class="btn" data-a="sound">${ICON.sound}<span><b class="en">${s.letter.toUpperCase()}</b> 소리</span></button>` : `<button class="btn" data-a="blend">${ICON.blend}<span>이어 읽기</span></button>`}
          </div>
          <button class="btn go big collect${wait ? ' waiting' : ''}" data-a="ok"><i class="fill"></i><span>모았다!</span>${ICON.check}</button>
        </div>
      </div>`, 'word-card'), ch.color);
    Img.live($('.big-pic', p), w);
    const my = Overlay.id, open = () => Overlay.id === my, okB = $('[data-a="ok"]', p);
    Speech.preload([`en/word/${w.id}`, `ko/word/${w.id}`, ...(isAlpha ? [`en/snd/${s.letter}`, `en/letter/${s.letter}`] : tiles.filter(t => t.s).map(t => `en/snd/${t.s}`))]);

    const finish = () => { if (!open()) return; Sfx.pop(); Overlay.close(); onClose && onClose(); };
    const heard = () => { if (!wait || !open()) return; wait = false; okB.classList.remove('waiting'); okB.classList.add('ready'); if (want) return finish(); Overlay.later(() => { if (!Speech.talking) Speech.seq([{ say: 'tapWord', lang: 'both' }]); }, 7000); };
    // 안전장치: 듣다가 다른 걸 눌러 말이 끊겨도, 원래 다 들었을 시간이 지나면 모을 수 있음 (긴 낱말은 더 오래)
    if (wait) (async () => {
      const t0 = performance.now(), list = [...(isAlpha ? [`en/letter/${s.letter}`, `en/snd/${s.letter}`, `en/snd/${s.letter}`] : tiles.filter(t => t.s).map(t => `en/snd/${t.s}`)), `en/word/${w.id}`, ...(Speech.koVoice() ? [`ko/word/${w.id}`] : [])];
      const d = await Promise.all(list.map(x => Speech.duration(x).catch(() => 0))); if (!open() || !wait) return;
      const gap = isAlpha ? .4 : tiles.reduce((n, t) => n + (t.s ? .09 : .39), 0), ms = d.some((x, i) => !x && Speech.has(list[i])) ? 7000 : Math.max(3400, ((d.reduce((a, b) => a + b, 0)) / (Store.set.rate === 'slow' ? .9 : 1) + gap + 1.4) * 1000), left = Math.max(300, ms - (performance.now() - t0));
      okB.style.setProperty('--wait', ms + 'ms'); Overlay.later(heard, left);
    })();

    let tileEls = [];
    const flash = (b) => { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 450); };
    const hush = (b) => { b.classList.add('hush'); setTimeout(() => b.classList.remove('hush'), 700); };
    if (!isAlpha) {
      const box = $('.tiles', p);
      let pos = 0;
      tileEls = tiles.map(t => {
        const on = mask.slice(pos, pos + t.t.length).some(Boolean); pos += t.t.length;
        const b = el('button', 'tile' + (on ? ' hl' : '') + (t.s === '' ? ' silent' : ''), t.t);
        b.addEventListener('click', () => { Sfx.tap(); if (t.s) { flash(b); Speech.seq([{ snd: t.s }]); } else { hush(b); Speech.seq([{ say: 'silent', lang: 'both' }]); } });
        box.appendChild(b); return b;
      });
    }
    /** 조각 소리를 하나씩 → 단어. 끝까지 들었으면 true */
    const blend = async () => {
      Speech.stop(); const tk = Speech.token, ok = () => tk === Speech.token && open();
      tileEls.forEach(b => b.classList.remove('on', 'hush'));
      for (let k = 0; k < tiles.length; k++) {
        if (!ok()) return false;
        if (tiles[k].s) { tileEls[k].classList.add('on'); await Speech.sound(tiles[k].s); } else { hush(tileEls[k]); await sleep(300); }
        tileEls[k].classList.remove('on');
        await sleep(90);
      }
      if (!ok()) return false;
      tileEls.forEach((b, i) => setTimeout(() => ok() && b.classList.add('on'), i * 70));
      await Speech.word(w.id);
      tileEls.forEach(b => b.classList.remove('on'));
      return ok();
    };
    const L = s.letter;
    const alphaIntro = async () => { const ok = await Speech.seq([{ letter: L }, { pause: 120 }, { snd: L }, { pause: 80 }, { snd: L }, { pause: 120 }, { word: w.id }]); return ok && open(); };

    $$('[data-a]', p).forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.a; if (!open()) return;
      if (a === 'word') { Sfx.tap(); Speech.seq([{ word: w.id }, { pause: 200 }, { ko: w.id }]); }
      if (a === 'sound') { Sfx.tap(); alphaIntro().then(ok => ok && heard()); }
      if (a === 'blend') { Sfx.tap(); blend().then(ok => ok && heard()); }
      if (a === 'ok') { if (!wait) return finish(); if (!want) { want = true; Sfx.tap(); okB.classList.add('armed'); } } // 일찍 눌러도 소리를 듣고 나면 저절로 모아짐
    }));
    Overlay.later(async () => { const ok = await (isAlpha ? alphaIntro() : blend()); if (!ok) return; if (open()) await Speech.seq([{ pause: 150 }, { ko: w.id }]); heard(); }, 250);
  },

  /* ---------- 도감에서 꺼내 보는 장난감 ---------- */
  toyCard(w, ch) {
    const p = lineVars(Overlay.open(`${X_BTN}
      <div class="toy-card">
        <div class="toy-stage"><div class="big-pic"></div></div>
        <div class="word-box"><div class="the-word">${w.word}</div>${Speech.koText() ? `<div class="ko-mean">${w.ko}</div>` : ''}</div>
        <button class="btn blue" data-a="word">${ICON.speaker}<span>다시 듣기</span></button>
      </div>`, 'small'), ch.color);
    Img.live($('.big-pic', p), w);
    const say = () => Speech.seq([{ word: w.id }, { pause: 200 }, { ko: w.id }]);
    $('[data-a]', p).addEventListener('click', () => { Sfx.tap(); say(); });
    $('.x-btn', p).addEventListener('click', () => { Sfx.tap(); Overlay.close(); });
    say();
  },

  /* ---------- 스테이지 도전 (선물 상자) ----------
     ✕ 로 닫아도 {steps, i, mistakes} 를 기억했다가 다시 열면 그 문제부터 이어짐 */
  pending: {},
  async stageChallenge(ch, s, words, done) {
    const run = this.pending[s.id] || (this.pending[s.id] = { steps: Quiz.steps(ch, s, words), i: 0, mistakes: 0 });
    const miss = () => run.mistakes++;
    const play = { letter: st => this.quizRound(ch, s, st.w, 'letter', miss, st), listen: st => this.quizRound(ch, s, st.w, 'listen', miss, st), sound: st => this.soundRound(ch, s, st.w, miss, st), spell: st => this.spell(ch, s, st.w, miss, st), trace: st => this.trace(st.c, s.letter, st.w, miss) };
    for (; run.i < run.steps.length; run.i++) {
      this.stepInfo = { i: run.i, n: run.steps.length };
      if (await play[run.steps[run.i].kind](run.steps[run.i]) === false) return; // 닫힘
    }
    delete this.pending[s.id];
    done(run.mistakes === 0 ? 3 : run.mistakes <= 2 ? 2 : 1);
  },

  dots() {
    const { i, n } = this.stepInfo || { i: 0, n: 1 };
    return `<div class="progress-dots">${Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'on' : k === i ? 'now' : ''}"></i>`).join('')}</div>`;
  },
  /** 문제 창 공통: 다시 듣기·닫기. 반환 {p, open, end}: end(값) 은 한 번만 */
  round(html, cls, color, resolve, ask, hint) {
    const p = lineVars(Overlay.open(html + this.dots(), cls), color), my = Overlay.id, open = () => Overlay.id === my;
    let over = false; const end = v => { if (!over) { over = true; resolve(v); } };
    const r = $('[data-a="replay"]', p); if (r) r.addEventListener('click', () => { if (over || !open()) return; Sfx.tap(); ask(true); });
    $('.x-btn', p).addEventListener('click', () => { if (over || !open()) return; Sfx.tap(); Overlay.close(); freeScene(); end(false); });
    // 8초쯤 가만히 있으면 다시 들려주고, 그래도 가만히 있으면 답을 살짝 알려 줌 (틀린 것으로 세지 않음)
    if (ask) {
      let t0 = performance.now(), n = 0; const poke = () => { t0 = performance.now(); };
      const iv = setInterval(() => {
        if (Speech.talking || document.hidden || Game.paused) return poke(); if (over || !open() || n >= 3 || performance.now() - t0 < 8000) return;
        n++; poke(); if (r) { r.classList.remove('nudge'); void r.offsetWidth; r.classList.add('nudge'); } ask(true); if (n >= 2 && hint) hint();
      }, 500);
      p.addEventListener('pointerdown', poke); Overlay.clean.push(() => { clearInterval(iv); p.removeEventListener('pointerdown', poke); });
    }
    return { p, open, end };
  },

  /* ---------- 그림 고르기 ---------- */
  quizRound(ch, s, target, mode, miss, step = {}) {
    return new Promise(resolve => {
      const L = s.letter, has = s.rule === 'has';
      const choices = step.choices || (step.choices = shuffle(mode === 'letter' ? Quiz.letterChoices(s, target) : Quiz.listenChoices(ch, s, target)));
      const qHTML = mode === 'letter' ? `<span class="q"><b>${L.toUpperCase()}${L}</b> ${has ? '가 들어 있는' : '로 시작하는'} 그림은?</span>` : `<span class="q">잘 듣고 알맞은 그림을 골라요!</span>`;
      let asked = false, locked = false, tries = 0;
      // 처음엔 영어+한국어로 묻고, 다시 들을 땐 짧게
      const ask = () => {
        if (locked || !open()) return; const lang = asked ? 'en' : 'both'; asked = true;
        return mode === 'letter'
          ? Speech.seq([{ say: (has ? 'qHas_' : 'qFirst_') + L, lang }, { pause: 200 }, { snd: L }, { pause: 60 }, { snd: L }])
          : Speech.seq([...(lang === 'both' ? [{ say: 'findPic', lang: 'both' }, { pause: 250 }] : []), { word: target.id }, ...(lang === 'en' ? [] : [{ pause: 500 }, { word: target.id }])]);
      };
      const { p, open, end } = this.round(`
        <div class="head"><button class="btn round blue" data-a="replay" aria-label="다시 듣기">${ICON.speaker}</button><h3 class="quiz-q">${qHTML}</h3>${X_BTN}</div>
        <div class="choices"></div>`, 'quiz', ch.color, v => { locked = true; resolve(v); }, ask, () => { const c = $$('.choice', p)[choices.indexOf(target)]; if (c && !locked) c.classList.add('hint'); });
      Speech.preload(choices.map(w => `en/word/${w.id}`));
      choices.forEach((w, n) => {
        const c = el('button', 'choice'); c.style.setProperty('--n', n);
        const pic = el('div', 'pict'); Img.word(pic, w);
        c.appendChild(pic); c.appendChild(el('div', 'cap', mode === 'letter' ? wordHTML(w.word, hlMask(w.word, [L], has ? 'all' : 'first')) : w.word)); c.appendChild(el('div', 'mark', ICON.check));
        c.addEventListener('click', async () => {
          if (locked || !open() || c.classList.contains('wrong')) return;
          if (w === target) {
            locked = true; c.classList.add('right'); $('.choices', p).classList.add('solved'); Sfx.good(); sparkle(c); confetti(8);
            await Speech.seq([{ word: w.id }, { pause: 120 }, { say: pick(['great', 'yes', 'goodJob', 'super']) }]);
            await sleep(200); if (open()) end(true);
          } else {
            tries++; if (tries <= 2) miss();
            c.classList.add('wrong', 'shown'); Sfx.bad();
            if (tries >= choices.length - 1) $$('.choice', p)[choices.indexOf(target)].classList.add('hint');
            const ok = await Speech.seq([{ word: w.id }, { pause: 200 }, { say: 'tryAgain', lang: 'both' }]);
            if (ok) ask(); // 다른 걸 눌러 말이 끊겼으면 다시 묻지 않음
          }
        });
        $('.choices', p).appendChild(c);
      });
      Overlay.later(ask, 300);
    });
  },

  /* ---------- 소리 듣고 글자 고르기 (파닉스 역) ---------- */
  soundRound(ch, s, w, miss, step = {}) {
    return new Promise(resolve => {
      const list = step.choices || (step.choices = Quiz.soundChoices(ch, s)), target = list[0], order = step.order || (step.order = shuffle(list)), from = target.from || s;
      if (target.from) w = WORDS[from.words[0]];
      if (!w.word.includes(target.t)) { const x = from.words.map(id => WORDS[id]).find(x => x.word.includes(target.t)); if (x) w = x; } // ur 를 물었으면 purse
      const glyph = t => t.includes('_') ? `${t[0]}<i class="gap"></i>${t[2]}` : t;
      let asked = false, locked = false, tries = 0;
      const ask = () => {
        if (locked || !open()) return; const first = !asked; asked = true; const snd = Quiz.sayOf(target);
        const box = $('.ear', p); box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
        return Speech.seq([...(first ? [{ say: 'whichSound', lang: 'both' }, { pause: 200 }] : []), ...snd, { pause: 350 }, ...snd]);
      };
      const { p, open, end } = this.round(`
        <div class="head"><button class="btn round blue" data-a="replay" aria-label="다시 듣기">${ICON.speaker}</button><h3 class="quiz-q"><span class="q"><i class="ear">${ICON.sound}</i>이 소리는 어떤 글자일까요?</span></h3>${X_BTN}</div>
        <div class="choices letters"></div>`, 'quiz sounding', ch.color, v => { locked = true; resolve(v); }, ask, () => { const c = $$('.choice', p)[order.indexOf(target)]; if (c && !locked) c.classList.add('hint'); });
      Speech.preload([...order.map(g => `en/snd/${g.snd}`), `en/word/${w.id}`]);
      order.forEach((g, n) => {
        const c = el('button', `choice block k${n} l${g.t.replace('_', 'x').length}`, `<div class="glyph en">${glyph(g.t)}</div><div class="cap"></div><div class="mark">${ICON.check}</div>`);
        c.style.setProperty('--n', n);
        c.addEventListener('click', async () => {
          if (locked || !open() || c.classList.contains('wrong')) return;
          if (g === target) {
            locked = true; Sfx.good();
            // 글자 → 그 글자가 든 단어 그림으로 폴짝
            const pic = el('div', 'pict'); Img.word(pic, w); c.insertBefore(pic, c.firstChild);
            $('.cap', c).innerHTML = wordHTML(w.word, hlMask(w.word, g.t.includes('_') ? [g.t[0], 'e'] : [g.t], from.hlMode));
            c.classList.add('right'); $('.choices', p).classList.add('solved'); sparkle(c); confetti(8);
            await Speech.seq([...Quiz.sayOf(g), { pause: 150 }, { word: w.id }, { pause: 120 }, { say: pick(['great', 'yes', 'goodJob', 'super']) }]);
            await sleep(200); if (open()) end(true);
          } else {
            tries++; if (tries <= 2) miss();
            c.classList.add('wrong'); Sfx.bad();
            if (tries >= list.length - 1) $$('.choice', p)[order.indexOf(target)].classList.add('hint');
            const ok = await Speech.seq([...Quiz.sayOf(g), { pause: 200 }, { say: 'tryAgain', lang: 'both' }]); // 누른 글자의 소리를 들려줘서 비교하게
            if (ok) ask();
          }
        });
        $('.choices', p).appendChild(c);
      });
      Overlay.later(ask, 300);
    });
  },

  /* ---------- 철자 맞추기 ---------- */
  spell(ch, s, w, miss, step = {}) {
    return new Promise(resolve => {
      const plan = Quiz.spellPlan(ch, s, w), pool = step.pool || (step.pool = shuffle([...plan.filter(t => !t.why).map(t => t.t), ...shuffle(Quiz.spellExtras(ch, s, plan)).slice(0, 2)]));
      let over = false; const say = () => { if (!over && open()) return Speech.seq([{ word: w.id }]); };
      const { p, open, end } = this.round(`
        <div class="head"><button class="btn round blue" data-a="replay" aria-label="다시 듣기">${ICON.speaker}</button><h3>소리를 듣고 글자를 차례로 눌러요</h3>${X_BTN}</div>
        <div class="spell">
          <div class="toy-stage"><div class="big-pic"></div></div>
          <div>
            <div class="slots-row n${plan.length}">${plan.map(t => `<div class="sl${t.why ? ' given ' + t.why : ''}">${t.why ? t.t : ''}</div>`).join('')}</div>
            <div class="tiles pool"></div>
          </div>
        </div>`, 'spelling', ch.color, v => { over = true; resolve(v); }, say, () => { if (!over) help(); });
      Img.word($('.big-pic', p), w); $('.toy-stage', p).addEventListener('click', () => { Sfx.tap(); say(); });
      Speech.preload([`en/word/${w.id}`, ...plan.filter(t => t.s).map(t => `en/snd/${t.s}`), ...pool.map(t => `en/snd/${t}`)]);
      const slots = $$('.sl', p), next = k => { while (k < plan.length && plan[k].why) k++; return k; };
      let k = next(0), errs = 0, here = 0;
      const mark = () => slots.forEach((e, i) => e.classList.toggle('now', i === k));
      const help = () => { const b = $$('.pool .tile', p).find(b => !b.classList.contains('used') && b.textContent === plan[k].t); b && b.classList.add('hint'); };
      slots.forEach((e, i) => plan[i].why && e.addEventListener('click', () => { if (over) return; Sfx.tap(); Speech.seq([plan[i].s ? { snd: plan[i].s } : { say: 'silent', lang: 'both' }]); }));
      mark();
      pool.forEach(t => {
        const b = el('button', 'tile', t);
        b.addEventListener('click', async () => {
          if (over || !open() || b.classList.contains('used')) return;
          if (t === plan[k].t) {
            b.classList.add('used'); slots[k].textContent = t; slots[k].classList.add('filled'); $$('.pool .hint', p).forEach(x => x.classList.remove('hint'));
            Sfx.coin ? Sfx.coin(k + 1) : Sfx.tap(); const said = Speech.seq([{ snd: plan[k].s }]);
            k = next(k + 1); here = 0; mark();
            if (k >= plan.length) {
              over = true; await Promise.race([said, sleep(900)]); if (!open()) return;
              $('.slots-row', p).classList.add('solved'); $('.spell .toy-stage', p).classList.add('joy'); Sfx.good(); sparkle($('.spell .toy-stage', p)); confetti(10);
              await Speech.seq([{ word: w.id }, { pause: 120 }, { say: pick(['didIt', 'greatSpelling', 'wonderful']) }]);
              await sleep(200); if (open()) end(true);
            }
          } else {
            errs++; if (errs <= 2) miss();
            Sfx.bad(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
            if (++here >= 2) help(); // 같은 칸에서 두 번 틀리면 맞는 글자가 반짝
            const own = (plan.find(x => x.t === t && !x.why) || { s: t }).s; // 누른 글자의 소리 → 지금 칸에 필요한 소리
            Speech.seq([{ pause: 200 }, { snd: own }, { pause: 250 }, ...(here === 1 ? [{ say: 'tryAgain', lang: 'both' }, { pause: 200 }] : []), { snd: plan[k].s }]);
          }
        });
        $('.pool', p).appendChild(b);
      });
      Overlay.later(() => Speech.seq([{ say: 'spellIt', lang: 'both' }, { pause: 300 }, { word: w.id }]), 300);
    });
  },

  /* ---------- 따라 쓰기 ----------
     길(회색 관) 위를 초록 점부터 차례로 따라가면 물감이 채워짐. 모모 손이 먼저 보여 주고, 5초 쉬면 또 보여 줌 */
  trace(ch, letter, w, miss) {
    return new Promise(resolve => {
      const upper = ch !== ch.toLowerCase(), color = (Game.chapter || CHAPTERS[0]).color; w = w || WORDS[ALPHA_WORDS[letter][0]];
      let over = false;
      const { p, open, end } = this.round(`
        ${X_BTN}
        <div class="trace-wrap">
          <div class="trace-box"></div>
          <div class="trace-side">
            <div class="badge"><div class="big">${letterSVG(ch, 17)}</div><div class="win-pic"></div></div>
            <div class="how">${upper ? '대문자' : '소문자'} 따라 쓰기</div>
            <div class="win-word en${w.word.length > 7 ? ' long' : ''}">${wordHTML(w.word, hlMask(w.word, [letter], letter === 'x' ? 'all' : 'first'))}</div>
            <div class="meter"><i></i></div>
            <div class="row"><button class="btn blue" data-a="show">${ICON.hand || ICON.pencil}<span>보여 줘</span></button><button class="btn" data-a="clear">${ICON.eraser}<span>지우기</span></button></div>
          </div>
        </div>`, 'tracing', color, v => { over = true; resolve(v); });
      const box = $('.trace-box', p), meter = $('.meter i', p);
      const T = new LetterTrace(ch, { stroke: k => strokeDone(k), done: () => win(), fail: n => again(n), help: () => momoWrites(), dot: () => paint() });
      const g = T.geo, NS = 'http://www.w3.org/2000/svg', f1 = v => v.toFixed(1);
      const line = (y, cls) => `<path class="${cls}" d="M0 ${y}H${g.V}"/>`;
      const each = (cls, more = '') => g.strokes.map((s, k) => s.dot ? `<circle class="${cls} pt" data-k="${k}" cx="${f1(s.pts[0][0])}" cy="${f1(s.pts[0][1])}" r="2"/>` : `<path class="${cls}" data-k="${k}" d="${s.d}" ${more}/>`).join('');
      box.innerHTML = `<svg viewBox="0 0 ${g.V} ${g.V}" fill="none" stroke-linecap="round" stroke-linejoin="round">
        ${line(g.cap, 'ln top')}${line(g.mid, 'ln mid')}${line(g.base, 'ln base')}
        <g class="tube-e">${each('t')}</g><g class="tube">${each('t')}</g><g class="flow">${each('f')}</g>
        <g class="ink-e">${each('i', 'pathLength="1000"')}</g><g class="ink">${each('i', 'pathLength="1000"')}</g><g class="shine" transform="translate(-1.6 -2)">${each('i', 'pathLength="1000"')}</g>
        <path class="ghost"/><g class="easy"></g><path class="trail"/>
        <g class="nums"></g>
        <g class="start"><circle class="halo" r="9"/><circle class="core" r="7.4"/><path class="arr" d="M-2.200 -3.600L2.400 0L-2.200 3.600"/><text y="3.900" text-anchor="middle"></text></g>
        <g class="paw"><ellipse class="sh" cx="5" cy="13" rx="15" ry="12"/><g transform="rotate(-32)"><path class="arm" d="M-11.500 16L-13 120H13L11.500 16Z"/><path class="str" d="M-11 40H-3M-11.400 52H-1M11.400 46H3M11.600 58H1"/><path class="mit" d="M0 -.6C3.400 -.6 5 1 5.600 3.200C9 1.800 13.400 4 14 9C14.800 16 12 26 0 26C-12 26 -14.800 16 -14 9C-13.400 4 -9 1.800 -5.600 3.200C-5 1 -3.400 -.6 0 -.6Z"/><path class="toe" d="M-5.200 4.200V9.500M5.200 4.200V9.500"/></g></g>
      </svg>`;
      const svg = $('svg', box), q = c => $(c, svg), nums = q('.nums'), start = q('.start'), paw = q('.paw'), ghost = q('.ghost'), trail = q('.trail'), easy = q('.easy');
      svg._trace = T; // 자동 시험용
      const inks = g.strokes.map((_, k) => $$(`.i[data-k="${k}"]`, svg));
      const setInk = (k, r) => inks[k].forEach(e => { e.style.opacity = r > 0 ? 1 : 0; if (!g.strokes[k].dot) e.style.strokeDasharray = `${Math.max(.01, r * 1000)} 3000`; });
      const at = (e, q) => e.setAttribute('transform', `translate(${f1(q[0])} ${f1(q[1])})`);
      /** 지금 상태를 그림: 채운 물감, 시작 점(번호), 남은 획 번호, 도움 점 */
      const paint = () => {
        g.strokes.forEach((s, k) => setInk(k, T.done || k < T.k ? 1 : k === T.k && T.i > 1 ? T.i / Math.max(1, s.pts.length - 1) : 0));
        $$('.f', svg).forEach(e => e.classList.toggle('on', !T.done && +e.dataset.k === T.k));
        meter.style.width = T.part * 100 + '%'; start.style.display = T.done ? 'none' : '';
        const E = T.easy && !T.done; svg.classList.toggle('is-easy', E); easy.innerHTML = '';
        nums.innerHTML = ''; if (T.done) return;
        const q0 = T.pos, moved = T.i > 2, a = T.st.pts[Math.min(T.i + 5, T.st.pts.length - 1)]; at(start, q0);
        start.classList.toggle('moved', moved); $('text', start).textContent = g.strokes.length > 1 && !moved ? T.k + 1 : ''; $('.arr', start).style.display = moved || g.strokes.length === 1 && !T.st.dot ? '' : 'none';
        $('.arr', start).setAttribute('transform', `rotate(${f1(Math.atan2(a[1] - q0[1], a[0] - q0[0]) * 180 / Math.PI)})`);
        if (E) easy.innerHTML = T.dots.map((i, j) => { const c = T.st.pts[i]; return `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${j === T.hit ? 7 : 4.6}" class="${j < T.hit ? 'got' : j === T.hit ? 'nx' : ''}"/>`; }).join('');
        const put = [q0]; g.strokes.forEach((s, k) => { // 다음 획 번호는 작고 옅게, 겹치면 생략
          if (k <= T.k) return; const c = s.pts[Math.min(3, s.pts.length - 1)]; if (put.some(o => Math.hypot(o[0] - c[0], o[1] - c[1]) < 14)) return; put.push(c);
          const e = document.createElementNS(NS, 'g'); at(e, c); e.innerHTML = `<circle r="5.4"/><text y="2.900" text-anchor="middle">${k + 1}</text>`; nums.appendChild(e);
        });
      };

      /* 모모 손: 남은 획을 천천히 보여 주기 (write = 진짜로 써 주기) */
      let raf = 0, showing = false, idle = 0, nag = 0;
      const stopShow = () => { cancelAnimationFrame(raf); showing = false; paw.classList.remove('on'); ghost.setAttribute('d', ''); ghost.classList.remove('off'); svg.classList.remove('demo'); };
      const show = (from = T.k, to = g.strokes.length - 1, write = false) => new Promise(res => {
        stopShow(); if (T.done && !write) return res(false); showing = true; svg.classList.add('demo');
        const seg = []; let D = ''; // [시작시각, 끝시각, 획, 처음 점]
        let t = 350; for (let k = from; k <= to; k++) { const s = g.strokes[k], i0 = !write && k === T.k ? T.i : 0, len = s.len * (1 - i0 / Math.max(1, s.pts.length - 1)), ms = s.dot ? 380 : 260 + len * 8.5; seg.push([t, t + ms, k, i0]); t += ms + 330; }
        const t0 = performance.now(); let done = -1; paw.classList.add('on');
        const tick = () => {
          if (!open()) return res(false); const now = performance.now() - t0; let j = seg.findIndex(x => now < x[1] + 330); if (j < 0) { stopShow(); return res(true); }
          const [a, b, k, i0] = seg[j], P = g.strokes[k].pts, u = clamp((now - a) / (b - a), 0, 1), e = u * u * (3 - 2 * u), fi = i0 + (P.length - 1 - i0) * e, i = Math.floor(fi), n = P[Math.min(i + 1, P.length - 1)], c = [P[i][0] + (n[0] - P[i][0]) * (fi - i), P[i][1] + (n[1] - P[i][1]) * (fi - i)];
          let lift = 0; // 획 사이: 손을 들어 다음 시작점으로
          if (now < a) { const v = 1 - (a - now) / (j ? 330 : 350), pr = j ? g.strokes[seg[j - 1][2]].pts : null, o = pr ? pr[pr.length - 1] : [P[i0][0] + 26, P[i0][1] + 34], s = clamp(v, 0, 1); c[0] = o[0] + (P[i0][0] - o[0]) * s; c[1] = o[1] + (P[i0][1] - o[1]) * s; lift = Math.sin(Math.PI * s) * 9 + (j ? 0 : (1 - s) * 8); }
          else if (g.strokes[k].dot) lift = Math.sin(Math.PI * u) * 8;
          paw.setAttribute('transform', `translate(${f1(c[0])} ${f1(c[1] - lift)})`);
          if (write) { for (let m = 0; m < j; m++) setInk(seg[m][2], 1); if (now >= a) setInk(k, Math.max(.01, e)); }
          else { if (j > done && now >= a) { done = j; D = seg.slice(0, j).map(x => pathOf(g.strokes[x[2]], x[3])).join(''); } ghost.setAttribute('d', D + (now >= a ? pathOf(g.strokes[k], i0, i) : '')); }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      });
      const pathOf = (s, i0 = 0, i1 = s.pts.length - 1) => s.dot ? `M${f1(s.pts[0][0])} ${f1(s.pts[0][1])}h.1` : 'M' + s.pts.slice(i0, i1 + 1).map(c => f1(c[0]) + ' ' + f1(c[1])).join('L') + (i1 <= i0 ? 'h.1' : '');
      const rest = () => { clearInterval(idle); idle = setInterval(() => { if (!open() || over) return clearInterval(idle); if (T.last || showing || T.done) return; if (nag++ < 2 && !Speech.cur && !Speech.talking) Speech.seq([{ say: T.part > .05 ? 'traceMore' : (upper ? 'traceU_' : 'traceL_') + letter, lang: 'both' }]); show(); }, 5000); };
      Overlay.clean.push(() => { clearInterval(idle); cancelAnimationFrame(raf); });

      /* 손가락 */
      const pos = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * g.V / r.width, (e.clientY - r.top) * g.V / r.height]; };
      let pid = null, tr = [], busy = false;
      const drawTrail = () => trail.setAttribute('d', tr.length ? 'M' + tr.map(c => f1(c[0]) + ' ' + f1(c[1])).join('L') + (tr.length < 2 ? 'h.1' : '') : '');
      box.addEventListener('pointerdown', e => {
        if (busy || over || T.done) return; e.preventDefault(); const c = pos(e);
        if (pid !== null && !(!T.near && T.dist(c, T.i) < T.tol() * 1.35)) return; // 손바닥이 먼저 닿아 있어도 시작점을 짚은 손가락이 이김
        pid = e.pointerId; try { box.setPointerCapture(pid); } catch (x) { } stopShow(); clearInterval(idle);
        trail.classList.remove('off'); tr = [c]; drawTrail(); T.last = null; T.down(c); if (T.near) Sfx.tap(); else if (!T.lock) { start.classList.remove('call'); void svg.getBoundingClientRect(); start.classList.add('call'); } if (!T.done) paint();
      });
      box.addEventListener('pointermove', e => {
        if (e.pointerId !== pid || busy) return;
        const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const v of (l.length ? l : [e])) { const c = pos(v); tr.push(c); if (!T.lock) T.move(c); if (T.done || busy) return; }
        if (tr.length > 240) tr.splice(0, tr.length - 240); drawTrail(); start.classList.toggle('lost', !T.near && T.stray > 14); paint();
      });
      const up = e => { if (e.pointerId !== pid) return; pid = null; T.up(); start.classList.remove('lost'); trail.classList.add('off'); if (!T.done) { paint(); rest(); } };
      box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);

      const strokeDone = (k) => {
        const e = g.strokes[k].pts, c = e[e.length - 1]; Sfx.coin ? Sfx.coin(k * 2 + 2) : Sfx.pop();
        const s = document.createElementNS(NS, 'g'); s.setAttribute('class', 'pop'); at(s, c); s.innerHTML = Array.from({ length: 8 }, (_, i) => `<path d="M0 -10V-15" transform="rotate(${i * 45})"/>`).join(''); svg.appendChild(s); setTimeout(() => s.remove(), 500);
        if (!T.done) { trail.classList.add('off'); setTimeout(() => { if (!over && !T.done) { tr = tr.slice(-1); } }, 0); paint(); }
      };
      /* 빗나감: 혼내지 않고 다시 보여 주기. 두 번이면 점을 놓아 줌 */
      const again = async () => {
        const my = ++nudge; paint(); trail.classList.add('off'); box.classList.remove('wob'); void box.offsetWidth; box.classList.add('wob'); Sfx.pop();
        Speech.seq([{ say: T.easy ? 'tapWord' : 'stayOnLine', lang: 'both' }]); clearInterval(idle); // 도움 상태: "반짝이는 걸 눌러 봐"
        await sleep(450); if (!open() || over || my !== nudge || T.last) return; await show(T.k, T.k); if (open() && !over) rest();
      };
      let nudge = 0;
      /* 점을 짚어도 어려우면 모모가 그 획을 대신 써 주고 넘어감 (갇히지 않게) */
      const momoWrites = async () => {
        busy = true; const k = T.k; paint(); svg.classList.add('helping'); trail.classList.add('off'); clearInterval(idle); if (T.helped === 1 && miss) miss();
        Speech.seq([{ say: 'traceMore', lang: 'both' }]); await sleep(300); if (!open()) return;
        await show(k, k, true); if (!open()) return; busy = false; svg.classList.remove('helping'); T.finish(); if (!T.done) rest();
      };
      const win = async () => {
        over = true; busy = true; clearInterval(idle); stopShow(); trail.classList.add('off'); paint(); meter.style.width = '100%';
        svg.classList.add('won'); $('.trace-wrap', p).classList.add('won'); Img.word($('.win-pic', p), w); Sfx.good(); sparkle(box, 22); confetti(12);
        await Speech.seq([...(T.helped ? [] : [{ say: pick(['beautiful', 'greatWriting', 'perfect']) }, { pause: 100 }]), { letter }, { pause: 100 }, { snd: letter }, { pause: 100 }, { word: w.id }]);
        await sleep(250); if (open()) end(true);
      };
      $('[data-a="clear"]', p).addEventListener('click', () => { if (over || busy) return; Sfx.tap(); stopShow(); T.k = 0; T.enter(); tr = []; drawTrail(); paint(); rest(); });
      $('[data-a="show"]', p).addEventListener('click', () => { if (over || busy) return; Sfx.tap(); Speech.seq([{ say: (upper ? 'traceU_' : 'traceL_') + letter, lang: 'both' }]); show().then(() => open() && !over && rest()); });
      // 닫기: 쓰는 중에 창이 바뀌면 끝
      Speech.preload([`en/letter/${letter}`, `en/snd/${letter}`, `en/word/${w.id}`]);
      paint();
      Overlay.later(() => { Speech.seq([{ say: (upper ? 'traceU_' : 'traceL_') + letter, lang: 'both' }]); show().then(ok => ok && !over && rest()); if (!showing) rest(); }, 450);
    });
  },

  /* ---------- 결과 ---------- */
  result(stars, words, cb, title) {
    const msg = title || (stars === 3 ? 'Perfect!' : stars === 2 ? 'Great job!' : 'Good try!');
    const hero = words ? pick(words) : WORDS[this.toy];
    const p = lineVars(Overlay.open(`
      <div class="result">
        <div class="toy-stage"><div class="big-pic"></div><div class="hero-name en"></div></div>
        <div class="side">
          <div class="stars">${[1, 2, 3].map(k => `<span class="${k <= stars ? 'on' : ''}" style="animation-delay:${k * .22}s">${ICON.star}</span>`).join('')}</div>
          <div class="msg">${msg}</div>
          ${words ? `<div class="got-words"></div>` : ''}
          <div class="row">
            <button class="btn" data-a="again">${ICON.replay}<span>다시</span></button>
            <button class="btn" data-a="map">${ICON.map}<span>노선도</span></button>
            <button class="btn go" data-a="next"><span>다음 역</span>${ICON.next}</button>
          </div>
        </div>
      </div>`, 'done'), (Game.chapter || CHAPTERS[0]).color);
    const show = (w) => { Img.live($('.big-pic', p), w); $('.hero-name', p).textContent = w.word; };
    if (hero) show(hero); else $('.big-pic', p).innerHTML = catSVG();
    if (words) words.forEach(w => {
      const d = el('button', w === hero ? 'on' : ''); Img.word(d, w); $('.got-words', p).appendChild(d);
      d.addEventListener('click', () => { Sfx.tap(); $$('.got-words button', p).forEach(x => x.classList.toggle('on', x === d)); show(w); Speech.seq([{ word: w.id }]); });
    });
    if (!title) { Sfx.fanfare(); confetti(30); Speech.seq([{ say: stars === 3 ? 'resPerfect' : stars === 2 ? 'resGreat' : 'resGood', lang: 'both' }]); }
    $$('[data-a]', p).forEach(b => b.addEventListener('click', () => { Sfx.tap(); Overlay.close(); cb[b.dataset.a](); }));
  },
};
