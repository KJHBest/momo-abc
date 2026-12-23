/* =========================================================
   diorama: 동화 한 쪽 = 움직이는 3D 팝업북 무대
   window.Diorama = { show(상자, 동화id, 쪽번호) → Promise<그렸는지>, hide() }
   게임의 하나뿐인 WebGL 렌더러(Scene3D.R)를 잠깐 빌려 쓰고 hide() 때 돌려줍니다.

   ■ 이야기 파일 (stories/s1~s4.js)
     export default { hat: [ (d) => {...}, ×5 ], hen: [ ... ] }   ← d 로 무대를 차립니다
     좌표: 1 = 1m, 바닥 y 0, 앞 +Z. 연기는 대략 x ±2, z -0.8…0.9 안에서.
     화면 비율이 1.8~2.7 로 바뀌므로 꼭 보여야 하는 것은 camera 의 w×h 안에 두세요.

   ■ 무대   const S = d.stage({ kind, time, … })   (자세한 옵션은 stories/_sets.js)
     kind 'meadow' 'farm' 'forest' 'room' 'bedroom' 'pier' 'sea' 'beach' 'station' 'train' 'hill' 'sky'
     time 'day' 'golden' 'sunset' 'dusk' 'rain' 'night' 'nightfall'(들판·농장처럼 낮 색으로 만든 세트의 밤)
     d.sky.sun(x,y,크기,색) / d.sky.moon(…)  화면 좌표(0~1), d.mix('day','sunset',0~1) 으로 시간이 흐름
   ■ 카메라  d.camera({ at:[x,y,z], w:4.9, h:2.7, pitch:6, yaw:0 })  w×h 가 언제나 화면에 다 들어옴
     돌려받은 객체의 값을 anim 안에서 바꾸면 카메라가 움직입니다 (d.cam)
   ■ 등장인물
     const m = d.momo({ p, r, s, pose:'stand'|'sit'|'sleep', speed, look:[x,y,z] })
        m.play('happy'|'wave'|'surprise'|'sniff'|'sad'|'lick'|'yawn'|'look'), m.look(x,y,z) / m.look(null),
        m.pose(이름), m.speed(v), m.wear(물건,{p,r,s})  머리 위(귀 사이)에 씌움, m.mouth(0~1), m.g = 옮길 그룹
     const a = d.actor({ body:{ make:k=>{…} }, head:{ in:'body', p:[0,.5,0], make }, eyes:{ in:'head', make }, shut:{ in:'head', make } }, { p, r, s })
        a.j.head.rotation.x = …  관절마다 움직임. eyes + shut 이 있으면 저절로 깜박이고 a.sleep(true) 로 감음
   ■ 물건    d.word('box',{p,r,s})  단어 모델(가장 긴 변 = s m) · d.build(k=>{…},{p,r,s}) · d.add(object3d,{…})
     공통 옵션: pop 'grow'|'fold'|'drop'|'none' (팝업북처럼 솟는 방식), delay, shadow:false,
               edge:-1|1 → p[0] 을 "화면 왼/오른쪽 끝에서 안쪽으로 몇 m" 로 해석 (앞을 두르는 풀·나뭇가지용), wind:true 바람에 흔들림
     d.P.*  소품 만들기: d.build(k => d.P.tree(k,{seed:'a'}), {p}) — tree pine bush cloud fence hay barn house rock grass flower mushroom palm …
     d.swarm(k=>{…}, n, (o,i,t,dt)=>{ o.position…; o.rotation…; o.scale… })  같은 것 여러 개를 드로우콜 하나로 (병아리·비·꽃잎)
   ■ 움직임  d.anim((t,dt)=>{})  t = 쪽이 열린 뒤 초
     d.story(주기, (k,u,dt)=>{})  이야기 동작. k = 이번 바퀴의 초, u = 0~1. 화면을 톡 치면 처음부터 다시
     d.beat(k, 시각, fn)  주기마다 그 시각에 한 번. d.kf([t0,v0,t1,v1…],t) 키프레임, d.seg(t,a,b) 0→1, d.arc(a,b,높이,u) 포물선
   ■ 효과    d.glow d.sparkle d.hearts d.petals d.rain d.steam d.splash d.motes d.lamp · d.wind(세기)
   예산: 한 쪽 ≤ 12만 삼각형, ≤ 60 드로우콜, 만들기 < 250ms. 그림 안에 글자 금지.
   ========================================================= */
