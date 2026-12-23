/* =========================================================
   core: 유틸, 저장, 이미지, 소리(효과음 + 음성)
   ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function seeded(seedStr) {
  let h = 2166136261;
  for (const ch of seedStr) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
}

/* ---------- 단어 도우미 ---------- */
function wordOf(id) { const w = WORDS[id]; if (!w) console.warn('missing word', id); return w; }
/** 소리 조각: [{t:'sh', s:'sh'(소리키) | '' (묵음)}] */
function tilesOf(w) {
  if (w.g) {
    return w.g.split(' ').map(tok => {
      const [t, s] = tok.split('=');
      return { t, s: s === undefined ? t : s };
    });
  }
  const out = []; const word = w.word.replace(/-/g, '');
  let i = 0;
  while (i < word.length) {
    const g = GRAPHEMES.find(g => word.startsWith(g, i));
    const t = g || word[i];
    out.push({ t, s: t });
    i += t.length;
  }
  return out;
}
/** 강조할 글자 위치 */
function hlMask(word, hl, mode) {
  const m = new Array(word.length).fill(false);
  if (!hl) return m;
  for (const p of hl) {
    if (mode === 'first') { if (word.toLowerCase().startsWith(p)) for (let k = 0; k < p.length; k++) m[k] = true; continue; }
    let i = word.toLowerCase().indexOf(p);
    while (i >= 0) { for (let k = 0; k < p.length; k++) m[i + k] = true; i = word.toLowerCase().indexOf(p, i + 1); }
  }
  return m;
}
function wordHTML(word, mask) {
  return word.split('').map((c, i) => mask[i] ? `<b class="hl">${c}</b>` : `<span>${c}</span>`).join('');
}

/* ---------- 저장 ---------- */
const Store = {
  key: 'momo-abc-v1',
  d: null,
  /** 저장된 값이 이상해도(손상·옛 버전) 게임은 언제나 켜지도록 하나씩 확인 */
  load() {
    const obj = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    let d; try { d = obj(JSON.parse(localStorage.getItem(this.key))); } catch (e) { d = {}; }
    const stars = {}, words = {}, st = obj(d.settings), set = { rate: 'normal', korean: 'voice', sfx: true, music: true, quality: 'auto' };
    for (const [k, v] of Object.entries(obj(d.stars))) { const n = Math.round(Number(v)); if (n > 0) stars[k] = Math.min(3, n); }
    for (const [k, v] of Object.entries(obj(d.words))) if (v) words[k] = Number(v) || 1;
    if (st.korean === true) st.korean = 'voice'; else if (st.korean === false) st.korean = 'off'; // 예전 버전(true/false) 호환
    const OK = { rate: ['slow', 'normal'], korean: ['voice', 'text', 'off'], sfx: [true, false], music: [true, false], quality: ['auto', 'high', 'low'] };
    for (const k in OK) if (OK[k].includes(st[k])) set[k] = st[k];
    this.d = Object.assign({}, d, { stars, words, settings: set });
  },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) { } },
  stars(id) { return this.d.stars[id] || 0; },
  setStars(id, n) { if (n > this.stars(id)) { this.d.stars[id] = n; this.save(); } },
  hasWord(id) { return !!this.d.words[id]; },
  addWord(id) { if (!this.d.words[id]) { this.d.words[id] = Date.now(); this.save(); } },
  reset() { this.d = { stars: {}, words: {}, settings: this.d.settings }; this.save(); },
  get set() { return this.d.settings; },
};

/* ---------- 3D 모듈 기다리기 ----------
   js/scene3d.js 가 늦게 오거나 아예 못 올 수도 있으므로 여기로만 확인합니다. 못 쓰면 null */
