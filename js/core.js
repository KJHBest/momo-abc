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
  load() {
    try { this.d = JSON.parse(localStorage.getItem(this.key)) || {}; } catch (e) { this.d = {}; }
    this.d.stars = this.d.stars || {};
    this.d.words = this.d.words || {};
    this.d.settings = Object.assign({ rate: 'normal', korean: 'voice', sfx: true }, this.d.settings || {});
    const k = this.d.settings.korean; // 예전 버전(true/false) 호환
    if (k === true) this.d.settings.korean = 'voice'; else if (k === false) this.d.settings.korean = 'off';
  },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) { } },
  stars(id) { return this.d.stars[id] || 0; },
  setStars(id, n) { if (n > this.stars(id)) { this.d.stars[id] = n; this.save(); } },
  hasWord(id) { return !!this.d.words[id]; },
  addWord(id) { if (!this.d.words[id]) { this.d.words[id] = Date.now(); this.save(); } },
  reset() { this.d = { stars: {}, words: {}, settings: this.d.settings }; this.save(); },
  get set() { return this.d.settings; },
};

/* ---------- 이미지 (없으면 이모지) ---------- */
const Img = {
  st: {},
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
  /** 컨테이너에 이모지를 먼저 넣고, 이미지가 있으면 교체 */
  fill(box, kind, id, emoji, cls = '') {
    box.classList.add('pic');
    box.innerHTML = `<span class="emo">${emoji || '❔'}</span>`;
    this.probe(this.url(kind, id)).then(im => {
      if (!im) return;
      const i = el('img', cls); i.src = im.src; i.alt = id; i.draggable = false;
      box.innerHTML = ''; box.appendChild(i); box.classList.add('has-img');
    });
    return box;
  },
  word(box, w) { return this.fill(box, 'words', w.id, w.emoji); },
  /** 흰 배경 자동 제거(고양이용) → dataURL 또는 null */
  cut: {},
  cutout(src) {
    if (!this.cut[src]) {
      this.cut[src] = this.probe(src).then(im => {
        if (!im) return null;
        if (!CONFIG.catAutoCutout) return im.src;
        try { return whiteToAlpha(im); } catch (e) { return im.src; }
      });
    }
    return this.cut[src];
  },
};
function whiteToAlpha(im) {
  const scale = Math.min(1, 640 / Math.max(im.naturalWidth, im.naturalHeight));
  const w = Math.round(im.naturalWidth * scale), h = Math.round(im.naturalHeight * scale);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h); const p = data.data;
  const bg = new Uint8Array(w * h);
  const isBg = (i) => { const a = p[i * 4 + 3]; if (a < 16) return true; const r = p[i * 4], gg = p[i * 4 + 1], b = p[i * 4 + 2]; return r > 228 && gg > 228 && b > 222 && Math.max(r, gg, b) - Math.min(r, gg, b) < 26; };
  const q = [];
  for (let x = 0; x < w; x++) { q.push(x, (h - 1) * w + x); }
  for (let y = 0; y < h; y++) { q.push(y * w, y * w + w - 1); }
  while (q.length) {
    const i = q.pop();
    if (bg[i] || !isBg(i)) continue;
    bg[i] = 1;
    const x = i % w, y = (i / w) | 0;
    if (x > 0) q.push(i - 1); if (x < w - 1) q.push(i + 1);
    if (y > 0) q.push(i - w); if (y < h - 1) q.push(i + w);
  }
  for (let i = 0; i < w * h; i++) {
    if (bg[i]) { p[i * 4 + 3] = 0; continue; }
    const x = i % w, y = (i / w) | 0;
    const edge = (x > 0 && bg[i - 1]) || (x < w - 1 && bg[i + 1]) || (y > 0 && bg[i - w]) || (y < h - 1 && bg[i + w]);
    if (edge) { const br = (p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 3; if (br > 190) p[i * 4 + 3] = Math.min(p[i * 4 + 3], Math.max(60, (255 - br) * 3)); }
  }
  g.putImageData(data, 0, 0);
  return c.toDataURL('image/png');
}

/* ---------- 효과음 (WebAudio 합성, 파일 불필요) ---------- */
const Sfx = {
  ctx: null,
  unlock() {
    if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) this.ctx = new C(); }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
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
    if (!this.bufs[p]) {
      this.bufs[p] = fetch(`${CONFIG.base}audio/${p}.mp3`)
        .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(ab => new Promise((res, rej) => { Sfx.unlock(); Sfx.ctx.decodeAudioData(ab, res, rej); }))
        .catch(() => null);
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
    if (it.snd !== undefined) return it.snd ? [[`en/snd/${it.snd}`, SOUND[it.snd] || it.snd, 'en', 0.9]] : [];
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
    for (const it of items) {
      if (my !== this.token) return false;
      if (it && it.pause) { await sleep(it.pause); continue; }
      const parts = this._expand(it);
      for (let k = 0; k < parts.length; k++) {
        if (my !== this.token) return false;
        if (k) await sleep(180);
        const [path, text, lang, rateMul] = parts[k];
        await this._play(path, text, lang, my, rateMul || 1);
      }
    }
    return my === this.token;
  },
  say(text, lang = 'en', rate = 1) { return this.seq([{ t: text, lang, rate }]); },
  sound(key) { return this.seq([{ snd: key }], { keep: true }); },
  word(id) { return this.seq([{ word: id }], { keep: true }); },
};

/* ---------- 작은 효과 ---------- */
function confetti(n = 24, root = document.body) {
  const em = ['⭐', '✨', '🎉', '💖', '🌟', '🎈'];
  for (let i = 0; i < n; i++) {
    const s = el('div', 'confetti', pick(em));
    s.style.left = (10 + Math.random() * 80) + 'vw';
    s.style.setProperty('--dx', (Math.random() * 40 - 20) + 'vw');
    s.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
    s.style.animationDelay = (Math.random() * 0.3) + 's';
    s.style.fontSize = (3 + Math.random() * 3) + 'vmin';
    root.appendChild(s); setTimeout(() => s.remove(), 2200);
  }
}
function toast(text, ms = 1800) {
  const t = $('#toast'); t.textContent = text; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

