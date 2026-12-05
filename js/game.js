/* =========================================================
   game: 화면 전환, 챕터/스테이지 지도, 걷기 장면, 도감, 설정
   ========================================================= */

const Game = {
  chapter: null,
  stage: null,

  init() {
    Store.load();
    Speech.init();
    // 첫 터치에 오디오 잠금 해제 (iPad 필수)
    const unlock = () => { Sfx.unlock(); if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } document.removeEventListener('pointerdown', unlock); };
    document.addEventListener('pointerdown', unlock);
    document.addEventListener('gesturestart', e => e.preventDefault());
    document.addEventListener('contextmenu', e => e.preventDefault());

    $$('[data-go]').forEach(b => b.addEventListener('click', () => { Sfx.tap(); this.show(b.dataset.go); }));
    $('#btnStart').addEventListener('click', () => { Sfx.pop(); this.show('chapters'); Speech.seq([{ say: 'start', lang: 'both' }]); });
    $('#btnBook').addEventListener('click', () => { Sfx.tap(); Book.open(); });
    $('#btnSettings').addEventListener('click', () => { Sfx.tap(); Settings.open(); });

    // 타이틀 그림
    Img.probe(Img.url('ui', 'title')).then(im => { if (im) { const b = $('.title-bg'); b.style.backgroundImage = `url("${im.src}")`; b.classList.add('has-img'); } });
    CatLook.into($('.title-cat'), 'cat_idle');

    Scene.init();
    Story.init();
  },

  show(id) {
    if (id !== 'scene') Scene.stop();
    Speech.stop();
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    if (id === 'chapters') this.renderChapters();
    if (id === 'stages') this.renderStages();
  },

  chapterStars(ch) {
    const got = ch.stages.reduce((n, s) => n + Store.stars(s.id), 0);
    return [got, ch.stages.length * 3];
  },

  renderChapters() {
    const list = $('.chapter-list'); list.innerHTML = '';
    let total = 0;
    CHAPTERS.forEach(ch => {
      const [got, max] = this.chapterStars(ch); total += got;
      const b = el('button', 'chapter');
      b.style.setProperty('--c', ch.color);
      const cover = el('div', 'cover');
      Img.fill(cover, 'ui', 'cover_' + ch.id, ch.emoji);
      b.appendChild(cover);
      b.appendChild(el('div', 'info', `<div class="en">${ch.title}</div><div class="ko">${ch.ko}</div><div class="desc">${ch.desc}</div>`));
      b.appendChild(el('div', 'prog', `⭐ ${got}/${max}`));
      b.addEventListener('click', () => { Sfx.pop(); this.chapter = ch; this.show('stages'); });
      list.appendChild(b);
    });
    $('#chapters .total-stars').textContent = '⭐ ' + total;
  },

  renderStages() {
    const ch = this.chapter;
    $('#stages .stage-title').innerHTML = `${ch.emoji} ${ch.ko}`;
    const [got, max] = this.chapterStars(ch);
    $('#stages .chapter-stars').textContent = `⭐ ${got}/${max}`;
    const path = $('.stage-path'); path.innerHTML = '';
    const sc = $('.stage-scroll');
    const H = sc.clientHeight, vm = Math.min(innerWidth, innerHeight) / 100;
    const gap = 22 * vm, x0 = 16 * vm;
    const pts = ch.stages.map((s, i) => [x0 + i * gap, H * (i % 2 ? 0.66 : 0.38) + (i % 4 === 3 ? -H * 0.05 : 0)]);
    const W = pts[pts.length - 1][0] + x0;
    path.style.width = W + 'px';

    // 점선 길
    const d = pts.map((p, i) => {
      if (!i) return `M${p[0]} ${p[1]}`;
      const q = pts[i - 1], mx = (q[0] + p[0]) / 2;
      return `C${mx} ${q[1]} ${mx} ${p[1]} ${p[0]} ${p[1]}`;
    }).join(' ');
    path.insertAdjacentHTML('beforeend', `<svg class="trail" width="${W}" height="${H}"><path d="${d}" fill="none" stroke="#fff" stroke-width="${3.2 * vm}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${ch.color}" stroke-width="${1.2 * vm}" stroke-dasharray="${2 * vm} ${2 * vm}" stroke-linecap="round"/></svg>`);

    const nextIdx = Math.max(0, ch.stages.findIndex(s => !Store.stars(s.id)));
    ch.stages.forEach((s, i) => {
      const st = Store.stars(s.id);
      const n = el('button', 'node' + (st ? ' done' : '') + (i === nextIdx ? ' next' : ''));
      n.style.left = pts[i][0] + 'px'; n.style.top = pts[i][1] + 'px';
      n.style.setProperty('--c', ch.color);
      const isEmoji = ch.type === 'story';
      const cls = isEmoji ? 'emoji' : (s.label.length > 3 ? 'small' : '');
      n.innerHTML = `<span class="lbl ${cls}">${s.label}</span>` + (s.ko && ch.type !== 'alphabet' ? `<span class="sub">${isEmoji ? s.ko : s.ko}</span>` : '') +
        `<span class="st">${'⭐'.repeat(st)}${'<span style="opacity:.25">⭐</span>'.repeat(3 - st)}</span>`;
      if (i === nextIdx) { const h = el('div', 'here'); CatLook.into(h, 'cat_idle'); n.appendChild(h); }
      n.addEventListener('click', () => { Sfx.pop(); this.play(ch, s); });
      path.appendChild(n);
    });
    // 현재 위치로 스크롤
    requestAnimationFrame(() => { sc.scrollLeft = Math.max(0, pts[nextIdx][0] - sc.clientWidth * 0.4); });
  },

  play(ch, s) {
    this.chapter = ch; this.stage = s;
    if (ch.type === 'story') { this.show('story'); Story.open(s); }
    else { this.show('scene'); Scene.start(ch, s); }
  },

  nextStage() {
    const ch = this.chapter, i = ch.stages.indexOf(this.stage);
    if (i < ch.stages.length - 1) this.play(ch, ch.stages[i + 1]);
    else { const ci = CHAPTERS.indexOf(ch); if (ci < CHAPTERS.length - 1) { this.chapter = CHAPTERS[ci + 1]; this.show('stages'); } else this.show('chapters'); }
  },
};

