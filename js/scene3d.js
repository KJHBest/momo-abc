/* =========================================================
   scene3d: 뉴욕 골목 산책 (3D 장면 · 이동 · 카메라 · 연출)
   - 전역 Scene 으로 노출: start(ch, stage), stop(), attract(on), busy, refreshQuality()
   - 탭 = 그곳으로 걷기 / 끌기 = 둘러보기 / 왼쪽 아래 끌기 = 조이스틱 / 방향키·WASD
   ========================================================= */
import { THREE, Build, disposeGroup, rng, solidNear } from './world/kit.js';
import { makeLayout, TEMPLATES } from './world/layout.js';
import { THEMES, BIOME_THEME } from './world/themes.js';
import { createMomo } from './world/momo.js';
import { wordModel, ready as wordsReady } from './world/words/index.js';
import { Studio } from './world/studio.js';
import * as Street from './world/city/street.js';
import * as Sky from './world/city/sky.js';
import * as Buildings from './world/city/buildings.js';
import * as Props from './world/city/props.js';
import * as Life from './world/city/life.js';

const V3 = THREE.Vector3;
const lerp = (a, b, k) => a + (b - a) * k;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const nextFrame = () => new Promise(r => requestAnimationFrame(r));

const WALK = 5.2;           // 걷는 속도 (m/s)
const REACH = 2.1;          // 단어 앞에 멈추는 거리
const CAM = { dist: 6, high: 2.95, look: 1.25, fov: 50 };

