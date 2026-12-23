/* 동화 디오라마: pig (커다란 돼지) · fox (상자 속 여우)  — 만드는 법은 ../diorama.js 맨 위 설명 */
import { THREE } from '../kit.js';
import { face } from '../critters.js';
import { P } from './_sets.js';

const { sin, cos, PI, abs, max, min, pow, floor } = Math, D = PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;

/* =========================================================
   0. 공용 부품
   ========================================================= */
/** 타원체 R 의 표면(az, el 방향)에 딱 붙는 볼록 스티커. map(u,v) → [x, y, 두께비] (x·y 는 반지름 1 기준) */
function sticker(k, R, az, el, map, o = {}) {
  const nu = o.nu || 22, nv = o.nv || 5, h = o.h || .012, a = az * D, e = el * D, pos = [], nor = [], idx = [];
  const n = [sin(a) * cos(e), sin(e), cos(a) * cos(e)], tx = [cos(a), 0, -sin(a)], ty = [-sin(a) * sin(e), cos(e), -cos(a) * sin(e)];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const [x, y, l = 1] = map(i / nu, j / nv), v = [0, 1, 2].map(q => n[q] + tx[q] * x + ty[q] * y), L = Math.hypot(...v), m = v.map((q, w) => q / L / R[w]), M = Math.hypot(...m);
    for (let q = 0; q < 3; q++) { pos.push(v[q] / L * R[q] + m[q] / M * h * l); nor.push(m[q] / M); }
  }
  const p = i => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const s = i * (nv + 1) + j, t = s + nv + 1; for (const f of [[s, t, s + 1], [s + 1, t, t + 1]]) { const A = p(f[0]), c = p(f[1]).sub(A).cross(p(f[2]).sub(A)); idx.push(...(c.x * nor[f[0] * 3] + c.y * nor[f[0] * 3 + 1] + c.z * nor[f[0] * 3 + 2] < 0 ? [f[0], f[2], f[1]] : f)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); k.geo(g, o);
}
/** 둥글둥글한 얼룩 */
const blot = (r, s = 0, w = 1) => (u, v) => { const a = u * 2 * PI, q = r * v * (1 + w * (.13 * sin(a * 3 + s) + .1 * sin(a * 5 + s * 2.3))); return [cos(a) * q, sin(a) * q, 1.2 * (1 - v ** 4) - .2]; };
/** 이가 다 보이는 활짝 웃는 입 */
function grin(k, R, el, w, dep) {
  const top = s => .34 * w * s * s, shape = (W, a, b, q = .5) => (u, v) => { const s = (u * 2 - 1) * W, e = pow(max(0, 1 - s * s), q); return [w * s, lerp(top(s) - dep * e * a, top(s) - dep * e * b, v), 1]; };
  sticker(k, R, 0, el, shape(1, -.06, 1.06), { c: '#8c2f45', h: .006, nu: 28, nv: 6 }); sticker(k, R, 0, el, shape(.62, .62, 1), { c: '#ff7d92', h: .011, nu: 16, nv: 3 }); sticker(k, R, 0, el, shape(.95, .02, .46), { c: '#e9e4e0', m: 'paper', h: .014, nu: 26, nv: 3 });
}
/** 가벼운 회전체: 부드럽게 이은 뒤 n 마디로만 */
const spun = (k, pts, n, o) => k.lathe(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(n).map(v => [max(0, v.x), v.y]), { ...o, sharp: true });
/** 가벼운 버섯 */
const shroom = (k, x, z, s, c, c2) => k.at({ p: [x, 0, z], s }, () => { spun(k, [[0, 0], [.09, 0], [.06, .08], [.055, .18], [0, .2]], 6, { c: 'cream', seg: 9 }); spun(k, [[0, .15], [.1, .15], [.17, .165], [.16, .22], [.1, .3], [0, .33]], 11, { c, c2, m: 'gloss', seg: 14 }); [[0, .325, .02, .03], [.09, .27, .08, .026], [-.1, .26, .07, .024], [.02, .24, .145, .022]].forEach(a => k.ball([a[3], a[3] * .6, a[3]], { c: 'white', m: 'gloss', p: a, seg: 6 })); });
/** 굵기가 변하는 관 (t0~t1 구간만 그릴 수도 있음) */
function worm(k, pts, rf, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), t0 = o.t0 || 0, t1 = o.t1 === undefined ? 1 : o.t1, ts = o.tseg || 18, rs = o.seg || 14, sub = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => c.getPoint(lerp(t0, t1, i / 11)))), g = new THREE.TubeGeometry(sub, ts, 1, rs), p = g.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i <= ts; i++) { sub.getPointAt(i / ts, q); const r = rf(lerp(t0, t1, i / ts)); for (let j = 0; j <= rs; j++) { const a = i * (rs + 1) + j; p.setXYZ(a, q.x + (p.getX(a) - q.x) * r, q.y + (p.getY(a) - q.y) * r, q.z + (p.getZ(a) - q.z) * r); } }
  g.computeVertexNormals(); k.geo(g, o);
}
/** 눈의 반짝임을 gloss 로 합쳐 드로우콜 하나로 */
const oneMat = (k, fn) => { const n = k.parts.length; fn(); for (let i = n; i < k.parts.length; i++) if (k.parts[i].m === 'glow') k.parts[i].m = 'gloss'; };
const WATER = { sharp: true, m: 'glow', c: '#3fb2ee', c2: '#d4f5ff', seg: 7 };
/** 땅에서 튀어 오르는 덩어리들. st.k 초에 맞춰 t0~t1 동안 차례로 튐 */
function fling(d, make, n, st, o) {
  const life = o.life || .75; return d.swarm(make, n, (q, i0) => {
    const w = (st.k - o.t0) / life - i0 / n, j = floor(w), u = w - j; if (w < 0 || o.t0 + (j + i0 / n) * life > o.t1) return q.scale.setScalar(.0001);
    const i = i0 + j * n, H = q => abs(sin(i * q + 1.7) * 437.58) % 1, a = (o.dir || 0) + (H(12.99) - .5) * (o.fan || 2 * PI), r = (.35 + .65 * H(7.23)) * (o.r || 1), h = (.4 + .6 * H(3.71)) * (o.h || 1), p = o.at(i);
    q.position.set(p[0] + cos(a) * r * u, p[1] * (1 - u) + 4 * h * u * (1 - u), p[2] + sin(a) * r * u * .6); q.rotation.set(o.up ? 0 : u * 7 + i, o.up ? 0 : i * 2, o.up ? -cos(a) * (.3 + u * 2) : u * 5); q.scale.setScalar((.6 + .7 * ((i * .43) % 1)) * min(1, u * 8, (1 - u) * 8));
  }, { shadow: false });
}

/* =========================================================
   1. 커다란 돼지 — 늘 같은 농장. 왼쪽 헛간, 오른쪽 풍차
   ========================================================= */