const Boot = {
  _wait(name, ready) {
    return this['_' + name] || (this['_' + name] = new Promise(res => {
      const t0 = performance.now(); let after = 0;
      const look = () => {
        if (window[name]) return res(window[name]);
        if (window._no3D) return res(null);
        if (window._3dLoaded && !after) after = performance.now();             // 파일은 왔는데 실행 중 오류
        // 너무 오래 걸림: 이번에는 포기하되, 늦게라도 도착하면 다음 번에 쓸 수 있게 기억하지 않음
        if ((after && performance.now() - after > 4000) || performance.now() - t0 > 60000) { delete this['_' + name]; return res(null); }
        setTimeout(look, 60);
      };
      if (window[ready] && window[ready].then) window[ready].then(() => res(window[name] || null), () => res(null));
      look();
    }));
  },
  scene() { return this._wait('Scene3D', 'Scene3DReady'); },
  studio() { return this._wait('Studio3D', 'Studio3DReady'); },
  /** 글꼴이 다 온 뒤에 간판·동전 글자를 그리도록 (최대 2.5초만 기다림) */
  fonts() {
    if (!this._fonts) this._fonts = (async () => {
      const l = document.getElementById('fontCss'); if (l && !l.sheet) await new Promise(r => { l.addEventListener('load', r); l.addEventListener('error', r); });
      await Promise.all([['700 40px Andika', 'Aa'], ['40px Jua', '가'], ['40px Bungee', 'A']].map(a => document.fonts.load(...a)));
    })().catch(() => { });
    return Promise.race([this._fonts, sleep(2500)]);
  },
};

/* ---------- 그림: 내 PNG(images.json 에 적힌 것) → 3D 모형 사진 → 이모지 ---------- */
const Img = {
  st: {}, th: {}, jobs: [], on: false,
  url(kind, id) { return `${CONFIG.base}${kind}/${id}.${CONFIG.imgExt}`; },
  probe(src) {
    if (!this.st[src]) {
      this.st[src] = new Promise(res => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = src;
      });
    }
    return this.st[src];
  },
  /** 넣어 둔 PNG 목록 (assets/images.json: {"files":["words/apple.png", …]}). 여기 없는 파일은 찾지도 않음 → 404 없음 */
  files() {
    if (!this._files) this._files = fetch(CONFIG.base + 'images.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {})
      .then(j => new Set((j.files || []).map(f => f.replace(/\.\w+$/, '')))).catch(() => new Set());
    return this._files;
  },
  async custom(kind, id) { return (await this.files()).has(`${kind}/${id}`) ? this.probe(this.url(kind, id)) : null; },
  /** 3D 모형 사진. 한 장씩 차례로 찍어서 화면이 멈추지 않게. alive() 가 거짓이 된 칸(지나간 화면)은 건너뜀 */
  thumb(id, alive) {
    if (this.th[id]) return Promise.resolve(this.th[id]);
    return new Promise(res => { this.jobs.push({ id, alive, res }); this.pump(); });
  },
  async pump() {
    if (this.on) return; this.on = true;
    const S = await Boot.studio(); if (S && S.ready) await S.ready;
    while (this.jobs.length) {
      const j = this.jobs.shift(); if (j.alive && !j.alive()) { j.res(null); continue; }
      if (S && !this.th[j.id]) { try { this.th[j.id] = await S.thumb(j.id, 320) || null; } catch (e) { console.warn('thumb', j.id, e); } await new Promise(r => setTimeout(r)); }
      j.res(this.th[j.id] || null);
    }
    this.on = false;
  },
  put(box, src, alt, cls) {
    const i = el('img'); i.src = src; i.alt = alt; i.draggable = false;
    box.innerHTML = ''; box.appendChild(i); box.classList.remove('wait', 'emoji'); box.classList.add(cls);
  },
  emoji(box, emoji) { box.classList.remove('wait'); box.classList.add('emoji'); box.innerHTML = `<span class="emo">${emoji || '?'}</span>`; },
  /** 단어 그림 채우기 (작은 칸·퀴즈·도감) */
  word(box, w) {
    const my = box._img = {}; box.classList.add('pic', 'wait'); box.innerHTML = '';
    (async () => {
      const im = await this.custom('words', w.id); if (box._img !== my) return;
      if (im) return this.put(box, im.src, w.word, 'has-img');
      const u = await this.thumb(w.id, () => box._img === my && box.isConnected); if (box._img !== my || !box.isConnected) return;
      if (u) this.put(box, u, w.word, 'toy'); else this.emoji(box, w.emoji);
    })();
    return box;
  },
  /** 손가락으로 돌려 보는 큰 모형. 창이 닫히면(Overlay) 저절로 멈춤 */
  live(box, w) {
    const my = box._img = {}; if (box._live) { box._live.stop(); box._live = null; }
    box.classList.add('pic', 'wait'); box.innerHTML = '';
    (async () => {
      const im = await this.custom('words', w.id); if (box._img !== my) return;
      if (im) return this.put(box, im.src, w.word, 'has-img');
      const S = await Boot.studio(); if (S && S.ready) await S.ready;
      if (box._img !== my || !box.isConnected) return;
      if (!S || (S.has && !S.has(w.id))) return this.word(box, w);
      try {
        const a = S.live(box, w.id); box._live = a; box.classList.remove('wait'); box.classList.add('live');
        const hint = el('div', 'spin-hint', ICON.spin); box.appendChild(hint);
        box.addEventListener('pointerdown', () => hint.classList.add('off'), { once: true });
        Overlay.clean.push(() => { a.stop(); if (box._live === a) box._live = null; });
      } catch (e) { console.warn('live', w.id, e); this.word(box, w); }
    })();
    return box;
  },
};