const Scene3D = {
  running: false, busy: false, mode: 'off', world: null, _job: 0, _oldMats: [],

  /* ---------------- 준비 ---------------- */
  boot() {
    if (this.dead) throw this.dead;
    if (this.R) { if (this.R.getContext().isContextLost()) throw new Error('webgl context lost'); return; }
    const cv = document.getElementById('gl');
    this.cv = cv;
    try { this.R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) { this.dead = e; throw e; }
    this.R.debug.checkShaderErrors = /[?&]debug/.test(location.search); // 끄면 셰이더를 나란히 컴파일해서 멈칫하지 않음
    this.R.toneMapping = THREE.ACESFilmicToneMapping;
    this.R.shadowMap.enabled = true; this.R.shadowMap.type = THREE.PCFShadowMap;
    this.cam = new THREE.PerspectiveCamera(CAM.fov, 1, .15, 500);
    this.ray = new THREE.Raycaster(); this.ground = new THREE.Plane(new V3(0, 1, 0), 0);
    this.keys = {}; this.stick = null; this.clock = 0; this.tmp = new V3(); this.tmp2 = new V3();
    this.camPos = new V3(); this.camTgt = new V3(); this.shake = 0;
    this.momo = createMomo(); solidNear(this.momo.group);
    this.quality(); this.size();
    addEventListener('resize', () => this.size());
    document.addEventListener('visibilitychange', () => { this.lt = 0; });
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; document.body.classList.remove('gl-on'); this.arrow(null); this.bubble(''); if (this.mode === 'play') toast('잠깐만! 거리를 다시 여는 중이에요', 3500); clearTimeout(this.lostT); this.lostT = setTimeout(() => { if (this.lost && this.running) { const ch = this.ch, s = this.s; Overlay.close(); this.stop(); NoScene.open(ch, s); } }, 6000); });
    cv.addEventListener('webglcontextrestored', () => { clearTimeout(this.lostT); if (Sky.resetEnvs) Sky.resetEnvs(); const k = this.world && this.world.sky; if (k && k.refreshEnv) k.refreshEnv(); this.R.shadowMap.needsUpdate = true; this.lost = false; if (this.mode !== 'off') document.body.classList.add('gl-on'); });
    this.input();
    $('#sceneBack').addEventListener('click', () => { Sfx.tap(); this.leave(); });
    $('#sceneTitle').addEventListener('click', () => { Sfx.tap(); this.sayTitle(); });
  },

  quality() {
    const q = (Store.set && Store.set.quality) || 'auto', touch = matchMedia('(pointer: coarse)').matches;
    this.autoQ = q === 'auto';
    this.tier = q === 'low' ? 'low' : 'high';
    this.dprMax = q === 'low' ? 1 : q === 'high' ? 2 : touch ? 1.6 : 1.75;
    this.halfShadow = touch && q !== 'high'; this.R.shadowMap.autoUpdate = !this.halfShadow; this.R.shadowMap.needsUpdate = true;
    this.dpr = this.dprMax = Math.min(devicePixelRatio || 1, this.dprMax); this.perf = { n: 0, sum: 0, skip: 60 };
  },
  refreshQuality() { if (!this.R) return; this.quality(); this.size(); },
  size() {
    const w = innerWidth, h = innerHeight; if (!w || !h) return;
    const cap = Math.sqrt(3.4e6 / (w * h)); this.R.setPixelRatio(Math.min(this.dpr, cap)); this.R.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.fov = this.fov0 = w / h < 1.5 ? CAM.fov + 5 : w / h > 1.95 ? CAM.fov - 4 : CAM.fov; this.cam.updateProjectionMatrix();
  },
  /** 이 화면이 원래 몇 ms 마다 그려지는지 (저전력 모드는 33ms) → 그보다 느릴 때만 화질을 낮춤 */
  async measure() { const a = []; let l = 0; for (let i = 0; i < 12; i++) await new Promise(r => requestAnimationFrame(t => { if (l) a.push(t - l); l = t; r(); })); a.sort((x, y) => x - y); this.vs = a[1] > 28 ? 33.3 : 16.7; },
  watch(ms) {
    const p = this.perf; if (!this.autoQ || this.mode !== 'play' || this.busy) return;
    if (p.skip-- > 0 || ms > 200) return;
    p.sum += ms; if (++p.n < 75) return;
    const avg = p.sum / p.n, lim = Math.max(21, (this.vs || 16.7) * 1.3); p.n = p.sum = 0;
    if (avg > lim && this.dpr > 1) { if (p.up) p.up = 2; p.was = p.was || { avg, dpr: this.dpr }; this.dpr = Math.max(1, this.dpr * .82); this.size(); p.skip = 40; p.good = 0; return; }
    // 끝까지 낮췄는데도 나아지지 않았다면 그래픽 탓이 아님 → 되돌리고 그만
    const w = p.was; p.was = null; if (w && avg > w.avg * .9) { this.dpr = w.dpr; this.size(); p.skip = 1e9; return; }
    if (avg > lim + 6 && this.dpr <= 1 && !p.low) { p.low = true; this.shadowSize(1024); this.tier = 'low'; }
    else if (avg < (this.vs || 16.7) * 1.03 && this.dpr < this.dprMax && (p.good = (p.good || 0) + 1) >= 8 && (p.up = (p.up || 0) + 1) <= 2) { p.good = 0; this.dpr = Math.min(this.dprMax, this.dpr * 1.15); this.size(); }
  },
  shadowSize(n) { const u = this.world && this.world.sun; if (!u || !u.castShadow) return; u.shadow.mapSize.set(n, n); if (u.shadow.map) { u.shadow.map.dispose(); u.shadow.map = null; } this.R.shadowMap.needsUpdate = true; },

  /* ---------------- 세계 만들기 ---------------- */
  async build(key, themeId, words, mural, tpl) {
    const job = ++this._job; this.freeWorld();
    const L = makeLayout(key, words.length, tpl), T = { id: themeId, ...THEMES[themeId] };
    const scene = new THREE.Scene(), W = { L, T, scene, mods: [], key };
    this.R.toneMappingExposure = T.exposure;
    const ctx = { L, T, renderer: this.R, scene, quality: this.tier, q: rng(key), alive: () => job === this._job, progress: v => this.progress((W.mods.length + v) / 7), opts: { mural, words: words.map(w => ({ id: w.id, text: w.word, hl: w.mask })) } };
    const S0 = L.start, stops = [...L.spots.map(s => this.standAt(s)), { x: L.gift.x, z: L.gift.z + 2.4 }], reach = () => L.nav.reachable ? L.nav.reachable(S0, stops) : stops.every(s => L.nav.path(S0, s));
    // 순서 중요: 소품은 건물이 막은 자리를, 이웃들은 소품 자리를 보고 놓임
    for (const [n, m] of [['sky', Sky], ['street', Street], ['buildings', Buildings], ['props', Props], ['life', Life]]) {
      await nextFrame(); if (job !== this._job) { this.freeWorld(W); return null; }
      let o = null; try { o = await m.create(ctx); } catch (e) { console.error('city module', n, e); }
      if (job !== this._job) { if (o) W.mods.push(o); this.freeWorld(W); return null; }
      if (o) {
        o.name = n; W[n] = o; W.mods.push(o); scene.add(o.group);
        // 한꺼번에 막아 보고, 길이 끊길 때만 하나씩 확인
        const obs = o.obstacles || [], all = L.nav.f.slice(); obs.forEach(b => L.nav.block(b));
        if (obs.length && !reach()) { L.nav.f = all; for (const b of obs) { const keep = L.nav.f.slice(); L.nav.block(b); if (!reach()) L.nav.f = keep; } }
        await nextFrame(); if (job !== this._job) { this.freeWorld(W); return null; }
      }
      this.progress((W.mods.length) / 7);
    }
    W.occ = [].concat((W.props && W.props.occluders) || [], (W.life && W.life.occluders) || []);
    W.sun = W.sky && W.sky.sun; if (W.life) W.life.onHonk = () => { if (this.mode === 'play' && !Speech.talking && Sfx.honk) Sfx.honk(); };
    if (W.buildings) solidNear(W.buildings.group, m => /^bld-(wall|glass|mural|decal|proxy)/.test(m.name));
    if (W.street) solidNear(W.street.group);
    L.spots.forEach(s => L.nav.block({ x: s.x, z: s.z, r: .85 }, .4)); L.nav.block({ x: L.gift.x, z: L.gift.z, r: .9 }, .4);
    if (!reach()) console.warn('unreachable target in', key);
    this.world = W; return W;
  },
  freeWorld(W = this.world) {
    if (!W) return; if (W === this.world) this.world = null;
    W.scene.remove(this.momo.group);
    // 재질은 다음 거리가 다 뜬 뒤에 버림: 같은 셰이더를 다시 컴파일하지 않아 로딩이 짧아짐
    W.scene.traverse(o => [].concat(o.material || []).forEach(m => { if (!m.isMaterial || m.name.startsWith('kit-') || Object.prototype.hasOwnProperty.call(m, 'dispose')) return; m.dispose = () => { }; this._oldMats.push(m); }));
    (W.items || []).forEach(it => it.m && it.m.traverse(o => { if (o.geometry) o.geometry.dispose(); }));
    W.mods.forEach(m => { W.scene.remove(m.group); if (m.dispose) m.dispose(); else disposeGroup(m.group); });
    if (W.own) { W.scene.remove(W.own); disposeGroup(W.own); }
    if (W.sun && W.sun.shadow.map) { W.sun.shadow.map.dispose(); W.sun.shadow.map = null; }
    this.R.renderLists.dispose();
  },
  flushMats() { const list = this._oldMats; this._oldMats = []; setTimeout(() => list.forEach(m => { delete m.dispose; m.dispose(); }), 700); },
  progress(k) { const b = document.querySelector('#loading .bar i, #loading [data-bar]'); if (b) b.style.width = Math.round(k * 100) + '%'; },
  standAt(s) { return { x: s.x + s.nx * REACH, z: s.z + s.nz * REACH }; },

  /* ---------------- 타이틀 배경 ---------------- */
  async attract(on) {
    if (!on) { if (this.mode === 'attract') this.halt(); return; }
    try { this.boot(); } catch (e) { return; } if (this.mode === 'attract') return;
    this.mode = 'attract'; this.busy = false;
    if (!this.world || this.world.key !== 'title') {
      const W = await this.build('title', 'soho', ['apple', 'banana', 'cat'].map(id => ({ id, word: WORDS[id].word, mask: [true] })), { big: 'ABC', small: 'New York' }, 'stoop');
      if (!W || this.mode !== 'attract') return;
      W.scene.add(this.momo.group);
      W.L.spots.forEach((s, i) => { const m = wordModel(['apple', 'banana', 'cat'][i]); const p = W.props && W.props.pedestals && W.props.pedestals[i]; if (m) { m.scale.setScalar(1.25); m.position.set(s.x, p ? p.top : .35, s.z); m.rotation.y = Math.atan2(s.nx, s.nz); W.scene.add(m); } if (W.buildings) W.buildings.signs[i].set(true); });
      const S = W.L.start; this.place(S.x, S.z, Math.PI); this.atRun = this.clearRun(W, S);
      try { this.camPos.set(S.x, 1.5, S.z + 5); this.cam.position.copy(this.camPos); await this.R.compileAsync(W.scene, this.cam); } catch (e) { }
      if (this.mode !== 'attract' || this.world !== W) return;
    }
    this.at0 = this.clock; this.loop(); this.flushMats();
    document.body.classList.add('gl-on');
  },
  /** 타이틀 산책길에서 모모가 물건 뒤로 숨지 않는 가장 긴 구간 [시작, 끝] (출발점에서 북쪽으로 m) */
  clearRun(W, S) {
    const side = W.L.flip ? -1 : 1, ok = []; for (let k = 0; k <= 44; k++) { const z = S.z - k; ok[k] = !W.L.inBuilding(S.x, z) && [-5.2, 5.2].every(b => [2.2, 3.2, 4.2].every(o => !this.hidden(this.tmp.set(S.x - side * o, 1.5, z + b), this.tmp2.set(S.x, .6, z)))); }
    let best = [0, 24], n = 0; for (let k = 0, a = -1; k <= 45; k++) { if (ok[k]) { if (a < 0) a = k; } else { if (a >= 0 && k - a > n) { n = k - a; best = [a, k - 1]; } a = -1; } } return n >= 10 ? best : [0, 24];
  },
  attractTick(dt) {
    const W = this.world, S = W.L.start, m = this.pos, t = this.clock - this.at0;
    // 인도를 따라 천천히 왕복 산책
    const [r0, r1] = this.atRun || [0, 40], len = r1 - r0, k = (t * 1.7) % (len * 2), fwd = k < len, z = S.z - r0 - (fwd ? k : len * 2 - k), yaw = fwd ? Math.PI : 0;
    m.x = S.x; m.z = z; this.yaw += angDiff(this.yaw, yaw) * Math.min(1, dt * 4); this.momo.setSpeed(1.7); this.speed = 1.7;
    const a = Math.sin(t * .11) * .5, side = W.L.flip ? -1 : 1;
    this.camPos.set(m.x - side * (3.2 + Math.sin(a) * 1.2), 1.5 + Math.sin(t * .17) * .35, m.z + (fwd ? -5.2 : 5.2) + Math.cos(t * .13) * .8);
    // 모모가 화면 왼쪽에 오도록 시선을 오른쪽으로
    this.camTgt.set(m.x, 1.5, m.z);
    const dx = this.camTgt.x - this.camPos.x, dz = this.camTgt.z - this.camPos.z, L = Math.hypot(dx, dz);
    this.camTgt.x += -dz / L * 1.75; this.camTgt.z += dx / L * 1.75;
    this.cam.position.lerp(this.camPos, Math.min(1, t < .2 ? 1 : dt * 2.4)); if (t < .2) this.camLook = this.camTgt.clone(); this.camLook.lerp(this.camTgt, Math.min(1, dt * 2.4)); this.cam.lookAt(this.camLook);
  },

  /* ---------------- 스테이지 ---------------- */
  async start(ch, s) {
    this.boot(); // 3D 를 못 쓰면 여기서 던지고, Game.play 가 카드 공부 화면을 엶
    this.ch = ch; this.s = s; this.running = true; this.mode = 'load'; this.busy = false; this.got = new Set(); this.ready = false;
    this.words = s.words.map(wordOf).filter(Boolean).map(w => ({ ...w, src: w, mask: hlMask(w.word, s.hl, s.hlMode) }));
    { const p = this.perf; p.n = p.sum = 0; p.was = null; if (p.skip < 1e6) p.skip = 60; } this.size(); this.coinN = 0; this.nextSlot = null; this.renderHud(); this.bubble(''); this.arrow(null); this.hand(null);
    const load = document.getElementById('loading'); if (load) load.classList.add('show'); this.progress(.03);
    if (window.Doors) await Doors.close();
    // 녹음 미리 받기
    Speech.preload(s.words.flatMap(id => [`en/word/${id}`, `ko/word/${id}`]));
    Speech.preload([...new Set(this.words.flatMap(w => tilesOf(w).map(t => `en/snd/${t.s}`)))]); { const k = this.soundKey(); if (k) Speech.preload([`en/snd/${k}`]); }
    if (s.letter) Speech.preload([`en/letter/${s.letter}`, `en/snd/${s.letter}`, `en/say/qFirst_${s.letter}`, `ko/say/qFirst_${s.letter}`]);
    await wordsReady;
    if (!this.running || this.s !== s) return;
    const theme = BIOME_THEME[s.biome] || 'soho', isA = ch.type === 'alphabet';
    const W = await this.build(s.id, theme, this.words, { big: isA ? s.letter.toUpperCase() + s.letter : s.label.replace('_', '–'), small: isA ? this.words[0].word : (s.ko || '') }, this.tplFor(s.id));
    if (!W || !this.running || this.s !== s) return;
    this.dress(W);
    const S = W.L.start; W.scene.add(this.momo.group); this.place(S.x, S.z, Math.PI); this.momo.setPose('stand'); this.momo.lookAt(null);
    this.camYaw = Math.PI; this.userYaw = 0; this.pitch = 0;
    this.introT = 0; this.path = null; this.goal = null; this.follow = null; this.trailOn = false; this.lastAct = this.clock; this.hinted = 0; this.met = new Set(); this.crossSaid = false; this.carWait = 0; this.hold = 0; this.walk = false; this.lastSnd = -9; this.yawOff = 0; this.lastGot = this.lastHelp = this.clock; this.giftArmed = true; this.done = false; this.shot = null; this.face = null; this.trailOn = false; this.aim = null; this.path = null; this.goal = null;
    this.tut = Store.d.tut ? null : { k: 0, x: S.x, z: S.z }; this.restore();
    this.mode = 'play'; this.introCam(this.introT); this.renderHud(); document.body.classList.add('gl-on');
    try { await this.R.compileAsync(W.scene, this.cam); } catch (e) { }
    if (!this.running || this.s !== s) return;
    this.progress(1); await this.measure(); if (!this.running || this.s !== s) return; this.loop(); this.flushMats();
    if (window.Music) Music.play(W.T.id);
    await sleep(120); if (load) load.classList.remove('show');
    if (window.Doors) await Doors.open();
    if (!this.running || this.s !== s) return;
    this.ready = true; this.lastAct = this.lastGot = this.lastHelp = this.clock;
    this.sayTitle(true); while (this.introT < .8 && this.running && this.s === s) await sleep(120); if (!this.running || this.s !== s || this.busy) return;
    this.bubble(isA ? `${s.letter.toUpperCase()} 단어를 찾아보자!` : '소리를 모아 보자!', 3200);
  },
  /** 스테이지마다 다른 골목: 모든 모양을 한 번씩 돈 뒤에 다시 섞음 (잇달아 같은 모양이 안 나옴) */
  tplFor(id) {
    if (!this._tpl) {
      this._tpl = {}; const ids = CHAPTERS.filter(c => c.type !== 'story').flatMap(c => c.stages.map(s => s.id)), q = rng('templates'); let bag = [], last = [];
      for (const i of ids) { if (!bag.length) { bag = q.shuffle(TEMPLATES); if (last.length) bag.sort((a, b) => last.slice(-3).includes(a) - last.slice(-3).includes(b)); } const t = bag.shift(); last.push(t); this._tpl[i] = t; }
    }
    return this._tpl[id];
  },
  /** 하던 산책 이어 하기 (뒤로 나갔다 와도 모은 단어·동전이 그대로) */
  saveRun() { if (!this.s || !this.world || this.world.key !== this.s.id || !this.got || !this.got.size || this.done) return; Store.d.run = { id: this.s.id, got: [...this.got], coins: this.world.coins.map((c, i) => c.t >= 0 ? i : -1).filter(i => i >= 0), x: this.pos.x, z: this.pos.z }; Store.save(); },
  clearRunSave() { if (Store.d.run) { delete Store.d.run; Store.save(); } },
  restore() {
    const r = Store.d.run, W = this.world; if (!r || r.id !== this.s.id || !Array.isArray(r.got) || !Array.isArray(r.coins) || !Number.isFinite(r.x) || !Number.isFinite(r.z)) return;
    r.got.forEach(id => { const it = W.items.find(o => o.w.id === id); if (!it) return; this.got.add(id); it.st = 'got'; if (it.wrap) this.unwrap(it, true); if (it.ped && it.ped.setState) it.ped.setState('got'); if (it.sign) it.sign.set(true); if (W.street && W.street.spotLight && it.sign) W.street.spotLight(it.i, true, it.sign.colors && it.sign.colors[1]); });
    (r.coins || []).forEach(i => { if (W.coins[i]) { W.coins[i].t = 9; this.coinN++; } });
    if (this.got.size && W.L.nav.free(r.x, r.z)) { this.place(r.x, r.z, Math.PI); this.introT = .75; }
    if (this.allGot()) { if (W.box && W.box.setReady) W.box.setReady(true); W.giftBeam.visible = true; }
  },
  async leave() {
    if (this.mode === 'play' && this.ready && this.got && this.got.size && Game.askLeave) {
      if (this.busy) return; this.busy = true; this.path = null; this.goal = null; const s = this.s; let go = true; try { go = await Game.askLeave(); } catch (e) { console.warn(e); }
      if (this.s !== s || !this.running) return; this.busy = false; this.lastAct = this.clock; if (!go) return;
    }
    this.saveRun(); Game.show('stages');
  },
  /** 잠시 멈춤(지도·도감 화면 등) */
  stop() {
    this.running = false; this.busy = false; this.ready = false; this._job++;
    const load = document.getElementById('loading'); if (load) load.classList.remove('show');
    if (window.Doors && Doors.isClosed && Doors.isClosed()) Doors.open();
    if (window.Music) Music.stop();
    this.arrow(null); this.bubble(''); this.hand(null); this.saveRun();
    if (this.mode !== 'attract') this.halt();
  },
  halt() { this.mode = 'off'; cancelAnimationFrame(this.raf); this.raf = 0; document.body.classList.remove('gl-on'); },
  place(x, z, yaw) { this.pos = { x, z }; this.yaw = yaw; this.speed = 0; this.momo.group.position.set(x, 0, z); this.momo.group.rotation.y = yaw; this.camLook = null; },

  /** 단어 모형·글자 동전·발자국 등 게임용 물건 놓기 */
  dress(W) {
    const G = W.own = new THREE.Group(); W.scene.add(G); const { L, T } = W;
    W.items = L.spots.map((sp, i) => {
      const w = this.words[i], ped = W.props && W.props.pedestals && W.props.pedestals[i], top = ped ? ped.top : .02;
      const g = new THREE.Group(); g.position.set(sp.x, top, sp.z); const m = wordModel(w.id); if (m && T.night > .3) nightLift(m); const yaw = Math.atan2(sp.nx, sp.nz);
      if (m) { const b = new THREE.Box3().setFromObject(m).getSize(new V3()); m.scale.setScalar(clamp(1.4 / Math.max(b.y, Math.max(b.x, b.z) * .74), 1.3, 1.95)); g.add(m); }
      else g.add(emojiSprite(w.src ? w.src.emoji : w.emoji));
      g.rotation.y = yaw; W.scene.add(g);
      const beam = this.beam(T.night > .5 ? '#ffe9a0' : '#fff2b8', T.night > .5 ? .22 : .16); beam.position.set(sp.x, top, sp.z); G.add(beam);
      if (ped && ped.setState) ped.setState('todo');
      return { i, w, sp, g, m, ped, top, yaw, beam, sign: W.buildings && W.buildings.signs && W.buildings.signs[i], pop: 0 };
    });
    this.wrapOne(W);
    // 글자 동전
    const isA = this.ch.type === 'alphabet', label = isA ? [this.s.letter.toUpperCase(), this.s.letter] : this.s.label.replace(/^-/, '').split('·').map(x => x.replace('_', '-'));
    W.coins = L.coins.map((c, i) => ({ x: c.x, z: c.z, k: i % label.length, t: -1, ph: i * .7 }));
    W.coinMesh = label.map((tx, k) => { const n = W.coins.filter(c => c.k === k).length; const im = this.coinMesh(tx, Math.max(1, n)); im.count = n; G.add(im); return im; });
    // 발자국 길잡이
    W.trail = new THREE.InstancedMesh(new THREE.PlaneGeometry(.72, .72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pawTexture(), transparent: true, depthWrite: false, opacity: .95, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 }), 40); W.trail.count = 0; W.trail.frustumCulled = false; W.trail.renderOrder = 3; G.add(W.trail);
    // 탭한 자리 표시
    W.mark = new THREE.Mesh(new THREE.RingGeometry(.34, .5, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); W.mark.position.y = .05; W.mark.renderOrder = 4; G.add(W.mark);
    // 반짝이 풀
    W.sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.075), new THREE.MeshBasicMaterial({ toneMapped: false }), 90); W.sparks.frustumCulled = false; W.sp = Array.from({ length: 90 }, () => ({ life: 0, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0 })); W.spi = 0; const c = new THREE.Color(); for (let i = 0; i < 90; i++) W.sparks.setColorAt(i, c.set(['#ffd23f', '#ff8fb3', '#6cf2e0', '#ffffff', '#ffb52e'][i % 5])); G.add(W.sparks); this.stepSparks(W, 0);
    W.box = W.props && W.props.giftBox; if (W.box && W.box.setReady) W.box.setReady(false);
    W.giftBeam = this.beam('#ff9fdc', .42); W.giftBeam.position.set(L.gift.x, 0, L.gift.z); W.giftBeam.visible = false; G.add(W.giftBeam);
  },
  /** 한 스테이지에 하나씩, 단어 하나는 조금 다르게 숨어 있음: 풍선에 매달림 / 나무 상자 속 / 비눗방울 속 */
  wrapOne(W) {
    const q = rng('wrap:' + W.key), it = W.items[1 + q.int(W.items.length - 1)], kind = q.pick(['balloon', 'crate', 'bubble']); if (!it || !it.m) return;
    const k = new Build(), wr = it.wrap = { kind, t: -1, g: null };
    if (kind === 'balloon') [['#ff5d7a', -.34, 2.5, .1], ['#ffd23f', .32, 2.7, -.06], ['#4fb8f0', 0, 3.05, 0]].forEach(([c, x, y, z]) => { k.ball([.3, .36, .3], { c, m: 'gloss', p: [x, y, z] }); k.cone(.05, .07, { c, p: [x, y - .38, z], seg: 8 }); k.tube([[x, y - .4, z], [x * .7, 1.9, z * .5], [0, 1.3, 0]], .008, { c: '#fff4e2', seg: 5 }); });
    if (kind === 'crate') {
      k.box(1.3, 1.3, 1.3, { c: '#a86a3f', p: [0, .67, 0], b: .02 }); for (let f = 0; f < 4; f++) k.at({ r: [0, f * 90, 0] }, () => { [.14, .46, .88, 1.2].forEach(y => k.box(1.36, .2, .05, { c: y > .8 ? '#d9a468' : '#c98d58', p: [0, y, .67], b: .015 })); k.both(e => k.box(.17, 1.36, .07, { c: '#b9794a', p: [e * .6, .68, .69], b: .02 })); });
      k.box(1.42, .1, 1.42, { c: '#d9a468', p: [0, 1.36, 0], b: .03 });
    }
    if (kind === 'bubble') { k.ball(1.02, { c: '#bfe9ff', m: 'glass', p: [0, .78, 0], seg: 32 }); k.ball([.2, .1, .03], { c: '#ffffff', m: 'glow', p: [-.42, 1.38, .68], r: [-30, -30, 38], seg: 12 }); k.ball(.05, { c: '#ffffff', m: 'glow', p: [-.62, 1.12, .72], seg: 8 }); }
    wr.g = k.build({ center: false }); wr.g.position.set(it.sp.x, it.top, it.sp.z); wr.g.rotation.y = it.yaw; if (kind === 'crate') wr.g.scale.setScalar(.86); W.own.add(wr.g);
    if (kind === 'crate') { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.fillStyle = '#e8453c'; g.font = '700 96px Bungee, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .8 })); m.position.set(0, .67, .735); wr.g.add(m); it.g.visible = false; }
    it.lift = kind === 'balloon' ? 1.25 : 0;
  },
  /** 숨은 단어 꺼내기 */
  unwrap(it, now) { const w = it.wrap; if (!w || w.t >= 0) return; w.t = now ? 9 : 0; it.g.visible = true; if (now) { w.g.visible = false; it.lift = 0; return; } const { sp } = it; if (w.kind === 'crate') { Sfx.bad && Sfx.tone(140, .16, 'square', .06); Sfx.pop(); it.pop = 1.2; } else Sfx.pop(); this.burst(sp.x, it.top + 1, sp.z, 24); },
  wrapFx(it, dt, t) {
    const w = it.wrap; if (!w || w.t > 2) return; const g = w.g;
    if (w.t < 0) { g.position.y = it.top + (w.kind === 'crate' ? 0 : it.lift * .0 + Math.sin(t * 1.8 + it.i) * .07); if (w.kind === 'crate') { const c = (t * .6 + it.i) % 1.6; g.rotation.z = c < .5 ? Math.sin(c * 38) * .045 * (1 - c * 2) : 0; } else if (w.kind === 'bubble') { g.scale.set(1 + Math.sin(t * 2.6) * .025, 1 - Math.sin(t * 2.6) * .025, 1); } return; }
    w.t += dt; if (w.kind === 'balloon') { g.position.y += dt * (2 + w.t * 5); g.position.x += Math.sin(w.t * 4) * dt * .5; it.lift = damp(it.lift, 0, 6, dt); g.visible = w.t < 1.9; }
    else { const k = Math.max(0, 1 - w.t * 5); g.scale.setScalar(w.kind === 'bubble' ? 1 + w.t * .8 : .86 + w.t * .6); g.visible = k > 0; }
  },
  beam(color, op) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.62, .78, 7, 28, 1, true).translate(0, 3.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, o: { value: op } },
      vertexShader: 'varying float h, e; void main(){ h = position.y / 7.; vec4 v = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); e = abs(dot(n, normalize(-v.xyz))); gl_Position = projectionMatrix * v; }',
      fragmentShader: 'uniform vec3 c; uniform float o; varying float h, e; void main(){ float a = pow(1. - h, 1.6) * smoothstep(.0, .75, e) * smoothstep(.04, .3, h) * o; gl_FragColor = vec4(c * a, 1.); }' })); m.userData.op = op; m.renderOrder = 5; return m;
  },
  coinMesh(text, n) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(100, 90, 10, 128, 128, 130); gr.addColorStop(0, '#fff0a6'); gr.addColorStop(.6, '#ffc62e'); gr.addColorStop(1, '#ef9d14'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#d9820c'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke();
    g.fillStyle = '#8a4306'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const fs = text.length > 2 ? 84 : text.length > 1 ? 118 : 160; g.font = `700 ${fs}px Andika, 'Arial Rounded MT Bold', sans-serif`; const mt = g.measureText(text), y = 128 + (mt.actualBoundingBoxAscent - mt.actualBoundingBoxDescent) / 2, ws = [...text].map(ch => g.measureText(ch).width); let x = 128 - ws.reduce((a, b) => a + b, 0) / 2; [...text].forEach((ch, i) => { g.fillText(ch, x + ws[i] / 2, y); x += ws[i]; }); // 한 글자씩: fl 이 붙은 글자로 바뀌지 않게
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const geo = new THREE.CylinderGeometry(.36, .36, .09, 32); const uv = geo.attributes.uv, nn = geo.attributes.normal, p = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) { if (Math.abs(nn.getY(i)) < .5) uv.setXY(i, .5, .93); else uv.setXY(i, .5 + (nn.getY(i) > 0 ? 1 : -1) * p.getX(i) / .72, .5 - p.getZ(i) / .72); } // 뒷면도 글자가 바르게
    geo.rotateX(Math.PI / 2); // 앞면 +Z
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: .28, metalness: .25, emissive: '#ff9d00', emissiveIntensity: .22, emissiveMap: t }), n); im.castShadow = true; im.frustumCulled = false; return im;
  },

  /* ---------------- 입력 ---------------- */
  input() {
    const root = $('#scene'); this.ptr = new Map();
    const inUI = (e) => e.target.closest && e.target.closest('button, .hud > *');
    root.addEventListener('pointerdown', e => {
      if (this.mode !== 'play' || inUI(e) || this.busy) return;
      e.preventDefault(); try { root.setPointerCapture(e.pointerId); } catch (x) { }
      const stick = e.pointerType !== 'mouse' && e.clientX < innerWidth * .3 && e.clientY > innerHeight * .5;
      this.ptr.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, stick, hold: false });
      const m = this.screen(this.tmp2.set(this.pos.x, .6, this.pos.z)); this.ptr.get(e.pointerId).onMomo = Math.hypot(m.x - e.clientX, m.y - e.clientY) < 95;
      this.lastAct = this.clock; this.skipIntro = this.introT > .4;
    });
    root.addEventListener('pointermove', e => {
      const p = this.ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (!p.moved && Math.hypot(p.x - p.x0, p.y - p.y0) > 14) p.moved = true;
      if (!p.moved || this.busy) return;
      if (p.onMomo && !p.hold) { p.hold = true; p.stick = false; this.goal = null; this.path = null; this.follow = p; this.hideHint(); return; } // 모모를 끌면 손가락을 따라옴
      if (p.stick && !p.hold) { const R = Math.min(innerWidth, innerHeight) * .11; let sx = (p.x - p.x0) / R, sy = (p.y - p.y0) / R; const l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; } this.stick = { x: sx, y: sy, id: e.pointerId }; this.showStick(p, sx, sy, R); }
      else if (!p.hold) { this.userYaw = clamp(this.userYaw - dx * .0032, -1.25, 1.25); this.pitch = clamp(this.pitch + dy * .0028, -.35, .75); this.lookT = this.clock; }
    });
    const up = e => {
      const p = this.ptr.get(e.pointerId); if (!p) return; this.ptr.delete(e.pointerId);
      if (this.stick && this.stick.id === e.pointerId) { this.stick = null; this.showStick(null); return; }
      if (p.hold) { this.follow = null; this.path = null; return; }
      if (e.type === 'pointerup' && !p.moved && !this.busy && this.mode === 'play') this.tap(e.clientX, e.clientY);
    };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    addEventListener('keydown', e => { if (e.repeat && !this.keys[e.code]) return; this.keys[e.code] = true; if (this.mode === 'play' && !this.busy && /^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (this.mode === 'play' && this.ready && !this.busy && (e.code === 'Space' || e.code === 'Enter')) this.interactNear(); });
    addEventListener('keyup', e => { this.keys[e.code] = false; }); addEventListener('blur', () => { this.keys = {}; this.stick = null; });
  },
  showStick(p, sx, sy, R) {
    const j = document.getElementById('joystick'); if (!j) return; j.classList.toggle('show', !!p); if (!p) return;
    j.style.left = p.x0 + 'px'; j.style.top = p.y0 + 'px'; const k = j.querySelector('i') || j.appendChild(el('i')); k.style.transform = `translate(-50%,-50%) translate(${sx * R}px,${sy * R}px)`;
  },
  screen(v) { const p = this.tmp.copy(v).project(this.cam); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, on: p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1, z: p.z }; },
  hitGround(x, y) { this.ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, this.cam); const p = this.ray.ray.intersectPlane(this.ground, new V3()); return p && p.distanceTo(this.cam.position) < 70 ? p : null; },

  tap(x, y) {
    const W = this.world; if (!W || !this.ready) return; this.hideHint();
    const vm = Math.min(innerWidth, innerHeight), v = new V3(); let best = null, bd = vm * .13;
    // 노란 화살표를 누르면 바로 그 목표로
    if (this._ag && Math.hypot(x - this._ax, y - this._ay) < Math.max(64, vm * .085)) { Sfx.pop(); const g = this.target(); return g.gift ? this.goGift() : this.goWord(g.it); }
    const test = (px, py, pz, o, r = 1) => { v.set(px, py, pz); if (v.distanceTo(this.cam.position) > 45) return; const s = this.screen(v); if (!s.on) return; const d = Math.hypot(s.x - x, s.y - y) / r; if (d < bd && this.visible(px, pz)) { bd = d; best = o; } };
    W.items.forEach(it => { const got = this.got.has(it.w.id); test(it.sp.x, it.top + .7 + (it.lift || 0), it.sp.z, { type: got ? 'again' : 'word', it }, got ? .5 : 1.15); });
    test(W.L.gift.x, 1, W.L.gift.z, { type: 'gift' }, 1.3);
    test(this.pos.x, .7, this.pos.z, { type: 'momo' }, .75);
    ((W.life && W.life.npcs) || []).forEach(n => { if (n.hidden) return; const p = n.group ? n.group.position : n; test(n.x ?? p.x, .8, n.z ?? p.z, { type: 'npc', n }, .9); });
    if (best) {
      if (best.type === 'word') { Sfx.pop(); return this.goWord(best.it); }
      if (best.type === 'again') { const it = best.it; it.pop = 1.2; Sfx.pop(); this.burst(it.sp.x, it.top + .8, it.sp.z, 8); if (it.sign) { it.sign.set(false); it.sign.light(); } return Speech.seq([{ word: it.w.id }]); }
      if (best.type === 'gift') { Sfx.pop(); return this.goGift(); }
      if (best.type === 'momo') { if (Sfx.meow) Sfx.meow(); this.path = null; this.goal = null; this.momo.play('wave'); return this.bubble(pick(['야옹~', 'Meow!', 'Hi!', '헤헤!']), 1300); }
      if (best.type === 'npc') { Sfx.pop(); const n = best.n, p = n.group ? n.group.position : n, nx = n.x ?? p.x, nz = n.z ?? p.z, d = Math.hypot(this.pos.x - nx, this.pos.z - nz) || 1; return this.walkTo(nx + (this.pos.x - nx) / d * 1.9, nz + (this.pos.z - nz) / d * 1.9, () => this.meet(n, true)); }
    }
    const g = this.hitWalk(x, y); Sfx.tap(); if (g) this.walkTo(g.x, g.z, null, true);
  },
  /** 화면의 점이 가리키는 걸을 자리. 벽·간판을 누르면 벽 너머가 아니라 그 벽 바로 앞 */
  hitWalk(x, y) {
    const L = this.world.L, c = this.cam.position; this.ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, this.cam); const d = this.ray.ray.direction, h = Math.hypot(d.x, d.z) || 1e-4, dx = d.x / h, dz = d.z / h;
    const g = this.hitGround(x, y), max = Math.min(26, g ? Math.hypot(g.x - c.x, g.z - c.z) : 18); let lx = c.x, lz = c.z, out = !L.inBuilding(c.x, c.z);
    for (let r = 0; r <= max; r += .4) { const px = c.x + dx * r, pz = c.z + dz * r; if (L.inBuilding(px, pz)) { if (out) break; continue; } out = true; lx = px; lz = pz; }
    return { x: lx, z: lz };
  },
  /** 카메라에서 봤을 때 건물에 가려졌는지 */
  visible(x, z) { const L = this.world.L, c = this.cam.position, d = Math.hypot(x - c.x, z - c.z), n = Math.ceil(d / .8); for (let i = 1; i < n; i++) if (L.inBuilding(c.x + (x - c.x) * i / n, c.z + (z - c.z) * i / n)) return false; return true; },

  walkTo(x, z, cb, mark) {
    const nav = this.world.L.nav, p = nav.path(this.pos, { x, z });
    if (!p) { this.momo.play('surprise'); return; }
    if (mark) { // 빈 곳을 눌렀을 때는 눈에 보이는 데까지만: 모퉁이를 돌아 멀리 가 버리지 않게
      let len = 0; const far = Math.hypot(x - this.pos.x, z - this.pos.z), lim = Math.min(18, far * 1.6 + 4); let tot = 0; for (let i = 1; i < p.length; i++) tot += Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z);
      if (tot > lim) for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], d = Math.hypot(b.x - a.x, b.z - a.z); let r = 0; while (r < d && len + r < Math.min(12, far + 2) && (len + r < 3 || this.visible(a.x + (b.x - a.x) * r / d, a.z + (b.z - a.z) * r / d))) r += .5; len += Math.min(r, d); if (r < d) { p.length = i + 1; p[i] = { x: a.x + (b.x - a.x) * r / d, z: a.z + (b.z - a.z) * r / d }; break; } }
    }
    const e = p[p.length - 1]; if (mark) { const m = this.world.mark; m.position.set(e.x, .05, e.z); m.userData.t = 0; }
    this.trailOn = false; this.goal = cb || null;
    if (p.length === 2 && Math.hypot(e.x - this.pos.x, e.z - this.pos.z) < .3) { this.path = null; if (cb) { this.goal = null; cb(); } return; }
    this.path = p; this.pi = 1; this.near0 = 1e9; this.stuckT = 0; this.ghost = false;
  },
  goWord(it) {
    this.hideHint();
    if (!this.got.has(it.w.id)) { this.aim = it; this.aimT = this.clock; } // 화살표도 고른 단어를 가리키게
    const p = this.standAt(it.sp); this.walkTo(p.x, p.z, () => this.meetWord(it)); },
  goGift() { const g = this.world.L.gift, dx = this.pos.x - g.x, dz = this.pos.z - g.z, d = Math.hypot(dx, dz) || 1; this.walkTo(g.x + dx / d * 2.5, g.z + dz / d * 2.5, () => this.openGift()); },
  interactNear() { const W = this.world; let b = null, bd = 3.4; W.items.forEach(it => { const d = Math.hypot(it.sp.x - this.pos.x, it.sp.z - this.pos.z); if (d < bd) { bd = d; b = it; } }); if (b) return this.goWord(b); if (Math.hypot(W.L.gift.x - this.pos.x, W.L.gift.z - this.pos.z) < 4.2) this.goGift(); },

  /* ---------------- 매 프레임 ---------------- */
  loop() {
    cancelAnimationFrame(this.raf); this.lt = 0; const ov = document.getElementById('overlay'); let hold = 0, acc = 0;
    const f = (t) => {
      if (this.mode === 'off') return; this.raf = requestAnimationFrame(f); if (document.hidden || Game.paused || this.lost || !this.world) { this.lt = 0; return; }
      const ms = this.lt ? t - this.lt : 16; this.lt = t; this.watch(ms);
      // 카드·퀴즈가 떠 있는 동안 뒤쪽 거리는 가끔만 그림 (배터리·발열 절약)
      if (this.mode === 'play' && ov && ov.classList.contains('show')) { hold += ms; acc += ms; if (hold > 1100 && acc < 95) return; } else hold = 0;
      const dt = acc || ms; acc = 0; this.tick(Math.min(.05, dt / 1000));
    };
    this.raf = requestAnimationFrame(f);
  },
  tick(dt) {
    const W = this.world; this.clock += dt;
    if (this.mode === 'attract') this.attractTick(dt);
    else if (this.mode === 'play') { this.move(dt); this.near(dt); this.camera(dt); this.gameFx(dt); }
    const g = this.momo.group; g.position.x = this.pos.x; g.position.z = this.pos.z; g.rotation.y = this.yaw;
    const info = this.info || (this.info = { momo: { x: 0, z: 0, speed: 0 }, cam: this.cam, focus: { x: 0, z: 0 } });
    info.momo.x = this.pos.x; info.momo.z = this.pos.z; info.momo.speed = this.speed; info.focus.x = this.pos.x; info.focus.z = this.pos.z; info.busy = this.mode === 'play' && (this.busy || !this.ready); info.walk = this.mode === 'play' && !!this.walk;
    this.momo.update(dt, this.clock, info);
    for (const m of W.mods) if (m.update) m.update(dt, this.clock, info);
    if (this.halfShadow) { this.R.shadowMap.needsUpdate = (this.fr = (this.fr || 0) + 1) % 2 === 0; }
    this.R.render(W.scene, this.cam);
  },

  move(dt) {
    const nav = this.world.L.nav, P = this.pos; let want = 0, dir = null, pathD = 0, ghost = false;
    // 길게 누르고 있으면 손가락을 따라감
    if (this.ready && !this.busy) for (const p of this.ptr.values()) if (!p.moved && !p.hold && performance.now() - p.t > 320) { p.hold = true; this.goal = null; this.path = null; this.follow = p; this.hideHint(); }
    if (this.busy || !this.ready) { this.follow = null; }
    let ix = 0, iy = 0; if (this.ready && !this.busy) {
      const K = this.keys; if (K.ArrowUp || K.KeyW) iy += 1; if (K.ArrowDown || K.KeyS) iy -= 1; if (K.ArrowLeft || K.KeyA) ix -= 1; if (K.ArrowRight || K.KeyD) ix += 1;
      if (this.stick) { ix = this.stick.x; iy = -this.stick.y; }
      if (this.follow) { const g = this.hitGround(this.follow.x, this.follow.y); if (g) { const dx = g.x - P.x, dz = g.z - P.z, d = Math.hypot(dx, dz); if (d > .7) { dir = Math.atan2(dx, dz); want = clamp(d / 3, .4, 1) * WALK; } } }
    }
    const il = Math.hypot(ix, iy);
    if (il > .15) { this.path = null; this.goal = null; this.trailOn = false; this.lastAct = this.clock; const a = this.camYawNow || 0; dir = a + Math.atan2(-ix, iy); want = Math.min(1, il) * WALK; }
    if (this.path && dir === null) {
      const e = this.path[this.pi], dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz), last = this.pi === this.path.length - 1;
      let rest = d; for (let i = this.pi + 1; i < this.path.length; i++) rest += Math.hypot(this.path[i].x - this.path[i - 1].x, this.path[i].z - this.path[i - 1].z);
      if (d < (last ? .16 : .06) || (!last && d < .45 && nav.line(P, this.path[this.pi + 1]))) { this.near0 = 1e9; this.stuckT = 0; this.ghost = false; if (last) { this.path = null; const cb = this.goal; this.goal = null; this.speed = 0; if (cb) cb(); } else this.pi++; }
      else { dir = Math.atan2(dx, dz); want = Math.min(WALK * (rest > 14 ? 1.18 : 1), Math.max(1.1, rest * 2.6)); pathD = d; if (d < this.near0 - .02) { this.near0 = d; this.stuckT = 0; } else if (this.speed > .5) this.stuckT += dt; if (this.stuckT > .7) this.ghost = true; ghost = this.ghost; } // ghost: 모서리에 걸려 못 나아가면 그 지점까지는 그냥 지나감
      this.lastAct = this.clock;
    }
    const onPath = !!this.path;
    if (this.ready) want = this.kerb(dt, dir, want);
    this.speed = damp(this.speed, want, want > this.speed ? 6 : 10, dt);
    if (dir !== null) {
      const d = angDiff(this.yaw, dir), step = clamp(d, -dt * 9, dt * 9); this.yaw += step; this.momo.setTurn && this.momo.setTurn(step / Math.max(dt, .001));
      let v = this.speed * dt * (Math.abs(d) > 1.2 ? .45 : 1); if (pathD) v = Math.min(v, pathD); // 꺾이는 지점을 지나치지 않게
      const a = onPath ? dir : this.yaw; let nx = P.x + Math.sin(a) * v, nz = P.z + Math.cos(a) * v;
      if (ghost || nav.free(nx, nz)) { P.x = nx; P.z = nz; } else if (nav.free(nx, P.z)) P.x = nx; else if (nav.free(P.x, nz)) P.z = nz; else if (onPath) { P.x = nx; P.z = nz; } else if (!nav.free(P.x, P.z)) { const f = nav.nearest(P.x, P.z); if (f) { P.x = f.x; P.z = f.z; } }
    } else if (this.momo.setTurn) this.momo.setTurn(0);
    if (this.face) { this.yaw += angDiff(this.yaw, Math.atan2(this.face.x - P.x, this.face.z - P.z)) * Math.min(1, dt * 8); }
    this.momo.setSpeed(this.speed < .15 ? 0 : this.speed);
    if (this.speed > 1) { this.stepAcc = (this.stepAcc || 0) + this.speed * dt; if (this.stepAcc > .85) { this.stepAcc = 0; Sfx.step(); } }
  },

  /** 횡단보도: 건너기 전에 신호를 바꾸고, 그 스테이지의 첫 건널목에서는 멈춰서 양쪽을 봄 */
  kerb(dt, dir, want) {
    const L = this.world.L, P = this.pos, X = (r) => L.tileAt(P.x + Math.sin(dir) * r, P.z + Math.cos(dir) * r) === 'x', on = L.tileAt(P.x, P.z) === 'x';
    if (this.hold > 0) {
      this.hold -= dt; const k = this.hold, a = this.holdDir, sd = k > .75 ? 1 : -1; this.lastAct = this.clock; this.momo.lookAt(k > .12 ? this.tmp2.set(P.x + Math.sin(a + sd * 1.25) * 5, 1, P.z + Math.cos(a + sd * 1.25) * 5).clone() : null); return 0;
    }
    const ahead = dir !== null && want > 0 && !on && (X(1) || X(1.8)); this.walk = on || ahead || (dir !== null && want > 0 && (X(3) || X(4.5)));
    if (ahead && !this.crossSaid) { this.crossSaid = true; this.hold = 1.5; this.holdDir = dir; if (!Speech.talking) Speech.seq([{ say: 'crossing', lang: 'both' }]); this.bubble('양쪽을 잘 보고 건너요!', 2400); return 0; }
    // 차가 다 지나가거나 멈출 때까지 잠깐 기다림 (오래 붙잡지는 않음)
    const life = this.world.life; if (ahead && life && life.crossClear && this.carWait < 4 && !life.crossClear(P)) { this.carWait += dt; this.lastAct = this.clock; return 0; } if (!ahead) this.carWait = 0;
    return want;
  },

  /** 가까이 가면 일어나는 일: 동전, 이웃, 횡단보도, 단어 열기 */
  near(dt) {
    const W = this.world, P = this.pos; if (!this.ready) return;
    for (const c of W.coins) if (c.t < 0 && Math.abs(c.x - P.x) < 1 && Math.abs(c.z - P.z) < 1) {
      c.t = 0; this.coinN++; Sfx.coin ? Sfx.coin(this.coinN) : Sfx.tap(); this.burst(c.x, .9, c.z, 6);
      if (!this.busy && this.clock - this.lastSnd > 1.6 && !Speech.talking) { this.lastSnd = this.clock; const k = this.soundKey(); if (k) Speech.seq([{ snd: k }]); }
      const e = document.getElementById('coinCount'); if (e) { e.textContent = `${this.coinN}/${W.coins.length}`; const b = e.parentElement; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
      if (this.coinN === W.coins.length) { confetti(26); Sfx.fanfare(); this.bubble('글자 동전을 다 모았다!', 2400); this.momo.play('happy'); }
    }
    if (this.busy) return;
    for (const it of W.items) { const d = Math.hypot(it.sp.x - P.x, it.sp.z - P.z); const st = this.got.has(it.w.id) ? 'got' : d < 5 ? 'near' : 'todo'; if (st !== it.st) { it.st = st; if (it.ped && it.ped.setState) it.ped.setState(st); }
      // 직접 걸어가서(조이스틱·키보드) 코앞에 서면 자동으로 열기
      if (st === 'near' && d < REACH + .25 && !this.path && this.speed < 2.4 && (it.cool || 0) < this.clock) { it.cool = this.clock + 4; this.meetWord(it); return; } }
    for (const n of (W.life && W.life.npcs) || []) { if (n.hidden) continue; const p = n.group ? n.group.position : n, x = n.x ?? p.x, z = n.z ?? p.z; if (!this.met.has(n) && Math.hypot(x - P.x, z - P.z) < 3 && this.visible(x, z)) { this.met.add(n); this.meet(n); break; } }
    // 선물 상자도 코앞까지 걸어가면 열림 (닫은 뒤에는 한 번 멀어져야 다시 열림)
    { const d = Math.hypot(W.L.gift.x - P.x, W.L.gift.z - P.z); if (d > 3.6) this.giftArmed = true; else if (d < 2.7 && this.giftArmed && this.allGot() && !this.path && this.speed < 2.4) { this.giftArmed = false; return this.openGift(); } }
    // 길을 못 찾는 것 같으면 발자국 길잡이
    const idle = this.clock - this.lastAct; if (idle > 5 && !this.trailOn && !this.tut) this.showTrail();
    if (this.clock - this.lastHelp > 13 && (idle > 9 || this.clock - this.lastGot > 32)) {
      this.lastHelp = this.clock; this.showTrail(); if (!this.path && this.speed < .5) { const p = W.trailP && W.trailP[4]; if (p) { this.face = { x: p.x, z: p.z }; setTimeout(() => { if (!this.busy) this.face = null; }, 900); } this.momo.play('wave'); }
      this.bubble('이쪽이야!', 2400); if (!Speech.talking) Speech.seq([{ say: 'follow', lang: 'both' }]);
    }
  },
  soundKey() { if (this.ch.type === 'alphabet') return this.s.letter; const k = this.s.id.split('-')[1], M = { a_e: 'ay', i_e: 'igh', o_e: 'oa', u_e: 'yoo' }; return M[k] || (SOUND[k] || RIMES.includes(k) || BLENDS.includes(k) ? k : null); },
  meet(n, tapped) {
    const line = 'npc' + (1 + Math.floor(Math.random() * 6)), t = voiceText(line); if (n.group) this.momo.lookAt(this.tmp2.set(n.group.position.x, 1, n.group.position.z)); setTimeout(() => this.momo.lookAt(null), 1800);
    if (n.hello) n.hello(); if (tapped) this.momo.play('wave');
    if (tapped || !Speech.talking) { this.bubble(t[0], 2400, n); Speech.seq([{ say: line, lang: tapped ? 'both' : 'en' }]); }
  },
  target() { const W = this.world, P = this.pos; if (this.aim && this.clock - this.aimT < 25 && !this.got.has(this.aim.w.id)) return { x: this.aim.sp.x, z: this.aim.sp.z, it: this.aim }; const left = W.items.filter(it => !this.got.has(it.w.id)); if (!left.length) return { x: W.L.gift.x, z: W.L.gift.z, gift: true }; return left.map(it => ({ x: it.sp.x, z: it.sp.z, it, d: (it.i === 0 ? 0 : it.i * 6) + Math.hypot(it.sp.x - P.x, it.sp.z - P.z) })).sort((a, b) => a.d - b.d)[0]; },
  showTrail() {
    if (!this.world || !this.world.items || this.mode !== 'play') return;
    const W = this.world, t = this.target(), g = t.it ? this.standAt(t.it.sp) : { x: t.x, z: t.z + 2 }, p = W.L.nav.path(this.pos, g); if (!p) return;
    this.trailOn = true; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0), one = new V3(1, 1, 1); let n = 0, acc = 1.5; W.trailP = [];
    for (let i = 1; i < p.length && n < 40; i++) { const a = p[i - 1], b = p[i], d = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z); while (acc < d && n < 40) { const s = n % 2 ? .26 : -.26, x = a.x + (b.x - a.x) * acc / d + Math.cos(yaw) * s, z = a.z + (b.z - a.z) * acc / d - Math.sin(yaw) * s; W.trailP.push({ x, z }); q.setFromAxisAngle(up, yaw + Math.PI); W.trail.setMatrixAt(n++, M.compose(this.tmp.set(x, .045, z), q, one)); acc += 1.05; } acc -= d; }
    W.trailN = n; W.trail.count = 0; W.trailT = 0; W.trail.instanceMatrix.needsUpdate = true;
  },
  /** 처음 온 아이에게: 손가락이 바닥 → 첫 단어를 차례로 톡톡 가리킴 */
  tutor() {
    const u = this.tut; if (!u || !this.ready || this.busy || this.introT < 1) return this.hand(null);
    const P = this.pos; if (u.k === 0 && Math.hypot(P.x - u.x, P.z - u.z) > 1.6) { u.k = 1; u.said = false; }
    if (u.k === 0) { // 첫 단어로 가는 길 위의 바닥 (모모에게 가려지지 않게 살짝 옆)
      if (!u.p) { const g = this.target(), p = this.world.L.nav.path(P, g.it ? this.standAt(g.it.sp) : g); let q = { x: P.x, z: P.z - 3 }; if (p) { let left = 3.2; for (let i = 1; i < p.length && left > 0; i++) { const d = Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z), k = Math.min(1, left / (d || 1)); q = { x: lerp(p[i - 1].x, p[i].x, k), z: lerp(p[i - 1].z, p[i].z, k) }; left -= d; } }
        if (Math.abs(q.x - P.x) < 1.1 && this.world.L.nav.free(P.x + 1.3, q.z)) q.x = P.x + 1.3; u.p = q; }
      return this.hand(this.tmp2.set(u.p.x, .05, u.p.z)); }
    const g = this.target(), v = this.tmp2.set(g.x, 1, g.z), d = Math.hypot(g.x - P.x, g.z - P.z), s = this.screen(v);
    if (d < 40 && s.on && !this.path && this.visible(g.x, g.z)) { if (!u.said && !Speech.talking) { u.said = true; Speech.seq([{ say: 'tapWord', lang: 'both' }]); } this.hand(v); return; }
    // 단어가 아직 안 보이면 화살표를 누르라고 알려 줌
    const e = document.getElementById('guideArrow'), on = !this.path && this._ag && e && e.classList.contains('show'); if (on) { if (!this.trailOn) this.showTrail(); if (!u.arrow && !Speech.talking) { u.arrow = true; Speech.seq([{ say: 'follow', lang: 'both' }]); } this.handAt(this._ax + 6, this._ay + 10); } else this.hand(null);
  },
  hand(v) { const s = v && this.screen(v); if (s && s.on) this.handAt(s.x, s.y); else this.handAt(null); },
  handAt(x, y) { const e = document.getElementById('tapHand'); if (!e) return; e.classList.toggle('show', x !== null); if (x !== null) e.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; },
  hideHint() { this.lastAct = this.clock; this.trailOn = false; if (this.world && this.world.trail) this.world.trail.count = 0; },

  /* ---------------- 카메라 ---------------- */
  introCam(k) { // 하늘에서 거리로 내려오는 첫 장면
    const S = this.pos, e = smooth(clamp(k, 0, 1)), L = this.world.L; let h = lerp(11, CAM.high, e), b = lerp(3.4, CAM.dist, e);
    while (b > 1.5 && L.inBuilding(S.x, S.z + b + .4)) b -= .25;
    this.cam.position.set(S.x + Math.sin((1 - e) * 1.2) * 1.6, h, S.z + b); this.camLook = this.camLook || new V3(); this.camLook.set(S.x, lerp(3.6, CAM.look + .25, e), S.z - lerp(13, 2.2, e)); this.cam.lookAt(this.camLook); this.camH = h; this.camD = b;
  },
  camera(dt) {
    const P = this.pos, L = this.world.L;
    if (this.introT < 1) { if (this.ready || this.introT > 0) this.introT += dt / (this.skipIntro ? .5 : 2.6); this.introCam(this.introT); this.camYaw = Math.PI; this.camYawNow = Math.PI; return; }
    if (this.shot) { // 연출 컷
      const s = this.shot, c = this.cam.position, k = 1 - Math.exp(-s.k * dt); if (!this.camLook) this.camLook = s.t.clone(); this.camLook.lerp(s.t, k);
      // 바라보는 점을 중심으로 돌면서 다가감 (점을 뚫고 지나가며 뒤집히지 않게)
      const a = Math.atan2(c.x - s.t.x, c.z - s.t.z), a1 = Math.atan2(s.p.x - s.t.x, s.p.z - s.t.z), r = Math.hypot(c.x - s.t.x, c.z - s.t.z), r1 = Math.hypot(s.p.x - s.t.x, s.p.z - s.t.z);
      const na = a + clamp(angDiff(a, a1) * k, -dt * 2.6, dt * 2.6), nr = r + (r1 - r) * k; c.set(s.t.x + Math.sin(na) * nr, damp(c.y, s.p.y, s.k, dt), s.t.z + Math.cos(na) * nr); this.cam.lookAt(this.camLook);
      const f0 = this.fov0 || CAM.fov; if (Math.abs(this.cam.fov - f0) > .05) { this.cam.fov = damp(this.cam.fov, f0, 4, dt); this.cam.updateProjectionMatrix(); } return;
    }
    const moving = this.speed > .6;
    if (!moving && !this.ptr.size && this.clock - (this.lookT || -9) > 1.6) { this.userYaw = damp(this.userYaw, 0, 1.4, dt); this.pitch = damp(this.pitch, 0, 1.2, dt); }
    if (moving && this.clock - (this.lookT || -9) > .8) { this.camYaw += clamp(angDiff(this.camYaw, this.yaw) * (1 - Math.exp(-dt * (this.stick || this.follow ? 1.1 : 1.9))), -dt * 1.3, dt * 1.3); this.userYaw = damp(this.userYaw, 0, 1.6, dt); this.pitch = damp(this.pitch, 0, 1.2, dt); }
    // 뒤가 벽이면 거리를 줄이기 전에 옆으로 비켜 서 봄 (정수리만 내려다보는 화면 방지)
    const big = (this.world.occ || []).filter(o => o.y1 > 1.5 && (o.y0 || 0) < 1.5 && (o.r ? o.r > .45 : Math.max(o.w, o.d) > .9) && Math.abs(o.x - P.x) < 8 && Math.abs(o.z - P.z) < 8); // 가판대·트럭처럼 큰 물건도 피함
    const room = (y) => { const sx = Math.sin(y), sz = Math.cos(y); for (let r = 1; r <= CAM.dist + .5; r += .25) { const x = P.x - sx * r, z = P.z - sz * r; if (L.inBuilding(x, z) || L.inBuilding(x + sz * .45, z - sx * .45) || L.inBuilding(x - sz * .45, z + sx * .45)) return Math.max(1.8, r - .6); if (r > 1.6 && big.some(o => .9 + r * .34 < o.y1 && (o.r ? Math.hypot(x - o.x, z - o.z) < o.r + .2 : Math.abs(x - o.x) < o.w / 2 + .2 && Math.abs(z - o.z) < o.d / 2 + .2))) return Math.max(2.2, r - .5); } return CAM.dist; };
    const base = this.camYaw + this.userYaw; let want = 0;
    if (room(base) < 4.2) { if (this.yawGoal && room(base + this.yawGoal) >= 3.8) want = this.yawGoal; else { let b = room(base) + .6; for (const o of [.45, -.45, .9, -.9, 1.35, -1.35]) { const r = Math.min(4.4, room(base + o)) - Math.abs(o) * .4; if (r > b) { b = r; want = o; } } } }
    this.yawGoal = want; this.yawOff = damp(this.yawOff || 0, want, want ? 3 : 1.4, dt);
    const yaw = base + this.yawOff, sx = Math.sin(yaw), sz = Math.cos(yaw); this.camYawNow = yaw; const d = room(yaw);
    this.camD = damp(this.camD || d, d, d < (this.camD || d) ? 9 : 2.2, dt); const near = 1 - clamp((this.camD - 1.8) / (CAM.dist - 1.8), 0, 1);
    { const fv = (this.fov0 || CAM.fov) + near * 9; if (Math.abs(fv - this.cam.fov) > .05) { this.cam.fov = fv; this.cam.updateProjectionMatrix(); } }
    const h = CAM.high + this.pitch * 3.4 - near * .5; this.camH = damp(this.camH || h, h, 5, dt);
    let cx = P.x - sx * this.camD, cz = P.z - sz * this.camD; const k = 9;
    // 벽에 바짝 붙지 않게 골목 안쪽으로 살짝 비켜 섬
    let l = 0, rr = 0; for (let e = 0; e <= 4; e += 2) for (let q = .3; q <= 3.3; q += .3) { const ax = cx + sx * e, az = cz + sz * e; if (L.inBuilding(ax + sz * q, az - sx * q)) l = Math.max(l, 3.3 - q); if (L.inBuilding(ax - sz * q, az + sx * q)) rr = Math.max(rr, 3.3 - q); } // 차양이 튀어나온 만큼, 조금 앞쪽 벽까지 보고 비킴
    this.camS = damp(this.camS || 0, clamp(rr - l, -2.4, 2.4), 4, dt); cx += sz * this.camS; cz -= sx * this.camS;
    this.cam.position.set(damp(this.cam.position.x, cx, k, dt), this.camH, damp(this.cam.position.z, cz, k, dt));
    const ahead = lerp(2.4, 1.5, near), ly = CAM.look + .25 - this.pitch * 1.1; if (!this.camLook) this.camLook = new V3(P.x, ly, P.z); this.camLook.set(damp(this.camLook.x, P.x + sx * ahead, 8, dt), damp(this.camLook.y, ly, 6, dt), damp(this.camLook.z, P.z + sz * ahead, 8, dt)); this.cam.lookAt(this.camLook);
  },
  /** 건물 속으로 들어가지 않는 카메라 위치 */
  safe(x, y, z, tx, tz) { const L = this.world.L; for (let k = 1; k > .15; k -= .05) { const px = tx + (x - tx) * k, pz = tz + (z - tz) * k; if (![[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]].some(([a, b]) => L.inBuilding(px + a, pz + b))) return new V3(px, y, pz); } return new V3(tx, y + 1, tz); },
  /** a→b 사이를 건물이나 키 큰 물건이 가리는지. skip: 무시할 자리(단어·선물) */
  hidden(a, b, skip) {
    const W = this.world, L = W.L, n = Math.ceil(a.distanceTo(b) / .3);
    for (let i = 0; i < n; i++) {
      const k = i / n, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k; if (y < 7 && L.inBuilding(x, z) && k < .96) return true;
      for (const o of W.occ || []) { if (y > (o.y1 ?? o.h ?? 2) || y < (o.y0 || 0)) continue; const dx = Math.abs(x - o.x), dz = Math.abs(z - o.z); if (dx > 4 || dz > 4) continue; if (skip && Math.hypot(o.x - skip.x, o.z - skip.z) < 1.3) continue; if (o.r ? dx * dx + dz * dz < (o.r + .08) ** 2 : dx < o.w / 2 + .08 && dz < o.d / 2 + .08) return true; }
    }
    return false;
  },
  /** 여러 자리를 재 보고 다 잘 보이는 카메라 자리를 고름. o = 중심, base = 기준 각도, targets = 꼭 보여야 할 점들 */
  bestSpot(o, base, angs, dists, highs, targets, skip, block) { // block: 모모가 가리면 안 되는 점들 {r, t}
    const L = this.world.L, c = this.cam.position, a0 = Math.atan2(c.x - o.x, c.z - o.z); let best = null, bs = -1e9;
    for (const a of angs) for (const d of dists) for (const h of highs) {
      const x = o.x + Math.sin(base + a) * d, z = o.z + Math.cos(base + a) * d; let bad = 0;
      if ([[0, 0], [.55, 0], [-.55, 0], [0, .55], [0, -.55]].some(([p, q]) => L.inBuilding(x + p, z + q))) continue;
      for (const q of this.world.occ || []) { const dx = Math.abs(x - q.x), dz = Math.abs(z - q.z); if (h < (q.y1 ?? q.h ?? 2) + .3 && h > (q.y0 || 0) - .3 && dx < (q.r || q.w / 2) + .5 && dz < (q.r || q.d / 2) + .5) { bad = 1; break; } }
      const v = new V3(x, h, z); let sc = -bad * 6; for (const t of targets) if (this.hidden(v, t, skip)) sc -= t.w || 2;
      if (block) for (const t of block.t) { const ex = t.x - x, ez = t.z - z, P = this.pos, k = clamp(((P.x - x) * ex + (P.z - z) * ez) / (ex * ex + ez * ez || 1), 0, 1); if (k < .97 && h + (t.y - h) * k < 1.45 && Math.hypot(x + ex * k - P.x, z + ez * k - P.z) < block.r) sc -= 1.5; }
      sc -= Math.abs(angDiff(a0, base + a)) * .55 + dists.indexOf(d) * .18 + highs.indexOf(h) * .22; if (sc > bs) { bs = sc; best = v; }
    }
    return best;
  },
  cut(p, t, k = 4) {
    const c = this.cam.position, a = Math.atan2(c.x - t.x, c.z - t.z), b = Math.atan2(p.x - t.x, p.z - t.z); this.shot = { p, t, k };
    if (Math.abs(angDiff(a, b)) > 1.9) { c.copy(p).lerp(t, -.06); this.camLook = t.clone(); } // 반 바퀴 넘게 돌아야 하면 영화처럼 장면을 바꿈
  }, endCut() { if (!this.shot) return; this.shot = null; const c = this.cam.position; this.camYaw = Math.atan2(this.pos.x - c.x, this.pos.z - c.z); this.userYaw = 0; this.pitch = 0; this.camD = Math.hypot(this.pos.x - c.x, this.pos.z - c.z); this.camH = c.y; },

  /* ---------------- 효과 ---------------- */
  burst(x, y, z, n) { const W = this.world; for (let i = 0; i < n; i++) { const s = W.sp[W.spi = (W.spi + 1) % W.sp.length], a = Math.random() * 6.28, v = 1.4 + Math.random() * 2.4; s.life = .7 + Math.random() * .5; s.x = x; s.y = y; s.z = z; s.vx = Math.cos(a) * v; s.vz = Math.sin(a) * v; s.vy = 2.4 + Math.random() * 2.6; } },
  stepSparks(W, dt) { const M = this._sm || (this._sm = new THREE.Matrix4()); W.sp.forEach((s, i) => { if (s.life > 0) { s.life -= dt; s.vy -= 8 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; } const k = Math.max(0, Math.min(1, s.life * 2)); M.makeRotationY(s.life * 9).scale(this.tmp.set(k, k * 1.6, k)).setPosition(s.x, s.y, s.z); W.sparks.setMatrixAt(i, M); }); W.sparks.instanceMatrix.needsUpdate = true; },
  gameFx(dt) {
    const W = this.world, t = this.clock, M = this._cm || (this._cm = new THREE.Matrix4()), idx = this._ci || (this._ci = [0, 0]); idx[0] = idx[1] = 0;
    for (const c of W.coins) { let y = .78 + Math.sin(t * 2.2 + c.ph) * .08, s = 1, r = Math.atan2(this.cam.position.x - c.x, this.cam.position.z - c.z) + Math.sin(t * 1.7 + c.ph) * .6; if (c.t >= 0) { c.t += dt; y += c.t * 3.2; r += c.t * 18; s = Math.max(0, 1 - c.t * 1.9); } M.makeRotationY(r).scale(this.tmp.setScalar(s)).setPosition(c.x, y, c.z); W.coinMesh[c.k].setMatrixAt(idx[c.k]++, M); }
    W.coinMesh.forEach(m => { m.instanceMatrix.needsUpdate = true; });
    for (const it of W.items) { const got = this.got.has(it.w.id); it.pop = Math.max(0, it.pop - dt); const hop = it.pop > 0 ? Math.sin((1.2 - it.pop) / 1.2 * Math.PI) : 0; if (it.wrap) this.wrapFx(it, dt, t); it.g.position.y = it.top + (it.lift || 0) + (got ? 0 : .1 + Math.sin(t * 1.8 + it.i) * .07) + hop * 1.1; it.g.rotation.y = it.yaw + (got ? 0 : Math.sin(t * .7 + it.i * 2) * .45) + (it.pop > 0 ? Math.sin((1.2 - it.pop) / 1.2 * Math.PI * 2) * .45 : 0); const o = it.beam.userData.op; const u = it.beam.material.uniforms.o; u.value = damp(u.value, got ? 0 : this.busy ? o * .3 : o * (.8 + Math.sin(t * 2.4 + it.i) * .2), 4, dt); it.beam.visible = u.value > .005; }
    if (W.giftBeam.visible) { const u = W.giftBeam.material.uniforms.o; u.value = damp(u.value, this.busy ? 0 : .3 + Math.sin(t * 3) * .08, this.busy ? 9 : 3, dt); }
    if (this.trailOn) { W.trailT += dt; const T1 = W.trailN / 11 + 2.2, tt = W.trailT % T1; W.trail.count = Math.min(W.trailN, Math.floor(tt * 11)); W.trail.material.opacity = Math.min(1, (T1 - tt) * 2.5); } // 목표 쪽으로 달려가는 발자국을 되풀이
    this.tutor();
    const mk = W.mark; if (mk.userData.t !== undefined) { mk.userData.t += dt; const a = mk.userData.t; mk.material.opacity = Math.max(0, .95 - a * 1.5); mk.scale.setScalar(.5 + Math.min(1, a * 3) * .7); }
    this.stepSparks(W, dt);
    // 말풍선 위치
    const b = this.bub; if (b && b.on) {
      const e = $('#speechBubble'), v = this.tmp2, npc = b.who && b.who.group; if (npc) { b.who.group.getWorldPosition(v); v.y += b.who.h || 1.6; } else this.momo.headTop.getWorldPosition(v);
      const far = npc && Math.hypot(v.x - this.pos.x, v.z - this.pos.z) > 7, s = this.screen(v), off = s.z > 1 || s.x < -innerWidth * .04 || s.x > innerWidth * 1.04 || s.y > innerHeight * 1.08;
      if (npc && !this.visible(v.x, v.z)) b.hid = (b.hid || 0) + dt; else b.hid = 0;
      if (t > b.end || far || (npc && (off || this.busy || b.hid > .3))) this.bubble(''); else {
        if (!b.w) { b.w = e.offsetWidth; b.h = e.offsetHeight; const h = $('#scene .hud'); b.top = (h ? h.getBoundingClientRect().bottom : 70) + 14; }
        const hw = b.w / 2 + 12, x = clamp(s.x, hw, innerWidth - hw), y = clamp(s.y, b.top + b.h + 12, innerHeight - 20); e.style.opacity = off ? 0 : 1;
        if (Math.abs(x - (b.x || 0)) > .4 || Math.abs(y - (b.y || 0)) > .4) { b.x = x; b.y = y; e.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; e.style.setProperty('--tail', clamp(s.x - x, -b.w / 2 + 22, b.w / 2 - 22).toFixed(0) + 'px'); }
      }
    }
    // 화면 밖 목표를 가리키는 화살표
    if (this.busy || !this.ready || this.introT < 1) this.arrow(null); else { const g = this.target(), v = this.tmp2.set(g.x, 1.2, g.z), s = this.screen(v); const far = Math.hypot(g.x - this.pos.x, g.z - this.pos.z) > 4; const hid = !s.on || !this.visible(g.x, g.z); this.arrow(far && hid && !(this.tut && this.tut.k === 0) ? g : null); }
  },
  arrow(g) {
    const e = document.getElementById('guideArrow'); if (!e) return; e.classList.toggle('show', !!g); if (!g) { this._ag = null; return; }
    // 실제로 걸어갈 길의 방향을 가리킴 (0.4초마다 갱신)
    if (!this._ag || this._ag.key !== g.x + ',' + g.z || this.clock - this._ag.t > .4) { const p = this.world.L.nav.path(this.pos, g.it ? this.standAt(g.it.sp) : { x: g.x, z: g.z + 2 }); let q = g; if (p) { let i = 1; while (i < p.length - 1 && Math.hypot(p[i].x - this.pos.x, p[i].z - this.pos.z) < 3) i++; q = p[i]; } this._ag = { key: g.x + ',' + g.z, t: this.clock, q }; }
    const q = this._ag.q, rel = angDiff(this.camYawNow, Math.atan2(q.x - this.pos.x, q.z - this.pos.z)), a = -rel, rx = innerWidth * .36, ry = innerHeight * .3, x0 = innerWidth / 2 + Math.sin(a) * rx, y0 = innerHeight * .54 - Math.cos(a) * ry; const y = y0, x = this.offMural(x0, y0, Math.sin(a));
    const px = this._ax === undefined ? x : lerp(this._ax, x, .18), py = this._ay === undefined ? y : lerp(this._ay, y, .18); this._ax = px; this._ay = py;
    e.style.translate = `${px.toFixed(1)}px ${py.toFixed(1)}px`; e.style.setProperty('--a', (a * 180 / Math.PI) + 'deg'); e.classList.toggle('gift', !!g.gift);
  },
  /** 화살표가 벽화의 오늘 글자를 가리지 않게 옆으로 비킴 */
  offMural(x, y, side) {
    const m = this.world.L.mural; if (!m || !this.visible(m.x, m.z + 1)) return x; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const e of [-.45, .45]) for (const h of [1.2, 5.6]) { const s = this.screen(this.tmp.set(m.x + m.w * e, h, m.z)); if (s.z > 1) return x; x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); }
    const r = Math.min(60, innerHeight * .08); if (x < x0 - r || x > x1 + r || y < y0 - r || y > y1 + r) return x;
    const L = x0 - r * 1.3, R = x1 + r * 1.3, fit = v => v > r && v < innerWidth - r, a = side < 0 ? L : side > 0 ? R : x - x0 < x1 - x ? L : R, b = a === L ? R : L; return fit(a) ? a : fit(b) ? b : x;
  },
  bubble(text, ms = 2000, who) { const e = document.getElementById('speechBubble'); if (!e) return; const on = !!text; e.classList.toggle('show', on); if (on) e.textContent = text; this.bub = on ? { on, end: this.clock + ms / 1000, who } : null; },

  /* ---------------- HUD ---------------- */
  renderHud() {
    const s = this.s, ch = this.ch; $('#sceneTitle').innerHTML = ch.type === 'alphabet' ? `${s.letter.toUpperCase()} ${s.letter}` : `${s.label.replace('_', '–')}<small>${s.ko || ''}</small>`;
    $('#scene').style.setProperty('--c', ch.color); { const f = document.getElementById('coinFace'); if (f) { const t = ch.type === 'alphabet' ? s.letter.toUpperCase() : s.label.replace(/^-/, '').split('·')[0].replace('_', '-'); f.textContent = t; f.className = 'coin-face s' + Math.min(3, t.length); } }
    const box = $('#scene .slots'); box.innerHTML = '';
    // 아직 못 찾은 단어는 그림자로 보여 줌. 누르면 이름을 들려주고 길을 알려 주고, 한 번 더 누르면 걸어감
    const nx = this.words.find(w => !this.got.has(w.id));
    this.words.forEach((w, i) => {
      const got = this.got.has(w.id), e = el('button', 'slot ' + (got ? 'got' : 'todo') + (w === nx ? ' next' : '')); e.setAttribute('aria-label', got ? w.word : '아직 못 찾은 단어'); Img.word(e, w.src); box.appendChild(e);
      e.addEventListener('click', () => { if (this.busy || !this.ready) return; Speech.seq([{ word: w.id }, ...(got ? [{ ko: w.id }] : [])]); if (got) return Sfx.pop(); const it = this.world.items[i]; Sfx.tap(); if (this.aim === it && this.clock - this.aimT < 6) { this.aim = null; return this.goWord(it); } this.aim = it; this.aimT = this.clock; this.showTrail(); });
    });
    const gs = el('button', 'slot gift-slot' + (this.allGot() ? ' on' : ''), (window.ICON && ICON.gift) || '🎁'); gs.setAttribute('aria-label', '선물 상자'); box.appendChild(gs);
    gs.addEventListener('click', () => { if (this.busy || !this.ready) return; if (this.allGot()) return this.goGift(); gs.classList.remove('wig'); void gs.offsetWidth; gs.classList.add('wig'); Sfx.bad(); Speech.seq([{ say: 'needAll', lang: 'both' }]); this.showTrail(); });
    const c = document.getElementById('coinCount'); if (c && this.world && this.world.coins) c.textContent = `${this.coinN || 0}/${this.world.coins.length}`; else if (c) c.textContent = '0';
  },
  allGot() { return this.words.every(w => this.got.has(w.id)); },

  /* ---------------- 단어 만나기 ---------------- */
  async meetWord(it) {
    if (this.busy) return; const s0 = this.s, W0 = this.world; this.busy = true; this.path = null; this.goal = null; this.stick = null; this.showStick(null); this.hideHint(); this.arrow(null); it.cool = this.clock + 6;
    const { sp } = it, P = this.pos; this.face = { x: sp.x, z: sp.z }; this.momo.lookAt(new V3(sp.x, it.top + .6, sp.z)); this.momo.play('surprise');
    // 모모와 단어를 옆에서 함께 잡는 컷 (물건에 가리지 않는 자리를 골라서)
    const nyaw = Math.atan2(sp.nx, sp.nz), mid = new V3(sp.x + sp.nx * .7, 1.25, sp.z + sp.nz * .7), A = [.82, -.82, .55, -.55, 1.1, -1.1, .25, -.25];
    const head = new V3(P.x, .8, P.z), obj = new V3(sp.x, it.top + .6, sp.z), p1 = this.bestSpot(mid, nyaw, A, [4.6, 4, 5.4], [2, 2.7], [head, obj, new V3(sp.x, it.top + 1.1, sp.z)], sp) || this.safe(sp.x + sp.nx * 3.4, 2, sp.z + sp.nz * 3.4, sp.x + sp.nx * 1.4, sp.z + sp.nz * 1.4);
    this.cut(p1, mid, 4.5); this.bubble(''); this.hand(null);
    if (it.wrap && it.wrap.t < 0) { await sleep(620); if (!this.running || this.s !== s0) return; this.unwrap(it); this.momo.play('surprise'); await sleep(450); if (!this.running || this.s !== s0) return; }
    await sleep(850); if (!this.running || this.s !== s0) return;
    Activities.wordCard(this.ch, s0, it.w.src, async () => {
      if (!this.running || this.s !== s0) return; const fresh = !this.got.has(it.w.id);
      if (fresh) {
        this.got.add(it.w.id); Store.addWord(it.w.id); this.lastGot = this.lastHelp = this.clock; this.aim = null; if (this.tut) { this.tut = null; Store.d.tut = 1; Store.save(); } it.pop = 1.2; it.st = 'got'; if (it.ped && it.ped.setState) it.ped.setState('got');
        Sfx.collect(); this.burst(sp.x, it.top + .8, sp.z, 26); this.renderHud(); this.momo.play('happy');
        // 간판에 불이 켜지는 순간
        const sg = it.sign, sy = sg && sg.position ? sg.position.y : 3.6, sw = (sg && sg.width || 2.6) / 2, wall = new V3(sp.wx + sp.nx * .8, (sy + .9) / 2 + .15, sp.wz + sp.nz * .8), at = (k, y) => new V3(sp.wx + sp.nx * .3 + sp.nz * k, y, sp.wz + sp.nz * .3 - sp.nx * k);
        const tl = [at(-sw, sy), at(sw, sy), at(0, sy)]; tl.forEach(v => { v.w = 3; }); const back = this.bestSpot(wall, nyaw, [.55, -.55, .3, -.3, .8, -.8, .08], [7.6, 6.8, 8.6], [1.9, 2.6, 3.3], [...tl, obj, head], sp, { r: .75, t: [obj, new V3(sp.x, it.top + .2, sp.z)] }) || this.safe(sp.wx + sp.nx * 7.2, 1.9, sp.wz + sp.nz * 7.2, sp.x + sp.nx * 2, sp.z + sp.nz * 2);
        this.cut(back, wall, 3.4); await sleep(420); if (!this.running || this.s !== s0) return;
        if (Sfx.neon) Sfx.neon(); const lit = sg ? sg.light() : null; if (W0.street && W0.street.spotLight && sg) W0.street.spotLight(it.i, true, sg.colors && sg.colors[1]); await sleep(500); this.burst(sp.wx + sp.nx * .4, sy, sp.wz + sp.nz * .4, 16);
        const sk = this.soundKey(); Speech.seq([...(sk ? [{ snd: sk }, { pause: 120 }] : []), { word: it.w.id }]); await Promise.race([lit || sleep(0), sleep(900)]); await sleep(sk ? 1150 : 850); this.saveRun(); if (!this.running || this.s !== s0) return;
      }
      this.face = null; this.momo.lookAt(null); this.endCut(); this.busy = false; this.lastAct = this.clock; it.cool = this.clock + 5;
      if (fresh && this.allGot()) {
        const W = this.world; if (W.box && W.box.setReady) W.box.setReady(true); W.giftBeam.visible = true; this.renderHud();
        if (W.box && W.box.setReady) W.box.setReady(true); this.bubble('선물 상자로 가자!', 2800); Speech.seq([{ say: 'openGift', lang: 'both' }]); setTimeout(() => { if (this.running && !this.busy) this.showTrail(); }, 700);
      } else if (fresh) { this.bubble(pick(['Yay!', 'Good!', 'Wow!', 'Nice!']), 1200); setTimeout(() => { if (this.running && !this.busy && !this.path && this.speed < .5) this.showTrail(); }, 1600); }
    });
  },
  /* ---------------- 선물 상자 ---------------- */
  async openGift() {
    if (this.busy) return; const s0 = this.s, W = this.world, g = W.L.gift;
    if (!this.allGot()) { Sfx.bad(); this.momo.play('sad'); this.bubble(`단어를 다 모아야 열려요 (${this.got.size}/${this.words.length})`, 2600); Speech.seq([{ say: 'needAll', lang: 'both' }]); setTimeout(() => { if (this.running && !this.busy) this.showTrail(); }, 900); return; }
    this.busy = true; this.path = null; this.hideHint(); this.arrow(null); this.bubble(''); this.face = { x: g.x, z: g.z };
    const dx = this.pos.x - g.x, dz = this.pos.z - g.z, d = Math.hypot(dx, dz) || 1, look = new V3(g.x + dx / d * .6, 1.2, g.z + dz / d * .6), tg = [new V3(this.pos.x, .8, this.pos.z), new V3(g.x, 1.5, g.z), new V3(g.x, .5, g.z)];
    this.cut(this.bestSpot(look, Math.atan2(dx, dz), [.8, -.8, 1.1, -1.1, .55, -.55, 1.4, -1.4, .1], [5.6, 4.8, 6.4], [2.1, 2.8, 3.5], tg, g, { r: 1, t: [tg[1], tg[2]] }) || this.safe(g.x + dx / d * 5.4, 2.6, g.z + dz / d * 5.4, g.x + dx / d * 1.5, g.z + dz / d * 1.5), look, 4);
    await sleep(700); if (!this.running || this.s !== s0) return; Sfx.whoosh(); this.burst(g.x, 1.6, g.z, 40); this.momo.play('happy'); if (W.box && W.box.open) await Promise.race([W.box.open(), sleep(1400)]); await sleep(300); if (!this.running || this.s !== s0) return;
    Activities.stageChallenge(this.ch, s0, this.words.map(w => w.src), (stars) => {
      Store.setStars(s0.id, stars); this.done = true; this.clearRunSave();
      const end = (fn) => () => { this.busy = false; this.face = null; this.shot = null; fn(); };
      Activities.result(stars, this.words.map(w => w.src), { again: end(() => this.start(this.ch, s0)), map: end(() => Game.show('stages')), next: end(() => Game.nextStage()) });
    });
  },
  sayTitle(intro) {
    const s = this.s, first = intro && this.tut ? [{ say: 'tapWalk', lang: 'both' }, { pause: 350 }] : []; // 처음에는 걷는 법부터
    if (this.ch.type === 'alphabet') return Speech.seq([...first, { letter: s.letter }, { pause: 150 }, { snd: s.letter }, { snd: s.letter }, ...(intro ? [{ pause: 400 }, { say: 'tapPics', lang: 'both' }] : [])]);
    // 매직 e 는 긴 소리, 자음 이어 읽기는 두 소리를 차례로, 단어 가족(-at)은 그대로 읽기
    const MAGIC = { a_e: 'ay', i_e: 'igh', o_e: 'oa', u_e: 'yoo' }, key = s.id.split('-')[1]; let items;
    if (MAGIC[key]) items = [{ say: 'magicE', lang: intro ? 'both' : 'en' }, { pause: 150 }, { snd: MAGIC[key] }];
    else if (this.ch.id === 'blend') items = [{ snd: key[0] }, { snd: key[1] }, { pause: 200 }, { snd: key }, { pause: 200 }, { snd: key }]; // 하나씩 → 이어서
    else items = [{ snd: key }, { pause: 200 }, { snd: key }];
    if (intro) { items.push({ pause: 400 }); if (this.ch.id === 'digraph') items.push({ say: 'digraph', lang: 'ko' }); else if (this.ch.id === 'blend') items.push({ say: 'blend', lang: 'ko' }); items.push({ say: 'collect', lang: 'both' }); }
    return Speech.seq([...first, ...items]);
  },
};
// 퀴즈 창을 ✕ 로 닫으면 activities 가 Scene.busy = false 로 되돌림 → 연출 컷도 함께 풀기
{ let b = false; Object.defineProperty(Scene3D, 'busy', { get: () => b, set(v) { if (b && !v && Scene3D.shot && Scene3D.mode === 'play') { Scene3D.face = null; Scene3D.momo && Scene3D.momo.lookAt(null); Scene3D.endCut(); Scene3D.lastAct = Scene3D.clock; const W = Scene3D.world; if (W && W.box && Scene3D.running && Scene3D.allGot() && !Scene3D.done) { if (W.box.reset) W.box.reset(); if (W.box.setReady) W.box.setReady(true); Scene3D.giftArmed = false; Scene3D.bubble('선물 상자를 다시 눌러 봐!', 3000); setTimeout(() => { if (Scene3D.running && !Scene3D.busy) Speech.seq([{ say: 'giftAgain', lang: 'both' }]); }, 350); } } b = v; } }); }