const PK = '#ff82a6', PK2 = '#ffb4c9', PD = '#f2628a', HOOF = '#b4566f', MUD = '#7a4a30', MUD2 = '#9a6442';
/** 돼지. 발 = 원점, 키 약 1.4 (모모보다 훨씬 뚱뚱). o.sit 앉음, o.wet 반짝이는 젖은 살결, o.mud 진흙, o.grin 활짝 */
const PIG = (o = {}) => {
  const m = o.wet ? 'gloss' : 'matte', R = [.44, .4, .38], C = [0, .14, .24], Z = o.sit ? 0 : .42, B = o.sit ? [.52, .54, .44] : [.5, .46, .62], BP = o.sit ? [0, .54, 0] : [0, .7, Z - .06];
  const leg = (h) => k => { spun(k, [[0, .1], [.12, .04], [.135, -.08], [.118, -h + .12], [.125, -h + .07], [0, -h + .06]].reverse(), 11, { c: PK, m, seg: 16 }); k.cyl(.125, .138, .1, { c: HOOF, p: [0, -h + .05, 0], seg: 16 }); k.box(.02, .1, .03, { c: '#7f3850', p: [0, -h + .05, .13], b: .006, seg: 1 }); };
  const drops = (k, r, list) => o.wet && list.forEach(([a, e, q]) => sticker(k, r, a, e, (u, v) => { const t = u * 2 * PI; return [cos(t) * q * v * .75, sin(t) * q * v * (sin(t) > 0 ? 1.7 : 1), 1 - v * v]; }, { c: '#d4f4ff', c2: '#ffffff', m: 'gloss', h: .022, nu: 10, nv: 3 }));
  const mudB = k => k.at({ p: BP }, () => (o.sit ? [[34, 6, .3, 1], [-48, -14, .34, 2], [80, 20, .3, 3], [-10, 30, .2, 5]] : [[62, 12, .42, 1], [100, 30, .3, 2], [-70, 18, .4, 3], [30, 52, .3, 4], [130, -4, .36, 5], [48, -24, .34, 7], [-120, 34, .3, 6]]).forEach(([a, e, r, s]) => sticker(k, B, a, e, blot(r, s, 1.3), { c: MUD, c2: MUD2, m: 'gloss', h: .03, nu: 32, nv: 3 })));
  const mudH = k => k.at({ p: C }, () => { [[34, 44, .3, 1], [-52, 26, .26, 3], [62, -8, .2, 5], [-24, -34, .16, 2]].forEach(([a, e, r, s]) => sticker(k, R, a, e, blot(r, s, 1.3), { c: MUD, c2: MUD2, m: 'gloss', h: .026, nu: 28, nv: 3 })); k.ball([.1, .05, .06], { c: MUD2, m: 'gloss', p: [.03, .05, .52], seg: 12 }); });
  return {
    body: { p: [0, 0, -Z], make: k => {
      k.ball(B, { c: PK, c2: '#ff9cba', m, p: BP, seg: 30 });
      if (o.sit) { k.at({ p: BP }, () => sticker(k, B, 0, -10, (u, v) => { const a = u * 2 * PI; return [cos(a) * v * .6, sin(a) * v * .72]; }, { c: PK2, m, h: .008, nu: 30, nv: 6 })); k.both(s => { k.ball([.2, .19, .3], { c: PK, m, p: [.34 * s, .19, .22], r: [0, 22 * s, 0], seg: 18 }); k.at({ p: [.42 * s, .15, .5], r: [78, 0, -18 * s] }, () => { k.cyl(.125, .138, .1, { c: HOOF, seg: 16 }); k.box(.02, .1, .03, { c: '#7f3850', p: [0, 0, -.13], b: .006, seg: 1 }); }); }); drops(k, B, []); }
      else k.both(s => k.at({ p: [.27 * s, .46, Z - .4] }, () => { k.ball([.2, .25, .24], { c: PK, m, p: [-.02 * s, .06, .02], seg: 16 }); leg(.46)(k); }));
      k.at({ p: BP }, () => drops(k, B, o.sit ? [[24, 20, .05], [-28, 8, .045], [46, -10, .05], [-52, 26, .05], [6, -26, .04], [66, 24, .045]] : [[60, 10, .05], [80, 34, .045], [40, 30, .04]])); if (o.mud === true) mudB(k);
    } },
    ...(o.mud === 'wash' ? { mb: { in: 'body', make: mudB, shadow: false } } : {}),
    tail: { in: 'body', p: o.sit ? [0, .3, -.42] : [0, .84, Z - .66], shadow: false, make: k => k.tube([[0, -.04, .06], [.03, .06, -.06], [.12, .1, -.1], [.12, .2, -.08], [.02, .2, -.08], [0, .12, -.14], [.08, .08, -.2], [.16, .14, -.2]], .038, { c: PD, r2: .022, m, seg: 8, tseg: 28 }) },
    fl: { in: 'body', p: o.sit ? [.33, .7, .26] : [.27, .46, Z + .32], r: o.sit ? [-34, 0, 14] : [0, 0, 0], shadow: !o.sit, make: leg(o.sit ? .42 : .46) },
    fr: { in: 'body', p: o.sit ? [-.33, .7, .26] : [-.27, .46, Z + .32], r: o.sit ? [-34, 0, -14] : [0, 0, 0], shadow: !o.sit, make: leg(o.sit ? .42 : .46) },
    head: { in: 'body', p: o.sit ? [0, .98, .06] : [0, .9, Z + .3], make: k => k.at({ p: C }, () => {
      k.ball(R, { c: PK, c2: '#ff9ebb', m, seg: 30 }); if (o.sit) k.ball([.34, .16, .26], { c: PK, m, p: [0, -.28, -.08], seg: 18 });
      spun(k, [[0, -.1], [.19, -.1], [.17, .04], [.185, .1], [.17, .125], [.13, .118], [0, .112]], 18, { c: PD, c2: '#ff9db4', m, p: [0, -.06, .4], r: [90, 0, 0], s: [1.12, 1, .92], seg: 26 }); k.both(s => k.ball([.034, .054, .014], { c: '#a83e5a', p: [.066 * s, -.055, .513], seg: 12 }));
      k.both(s => { k.ball([.075, .045, .02], { c: '#ff6f8f', p: [.33 * s, -.09, .235], r: [10, 50 * s, 0], seg: 12 });
        k.at({ p: [.25 * s, .3, .03], r: [30, -14 * s, -30 * s] }, () => { spun(k, [[0, -.05], [.15, 0], [.16, .08], [.1, .22], [.03, .33], [0, .34]], 12, { c: PK, c2: '#ffa9c0', m, s: [1, 1, .4], seg: 20 }); spun(k, [[0, -.02], [.1, .02], [.105, .08], [.06, .19], [0, .26]], 8, { c: PD, s: [1, 1, .3], p: [0, 0, .042], seg: 16 }); }); });
      if (o.grin) grin(k, R, -34, .8, .5); else k.ring(.09, .016, { c: '#a83e5a', arc: 170, r: [22, 0, 185], p: [0, -.2, .335], seg: 14, tseg: 6 });
      drops(k, R, [[20, 44, .05], [-38, 40, .055], [58, 20, .05], [-62, 2, .05], [44, -30, .045]]);
    }) },
    ...(o.mud ? { mh: { in: 'head', make: mudH, shadow: false } } : {}),
    eyes: { in: 'head', make: k => k.at({ p: C }, () => oneMat(k, () => face(k, { R, nose: null, mouth: 'none', blush: null, el: 13, gap: 29, scale: 1.32 }))) },
    shut: { in: 'head', make: k => k.at({ p: C }, () => face(k, { R, eyes: 'happy', nose: null, mouth: 'none', blush: null, el: 13, gap: 29, scale: 1.45 })) },
  };
};
const farm = (d, o = {}) => d.stage({ kind: 'farm', ...o });
/** 마당의 빨간 물펌프. 물 나오는 곳 = [.82, 2.02, 0] */
const PUMP = {
  body: { make: k => { const c = '#d9483c', c2 = '#f0705c'; k.cyl(.36, .4, .12, { c: '#a9a6ac', c2: '#cfccca', m: 'gloss', p: [0, .06, 0], seg: 24 }); k.lathe([[0, .12], [.22, .12], [.2, .18], [.13, .22], [.12, .9], [.17, .94], [.17, 1.0], [.13, 1.04], [.125, 1.5], [.19, 1.55], [.19, 1.66], [.12, 1.74], [0, 1.78]], { c, c2, m: 'gloss', seg: 20, sharp: true });
    k.tube([[0, 1.4, 0], [.2, 1.6, 0], [.34, 2.02, 0], [.6, 2.24, 0], [.8, 2.14, 0], [.82, 2.02, 0]], .062, { c: c2, m: 'gloss', seg: 12, tseg: 24 }); k.ring(.068, .022, { c: '#ffd25e', p: [.82, 2.02, 0], r: [90, 0, 0], seg: 18, tseg: 6 }); k.ring(.135, .022, { c: '#ffd25e', p: [0, 1.3, 0], r: [90, 0, 0], seg: 20, tseg: 6 }); k.box(.1, .26, .1, { c, m: 'gloss', p: [-.02, 1.84, 0], b: .03 }); } },
  arm: { in: 'body', p: [-.02, 1.92, 0], shadow: false, make: k => { k.tube([[.1, .02, 0], [-.2, .06, 0], [-.5, -.06, 0], [-.7, -.36, 0]], .036, { c: '#7d2f34', seg: 8, tseg: 14 }); k.cap(.055, .3, { c: '#b9794a', p: [-.75, -.46, 0], r: [0, 0, -30], seg: 10 }); } },
};
/** 나무 목욕통. 반지름 r, 높이 h */
function washtub(k, r = .92, h = .5) { const n = 22; k.spin(n, i => k.box(2 * r * sin(PI / n) * 1.03, h, .07, { c: ['#b9794a', '#c98a55', '#ad6d40'][i % 3], c2: '#dba06c', p: [0, h / 2, r], r: [6, 0, 0], b: .018, seg: 1 })); [[.12, -.0], [h - .1, .03]].forEach(([y, e]) => k.ring(r + .035 + e, .022, { c: '#b9c0ca', p: [0, y, 0], r: [90, 0, 0], seg: 40, tseg: 6 })); }
const tubWater = (k, p, r = .92, h = .5) => k.cyl(r - .02, r - .04, .02, { c: '#6fd3ee', c2: '#a8ecfa', m: 'gloss', p: [p[0], h - .12, p[2]], seg: 32 });
/** 비누 거품 (통 가장자리) */
const suds = (k, r, y, list) => list.forEach(([a, q, e], i) => k.ball([q, q * .85, q], { m: 'paper', c: i % 3 ? '#bfe6fa' : '#d6dcff', c2: '#ffffff', p: [sin(a * D) * r * (e || 1), y, cos(a * D) * r * (e || 1)], seg: 12 }));
/** 둥실둥실 비눗방울 */
const bubbles = (d, n, o = {}) => d.swarm(k => { k.ball(.1, { c: '#9fdcff', c2: '#ffd3f0', m: 'glass', seg: 16 }); k.ring(.097, .006, { c: '#ffffff', m: 'glass', tseg: 5, seg: 22 }); k.ball([.024, .034, .012], { c: '#ffffff', m: 'glass', p: [-.038, .045, .08], r: [0, 0, 30], seg: 7 }); }, n, (q, i, t) => { const u = (t * (.12 + (i % 3) * .02) + i * .618) % 1; q.position.set(((i * .7548) % 1 - .5) * (o.w || 3) + sin(t * .9 + i * 2) * .12, (o.y || .5) + u * (o.h || 1.9), -.5 + ((i * .37) % 1) * 1.3); q.scale.setScalar(max(.001, min(1, u * 6) * (u > .96 ? 0 : 1) * (.5 + ((i * .43) % 1) * .9))); }, { shadow: false });
/** 커다란 우산 (손잡이 끝 = 원점) */
function umbrella(k, c = ['#ffd23f', '#fff6e2'], H = 1.86) {
  k.cyl(.022, .022, H, { c: '#a9693d', p: [0, H / 2, 0], seg: 8 }); k.ball(.045, { c: '#e8604c', p: [0, H + .4, 0], seg: 10 }); k.cyl(.018, .022, .4, { c: '#a9693d', p: [0, H + .2, 0], seg: 8 });
  for (let i = 0; i < 8; i++) { const g = new THREE.SphereGeometry(1, 5, 7, i * PI / 4, PI / 4, 0, PI * .43), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const v = floor(j / 6) / 7, u = (j % 6) / 5, s = sin(u * PI); p.setXYZ(j, p.getX(j) * .98 * (1 - .05 * s * v), p.getY(j) * .62 + s * .07 * v * v, p.getZ(j) * .98 * (1 - .05 * s * v)); } const b = g.clone(); b.index.array.reverse(); b.scale(.985, .97, .985); g.computeVertexNormals(); b.computeVertexNormals(); k.geo(g, { c: c[i % 2], p: [0, H - .26, 0] }); k.geo(b, { c: i % 2 ? '#e9d6b4' : '#e0a92c', p: [0, H - .26, 0] }); }
}