import { Build, THREE, MATS, rng } from './kit.js';
import { makeEnv } from './env.js';
import { createMomo } from './momo.js';
import { wordModel, ready as wordsReady } from './words/index.js';
import { SETS, MOODS, P, FX, TIME, WIND, makeSky } from './stories/_sets.js';

const FILES = { hat: 's1', hen: 's1', pig: 's2', fox: 's2', bug: 's3', ship: 's3', snail: 's4', star: 's4' };
const D2R = Math.PI / 180, V3 = THREE.Vector3;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const outBack = (t, s = 1.9) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
export const POP = 0.8; // 팝업이 다 펴지는 데 걸리는 시간

let owner = null;            // 지금 모모를 데리고 있는 쪽
let hero = null;             // 디오라마 전용 모모 (한 번만 만들어 모든 쪽에서 재사용)
const envs = new Map();      // 빛 분위기별 환경맵
let envHook = false;
function envFor(R, key) {
  if (!envHook) { envHook = true; R.domElement.addEventListener('webglcontextrestored', () => envs.clear()); } // 그래픽이 끊겼다 돌아오면 다시 만듦
  if (!envs.has(key)) envs.set(key, makeEnv(R, key === 'night' ? { sky: '#4a57b8', horizon: '#8f86d8', ground: '#4a4678', lights: [{ p: [18, 26, 14], s: [14, 14], c: '#cfd8ff', i: 4 }, { p: [-24, 12, 10], s: [10, 18], c: '#ffcf9a', i: 1.6 }] } : key === 'rain' ? { sky: '#c3d3e0', horizon: '#e6ecec', ground: '#9aa39a', lights: [{ p: [6, 30, 10], s: [26, 26], c: '#eef4ff', i: 2.6 }] } : {}));
  return envs.get(key);
}

/** 모모 그림자용 대역: 뼈에 붙은 단순한 공·막대 (털 메시 2.6만 삼각형을 그림자에 또 그리지 않으려고) */
function shadowDouble(m) {
  let sk = null; m.group.traverse(o => { if (o.isMesh) { o.castShadow = false; if (o.isSkinnedMesh) sk = o.skeleton; } });
  if (!sk) return; const at = {}, M = new THREE.Matrix4(); sk.bones.forEach((b, i) => { M.copy(sk.boneInverses[i]).invert(); at[b.name] = { i, p: new V3().setFromMatrixPosition(M) }; });
  const gs = [], put = (bone, g, p) => { const b = at[bone]; if (!b) return; g = g.toNonIndexed(); g.translate(p[0], p[1], p[2]); const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = b.i; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); gs.push(g); };
  const ball = (x, y, z) => { const g = new THREE.SphereGeometry(1, 14, 9); g.scale(x, y, z); return g; };
  put('hips', ball(.25, .23, .25), [0, .4, -.17]); put('chest', ball(.21, .22, .22), [0, .42, .12]); put('head', ball(.30, .265, .26), [0, .835, .335]);
  put('chest', ball(.13, .16, .1), [0, .73, -.1]);
  for (const s of [1, -1]) { const c = new THREE.ConeGeometry(.085, .24, 6); c.scale(1, 1, .5); put('head', c, [.21 * s, 1.1, .31]); }
  for (let i = 0; i < 4; i++) for (const [n, r, h, dy] of [['up', .075, .2, -.08], ['lo', .068, .2, -.08]]) { const b = at[n + i]; if (b) put(n + i, new THREE.CapsuleGeometry(r, h, 3, 8), [b.p.x, b.p.y + dy, b.p.z]); }
  for (let i = 0; i < 8; i++) { const b = at['t' + i]; if (b) put('t' + i, ball(.056, .075, .075), [b.p.x, b.p.y, b.p.z]); }
  const mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); mat.name = 'kit-dio-shadow';
  const me = new THREE.SkinnedMesh(THREE.mergeGeometries(gs, false), mat); gs.forEach(g => g.dispose()); me.bind(sk, new THREE.Matrix4()); me.castShadow = true; me.frustumCulled = false; me.name = 'momo-shadow'; m.group.add(me);
}

