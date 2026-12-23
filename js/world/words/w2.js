/* =========================================================
   단어 모델 2 (Q–Z, 짧은 a/e/i 단어 66개)
   앞(+Z)을 보고, 카메라는 살짝 왼쪽 위에서 봅니다 (모델의 +X 옆면이 보임)
   ========================================================= */
import { THREE, PAL } from '../kit.js';
import { animal, kid, face, ears, blob, smin } from '../critters.js';

const { sin, cos, PI, sqrt, abs, min, max, hypot } = Math;
const RAIN = ['#e8453c', '#ff9a3c', '#ffd23f', '#5cc06a', '#3d9be9', '#8e63d6'];
const KIT = '#f7a352', KIT_D = '#dd7a2c', INK = '#3a3140';
const V = (p) => new THREE.Vector3(...p);

/* ---------- 도우미 ---------- */
/** 작은 부품일수록 조각 수를 줄여 9천 삼각형 안에 맞춤 */
function lite(k, fn) {
  const P = Object.getPrototypeOf(k), size = (r) => max(...[].concat(r)) * k.mtx.getMaxScaleOnAxis();
  k.lod = 1; // 등장인물이 여럿인 장면은 k.lod < 1
  const q = (r) => Math.round(max(6, (r < .03 ? 7 : r < .06 ? 9 : r < .1 ? 11 : r < .17 ? 14 : r < .3 ? 19 : 25) * k.lod));
  k.ball = (r, o = {}) => P.ball.call(k, r, { ...o, seg: min(o.seg || 99, q(size(r))) });
  k.cap = (r, h, o = {}) => k.geo(new THREE.CapsuleGeometry(r, max(.001, h - r * 2), size(r) < .05 ? 2 : 3, o.seg || min(12, q(size(r)))), o);
  k.cyl = (a, b, h, o = {}) => P.cyl.call(k, a, b, h, { ...o, seg: o.seg || min(28, q(size([a, b])) + 6) });
  k.cone = (r, h, o = {}) => P.cone.call(k, r, h, { ...o, seg: o.seg || min(24, q(size(r)) + 2) });
  k.box = (w, h, d, o = {}) => P.box.call(k, w, h, d, { ...o, seg: o.seg || (size([w, h, d]) < .22 ? 1 : 2) });
  k.lathe = (pts, o = {}) => { const R = size(pts.map(p => p[0])), v = pts.map(p => new THREE.Vector2(max(0, p[0]), p[1])); return k.geo(new THREE.LatheGeometry(o.sharp ? v : new THREE.SplineCurve(v).getPoints((v.length - 1) * (R < .12 ? 2 : R < .25 ? 3 : 4)).map(p => (p.x = max(0, p.x), p)), o.seg || min(30, q(R) + 5)), o); };
  fn(k);
  for (const n of ['ball', 'cap', 'cyl', 'cone', 'box', 'lathe', 'lod']) delete k[n];
}
/** 캐릭터의 기본 팔(앞다리)을 빼고 그리기 → 팔은 arm() 으로 원하는 포즈 */
function noArms(k, isKid, fn) {
  const { ball, cap } = k, eq = (a, b) => abs(a - b) < 1e-6;
  k.cap = (r, h, o) => eq(r, isKid ? .062 : .066) && eq(h, isKid ? .32 : .36) ? k : cap(r, h, o);
  k.ball = (r, o) => (isKid ? r === .066 : Array.isArray(r) && r[0] === .075 && r[1] === .055 && r[2] === .09) ? k : ball(r, o);
  fn(); k.cap = cap; k.ball = ball;
}
/** 굵기가 변하는 관: rf(t) 는 배율 */
function rope(k, pts, r, o = {}, rf = (t) => sin(PI * min(1, max(0, t))) ** .55) {
  const curve = new THREE.CatmullRomCurve3(pts.map(V)), ts = o.tseg || max(8, pts.length * 5), rs = o.seg || 8;
  const g = new THREE.TubeGeometry(curve, ts, 1, rs), a = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= ts; i++) { curve.getPointAt(i / ts, c); const q = max(.0005, r * rf(i / ts)); for (let j = 0; j <= rs; j++) { const n = i * (rs + 1) + j; a.setXYZ(n, c.x + (a.getX(n) - c.x) * q, c.y + (a.getY(n) - c.y) * q, c.z + (a.getZ(n) - c.z) * q); } }
  g.computeVertexNormals(); const nn = g.attributes.normal; // 이음매 법선 맞추기
  for (let i = 0; i <= ts; i++) { const p = i * (rs + 1), q = p + rs; c.set(nn.getX(p) + nn.getX(q), nn.getY(p) + nn.getY(q), nn.getZ(p) + nn.getZ(q)).normalize(); nn.setXYZ(p, c.x, c.y, c.z); nn.setXYZ(q, c.x, c.y, c.z); }
  k.geo(g, o); if (o.open && !o.paint) return k;
  const A = new THREE.Color(PALC(o.c)), B = new THREE.Color(PALC(o.c2 || o.c));
  if (o.paint) { const a = k.parts[k.parts.length - 1].g.attributes.color, C = new THREE.Color(); for (let i = 0; i < ts; i++) { C.set(o.paint((i + .5) / ts)); for (let q = 0; q < rs * 6; q++) a.setXYZ(i * rs * 6 + q, C.r, C.g, C.b); } }
  // 열린 끝 막기 (색은 관의 세로 그라데이션에 맞춤)
  const ys = pts.map(p => p[1]), y0 = min(...ys) - r, y1 = max(...ys) + r;
  if (!o.open) [0, 1].forEach(t => { const q = r * rf(t); if (q < .004) return; const e = t ? pts[pts.length - 1] : pts[0], c = o.paint ? o.paint(t) : '#' + A.clone().lerp(B, (e[1] - y0) / (y1 - y0)).getHexString(); k.at({ p: o.p, r: o.r, s: o.s }, () => k.ball(q, { c, m: o.m, p: e, seg: rs })); });
  return k;
}
const PALC = (c) => PAL[c] || c || '#ffffff';
const line = (k, pts, r, o = {}) => k.tube(pts, r, { seg: 7, caps: false, ...o });
/** 볼록한 방석 모양: pts = 외곽선(가운데서 다 보이는 모양). o.pow 클수록 윗면이 평평 */
function puff(k, pts, d, o = {}) {
  let ol = pts.map(p => new THREE.Vector2(p[0], p[1]));
  if (!o.sharp) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), true, 'catmullrom', o.tension === undefined ? .5 : o.tension); ol = c.getSpacedPoints(o.n || 48).slice(0, -1).map(p => new THREE.Vector2(p.x, p.y)); }
  const n = ol.length, T = o.rings || [0, .45, .75, .92, 1], c = o.at || [0, 0], pw = o.pow || 2.4, pos = [], idx = [];
  if (THREE.ShapeUtils && THREE.ShapeUtils.area(ol) < 0) ol.reverse();
  for (const s of [1, -1]) {
    const b = pos.length / 3;
    T.forEach(t => ol.forEach(p => pos.push(c[0] + (p.x - c[0]) * t, c[1] + (p.y - c[1]) * t, s * d / 2 * (s > 0 && o.front !== undefined ? o.front : 1) * (1 - t ** pw) ** (1 / pw))));
    for (let i = 0; i < T.length - 1; i++) for (let j = 0; j < n; j++) {
      const a = b + i * n + j, e = b + i * n + (j + 1) % n, f = a + n, g = e + n;
      const tri = i ? [[a, f, e], [e, f, g]] : [[a, f, g]];
      tri.forEach(t => idx.push(...(s > 0 ? t : [t[0], t[2], t[1]])));
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return k.geo(g, o);
}
const polar = (n, f) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2 + PI / 2, r = f(a, i); return [cos(a) * r, sin(a) * r]; });
const puffStar = (k, R, d, o = {}) => puff(k, polar(10, (a, i) => i % 2 ? R * (o.inner || .56) : R), d, { n: 60, ...o });
/** 얇은 천/꽃잎: f(u,v) → [x,y,z], u∈[-1,1], v∈[0,1]. 가장자리로 갈수록 얇아짐 */
function sheet(k, f, nu, nv, th, o = {}) {
  const W = nu + 1, H = nv + 1, P = [], pos = [], idx = [], E = .004;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = i / nu * 2 - 1, v = j / nv, p = V(f(u, v));
    const du = V(f(min(1, u + E), v)).sub(V(f(max(-1, u - E), v))), dv = V(f(u, min(1, v + E))).sub(V(f(u, max(0, v - E))));
    const nr = du.cross(dv); if (nr.lengthSq() < 1e-16) nr.set(0, 0, 1); nr.normalize();
    P.push([p, nr, th / 2 * sqrt(max(0, (1 - u ** 6) * (1 - (2 * v - 1) ** 6)))]);
  }
  for (const s of [1, -1]) P.forEach(([p, n, e]) => pos.push(p.x + n.x * e * s, p.y + n.y * e * s, p.z + n.z * e * s));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1, q = W * H; idx.push(a, b, d, a, d, c, a + q, d + q, b + q, a + q, c + q, d + q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  k.geo(g, o);
  if (o.tint) { // tint(u,v) → THREE.Color: 꼭짓점마다 부드럽게 칠하기
    const a = k.parts[k.parts.length - 1].g.attributes.color, Q = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1], [0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]; let t = 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (const [x, y] of Q) { const c = o.tint((i + x) / nu * 2 - 1, (j + y) / nv); a.setXYZ(t++, c.r, c.g, c.b); }
  }
  if (o.paint) { // paint(u,v,면) → 색: 칸 단위로 칠하기
    const a = k.parts[k.parts.length - 1].g.attributes.color, c = new THREE.Color(); let t = 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const h = o.paint(i, j); if (h) c.set(h); for (let q = 0; q < 12; q++, t++) if (h) a.setXYZ(t, c.r, c.g, c.b); }
  }
  return k;
}
/** 타원체 표면을 따라가는 무늬: pts = [[좌우도, 상하도], ...] */
const srf = (R, az, el, out = 1) => { const a = az * PI / 180, e = el * PI / 180; return [R[0] * sin(a) * cos(e) * out, R[1] * sin(e) * out, R[2] * cos(a) * cos(e) * out]; };
const stripe = (k, R, pts, r, c, o = {}) => rope(k, pts.map(p => srf(R, p[0], p[1], .985)), r, { c, seg: 6, tseg: 9, ...o });
const HEAD = [.36, .34, .34];
/** 몸통 둘레 줄무늬 (animal 의 onBody 좌표): z 위치, a0~a1 = 꼭대기(90도) 기준 각 범위 */
function band(k, bw, len, z, a0, a1, r, c, o = {}) {
  const f = sqrt(max(.02, 1 - (z / len) ** 2)) * .985, pts = [];
  for (let i = 0; i <= 5; i++) { const a = (a0 + (a1 - a0) * i / 5) * PI / 180; pts.push([bw * f * cos(a), bw * .92 * f * sin(a), z + (o.sl || 0) * sin(a)]); }
  rope(k, pts, r, { c, seg: 6, tseg: 9 });
}
/** 팔: 어깨 → 손. bend = 팔꿈치 밀기 */
function arm(k, a, b, o = {}) {
  const m = o.bend || [0, 0, 0], r = o.r || .064;
  k.tube([a, [(a[0] + b[0]) / 2 + m[0], (a[1] + b[1]) / 2 + m[1], (a[2] + b[2]) / 2 + m[2]], b], r, { c: o.c, seg: 9, tseg: 8 });
  k.ball(o.hr || r * 1.14, { c: o.hand || o.c, p: b });
}
/** 모모 같은 주황 아기 고양이. arms: [오른손, 왼손] 위치를 주면 앞발을 그 자리로 */
function kitty(k, o = {}) {
  const pose = o.pose || 'sit', go = () => animal(k, {
    c: KIT, belly: 'cream', ear: 'point', earIn: 'pink', tail: 'long', tipC: 'cream', nose: '#e8707f', muzzle: .15, ...o, pose,
    onHead: () => {
      [[0, 0], [17, -3], [-17, -3]].forEach(([a, d]) => stripe(k, HEAD, [[a, 78 + d], [a * .9, 62], [a * .8, 46]], .026, KIT_D));
      k.both(s => stripe(k, HEAD, [[62 * s, 2], [78 * s, 5], [96 * s, 7]], .02, KIT_D));
      if (o.onHead) o.onHead(k);
    },
  });
  if (o.arms) { noArms(k, false, go); o.arms.forEach((h, i) => { const s = i ? -1 : 1; arm(k, [.17 * s, .53, .08], h, { c: KIT, hand: 'cream', r: .062, bend: o.bend ? [o.bend[0] * s, o.bend[1], o.bend[2]] : [.05 * s, -.03, .02] }); }); } else go();
  const sc = pose === 'sit' ? [[0, .625, .03], [84, 0, 0], .185] : pose === 'lie' ? [[0, .27, .1], [22, 0, 0], .25] : [[0, .545, .14], [48, 0, 0], .235];
  k.at({ p: sc[0], r: sc[1] }, () => { k.ring(sc[2], .058, { c: '#6cc6f2', seg: 20, tseg: 8 }); });
  if (pose === 'sit') { k.ball([.055, .05, .04], { c: '#54b3e4', p: [.1, .6, .205] }); k.at({ p: [.12, .5, .22], r: [-14, 14, 14] }, () => k.box(.085, .19, .045, { c: '#6cc6f2', c2: '#54b3e4', b: .02 })); }
}
/** 갈색 강아지 */
const puppy = (k, o = {}) => animal(k, { c: '#c98a52', belly: 'cream', ear: 'flop', earC: '#8a5433', tail: 'curl', mouth: 'open', ...o });
/** 막대 글자: 획 = 점 목록 */
const GL = {
  T: [[[-.4, 1], [.4, 1]], [[0, 1], [0, 0]]], A: [[[-.42, 0], [0, 1], [.42, 0]], [[-.24, .36], [.24, .36]]], X: [[[-.38, 0], [.38, 1]], [[-.38, 1], [.38, 0]]], I: [[[0, 0], [0, 1]]],
  Z: [[[-.38, 1], [.38, 1], [-.38, 0], [.38, 0]]], $: [[[.3, .78], [.17, .92], [-.12, .93], [-.3, .76], [-.18, .57], [.16, .44], [.3, .25], [.14, .08], [-.15, .07], [-.31, .22]], [[0, 1.1], [0, -.1]]],
  2: [[[-.3, .72], [-.02, 1], [.3, .72], [.05, .36], [-.32, 0]], [[-.32, 0], [.34, 0]]], 5: [[[.3, 1], [-.24, 1]], [[-.24, 1], [-.28, .56], [.02, .64], [.33, .32], [.02, 0], [-.32, .14]]], O: 0,
};
/** 글자 하나 (높이 h, 획 굵기 r). 각진 글자는 막대, 곡선 글자는 관 */
function glyph(k, ch, h, r, o = {}) {
  k.at({ p: o.p, r: o.r }, () => {
    if (ch === 'O') return k.ring(h / 2, r, { ...o, p: [0, h / 2, 0], r: [0, 0, 0], s: [.88, 1, 1], seg: 20, tseg: 8 });
    GL[ch].forEach(st => {
      const q = st.map(p => [p[0] * h, p[1] * h, 0]);
      if (q.length > 4) return k.tube(q, r, { c: o.c, m: o.m, seg: 8, tseg: 30 });
      if (ch === '2' && q.length > 2 || ch === '5' && q.length > 2) return k.tube(q, r, { c: o.c, m: o.m, seg: 8, tseg: 18 });
      for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], L = hypot(b[0] - a[0], b[1] - a[1]); k.cap(r, L + r * 2, { c: o.c, m: o.m, seg: 8, p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], r: [0, 0, -Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / PI] }); }
    });
  });
}
/** 통통한 화살표 (위를 가리킴, 전체 높이 h) */
const arrow = (k, h, d, o) => k.slab([[-.17 * h, 0], [.17 * h, 0], [.17 * h, .52 * h], [.4 * h, .52 * h], [0, h], [-.4 * h, .52 * h], [-.17 * h, .52 * h]], d, { b: d * .3, ...o });
/** 구름: 공 여러 개 */
const cloud = (k, s, o = {}) => k.at({ p: o.p, r: o.r, s }, () => [[0, .2, 0, .24], [-.26, .15, .02, .17], [.27, .15, 0, .18], [.1, .13, .16, .16], [-.12, .12, .15, .15], [.02, .13, -.15, .16]].forEach(b => k.ball([b[3], b[3] * .92, b[3]], { c: o.c || '#d3e4f4', c2: o.c2 || '#ffffff', p: [b[0], b[1], b[2]] })));
/** 풍선 숫자: 양 끝이 둥근 굵은 관 */
function balloon(k, pts, r, c, c2) {
  rope(k, pts, r, { c, c2, m: 'gloss', seg: 16, tseg: pts.length * 5 }, () => 1);
}
const drop = (k, r, o = {}) => k.lathe([[0, -r], [r * .75, -r * .72], [r, 0], [r * .55, r * .95], [r * .14, r * 1.9], [0, r * 2.2]], { c: '#3fa9ea', c2: '#a6e1ff', m: 'gloss', seg: r < .05 ? 7 : 11, ...o });
const flower = (k, R, c, mid, o = {}) => k.at(o, () => { k.fan(o.n || 6, () => k.ball([R * .4, R * .52, R * .2], { c, p: [0, R * .62, 0] })); k.ball([R * .36, R * .36, R * .28], { c: mid, p: [0, 0, R * .06] }); });
const grass = (k, p, s = 1, c = '#5fb84f') => k.at({ p, s }, () => [-28, 0, 26].forEach((a, i) => k.cone(.022, .15 + (i === 1 ? .05 : 0), { c, p: [(i - 1) * .03, .07, 0], r: [0, 0, -a], seg: 6 })));
/** 통통한 하트 */
const heart = (k, h, d, o) => puff(k, Array.from({ length: 28 }, (_, i) => { const t = i / 28 * PI * 2; return [sin(t) ** 3 * h * .56, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 29 * h]; }), d, { n: 40, m: 'gloss', ...o });