const pig = [
  /* 1. A big pig digs. — 코와 앞발로 흙을 파헤침. 모모는 옆에서 구경 */
  (d) => {
    farm(d, { hay: true }); d.camera({ at: [.1, .88, 0], w: 4.5, h: 2.46, pitch: 9 }); const st = { k: 0 };
    d.build(k => { // 구덩이와 둘레의 흙
      k.lathe([[0, -.02], [.34, .005], [.4, .05], [.52, .11], [.68, .06], [.82, .0]], { c: '#6d4128', c2: '#b57b4e', s: [1.1, 1, .72], seg: 36 }); k.cyl(.4, .3, .012, { c: '#4c2b1e', p: [0, .02, 0], s: [1.1, 1, .72], seg: 32 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .56 + ((i * .37) % 1) * .3; k.ball([.05 + (i % 4) * .016, .045, .05], { c: '#7d4c30', c2: '#b98156', p: [cos(a) * r * 1.1, .07 - (r - .56) * .16, sin(a) * r * .74], r: [i * 20, i * 40, 0], seg: 7 }); } }, { p: [.62, 0, .54], delay: .1 });
    d.build(k => { k.lathe([[0, .46], [.13, .4], [.34, .16], [.52, .03], [.6, 0]].reverse(), { c: '#7d4c30', c2: '#bd8558', s: [1, 1, .8], seg: 26 }); for (let i = 0; i < 20; i++) { const a = i * 2.4, h = (i * .618) % 1; k.ball(.05 + (i % 3) * .018, { c: '#74452c', c2: '#b98156', p: [cos(a) * (.5 - h * .42), h * .38 + .03, sin(a) * (.4 - h * .33)], seg: 7 }); } }, { p: [-1.72, 0, .3], delay: .12 });
    const G = d.actor(PIG(), { p: [-.52, 0, .02], r: 47, s: 1.2, delay: .16 }), m = d.momo({ p: [1.8, 0, -.36], r: -46, pose: 'sit', look: [.5, .3, .5], delay: .22 });
    fling(d, k => k.ball([.095, .075, .08], { c: '#6d4128', c2: '#b07448', seg: 7 }), 30, st, { at: i => [.7 + (i % 3 - 1) * .16, .12, .54], t0: .15, t1: 3.9, r: .95, h: 1.15, life: .85 }); // 위로 흩어지는 흙
    fling(d, k => k.ball([.075, .06, .07], { c: '#6d4128', c2: '#a86e46', seg: 7 }), 9, st, { at: () => [-.65, .1, .55], t0: .3, t1: 3.9, fan: .5, dir: PI, r: 1.25, h: .7, life: .7 }); // 뒤쪽 흙더미로
    d.story(6.4, (k) => {
      st.k = k; const g = d.seg(k, .05, .35) * (1 - d.seg(k, 4.0, 4.4)), up = d.seg(k, 4.3, 4.7) * (1 - d.seg(k, 6.0, 6.4)), J = G.j;
      J.body.rotation.x = .02 + g * (.17 + .02 * sin(k * 13)) - up * .05; J.head.rotation.x = .12 + g * (.52 + .2 * sin(k * 13)) - up * .2; J.head.rotation.z = up * sin(k * 7) * .1; J.head.rotation.y = g * sin(k * 6.5) * .14 + up * .2;
      J.fl.position.y = J.fr.position.y = .46 + sin(max(0, J.body.rotation.x)) * .74; J.fl.rotation.x = g * (-.5 + .75 * sin(k * 13)); J.fr.rotation.x = g * (-.5 - .75 * sin(k * 13)); J.body.rotation.z = g * .035 * sin(k * 13); J.tail.rotation.z = sin(k * 11) * .4; G.g.position.y = up * abs(sin((k - 4.4) * 8)) * .06; G.sleep(up > .5);
      d.beat(k, 1.4, () => m.play('surprise')); d.beat(k, 4.4, () => m.play('wave')); if (up > .3) m.look(-.1, 1.5, 1); else m.look(.55, .35 + .12 * sin(k * 5), .6);
    });
  },

  /* 2. The pig digs in the mud. — 진흙탕 한가운데서 첨벙첨벙 파기 */
  (d) => {
    farm(d, { hay: true, mud: [-.1, .3, 1.75, .74] }); d.camera({ at: [.05, .82, 0], w: 4.5, h: 2.35, pitch: 11 }); const st = { k: 0 };
    const G = d.actor(PIG({ mud: true }), { p: [-.46, -.1, .1], r: 46, s: 1.2, delay: .16 }), m = d.momo({ p: [1.92, 0, -.5], r: -46, pose: 'stand', look: [.3, .5, .5], delay: .22 });
    const drop = k => k.ball([.08, .1, .08], { c: '#7a4629', c2: '#b0724a', m: 'gloss', seg: 7 });
    fling(d, drop, 38, st, { up: 1, at: i => [.52 + (i % 3) * .1, .05, .56], t0: .1, t1: 4.4, r: .85, h: 1.15, life: .85 }); fling(d, drop, 11, st, { up: 1, at: () => [-.6, .05, .62], t0: .3, t1: 4.4, fan: .9, dir: PI, r: 1.1, h: .75, life: .75 });
    d.swarm(k => k.ring(.3, .03, { c: '#a8704b', m: 'gloss', r: [90, 0, 0], seg: 26, tseg: 5 }), 6, (q, i, t) => { const v = t * .9 + i / 6, u = v % 1, c = [[.52, .52], [-.62, .5], [-.1, .66]][i % 3]; q.position.set(c[0], .042, c[1]); q.scale.set(.3 + u * 1.3, max(.001, 1 - u), (.3 + u * 1.3) * .55); }, { shadow: false }); // 진흙 물결
    d.swarm(k => k.ball(.08, { c: '#8a5638', c2: '#b98158', m: 'gloss', seg: 12 }), 7, (q, i, t) => { const v = t * .5 + i * .37, u = v % 1, j = floor(v); q.position.set(-1.4 + ((i * .618 + j * .31) % 1) * 2.7, .02, .62 + ((i * .37) % 1) * .22); q.scale.setScalar(u > .93 ? .0001 : .35 + u * .8); }, { shadow: false }); // 뽀글 방울
    d.build(k => { [[1.0, -.1, .1], [-1.7, .72, .12], [1.42, .74, .13], [.7, .92, .09], [-.9, -.32, .1]].forEach(([x, z, r], i) => k.ball([r * 1.4, .03, r], { c: MUD, c2: MUD2, m: 'gloss', p: [x, .01, z], r: [0, i * 40, 0], seg: 12 })); }, { delay: .2, shadow: false });
    d.story(6.6, (k) => {
      st.k = k; const g = d.seg(k, .05, .3) * (1 - d.seg(k, 4.4, 4.8)), up = d.seg(k, 4.7, 5.0) * (1 - d.seg(k, 6.2, 6.6)), J = G.j;
      J.body.rotation.x = .02 + g * (.15 + .025 * sin(k * 12)); J.head.rotation.x = .1 + g * (.42 + .22 * sin(k * 12)) - up * .3; J.head.rotation.z = up * sin(k * 16) * .22; J.head.rotation.y = g * sin(k * 6) * .16 + up * .15; // 끝에 머리를 푸르르
      J.fl.position.y = J.fr.position.y = .46 + sin(max(0, J.body.rotation.x)) * .74; J.fl.rotation.x = g * (-.55 + .85 * sin(k * 12)); J.fr.rotation.x = g * (-.55 - .85 * sin(k * 12)); J.body.rotation.z = g * .04 * sin(k * 12) + up * .05 * sin(k * 16); J.tail.rotation.z = sin(k * 12) * .5; G.sleep(k > 1.6 && k < 3.6 || up > .5);
      d.beat(k, .7, () => m.play('surprise')); d.beat(k, 4.8, () => m.play('wave')); m.look(.1, .6 + .1 * sin(k * 4), .7);
    });
  },

  /* 3. The pig is wet and pink. — 펌프 물을 맞고 진흙이 싹 씻겨 반짝반짝 분홍 돼지 */
  (d) => {
    farm(d, { hay: false }); d.camera({ at: [.02, 1.12, 0], w: 4.5, h: 2.76, pitch: 8 });
    d.build(k => { tubWater(k, [.12, 0, .1]); k.ball([1.5, .012, .62], { c: '#7cc9dc', c2: '#a9e4ee', m: 'gloss', p: [0, .004, .2], seg: 34 }); k.ball([.5, .01, .2], { c: '#8ed4e4', m: 'gloss', p: [1.25, .003, .62], seg: 20 }); for (let i = 0; i < 9; i++) k.ball([.07, .012, .085], { c: '#8a573a', p: [3.1 - i * .24, .006, .72 + (i % 2 ? .12 : -.08) - i * .012], r: [0, -80, 0], seg: 9 }); }, { delay: .08, shadow: false });
    d.build(k => washtub(k), { p: [.12, 0, .1], delay: .12 }); const G = d.actor(PIG({ sit: true, wet: true, mud: 'wash' }), { p: [.12, .12, .02], r: 4, s: 1.08, delay: .2 }), W = d.actor(PUMP, { p: [-1.06, 0, -.22], r: -13, s: 1.09, delay: .16 });
    d.build(k => { suds(k, .86, .47, [[-72, .13], [-52, .17], [-30, .14], [-8, .12], [12, .15], [34, .18], [56, .14], [76, .12], [44, .1, 1.1], [-42, .1, 1.1]]); }, { p: [.12, 0, .1], delay: .26, shadow: false });
    const hat = d.build(k => { [[0, .0, .15], [-.14, -.03, .11], [.14, -.04, .12], [.02, .13, .1], [.03, .24, .06]].forEach(([x, y, r]) => k.ball(r, { m: 'paper', c: '#c2e6fa', c2: '#ffffff', p: [x, y, .02], seg: 13 })); }, { pop: 'none', shadow: false }); G.j.head.add(hat.slot); hat.slot.position.set(-.02, .54, .1);
    const m = d.momo({ p: [1.75, 0, -.16], r: -30, pose: 'sit', look: [0, 1.2, .6], delay: .24 });
    // 물줄기: 펌프 → 머리 위
    const A = [-.19, 2.17, -.02], top = [.08, 1.8, .4], S = { on: 0 }, jet = d.build(k => { const c = { m: 'glow', c: '#46b6ef', c2: '#c2efff' }; worm(k, [[0, .04, 0], [.05, -.04, .1], [.14, -.12, .24], [.22, -.24, .35], [.27, -.38, .42]], t => .062 + .05 * t + .012 * sin(t * 26), { ...c, seg: 12, tseg: 26 }); k.ball([.25, .08, .16], { ...c, p: [.27, -.37, .42], r: [20, 0, 0], seg: 16 }); [[-.36, .3, .5], [-.17, .5, .6], [.1, .56, .62], [.3, .42, .56], [.46, .22, .42]].forEach(([x, y, z], i) => worm(k, [[.27 + x * .4, -.36, .48], [.27 + x * .85, -.42, z - .02], [.27 + x, -.38 - y, z + .06]], t => .06 * (1 - t * .8), { ...c, seg: 8, tseg: 8 })); }, { p: A, pop: 'none', shadow: false });
    d.swarm(k => k.lathe([[0, -.055], [.04, -.04], [.052, -.005], [.03, .045], [0, .09]], WATER), 34, (q, i, t) => { const u = (t * 1.25 + i * .618) % 1, a = abs(sin(i * 12.99 + 1) * 437.58) % 1 * 2 * PI, r = .4 + .7 * ((i * .377) % 1); q.position.set(top[0] + cos(a) * r * u, top[1] + .7 * u * (.35 + .5 * ((i * .57) % 1)) - 1.9 * u * u, top[2] + sin(a) * r * u * .7 + .1); q.rotation.z = -cos(a) * (.6 + u); q.scale.setScalar(max(.0001, S.on * min(1, u * 7) * (1.15 - u * .4))); }, { shadow: false });
    bubbles(d, 13, { w: 3.6, y: .5 }); const sp = { on: 0 }; d.sparkle([.12, 1.2, .75], .8, 9, '#ffffff', { k: () => sp.on });
    d.story(8, (k) => {
      S.on = d.seg(k, .15, .4) * (1 - d.seg(k, 4.4, 4.7)); jet.visible = S.on > .02; jet.scale.set(S.on, S.on * (1 + .06 * sin(k * 31)), S.on); const J = G.j, dirty = 1 - d.seg(k, .5, 1.6) + d.seg(k, 7.75, 8), q = lerp(.9, 1, dirty); J.mb.scale.setScalar(q); J.mh.scale.setScalar(q); J.mb.visible = J.mh.visible = dirty > .02; J.mb.position.y = (1 - q) * .54; J.mh.position.set(0, (1 - q) * .14, (1 - q) * .24);
      W.j.arm.rotation.z = -.15 + S.on * (.32 * sin(k * 8)); const sh = d.seg(k, 4.8, 4.95) * (1 - d.seg(k, 5.5, 5.7)); // 푸르르 몸 털기
      J.head.rotation.z = sh * sin(k * 34) * .2 + (1 - sh) * sin(k * 2) * .05; J.body.rotation.y = sh * sin(k * 34 + 1) * .1; J.head.rotation.x = -S.on * .1; J.fl.rotation.x = J.fl.rest.r.x - S.on * (.35 + .25 * sin(k * 10)); J.fr.rotation.x = J.fr.rest.r.x - S.on * (.35 - .25 * sin(k * 10)); G.g.position.y = .02 * abs(sin(k * 5)); G.sleep(k > .3 && k < 4.6 || sh > .2);
      sp.on = d.seg(k, 5.6, 5.9) * (1 - d.seg(k, 7.4, 7.8)); d.beat(k, 5.7, () => m.play('wave')); m.look(.1, 1.3, .7);
    });
  },

  /* 4. Momo sits on a rock. Momo is not wet. — 높은 바위 위, 우산 아래 보송보송한 모모 */
  (d) => {
    farm(d, { hay: false }); d.camera({ at: [-.05, 1.17, 0], w: 4.7, h: 2.8, pitch: 6 }); const st = { k: 0 };
    d.word('rock', { p: [.82, -.03, .1], s: 1.75, r: -8, delay: .12 }); const Y = .8, m = d.momo({ p: [.8, Y, .08], r: -8, pose: 'sit', delay: .24 });
    const U = d.build(k => umbrella(k), { p: [1.4, .3, -.34], r: [0, 0, 17], delay: .28 });
    d.build(k => { tubWater(k, [0, 0, 0], .84, .46); k.ball([1.15, .012, .6], { c: '#7cc9dc', c2: '#a9e4ee', m: 'gloss', p: [0, .004, .2], seg: 32 }); }, { p: [-1.32, 0, .1], delay: .08, shadow: false });
    d.build(k => { washtub(k, .84, .46); suds(k, .78, .44, [[-70, .12], [-48, .15], [-24, .12], [0, .11], [24, .14], [48, .16], [70, .12]]); }, { p: [-1.32, 0, .1], delay: .14 }); const G = d.actor(PIG({ sit: true, wet: true }), { p: [-1.32, .1, .02], r: 18, s: 1.0, delay: .2 });
    const dr = k => k.lathe([[0, -.055], [.04, -.04], [.052, -.005], [.03, .045], [0, .09]], WATER);
    fling(d, dr, 34, st, { up: 1, at: i => [-1.3 + sin(i) * .5, .6 + (i % 4) * .25, .35], t0: .2, t1: 4.4, fan: 2 * PI, r: 1.15, h: .75, life: .85 });
    // 모모 쪽으로 날아온 물방울은 우산에 맞고 또르르
    d.swarm(dr, 18, (q, i) => { const e = .5 + i * .2, u = (st.k - e) / .75, v = u - 1, z = .1 + ((i * .618) % 1 - .5) * .7, hx = .22 + ((i * .37) % 1) * .4, hy = 2.0 + (hx - .22) * .55; if (u <= 0 || v >= .9) return q.scale.setScalar(.0001); if (v < 0) { q.position.set(lerp(-1.1, hx, u), lerp(1.2, hy, u) + 1.1 * u * (1 - u), lerp(.3, z, u)); q.rotation.z = -1.2 + u * 1.6; } else { q.position.set(hx - v * .75, hy + .5 * v - 1.9 * v * v, z + v * .2); q.rotation.z = -.5 + v * 1.2; } q.scale.setScalar(min(1, u * 8) * (v > .6 ? max(.001, 1 - (v - .6) * 3.3) : 1) * 1.15); }, { shadow: false });
    d.sparkle([.8, 1.4, -.35], .85, 8, '#fff3a8', { speed: .4 });
    d.story(6.6, (k) => {
      st.k = k; const g = d.seg(k, .15, .4) * (1 - d.seg(k, 4.0, 4.4)), J = G.j; J.fl.rotation.x = J.fl.rest.r.x - g * (.5 + .7 * sin(k * 13)); J.fr.rotation.x = J.fr.rest.r.x - g * (.5 - .7 * sin(k * 13)); J.head.rotation.z = g * sin(k * 26) * .13; J.head.rotation.x = -.06 + sin(k * 3) * .03; J.head.rotation.y = (1 - g) * .4; G.g.position.y = g * abs(sin(k * 13)) * .05; G.sleep(g > .5);
      U.rotation.z = 17 * D + g * .02 * sin(k * 21); d.beat(k, 4.3, () => m.play('wave')); if (k < 1.6) m.look(-1.2, 1.4, .9); else m.look(null);
    });
  },

  /* 5. The pig and Momo grin. — 노을 앞에서 나란히 이를 드러내고 씨익 */
  (d) => {
    farm(d, { time: 'sunset', noSun: true, hay: true }); d.sky.sun(.545, .8, .15, '#ffe08a'); d.camera({ at: [.02, .92, 0], w: 3.7, h: 2.08, pitch: 4 });
    const G = d.actor(PIG({ sit: true, grin: true }), { p: [-.62, 0, .1], r: 9, s: 1.06, delay: .16 }), m = d.momo({ p: [.72, 0, .3], r: -13, pose: 'sit', delay: .22 });
    d.petals(9, '#ffd98a', { c2: '#ffb27a', speed: .2 }); d.motes(14, '#ffe6a0');
    const ting = d.swarm(k => k.star(.12, .015, { n: 4, inner: .22, c: '#ffffff', m: 'glow', b: 0 }), 2, (q, i, t) => { const u = ((t * .5 + i * .5) % 1) * 2.2; q.position.set(i ? .7 : -.4, i ? .76 : .97, i ? .96 : .96); q.rotation.z = u * 1.6; q.scale.setScalar(max(.001, u < 1 ? sin(u * PI) : 0)); }, { shadow: false });
    d.story(6, (k) => { const J = G.j, b = sin(d.t * 2.2), gig = d.seg(k, 2.6, 2.8) * (1 - d.seg(k, 4.6, 5)); J.body.scale.set(1 + b * .008, 1 + b * .012, 1 + b * .008); J.head.rotation.z = -.07 + gig * sin(k * 15) * .05; J.head.rotation.y = d.kf([.4, 0, 1, .3, 2.2, .3, 2.7, 0], k); G.g.position.y = gig * abs(sin(k * 8)) * .04; G.sleep(gig > .4); J.tail.rotation.z = sin(k * 9) * .4; m.mouth(1); d.beat(k, .25, () => m.play('wave')); d.beat(k, 3.1, () => m.play('wave')); if (k > 1 && k < 2.4) m.look(-.6, 1.1, 1.4); else m.look(null); });
  },
];

/* =========================================================
   2. 상자 속 여우 — 늘 같은 숲속 빈터, 통나무 하나와 종이 상자 하나
   ========================================================= */
const OR = '#f07a28', OR2 = '#ff9d48', CR = '#fff4e2', SK = '#54343a';
/** 가만히 있는 관절을 몸에 합침 (드로우콜 절약). f = { al: [도, 도, 도] } */
const fix = (f, parts) => { if (f) { const B = parts.body.make, L = Object.entries(f).map(([n, r]) => { const a = parts[n]; delete parts[n]; return [a, r]; }); parts.body.make = k => { B(k); L.forEach(([a, r]) => k.at({ p: a.p, r }, () => a.make(k))); }; } return parts; };
/** 여우 (두 발로 섬). 발 = 원점, 키 약 1.65 (귀 끝). o.band 머리띠 */
const FOX = (o = {}) => { const R = [.38, .325, .325], C = [0, .27, .05]; return fix(o.fix, {
  body: { p: [0, .27, 0], make: k => { spun(k, [[0, -.1], [.17, -.08], [.25, .06], [.245, .22], [.18, .42], [.13, .52], [0, .56]], 16, { c: OR, c2: OR2, s: [1, 1, .88], seg: 26 }); sticker(k, [.25, .3, .22], 0, -8, (u, v) => { const a = u * 2 * PI; return [cos(a) * v * .62, sin(a) * v * .8]; }, { c: CR, h: .012, p: [0, .16, .012], nu: 26, nv: 6 }); [[0, .4, .13, .11], [-.09, .43, .1, .085], [.09, .43, .1, .085], [0, .3, .175, .07]].forEach(([x, y, z, r]) => k.ball([r, r * 1.1, r * .7], { c: CR, p: [x, y, z], seg: 12 })); } },
  tail: { in: 'body', p: [0, .02, -.17], make: k => { const pts = [[0, 0, .04], [.03, -.02, -.16], [.08, .1, -.38], [.1, .36, -.5], [.06, .62, -.46], [0, .82, -.34]], rf = t => .05 + .155 * sin(PI * min(1, .06 + t * .86)) ** .9 * (t > .93 ? sin((1 - t) / .07 * PI / 2) ** .6 : 1) - (t > .93 ? .05 * (t - .93) / .07 : 0); worm(k, pts, rf, { c: '#e06a1e', c2: OR2, t1: .74, seg: 18 }); worm(k, pts, t => rf(t) + .004, { c: CR, t0: .72, seg: 18, tseg: 14 }); } },
  ll: { in: 'body', p: [.13, .02, 0], shadow: false, make: foxLeg }, lr: { in: 'body', p: [-.13, .02, 0], shadow: false, make: foxLeg },
  al: { in: 'body', p: [.19, .4, .03], r: [0, 0, 24], shadow: false, make: foxArm }, ar: { in: 'body', p: [-.19, .4, .03], r: [0, 0, -24], shadow: false, make: foxArm },
  head: { in: 'body', p: [0, .52, .01], make: k => k.at({ p: C }, () => {
    k.ball(R, { c: OR, c2: OR2, seg: 30 }); k.both(s => { sticker(k, R, 44 * s, -26, blot(.44, s, .3), { c: CR, h: .014, nu: 24, nv: 6 }); [[.3, -.13, .13, .12, 36], [.335, -.05, .06, .1, 16]].forEach(([x, y, z, r, a]) => k.cone(r * .8, r * 2.1, { c: CR, p: [(x + .04) * s, y, z], r: [0, 0, -(108 + a * .3) * s], s: [1, 1, .6], seg: 12 }));
      k.at({ p: [.235 * s, .25, -.02], r: [-6, -10 * s, -17 * s] }, () => { k.cone(.15, .38, { c: OR, c2: '#d9601c', p: [0, .12, 0], s: [1, 1, .5], seg: 18 }); k.cone(.1, .27, { c: SK, p: [0, .1, .04], s: [1, 1, .42], seg: 14 }); k.cone(.06, .17, { c: '#ffb48a', p: [0, .055, .062], s: [1, 1, .36], seg: 12 }); k.ball([.03, .045, .024], { c: SK, p: [0, .29, .0], seg: 8 }); });
      k.ball([.05, .032, .016], { c: '#ff8a6a', p: [.268 * s, -.075, .222], r: [6, 48 * s, 0], seg: 10 }); });
    spun(k, [[0, -.1], [.155, -.1], [.135, .05], [.075, .17], [0, .2]], 10, { c: CR, p: [0, -.115, .27], r: [94, 0, 0], s: [1.05, 1, .74], seg: 20 }); k.ball([.075, .05, .15], { c: OR2, p: [0, -.052, .32], r: [14, 0, 0], seg: 14 }); k.ball([.044, .034, .034], { c: '#3a2630', p: [0, -.088, .466], seg: 12 });
    if (o.open) { k.ball([.06, .05, .03], { c: '#8c2f45', p: [0, -.205, .335], r: [30, 0, 0], seg: 14 }); k.ball([.036, .022, .02], { c: '#ff7d92', p: [0, -.226, .352], seg: 10 }); } else k.both(s => k.ring(.036, .0095, { c: SK, arc: 180, r: [20, 0, 180], p: [.036 * s, -.158, .4], seg: 10, tseg: 5 }));
    if (o.band) { k.lathe([[.0, -.028], [.012, -.03], [.02, 0], [.012, .03], [0, .028]].map(([r, y]) => [r + .372, y]), { c: o.band, c2: o.band, s: [1, 1, .87], p: [0, .125, .0], r: [-9, 0, 0], seg: 30 }); }
  }) },
  eyes: { in: 'head', make: k => k.at({ p: C }, () => oneMat(k, () => face(k, { R, nose: null, mouth: 'none', blush: null, gap: 28, el: 6, scale: 1.42 }))) },
  shut: { in: 'head', make: k => k.at({ p: C }, () => face(k, { R, eyes: o.nap ? 'sleep' : 'happy', nose: null, mouth: 'none', blush: null, gap: 28, el: 6, scale: 1.45 })) },
}); };
function foxLeg(k) { spun(k, [[0, .1], [.1, .06], [.11, -.04], [.075, -.14], [.0, -.15]].reverse(), 7, { c: OR, seg: 14 }); spun(k, [[0, -.08], [.082, -.09], [.075, -.2], [0, -.24]].reverse(), 7, { c: SK, seg: 14 }); k.ball([.092, .058, .14], { c: SK, p: [0, -.235, .05], seg: 14 }); }
function foxArm(k) { spun(k, [[0, .05], [.065, .02], [.068, -.1], [.06, -.17], [0, -.18]].reverse(), 7, { c: OR, seg: 12 }); spun(k, [[0, -.12], [.066, -.13], [.072, -.25], [.05, -.31], [0, -.32]].reverse(), 7, { c: SK, seg: 12 }); }
/** 개구리. 발 = 원점, 키 약 .95. o.sit 웅크림, o.band 머리띠 */
const FROG = (o = {}) => { const g = '#4cb83c', g2 = '#86dc50', b = '#eef6b4', R = [.34, .22, .28], C = [0, .1, .04], eye = [.2, .175, .05], y = o.sit ? .02 : .2;
  const foot = (k, p, r) => k.at({ p, r: [0, r, 0] }, () => { k.ball([.075, .032, .11], { c: g, p: [0, 0, .03], seg: 10 }); [-28, 0, 28].forEach(a => k.ball([.034, .028, .05], { c: g2, p: [sin(a * D) * .13, 0, .06 + cos(a * D) * .085], seg: 8 })); });
  const leg = k => { k.cap(.062, .24, { c: g, p: [0, -.07, 0], seg: 10 }); foot(k, [0, -.17, .02], 0); }, arm = k => { k.cap(.046, .24, { c: g2, c2: g, p: [0, -.09, 0], seg: 10 }); k.ball([.058, .05, .05], { c: g2, p: [0, -.2, .01], seg: 10 }); };
  return fix(o.fix, {
    body: { p: [0, y, 0], make: k => { k.ball([.23, .25, .21], { c: g, c2: g2, p: [0, .2, 0], seg: 22 }); sticker(k, [.23, .25, .21], 0, -4, (u, v) => { const a = u * 2 * PI; return [cos(a) * v * .72, sin(a) * v * .9]; }, { c: b, h: .012, p: [0, .2, 0], nu: 26, nv: 6 }); if (o.sit) k.both(s => { k.ball([.115, .14, .19], { c: g, c2: g2, p: [.225 * s, .13, .0], r: [0, 26 * s, 0], seg: 14 }); foot(k, [.3 * s, .012, .13], 24 * s); }); } },
    ...(o.sit ? {} : { ll: { in: 'body', p: [.11, .03, 0], shadow: false, make: leg }, lr: { in: 'body', p: [-.11, .03, 0], shadow: false, make: leg } }),
    al: { in: 'body', p: [.17, .28, .08], r: o.sit ? [-14, 0, 6] : [0, 0, 26], shadow: false, make: arm }, ar: { in: 'body', p: [-.17, .28, .08], r: o.sit ? [-14, 0, -6] : [0, 0, -26], shadow: false, make: arm },
    ...(o.sit ? { sac: { in: 'body', p: [0, .36, .17], shadow: false, make: k => k.ball([.16, .12, .12], { c: b, c2: '#fffbd8', seg: 16 }) } } : {}),
    head: { in: 'body', p: [0, .4, .02], make: k => k.at({ p: C }, () => {
      k.ball(R, { c: g, c2: g2, seg: 28 }); sticker(k, R, 0, -40, (u, v) => { const a = u * 2 * PI; return [cos(a) * v * .8, sin(a) * v * .42]; }, { c: b, h: .01, nu: 28, nv: 6 }); k.both(s => { k.ball([.128, .128, .12], { c: g, c2: g2, p: [eye[0] * s, eye[1], eye[2] - .02], seg: 18 }); k.ball([.05, .03, .016], { c: '#ff9d8a', p: [.262 * s, -.035, .172], r: [4, 52 * s, 0], seg: 10 }); k.ball([.011, .011, .008], { c: '#2c7a34', p: [.03 * s, .055, .272], seg: 6 }); });
      const mouth = []; for (let i = 0; i <= 8; i++) { const q = i / 4 - 1, a = q * 58 * D, e = (-19 + 13 * q * q) * D; mouth.push([R[0] * sin(a) * cos(e) * 1.005, R[1] * sin(e), R[2] * cos(a) * cos(e) * 1.005]); } k.tube(mouth, .0125, { c: '#27602c', seg: 6, tseg: 20 }); if (o.open) k.ball([.07, .042, .02], { c: '#8c2f45', p: [0, -.105, .243], r: [22, 0, 0], seg: 14 });
      if (o.band) k.lathe([[.0, -.026], [.012, -.028], [.02, 0], [.012, .028], [0, .026]].map(([r, q]) => [r + .322, q]), { c: o.band, s: [1, 1, .84], p: [0, .045, 0], r: [-4, 0, 0], seg: 30 });
    }) },
    eyes: { in: 'head', make: k => k.at({ p: C }, () => k.both(s => k.at({ p: [eye[0] * s, eye[1] + .012, eye[2] + .062], r: [-6, 10 * s, 0] }, () => { k.ball([.088, .092, .05], { c: '#ffffff', m: 'gloss', seg: 16 }); k.ball([.054, .064, .03], { c: '#2b2530', m: 'gloss', p: [-.012 * s, 0, .03], seg: 14 }); k.ball(.018, { c: '#ffffff', m: 'gloss', p: [.012, .026, .058], seg: 8 }); }))) },
    shut: { in: 'head', make: k => k.at({ p: C }, () => k.both(s => k.at({ p: [eye[0] * s, eye[1] + .012, eye[2] + .062], r: [-6, 10 * s, 0] }, () => { k.ball([.088, .092, .05], { c: g2, seg: 14 }); k.ring(.052, .013, { c: '#27602c', arc: 180, r: [0, 0, o.nap ? 180 : 0], p: [0, o.nap ? .01 : -.02, .046], seg: 12, tseg: 5 }); }))) },
  }); };
/** 이끼 낀 통나무 (X 방향, 가운데 바닥이 원점). 윗면 y ≈ .7, 오른쪽에 짧은 그루터기 가지 [.5, .92] */
function bigLog(k) {
  const L = 1.12, g = new THREE.LatheGeometry([[.31, -L], [.355, -L + .03], [.345, -.5], [.335, 0], [.345, .5], [.355, L - .03], [.31, L]].map(p => new THREE.Vector2(...p)), 60), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), q = 1 + .055 * abs(sin(a * 9 + .5 * sin(p.getY(i) * 4))) - .02; p.setX(i, x * q); p.setZ(i, z * q); } g.computeVertexNormals();
  k.at({ p: [0, .345, 0] }, () => { k.geo(g, { c: '#7b4a30', c2: '#8f5a3a', r: [0, 0, -90] }); k.both(s => [[.32, '#f2cd94'], [.265, '#d9a566'], [.23, '#f2cd94'], [.17, '#d9a566'], [.135, '#f2cd94'], [.07, '#cf9552']].forEach(([r, c], i) => k.cyl(r, r, .02, { c, p: [(L - .004 + i * .004) * s, 0, 0], r: [0, 0, 90], seg: 26 })));
    k.at({ p: [.52, .3, .02] }, () => { k.cyl(.27, .32, .32, { c: '#8a5636', c2: '#a06a44', p: [0, .1, 0], seg: 18 }); k.cyl(.24, .24, .02, { c: '#f2cd94', p: [0, .26, 0], seg: 20 }); k.cyl(.17, .17, .024, { c: '#d9a566', p: [0, .26, 0], seg: 18 }); k.cyl(.11, .11, .028, { c: '#f2cd94', p: [0, .26, 0], seg: 16 }); });
    [[-.95, .3, .1, .15], [-.3, .33, .08, .17], [-.12, .32, -.1, .15], [.92, .31, .06, .15], [.2, .3, .16, .12]].forEach(([x, y, z, r]) => k.ball([r * 1.4, r * .42, r], { c: '#5fae42', c2: '#a2dc62', p: [x, y, z], seg: 12 })); });
  [[-.72, .0, .42, .85], [-.9, .0, .46, .6], [.98, 0, .38, .7]].forEach(([x, y, z, s], i) => shroom(k, x, z, s, i === 1 ? '#f29a3c' : '#e8453c', i === 1 ? '#ffc36a' : '#ff7a5c'));
}
/** 골판지 상자. w·h·d 크기. 뚜껑 넷은 관절(fF 앞, fB 뒤, fL, fR) */
const CARTON = (w, h, d, o = {}) => { const A = '#c58a50', B = '#dca76a', E = '#eccb98', t = .045, flap = (L, q, dz) => k => { k.box(L, q, t * .8, { c: B, c2: '#e8bb82', p: [0, q / 2, 0], b: .012 }); k.box(L - .02, .014, t * .7, { c: E, p: [0, q - .003, 0], b: 0 }); }, fh = o.flap || .36;
  return {
    body: { make: k => { k.both(s => { if (!(o.low && s > 0)) k.box(w, h, t, { c: A, c2: B, p: [0, h / 2, s * (d - t) / 2], b: .012 }); else k.box(w, o.low, t, { c: A, c2: B, p: [0, o.low / 2, s * (d - t) / 2], b: .012 }); k.box(t, h, d - .01, { c: '#b57c44', c2: '#cd9759', p: [s * (w - t) / 2, h / 2, 0], b: .012 }); });
      k.box(w - .05, .03, d - .05, { c: '#8f5f35', p: [0, .02, 0], b: 0 }); const H = o.low || h; k.box(.2, H * .62, .014, { c: '#f5dca6', p: [0, H - H * .31, d / 2 + .004], b: .003 }); k.box(w - .02, .018, .012, { c: '#a87240', p: [0, .1, d / 2], b: 0 });
      k.both(s => k.cap(.05, .24, { c: '#6f4626', p: [s * (w / 2 - .004), h * .66, 0], r: [90, 0, 0], s: [.3, 1, 1], seg: 10 })); k.at({ p: [w * .32, H * .5, d / 2 + .004] }, () => { [-.05, .05].forEach(x => k.slab([[-.036, 0], [-.012, 0], [-.012, -.1], [.012, -.1], [.012, 0], [.036, 0], [0, .06]], .01, { c: '#8a5a33', b: 0, p: [x, .02, 0] })); k.box(.18, .014, .01, { c: '#8a5a33', p: [0, -.1, 0], b: 0 }); }); } },
    fF: { p: [0, o.low || h, d / 2 - .02], shadow: false, make: flap(w - .02, fh) }, fB: { p: [0, h, -d / 2 + .02], shadow: false, make: flap(w - .02, fh) },
    fL: { p: [-w / 2 + .02, h, 0], r: [0, 90, 0], shadow: false, make: flap(d - .06, fh * .9) }, fR: { p: [w / 2 - .02, h, 0], r: [0, -90, 0], shadow: false, make: flap(d - .06, fh * .9) },
  }; };