/* =========================================================
   한 쪽
   ========================================================= */
export class Page {
  constructor(R, make, name = 'page') {
    this.R = R; this.t = 0; this.aspect = 2.4; this.slots = []; this.anims = []; this.stories = []; this.beats = new Map(); this.edges = []; this.actors = []; this.res = []; this.m = null;
    this.scene = new THREE.Scene(); this.root = new THREE.Group(); this.scene.add(this.root);
    this.camera3 = new THREE.PerspectiveCamera(26, 2.4, .2, 90);
    this.cam = { at: [0, .92, 0], w: 4.9, h: 2.7, pitch: 6, yaw: 0, fov: 26, sway: 1 };
    this.px = 0; this.py = 0; this.pxT = 0; this.pyT = 0;
    this.q = rng(name); this.P = P; this.THREE = THREE;
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.radius = 4; this.sun.shadow.normalBias = .025; this.sun.shadow.bias = -.0004;
    this.rim = new THREE.DirectionalLight('#cfe4ff', .8); this.rim.position.set(-3, 3.2, -5);
    this.hemi = new THREE.HemisphereLight('#fff', '#999', 1);
    this.scene.add(this.sun, this.sun.target, this.rim, this.hemi);
    this.scene.fog = new THREE.Fog('#ffffff', 9, 30);
    this.sky = makeSky(); this.scene.add(this.sky.mesh);
    this._mood = {}; this.mix('day', 'day', 0); WIND.value = 1;
    make(this);
    this.layout(); this.shadowBox();
    this.scene.updateMatrixWorld(true);
  }

  /* ---------- 빛 ---------- */
  mood(name, over) { const m = typeof name === 'string' ? { ...MOODS[name], ...over } : { ...MOODS.day, ...name }; this.apply(m); this.envKey = m.env; }
  /** 두 분위기 사이 (해가 지는 연출) */
  mix(a, b, f) {
    const A = MOODS[a], B = MOODS[b], c = this._mood; if (!this.envKey) this.envKey = A.env;
    for (const k in A) { const x = A[k], y = B[k]; if (typeof x === 'number') c[k] = lerp(x, y, f); else if (typeof x === 'string' && x[0] === '#') { (c[k] && c[k].isColor ? c[k] : (c[k] = new THREE.Color())).set(x).lerp(_c.set(y), f); } else if (Array.isArray(x)) { if (!Array.isArray(c[k])) c[k] = x.slice(); for (let i = 0; i < x.length; i++) c[k][i] = lerp(x[i], y[i], f); } }
    this.apply(c);
  }
  apply(m) {
    this.sky.set(m); this.sun.color.set(m.sun); this.sun.intensity = m.sunI; this.sunDir = m.dir;
    this.hemi.color.set(m.hemiS); this.hemi.groundColor.set(m.hemiG); this.hemi.intensity = m.hemiI;
    this.rim.color.set(m.rim); this.rim.intensity = m.rimI; this.scene.fog.color.set(m.fog); this.scene.fog.near = m.near; this.scene.fog.far = m.far;
    this.scene.environmentIntensity = m.envI; this.exposure = m.exp; if (this.box) this.shadowBox();
  }
  shadowBox() {
    const c = this.cam, b = this.box || (this.box = { x: c.at[0], z: c.at[2] - .6, r: Math.max(5.4, c.w * 1.05) }), d = this.sunDir;
    this.sun.target.position.set(b.x, .4, b.z); this.sun.position.set(b.x + d[0] * 12, .4 + d[1] * 12, b.z + d[2] * 12);
    const s = this.sun.shadow.camera; if (s.right !== b.r) { s.left = -b.r; s.right = b.r; s.top = b.r * .8; s.bottom = -b.r * .8; s.near = 2; s.far = 24; s.updateProjectionMatrix(); }
  }