/* ---------- 고양이 그림 (이미지 or SVG) ---------- */
const CatLook = {
  srcs: {},
  async get(pose) {
    if (!(pose in this.srcs)) this.srcs[pose] = await Img.cutout(Img.url('cat', pose));
    return this.srcs[pose];
  },
  async into(box, pose) {
    box.innerHTML = catSVG();
    const s = await this.get(pose);
    if (s) { box.innerHTML = ''; const i = el('img'); i.src = s; i.draggable = false; box.appendChild(i); }
  },
};

/* =========================================================
   걷기 장면
   ========================================================= */
const Scene = {
  root: null, running: false,
  init() {
    this.root = $('#scene');
    this.world = $('#scene .world');
    this.things = $('#scene .things');
    this.catEl = $('#scene .cat');
    this.catBody = $('#scene .cat-body');
    this.bubbleEl = $('#scene .cat .bubble');
    this.root.addEventListener('pointerdown', e => this.onTap(e));
    $('#sceneBack').addEventListener('click', () => { Sfx.tap(); Game.show('stages'); });
    $('#sceneTitle').addEventListener('click', () => this.sayTitle());
    addEventListener('resize', () => { if (this.running) this.layout(); });
  },

  start(ch, s) {
    this.ch = ch; this.s = s;
    this.biome = BIOMES[s.biome] || BIOMES.meadow;
    this.words = s.words.map(wordOf).filter(Boolean);
    this.got = new Set();
    this.busy = false;
    this.lastAct = performance.now();
    this.root.classList.toggle('dark', !!this.biome.dark);
    this.root.classList.remove('has-bg');
    $('#scene .sky').style.background = `linear-gradient(${this.biome.sky[0]}, ${this.biome.sky[1]})`;
    $('#scene .ground').style.background = this.biome.ground;
    $('#sceneTitle').innerHTML = ch.type === 'alphabet' ? `${s.letter.toUpperCase()} ${s.letter}` : `${s.label}<small>${s.ko || ''}</small>`;

    this.layout(true);
    this.loadCat();
    this.running = true;
    this.t0 = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(t => this.tick(t));

    // 이 스테이지 녹음 미리 받기
    Speech.preload(s.words.flatMap(id => [`en/word/${id}`, `ko/word/${id}`]));
    Speech.preload([...new Set(this.words.flatMap(w => tilesOf(w).map(t => `en/snd/${t.s}`)))]);
    if (s.letter) Speech.preload([`en/letter/${s.letter}`, `en/snd/${s.letter}`, `en/say/qFirst_${s.letter}`, `ko/say/qFirst_${s.letter}`]);

    setTimeout(() => {
      if (!this.running) return;
      this.sayTitle(true);
      this.bubble(ch.type === 'alphabet' ? '그림을 눌러 봐!' : '소리를 모아 보자!', 2600);
    }, 500);
  },

  stop() { this.running = false; cancelAnimationFrame(this.raf); this.hideHint(); },

  layout(fresh) {
    const vw = this.root.clientWidth, vh = this.root.clientHeight;
    this.vw = vw; this.vh = vh;
    const vm = Math.min(vw, vh) / 100;
    this.catW = vh * 0.34; this.catH = this.catW * 190 / 230;
    this.catEl.style.setProperty('--cw', this.catW + 'px');
    this.catEl.style.setProperty('--ch', this.catH + 'px');
    const objS = Math.min(vh * 0.27, vw * 0.2);
    const spacing = Math.max(vw * 0.36, objS * 1.7);
    const first = vw * 0.62;
    this.objX = this.words.map((w, i) => first + i * spacing);
    this.giftX = first + this.words.length * spacing + vw * 0.04;
    this.W = this.giftX + vw * 0.32;
    this.world.style.width = this.W + 'px';
    if (fresh) { this.catX = vw * 0.32; this.targetX = this.catX; this.camX = 0; this.face = 1; }

    // 단어 표지판
    this.things.innerHTML = '';
    const groundH = vh * 0.09;
    const sign = el('div', 'sign');
    sign.style.left = (vw * 0.13) + 'px'; sign.style.bottom = groundH + 'px';
    if (this.ch.type === 'alphabet') sign.innerHTML = `<div class="board">${this.s.letter.toUpperCase()}${this.s.letter}<small>${LETTER_NAME[this.s.letter]}</small></div><div class="post"></div>`;
    else sign.innerHTML = `<div class="board">${this.s.label}<small>${this.s.ko || ''}</small></div><div class="post"></div>`;
    sign.dataset.act = 'sign';
    this.things.appendChild(sign);

    this.objEls = this.words.map((w, i) => {
      const o = el('div', 'obj' + (this.got.has(w.id) ? ' got' : ''));
      o.style.left = this.objX[i] + 'px'; o.style.bottom = groundH + 'px';
      o.style.setProperty('--s', objS + 'px');
      o.style.setProperty('--post', (vh * (i % 2 ? 0.14 : 0.2)) + 'px');
      o.style.setProperty('--d', (i * 0.4) + 's');
      const bub = el('div', 'bub'); Img.word(bub, w);
      o.appendChild(bub); o.appendChild(el('div', 'post'));
      o.appendChild(el('div', 'spark', '✨')); o.appendChild(el('div', 'check', '✓'));
      o.dataset.act = 'word'; o.dataset.i = i;
      this.things.appendChild(o);
      return o;
    });
    const gift = el('div', 'gift' + (this.allGot() ? ' open' : ''), `<div class="box">🎁</div><div class="tag">Quiz!</div>`);
    gift.style.left = this.giftX + 'px'; gift.style.bottom = groundH + 'px'; gift.dataset.act = 'gift';
    this.things.appendChild(gift); this.giftEl = gift;

    this.renderSlots();
    this.buildBackdrop();
    this.place();
  },

  renderSlots() {
    const box = $('#scene .slots'); box.innerHTML = '';
    this.words.forEach(w => {
      const s = el('div', 'slot' + (this.got.has(w.id) ? ' got' : ''));
      if (this.got.has(w.id)) Img.word(s, w);
      box.appendChild(s);
    });
    box.appendChild(el('div', 'slot gift-slot' + (this.allGot() ? ' on' : ''), '🎁'));
  },

  buildBackdrop() {
    const vw = this.vw, vh = this.vh, b = this.biome;
    const far = $('#scene .far'), mid = $('#scene .mid'), clouds = $('#scene .clouds');
    const farW = vw + (this.W - vw) * 0.35 + 10;
    far.style.width = farW + 'px'; far.innerHTML = '';
    // 언덕 (그림 없을 때)
    const hills = el('div', 'hills');
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 300' preserveAspectRatio='none'><path d='M0 160 C120 60 220 60 330 140 S560 40 800 150 L800 300 L0 300Z' fill='${b.hill[0]}'/><path d='M0 220 C150 150 260 170 400 210 S650 150 800 210 L800 300 L0 300Z' fill='${b.hill[1]}'/></svg>`;
    hills.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    far.appendChild(hills);
    // 배경 그림 (있으면 좌우 반전 패널로 이어 붙임)
    Img.probe(Img.url('bg', this.s.biome)).then(im => {
      if (!im || !this.running) return;
      const pw = vh * im.naturalWidth / im.naturalHeight;
      const n = Math.ceil(farW / pw) + 1;
      for (let i = 0; i < n; i++) {
        const p = el('div', 'panel-bg' + (i % 2 ? ' flip' : ''));
        p.style.left = (i * pw - 1) + 'px'; p.style.width = (pw + 2) + 'px'; p.style.backgroundImage = `url("${im.src}")`;
        far.appendChild(p);
      }
      this.root.classList.add('has-bg');
    });
    // 중간 장식
    const midW = vw + (this.W - vw) * 0.7 + 10;
    mid.style.width = midW + 'px'; mid.innerHTML = '';
    const r = seeded(this.s.id);
    for (let x = vw * 0.05; x < midW; x += vw * (0.12 + r() * 0.14)) {
      const d = el('div', 'deco', b.deco[Math.floor(r() * b.deco.length)]);
      const big = r() > 0.5;
      d.style.left = x + 'px'; d.style.bottom = (vh * (0.1 + r() * 0.05)) + 'px';
      d.style.fontSize = (vh * (big ? 0.17 : 0.09)) + 'px'; d.style.opacity = big ? 0.95 : 0.85;
      mid.appendChild(d);
    }
    clouds.style.width = (vw + (this.W - vw) * 0.15 + 10) + 'px'; clouds.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const c = el('div', 'cloud', b.dark ? (i % 2 ? '⭐' : '✨') : '☁️');
      c.style.left = (i * vw * 0.3 + r() * vw * 0.1) + 'px'; c.style.top = (vh * (0.12 + r() * 0.18)) + 'px';
      if (b.dark) c.style.fontSize = (vh * 0.05) + 'px';
      clouds.appendChild(c);
    }
  },

  async loadCat() {
    this.catBody.innerHTML = catSVG();
    this.frames = { idle: await CatLook.get('cat_idle') };
    if (!this.running) return;
    if (this.frames.idle) {
      this.frames.w1 = await CatLook.get('cat_walk1');
      this.frames.w2 = await CatLook.get('cat_walk2');
      this.frames.happy = await CatLook.get('cat_happy');
      this.catBody.innerHTML = ''; this.catImg = el('img'); this.catImg.draggable = false; this.catImg.src = this.frames.idle;
      this.catBody.appendChild(this.catImg);
    } else this.catImg = null;
  },
  setFrame(name) {
    if (!this.catImg) return;
    const f = this.frames[name] || this.frames.idle;
    if (this.catImg.src !== f) this.catImg.src = f;
  },

  allGot() { return this.words.every(w => this.got.has(w.id)); },

  onTap(e) {
    if (!this.running || this.busy) return;
    if (e.target.closest('.hud')) return;
    this.lastAct = performance.now(); this.hideHint();
    const rect = this.root.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    const wx = sx + this.camX;
    const hit = e.target.closest('[data-act]');
    this.ring(wx, sy);
    if (hit) {
      const act = hit.dataset.act;
      if (act === 'word') {
        const i = +hit.dataset.i;
        Sfx.pop();
        this.walkTo(this.objX[i] - this.catW * 0.55, () => this.openWord(i));
      } else if (act === 'gift') {
        this.walkTo(this.giftX - this.catW * 0.6, () => this.openGift());
      } else if (act === 'sign') {
        this.sayTitle();
        this.walkTo(this.vw * 0.13 + this.catW * 0.6);
      }
      return;
    }
    Sfx.tap();
    this.walkTo(wx);
  },

  ring(wx, sy) {
    const r = el('div', 'tap-ring'); r.style.left = wx + 'px'; r.style.top = sy + 'px';
    this.world.appendChild(r); setTimeout(() => r.remove(), 500);
  },

  walkTo(x, cb) {
    this.targetX = clamp(x, this.catW * 0.5, this.W - this.catW * 0.5);
    this.onArrive = cb || null;
    if (Math.abs(this.targetX - this.catX) < 4) { this.arrive(); return; }
    this.face = this.targetX > this.catX ? 1 : -1;
    this.catEl.classList.add('walking');
  },
  arrive() {
    this.catEl.classList.remove('walking');
    this.setFrame('idle');
    const cb = this.onArrive; this.onArrive = null;
    if (cb) { this.face = 1; cb(); }
  },

  tick(t) {
    if (!this.running) return;
    const dt = Math.min(0.05, (t - (this.lt || t)) / 1000); this.lt = t;
    const speed = this.vh * 0.62;
    if (this.catEl.classList.contains('walking')) {
      const d = this.targetX - this.catX;
      const step = Math.sign(d) * Math.min(Math.abs(d), speed * dt);
      this.catX += step;
      this.walkT = (this.walkT || 0) + dt;
      if (this.walkT > 0.18) { this.walkT = 0; this.wf = !this.wf; this.setFrame(this.wf ? 'w1' : 'w2'); Sfx.step(); }
      if (Math.abs(this.targetX - this.catX) < 1) { this.catX = this.targetX; this.arrive(); }
    }
    const camT = clamp(this.catX - this.vw * 0.38, 0, this.W - this.vw);
    this.camX += (camT - this.camX) * Math.min(1, dt * 5);
    this.place();
    // 힌트
    if (!this.busy && !this.hintEl && t - this.lastAct > 7000) this.showHint();
    this.raf = requestAnimationFrame(t2 => this.tick(t2));
  },

  place() {
    this.world.style.transform = `translate3d(${-this.camX}px,0,0)`;
    $('#scene .far').style.transform = `translate3d(${-this.camX * 0.35}px,0,0)`;
    $('#scene .mid').style.transform = `translate3d(${-this.camX * 0.7}px,0,0)`;
    $('#scene .clouds').style.transform = `translate3d(${-this.camX * 0.15}px,0,0)`;
    this.catEl.style.left = this.catX + 'px';
    this.catBody.classList.toggle('flip', this.face < 0);
  },

  bubble(text, ms = 2000) {
    const b = this.bubbleEl; b.textContent = text; b.classList.add('show');
    clearTimeout(this._bt); this._bt = setTimeout(() => b.classList.remove('show'), ms);
  },
  happy() {
    this.catEl.classList.remove('happy'); void this.catEl.offsetWidth; this.catEl.classList.add('happy');
    this.setFrame('happy'); setTimeout(() => { this.catEl.classList.remove('happy'); this.setFrame('idle'); }, 1000);
  },

  showHint() {
    let target;
    const i = this.words.findIndex(w => !this.got.has(w.id));
    if (i >= 0) target = this.objEls[i]; else target = this.giftEl;
    const h = el('div', 'hint-hand', '👆');
    const r = target.getBoundingClientRect(), rr = this.root.getBoundingClientRect();
    h.style.left = (r.left - rr.left + r.width / 2 - this.vh * 0.04) + 'px';
    h.style.top = (r.bottom - rr.top - this.vh * 0.02) + 'px';
    this.root.appendChild(h); this.hintEl = h;
  },
  hideHint() { if (this.hintEl) { this.hintEl.remove(); this.hintEl = null; } this.lastAct = performance.now(); },

  sayTitle(intro) {
    const s = this.s;
    if (this.ch.type === 'alphabet') Speech.seq([{ letter: s.letter }, { pause: 150 }, { snd: s.letter }, { snd: s.letter }, ...(intro ? [{ pause: 400 }, { say: 'tapPics', lang: 'ko' }] : [])]);
    else {
      // 매직 e 는 긴 소리, 자음 이어 읽기는 두 소리를 차례로, 단어 가족(-at)은 그대로 읽기
      const MAGIC = { a_e: 'ay', i_e: 'igh', o_e: 'oa', u_e: 'yoo' };
      const key = s.id.split('-')[1];
      let items;
      if (MAGIC[key]) items = [{ say: 'magicE', lang: intro ? 'both' : 'en' }, { pause: 150 }, { snd: MAGIC[key] }];
      else if (SOUND[key]) items = [{ snd: key }, { pause: 150 }, { snd: key }];
      else if (this.ch.id === 'blend') items = [{ snd: key[0] }, { snd: key[1] }, { pause: 150 }, { snd: key[0] }, { snd: key[1] }];
      else items = [{ t: key }];
      if (intro) {
        items.push({ pause: 400 });
        if (this.ch.id === 'digraph') items.push({ say: 'digraph', lang: 'ko' });
        else if (this.ch.id === 'blend') items.push({ say: 'blend', lang: 'ko' });
        items.push({ say: 'collect', lang: 'ko' });
      }
      Speech.seq(items);
    }
  },

  openWord(i) {
    const w = this.words[i];
    this.busy = true;
    Activities.wordCard(this.ch, this.s, w, () => {
      this.busy = false; this.lastAct = performance.now();
      if (!this.got.has(w.id)) {
        this.got.add(w.id); Store.addWord(w.id);
        this.objEls[i].classList.add('got');
        Sfx.collect(); this.happy();
        this.renderSlots();
        if (this.allGot()) {
          this.giftEl.classList.add('open');
          setTimeout(() => { this.bubble('선물 상자로 가자! 🎁', 2600); Speech.seq([{ say: 'openGift', lang: 'both' }]); }, 600);
        } else this.bubble(pick(['Yay!', 'Good!', 'Wow!', 'Nice!']), 1200);
      }
    });
  },

  openGift() {
    if (!this.allGot()) {
      Sfx.bad();
      this.bubble(`그림을 다 모아야 열려요 (${this.got.size}/${this.words.length})`, 2200);
      Speech.seq([{ say: 'needAll', lang: 'ko' }]);
      return;
    }
    Sfx.whoosh();
    this.busy = true;
    Activities.stageChallenge(this.ch, this.s, this.words, (stars) => {
      Store.setStars(this.s.id, stars);
      Activities.result(stars, this.words, {
        again: () => { this.busy = false; Scene.start(this.ch, this.s); },
        map: () => { this.busy = false; Game.show('stages'); },
        next: () => { this.busy = false; Game.nextStage(); },
      });
    });
  },
};

