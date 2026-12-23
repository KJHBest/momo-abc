/* 동화 디오라마: snail (기차 탄 달팽이) · star (모모의 별)  — 만드는 법은 ../diorama.js 맨 위 설명 */
import { THREE, MATS } from '../kit.js';
import { face } from '../critters.js';

const { sin, cos, PI, abs, max, min, exp } = Math, D = PI / 180, TAU = PI * 2;
const mix = (a, b, t) => a + (b - a) * t;

/* 스스로 은은히 빛나는 재질 (별) */
if (!MATS.starry) { MATS.starry = MATS.matte.clone(); MATS.starry.name = 'kit-dio-star'; MATS.starry.roughness = .45; MATS.starry.emissive = new THREE.Color('#ff9d1e'); MATS.starry.emissiveIntensity = .5; MATS.beam = MATS.glow.clone(); MATS.beam.name = 'kit-dio-beam'; MATS.beam.fog = false; }

/** 함수 (u,v) → [x,y,z] 로 곡면 만들기 */
function surf(k, f, nu, nv, o) {
  const pos = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(o.flip ? idx.reverse() : idx); g.computeVertexNormals(); return k.geo(g, o);
}

/** 세트에서 필요 없는 조각 치우기 / 옮기기. test(x,y,z) */
const pick = (d, test) => d.root.children.filter(c => test(c.position.x, c.position.y, c.position.z));
function removeSetObj(d, c) { c.removeFromParent(); c.traverse(o => { if (o.geometry) o.geometry.dispose(); }); d.slots = d.slots.filter(s => s.slot !== c); }
const removeSet = (d, test) => pick(d, test).forEach(c => removeSetObj(d, c));
/** 단어 모델 하나를 여러 마리로 (드로우콜은 한 마리 몫). upd(o, i, t) */
function herd(d, id, n, s, upd) {
  const src = d.word(id, { s, pop: 'none' }), W = new THREE.Matrix4(), list = [], o = new THREE.Object3D(), g = new THREE.Group(); src.updateMatrixWorld(true); const inv = new THREE.Matrix4();
  src.traverse(me => { if (me.isMesh) { const im = new THREE.InstancedMesh(me.geometry, me.material, n); im.castShadow = me.castShadow; im.receiveShadow = me.receiveShadow; im.frustumCulled = false; im.rel = W.copy(me.matrixWorld).clone(); g.add(im); list.push(im); } }); src.slot.removeFromParent();
  const tick = t => { for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); upd(o, i, t); o.updateMatrix(); list.forEach(im => im.setMatrixAt(i, inv.multiplyMatrices(o.matrix, im.rel))); } list.forEach(im => { im.instanceMatrix.needsUpdate = true; }); }; tick(0); d.anim(tick); return d.add(g, { pop: 'none' });
}
/** 하얀 증기 뭉치 (그늘져도 뽀얀 종이 재질) */
const puffs = (d, o) => d.swarm(k => k.ball(.13, { m: 'paper', c: o.c || '#dfe8f2', c2: '#ffffff', seg: 10 }), o.n, (q, i, t) => { const u = (t * o.speed + i / o.n) % 1; q.position.set((o.dx || 0) * u + sin(i * 2.4) * .06, u * o.h + cos(i * 1.7) * .05, sin(i * 4.1) * .1); q.scale.setScalar(max(.001, sin(min(1, u * 1.12) * PI) ** .6 * (.45 + u) * o.size * (o.k ? o.k() : 1))); }, { shadow: false });
/** 활짝 웃는 입. 가운데 위 = 원점, 폭 w */
function grin(k, w, p, r) { k.at({ p, r }, () => { k.slab(s => { s.moveTo(-w, 0); s.quadraticCurveTo(0, -w * .28, w, 0); s.quadraticCurveTo(w * .8, -w * 1.25, 0, -w * 1.25); s.quadraticCurveTo(-w * .8, -w * 1.25, -w, 0); }, .02, { c: '#8e2f3a', b: .006, seg: 8 }); k.ball([w * .5, w * .3, .01], { c: '#ff8f98', p: [0, -w * .92, .006], seg: 10 }); }); }

/* =========================================================
   1. 기차 탄 달팽이
   ========================================================= */
/** 달팽이. 앞 = +Z, 바닥 y 0, 눈 끝까지 약 1.2. st = 눈자루(늘었다 줄었다) */
const SNAIL = (o = {}) => {
  const B = '#fb9a4c', B2 = '#ffcd98', eyeP = s => [.15 * s, .36, .02];
  return {
    body: { make: k => {
      k.tube([[0, .035, -.92], [0, .08, -.62], [0, .125, -.25], [0, .15, .1], [0, .2, .36], [0, .36, .52], [0, .56, .55]], .02, { r2: .165, c: B, c2: B2, seg: 14, tseg: 26 });
      k.ball([.215, .06, .6], { c: '#ffe2bd', p: [0, .06, -.02], seg: 18 });
    } },
    shell: { in: 'body', p: [0, .2, -.16], make: k => {
      const N = 30, P = i => { const t = i / N, a = -1.9 + t * TAU * 2.15, R = .37 * (1 - t) ** .85; return [a, R, mix(.24, .05, t)]; };
      const sp = []; for (let i = 0; i <= N; i++) { const [a, R] = P(i); sp.push([0, .4 + sin(a) * R, cos(a) * R]); } k.tube(sp, .24, { r2: .05, c: '#d8468f', c2: '#ff8fb0', tseg: 66, seg: 14, m: 'gloss' });
      k.both(s => { const q = []; for (let i = 0; i <= N; i++) { const [a, R, w] = P(i); q.push([s * w * .98, .4 + sin(a) * R, cos(a) * R]); } k.tube(q, .034, { r2: .014, c: '#ffe0ac', tseg: 46, seg: 5, m: 'gloss' }); });
    } },
    head: { in: 'body', p: [0, .66, .57], make: k => {
      k.ball([.235, .215, .215], { c: B, c2: B2, seg: 24 }); k.both(s => k.ball([.045, .03, .018], { c: '#ff8d86', p: [.155 * s, -.045, .145], r: [6, 46 * s, 0], seg: 10 }));
      if (o.mouth === 'open') grin(k, .085, [0, -.02, .212], [16, 0, 0]);
      else k.ring(.055, .012, { c: 'ink', arc: o.mouth === 'flat' ? 110 : 170, r: [10, 0, o.mouth === 'flat' ? 215 : 185], p: [0, o.mouth === 'flat' ? -.045 : -.025, .208], seg: 12, tseg: 6 });
    } },
    st: { in: 'head', p: [0, .13, 0], make: k => k.both(s => { k.tube([[.07 * s, 0, 0], [.095 * s, .15, .0], eyeP(s)], .036, { c: B2, r2: .03, seg: 8, tseg: 8 }); k.ball([.115, .12, .105], { c: '#fffaf0', m: 'gloss', p: eyeP(s), seg: 16 }); }) },
    eyes: { in: 'st', make: k => k.both(s => { const e = eyeP(s); k.ball([.068, .084, .03], { c: 'black', m: 'gloss', p: [e[0] - .012 * s, e[1], e[2] + .09], seg: 14 }); k.ball(.025, { c: '#fff', m: 'glow', p: [e[0] - .012 * s + .022, e[1] + .034, e[2] + .114], seg: 8 }); k.ball(.011, { c: '#fff', m: 'glow', p: [e[0] - .012 * s - .022, e[1] - .03, e[2] + .115], seg: 6 }); }) },
    shut: { in: 'st', make: k => k.both(s => { const e = eyeP(s); k.ball([.119, .123, .109], { c: B2, p: e, seg: 14 }); k.ring(.055, .013, { c: 'ink', arc: 180, r: [0, 0, 180], p: [e[0], e[1] + .005, e[2] + .107], seg: 10, tseg: 5 }); }) },
    ...(o.parts || {}),
  };
};
/** 달팽이 놓기: r 만큼 옆으로 돌고, 머리는 hr 만큼 되돌려 관객을 봄 */
function snail(d, o = {}) {
  const a = d.actor(SNAIL(o), o), hy = (o.hr || 0) * D, base = { y: hy }; a.base = base; a.j.head.rotation.y = hy;
  /** 숨쉬기 + 눈자루 살랑 */
  a.idle = (t, k = 1) => { const b = sin(t * 2.2); a.j.shell.scale.set(1, 1 + b * .012 * k, 1); a.j.shell.rotation.x = sin(t * 1.3) * .015 * k; a.j.st.rotation.z = sin(t * 1.7) * .07 * k; a.j.st.scale.y = 1 + sin(t * 2.6) * .035 * k; a.j.head.position.y = a.j.head.rest.p.y + b * .008; };
  /** 꿈틀꿈틀 기는 몸 (v 0~1) */
  a.crawl = (t, v) => { const c = sin(t * 7); a.j.body.scale.set(1 - c * .03 * v, 1 - c * .04 * v, 1 + c * .07 * v); };
  a.happy = (h) => { a.j.body.scale.set(1 - h * .06, 1 + h * .1, 1 - h * .04); };
  return a;
}
/** 잎사귀 우산: 자루 아래 = 원점, 자루 길이 h */
function leafUmbrella(k, h = 1.2) {
  const f = (a) => { const c = abs(a) / PI; return .62 * (1 + .34 * exp(-((1 - c) ** 2) * 34) - .16 * exp(-(c ** 2) * 60) + .02 * cos(a * 9)); };
  const S = (u, v) => { const a = u * TAU - PI, r = f(a) * v; return [sin(a) * r, h + .1 - .34 * v ** 2.1 + .018 * cos(a * 9) * v * v, -cos(a) * r]; };
  surf(k, S, 45, 7, { c: '#4aa73f', c2: '#a6e055', flip: true }); surf(k, (u, v) => { const p = S(u, v); p[1] -= .014; return p; }, 45, 5, { c: '#3a8c3c', c2: '#7cc653' });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + PI, u = ((a + PI) / TAU) % 1; k.tube([.03, .35, .65, .93].map(v => { const p = S(u, v); p[1] += .006; return p; }), .014, { c: '#d8f59a', r2: .005, seg: 5, tseg: 8, caps: false }); }
  k.tube([[0, 0, 0], [.02, h * .4, -.03], [-.01, h * .8, .0], [0, h + .09, 0]], .03, { c: '#5da844', c2: '#a9dd63', r2: .022, seg: 8, tseg: 14 });
  [[.2, .5], [.55, .72], [.82, .55], [.36, .82], [.68, .35]].forEach(([u, v], i) => { const p = S(u, v); k.ball([.034, .024, .034], { c: '#c9f0ff', c2: '#ffffff', m: 'gloss', p: [p[0], p[1] + .014, p[2]], s: 1 - (i % 3) * .2, seg: 8 }); });
}
/** 달팽이의 노란 여행 가방 (모든 쪽에 나옴) */
function suitcase(k) {
  k.box(.5, .36, .17, { c: '#f2a92c', c2: '#ffcf55', p: [0, .2, 0], b: .05, seg: 3 }); k.both(s => { k.box(.05, .37, .18, { c: '#a5562f', p: [.13 * s, .2, 0], b: .015 }); k.box(.06, .05, .02, { c: '#ffe9b0', m: 'gloss', p: [.13 * s, .28, .093], b: .008 }); [.05, .35].forEach(y => k.ball([.045, .045, .09], { c: '#a5562f', p: [.225 * s, y, 0], seg: 10 })); });
  k.tube([[-.075, .37, 0], [-.065, .44, 0], [.065, .44, 0], [.075, .37, 0]], .018, { c: '#a5562f', seg: 6, tseg: 10 }); k.heart(.13, .02, { c: '#ff6f8f', p: [0, .19, .092], m: 'gloss' });
}
/** 역 시계: 기둥 + 둥근 얼굴 (눈금만). 바늘은 따로 */
function stationClock(d, p) {
  d.build(k => { k.lathe([[0, 0], [.16, 0], [.15, .06], [.06, .12], [.042, .3], [.035, 1.5], [0, 1.5]], { c: '#2f7a78', c2: '#3f9490', seg: 14 }); k.ring(.05, .02, { c: '#f5b82e', p: [0, .9, 0], r: [90, 0, 0], seg: 14, tseg: 6 });
    k.cyl(.27, .27, .12, { c: '#2f7a78', p: [0, 1.72, 0], r: [90, 0, 0], seg: 30 }); k.cyl(.225, .225, .135, { c: '#fffaf0', p: [0, 1.72, 0], r: [90, 0, 0], seg: 30, m: 'paper' }); k.ring(.245, .026, { c: '#f5b82e', p: [0, 1.72, .062], seg: 30, tseg: 6 });
    k.at({ p: [0, 1.72, .074] }, () => k.fan(12, i => k.box(i % 3 ? .014 : .024, i % 3 ? .03 : .05, .008, { c: '#33475e', p: [0, .18, 0], b: 0 }))); k.ball(.05, { c: '#f5b82e', p: [0, 2.03, 0], seg: 10 }); }, { p, delay: .22 });
  const hand = (l, w, c) => d.build(k => { k.cap(w, l, { c, p: [0, l / 2 - .02, 0], seg: 6 }); k.ball([.025, .025, .012], { c: '#e8453c', seg: 8 }); }, { p: [p[0], 1.72, p[2] + .085], pop: 'none', shadow: false });
  const h = hand(.11, .014, '#33475e'), m = hand(.16, .01, '#33475e'); [h, m].forEach(x => { x.slot.visible = false; }); return { set(v) { m.rotation.z = -v * TAU; h.rotation.z = -v * TAU / 12 - 1.2; const on = d.t > .55; h.slot.visible = m.slot.visible = on; } };
}