  /* ---------- 놓기 ---------- */
  add(obj, o = {}) {
    const slot = new THREE.Group(), p = o.p || [0, 0, 0], r = o.r || 0, s = o.s === undefined ? 1 : o.s;
    slot.position.set(p[0], p[1], p[2]);
    const inner = new THREE.Group(); inner.add(obj); slot.add(inner);
    if (Array.isArray(r)) inner.rotation.set(r[0] * D2R, r[1] * D2R, r[2] * D2R); else inner.rotation.y = r * D2R;
    if (Array.isArray(s)) inner.scale.set(...s); else inner.scale.setScalar(s);
    if (o.shadow === false || o.shadow === 'none') obj.traverse(m => { m.castShadow = false; if (o.shadow === 'none') m.receiveShadow = false; }); // 'none' = 그림자를 받지도 않음 (먼 배경)
    if (o.wind) obj.traverse(m => { if (m.material === MATS.matte) m.material = FX.windMat; });
    if (o.edge) this.edges.push({ slot, side: o.edge, inset: p[0], min: o.min || 0 });
    (o.to || this.root).add(slot);
    const pop = o.pop || 'grow';
    if (pop !== 'none' && !o.to) this.slots.push({ slot, pop, y: p[1], d: Math.min(.32, o.delay === undefined ? .05 + Math.abs(p[0]) * .035 + Math.max(0, p[2] + 2) * .045 : o.delay) });
    inner.slot = slot; return inner;
  }
  build(fn, o = {}) { const k = new Build(); fn(k); return this.add(k.build({ center: !!o.center, size: o.size }), o); }
  /** 단어 모델. s = 가장 긴 변의 길이(m) */
  word(id, o = {}) { const g = wordModel(id); if (!g) { console.warn('diorama: no word model', id); return this.add(new THREE.Group(), o); } return this.add(g, o); }
  stage(o = {}) { if (o.time && MOODS[o.time]) this.mood(o.time, o.mood); return SETS[o.kind || 'meadow'](this, o) || {}; }

  /** 관절 있는 등장인물 */
  actor(parts, o = {}) {
    const g = new THREE.Group(), j = {};
    for (const [n, a] of Object.entries(parts)) {
      const k = new Build(); a.make(k); const q = k.build({ center: false }); q.name = n;
      if (a.p) q.position.set(...a.p); if (a.r) q.rotation.set(a.r[0] * D2R, a.r[1] * D2R, a.r[2] * D2R); if (a.s) q.scale.setScalar(a.s);
      if (a.shadow === false || n === 'eyes' || n === 'shut') q.traverse(m => { m.castShadow = false; });
      q.rest = { p: q.position.clone(), r: q.rotation.clone() }; j[n] = q; (a.in ? j[a.in] : g).add(q);
    }
    const inner = this.add(g, o), self = { g: inner, j, slot: inner.slot, blinkT: 1 + this.q() * 3, shut: false, sleep(v) { self.shut = v; } };
    if (j.shut) j.shut.visible = false; this.actors.push(self); return self;
  }