/** 움직이지 않는 상자는 한 덩어리로 (드로우콜 절약) */
const carton = (k, w, h, d, o, f, b, s) => { const C = CARTON(w, h, d, o); C.body.make(k); [['fF', f, 0], ['fB', -b, 0], ['fL', -s, 90], ['fR', -s, -90]].forEach(([n, a, y]) => k.at({ p: C[n].p, r: [0, y, 0] }, () => k.at({ r: [a / D, 0, 0] }, () => C[n].make(k)))); };
/** 뚜껑 여는 각도: 0 닫힘 → 1 활짝 (rotation 순서 때문에 옆 뚜껑은 z 가 아닌 로컬 x) */
const flaps = (B, f, b, l, r) => { B.j.fF.rotation.x = f; B.j.fB.rotation.x = -b; B.j.fL.rotation.order = B.j.fR.rotation.order = 'YXZ'; B.j.fL.rotation.x = -l; B.j.fR.rotation.x = -r; };
const wood = (d, o = {}) => d.stage({ kind: 'forest', ...o });
/** 몽실한 흙먼지 한 덩이 */
const puff = k => [[0, 0, 0, .085], [.085, -.02, .01, .062], [-.08, -.015, .02, .066]].forEach(b => k.ball(b[3], { m: 'paper', c: '#c9a468', c2: '#f0d9ae', p: b, seg: 6 }));
/** 먼지 구름 퐁 */
const poof = (d, p, st, at, o = {}) => d.swarm(puff, 9, (q, i) => { const u = (st.k - at) / .6; if (u <= 0 || u >= 1) return q.scale.setScalar(.0001); const a = i / 9 * 2 * PI, r = (.15 + .5 * (1 - (1 - u) ** 2)) * (o.r || 1); q.position.set(cos(a) * r, .05 + u * .16 + (i % 2) * .05, sin(a) * r * .5); q.scale.setScalar((1 - u) * (.75 + (i % 3) * .25)); }, { p, shadow: false });