/** 넘쳐흐르는 페인트 통 + 바닥에 번진 물감 + 붓 (red, yellow 공용. w3 의 blue 와 같은 구성) */
function paintCan(k, P, o = {}) {
  const pud = Array.from({ length: 44 }, (_, i) => { const a = i / 44 * PI * 2, r = .76 + .09 * sin(a * 5 + 1) + .06 * sin(a * 3) + .04 * sin(a * 8); return [cos(a) * r, sin(a) * r * .76]; });
  k.slab(pud, .09, { ...P, r: [-90, 0, 0], p: [0, .045, .08], b: .035 }); [[.92, .34, .09], [-.92, .34, .07], [.7, .64, .06], [-.56, .68, .08]].forEach(([x, z, r]) => k.ball([r * 1.2, r * .6, r], { ...P, p: [x, .03, z], seg: 9 }));
  k.at({ p: [-.08, .07, -.16] }, () => {
    k.lathe([[0, 0], [.4, 0], [.42, .03], [.42, .82], [.45, .85], [.45, .89], [.4, .9], [0, .86]], { c: '#c3cfe2', c2: '#ffffff', m: 'gloss', sharp: true, seg: 34 }); [.1, .74].forEach(y => k.ring(.42, .016, { c: '#a3b3ca', m: 'gloss', p: [0, y, 0], r: [90, 0, 0], seg: 34, tseg: 6 }));
    k.lathe([[.44, .84], [.485, .88], [.46, .95], [.36, .97], [0, .99]], { ...P, seg: 26 });
    [[-50, .46, .085], [-22, .3, .075], [6, .6, .105], [32, .34, .08], [58, .2, .07], [96, .5, .09], [140, .3, .08], [180, .55, .09], [225, .34, .08], [275, .44, .085]].forEach(([a, l, r]) => k.at({ r: [0, a, 0] }, () => k.lathe([[0, -.03 - r * 2.2], [r * 1.05, -.03 - r * 1.6], [r * 1.12, -.02 - r * .4], [r * .88, r], [r, l]], { ...P, p: [0, .9 - l, .428], s: [1, 1, .6], seg: a > 90 && a < 270 ? 7 : 11 })));
    k.tube([[-.43, .8, 0], [-.52, 1.04, 0], [-.3, 1.32, 0], [.3, 1.32, 0], [.52, 1.04, 0], [.43, .8, 0]], .02, { c: '#7f93b0', c2: '#c9d6e8', m: 'gloss', seg: 7, tseg: 26 }); k.cap(.042, .26, { c: o.dark, p: [0, 1.365, 0], r: [0, 0, 90] });
    k.tube([[-.24, .975, .2], [-.12, .985, .27], [.02, .985, .29]], .018, { c: o.shine, m: 'gloss', seg: 6 });
  });
  k.at({ p: [.55, .12, .26], r: [0, 0, 14] }, () => { k.lathe([[0, 0], [.03, .02], [.095, .16], [.1, .28], [.08, .34], [0, .35]], { ...P, seg: 14 }); k.cyl(.07, .083, .16, { c: '#aeb9ca', c2: '#f1f5fa', m: 'gloss', p: [0, .4, 0], seg: 14 }); k.lathe([[0, .48], [.055, .48], [.068, .6], [.04, .82], [.05, 1.0], [.02, 1.06], [0, 1.06]], { c: o.dark, c2: P.c2, m: 'gloss', seg: 12 }); });
}
/* ---------- 모델 ---------- */
const M = {
  // 25센트 동전: 톱니 테두리 + 돋을새김
  quarter(k) {
    k.at({ p: [0, .5, 0], r: [-10, -10, 0] }, () => {
      const f = [90, 0, 0];
      k.cyl(.5, .5, .11, { c: '#aeb8c6', c2: '#dfe5ec', m: 'metal', r: f, seg: 56 });
      for (let i = 0; i < 72; i++) k.at({ r: [0, 0, i * 5] }, () => k.box(.022, .022, .1, { c: '#d3dbe6', m: 'metal', p: [0, .5, 0], b: 0 }));
      k.both(s => k.at({ r: [0, s > 0 ? 0 : 180, 0], p: [0, 0, .055 * s] }, () => {
        k.cyl(.415, .415, .02, { c: '#f6faff', m: 'gloss', r: f, seg: 40 }); k.ring(.445, .034, { c: '#eef2f7', m: 'metal', seg: 44, tseg: 6 });
        if (s > 0) { glyph(k, '2', .3, .034, { c: '#8793a8', m: 'gloss', p: [-.135, -.14, .012] }); glyph(k, '5', .3, .034, { c: '#8793a8', m: 'gloss', p: [.145, -.14, .012] }); } else puffStar(k, .24, .08, { c: '#8793a8', m: 'gloss' });
        for (let i = 0; i < 9; i++) { const a = (i * 40 + 90) * PI / 180; if (abs(cos(a)) > .3 || s < 0) k.star(.035, .03, { c: '#9aa6b8', m: 'gloss', p: [cos(a) * .33, sin(a) * .33, .012], b: .004 }); }
      }));
    });
    k.box(.5, .1, .3, { c: '#6b8fd6', c2: '#86a8ea', p: [0, .02, 0], b: .045 });
  },
  quiet(k) {
    kitty(k, { eyes: 'dot', mouth: 'none', arms: [[.02, .71, .47], [-.14, .3, .22]], bend: [.1, -.1, .08] });
    k.cap(.034, .2, { c: 'cream', p: [.012, .8, .478], r: [-6, 0, 2] });
  },
  rabbit(k) {
    animal(k, { c: '#fbf4f2', belly: '#ffffff', pose: 'sit', ear: 'long', tail: 'puff', nose: '#ff7f9c', earIn: '#ffa9bd', muzzle: .13 });
    k.at({ p: [.33, .1, .34], r: [0, -20, 0] }, () => { k.lathe([[0, -.02], [.055, .1], [.1, .3], [.085, .37], [0, .39]], { c: '#ff8a2c', c2: '#ffa94a', r: [0, 0, 62], p: [.12, -.0, 0], seg: 14 }); [-22, 4, 28].forEach(a => k.ball([.03, .12, .02], { c: '#58b84e', p: [-.27 - .02 * cos(a), .16 + a * .0016, 0], r: [0, 0, 62 + a] })); });
  },
  rainbow(k) {
    RAIN.forEach((c, i) => k.ring(.72 - i * .078, .046, { c, m: 'gloss', arc: 180, seg: 30, tseg: 8, p: [0, .16, 0], s: [1, 1, 1.9] }));
    k.both(s => cloud(k, .95, { p: [.53 * s, 0, .03], r: [0, s > 0 ? 20 : 200, 0] }));
  },
  robot(k) {
    const B = '#58b9e8', D = '#2f6fb0';
    k.both(s => { k.cap(.075, .3, { c: D, p: [.15 * s, .16, 0] }); k.ball([.13, .09, .18], { c: '#ffb52e', p: [.16 * s, .07, .04], m: 'gloss' }); });
    k.lathe([[0, .22], [.2, .23], [.3, .34], [.31, .5], [.24, .62], [0, .66]], { c: '#3d9bd6', c2: '#7dd2f5', m: 'gloss' });
    k.ball([.17, .13, .05], { c: '#fff3dc', p: [0, .46, .275], r: [-4, 0, 0] });
    heart(k, .125, .07, { c: '#ff4a5a', p: [-.06, .47, .325], n: 24, rings: [0, .6, 1] }); [0, 1].forEach(i => k.ball(.026, { c: i ? '#5cc06a' : '#ffb52e', m: 'gloss', p: [.07, .5 - i * .07, .32] }));
    k.both(s => {
      k.ball(.085, { c: D, p: [.33 * s, .53, 0] }); k.tube([[.35 * s, .53, 0], [.47 * s, s > 0 ? .55 : .42, .05], [.47 * s, s > 0 ? .76 : .28, .12]], .042, { c: '#c9d4e2', m: 'gloss', seg: 9, tseg: 8 });
      k.at({ p: [.47 * s, s > 0 ? .8 : .22, .12], r: [0, 0, s > 0 ? 0 : 180] }, () => { k.ball(.07, { c: '#ffb52e', m: 'gloss' }); k.both(t => k.cap(.026, .13, { c: '#ffb52e', m: 'gloss', p: [.045 * t, .08, 0], r: [0, 0, -14 * t] })); });
    });
    k.cyl(.12, .14, .1, { c: D, p: [0, .68, 0] });
    k.box(.66, .5, .5, { c: '#4fb0e2', c2: '#9ce0fa', m: 'gloss', p: [0, .96, 0], b: .2, seg: 3 });
    k.box(.52, .34, .06, { c: '#24345c', m: 'gloss', p: [0, .96, .24], b: .028, seg: 3 });
    k.both(s => { k.ball([.055, .072, .02], { c: '#8ff5ff', m: 'glow', p: [.12 * s, .99, .272] }); k.cyl(.09, .09, .07, { c: '#ffb52e', m: 'gloss', p: [.35 * s, .96, 0], r: [0, 0, 90] }); k.ball([.035, .02, .012], { c: '#ff8fb3', m: 'glow', p: [.19 * s, .9, .27] }); });
    k.ring(.05, .013, { c: '#8ff5ff', m: 'glow', arc: 180, r: [0, 0, 180], p: [0, .92, .272], seg: 12, tseg: 6 });
    k.cyl(.02, .03, .16, { c: '#c9d4e2', p: [0, 1.28, 0] }); k.ball(.07, { c: '#ff5a66', m: 'gloss', p: [0, 1.38, 0] });
  },
  rose(k) {
    // 꽃잎: 안쪽 봉오리 → 바깥으로 벌어지는 세 겹
    k.tube([[.05, .0, 0], [-.03, .3, 0], [0, .72, 0]], .036, { c: '#3f8f45', c2: '#5cb04e' });
    k.at({ p: [0, .86, .02], r: [24, 0, 0], s: 1.28 }, () => {
      k.ball([.13, .17, .13], { c: '#b01f35' });
      // R 폭, h 높이, open 끝이 벌어지는 정도, w 좌우 각도(rad)
      const petal = (a, R, h, open, w, c, c2, y0 = -.18) => k.at({ r: [0, a, 0] }, () => sheet(k, (u, v) => {
        const an = u * w * (.55 + .45 * sin(PI * min(1, v * 1.1 + .1))), y = y0 + h * v * (1 - .26 * abs(u) ** 3), q = R * sin(min(1, .12 + v * 1.25) * PI / 2) + open * v ** 3, cl = open * .9 * max(0, v - .72) ** 1.3 * 2.2;
        return [sin(an) * (q + cl), y - cl * .75, cos(an) * (q + cl)];
      }, 10, 6, .036, { c, c2 }));
      [0, 120, 240].forEach(a => petal(a, .115, .43, -.03, 1.3, '#9c1730', '#c92a3f'));
      [60, 180, 300].forEach(a => petal(a, .185, .42, .02, 1.25, '#ab1b34', '#dc3344'));
      [20, 110, 200, 290].forEach(a => petal(a, .245, .4, .04, 1.05, '#b9203a', '#e93f4b'));
      [-20, 52, 124, 196, 268].forEach(a => petal(a, .29, .35, .09, .85, '#c2253e', '#f24d55'));
      k.spin(5, () => k.leaf(.2, .07, .02, { c: '#4fa04a', p: [0, -.15, .03], r: [118, 0, 0] })); k.ball([.08, .06, .08], { c: '#4fa04a', p: [0, -.19, 0] });
    });
    const lf = (p, r, L) => k.at({ p, r }, () => { sheet(k, (u, v) => [u * .15 * L / .4 * sin(PI * v ** .75) ** .8, L * v, abs(u) * .05 - .1 * v * v], 6, 8, .025, { c: '#3f9a48', c2: '#7bcb5a' }); });
    lf([.0, .32, 0], [-10, 20, -62], .4); lf([-.02, .22, 0], [-10, -15, 60], .36);
    [[.01, .5, 60], [-.02, .13, -60]].forEach(t => k.cone(.018, .06, { c: '#8a3b3b', p: [t[0] + .03 * Math.sign(t[2]), t[1], 0], r: [0, 0, -t[2]], seg: 6 }));
    k.lathe([[0, 0], [.26, 0], [.27, .035], [.16, .07], [0, .1]], { c: '#8a5a3a', c2: '#a97047' }); grass(k, [.16, .04, .1], .7); grass(k, [-.15, .04, .08], .6);
  },
  sun(k) {
    k.at({ p: [0, .86, 0] }, () => {
      k.fan(12, i => k.at({ p: [0, .46, -.02] }, () => i % 2 ? k.ball([.05, .1, .05], { c: '#ff9a2e', m: 'gloss', p: [0, .02, 0] }) : k.lathe([[0, -.02], [.1, 0], [.075, .1], [.02, .22], [0, .23]], { c: '#ff8a1f', c2: '#ffc23a', m: 'gloss', seg: 9, s: [1, 1, .7] })));
      k.ball([.43, .43, .34], { c: '#ffb01f', c2: '#ffe45c', m: 'gloss' });
      face(k, { R: [.43, .43, .34], eyes: 'dot', nose: null, mouth: 'none', gap: 22, el: 6, blush: '#ff8a5c' });
      k.ring(.1, .02, { c: '#7a3d1c', arc: 150, r: [16, 0, 195], p: [0, -.04, .345], seg: 14, tseg: 6 });
    });
    cloud(k, 1.15, { p: [0, -.02, .02] });
  },
  snake(k) {
    const G = '#58b947', pts = [[-.12, .13, -.5], [-.5, .13, -.42], [-.6, .13, -.02], [-.3, .13, .32], [.18, .13, .36], [.46, .14, .08], [.3, .2, -.24], [-.02, .3, -.24], [-.14, .5, -.04], [-.08, .74, .08], [0, .92, .12]];
    k.at({ r: [0, 8, 0] }, () => {
      rope(k, pts, .14, { c: '#3f9e3c', c2: '#7bd35a', seg: 12, tseg: 60, m: 'gloss' }, t => min(1, .1 + t * 3.6) * (t > .8 ? .86 : 1));
      const cv = new THREE.CatmullRomCurve3(pts.map(V)), q = new THREE.Vector3();
      for (let i = 0; i < 13; i++) { const t = .14 + i * .055, R = .14 * min(1, .1 + t * 3.6) * (t > .8 ? .86 : 1); cv.getPointAt(t, q); const up = t > .74; k.ball([.062, .035, .062], { c: '#ffd23f', m: 'gloss', p: up ? [q.x - .02, q.y, q.z - R * .95] : [q.x, q.y + R * .93, q.z], r: up ? [90, 0, 0] : [0, 0, 0] }); }
      k.at({ p: [0, 1.0, .16], r: [4, 0, 0] }, () => {
        const R = [.26, .21, .28]; k.ball(R, { c: '#4fb344', c2: '#86dc62', m: 'gloss' }); k.ball([.2, .1, .16], { c: '#c9ef9a', p: [0, -.08, .13] });
        face(k, { R, gap: 30, el: 22, mouth: 'smile', nose: null, scale: 1.7, mz: .015 });
        k.tube([[0, -.1, .26], [0, -.12, .36], [0, -.1, .42]], .014, { c: '#e8453c', seg: 6 }); k.both(s => k.tube([[0, -.1, .42], [.04 * s, -.08, .48]], .012, { c: '#e8453c', seg: 6, tseg: 3 }));
      });
    });
  },
  star(k) {
    k.at({ p: [0, .53, 0], r: [-4, 0, 0] }, () => {
      puffStar(k, .62, .4, { c: '#ffb21c', c2: '#ffe562', m: 'gloss', inner: .6, pow: 2.1, n: 70, rings: [0, .3, .55, .75, .9, .98, 1] });
      k.at({ p: [0, -.0, .0] }, () => { face(k, { R: [.4, .36, .2], eyes: 'dot', nose: null, mouth: 'none', gap: 23, el: 4, scale: 1.05, blush: '#ff8a5c' }); k.ring(.075, .018, { c: '#7a3d1c', arc: 170, r: [6, 0, 185], p: [0, -.02, .198], seg: 12, tseg: 6 }); });
    });
  },
  sock(k) {
    // 발 모양 관 + 줄무늬 고리
    k.at({ p: [-.12, 0, 0], r: [0, -14, 4] }, () => {
      const T = '#2fb5a6';
      rope(k, [[0, .98, 0], [0, .72, 0], [0, .46, 0], [.03, .26, 0], [.2, .17, 0], [.42, .155, 0], [.52, .155, 0]], .17, { s: [1, 1, .84], seg: 20, tseg: 44, open: true, paint: t => t > .84 ? T : Math.floor(t * 11.9) % 2 ? '#fff1da' : '#ff6b5e' }, () => 1);
      k.ball([.17, .17, .143], { c: T, p: [.52, .155, 0], seg: 24 }); k.ball([.165, .17, .147], { c: T, p: [-.02, .175, 0], seg: 24 });
      k.cyl(.19, .185, .2, { c: '#24a090', c2: '#3cc9b8', p: [0, 1.0, 0], s: [1, 1, .84] }); for (let i = 0; i < 16; i++) k.at({ s: [1, 1, .84] }, () => k.at({ r: [0, i * 22.5, 0] }, () => k.cap(.022, .2, { c: '#3cc9b8', p: [0, 1.0, .182], seg: 6 })));
      k.ring(.172, .025, { c: '#2aa394', p: [0, 1.1, 0], r: [90, 0, 0], s: [1, .84, 1], seg: 20, tseg: 6 }); k.cyl(.16, .16, .01, { c: '#176b60', p: [0, 1.098, 0], s: [1, 1, .84] });
    });
  },
  tiger(k) {
    k.at({ r: [0, -22, 0] }, () => animal(k, {
      c: '#ff9a35', belly: '#fff4e2', ear: 'round', earIn: '#fff4e2', nose: '#e8707f', muzzle: .17, feet: '#fff4e2', tail: 'none', fat: 1.05,
      onHead: () => {
        k.both(s => { k.ball([.075, .05, .03], { c: '#fff4e2', p: srf(HEAD, 23 * s, 25, .965), r: [-25, 23 * s, 0] }); [[-2, .034], [15, .03], [-19, .026]].forEach(([e, r]) => stripe(k, HEAD, [[56 * s, e], [74 * s, e + 3], [96 * s, e + 5]], r, INK)); });
        [[0, 0], [20, -4], [-20, -4]].forEach(([a, d]) => stripe(k, HEAD, [[a * 1.3, 80 + d], [a, 62], [a * .8, 44 - d]], .034, INK));
      },
      onBody: () => [-.3, -.17, -.04].forEach((z, i) => band(k, .2835, .42, z, 6, 174, .04, INK, { sl: i % 2 ? .03 : -.01 })),
    }));
    k.at({ r: [0, -22, 0] }, () => rope(k, [[0, .47, -.46], [.02, .5, -.62], [.04, .68, -.7], [.03, .88, -.62], [.0, .96, -.5]], .058, { seg: 9, tseg: 22, paint: t => t > .86 ? INK : Math.floor(t * 9) % 2 ? INK : '#ff9a35' }, t => t > .93 ? .6 : 1));
  },
  tree(k) {
    k.lathe([[0, 0], [.2, 0], [.14, .08], [.1, .3], [.12, .55], [0, .6]], { c: '#84523a', c2: '#a86f4a' });
    k.tube([[.04, .42, 0], [.18, .56, .05], [.26, .68, .06]], .05, { c: '#a06947', r2: .035 }); k.tube([[-.04, .36, 0], [-.18, .5, .04], [-.25, .62, .04]], .045, { c: '#a06947', r2: .03 });
    k.spin(4, () => k.tube([[.1, .08, 0], [.2, .035, 0], [.29, .01, 0]], .05, { c: '#8a573c', r2: .02, caps: false }));
    [[0, 1.0, 0, .4], [-.3, .82, .04, .27], [.31, .84, .05, .27], [.02, .8, .24, .27], [0, .82, -.25, .27], [-.17, 1.18, .04, .25], [.2, 1.17, .02, .24]].forEach(b => k.ball(b[3], { c: '#3f9d45', c2: '#93d857', p: b, seg: 20 }));
    [[-.34, .9, .29], [.12, 1.05, .39], [.4, .9, .27], [-.12, 1.28, .24], [-.05, .78, .5], [.36, 1.2, .17], [.55, .8, .12], [.2, .95, -.4], [-.25, 1.1, -.3]].forEach(p => k.ball(.058, { c: '#e8453c', c2: '#ff7a5c', m: 'gloss', p }));
    k.cyl(.36, .4, .06, { c: '#6cba4e', c2: '#8fd65f', p: [0, -.01, 0] }); grass(k, [.24, .02, .16], 1); grass(k, [-.2, .02, .2], .9);
  },
  tomato(k) {
    const g = new THREE.SphereGeometry(1, 48, 24), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = hypot(x, z), a = Math.atan2(z, x), f = 1 + .045 * h * cos(a * 6), d = y > 0 ? .24 * Math.exp(-h * h * 9) : -.12 * Math.exp(-h * h * 8); p.setXYZ(i, x * .54 * f, y * .43 - d * .6, z * .54 * f); }
    g.computeVertexNormals(); k.geo(g, { c: '#d9241f', c2: '#ff5a3c', m: 'gloss', p: [0, .43, 0] });
    k.at({ p: [0, .73, 0] }, () => {
      k.spin(6, i => sheet(k, (u, v) => [u * .085 * sin(PI * (.14 + .86 * v)) ** .8, .07 * sin(min(1, v * 1.7) * PI / 2) - .1 * max(0, v - .5) ** 1.5 * (i % 2 ? 2.2 : 1) + (i % 2 ? 0 : .12 * max(0, v - .75)), v * .37], 4, 7, .034, { c: '#3a9142', c2: '#6cc24e' }));
      k.tube([[0, .0, 0], [.01, .1, 0], [.06, .19, .01]], .034, { c: '#4a9a3f', c2: '#7bcb5a', r2: .04 });
    });
  },
  turtle(k) {
    k.lod = 0.92;
    k.at({ r: [0, -14, 0] }, () => {
      k.both(s => [1, -1].forEach(f => { k.at({ p: [.29 * s, .15, .27 * f - .06], r: [0, 40 * s * f, 14 * s] }, () => { k.ball([.12, .15, .13], { c: '#7cc95a' }); k.ball([.115, .06, .15], { c: '#8cd668', p: [.02 * s, -.09, .04] }); }); }));
      k.cone(.07, .22, { c: '#7cc95a', p: [0, .18, -.6], r: [-105, 0, 0] });
      k.ball([.45, .13, .5], { c: '#f3d28a', p: [0, .23, -.06] }); k.ring(.43, .065, { c: '#c98f4e', p: [0, .28, -.06], r: [90, 0, 0], s: [1, 1.12, 1.05], seg: 28, tseg: 8 });
      const D = [.42, .4, .47]; k.at({ p: [0, .28, -.06] }, () => {
        k.dome(D, { c: '#3f8f5a', c2: '#5fb870', seg: 26, m: 'gloss' });
        const hex = (az, el, r) => k.at({ p: srf(D, az, el, .985), r: [0, az, 0] }, () => k.ball([r, r, .034], { c: '#9fdc6e', c2: '#d2ef8c', m: 'gloss', seg: 12, r: [-el, 0, 0] }));
        hex(0, 88, .13); for (let i = 0; i < 6; i++) hex(i * 60 + 30, 44, .115); for (let i = 0; i < 9; i++) hex(i * 40, 13, .062);
      });
      k.tube([[0, .3, .34], [0, .38, .5], [0, .5, .58]], .115, { c: '#7cc95a' });
      k.at({ p: [0, .62, .62] }, () => { const R = [.25, .235, .25]; k.ball(R, { c: '#7cc95a', c2: '#97dd72', seg: 26 }); face(k, { R, scale: 1.25, nose: null, mouth: 'none', gap: 27, el: 8 }); k.ring(.07, .013, { c: 'ink', arc: 150, r: [18, 0, 195], p: [0, -.03, .252], seg: 12, tseg: 6 }); k.both(s => k.ball(.011, { c: '#4a8f3e', p: [.028 * s, .005, .25] })); });
    });
  },
  umbrella(k) {
    k.at({ p: [0, .06, 0], r: [8, 0, -10] }, () => {
      const n = 8, R = .66, H = .42, prof = (t) => [R * sin(t * PI / 2 * .98), H * cos(t * PI / 2) ** .8];
      k.at({ p: [0, .86, 0] }, () => {
        k.spin(n, i => sheet(k, (u, v) => { const t = .02 + v * .98, [r, y] = prof(t), a = u * PI / n, sc = 1 - .1 * v * (1 - abs(u) ** 2.2), dip = .055 * (1 - u * u) * sin(v * PI * .9); return [sin(a) * r * sc, y + .06 * v ** 4 * (1 - u * u) - dip * .5, cos(a) * r * sc]; }, 6, 8, .022, { c: i % 2 ? '#d92f33' : '#f04a46', c2: i % 2 ? '#ef4a48' : '#ff7a6b', m: 'matte' }));
        k.spin(n, () => k.at({ r: [0, 180 / n, 0] }, () => { const [r, y] = prof(1); k.ball(.026, { c: '#ffd23f', m: 'gloss', p: [0, y, r + .005] }); line(k, [.1, .4, .7, 1].map(t => { const q = prof(t); return [0, q[1] - .018, q[0] - .01]; }), .009, { c: '#c9d0da', tseg: 7, seg: 5 }); }));
        k.cone(.035, .13, { c: '#ffd23f', m: 'gloss', p: [0, .47, 0] });
      });
      k.cyl(.024, .024, 1.1, { c: '#dfe5ee', m: 'gloss', p: [0, .74, 0] });
      k.tube([[0, .3, 0], [0, .12, 0], [.03, .02, 0], [.13, -.02, 0], [.22, .04, 0], [.235, .14, 0]], .046, { c: '#8a5433', c2: '#c08450', m: 'gloss' });
    });
    k.ball([.42, .035, .32], { c: '#6cc6f2', c2: '#a8e3ff', m: 'gloss', p: [.1, .015, .02] });
  },
  up(k) {
    cloud(k, 1.25, { p: [0, -.02, 0] }); cloud(k, .7, { p: [.36, -.01, .16], r: [0, 40, 0] });
    k.at({ p: [-.26, .2, .06], r: [0, 8, 0] }, () => arrow(k, 1.16, .24, { c: '#2f9e57', c2: '#a4e04e', m: 'gloss' }));
    k.at({ p: [.44, .98, .08], r: [0, 0, -8] }, () => {
      k.lathe([[0, -.28], [.1, -.23], [.24, -.02], [.25, .15], [.15, .29], [0, .33]], { c: '#e2373a', c2: '#ff7a5c', m: 'gloss', seg: 24 }); k.cone(.045, .06, { c: '#c92c33', p: [0, -.3, 0] }); k.ball([.035, .07, .02], { c: '#ffd0c4', m: 'gloss', p: [-.12, .17, .17], r: [0, -30, -24] });
    });
    k.tube([[.4, .67, .08], [.47, .52, .1], [.38, .36, .1], [.42, .18, .1]], .012, { c: '#8a6f7c', seg: 6 });
  },
  under(k) {
    k.lod = 0.92;
    k.at({ p: [0, 0, 0], r: [0, -6, 0] }, () => {
      const W = '#b9794a', W2 = '#d9a066';
      k.box(1.5, .11, .94, { c: W, c2: W2, p: [0, 1.0, 0], b: .05 }); [-.24, 0, .24].forEach(z => k.box(1.4, .012, .014, { c: '#a0673d', p: [0, 1.056, z], b: 0 }));
      [1, -1].forEach(x => [1, -1].forEach(z => k.lathe([[0, 0], [.05, 0], [.06, .1], [.055, .5], [.075, .85], [.08, .92], [0, .92]], { c: '#9a6238', c2: W, p: [.63 * x, 0, .34 * z], seg: 10 })));
      k.at({ p: [-.12, 0, .1], r: [0, 4, 0], s: .92 }, () => kitty(k, { pose: 'lie' }));
      rope(k, [[.36, 1.12, .02], [.7, 1.2, .02], [.98, 1.05, .02], [1.06, .72, .02], [.98, .46, .02], [.86, .36, .02]], .065, { c: '#22a394', c2: '#4fd6c2', m: 'gloss', seg: 10, tseg: 26 }, () => 1); k.ball(.065, { c: '#4fd6c2', m: 'gloss', p: [.36, 1.12, .02] }); k.cone(.17, .25, { c: '#22a394', c2: '#2fb5a6', m: 'gloss', p: [.76, .295, .02], r: [0, 0, 122] });
    });
  },
  upset(k) {
    k.lod = 0.86;
    kitty(k, {
      eyes: 'sad', mouth: 'sad', tail: 'long', arms: [[-.1, .4, .26], [.1, .34, .28]], bend: [.13, -.07, .06],
      onHead: () => { k.both(s => { drop(k, .038, { p: [.2 * s, -.09, .315] }); k.ball([.075, .055, .04], { c: '#ff9d86', p: srf(HEAD, 40 * s, -16, .95), r: [10, 40 * s, 0] }); }); },
    });
    k.at({ p: [.36, 0, .42] }, () => { k.ball([.2, .035, .16], { c: '#ff9cc0', c2: '#ffbdd4', m: 'gloss', p: [0, .02, 0] }); k.ball([.13, .1, .13], { c: '#ff8fb3', c2: '#ffb7cf', m: 'gloss', p: [0, .08, 0] }); k.ball(.045, { c: '#ff9cc0', m: 'gloss', p: [-.2, .02, .08] }); k.at({ p: [.02, .16, 0], r: [0, 0, -14] }, () => { k.cone(.115, .32, { c: '#d9964a', c2: '#f0bd72', p: [0, .14, 0] }); k.ring(.108, .018, { c: '#e8ad60', r: [90, 0, 0], p: [0, 0, 0], seg: 16, tseg: 6 }); for (let i = 0; i < 5; i++) k.at({ r: [0, i * 72, 0] }, () => { line(k, [[.115, 0, 0], [.042, .16, .042], [.004, .29, 0]], .007, { c: '#b9743a', seg: 5, tseg: 5 }); line(k, [[.115, 0, 0], [.042, .16, -.042], [.004, .29, 0]], .007, { c: '#b9743a', seg: 5, tseg: 5 }); }); }); });
  },
  van(k) {
    k.at({ r: [0, -42, 0] }, () => {
      const A = '#2fb5a6', A2 = '#4fd3c2', W = '#fff3dc', G = '#3b5f86', zF = .74;
      k.box(.8, .36, 1.5, { c: A, c2: A2, m: 'gloss', p: [0, .4, 0], b: .13, seg: 3 }); k.box(.77, .46, 1.44, { c: W, c2: '#ffffff', m: 'gloss', p: [0, .74, -.02], b: .15, seg: 4 });
      k.box(.815, .035, 1.515, { c: '#fffaf0', m: 'gloss', p: [0, .57, 0], b: .016, seg: 1 });
      k.box(.56, .1, .8, { c: '#ff8a5c', c2: '#ffab7a', p: [0, 1.0, -.16], b: .045 });
      k.both(s => { [[.34, .3], [-.06, .34], [-.46, .3]].forEach(([z, w]) => { k.box(.03, .24, w, { c: G, c2: '#8fc4e8', m: 'gloss', p: [.378 * s, .75, z], b: .014 }); }); k.box(.02, .33, .012, { c: '#25998b', p: [.398 * s, .42, .14], b: 0 }); k.box(.02, .33, .012, { c: '#25998b', p: [.398 * s, .42, -.26], b: 0 }); k.cap(.014, .1, { c: W, m: 'gloss', p: [.41 * s, .5, .06], r: [90, 0, 0] });
        [.46, -.46].forEach(z => { k.cyl(.2, .2, .06, { c: '#1f8478', p: [.375 * s, .22, z], r: [0, 0, 90] }); k.cyl(.17, .17, .14, { c: '#4a4552', p: [.36 * s, .17, z], r: [0, 0, 90], seg: 22 }); k.cyl(.095, .095, .15, { c: '#fff3dc', m: 'gloss', p: [.363 * s, .17, z], r: [0, 0, 90] }); k.ball(.035, { c: '#ff8a5c', m: 'gloss', p: [.44 * s, .17, z] }); });
        k.cyl(.105, .105, .05, { c: W, m: 'gloss', p: [.25 * s, .43, zF], r: [90, 0, 0] }); k.ball([.08, .08, .04], { c: '#ffe58a', m: 'gloss', p: [.25 * s, .43, zF + .022] }); k.ball([.04, .05, .03], { c: '#e8453c', m: 'gloss', p: [.3 * s, .42, -.745] });
        k.tube([[.4 * s, .7, .58], [.47 * s, .7, .62]], .012, { c: W, seg: 6, tseg: 2 }); k.ball([.035, .055, .025], { c: A, m: 'gloss', p: [.49 * s, .71, .63] }); });
      k.box(.6, .26, .03, { c: G, c2: '#9fd2f0', m: 'gloss', p: [0, .76, .69], b: .014, r: [-3, 0, 0] }); k.box(.02, .26, .036, { c: W, p: [0, .76, .69], b: 0 }); k.box(.56, .22, .03, { c: G, c2: '#8fc4e8', m: 'gloss', p: [0, .76, -.73], b: .014 });
      k.slab([[-.36, .56], [.36, .56], [0, .26]], .02, { c: W, m: 'gloss', p: [0, 0, zF + .005], b: .005 });
      [zF + .02, -zF - .02].forEach(z => k.cap(.045, .84, { c: '#eef2f5', m: 'gloss', p: [0, .22, z], r: [0, 0, 90] }));
      k.at({ p: [.06, 1.1, -.14], r: [90, 0, 4] }, () => { puff(k, polar(24, a => .13 / sqrt((cos(a)) ** 2 + (sin(a) * .13 / .62) ** 2)), .07, { c: '#ffd23f', m: 'gloss', n: 32, rings: [0, .5, .85, 1] }); k.box(.03, .98, .012, { c: '#ff6b5e', p: [0, 0, -.036], b: 0 }); });
    });
  },
  violin(k) {
    k.at({ p: [.02, .0, 0], r: [-6, -8, 7] }, () => {
      const O = [[0, .0], [.17, .01], [.27, .09], [.285, .2], [.24, .3], [.2, .335], [.215, .36], [.165, .4], [.15, .46], [.17, .53], [.215, .555], [.195, .58], [.225, .64], [.21, .74], [.13, .82], [0, .83]];
      const pts = [...O, ...O.slice(1, -1).reverse().map(p => [-p[0], p[1]])];
      puff(k, pts, .19, { c: '#b9542a', c2: '#e08a3f', m: 'gloss', at: [0, .42], pow: 7, n: 84, rings: [0, .4, .7, .86, .95, 1] }); 
      puff(k, pts.map(p => [p[0] * .9, .415 + (p[1] - .415) * .93]), .235, { c: '#d9793a', c2: '#f5a95a', m: 'gloss', at: [0, .42], pow: 5, n: 84, rings: [0, .4, .75, 1] });
      k.both(s => { rope(k, [[.115 * s, .47, .122], [.085 * s, .44, .122], [.105 * s, .37, .124], [.125 * s, .3, .122], [.095 * s, .27, .122]], .013, { c: '#5a2b1a', seg: 6, tseg: 16 }, () => 1); k.ball(.018, { c: '#5a2b1a', p: [.09 * s, .45, .12] }); k.ball(.018, { c: '#5a2b1a', p: [.12 * s, .29, .12] }); });
      k.slab([[-.05, .05], [.05, .05], [.07, .26], [-.07, .26]], .035, { c: '#46303a', m: 'gloss', p: [0, 0, .135], r: [-4, 0, 0] }); k.box(.17, .07, .025, { c: '#ffe0a8', p: [0, .375, .145], b: .01 }); k.ball([.1, .07, .04], { c: '#46303a', m: 'gloss', p: [-.13, .06, .115] });
      k.box(.085, .72, .05, { c: '#46303a', m: 'gloss', p: [0, .87, .125], b: .015 }); k.box(.07, .46, .07, { c: '#c4672f', c2: '#e0924a', p: [0, 1.02, .07], b: .025 });
      k.box(.075, .2, .075, { c: '#c4672f', p: [0, 1.29, .07], b: .02, r: [-8, 0, 0] }); k.ring(.05, .032, { c: '#d9793a', m: 'gloss', p: [0, 1.42, .06], r: [0, 90, 0], seg: 14, tseg: 8 }); k.both(s => k.ball([.02, .035, .035], { c: '#f5a95a', m: 'gloss', p: [.045 * s, 1.42, .06] }));
      [[1, 1.26], [-1, 1.29], [1, 1.33], [-1, 1.36]].forEach(([s, y]) => { k.cyl(.012, .016, .09, { c: '#46303a', p: [.07 * s, y - .01, .07], r: [0, 0, 90] }); k.ball([.035, .028, .014], { c: '#46303a', m: 'gloss', p: [.125 * s, y - .01, .07] }); });
      [-.027, -.009, .009, .027].forEach(x => line(k, [[x * 1.4, .25, .158], [x * 1.8, .385, .182], [x, 1.21, .155]], .0045, { c: '#fff6e0', seg: 4, tseg: 8 }));
    });
    k.at({ p: [.4, .62, .06], r: [-6, -8, -13] }, () => { rope(k, [[0, -.6, 0], [-.012, 0, 0], [0, .62, 0]], .017, { c: '#8a4426', c2: '#c4672f', m: 'gloss', seg: 8, tseg: 12 }, () => 1); k.box(.012, 1.12, .035, { c: '#fff1d6', p: [-.065, .02, 0], b: .004 }); k.box(.085, .11, .05, { c: '#46303a', m: 'gloss', p: [-.03, -.54, 0], b: .015 }); k.box(.085, .05, .04, { c: '#8a4426', p: [-.035, .6, 0], b: .015 }); k.ball(.026, { c: '#f5d58a', m: 'gloss', p: [0, -.62, 0] }); });
  },
  vase(k) {
    k.lod = .8;
    k.lathe([[0, 0], [.17, 0], [.2, .05], [.3, .22], [.33, .4], [.24, .6], [.13, .7], [.13, .76], [.19, .83], [.17, .83], [.1, .74], [0, .7]], { c: '#2f7fd0', c2: '#7cc4f4', m: 'gloss', seg: 36 });
    k.ring(.327, .02, { c: '#fff6e6', m: 'gloss', p: [0, .3, 0], r: [90, 0, 0], seg: 32, tseg: 6 }); k.ring(.268, .02, { c: '#fff6e6', m: 'gloss', p: [0, .56, 0], r: [90, 0, 0], seg: 32, tseg: 6 });
    k.spin(8, i => k.at({ p: [0, .43, .318], r: [-8, 0, 0] }, () => { if (i % 2) k.ball([.035, .035, .02], { c: '#ffd23f', m: 'gloss' }); else { k.ball([.055, .055, .018], { c: '#fff6e6', m: 'gloss' }); k.ball([.025, .025, .03], { c: '#ff8fb3', m: 'gloss' }); } }));
    const st = (p) => k.tube([[0, .7, 0], [p[0] * .4, (p[1] + .76) / 2, p[2] * .4], p], .02, { c: '#3f9a48', c2: '#6cc24e', seg: 6, tseg: 6 });
    [[0, 1.26, .02, 0, 0, '#ff6f91', .2], [-.33, 1.08, .1, -14, 26, '#ffd23f', .17], [.33, 1.1, .1, 16, -24, '#ff8a3c', .17]].forEach(([x, y, z, ry, rz, c, R]) => { st([x, y, z - .05]); k.at({ p: [x, y, z], r: [-14, ry, rz] }, () => { k.fan(7, () => k.ball([R * .42, R * .58, R * .22], { c, p: [0, R * .7, 0] })); k.ball([R * .42, R * .42, R * .3], { c: c === '#ffd23f' ? '#e8803a' : '#ffe48a', p: [0, 0, R * .1] }); k.ball([R * .5, R * .5, R * .16], { c: '#4fa04a', p: [0, 0, -R * .16] }); }); });
    [[-30, 34], [40, -38], [160, 42], [200, -40]].forEach(([ry, rz]) => k.at({ p: [0, .78, 0], r: [0, ry, rz] }, () => sheet(k, (u, v) => [u * .09 * sin(PI * (.1 + .9 * v)) ** .8, .42 * v, abs(u) * .03 + .12 * v * v], 4, 7, .025, { c: '#3f9a48', c2: '#7fd05c' })));
  },
  volcano(k) {
    k.lod = .88;
    const g = new THREE.LatheGeometry(new THREE.SplineCurve([[.72, 0], [.6, .1], [.44, .34], [.31, .62], [.25, .8], [.2, .82], [.16, .72], [0, .7]].map(p => new THREE.Vector2(...p))).getPoints(26), 40), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = hypot(x, z), f = r > .22 ? 1 + .055 * cos(a * 9) * min(1, (r - .2) * 4) : 1; p.setXYZ(i, x * f, p.getY(i), z * f); }
    g.computeVertexNormals(); k.geo(g, { c: '#7a4a3c', c2: '#c98258' });
    k.cyl(.19, .19, .05, { c: '#ffb52e', m: 'glow', p: [0, .76, 0] }); k.ring(.215, .05, { c: '#ff5a2e', m: 'gloss', p: [0, .81, 0], r: [90, 0, 0], seg: 28, tseg: 8 });
    const y2r = (y) => .72 - .47 * min(1, y / .8) ** .62;
    [[8, .2, .085], [62, .44, .06], [-52, .36, .07], [140, .3, .08], [215, .42, .065], [292, .24, .07]].forEach(([a, y0, r]) => k.at({ r: [0, a, 0] }, () => { const pt = [.84, .7, .55, .4, .28, .2].filter(y => y > y0).map((y, i) => [.03 * sin(i * 2 + a), y, y2r(y) - (i ? .0 : .05)]); rope(k, pt, r, { c: '#ff4a26', c2: '#ffa02e', m: 'gloss', seg: 9, tseg: 14 }, t => .72 + .28 * t); const e = pt[pt.length - 1]; k.ball([r * 1.35, r * 1.3, r], { c: '#ff4a26', c2: '#ff6a2a', m: 'gloss', p: [e[0], e[1], e[2] + .0] }); }));
    [[0, .98, 0, .15], [.13, 1.13, .02, .17], [-.08, 1.24, .03, .2], [.12, 1.4, 0, .16], [-.02, 1.52, .02, .11]].forEach(b => k.ball(b[3], { c: '#b9b3cc', c2: '#f3eefa', p: b }));
    k.cyl(.8, .84, .07, { c: '#5cae4a', c2: '#85d05c', p: [0, 0, 0] }); [[.5, .5], [-.6, .36], [.72, -.1], [-.3, -.66]].forEach(([x, z], i) => k.ball([.12, .1, .11], { c: '#3f9345', c2: '#7fd05c', p: [x, .08, z] }));
  },
  watermelon(k) {
    const slice = (s) => {
      // 둥근 껍질이 아래로 오는 부채꼴 조각
      const wedge = (r0, r1, n = 18, A = 50) => { const p = []; for (let i = 0; i <= n; i++) { const a = (-A + 2 * A * i / n) * PI / 180; p.push([sin(a) * r1, 1 - cos(a) * r1]); } if (r0) for (let i = n; i >= 0; i--) { const a = (-A + 2 * A * i / n) * PI / 180; p.push([sin(a) * r0, 1 - cos(a) * r0]); } else p.push([.02, .985], [-.02, .985]); return p; };
      const d = .3;
      k.slab(wedge(0, .85), d, { c: '#f0364a', c2: '#ff6f6a', b: .03 }); k.slab(wedge(.84, .9), d + .004, { c: '#ffe9d9', b: .012 }); k.slab(wedge(.89, 1), d + .012, { c: '#2f8f3f', c2: '#58b84c', m: 'gloss', b: .035 });
      [-40, -24, -8, 8, 24, 40].forEach(a => k.at({ p: [0, 1, 0], r: [0, 0, a] }, () => k.box(.05, .02, d * .92, { c: '#1f6b34', p: [0, -.998, 0], b: .008 })));
      [[0, .3], [-.2, .36], [.2, .36], [-.11, .52], [.11, .52], [0, .7], [-.38, .4], [.38, .4]].forEach(([x, y], i) => [1, -1].forEach(z => k.ball([.024, .042, .014], { c: '#3b2430', m: 'gloss', p: [x, y, z * (d / 2)], r: [0, 0, x * 60] })));
    };
    k.at({ p: [-.08, 0, .16], r: [-7, 4, 3] }, () => slice()); k.at({ p: [.34, .02, -.26], r: [-4, -34, -9], s: .82 }, () => slice());
  },
  worm(k) {
    k.at({ r: [0, -10, 0] }, () => {
      k.lathe([[0, 0], [.72, 0], [.68, .08], [.4, .15], [0, .17]], { c: '#7a4a33', c2: '#a86f4a', s: [1, 1, .62] }); [[.52, .08, .26, .07], [-.56, .07, .2, .06], [.1, .1, .36, .06], [-.2, .1, -.33, .07]].forEach(b => k.ball(b[3], { c: '#8a573c', p: b })); grass(k, [.6, .05, .1], 1.1); grass(k, [-.08, .1, .3], .8); grass(k, [-.62, .04, -.06], 1);
      const cv = new THREE.CatmullRomCurve3([[.52, .08, -.04], [.46, .42, -.04], [.26, .6, -.02], [.06, .44, .02], [-.08, .3, .06], [-.26, .42, .08], [-.32, .72, .1]].map(V)), q = new THREE.Vector3(), N = 17;
      for (let i = 0; i <= N; i++) { const t = i / N; cv.getPointAt(t, q); const sad = i > 10 && i < 14, r = (sad ? .152 : .135) * (.78 + .22 * min(1, t * 3)); k.ball([r, r * .98, r], { c: sad ? '#e8607e' : '#f58aa0', c2: sad ? '#f57f95' : '#ffb3bd', p: q.toArray(), seg: 15 }); }
      k.at({ p: [-.33, .92, .12], r: [0, 10, 5] }, () => { const R = [.235, .235, .22]; k.ball(R, { c: '#f58aa0', c2: '#ffbfc6' }); face(k, { R, nose: null, scale: 1.5, gap: 25, el: 6, mouth: 'none', blush: '#ff6b88' }); k.ring(.06, .014, { c: 'ink', arc: 160, r: [16, 0, 190], p: [0, -.04, .222], seg: 12, tseg: 6 }); });
    });
  },
  wolf(k) {
    k.lod = 0.9;
    const G = '#7f8ca3', D = '#56617a', W = '#f3f1f0';
    k.at({ r: [0, -24, 0] }, () => animal(k, {
      c: G, belly: W, ear: 'point', earC: D, earIn: '#f0b9b4', tail: 'none', feet: W, snout: .15, muzzle: .15, eyes: 'big', eyeC: '#ffb52e', eyeScale: .8, legs: .27, mouth: 'smile', blush: null, neck: .03, gap: 25,
      onHead: () => {
        k.ball([.058, .045, .04], { c: 'ink', m: 'gloss', p: [0, -.04, .5] }); k.ring(.05, .011, { c: 'ink', arc: 150, r: [24, 0, 195], p: [0, -.12, .478], seg: 10, tseg: 6 }); k.both(s => { k.ball([.12, .11, .06], { c: W, p: srf(HEAD, 42 * s, -14, .9), r: [14, 42 * s, 0] }); k.lathe([[0, -.06], [.08, 0], [.075, .08], [0, .2]], { c: W, p: srf(HEAD, 66 * s, -24, .93), r: [0, 0, -128 * s], s: [1, 1, .6], seg: 10 }); k.ball([.07, .024, .03], { c: W, p: srf(HEAD, 24 * s, 27, .97), r: [-20, 24 * s, 16 * s] }); });
        rope(k, [srf(HEAD, 0, 88, 1), srf(HEAD, 0, 60, 1), srf(HEAD, 0, 24, .99)], .075, { c: D, seg: 8 }, t => 1 - t * .8);
      },
      onBody: () => { k.ball([.225, .15, .4], { c: D, p: [0, .125, -.02] }); k.ball([.2, .19, .13], { c: W, p: [0, -.01, .36] }); k.lathe([[0, -.12], [.07, 0], [.12, .14], [0, .2]], { c: W, p: [0, -.16, .39], seg: 12 }); k.at({ p: [0, .06, -.4], r: [-58, 0, 0] }, () => { k.lathe([[0, -.02], [.06, .0], [.14, .22], [.13, .4], [.06, .58], [0, .64]], { c: G, seg: 16 }); k.lathe([[0, .4], [.134, .4], [.066, .585], [0, .655]], { c: D, seg: 16, sharp: true }); }); },
    }));
  },
  web(k) {
    k.lod = 0.9;
    const W1 = '#8a573c', W2 = '#b57b50', T = '#8fa6d6', C = [0, .74];
    rope(k, [[-.1, .0, 0], [-.3, .22, 0], [-.58, .5, 0], [-.66, .9, 0], [-.5, 1.32, 0], [-.18, 1.52, .02], [.16, 1.56, .04]], .075, { c: W1, c2: W2, seg: 9, tseg: 24 }, t => 1.15 - t * .75);
    rope(k, [[.1, .0, 0], [.32, .2, 0], [.6, .48, 0], [.68, .92, 0], [.5, 1.36, 0], [.18, 1.5, -.02], [-.14, 1.6, -.04]], .075, { c: W1, c2: W2, seg: 9, tseg: 24 }, t => 1.15 - t * .75);
    k.lathe([[0, 0], [.34, 0], [.3, .07], [0, .12]], { c: '#5cae4a', c2: '#8fd65f' }); grass(k, [.18, .05, .12], 1.1); grass(k, [-.2, .05, .1], .9);
    [[.67, .98, 50], [-.64, .68, -40], [.56, 1.3, 20]].forEach(([x, y, r]) => k.leaf(.2, .09, .025, { c: '#4fa04a', c2: '#8fd65f', p: [x, y, .02], r: [0, 0, -r] }));
    const N = 10, rO = (i) => { const a = i / N * PI * 2 + .3; return [cos(a), sin(a), (sin(a) < -.75 ? .56 : .64) + (sin(a) > .7 ? .09 : 0)]; };
    const at = (i, f) => { const [x, y, r] = rO(i % N); return [C[0] + x * r * f, C[1] + y * r * f, 0]; };
    for (let i = 0; i < N; i++) { line(k, [[C[0], C[1], 0], at(i, .5), at(i, 1.02)], .0115, { c: T, seg: 5, tseg: 3 });
      [.24, .42, .6, .78, .94].forEach((f, j) => { const a = at(i, f), b = at(i + 1, f), m = at(i, f * .84), n = at(i + 1, f * .84); line(k, [a, [(a[0] + b[0] + m[0] + n[0]) / 4, (a[1] + b[1] + m[1] + n[1]) / 4, 0], b], .0095, { c: T, seg: 5, tseg: 5 }); if ((i * 3 + j) % 4 === 0) k.ball(.03, { c: '#5cc0f5', c2: '#c9f0ff', m: 'gloss', p: [a[0], a[1] - .012, .008] }); }); }
    k.at({ p: [.16, .62, .07], s: .72 }, () => { k.ball([.2, .19, .15], { c: '#7a55c7', c2: '#a583ea' }); face(k, { R: [.2, .19, .15], scale: 1.5, nose: null, mouth: 'smile', gap: 26, el: 8 }); k.both(s => [30, 8, -14, -36].forEach((a, i) => { const x = cos(a * PI / 180), y = sin(a * PI / 180); k.tube([[.16 * s * x, .16 * y, 0], [.3 * s * x, .3 * y + .07, .05], [.36 * s, .38 * y - .02, -.05]], .018, { c: '#5f3fb0', seg: 6, tseg: 7 }); })); });
  },
  box(k) {
    k.at({ r: [0, -16, 0] }, () => {
      const C = '#c98f55', C2 = '#dca86c', I = '#8f5f35', w = 1, h = .68, d = .8, t = .035;
      k.both(s => { k.box(w, h, t, { c: C, c2: C2, p: [0, h / 2, s * (d - t) / 2], b: .01 }); k.box(t, h, d, { c: '#bd8249', c2: '#d09a5f', p: [s * (w - t) / 2, h / 2, 0], b: .01 }); });
      k.box(w - .05, .03, d - .05, { c: I, p: [0, .02, 0], b: 0 }); k.both(s => { k.box(w - .08, h - .05, .01, { c: '#7d5230', c2: '#b07a48', p: [0, h / 2, s * (d / 2 - .04)], b: 0 }); k.box(.01, h - .05, d - .08, { c: '#7d5230', c2: '#b07a48', p: [s * (w / 2 - .04), h / 2, 0], b: 0 }); });
      k.at({ p: [0, h, d / 2 - .02], r: [118, 0, 0] }, () => k.box(w - .02, .34, .03, { c: '#dca86c', c2: '#e8bb84', p: [0, .16, 0], b: .01 })); k.at({ p: [0, h, -d / 2 + .02], r: [-24, 0, 0] }, () => k.box(w - .02, .36, .03, { c: '#c98f55', c2: '#e8bb84', p: [0, .17, 0], b: .01 }));
      k.both(s => k.at({ p: [s * (w / 2 - .02), h, 0], r: [0, 0, -s * (s > 0 ? 64 : 48)] }, () => k.box(.03, .32, d - .04, { c: '#cf9a60', c2: '#e8bb84', p: [0, .15, 0], b: .01 })));
      k.box(.15, .42, .012, { c: '#f3d9a0', m: 'gloss', p: [0, .2, d / 2 + .003], b: .003 }); k.box(.15, .5, .012, { c: '#f3d9a0', m: 'gloss', p: [0, .24, -d / 2 - .003], b: .003 });
      [-.33, .33].forEach(x => k.at({ p: [x, .14, d / 2 + .006], s: 1 }, () => { arrow(k, .24, .016, { c: '#7d4f2c', b: .004 }); k.box(.2, .022, .016, { c: '#7d4f2c', p: [0, -.04, 0], b: .004 }); }));
      k.both(s => k.cap(.045, .2, { c: '#7d5230', p: [s * (w / 2 - .012), .44, 0], r: [90, 0, 0], s: [.4, 1, 1] }));
    });
  },
  six(k) {
    k.box(1.44, .13, .72, { c: '#f2c88f', c2: '#ffe2b4', p: [0, .065, .02], b: .05 });
    k.at({ p: [0, .13, -.14], r: [-4, 0, 0] }, () => balloon(k, [[.22, .98, 0], [.0, 1.06, 0], [-.22, .86, 0], [-.31, .55, 0], [-.27, .27, 0], [-.02, .13, 0], [.24, .24, 0], [.27, .46, 0], [.07, .61, 0], [-.14, .56, 0], [-.27, .44, 0]], .13, '#3d86e0', '#74c0ff'));
    RAIN.forEach((c, i) => k.ball(.115, { c, m: 'gloss', p: [(i - 2.5) * .232, .235, .22] }));
  },
  taxi(k) {
    k.at({ r: [0, -46, 0] }, () => {
      const Y = '#ffb81c', Y2 = '#ffd94a', G = '#35507a', G2 = '#8fc4e8';
      k.box(.86, .3, 1.7, { c: Y, c2: Y2, m: 'gloss', p: [0, .37, 0], b: .13, seg: 3 });
      k.at({ p: [0, .68, -.1] }, () => { const g = new THREE.RoundedBoxGeometry(.78, .42, .92, 3, .13), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + .21) / .42; p.setX(i, p.getX(i) * (1 - .14 * t)); p.setZ(i, p.getZ(i) * (1 - .24 * t) - .03 * t); } g.computeVertexNormals(); k.geo(g, { c: Y, c2: '#ffe066', m: 'gloss' }); });
      const win = (pts, o) => k.slab(pts, .03, { c: G, c2: G2, m: 'gloss', b: .01, ...o });
      k.both(s => {
        k.at({ p: [.362 * s, .7, -.1], r: [0, 90, 0] }, () => k.at({ r: [-7.5 * s, 0, 0] }, () => { win([[-.36, -.1], [-.03, -.1], [-.03, .12], [-.25, .12]]); win([[.03, -.1], [.36, -.1], [.27, .12], [.03, .12]]); }));
        for (let i = 0; i < 16; i++) k.box(.012, .036, .05, { c: i % 2 ? INK : '#fff6e6', p: [.429 * s, .425, -.4 + i * .052], b: 0 }), k.box(.012, .036, .05, { c: i % 2 ? '#fff6e6' : INK, p: [.429 * s, .389, -.4 + i * .052], b: 0 });
        k.box(.014, .3, .012, { c: '#d9921a', p: [.427 * s, .4, .02], b: 0 }); [.12, -.34].forEach(z => k.cap(.014, .1, { c: '#eef2f5', m: 'gloss', p: [.436 * s, .485, z], r: [90, 0, 0] }));
        [.52, -.54].forEach(z => { k.cyl(.215, .215, .06, { c: '#d9921a', p: [.405 * s, .24, z], r: [0, 0, 90] }); k.cyl(.185, .185, .15, { c: '#443e4c', p: [.385 * s, .185, z], r: [0, 0, 90], seg: 22 }); k.cyl(.1, .1, .16, { c: '#eef2f5', m: 'gloss', p: [.388 * s, .185, z], r: [0, 0, 90] }); k.ball(.04, { c: Y, m: 'gloss', p: [.465 * s, .185, z] }); });
        k.ball([.1, .085, .05], { c: '#fff3c4', m: 'gloss', p: [.28 * s, .42, .835] }); k.ball([.08, .055, .03], { c: '#e8453c', m: 'gloss', p: [.3 * s, .42, -.845] }); k.ball([.045, .05, .035], { c: Y2, m: 'gloss', p: [.45 * s, .56, .3] });
      });
      k.at({ p: [0, .7, .298], r: [-19, 0, 0] }, () => k.box(.58, .27, .03, { c: G, c2: G2, m: 'gloss', b: .013 })); k.at({ p: [0, .7, -.522], r: [11, 0, 0] }, () => k.box(.54, .22, .03, { c: G, c2: G2, m: 'gloss', b: .013 }));
      k.box(.34, .1, .04, { c: '#443e4c', p: [0, .4, .84], b: .02 }); [-1, 0, 1].forEach(i => k.box(.3, .012, .012, { c: '#c9d0da', p: [0, .4 + i * .028, .862], b: 0 })); [.86, -.86].forEach(z => k.cap(.05, .86, { c: '#e3e8ee', m: 'gloss', p: [0, .24, z], r: [0, 0, 90] }));
      k.at({ p: [0, .97, -.12], r: [0, 46, 0] }, () => { k.box(.5, .035, .16, { c: '#443e4c', p: [0, -.075, 0], b: .012 }); k.box(.6, .2, .13, { c: '#fff6e0', c2: '#ffffff', m: 'gloss', p: [0, .03, 0], b: .05 }); [1, -1].forEach(z => k.at({ p: [0, -.03, .066 * z], r: [0, z > 0 ? 0 : 180, 0] }, () => 'TAXI'.split('').forEach((c, i) => glyph(k, c, .115, .0125, { c: INK, p: [[-.19, -.06, .075, .175][i], 0, 0] })))); });
    });
  },
  xray(k) {
    k.at({ p: [0, .08, 0], r: [-9, 0, 0] }, () => {
      const W = '#e3f6ff';
      k.box(1.3, .98, .13, { c: '#dfe6ee', c2: '#ffffff', m: 'gloss', p: [0, .52, -.05], b: .06, seg: 3 }); k.box(1.16, .84, .03, { c: '#152a5e', c2: '#28509c', m: 'gloss', p: [0, .51, .02], b: .014 });
      k.box(1.3, .1, .16, { c: '#6b8fd6', c2: '#8fb0f0', m: 'gloss', p: [0, .985, -.04], b: .04 }); [-.36, .36].forEach(x => { k.box(.14, .17, .05, { c: '#ffb52e', m: 'gloss', p: [x, .955, .05], b: .02 }); });
      const o = { c: W, m: 'glow' };
      k.at({ p: [.02, .5, .045] }, () => {
        line(k, [[-.2, .0, 0], [.1, .02, 0], [.36, 0, 0]], .017, { ...o, tseg: 10 });
        [-.12, -.03, .06, .15, .24].forEach((x, i) => k.both(s => { const h = [.2, .215, .19, .15, .1][i]; line(k, [[x, .01, 0], [x + .045, h * .55 * s, 0], [x + .085, h * s, 0]], .0145, { ...o, seg: 6, tseg: 5 }); k.ball(.0155, { ...o, p: [x + .085, h * s, 0] }); }));
        k.slab(s => { s.moveTo(-.2, .19); s.quadraticCurveTo(-.47, .2, -.52, -.01); s.lineTo(-.4, -.045); s.lineTo(-.5, -.09); s.quadraticCurveTo(-.4, -.2, -.2, -.17); s.quadraticCurveTo(-.15, 0, -.2, .19); const h = new THREE.Path(); h.absellipse(-.31, .055, .052, .056, 0, PI * 2, true); s.holes.push(h); }, .014, { ...o, b: 0, seg: 10 });
        k.slab([[.34, .025], [.5, .2], [.46, 0], [.5, -.2], [.34, -.025]], .014, { ...o, b: 0 });
      });
      [0, 1, 2, 3].forEach(i => k.box(.5, .025, .02, { c: '#aebcd0', p: [0, .34 + i * .07, -.115], b: .008 })); k.cyl(.07, .07, .05, { c: '#ffb52e', m: 'gloss', p: [.42, .75, -.12], r: [90, 0, 0] });
      k.ball([.018, .018, .01], { c: '#5cc06a', m: 'glow', p: [.56, .075, .025] });
    });
    k.both(s => k.box(.12, .1, .5, { c: '#6b8fd6', c2: '#8fb0f0', m: 'gloss', p: [.45 * s, .05, .02], b: .045 }));
  },
  yoyo(k) {
    k.lod = 0.95;
    k.at({ p: [0, .46, 0], r: [0, -2, 0] }, () => {
      k.both(s => k.at({ r: [0, s > 0 ? 0 : 180, 0] }, () => { k.lathe([[0, .05], [.38, .05], [.45, .09], [.46, .16], [.4, .235], [.26, .265], [0, .27]], { c: '#d92b2f', c2: '#ff6a58', m: 'gloss', r: [90, 0, 0], seg: 36 }); k.ring(.3, .024, { c: '#ffd23f', m: 'gloss', p: [0, 0, .262], seg: 32, tseg: 8 }); puffStar(k, .2, .1, { c: '#ffc52e', c2: '#ffe87a', m: 'gloss', p: [0, 0, .27], n: 50 }); }));
      k.cyl(.3, .3, .12, { c: '#fff1da', r: [90, 0, 0] }); [-.03, 0, .03].forEach(z => k.ring(.3, .018, { c: '#ffe3b8', p: [0, 0, z], seg: 24, tseg: 5 }));
      rope(k, [[.3, .06, 0], [.33, .34, 0], [.29, .62, 0], [.34, .82, .0], [.3, .96, .0]], .019, { c: '#f0c98a', seg: 7, tseg: 18 }, () => 1); k.ring(.105, .021, { c: '#f0c98a', p: [.3, 1.06, 0], r: [0, 10, 0], seg: 20, tseg: 7 }); k.ball(.036, { c: '#e0b06a', p: [.3, .955, 0] });
    });
  },
  yak(k) {
    k.lod = .76;
    const D = '#6b4430', D2 = '#8d5d40', T = '#a8734d';
    k.at({ r: [0, -22, 0] }, () => animal(k, {
      c: D2, belly: D2, muzzleC: '#f0cdb0', muzzle: .19, snout: .05, nose: null, ear: 'none', legs: .2, fat: 1.25, tail: 'none', feet: '#4a3530', mouth: 'smile', gap: 27, el: 2,
      onHead: () => {
        k.both(s => { rope(k, [[.24 * s, .24, -.02], [.46 * s, .28, .0], [.56 * s, .46, .03], [.46 * s, .62, .05]], .075, { seg: 10, tseg: 16, c: '#e8cf9a', c2: '#fff3d6', m: 'gloss' }, t => 1 - t * .82); k.ball([.15, .07, .07], { c: D, p: [.42 * s, .08, -.02], r: [0, 0, -26 * s] }); k.ball([.018, .024, .012], { c: '#a8604f', p: [.06 * s, -.075, .44] }); });
        k.ball([.27, .16, .24], { c: D, c2: T, p: [0, .26, .02] });
        [[-.2, 18], [-.1, 8], [0, 0], [.1, -8], [.2, -18]].forEach(([x, r], i) => k.at({ p: [x, .27, .24 - abs(x) * .5], r: [-16 + abs(x) * 20, 0, -r] }, () => k.lathe([[0, .06], [.07, .0], [.06, -.1], [.025, -.19 + abs(x) * .1], [0, -.22 + abs(x) * .1]], { c: '#6b4430', c2: T, seg: 9, s: [1, 1, .7] })));
      },
      onBody: () => {
        k.ball([.3, .22, .28], { c: D2, c2: T, p: [0, .16, .14] });
        for (const [n, y, L, sc] of [[15, -.02, .36, 1], [13, .12, .24, .93]]) for (let i = 0; i < n; i++) { const a = (i / n + .5 / n * (y > 0 ? 1 : 0)) * PI * 2, x = cos(a) * .325 * sc, z = sin(a) * .42 * sc; if (z > .33) continue; k.at({ p: [x, y, z], r: [sin(a) * -10, 0, cos(a) * 10] }, () => k.lathe([[0, .1], [.085, .03], [.09, -.1], [.04, -L * .82], [0, -L]], { c: '#573626', c2: y > 0 ? T : D2, seg: 7 })); }
        rope(k, [[0, .05, -.42], [0, .06, -.56], [0, -.1, -.62]], .05, { c: D }, () => 1); k.lathe([[0, .1], [.08, 0], [.09, -.12], [0, -.28]], { c: D, c2: T, p: [0, -.16, -.62], seg: 10 });
      },
    }));
  },
  yarn(k) {
    k.at({ p: [0, .46, 0] }, () => {
      k.ball(.42, { c: '#e6547f', c2: '#ff8fb3' });
      const wrap = (rx, rz, R, off, c) => k.at({ r: [rx, 0, rz] }, () => k.ring(sqrt(R * R - off * off), .03, { c, r: [90, 0, 0], p: [0, off, 0], seg: 34, tseg: 6 }));
      [-.24, -.18, -.12, -.06, 0, .06, .12, .18, .24].forEach((o, i) => wrap(52, 28, .435, o, i % 2 ? '#ff9dbd' : '#f5769b')); [-.17, -.105, -.04, .025, .09].forEach((o, i) => wrap(24, -58, .45, o + .06, i % 2 ? '#ffb0c9' : '#fa86a8'));
    });
    rope(k, [[.3, .16, .24], [.5, .035, .34], [.36, .03, .56], [.02, .03, .5], [-.26, .03, .6], [-.5, .03, .46], [-.62, .03, .5]], .03, { c: '#f5769b', seg: 8, tseg: 40 }, () => 1); k.ball(.03, { c: '#f5769b', p: [-.62, .03, .5] });
    [[-34, 14, '#6cc6f2'], [30, -10, '#ffc52e']].forEach(([z, x, c]) => k.at({ p: [0, .5, -.08], r: [x, 0, z] }, () => { k.cap(.024, 1.3, { c: '#e3b27a', c2: '#f5d2a0', m: 'gloss', p: [0, .12, 0] }); k.ball(.065, { c, m: 'gloss', p: [0, .78, 0] }); }));
  },
  yellow(k) {
    paintCan(k, { c: '#f5a600', c2: '#ffcb05', m: 'gloss' }, { dark: '#c97f00', shine: '#fff3b8' });
    // 바나나와 레몬
    k.at({ p: [-.5, .1, .4], r: [0, 26, 0] }, () => [[-10, .05, 0], [16, -.05, .06]].forEach(([a, z, y]) => k.at({ p: [.02, .02 + y, z], r: [0, a, 0] }, () => { rope(k, [[-.24, .42, 0], [-.23, .27, 0], [-.1, .1, 0], [.1, .07, 0], [.29, .2, 0], [.33, .27, 0]], .1, { c: '#ffc414', c2: '#ffdc38', seg: 9, tseg: 16 }, t => t < .14 ? .34 + t * 2 : t > .9 ? .34 + (1 - t) * 3 : .72 + .3 * sin((t - .14) / .76 * PI)); k.ball([.036, .04, .036], { c: '#6d4a2c', p: [-.24, .44, 0] }); k.ball([.034, .034, .034], { c: '#6d4a2c', p: [.335, .285, 0] }); })));
    k.at({ p: [.1, .25, .55], r: [0, 24, 74] }, () => { k.lathe([[0, -.27], [.05, -.235], [.12, -.17], [.17, -.02], [.14, .14], [.05, .21], [0, .23]], { sharp: false, c: '#ffc814', c2: '#ffe64a', m: 'gloss', seg: 20 }); k.ball([.026, .02, .026], { c: '#7a9a35', p: [0, .23, 0] }); }); k.leaf(.22, .1, .025, { seg: 6, c: '#3f9a48', c2: '#8fd65f', p: [-.1, .32, .54], r: [0, 0, 52] });
  },
  zebra(k) {
    k.lod = .82;
    const W = '#fffaf5', S = INK, bw = .27;
    k.at({ r: [0, -26, 0] }, () => animal(k, {
      c: W, belly: W, muzzleC: '#6b6173', muzzle: .15, snout: .13, nose: null, ear: 'none', legs: .32, neck: .2, tail: 'none', feet: S, mouth: 'none', gap: 27, el: 8, blush: '#ff9db0',
      onHead: () => {
        k.both(s => { k.at({ p: [.2 * s, .28, -.04], r: [-6, 0, -22 * s] }, () => { k.ball([.075, .16, .05], { c: W, p: [0, .1, 0] }); k.ball([.045, .11, .03], { c: '#ffb3c4', p: [0, .1, .03] }); }); [[-6, .03], [12, .034], [30, .03]].forEach(([e, r]) => stripe(k, HEAD, [[60 * s, e - 5], [78 * s, e], [100 * s, e + 6]], r, S)); k.ball([.018, .024, .014], { c: '#3a3140', p: [.055 * s, -.07, .465] }); });
        [[64, 22]].forEach(([e, a]) => stripe(k, HEAD, [[-a, e - 4], [0, e + 3], [a, e - 4]], .028, S)); k.ring(.05, .012, { c: '#fff0ea', arc: 150, r: [10, 0, 195], p: [0, -.12, .462], seg: 10, tseg: 6 });
        for (let i = 0; i < 7; i++) { const a = (66 + i * 23) * PI / 180, y = sin(a) * .36, z = cos(a) * .36; k.at({ p: [0, y, z - .02], r: [90 - a * 180 / PI, 0, 0] }, () => k.ball([.045, .13, .085], { c: i % 2 ? '#7a7086' : S, p: [0, .06, 0] })); }
      },
      onBody: () => {
        [-.32, -.21, -.1, .01, .12].forEach((z, i) => band(k, bw, .42, z, -18, 198, .036, S, { sl: -.03 }));
        k.both(s => [1, -1].forEach(f => [-.24, -.35].forEach(y => k.ring(.082, .017, { c: S, p: [bw * .62 * s, y, .42 * .56 * f], r: [90, 0, 0], seg: 12, tseg: 6 }))));
        [[.22, .25], [.32, .3]].forEach(([y, z]) => k.ring(.132, .018, { c: S, p: [0, y, z], r: [104, 0, 0], seg: 18, tseg: 6 }));
        rope(k, [[0, .05, -.42], [0, .06, -.54], [0, -.12, -.6]], .03, { c: W }, () => 1); k.lathe([[0, .08], [.055, 0], [.06, -.1], [0, -.22]], { c: S, p: [0, -.16, -.6], seg: 9 });
      },
    }));
  },
  zipper(k) {
    // 커다란 지퍼: 위는 벌어지고 아래는 물려 있음
    const B = '#2f6fd0', B2 = '#5c9df0', zy = .74, H = 1.46, X = y => y <= zy ? 0 : .46 * (y - zy) ** 1.12, A = y => y <= zy ? 0 : Math.atan(.515 * (y - zy) ** .12) * 180 / PI, tooth = { c: '#f0a21a', c2: '#ffdc62', m: 'gloss' };
    k.at({ p: [0, .02, 0], r: [-9, 0, 0] }, () => {
      const ys = [0, .36, zy, .84, .96, 1.08, 1.2, 1.32, H], out = y => [X(y) + .345, y - max(0, y - zy) * .2];
      k.both(s => {
        k.slab([...ys.map(y => [(X(y) + .04) * s, y]), ...ys.slice().reverse().map(y => { const q = out(y); return [q[0] * s, q[1]]; })], .1, { c: B, c2: B2, b: .035 });
        line(k, ys.map(y => [(X(y) + .055) * s, max(.03, y - .02), .045]), .032, { c: '#1f55ab', tseg: 18, seg: 7 });
        for (let i = 0; i < 12; i++) { const y = .07 + i * .115, a = A(y); k.cap(.0105, .066, { c: '#dcebff', p: [(X(y) + .27) * s, y - max(0, y - zy) * .16, .056], r: [0, 0, -a * s], seg: 5 }); }
        // 이빨: 아래는 서로 맞물리고 위는 옷감 끝에 줄지어
        for (let i = 0; i < 15; i++) { const y = .13 + i * .092 + (s > 0 ? 0 : .046); if (y > H - .07 || y > zy - .12 && y < zy + .1) continue; k.box(.17, .06, .13, { ...tooth, p: [(X(y) + (y > zy ? .015 : .03)) * s, y, .055], r: [0, 0, -A(y) * s], b: .02 }); }
        k.box(.13, .1, .16, { ...tooth, p: [(X(H - .03) + .03) * s, H - .035, .05], r: [0, 0, -A(H) * s], b: .03 });
      });
      k.box(.27, .1, .18, { ...tooth, p: [0, .05, .05], b: .035 });
      // 손잡이: 위가 넓은 금속 몸통 + 빨간 당김표
      k.at({ p: [0, zy - .01, .1] }, () => {
        const S = { c: '#aebccf', c2: '#f7faff', m: 'gloss' };
        k.slab(q => { q.moveTo(-.115, -.17); q.lineTo(.115, -.17); q.lineTo(.23, .12); q.quadraticCurveTo(.235, .2, .16, .2); q.lineTo(-.16, .2); q.quadraticCurveTo(-.235, .2, -.23, .12); q.closePath(); }, .17, { ...S, b: .05 });
        k.tube([[0, .12, .07], [0, .12, .17], [0, -.06, .17], [0, -.1, .07]], .04, { ...S, seg: 8, tseg: 12 });
        k.at({ p: [.0, -.03, .17], r: [-12, 0, 24] }, () => { k.slab(q => { q.moveTo(-.06, .06); q.quadraticCurveTo(0, .11, .06, .06); q.lineTo(.115, -.4); q.quadraticCurveTo(0, -.52, -.115, -.4); q.closePath(); }, .07, { c: '#d92f34', c2: '#ff6a58', m: 'gloss', b: .026 }); k.ring(.055, .018, { c: '#ffd9cf', m: 'gloss', p: [0, -.34, .035], seg: 16, tseg: 6 }); k.box(.05, .16, .02, { c: '#ffd9cf', m: 'gloss', p: [0, -.16, .034], b: .009 }); });
      });
    });
  },
  zero(k) {
    // 풍선 숫자 0 과 텅 빈 구슬판
    k.box(1.44, .13, .72, { c: '#f2c88f', c2: '#ffe2b4', p: [0, .065, .02], b: .05 });
    k.at({ p: [0, .78, -.14], r: [-4, 12, 0] }, () => { const P = []; for (let i = 0; i < 32; i++) { const a = i / 32 * PI * 2, x = cos(a), y = sin(a); P.push([Math.sign(x) * abs(x) ** .8 * .29, Math.sign(y) * abs(y) ** .8 * .5, 0]); }
      k.tube(P, .158, { c: '#6d43cf', c2: '#b795ff', m: 'gloss', closed: true, tseg: 56, seg: 16 }); });
    [-2, -1, 0, 1, 2].forEach(i => k.at({ p: [i * .262, .128, .22], r: [90, 0, 0] }, () => { k.cyl(.094, .094, .012, { c: '#c98f55', r: [90, 0, 0], seg: 20 }); k.ring(.1, .021, { c: '#fff3dc', p: [0, 0, -.004], seg: 20, tseg: 7 }); }));
  },
  zoo(k) {
    k.lod = .84;
    const W = '#9a6238', W2 = '#cf9558';
    k.cyl(.86, .9, .06, { c: '#6cba4e', c2: '#8fd65f', p: [0, .0, 0], s: [1, 1, .62] });
    k.box(.62, .02, .5, { c: '#e8cf9a', p: [0, .035, .2], b: .008 });
    k.both(s => { k.cyl(.1, .115, .86, { c: W, c2: W2, p: [.56 * s, .44, .06] }); [.12, .8].forEach(y => k.ring(.11, .025, { c: '#ffc52e', p: [.56 * s, y, .06], r: [90, 0, 0], seg: 18, tseg: 6 })); cloud(k, .42, { p: [.72 * s, 0, .22], c: '#3f9345', c2: '#85d05c' });
      k.at({ p: [.47 * s, 0, .08], r: [0, -34 * s, 0] }, () => { [0, 1, 2].forEach(i => k.cap(.026, .5 + i * .0, { c: '#e8453c', c2: '#ff7a5c', m: 'gloss', p: [(-.05 - i * .085) * s, .29, 0] })); [.16, .42].forEach(y => k.cap(.02, .28, { c: '#e8453c', m: 'gloss', p: [-.13 * s, y, 0], r: [0, 0, 90] })); }); });
    k.at({ p: [0, .98, .08] }, () => { k.slab(s => { s.moveTo(-.76, -.13); s.lineTo(.76, -.13); s.lineTo(.76, .12); s.quadraticCurveTo(0, .4, -.76, .12); s.closePath(); }, .14, { c: '#2f9e57', c2: '#5fcb6a', b: .035 }); [1, -1].forEach(z => k.at({ r: [0, z > 0 ? 0 : 180, 0] }, () => [...'ZOO'].forEach((c, i) => glyph(k, c, .24, .034, { c: ['#ffd23f', '#ff8a5c', '#7cd4f7'][i], m: 'gloss', p: [(i - 1) * .32, -.08, .08] })))); });
    // 문 뒤에서 내다보는 기린
    k.at({ p: [.3, 0, -.24], r: [0, -6, 0] }, () => {
      k.tube([[.06, .02, -.06], [.04, .7, -.04], [0, 1.44, .02]], .115, { c: '#ffc34a', r2: .1 }); [[.1, .5, .05], [-.05, .72, .08], [.08, .95, .07], [-.06, 1.12, .09], [.09, 1.2, .04], [.0, .3, .09], [.03, 1.0, -.13], [.05, .6, -.15]].forEach(p => k.ball([.05, .06, .035], { c: '#c9762f', p }));
      k.at({ p: [0, 1.6, .06] }, () => { const R = [.23, .22, .22]; k.ball(R, { c: '#ffc34a', c2: '#ffd873' }); k.ball([.145, .105, .15], { c: '#ffecc9', p: [0, -.08, .17] }); face(k, { R, scale: 1.35, nose: null, mouth: 'smile', mz: .095, gap: 30, el: 12 }); k.both(s => { k.ball([.012, .016, .01], { c: '#a8604f', p: [.045 * s, -.045, .31] }); k.cap(.024, .17, { c: '#ffc34a', p: [.08 * s, .25, 0], r: [0, 0, -8 * s] }); k.ball(.045, { c: '#9a5a30', p: [.092 * s, .335, 0] }); k.ball([.12, .055, .04], { c: '#ffc34a', p: [.28 * s, .08, -.02], r: [0, 0, 18 * s] }); }); k.ball([.05, .04, .02], { c: '#c9762f', p: [.02, .14, .165], r: [-35, 0, 0] }); });
    });
  },
  bat(k) {
    const C = '#7a5cc4', L = '#b79aef';
    k.at({ r: [0, 6, 0] }, () => {
      k.both(s => {
        k.at({ p: [.14 * s, .46, -.04], r: [0, -14 * s, 0], s: [s, 1, 1] }, () => {
          k.slab(q => { q.moveTo(0, .12); q.quadraticCurveTo(.16, .34, .4, .56); q.quadraticCurveTo(.72, .5, .9, .06); q.quadraticCurveTo(.76, .14, .66, -.08); q.quadraticCurveTo(.52, .06, .42, -.16); q.quadraticCurveTo(.3, 0, .18, -.16); q.quadraticCurveTo(.1, -.06, 0, -.1); }, .05, { c: '#9b78dd', c2: L, b: .018, seg: 7 });
          [[.9, .06], [.66, -.08], [.42, -.16]].forEach(([x, y]) => rope(k, [[.4, .54, 0], [(.4 + x) / 2 + .03, (.54 + y) / 2 + .03, .0], [x, y, 0]], .04, { c: C, seg: 7, tseg: 8 }, t => 1 - .75 * t)); rope(k, [[0, .06, 0], [.16, .32, 0], [.4, .55, 0]], .05, { c: C, seg: 7 }, () => 1); k.ball(.055, { c: C, p: [.4, .55, 0] }); k.cone(.022, .08, { c: '#fff1da', p: [.41, .63, 0], seg: 6 });
        });
        k.ball([.08, .055, .1], { c: '#5c42a0', p: [.1 * s, .05, .08] });
      });
      k.ball([.24, .29, .21], { c: C, p: [0, .34, 0] }); k.ball([.165, .2, .12], { c: '#d9c6fb', p: [0, .32, .115] });
      k.at({ p: [0, .8, .04] }, () => {
        const R = [.33, .3, .3]; k.ball(R, { c: C, c2: '#8a6cd4' }); k.both(s => k.at({ p: [.2 * s, .24, 0], r: [-4, -10 * s, -20 * s] }, () => { k.cone(.15, .36, { c: C, p: [0, .11, 0], s: [1, 1, .5] }); k.cone(.1, .27, { c: '#ffa9c4', p: [0, .1, .035], s: [1, 1, .45] }); }));
        face(k, { R, nose: '#ff8fb3', scale: 1.35, gap: 25, el: 6, mouth: 'none' }); k.ring(.06, .014, { c: 'ink', arc: 170, r: [12, 0, 185], p: [0, -.07, .292], seg: 12, tseg: 6 }); k.both(s => k.cone(.018, .055, { c: '#ffffff', p: [.035 * s, -.135, .285], r: [180, 0, 0], seg: 6 }));
      });
    });
  },
  rat(k) {
    // 뉴욕 하수도 쥐: 맨홀 뚜껑 위에 네 발로 선 갈색 쥐
    const F = '#6b5344', F2 = '#9a7b66', B = '#dcc6ae', P = '#f3909f', S = '#727b8c';
    k.lathe([[0, 0], [.84, 0], [.87, .03], [.87, .08], [.84, .1], [.72, .1], [.71, .085], [0, .085]], { c: S, c2: '#a5aebd', m: 'gloss', sharp: true, seg: 40 });
    [.18, .36, .54].forEach((r, j) => { for (let i = 0; i < 5 * (j + 1); i++) k.at({ r: [0, i * 72 / (j + 1) + j * 14, 0] }, () => k.box(.1, .02, .055, { c: '#96a1b3', p: [0, .09, r + .04], b: 0 })); });
    k.at({ p: [.04, .09, .02], r: [0, -50, 0] }, () => {
      blob(k, (x, y, z) => { let v = hypot(x / .29, (y - .4) / .29, (z + .24) / .36) * .29 - .29; v = smin(v, hypot(x / .21, (y - .4) / .22, (z - .12) / .3) * .21 - .21, .16); return smin(v, hypot((abs(x) - .17) / .12, (y - .22) / .17, (z + .24) / .19) * .12 - .12, .09); }, { nu: 26, nv: 18, C: [0, .38, -.12], R: .8, c: F, c2: F2 });
      k.ball([.19, .13, .4], { c: B, p: [0, .235, -.05], r: [-3, 0, 0] });
      k.both(s => { k.ball([.068, .042, .15], { c: P, p: [.2 * s, .04, -.18] }); k.tube([[.14 * s, .3, .24], [.17 * s, .17, .27], [.155 * s, .06, .3]], .062, { c: F, r2: .044, seg: 9, tseg: 8 }); k.ball([.058, .038, .09], { c: P, p: [.155 * s, .04, .34] });
        [-1, 0, 1].forEach(i => { k.ball([.018, .02, .045], { c: P, p: [.2 * s + i * .038, .03, -.04] }); k.ball([.017, .02, .036], { c: P, p: [.155 * s + i * .034, .03, .42] }); }); });
      // 머리: 길고 뾰족한 주둥이
      k.at({ p: [0, .56, .4], r: [4, 20, 0], s: 1.06 }, () => {
        blob(k, (x, y, z) => { const u = max(0, min(1, (z + .04) / .42)), r = .225 - .165 * u ** .85; return hypot(x, y + .07 * u, z < -.04 ? (z + .04) * 1.05 : z > .38 ? z - .38 : 0) - r; }, { nu: 22, nv: 20, C: [0, 0, .06], R: .6, c: F, c2: F2 });
        k.ball([.085, .05, .16], { c: B, p: [0, -.105, .24], r: [15, 0, 0] }); k.ball([.066, .056, .05], { c: '#ff6f8c', m: 'gloss', p: [0, -.066, .45] });
        k.both(s => {
          k.at({ p: [.165 * s, .225, -.07], r: [-10, 24 * s, -20 * s] }, () => { k.ball([.135, .15, .045], { c: F2 }); k.ball([.095, .108, .03], { c: '#ffb3c0', p: [0, -.004, .026] }); });
          k.at({ p: [.155 * s, .075, .165], r: [-8, 44 * s, 0] }, () => { k.ball([.055, .07, .035], { c: 'black', m: 'gloss' }); k.ball(.019, { c: '#ffffff', m: 'glow', p: [.014, .028, .03] }); });
          k.ball([.045, .028, .018], { c: '#ff9d9d', p: [.168 * s, -.05, .2], r: [0, 58 * s, 0] });
          [0, -14].forEach(a => rope(k, [[.07 * s, -.085, .3], [.17 * s, -.095 + a * .003, .3], [.25 * s, -.11 + a * .007, .26]], .007, { c: '#4d3e35', seg: 5, tseg: 6 }, t => 1 - t * .6));
        });
        k.box(.055, .07, .02, { c: '#fffdf4', m: 'gloss', p: [0, -.15, .36], r: [10, 0, 0], b: .008 }); k.box(.006, .066, .022, { c: '#c9b9a4', p: [0, -.151, .361], r: [10, 0, 0], b: 0 });
      });
      // 마디가 있는 굵은 꼬리
      rope(k, [[0, .27, -.54], [.02, .12, -.72], [.2, .055, -.82], [.5, .05, -.66], [.62, .05, -.3], [.56, .05, .02], [.66, .06, .2]], .066, { c: P, paint: t => (t * 40 | 0) % 2 ? '#e27d8e' : '#ffa9b4', seg: 10, tseg: 40 }, t => 1 - t * .76);
    });
  },
  fan(k) {
    const A = '#2fb5a6', A2 = '#6fe0d0';
    k.lathe([[0, 0], [.36, 0], [.38, .05], [.32, .11], [.1, .14], [0, .14]], { c: A, c2: A2, m: 'gloss' }); [['#ff6b5e', -.12], ['#ffd23f', 0], ['#fffaf0', .12]].forEach(([c, x]) => k.ball([.042, .03, .042], { c, m: 'gloss', p: [x, .125, .24] }));
    k.cyl(.045, .06, .42, { c: '#fff6e6', c2: '#ffffff', m: 'gloss', p: [0, .32, -.04] }); k.ball(.075, { c: A, m: 'gloss', p: [0, .53, -.06] });
    k.at({ p: [0, .92, 0], r: [-6, 0, 0] }, () => {
      k.lathe([[0, -.36], [.1, -.35], [.17, -.26], [.17, -.1], [0, -.08]], { c: A, c2: A2, m: 'gloss', r: [90, 0, 0] });
      k.fan(3, () => k.at({ r: [0, 14, 0] }, () => puff(k, [[-.03, 0], [-.1, .14], [-.12, .28], [-.02, .385], [.14, .36], [.2, .24], [.12, .1], [.04, 0]], .045, { c: '#ff5f7e', c2: '#ff9ab0', m: 'gloss', at: [.02, .2], n: 28, rings: [0, .6, .92, 1] })));
      k.ball([.085, .085, .07], { c: '#ffd23f', m: 'gloss', p: [0, 0, .05] });
      const w = { c: '#ffffff', m: 'gloss' }; k.ring(.45, .034, { c: A2, m: 'gloss', seg: 40, tseg: 8 });
      [[.16, .125], [.27, .105], [.37, .065]].forEach(([r, z]) => k.both(s => k.ring(r, .0085, { ...w, p: [0, 0, s > 0 ? z : -z], seg: 30, tseg: 5 })));
      k.fan(12, () => k.both(s => line(k, [[0, .07, .13 * s], [0, .28, .105 * s], [0, .44, .0]], .0085, { ...w, seg: 4, tseg: 5 }))); k.cyl(.08, .08, .035, { c: A, m: 'gloss', r: [90, 0, 0], p: [0, 0, .135] });
    });
  },
  can(k) {
    const S = { c: '#a9b5c6', c2: '#e9eef5', m: 'gloss' };
    k.at({ r: [0, 6, 0] }, () => {
      const p = [[0, 0], [.33, 0], [.35, .02], [.35, .045], [.325, .06]]; for (let i = 0; i < 4; i++) p.push([.325, .07 + i * .035], [.337, .0875 + i * .035]); p.push([.325, .22], [.325, .75]); for (let i = 0; i < 4; i++) p.push([.325, .76 + i * .035], [.337, .7775 + i * .035]); p.push([.325, .92], [.35, .935], [.35, .965], [.33, .98], [.318, .965], [.318, .9], [0, .9]);
      k.lathe(p, { ...S, sharp: true, seg: 40 }); k.cyl(.334, .334, .52, { c: '#e2433c', c2: '#ff6f58', p: [0, .485, 0], seg: 40, open: true }); [.235, .735].forEach(y => k.ring(.333, .012, { c: '#fff1da', p: [0, y, 0], r: [90, 0, 0], seg: 36, tseg: 6 }));
      k.cyl(.316, .316, .02, { c: '#e2542f', c2: '#ff7a44', m: 'gloss', p: [0, .91, 0] });
      k.at({ p: [0, .485, .325] }, () => { k.ball([.19, .19, .025], { c: '#fff6e6' }); k.ball([.12, .105, .05], { c: '#e8453c', c2: '#ff6a50', m: 'gloss', p: [0, -.015, .012] }); [-60, -25, 10, 45, 80].forEach(a => k.leaf(.08, .035, .02, { c: '#4fa04a', p: [0, .075, .045], r: [0, 0, a + 90 - 100] })); });
      k.at({ p: [0, .95, -.31], r: [-74, 0, 0] }, () => { k.at({ p: [0, 0, .32] }, () => { k.cyl(.318, .318, .025, { ...S, seg: 36 }); k.ring(.3, .02, { ...S, r: [90, 0, 0], seg: 32, tseg: 6 }); k.ring(.2, .01, { ...S, p: [0, -.014, 0], r: [90, 0, 0], seg: 28, tseg: 5 }); k.ring(.07, .022, { c: '#f5b82e', m: 'metal', p: [0, .03, .15], r: [80, 0, 0], s: [.8, 1.3, 1], seg: 16, tseg: 6 }); k.ball([.035, .02, .035], { ...S, p: [0, .025, .05] }); }); });
    });
  },
  pan(k) {
    k.box(.5, .3, .22, { c: '#b9794a', c2: '#dca86c', p: [0, .15, -.24], b: .04 });
    k.at({ p: [0, .41, .06], r: [50, 0, 0] }, () => {
      k.lathe([[0, -.04], [.42, -.04], [.52, .04], [.56, .12], [.54, .135], [.5, .06], [.42, .0], [0, .0]], { c: '#d93a36', c2: '#ff6f58', m: 'gloss', seg: 44 }); k.cyl(.435, .435, .012, { c: '#4b4757', m: 'gloss', p: [0, .004, 0], seg: 40 }); k.lathe([[.43, .004], [.505, .065], [.535, .125]], { c: '#5b5669', m: 'gloss', seg: 44 });
      k.at({ r: [0, 40, 0] }, () => { k.at({ p: [.56, .09, 0], r: [0, 0, 8] }, () => { k.box(.18, .05, .12, { c: '#c9d0da', m: 'metal', p: [.03, 0, 0], b: .02 }); k.cap(.066, .62, { c: '#46414f', m: 'gloss', p: [.38, .01, 0], r: [0, 0, 90], s: [1, 1, 1] }); k.ring(.028, .014, { c: '#c9d0da', m: 'metal', p: [.62, .06, 0], r: [90, 0, 0], seg: 12, tseg: 6 }); }); });
      k.at({ p: [-.02, .035, .03], r: [-90, 0, 0] }, () => { puff(k, polar(11, (a, i) => [.36, .29, .35, .3, .37, .31, .33, .28, .36, .32, .3][i]), .1, { c: '#fff7ea', c2: '#ffffff', m: 'gloss', n: 56, pow: 3 }); k.ball([.145, .145, .1], { c: '#ffa51c', c2: '#ffce3a', m: 'gloss', p: [.03, .02, .04] }); k.ball([.035, .025, .01], { c: '#fff3c4', m: 'gloss', p: [-.03, .07, .125] }); });
    });
  },
  cap(k) {
    const B = '#2f6fd0', B2 = '#5da2f2';
    k.at({ p: [0, .14, -.08], r: [-4, -14, 0] }, () => {
      const R = [.46, .47, .5]; k.dome(R, { c: B, c2: B2, seg: 36 }); k.cyl(.455, .45, .05, { c: '#2a63bd', p: [0, -.01, 0], s: [1, 1, 1.09] });
      k.spin(6, () => { const p = [0, 22, 44, 66, 88].map(e => srf(R, 30, e, 1.004)); line(k, p, .0085, { c: '#244f9c', seg: 5, tseg: 10 }); }); k.ball([.05, .034, .05], { c: '#ffd23f', m: 'gloss', p: [0, .475, 0] });
      [60, -60].forEach(a => k.at({ p: srf(R, a, 48, .995), r: [0, a, 0] }, () => k.ring(.022, .009, { c: '#dbe9ff', r: [-48, 0, 0], seg: 12, tseg: 5 })));
      // 챙
      k.at({ p: [0, -.02, .33] }, () => sheet(k, (u, v) => { const a = u * 1.42, r = .43 + .0 * v, z = v * .5 * sqrt(max(0, 1 - (u * .96) ** 4)); return [sin(a) * (.445 + .04 * v), .035 - .1 * (u * u) - .09 * v * v + .05 * v, (cos(a) - .72) * .36 + z]; }, 16, 8, .05, { c: '#ff7a4a', c2: '#ffa36a' }));
      k.at({ p: srf(R, 0, 34, .99), r: [-34, 0, 0] }, () => { k.ball([.15, .15, .03], { c: '#fff6e6' }); puffStar(k, .12, .07, { c: '#ffb52e', c2: '#ffe066', m: 'gloss', p: [0, 0, .02], n: 40 }); });
      k.at({ p: [0, .06, -.485] }, () => { k.ball([.15, .12, .03], { c: '#23457f', p: [0, .02, 0] }); k.box(.32, .05, .03, { c: '#ff7a4a', p: [0, -.05, -.02], b: .012 }); });
    });
  },
  map(k) {
    const P = '#f0cf8e', P2 = '#ffe9b8', I = '#8a5a3a';
    k.at({ p: [0, .07, 0], r: [-12, 0, 0] }, () => {
      sheet(k, (u, v) => [u * (.62 + .014 * sin(v * 17) + .01 * sin(v * 41)), .92 * v, .02 * sin(u * 3 + 1)], 14, 22, .045, { c: P, c2: P2 });
      [0, .92].forEach((y, i) => { k.cyl(.068, .068, 1.3, { c: '#d9ac64', c2: '#ffe3a6', p: [0, y, i ? .01 : .03], r: [0, 0, 90] }); k.both(s => { k.cyl(.04, .04, .008, { c: '#a8743f', p: [.652 * s, y, i ? .01 : .03], r: [0, 0, 90] }); }); });
      const z = .045;
      puff(k, [[-.42, .2], [-.18, .13], [.1, .17], [.36, .14], [.48, .34], [.42, .56], [.44, .74], [.16, .8], [-.1, .74], [-.36, .8], [-.5, .6], [-.44, .4]], .035, { c: '#8fd06a', c2: '#b9e887', p: [0, 0, z - .01], at: [0, .46], pow: 7, rings: [0, .8, 1] });
      puff(k, polar(10, (a, i) => i % 2 ? .085 : .1), .02, { c: '#5cc0f0', m: 'gloss', p: [.24, .3, z + .008], s: [1.3, .8, 1], rings: [0, .8, 1], n: 24 });
      [[-.36, .27], [-.28, .33], [-.18, .36], [-.09, .41], [-.03, .49], [.05, .55], [.15, .57]].forEach(([x, y], i, a) => { const b = a[i + 1] || [.24, .62]; k.cap(.0155, .068, { c: I, p: [x, y, z + .016], r: [0, 0, -Math.atan2(b[0] - x, b[1] - y) * 180 / PI], seg: 6 }); });
      [45, -45].forEach(r => k.cap(.032, .25, { c: '#e2322f', m: 'gloss', p: [.28, .655, z + .02], r: [0, 0, r] }));
      [[-.33, .6, .1], [-.2, .66, .075]].forEach(([x, y, h]) => k.cone(h * .8, h * 1.5, { c: '#a8764c', c2: '#fff3dc', p: [x, y, z + .01], s: [1, 1, .4], seg: 10 })); k.box(.03, .1, .025, { c: I, p: [.0, .27, z + .015], b: .008 }); [0, 72, 144, 216, 288].forEach(a => k.ball([.022, .05, .014], { c: '#3f9a48', p: [-sin(a * PI / 180) * .04, .33 + cos(a * PI / 180) * .035, z + .022], r: [0, 0, a] }));
      k.star(.075, .03, { n: 4, inner: .32, c: '#ff8a3c', p: [-.52, .81, .035], b: .006 });
    });
    k.at({ p: [0, 0, -.26], r: [18, 0, 0] }, () => k.box(.1, .66, .05, { c: '#9a6238', c2: '#b9794a', p: [0, .31, 0], b: .02 }));
  },
  nap(k) {
    k.lod = .84;
    // 햇볕 드는 창가의 낮잠
    k.at({ p: [-.04, 0, -.62], r: [0, 0, 0] }, () => {
      k.box(1.5, 1.42, .03, { c: '#cdeeff', c2: '#86d0ff', m: 'glow', p: [0, .86, 0], b: 0 }); k.cyl(.2, .2, .07, { c: '#ffc93a', m: 'glow', p: [-.4, 1.27, 0], r: [90, 0, 0], seg: 26 });
      k.at({ p: [-.4, 1.27, 0] }, () => k.fan(10, () => k.cap(.03, .1, { c: '#ffc93a', m: 'glow', p: [0, .285, 0], seg: 7 }))); [[.36, 1.2, 1], [.18, .84, .7]].forEach(([x, y, q]) => [[0, 0, .1], [.12, -.01, .08], [-.12, -.015, .075], [.04, .06, .08]].forEach(([a, b, r]) => k.ball([r * q, r * q, .045], { c: '#ffffff', p: [x + a * q, y + b * q, 0] })));
      const W = { c: '#f0d9b8', c2: '#fff6e6' }; k.both(s => k.box(.13, 1.6, .17, { ...W, p: [.77 * s, .84, 0], b: .035 })); k.box(1.66, .13, .17, { ...W, p: [0, 1.6, 0], b: .035 }); k.box(.06, 1.42, .1, { ...W, p: [0, .86, 0], b: .02 }); k.box(1.42, .06, .1, { ...W, p: [0, .92, 0], b: .02 }); k.box(1.86, .12, .3, { ...W, p: [0, .12, .05], b: .04 });
    });
    k.at({ r: [0, -20, 0], p: [0, 0, .06], s: .92 }, () => {
      const q = polar(40, a => .66 / ((abs(cos(a)) ** 4 + abs(sin(a)) ** 4) ** .25)); puff(k, q, .34, { c: '#c94f86', c2: '#ff8fb3', p: [0, .14, 0], r: [-90, 0, 0], pow: 2.6, n: 52, rings: [0, .5, .8, .94, 1] });
      [45, 135, 225, 315].forEach(a => { const x = sin(a * PI / 180) * .8, z = cos(a * PI / 180) * .8; k.ball(.05, { c: '#ffd23f', m: 'gloss', p: [x, .14, z] }); k.cone(.05, .13, { c: '#ffd23f', c2: '#ffe88a', p: [x * 1.06, .07, z * 1.06], seg: 8 }); });
      k.at({ p: [0, .25, -.02], s: 1.02 }, () => kitty(k, { pose: 'lie', eyes: 'sleep', eyeScale: 1.05, tail: 'none' })); rope(k, [[0, .42, -.46], [.24, .36, -.5], [.4, .33, -.24], [.38, .33, .02]], .055, { c: KIT, seg: 9, tseg: 16 }, t => 1 - t * .15); k.ball(.056, { c: 'cream', p: [.38, .33, .02] });
    });
    glyph(k, 'Z', .2, .034, { c: '#3d86e0', m: 'gloss', p: [.42, 1.0, .1], r: [0, 14, -10] });
  },
  tap(k) {
    const M1 = { c: '#a9b6c8', c2: '#eef3f9', m: 'gloss' };
    k.box(1.0, .1, .62, { c: '#5fb4dd', c2: '#8fd3f0', p: [.04, .05, 0], b: .04 });
    k.at({ p: [.4, 0, 0] }, () => { k.cyl(.085, .095, .8, { ...M1, p: [0, .48, 0] }); [.13, .84].forEach(y => k.cyl(.13, .13, .07, { c: '#c2ccd9', c2: '#f3f6fa', m: 'gloss', p: [0, y, 0], seg: 8 })); k.ball(.1, { ...M1, p: [0, .93, 0] }); });
    rope(k, [[.4, .93, 0], [.1, .94, 0], [-.12, .94, 0], [-.27, .87, 0], [-.31, .72, 0], [-.31, .66, 0]], .1, { ...M1, seg: 14, tseg: 26 }, t => 1 - .12 * sin(t * PI)); k.cyl(.125, .125, .08, { c: '#c2ccd9', c2: '#f3f6fa', m: 'gloss', p: [-.31, .66, 0] }); k.cyl(.09, .09, .01, { c: '#5a6880', p: [-.31, .618, 0] });
    k.at({ p: [.08, .94, 0] }, () => { k.lathe([[0, .06], [.13, .06], [.12, .14], [.06, .19], [.045, .3], [0, .3]], M1); k.at({ p: [0, .31, 0], r: [8, 20, 0] }, () => { k.both(s => { [0, 90].forEach(a => k.at({ r: [0, a, 0] }, () => { k.cap(.045, .24, { c: '#e2373a', c2: '#ff6a58', m: 'gloss', p: [.13 * s, 0, 0], r: [0, 0, 90] }); k.ball(.068, { c: '#e2373a', c2: '#ff7a66', m: 'gloss', p: [.23 * s, 0, 0] }); })); }); k.ball([.075, .06, .075], { c: '#ffd23f', m: 'gloss', p: [0, .02, 0] }); }); });
    // 물줄기와 물방울, 아래 양동이
    rope(k, [[-.31, .62, 0], [-.31, .5, 0], [-.31, .3, 0]], .05, { c: '#3fa9ea', c2: '#8fdcff', m: 'gloss', seg: 10, tseg: 10 }, t => .55 + .45 * cos(t * PI * 2) ** 2);
    drop(k, .06, { p: [-.17, .4, .1] }); k.lathe([[0, .1], [.2, .1], [.245, .34], [.262, .345], [.255, .37], [.232, .36], [.2, .3], [0, .3]], { c: '#ffb02e', c2: '#ffd95a', m: 'gloss', p: [-.31, 0, 0], sharp: true, seg: 28 }); k.cyl(.222, .215, .02, { c: '#4fb8f0', c2: '#8fdcff', m: 'gloss', p: [-.31, .325, 0] }); k.ring(.09, .014, { c: '#d9f5ff', m: 'gloss', p: [-.31, .337, 0], r: [90, 0, 0], seg: 20, tseg: 6 });
    drop(k, .05, { p: [-.12, .13, .24] }); k.ball([.1, .02, .07], { c: '#5cc0f5', m: 'gloss', p: [-.0, .105, .2] });
  },
  bag(k) {
    const R = '#d93236', R2 = '#ff6658', D = '#b0262e', Y = '#ffc52e';
    k.at({ r: [-2, -4, 0] }, () => {
      k.box(.8, .96, .4, { c: R, c2: R2, p: [0, .5, 0], b: .17, seg: 4 }); 
      line(k, [[-.402, .3, .06], [-.4, .66, .06], [-.33, .88, .06], [0, .985, .06], [.33, .88, .06], [.4, .66, .06], [.402, .3, .06]], .016, { c: '#fff1da', tseg: 40, seg: 6 }); k.box(.04, .1, .03, { c: Y, m: 'gloss', p: [.405, .58, .07], b: .012 });
      k.box(.62, .4, .16, { c: '#c92c33', c2: '#f04a46', p: [0, .27, .21], b: .075, seg: 3 });
      k.slab(q => { q.moveTo(-.33, .16); q.lineTo(.33, .16); q.lineTo(.33, -.02); q.quadraticCurveTo(0, -.24, -.33, -.02); q.closePath(); }, .07, { c: '#2f6fd0', c2: '#5da2f2', p: [0, .42, .285], b: .028 });
      k.box(.1, .13, .05, { c: Y, c2: '#ffe27a', m: 'gloss', p: [0, .3, .325], b: .02 }); k.box(.05, .035, .02, { c: '#d9921a', p: [0, .3, .352], b: .006 });
      k.at({ p: [0, .7, .2] }, () => puffStar(k, .13, .07, { c: '#ffc52e', c2: '#ffe87a', m: 'gloss', n: 40 }));
      k.tube([[-.13, .95, -.05], [-.12, 1.08, -.05], [0, 1.13, -.05], [.12, 1.08, -.05], [.13, .95, -.05]], .034, { c: '#2f6fd0', c2: '#5da2f2' });
      k.both(s => { k.box(.13, .32, .24, { c: '#2f6fd0', c2: '#4f94ea', p: [.41 * s, .24, 0], b: .055 }); k.at({ s: [1, 1, 1] }, () => rope(k, [[.2 * s, .93, -.16], [.24 * s, .84, -.31], [.27 * s, .5, -.36], [.27 * s, .2, -.28], [.27 * s, .1, -.17]], .058, { c: '#2f6fd0', c2: '#5da2f2', seg: 8, tseg: 18 }, () => 1)); });
      [-.02, .02].forEach(x => k.cap(.014, .1, { c: Y, m: 'gloss', p: [.28, .3 - abs(x), .3], r: [0, 0, x * 400], seg: 6 }));
    });
  },
  tag(k) {
    const T = (c, c2, sym) => {
      k.slab([[-.32, 0], [.32, 0], [.38, .06], [.38, .74], [.16, 1.02], [-.16, 1.02], [-.38, .74], [-.38, .06]], .1, { c, c2, m: 'gloss', b: .032 });
      k.both(z => k.at({ r: [0, z > 0 ? 0 : 180, 0] }, () => {
        k.slab([[-.27, .08], [.27, .08], [.3, .11], [.3, .62], [-.3, .62], [-.3, .11]], .02, { c: '#fff6e6', p: [0, 0, .047], b: .006 });
        k.ring(.075, .026, { c: '#ffd23f', m: 'gloss', p: [0, .85, .04], seg: 20, tseg: 8 }); k.cyl(.06, .06, .012, { c: '#6b4a3a', p: [0, .85, .048], r: [90, 0, 0] });
        if (sym) { glyph(k, '$', .3, .031, { c: '#2f9e57', m: 'gloss', p: [0, .24, .07] }); [-.2, -.155, -.12, -.07, -.03, .01, .06, .1, .15, .2].forEach((x, i) => k.box(i % 3 ? .013 : .024, .07, .008, { c: INK, p: [x, .145, .06], b: 0 })); }
      }));
    };
    k.at({ p: [.25, .03, -.17], r: [-6, -20, -14], s: .86 }, () => T('#1f9d8f', '#5fdcc8', false));
    k.at({ p: [-.06, 0, .08], r: [-8, 0, 6] }, () => { T('#e2403a', '#ff7a5c', true); rope(k, [[0, .85, .06], [.03, 1.0, .1], [.14, 1.22, .04], [.36, 1.34, -.04], [.46, 1.2, -.08], [.3, 1.06, -.08], [.1, .98, -.08], [0, .85, -.06]], .022, { c: '#f0c98a', c2: '#fff0d0', seg: 7, tseg: 36 }, () => 1); });
  },
  wag(k) {
    k.lod = .84;
    k.at({ r: [0, -40, 0] }, () => {
      puppy(k, { tail: 'none', eyes: 'happy' }); k.at({ p: [0, .545, .14], r: [48, 0, 0] }, () => k.ring(.24, .04, { c: '#e8453c', seg: 20, tseg: 8 })); k.cyl(.055, .055, .025, { c: '#ffd23f', m: 'gloss', p: [0, .42, .38], r: [80, 0, 0] });
      // 잔상 꼬리는 불투명한 연한 색으로: 어떤 벽 앞에서도 보이도록
      const T = (a, c, c2, q = 1) => k.at({ p: [0, .5, -.42], r: [-a, 0, 0], s: [q, 1, q] }, () => { rope(k, [[0, -.02, 0], [0, .16, -.03], [0, .36, -.02], [0, .54, .05]], .08, { c, seg: 10, tseg: 14 }, t => .85 + .25 * sin(t * PI)); k.ball([.074, .1, .074], { c: c2, p: [0, .56, .055], r: [20, 0, 0] }); });
      T(28, '#c98a52', '#fff1da'); T(-20, '#e9c08f', '#fff6e6', .84); T(76, '#e9c08f', '#fff6e6', .84);
      // 흔드는 방향 화살표와 짙은 갈색 움직임 선
      k.at({ p: [0, .5, -.42], r: [0, 90, 0] }, () => {
        const arc = (R, a0, a1, r, c, rf) => { const p = []; for (let i = 0; i <= 6; i++) { const a = (a0 + (a1 - a0) * i / 6) * PI / 180; p.push([cos(a) * R, sin(a) * R, 0]); } rope(k, p, r, { c, m: 'gloss', seg: 8, tseg: 12 }, rf); return p[6]; };
        const A = (a0, a1) => { const e = arc(.84, a0, a1, .036, '#e2571c', t => .5 + .5 * t), d = Math.sign(a1 - a0); k.at({ p: e, r: [0, 0, a1 + (d > 0 ? 0 : 180)] }, () => k.cone(.1, .18, { c: '#e2571c', c2: '#ff8a3c', m: 'gloss', p: [0, .06, 0], seg: 14 })); }; A(56, 92); A(56, 14);
        [.4, .55].forEach(R => arc(R, -2, -26, .026, '#6b3f22', t => .35 + .65 * sin(PI * t))); [[90, 66], [50, 26]].forEach(([a, b]) => arc(.7, a, b, .02, '#6b3f22', t => .35 + .65 * sin(PI * t)));
      });
    });
  },
  rag(k) {
    // 고무장갑 낀 손이 걸레로 마룻바닥을 닦는 모습
    const wd = ['#c98f55', '#d9a468', '#c08549', '#d39c5f'];
    [-1.5, -.5, .5, 1.5].forEach((i, j) => k.box(1.5, .09, .285, { c: wd[j], c2: '#eabf85', p: [0, .045, i * .29], b: .018 })); [[-.3, -1.5], [.36, -.5], [-.42, .5], [.2, 1.5]].forEach(([x, i]) => k.box(.012, .012, .27, { c: '#9a6534', p: [x, .088, i * .29], b: 0 }));
    // 닦고 지나간 반짝이는 자리 / 앞쪽 흙탕물
    k.slab([[-.02, -.33], [.68, -.3], [.7, .26], [-.02, .3]], .012, { c: '#f7dcae', m: 'gloss', p: [0, .094, -.02], r: [-90, 0, 0], b: 0 }); [[.52, .2, .1], [.4, -.3, .07]].forEach(([x, z, r]) => k.at({ p: [x, .2, z], r: [0, 24, 0] }, () => k.star(r, .02, { n: 4, inner: .3, c: '#ffffff', m: 'glow', b: 0 })));
    puff(k, polar(40, a => .22 + .04 * sin(a * 3) + .03 * sin(a * 5 + 1)), .05, { c: '#6b4a30', c2: '#8a6240', m: 'gloss', p: [-.5, .095, .4], r: [-90, 0, 0], n: 40 }); [[-.2, .5, .05], [-.66, .02, .045], [-.08, .53, .03]].forEach(([x, z, r]) => k.ball([r, r * .4, r], { c: '#6b4a30', m: 'gloss', p: [x, .095, z] }));
    // 걸레: 손 밑에서 주름지며 솟은 낡은 천
    k.at({ p: [.02, .1, .06], r: [0, 14, 0] }, () => {
      const B = new THREE.Color('#8fc3d6'), D = new THREE.Color('#6b4526'), S1 = new THREE.Color('#f0745c'), S2 = new THREE.Color('#2f6fae'), C = new THREE.Color(), g = (x, w) => Math.exp(-((x / w) ** 4));
      sheet(k, (u, v) => {
        const w = v * 2 - 1, a = Math.atan2(w, u), rag = 1 + .035 * sin(a * 7 + 1) + .02 * sin(a * 13), x = u * .6 * rag, z = w * .5 * rag, r = hypot(x / .6, z / .5), m = min(1, r * 1.4);
        return [x, .02 + .15 * Math.exp(-((r / .6) ** 4)) + (.028 + .05 * g(r - .75, .4)) * (1 + sin(a * 6 + r * 3.5)) * m, z];
      }, 32, 26, .04, { c: '#8fc3d6', tint: (u, v) => C.copy(B).lerp(S1, g(abs(u) - .7, .055)).lerp(S2, g(abs(u) - .85, .045)).lerp(D, .85 * max(g(hypot(u + .42, (v - .86) * 1.7), .25), g(hypot(u - .22, (v - .9) * 1.7), .17), g(hypot(u - .5, (v - .72) * 1.7), .1))) });
    });
    // 분홍 고무장갑: 손바닥으로 꾹 누름
    const G = { c: '#ec4f83', c2: '#ff8fb3', m: 'gloss' };
    k.at({ p: [.08, .27, .06], r: [0, 24, 0] }, () => {
      k.ball([.2, .085, .18], { ...G, p: [0, .02, 0], r: [0, 0, 6] }); [-.135, -.045, .045, .135].forEach((z, i) => k.tube([[-.1, .035, z], [-.24, .03, z * 1.25], [-.36 + abs(i - 1.4) * .035, -.01, z * 1.5]], .052, { ...G, c: '#f2608f', seg: 9, tseg: 8 })); k.tube([[.06, .02, .12], [-.02, .01, .24], [-.1, -.03, .3]], .052, { ...G, c: '#f2608f', seg: 9, tseg: 8 });
      k.tube([[.1, .05, 0], [.26, .18, -.02], [.4, .42, -.05]], .1, { ...G, r2: .13, seg: 14, tseg: 12 }); k.at({ p: [.4, .42, -.05], r: [6, 0, -28] }, () => { k.lathe([[0, .0], [.15, 0], [.185, .03], [.19, .3], [.165, .34], [0, .34]], { c: '#2f8fd6', c2: '#5bb8ee', seg: 24, sharp: true }); k.ring(.155, .042, { c: '#fff1da', p: [0, -.01, 0], r: [90, 0, 0], seg: 22, tseg: 7 }); });
    });
  },
  pen(k) {
    k.at({ r: [0, 0, 0] }, () => {
      k.at({ p: [.02, .05, .04], r: [0, 8, 0] }, () => { k.box(.92, .06, .66, { c: '#ffb52e', c2: '#ffcf5a', p: [0, -.02, 0], b: .02 }); k.box(.86, .05, .6, { c: '#fff6e6', c2: '#ffffff', p: [0, .02, 0], b: .015 }); [-.18, -.06, .06, .18].forEach(z => k.box(.74, .004, .01, { c: '#bcd6f2', p: [0, .046, z], b: 0 })); rope(k, [[-.36, .055, .08], [-.28, .055, -.02], [-.22, .055, .1], [-.14, .055, -.02], [-.08, .055, .1], [0, .055, .0], [.04, .055, .06], [.1, .055, .04]], .014, { c: '#2f6fd0', seg: 6, tseg: 36 }, () => 1); });
      k.at({ p: [.13, .1, .06], r: [-14, 0, -24] }, () => {
        k.lathe([[0, 0], [.012, .0], [.02, .05], [.055, .14], [.06, .16], [0, .16]], { c: '#c9d0da', c2: '#f3f6fa', m: 'gloss', sharp: true, seg: 18 });
        k.lathe([[0, .15], [.075, .15], [.092, .22], [.092, .4], [0, .4]], { c: '#244f9c', c2: '#2f6fd0', sharp: true, seg: 22 }); [.2, .25, .3, .35].forEach(y => k.ring(.09, .01, { c: '#1d4286', p: [0, y, 0], r: [90, 0, 0], seg: 18, tseg: 5 }));
        k.cyl(.095, .095, .62, { c: '#2f78e0', c2: '#62b0ff', m: 'gloss', p: [0, .71, 0], seg: 24 }); k.cyl(.1, .1, .06, { c: '#ffc52e', c2: '#ffe27a', m: 'gloss', p: [0, .78, 0], seg: 24 }); k.lathe([[.095, 1.01], [.09, 1.06], [.05, 1.1], [0, 1.1]], { c: '#2f6fd0', m: 'gloss', seg: 22 }); k.cap(.042, .2, { c: '#ffc52e', c2: '#ffe27a', m: 'gloss', p: [0, 1.14, 0] });
        k.at({ p: [.08, 0, .06], r: [0, 40, 0] }, () => { k.box(.05, .36, .025, { c: '#ffc52e', c2: '#ffe27a', m: 'gloss', p: [0, .86, .05], b: .011 }); k.box(.05, .04, .08, { c: '#ffc52e', m: 'gloss', p: [0, 1.02, .02], b: .01 }); k.ball(.026, { c: '#ffd95a', m: 'gloss', p: [0, .7, .04] }); });
        k.box(.02, .22, .01, { c: '#d6ecff', m: 'gloss', p: [-.05, .6, .085], r: [0, -30, 0], b: .004 });
      });
    });
  },
  ten(k) {
    k.box(1.36, .13, .5, { c: '#f2c88f', c2: '#ffe2b4', p: [0, .065, .16], b: .05 }); k.box(1.36, .3, .44, { c: '#eebf82', c2: '#ffe2b4', p: [0, .15, -.24], b: .05 });
    k.at({ p: [0, .3, -.3], r: [-3, 0, 0] }, () => { balloon(k, [[-.56, .72, 0], [-.4, .84, 0], [-.32, .92, 0], [-.32, .6, 0], [-.32, .12, 0]], .125, '#e2457c', '#ff94b8'); k.at({ p: [.22, .52, 0] }, () => k.ring(.33, .125, { c: '#e2457c', c2: '#ff94b8', m: 'gloss', s: [.88, 1.18, 1], seg: 36, tseg: 14 })); });
    const C = [...RAIN, '#ff8fb3', '#2fb5a6', '#ff6b5e', '#a8d84a']; C.forEach((c, i) => k.ball(.115, { c, m: 'gloss', p: [(i % 5 - 2) * .25, i < 5 ? .39 : .235, i < 5 ? -.1 : .22] }));
  },
  den(k) {
    k.lod = .82;
    const G1 = '#4f9f45', G2 = '#9ddb62';
    k.at({ p: [0, 0, -.1] }, () => {
      k.lathe([[0, 0], [.86, 0], [.84, .2], [.7, .56], [.42, .82], [0, .9]], { c: G1, c2: G2, s: [1, 1, .82], seg: 36 });
      k.ball([.36, .3, .3], { c: G1, c2: '#8fd65f', p: [-.56, .16, .3] }); k.ball([.28, .22, .24], { c: G1, c2: '#8fd65f', p: [.68, .1, .32] });
      k.at({ p: [.04, 0, .5], r: [-14, 0, 0] }, () => {
        k.slab(q => { q.moveTo(-.36, 0); q.lineTo(-.36, .28); q.absarc(0, .28, .36, PI, 0, true); q.lineTo(.36, 0); q.closePath(); }, .2, { c: '#4a2d25', c2: '#5e3b2d', p: [0, 0, .06], b: .02 });
        for (let i = 0; i <= 10; i++) { const a = i / 10 * PI, lo = i === 0 || i === 10; k.ball([.1, .085, .13], { c: i % 2 ? '#b98a5e' : '#a07248', c2: i % 2 ? '#dcb485' : '#c99a6a', p: [cos(a) * .42, .28 + sin(a) * .4, .13], r: [0, 0, a * 180 / PI + 90], seg: 11 }); } k.both(s => [.05, .17].forEach((y, i) => k.ball([.1, .08, .13], { c: i ? '#a07248' : '#b98a5e', c2: '#dcb485', p: [.43 * s, y, .13], seg: 11 })));
      });
      k.at({ p: [.05, .37, .74], s: .8 }, () => { k.ball(HEAD, { c: '#a8683f' }); k.ball([.18, .13, .15], { c: '#f3d7ae', p: [0, -.1, .25] }); ears(k, 'round', { R: HEAD, c: '#a8683f', in: '#f0b9a0' }); face(k, { R: HEAD, mz: .06, scale: 1.05 }); });
      k.both(s => k.ball([.09, .07, .11], { c: '#a8683f', p: [.05 + .2 * s, .07, .98] }));
      k.ball([.42, .035, .2], { c: '#d9a86c', c2: '#eccb92', p: [.05, .012, .92] });
    });
    flower(k, .1, '#ff8fb3', '#ffd23f', { n: 5, p: [-.5, .46, .36], r: [-30, -18, 0] }); flower(k, .085, '#fff6e6', '#ffb52e', { n: 5, p: [.56, .5, .28], r: [-30, 24, 0] }); flower(k, .08, '#ffd23f', '#ff8a3c', { n: 5, p: [-.68, .3, .4], r: [-24, -28, 0] }); grass(k, [-.3, .86, -.1], 1.2); grass(k, [.24, .84, -.04], 1.2); grass(k, [.7, .28, .4], 1.1);
  },
  pet(k) {
    k.lod = .72;
    k.at({ p: [-.26, 0, -.06], r: [0, 14, 0] }, () => noArms(k, true, () => kid(k, { top: '#3d9be9', pants: '#2d4a8a', hair: '#6b4430', hairStyle: 'bob', shoes: '#ff7a5c', eyes: 'happy', mouth: 'open' })));
    k.at({ p: [.32, 0, .16], r: [0, -10, 0], s: .66 }, () => { puppy(k, { pose: 'sit', eyes: 'happy' }); k.ring(.2, .04, { c: '#e8453c', p: [0, .625, .03], r: [84, 0, 0], seg: 20, tseg: 8 }); heart(k, .13, .07, { c: '#ffc52e', p: [0, .53, .235], n: 24, rings: [0, .6, 1] }); });
    // 한 손은 머리 쓰다듬기, 한 손은 등 감싸기
    arm(k, [-.1, .63, .04], [.23, .885, .3], { c: '#3d9be9', hand: 'skin', bend: [.0, .06, .1] }); k.both(s => k.ball([.05, .03, .034], { c: 'skin', p: [.29, .885 + .02 * s, .3 + .04 * s] })); arm(k, [-.44, .6, -.02], [-.3, .3, .2], { c: '#3d9be9', hand: 'skin', bend: [-.06, -.02, .04] });
    k.at({ p: [.3, 1.3, .06], r: [0, -10, 12] }, () => heart(k, .27, .16, { c: '#e2373a', c2: '#ff7a7a' }));
  },
  wet(k) {
    k.lod = .7;
    const B = { c: '#3fa9ea', c2: '#a6e1ff', m: 'gloss' };
    k.ball([.76, .035, .62], { c: '#4fb0ea', c2: '#9be0ff', m: 'gloss', p: [0, .015, 0], seg: 28 });
    k.at({ p: [0, .02, .02], r: [0, -14, 0], s: .92 }, () => puppy(k, { mouth: 'sad', tail: 'short', c: '#a8703f', earC: '#744528', onHead: () => { k.both(s => k.cap(.013, .1, { c: 'ink', p: srf(HEAD, 25 * s, 24, 1.0), r: [-20, 25 * s, 90 - 24 * s] })); [[0, 70], [28, 46], [-30, 52], [62, 22], [-64, 20]].forEach(([a, e], i) => drop(k, .032 + (i % 2) * .008, { p: srf(HEAD, a, e, 1.0) })); [[-10, 84], [12, 80], [34, 70]].forEach(([a, e]) => stripe(k, HEAD, [[a, e], [a * .8, e - 22], [a * .7, e - 40]], .03, '#744528')); k.both(s => drop(k, .04, { p: [.36 * s, -.24, -.0] })); }, onBody: () => [[.27, .02, .05], [.26, -.05, -.2], [.2, .18, -.1]].forEach(p => drop(k, .035, { p })) }));
    k.at({ p: [0, 1.22, -.04] }, () => [[0, .14, 0, .3], [-.34, .08, 0, .22], [.36, .08, 0, .23], [.14, .06, .16, .21], [-.16, .06, .16, .2], [.0, .08, -.2, .2]].forEach(b => k.ball([b[3], b[3] * .8, b[3]], { c: '#7d92b8', c2: '#c3d2ea', p: b })));
    // 구름은 뒤쪽 빗줄기 셋이 받치고, 앞쪽은 떨어지는 빗방울
    [[-.3, -.3], [.02, -.4], [.32, -.3]].forEach(([x, z]) => k.cap(.02, 1.26, { ...B, p: [x, .63, z], seg: 6 }));
    [[-.52, .86, .1], [.5, .96, .1], [-.42, 1.04, .26], [.4, .7, .3], [.56, .5, .02], [-.6, .46, .04], [.5, .24, .32], [-.5, .2, .34], [.2, 1.06, .34], [-.62, .7, -.2], [.62, .78, -.2]].forEach(p => rope(k, [[p[0], p[1] - .07, p[2]], [p[0], p[1], p[2]], [p[0], p[1] + .1, p[2]]], .036, { ...B, seg: 8, tseg: 8 }, t => sqrt(max(0, 1 - (t < .35 ? (.35 - t) / .35 : (t - .35) / .65) ** 1.7))));
    [[.42, .36], [-.44, .36], [-.56, .02]].forEach(([x, z]) => k.ring(.085, .012, { c: '#dff5ff', m: 'gloss', p: [x, .045, z], r: [90, 0, 0], seg: 14, tseg: 5 }));
  },
  vet(k) {
    k.lod = .7; const W = '#f1f6fb', T = '#2fb5a6';
    noArms(k, true, () => kid(k, { top: W, pants: T, hair: '#46303a', hairStyle: 'bun', shoes: '#ff8fb3', eyes: 'happy', onHead: () => { k.ring(.335, .026, { c: T, p: [0, .12, -.02], r: [72, 0, 0], seg: 24, tseg: 6 }); k.at({ p: [.12, .27, .22], r: [-34, 22, 0] }, () => { k.cyl(.085, .085, .03, { c: '#dfe7f0', m: 'gloss', r: [90, 0, 0] }); k.ring(.085, .016, { c: '#aab6c6', m: 'gloss', seg: 18, tseg: 6 }); k.ball([.03, .03, .02], { c: '#5a6880', p: [0, 0, .015] }); }); } }));
    k.lathe([[.235, .2], [.262, .2], [.24, .28], [.215, .44], [.19, .6], [.12, .7]], { c: '#dbe6f0', c2: '#ffffff', s: [1, 1, .84] }); k.slab([[-.09, .72], [.09, .72], [0, .5]], .03, { c: T, p: [0, 0, .135], r: [-10, 0, 0] });
    k.ring(.17, .022, { c: '#3a4a6b', p: [0, .7, .03], r: [80, 0, 0], seg: 20, tseg: 6 });
    k.at({ p: [.02, .22, .27], r: [0, 0, 0], s: .5 }, () => kitty(k, { eyes: 'dot', onHead: () => { k.ball([.12, .075, .05], { c: '#fff6e6', p: srf(HEAD, 30, 52, .97), r: [-48, 26, 20] }); k.ball([.045, .03, .03], { c: '#ff8fb3', p: srf(HEAD, 30, 52, 1.06), r: [-48, 26, 20] }); } }));
    arm(k, [.19, .62, .0], [.13, .36, .42], { c: W, hand: 'skin', bend: [.16, -.08, .0] }); arm(k, [-.19, .62, .0], [-.1, .34, .42], { c: W, hand: 'skin', bend: [-.16, -.08, .0] });
    rope(k, [[-.15, .7, .1], [-.24, .52, .2], [-.27, .4, .22]], .02, { c: '#3a4a6b', seg: 7, tseg: 12 }, () => 1); k.at({ p: [-.275, .36, .235], r: [0, -20, 0] }, () => { k.cyl(.062, .062, .04, { c: '#c2ccd9', c2: '#eef3f9', m: 'gloss', r: [90, 0, 0] }); k.cyl(.042, .042, .05, { c: '#ff6b5e', m: 'gloss', r: [90, 0, 0] }); });
  },
  bed(k) {
    const W = '#a8693c', W2 = '#dba266';
    k.at({ r: [0, -30, 0] }, () => {
      k.slab(q => { q.moveTo(-.54, 0); q.lineTo(-.54, .74); q.quadraticCurveTo(-.5, .86, -.34, .88); q.quadraticCurveTo(0, 1.12, .34, .88); q.quadraticCurveTo(.5, .86, .54, .74); q.lineTo(.54, 0); q.closePath(); }, .11, { c: W, c2: W2, p: [0, 0, -.7], b: .04 }); k.at({ p: [0, .78, -.635] }, () => heart(k, .2, .08, { c: '#ff7a4a', c2: '#ffa57a' }));
      k.slab(q => { q.moveTo(-.54, 0); q.lineTo(-.54, .42); q.quadraticCurveTo(0, .56, .54, .42); q.lineTo(.54, 0); q.closePath(); }, .1, { c: W, c2: W2, p: [0, 0, .72], b: .04 }); k.both(s => { k.box(.09, .18, 1.4, { c: W, c2: W2, p: [.48 * s, .22, 0], b: .03 }); k.ball(.075, { c: '#ffc52e', m: 'gloss', p: [.5 * s, .5, .72] }); });
      k.box(.92, .24, 1.34, { c: '#fff1da', c2: '#ffffff', p: [0, .36, 0], b: .08 });
      k.at({ p: [0, .56, -.42], r: [22, 0, 0] }, () => puff(k, polar(32, a => .2 / ((abs(cos(a) * .52) ** 3.4 + abs(sin(a)) ** 3.4) ** (1 / 3.4))), .22, { c: '#cfe6fb', c2: '#ffffff', r: [-90, 0, 0], n: 44 }));
      k.box(1.04, .26, .92, { c: '#2a8fc4', c2: '#6fd0f5', p: [0, .39, .21], b: .11, seg: 4 }); k.box(1.05, .1, .2, { c: '#fff1da', c2: '#ffffff', p: [0, .49, -.2], b: .05, seg: 3 });
      [[-.3, 0], [0, .12], [.3, 0], [-.3, .36], [0, .44], [.3, .36]].forEach(([x, z], i) => k.at({ p: [x, .52, .06 + z], r: [-90, 0, i * 20] }, () => puffStar(k, .085, .03, { c: '#ffd23f', m: 'gloss', n: 20, rings: [0, .7, 1] })));
      [[.3, .1], [.24, .4], [.34, .52]].forEach(([y, z], i) => i < 2 && k.at({ p: [.52, y + .08, z], r: [0, 90, 0] }, () => puffStar(k, .075, .03, { c: '#ffd23f', m: 'gloss', n: 20, rings: [0, .7, 1] })));
    });
  },
  red(k) {
    paintCan(k, { c: '#c9141c', c2: '#f5382f', m: 'gloss' }, { dark: '#9c1420', shine: '#ffc9bd' });
    // 사과와 딸기
    k.at({ p: [-.42, .09, .42], r: [0, 0, 8], s: .56 }, () => { k.lathe([[0, .08], [.2, .02], [.4, .15], [.49, .45], [.38, .74], [.18, .79], [0, .64]], { c: '#c9201f', c2: '#ff4a3a', m: 'gloss', seg: 20 }); rope(k, [[0, .66, 0], [.01, .82, 0], [.07, .97, 0]], .034, { c: '#8a5a3a', seg: 6, tseg: 4 }, () => 1); k.leaf(.34, .15, .04, { seg: 6, c: '#3f9a48', c2: '#8fd65f', p: [.03, .84, .01], r: [10, 20, -66] }); });
    k.at({ p: [.14, .25, .5], r: [14, 24, 116], s: 1.75 }, () => { k.lathe([[0, -.14], [.045, -.12], [.1, -.03], [.115, .05], [.075, .1], [0, .105]], { c: '#d3202c', c2: '#ff4538', m: 'gloss', seg: 16 }); for (let i = 0; i < 16; i++) { const y = -.08 + (i % 4) * .04, r = [.079, .1, .113, .113][i % 4]; k.ball([.007, .011, .006], { c: '#ffd23f', p: [sin(i * 2.4) * r, y, cos(i * 2.4) * r], r: [0, i * 137.5, 0] }); } k.at({ p: [0, .1, 0] }, () => { k.spin(5, () => k.ball([.026, .01, .06], { c: '#4fae45', seg: 6, p: [0, .008, .045], r: [16, 0, 0] })); k.cap(.012, .06, { c: '#4fae45', p: [0, .03, 0] }); }); });
  },
  fed(k) {
    k.lod = .72;
    k.at({ p: [-.42, 0, 0], r: [0, 38, 0] }, () => noArms(k, true, () => kid(k, { top: '#ffb52e', pants: '#3d86e0', hair: '#46303a', hairStyle: 'short', shoes: '#e8453c' })));
    k.at({ p: [.46, 0, .1], r: [0, -30, 0], s: .84 }, () => kitty(k, { eyes: 'happy', mouth: 'open' }));
    k.at({ p: [.0, .4, .42], r: [0, 0, -10] }, () => { k.lathe([[0, 0], [.13, 0], [.15, .03], [.23, .15], [.225, .165], [.19, .14], [0, .12]], { c: '#2f8fd6', c2: '#7cd0f8', m: 'gloss', sharp: false }); [[0, 0], [.1, .04], [-.1, .03], [.04, -.09], [-.06, -.08], [.05, .1], [-.05, .11], [.13, -.05], [-.13, -.05]].forEach(([x, z], i) => k.ball(.052, { c: i % 2 ? '#a8623a' : '#c98046', p: [x, .15 + (i ? 0 : .035), z] })); k.at({ p: [.02, .24, 0], r: [0, 20, 30] }, () => { k.ball([.085, .045, .03], { c: '#ff8a5c', m: 'gloss' }); k.cone(.05, .07, { c: '#ff8a5c', m: 'gloss', p: [-.1, 0, 0], r: [0, 0, -90], s: [1, 1, .4], seg: 8 }); k.ball(.01, { c: INK, p: [.045, .012, .028] }); }); });
    arm(k, [-.28, .62, -.08], [.12, .47, .28], { c: '#ffb52e', hand: 'skin', bend: [.02, -.06, -.02] }); arm(k, [-.52, .6, .12], [-.17, .46, .48], { c: '#ffb52e', hand: 'skin', bend: [-.06, -.08, .06] });
  },
  dig(k) {
    const D = '#8a573c', D2 = '#b57b50';
    k.lod = .85;
    k.cyl(.92, .97, .1, { c: '#5cae4a', c2: '#8fd65f', p: [0, .04, 0], s: [1, 1, .72], seg: 40 });
    k.at({ p: [-.3, .1, .2] }, () => { k.lathe([[.44, -.02], [.4, .05], [.29, .1], [.2, .05], [.19, .0]], { c: D, c2: D2, s: [1, 1, .8], seg: 28 }); k.cyl(.26, .2, .02, { c: '#4a2d25', p: [0, .025, 0], s: [1, 1, .8] }); });
    k.at({ p: [-.02, .07, .04], r: [0, -58, 0] }, () => k.at({ p: [0, .0, 0], r: [17, 0, 0] }, () => { puppy(k, { eyes: 'happy', onHead: () => { k.ball([.05, .035, .03], { c: D, p: [.12, -.02, .335] }); } }); k.ring(.24, .04, { c: '#3d9be9', p: [0, .545, .14], r: [48, 0, 0], seg: 20, tseg: 8 }); }));
    k.at({ p: [.62, .08, -.16] }, () => { k.lathe([[0, .34], [.12, .3], [.26, .12], [.32, 0], [0, 0]].reverse(), { c: D, c2: D2, seg: 22 }); [[.2, .12, .14, .08], [-.12, .24, .12, .07], [.1, .3, .04, .08], [-.24, .06, .16, .07]].forEach(b => k.ball(b[3], { c: '#7a4a33', c2: '#a86f4a', p: b })); k.at({ p: [.06, .36, .05], r: [0, 20, -26] }, () => { k.cap(.035, .3, { c: '#fff1da', p: [0, .05, 0] }); k.both(s => k.ball(.05, { c: '#fff1da', p: [.04 * s, .2, 0] })); }); });
    k.at({ p: [.5, .3, -.36], r: [-8, -20, -12] }, () => { k.cyl(.026, .026, .6, { c: '#d9a066', p: [0, .5, 0] }); k.box(.2, .05, .05, { c: '#e8453c', m: 'gloss', p: [0, .82, 0], b: .02 }); k.slab([[-.12, .24], [.12, .24], [.12, .06], [0, -.06], [-.12, .06]], .04, { c: '#e8453c', c2: '#ff7a5c', m: 'gloss', b: .015 }); });
    [[-.72, .12, .5, .05], [-.1, .1, .52, .045], [-.52, .11, .6, .035]].forEach(b => k.ball(b[3], { c: D, c2: D2, p: b })); grass(k, [.5, .07, .36], 1.2); grass(k, [.2, .07, .5], 1);
  },
  wig(k) {
    k.lod = .9; const S = '#ffd9b8';
    k.lathe([[0, 0], [.27, 0], [.28, .04], [.17, .08], [0, .1]], { c: '#a8693c', c2: '#dba266', m: 'gloss' }); k.lathe([[.0, .06], [.15, .06], [.1, .16], [.095, .3], [0, .34]], { c: '#f0bd96', c2: S });
    k.at({ p: [0, .62, .02] }, () => {
      const R = [.31, .36, .31]; k.ball(R, { c: S, c2: '#ffe9d2' }); face(k, { R, eyes: 'sleep', nose: '#f0a98a', mouth: 'smile', el: -4, gap: 24, scale: 1.15 });
      // 무지개 뽀글머리: 높이마다 다른 색, 얼굴 앞만 비움
      const N = 92; for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 1.62, a = i * 2.39996, r = sqrt(max(0, 1 - y * y)), x = sin(a) * r, z = cos(a) * r; if (z > .34 && y < .4) continue; const b = min(5, Math.floor((1 - y) / 1.62 * 6)); k.ball(.105 + (i % 3) * .012, { c: RAIN[b], c2: ['#ff7a66', '#ffc06a', '#ffe98a', '#9be27a', '#7cc8ff', '#c39bf2'][b], p: [x * (.43 + .05 * r), .12 + y * .43, z * .42 - .06], seg: 9 }); }
    });
  },
  fig(k) {
    const P = '#5e2f7a', P2 = '#9a5fb8', O = [[0, 0], [.2, .03], [.35, .16], [.4, .34], [.33, .54], [.18, .72], [.085, .86], [.06, .98], [-.06, .98], [-.085, .86], [-.18, .72], [-.33, .54], [-.4, .34], [-.35, .16], [-.2, .03]], sc = (f, y0 = .4) => O.map(([x, y]) => [x * f, y0 + (y - y0) * f]);
    k.at({ p: [.24, .0, -.24], r: [0, 20, -10] }, () => { k.lathe([[0, .0], [.14, .01], [.33, .13], [.4, .33], [.33, .54], [.18, .72], [.09, .84], [.075, .94], [0, .97]], { c: P, c2: P2, m: 'gloss', seg: 32 }); for (let i = 0; i < 10; i++) k.at({ r: [0, i * 36, 0] }, () => rope(k, [[.0, .05, .22], [0, .32, .4], [0, .56, .322], [0, .82, .1]], .012, { c: '#b48ad0', seg: 5, tseg: 12 })); k.cyl(.035, .05, .16, { c: '#6ea84a', c2: '#9bcf6a', p: [.01, 1.0, 0], r: [0, 0, -10] }); });
    k.at({ p: [-.2, 0, .16], r: [-10, -2, 7] }, () => {
      puff(k, O, .62, { c: P, c2: P2, m: 'gloss', front: .12, at: [0, .38], pow: 2.6, n: 56 }); puff(k, sc(.94, .4), .1, { c: '#e9f2c4', c2: '#fbf6dc', at: [0, .38], p: [0, 0, .022], pow: 6, n: 56, rings: [0, .7, .9, 1] });
      puff(k, sc(.76, .33), .1, { c: '#d9364f', c2: '#ff7a72', m: 'gloss', at: [0, .36], p: [0, 0, .044], pow: 4, n: 50 }); puff(k, sc(.36, .3), .06, { c: '#8f1f3d', c2: '#b52c48', m: 'gloss', at: [0, .34], p: [0, 0, .075], n: 32, rings: [0, .6, 1] });
      for (let i = 0; i < 40; i++) { const a = i * 2.39996, r = .1 + .12 * sqrt((i % 20) / 20); const x = cos(a) * r, y = .33 + sin(a) * r * 1.12; k.ball([.012, .019, .01], { c: '#ffe08a', p: [x, y, .098 - r * r * .3], r: [0, 0, a * 57.3 - 90] }); }
      k.cyl(.035, .055, .14, { c: '#6ea84a', c2: '#9bcf6a', p: [0, 1.02, -.02] });
    });
    k.at({ p: [.3, .02, .3], r: [-64, 30, -40] }, () => k.leaf(.34, .16, .03, { c: '#3f9a48', c2: '#7fd05c' }));
  },
  pin(k) {
    k.at({ p: [0, .0, 0], r: [0, 10, 0] }, () => { k.box(.9, .12, .74, { c: '#c98f55', c2: '#e3b27a', p: [0, .06, 0], b: .04 }); k.at({ p: [0, .13, 0], r: [0, -10, 0] }, () => { sheet(k, (u, v) => [u * .3, .006 + .1 * max(0, .4 - v) ** 1.6 * (1 + u), (.5 - v) * .56], 6, 8, .02, { c: '#ffd84a', c2: '#ffec8a' }); }); [[-.38, .27], [.36, -.3], [-.32, -.28], [.4, .2]].forEach(([x, z]) => k.ball([.025, .008, .025], { c: '#a8693c', p: [x, .12, z] })); });
    k.at({ p: [.0, .13, 0], r: [10, 0, -20] }, () => {
      k.cyl(.02, .02, .36, { c: '#c2ccd9', c2: '#eef3f9', m: 'gloss', p: [0, .15, 0] });
      k.lathe([[0, .28], [.2, .28], [.245, .31], [.24, .36], [.16, .4], [.115, .48], [.11, .64], [.13, .76], [.2, .82], [.27, .85], [.285, .9], [.26, .95], [.14, .975], [0, .98]], { c: '#d9282c', c2: '#ff6a58', m: 'gloss', seg: 36 }); k.ball([.03, .09, .012], { c: '#ffc9bf', m: 'gloss', p: [-.05, .57, .105], r: [0, -24, 0] });
    });
  },
  fin(k) {
    const S = '#5f7896', S2 = '#8fa9c4';
    const g = new THREE.LatheGeometry([[0, 0], [.72, 0], [.84, .06], [.86, .16], [.8, .235], [.6, .25], [.4, .25], [.2, .25], [0, .25]].map(p => new THREE.Vector2(...p)), 44), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > .1) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) + .035 * sin(x * 7 + z * 3) + .02 * sin(z * 9)); } g.computeVertexNormals(); k.geo(g, { c: '#1f6fc4', c2: '#5cc0f5', m: 'gloss', s: [1, 1, .8] });
    k.at({ p: [-.08, .24, .04], r: [0, 8, 0] }, () => {
      puff(k, [[-.46, -.08], [-.36, .16], [-.2, .46], [.02, .74], [.24, .9], [.36, .9], [.33, .76], [.26, .56], [.27, .34], [.34, .14], [.42, -.08], [0, -.1]], .24, { c: S, c2: S2, m: 'gloss', at: [.02, .3], n: 60, pow: 2 }); k.both(z => [0, 1, 2].forEach(i => k.ball([.012, .07, .01], { c: '#4b617c', p: [-.14 + i * .07, .14, .108 * z], r: [0, 0, -20] })));
      for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; k.ball([.09 + (i % 3) * .012, .055, .075], { c: '#d3eefc', c2: '#ffffff', p: [-.02 + cos(a) * .46, .03, sin(a) * .16], seg: 10 }); }
    });
    k.at({ p: [.56, .22, -.12], r: [0, 14, 0], s: .42 }, () => { puff(k, [[-.3, -.1], [-.2, .2], [.0, .5], [.3, .78], [.4, .74], [.3, .4], [.26, .1], [.3, -.1]], .2, { c: S, c2: S2, m: 'gloss', at: [.03, .25], n: 40, pow: 2, rings: [0, .6, .9, 1] }); [0, 1, 2, 3].forEach(i => k.ball([.12, .08, .1], { c: '#ffffff', p: [-.28 + i * .19, .03, .1], seg: 9 })); });
    [[-.5, .3, 20], [.38, .42, -20], [.1, -.5, 0], [-.52, -.24, -30]].forEach(([x, z, r]) => rope(k, [[-.13, 0, .03], [-.05, .02, -.01], [.05, .02, .01], [.13, 0, -.02]], .022, { c: '#d9f3ff', m: 'gloss', seg: 6, p: [x, .265, z * .85], r: [0, r, 0] }));
  },
  bin(k) {
    const G = '#2f9e57', G2 = '#6fd07a';
    k.at({ r: [0, -8, 0] }, () => {
      k.lathe([[0, .04], [.28, .04], [.31, .08], [.38, .8], [.41, .81], [.41, .87], [.36, .87], [.345, .8], [0, .7]], { c: G, c2: G2, m: 'gloss', sharp: true, seg: 36 }); k.lathe([[0, 0], [.3, 0], [.31, .05], [.3, .09]], { c: '#46414f', sharp: true, seg: 30 });
      for (let i = 0; i < 14; i++) { const a = i / 14 * 360 + 12.86; if (Math.cos(a * PI / 180) > .72) continue; k.at({ r: [0, a, 0] }, () => k.at({ p: [0, .44, .338], r: [5.5, 0, 0] }, () => k.box(.05, .56, .025, { c: '#268a4a', c2: '#57bd68', m: 'gloss', b: .01 }))); }
      k.at({ p: [0, .43, .352], r: [5.5, 0, 0] }, () => k.fan(3, () => { k.ring(.12, .022, { c: '#fff6e6', arc: 74, seg: 10, tseg: 6, r: [0, 0, 20] }); k.at({ r: [0, 0, 98] }, () => k.cone(.05, .08, { c: '#fff6e6', p: [.12, .02, 0], s: [1, 1, .6], seg: 8 })); }));
      k.at({ p: [0, .87, -.36], r: [-52, 0, 0] }, () => { k.lathe([[.4, 0], [.42, .03], [.4, .07], [.28, .14], [0, .17]], { c: G, c2: '#7fdc86', m: 'gloss', p: [0, 0, .4], sharp: true, seg: 34 }); k.cyl(.39, .39, .015, { c: '#23703f', p: [0, .01, .4], seg: 30 }); k.cap(.03, .16, { c: '#46414f', p: [0, .19, .4], r: [0, 0, 90] }); }); k.box(.22, .08, .07, { c: '#46414f', p: [0, .86, -.41], b: .025 });
      k.box(.16, .04, .16, { c: '#46414f', p: [0, .045, .36], b: .018 });
      const g = new THREE.IcosahedronGeometry(.15, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 + .14 * sin(p.getX(i) * 40 + p.getY(i) * 31) * cos(p.getZ(i) * 37); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); k.geo(g, { c: '#e6ecf4', c2: '#ffffff', p: [-.16, .91, .06] });
      k.at({ p: [.13, .95, .12] }, () => { k.ball([.05, .06, .05], { c: '#8a5a3a', p: [0, .11, 0] }); [0, 95, 190, 280].forEach(a => k.at({ r: [0, a + 20, 0] }, () => sheet(k, (u, v) => [u * .06 * sin(PI * (.2 + .78 * v)), .1 - .34 * v * v + .05 * v, .02 + .28 * sin(v * 1.7)], 4, 7, .03, { c: '#f5b81f', c2: '#ffe25a' }))); });
      k.box(.2, .26, .16, { c: '#ff8a5c', c2: '#ffb07a', p: [-.02, .86, -.16], r: [10, 24, -12], b: .02 });
    });
  },
};
export default Object.fromEntries(Object.entries(M).map(([id, f]) => [id, (k) => lite(k, f)]));