/** 증기 기관차 + 객차 (왼쪽 = -X 로 달림). 레일 윗면 = y 0, 기관차 코 x = -1.45 */
function steamTrain(d, o = {}) {
  const R = '#e8453c', RD = '#b8302a', BL = '#3d86e0', NV = '#2d5fb8', GD = '#ffc233', CR = '#fff0d2', T = d.build(k => k.at({ s: [-1, 1, 1] }, () => {
    // 기관차
    k.box(2.5, .14, .62, { c: R, p: [.05, .5, 0], b: .04 }); k.box(2.5, .04, .64, { c: GD, p: [.05, .5, 0], b: .01, m: 'gloss' });
    k.cyl(.4, .4, 1.5, { c: '#2f73cf', c2: BL, p: [.42, .98, 0], r: [0, 0, 90], seg: 30, m: 'gloss' }); [-.08, .32, .7].forEach(x => k.ring(.405, .026, { c: GD, p: [x, .98, 0], r: [0, 90, 0], seg: 30, tseg: 6, m: 'gloss' }));
    k.cyl(.43, .43, .3, { c: NV, p: [1.12, .98, 0], r: [0, 0, 90], seg: 30, m: 'gloss' }); k.ring(.36, .045, { c: GD, p: [1.27, .98, 0], r: [0, 90, 0], seg: 28, tseg: 8, m: 'gloss' }); k.ball([.24, .335, .335], { c: '#ffe3b8', c2: CR, p: [1.27, .98, 0], seg: 24, m: 'gloss' });
    const F = (az, y, out = 0) => { const a = az * D, r = Math.sqrt(1 - (y / .335) ** 2); return { p: [1.27 + cos(a) * r * (.24 + out), .98 + y, sin(a) * r * (.335 + out)], r: [-y * 60, 90 - Math.atan2(sin(a) / .335, cos(a) / .24) / D, 0] }; }; // 관객 쪽으로 살짝 돌린 웃는 얼굴
    k.both(s => { k.at(F(56 + 27 * s, .07), () => { k.ball([.05, .068, .026], { c: 'black', m: 'gloss', seg: 12 }); k.ball(.018, { c: '#fff', m: 'glow', p: [.013, .026, .022], seg: 6 }); }); k.at(F(56 + 42 * s, -.06), () => k.ball([.045, .03, .012], { c: '#ff9484', seg: 10 })); }); k.at(F(56, -.05, .004), () => k.ring(.07, .017, { c: '#6b3440', arc: 180, r: [0, 0, 180], seg: 14, tseg: 6 }));
    k.lathe([[.12, 1.32], [.115, 1.62], [.15, 1.72], [.22, 1.86], [.225, 1.93], [.15, 1.94], [.13, 1.85]], { c: R, c2: '#ff6a55', p: [.98, 0, 0], sharp: true, seg: 22 }); k.ring(.215, .03, { c: GD, p: [.98, 1.92, 0], r: [90, 0, 0], seg: 22, tseg: 6, m: 'gloss' }); k.lathe([[.17, 1.3], [.16, 1.42], [.12, 1.52], [0, 1.56]], { c: GD, p: [.36, 0, 0], seg: 18, m: 'gloss' });
    k.ball([.1, .1, .1], { c: '#ffe58a', m: 'glow', p: [1.2, 1.5, 0], seg: 14 }); k.cyl(.115, .1, .15, { c: NV, p: [1.12, 1.5, 0], r: [0, 0, -90], seg: 14 });
    k.box(.78, .5, .78, { c: R, c2: '#f2604e', p: [-.78, .82, 0], b: .05 }); k.both(x => k.both(z => k.box(.08, .72, .08, { c: R, p: [-.78 + .35 * x, 1.36, .35 * z], b: .02 }))); k.box(.05, .6, .7, { c: '#6a3a30', p: [-.44, 1.3, 0], b: 0 }); k.box(1.0, .1, .98, { c: NV, c2: BL, p: [-.78, 1.76, 0], b: .05, m: 'gloss' }); k.box(.66, .08, .66, { c: BL, p: [-.78, 1.83, 0], b: .04, m: 'gloss' }); k.star(.13, .03, { c: GD, p: [-.78, .82, .395], m: 'gloss' });
    k.at({ p: [1.42, .24, 0], r: [0, 90, 0] }, () => { k.slab([[-.36, -.15], [.36, -.15], [.27, .13], [-.27, .13]], .12, { c: GD, r: [-26, 0, 0], m: 'gloss' }); [-.18, -.06, .06, .18].forEach(x => k.cap(.02, .26, { c: '#c97b1c', p: [x, 0, .068], r: [-26, 0, -x * 50], seg: 6 })); }); k.box(.12, .16, .8, { c: RD, p: [1.32, .46, 0], b: .03 }); k.both(s => k.cyl(.08, .08, .06, { c: '#c9d0da', p: [1.4, .47, .28 * s], r: [0, 0, 90], seg: 12, m: 'gloss' }));
    k.box(.36, .1, .3, { c: '#4a4a5c', p: [-1.36, .5, 0], b: .03 });
    // 객차
    const X0 = -3.62, X1 = -1.5, cx = (X0 + X1) / 2, W = X1 - X0; k.box(W, .12, .72, { c: '#6b3a2c', p: [cx, .46, 0], b: .03 }); k.box(W - .06, 1.25, .06, { c: '#ffdf9e', c2: '#fff1c4', p: [cx, 1.15, -.4], b: .01, m: 'paper' }); k.both(s => k.box(.07, 1.3, .84, { c: R, p: [cx + (W / 2 - .03) * s, 1.17, 0], b: .03 }));
    k.at({ p: [cx, 1.17, .4] }, () => { const w = W / 2, H = .66, win = [[-.5, .82], [.5, .82]]; k.slab(s => { s.moveTo(-w, -H); s.lineTo(w, -H); s.lineTo(w, H); s.lineTo(-w, H); s.closePath(); win.forEach(([x, ww]) => { const h = new THREE.Path(), a = ww / 2, y0 = -.26, y1 = .5, q = .12; h.moveTo(x - a + q, y0); h.lineTo(x - a + q, y0); h.quadraticCurveTo(x - a, y0, x - a, y0 + q); h.lineTo(x - a, y1 - q); h.quadraticCurveTo(x - a, y1, x - a + q, y1); h.lineTo(x + a - q, y1); h.quadraticCurveTo(x + a, y1, x + a, y1 - q); h.lineTo(x + a, y0 + q); h.quadraticCurveTo(x + a, y0, x + a - q, y0); h.closePath(); s.holes.push(h); }); }, .07, { c: '#e8453c', c2: '#f4644f', b: .012, seg: 5 });
      k.box(W, .06, .05, { c: GD, p: [0, -.33, .04], b: .015, m: 'gloss' }); k.box(W, .05, .05, { c: GD, p: [0, .58, .04], b: .015, m: 'gloss' }); win.forEach(([x, ww]) => { k.box(ww + .1, .06, .12, { c: CR, p: [x, -.275, .05], b: .02 }); }); [-.75, -.25, .25, .75].forEach(x => k.box(.36, .2, .03, { c: CR, p: [x * 1.02, -.5, .035], b: .012 })); });
    k.slab(s => { s.moveTo(-.5, 0); s.lineTo(.5, 0); s.quadraticCurveTo(.46, .2, 0, .24); s.quadraticCurveTo(-.46, .2, -.5, 0); }, W + .2, { c: NV, c2: '#5f9df0', p: [cx, 1.82, 0], r: [0, 90, 0], b: .03, m: 'gloss' });
  }), { pop: 'none', s: o.s || 1, p: o.p });
  const WH = [[-.02, .31], [-.72, .31], [.62, .2], [1.02, .2], [-1.95, .22], [-3.15, .22]].map(([x, r]) => [-x, r]); let roll = 0;
  d.swarm(k => { k.ring(.86, .12, { c: '#ffb71a', seg: 24, tseg: 7, m: 'gloss' }); k.cyl(.84, .84, .12, { c: '#c2342c', r: [90, 0, 0], seg: 24, m: 'gloss' }); k.fan(6, () => k.cap(.06, .8, { c: '#ffcf3a', p: [0, .42, .07], seg: 6, m: 'gloss' })); k.ball([.17, .17, .12], { c: '#ffcf3a', p: [0, 0, .07], seg: 12, m: 'gloss' }); }, WH.length, (q, i) => { const [x, r] = WH[i]; q.position.set(x, r, .36); q.rotation.z = roll / r; q.scale.setScalar(r); }, { to: T });
  const rod = d.build(k => { k.cap(.03, .82, { c: '#dfe5ee', r: [0, 0, 90], seg: 8, m: 'gloss' }); k.both(s => k.cyl(.055, .055, .05, { c: '#f5b82e', p: [.35 * s, 0, 0], r: [90, 0, 0], seg: 12, m: 'gloss' })); }, { to: T });
  return { g: T, x: 0, /** 앞으로 간 거리로 바퀴가 구름 */ move(X) { roll = X / (o.s || 1); T.position.x = X; const a = roll / .31 + 1; rod.slot.position.set(.37 + cos(a) * .16, .31 + sin(a) * .16, .45); }, chimney: [-.98, 1.98, 0] };
}