/** 옆으로 흐르는 숲길 (4쪽 달리기용): 길이 14m 짜리 층을 이어 붙여 계속 굴림 */
function trail(d, v) {
  const PER = 14, W = 2 * PI / PER, layer = (fn, o, k) => { const g = typeof fn === 'function' ? d.build(fn, o) : d.add(fn, o), c = g.children[0].clone(); c.position.x += PER; g.add(c); d.anim(t => { g.position.x = -((t * v * k) % PER); }); return g; };
  d.mood('day', { top: '#8fd0a8', mid: '#c9ecb4', low: '#fbf6cc', fog: '#cdeab0', near: 7, far: 22, hemiG: '#7f9a5c', sun: '#fff0b8' }); d.sky.horizon(.3); d.sky.sun(.42, .82, .1, '#fffbd8', .8);
  const card = (y, a, ph, c, c2) => k => P.card(k, x => y + a * sin(x * W * 2 + ph) + a * .5 * abs(sin(x * W * 7 + ph)), { x0: -9.5, x1: 9.5, c, c2, n: 100, y0: -1 });
  const trunks = (xs, c, c2, w) => k => xs.flatMap((x, i) => abs(x) > 4.5 ? [[x, i], [x - PER * Math.sign(x), i]] : [[x, i]]).forEach(([x, i]) => { // 먼 층은 화면이 14m 보다 넓어서 양 끝을 겹쳐 둠
     const q = w * (.8 + (i * .37 % 1) * .5), b = (i % 2 ? 1 : -1) * .12; k.slab(s => { s.moveTo(-q * 1.7, -.4); s.quadraticCurveTo(-q, .1, -q * .8, 1.4); s.lineTo(-q * .7 + b, 5); s.lineTo(q * .7 + b, 5); s.lineTo(q * .8, 1.4); s.quadraticCurveTo(q, .1, q * 1.7, -.4); s.closePath(); }, .1, { c, c2, p: [x, 0, 0], b: .03 }); });
  layer(card(1.5, .3, 0, '#9fd38c', '#d6efab'), { p: [0, 0, -7], pop: 'fold', shadow: 'none' }, .2); layer(trunks([-6.4, -4.9, -3.1, -1.0, 1.3, 2.9, 5.0], '#9cc291', '#c2dda6', .15), { p: [0, 0, -5.8], pop: 'fold', shadow: 'none' }, .35);
  layer(card(.72, .3, 2, '#74bd6a', '#b3e07c'), { p: [0, 0, -4.9], pop: 'fold', shadow: 'none' }, .5); layer(trunks([-5.6, -3.0, -.4, 2.1, 4.8], '#8a8a62', '#a9b07a', .2), { p: [0, 0, -4], pop: 'fold', shadow: 'none' }, .65);
  layer(k => { for (let i = 0; i < 14; i++) { const x = -7 + i; k.ball([.8, .5 + .12 * sin(i * W * 14 * .3), .4], { c: '#4a9f50', c2: '#a9dc66', p: [x, 3.0 + .2 * sin(i * 1.7), .2 * cos(i * 3)], seg: 12 }); } }, { p: [0, 0, -2.6], pop: 'drop', shadow: false }, .85);
  // 땅
  const nx = 64, zs = [-6, -4.5, -3.2, -2.4, -1.9, -1.6, -1.35, -1.15, -.95, -.7, -.4, -.1, .2, .45, .62, .78, .95, 1.15, 1.35, 1.36, 1.37], pos = [], col = [], idx = [], c = new THREE.Color(), b = new THREE.Color(), n1 = (x, z) => .5 + .22 * sin(x * W * 4 + z * 2.3) + .18 * sin(x * W * 7 - z * 1.7 + 1) + .1 * sin(x * W * 13 + z * 4.1), sm = (a, e, x) => { const t = min(1, max(0, (x - a) / (e - a))); return t * t * (3 - 2 * t); };
  zs.forEach((z, j) => { for (let i = 0; i <= nx; i++) { const x = -7 + i / nx * 14, wall = j > 18, pa = sm(-1.45, -1.0, z + .12 * sin(x * W * 5)) * (1 - sm(.55, .95, z + .1 * sin(x * W * 6 + 2))); c.set('#5da648').lerp(b.set('#8ecb58'), n1(x, z)).lerp(b.set('#e5c58c'), pa).lerp(b.set('#cfa56a'), pa * n1(x * 1, z * 3) * .8); if (wall) c.set(j === 19 ? '#8d6042' : '#6a4432'); pos.push(x, wall ? (j === 19 ? -.08 : -.4) : 0, z); col.push(c.r, c.g, c.b); if (i < nx && j) { const p = j * (nx + 1) + i, q = p - nx - 1; idx.push(q, p, q + 1, q + 1, p, p + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const me = new THREE.Mesh(g, d._matte || matteOf(d)); me.receiveShadow = true; const gg = new THREE.Group(); gg.add(me); layer(gg, { pop: 'none' }, 1);
  layer(k => { // 길가의 큰 나무·버섯·바위
    [[-5.2, -2.1, .3], [-.6, -2.5, .26], [3.4, -2.0, .33]].forEach(([x, z, r]) => k.at({ p: [x, 0, z] }, () => { spun(k, [[0, 0], [r * 2.1, 0], [r * 1.3, .22], [r, .8], [r * .95, 2.2], [r * 1.05, 4]], 14, { c: '#6f4a38', c2: '#a37450', seg: 14 }); k.spin(5, () => k.tube([[r, .16, 0], [r * 1.8, .05, 0], [r * 2.7, -.02, 0]], r * .34, { c: '#7a5240', r2: .03, seg: 6, tseg: 4, caps: false })); k.ball([.2, .05, .16], { c: '#e8a55a', c2: '#ffd08a', p: [r * .7, 1.2, r * .85], seg: 10 }); }));
    [[-3.6, -1.7, .9], [-3.3, -1.6, .6], [1.2, -1.75, .85], [5.4, -1.7, .9], [.2, 1.02, .55], [-6.2, 1.0, .5]].forEach(([x, z, s], i) => shroom(k, x, z, s, i % 2 ? '#f29a3c' : '#e8453c', i % 2 ? '#ffc36a' : '#ff7a5c')); [[-2.0, -2.0]].forEach(([x, z]) => P.rock(k, { p: [x, 0, z], s: .55, moss: true })); P.bush(k, { p: [1.9, 0, -2.4], s: 1.1, c: ['#3a8a48', '#8fce5c'], berry: '#e8453c' });
    for (let i = 0; i < 16; i++) k.ball([.05, .025, .04], { c: '#b98f5e', c2: '#e0bd8a', p: [-6.8 + i * .86, .005, -.7 + ((i * .618) % 1) * 1.3], seg: 7 }); }, { delay: .1 }, 1);
  layer(k => { P.flora(k, { x: 6.9, seed: 'jog', grass: 56, flowers: 14, c: ['#3f9448', '#a9dc62'], colors: ['white', '#c3a3f0', '#ff8fb3'], where: (x, z) => z < -1.35 || z > .84 }); for (let i = 0; i < 9; i++) P.tuft(k, { p: [-6.6 + i * 1.5 + .5 * sin(i * 5.3), 0, 1.04 + (i % 2) * .06], s: .8 + (i % 3) * .3, seed: i, c: ['#3a8a48', '#a9dc62'] }); }, { wind: true, shadow: false, delay: .12 }, 1);
  d.motes(14, '#fff6b8');
}
let _mt = null; const matteOf = (d) => { if (!_mt) { const g = d.build(k => k.ball(.01, { seg: 4 }), { p: [0, -9, 0], pop: 'none' }); _mt = g.children[0].children[0].material; g.slot.removeFromParent(); } return _mt; };

const fox = [
  /* 1. A fox is in a box. — 상자가 들썩이다 여우가 까꿍! 모모가 깜짝 */
  (d) => {
    wood(d); d.camera({ at: [.1, .9, 0], w: 4.3, h: 2.42, pitch: 9 }); const st = { k: 0 };
    d.build(k => bigLog(k), { p: [3.0, 0, -1.9], r: -16, s: .8, delay: .2 });
    const B = d.actor(CARTON(1.42, .8, .98), { p: [-.3, 0, .12], r: 13, delay: .14 }), F = d.actor(FOX({ open: true }), { p: [-.3, .12, .06], r: 14, s: 1.0, delay: .24 }), m = d.momo({ p: [1.42, 0, .22], r: -42, pose: 'stand', look: [-.3, 1.1, .5], delay: .2 });
    poof(d, [-.3, .82, .1], st, .75, { r: 1.5 }); d.sparkle([-.3, 1.3, -.4], 1.0, 8, '#fff3b0', { k: () => st.s || 0 });
    d.story(8, (k) => {
      st.k = k; const up = d.back(d.lin(k, .72, 1.12)) * (1 - d.seg(k, 7.2, 7.7)), J = F.j, sh = (1 - d.seg(k, .6, .75)) * d.seg(k, 0, .1); st.s = d.seg(k, .8, 1) * (1 - d.seg(k, 3, 3.6));
      F.g.position.y = lerp(-.62, .02, up) + (up > .9 ? sin(k * 3) * .015 : 0); F.g.scale.set(1 - (up > 1 ? (up - 1) * .5 : 0), 1 + max(0, up - 1) * .8, 1); B.g.rotation.z = sin(k * 38) * .02 * sh; B.g.rotation.y = 13 * D + sin(k * 31) * .02 * sh;
      const o = min(1, up * 1.1), w = max(0, up - 1) * 2 + sin(k * 16) * .12 * d.seg(k, .8, 1) * (1 - d.seg(k, 1.4, 2.2)); flaps(B, lerp(-.95, 2.25, o) + w, lerp(-.9, .5, o) + w, lerp(-.9, .95, o) + w, lerp(-.9, .95, o) + w);
      const wv = d.seg(k, 2.6, 2.9) * (1 - d.seg(k, 5.0, 5.3)); J.al.rotation.set(-1.25 * (1 - wv), 0, .15 + wv * (1.75 + sin(k * 13) * .28)); J.ar.rotation.set(-1.25, 0, -.15); J.head.rotation.y = d.kf([1.3, 0, 1.8, .35, 5.2, .35, 5.6, -.25, 6.4, -.25, 6.9, .1], k); J.head.rotation.z = d.kf([1.2, 0, 1.7, -.12, 3, .1, 4, -.08, 5.4, .08, 7, 0], k); J.tail.rotation.y = sin(k * 4) * .3; F.sleep(wv > .5);
      d.beat(k, .85, () => m.play('surprise')); d.beat(k, 3.4, () => m.play('wave')); m.look(-.3, up > .5 ? 1.25 : .7, .6);
    });
  },

  /* 2. The fox hops on a log. — 웅크렸다 폴짝! 통나무 위에 착지 */
  (d) => {
    wood(d); d.camera({ at: [-.05, 1.12, 0], w: 4.7, h: 2.72, pitch: 6 }); const st = { k: 0 };
    d.build(k => bigLog(k), { p: [.46, 0, .05], r: -5, delay: .14 }); d.build(k => carton(k, 1.42, .8, .98, {}, 2.25, .5, .95), { p: [-3.0, 0, -1.7], r: 24, s: .85, delay: .2 });
    const F = d.actor(FOX({ open: true }), { p: [0, 0, 0], r: 40, s: .84, pop: 'none', delay: .2 }), m = d.momo({ p: [2.02, 0, -.3], r: -46, pose: 'sit', look: [0, 1.2, .3], delay: .22 });
    const A = [-1.42, 0, .3], T = [.06, .685, .1], pos = [0, 0, 0]; poof(d, [A[0], 0, A[2]], st, .62); poof(d, [T[0], .68, T[2] + .1], st, 1.3, { r: .8 }); d.petals(7, '#a9dc62', { speed: .22 });
    d.swarm(k => k.ball(.042, { m: 'paper', c: '#fff3c8', c2: '#ffffff', seg: 10 }), 9, (q, i) => { const u = (i + .5) / 9.5, on = d.seg(st.k, .62 + u * .68, .72 + u * .68) * (1 - d.seg(st.k, 1.7, 2.3)); d.arc(A, T, .66, u, pos); q.position.set(pos[0], pos[1] + .3, pos[2] - .1); q.scale.setScalar(max(.0001, on * (.7 + u * .7))); }, { shadow: false }); // 폴짝 자국
    d.story(7.4, (k) => {
      st.k = k; const J = F.j, u = d.lin(k, .6, 1.3), bk = d.lin(k, 6.5, 7.1), cr = d.seg(k, .15, .5) * (1 - d.seg(k, .56, .66)); let sq = cr * .24, y = 0; const land = (t, a) => { if (k > t) sq += a * Math.exp(-(k - t) * 6) * cos((k - t) * 19); };
      if (k < 1.3) d.arc(A, T, .66, u, pos); else if (k < 6.5) { for (let i = 0; i < 6; i++) { const h = d.lin(k, 1.9 + i * .66, 2.44 + i * .66); y += 4 * .34 * h * (1 - h); } pos[0] = T[0]; pos[1] = T[1] + y; pos[2] = T[2]; } else d.arc(T, A, .7, bk, pos);
      land(1.3, .24); if (k > 2.44 && k < 6.5) land(2.44 + min(5, floor((k - 2.44) / .66)) * .66, .13); land(7.1, .16); const air = u > 0 && u < 1 || bk > 0 && bk < 1 ? sin((u < 1 ? u : bk) * PI) : 0, hop = y / .34;
      F.g.position.set(pos[0], pos[1], pos[2]); F.g.scale.set(1 + sq * .55, 1 - sq + air * .08, 1 + sq * .55); F.g.scale.multiplyScalar(.84); F.g.rotation.y = d.kf([0, .95, 1.1, .95, 1.7, .25, 6.1, .25, 6.45, -.8, 7.1, -.8, 7.4, .95], k); J.body.rotation.x = air * .25 + cr * .3; // 앞으로 쭉
      const arm = max(air, hop * .9); J.al.rotation.set(-arm * .3 + cr * .8, 0, .42 + arm * 1.9); J.ar.rotation.set(-arm * .3 + cr * .8, 0, -.42 - arm * 1.9); J.ll.rotation.x = -air * .95 - hop * .3; J.lr.rotation.x = air * .75 + hop * .3; J.tail.rotation.x = -air * .7 + sin(k * 5) * .08 - hop * .3; J.tail.rotation.y = sin(k * 3.4) * .25; J.head.rotation.x = -air * .22 - cr * .2; F.sleep(k > 1.9 && k < 5.7);
      d.beat(k, 1.45, () => m.play('surprise')); d.beat(k, 3.2, () => m.play('wave')); m.look(pos[0], pos[1] + .9, .8);
    });
  },

  /* 3. A frog sits on top. — 개구리가 폴짝 올라와 맨 꼭대기에 앉아 개굴 */
  (d) => {
    wood(d); d.camera({ at: [.12, .98, 0], w: 4.0, h: 2.3, pitch: 6 }); const st = { k: 0 };
    d.build(k => bigLog(k), { p: [.12, 0, .05], r: -5, delay: .14 }); const F = d.actor(FOX({ fix: { al: [-43, 0, 7], ar: [-43, 0, -7] } }), { p: [-.62, .69, .06], r: 24, s: .8, delay: .2 }), G = d.actor(FROG({ sit: true }), { p: [0, 0, 0], s: .92, pop: 'none' }), m = d.momo({ p: [1.7, 0, -.12], r: -42, pose: 'sit', look: [.6, 1.3, .4], delay: .24 });
    F.j.ll.rotation.set(-1.35, .2, 0); F.j.lr.rotation.set(-1.35, -.2, 0); F.g.position.y = -.17; F.g.position.z = .1; F.j.tail.rotation.set(.5, .5, 0);
    const A = [.2, .02, .68], T = [.63, .94, .1], pos = [0, 0, 0]; poof(d, [T[0], .94, T[2] + .1], st, .95, { r: .7 }); d.sparkle([T[0], 1.4, -.35], .62, 8, '#fff3b0', { k: () => st.s || 0 });
    d.story(8, (k) => {
      st.k = k; const J = G.j, u = d.lin(k, .35, .95), bk = d.lin(k, 7.3, 7.85), air = u > 0 && u < 1 ? sin(u * PI) : bk > 0 && bk < 1 ? sin(bk * PI) : 0; if (bk > 0) d.arc(T, A, .4, bk, pos); else d.arc(A, T, .55, u, pos); let sq = k > .95 && k < 7 ? .24 * Math.exp(-(k - .95) * 5.5) * cos((k - .95) * 18) : 0; sq += .14 * d.seg(k, 0, .3) * (1 - d.seg(k, .3, .4)); st.s = d.seg(k, 1, 1.3) * (1 - d.seg(k, 6.4, 7));
      const cro = (t) => { const v = d.lin(k, t, t + .75); return v > 0 && v < 1 ? sin(v * PI) : 0; }, c = max(cro(1.9), cro(2.75), cro(5.2), cro(6.0)); // 개굴개굴 목 부풀리기
      G.g.position.set(pos[0], pos[1], pos[2]); G.g.rotation.y = lerp(.5, -.12, d.seg(k, .4, 1)); G.g.rotation.x = -air * .4; const s = .92; G.g.scale.set(s * (1 + sq * .6), s * (1 - sq + air * .12 + c * .02), s * (1 + sq * .6)); J.sac.scale.set(.55 + c * .75, .5 + c * .8, .5 + c * .9); J.head.rotation.x = -c * .14; J.al.rotation.x = J.al.rest.r.x - air * 1.2; J.ar.rotation.x = J.ar.rest.r.x - air * 1.2; J.head.rotation.z = d.kf([3.6, 0, 4, .12, 4.6, -.1, 5, 0], k);
      const f = F.j; f.head.rotation.y = d.kf([.3, .05, .9, .55, 6.9, .5, 7.6, .1], k); f.head.rotation.x = -.02 + d.kf([.9, 0, 1.3, -.08, 6.8, -.05, 7.5, 0], k); f.head.rotation.z = sin(k * 1.7) * .06; f.tail.rotation.y = .5 + sin(k * 2.4) * .18; f.ll.rotation.x = -1.35 + sin(k * 4) * .12; f.lr.rotation.x = -1.35 - sin(k * 4) * .12; F.sleep(k > 3.4 && k < 4.8);
      d.beat(k, 1.05, () => m.play('surprise')); d.beat(k, 3.7, () => m.play('wave')); m.look(pos[0], pos[1] + .5, .5);
    });
  },

  /* 4. The fox and the frog jog. — 머리띠 두르고 나란히 조깅, 뒤에서 모모가 따라옴 */
  (d) => {
    trail(d, 1.9); d.camera({ at: [-.12, .9, 0], w: 4.75, h: 2.4, pitch: 7 });
    const F = d.actor(FOX({ open: true, band: '#3d9be9' }), { p: [.12, 0, -.05], r: 48, s: .92, delay: .16 }), G = d.actor(FROG({ open: true, band: '#ff5f6d' }), { p: [1.28, 0, .3], r: 42, s: 1.02, delay: .2 }), m = d.momo({ p: [-1.38, 0, .12], r: 62, pose: 'stand', speed: 3.4, delay: .2 });
    const jog = (a, ph, w, h, amp) => t => { const s = sin(t * w + ph), J = a.j; J.ll.rotation.x = -s * amp - .12; J.lr.rotation.x = s * amp - .12; J.al.rotation.set(s * amp * .95 - .75, 0, .34); J.ar.rotation.set(-s * amp * .95 - .75, 0, -.34); a.g.position.y = abs(cos(t * w + ph)) * h; J.body.rotation.x = .13; J.body.rotation.y = s * .1; J.body.rotation.z = s * .04; J.head.rotation.x = -.08 + abs(s) * .05; J.head.rotation.z = -s * .05; };
    const jf = jog(F, 0, 9, .11, 1.05), jg = jog(G, 1.4, 11, .13, 1.1); d.anim(t => { jf(t); jg(t); F.j.tail.rotation.x = -.45 + sin(t * 18) * .1; F.j.tail.rotation.y = sin(t * 9) * .2; });
    // 땀방울과 발밑 먼지
    d.swarm(k => k.lathe([[0, -.055], [.04, -.04], [.052, -.005], [.03, .045], [0, .09]], WATER), 6, (q, i, t) => { const u = (t * .9 + i / 6) % 1, f = i % 2; q.position.set((f ? 1.12 : -.12) - u * .6, (f ? 1.0 : 1.42) + .5 * u - 1.0 * u * u, .1 + f * .3 + (i % 3 - 1) * .1); q.rotation.z = 1.1 - u * 1.6; q.scale.setScalar(sin(u * PI) * .8); }, { shadow: false });
    d.swarm(puff, 12, (q, i, t) => { const u = (t * 1.6 + i / 12) % 1, w = i % 3; q.position.set([.0, 1.18, -1.6][w] - u * .65, .05 + u * .14, [.05, .38, .2][w] + (i % 2) * .08); q.scale.setScalar(sin(min(1, u * 1.4) * PI) * (.5 + u * .7) + .0001); }, { shadow: false });
    d.story(8, (k) => { // 모모가 점점 따라붙고, 여우가 돌아보며 손짓
      const run = d.kf([0, -.35, 3, .22, 5.2, .22, 8, -.35], k); m.g.position.x = run; m.speed(3.4 + d.seg(k, .1, .8) * 1.4 * (1 - d.seg(k, 2.4, 3.2))); m.look(.6 + run, 1.0, 1.2); m.mouth(.7); F.j.head.rotation.y = d.kf([2.6, 0, 3.1, -.75, 4.6, -.75, 5.1, 0], k); G.j.head.rotation.y = d.kf([4.6, 0, 5, -.5, 6.4, -.5, 6.9, 0], k); F.sleep(k > 3.2 && k < 4.5); G.sleep(k > 5.1 && k < 6.3); G.g.position.x = sin(k / 8 * 2 * PI) * .1;
    });
  },

  /* 5. It is hot. They nap in the box. — 이글이글 해님, 상자 안에서 셋이 새근새근 */
  (d) => {
    wood(d, { time: 'golden', mood: { top: '#ff9d4e', mid: '#ffcf7a', low: '#fff0b0', fog: '#ffe39a', hemiG: '#b09a50', sun: '#ffdc94', sunI: 3.4, near: 6, far: 20 } }); d.sky.sun(0, 0, 0); d.camera({ at: [.05, 1.03, 0], w: 4.1, h: 2.56, pitch: 10 });
    d.build(k => bigLog(k), { p: [-3.0, 0, -1.7], r: 14, s: .85, delay: .2 });
    // 이글거리는 해님
    const SP = [.42, 1.82, -1.9], halo = d.glow([SP[0], SP[1], SP[2] - .1], 3.4, '#ffb03a', .55), rays = d.build(k => k.fan(12, i => k.slab([[-.085, .5], [.085, .5], [0, i % 2 ? .7 : .8]], .05, { c: i % 2 ? '#ff8a1f' : '#ffb21f', m: 'glow', b: .012 })), { p: SP, pop: 'drop', shadow: false });
    const sun = d.build(k => { k.ball([.44, .44, .2], { c: '#ffab12', c2: '#ffdd3c', m: 'glow', seg: 30 }); const n = k.parts.length; face(k, { R: [.44, .44, .2], nose: null, gap: 20, el: 4, scale: 1.05, blush: '#ff7a2c' }); for (let i = n; i < k.parts.length; i++) k.parts[i].m = 'glow'; }, { p: SP, pop: 'drop', shadow: false }); d.anim(t => { rays.rotation.z = t * .25; const b = 1 + sin(t * 2.4) * .035; sun.scale.setScalar(b * .86); rays.scale.setScalar(.86 + sin(t * 2.4 + .8) * .06); halo.mat.opacity = .5 + .12 * sin(t * 2.4); });
    // 아지랑이
    d.swarm(k => { const z = []; for (let i = 0; i <= 12; i++) z.push([.055 * sin(i * 1.05), i * .05, 0]); k.tube(z, .017, { c: '#ffa24a', c2: '#ffe2a0', m: 'glow', seg: 5, tseg: 26, r2: .006 }); }, 6, (q, i, t) => { const u = (t * .32 + i * .382) % 1; q.position.set([-1.95, 1.72, -1.62, 2.02, -2.25, 1.5][i], .12 + u * .75, [.5, .45, -.2, -.1, .1, .75][i]); q.scale.set(sin(u * PI) + .001, (.5 + u * .6), 1); }, { shadow: false });
    d.build(k => carton(k, 2.5, .66, 1.3, { low: .34, flap: .3 }, 2.62, .45, .95), { p: [0, 0, .08], delay: .12 }); d.build(k => { k.box(2.36, .22, 1.16, { c: '#6cc0dc', c2: '#a4e2f0', p: [0, .15, 0], b: .09, seg: 3 }); }, { p: [0, 0, .08], delay: .16, shadow: false });
    const m = d.momo({ p: [.58, .25, .1], r: -22, pose: 'sleep', delay: .2 }), F = d.actor(FOX({ nap: true, fix: { ll: [-80, 14, 0], lr: [-80, -14, 0], al: [-34, 0, 6], ar: [-34, 0, -6] } }), { shadow: false, p: [-.68, .06, -.1], r: 20, s: .84, delay: .24 }), G = d.actor(FROG({ sit: true, nap: true, fix: { al: [-14, 0, 6], ar: [-14, 0, -6] } }), { shadow: false, p: [-.06, .26, .34], r: 6, s: .74, delay: .28 }); F.sleep(true); G.sleep(true);
    const f = F.j; // 땀방울과 콧방울
    d.swarm(k => k.lathe([[0, -.055], [.04, -.04], [.052, -.005], [.03, .045], [0, .09]], WATER), 5, (q, i, t) => { const u = (t * .45 + i * .37) % 1; q.position.set([-.95, -.36, .3, .98, .02][i], [1.12, 1.16, .92, .84, .86][i] - u * u * .3, [.3, .32, .6, .5, .62][i]); q.scale.setScalar(.8 * min(1, u * 5) * min(1, (1 - u) * 5) + .0001); }, { shadow: false });
    d.swarm(k => { k.ball(.1, { c: '#bfeaff', c2: '#ffffff', m: 'glass', seg: 16 }); k.ball([.024, .032, .012], { c: '#ffffff', m: 'glass', p: [-.035, .04, .085], seg: 7 }); }, 2, (q, i, t) => { const u = (t / 3.93 + i * .5) % 1, z = u < .86 ? .2 + .9 * sin(u / .86 * PI / 2) : max(.001, 1.1 - (u - .86) * 8); q.position.set([.72, -.4][i] + .05 * z, [.52, .74][i] - .03 * z, [.8, .5][i]); q.scale.setScalar(max(.001, z * [1, .75][i])); }, { shadow: false });
    d.anim(t => { const b = sin(t * 1.6), c = sin(t * 1.6 + 1); f.body.scale.set(1 + b * .012, 1 + b * .018, 1 + b * .015); f.head.rotation.set(.16 + b * .025, .1, -.22 + b * .015); f.tail.rotation.set(.3, 1.5 + b * .04, 0); G.j.body.scale.set(1 + c * .02, 1 + c * .025, 1 + c * .02); G.j.head.rotation.set(.1 + c * .03, 0, .12); G.j.sac.scale.setScalar(.6 + .3 * max(0, c)); });
  },
];

export default { pig, fox };