/* =========================================================
   동화책
   ========================================================= */
const Story = {
  init() {
    $('#storyBack').addEventListener('click', () => { Sfx.tap(); Game.show('stages'); });
    $('#storyPrev').addEventListener('click', () => this.go(-1));
    $('#storyNext').addEventListener('click', () => this.go(1));
    $('#storyRead').addEventListener('click', () => this.read());
  },
  open(stage) {
    this.st = stage.story; this.i = 0;
    $('#story .story-title').innerHTML = `${this.st.emoji} <span style="font-family:var(--en);font-weight:700">${this.st.title}</span> <small style="font-size:3vmin">${this.st.ko}</small>`;
    this.render(); setTimeout(() => this.read(), 500);
  },
  render() {
    const [en, ko, emo] = this.st.pages[this.i];
    const pic = $('.story-pic');
    Img.fill(pic, 'story', `${this.st.id}_${this.i + 1}`, emo);
    const p = $('.story-en'); p.innerHTML = '';
    en.split(' ').forEach(tok => {
      const s = el('span', 'w', tok); p.appendChild(s); p.appendChild(document.createTextNode(' '));
      s.addEventListener('click', () => {
        Sfx.tap(); $$('.story-en .w').forEach(x => x.classList.remove('on')); s.classList.add('on');
        const bare = tok.replace(/[^A-Za-z'-]/g, ''); const id = bare.toLowerCase();
        Speech.seq([WORDS[id] ? { word: id } : bare]).then(() => s.classList.remove('on'));
      });
    });
    $('.story-ko').textContent = Speech.koText() ? ko : '';
    Speech.preload([`en/story/${this.st.id}_${this.i + 1}`, `ko/story/${this.st.id}_${this.i + 1}`]);
    $('.story-page').textContent = `${this.i + 1} / ${this.st.pages.length}`;
    $('#storyPrev').style.visibility = this.i ? 'visible' : 'hidden';
    $('#storyNext').textContent = this.i === this.st.pages.length - 1 ? '⭐' : '▶';
  },
  go(d) {
    Sfx.tap();
    if (d > 0 && this.i === this.st.pages.length - 1) return this.finish();
    this.i = clamp(this.i + d, 0, this.st.pages.length - 1);
    Speech.stop(); this.render(); setTimeout(() => this.read(), 300);
  },
  async read() {
    const ws = $$('.story-en .w');
    Speech.stop();
    const my = Speech.token;
    // 문장 전체를 읽으면서 글자 수 비례로 단어 강조 (녹음이 있으면 실제 길이 기준)
    const [text, ko] = this.st.pages[this.i];
    const key = `${this.st.id}_${this.i + 1}`;
    const total = text.length;
    const clipDur = Speech.has(`en/story/${key}`) ? await Speech.duration(`en/story/${key}`) : 0;
    if (my !== Speech.token) return;
    const dur = clipDur ? clipDur * 1000 * (Store.set.rate === 'slow' ? 1 / 0.9 : 1) * 0.92 : (900 + total * 85) / (Speech.rate() / 0.82);
    let acc = 0;
    const marks = ws.map(w => { const t = acc; acc += w.textContent.length + 1; return t / total * dur; });
    const timers = marks.map((ms, k) => setTimeout(() => { if (my !== Speech.token) return; ws.forEach(x => x.classList.remove('on')); ws[k].classList.add('on'); }, ms));
    const ok = await Speech.seq([{ clip: `en/story/${key}`, t: text, lang: 'en' }], { keep: true });
    timers.forEach(clearTimeout);
    ws.forEach(x => x.classList.remove('on'));
    // 이어서 한국어로
    if (ok && my === Speech.token) {
      $('.story-ko').classList.add('on');
      await Speech.seq([{ pause: 350 }, { clip: `ko/story/${key}`, t: ko, lang: 'ko' }], { keep: true });
      $('.story-ko').classList.remove('on');
    }
  },
  finish() {
    Store.setStars('story-' + this.st.id, 3);
    Sfx.fanfare(); confetti(30);
    Speech.seq([{ say: 'theEnd', lang: 'both' }]);
    Activities.result(3, null, {
      again: () => { this.i = 0; this.render(); },
      map: () => Game.show('stages'),
      next: () => Game.nextStage(),
    }, 'The End!');
  },
};

/* =========================================================
   단어 도감
   ========================================================= */
const Book = {
  open() {
    Game.show('book');
    const tabs = $('.book-tabs'); tabs.innerHTML = '';
    const chs = CHAPTERS.filter(c => c.type !== 'story');
    chs.forEach((c, i) => {
      const b = el('button', '', `${c.emoji} ${c.ko}`); b.style.setProperty('--c', c.color);
      b.addEventListener('click', () => { Sfx.tap(); this.show(c); $$('.book-tabs button').forEach(x => x.classList.toggle('on', x === b)); });
      tabs.appendChild(b); if (!i) b.classList.add('on');
    });
    const all = Object.keys(WORDS);
    $('.book-count').textContent = `${all.filter(id => Store.hasWord(id)).length} / ${all.length}`;
    this.show(chs[0]);
  },
  show(ch) {
    const grid = $('.book-grid'); grid.innerHTML = '';
    const seen = new Set();
    ch.stages.forEach(s => s.words.forEach(id => {
      if (seen.has(id)) return; seen.add(id);
      const w = WORDS[id]; const has = Store.hasWord(id);
      const c = el('button', 'bw' + (has ? '' : ' locked'));
      const p = el('div'); Img.word(p, w); c.appendChild(p);
      c.appendChild(el('div', 'w', has ? w.word : '?'));
      c.appendChild(el('div', 'k', has ? w.ko : '&nbsp;'));
      c.addEventListener('click', () => {
        if (!has) { Sfx.bad(); toast('산책하면서 찾아봐요!'); Speech.seq([{ say: 'findOnWalk', lang: 'ko' }]); return; }
        Sfx.tap(); Speech.seq([{ word: id }, { pause: 200 }, { ko: id }]);
      });
      grid.appendChild(c);
    }));
    grid.scrollTop = 0;
  },
};

/* =========================================================
   설정
   ========================================================= */
const Settings = {
  open() {
    const S = Store.set;
    const panel = Overlay.open(`
      <button class="icon-btn x-btn">✕</button>
      <h3>⚙️ 설정</h3>
      <div class="settings">
        <div class="opt"><span>말하기 속도</span><div class="seg" data-k="rate"><button data-v="slow">천천히</button><button data-v="normal">보통</button></div></div>
        <div class="opt"><span>한국어</span><div class="seg" data-k="korean"><button data-v="voice">글자 + 읽어주기</button><button data-v="text">글자만</button><button data-v="off">끄기</button></div></div>
        <div class="opt"><span>효과음</span><div class="seg" data-k="sfx"><button data-v="true">켜기</button><button data-v="false">끄기</button></div></div>
        <div class="opt"><span>목소리 확인</span><button class="btn" id="testVoice">🔊 Hello, I am Momo!</button></div>
        <div class="opt"><span>진행 기록 지우기</span><button class="btn" id="resetBtn">🗑️ 처음부터</button></div>
        <p class="note">보호자용: <a href="assets.html" target="_blank">이미지 체크 &amp; ComfyUI 프롬프트 페이지 ↗</a><br>
        음성은 Qwen3-TTS 로 만든 녹음(assets/audio)을 먼저 쓰고, 녹음이 없는 문장만 iPad 내장 음성으로 읽어요.
        <span id="voiceInfo"></span></p>
      </div>`);
    $$('.seg', panel).forEach(seg => {
      const k = seg.dataset.k;
      const sync = () => $$('button', seg).forEach(b => b.classList.toggle('on', String(S[k]) === b.dataset.v));
      sync();
      $$('button', seg).forEach(b => b.addEventListener('click', () => {
        Sfx.tap(); const v = b.dataset.v; S[k] = v === 'true' ? true : v === 'false' ? false : v; Store.save(); sync();
      }));
    });
    $('.x-btn', panel).addEventListener('click', () => { Sfx.tap(); Overlay.close(); });
    $('#voiceInfo', panel).textContent = Speech.man ? `(녹음 ${Speech.man.size}개 사용 중)` : '(녹음 없음: 기기 음성 사용 중)';
    $('#testVoice', panel).addEventListener('click', () => Speech.seq([{ say: 'hello', lang: 'both' }]));
    let armed = false;
    $('#resetBtn', panel).addEventListener('click', e => {
      if (!armed) { armed = true; e.target.textContent = '한 번 더 누르면 지워져요'; return; }
      Store.reset(); toast('기록을 지웠어요'); Overlay.close();
    });
  },
};

window.addEventListener('DOMContentLoaded', () => Game.init());