const snailS = [
  /* 1. A snail waits in the rain. — 비 오는 역, 잎사귀 우산을 쓰고 기차가 오나 기웃기웃 */
  (d) => {
    d.stage({ kind: 'station' }); d.camera({ at: [.05, .9, 0], w: 3.7, h: 2.14, pitch: 6 });
    const A = snail(d, { p: [-.05, 0, .28], r: 56, hr: -46, s: .92, mouth: 'flat', delay: .16, parts: { leaf: { in: 'body', p: [0, .3, .3], make: k => leafUmbrella(k, 1.46) } } });
    d.build(suitcase, { p: [.98, 0, .5], r: -18, s: 1.0, delay: .24 }); const C = stationClock(d, [1.42, 0, -.62]);
    const L = A.j.leaf, w = new THREE.Vector3(), rim = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .5; rim.push([sin(a) * .62, 1.3, cos(a) * .62]); }
    d.swarm(k => k.cap(.011, .3, { c: '#f4fbff', m: 'glow', seg: 5 }), 60, (q, i, t) => { const u = (t * (1.25 + (i % 5) * .08) + i * .618) % 1; q.position.set(-3.6 + ((i * .7548) % 1) * 7.4 - u * .35, 2.9 - u * 2.9, -1.0 + ((i * .5698) % 1) * 1.0); q.rotation.z = -.12; }, { shadow: false });
    // 잎 끝에서 또르르 떨어지는 물방울 + 잎 위에서 튀는 빗방울
    d.swarm(k => k.lathe([[0, -.05], [.03, -.035], [.038, -.008], [.02, .035], [0, .075]], { sharp: true, c: '#a5dcf5', c2: '#f2fcff', m: 'gloss', seg: 7 }), 7, (q, i, t) => { const u = (t * .62 + i * .39) % 1; w.set(...rim[i]); L.localToWorld(w); const g = u < .55 ? 0 : (u - .55) / .45; q.position.set(w.x, max(.02, w.y - g * g * w.y * 1.05), w.z); q.scale.setScalar(u < .55 ? u / .55 : g > .97 ? .001 : 1); }, { shadow: false });
    d.swarm(k => k.ball(.02, { c: '#f2fcff', m: 'glow', seg: 5 }), 18, (q, i, t) => { const v = t * 2.1 + i * .37, u = v % 1, j = Math.floor(v), c = i % 6, a = (c * 2.4 + j * 1.7), r = .12 + ((c * .37 + j * .61) % 1) * .4, o = (i / 6 | 0) - 1; w.set(sin(a) * r, 1.57 - r * r * .8, cos(a) * r); L.localToWorld(w); q.position.set(w.x + o * u * .11, w.y + .5 * u * (1 - u), w.z); q.scale.setScalar(1 - u); }, { shadow: false });
    d.story(9, (k) => {
      A.idle(d.t); const lk = d.kf([.3, 0, .9, 1, 2.6, 1, 3.2, 0, 4, 0, 4.6, -1, 6.1, -1, 6.7, 0], k), st = abs(lk); // 오른쪽·왼쪽 기웃
      A.j.head.rotation.y = -46 * D + lk * .55; A.j.st.scale.y = 1 + st * .16 + sin(d.t * 2.6) * .03; A.j.st.rotation.x = .1 * st; A.j.body.rotation.x = st * .03; A.j.head.rotation.z = -lk * .08;
      const sg = d.kf([7, 0, 7.5, 1, 8, 1, 8.6, 0], k); A.j.head.rotation.x = sg * .24; A.j.st.rotation.z = sin(d.t * 1.7) * .05 * (1 - sg); A.j.body.scale.y = 1 - sg * .05; A.sleep(sg > .7);
      L.rotation.z = sin(d.t * 1.4) * .035; L.rotation.x = -.05 + sin(d.t * 1.1) * .03; C.set(d.t / 9);
    });
  },

  /* 2. Here comes the train! — 비가 개고 무지개, 칙칙폭폭 기차가 들어옴. 창문에 모모 */
  (d) => {
    const S = d.stage({ kind: 'station', time: 'day', shelter: false }); d.sky.sun(.12, .86, .06, '#fff0a8'); d.camera({ at: [.1, 1.02, -.2], w: 5.2, h: 2.6, pitch: 6, yaw: -12 }); pick(d, (x, y, z) => abs(x - 2.4) < .4 && abs(z + .8) < .1).forEach(c => { c.position.x += 1.75; });
    d.build(k => { ['#ff5f56', '#ff9f3c', '#ffe04a', '#7ed35c', '#4fb4f2', '#9a78ea'].forEach((c, i) => k.ring(3.6 - i * .15, .078, { m: 'beam', c, arc: 180, seg: 44, tseg: 5, s: [1, 1, .3] })); }, { p: [.4, -.5, -7.6], pop: 'fold', shadow: 'none', delay: .2 });
    const T = steamTrain(d, { p: [0, S.railY, S.railZ], s: 1.06 }), m = d.momo({ p: [2.06, .5, -.02], r: -16, s: .86, delay: 0 }); T.g.add(m.slot);
    d.slots = d.slots.filter(s => s.slot !== m.slot);
    const A = snail(d, { p: [-1.62, 0, .34], r: 60, hr: -30, s: .82, mouth: 'open', delay: .16 }); d.build(suitcase, { p: [-.5, 0, .62], r: -16, delay: .2 });
    const J = { p: 0 }, sm = puffs(d, { n: 12, h: .8, speed: .4, size: 2.3, dx: 2.2 }), pf = puffs(d, { n: 9, h: .4, speed: .7, size: 1.5, dx: -1.2, k: () => J.p });
    d.story(13, (k) => {
      const X = k < 3.1 ? 1.06 + (1 - k / 3.1) ** 2 * 3.7 : k < 10.4 ? 1.06 : 1.06 - ((k - 10.4) / 2.6) ** 2 * 9, stop = k > 3.1 && k < 10.4; T.move(X);
      T.g.position.y = stop ? 0 : abs(sin(X * 7)) * .02; T.g.rotation.z = k > 2.9 && k < 3.6 ? sin((k - 2.9) * 14) * .012 * (3.6 - k) : 0;
      sm.slot.position.set(X - .98 * 1.06, S.railY + 2.12, S.railZ); pf.slot.position.set(X - 1.1, .02, S.railZ + .6); J.p = d.kf([2.4, 0, 2.9, 1, 4.6, 1, 5.4, 0], k);
      const hop = k > 1 && k < 8.6 ? abs(sin((k - 1) * 3.6)) : 0; A.idle(d.t); A.happy(hop); A.slot.position.y = hop * .13; A.j.st.scale.y = 1.1 + hop * .22; A.j.st.rotation.z = sin(d.t * 6) * .12 * min(1, hop * 2); A.j.head.rotation.y = -30 * D + d.kf([0, .5, 3.2, .3, 4.2, 0, 6, 0, 6.6, .4, 8, .3, 9, 0], k);
      d.beat(k, 1.5, () => m.play('wave')); d.beat(k, 4.8, () => m.play('wave')); m.look(-1.6, .8, 1.5);
    });
  },

  /* 3. Momo and the snail ride the train. — 창가에 나란히 앉아 덜컹덜컹 */
  (d) => {
    const S = d.stage({ kind: 'train' }); d.camera({ at: [0, 1.12, -.2], w: 3.7, h: 2.02, pitch: 5 });
    const m = d.momo({ p: [-.72, S.seat.y, -.4], r: 24, s: .92, pose: 'sit', delay: .16 }), A = snail(d, { p: [.72, S.seat.y, -.36], r: -58, hr: 40, s: .84, mouth: 'open', delay: .2 });
    d.build(suitcase, { p: [1.72, S.seat.y, -.36], r: -12, s: 1.0, delay: .24 });
    // 지나가는 전봇대
    for (let i = 0; i < 2; i++) S.pass(d.build(k => { k.cyl(.05, .06, 3.2, { c: '#8a5d40', c2: '#b98a62', p: [0, 1.5, 0], seg: 8 }); [2.25, 2.55].forEach(y => { k.box(.8, .06, .06, { c: '#8a5d40', p: [0, y, 0], b: .01 }); k.both(s => k.ball(.04, { c: '#cfeafd', p: [.33 * s, y + .06, 0], seg: 6 })); }); }, { p: [0, 0, -2.6], pop: 'none', shadow: 'none' }), { x: i * 5, L: 10, rate: 3.4 });
    // 흔들리는 손잡이
    const ST = [-1.62, -.98, .98, 1.62].map((x, i) => { const g = d.build(k => { k.cap(.02, .5, { c: '#8a4f30', p: [0, -.25, 0], seg: 6 }); k.ring(.09, .022, { c: '#fff3dc', p: [0, -.58, 0], seg: 18, tseg: 6, m: 'gloss' }); }, { p: [x, 2.5, -.1], pop: 'drop', delay: .2, shadow: false }); return g; });
    d.story(10, (k) => { const t = d.t, b = abs(sin(t * 5.2)) * .022, r = sin(t * 2.6) * .028; m.g.position.y = b; m.g.rotation.z = r; A.idle(t, .6); A.slot.position.y = S.seat.y + abs(sin(t * 5.2 + .7)) * .026; A.j.body.rotation.z = r * 1.2; A.j.st.rotation.z = -r * 4; ST.forEach((g, i) => { g.rotation.z = sin(t * 2.6 + i * .3) * .2; });
      d.beat(k, .8, () => m.play('wave')); d.beat(k, 5.6, () => m.play('wave')); const tk = k > 4.6 && k < 8.6; if (tk) m.look(1.0, 1.15, .1); else m.look(null); A.j.head.rotation.y = 40 * D + d.kf([4.4, 0, 5, -.75, 8.3, -.75, 9, 0], k); const n = d.kf([5.2, 0, 5.5, 1, 5.8, 0, 6.1, 1, 6.4, 0], k); A.j.head.rotation.x = n * .2; A.j.st.scale.y = 1 + n * .15; });
  },

  /* 4. They see a goat, a boat, and three sheep. — 기차 창밖: 언덕 위 염소, 호수의 보트, 양 세 마리가 차례로 폴짝 */
  (d) => {
    d.stage({ kind: 'meadow', path: false, tree: false, front: false, seed: 'w' }); removeSet(d, (x, y, z) => x === -3.75 || x === 4.9 || x === 1.3 || z === -5); { let w = null; d.root.traverse(o => { if (o.material && o.material.name === 'kit-dio-wind') w = o; }); while (w && w.parent !== d.root) w = w.parent; if (w) removeSetObj(d, w); }
    d.build(k => { const f = x => .82 + .26 * sin(x * .62 + 2.4) + .1 * sin(x * 1.43 + 4.1); d.P.card(k, f, { c: '#63ba60', c2: '#abe070' }); d.P.house(k, { p: [3.1, f(3.1) - .1, .1], s: .56, r: [0, -12, 0] }); [-.75, 4.6].forEach((x, j) => d.P.tree(k, { p: [x, f(x) - .1, .08], s: [.42, .42, .22], lo: 1, seed: j + 5, c: ['#4fa759', '#a5dd70'] })); }, { p: [0, 0, -5], pop: 'fold', shadow: 'none' });
    d.build(k => d.P.flora(k, { seed: 'win', x: 3.4, z0: -3.2, grass: 22, flowers: 12, where: (x, z) => z < .5 && Math.hypot((x - .1) / 1.85, (z + 1.75) / 1.2) > 1 && Math.hypot((x + 1.5) / 1.2, (z + 1.5) / 1) > 1 && Math.hypot((x - 2.1) / 1.6, (z + 1.7) / 1) > 1 }), { shadow: false, wind: true }); d.camera({ at: [0, 1.22, 0], w: 5.0, h: 2.5, pitch: 7 });
    d.build(k => { const pts = (r) => { const a = []; for (let i = 0; i < 44; i++) { const t = i / 44 * TAU, q = 1 + .07 * sin(t * 3 + 1) + .04 * sin(t * 5); a.push([cos(t) * 1.55 * q * r, sin(t) * .95 * q * r]); } return a; }; k.slab(pts(1.07), .05, { c: '#e9cf95', r: [-90, 0, 0], p: [0, .0, 0], b: .02 }); k.slab(pts(1), .06, { c: '#3fb4e2', c2: '#5cc9ee', m: 'gloss', r: [-90, 0, 0], p: [0, .012, 0], b: .01 }); }, { p: [.1, 0, -1.75], delay: .1 });
    const boat = d.word('boat', { p: [.1, .02, -1.7], r: 10, s: 1.45, delay: .2 });
    d.build(k => { k.ball([1.05, .75, .85], { c: '#4fa53a', c2: '#a6dd52', seg: 20 }); [[-.5, .5, .4], [.55, .48, .35], [-.1, .52, .62], [.72, .2, .4]].forEach(([x, y, z], i) => d.P.flower(k, { p: [x, y, z], s: 1.2, c: ['white', '#ffd23f', '#ff8fb3'][i % 3] })); }, { p: [-1.62, -.08, -1.5], delay: .14 });
    d.build(k => k.ball([1.5, .5, .9], { c: '#4fa53a', c2: '#a6dd52', seg: 18 }), { p: [2.15, -.1, -1.7], delay: .16 });
    const goat = d.word('goat', { p: [-1.62, .62, -1.45], r: 30, s: 1.1, delay: .22 }), SP = [[1.22, .2, -1.3, 4], [1.82, .36, -1.8, 0], [2.34, .24, -1.25, -4]], hs = [0, 0, 0];
    herd(d, 'sheep', 3, .8, (o, i, t) => { const [x, y, z, r] = SP[i], a = d.back(d.lin(t, .25 + i * .08, .7 + i * .08)); o.position.set(x, y + hs[i], z); o.rotation.set(0, r * D, sin(t * 1.7 + i) * .015); o.scale.set(max(.001, a), max(.001, a) * (1 + hs[i] * .15), max(.001, a)); });
    // 객실 벽과 큰 창 (앞), 그 앞에 뒷모습의 두 친구
    const Z = .95; d.build(k => { const W = 3.72, H = 1.62, hole = (h, a, b, q) => { h.moveTo(-a + q, -b); h.quadraticCurveTo(-a, -b, -a, -b + q); h.lineTo(-a, b - q); h.quadraticCurveTo(-a, b, -a + q, b); h.lineTo(a - q, b); h.quadraticCurveTo(a, b, a, b - q); h.lineTo(a, -b + q); h.quadraticCurveTo(a, -b, a - q, -b); h.closePath(); return h; };
      k.at({ p: [0, 1.34, 0] }, () => { const a = W / 2, b = H / 2; k.slab(s => { s.moveTo(-6, -2.6); s.lineTo(6, -2.6); s.lineTo(6, 2); s.lineTo(-6, 2); s.closePath(); s.holes.push(hole(new THREE.Path(), a, b, .24)); }, .12, { c: '#f0c987', c2: '#ffe2ac', b: .01, seg: 6 });
        k.slab(s => { hole(s, a + .1, b + .1, .3); s.holes.push(hole(new THREE.Path(), a - .02, b - .02, .24)); }, .2, { c: '#8a4f30', c2: '#a9653c', b: .03, seg: 6 }); k.box(W + .5, .07, .26, { c: '#d9995f', p: [0, -b - .1, .12], b: .025 }); k.box(12, 1.1, .05, { c: '#b9703f', c2: '#cf8a52', p: [0, -b - .72, .08], b: 0 });
        k.cap(.024, W + .7, { c: 'gold', p: [0, b + .13, .2], r: [0, 0, 90], seg: 8 }); k.both(s => { for (let i = 0; i < 4; i++) k.lathe([[.09, -.95], [.085, -.3], [.06, .05], [.08, .9]], { c: '#cf4a3c', c2: '#f58a70', p: [(a + .3 - i * .11) * s, 0, .19 + (i % 2) * .04], seg: 8 }); k.box(.46, .065, .12, { c: 'gold', p: [(a + .14) * s, -.18, .23], b: .02 }); }); }); }, { p: [0, 0, Z], pop: 'none', shadow: 'none' });
    const m = d.momo({ p: [-1.16, .0, 1.62], r: 150, s: .86, pose: 'sit', delay: .1 }), A = snail(d, { p: [1.12, -.04, 1.6], r: 205, hr: 0, s: .74, delay: .14, shadow: false });
    // 휙휙 지나가는 전봇대: 달리는 기차라는 느낌
    const pole = d.build(k => { k.cyl(.045, .05, 3.6, { c: '#8a5d40', c2: '#b98a62', p: [0, 1.5, 0], seg: 8 }); k.box(.7, .06, .06, { c: '#8a5d40', p: [0, 2.3, 0], b: .01 }); }, { p: [0, 0, .45], pop: 'none', shadow: 'none' });
    d.story(10, (k) => { const t = d.t; pole.slot.position.x = 6 - ((t + 1.4) % 5) * 11; const jig = sin(t * 5.2) * .006; d.cam.at[1] = 1.22 + jig;
      const h = (a, n = 2, q = .24) => { const u = (k - a) / .42; return u > 0 && u < n ? abs(sin(u * PI)) * q : 0; }; goat.position.y = h(.6); goat.rotation.z = sin(t * 2) * .02 + h(.6) * .3; boat.position.y = .02 + sin(t * 1.8) * .02 + h(2.4, 2, .1); boat.rotation.z = sin(t * 1.5) * .05 + h(2.4, 2, .16); boat.position.x = sin(t * .5) * .16; for (let i = 0; i < 3; i++) hs[i] = h(4.2 + i * .75, 1, .34);
      const X = d.kf([.2, 0, .7, -1.3, 2.1, -1.3, 2.6, .1, 3.8, .1, 4.4, 1.2, 6.2, 2.3, 7.6, 2.0, 8.6, 0], k); m.look(X, 1.0, -1.4); A.j.head.rotation.y = -X * .22; A.idle(t); });
  },

  /* 5. Home at night. Sweet dreams! — 별밤 언덕 위 작은 집(단면), 한 침대에서 새근새근. 기차 꿈 */
  (d) => {
    d.stage({ kind: 'meadow', time: 'nightfall', tree: false, mood: { sunI: 1.7, hemiI: 1.15, sun: '#d3cfff' } }); removeSet(d, x => x === 1.3); d.sky.sun(0, 0, 0); d.sky.moon(.86, .8, .085, .5); d.camera({ at: [0, 1.12, 0], w: 4.6, h: 2.42, pitch: 5 });
    const Y = .1, hw = 1.62, top = 1.42, ap = 2.3; d.build(k => {
      k.box(3.7, .16, 1.75, { c: '#a08a94', c2: '#c4b0b4', p: [0, .02, -.12], b: .05 }); k.box(3.3, .04, 1.55, { c: '#d9935a', p: [0, Y, -.12], b: 0 }); for (let i = 0; i < 6; i++) k.box(3.28, .012, .22, { c: i % 2 ? '#c98550' : '#dd9d63', p: [0, Y + .022, -.76 + i * .255], b: 0 });
      const wall = s => { s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(hw, top); s.lineTo(0, ap); s.lineTo(-hw, top); s.closePath(); const h = new THREE.Path(), x = .62, y = .98, a = .3; h.moveTo(x - a, y - a); h.lineTo(x - a, y + a); h.lineTo(x + a, y + a); h.lineTo(x + a, y - a); h.closePath(); s.holes.push(h); };
      k.slab(wall, .08, { c: '#ffc58a', c2: '#ffe0ad', p: [0, Y, -.86], b: 0 }); k.box(3.24, .42, .03, { c: '#fff0da', p: [0, Y + .21, -.81], b: .01 }); k.both(s => k.box(.09, top, 1.5, { c: '#ffd29a', c2: '#ffe6bd', p: [hw * s, Y + top / 2, -.1], b: .02 }));
      k.at({ p: [.62, Y + .98, -.8] }, () => { k.both(s => k.box(.06, .7, .08, { c: 'white', p: [.32 * s, 0, 0], b: .015 })); k.both(s => k.box(.7, .06, .08, { c: 'white', p: [0, .32 * s, 0], b: .015 })); k.box(.03, .62, .04, { c: 'white', b: 0 }); k.box(.62, .03, .04, { c: 'white', b: 0 }); k.both(s => k.lathe([[.06, -.4], [.05, 0], [.07, .4]], { c: '#e9789a', c2: '#ffb3c6', p: [.38 * s, 0, .06], seg: 8 })); });
      const sl = Math.atan2(ap - top, hw) / D, ln = Math.hypot(hw, ap - top); k.both(s => k.at({ p: [hw / 2 * s, Y + (top + ap) / 2 + .06, -.1], r: [0, 0, -sl * s] }, () => { k.box(ln + .34, .1, 1.72, { c: '#c23f45', c2: '#e8655c', p: [.1 * s, 0, 0], b: .03 }); for (let i = 0; i < 8; i++) k.ball([.13, .035, .1], { c: i % 2 ? '#e8655c' : '#d3504f', p: [(-.86 + i * .27) * s, .03, .84], seg: 9 }); k.box(ln + .34, .11, .05, { c: '#fff3dc', p: [.1 * s, -.02, .88], b: .02 }); }));
      k.box(.3, .6, .3, { c: '#c0605a', c2: '#d97a6c', p: [-1.0, Y + 2.1, -.35], b: .03 }); k.box(.38, .08, .38, { c: '#fff3dc', p: [-1.0, Y + 2.42, -.35], b: .02 });
      k.at({ p: [-1.28, Y, -.5] }, () => { k.cyl(.2, .2, .05, { c: '#b9794a', p: [0, .42, 0], seg: 18 }); k.cyl(.03, .1, .4, { c: '#a9693d', p: [0, .2, 0], seg: 10 }); k.lathe([[.1, .45], [.03, .5], [.03, .62]], { c: '#f5b82e', seg: 12 }); k.lathe([[.17, .6], [.1, .82], [.09, .82]], { c: '#ffd98a', c2: '#fff0c0', m: 'glow', sharp: true, seg: 16 }); });
    }, { delay: .08 });
    d.lamp([-1.2, .92, -.1], '#ffb35c', 4.4, 5);
    // 침대: 옆모습으로 넓게, 두 친구가 나란히
    const BZ = -.12, by = Y + .42; d.build(k => { const w = '#a9693d', w2 = '#cf8f58'; k.box(2.0, .12, .92, { c: w, p: [0, .2, 0], b: .04 }); k.both(s => { k.box(.1, s < 0 ? .78 : .5, 1.0, { c: w, c2: w2, p: [1.02 * s, s < 0 ? .4 : .27, 0], b: .05 }); k.both(z => k.ball(.06, { c: w2, p: [1.02 * s, s < 0 ? .82 : .55, .44 * z], seg: 10 })); }); k.box(1.94, .22, .88, { c: '#fff6ea', p: [0, .33, 0], b: .09, seg: 3 }); k.ball([.36, .1, .34], { c: '#eaf0ff', c2: '#ffffff', p: [-.66, .47, .0], seg: 16 });
      [[.62, .72, '#5fa8dc', 0], [.62, .62, '#8fd0ee', .006]].forEach(([x, w, c, e]) => { k.box(w, .03, .9 - e * 6, { c, p: [x - .04, .445 + e, .0], b: .012 }); k.box(w, .24, .03, { c, p: [x - .04, .33, .452 + e], b: .012 }); }); [[-.18, 0], [.08, .14], [.34, -.1]].forEach(([x, z]) => k.star(.07, .012, { c: '#fff3c0', p: [.52 + x, .34 + z * .3, .476], b: .003 })); }, { p: [.16, Y, BZ], delay: .16 });
    const m = d.momo({ p: [-.2, by, BZ - .02], r: -26, s: .86, pose: 'sleep', delay: .2 }), A = snail(d, { p: [.72, by, BZ + .12], r: -52, hr: 34, s: .6, delay: .22 }); A.sleep(true);
    const cap = d.build(nightcap, { pop: 'none' }); m.wear(cap, { p: [0, -.24, -.03], r: [-8, 0, 10], s: .82 }); d.build(suitcase, { p: [1.22, Y + .02, .5], r: -18, s: .8, delay: .24 });
    // 기차 꿈 구름
    const dream = d.build(k => { const c = { m: 'paper', c: '#dfe4ff', c2: '#ffffff', seg: 18 }; [[0, 0, .3], [-.32, -.02, .22], [.32, -.02, .23], [-.14, .16, .22], [.17, .15, .23], [0, -.14, .22]].forEach(([x, y, r]) => k.ball([r * 1.1, r, .09], { ...c, p: [x, y, 0] })); }, { p: [.1, 1.72, .5], pop: 'none', shadow: 'none' }), tr = d.word('train', { to: dream, p: [-.02, -.27, .12], r: 14, s: .6, shadow: 'none' });
    const Z3 = d.swarm(k => k.ball(.05, { m: 'paper', c: '#dfe4ff', c2: '#ffffff', seg: 10 }), 2, (q, i, t) => { q.position.set(.12 + i * .02, 1.1 + i * .16, .56); q.scale.setScalar((.6 + i * .5) * (1 + .12 * sin(t * 2 + i))); }, { shadow: false });
    d.steam([-1.0, 2.6, -.35], { n: 5, h: .6, speed: .22, size: .9, dx: .3, c: '#c9c4ee' });
    d.motes(12, '#fff2a0');
    d.anim(t => { const b = sin(t * 1.55); A.j.shell.scale.set(1 + b * .015, 1 + b * .02, 1 + b * .015); A.j.st.rotation.x = .35 + b * .05; A.j.st.scale.y = .72; A.j.head.rotation.x = .16 + b * .03; dream.position.y = sin(t * 1.1) * .03; const s = d.back(d.lin(t, 1.0, 1.6)); dream.scale.setScalar(max(.001, s)); Z3.scale.setScalar(max(.001, d.lin(t, .8, 1.1))); tr.position.x = sin(t * 1.4) * .06; tr.position.y = abs(sin(t * 6)) * .012; });
  },
];
/** 잠모자: 아래 테두리 = y 0, 끝이 옆으로 접힘 */
function nightcap(k) { const a = '#5f8fe8', b = '#8fb8ff'; k.ring(.2, .055, { c: '#ffffff', r: [90, 0, 0], p: [0, .03, 0], seg: 22, tseg: 8 }); k.tube([[0, .02, 0], [.01, .16, -.01], [.08, .3, -.02], [.22, .34, 0], [.34, .22, .03]], .2, { c: a, c2: b, r2: .03, seg: 16, tseg: 18, caps: false }); k.ball(.07, { c: '#ffffff', p: [.36, .18, .035], seg: 12 }); [[.0, .14, .185], [.12, .25, .13], [-.12, .1, .15]].forEach(([x, y, z]) => k.star(.035, .012, { c: '#ffe58a', p: [x, y, z], r: [-14, x * 120, 0], b: .003 })); }