/** 노선 색 → 버튼·간판에 쓸 진한 색/연한 색/글자색 */
function lineVars(e, color) {
  const n = parseInt(color.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255];
  const mix = (t, k) => '#' + c.map((v, i) => Math.round(v + (t[i] - v) * k).toString(16).padStart(2, '0')).join('');
  const lum = (c[0] * .299 + c[1] * .587 + c[2] * .114) / 255;
  const v = { '--c': color, '--cd': mix([20, 16, 40], .32), '--cl': mix([255, 251, 240], .72), '--cs': mix([255, 251, 240], .45), '--ct': lum > .66 ? '#1d1a26' : '#ffffff' };
  for (const k in v) e.style.setProperty(k, v[k]);
  return e;
}

/* ---------- 효과음 (WebAudio 합성, 파일 불필요) ---------- */
const Sfx = {
  ctx: null,
  /** 소리 켜기. 손가락이 닿을 때마다 불러도 됨: 전화·잠금·앱 전환 뒤에 끊긴 소리(interrupted)도 되살림 */
  unlock() {
    if (document.hidden) return;
    if (!this.ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } // iPad 무음 모드에서도 파닉스 소리가 나게 (Safari 16.4+)
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C();
    }
    if (this.ctx.state !== 'running') { const p = this.ctx.resume(); if (p && p.catch) p.catch(() => { }); }
  },
  /** 화면을 눌렀는데도 1초 넘게 소리가 안 살아나면 새로 만들기 (받아 둔 녹음은 그대로 씀) */
  touch() {
    this.unlock(); const c = this.ctx; if (!c || c.state === 'running') return;
    clearTimeout(this._rv); this._rv = setTimeout(() => {
      if (document.hidden || this.ctx !== c || c.state === 'running') return;
      this.ctx = null; try { const p = c.close(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
      this.unlock(); if (window.Music && Music.reset) Music.reset();
    }, 1200);
  },
  tone(freq, dur, type = 'sine', vol = 0.18, when = 0, slide = 0) {
    if (!this.ctx || !Store.set.sfx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.05);
  },
  pop() { this.tone(520, 0.12, 'sine', 0.2, 0, 1.8); },
  tap() { this.tone(880, 0.06, 'triangle', 0.08); },
  step() { this.tone(180 + Math.random() * 40, 0.05, 'triangle', 0.05); },
  good() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.18, 'sine', 0.16, i * 0.09)); },
  bad() { this.tone(220, 0.22, 'square', 0.06, 0, 0.7); },
  collect() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.12, i * 0.07)); },
  fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.14, i * 0.12)); },
  coin(n = 1) { const f = 880 * Math.pow(2, Math.min(n, 12) / 12); this.tone(f, 0.07, 'square', 0.035); this.tone(f * 1.5, 0.16, 'triangle', 0.1, 0.06); },
  neon() { [0, 0.09, 0.16, 0.3].forEach((t, i) => this.tone(110 + i * 8, 0.05, 'sawtooth', 0.035, t)); this.tone(523, 0.5, 'triangle', 0.08, 0.36); this.tone(784, 0.6, 'sine', 0.08, 0.42); },
  door() { this.tone(988, 0.2, 'sine', 0.09); this.tone(784, 0.34, 'sine', 0.09, 0.2); },
  whoosh() { this.tone(300, 0.3, 'sawtooth', 0.03, 0, 3); },
};

/* ---------- 음성: Qwen3-TTS 녹음(있으면) → 없으면 기기 음성(Web Speech) ----------
   녹음 파일은 assets/audio/manifest.json 에 적힌 것만 재생 (404 없음).
   Web Audio 로 재생해서 iPad 에서도 첫 터치 이후엔 자유롭게 재생됨. */