/** 밤거리에서도 단어 모형이 또렷하게: 자기 색을 살짝 스스로 냄 (원래 재질은 그대로 두고 복사본을 나눠 씀) */
const LIFT = new Map();
function nightLift(m) {
  m.traverse(o => { if (!o.isMesh || !o.material.isMeshStandardMaterial) return; const src = o.material; let c = LIFT.get(src);
    if (!c) { c = src.clone(); c.name = 'kit-lift-' + src.name; c.userData.shared = true; const f0 = src.onBeforeCompile, k0 = src.customProgramCacheKey; c.onBeforeCompile = function (s, r) { f0.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * .28;'); }; c.customProgramCacheKey = function () { return k0.call(this) + '|lift'; }; LIFT.set(src, c); }
    o.material = c; });
}
function pawTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.lineJoin = 'round';
  const e = (x, y, a, b, r) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); }, all = (f) => { e(64, 82, 25, 20, 0); f(); [[33, 53, -.4], [53, 35, -.1], [75, 35, .1], [95, 53, .4]].forEach(([x, y, r]) => { e(x, y, 9.5, 13, r); f(); }); };
  g.strokeStyle = '#7a3d06'; g.lineWidth = 13; all(() => g.stroke()); g.fillStyle = '#ffd21f'; all(() => g.fill());
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** 모형을 못 받아 온 단어는 이모지로라도 서 있게 */
function emojiSprite(ch) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.font = '200px "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch || '❔', 128, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, toneMapped: false })); s.scale.setScalar(1.3); s.position.y = .75; return s;
}

window.Scene = window.Scene3D = Scene3D;
window.Studio3D = Studio;
if (window._studioReady) window._studioReady(Studio);
if (window._scene3DReady) window._scene3DReady(Scene3D);
window.dispatchEvent(new Event('scene3d-ready'));