/* =========================================================
   2. 모모의 별
   ========================================================= */
/** 통통한 별. 가운데 = 원점, 반지름 R */
function puffStar(k, R = 1, o = {}) {
  const f = a => { const c = .5 + .5 * cos(a * 5); return mix(.56, 1, c ** 1.7); }, side = s => surf(k, (u, v) => { const a = u * TAU, r = f(a) * v * R, z = .36 * R * (1 - v ** 2.4) ** .62 * (1 - .12 * v); return [sin(a) * r, cos(a) * r, s * z]; }, 70, 9, { c: o.c || '#ffb21c', c2: o.c2 || '#ffe873', m: o.m || 'starry', flip: s > 0 }); side(1); side(-1);
}
/** 빛살이 도는 별 (얼굴 없음). 돌려받은 .pulse(v) */
function skyStar(d, p, R, o = {}) {
  const G = d.glow(p, R * 7, '#ffdf8a', .55), G2 = d.glow(p, R * 3.2, '#fff4c8', .8), ray = d.build(k => { k.star(1, .01, { n: 4, inner: .1, c: '#fff3c0', m: 'beam', b: 0 }); k.star(.66, .01, { n: 4, inner: .12, c: '#ffe59a', m: 'beam', b: 0, r: [0, 0, 45] }); }, { p: [p[0], p[1], p[2] - .1], pop: 'none', shadow: false }), s = d.build(k => puffStar(k, R, { m: 'beam', c: '#ffc52e', c2: '#fff0a0' }), { p, pop: 'none', shadow: false });
  let P = 0; d.anim(t => { const on = d.back(d.lin(t, .35, .95)), tw = .5 + .5 * sin(t * 3.1) * sin(t * 1.3 + 1); s.scale.setScalar(max(.001, on * (1 + .06 * tw + P * .22))); s.rotation.z = sin(t * .8) * .1; ray.scale.setScalar(max(.001, on * R * (1.9 + .4 * tw + P * .7))); ray.rotation.z = sin(t * .4) * .12; G.scale.setScalar(max(.001, on * (1 + .12 * tw + P * .5))); G.mat.opacity = .42 + .16 * tw + P * .2; G2.scale.setScalar(max(.001, on)); });
  return { pulse(v) { P = v; }, s };
}
/** 파랑새. 발 = 원점, 앞 = +Z, 키 약 1.6. 날개 회전 순서 ZYX: x 비틀기 · y 뒤로 접기 · z 펄럭 */
const BIRD = (() => {
  const b = '#1f86e0', b2 = '#74c8ff', dk = '#1668bc', dk2 = '#3a9cf0', O = '#ff8a14', R = [.37, .36, .36];
  // 깃털 한 장씩 겹친 날개 (+X 로 뻗음, 뒤쪽 -Z 로 깃)
  const wing = (s, L, n, tip) => k => k.at({ s: [s, 1, 1] }, () => { k.ball([L * .56, .06, .17], { c: b, c2: b2, p: [L * .46, 0, .02], seg: 16 }); for (let i = 0; i < n; i++) { const u = (i + .5) / n, a = tip ? 8 + u * 62 : 4 + u * 8, len = tip ? .36 + .12 * sin(u * PI) : .34 + u * .08; k.at({ p: [L * (tip ? .1 + u * .72 : u * .98), -.012 - i * .004, -.04], r: [0, -a, 0] }, () => k.ball([.095, .024, len], { c: i % 2 ? dk : '#1a74cc', c2: dk2, p: [0, 0, -len * .72], seg: 11 })); } if (!tip) for (let i = 0; i < 5; i++) k.ball([.1, .03, .15], { c: '#3a9cf0', c2: '#8fd4ff', p: [L * (.1 + i * .2), .035, -.1], seg: 9 }); });
  return {
    legs: { make: k => k.both(s => { k.cap(.032, .3, { c: O, p: [.17 * s, .15, 0], seg: 8 }); [-28, 0, 28, 180].forEach(a => k.ball([.034, .026, .09], { c: O, p: [.17 * s + sin(a * D) * .08, .026, cos(a * D) * .08], r: [0, a, 0], seg: 8 })); }) },
    body: { p: [0, .64, 0], make: k => { k.ball([.46, .43, .6], { c: b, c2: b2, r: [-10, 0, 0], seg: 28 }); k.ball([.38, .35, .4], { c: '#fff0d8', c2: '#fffaf0', p: [0, -.1, .25], r: [-10, 0, 0], seg: 22 }); [-20, 0, 20].forEach(a => k.ball([.1, .045, .34], { c: dk, c2: dk2, p: [sin(a * D) * .3, .02 + (a ? 0 : .03), -.76], r: [16, a, 0], seg: 12 })); } },
    wl: { in: 'body', p: [.36, .14, .08], make: wing(1, .62, 5, 0) }, wr: { in: 'body', p: [-.36, .14, .08], make: wing(-1, .62, 5, 0) },
    tl: { in: 'wl', p: [.6, 0, 0], make: wing(1, .5, 6, 1) }, tr: { in: 'wr', p: [-.6, 0, 0], make: wing(-1, .5, 6, 1) },
    head: { in: 'body', p: [0, .5, .4], make: k => { k.ball(R, { c: b, c2: b2, seg: 26 }); k.ball([.2, .15, .1], { c: '#fff0d8', p: [0, -.16, .25], seg: 14 }); k.at({ p: [0, -.035, .35] }, () => { k.cone(.085, .2, { c: O, c2: '#ffb71a', p: [0, .012, .06], r: [96, 0, 0], s: [1.2, 1, .8], seg: 14, m: 'gloss' }); k.cone(.06, .12, { c: '#e06a08', p: [0, -.045, .025], r: [74, 0, 0], s: [1.1, 1, .7], seg: 12 }); }); k.both(s => k.ball([.05, .03, .016], { c: '#ff9db0', p: [.22 * s, -.09, .245], r: [8, 42 * s, 0], seg: 10 })); [[-20, .13], [0, .19], [20, .13]].forEach(([a, h]) => k.ball([.045, h, .05], { c: b, c2: b2, p: [-a * .0035, .34 + h * .55, -.03], r: [-16, 0, a], seg: 10 })); } },
    eyes: { in: 'head', make: k => face(k, { R, nose: null, mouth: 'none', blush: null, el: 9, gap: 27, scale: 1.35 }) },
    shut: { in: 'head', make: k => face(k, { R, eyes: 'happy', nose: null, mouth: 'none', blush: null, el: 9, gap: 27, scale: 1.35 }) },
  };
})();
function bird(d, o) {
  const a = d.actor(BIRD, o); a.g.rotation.order = 'YXZ'; const { wl, wr, tl, tr } = a.j; [wl, wr, tl, tr].forEach(w => { w.rotation.order = 'ZYX'; });
  /** f 접힘 0~1, z 날개 각도, z2 끝 각도 */
  a.wings = (f, z = 0, z2 = 0, tw = 0) => { for (const [w, t, s] of [[wl, tl, 1], [wr, tr, -1]]) { w.rotation.set(-1.25 * f + tw, 1.32 * f * s, (z * (1 - f) - .06 * f) * s); t.rotation.set(0, .12 * f * s, z2 * (1 - f) * s); const q = 1 - .2 * f; w.scale.set(q, q, q); } };
  /** 날갯짓: 위상 p, 크기 A */
  a.flap = (p, A = .7, up = .1) => a.wings(0, up + sin(p) * A, sin(p - 1) * A * .75, cos(p) * .22 + .1);
  a.wings(1); return a;
}
const HILL = (x, z) => 1.15 * exp(-((x / 3.1) ** 4 * .6 + x * x * .02 + max(0, abs(z + .1) - .5) ** 2 * .28)) - 1.15; // _sets.js hill 과 같은 높이
const nightHill = (d, o = {}) => d.stage({ kind: 'hill', time: 'night', moon: false, tree: 'left', ...o });