const Speech = {
  voices: { en: null, ko: null },
  token: 0,
  man: null,
  bufs: {},
  /** 지금 말하는 중인지: seq() 가 시작해서 끝나거나 stop() 될 때까지 (쉬는 틈·기기 음성 포함) */
  _t: { k: -1, n: 0 },
  get talking() { return this._t.k === this.token && this._t.n > 0; },
  init() {
    this.loadManifest();
    if (!('speechSynthesis' in window)) return;
    const pickV = () => {
      const vs = speechSynthesis.getVoices();
      const en = vs.filter(v => /^en[-_]US/i.test(v.lang));
      const pref = ['Samantha', 'Ava', 'Allison', 'Susan', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Zira'];
      this.voices.en = pref.map(n => en.find(v => v.name.includes(n))).find(Boolean) || en.find(v => v.localService) || en[0] || vs.find(v => /^en/i.test(v.lang)) || null;
      const ko = vs.filter(v => /^ko/i.test(v.lang));
      this.voices.ko = ko.find(v => /Yuna|유나/.test(v.name)) || ko[0] || null;
    };
    pickV();
    speechSynthesis.onvoiceschanged = pickV;
  },
  async loadManifest() {
    try {
      const r = await fetch(`${CONFIG.base}audio/manifest.json`, { cache: 'no-cache' });
      if (r.ok) this.man = new Set((await r.json()).files || []);
    } catch (e) { }
  },
  has(p) { return !!(this.man && this.man.has(p)); },
  /** 녹음 파일 미리 받아 두기 */
  load(p) {
    if (!this.has(p)) return Promise.resolve(null);
    const hit = this.bufs[p]; if (hit) { delete this.bufs[p]; return this.bufs[p] = hit; } // 방금 쓴 것이 맨 뒤
    {
      this.bufs[p] = fetch(`${CONFIG.base}audio/${p}.mp3`)
        .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(ab => new Promise((res, rej) => { Sfx.unlock(); Sfx.ctx.decodeAudioData(ab, res, rej); }))
        .catch(() => { delete this.bufs[p]; return null; }); // 실패는 기억하지 않음 → 다음에 다시 받기
      const k = Object.keys(this.bufs); if (k.length > 120) delete this.bufs[k[0]]; // 오래 안 쓴 소리부터 비움 (약 20MB 까지만)
    }
    return this.bufs[p];
  },
  preload(paths) { paths.forEach(p => this.load(p)); },
  async duration(p) { const b = await this.load(p); return b ? b.duration : 0; },
  koVoice() { return Store.set.korean === 'voice'; },
  koText() { return Store.set.korean !== 'off'; },
  rate() { return Store.set.rate === 'slow' ? 0.62 : 0.82; },
  stop() {
    this.token++;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    if (this.cur) { try { this.cur.stop(); } catch (e) { } this.cur = null; }
  },
  _say(text, lang = 'en', rateMul = 1) {
    return new Promise(res => {
      if (!('speechSynthesis' in window) || !text) return res();
      const u = new SpeechSynthesisUtterance(text);
      const v = this.voices[lang]; if (v) u.voice = v;
      u.lang = lang === 'ko' ? 'ko-KR' : 'en-US';
      u.rate = this.rate() * rateMul; u.pitch = lang === 'en' ? 1.12 : 1.05;
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      u.onend = fin; u.onerror = fin;
      setTimeout(fin, 900 + text.length * 160); // 안전장치
      speechSynthesis.speak(u);
    });
  },
  /** 녹음 재생. 재생했으면 true, 녹음이 없으면 false */
  async _clip(p, my) {
    if (!this.has(p)) return false;
    Sfx.unlock();
    const buf = await this.load(p);
    if (!buf || !Sfx.ctx) return false;
    if (my !== this.token) return true;
    return new Promise(res => {
      const src = Sfx.ctx.createBufferSource(); src.buffer = buf;
      if (Store.set.rate === 'slow') src.playbackRate.value = 0.9;
      src.connect(Sfx.ctx.destination);
      this.cur = src;
      let done = false; const fin = () => { if (!done) { done = true; if (this.cur === src) this.cur = null; res(true); } };
      src.onended = fin;
      setTimeout(fin, buf.duration * 1150 + 400); // 안전장치
      src.start();
    });
  },
  /** 녹음 있으면 녹음, 없으면 TTS */
  async _play(path, text, lang, my, rateMul) {
    if (await this._clip(path, my)) return;
    if (my !== this.token) return;
    await this._say(text, lang, rateMul);
  },
  /** 항목 하나를 [경로, 대체문장, 언어] 목록으로 풀기 */
  _expand(it) {
    if (typeof it === 'string') return [[null, it, 'en']];
    if (it.snd !== undefined) { // 녹음이 없으면 건너뜀: 기기 음성은 자음 하나를 '비'·'에스'처럼 이름으로 읽어 버림 (at·ig 같은 끝소리만 허용)
      const rime = typeof RIMES !== 'undefined' && RIMES.includes(it.snd);
      return it.snd && (rime || this.has(`en/snd/${it.snd}`)) ? [[`en/snd/${it.snd}`, rime ? it.snd : '', 'en', 0.9]] : [];
    }
    if (it.word) { const w = WORDS[it.word]; return [[`en/word/${it.word}`, w ? w.word.replace(/-/g, ' ') : it.word, 'en']]; }
    if (it.ko) { const w = WORDS[it.ko]; return this.koVoice() && w ? [[`ko/word/${it.ko}`, w.ko, 'ko']] : []; }
    if (it.letter) return [[`en/letter/${it.letter}`, LETTER_NAME[it.letter], 'en']];
    if (it.say) {
      const [en, ko] = voiceText(it.say); const lang = it.lang || 'en'; const out = [];
      if (lang !== 'ko') out.push([`en/say/${it.say}`, en, 'en']);
      if (lang !== 'en' && this.koVoice() && ko) out.push([`ko/say/${it.say}`, ko, 'ko']);
      return out;
    }
    if (it.clip) return (it.lang === 'ko' && !this.koVoice()) ? [] : [[it.clip, it.t, it.lang || 'en']];
    if (it.t) return [[null, it.t, it.lang || 'en', it.rate]];
    return [];
  },
  /** 순서대로 말하기.
   *  항목: 'text' | {t, lang} | {pause:ms} | {snd:'sh'} | {word:id} | {ko:id} | {letter:'b'}
   *        | {say:key, lang:'en'|'ko'|'both'} | {clip:'en/story/hat_1', t, lang} */
  async seq(items, opt = {}) {
    if (!opt.keep) this.stop();
    const my = this.token;
    if (this._t.k !== my) this._t = { k: my, n: 0 };
    const t = this._t; t.n++;
    try {
      for (const it of items) {
        if (my !== this.token) return false;
        if (it && it.pause) { await sleep(it.pause); continue; }
        const parts = this._expand(it);
        for (let k = 0; k < parts.length; k++) {
          if (my !== this.token) return false;
          if (k) await sleep(180);
          if (my !== this.token) return false;
          const [path, text, lang, rateMul] = parts[k];
          await this._play(path, text, lang, my, rateMul || 1);
        }
      }
      return my === this.token;
    } finally { t.n--; }
  },
  say(text, lang = 'en', rate = 1) { return this.seq([{ t: text, lang, rate }]); },
  sound(key) { return this.seq([{ snd: key }], { keep: true }); },
  word(id) { return this.seq([{ word: id }], { keep: true }); },
};

/* ---------- 작은 효과 ---------- */
function confetti(n = 24, root = $('#app')) {
  const cols = ['#ffc629', '#ee4d3f', '#3f8fe0', '#2fae66', '#ff8fc0', '#ffffff'];
  for (let i = 0; i < n; i++) {
    const star = i % 4 === 0, s = el('div', 'confetti' + (star ? ' st' : ''), star ? ICON.star : '');
    s.style.left = (6 + Math.random() * 88) + 'vw';
    s.style.setProperty('--dx', (Math.random() * 40 - 20) + 'vw');
    s.style.setProperty('--rot', (Math.random() * 1080 - 540) + 'deg');
    s.style.setProperty('--k', pick(cols));
    s.style.animationDelay = (Math.random() * 0.35) + 's';
    root.appendChild(s); setTimeout(() => s.remove(), 2600);
  }
}
function toast(text, ms = 1800) {
  const t = $('#toast'); t.textContent = text; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