  /** 주인공 모모 (한 쪽에 한 마리) */
  momo(o = {}) {
    if (!hero) { hero = createMomo(); shadowDouble(hero); } const m = hero, D = this; if (owner) owner.release(); owner = this; this.m = m;
    m.group.removeFromParent(); m.group.position.set(0, 0, 0); m.group.rotation.set(0, 0, 0); m.group.scale.setScalar(1); m.group.visible = true; m.headTop.clear();
    m.setSpeed(0); m.setTurn(0); m.setMouth(0); m.lookAt(null); m.setIdle(false); m.setPack(o.pose !== 'sleep'); m.play('look').then(() => {});
    const inner = this.add(m.group, o); let pose = o.pose || 'stand', busy = false, on = !!o.look;
    const look = on ? new V3(...o.look) : new V3();
    const api = {
      g: inner, api: m, slot: inner.slot,
      play(n) { busy = true; const p = m.play(n); p.then(() => { busy = false; }); return p; },
      look(x, y, z) { if (x === null || x === undefined) { on = false; m.lookAt(null); } else { on = true; look.set(x, y, z); } },
      pose(p) { pose = p; m.setPose(p); }, speed(v) { m.setSpeed(v); }, mouth(v) { m.setMouth(v); },
      wear(obj, w = {}) { const h = obj.slot || obj; h.removeFromParent(); m.headTop.add(h); h.position.set(...(w.p || [0, -.2, 0])); const r = w.r || [0, 0, 0]; h.rotation.set(r[0] * D2R, r[1] * D2R, r[2] * D2R); h.scale.setScalar(w.s || 1); D.slots = D.slots.filter(s => s.slot !== h); return obj; },
      tick(dt) { if (pose === 'stand') m.setPose('stand'); if (on) m.lookAt(look); m.update(dt); },
    };
    if (o.speed) m.setSpeed(o.speed);
    // 원하는 자세로 미리 자리 잡게
    m.setPose(pose); m.update(0); const L = this.momoApi = api; for (let i = 0; i < 60; i++) L.tick(.05); this.warm = true;
    return api;
  }