const starS = [
  /* 1. At night, Momo sees a star. — 언덕에 앉아 반짝! 별 하나를 올려다봄 */
  (d) => {
    nightHill(d, { mood: { stars: .42 } }); d.camera({ at: [.1, 1.08, 0], w: 4.6, h: 2.5, pitch: 3 });
    const P = [1.25, 1.78, -.7], m = d.momo({ p: [-.62, 0, .05], r: 32, pose: 'sit', look: [P[0], P[1], .9], delay: .18 }), S = skyStar(d, P, .27), K = { v: 0 }; d.sparkle(P, .75, 9, '#fff3b0', { size: 1.1, k: () => .35 + K.v });
    d.story(8, (k) => { const v = K.v = d.kf([.6, 0, .95, 1, 2.2, .35, 3.6, .25, 4.2, 1, 5.4, .2, 7, 0], k); S.pulse(v); d.beat(k, 1.0, () => m.play('surprise')); d.beat(k, 4.3, () => m.play('wave')); m.look(P[0], P[1], .9); });
  },

  /* 2. The star is far, far away. — 아주 넓은 밤하늘. 망원경 옆 작은 모모, 끝없이 작아지는 빛 점을 따라 까마득한 별 */
  (d) => {
    nightHill(d, { mood: { stars: .5 } }); d.camera({ at: [.35, 1.5, 0], w: 7.0, h: 3.7, pitch: 3 });
    const X = -1.12, y = HILL(X, .1), P = [5.6, 4.35, -10], m = d.momo({ p: [X, y, .1], r: 42, pose: 'stand', look: [3, 2.5, 1.4], delay: .16 }), S = skyStar(d, P, .2);
    d.build(k => { k.both(s => k.tube([[0, .82, 0], [.3 * s, 0, .2]], .028, { c: '#b9794a', c2: '#e0a56c', seg: 7, tseg: 2 })); k.tube([[0, .82, 0], [0, 0, -.32]], .028, { c: '#b9794a', c2: '#e0a56c', seg: 7, tseg: 2 }); k.ball(.07, { c: '#f5b82e', p: [0, .84, 0], m: 'gloss', seg: 12 });
      k.at({ p: [0, .92, 0], r: [0, 34, 28] }, () => { k.cyl(.1, .1, .5, { c: '#e8604c', c2: '#ff8a6a', p: [.26, 0, 0], r: [0, 0, -90], seg: 18 }); k.cyl(.075, .075, .45, { c: '#fff0d2', p: [-.16, 0, 0], r: [0, 0, -90], seg: 16 }); k.cyl(.05, .06, .14, { c: '#e8604c', p: [-.44, 0, 0], r: [0, 0, -90], seg: 14 }); [.03, .5].forEach(x => k.ring(.103, .024, { c: '#f5b82e', p: [x, 0, 0], r: [0, 90, 0], seg: 18, tseg: 6, m: 'gloss' })); k.ball([.02, .09, .09], { c: '#a9e0ff', m: 'glow', p: [.515, 0, 0], seg: 12 }); }); }, { p: [-.12, HILL(-.12, .2) - .02, .2], delay: .22 });
    // 멀어질수록 작아지는 빛 점 길
    const N = 17, A = [.42, 1.35, .3], K = { v: 0 }; d.swarm(k => k.star(.085, .03, { c: '#ffe58a', m: 'beam', inner: .55 }), N, (q, i, t) => { const u = (i + .6) / N, w = u ** 1.35; q.position.set(mix(A[0], P[0], w), mix(A[1], P[1], w) + sin(u * PI) * .3, mix(A[2], P[2], w)); const on = d.seg(K.v, u - .06, u + .03), hot = exp(-(((K.v - u) * 9) ** 2)); q.rotation.z = t * .6 + i; q.scale.setScalar(max(.001, on * (.95 + hot * 1.3))); }, { shadow: false });
    d.story(9, (k) => { K.v = k < 7.8 ? d.lin(k, .5, 3.9) * 1.1 : 1.1 * (1 - d.lin(k, 7.8, 8.6)); S.pulse(d.kf([3.6, 0, 4, 1, 5.4, .2, 7, 0], k)); d.beat(k, .3, () => m.play('happy')); d.beat(k, 4.6, () => m.play('happy')); m.look(3, 2.5, 1.4); });
  },

  /* 3. A bird comes. "Hop on, Momo!" — 커다란 파랑새가 내려앉아 등을 낮추고 날개로 톡톡 */
  (d) => {
    nightHill(d); d.camera({ at: [.1, 1.2, 0], w: 5.0, h: 2.72, pitch: 4 }); skyStar(d, [2.75, 2.75, -4], .2);
    const B = bird(d, { p: [.72, 0, -.12], r: -38, s: 1.18, pop: 'none' }), m = d.momo({ p: [-1.12, HILL(-1.12, .3), .3], r: 46, pose: 'stand', delay: .16 }), fe = d.petals(5, '#8fd0ff', { speed: .25 });
    const ST = d.story(10, (k) => {
      const come = d.t - ST.t0 < 10, u = d.lin(k, 0, 1.6), land = d.seg(k, 1.3, 1.7), air = come ? 1 - u : 0, e = air * air, jp = come ? 0 : sin(u * PI); // 처음엔 날아오고, 그 다음부터는 제자리에서 폴짝
      B.slot.position.set(.72 + 2.0 * e, 1.35 * e + jp * .32 - (k > 1.7 && k < 2.1 ? sin((k - 1.7) / .4 * PI) * .05 : 0), -.12 - 1.2 * e); B.g.rotation.y = -38 * D - e * .3; B.g.rotation.x = -air * .25;
      const down = d.kf([2.3, 0, 2.9, 1, 7.6, 1, 8.1, 0], k), pat = d.kf([3.0, 0, 3.4, 1, 6.8, 1, 7.3, 0], k); // 몸을 낮추고 한쪽 날개를 비탈처럼 내밂
      const fly = k < 1.75 ? (come ? 1 : d.seg(k, 0, .25)) : 0; B.flap(d.t * 15, .75); if (fly < 1) { const f = land * (1 - fly); B.wings(f, .1, 0); if (pat > 0) { const w = B.j.wr, t = B.j.tr, z = .52 + sin(k * 9) * .1; w.rotation.set(-1.25 * (1 - pat) + .75 * pat, -1.32 * (1 - pat) - .1 * pat, z * pat); t.rotation.set(0, 0, -.1 * pat); w.scale.setScalar(.8 + .3 * pat); } }
      B.j.body.position.y = B.j.body.rest.p.y - down * .2; B.j.legs.scale.y = 1 - down * .55; B.j.body.rotation.x = down * .06; B.j.head.rotation.set(.05 + down * .1 + (pat > .5 ? sin(k * 6) * .08 : 0), -.34 * down, down * .14); B.j.head.position.y = B.j.head.rest.p.y + (1 - fly) * sin(d.t * 2) * .01;
      m.look(.5 + e * 2, 1.35 + e * 1.4, 1.0); d.beat(k, .5, () => m.play(ST.t0 + 10 > d.t ? 'surprise' : 'look')); d.beat(k, 3.9, () => m.play('happy')); d.beat(k, 6.2, () => m.play('wave'));
    });
  },

  /* 4. Up, up, up they fly, high in the sky. — 모모를 태우고 훌쩍, 훌쩍, 훌쩍 세 번 솟아오름 */
  (d) => {
    const n0 = d.root.children.length; d.stage({ kind: 'sky', time: 'night', moon: [.14, .74, .1, .5] }); const cl = d.root.children.slice(n0); d.camera({ at: [0, 1.05, 0], w: 5.0, h: 2.75, pitch: 8 });
    d.build(k => { d.P.card(k, x => .3 + .28 * sin(x * .8 + 1) + .1 * sin(x * 2.1), { c: '#3a5a9a', c2: '#7fa6d8' }); [[-3.4, .5], [-2.7, .42], [2.6, .46], [3.5, .5]].forEach(([x, s], i) => d.P.house(k, { p: [x, .2 + .28 * sin(x * .8 + 1), .1], s, lit: true, c: '#8f8fcf', roof: i % 2 ? '#7a5aa0' : '#5a5aa8' })); }, { p: [0, -1.5, -5.6], pop: 'fold', shadow: 'none' });
    const st = skyStar(d, [2.05, 2.05, -1.4], .2), B = bird(d, { p: [-.25, .28, 0], r: 56, s: 1.12, pop: 'grow', delay: .05 }); B.j.legs.visible = false; B.j.body.rotation.x = 0;
    const m = d.momo({ p: [0, .33, -.3], s: .8, pose: 'sit', delay: 0 }); B.j.body.add(m.slot); d.slots = d.slots.filter(s => s.slot !== m.slot);
    // 꼬리 뒤로 반짝이 꼬리
    const K = { y: 0 }; d.swarm(k => k.star(.08, .02, { n: 4, inner: .3, c: '#ffe9a0', m: 'glow', b: 0 }), 22, (q, i, t) => { const u = (t * .5 + i / 22) % 1, w = i * 2.4; q.position.set(-.9 - u * 2.6, .72 - u * .95 + sin(w) * .22 * (1 + u) + K.y * (1 - u), -.2 + cos(w) * .2); q.rotation.z = t + i; q.scale.setScalar(max(.001, sin(min(1, u * 6) * PI / 2) * (1 - u) * (1 + (i % 3) * .3))); }, { shadow: false });
    const base = cl.map(c => c.position.y); let drop = 0;
    d.story(9, (k) => {
      let y = 0, b = 0; for (let i = 0; i < 3; i++) { const a = .5 + i * 1.5; y += d.seg(k, a + .15, a + 1.0); b += exp(-(((k - a - .55) / .3) ** 2)); } y -= 3 * d.seg(k, 6.2, 9); K.y = y * .2; // 세 번 솟기
      const t = d.t; B.slot.position.y = -.12 + y * .13 + sin(t * 1.7) * .03; B.g.rotation.x = -.16 - b * .26; B.g.rotation.z = .42 + sin(t * 1.1) * .05; B.flap(t * 6 + d.lin(k, .5, 5) * 9, .5 + b * .3, .16); drop = y * .42; cl.forEach((c, i) => { c.position.y = base[i] - drop * (c.position.z > -1 ? 1.6 : c.position.z > -3 ? 1 : .45); });
      m.look(1.8, 2.3 , .6); if (k > 5.4 && k < 8.4) m.look(-.2, 1, 5); d.beat(k, 5.6, () => m.play('wave')); st.pulse(d.kf([4, 0, 4.6, .8, 6, 0], k)); });
  },

  /* 5. The star smiles. "Good night, Momo!" — 잠모자 쓴 큰 별이 빙긋, 구름 침대에서 모모가 하품하고 스르르 */
  (d) => {
    d.stage({ kind: 'sky', time: 'night', moon: false, speed: .25, mood: { sun: '#ffe0a0', sunI: 2.7, dir: [.75, .55, .7], stars: .8 } }); removeSet(d, (x, y, z) => z === -5.5); d.root.traverse(o => { o.receiveShadow = false; }); d.camera({ at: [.05, 1.12, 0], w: 4.7, h: 2.5, pitch: 3 });
    d.build(k => { const c = { m: 'paper', c: '#8d92e0', c2: '#f4f2ff', seg: 24 }; [[0, .0, 0, 1.0, .3, .62], [-1.15, .02, .02, .72, .3, .55], [1.0, -.05, .02, .66, .27, .5], [-1.8, -.1, 0, .42, .22, .4], [1.65, -.13, 0, .4, .2, .36], [-.55, -.14, .4, .56, .26, .34], [.45, -.16, .4, .58, .26, .34], [-1.35, -.18, .34, .4, .2, .3], [1.2, -.2, .32, .38, .18, .28]].forEach(([x, y, z, a, b, e]) => k.ball([a, b, e], { ...c, p: [x, y, z] })); }, { p: [-.45, .1, .1], delay: .08, shadow: false });
    const Y = .36, B = bird(d, { p: [-1.62, Y - .28, .0], r: 34, s: .92, delay: .16 }), m = d.momo({ p: [-.42, Y, .28], r: 20, pose: 'sit', delay: .2 }); m.play('wave'); B.j.legs.visible = false; B.j.body.rotation.x = -.05;
    const R = [.46, .42, .26], g0 = d.glow([1.3, 1.2, -.9], 4.6, '#ffc95e', .55), g1 = d.glow([1.3, 1.2, -.7], 2.9, '#fff0b0', .5), S = d.actor({ body: { make: k => { puffStar(k, .8); k.both(s => k.ball([.085, .055, .03], { c: '#ff8457', p: [.3 * s, -.1, .285], r: [6, 14 * s, 0], seg: 12 })); k.ring(.135, .026, { c: '#7a3d1c', arc: 176, r: [4, 0, 182], p: [0, -.04, .315], seg: 18, tseg: 7 }); k.both(s => k.ball([.035, .022, .02], { c: '#7a3d1c', p: [.137 * s, -.035, .31], seg: 8 })); k.at({ p: [.0, .52, .0], r: [0, 0, 0], s: 1.1 }, () => nightcap(k)); } },
      eyes: { in: 'body', make: k => k.both(s => { k.ball([.062, .085, .035], { c: 'black', m: 'gloss', p: [.185 * s, .08, .3], seg: 14 }); k.ball(.024, { c: '#fff', m: 'glow', p: [.185 * s + .02, .115, .332], seg: 8 }); }) },
      shut: { in: 'body', make: k => k.both(s => k.ring(.065, .019, { c: '#5a2d18', arc: 180, p: [.185 * s, .06, .315], seg: 12, tseg: 6 })) } }, { p: [1.32, 1.18, .0], r: -16, delay: .2, shadow: false });
    d.sparkle([1.3, 1.15, -.7], 1.45, 12, '#fff3b0', { size: 1.1 }); const hh = d.hearts([.32, 1.25, .3], 4, { h: .8, r: .22 }); hh.scale.setScalar(.7);
    d.story(12, (k) => { const t = d.t, lean = d.kf([.6, 0, 1.3, 1, 3.4, 1, 4.2, 0, 7.4, 0, 8.2, 1, 10.6, 1, 11.4, 0], k), hop = abs(sin(t * 2)) * .03; S.g.rotation.z = sin(t * 1.5) * .06 + lean * .2; S.slot.position.set(1.32 - lean * .16, 1.16 + hop + sin(t * 1.1) * .03, 0); S.sleep(k > 1.0 && k < 3.2 || k > 8 && k < 10.4); const gl = 1 + .08 * sin(t * 2.2) + lean * .12; g0.scale.setScalar(gl); g1.scale.setScalar(gl);
      d.beat(k, .05, () => m.pose('sit')); d.beat(k, 2.2, () => m.play('wave')); d.beat(k, 4.8, () => m.play('yawn')); d.beat(k, 6.8, () => m.pose('sleep')); d.beat(k, 11.2, () => m.pose('sit')); m.g.rotation.y = (20 - 46 * d.kf([6.6, 0, 7.6, 1, 11, 1, 11.8, 0], k)) * D; if (k < 4.2) m.look(1.2, 1.5, .9); else m.look(null);
      const zz = k > 5.6 && k < 11; B.sleep(zz); B.j.head.rotation.set(zz ? .22 + sin(t * 1.5) * .03 : 0, k < 4.5 ? .3 : .1, sin(t * 1.2) * .04); const b = sin(t * 1.6); B.j.body.scale.set(1 + b * .01, 1 + b * .015, 1 + b * .01); });
  },
];

export default { snail: snailS, star: starS };
