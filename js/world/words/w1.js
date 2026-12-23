/* =========================================================
   단어 모델 1: 알파벳 A–Q (66개)
   위쪽은 이 파일 전용 도우미, 아래는 { 단어id: (k) => {...} }
   ========================================================= */
import { Build, THREE, rng } from '../kit.js';
import { animal, kid, face, ears, blob, smin } from '../critters.js';

const { sin, cos, abs, PI, pow, min, max, sqrt, round } = Math, D = PI / 180;
const V = (a) => new THREE.Vector3(...a);

/* ---------- 도우미 ---------- */
/** 작은 부품은 면을 줄여서 삼각형 절약 (critters 안의 공에도 적용) */
function lite(k, Q = 1) {
  const P = Build.prototype, n = (x, b = 0) => max(6, round(x * (b > .22 ? pow(Q, .3) : Q) / 2) * 2), // 큰 덩어리는 끝까지 매끈하게, 작은 부품부터 줄임
     auto = r => n(r < .02 ? 6 : r < .035 ? 8 : r < .06 ? 10 : r < .09 ? 14 : r < .15 ? 18 : r < .21 ? 22 : r < .3 ? 24 : r < .45 ? 28 : 34, r);
  k.ball = (r, o = {}) => {
    const S = Array.isArray(r) ? r : [r, r, r], b = max(...S), q = b < .03 ? auto(b) : max(b > .042 && b < .1 ? 10 : 6, o.seg ? n(o.seg, b) : auto(b)), g = new THREE.SphereGeometry(1, q, max(4, round(q * .5))), N = g.attributes.normal;
    for (let i = 0; i < N.count; i++) { const v = [N.getX(i) / S[0], N.getY(i) / S[1], N.getZ(i) / S[2]], l = Math.hypot(...v) || 1; N.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
    g.attributes.position.array.forEach((v, i, a) => { a[i] = v * S[i % 3]; });
    return k._add(g, o);
  };
  k.cap = (r, h, o = {}) => k._add(new THREE.CapsuleGeometry(r, max(.001, h - r * 2), r < .03 ? 2 : 3, n(o.seg || (r < .03 ? 6 : r < .05 ? 8 : r < .075 ? 12 : 16))), o);
  k.box = (w, h, d, o = {}) => P.box.call(k, w, h, d, { ...o, seg: o.seg || (min(w, h, d) < .06 || max(w, h, d) < .25 ? 1 : 2) });
  k.ring = (R, r, o = {}) => P.ring.call(k, R, r, { ...o, seg: n(o.seg || (R < .1 ? 18 : 28), R), tseg: o.tseg || (r < .03 ? 6 : 8) });
  k.lathe = (pts, o = {}) => {
    if (o.crisp) pts = pts.flatMap((p, i) => { const q = pts[i + 1]; if (!q) return [p]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = min(.3, .012 / l), m = u => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; return [p, m(t), m(1 - t)]; }); // 모서리 음영을 또렷하게
    if (!o.sharp && pts.length > 2) pts = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(o.n || pts.length * 3).map(q => [max(0, q.x), q.y]); return P.lathe.call(k, pts, { ...o, sharp: true, seg: n(o.seg || 28, max(...pts.map(p => p[0]))) }); };
  k.cyl = (a, b, h, o = {}) => P.cyl.call(k, a, b, h, { ...o, seg: o.seg < 9 ? o.seg : n(o.seg || 24, max(a, b)) });
  return k;
}
/** 타원체 R 표면의 점 (az 좌우, el 상하; 도) */
const on = (R, az, el, q = 1) => [R[0] * sin(az * D) * cos(el * D) * q, R[1] * sin(el * D) * q, R[2] * cos(az * D) * cos(el * D) * q];

/** 도톰한 곡면 판: fn(u 0..1, v -1..1) → 점. 가장자리는 얇아짐 (잎·귀·지느러미·천) */
function sheet(k, fn, t, o = {}) {
  const nu = o.nu || 10, nv = o.nv || 4, W = nv + 1, P = [], pos = [], idx = [], back = o.back === undefined ? 1 : o.back;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(V(fn(i / nu, j / nv * 2 - 1)));
  const at = (i, j) => P[min(nu, max(0, i)) * W + min(nv, max(0, j))];
  const N = [], H = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const du = at(i + 1, j).clone().sub(at(i - 1, j)); let dv = at(i, j + 1).clone().sub(at(i, j - 1));
    if (dv.lengthSq() < 1e-8) { const q = i ? i - 1 : 1; dv = at(q, j + 1).clone().sub(at(q, j - 1)); }
    N.push(dv.cross(du).normalize()); const u = i / nu * 2 - 1, v = j / nv * 2 - 1; H.push(t * (o.flat ? 1 : (1 - v ** 4) * (1 - u ** 4)));
  }
  const side = (sg, q) => { const b = pos.length / 3; P.forEach((p, i) => pos.push(p.x + N[i].x * H[i] * q * sg, p.y + N[i].y * H[i] * q * sg, p.z + N[i].z * H[i] * q * sg));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * W + j, c = a + W; sg > 0 ? idx.push(a, a + 1, c + 1, a, c + 1, c) : idx.push(a, c + 1, a + 1, a, c, c + 1); } };
  side(1, 1); if (back !== false) side(-1, back);
  if (o.flat) { const n = P.length, e = (a, b) => { const q = pos.length / 3; [a, b, b + n, a + n].forEach(i => pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])); idx.push(q, q + 2, q + 1, q, q + 3, q + 2); };
    for (let j = 0; j < nv; j++) { e(j, j + 1); e(nu * W + j + 1, nu * W + j); } for (let i = 0; i < nu; i++) { e((i + 1) * W, i * W); e(i * W + nv, (i + 1) * W + nv); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return k.geo(g, o);
}
/** 타원체 표면에 붙는 얼룩: 크기 a(도), wob 울퉁불퉁 */
function patch(k, R, az, el, a, o = {}) {
  const n = o.n || 18, m = 4, A = Array.isArray(a) ? a : [a, a], w = o.wob || 0, L = 1 + (o.lift === undefined ? .012 : o.lift), pos = [], nor = [], idx = [];
  const d0 = V(on([1, 1, 1], az, el)), t1 = V([cos(az * D), 0, -sin(az * D)]), t2 = d0.clone().cross(t1);
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
    const th = j / n * PI * 2 + (o.rot || 0) * D, wb = 1 + w * (.6 * sin(3 * th + az) + .4 * sin(5 * th + el)), q = i / m * wb;
    const x = cos(th - (o.rot || 0) * D) * A[0] * q * D, y = sin(th - (o.rot || 0) * D) * A[1] * q * D, c = cos((o.rot || 0) * D), s = sin((o.rot || 0) * D), X = x * c - y * s, Y = x * s + y * c, r = Math.hypot(X, Y) || 1e-6;
    const d = d0.clone().multiplyScalar(cos(r)).addScaledVector(t1, sin(r) * X / r).addScaledVector(t2, sin(r) * Y / r), l = i === m ? 1.002 : L;
    pos.push(d.x * R[0] * l, d.y * R[1] * l, d.z * R[2] * l); const nn = V([d.x / R[0], d.y / R[1], d.z / R[2]]).normalize(); nor.push(nn.x, nn.y, nn.z);
  }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const p = i * (n + 1) + j, q = p + n + 1; idx.push(p, q, q + 1, p, q + 1, p + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return k.geo(g, o);
}
/** 굵기가 변하는 관: rf(t) = 반지름 */
function worm(k, pts, rf, o = {}) {
  const cv = new THREE.CatmullRomCurve3(pts.map(V), !!o.closed), ts = o.tseg || pts.length * 5, rs = o.seg || 12, g = new THREE.TubeGeometry(cv, ts, 1, rs, !!o.closed), p = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= ts; i++) { cv.getPointAt(i / ts, c); const r = max(.0005, rf(i / ts)); for (let j = 0; j <= rs; j++) { const q = i * (rs + 1) + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * r, c.y + (p.getY(q) - c.y) * r, c.z + (p.getZ(q) - c.z) * r); } }
  g.computeVertexNormals(); const n = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i <= ts; i++) { const q = i * (rs + 1), e = q + rs; a.fromBufferAttribute(n, q); b.fromBufferAttribute(n, e); a.add(b).normalize(); n.setXYZ(q, a.x, a.y, a.z); n.setXYZ(e, a.x, a.y, a.z); }
  k.geo(g, o);
  if (!o.closed && !o.p && !o.r && o.caps !== false) [[0, pts[0]], [1, pts[pts.length - 1]]].forEach(([t, q]) => { const r = rf(t); if (r > .008) k.ball(r, { c: t ? o.c2 && pts[pts.length - 1][1] > pts[0][1] ? o.c2 : o.c : o.c2 && pts[pts.length - 1][1] <= pts[0][1] ? o.c2 : o.c, m: o.m, p: q }); });
  return k;
}
/** 휘어진 잎 (밑동이 원점, +Y 로 자람) */
function leaf(k, len, w, o = {}) {
  const b = o.bend === undefined ? .18 : o.bend, f = o.fold === undefined ? .25 : o.fold, W = u => w * pow(sin(PI * pow(u, .72)), .85);
  k.at({ p: o.p, r: o.r, s: o.s }, () => {
    sheet(k, (u, v) => [v * W(min(.999, max(.001, u))), u * len, b * len * u * u + f * W(min(.999, max(.001, u))) * abs(v)], o.t || .012, { c: o.c || '#3f9b46', c2: o.c2 || '#7fd15a', m: o.m, nu: o.nu || 9 });
    k.tube([0, .3, .6, .93].map(u => [0, u * len, b * len * u * u + .008]), len * .03, { c: o.vein || '#c3eb8e', r2: len * .008, seg: 6, tseg: 8, caps: false });
  });
}
/** 장난감 눈 (critters 의 'dot' 과 같은 생김새) */
const eye = (k, p, r = [0, 0, 0], q = 1, white) => k.at({ p, r, s: q }, () => {
  if (white) { k.ball([.085, .09, .05], { c: 'white', m: 'gloss' }); k.ball([.05, .062, .03], { c: 'black', m: 'gloss', p: [0, 0, .034] }); k.ball(.017, { c: '#ffffff', m: 'glow', p: [.016, .026, .06] }); }
  else { k.ball([.045, .06, .028], { c: 'black', m: 'gloss' }); k.ball(.015, { c: '#ffffff', m: 'glow', p: [.014, .022, .026] }); }
});
/** 깃털 (밑동이 원점, 길이 약 1.25). c(t) = 아래→위 색 */
function plume(k, c, o = {}) {
  const S = u => [.34 * u * u - .1 * u, u * 1.22, -.1 * u * u], n = o.n || 20;
  k.at({ p: o.p, r: o.r, s: o.s }, () => {
    k.tube([0, .2, .4, .6, .8, 1].map(S), .026, { c: '#fff3df', r2: .008, seg: 6, tseg: 16 });
    for (let i = 0; i < n; i++) for (const s of [1, -1]) {
      const u = .2 + i / (n - 1) * .78, L = .44 * pow(sin(PI * (.12 + (i + 1) / (n + 1) * .8)), .7) * (s > 0 ? .92 : 1.05) * (((i + (s > 0 ? 0 : 5)) % 9) === 5 ? .74 : 1);
      k.at({ p: S(u), r: [0, s * -16, -s * (66 - 40 * i / n) - 30 * u] }, () => sheet(k, (a, b) => [b * .062 * sin(PI * (.1 + a * .86)) - s * .1 * a * a, a * L, .015 + .07 * a * a], .016, { c: c(i / n), c2: c(min(1, i / n + .16)), nu: 5, nv: 2 }));
    }
    [[.13, 1], [.16, -1], [.19, 1], [.2, -1]].forEach(([u, s]) => { const p = S(u); k.ball([.045, .1, .04], { c: o.down || '#d5f7ee', p: [p[0] + .06 * s, p[1] + .02, p[2]], r: [0, 0, -52 * s] }); });
  });
}
/** 감귤 단면 (앞을 봄, 반지름 r) */
function citrus(k, r, rind, flesh, o = {}) {
  k.at(o, () => { k.cyl(r, r, r * .22, { c: rind, m: 'gloss', r: [90, 0, 0], seg: 26 }); k.cyl(r * .9, r * .9, r * .25, { c: '#fff6dc', r: [90, 0, 0], seg: 26 });
    k.fan(8, () => k.slab([[0, .14 * r], [-.27 * r, .7 * r], [-.18 * r, .82 * r], [.18 * r, .82 * r], [.27 * r, .7 * r]], r * .29, { c: flesh, m: 'gloss', b: 0 })); });
}
/** 유리컵: 안에 든 음료까지 */
function tumbler(k, r, h, c, c2, top, o = {}) {
  k.at(o, () => { k.lathe([[0, .04], [r * .8, .04], [r * .86, h * .3], [r * .955, h * .78], [0, h * .785]], { c, c2, m: 'gloss', seg: 30, sharp: true, crisp: true }); k.cyl(r * .93, r * .93, .012, { c: top, p: [0, h * .787, 0], seg: 28 });
    k.lathe([[r * .965, h * .76], [r, h * .98], [r * .975, h], [r * .94, h * .98], [r * .925, h * .79]], { c: '#9fd4f2', c2: '#d5f0fd', m: 'glass', seg: 30, sharp: true }); k.lathe([[0, 0], [r * .8, 0], [r * .83, .045], [0, .045]], { c: '#c4e4f4', m: 'gloss', seg: 28, sharp: true }); k.ring(r * .97, .013, { c: '#e2f4fd', m: 'gloss', p: [0, h, 0], r: [90, 0, 0], seg: 30 }); k.ring(r * .8, .016, { c: '#c4e4f4', m: 'gloss', p: [0, .02, 0], r: [90, 0, 0], seg: 28 }); });
}
/** 리본 매듭 */
function bow(k, c, dark, o = {}) {
  k.at(o, () => { k.both(s => { k.ring(.12, .036, { c, p: [.135 * s, .05, 0], r: [0, 0, 22 * s], s: [1.15, .78, 2.1], seg: 18, tseg: 8 }); if (o.tails !== false) k.box(.085, .26, .03, { c: dark, p: [.1 * s, -.1, -.02], r: [0, 0, 30 * s] }); }); k.ball([.065, .062, .08], { c: dark, p: [0, .02, .01] }); });
}
/** 꽃 (앞을 봄) */
const flower = (k, c, o = {}) => k.at(o, () => { k.fan(5, () => k.ball([.055, .065, .028], { c, p: [0, .072, 0] })); k.ball([.045, .045, .035], { c: 'yellow', p: [0, 0, .018] }); });
/** 딸기 (꼭지가 위) */
function berry(k, o = {}) {
  k.at(o, () => { k.lathe([[0, 0], [.05, .02], [.1, .1], [.11, .17], [.07, .215], [0, .22]], { c: '#d3202c', c2: '#ff5147', m: 'gloss', seg: 12, n: 7 });
    for (let i = 0; i < 8; i++) { const y = .07 + (i % 3) * .05, r = [.083, .107, .108][i % 3]; k.ball([.008, .012, .006], { c: 'yellow', p: [sin(i * 2.4) * r, y, cos(i * 2.4) * r], r: [0, i * 137.5, 0], seg: 4 }); }
    if (o.top !== false) k.spin(5, () => k.ball([.022, .01, .06], { c: 'green', p: [0, .225, .05], r: [20, 0, 0], seg: 6 })); if (o.top !== false) k.cap(.012, .06, { c: 'green', p: [0, .25, 0] }); });
}
/** 바퀴 (축 = Z) */
const wheel = (k, p, r, w, hub = '#e9eef5') => k.at({ p }, () => { k.ring(r * .74, r * .3, { c: '#3a3644', s: [1, 1, w / (r * .6)], seg: 22, tseg: 8 }); k.cyl(r * .62, r * .62, w * .8, { c: hub, r: [90, 0, 0], seg: 18 }); k.cyl(r * .2, r * .2, w * 1.02, { c: 'gold', r: [90, 0, 0], seg: 10 }); });
/** 동물 머리 한 벌 (critters animal 의 머리와 같은 비율) */
function head(k, o = {}) {
  const R = o.R || [.36, .34, .34], mz = o.muzzle === undefined ? .16 : o.muzzle, sn = o.snout === undefined ? .06 : o.snout;
  k.ball(R, { c: o.c, seg: 28 });
  if (mz) k.ball([mz * 1.12, mz * .78, mz * .7 + sn], { c: o.muzzleC || o.belly || 'cream', p: [0, -.1, .25 + sn * .35] });
  ears(k, o.ear, { R, c: o.earC || o.c, in: o.earIn });
  face(k, { R, eyes: o.eyes, eyeC: o.eyeC, mouth: o.mouth, nose: o.nose, blush: o.blush, gap: o.gap, el: o.el, scale: o.eyeScale, mz: mz ? .25 + sn * .35 + (mz * .7 + sn) * .93 - .335 : 0 });
}
/** 곰인형처럼 앉은 동물: arm(s) = 팔 회전, hand(k, s) 손에 든 것, onHead(k) */
function plush(k, o) {
  const c = o.c, f = o.feet || c, a = o.arm || (s => [-38, 0, 16 * s]);
  k.ball([.29, .33, .26], { c: o.body || c, p: [0, .34, 0] });
  if (o.belly !== (o.body || c)) patch(k, [.29, .33, .26], 0, -3, [44, 44], { c: o.belly || 'cream', p: [0, .34, 0], n: 30 });
  k.both(s => {
    k.ball([.12, .12, .2], { c: f, p: [.2 * s, .12, .2], r: [0, 20 * s, 0] });
    k.at({ p: [.265 * s, .155, .37], r: [-8, 20 * s, 0] }, () => { k.ball([.115, .13, .065], { c: f }); k.ball([.06, .055, .02], { c: o.pad || 'pink', p: [0, -.025, .056] }); [-1, 0, 1].forEach(i => k.ball([.022, .024, .014], { c: o.pad || 'pink', p: [.045 * i, .055 - abs(i) * .012, .055] })); });
    k.at({ p: [.22 * s, .54, .03], r: a(s) }, () => { k.cap(.082, .36, { c: o.arms || c, p: [0, -.13, 0] }); if (o.hand) k.at({ p: [0, -.3, .04] }, () => o.hand(k, s)); });
  });
  k.at({ p: [0, .93, .04], r: o.look || [0, 0, 0] }, () => { head(k, o); if (o.onHead) o.onHead(k); });
}
/** 갈기: 꽃잎처럼 갈라진 도넛 */
function mane(k, R, r, n, o) {
  const g = new THREE.TorusGeometry(R, r, 9, n * 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), q = .6 + .5 * pow(abs(cos(a * n / 2)), .7), X = cos(a) * R, Y = sin(a) * R; p.setXYZ(i, X + (x - X) * q, Y + (y - Y) * q, p.getZ(i) * (.55 + .35 * q)); }
  g.computeVertexNormals(); return k.geo(g, o);
}
/** 수염 */
const whiskers = (k, c = '#ffffff', z = .3) => k.both(s => [-1, 1].forEach(i => k.cap(.0075, .2, { c, p: [.24 * s, -.1 + i * .028, z], r: [0, -28 * s, 90 + 9 * i * s] })));
/** 콧구멍 두 개 */
const nostrils = (k, c, y, z, dx = .06, q = 1) => k.both(s => k.ball([.02 * q, .026 * q, .012], { c, p: [dx * s, y, z] }));
/** 옆으로 뻗은 귀 */
const wideEars = (k, c, i, o = {}) => k.both(s => k.at({ p: [.33 * s, o.y || .1, -.02], r: [0, -14 * s, (o.a === undefined ? -12 : o.a) * s] }, () => { k.ball([.15, .075, .04], { c, p: [.12 * s, 0, 0] }); k.ball([.1, .045, .025], { c: i, p: [.12 * s, 0, .024] }); }));
/** 몸이 긴 동물을 살짝 옆으로 돌려 옆모습도 보이게 */
const TURN = { r: [0, -20, 0] };