  /** 같은 모델 n 개 */
  swarm(fn, n, upd, o = {}) {
    const k = new Build(); fn(k); const src = k.build({ center: false }), g = new THREE.Group(), list = [], d = new THREE.Object3D();
    src.children.forEach(me => { const im = new THREE.InstancedMesh(me.geometry, o.wind && me.material === MATS.matte ? FX.windMat : me.material, n); im.castShadow = o.shadow !== false && me.castShadow; im.receiveShadow = me.receiveShadow; im.frustumCulled = false; g.add(im); list.push(im); });
    const tick = (t, dt) => { for (let i = 0; i < n; i++) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); upd(d, i, t, dt); d.updateMatrix(); for (const im of list) im.setMatrixAt(i, d.matrix); } for (const im of list) im.instanceMatrix.needsUpdate = true; };
    tick(0, 0); this.anims.push(tick); return this.add(g, { pop: 'none', ...o });
  }

  /* ---------- 시간 ---------- */
  anim(fn) { this.anims.push(fn); }
  story(period, fn) { const s = { period, fn, t0: POP + .15, last: -1 }; this.stories.push(s); return s; }
  /** 이번 바퀴에서 시각 at 을 지나는 순간 한 번 */
  beat(k, at, fn) { const key = at + '|' + fn.toString().length; const was = this.beats.get(key); if (k >= at && !(was <= k && was >= at)) fn(); this.beats.set(key, k); }
  tap() { let ok = false; for (const s of this.stories) if (this.t - s.t0 > .8) { s.t0 = this.t; ok = true; } if (this.onTap) this.onTap(); return ok; }
  kf(a, t) { if (t <= a[0]) return a[1]; for (let i = 2; i < a.length; i += 2) if (t < a[i]) return lerp(a[i - 1], a[i + 1], smooth((t - a[i - 2]) / (a[i] - a[i - 2]))); return a[a.length - 1]; }
  seg(t, a, b) { return smooth(clamp((t - a) / (b - a), 0, 1)); }
  lin(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  lerp(a, b, t) { return lerp(a, b, t); }
  back(t) { return t <= 0 ? 0 : t >= 1 ? 1 : outBack(t); }
  arc(a, b, h, u, out) { const o = out || [0, 0, 0]; for (let i = 0; i < 3; i++) o[i] = lerp(a[i], b[i], u); o[1] += h * 4 * u * (1 - u); return o; }
  wind(v) { WIND.value = v; }

  /* ---------- 카메라 ---------- */
  camera(o) { Object.assign(this.cam, o); return this.cam; }
  aim() {
    const c = this.cam, C = this.camera3, k = Math.tan(c.fov * D2R / 2), dist = Math.max(c.h / 2, c.w / 2 / this.aspect) / k, T = this.t, sw = c.sway;
    const yaw = (c.yaw + this.px * 5 + Math.sin(T * .33) * .8 * sw) * D2R, pit = (c.pitch + this.py * 2 + Math.sin(T * .27 + 1) * .35 * sw) * D2R, D = dist * (1 + .05 * sw * Math.exp(-T * 1.1));
    C.position.set(c.at[0] + Math.sin(yaw) * Math.cos(pit) * D, c.at[1] + Math.sin(pit) * D, c.at[2] + Math.cos(yaw) * Math.cos(pit) * D); C.lookAt(c.at[0], c.at[1], c.at[2]);
    if (C.aspect !== this.aspect || C.fov !== c.fov) { C.aspect = this.aspect; C.fov = c.fov; C.updateProjectionMatrix(); }
  }
  /** 화면 비율이 정해질 때마다: 가장자리에 붙는 것들 자리 잡기 */
  layout() {
    const c = this.cam, k = Math.tan(c.fov * D2R / 2), dist = Math.max(c.h / 2, c.w / 2 / this.aspect) / k, y = c.yaw * D2R, p = c.pitch * D2R;
    for (const e of this.edges) { const z = e.slot.position.z - c.at[2], depth = dist - z * Math.cos(p), hw = depth * k * this.aspect; e.slot.position.x = e.side * Math.max(e.min, hw - e.inset) + c.at[0] - Math.tan(y) * -z * 0; }
  }
  setAspect(a) { if (Math.abs(a - this.aspect) > .002) { this.aspect = a; this.layout(); } }

  /* ---------- 매 프레임 ---------- */
  update(dt) {
    this.t += dt; const t = this.t; TIME.value += dt;
    this.px += (this.pxT - this.px) * Math.min(1, dt * 5); this.py += (this.pyT - this.py) * Math.min(1, dt * 5);
    if (this.slots.length) {
      let live = 0;
      for (const s of this.slots) {
        const u = clamp((t - s.d) / .48, 0, 1), e = u <= 0 ? 0 : outBack(u, s.pop === 'fold' ? 1.1 : 1.9), g = s.slot; if (u < 1) live++;
        g.visible = u > 0; if (!g.visible) continue;
        if (s.pop === 'fold') { g.rotation.x = -(1 - e) * 1.45; g.scale.set(1, lerp(.5, 1, Math.min(1, u * 2)), 1); }
        else if (s.pop === 'drop') { g.position.y = s.y + (1 - e) * 1.6; g.scale.setScalar(lerp(.7, 1, u)); }
        else g.scale.set(Math.max(.001, lerp(.55, 1, e)), Math.max(.001, e), Math.max(.001, lerp(.55, 1, e)));
      }
      if (!live) this.slots.length = 0;
    }
    for (const s of this.stories) { const x = t - s.t0; if (x < 0) { s.fn(0, 0, 0); continue; } const k = x % s.period; s.fn(k, k / s.period, dt); }
    for (const f of this.anims) f(t, dt);
    for (const a of this.actors) if (a.j.eyes && a.j.shut) { a.blinkT -= dt; if (a.blinkT < 0) a.blinkT = 1.8 + this.q() * 3; const c = a.shut || a.blinkT < .13; a.j.eyes.visible = !c; a.j.shut.visible = c; }
    if (this.momoApi) this.momoApi.tick(dt);
    this.aim();
  }
  render(R = this.R) { this.scene.environment = envFor(R, this.envKey || 'day'); this.sky.aspect(this.aspect); R.toneMappingExposure = this.exposure; R.shadowMap.needsUpdate = true; R.render(this.scene, this.camera3); }

  /** 모모를 놓아줌 (쓰고 있던 물건은 이 쪽에 남겨 함께 정리) */
  release() { if (owner !== this) return; owner = null; this.momoApi = null; const m = this.m; m.headTop.children.slice().forEach(h => this.root.add(h)); m.lookAt(null); m.group.removeFromParent(); }
  dispose() {
    if (this.dead) return; this.dead = true;
    this.release();
    this.scene.traverse(o => {
      if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose();
      const m = o.material; if (m && !Array.isArray(m) && !m.name.startsWith('kit-') && !m.userData.shared) { if (m.map && !m.map.userData.shared) m.map.dispose(); m.dispose(); }
    });
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } this.sun.dispose(); this.res.forEach(r => r.dispose());
    this.scene.environment = null; this.scene.clear(); this.anims = []; this.stories = []; this.actors = []; this.slots = [];
  }
}
const _c = new THREE.Color();
for (const [n, f] of Object.entries(FX.helpers)) Page.prototype[n] = function (...a) { return f(this, ...a); };