/** animal(sit) 의 앞다리를 빼고 그리기: 팔을 따로 붙일 때 */
function noArms(k, fn) {
  const { ball, cap } = k, eq = (a, b) => abs(a - b) < 1e-6;
  k.cap = (r, h, o) => eq(r, .066) && eq(h, .36) ? k : cap(r, h, o);
  k.ball = (r, o) => Array.isArray(r) && r[0] === .075 && r[1] === .055 && r[2] === .09 ? k : ball(r, o);
  fn(); k.cap = cap; k.ball = ball;
}
const M = {
  /* ---------- A ---------- */
  apple(k) {
    k.lathe([[0, .1], [.12, .03], [.24, .02], [.38, .12], [.48, .34], [.485, .54], [.38, .74], [.22, .79], [.09, .73], [0, .64]], { c: '#c9201f', c2: '#ff5d42', m: 'gloss', seg: 36 });
    k.tube([[0, .66, 0], [.01, .82, 0], [.07, .97, 0]], .028, { c: 'brown', r2: .036 });
    leaf(k, .36, .13, { p: [.03, .82, .01], r: [10, 30, -62] });
  },
  ant(k) {
    const R = [.27, .25, .25], c = '#d8432f', d = '#8f2a22';
    k.at({ r: [0, -42, 0] }, () => {
      k.ball([.27, .25, .33], { c: '#b93226', c2: '#f0644a', p: [0, .45, -.5], r: [14, 0, 0], m: 'gloss' });
      k.both(s => patch(k, [.27, .25, .33], 70 * s, 32, [9, 20], { c: '#ff9a7a', p: [0, .45, -.5], r: [14, 0, 0], m: 'gloss' }));
      k.ball([.15, .14, .19], { c, p: [0, .38, -.1], m: 'gloss' }); k.cap(.06, .2, { c: d, p: [0, .4, -.23], r: [90, 0, 0] });
      k.both(s => [[.16, .3], [-.08, -.06], [-.3, -.42]].forEach(([z, fz]) => worm(k, [[.08 * s, .36, z * .6 - .06], [.27 * s, .5, (z + fz) / 2 - .08], [.36 * s, .24, fz * .9 - .1], [.42 * s, .035, fz - .1]], t => .034 - t * .006, { c: d, tseg: 12, seg: 8 })));
      k.at({ p: [0, .56, .2], r: [0, 14, 0] }, () => { k.ball(R, { c, m: 'gloss' }); face(k, { R, scale: 1.45, nose: null, mouth: 'smile', el: 6, gap: 27 });
        k.both(s => { k.tube([[.09 * s, .2, .08], [.17 * s, .4, .1], [.27 * s, .43, .24]], .021, { c: d, seg: 8 }); k.ball(.042, { c: d, p: [.28 * s, .43, .26] }); }); });
    });
  },
  alligator(k) {
    const g = '#46a84a', d = '#2f8a45', b = '#e3ec9b';
    k.at({ r: [0, -48, 0] }, () => {
      worm(k, [[0, .27, .26], [0, .28, 0], [0, .26, -.3], [.02, .19, -.6], [.14, .13, -.86], [.36, .2, -.98], [.5, .44, -.94], [.46, .7, -.86]], t => t < .3 ? .235 - pow(abs(t - .15), 2) * .9 : .215 * pow(1 - (t - .3) / .71, .9) + .012, { c: g, tseg: 26, seg: 16 });
      k.ball([.19, .17, .3], { c: b, p: [0, .2, -.02] });
      for (let i = 0; i < 9; i++) { const t = i / 8, z = .12 - t * .74, y = .5 - t * t * .27; k.both(s => k.cone(.066 - t * .03, .16 - t * .075, { c: d, p: [(.075 - t * .045) * s + max(0, t - .7) * .2, y, z], r: [-14, 0, -8 * s], seg: 8 })); }
      k.both(s => [.2, -.24].forEach(z => { k.cap(.085, .26, { c: g, p: [.24 * s, .15, z], r: [0, 0, 28 * s] }); k.ball([.1, .05, .12], { c: g, p: [.3 * s, .05, z + .05] }); [-1, 0, 1].forEach(i => k.ball([.025, .022, .035], { c: b, p: [(.3 + i * .055) * s, .035, z + .155 - abs(i) * .012] })); }));
      k.at({ p: [0, .44, .3], r: [-2, 12, 0], s: 1.12 }, () => {
        k.ball([.25, .19, .24], { c: g });
        k.box(.34, .1, .56, { c: b, p: [0, -.13, .32], r: [13, 0, 0], b: .05, seg: 3 }); // 아래턱
        k.box(.27, .03, .48, { c: '#d9606a', p: [0, -.08, .325], r: [13, 0, 0], b: .012 });
        k.at({ r: [-6, 0, 0] }, () => { k.box(.36, .15, .6, { c: g, p: [0, .04, .32], b: .07, seg: 4 }); k.both(s => { k.ball([.065, .055, .07], { c: g, p: [.09 * s, .11, .54] }); k.ball([.018, .018, .014], { c: '#1f5a30', p: [.1 * s, .135, .598] }); [0, 1, 2, 3].forEach(i => k.cone(.026, .07, { c: 'white', p: [.155 * s, -.05, .2 + i * .115], r: [180, 0, 0], seg: 7 })); }); [-1, 1].forEach(i => k.cone(.026, .07, { c: 'white', p: [.055 * i, -.05, .598], r: [180, 0, 0], seg: 7 })); });
        k.both(s => { k.ball(.105, { c: g, p: [.12 * s, .17, .06] }); eye(k, [.13 * s, .185, .13], [-6, 12 * s, 0], .95, true); k.ball([.05, .03, .02], { c: 'blush', p: [.195 * s, .01, .17], r: [0, 50 * s, 0] }); });
      });
    });
  },
  astronaut(k) {
    const w = '#f7f9ff', bl = '#4c8fe0';
    k.cyl(.44, .5, .1, { c: '#8f94b8', c2: '#b9bddb', p: [0, .05, 0], seg: 30 }); [[-.28, .2, .1], [.3, .16, .08], [-.12, -.26, .11], [.26, -.2, .07]].forEach(([x, z, r]) => k.ring(r, .02, { c: '#a3a7c9', p: [x, .102, z], r: [90, 0, 0], seg: 14, tseg: 6 }));
    k.at({ p: [0, .13, 0] }, () => {
      k.box(.38, .42, .18, { c: '#dfe4f2', p: [0, .52, -.2], b: .06, seg: 2 }); k.box(.3, .06, .02, { c: bl, p: [0, .6, -.295] }); k.both(s => k.cyl(.04, .04, .06, { c: 'orange', p: [.1 * s, .28, -.2], seg: 12 }));
      kid(k, { top: w, pants: w, shoes: bl, hair: 'brown', pose: 'wave', mouth: 'open', onHand: k => { k.ball(.088, { c: bl, p: [0, .01, 0] }); k.ring(.066, .022, { c: 'orange', p: [0, .1, 0], r: [90, 0, 0], seg: 14, tseg: 8 }); } });
      k.both(s => { k.ring(.082, .024, { c: 'orange', p: [.095 * s, .16, 0], r: [90, 0, 0], seg: 14, tseg: 8 }); });
      k.box(.2, .14, .06, { c: '#dfe4f2', p: [0, .5, .15], r: [-6, 0, 0], b: .025 }); [['red', -.05], ['yellow', 0], ['lime', .05]].forEach(([c, x]) => k.ball([.018, .018, .012], { c, m: 'gloss', p: [x, .52, .185] })); k.box(.12, .025, .01, { c: bl, p: [0, .475, .184] });
      k.ring(.2, .045, { c: 'orange', p: [0, .72, .01], r: [90, 0, 0], tseg: 8, seg: 22 });
      k.at({ p: [0, 1.02, .02], r: [90, 0, 0] }, () => { // 헬멧: 앞이 뚫린 껍데기
        const out = [], inn = []; for (let i = 0; i <= 12; i++) { const a = (180 - i / 12 * 128) * D; out.push([.47 * sin(a), .47 * cos(a)]); inn.unshift([.43 * sin(a), .43 * cos(a)]); }
        k.lathe([...out, ...inn], { c: w, sharp: true, seg: 30 }); k.ring(.36, .035, { c: bl, p: [0, .285, 0], r: [90, 0, 0], tseg: 8, seg: 46 }); });
      k.both(s => k.cyl(.09, .09, .06, { c: 'orange', p: [.46 * s, 1.02, -.03], r: [0, 0, 90], seg: 16 }));
      k.cap(.012, .16, { c: 'gray', p: [.46, 1.16, -.03] }); k.ball(.035, { c: 'red', m: 'gloss', p: [.46, 1.25, -.03] });
    });
  },
  /* ---------- B ---------- */
  bear(k) {
    plush(k, { c: '#a86b3f', belly: '#eec48d', ear: 'round', earIn: '#eec48d', pad: '#eec48d', arm: s => s > 0 ? [-20, 0, 140] : [-42, 0, -14], muzzle: .18, eyeScale: .95 });
    k.ball([.08, .07, .06], { c: '#a86b3f', p: [0, .2, -.27] });
    k.both(s => k.ball([.1, .065, .04], { c: 'red', p: [.09 * s, .625, .245], r: [0, 0, 18 * s] })); k.ball(.04, { c: '#b52f2a', p: [0, .62, .275] });
  },
  banana(k) {
    const one = (a, z, q, t) => k.at({ p: [.3, .92, z], r: [0, a, t], s: q }, () => {
      worm(k, [[0, .02, 0], [-.08, -.12, .0], [-.12, -.42, .0], [-.32, -.73, .0], [-.66, -.86, .0], [-.76, -.86, .0]], t => t < .12 ? .045 + t * .25 : t > .93 ? .045 : t > .72 ? .13 - pow((t - .72) / .21, 1.6) * .08 : .075 + .055 * min(1, (t - .12) / .2), { c: '#ffc21f', c2: '#ffe04a', tseg: 30, seg: 6 });
      k.ball(.046, { c: '#6d4a2c', p: [-.775, -.858, 0] });
    });
    one(-16, .1, .9, -17); one(4, 0, 1, 0); one(24, -.1, .95, 17);
    k.cap(.075, .2, { c: '#a88a2e', c2: '#6d4a2c', p: [.32, .98, -.05], r: [0, 0, -24] });
  },
  bus(k) {
    const y = '#ffc126', n = '#3d4560', gl = { c: '#7ccdf0', c2: '#d6f4ff', m: 'gloss' };
    k.at({ r: [0, -128, 0] }, () => {
      k.box(1.14, .74, .7, { c: '#ffb315', c2: '#ffd34d', p: [-.13, .62, 0], b: .11, seg: 4 }); k.box(.42, .38, .62, { c: '#ffb315', c2: '#ffcf3f', p: [.52, .44, 0], b: .1, seg: 4 });
      k.box(1.36, .1, .66, { c: n, p: [-.02, .27, 0], b: .04 }); k.box(1.16, .035, .715, { c: n, p: [-.13, .49, 0], b: .01 }); k.box(1.0, .05, .5, { c: '#fff1c9', p: [-.13, .985, 0], b: .02 });
      k.box(1.0, .29, .708, { c: n, p: [-.15, .74, 0], b: .05 });
      [0, 1, 2, 3].forEach(i => k.box(.2, .22, .73, { ...gl, p: [-.52 + i * .235, .74, 0], b: .035 }));
      k.box(.03, .3, .56, { ...gl, p: [.437, .76, 0], b: .012 }); k.box(.03, .24, .44, { ...gl, p: [-.698, .76, 0], b: .012 });
      k.box(.03, .16, .34, { c: n, p: [.728, .46, 0], b: .012 }); [-.035, 0.035].forEach(d => k.box(.01, .018, .3, { c: '#aab3c8', p: [.745, .46 + d, 0], b: 0 }));
      k.both(s => { k.ball([.04, .068, .068], { c: '#fff6cf', m: 'gloss', p: [.722, .47, .235 * s] }); k.ball([.03, .035, .05], { c: 'red', m: 'gloss', p: [.42, .945, .2 * s] }); k.ball([.02, .045, .045], { c: 'red', m: 'gloss', p: [-.7, .46, .25 * s] });
        wheel(k, [.46, .17, .3 * s], .17, .13); wheel(k, [-.42, .17, .3 * s], .17, .13); k.tube([[.42, .68, .34 * s], [.5, .7, .42 * s]], .013, { c: n, seg: 6 }); k.ball([.02, .06, .045], { c: n, p: [.5, .7, .43 * s] });
        k.at({ p: [.2, .6, .37 * s] }, () => { k.cyl(.075, .075, .025, { c: 'red', r: [90, 22.5, 0], seg: 8 }); k.box(.09, .02, .032, { c: 'white', b: 0 }); }); });
      k.box(.07, .08, .68, { c: '#e9eef5', p: [.74, .26, 0], b: .03 }); k.box(.07, .08, .68, { c: '#e9eef5', p: [-.7, .26, 0], b: .03 });
    });
  },
  balloon(k) {
    k.lathe([[.02, .5], [.06, .53], [.2, .66], [.35, .9], [.39, 1.12], [.3, 1.36], [.14, 1.46], [0, 1.48]], { c: '#d3202c', c2: '#ff6a55', m: 'gloss', seg: 34 });
    k.cone(.07, .09, { c: '#c21d28', p: [0, .475, 0], seg: 14 }); k.ring(.035, .016, { c: '#a8161f', p: [0, .515, 0], r: [90, 0, 0], seg: 12, tseg: 6 });
    k.ball([.05, .11, .02], { c: '#ffe9e2', m: 'gloss', p: [-.09, 1.22, .345], r: [-26, -14, 16] }); k.ball([.025, .035, .014], { c: '#ffe9e2', m: 'gloss', p: [-.13, 1.03, .362], r: [0, -20, 10] });
    k.tube([[0, .44, 0], [.08, .36, .02], [-.05, .27, 0], [.04, .19, 0], [0, .14, 0]], .016, { c: '#f7f1e6', seg: 6, tseg: 26 });
    k.lathe([[0, 0], [.1, .0], [.125, .05], [.07, .12], [.03, .15], [0, .15]], { c: '#ffb31f', c2: '#ffe05a', m: 'gloss', seg: 18 });
  },
  /* ---------- C ---------- */
  cat(k) {
    const g = '#9aa3b4', d = '#6d7689';
    animal(k, { c: g, belly: '#fdf6ee', pose: 'sit', ear: 'point', tail: 'none', nose: '#ff8fa6', feet: '#fdf6ee', eyes: 'big', eyeC: '#7ecb4f', eyeScale: .95, onHead: k => { whiskers(k); [-1, 0, 1].forEach(i => patch(k, [.36, .34, .34], i * 11, 52 - abs(i) * 3, [2.6, 9], { c: d, n: 12 })); k.both(s => [0, 1].forEach(i => patch(k, [.36, .34, .34], 88 * s, -2 + i * 17, [13, 2.6], { c: d, n: 12 }))); } });
    worm(k, [[.06, .1, -.26], [.34, .08, -.22], [.46, .16, -.08], [.45, .38, -.02], [.37, .52, -.02]], () => .06, { c: g }); k.ball([.066, .075, .066], { c: d, p: [.365, .53, -.02] });
    k.ring(.17, .035, { c: 'red', p: [0, .64, .05], r: [80, 0, 0], seg: 22, tseg: 8 }); k.ball(.045, { c: 'gold', m: 'gloss', p: [0, .6, .235] });
  },
  car(k) {
    const r = '#e23a34', gl = { c: '#74c8ee', c2: '#d9f5ff', m: 'gloss' };
    k.at({ r: [0, -128, 0] }, () => {
      k.box(1.24, .32, .68, { c: '#cf2b2a', c2: '#f0524a', p: [0, .36, 0], b: .15, seg: 5, m: 'gloss' }); k.box(1.1, .1, .62, { c: '#4a4657', p: [0, .2, 0], b: .04 });
      k.slab([[-.42, 0], [.32, 0], [.16, .3], [-.3, .3]], .52, { ...gl, p: [-.06, .47, 0], b: .05 });
      k.box(.52, .09, .56, { c: '#f0524a', p: [-.125, .8, 0], b: .042, seg: 3, m: 'gloss' });
      k.both(s => { [[.29, .47, .13, .79], [-.09, .47, -.09, .79], [-.52, .47, -.36, .79]].forEach(([a, b, c, d]) => k.tube([[a, b, .262 * s], [c, d, .25 * s]], .026, { c: r, seg: 6, tseg: 2, m: 'gloss' }));
        wheel(k, [.38, .17, .3 * s], .17, .13); wheel(k, [-.38, .17, .3 * s], .17, .13);
        k.ball([.05, .075, .075], { c: '#fff6cf', m: 'gloss', p: [.59, .4, .21 * s] }); k.ring(.075, .016, { c: '#e9eef5', p: [.595, .4, .21 * s], r: [0, 90, 0], seg: 16, tseg: 6 }); k.ball([.03, .045, .06], { c: '#ffb03a', m: 'gloss', p: [-.61, .4, .23 * s] });
        k.box(.09, .025, .02, { c: '#e9eef5', p: [-.12, .43, .345 * s], b: .008 }); k.ball([.05, .035, .03], { c: r, m: 'gloss', p: [.24, .53, .32 * s] }); });
      k.box(.07, .07, .6, { c: '#e9eef5', p: [.62, .24, 0], b: .032 }); k.box(.07, .07, .6, { c: '#e9eef5', p: [-.62, .24, 0], b: .032 });
      k.box(.02, .06, .2, { c: '#4a4657', p: [.625, .36, 0], b: .008 }); k.box(.44, .02, .1, { c: 'white', p: [-.125, .845, 0], b: .008 });
    });
  },
  cake(k) {
    k.lathe([[0, 0], [.2, 0], [.24, .04], [.5, .08], [.56, .13], [.5, .12], [0, .1]], { c: '#7cc4ec', c2: '#b5e2fa', seg: 34, m: 'gloss' });
    k.cyl(.43, .43, .36, { c: '#f3b56b', p: [0, .3, 0], seg: 36 }); k.cyl(.438, .438, .05, { c: '#ff8fb3', p: [0, .26, 0], seg: 36 }); k.cyl(.438, .438, .04, { c: '#fff3df', p: [0, .19, 0], seg: 36 });
    k.lathe([[.45, .42], [.465, .46], [.455, .51], [.41, .535], [0, .54]], { c: '#fff3df', seg: 36 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; k.cap(.05, .16 + (i * 5 % 4) * .035, { c: '#fff3df', p: [sin(a) * .425, .43 - (i * 5 % 4) * .016, cos(a) * .425], seg: 8 }); }
    k.spin(7, () => { berry(k, { p: [0, .74, .31], r: [180, 0, 0], s: .95, top: false }); k.ball([.095, .045, .095], { c: '#ffd9e4', p: [0, .55, .31] }); });
    [['sky', -.1, .02], ['yellow', .06, .08], ['#7ed07e', .05, -.1]].forEach(([c, x, z]) => { k.cyl(.03, .03, .34, { c, p: [x, .7, z], seg: 12 }); [.62, .7, .78].forEach(y => k.ring(.028, .008, { c: 'white', p: [x, y, z], r: [72, 0, 0], seg: 10, tseg: 4 })); k.lathe([[0, 0], [.035, .04], [.03, .08], [0, .14]], { c: '#ff8a1f', c2: '#ffe45c', m: 'glow', p: [x, .88, z], seg: 12 }); });
  },
  cow(k) {
    const B = [.3105, .2857, .46], w = '#fffaf2', d = '#3b3542';
    k.at(TURN, () => animal(k, { c: w, belly: '#ffe9df', ear: 'none', fat: 1.15, len: .46, tail: 'none', feet: d, muzzle: .21, muzzleC: '#ffb3bd', snout: .05, nose: null, el: 8,
      onBody: k => { [[95, 30, 30], [40, 62, 18], [150, 5, 22], [-70, 35, 30], [-140, 30, 24], [78, -28, 14]].forEach(([a, e, s]) => patch(k, B, a, e, s, { c: d, wob: .22, n: 22 })); k.ball([.1, .075, .11], { c: '#ffb3bd', p: [0, -.27, -.1] }); k.both(s => k.cap(.022, .07, { c: '#ff96a6', p: [.045 * s, -.345, -.07] })); worm(k, [[0, .06, -.45], [.08, .02, -.58], [.16, -.12, -.6]], () => .025, { c: w, seg: 8 }); k.ball([.05, .085, .05], { c: d, p: [.17, -.18, -.6] }); },
      onHead: k => { wideEars(k, d, '#ffb3bd'); patch(k, [.36, .34, .34], 36, 22, [25, 30], { c: d, wob: .14, n: 22, lift: .008 }); nostrils(k, '#c9606f', -.07, .425, .08); k.both(s => k.tube([[.17 * s, .27, 0], [.27 * s, .38, .01], [.24 * s, .5, .03]], .05, { c: '#f3d9a6', r2: .02, seg: 8 })); k.ball([.12, .07, .1], { c: w, p: [0, .33, .06] }); } }));
    k.at(TURN, () => { k.ring(.2, .03, { c: 'red', p: [0, .56, .29], r: [62, 0, 0], seg: 20, tseg: 6 }); k.at({ p: [0, .43, .47] }, () => { k.cyl(.035, .07, .1, { c: 'gold', m: 'gloss', seg: 14 }); k.ball(.025, { c: 'brown', p: [0, -.055, 0] }); }); });
  },
  /* ---------- D ---------- */
  dog(k) {
    k.at(TURN, () => { animal(k, { c: '#c98a4e', belly: '#ffe9c9', ear: 'none', tail: 'none', feet: '#ffe9c9', mouth: 'none', muzzle: .19, snout: .08,
      onHead: k => { k.both(s => k.ball([.09, .23, .13], { c: '#8a5230', p: [.36 * s, .06, .0], r: [0, 0, 16 * s] })); k.ball([.06, .1, .025], { c: '#ff7f8e', p: [0, -.24, .37], r: [-24, 0, 0] }); k.box(.008, .1, .01, { c: '#d95a6c', p: [0, -.235, .398], r: [-24, 0, 0], b: 0 }); patch(k, [.36, .34, .34], 30, 14, [19, 24], { c: '#8a5230', lift: .008, wob: .05 }); },
      onBody: k => patch(k, [.27, .248, .42], 120, 45, 30, { c: '#8a5230', wob: .12 }) });
      worm(k, [[0, .5, -.44], [.02, .62, -.56], [.02, .8, -.54]], t => .06 - t * .012, { c: '#8a5230' }); k.ball(.055, { c: '#ffe9c9', p: [.02, .82, -.535] });
      k.ring(.19, .035, { c: 'blue', p: [0, .52, .28], r: [64, 0, 0], seg: 20, tseg: 8 }); k.cyl(.05, .05, .02, { c: 'gold', m: 'gloss', p: [0, .42, .455], r: [70, 0, 0], seg: 14 }); });
  },
  duck(k) {
    const y = '#ffce2e', o = '#ff8a2b';
    k.at(TURN, () => {
      k.ball([.33, .29, .42], { c: '#ffbe1f', c2: '#ffdd57', p: [0, .42, -.06], r: [-8, 0, 0] });
      worm(k, [[0, .46, -.36], [0, .56, -.5], [0, .7, -.56]], t => .16 * (1 - t) + .02, { c: y });
      k.both(s => { k.at({ p: [.31 * s, .46, -.06], r: [0, 8 * s, -10 * s] }, () => { k.ball([.055, .16, .25], { c: '#ffb51a', r: [10, 0, 0] }); k.ball([.045, .08, .14], { c: '#ffb51a', p: [.01 * s, .05, -.2], r: [40, 0, 0] }); });
        k.cap(.04, .2, { c: o, p: [.13 * s, .12, .02] }); [-26, 0, 26].forEach(a => k.ball([.045, .025, .1], { c: o, p: [.13 * s + sin(a * D) * .06, .025, .09], r: [0, a, 0] })); });
      k.at({ p: [0, .93, .2] }, () => { const R = [.33, .32, .32]; k.ball(R, { c: y, seg: 28 }); face(k, { R, nose: null, mouth: 'none', el: 8, gap: 30, scale: 1.05 });
        k.ball([.16, .045, .17], { c: o, p: [0, -.05, .36], r: [-8, 0, 0], m: 'gloss' }); k.ball([.13, .035, .13], { c: '#e56a1c', p: [0, -.095, .34], r: [10, 0, 0], m: 'gloss' }); nostrils(k, '#b9500f', -.012, .4, .035, .5);
        k.tube([[0, .3, 0], [.01, .4, -.02], [.05, .44, -.05]], .028, { c: y, r2: .012, seg: 8 }); k.tube([[-.03, .3, -.02], [-.05, .37, -.05], [-.05, .4, -.09]], .024, { c: y, r2: .01, seg: 8 }); });
    });
  },
  drum(k) {
    const r = '#e23b36';
    k.cyl(.45, .45, .5, { c: '#c92c2c', c2: '#ef554a', p: [0, .32, 0], seg: 40, m: 'gloss' });
    [.09, .55].forEach(y => k.lathe([[.44, y - .05], [.49, y - .045], [.5, y], [.49, y + .045], [.44, y + .05]], { c: '#ffc62e', m: 'gloss', seg: 40, sharp: true }));
    k.lathe([[.45, .59], [.42, .615], [.2, .625], [0, .628]], { c: '#fff1d6', seg: 36 }); k.cyl(.44, .44, .02, { c: '#fff1d6', p: [0, .05, 0], seg: 32 });
    const n = 8; for (let i = 0; i < n * 2; i++) { const p = q => { const a = q / (n * 2) * 2 * PI; return [sin(a) * .462, q % 2 ? .15 : .49, cos(a) * .462]; }; const a = p(i), b = p(i + 1), m = [(a[0] + b[0]) * .51, .32, (a[2] + b[2]) * .51]; k.tube([a, m, b], .016, { c: '#fff4de', seg: 6, tseg: 4 }); k.ball(.036, { c: 'gold', m: 'gloss', p: a }); }
    [[-1, 0], [1, .05]].forEach(([s, y]) => k.at({ p: [0, .665 + y, .03], r: [0, s > 0 ? 38 : 180 - 24, 0] }, () => { k.cap(.032, .92, { c: '#d9964f', r: [0, 0, 90 + 1.5 * s] }); k.ball([.085, .066, .066], { c: '#f0b56c', p: [-.45, .012, 0] }); }));
  },
  door(k) {
    const arch = (w, h) => s => { s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.absarc(0, h, w, 0, PI, false); s.lineTo(-w, 0); };
    k.slab(arch(.42, .78), .16, { c: '#d9c7b4', c2: '#f4e6d4', p: [0, .1, 0], b: .03, seg: 20 });
    for (let i = 0; i < 9; i++) { const a = i * 20 + 10; k.box(.12, .13, .2, { c: i === 4 ? '#ff9a5c' : i % 2 ? '#b9a390' : '#cdb8a4', p: [cos(a * D) * .43, .88 + sin(a * D) * .43, 0], r: [0, 0, a], b: .03 }); }
    k.both(s => [0, 1, 2, 3, 4].forEach(i => k.box(.12, .15, .2, { c: i % 2 ? '#cdb8a4' : '#b9a390', p: [.43 * s, .185 + i * .158, 0], b: .03 })));
    k.slab(arch(.345, .78), .19, { c: '#a9622f', c2: '#cf8443', p: [0, .1, 0], b: .015, seg: 20 });
    [-.2, -.068, .068, .2].forEach(x => k.box(.012, 1.0 + (abs(x) < .1 ? .1 : -.02), .194, { c: '#7f451f', p: [x, .6 + (abs(x) < .1 ? .03 : 0), 0], b: 0 }));
    k.both(z => { [.3, .76].forEach(y => { k.box(.36, .055, .025, { c: '#565a68', p: [-.15, y, .1 * z], b: .01 }); k.ball([.04, .04, .02], { c: '#565a68', p: [.04, y, .1 * z] }); });
      k.cyl(.095, .095, .02, { c: '#7f451f', p: [0, .97, .1 * z], r: [90, 0, 0], seg: 22 }); k.cyl(.075, .075, .03, { c: '#ffd968', m: 'gloss', p: [0, .97, .1 * z], r: [90, 0, 0], seg: 22 }); k.box(.014, .15, .04, { c: '#7f451f', p: [0, .97, .1 * z], b: 0 }); k.box(.15, .014, .04, { c: '#7f451f', p: [0, .97, .1 * z], b: 0 });
      k.cyl(.052, .052, .02, { c: '#d9a520', m: 'gloss', p: [.23, .55, .1 * z], r: [90, 0, 0], seg: 16 }); k.ball(.055, { c: '#ffc93a', m: 'gloss', p: [.23, .55, .155 * z] }); });
    k.box(1.06, .1, .46, { c: '#b9a390', c2: '#cdb8a4', p: [0, .05, .06], b: .03 }); k.box(.62, .035, .2, { c: '#4fae62', p: [0, .112, .18], b: .015 });
  },
  /* ---------- E ---------- */
  egg(k) {
    k.lathe([[0, 0], [.2, .005], [.24, .04], [.14, .1], [.1, .17], [.2, .24], [.31, .34], [.335, .43], [.31, .435], [.28, .36], [0, .3]], { c: '#4aa7e2', c2: '#8fd4f7', m: 'gloss', seg: 32 });
    for (let i = 0; i < 10; i++) { const a = i * 36 * D; k.ball([.035, .035, .014], { c: 'white', p: [sin(a) * .3, .345, cos(a) * .3], r: [-26, i * 36, 0] }); }
    k.lathe([[0, .3], [.2, .32], [.33, .46], [.37, .66], [.32, .9], [.2, 1.08], [.09, 1.145], [0, 1.155]], { c: '#f7c9a0', c2: '#fffaf0', m: 'gloss', seg: 34, n: 24 });
    [[24, .74, .017], [48, .6, .022], [-14, .62, .02], [-34, .78, .013], [70, .7, .014], [160, .7, .02], [200, .58, .018], [120, .82, .014], [250, .75, .02]].forEach(([a, y, r]) => { const R = y < .66 ? .365 : .355 - (y - .7) * .1; k.ball([r, r * 1.1, .006], { c: '#e0a273', p: [sin(a * D) * R, y, cos(a * D) * R], r: [0, a, 0] }); });
  },
  elephant(k) {
    const g = '#94a8c4', d = '#7a8fae', pk = '#ffb3c0';
    k.at({ r: [0, -14, 0] }, () => animal(k, { c: g, belly: '#aebfd6', ear: 'none', tail: 'none', fat: 1.3, len: .36, legs: .2, muzzle: 0, nose: null, mouth: 'none', el: 10, gap: 27, head: 1.22,
      onBody: k => { worm(k, [[0, .08, -.34], [.03, .0, -.46], [.05, -.14, -.48]], () => .022, { c: g, seg: 8 }); k.ball([.035, .06, .035], { c: d, p: [.05, -.17, -.48] });
        k.both(s => [.2016, -.2016].forEach(z => [-1, 0, 1].forEach(i => k.ball([.03, .034, .016], { c: '#f4ecdf', p: [.218 * s + i * .055, -.405, z + .105 - abs(i) * .014], r: [0, i * 22, 0] })))); },
      onHead: k => { k.both(s => k.at({ p: [.29 * s, .06, -.06], r: [0, -24 * s, -6 * s] }, () => { k.ball([.27, .3, .05], { c: g, p: [.2 * s, -.02, 0] }); k.ball([.2, .225, .035], { c: pk, p: [.21 * s, -.035, .026] }); }));
        worm(k, [[0, -.06, .27], [0, -.14, .4], [0, -.29, .46], [.0, -.37, .58], [.0, -.28, .72], [.0, -.1, .74]], t => .112 - t * .05, { c: g, c2: '#a7b9d2', tseg: 24, seg: 14 }); k.ball([.045, .02, .045], { c: pk, p: [0, -.057, .74], r: [4, 0, 0] });
        k.both(s => k.ring(.05, .011, { c: 'ink', arc: 120, r: [0, 40 * s, 210], p: [.17 * s, -.12, .285], seg: 8 }));
        k.tube([[0, .33, 0], [.02, .4, .02]], .018, { c: d, r2: .006, seg: 6 }); k.tube([[-.03, .33, 0], [-.06, .4, 0]], .018, { c: d, r2: .006, seg: 6 }); } }));
  },
  elf(k) {
    const g = '#3fa653', dg = '#2b7f45';
    kid(k, { top: g, pants: '#e8c08a', shoes: dg, hair: '#e08a3a', hairStyle: 'bob', pose: 'wave', mouth: 'smile', onHand: k => k.ball(.07, { c: 'skin', p: [0, .02, 0] }), onHead: k => {
      k.both(s => k.at({ p: [.32 * s, .0, .05], r: [0, -20 * s, -62 * s] }, () => { k.cone(.1, .34, { c: 'skin', p: [0, .15, 0], s: [1, 1, .45], seg: 14 }); k.cone(.055, .22, { c: '#ff9f8f', p: [0, .11, .028], s: [1, 1, .4], seg: 10 }); }));
      k.at({ p: [0, .19, -.03], r: [-10, 0, 0] }, () => { worm(k, [[0, 0, 0], [0, .2, -.02], [.05, .42, -.04], [.22, .55, -.02], [.36, .46, .02]], t => .362 * pow(1 - t, .85) + .02, { c: g, c2: '#5cc56a', tseg: 24, seg: 22, caps: false }); k.ring(.35, .068, { c: 'red', p: [0, .0, 0], r: [90, 0, 0], tseg: 10, seg: 28 }); k.ball(.065, { c: 'gold', m: 'gloss', p: [.38, .43, .02] }); }); } });
    k.cyl(.17, .27, .2, { c: g, p: [0, .37, 0], seg: 22 }); k.spin(8, () => k.cone(.09, .13, { c: g, p: [0, .245, .215], r: [180, 0, 0], s: [1, 1, .4], seg: 8 }));
    k.ring(.195, .032, { c: '#6d4427', p: [0, .47, 0], r: [90, 0, 0] }); k.box(.085, .075, .03, { c: 'gold', m: 'gloss', p: [0, .47, .222] });
    k.spin(7, () => k.cone(.07, .13, { c: 'red', p: [0, .665, .15], r: [140, 0, 0], s: [1, 1, .45], seg: 8 }));
    k.both(s => { k.tube([[.095 * s, .05, .14], [.1 * s, .05, .22], [.1 * s, .12, .26], [.1 * s, .15, .22]], .042, { c: dg, r2: .02, seg: 8 }); k.ball(.03, { c: 'gold', m: 'gloss', p: [.1 * s, .16, .21] }); });
  },
  envelope(k) {
    // 뚜껑이 열린 봉투: 안쪽 주머니와 살짝 나온 편지지
    const E = '#5fb4ee', E2 = '#a9defc', w = '#ffffff';
    k.at({ p: [0, .02, 0], r: [-12, 0, 0] }, () => {
      k.box(1.24, .8, .05, { c: E, c2: E2, p: [0, .4, -.05], b: .02 });
      // 열린 뚜껑 (안쪽은 무늬 종이)
      k.at({ p: [0, .79, -.055], r: [-9, 0, 0] }, () => {
        const flap = q => s => { s.moveTo(-.61 * q, 0); s.lineTo(.61 * q, 0); s.lineTo(.09 * q, .5 * q); s.quadraticCurveTo(0, .57 * q, -.09 * q, .5 * q); s.closePath(); };
        k.slab(flap(1), .05, { c: E, c2: E2, b: .018 }); k.slab(flap(.84), .02, { c: '#ff8f7d', c2: '#ffb39b', p: [0, .008, .028], b: .004 });
        [[-.3, .075], [-.1, .075], [.1, .075], [.3, .075], [-.2, .19], [0, .19], [.2, .19], [-.1, .3], [.1, .3], [0, .39]].forEach(([x, y]) => k.ball([.026, .026, .008], { c: '#fff3dc', p: [x, y, .04] }));
      });
      k.box(1.14, .3, .02, { c: '#ff8f7d', p: [0, .64, -.018], b: .004 });
      // 편지지
      k.box(1.02, .76, .024, { c: '#ffffff', c2: '#ffffff', p: [.01, .47, .012], r: [0, 0, -2], b: .008 });
      // 앞주머니: 옆 날개 두 장 위에 아래 날개
      k.both(s => k.slab([[.62 * s, .02], [.62 * s, .79], [.02 * s, .5], [.02 * s, .3]], .04, { c: '#6dbdf1', c2: '#9ad6fa', p: [0, 0, .045], b: .014 }));
      k.slab(s => { s.moveTo(-.61, 0); s.lineTo(.61, 0); s.lineTo(.08, .5); s.quadraticCurveTo(0, .56, -.08, .5); s.closePath(); }, .045, { c: '#8bcdf7', c2: '#c4e9ff', p: [0, .005, .075], b: .018 });
      k.tube([[-.59, .02, .1], [-.08, .505, .1], [0, .538, .1], [.08, .505, .1], [.59, .02, .1]], .011, { c: w, seg: 6, tseg: 24 }); k.both(s => k.tube([[.6 * s, .775, .068], [.06 * s, .515, .07]], .01, { c: w, seg: 6, tseg: 2 }));
      k.box(.22, .24, .02, { c: '#ff7a5c', p: [-.42, .6, -.082], b: .006 }); k.star(.07, .02, { c: 'yellow', p: [-.42, .6, -.096], r: [0, 180, 0] }); [.42, .33, .24].forEach((y, i) => k.box(.5 - i * .08, .03, .015, { c: w, p: [.04 + i * .04, y, -.08], b: .006 }));
    });
  },
  /* ---------- F ---------- */
  fish(k) {
    const o = '#ff8420', f = '#ffc233', R = [.3, .4, .5];
    k.at({ r: [0, -52, 0], p: [0, .015, 0] }, () => {
      k.ball(R, { c: '#ff7a1a', c2: '#ffa63f', p: [0, .5, 0], m: 'gloss' }); k.ball([.2, .25, .4], { c: '#ffe3b0', p: [0, .37, .035] });
      worm(k, [[0, .5, -.36], [0, .52, -.58]], t => .19 - t * .115, { c: o, m: 'gloss' });
      [1, -1].forEach(s => sheet(k, (u, v) => { const w = .19 * pow(sin(PI * min(1, .2 + u * .74)), .7); return [0, .52 + s * (u * .36) + v * w * .6, -.5 - u * .36 + v * w * .75 * s]; }, .05, { c: f, c2: '#ff9a2e', nu: 12, nv: 6 }));
      sheet(k, (u, v) => [0, .82 + (v + 1) / 2 * .22 * pow(sin(PI * (.12 + u * .82)), .6) - abs(u - .4) * .12, .22 - u * .5 - (v + 1) * .06], .04, { c: '#ff9a2e', c2: f, nu: 10 });
      sheet(k, (u, v) => [0, .16 - (v + 1) / 2 * .13 * sin(PI * (.1 + u * .85)), .1 - u * .32 - (v + 1) * .05], .035, { c: f });
      k.both(s => { k.at({ p: [.27 * s, .4, .08], r: [0, 0, 0] }, () => sheet(k, (u, v) => [s * (.02 + u * .16), -u * .1 + v * .12 * sin(PI * (.15 + .75 * u)), -u * .26], .03, { c: f, c2: '#ffdf7a', nu: 7 }));
        [[118, 8], [104, -14], [104, 26], [132, 26], [132, -10]].forEach(([a, e]) => { const p = on(R, a * s, e, 1.0); k.ring(.06, .012, { c: '#ffd08a', arc: 180, p: [p[0], p[1] + .5, p[2]], r: [0, a * s, s * 90 + (s < 0 ? 180 : 180)], seg: 8, tseg: 5 }); }); });
      k.at({ p: [0, .5, 0] }, () => { k.both(s => { eye(k, on(R, 42 * s, 14, .98), [-10, 50 * s, 0], 1.25, true); k.ball([.055, .035, .018], { c: '#ff6f61', p: on(R, 46 * s, -14, .985), r: [0, 50 * s, 0] }); }); k.ring(.075, .032, { c: '#ff6f4a', p: [0, -.06, .485], r: [8, 0, 0], s: [1, .75, 1], seg: 16 }); k.ball([.06, .04, .02], { c: '#8f2a22', p: [0, -.06, .48] }); });
    });
    k.lathe([[.48, 0], [.46, .05], [.28, .1], [0, .12]], { c: '#e8bf74', c2: '#ffe0a0', seg: 26, n: 8 });
    [[.02, -.3], [.14, -.34]].forEach(([x, z]) => worm(k, [[x, .02, z], [x + .05, .3, z], [x - .03, .6, z], [x + .05, .86 + x, z - .02]], t => .05 * (1 - t) + .014, { c: '#2f9b5a', c2: '#6fd07a', seg: 8, tseg: 14 }));
    [[.22, .24, .06, '#ff8fb3'], [.1, .33, .04, '#ffffff'], [-.3, .22, .045, '#8fd4f7']].forEach(([x, z, r, c]) => k.ball([r, r * .7, r], { c, p: [x, .08, z], m: 'gloss' }));
  },
  frog(k) {
    const g = '#58bf45', b = '#e8f2a0', d = '#3a9a3c', R = [.4, .27, .33];
    k.cyl(.62, .6, .05, { c: '#2f8d54', c2: '#49ae62', p: [0, .025, 0], seg: 36 }); k.spin(7, i => i && k.box(.02, .012, .5, { c: '#86d483', p: [0, .053, .3], b: 0 }));
    k.at({ p: [0, .05, -.02], r: [0, -10, 0] }, () => {
      k.ball([.34, .3, .33], { c: g, p: [0, .28, -.06] }); patch(k, [.34, .3, .33], 0, -12, [46, 52], { c: b, p: [0, .28, -.06], n: 30 });
      k.both(s => { k.ball([.13, .15, .24], { c: g, p: [.32 * s, .16, -.1], r: [0, 24 * s, 0] }); k.at({ p: [.42 * s, .03, .12], r: [0, 26 * s, 0] }, () => { k.ball([.08, .035, .13], { c: g }); [-26, 0, 26].forEach(a => k.ball([.036, .03, .05], { c: '#8adf6a', p: [sin(a * D) * .13, 0, .06 + cos(a * D) * .08] })); });
        k.cap(.06, .32, { c: g, p: [.17 * s, .17, .22], r: [-6, 0, 6 * s] }); [-28, 0, 28].forEach(a => k.ball([.034, .028, .06], { c: '#8adf6a', p: [.185 * s + sin(a * D) * .06, .025, .24 + cos(a * D) * .06], r: [0, a, 0] })); });
      k.at({ p: [0, .66, .06] }, () => {
        k.ball(R, { c: g }); k.ball([.33, .15, .25], { c: b, p: [0, -.12, .085] });
        k.both(s => { k.ball([.15, .15, .14], { c: g, p: [.21 * s, .22, .03] }); eye(k, [.215 * s, .235, .13], [-4, 8 * s, 0], 1.3, true); k.ball([.06, .036, .018], { c: '#ff9d9d', p: on(R, 48 * s, -8, .99), r: [0, 48 * s, 0] }); k.ball([.012, .012, .008], { c: d, p: [.035 * s, .06, .328] }); });
        k.tube([[-.25, -.015, .245], [-.15, -.075, .3], [0, -.1, .335], [.15, -.075, .3], [.25, -.015, .245]], .015, { c: '#2c5a2c', seg: 6, tseg: 18 }); });
      [[95, 28], [140, 40], [200, 30], [250, 34]].forEach(([a, e]) => patch(k, [.34, .3, .33], a, e, 12, { c: d, p: [0, .28, -.06] }));
    });
    k.at({ p: [.4, .06, .3] }, () => { k.spin(6, () => k.ball([.045, .025, .1], { c: '#ffa6c4', p: [0, .045, .075], r: [-34, 0, 0] })); k.ball(.045, { c: 'yellow', p: [0, .06, 0] }); });
  },
  fox(k) {
    const o = '#f07c2e', w = '#fff6ea', d = '#4a3038';
    animal(k, { c: o, belly: w, pose: 'sit', ear: 'none', tail: 'none', feet: d, snout: .13, muzzle: .14, el: 6, gap: 27, blush: null, onHead: k => {
      k.both(s => { k.at({ p: [.22 * s, .27, 0], r: [-4, 0, -16 * s] }, () => { k.cone(.145, .34, { c: o, p: [0, .1, 0], s: [1, 1, .55], seg: 16 }); k.cone(.095, .23, { c: d, p: [0, .075, .042], s: [1, 1, .5], seg: 12 }); }); patch(k, [.36, .34, .34], 50 * s, -24, [30, 24], { c: w, n: 20, rot: -20 * s }); k.ball([.13, .09, .1], { c: w, p: [.27 * s, -.18, .12], r: [0, 40 * s, 24 * s] }); }); } });
    worm(k, [[.06, .1, -.22], [.36, .12, -.26], [.6, .3, -.16], [.64, .56, -.06], [.56, .74, -.04]], t => .05 + .15 * sin(PI * min(.86, t * .92 + .03)), { c: o, tseg: 22, seg: 18, caps: false });
    worm(k, [[.6, .66, -.045], [.56, .76, -.04], [.49, .87, -.03], [.41, .95, -.02]], t => .145 * pow(1 - t, .7) + .008, { c: w, seg: 18, tseg: 14 });
  },
  feather(k) {
    const C = ['#16b39f', '#22a9da', '#4a80ec', '#7e63e6', '#b85bdc', '#f25fae'], c = t => { const x = t * 4.99, i = Math.floor(x); return '#' + new THREE.Color(C[i]).lerp(new THREE.Color(C[i + 1]), x - i).getHexString(); };
    k.at({ r: [0, 14, -16], p: [-.2, .05, 0] }, () => plume(k, c));
    k.lathe([[.2, 0], [.21, .05], [.13, .1], [0, .11]], { c: '#ffb74a', c2: '#ffd98a', p: [-.2, 0, 0], seg: 22, m: 'gloss' });
  },
  /* ---------- G ---------- */
  goat(k) {
    const w = '#f8efe2', t = '#c9a27e', d = '#6d5140', TT = { r: [0, -24, 0] };
    k.at(TT, () => animal(k, { c: w, belly: '#ead7bf', ear: 'none', tail: 'none', feet: d, legs: .27, muzzle: .17, snout: .09, muzzleC: '#eed6bd', nose: '#e58a8a',
      onBody: k => { k.ball([.05, .09, .06], { c: w, p: [0, .14, -.42], r: [-30, 0, 0] }); patch(k, [.27, .2484, .42], 100, 42, 34, { c: t, wob: .12 }); patch(k, [.27, .2484, .42], -110, 30, 26, { c: t, wob: .12 }); },
      onHead: k => { wideEars(k, w, '#ffb9b9', { a: -22, y: .04 }); k.both(s => { worm(k, [[.13 * s, .26, .06], [.17 * s, .46, .02], [.21 * s, .58, -.14], [.24 * s, .54, -.32], [.25 * s, .42, -.38]], q => .068 * (1 - q) + .016, { c: '#8a6a4e', c2: '#b08a66', tseg: 18, seg: 10 }); });
        worm(k, [[0, -.2, .3], [0, -.33, .36], [.01, -.47, .4]], q => .075 * (1 - q) + .008, { c: '#fffaf0', seg: 10 }); k.ball([.1, .075, .09], { c: '#fffaf0', p: [0, .31, .1] }); k.ball([.07, .06, .07], { c: '#fffaf0', p: [.08, .3, .13] }); } }));
    k.at(TT, () => { k.ring(.19, .032, { c: '#38a88e', p: [0, .57, .27], r: [66, 0, 0] }); k.ball(.055, { c: 'gold', m: 'gloss', p: [.0, .47, .435] }); });
  },
  gift(k) {
    const r = '#ff5a5f', y = '#ffd23f';
    k.box(.86, .66, .86, { c: '#22a89c', c2: '#3fc9b8', p: [0, .33, 0], b: .05, seg: 3 }); k.box(.96, .2, .96, { c: '#35bfb0', c2: '#5fdccc', p: [0, .7, 0], b: .05, seg: 3 });
    k.box(.2, .665, .875, { c: y, p: [0, .333, 0], b: .02 }); k.box(.875, .665, .2, { c: y, p: [0, .333, 0], b: .02 }); k.box(.2, .21, .978, { c: '#ffdf6a', p: [0, .702, 0], b: .03 }); k.box(.978, .21, .2, { c: '#ffdf6a', p: [0, .702, 0], b: .03 });
    [0, 90, 180, 270].forEach(a => k.at({ r: [0, a, 0] }, () => [[-.27, .2], [.27, .2], [-.27, .45], [.27, .45]].forEach(([x, Y]) => k.ball([.045, .045, .014], { c: '#d5fff5', p: [x, Y, .43] }))));
    k.at({ p: [0, .9, 0] }, () => { [35, 125].forEach((a, i) => k.at({ r: [0, a, 0], s: 1 - i * .12, p: [0, i * .02, 0] }, () => k.both(s => k.ring(.15, .035, { c: r, p: [.19 * s, .09, 0], r: [0, 0, 24 * s], s: [1.15, .75, 2.6], seg: 20 })))); k.ball([.1, .09, .1], { c: '#e0444c', p: [0, .06, 0] });
      [10, 150, 260].forEach(a => k.at({ r: [0, a, 0] }, () => sheet(k, (u, v) => [v * .06, .0 + .05 * sin(PI * u) - u * u * .05, .1 + u * .34], .016, { c: '#e0444c', flat: true, nu: 6, nv: 1 }))); });
  },
  grapes(k) {
    const rows = [[1, 0, .1], [3, .11, .26], [5, .2, .43], [7, .27, .6], [6, .24, .77]], rr = [0, 40, 10, 24, 0];
    rows.forEach(([n, R, y], i) => { for (let j = 0; j < n; j++) { const a = (j / n * 360 + rr[i]) * D, t = (j * 7 + i * 3) % 3; k.ball(.125, { c: ['#5a2f9e', '#6a36b0', '#4d2a90'][t], c2: ['#a66ee6', '#b57bee', '#9360d8'][t], m: 'gloss', p: [sin(a) * R, y + (t - 1) * .012, cos(a) * R], seg: 14 }); } });
    k.ball([.2, .28, .2], { c: '#4d2a90', p: [0, .55, 0] });
    worm(k, [[0, .82, 0], [.01, 1.0, 0], [.09, 1.12, 0]], t => .03 + t * .012, { c: '#8a6a3a' });
    [[-.02, .9, .06, 40, 62], [.04, .92, -.02, -8, -58]].forEach(([x, y, z, ry, rz], i) => k.at({ p: [x, y, z], r: [26, ry, rz], s: i ? .8 : 1 }, () => [[0, .36, .13], [52, .27, .1], [-52, .27, .1]].forEach(([a, l, w], j) => leaf(k, l, w, { p: [0, .02, j ? 0 : .012], r: [0, 0, a], c: '#3a9a48', c2: '#74c95a', nu: 7 }))));
    k.tube([[.03, .96, .02], [.16, 1.0, .1], [.22, .93, .14], [.17, .89, .15], [.16, .95, .16], [.24, .97, .17]], .012, { c: '#74c95a', seg: 6, tseg: 24 });
  },
  guitar(k) {
    const sh = q => s => { s.moveTo(0, -.42 * q); s.bezierCurveTo(.42 * q, -.42 * q, .46 * q, .0, .27 * q, .1 * q); s.bezierCurveTo(.2 * q, .15 * q, .22 * q, .2 * q, .26 * q, .26 * q); s.bezierCurveTo(.31 * q, .42 * q, .14 * q, .48 * q, 0, .46 * q); s.bezierCurveTo(-.14 * q, .48 * q, -.31 * q, .42 * q, -.26 * q, .26 * q); s.bezierCurveTo(-.22 * q, .2 * q, -.2 * q, .15 * q, -.27 * q, .1 * q); s.bezierCurveTo(-.46 * q, .0, -.42 * q, -.42 * q, 0, -.42 * q); };
    k.at({ r: [-8, 0, -14] }, () => { k.at({ p: [0, .46, 0] }, () => {
      k.slab(sh(1), .2, { c: '#a9552a', b: .04, seg: 9 }); k.slab(sh(.96), .23, { c: '#e99a45', c2: '#ffc06a', b: .02, seg: 9 }); k.slab(sh(1.005), .045, { c: '#7a3a1d', b: .012, seg: 9 });
      k.cyl(.115, .115, .03, { c: '#fff0d0', p: [0, .1, .108], r: [90, 0, 0], seg: 22 }); k.cyl(.095, .095, .034, { c: '#5a2f1a', p: [0, .1, .108], r: [90, 0, 0], seg: 22 });
      k.box(.26, .05, .05, { c: '#7a3a1d', p: [0, -.18, .125], b: .015 }); k.box(.2, .02, .025, { c: '#fff0d0', p: [0, -.165, .15], b: .006 });
      k.box(.105, .78, .08, { c: '#7a3a1d', p: [0, .6, .09], b: .025 }); k.box(.11, .8, .03, { c: '#5a2f1a', p: [0, .59, .135], b: .008 }); [.3, .42, .53, .63, .72, .8, .87].forEach(y => k.box(.108, .012, .012, { c: '#e9eef5', p: [0, y, .151], b: 0 })); [.475, .675].forEach(y => k.ball([.017, .017, .006], { c: '#fff0d0', p: [0, y, .151] }));
      k.slab([[-.06, 0], [.06, 0], [.095, .24], [.0, .27], [-.095, .24]], .07, { c: '#c9702f', c2: '#e99a45', p: [0, .97, .08], r: [-8, 0, 0], b: .02 });
      k.both(s => [1.05, 1.12, 1.19].forEach(y => { k.cap(.013, .08, { c: '#e9eef5', p: [.1 * s, y, .07], r: [0, 0, 90] }); k.ball([.03, .024, .018], { c: '#ffe3a8', m: 'gloss', p: [.145 * s, y, .07] }); k.ball(.015, { c: '#e9eef5', p: [.045 * s, y, .115] }); }));
      [-.03, -.01, .01, .03].forEach(x => k.cyl(.004, .004, 1.15, { c: '#fffaf0', p: [x * 1.1, .4, .158], seg: 4 }));
      k.slab(s => { s.moveTo(.12, -.02); s.bezierCurveTo(.25, -.02, .25, -.26, .1, -.18); s.quadraticCurveTo(.16, -.1, .12, -.02); }, .02, { c: '#7a3a1d', p: [0, .06, .115], b: .005, seg: 6 }); }); });
    k.both(s => k.cap(.035, .32, { c: '#7a3a1d', p: [.16 * s + .06, .045, -.06], r: [76, 0, 0] }));
  },
  /* ---------- H ---------- */
  hat(k) {
    k.at({ r: [10, 0, 4], p: [0, .02, 0] }, () => {
      k.lathe([[0, .1], [.34, .1], [.5, .06], [.68, .06], [.72, .1], [.68, .125], [.5, .12], [.4, .17], [.385, .3], [.37, .46], [.3, .6], [.16, .65], [0, .635]], { c: '#cf2a2f', c2: '#f4574f', seg: 40, n: 34 });
      k.lathe([[.398, .165], [.408, .175], [.4, .3], [.385, .305]], { c: '#fff1da', seg: 36, sharp: true });
      k.at({ p: [-.13, .26, .385], r: [-4, -18, 0], s: 1.45 }, () => { flower(k, '#ffffff', { p: [0, 0, .02] }); flower(k, '#ff9ec0', { p: [.15, -.03, 0], s: .72, r: [0, 22, 20] }); leaf(k, .17, .05, { p: [-.05, .02, 0], r: [0, -20, 70] }); leaf(k, .15, .045, { p: [.02, .05, -.01], r: [0, 0, -28] }); });
      k.both(s => k.ring(.07, .024, { c: '#fff1da', p: [.075 * s, .235, -.41], r: [0, 0, 16 * s], s: [1.1, .75, 1.8], seg: 14 })); k.ball(.04, { c: '#ffe3b8', p: [0, .235, -.415] }); k.both(s => k.box(.06, .2, .02, { c: '#fff1da', p: [.05 * s, .15, -.44], r: [-30, 0, 18 * s] }));
    });
  },
  horse(k) {
    const c = '#a5633a', m = '#4a2c25', T = { r: [0, -34, 0] };
    k.at(T, () => animal(k, { c, belly: '#b8774a', ear: 'none', tail: 'none', feet: m, legs: .36, neck: .22, len: .46, head: .88, muzzle: 0, nose: null, mouth: 'none', el: 14, gap: 34, blush: null,
      onBody: k => { worm(k, [[0, .1, -.44], [0, .16, -.56], [0, .0, -.68], [.02, -.3, -.66]], t => .05 + .07 * sin(PI * min(.9, t + .1)), { c: m, tseg: 16 }); k.ball([.285, .14, .2], { c: '#4a8fe0', p: [0, .15, .02] }); k.ball([.2, .09, .16], { c: '#a8442e', p: [0, .255, .02] }); k.ball([.13, .1, .05], { c: '#a8442e', p: [0, .29, -.13] }); },
      onHead: k => { k.ball([.2, .19, .3], { c, p: [0, -.12, .28], r: [16, 0, 0] }); k.ball([.19, .16, .15], { c: '#e8c39a', p: [0, -.19, .47] }); nostrils(k, '#7a4a38', -.15, .605, .075, 1.1); k.both(s => k.ring(.05, .011, { c: 'ink', arc: 130, r: [0, 0, 205], p: [.05 * s, -.21, .605], seg: 8 }));
        k.both(s => { k.ball([.06, .036, .018], { c: '#ff9d8d', p: [.27 * s, -.1, .235], r: [0, 52 * s, 0] }); k.at({ p: [.16 * s, .3, -.02], r: [-6, 0, -12 * s] }, () => { k.ball([.07, .15, .045], { c, p: [0, .08, 0] }); k.ball([.04, .1, .03], { c: '#e8b99a', p: [0, .075, .026] }); }); });
        patch(k, [.36, .34, .34], 0, 26, [7, 22], { c: '#fff3e2', lift: .01 }); [[0, .34, .12, .11], [.02, .37, -.04, .12], [.0, .3, -.2, .13], [.01, .14, -.32, .13], [0, -.04, -.38, .13], [0, -.22, -.4, .12]].forEach(([x, y, z, r]) => k.ball([r * .75, r, r * 1.1], { c: m, p: [x, y, z] })); k.ball([.07, .12, .05], { c: m, p: [.03, .26, .26], r: [-30, 0, 14] }); } }));
  },
  house(k) {
    const w = '#ffe2ae', r = '#dd4a40', roof = s => { s.moveTo(-.62, 0); s.lineTo(0, .5); s.lineTo(.62, 0); s.closePath(); };
    k.cyl(.78, .8, .08, { c: '#62b353', c2: '#8ad069', p: [0, .04, .03], seg: 34 });
    k.box(.9, .56, .74, { c: '#ffd08a', c2: w, p: [0, .36, 0], b: .03 }); k.slab([[-.43, 0], [.43, 0], [0, .36]], .72, { c: w, p: [0, .62, 0], b: .01 });
    k.both(s => { k.at({ p: [.29 * s, .82, 0], r: [0, 0, -39 * s] }, () => { k.box(.78, .09, .92, { c: '#c43a36', c2: '#ee6152', b: .03 }); [-.24, 0, .24].forEach(x => k.box(.025, .02, .92, { c: '#b43230', p: [x, .05, 0], b: 0 })); }); }); k.cap(.055, .95, { c: '#ee6152', p: [0, 1.05, 0], r: [90, 0, 0] });
    k.box(.16, .36, .16, { c: '#c98a6a', p: [.3, 1.04, -.14], b: .02 }); k.box(.21, .06, .21, { c: '#a56a50', p: [.3, 1.22, -.14] }); [[.31, 1.31, .055], [.36, 1.4, .07], [.33, 1.5, .05]].forEach(([x, y, r]) => k.ball(r, { c: 'white', p: [x, y, -.14] }));
    k.slab(s => { s.moveTo(-.12, 0); s.lineTo(.12, 0); s.lineTo(.12, .22); s.absarc(0, .22, .12, 0, PI, false); }, .06, { c: '#3f8f86', c2: '#56b3a6', p: [0, .09, .375], b: .012 }); k.ball(.022, { c: 'gold', m: 'gloss', p: [.07, .25, .42] }); k.box(.32, .05, .14, { c: '#d9c7b4', p: [0, .1, .44] });
    const win = (p, ry, q = 1) => k.at({ p, r: [0, ry, 0], s: q }, () => { k.box(.22, .24, .04, { c: 'white', b: .012 }); k.box(.17, .19, .05, { c: '#7ccdf0', c2: '#d6f4ff', m: 'gloss', b: .006 }); k.box(.018, .19, .056, { c: 'white', b: 0 }); k.box(.17, .018, .056, { c: 'white', b: 0 }); k.box(.25, .06, .08, { c: '#b9794a', p: [0, -.15, .02] }); [-.08, 0, .08].forEach((x, i) => k.ball(.036, { c: ['#ff8fb3', 'yellow', 'red'][i], p: [x, -.105, .04] })); });
    k.both(s => { win([.29 * s, .42, .372], 0); win([.452 * s, .42, 0], 90 * s); }); win([0, .42, -.372], 180); k.cyl(.085, .085, .05, { c: 'white', p: [0, .77, .36], r: [90, 0, 0], seg: 18 }); k.cyl(.062, .062, .06, { c: '#7ccdf0', m: 'gloss', p: [0, .77, .36], r: [90, 0, 0], seg: 18 });
    [[-.5, .5, .1], [.5, .48, .12], [.62, .32, .08], [-.6, -.34, .13]].forEach(([x, z, r]) => k.ball(r, { c: '#3f9b4a', c2: '#6fc85c', p: [x, .08 + r * .6, z] })); [[.0, .6], [.05, .72]].forEach(([x, z]) => k.ball([.1, .015, .06], { c: '#e8d9c4', p: [x, .085, z] }));
  },
  hen(k) {
    const c = '#c9592c', d = '#9c3d1f', r = '#f0322f', y = '#ffb52e';
    k.at(TURN, () => {
      k.ball([.36, .34, .42], { c: '#b34a22', c2: '#e07a3e', p: [0, .5, -.02], r: [-6, 0, 0] }); patch(k, [.36, .34, .42], 0, -10, [44, 48], { c: '#f3b071', p: [0, .5, -.02], r: [-6, 0, 0], n: 30 });
      [-26, -9, 9, 26].forEach((a, i) => k.at({ p: [0, .58, -.3], r: [0, a, 0] }, () => k.at({ r: [-42 + abs(a) * .5, 0, 0] }, () => k.ball([.085, .27, .06], { c: i % 2 ? d : '#7a2f1c', p: [0, .22, 0] }))));
      k.both(s => { k.at({ p: [.35 * s, .52, -.04], r: [8, 6 * s, -8 * s] }, () => { k.ball([.055, .17, .25], { c: d }); [0, 1, 2].forEach(i => k.ball([.04, .055, .11], { c: '#7a2f1c', p: [.014 * s, -.09 + i * .075, -.2 + i * .012], r: [20, 0, 0] })); });
        k.cap(.032, .2, { c: y, p: [.13 * s, .12, .03] }); [-30, 0, 30, 180].forEach(a => k.ball([.03, .022, .075], { c: y, p: [.13 * s + sin(a * D) * .06, .022, .04 + cos(a * D) * .06], r: [0, a, 0] })); });
      worm(k, [[0, .6, .1], [0, .8, .17], [0, .98, .2]], t => .25 - t * .06, { c, c2: '#dd7238', seg: 18, tseg: 8 });
      k.at({ p: [0, 1.0, .2] }, () => { const R = [.24, .23, .24]; k.ball(R, { c: '#dd7238', seg: 24 }); face(k, { R, nose: null, mouth: 'none', el: 6, gap: 32, scale: 1.25 });
        k.cone(.07, .16, { c: y, p: [0, -.02, .28], r: [96, 0, 0], s: [1.1, 1, .8], seg: 12, m: 'gloss' }); k.both(s => k.ball([.04, .075, .035], { c: r, m: 'gloss', p: [.036 * s, -.14, .235] }));
        [[.13, .22, .055], [.03, .27, .075], [-.08, .24, .06]].forEach(([z, Y, q]) => k.ball([.04, q * 1.25, q], { c: r, m: 'gloss', p: [0, Y, z] })); });
    });
  },
  /* ---------- I ---------- */
  igloo(k) {
    const R = .62, C = ['#ffffff', '#d3eafc', '#ecf6ff'], shade = '#5f9fdc';
    k.lathe([[.8, 0], [.82, .05], [.74, .1], [0, .1]], { c: '#b5d9f4', c2: '#f7fcff', seg: 34, n: 10 }); [[.62, .42, .12], [-.66, .3, .1], [-.5, -.52, .13], [.6, -.44, .1]].forEach(([x, z, r]) => k.ball([r, r * .7, r], { c: '#d9eefb', c2: '#ffffff', p: [x, .1, z] }));
    k.at({ p: [0, .08, -.08], r: [0, -14, 0], s: [1, 1.12, 1] }, () => {
      k.dome([R * .985, R * .985, R * .985], { c: shade, c2: '#8fc1ea', seg: 26 }); k.cap(.014, .42, { c: '#b9794a', p: [0, R + .16, 0] }); sheet(k, (u, v) => [u * .3, R + .27 + v * .085 * (1 - u * .55), .035 * sin(u * 6)], .012, { c: '#e8453c', c2: '#ff7a5c', flat: true, nu: 8, nv: 2 });
      for (let r = 0; r < 5; r++) { const e0 = r * 16 + 1.2, e1 = e0 + 13.8, n = [12, 11, 9, 7, 4][r]; for (let i = 0; i < n; i++) { const a0 = (i + (r % 2) * .5) * 360 / n, g = 1.6 / cos((e0 + 5) * D), a1 = 360 / n - g * 1.2; if (r < 2 && abs(((a0 + a1 / 2 + 180) % 360) - 180) < 16) continue;
        sheet(k, (u, v) => on([R, R, R], a0 + (v + 1) / 2 * a1, e0 + u * (e1 - e0)), .035, { c: C[(i * 5 + r) % 3], nu: 4, nv: 4, back: false }); } }
      k.ball([.12, .05, .12], { c: '#ffffff', p: [0, R + .005, 0] });
      const q = .27; k.at({ p: [0, 0, .48] }, () => {
        const arc = r => s => { s.moveTo(-r, 0); s.lineTo(r, 0); s.absarc(0, 0, r, 0, PI, false); }; k.slab(arc(q), .46, { c: shade, p: [0, .02, .13], b: 0, seg: 16 }); k.slab(arc(q * .8), .03, { c: '#2c4a86', p: [0, .02, .375], b: 0 }); k.slab(arc(q * .52), .03, { c: '#ffb84a', c2: '#ffd98a', p: [0, .02, .382], b: 0 });
        for (let z = 0; z < 2; z++) for (let i = 0; i < 5; i++) { const a0 = 180 - i * 36 - 1.5; sheet(k, (u, v) => { const a = (a0 - (v + 1) / 2 * 33) * D; return [cos(a) * (q + .02), sin(a) * (q + .02), .33 - z * .19 - u * .175]; }, .03, { c: C[(i + z) % 3], nu: 3, nv: 3, back: false }); }
        for (let i = 0; i < 7; i++) { const a = (i + .5) * 180 / 7; k.box(.115, .11, .12, { c: C[i % 3], p: [cos(a * D) * (q - .02), sin(a * D) * (q - .02) + .02, .35], r: [0, 0, a - 90], b: .035 }); } });
    });
  },
  insect(k) {
    // 잎 위의 곤충 셋: 나비 · 장수풍뎅이 · 개미, 그리고 돋보기
    const d = '#3a2f3f';
    k.at({ r: [0, 12, 0] }, () => { sheet(k, (u, v) => { const W = .74 * pow(sin(PI * pow(min(.999, max(.001, u)), .8)), .7); return [-1.02 + u * 2.04, .045 + .05 * abs(v) + .03 * sin(u * 9), v * W * .98]; }, .035, { c: '#3f9b46', c2: '#7fd15a', nu: 18, nv: 6 });
      k.tube([[-1.16, .06, 0], [-.6, .07, 0], [.2, .075, 0], [.98, .08, 0]], .024, { c: '#c6ef86', r2: .008, seg: 6, tseg: 12 }); [-.62, -.22, .18, .56].forEach((x, i) => { const q = [.42, .57, .55, .32][i]; k.both(s => k.tube([[x, .066, 0], [x + .12, .085, q * .5 * s], [x + .28, .105, q * s]], .012, { c: '#c6ef86', r2: .005, seg: 4, tseg: 3 })); }); });
    // 나비
    k.at({ p: [-.1, .6, -.3], r: [-14, 14, 14], s: 1.1 }, () => {
      const wing = (pts, c, c2, z) => k.slab(s => { s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 3) s.bezierCurveTo(...pts[i], ...pts[i + 1], ...pts[i + 2]); }, .035, { c, c2, p: [0, 0, z], b: .012, seg: 7 });
      k.both(s => k.at({ r: [0, -24 * s, 0], s: [s, 1, 1] }, () => { const u = [[.03, .02], [.1, .3], [.34, .46], [.5, .34], [.6, .2], [.42, .02], [.03, -.02]], l = [[.03, -.01], [.26, .02], [.42, -.08], [.36, -.22], [.3, -.36], [.12, -.3], [.03, -.06]]; wing(u, '#f26a1e', '#ffb42e', 0); wing(l, '#f26a1e', '#ff9a3c', -.004);
        k.ball([.07, .06, .012], { c: '#fff3cf', p: [.36, .27, .02] }); k.ball([.04, .034, .012], { c: '#fff3cf', p: [.24, .17, .02] }); k.ball([.05, .045, .012], { c: '#fff3cf', p: [.25, -.16, .016] }); }));
      k.cap(.04, .36, { c: d, p: [0, .02, .02] }); k.ball(.066, { c: d, p: [0, .22, .03] }); k.both(s => { k.tube([[.02 * s, .27, .03], [.07 * s, .38, .04], [.14 * s, .42, .05]], .011, { c: d, seg: 5 }); k.ball(.02, { c: d, p: [.145 * s, .42, .05] }); k.ball([.017, .022, .012], { c: 'white', p: [.026 * s, .235, .09] }); });
    });
    k.tube([[-.1, .1, -.36], [-.1, .4, -.36]], .012, { c: '#c6ef86', seg: 5, tseg: 3 });
    // 장수풍뎅이
    k.at({ p: [-.42, .1, .3], r: [0, -34, 0], s: .92 }, () => {
      const b = { c: '#5a2a14', c2: '#b8642a', m: 'gloss' };
      k.both(s => [.12, -.04, -.2].forEach((z, i) => worm(k, [[.14 * s, .14, z], [.29 * s, .17, z + (1 - i) * .06], [.34 * s, .01, z + (1 - i) * .12]], () => .02, { c: d, seg: 6, tseg: 6 })));
      k.ball([.21, .18, .27], { ...b, p: [0, .17, -.1] }); k.tube([[0, .335, .08], [0, .352, -.08], [0, .27, -.3]], .009, { c: d, seg: 5, tseg: 8 }); k.ball([.175, .15, .13], { c: '#4a2110', c2: '#93481c', m: 'gloss', p: [0, .18, .15] }); k.ball([.12, .1, .1], { c: d, m: 'gloss', p: [0, .15, .28] });
      k.tube([[0, .2, .35], [0, .28, .46], [0, .42, .48]], .034, { c: '#4a2110', r2: .024, m: 'gloss', seg: 7, tseg: 8 }); k.both(s => { k.tube([[0, .41, .48], [.05 * s, .47, .49], [.09 * s, .52, .47]], .022, { c: '#4a2110', r2: .012, m: 'gloss', seg: 6 }); eye(k, [.075 * s, .18, .345], [0, 30 * s, 0], .52, true); });
    });
    // 개미와 돋보기
    k.at({ p: [.46, .1, .16], r: [0, -58, 0], s: 1.0 }, () => { const c = '#d8432f', q = { c, c2: '#f0644a', m: 'gloss' }; k.ball([.12, .11, .16], { ...q, p: [0, .21, -.26] }); k.ball([.07, .07, .09], { ...q, p: [0, .19, -.06] }); k.ball([.12, .115, .12], { ...q, p: [0, .25, .11] });
      k.both(s => { [.02, -.06, -.13].forEach((z, i) => worm(k, [[.04 * s, .18, z], [.15 * s, .24, z + (1 - i) * .07], [.21 * s, .01, z + (1 - i) * .14]], () => .015, { c: '#8f2a22', seg: 5, tseg: 7 })); k.tube([[.04 * s, .34, .14], [.08 * s, .44, .17], [.14 * s, .45, .24]], .011, { c: '#8f2a22', seg: 5 }); eye(k, [.055 * s, .275, .205], [0, 24 * s, 0], .6); }); });
    k.at({ p: [.52, .38, .46], r: [-8, 20, 0] }, () => { k.ring(.31, .038, { c: '#ffb52e', c2: '#ffdc62', m: 'gloss', seg: 28, tseg: 8 }); k.geo(new THREE.CircleGeometry(.3, 28), { c: '#c9ecff', m: 'glass' }); k.at({ r: [0, 0, -128] }, () => { k.cyl(.034, .034, .1, { c: '#c9d2de', m: 'gloss', p: [0, .37, 0] }); k.cap(.055, .4, { c: '#c23a34', c2: '#f0665a', m: 'gloss', p: [0, .58, 0] }); }); k.tube([[-.2, .13, .012], [-.13, .2, .012], [-.05, .235, .012]], .013, { c: '#ffffff', m: 'glow', seg: 6 }); });
  },
  iguana(k) {
    const g = '#86cf45', d = '#4f9d3a', o = '#ff8f3a', b = '#d9f08a';
    k.ball([.62, .13, .4], { c: '#b99a7c', c2: '#dcc3a2', p: [.05, .06, -.04], r: [0, 20, 0] }); k.ball([.2, .1, .16], { c: '#c9ad8c', p: [-.42, .05, .26] });
    k.at({ r: [0, -56, 0], p: [0, .12, 0] }, () => {
      const T = [[0, .52, .3], [0, .36, .16], [0, .27, -.1], [0, .2, -.38], [-.1, .1, -.66], [-.34, .08, -.78], [-.56, .2, -.68], [-.56, .4, -.56], [-.44, .46, -.56]];
      worm(k, T, t => t < .4 ? .15 + .07 * sin(PI * t / .4) : .15 * pow(1 - (t - .4) / .62, .75) + .012, { c: g, tseg: 36, seg: 14 }); k.ball([.15, .16, .26], { c: b, p: [0, .22, -.02], r: [-14, 0, 0] });
      const cv = new THREE.CatmullRomCurve3(T.map(V)), rr = t => t < .4 ? .15 + .07 * sin(PI * t / .4) : .15 * pow(1 - (t - .4) / .62, .75) + .012;
      [.5, .58, .66, .74, .82, .9].forEach(t => { const p = cv.getPointAt(t), q = cv.getTangentAt(t); k.ring(rr(t) * .92, rr(t) * .16 + .004, { c: d, p: p.toArray(), r: [0, Math.atan2(q.x, q.z) / D, 0], seg: 14 }); });
      for (let i = 0; i < 12; i++) { const t = .02 + i * .042, p = cv.getPointAt(t), h = .17 - i * .008; k.at({ p: [p.x, p.y + rr(t) * .9 - .02, p.z], r: [-22 - max(0, 5 - i) * 6, 0, 0] }, () => k.cone(.042, h, { c: o, c2: '#ffc04a', p: [0, h / 2, 0], s: [.55, 1, 1], seg: 6 })); }
      k.both(s => { [[.12, .3], [-.32, .24]].forEach(([z, y], i) => { k.tube([[.12 * s, y, z], [.31 * s, y - .02, z + (i ? -.02 : .06)], [.3 * s, .06, z + .06]], .062, { c: g, r2: .05, seg: 8, tseg: 8 }); [-32, 0, 32].forEach(a => k.cap(.022, .14, { c: d, p: [.3 * s + sin(a * D) * .05, .03, z + .1 + cos(a * D) * .04], r: [90, 0, -a] })); }); });
      k.at({ p: [0, .68, .4], r: [-4, 16, 0] }, () => { const R = [.21, .2, .23];
        k.ball(R, { c: g }); k.ball([.17, .12, .18], { c: '#9ada58', p: [0, -.05, .14] }); k.ball([.045, .17, .13], { c: '#ffd35a', p: [0, -.22, .06], r: [-14, 0, 0] }); // 턱 주머니
        k.both(s => { k.ball(.1, { c: g, p: [.13 * s, .09, .06] }); eye(k, [.175 * s, .1, .12], [-4, 52 * s, 0], 1.0, true); patch(k, R, 100 * s, -12, 17, { c: b, lift: .03 }); k.ball([.045, .03, .015], { c: '#ff9d7d', p: [.15 * s, -.05, .235], r: [0, 45 * s, 0] }); k.ball([.012, .012, .01], { c: d, p: [.045 * s, .0, .305] }); });
        k.tube([[-.14, -.05, .24], [-.07, -.085, .29], [0, -.09, .315], [.07, -.085, .29], [.14, -.05, .24]], .011, { c: '#35692c', seg: 5, tseg: 12 });
        [-.02, -.12].forEach((z, i) => k.cone(.04, .17, { c: o, c2: '#ffc04a', p: [0, .24 - i * .05, z], r: [-25 - i * 22, 0, 0], s: [.55, 1, 1], seg: 6 })); });
    });
  },
  ink(k) {
    k.lathe([[.0, .05], [.4, .05], [.42, .1], [.42, .36], [.0, .37]], { c: '#14309e', c2: '#2f62ea', m: 'gloss', seg: 32, sharp: true, crisp: true });
    k.lathe([[0, 0], [.4, 0], [.42, .03], [.4, .06], [0, .06]], { c: '#bcdcf6', m: 'gloss', seg: 34, sharp: true }); k.lathe([[.425, .34], [.43, .42], [.38, .53], [.2, .6], [.17, .66], [.17, .72]], { c: '#9cc6f0', c2: '#e3f3ff', m: 'glass', seg: 34, sharp: true });
    k.ring(.18, .04, { c: '#cfe6fa', m: 'gloss', p: [0, .73, 0], r: [90, 0, 0] }); k.ball([.03, .12, .012], { c: '#a9c4ff', m: 'gloss', p: [-.3, .22, .3], r: [0, -45, 0] });
    sheet(k, (u, v) => { const a = v * .62; return [sin(a) * .432, .1 + u * .24, cos(a) * .432]; }, .012, { c: '#fff1d6', nu: 4, nv: 10 }); // 라벨
    k.slab(s => { s.moveTo(0, .1); s.bezierCurveTo(.03, .04, .07, .0, .07, -.04); s.bezierCurveTo(.07, -.12, -.07, -.12, -.07, -.04); s.bezierCurveTo(-.07, 0, -.03, .04, 0, .1); }, .03, { c: '#2450d0', c2: '#5b8cff', m: 'gloss', p: [0, .225, .442], b: .01 });
    plume(k, t => t < .4 ? '#ffffff' : t < .72 ? '#9cc8ff' : '#3f74f0', { p: [.02, .3, -.02], r: [0, 0, -20], s: .92, n: 16, down: '#ffffff' });
    k.lathe([[.17, 0], [.16, .02], [.1, .032], [0, .035]], { c: '#2450d0', c2: '#4b7cf5', m: 'gloss', p: [-.42, 0, .36], seg: 18, s: [1.25, 1, .85] }); k.ball([.05, .02, .045], { c: '#2450d0', m: 'gloss', p: [-.16, .01, .5] });
  },
  /* ---------- J ---------- */
  jellyfish(k) {
    const p = '#ff7eb6', R = [.46, .42, .46];
    k.spin(8, i => worm(k, [[0, .62, .3], [.05, .48, .33], [-.06, .32, .32 + i % 2 * .05], [.05, .16, .35], [-.02, .03, .37 + i % 2 * .08]], t => .038 - t * .016, { c: i % 2 ? '#b79bf2' : '#ff9ccb', c2: i % 2 ? '#d5c4fb' : '#ffc6e0', seg: 6, tseg: 18 }));
    [0, 90, 180, 270].forEach((a, j) => k.at({ r: [0, a + 20, 0] }, () => worm(k, [[0, .64, .1], [.08, .52, .12], [-.06, .4, .13], [.07, .28, .12], [-.03, .14, .1]], t => (.075 - t * .045) * (1 + .22 * sin(t * 38)), { c: j % 2 ? '#ffc0dc' : '#ffd9ea', seg: 10, tseg: 26 })));
    k.lathe([[0, .62], [.3, .6], [.44, .57], [.5, .62], [.5, .74], [.43, .98], [.25, 1.14], [0, 1.19]], { c: '#ff5fa3', c2: '#ffa8d2', m: 'gloss', seg: 34 });
    k.spin(12, i => k.ball([.085, .07, .06], { c: i % 2 ? '#ffd3e6' : '#ffb7d6', m: 'gloss', p: [0, .59, .46] }));
    k.at({ p: [0, .78, 0] }, () => { const Q = [.485, .4, .485]; face(k, { R: Q, el: 0, gap: 19, scale: 1.3, nose: null, blush: '#ff3f86', mouth: 'none' }); k.ring(.045, .014, { c: 'ink', arc: 180, r: [0, 0, 180], p: [0, -.02, .492], seg: 10 }); [[-10, 62, 9], [40, 50, 7], [-52, 48, 8], [120, 52, 9], [190, 45, 8], [240, 55, 6]].forEach(([a, e, q]) => patch(k, Q, a, e, q, { c: '#ffd9ea', m: 'gloss', lift: .02 })); });
  },
  juice(k) {
    tumbler(k, .36, .98, '#ff7a08', '#ffb01f', '#ffc84a', { p: [-.08, 0, 0] });
    [[-.2, .55, .27], [.05, .4, .285], [-.12, .25, .27], [.1, .66, .285]].forEach(([x, y, z]) => k.ball(.018, { c: '#ffe59a', p: [x, y, z] }));
    k.at({ p: [-.14, .62, -.06], r: [-6, 0, 15] }, () => { for (let i = 0; i < 7; i++) k.cyl(.038, .038, .1, { c: i % 2 ? 'white' : '#f0483e', p: [0, .1 + i * .1, 0], seg: 12, m: 'gloss' }); k.at({ p: [0, .75, 0], r: [0, 0, 62] }, () => [0, 1, 2].forEach(i => k.cyl(.038, .038, .09, { c: i % 2 ? 'white' : '#f0483e', p: [0, .03 + i * .09, 0], seg: 12, m: 'gloss' }))); k.ball(.038, { c: '#f0483e', p: [0, .75, 0], m: 'gloss' }); });
    citrus(k, .23, '#ff8a12', '#ffa62b', { p: [.27, .99, .08], r: [0, -12, 14] });
    k.ball([.21, .2, .21], { c: '#f97e10', c2: '#ffa93a', m: 'gloss', p: [.36, .2, .3] }); k.ball([.03, .012, .03], { c: 'forest', p: [.36, .4, .3] }); leaf(k, .18, .06, { p: [.36, .4, .3], r: [20, 30, -60], nu: 7 });
  },
  jar(k) {
    // 투명한 유리병: 나사산, 옆에 기대 둔 뚜껑, 바닥에 쿠키 몇 개
    const g = '#8fcdea', hi = '#e9f8ff';
    k.lathe([[0, 0], [.37, 0], [.42, .035], [.42, .07], [.36, .085], [0, .075]], { c: '#a9dcf2', c2: hi, m: 'gloss', seg: 34, sharp: true });
    k.lathe([[.42, .06], [.445, .14], [.445, .72], [.42, .84], [.345, .93], [.32, .96], [.32, 1.13]], { c: g, c2: '#d8f2fd', m: 'glass', seg: 36 });
    k.ring(.327, .024, { c: hi, m: 'gloss', p: [0, 1.14, 0], r: [90, 0, 0], seg: 34 }); k.ring(.338, .016, { c: '#c6e9f8', m: 'gloss', p: [0, .955, 0], r: [90, 0, 0], seg: 34, tseg: 6 });
    const th = []; for (let i = 0; i <= 44; i++) { const a = i / 44 * PI * 4; th.push([sin(a) * .328, 1.0 + i / 44 * .1, cos(a) * .328]); } k.tube(th, .013, { c: hi, m: 'gloss', seg: 6, tseg: 70 });
    [[-16, .5, .5, .034], [-3, .6, .24, .02], [66, .42, .42, .022]].forEach(([a, y, h, r]) => sheet(k, (u, v) => { const A = a * D + v * r / .45 * pow(sin(PI * (.04 + u * .92)), .5); return [sin(A) * .452, y + (u - .5) * h, cos(A) * .452]; }, .006, { c: '#ffffff', m: 'gloss', nu: 7, nv: 2 }));
    // 쿠키
    const cookie = (p, r, R = .2) => k.at({ p, r }, () => { k.lathe([[0, -.035], [R * .85, -.035], [R, -.005], [R * .92, .03], [R * .5, .045], [0, .048]], { c: '#c98442', c2: '#edb56c', seg: 20 }); [[.1, 10], [.12, 100], [.11, 200], [.13, 290], [.02, 0]].forEach(([q, a], i) => k.ball([.03, .02, .03], { c: '#5a3018', p: [sin(a * D) * q, .042, cos(a * D) * q] })); });
    cookie([-.08, .125, .02], [4, 0, 3], .24); cookie([.1, .19, -.08], [8, 60, -14], .22); cookie([-.12, .235, -.02], [14, 30, 12], .21); cookie([.12, .3, .14], [58, 14, -10], .2);
    // 금속 뚜껑
    k.at({ p: [.7, .05, .3], r: [0, 0, 0] }, () => { k.lathe([[0, -.05], [.34, -.05], [.36, -.03], [.36, .06], [.33, .085], [.27, .09], [.25, .075], [0, .075]], { c: '#e2a52b', c2: '#ffdf7a', m: 'gloss', sharp: true, seg: 34 }); for (let i = 0; i < 26; i++) k.at({ r: [0, i / 26 * 360, 0] }, () => k.box(.03, .075, .014, { c: '#f7c64e', m: 'gloss', p: [0, .01, .362], b: 0 })); k.star(.13, .02, { c: '#fff1c2', m: 'gloss', p: [0, .083, 0], r: [-90, 0, 0], b: .006 }); });
  },
  jet(k) {
    const w = '#f4f8ff', b = '#2f7fe0', o = '#ff7a2e', n = '#4a5068';
    k.at({ r: [0, -122, 0], p: [0, .22, 0] }, () => { k.at({ r: [0, 0, 5] }, () => {
      k.lathe([[0, -.74], [.13, -.74], [.17, -.6], [.21, -.25], [.21, .1], [.16, .46], [.08, .74], [0, .84]], { c: '#d5e2f5', c2: w, p: [0, .24, 0], r: [0, 0, -90], seg: 26, m: 'gloss' });
      k.lathe([[.104, .6], [.075, .74], [0, .86]], { c: o, p: [0, .24, 0], r: [0, 0, -90], seg: 22, m: 'gloss', s: 1.03 });
      k.ball([.27, .15, .13], { c: '#4aa8ea', c2: '#bfeaff', m: 'gloss', p: [.24, .4, 0], r: [0, 0, -8] }); k.ring(.1, .018, { c: b, p: [.2, .4, 0], r: [0, 90, 0], s: [1.25, 1.4, 1], seg: 18 });
      k.box(.75, .045, .435, { c: b, p: [-.14, .24, 0], b: .02 });
      k.both(s => { const W = (pts, t, q) => k.at({ r: [90 * s, 0, 0], ...q }, () => k.slab(pts, t, { b: .014, c: q.c, c2: q.c2 }));
        W([[.3, .12], [-.28, .72], [-.46, .72], [-.42, .12]], .05, { p: [0, .22, 0], c: b }); W([[-.2, .61], [-.3, .74], [-.48, .74], [-.468, .61]], .062, { p: [0, .22, 0], c: o }); W([[-.42, .1], [-.72, .4], [-.84, .4], [-.76, .1]], .04, { p: [0, .26, 0], c: b });
        k.at({ r: [18 * s, 0, 0], p: [0, .34, .06 * s] }, () => { k.slab([[-.3, 0], [-.58, .36], [-.76, .38], [-.7, 0]], .045, { c: b, b: .012 }); k.slab([[-.5, .25], [-.585, .37], [-.765, .385], [-.745, .25]], .055, { c: o, b: .012 }); });
        k.box(.36, .13, .12, { c: '#d5e2f5', p: [.02, .2, .2 * s], b: .04 }); k.box(.03, .1, .09, { c: n, p: [.195, .2, .2 * s], b: .01 }); k.at({ p: [-.2, .27, .5 * s], r: [-90, 0, 0] }, () => k.star(.085, .03, { c: 'white', b: 0 }));
        k.cap(.02, .22, { c: '#aab3c8', p: [-.2, .06, .2 * s] }); wheel(k, [-.2, -.08, .2 * s], .1, .07); });
      k.cap(.02, .24, { c: '#aab3c8', p: [.46, .05, 0] }); wheel(k, [.46, -.1, 0], .09, .08);
      k.cyl(.12, .14, .14, { c: n, p: [-.78, .24, 0], r: [0, 0, -90], seg: 20 }); k.lathe([[.1, 0], [.1, .08], [.05, .2], [0, .34]], { c: '#ffd23f', c2: '#ff5a1f', m: 'glow', p: [-.84, .24, 0], r: [0, 0, 90], seg: 14 }); k.lathe([[.055, 0], [.05, .06], [0, .17]], { c: '#fffbe0', m: 'glow', p: [-.9, .24, 0], r: [0, 0, 90], seg: 10, s: [1, 1.35, 1.9] });
    }); });
  },
  /* ---------- K ---------- */
  kite(k) {
    const T = [0, .52], tp = [0, 1.72], l = [-.5, 1.24], r = [.5, 1.24], c = [0, 1.24];
    k.at({ r: [-8, 0, -14], p: [-.12, .12, 0] }, () => {
      [[c, tp, l, '#ffcf33'], [c, r, tp, '#f2503f'], [c, l, T, '#35a7ea'], [c, T, r, '#57bd58']].forEach(([a, b, d, col]) => k.slab([a, b, d], .035, { c: col, b: .008, m: 'gloss' }));
      [[c, tp, l, '#ffe27a'], [c, r, tp, '#ff8a78'], [c, l, T, '#8fd2f8'], [c, T, r, '#93dc8a']].forEach(([a, b, d, col]) => { const m = [(a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3]; k.both(z => k.ball([.075, .075, .008], { c: col, p: [m[0], m[1], .02 * z] })); });
      k.tube([[0, .5, .02], [0, 1.1, .035], [0, 1.74, .02]], .02, { c: '#a8673a', seg: 6 }); k.tube([[-.52, 1.24, .02], [0, 1.24, .045], [.52, 1.24, .02]], .02, { c: '#a8673a', seg: 6 });
      [[tp, l], [l, T], [T, r], [r, tp]].forEach(([a, b]) => k.tube([[...a, 0], [...b, 0]], .022, { c: '#fff4de', seg: 6, tseg: 1 }));
    });
    const P = [[-.01, .62, 0], [.12, .5, .04], [-.1, .36, .1], [.12, .22, .1], [-.02, .06, .2], [-.3, .03, .1], [-.2, .03, -.18], [.14, .03, -.16], [.26, .03, .08]];
    k.tube(P, .017, { c: '#fff4de', seg: 6, tseg: 50 });
    [[.12, .49, .04, 0, 'red'], [-.1, .36, .1, 30, 'yellow'], [.12, .22, .1, -30, 'blue'], [-.3, .05, .1, 80, 'green'], [.27, .05, .1, 60, 'red']].forEach(([x, y, z, a, c]) => k.at({ p: [x, y, z], r: [y < .1 ? -60 : 0, 0, a] }, () => { k.both(s => k.cone(.065, .12, { c, p: [.055 * s, 0, .005], r: [0, 0, 90 * s], s: [1, 1, .5], seg: 10 })); k.ball(.03, { c: 'white', p: [0, 0, .012] }); }));
  },
  key(k) {
    const g = { c: '#e8981a', c2: '#ffd54a', m: 'gloss' }, G = { c: '#ffc832', m: 'gloss' };
    k.box(.66, .2, .56, { c: '#b32a56', c2: '#e6547f', p: [0, .11, 0], b: .095, seg: 4 }); k.both(x => k.both(z => { k.ball(.04, { ...G, p: [.31 * x, .1, .26 * z] }); k.cone(.035, .09, { ...G, p: [.345 * x, .05, .29 * z], seg: 8 }); })); k.box(.6, .02, .5, { c: 'gold', p: [0, .11, 0], b: .008, s: [1.115, 1, 1.13] });
    k.at({ p: [-.08, .2, 0], r: [0, 0, -14] }, () => {
      k.cyl(.05, .05, .78, { ...g, p: [0, .37, 0], seg: 16 }); k.ball([.062, .05, .062], { ...G, p: [0, -.02, 0] });
      k.box(.26, .1, .075, { ...g, p: [.15, .06, 0], b: .02 }); k.box(.2, .09, .075, { ...g, p: [.12, .22, 0], b: .02 }); k.box(.08, .11, .075, { ...g, p: [.24, .115, 0], b: .02 });
      [[.6, .085, .03], [.68, .1, .035], [.76, .08, .028]].forEach(([y, r, h]) => k.lathe([[.04, -h], [r, -h * .4], [r, h * .4], [.04, h]], { ...G, p: [0, y, 0], seg: 18, sharp: true }));
      k.at({ p: [0, 1.0, 0] }, () => { [[0, .14], [-.165, -.06], [.165, -.06]].forEach(([x, y]) => k.ring(.13, .045, { ...g, p: [x, y, 0], tseg: 8, seg: 24 })); k.ball([.06, .06, .05], { ...G, p: [0, .0, 0] }); k.both(z => k.heart(.12, .03, { c: '#e6395a', m: 'gloss', p: [0, .0, .05 * z], b: .012 })); [[0, .315], [-.335, -.09], [.335, -.09]].forEach(([x, y]) => k.ball(.042, { ...G, p: [x, y, 0] })); });
    });
  },
  kangaroo(k) {
    const c = '#c98650', b = '#f7dcb4', d = '#8a5230';
    const hd = (q, joey) => { const R = [.27, .26, .27]; k.ball(R, { c }); k.ball([.135, .11, .2], { c, p: [0, -.06, .2] }); k.ball([.115, .085, .1], { c: b, p: [0, -.095, .3] });
      face(k, { R, el: 14, gap: 36, scale: joey ? 1.35 : 1.15, nose: null, mouth: 'none' }); k.ball([.045, .034, .03], { c: 'ink', m: 'gloss', p: [0, -.035, .4] }); k.both(s => k.ring(.03, .01, { c: 'ink', arc: 180, r: [0, 0, 180], p: [.03 * s, -.1, .392], seg: 8, tseg: 5 }));
      k.both(s => k.at({ p: [.13 * s, .2, -.03], r: [-6, 0, -16 * s] }, () => { k.ball([.085, .22, .05], { c, p: [0, .17, 0] }); k.ball([.052, .165, .03], { c: '#ffb9a8', p: [0, .165, .028] }); })); };
    k.at({ r: [0, -26, 0] }, () => {
      k.ball([.28, .33, .27], { c, p: [0, .46, -.04] }); worm(k, [[0, .56, -.02], [0, .82, .03], [0, 1.0, .08]], t => .25 - t * .11, { c, seg: 16, tseg: 8 }); k.ball([.2, .3, .16], { c: b, p: [0, .6, .13], r: [8, 0, 0] });
      worm(k, [[0, .4, -.2], [0, .16, -.42], [.08, .08, -.68], [.24, .09, -.88]], t => .16 - t * .11, { c, seg: 12 });
      k.both(s => { k.ball([.12, .2, .2], { c, p: [.24 * s, .32, .02], r: [-24, 0, 0] }); k.ball([.075, .055, .25], { c, p: [.23 * s, .055, .16], r: [0, 6 * s, 0] }); k.ball([.06, .045, .07], { c: d, p: [.25 * s, .05, .36] });
        k.tube([[.18 * s, .86, .08], [.29 * s, .74, .17], [.26 * s, .82, .32]], .05, { c, r2: .04, seg: 8, tseg: 8 }); k.ball([.05, .045, .055], { c: d, p: [.25 * s, .85, .345] }); });
      k.at({ p: [0, 1.17, .14], r: [2, 8, 0] }, () => hd(1));
      k.ball([.2, .17, .14], { c: '#e8b883', p: [0, .42, .19] }); k.ring(.165, .028, { c: d, p: [0, .5, .22], r: [70, 0, 0], s: [1.05, .72, 1] }); k.at({ p: [0, .62, .27], r: [0, 6, 0], s: .56 }, () => hd(1, 1)); k.both(s => k.ball([.035, .045, .04], { c, p: [.09 * s, .5, .335] }));
    });
  },
  koala(k) {
    const g = '#9aa5b8', w = '#eef1f6', tr = '#a9744a';
    k.lathe([[.5, 0], [.5, .04], [.36, .1], [0, .12]], { c: '#5fae4f', c2: '#8ad069', seg: 26 });
    k.at({ p: [.2, .05, .02], r: [0, 0, -5] }, () => { worm(k, [[0, 0, 0], [0, .5, 0], [.03, 1.0, 0], [.0, 1.42, 0]], t => .15 - t * .03, { c: '#8a5a3a', c2: '#b9814f', seg: 12 }); k.cyl(.085, .1, .02, { c: '#f0cf98', p: [0, 1.52, 0], seg: 14 }); [.25, .62, .8, 1.15].forEach((y, i) => k.ring(.14 - y * .02, .012, { c: '#7a4a2e', p: [.01, y, 0], r: [90, i * 14 - 20, 0], seg: 14, arc: 150 }));
      worm(k, [[0, 1.2, 0], [.16, 1.32, .02], [.3, 1.36, .04]], t => .055 - t * .02, { c: '#a9744a', seg: 8 }); [[.3, 1.36, -50, .34], [.26, 1.37, 10, .3], [.3, 1.34, -110, .28], [.0, 1.5, 38, .26]].forEach(([x, y, a, l]) => leaf(k, l, .075, { p: [x, y, .05], r: [18, 0, a], c: '#4c9d6a', c2: '#8fd08f', nu: 7 })); });
    k.ball([.25, .32, .24], { c: g, p: [-.06, .5, 0], r: [0, 0, -8] }); k.ball([.17, .22, .1], { c: w, p: [-.05, .5, .16] });
    k.both(z => { k.tube([[-.05, .68, .17 * z], [.16, .7, .2 * z + .02], [.33, .74, .09 * z]], .078, { c: g, r2: .07, seg: 10, tseg: 8 }); k.ball([.075, .07, .07], { c: '#7b879c', p: [.35, .75, .07 * z] }); k.tube([[-.1, .32, .16 * z], [.14, .3, .22 * z], [.31, .24, .1 * z]], .095, { c: g, r2: .08, seg: 10, tseg: 8 }); k.ball([.08, .08, .075], { c: '#7b879c', p: [.34, .24, .08 * z] }); });
    k.at({ p: [-.1, .98, .12], r: [0, 4, 7], s: .98 }, () => { const R = [.36, .32, .31];
      k.both(s => k.at({ p: [.35 * s, .15, -.03] }, () => { k.ball([.18, .18, .09], { c: g }); [[.06, -.1], [.12, -.01], [.09, .1], [-.02, .12]].forEach(([x, y]) => k.ball([.095, .095, .07], { c: g, p: [x * s, y, 0] })); k.ball([.115, .12, .05], { c: '#ffc9d4', p: [0, -.005, .055] }); }));
      k.ball(R, { c: g, seg: 24 }); k.ball([.19, .12, .1], { c: w, p: [0, -.16, .22] }); face(k, { R, nose: null, mouth: 'none', gap: 29, el: 6, scale: 1.05 }); k.ball([.075, .11, .06], { c: '#3b3542', m: 'gloss', p: [0, -.03, .315] }); k.ball([.018, .03, .01], { c: '#ffffff', m: 'gloss', p: [.022, .03, .37] }); k.both(s => k.ring(.03, .01, { c: 'ink', arc: 180, r: [0, 0, 180], p: [.03 * s, -.165, .32], seg: 8, tseg: 5 })); });
  },
  /* ---------- L ---------- */
  lion(k) {
    const c = '#f7b64c', m = '#c85a1c', n = '#e27b2a';
    animal(k, { c, belly: '#fff0d2', pose: 'sit', ear: 'none', tail: 'none', fat: 1.08, nose: '#8a4030', muzzle: .17, eyeScale: 1.05, onHead: k => {
      k.ball([.4, .39, .3], { c: m, p: [0, .02, -.14] });
      mane(k, .33, .2, 13, { c: '#a8441a', c2: m, p: [0, .02, -.07] }); mane(k, .3, .145, 12, { c: '#d9702a', c2: n, p: [0, .01, .06] });
      k.ball([.36, .34, .32], { c, p: [0, 0, .035] }); k.both(s => { k.ball([.1, .1, .055], { c, p: [.27 * s, .33, .09] }); k.ball([.06, .06, .03], { c: '#ffd9a0', p: [.27 * s, .33, .13] }); [0, 1].forEach(i => k.ball(.009, { c: 'brown', p: [(.09 + i * .04) * s, -.1 - i * .025, .415 - i * .03] })); }); } });
    worm(k, [[.06, .1, -.26], [.36, .08, -.2], [.5, .2, -.06], [.48, .42, -.02]], () => .045, { c, seg: 10 }); k.ball([.1, .13, .1], { c: m, p: [.475, .5, -.02] }); k.cone(.075, .14, { c: m, p: [.47, .63, -.02], seg: 10 });
  },
  lemon(k) {
    const y = { c: '#ffc814', c2: '#ffe64a', m: 'gloss' };
    k.at({ p: [.02, .38, -.1], r: [0, 16, 66] }, () => { k.lathe([[0, -.56], [.05, -.555], [.085, -.48], [.2, -.4], [.33, -.2], [.375, .02], [.33, .24], [.2, .4], [.1, .46], [.05, .47], [0, .46]], { ...y, seg: 34 }); k.lathe([[.06, .44], [.07, .47], [.03, .49], [0, .49]], { c: '#7a9a35', seg: 12 });
      const q = rng('lemon'); for (let i = 0; i < 30; i++) { const t = -.32 + q() * .62, a = (i + q()) * 12 * D, r = .374 * sqrt(max(0, 1 - pow((t - .02) / .52, 2))); k.ball(.009, { c: '#f0b000', p: [sin(a) * r, t, cos(a) * r], seg: 5 }); } });
    k.at({ p: [-.42, .58, -.02], r: [0, 10, 0] }, () => { leaf(k, .46, .15, { r: [14, 0, 6] }); leaf(k, .3, .1, { r: [30, 40, 62], c: '#2f8f45' }); });
    k.at({ p: [.3, .265, .34], r: [-14, 18, 0] }, () => { citrus(k, .265, '#ffd21f', '#ffe45c', {}); k.dome([.262, .2, .262], { ...y, p: [0, 0, -.02], r: [-90, 0, 0] }); [[.1, .05], [-.09, .1], [.02, -.12]].forEach(([x, q]) => k.ball([.012, .024, .008], { c: '#fffbe6', p: [x, q, .04], r: [0, 0, -Math.atan2(x, q) / D] })); });
  },
  leaf(k) {
    const W = u => .4 * pow(sin(PI * pow(min(.999, max(.001, u)), .7)), .9) * (1 - .05 * abs(sin(u * PI * 9))), S = (u, v) => [v * W(u) + .12 * sin(u * 2.6), .3 + u * 1.12, .2 * abs(v) * W(u) - .26 * u * u + .08 * u];
    k.at({ r: [-4, 6, -14] }, () => {
      sheet(k, S, .014, { c: '#2f9a48', c2: '#86d957', nu: 36, nv: 8, m: 'gloss' });
      k.tube([[-.17, .0, .14], [-.06, .13, .06], [0, .3, 0], ...[.25, .5, .75, .97].map(u => S(u, 0))], .034, { c: '#c6ef86', r2: .012, seg: 8, tseg: 28 });
      [.1, .24, .38, .52, .66].forEach(u => k.both(s => k.tube([S(u, 0), S(u + .06, .4 * s), S(u + .14, .8 * s)], .028, { c: '#c6ef86', r2: .008, seg: 6, tseg: 8 })));
      [[-.14, .74, .085, 1], [.2, .98, .02, .7]].forEach(([x, y, z, q]) => { k.ball([.06 * q, .07 * q, .04], { c: '#bfeeff', m: 'gloss', p: [x, y, z] }); k.ball(.013 * q, { c: '#ffffff', m: 'glow', p: [x - .02 * q, y + .03 * q, z + .034] }); });
    });
    k.at({ p: [.02, .0, .2] }, () => { k.at({ r: [0, 62, 0] }, () => { k.ball([.1, .075, .12], { c: '#e2352c', c2: '#ff6a55', m: 'gloss', p: [0, .075, 0] }); k.both(s => [[50, 45], [110, 40]].forEach(([a, e]) => patch(k, [.1, .075, .12], a * s, e, 16, { c: 'ink', p: [0, .075, 0], n: 10 }))); k.ball([.06, .055, .045], { c: 'ink', m: 'gloss', p: [0, .07, .12] }); k.both(s => k.ball([.017, .02, .01], { c: 'white', p: [.026 * s, .085, .158] })); }); });
  },
  log(k) {
    const bark = '#8a5636';
    k.at({ p: [0, .33, 0], r: [0, -34, 0] }, () => {
      const g = new THREE.LatheGeometry([[.3, -.62], [.335, -.6], [.33, -.3], [.32, 0], [.33, .3], [.335, .6], [.3, .62]].map(p => new THREE.Vector2(...p)), 72), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), q = 1 + .055 * abs(sin(a * 9 + .5 * sin(y * 5))) - .02; p.setX(i, x * q); p.setZ(i, z * q); }
      g.computeVertexNormals(); k.geo(g, { c: bark, r: [0, 0, -90] });
      k.both(s => [[.3, '#f2cd94'], [.245, '#d9a566'], [.215, '#f2cd94'], [.16, '#d9a566'], [.13, '#f2cd94'], [.07, '#cf9552']].forEach(([r, c], i) => k.cyl(r, r, .02, { c, p: [(.615 + i * .004) * s, 0, 0], r: [0, 0, 90], seg: 26 })));
      k.box(.02, .012, .2, { c: '#b9824a', p: [.63, .03, .15], r: [12, 0, 0], b: 0 });
      k.at({ p: [-.16, .28, .12], r: [24, 0, 14] }, () => { k.cyl(.09, .12, .26, { c: '#9a6240', p: [0, .06, 0], seg: 14 }); k.cyl(.074, .074, .02, { c: '#f2cd94', p: [0, .19, 0], seg: 14 }); k.cyl(.04, .04, .024, { c: '#d9a566', p: [0, .19, 0], seg: 12 }); leaf(k, .24, .08, { p: [.05, .12, .06], r: [20, 20, -46], nu: 7 }); leaf(k, .18, .06, { p: [-.05, .12, .06], r: [20, -20, 50], nu: 7 }); });
      [[.28, .1, .3, 1], [.42, .18, .28, .7]].forEach(([x, y, z, q]) => k.at({ p: [x, y, z], r: [58, 0, -8], s: q }, () => { k.cyl(.035, .045, .14, { c: '#fff1da', p: [0, .05, 0], seg: 10 }); k.dome([.12, .1, .12], { c: '#e2413a', c2: '#ff6a55', m: 'gloss', p: [0, .1, 0], seg: 16 }); k.ball([.11, .02, .11], { c: '#fff1da', p: [0, .1, 0] }); [[0, .2, 0], [.07, .16, .04], [-.06, .165, .05], [.01, .165, -.08]].forEach(p => k.ball([.02, .014, .02], { c: 'white', p })); }));
      [[-.4, .3, -.05, .13], [.12, .33, -.06, .11], [-.02, .32, .04, .09]].forEach(([x, y, z, r]) => k.ball([r * 1.3, r * .45, r], { c: '#6fb84a', c2: '#9ad65f', p: [x, y, z] }));
    });
  },
  /* ---------- M ---------- */
  moon(k) {
    const R = .43, P = a => [cos(a * D) * R, .72 + sin(a * D) * R, 0];
    k.lathe([[.4, 0], [.5, .06], [.42, .13], [0, .15]], { c: '#a9c9f2', c2: '#eaf4ff', seg: 26 }); [[-.34, .15, .14, .17], [-.12, .17, .24, .19], [.14, .16, .2, .18], [.38, .13, .06, .15], [.1, .15, -.22, .18], [-.24, .14, -.16, .17]].forEach(([x, y, z, r]) => k.ball([r, r * .8, r], { c: '#b9d5f7', c2: '#ffffff', p: [x, y, z] }));
    k.at({ p: [0, .02, 0], r: [0, 0, 0] }, () => {
      worm(k, [62, 85, 110, 140, 172, 204, 236, 262, 286, 306].map(P), t => .225 * pow(sin(PI * (.02 + t * .96)), .85), { c: '#ffbf1f', c2: '#ffe96a', tseg: 40, seg: 18, m: 'gloss' });
      k.at({ p: [-.405, .74, .205], r: [0, 4, 0] }, () => { k.both(s => { k.ring(.04, .0125, { c: 'ink', arc: 180, r: [0, 0, 180], p: [.085 * s + .02, .05, .025], seg: 10 }); k.ball([.04, .026, .014], { c: '#ff8a5c', p: [.13 * s + .02, -.04, .0], r: [0, 28 * s, 0] }); }); k.ring(.05, .013, { c: 'ink', arc: 180, r: [0, 0, 180], p: [.02, -.045, .022], seg: 10 }); });
      [[232, .66], [255, .5]].forEach(([a, q]) => { const p = P(a); k.ball([.035, .035, .012], { c: '#f0a312', p: [p[0], p[1], .2 * q + .055 * q] }); });
      const h = P(66); k.tube([[h[0], h[1], 0], [h[0] + .06, h[1] - .02, 0], [h[0] + .1, h[1] - .18, 0]], .01, { c: '#fff4de', seg: 5 }); k.at({ p: [h[0] + .1, h[1] - .3, 0], r: [0, 0, 10] }, () => k.star(.15, .09, { c: '#7ec8ff', c2: '#c6e8ff', m: 'gloss', b: .03, inner: .55 }));
    });
  },
  monkey(k) {
    const c = '#8f5a36', t = '#f6cf9e', R = [.36, .34, .34];
    plush(k, { c, belly: t, feet: c, pad: t, ear: 'none', blush: '#ff9d8a', muzzle: 0, nose: null, mouth: 'none', el: 6, gap: 22, arm: s => s > 0 ? [-64, 0, 30] : [-30, 0, -60],
      hand: (k, s) => { k.ball(.08, { c: t, p: [0, .0, -.02] }); if (s > 0) k.at({ p: [.02, -.02, .06], r: [70, 20, 20] }, () => { worm(k, [[-.02, -.2, 0], [.05, -.08, 0], [.05, .1, 0], [-.03, .24, 0]], q => .065 * pow(sin(PI * (.12 + q * .76)), .5), { c: '#ffc51f', c2: '#ffe45c', seg: 6, tseg: 12 }); k.ball(.025, { c: '#6d4a2c', p: [-.035, .26, 0] }); k.ball(.022, { c: '#6d4a2c', p: [-.025, -.21, 0] }); }); },
      onHead: k => { k.both(s => { patch(k, R, 21 * s, 6, [21, 25], { c: t, n: 20 }); k.ball([.13, .14, .06], { c, p: [.4 * s, .0, -.02], r: [0, 18 * s, 0] }); k.ball([.085, .095, .04], { c: t, p: [.405 * s, 0, .02], r: [0, 18 * s, 0] }); }); k.ball([.215, .145, .14], { c: t, p: [0, -.135, .245] }); nostrils(k, c, -.085, .382, .025, .55); k.ring(.085, .013, { c: '#5a3422', arc: 180, r: [0, 0, 180], p: [0, -.13, .383], s: [1, .7, 1], seg: 14 });
        k.both(s => k.ball([.05, .1, .05], { c, p: [.03 * s, .35, .02], r: [-20, 0, -24 * s] })); } });
    worm(k, [[.05, .12, -.24], [.3, .1, -.34], [.5, .3, -.3], [.46, .56, -.24], [.3, .6, -.22], [.3, .46, -.22], [.38, .46, -.22]], q => .048 - q * .01, { c, seg: 8, tseg: 30 });
  },
  milk(k) {
    const b = '#3f8fe6', w = { c: '#eef5ff', c2: '#ffffff' };
    k.at({ p: [.24, 0, -.16] }, () => { // 우유병
      k.lathe([[0, .04], [.27, .04], [.285, .1], [.285, .56], [.2, .8], [.13, .92], [.13, 1.0], [0, 1.0]], { ...w, m: 'gloss', seg: 32, sharp: true, crisp: true });
      k.lathe([[0, 0], [.29, 0], [.32, .05], [.32, .58], [.24, .8], [.165, .94], [.165, 1.12]], { c: '#a8d6f4', c2: '#e3f5ff', m: 'glass', seg: 30, sharp: true }); k.ring(.165, .026, { c: '#cbe7f7', m: 'gloss', p: [0, 1.08, 0], r: [90, 0, 0] }); k.ring(.295, .018, { c: '#bfe0f4', m: 'gloss', p: [0, .02, 0], r: [90, 0, 0], seg: 28 });
      k.lathe([[.18, 1.1], [.19, 1.13], [.18, 1.2], [.13, 1.225], [0, 1.23]], { c: '#2f78d0', c2: '#5fa8f5', m: 'gloss', seg: 24, sharp: true });
      k.cyl(.327, .327, .32, { c: b, p: [0, .33, 0], seg: 30, open: true }); [.2, .46].forEach(y => k.cyl(.331, .331, .025, { c: 'white', p: [0, y, 0], seg: 30, open: true })); });
    [0, 180].forEach(a => k.at({ p: [.24, .33, -.16], r: [0, a, 0] }, () => { k.at({ s: [1, 1, 1] }, () => { k.ball([.1, .085, .03], { c: 'white', p: [0, 0, .322] }); k.both(s => { k.ball([.035, .02, .015], { c: 'white', p: [.115 * s, .035, .31], r: [0, 0, -20 * s] }); k.ball([.012, .016, .008], { c: 'ink', p: [.035 * s, .025, .35] }); }); k.ball([.06, .035, .015], { c: 'pink', p: [0, -.035, .345] }); }); }));
    tumbler(k, .27, .66, '#f2f7ff', '#ffffff', '#ffffff', { p: [-.24, 0, .2] }); k.at({ p: [-.24, 0, .2] }, () => { [[.18, '#5fb0f2'], [.24, '#ffffff'], [.3, '#5fb0f2']].forEach(([y, c]) => k.cyl(.2475 + y * .055, .2445 + y * .055, .045, { c, p: [0, y, 0], seg: 28, open: true })); });
    k.lathe([[.15, 0], [.14, .022], [0, .03]], { c: '#fffaf0', m: 'gloss', p: [.18, 0, .36], s: [1.3, 1, .8], seg: 18 }); // 흘린 우유
  },
  mouse(k) {
    // 귀가 아주 크고 몸이 작은 생쥐가 치즈를 안고 있음
    const g = '#aab2c2', pk = '#ffa9b9';
    noArms(k, () => animal(k, { c: g, belly: '#f4ebe8', pose: 'sit', ear: 'none', tail: 'none', feet: pk, fat: .9, muzzle: .13, snout: .1, nose: '#ff7f99', head: 1.22, neck: -.06, el: 3, gap: 26, eyeScale: 1.12, mouth: 'open', onHead: k => {
      k.both(s => k.at({ p: [.37 * s, .27, -.06], r: [0, -14 * s, -8 * s] }, () => { k.ball([.28, .28, .055], { c: g }); k.ball([.205, .205, .035], { c: pk, p: [0, -.01, .036] }); })); whiskers(k, '#6d7689', .34); k.tube([[0, .33, 0], [.02, .41, .02]], .018, { c: g, r2: .006, seg: 6 }); k.tube([[.03, .33, 0], [.08, .39, 0]], .018, { c: g, r2: .006, seg: 6 }); } }));
    k.at({ p: [.02, .3, .4], r: [4, -12, 6] }, () => { k.slab([[-.24, -.12], [.24, -.12], [.24, .15]], .26, { c: '#ffb81f', c2: '#ffe066', b: .03 }); [[.12, -.02, .13, .036], [-.04, -.07, .13, .026], [.19, .06, .13, .022]].forEach(([x, y, z, r]) => k.ball([r, r, .014], { c: '#e0920f', p: [x, y, z] })); [[.235, .02, .05, .03], [.235, -.06, -.06, .024]].forEach(([x, y, z, r]) => k.ball([.014, r, r], { c: '#e0920f', p: [x, y, z] })); });
    k.both(s => { k.tube([[.17 * s, .5, .1], [.29 * s, .38, .24], [(s > 0 ? .235 : .15) * s, s > 0 ? .3 : .27, .45]], .054, { c: g, seg: 10, tseg: 8 }); k.ball([.06, .055, .055], { c: pk, p: [(s > 0 ? .23 : .13) * s, s > 0 ? .31 : .265, .48] }); });
    worm(k, [[.04, .06, -.26], [.34, .05, -.28], [.54, .1, -.12], [.5, .3, -.04], [.6, .5, -.06], [.52, .62, -.06]], q => .034 - q * .02, { c: pk, seg: 8, tseg: 26 });
  },
  /* ---------- N ---------- */
  nest(k) {
    const C = ['#a9713f', '#8a5630', '#c48f55', '#7a4a2a', '#d9a868'];
    k.lathe([[0, .02], [.28, .02], [.44, .12], [.5, .3], [.45, .4], [.36, .36], [.2, .26], [0, .24]], { c: '#5f3a20', c2: '#8a5630', seg: 26, n: 14 });
    for (let i = 0; i < 80; i++) { const h = (i * .7548) % 1, a = i * 137.5, f = (i * .5698 % 1), th = -70 + h * 175, len = 34 + f * 26, R0 = .47, r = .125 + f * .02, tilt = (f - .5) * 34;
      const q = d => { const t = (th + d * tilt * 2) * D, A = (a + d * len) * D, X = R0 + cos(t) * r * 1.1 - (sin(t) < -.3 ? .1 : 0); return [sin(A) * X, .3 + sin(t) * r * 1.45, cos(A) * X]; };
      k.tube([q(-.55), q(0), q(.55)], .021 + (i % 3) * .005, { c: C[i % 5], r2: .014, seg: 5, tseg: 4, caps: false }); }
    k.both(s => [0, 1, 2].forEach(i => k.tube([[.5 * s, .42 - i * .1, .1 - i * .16], [.64 * s, .5 - i * .1, .16 - i * .2], [.74 * s, .56 - i * .14, .16 - i * .24]], .015, { c: C[(i + 2) % 5], r2: .007, seg: 5, tseg: 5 })));
    [[-.18, .06, -16, '#4fb7dc'], [.18, .1, 14, '#5cc6e6'], [.0, -.18, 4, '#48aed6']].forEach(([x, z, a, c], j) => k.at({ p: [x, .53, z], r: [8, 0, -a], s: 1.08 }, () => { k.lathe([[0, -.23], [.12, -.18], [.175, -.03], [.14, .12], [.07, .21], [0, .235]], { c, c2: '#a5e4f5', m: 'gloss', seg: 18, n: 12 }); for (let i = 0; i < 9; i++) { const y = -.04 + (i * .7548 % 1) * .2, A = (i * 137.5 + j * 50) * D, r = .176 * sqrt(max(0, 1 - pow((y + .03) / .27, 2))); k.ball([.013, .015, .008], { c: '#3a7f9e', p: [sin(A) * r, y, cos(A) * r], r: [0, A / D, 0], seg: 6 }); } }));
    leaf(k, .24, .08, { p: [.5, .42, .24], r: [30, 30, -50], nu: 7 }); leaf(k, .2, .07, { p: [.47, .43, .28], r: [40, 0, 10], nu: 7 });
  },
  nose(k) {
    // 커다란 코 하나 (입술·이·발처럼 몸의 한 부분만). 뒤는 눈만 있는 얼굴판
    const cap = (x, y, z, A, B, ra, rb) => { const d = B.map((v, i) => v - A[i]), q = [x - A[0], y - A[1], z - A[2]], t = max(0, min(1, (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))); return Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t) - ra - (rb - ra) * t; };
    const N = (X, y, z) => { const x = abs(X); let v = smin(cap(X, y, z, [0, .34, .0], [0, -.02, .24], .085, .15), Math.hypot(X, (y + .12) * 1.06, z - .32) - .2, .12); v = smin(v, Math.hypot(x - .2, y + .185, z - .17) - .125, .07); return -smin(-v, Math.hypot((x - .094) * 1.05, y + .27, z - .425) - .07, .035); };
    const c0 = new THREE.Color('#ffae7e'), c1 = new THREE.Color('#ff7d68'), c2 = new THREE.Color('#ffc79c'), c = new THREE.Color();
    k.at({ p: [0, .64, 0], r: [-13, 0, 0] }, () => {
      k.ball([.74, .6, .2], { c: '#ffd2a8', c2: '#ffe9d0', p: [0, .04, -.06], seg: 36 }); k.ball([.8, .66, .14], { c: '#2f8fd8', c2: '#6cc6f2', p: [0, .04, -.13], seg: 36 });
      k.both(s => { k.ring(.09, .026, { c: 'ink', arc: 180, p: [.38 * s, .22, .1], r: [-16, 18 * s, 0], seg: 16 }); k.ball([.1, .062, .025], { c: '#ff9f8f', p: [.47 * s, -.06, .1], r: [0, 30 * s, 0] }); });
      k.at({ s: 1.34, p: [0, -.02, -.02] }, () => {
        blob(k, N, { nu: 44, nv: 34, C: [0, -.04, .14], R: .62, paint: (x, y, z) => { const t = max(0, 1 - Math.hypot(x, y + .12, (z - .5) * .8) / .24), u = max(0, min(1, (y - .1) / .3)); return c.copy(c0).lerp(c2, u).lerp(c1, t * .75); } });
        k.both(s => k.ball([.064, .06, .024], { c: '#6d2425', p: [.082 * s, -.235, .395], r: [52, 22 * s, 0] })); k.ball([.05, .032, .012], { c: '#fff6ee', m: 'gloss', p: [-.055, -.035, .488], r: [-34, -14, 24] });
      });
    });
  },
  nut(k) {
    // 견과 모둠: 반 쪼갠 호두(가장 큼), 온 호두, 땅콩, 아몬드, 도토리
    const wr = (x, y, z) => sin(x * 9 + sin(y * 7) * 1.8) * cos(y * 8 + z * 6), walnut = q => (x, y, z) => Math.hypot(x / .95, y, z / .95) - q * (1 + .045 * wr(x / q, y / q, z / q) + .05 * max(0, 1 - abs(x) / (q * .09)));
    k.at({ p: [.2, .36, -.32], r: [10, 24, -14] }, () => blob(k, walnut(.35), { nu: 24, nv: 14, R: .45, c: '#a06a38', c2: '#dba765' }));
    k.at({ p: [-.22, .42, .14], r: [-20, 4, -6] }, () => {
      blob(k, (x, y, z) => max(walnut(.42)(x, y, z), z - .02), { nu: 24, nv: 12, C: [0, 0, -.05], R: .5, c: '#94602f', c2: '#cf9a5a' });
      k.at({ r: [90, 0, 0], s: [.95, 1, 1] }, () => k.lathe([[.425, -.02], [.43, .03], [.405, .05], [.365, .03], [.35, -.02], [0, -.06]], { c: '#a8703c', c2: '#f2d3a0', seg: 24, sharp: true }));
      // 알맹이: 뇌처럼 주름진 두 쪽
      k.both(s => blob(k, (x, y, z) => { const a = Math.atan2(y, x + .05), r = Math.hypot(x, y); return Math.hypot(x / .54, y, z / .62) * .56 - .17 + .03 * cos(a * 6) * min(1, r * 6) + .012 * sin(r * 46); }, { nu: 24, nv: 14, R: .4, p: [.175 * s, 0, .03], s: [s, 1, 1], c: '#b06f30', c2: '#e8ac62' }));
      k.box(.028, .66, .08, { c: '#7d4d24', p: [0, 0, .02], b: .012 });
    });
    k.at({ p: [.52, .185, .34], r: [0, -18, 68] }, () => { const P = (x, y, z) => smin(Math.hypot(x, (y - .2) * .92, z) - .135, Math.hypot(x, (y + .2) * .92, z) - .155, .3); blob(k, (x, y, z) => P(x, y, z) + min(1, Math.hypot(x, z) * 9) * .005 * sin(Math.atan2(x, z) * 6), { nu: 26, nv: 16, R: .5, c: '#c98a3e', c2: '#eebd6c' });
      for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { const y = -.29 + j * .115, a = (i + (j % 2) * .5) / 7 * PI * 2; let r = .24; while (r > .03 && P(sin(a) * r, y, cos(a) * r) > .001) r -= .004; if (r > .05) k.ball([.017, .032, .01], { c: '#a8692a', p: [sin(a) * r, y, cos(a) * r], r: [0, a / D, 0], seg: 6 }); } });
    [[-.62, .12, .5, 30, 80, 1], [.04, .12, .66, -14, -78, 1.05]].forEach(([x, y, z, a, b, q]) => k.at({ p: [x, y, z], r: [18, a, b], s: q }, () => { k.lathe([[0, -.24], [.075, -.2], [.14, -.06], [.13, .06], [.07, .19], [0, .26]], { c: '#9c4e22', c2: '#cf7f40', s: [1, 1, .72], seg: 14, n: 10 }); [-60, -20, 20, 60].forEach(q => k.tube([-.19, -.06, .06, .19].map((h, i) => { const r = [.079, .1415, .1315, .072][i]; return [sin(q * D) * r, h, cos(q * D) * r * .72]; }), .006, { c: '#7d3a14', seg: 4, tseg: 7, caps: false })); }));
    k.at({ p: [-.82, .27, .02], r: [4, 0, 24], s: .62 }, () => k.at({ p: [0, -.42, 0] }, () => { k.lathe([[0, -.03], [.035, 0], [.1, .05], [.26, .16], [.345, .36], [.35, .56], [.3, .66]], { c: '#a85c22', c2: '#e8a04c', m: 'gloss', seg: 16, n: 9 }); k.lathe([[.3, .54], [.4, .555], [.425, .62], [.38, .76], [.25, .87], [.08, .92], [0, .925]], { c: '#74492a', c2: '#a87444', seg: 16, n: 9 }); [[9, .63, .42, 0], [8, .75, .38, 14], [4, .86, .22, 0]].forEach(([n, y, r, q], j) => { for (let i = 0; i < n; i++) k.at({ r: [0, i / n * 360 + q, 0] }, () => k.ball([.09, .068, .03], { c: '#b0804c', p: [0, y, r], r: [-22 - j * 18, 0, 0], seg: 6 })); }); k.tube([[0, .9, 0], [-.05, 1.1, .01]], .04, { c: '#74492a', seg: 6, tseg: 3 }); }));
  },
  net(k) {
    const w = '#2fa9a0', H = .4;
    k.at({ p: [.36, .02, .05], r: [0, 0, 26] }, () => { k.cyl(.035, .038, .95, { c: '#c98245', c2: '#eab070', p: [0, .48, 0], seg: 12 }); k.cyl(.048, .048, .26, { c: '#f0503f', p: [0, .15, 0], seg: 12 }); k.ball([.05, .04, .05], { c: '#d63d30', p: [0, .02, 0] }); [.08, .15, .22].forEach(y => k.ring(.047, .008, { c: '#ffd0c4', p: [0, y, 0], r: [90, 0, 0], seg: 12 })); k.cyl(.05, .05, .1, { c: 'gold', m: 'gloss', p: [0, .93, 0], seg: 14 });
      k.at({ p: [0, .97 + H, 0], r: [0, 26, 0] }, () => {
        k.ring(H, .036, { c: '#ffb52e', c2: '#ffdc5a', m: 'gloss', seg: 36, tseg: 8 });
        const B = (u, a) => { const r = (H - .01) * pow(1 - u * u, .55), z = -u * .62; return [cos(a) * r + u * u * -.12, sin(a) * r - u * u * .24, z]; };
        for (let i = 0; i < 14; i++) k.tube([0, .25, .5, .72, .9, .995].map(u => B(u, i / 14 * 2 * PI)), .0095, { c: w, seg: 4, tseg: 10, caps: false });
        [.16, .32, .48, .64, .79, .91].forEach(u => k.tube(Array.from({ length: 12 }, (_, i) => B(u, i / 6 * PI)), .0095, { c: w, seg: 4, tseg: 26, closed: true }));
        k.geo((() => { const g = new THREE.SphereGeometry(1, 20, 8, 0, 2 * PI, 0, PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)); p.setXYZ(i, ...B(min(.999, u), a)); } g.computeVertexNormals(); return g; })(), { c: '#a5ece4', m: 'glass' });
        // 테에 앉은 나비
        k.at({ p: [-.3, .32, .06], r: [6, 24, 24], s: 1.35 }, () => { k.both(s => { k.ball([.1, .085, .014], { c: '#ff7eb6', p: [.1 * s, .06, .0], r: [0, -24 * s, 30 * s] }); k.ball([.07, .06, .014], { c: '#ffb1d2', p: [.08 * s, -.06, .0], r: [0, -24 * s, -20 * s] }); k.ball([.035, .035, .012], { c: '#ffe45c', p: [.12 * s, .07, .018], r: [0, -24 * s, 0] }); k.tube([[.0, .09, 0], [.03 * s, .16, .01]], .008, { c: 'ink', seg: 5 }); }); k.cap(.022, .2, { c: 'ink' }); }); }); });
    k.lathe([[.3, 0], [.32, .04], [.2, .1], [0, .11]], { c: '#5fae4f', c2: '#97d868', p: [.34, 0, .05], seg: 24 }); [[.16, .2], [.5, .2]].forEach(([x, z], i) => flower(k, i ? '#ffffff' : '#ffd23f', { p: [x, .13, z], s: .7, r: [-20, 0, 0] })); [.24, .42, .54].forEach((x, i) => k.cone(.03, .16, { c: '#4a9a45', p: [x, .14, .16 - i * .08], r: [0, 0, 10 - i * 12], seg: 6 }));
  },
  /* ---------- O ---------- */
  octopus(k) {
    const p = '#8a56dc', l = '#d9bcff', R = [.42, .43, .4];
    k.spin(8, i => k.at({ r: [0, 22.5, 0] }, () => { const u = i % 2, T = [[0, .42, .14], [0, .2, .33], [0, .09, .54], [.03, .12, .74 - u * .04], [.08, .28, .8 - u * .06], [.14, .38, .7 - u * .05], [.15, .3, .62 - u * .04]], rf = t => .135 * (1 - t * .8) + .012, cv = new THREE.CatmullRomCurve3(T.map(V));
      worm(k, T, rf, { c: '#7a48cc', c2: '#a778f0', tseg: 18, seg: 8, m: 'gloss' });
      [.52, .62, .71, .79].forEach(t => { const q = cv.getPointAt(t), g = cv.getTangentAt(t), n = V([0, g.z, -g.y]).normalize(); if (n.z < 0 || t < .55) n.set(0, abs(n.y), abs(n.z)); q.addScaledVector(n, rf(t) * .93); k.ball([.034, .034, .014], { c: l, p: q.toArray(), r: [-Math.asin(n.y) / D, 0, 0], seg: 8 }); }); }));
    k.at({ p: [0, .84, -.02] }, () => { k.ball(R, { c: '#7f4bd2', c2: '#b083f5', m: 'gloss' }); face(k, { R, gap: 22, el: -2, scale: 1.35, nose: null, mouth: 'none', blush: '#ff86b8' }); k.ring(.05, .02, { c: '#5a2f9e', p: [0, -.15, .378], r: [22, 0, 0], seg: 14 }); [[-30, 52, 9], [2, 60, 7], [34, 46, 10], [70, 34, 7], [130, 40, 10], [180, 30, 8], [230, 45, 10], [-75, 36, 8]].forEach(([a, e, q]) => patch(k, R, a, e, q, { c: l, m: 'gloss' })); });
  },
  ox(k) {
    const c = '#7a4830', d = '#4a2c25', w = '#f3dcae';
    k.at({ r: [0, -24, 0] }, () => { animal(k, { c, belly: '#96603f', ear: 'none', tail: 'none', feet: d, fat: 1.42, len: .52, legs: .17, head: 1.05, muzzle: .215, muzzleC: '#eec39a', snout: .05, nose: null, el: 10, gap: 28,
      onBody: k => { k.ball([.29, .2, .24], { c, p: [0, .22, .22] }); worm(k, [[0, .1, -.5], [.08, .02, -.62], [.14, -.2, -.62]], () => .03, { c, seg: 8 }); k.ball([.06, .1, .06], { c: d, p: [.15, -.26, -.62] }); },
      onHead: k => { wideEars(k, c, '#d99a86', { y: .02, a: -24 }); k.both(s => { worm(k, [[.12 * s, .27, .0], [.38 * s, .3, .02], [.6 * s, .38, .08], [.66 * s, .58, .12]], t => .095 * (1 - t) + .014, { c: '#d9b87e', c2: '#fff3d6', seg: 10, tseg: 18 }); }); k.ball([.17, .11, .13], { c: d, p: [0, .31, .05] }); [[-.1, .25, .2], [0, .22, .26], [.1, .25, .2]].forEach(p => k.ball([.07, .09, .06], { c: d, p })); nostrils(k, '#a8644a', -.06, .425, .085, 1.15); k.ring(.075, .018, { c: 'gold', m: 'gloss', p: [0, -.16, .425], r: [-10, 0, 0], seg: 18 }); } }); });
  },
  otter(k) {
    const c = '#8f5f42', b = '#f3dcbc', d = '#6d452e';
    k.lathe([[.84, 0], [.88, .06], [.84, .12], [0, .12]], { c: '#2f8fd8', c2: '#6cc6f2', seg: 36, n: 8, m: 'gloss', s: [1, 1, .7] }); [[.64, .016], [.78, .012]].forEach(([r, t]) => k.ring(r, t, { c: '#d3f1ff', p: [.02, .122, .02], r: [90, 0, 0], s: [1.04, .64, 1], seg: 36, tseg: 5 }));
    k.at({ p: [0, .12, .0], r: [0, 8, 0] }, () => {
      k.ball([.52, .2, .27], { c, p: [-.02, .08, 0], r: [0, 0, 6] }); k.ball([.42, .15, .2], { c: b, p: [0, .15, .02], r: [0, 0, 7] });
      worm(k, [[-.42, .06, 0], [-.68, .1, .02], [-.86, .26, .04]], t => .1 - t * .07, { c, seg: 10 });
      k.both(s => { k.tube([[-.34, .12, .16 * s], [-.46, .26, .17 * s]], .07, { c, seg: 10, tseg: 4 }); k.at({ p: [-.48, .3, .17 * s], r: [0, 0, 24] }, () => { k.ball([.05, .1, .09], { c: d }); [-1, 0, 1].forEach(i => k.ball([.035, .05, .03], { c: d, p: [0, .08, i * .055] })); });
        k.tube([[.28, .2, .2 * s], [.16, .32, .22 * s], [.05, .36, .1 * s]], .058, { c, r2: .05, seg: 8, tseg: 8 }); k.ball(.058, { c: d, p: [.04, .36, .09 * s] }); });
      k.at({ p: [.02, .43, .0], r: [-24, 0, 0] }, () => k.star(.17, .09, { c: '#ff7a5c', c2: '#ffa07a', b: .03, inner: .52 })); k.ball(.022, { c: '#ffd0b8', p: [.02, .45, .05] });
      k.at({ p: [.48, .42, .06], r: [-14, 4, -8], s: 1.08 }, () => { const R = [.34, .3, .31]; head(k, { R, c, muzzleC: b, muzzle: .17, snout: .05, ear: 'none', nose: '#4a2c25', el: 8, gap: 27, mouth: 'smile' }); k.both(s => { k.ball([.075, .07, .045], { c: d, p: [.3 * s, .19, -.03] }); }); k.both(s => patch(k, R, 36 * s, -34, [26, 16], { c: b, lift: .006 })); whiskers(k, '#fff3df', .31); });
    });
    [[.5, .42, .05], [.62, .34, .035], [-.3, .5, .04]].forEach(([x, z, r]) => k.ball(r, { c: '#ffffff', m: 'gloss', p: [x, .13, z] }));
  },
  olive(k) {
    const o = { c: '#7f9a2a', c2: '#c0d452', m: 'gloss' };
    const one = (p, r, hole) => k.at({ p, r }, () => { k.lathe([[0, -.27], [.1, -.255], [.2, -.12], [.215, .03], [.16, .2], [.06, .265], [0, .265]], { ...o, seg: 28 }); k.ball([.02, .07, .01], { c: '#f4fbc4', m: 'gloss', p: [-.12, .06, .165], r: [-10, -36, 12] }); if (hole) { k.ring(.07, .022, { c: '#6f8a22', p: [0, -.252, 0], r: [90, 0, 0], seg: 18 }); k.ball([.066, .045, .066], { c: '#e8372f', m: 'gloss', p: [0, -.262, 0] }); } else k.ball([.03, .014, .03], { c: '#5f7a22', p: [0, .265, 0] }); });
    one([-.2, .3, .02], [0, 0, -7]); one([.22, .36, -.06], [0, 0, 9]);
    one([.16, .215, .36], [-82, 34, 0], true);
    worm(k, [[-.62, .84, -.04], [-.24, .8, 0], [.1, .92, -.03], [.52, 1.12, -.06]], t => .032 - t * .012, { c: '#8a6a44', c2: '#a98a58', seg: 8 });
    k.tube([[-.23, .8, 0], [-.22, .7, .01], [-.21, .56, .02]], .016, { c: '#8a9a4a', seg: 6 }); k.tube([[.12, .93, -.03], [.2, .8, -.04], [.2, .62, -.06]], .016, { c: '#8a9a4a', seg: 6 });
    [[-.6, .84, 78, .4], [-.46, .83, 28, .36], [-.3, .81, -28, .34], [-.06, .85, 30, .4], [.08, .92, -72, .36], [.24, 1.0, 26, .36], [.38, 1.06, -78, .4], [.5, 1.11, -30, .42]].forEach(([x, y, a, l], i) => leaf(k, l, .07, { p: [x, y, -.03], r: [i % 2 ? 26 : 8, 0, a], c: i % 2 ? '#5a8a4a' : '#4a7d44', c2: i % 2 ? '#a9cc84' : '#8fbd72', vein: '#d3e8b4', nu: 7 }));
  },
  /* ---------- P ---------- */
  pig(k) {
    const c = '#ff9fb4', d = '#ff7f9c';
    k.at(TURN, () => animal(k, { c, belly: '#ffc2cf', ear: 'none', tail: 'none', fat: 1.28, len: .43, legs: .16, muzzle: 0, nose: null, mouth: 'none', feet: '#c9607a', el: 8, gap: 28, head: 1.08, blush: '#ff6f8f',
      onBody: k => k.tube([[0, .06, -.42], [.06, .1, -.5], [.1, .18, -.5], [.03, .23, -.5], [-.02, .15, -.53], [.05, .09, -.58], [.12, .16, -.6]], .028, { c: d, r2: .02, seg: 8, tseg: 26 }),
      onHead: k => { k.cyl(.145, .155, .14, { c: d, p: [0, -.07, .36], r: [90, 0, 0], seg: 24 }); k.ring(.13, .022, { c: d, p: [0, -.07, .428], seg: 24 }); k.cyl(.13, .13, .012, { c: '#ff93ac', p: [0, -.07, .434], r: [90, 0, 0], seg: 24 }); k.both(s => k.ball([.026, .044, .012], { c: '#a83e5a', p: [.052 * s, -.07, .441] })); k.ring(.06, .013, { c: '#a83e5a', arc: 180, r: [18, 0, 180], p: [0, -.235, .29], seg: 12 });
        k.both(s => k.at({ p: [.215 * s, .25, .04], r: [24, 0, -26 * s] }, () => { k.lathe([[.0, -.03], [.115, 0], [.12, .06], [.07, .18], [.02, .26], [0, .265]], { c, s: [1, 1, .45], seg: 18 }); k.lathe([[0, -.02], [.075, .01], [.078, .06], [.045, .15], [0, .2]], { c: d, s: [1, 1, .35], p: [0, 0, .034], seg: 14 }); })); } }));
  },
  pizza(k) {
    const ch = '#ffc93a', cr = '#d98a3d', E = y => .5 * y;
    k.at({ p: [.05, .06, 0], r: [-9, 0, -11] }, () => {
      k.slab(s => { s.moveTo(-.035, .02); s.lineTo(-E(1.0), 1.0); s.quadraticCurveTo(0, 1.17, E(1.0), 1.0); s.lineTo(.035, .02); s.quadraticCurveTo(0, -.04, -.035, .02); }, .07, { c: '#c97a35', c2: '#e8a55a', p: [0, 0, -.045], b: .02 });
      k.slab(s => { s.moveTo(-.03, .05); s.lineTo(-E(.96), .98); s.quadraticCurveTo(0, 1.12, E(.96), .98); s.lineTo(.03, .05); s.quadraticCurveTo(0, -.02, -.03, .05); }, .07, { c: '#ffb91f', c2: '#ffdc62', p: [0, 0, .02], b: .025, m: 'gloss' });
      worm(k, [[-.51, 1.0, -.01], [-.27, 1.09, .01], [0, 1.12, .01], [.27, 1.09, .01], [.51, 1.0, -.01]], t => .095 + .012 * sin(t * 22), { c: '#c9762f', c2: '#efb064', seg: 14, tseg: 26 });
      [[-.36, 1.08, .06, .03], [.1, 1.14, .09, .04], [.38, 1.07, .07, .03], [-.12, 1.13, .09, .025]].forEach(([x, y, z, r]) => k.ball([r * 1.3, r, r * .5], { c: '#b0622a', p: [x, y, z] }));
      [[-.19, .82, .125], [.2, .78, .12], [.0, .5, .12], [.03, .98, .075]].forEach(([x, y, r], i) => { k.cyl(r, r, .03, { c: '#c92f25', p: [x, y, .06], r: [90, 0, 0], seg: 22 }); k.cyl(r * .86, r * .86, .034, { c: '#ea5240', p: [x, y, .061], r: [90, 0, 0], seg: 22 }); [[.4, .2], [-.3, .4], [-.1, -.45]].forEach(([a, b]) => k.ball([r * .13, r * .13, .006], { c: '#ff9a7a', p: [x + a * r, y + b * r, .079] })); });
      [[-.315, .66, .15], [-.185, .4, .12], [.3, .62, .17], [.165, .34, .13]].forEach(([x, y, l]) => { worm(k, [[x * .96, y + .03, .015], [x, y - l * .5, .02], [x, y - l, .02]], t => .03 + t * .014, { c: ch, m: 'gloss', seg: 8, tseg: 6 }); });
      [[.0, .69, 30], [-.33, .93, -60], [.33, .96, 80], [.06, .28, -20]].forEach(([x, y, a]) => leaf(k, .13, .05, { p: [x, y, .062], r: [-8, 0, a], bend: -.1, fold: .1, nu: 6 }));
    });
    [[.03, .02, .27, .06], [.24, .08, .16, .045], [-.17, .1, .15, .04], [.06, -.1, .2, .05]].forEach(([x, z, r, h]) => k.dome([r, h, r * .85], { c: '#ffb91f', c2: '#ffdc62', m: 'gloss', p: [x, 0, z] })); // 녹아내린 치즈
  },
  panda(k) {
    const d = '#3b3542', w = '#fff8ee', R = [.36, .34, .34];
    plush(k, { c: w, body: w, belly: w, arms: d, feet: d, ear: 'round', earC: d, earIn: '#5a5264', pad: '#ffb3bd', muzzle: .15, eyeScale: .95, gap: 25, arm: s => s > 0 ? [-74, 0, 34] : [-44, 0, 26],
      onHead: k => k.both(s => patch(k, R, 27 * s, 2, [14, 18], { c: d, rot: -28 * s, lift: .008 })), hand: (k, s) => { if (s > 0) k.at({ p: [0, .0, .05], r: [66, 0, -26] }, () => { [-.24, -.04, .16, .36].forEach((y, i) => { k.cyl(.036, .036, .19, { c: '#5fae3f', c2: '#a3dc62', p: [0, y, 0], seg: 10 }); k.ring(.037, .011, { c: '#4a9035', p: [0, y - .1, 0], r: [90, 0, 0], seg: 10 }); }); leaf(k, .27, .065, { p: [0, .4, 0], r: [10, 0, -48], nu: 7 }); leaf(k, .24, .06, { p: [0, .3, 0], r: [10, 0, 56], nu: 7 }); leaf(k, .22, .055, { p: [0, .44, 0], r: [0, 0, 8], nu: 7 }); }); } });
    k.ball([.25, .12, .22], { c: d, p: [0, .56, -.03] }); k.ball([.07, .065, .06], { c: d, p: [0, .2, -.26] });
  },
  pear(k) {
    k.lathe([[0, .05], [.1, .015], [.25, .02], [.4, .16], [.44, .36], [.37, .58], [.25, .76], [.2, .94], [.12, 1.06], [0, 1.07]], { c: '#8fbf2e', c2: '#dbe95c', m: 'gloss', seg: 36, n: 30 });
    k.tube([[0, 1.04, 0], [.01, 1.16, 0], [.07, 1.28, .01]], .026, { c: 'brown', r2: .034 }); leaf(k, .36, .125, { p: [.02, 1.13, .01], r: [12, 26, -64] });
    const q = rng('pear'); for (let i = 0; i < 30; i++) { const y = .16 + q() * .46, a = (i + q()) * 12 * D, r = y < .36 ? .44 - pow((.36 - y) / .36, 2) * .16 : .44 - pow((y - .36) / .22, 1.3) * .068; k.ball([.009, .009, .006], { c: '#6f9a22', p: [sin(a) * r, y, cos(a) * r], r: [0, a / D, 0], seg: 5 }); }
  },
  /* ---------- Q ---------- */
  queen(k) {
    const g = { c: '#f0a81e', c2: '#ffdc5a', m: 'gloss' }, r = '#d8344e', w = '#fff8ee';
    k.lathe([[0, .0], [.42, .0], [.44, .04], [.36, .22], [.24, .42], [.19, .56], [0, .58]], { c: '#c22a48', c2: '#f0607a', seg: 34, n: 18 }); k.ring(.425, .035, { ...g, p: [0, .05, 0], r: [90, 0, 0], seg: 34 });
    k.spin(9, () => k.heart(.09, .03, { ...g, p: [0, .17, .385], r: [-20, 0, 0], b: .01, seg: 5 })); k.ring(.222, .03, { ...g, p: [0, .5, 0], r: [90, 0, 0] });
    kid(k, { top: '#e8506c', pants: '#c22a48', shoes: r, hair: '#7a4226', hairStyle: 'bob', skirt: false, onHand: (k, s) => { if (s > 0) k.at({ p: [.0, .03, .04], r: [0, 0, -24] }, () => { k.cyl(.02, .02, .62, { ...g, p: [0, .12, .04], seg: 10 }); k.ball(.06, { c: '#4aa8ea', c2: '#bfeaff', m: 'gloss', p: [0, .47, .04] }); k.ring(.05, .014, { ...g, p: [0, .42, .04], r: [90, 0, 0], seg: 12 }); k.ball(.025, { ...g, p: [0, .55, .04] }); k.ball(.025, { ...g, p: [0, -.2, .04] }); }); } });
    k.spin(11, i => { k.ball([.085, .062, .07], { c: w, p: [0, .675, .175] }); if (i % 2) k.ball([.014, .022, .01], { c: 'ink', p: [0, .68, .245] }); }); k.ball(.04, { c: '#4aa8ea', m: 'gloss', p: [0, .64, .25] });
    k.both(s => k.ball([.085, .24, .17], { c: '#7a4226', p: [.315 * s, .95, -.04] })); k.at({ p: [0, 1.245, -.04], r: [-5, 0, 0] }, () => { k.lathe([[.235, 0], [.26, .02], [.27, .12], [.255, .12], [.24, .02]], { ...g, seg: 30, sharp: true }); k.ring(.25, .028, { ...g, p: [0, .02, 0], r: [90, 0, 0], seg: 28 }); k.dome([.235, .17, .235], { c: '#a82440', c2: '#e0506e', p: [0, .06, 0], seg: 20 });
      k.spin(6, i => { k.cone(.085, .2, { ...g, p: [0, .19, .255], r: [6, 0, 0], s: [1, 1, .4], seg: 10 }); k.ball(.036, { ...g, p: [0, .3, .27] }); k.ball([.03, .036, .016], { c: i % 2 ? '#4aa8ea' : '#e8405c', m: 'gloss', p: [0, .1, .272] }); }); });
  },
  quilt(k) {
    const C = ['#f0605a', '#ffc93f', '#4fb0e8', '#7cc96a', '#ff97b5', '#9a7be0'], W = .62;
    [['#ffd9a0', .1, .84], ['#8fcdf0', .28, .82], ['#ffb3c4', .46, .8]].forEach(([c, y, d]) => { k.box(1.22, .17, d, { c, p: [0, y, -.03], b: .08, seg: 3 }); k.both(s => k.box(.02, .012, d * .8, { c: 'white', p: [.61 * s, y, -.03], b: 0 })); });
    const L = [.66, .2, .42], path = (t, h) => { let q = t * (L[0] + L[1] + L[2]); if (q < L[0]) return [.565 + h, -.36 + q]; q -= L[0]; if (q < L[1]) { const a = q / L[1] * PI / 2, r = .13 + h; return [.435 + sin(PI / 2 - a) * r, .3 + sin(a) * r]; } q -= L[1]; return [.435 - q, .43 + h + .03 * sin(q / .42 * PI)]; };
    sheet(k, (u, v) => { const [y, z] = path(1 - u, 0); return [v * (W + .02), y - pow(abs(v), 12) * .03, z]; }, .022, { c: '#fff6e6', nu: 26, nv: 6, flat: true });
    const nr = 6, nc = 5; for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { const x0 = -W + c * 2 * W / nc + .012, x1 = x0 + 2 * W / nc - .024, t0 = r / nr + .012, t1 = (r + 1) / nr - .012, i = (c + r * 2) % 6;
      sheet(k, (u, v) => { const [y, z] = path(t1 + (t0 - t1) * u, .024); return [x0 + (v + 1) / 2 * (x1 - x0), y, z]; }, .045, { c: C[i], nu: 5, nv: 5, back: false });
      if ((r + c) % 2) { const [y, z] = path((t0 + t1) / 2, .066), [y2, z2] = path((t0 + t1) / 2 + .02, .066), a = Math.atan2(y - y2, z2 - z) / D; k.at({ p: [(x0 + x1) / 2, y, z], r: [a - 90, 0, 0] }, () => (r + c) % 4 === 1 ? k.heart(.12, .02, { c: '#fff6e6', b: .006, seg: 5 }) : k.star(.065, .02, { c: '#fff6e6', b: .006 })); } }
  },
};

/** 삼각형 예산(9천)을 넘으면 면 수를 줄여 다시 쌓기 */
const count = k => k.parts.reduce((n, p) => n + p.g.attributes.position.count / 3, 0);
const fit = f => k => { for (let q = 1; ; q *= .86) { f(lite(k, q)); if (count(k) <= 9000 || q < .3) return; k.parts.forEach(p => p.g.dispose()); k.parts = []; } };
export default Object.fromEntries(Object.entries(M).map(([id, f]) => [id, fit(f)]));