/* =========================================================
   이야기 불러오기
   ========================================================= */
const loaded = {};
export async function loadStory(id) {
  const f = FILES[id]; if (!f) return null;
  await wordsReady;
  try { const m = await (loaded[f] || (loaded[f] = import(`./stories/${f}.js`))); return m.default[id] || null; } catch (e) { loaded[f] = null; console.warn('diorama story', f, e); return null; }
}

/* =========================================================
   Diorama: 게임 화면에 끼우기
   ========================================================= */
const S3 = () => window.Scene3D;
export const Diorama = {
  page: null, box: null, _job: 0, _raf: 0,

  async show(box, storyId, i) {
    const job = ++this._job;
    if (window.Scene3DReady) await window.Scene3DReady;
    const S = S3(); if (!S || job !== this._job || S.mode !== 'off') return false;
    const story = await loadStory(storyId), make = story && story[i];
    if (job !== this._job) return true; // 더 새로운 요청이 맡음
    if (!make || S.mode !== 'off' || !box.isConnected) { this.hide(); return false; }
    try { S.boot(); } catch (e) { return false; }
    const R = S.R; if (!R) return false;
    // 앞 장은 사진으로 굳혀 두고(모모를 새 장으로 데려가야 하므로) 새 장이 준비되면 넘김
    const dir = this.sheet || this.page ? (this.key === storyId ? (i >= this.i ? 1 : -1) : 0) : 0; this.freeze(); this.key = storyId; this.i = i;
    let page = null;
    try {
      page = new Page(R, make, storyId + i); const a = this.measure(box); page.setAspect(a[0] / a[1]); page.update(0);
      page.scene.environment = envFor(R, page.envKey || 'day');
      if (R.compileAsync) await Promise.race([R.compileAsync(page.scene, page.camera3), new Promise(r => setTimeout(r, 900))]); // 셰이더가 준비될 때까지 앞 장을 보여 줌
    } catch (e) { console.warn('diorama', storyId, i, e); if (page) page.dispose(); if (job === this._job) this.hide(); return false; }
    if (job !== this._job || S.mode !== 'off') { page.dispose(); return job !== this._job; }
    this.borrow(box); R.renderLists.dispose();
    this.page = page; this.fit(); page.render(R); this.flip(dir); this.loop();
    return true;
  },

  hide() {
    this._job++; cancelAnimationFrame(this._raf); this._raf = 0;
    if (this.page) { this.page.dispose(); this.page = null; }
    if (this.sheet) { this.sheet.remove(); this.sheet = null; }
    if (!this.box) return;
    const S = S3(), cv = S.R.domElement, box = this.box; this.box = null;
    if (this.ro) { this.ro.disconnect(); this.ro = null; } this.ac && this.ac.abort(); this.ac = null;
    box.querySelectorAll('.dio-flip').forEach(e => e.remove());
    cv.style.cssText = this.css; const app = document.getElementById('app'); if (app) app.prepend(cv);
    S.R.toneMappingExposure = this.expo; envs.forEach(e => (e.renderTarget || e).dispose()); envs.clear(); S.R.renderLists.dispose(); S.size();
  },

  /* 캔버스 빌리기 */
  borrow(box) {
    const S = S3(), cv = S.R.domElement;
    if (this.box !== box) {
      if (!this.box) { this.css = cv.style.cssText; this.expo = S.R.toneMappingExposure; }
      if (this.ro) this.ro.disconnect(); if (this.ac) this.ac.abort();
      this.box = box; this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(box);
      this.ac = new AbortController(); const on = (n, f) => box.addEventListener(n, f, { signal: this.ac.signal });
      on('pointermove', e => { const b = box.getBoundingClientRect(), p = this.page; if (p) { p.pxT = clamp((e.clientX - b.left) / b.width * 2 - 1, -1, 1) * -1; p.pyT = clamp((e.clientY - b.top) / b.height * 2 - 1, -1, 1); } });
      on('pointerleave', () => { if (this.page) this.page.pxT = this.page.pyT = 0; }); on('pointerup', e => { if (this.page && e.pointerType !== 'mouse') this.page.pxT = this.page.pyT = 0; });
      on('pointerdown', () => { if (this.page) this.page.tap(); });
      cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;opacity:1;transition:none;border-radius:inherit;touch-action:none';
      if (cv.animate) cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
    }
    if (cv.parentNode !== box) box.appendChild(cv);
  },
  measure(box) { return [Math.max(2, box.clientWidth), Math.max(2, box.clientHeight)]; },
  fit() {
    if (!this.box || !this.page) return; const [w, h] = this.measure(this.box), S = S3(), R = S.R;
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75, S.dprMax || 1.75)); R.setSize(w, h, false); this.page.setAspect(w / h);
    if (this._raf) { this.page.aim(); this.page.render(R); } // 크기 바뀔 때 깜박임 방지
  },
  /** 지금 장을 사진으로 찍어 위에 덮고 정리 */
  freeze() {
    const old = this.page; if (!old || !this.box) return; cancelAnimationFrame(this._raf); this._raf = 0;
    const cv = S3().R.domElement; old.render(S3().R);
    const k = Math.min(1, 1100 / cv.width), c = document.createElement('canvas'); c.width = Math.round(cv.width * k); c.height = Math.round(cv.height * k);
    try { c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); } catch (e) { }
    if (this.sheet) this.sheet.remove(); const w = this.sheet = document.createElement('div'); w.className = 'dio-flip';
    w.style.cssText = 'position:absolute;inset:0;z-index:2;pointer-events:none;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 0 40px rgba(60,30,10,.45)';
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; w.append(c); this.box.appendChild(w); old.dispose(); this.page = null;
  },
  /** 덮어 둔 앞 장을 종이처럼 넘기기 (dir 0 이면 스르르 사라짐) */
  flip(dir) {
    const w = this.sheet; if (!w) return; this.sheet = null; const c = w.firstChild, end = () => { w.remove(); c.width = c.height = 0; };
    if (!w.animate) return end(); let a;
    if (dir) {
      const sh = document.createElement('div'); sh.style.cssText = `position:absolute;inset:0;background:linear-gradient(${dir > 0 ? 90 : 270}deg,rgba(70,40,20,.55),rgba(255,244,220,.25) 60%,rgba(70,40,20,.35));opacity:0`; w.append(sh); sh.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480, fill: 'forwards' });
      w.style.transformOrigin = (dir > 0 ? 'left' : 'right') + ' center';
      a = w.animate([{ transform: 'perspective(1800px) rotateY(0deg)' }, { transform: `perspective(1800px) rotateY(${dir > 0 ? -92 : 92}deg)` }], { duration: 520, easing: 'cubic-bezier(.45,.05,.6,1)', fill: 'forwards' });
    } else a = w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
    a.onfinish = end; a.oncancel = end; setTimeout(end, 900);
  },
  loop() {
    cancelAnimationFrame(this._raf); let lt = 0;
    const f = (t) => {
      const S = S3(), p = this.page; if (!p || !this.box) { this._raf = 0; return; }
      if (S.mode !== 'off' || !this.box.isConnected) return this.hide(); // 3D 거리가 켜지면 바로 돌려줌
      this._raf = requestAnimationFrame(f); if (document.hidden || S.lost) { lt = 0; return; }
      const dt = lt ? Math.min(.05, (t - lt) / 1000) : 0; lt = t;
      try { p.update(dt); p.render(S.R); } catch (e) { console.error('diorama', e); this.hide(); }
    };
    this._raf = requestAnimationFrame(f);
  },
};
window.Diorama = Diorama;
