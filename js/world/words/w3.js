/* 단어 모델 3 (win ~ bread, 66개) */
import { animal, kid, face, ears } from '../critters.js';
import { THREE, PAL } from '../kit.js';

/* ---------- 작은 도우미 ---------- */
const { sin, cos, PI, abs, sign, min, max } = Math, D = PI / 180;
const col = c => new THREE.Color(PAL[c] || c);
const ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** geometry 추가 + o.tint(x,y,z)→0..1 만큼 o.tc 색으로 섞기 (물감 번짐) */
function put(k, g, o) {
  if (g.index) g = g.toNonIndexed();
  const src = g.attributes.position.array.slice(); k.geo(g, o);
  if (o.tint) {
    const a = k.parts[k.parts.length - 1].g.attributes.color.array, t = col(o.tc);
    for (let i = 0; i < a.length; i += 3) { const w = o.tint(src[i], src[i + 1], src[i + 2]); a[i] += (t.r - a[i]) * w; a[i + 1] += (t.g - a[i + 1]) * w; a[i + 2] += (t.b - a[i + 2]) * w; }
  }
}
/** 고리들을 이어 붙인 매끈한 덩어리: rows = [점] 또는 [점 여러 개] */
function skin(k, rows, o) {
  const v = [], ix = [], at = [];
  rows.forEach(r => { at.push(v.length / 3); r.forEach(p => v.push(p[0], p[1], p[2])); });
  for (let i = 0; i < rows.length - 1; i++) {
    const A = rows[i], B = rows[i + 1], a = at[i], b = at[i + 1], n = max(A.length, B.length);
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n;
      if (A.length === 1) ix.push(a, b + j2, b + j); else if (B.length === 1) ix.push(a + j, a + j2, b);
      else ix.push(a + j, a + j2, b + j, a + j2, b + j2, b + j);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
  put(k, g, o);
}
/** 굵기가 변하는 몸통: pts = [[x,y,z, 옆반지름, 위반지름]...]. o.n 단면 각짐(2=원, 4=둥근네모), o.end 끝 볼록함, o.up */
function loft(k, pts, o = {}) {
  const C = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), n = pts.length - 1;
  const RR = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[3], p[4] === undefined ? p[3] : p[4])));
  const lo = k.lod ? min(1, .4 + k.lod / 40) : 1, ts = Math.round((o.tseg || n * 5) * lo), rs = max(6, Math.round((o.seg || 16) * lo)), up = new THREE.Vector3(...(o.up || [0, 1, 0])), e = 2 / (o.n || 2), rows = [];
  const pw = x => sign(x) * Math.pow(abs(x), e);
  const ringAt = (t, grow, push) => {
    const c = C.getPoint(t), T = C.getTangent(t), N = up.clone().addScaledVector(T, -up.dot(T)).normalize(), B = new THREE.Vector3().crossVectors(N, T), r = RR.getPoint(t);
    c.addScaledVector(T, push * min(abs(r.x), abs(r.y))); const rx = max(.001, r.x) * grow, ry = max(.001, r.y) * grow, out = [];
    for (let j = 0; j < rs; j++) { const a = j / rs * PI * 2, u = pw(cos(a)) * rx, w = pw(sin(a)) * ry; out.push([c.x + B.x * u + N.x * w, c.y + B.y * u + N.y * w, c.z + B.z * u + N.z * w]); }
    return grow ? out : [[c.x, c.y, c.z]];
  };
  const E = o.end === undefined ? .8 : o.end;
  rows.push(ringAt(0, 0, -E), ringAt(0, .55, -E * .84), ringAt(0, .86, -E * .5));
  for (let i = 0; i <= ts; i++) rows.push(ringAt(i / ts, 1, 0));
  rows.push(ringAt(1, .86, E * .5), ringAt(1, .55, E * .84), ringAt(1, 0, E));
  skin(k, rows, o);
}
/** 찌그러뜨린 공: def(방향벡터) → [x,y,z] */
function blob(k, def, o = {}) {
  const q = o.seg || 24, m = Math.round(q * .7), rows = [];
  for (let i = 0; i <= m; i++) { const a = i / m * PI, r = []; for (let j = 0; j < (i % m ? q : 1); j++) { const b = -j / q * PI * 2; r.push(def([sin(a) * sin(b), cos(a), sin(a) * cos(b)])); } rows.push(r); }
  skin(k, rows, o);
}
/** 기본 분할 수를 낮춰서 그리기 (작은 캐릭터용) */
function lite(k, q, fn) {
  const P = Object.getPrototypeOf(k), keep = { ball: k.ball, cap: k.cap, ring: k.ring, lathe: k.lathe, tube: k.tube, box: k.box, lod: k.lod }, nested = !!k.lod;
  k.lod = q;
  k.box = (w, h, d, o = {}) => P.box.call(k, w, h, d, max(w, h, d) < .4 ? { ...o, seg: 1 } : o);
  k.tube = (p, r, o = {}) => P.tube.call(k, p, r, { ...o, seg: min(o.seg || 10, r > .06 ? 10 : r > .025 ? 8 : 6), tseg: Math.round(min(o.tseg || 99, max(6, p.length * 5)) * min(1, .55 + q / 50)) });
  k.ball = (r, o = {}) => { const R = Array.isArray(r) ? max(...r) : r; return P.ball.call(k, r, { ...o, seg: min(o.seg || 20, R > .3 ? q + 8 : R > .13 ? q : R > .045 ? 9 : 7) }); };
  k.cap = (r, h, o = {}) => k.lathe([[0, -h / 2], [r * .7, -h / 2 + r * .3], [r, -h / 2 + r], [r, h / 2 - r], [r * .7, h / 2 - r * .3], [0, h / 2]], { ...o, sharp: true, seg: min(o.seg || 14, r > .07 ? 12 : 8) });
  k.ring = (R, r, o = {}) => P.ring.call(k, R, r, { ...o, seg: min(o.seg || 28, q + 6), tseg: min(o.tseg || 10, 6) });
  k.lathe = (p, o = {}) => { if (!o.sharp && p.length > 2) { p = new THREE.SplineCurve(p.map(v => new THREE.Vector2(v[0], v[1]))).getPoints(min(26, (p.length - 1) * 3)).map(v => [max(0, v.x), v.y]); o = { ...o, sharp: true }; } P.lathe.call(k, p, { ...o, seg: min(o.seg || 28, q + 8) }); return k; };
  fn(); for (const n in keep) if (nested) k[n] = keep[n]; else delete k[n];
}
/** 머리(.36,.34,.34) 표면 위 점 */
const onHead = (az, el, out = 1) => [.36 * sin(az * D) * cos(el * D) * out, .34 * sin(el * D) * out, .34 * cos(az * D) * cos(el * D) * out];

const FUR = '#f7a352', STRIPE = '#dd7a2a', SCARF = '#58b8ee';
/** 모모네 아기 고양이 (줄무늬 + 하늘색 목도리) */
function kitty(k, o = {}) {
  const c = o.stripe || STRIPE;
  animal(k, {
    c: FUR, belly: 'cream', earIn: '#ffb9a8', nose: '#e8697a', tail: 'long', ...o, onHead: k => {
      [-1, 0, 1].forEach(i => k.ball([.02, .075 - .016 * abs(i), .014], { c, p: onHead(i * 22, 56 - 4 * abs(i), .995), r: [-56, i * 14, -i * 8], seg: 8 }));
      k.both(s => k.ball([.05, .016, .012], { c, p: onHead(s * 72, -4, .99), r: [0, s * 72, s * 8], seg: 8 }));
      if (o.scarf !== null) k.at(o.scarfAt || (o.pose === 'sit' ? { p: [0, -.29, -.05] } : { p: [0, -.25, -.12], r: [24, 0, 0] }), () => {
        k.ring(.185, .062, { c: o.scarf || SCARF, r: [90, 0, 0], seg: 20, tseg: 8 });
        k.ball([.06, .05, .045], { c: '#3f9fdc', p: [.1, -.01, .2], seg: 10 }); k.box(.085, .17, .04, { c: o.scarf || SCARF, p: [.12, -.11, .215], r: [-10, 0, 10], b: .016 });
      });
      if (o.onHead) o.onHead(k);
    },
  });
}
/** 팔꿈치·무릎이 굽는 아이: kid 와 같은 얼굴·옷 + o.legs [[엉덩이, 무릎] 오른쪽, 왼쪽], o.arms [[앞뒤, 벌림, 팔꿈치] ...], o.headR 고개.
 *  각도: 엉덩이·어깨는 + 뒤 / - 앞, 무릎은 + 로 굽고 팔꿈치는 - 로 굽음. 빈 값(null)이면 그 팔다리를 그리지 않음 */
export function doll(k, o = {}) {
  const at = Object.getPrototypeOf(k).at, sk = o.skin || 'skin', own = Object.prototype.hasOwnProperty.call(k, 'at') ? k.at : null;
  k.at = (q, fn) => {
    const p = q.p || [9, 9, 9], s = p[0] > 0 ? 1 : -1, i = s > 0 ? 0 : 1;
    if (o.legs && abs(abs(p[0]) - .095) < 1e-6 && p[1] === .32) {
      const j = o.legs[i]; if (!j) return k; const pc = o.skirt ? sk : o.pants || 'navy';
      return at.call(k, { p, r: [j[0], 0, 0] }, () => { k.cap(.08, .26, { c: pc, p: [0, -.08, 0] }); at.call(k, { p: [0, -.16, 0], r: [j[1], 0, 0] }, () => { k.cap(.072, .25, { c: o.sock || pc, p: [0, -.08, 0] }); k.ball([.085, .064, .13], { c: o.shoes || 'red', p: [0, -.19, .04] }); k.ball([.088, .026, .132], { c: 'white', p: [0, -.232, .04] }); }); });
    }
    if (o.arms && abs(abs(p[0]) - .18) < 1e-6 && p[1] === .64) {
      const j = o.arms[i]; if (!j) return k; const c = o.top || 'coral';
      return at.call(k, { p, r: [j[0], 0, j[1] * s] }, () => { k.cap(.066, .22, { c, p: [0, -.07, 0] }); at.call(k, { p: [0, -.15, 0], r: [j[2], 0, (j[3] || 0) * s] }, () => { k.cap(.06, .22, { c: o.sleeve || c, p: [0, -.06, 0] }); k.ball(.07, { c: sk, p: [0, -.18, 0] }); if (o.hold) at.call(k, { p: [0, -.2, 0] }, () => o.hold(k, s)); }); });
    }
    return at.call(k, o.headR && p[0] === 0 && p[1] === 1 ? { ...q, r: o.headR } : q, fn);
  };
  kid(k, { ...o, pose: 'stand' }); if (own) k.at = own; else delete k.at;
}
/** 고양이 머리만 (눈이 주인공인 그림용). fn(k) 로 눈을 직접 그림 */
function catHead(k, eyes, o = {}) {
  const R = [.36, .34, .34], none = eyes === 'none'; k.ball(R, { c: FUR, seg: 28 }); k.ball([.18, .125, .172], { c: 'cream', p: [0, -.12, .27] }); ears(k, 'point', { R, c: FUR, in: '#ffb9a8' });
  const f = () => face(k, { R, eyes, nose: '#e8697a', mz: .118, el: 6, gap: 25, ...o });
  if (none) { const ball = k.ball, own = Object.prototype.hasOwnProperty.call(k, 'ball'); k.ball = (r, q) => q.c === 'black' || q.m === 'glow' ? k : ball.call(k, r, q); f(); if (own) k.ball = ball; else delete k.ball; } else f();
  [-1, 0, 1].forEach(i => k.ball([.022, .075 - .016 * abs(i), .014], { c: STRIPE, p: onHead(i * 22, 58 - 4 * abs(i), .995), r: [-56, i * 14, -i * 8], seg: 8 }));
}
/** 숫자: 굵은 둥근 관 (높이 h) */
const DIGIT = { 1: [[-.2, .28], [.04, .48], [.04, -.5]], 2: [[-.27, .25], [-.18, .44], [.05, .5], [.27, .36], [.24, .1], [-.02, -.2], [-.28, -.48], [0, -.48], [.3, -.48]], 3: [[-.26, .36], [-.06, .5], [.2, .42], [.24, .2], [-.02, .04], [.26, -.12], [.24, -.38], [0, -.5], [-.28, -.36]] };
const digit = (k, n, h, o) => k.at(o, () => k.tube(DIGIT[n].map(p => [p[0] * h, p[1] * h, 0]), h * .12, { c: o.c || 'white', m: 'gloss', seg: 8, tseg: n === 1 ? 6 : 20, ...(n === 1 ? {} : {}) }));
/** 굵은 화살표 판 (+Y 방향, 원점 = 꼬리) */
const arrowUp = (k, len, w, d, o) => k.slab([[-w * .24, 0], [w * .24, 0], [w * .24, len - w * .56], [w * .5, len - w * .56], [0, len], [-w * .5, len - w * .56], [-w * .24, len - w * .56]], d, { m: 'gloss', b: .022, ...o });
/** 김: 꼬불꼬불 올라가는 띠 */
const steam = (k, x, y, z, h = .5, w = .07, r = .042, c = '#a9c8e8') => loft(k, [0, 1, 2, 3, 4].map(i => [x + sin(i * PI / 2 + .3) * w, y + h * i / 4, z, r * [.5, 1.1, 1, .8, .3][i]]), { c, c2: '#eef5fc', seg: 8, tseg: 14, up: [0, 0, 1] });
/** 풀밭 받침 */
const grass = (k, r = .7, h = .1, o = {}) => k.lathe([[0, 0], [r * .96, 0], [r, h * .4], [r * .96, h * .85], [r * .8, h], [0, h]], { c: '#5fae4c', c2: '#8fd45f', seg: 32, sharp: true, ...o });
const tuft = (k, x, y, z, s = 1) => [-1, 0, 1].forEach(i => k.cone(.022 * s, .13 * s, { c: '#4e9c44', c2: '#a5e06c', p: [x + i * .025 * s, y + .05 * s, z], r: [0, 0, -i * 22], seg: 6 }));
const flower = (k, x, y, z, c = 'pink', s = 1) => k.at({ p: [x, y, z], s }, () => { k.cyl(.008, .008, .1, { c: 'green', p: [0, .05, 0], seg: 6 }); k.at({ p: [0, .11, 0], r: [35, 0, 0] }, () => { k.fan(5, () => k.ball([.026, .032, .012], { c, p: [0, .035, 0], seg: 8 })); k.ball(.02, { c: 'yellow', p: [0, 0, .008], seg: 8 }); }); });

/** 불꽃 모양 판 */
const flameS = (k, w, h, d, c, c2, m = 'gloss') => k.slab(s => { s.moveTo(0, -h / 2); s.bezierCurveTo(w * .75, -h / 2, w * .7, h * .02, w * .32, h * .2); s.quadraticCurveTo(w * .3, h * .04, w * .16, h * .02); s.bezierCurveTo(w * .2, h * .3, w * .02, h * .42, -w * .1, h * .55); s.bezierCurveTo(-w * .08, h * .22, -w * .62, h * .12, -w * .56, -h * .16); s.bezierCurveTo(-w * .54, -h * .4, -w * .3, -h / 2, 0, -h / 2); }, d, { c, c2, m, b: .015 });

/** 노란 오리 (아기 오리·장난감 오리) */
function duck(k, o) {
  k.at(o, () => lite(k, 12, () => {
    const Y = { c: '#ffb31a', c2: '#ffe04a' };
    k.ball([.36, .28, .44], { ...Y, p: [0, .28, -.04] }); k.cone(.14, .28, { ...Y, p: [0, .42, -.46], r: [-52, 0, 0], seg: 10 });
    k.both(s => k.ball([.09, .16, .25], { c: '#ff9f10', c2: '#ffcf30', p: [.34 * s, .32, -.08], r: [14, 0, 10 * s] }));
    k.at({ p: [0, .74, .16] }, () => { k.ball([.31, .3, .3], Y); face(k, { R: [.31, .3, .3], nose: null, mouth: 'none', scale: 1.35, gap: 30, el: 10 }); k.ball([.13, .045, .13], { c: '#ff7a14', c2: '#ff9a3c', m: 'gloss', p: [0, -.05, .33] }); k.ball([.1, .035, .1], { c: '#e8620c', m: 'gloss', p: [0, -.09, .31] }); k.cone(.04, .14, { ...Y, p: [0, .33, -.02], r: [-24, 0, 0], seg: 8 }); });
  }));
}
/** 발 달린 욕조 */
function tubShape(k, c, c2) {
  k.lathe([[0, .14], [.3, .14], [.46, .22], [.55, .46], [.58, .66], [.6, .7], [.57, .72], [.53, .68], [.5, .5], [0, .48]], { c, c2, m: 'gloss', s: [1.5, 1, 1], seg: 36 });
  k.ring(.58, .045, { c: 'white', m: 'gloss', p: [0, .71, 0], r: [90, 0, 0], s: [1.5, 1, 1], seg: 36, tseg: 8 });
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([x, z]) => { k.tube([[.5 * x, .26, .28 * z], [.6 * x, .16, .34 * z], [.56 * x, .06, .36 * z]], .05, { c: '#ffc21a', m: 'gloss', seg: 8, tseg: 8 }); k.ball([.075, .05, .08], { c: '#ffc21a', m: 'gloss', p: [.57 * x, .045, .38 * z], seg: 10 }); });
}
/** 거품 더미 */
function foam(k, y0) {
  [[-.5, .1, .2], [-.24, .2, .2], [.02, .24, .2], [.3, .2, .19], [.54, .08, .19], [-.36, -.14, .22], [-.08, -.06, .24], [.2, -.14, .22], [.46, -.16, .19], [-.58, -.08, .15], [-.16, .02, .26]].forEach(([x, z, r], i) => k.ball(r, { c: i % 3 ? '#a9def8' : '#c9d8fb', c2: 'white', m: 'gloss', p: [x, y0 + .12 + (i % 4) * .035, z], seg: 13 }));
  [[-.42, .5, .24, .07], [.62, .4, .2, .06], [-.02, .46, .3, .06]].forEach(([x, y, z, r]) => k.ball(r, { c: '#8fd0f5', c2: 'white', m: 'gloss', p: [x, y0 + y - .1, z - .06], seg: 10 }));
}
/** 부채꼴 조개껍데기 한 장 (경첩이 원점, 위로 펼쳐지고 +Z 로 볼록) */
function scallop(k, H, dz, o = {}) {
  const N = o.ribs || 11, M = o.M || 66, A = 78 * D, I = o.I || 14, rows = [], z = (r, a) => dz * Math.sqrt(max(0, Math.sin(PI * Math.pow(r, .72)))) * (1 - .55 * (a / A) ** 2) + .022 * H * cos(N * PI * a / A) * ss(.05, .5, r) * (r < 1 ? 1 : 0);
  for (let i = 0; i <= I; i++) {
    const r = i / I, v = []; if (!i) { rows.push([[0, 0, 0]]); continue; }
    for (let j = 0; j < M; j++) { const a = -A + 2 * A * j / (M - 1), R = r * H * (1 + (o.wave || .035) * cos(N * PI * a / A) * r) * (1 - .12 * (a / A) ** 2); v.push([sin(a) * R * .74, cos(a) * R + .0, max(.0, z(r, a))]); }
    for (let j = M - 1; j >= 0; j -= o.hollow ? 2 : 3) { const a = -A + 2 * A * j / (M - 1), R = r * H * (o.hollow ? .97 * (1 + (o.wave || 0) * cos(N * PI * a / A) * r) : .985) * (1 - .12 * (a / A) ** 2); v.push([sin(a) * R * .74, cos(a) * R, o.hollow ? max(0, z(r, a) - .05) : -.01]); }
    rows.push(v);
  }
  skin(k, o.flip ? rows : rows, { m: 'gloss', ...o, tint: o.bands ? (x, y) => { const q = Math.hypot(x / .74, y) / H; return .75 * ss(.62, .68, q) * (1 - ss(.74, .8, q)) + .6 * ss(.34, .39, q) * (1 - ss(.45, .5, q)); } : null });
}

const WORDS3 = {
  /* ---------- 1 ---------- */
  win(k) {
    // 1·2·3 시상대
    k.box(.66, .46, .6, { c: '#1f74d8', c2: '#55b0f8', m: 'gloss', p: [0, .23, 0], b: .04 }); k.box(.52, .3, .54, { c: '#1f74d8', c2: '#4aa4f2', m: 'gloss', p: [-.56, .15, 0], b: .04 }); k.box(.52, .2, .54, { c: '#1f74d8', c2: '#3f9aec', m: 'gloss', p: [.56, .1, 0], b: .04 });
    k.box(.68, .05, .62, { c: '#fff6e2', p: [0, .455, 0], b: .02 }); digit(k, 1, .3, { p: [0, .22, .31], c: '#ffd23f' }); digit(k, 2, .18, { p: [-.57, .155, .28] }); digit(k, 3, .12, { p: [.57, .1, .28] });
    // 만세! 1등 아이
    k.at({ p: [0, .47, .02], s: 1.02 }, () => {
      lite(k, 13, () => doll(k, { top: '#f0392f', pants: '#2d4a8a', shoes: '#ffc21a', hair: '#5a3524', eyes: 'happy', mouth: 'open', arms: [null, null] }));
      k.both(s => { k.tube([[.17 * s, .62, .02], [.4 * s, .76, .06], [.47 * s, 1.06, .08], [.33 * s, 1.36, .08], [.13 * s, 1.5, .08]], .068, { c: '#f0392f', c2: '#ff6a5a', seg: 9, tseg: 16 }); k.ball([.085, .08, .085], { c: 'skin', p: [.115 * s, 1.52, .09], seg: 12 }); k.tube([[.1 * s, .72, .1], [.07 * s, .6, .165], [0, .5, .185]], .02, { c: '#2f8fe8', seg: 6, tseg: 8 }); });
      k.cyl(.075, .075, .03, { c: '#ffc21a', m: 'gloss', p: [0, .46, .19], r: [90, 0, 0], seg: 18 });
      // 트로피
      const g = { c: '#ff9a00', c2: '#ffd22e', m: 'gloss' };
      k.at({ p: [0, 1.42, .08], s: .8 }, () => {
        k.cyl(.17, .2, .1, { c: '#7c3f26', c2: '#a5603a', p: [0, .05, 0], seg: 20 });
        k.lathe([[0, .1], [.13, .1], [.06, .17], [.055, .24], [.17, .32], [.29, .5], [.33, .74], [.29, .75], [.2, .6], [0, .5]], { ...g, seg: 26 }); k.ring(.31, .026, { ...g, p: [0, .745, 0], r: [90, 0, 0], seg: 24, tseg: 6 });
        k.both(s => k.tube([[.29 * s, .7, 0], [.45 * s, .72, 0], [.46 * s, .52, 0], [.24 * s, .42, 0]], .036, { ...g, tseg: 16, seg: 8 })); k.star(.14, .06, { c: '#fff7d6', m: 'gloss', b: .014, p: [0, .56, .29], r: [-14, 0, 0] });
      });
    });
    const cf = ['#35b956', '#ff5f9a', '#2fa8ea', '#8e63d6', '#ffc21a'];
    for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, y = .7 + (i * .37 % 1) * 1.65; k.at({ p: [s * (.6 + (i * .618 % 1) * .26), y, -.12 + (i % 3) * .14], r: [i * 40, i * 25, i * 70] }, () => k.box(.11, .065, .02, { c: cf[i % 5], m: 'gloss', b: 0 })); }
  },
  sit(k) {
    const w = { c: '#3f8fe0', c2: '#69b3f5' };
    k.box(.86, .1, .86, { ...w, p: [0, .46, 0], b: .045 }); k.ball([.37, .06, .37], { c: '#ff7a6b', p: [0, .52, .02] });
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([x, z]) => k.cyl(.05, .042, .44, { c: '#2f74c4', p: [x * .34, .21, z * .34], seg: 12 }));
    k.both(s => k.cap(.05, .98, { ...w, p: [.36 * s, .96, -.41] })); k.box(.8, .2, .07, { ...w, p: [0, 1.32, -.41], b: .03 }); k.box(.72, .09, .05, { ...w, p: [0, .8, -.41], b: .02 });
    k.both(s => k.box(.66, .05, .05, { c: '#2f74c4', p: [0, .2, .34 * s], b: .02 }));
    k.at({ p: [0, .54, .03], s: .95 }, () => lite(k, 14, () => kitty(k, { pose: 'sit', tail: 'none' })));
    k.tube([[-.18, .62, -.2], [-.4, .6, -.05], [-.5, .5, .1], [-.5, .3, .18], [-.42, .17, .22]], .05, { c: FUR, r2: .04 });
  },
  kit(k) {
    k.box(1.2, .78, .46, { c: '#d9302f', c2: '#f5524a', p: [0, .43, 0], b: .1, m: 'gloss' });
    k.box(1.215, .05, .475, { c: '#fff1e2', p: [0, .62, 0], b: .015 });
    k.both(s => { k.box(.13, .15, .05, { c: 'silver', c2: 'white', m: 'gloss', p: [.36 * s, .62, .235], b: .02 }); k.box(.12, .1, .34, { c: '#a82228', p: [.42 * s, .05, 0], b: .03 }); });
    k.tube([[-.24, .8, 0], [-.23, .96, 0], [-.14, 1.03, 0], [.14, 1.03, 0], [.23, .96, 0], [.24, .8, 0]], .05, { c: '#a82228', c2: '#a82228', tseg: 24 });
    [1, -1].forEach(s => k.at({ p: [0, .4, .23 * s], r: [0, s > 0 ? 0 : 180, 0] }, () => { k.cyl(.25, .25, .05, { c: 'white', r: [90, 0, 0], seg: 32 }); k.box(.31, .105, .05, { c: '#e23b38', p: [0, 0, .025], b: .02 }); k.box(.105, .31, .05, { c: '#e23b38', p: [0, 0, .025], b: .02 }); }));
    // 반창고 + 붕대
    k.at({ p: [.5, .19, .36], r: [-16, 0, 52] }, () => { k.box(.5, .16, .035, { c: '#f2b27c', b: .016 }); k.both(s => k.cyl(.08, .08, .035, { c: '#f2b27c', p: [.25 * s, 0, 0], r: [90, 0, 0], seg: 16 })); k.box(.17, .15, .045, { c: '#ffe3c4', b: .015 }); });
    k.at({ p: [-.4, .11, .42] }, () => { k.cyl(.11, .11, .2, { c: '#fff6e8', c2: 'white', seg: 20 }); k.ring(.068, .012, { c: '#d9c7ae', p: [0, .1, 0], r: [90, 0, 0], seg: 16, tseg: 6 }); k.ring(.03, .01, { c: '#d9c7ae', p: [0, .1, 0], r: [90, 0, 0], seg: 12, tseg: 6 }); k.ring(.112, .008, { c: '#ff8b80', p: [0, .05, 0], r: [90, 0, 0], seg: 20, tseg: 6 }); k.ring(.112, .008, { c: '#ff8b80', p: [0, -.05, 0], r: [90, 0, 0], seg: 20, tseg: 6 }); });
  },
  hit(k) {
    grass(k, .56, .09);
    k.at({ p: [-.3, .08, 0], r: [0, 0, -30] }, () => {
      k.lathe([[0, 0], [.085, .01], [.09, .05], [.05, .1], [.045, .2], [.05, .5], [.09, .85], [.13, 1.15], [.14, 1.32], [.11, 1.43], [0, 1.46]], { c: '#c07a3c', c2: '#efb469', m: 'gloss' });
      for (let i = 0; i < 5; i++) k.ring(.049, .016, { c: '#e8453c', p: [0, .16 + i * .055, 0], r: [84, 0, 0], seg: 16, tseg: 6 });
      k.ring(.128, .012, { c: '#8f4f26', p: [0, 1.12, 0], r: [90, 0, 0], tseg: 6 });
    });
    k.star(.56, .06, { n: 9, inner: .6, c: '#ff7a1f', c2: '#ff9d2a', p: [.55, 1.04, -.09], r: [0, 0, 6], b: .02 }); k.star(.44, .08, { n: 9, inner: .6, c: '#ffdc3a', m: 'glow', p: [.55, 1.04, -.09], r: [0, 0, 14], b: .02, s: [1, 1, 1.4] });
    k.at({ p: [.63, 1.03, .1], r: [10, -25, 20] }, () => { k.ball(.2, { c: '#f3e8da', c2: 'white', seg: 24 }); k.both(s => { k.ring(.155, .013, { c: '#e23f3a', p: [.128 * s, 0, 0], r: [0, 90, 0], seg: 24, tseg: 6 }); for (let i = 0; i < 9; i++) k.at({ r: [i * 40, 0, 0] }, () => k.box(.055, .012, .014, { c: '#e23f3a', p: [.126 * s, .157, 0], b: 0, r: [0, 0, -40 * s] })); }); });
  },
  lip(k) {
    const o = { m: 'gloss', seg: 20, tseg: 40, up: [0, 1, 0] };
    loft(k, [[-.62, .5, -.1, .05, .04], [-.42, .345, .03, .13, .1], [-.2, .2, .1, .2, .17], [0, .16, .13, .22, .185], [.2, .2, .1, .2, .17], [.42, .345, .03, .13, .1], [.62, .5, -.1, .05, .04]], { ...o, c: '#e8457c', c2: '#ff7ba6' });
    loft(k, [[-.63, .52, -.1, .05, .04], [-.44, .5, .03, .12, .09], [-.24, .5, .1, .18, .145], [-.13, .49, .12, .19, .155], [0, .435, .13, .185, .12], [.13, .49, .12, .19, .155], [.24, .5, .1, .18, .145], [.44, .5, .03, .12, .09], [.63, .52, -.1, .05, .04]], { ...o, c: '#d93a70', c2: '#ff6f9f' });
    k.tube([[-.22, .205, .285], [-.08, .185, .335]], .018, { c: '#ffd6e4', m: 'gloss', seg: 8 }); k.ball(.02, { c: '#ffd6e4', m: 'gloss', p: [.02, .18, .345], seg: 8 });
    k.tube([[.12, .575, .285], [.24, .57, .255]], .016, { c: '#ffd6e4', m: 'gloss', seg: 8 });
  },
  zip(k) {
    const a = { c: '#12857d', c2: '#4fd0c0' }, T = '#ffc928';
    // 후드 집업 몸통과 소매
    loft(k, [[0, .1, 0, .46, .27], [0, .5, 0, .48, .29], [0, .88, 0, .46, .27], [0, 1.1, -.02, .3, .2]], { ...a, n: 2.8, end: .5, up: [0, 0, 1], seg: 28 });
    loft(k, [[0, .05, 0, .455, .27], [0, .15, 0, .485, .295]], { c: '#0f6d68', c2: '#12857d', n: 2.8, end: .1, up: [0, 0, 1], seg: 28, tseg: 2 });
    k.both(s => { loft(k, [[.36 * s, 1.0, -.02, .15, .16], [.56 * s, .74, .0, .155, .16], [.66 * s, .4, .05, .13, .14]], { ...a, seg: 14, up: [0, 0, 1] }); k.at({ p: [.675 * s, .3, .065], r: [-9, 0, 16 * s] }, () => k.cyl(.12, .115, .1, { c: '#0f6d68', c2: '#12857d', seg: 16 })); });
    // 모자 (뒤로 젖힌 후드)
    k.at({ p: [0, 1.16, -.06], r: [70, 0, 0] }, () => k.ring(.25, .105, { c: '#1a9c92', seg: 28, tseg: 10, s: [1.1, 1, 1] })); k.ball([.27, .16, .16], { c: '#12857d', c2: '#4fd0c0', p: [0, 1.18, -.2] });
    // V 로 벌어진 지퍼: 안쪽 흰 티셔츠
    const z = .285; k.slab([[-.25, 1.1], [.25, 1.1], [0, .55]], .05, { c: '#dcecff', c2: '#ffffff', p: [0, 0, z - .03], r: [0, 0, 0], b: .005 }); [1, .9, .8].forEach(y => k.box(.02 + (y - .55) * .72, .035, .02, { c: '#4aa4f2', p: [0, y, z], b: 0 }));
    const tooth = (x, y, r) => k.box(.1, .05, .07, { c: T, m: 'gloss', p: [x, y, z + .03], r: [0, 0, r], b: .012, seg: 1 });
    k.both(s => { k.tube([[.31 * s, 1.12, z - .05], [.17 * s, .82, z], [.055 * s, .56, z]], .05, { c: '#0b4f55', seg: 8, tseg: 8 }); k.box(.07, .44, .05, { c: '#0b4f55', p: [.085 * s, .33, z], b: .015 }); for (let i = 0; i < 7; i++) tooth((.225 - i * .029) * s, 1.05 - i * .067, -23 * s); });
    for (let i = 0; i < 7; i++) tooth((i % 2 ? 1 : -1) * .022, .46 - i * .055, 0);
    // 슬라이더와 손잡이를 쥔 손
    k.box(.21, .22, .1, { c: '#8fa3bd', c2: '#eef4fb', m: 'gloss', p: [0, .56, z + .07], b: .04 }); k.box(.08, .1, .04, { c: '#8fa3bd', c2: '#eef4fb', m: 'gloss', p: [0, .55, z + .13], b: .015 });
    k.at({ p: [0, .55, z + .14], r: [0, 0, 42] }, () => { k.box(.11, .3, .045, { c: '#8fa3bd', c2: '#eef4fb', m: 'gloss', p: [0, -.13, .02], b: .02 }); });
    k.at({ p: [.33, .27, z + .2], r: [0, -14, 40] }, () => { const H = { c: '#ffc39a', c2: '#ffdcc0' };
      k.ball([.135, .14, .12], { ...H, p: [.0, -.06, .0] }); [0, 1, 2].forEach(i => k.cap(.045, .2, { ...H, p: [-.05 + i * .078, .02 - i * .012, .105], r: [18, 0, 72], seg: 10 })); k.cap(.05, .24, { ...H, p: [-.07, .1, .07], r: [10, 0, 24], seg: 10 }); k.cap(.048, .22, { ...H, p: [-.02, .11, -.03], r: [0, 0, 8], seg: 10 });
      k.cyl(.105, .1, .1, { c: 'white', p: [.0, -.22, 0], seg: 16 }); k.cyl(.12, .15, .28, { c: '#e0353f', c2: '#ff7a70', p: [0, -.38, 0], seg: 16 }); });
    // 위로 쭉!
    k.at({ p: [-.92, .16, .36], r: [0, 26, 0] }, () => arrowUp(k, 1.0, .5, .13, { c: '#ff5a1c', c2: '#ffb52e' }));
  },
  dip(k) {
    k.lathe([[0, .02], [.24, 0], [.27, .04], [.45, .16], [.57, .36], [.61, .5], [.58, .52], [.55, .48], [.46, .3], [0, .28]], { c: '#2f7fd6', c2: '#6cc0f5', m: 'gloss', seg: 32 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; k.ball(.036, { c: 'white', p: [sin(a) * .525, .3, cos(a) * .525], seg: 6 }); }
    k.lathe([[0, .5], [.2, .49], [.42, .47], [.52, .45], [.52, .42], [0, .4]], { c: '#ffd93f', m: 'gloss' }); k.ring(.2, .03, { c: '#ffdc55', m: 'gloss', p: [.06, .49, .05], r: [90, 0, 0], seg: 20, tseg: 6 });
    // 흘러내린 소스
    [[.25, .16], [.5, .1], [-.05, .09]].forEach(([a, l]) => k.at({ r: [0, a * 180 / PI * 1.2, 0] }, () => { k.cap(.05, .14 + l, { c: '#ffb514', c2: '#ffcb3a', m: 'gloss', p: [0, .5 - l / 2, .585], r: [-10, 0, 0], seg: 10 }); k.ball([.09, .045, .07], { c: '#ffcb3a', m: 'gloss', p: [0, .515, .565], seg: 12 }); }));
    k.at({ p: [.06, .46, .05], r: [14, 0, -24] }, () => {
      k.lathe([[0, -.12], [.07, -.08], [.12, .12], [.155, .4], [.175, .62], [.15, .73], [.06, .76], [0, .74]], { c: '#f27a1a', c2: '#ff9d3a', seg: 20 });
      k.lathe([[.0, -.13], [.09, -.08], [.145, .1], [.165, .2], [.14, .24], [.0, .2]], { c: '#ffb514', c2: '#ffcb3a', m: 'gloss', seg: 18 });
      [[.35, 0], [.47, 40], [.58, -30], [.3, 70]].forEach(([y, r]) => k.at({ r: [0, r, 0] }, () => k.box(.11, .014, .02, { c: '#d9620f', p: [0, y, .118 + y * .082], b: .006, seg: 1 })));
      for (let i = 0; i < 6; i++) k.at({ p: [0, .73, 0], r: [0, i * 60, 0] }, () => k.at({ r: [i ? 20 : 0, 0, 0] }, () => { k.cyl(.02, .02, .3, { c: '#3f9c46', p: [0, .14, 0], seg: 6 }); k.ball([.06, .13, .035], { c: '#4fb34e', c2: '#8fdc62', p: [0, .32, 0], seg: 8 }); }));
    });
  },
  sip(k) {
    lite(k, 14, () => kitty(k, { pose: 'sit', mouth: 'none', eyes: 'happy' }));
    k.at({ p: [.02, 0, .6] }, () => lite(k, 14, () => {
      k.lathe([[0, .02], [.15, .0], [.17, .04], [.22, .5], [.235, .54], [.2, .53], [.18, .45], [0, .44]], { c: '#ff8a1f', c2: '#ffc04a', m: 'gloss', seg: 24 });
      k.ring(.225, .02, { c: '#fff1d0', m: 'gloss', p: [0, .53, 0], r: [90, 0, 0], seg: 24, tseg: 8 }); k.lathe([[.185, .12], [.193, .2], [.203, .3]], { c: 'white', seg: 24, s: [1.03, 1, 1.03] });
      k.at({ p: [0, .23, .2], r: [-6, 0, 0] }, () => { k.cyl(.075, .075, .03, { c: '#ff8a1f', r: [90, 0, 0], seg: 20 }); k.cyl(.058, .058, .034, { c: '#ffc861', r: [90, 0, 0], seg: 20 }); k.fan(3, () => k.box(.11, .008, .038, { c: '#fff1d0', b: 0 })); });
      k.at({ p: [.2, .56, .02], r: [0, 35, -12] }, () => { k.cyl(.12, .12, .035, { c: '#ff8a1f', r: [90, 0, 0], seg: 20 }); k.cyl(.095, .095, .04, { c: '#ffc861', r: [90, 0, 0], seg: 20 }); k.fan(3, () => k.box(.18, .01, .043, { c: '#fff1d0', b: 0 })); });
      const P = [[.0, .42, .0], [-.03, .62, .02], [-.045, .72, .02], [-.035, .775, -.04], [-.02, .785, -.13]];
      k.tube(P, .03, { c: '#e8453c', seg: 10, tseg: 26 }); [[-.012, .5, .007, 4], [-.023, .575, .014, 6], [-.034, .65, .02, 6]].forEach(([x, y, z, r]) => k.cyl(.033, .033, .035, { c: 'white', p: [x, y, z], r: [0, 0, r], seg: 10 }));
    }));
    k.both(s => { k.tube([[.21 * s, .5, .14], [.27 * s, .36, .36], [.2 * s, .27, .56]], .062, { c: FUR, seg: 8, tseg: 8 }); k.ball([.075, .07, .08], { c: 'cream', p: [.2 * s + .01, .27, .58], seg: 12 }); });
  },
  jog(k) {
    grass(k, .7, .09); k.lathe([[.0, .1], [.62, .1], [.6, .115], [0, .12]], { c: '#e9c48c', c2: '#f5d8a4', sharp: true, s: [1, 1, .5], p: [.02, 0, .16] });
    k.at({ p: [-.4, .06, -.32], s: 1.02 }, () => { k.cyl(.06, .09, .6, { c: '#8a5a3a', c2: '#a9714a', p: [0, .28, 0], seg: 10 }); k.ball([.32, .3, .28], { c: '#3f9c4a', c2: '#83d35c', p: [-.06, .8, 0], seg: 16 }); k.ball([.2, .18, .2], { c: '#4aa850', c2: '#9be06a', p: [.14, .62, .08], seg: 12 }); k.ball(.2, { c: '#3f9c4a', c2: '#83d35c', p: [-.24, .62, .06], seg: 12 }); });
    tuft(k, .46, .09, -.3); tuft(k, -.58, .09, .1); flower(k, .34, .09, -.44, 'pink'); flower(k, .56, .08, .24, 'yellow');
    // 천천히 뛰는 아이: 굽힌 팔꿈치, 작은 보폭, 목에 건 수건
    k.at({ p: [.14, .22, .16], r: [0, 62, 0], s: 1.0 }, () => lite(k, 12, () => {
      doll(k, { top: '#8fd14a', pants: '#51607a', sleeve: 'skin', hair: '#7a4a2c', shoes: '#ff7a3c', mouth: 'open', legs: [[-62, 74], [30, 34]], arms: [[40, 12, -100], [-38, 12, -84]], onHead: k => { k.ring(.345, .042, { c: '#2f8fe8', p: [0, .15, -.01], r: [82, 0, 0], tseg: 8 }); [[.36, .12, .1, .05], [.43, -.04, .12, .04], [-.4, .06, .14, .045]].forEach(([x, y, z, r]) => k.lathe([[0, -r], [r * .9, -r * .3], [r * .5, r * .8], [0, r * 1.9]], { c: '#2f9fe8', c2: '#a5e2ff', m: 'gloss', p: [x, y, z], seg: 10 })); } });
      k.ring(.17, .062, { c: '#fff6ea', c2: 'white', p: [0, .74, .01], r: [82, 0, 0], tseg: 8 }); k.both(s => { k.box(.12, .3, .05, { c: '#f3ead9', c2: 'white', p: [.12 * s, .6, .16], r: [-8, 0, 5 * s], b: .02 }); k.box(.124, .035, .054, { c: '#ff6f91', p: [.127 * s, .5, .172], r: [-8, 0, 5 * s], b: .01 }); });
    }));
  },
  fog(k) {
    grass(k, .86, .1); k.ball([.6, .22, .4], { c: '#66b552', c2: '#97d868', p: [-.16, .07, -.26] });
    const pine = (x, z, s, y = .1) => k.at({ p: [x, y, z], s }, () => { k.cyl(.05, .06, .26, { c: '#7c5236', p: [0, .1, 0], seg: 8 }); [[.32, .42, .4], [.25, .36, .66], [.17, .32, .9]].forEach(([r, h, yy]) => k.cone(r, h, { c: '#1f7a55', c2: '#4fb383', p: [0, yy, 0], seg: 14 })); });
    pine(-.38, -.26, 1.15, .22); pine(.08, -.4, .95, .22); pine(.46, -.1, 1.02);
    // 바닥에 깔린 짙은 안개 + 나무를 감싸는 반투명 안개
    const m = 'matte', C = { c: '#b9cde6', c2: '#f3f8fe' };
    [[-.68, .18, .22, .19], [-.44, .2, .36, .23], [-.16, .18, .46, .21], [.12, .2, .44, .24], [.4, .19, .36, .21], [.64, .18, .22, .18], [.76, .16, .0, .15], [-.78, .17, -.02, .15]].forEach(([x, y, z, r]) => k.ball([r * 1.25, r * .72, r], { ...C, m, p: [x, y, z], seg: 14 }));
    [[-.5, .5, .1, .3], [-.1, .44, .2, .3], [.3, .46, .24, .3], [.62, .46, .06, .24], [-.76, .46, -.06, .2]].forEach(([x, y, z, r]) => k.ball([r * 1.3, r * .7, r * .8], { c: '#dbe8f8', m: 'glass', p: [x, y, z], seg: 16 }));
    // 안개 줄: 앞을 가리는 둥근 띠
    [[-.36, .5, .5, .62], [.2, .56, .52, .5], [-.12, .7, .42, .74], [.5, .78, .26, .46], [-.5, .88, .16, .4]].forEach(([x, y, z, l]) => k.cap(.05, l, { ...C, m, p: [x, y, z], r: [0, 0, 90], s: [1, 1, .8], seg: 12 }));
  },
  mop(k) {
    // 양동이
    k.at({ p: [.36, 0, -.02] }, () => {
      k.lathe([[0, .02], [.25, 0], [.28, .03], [.36, .5], [.39, .54], [.36, .56], [.33, .52], [.3, .42], [0, .4]], { c: '#2f86dc', c2: '#63b7f5', m: 'gloss', seg: 28 }); k.ring(.325, .018, { c: '#ffd23f', p: [0, .24, 0], r: [90, 0, 0], tseg: 6 });
      k.tube([[-.38, .5, 0], [-.36, .3, .2], [0, .2, .38], [.36, .3, .2], [.38, .5, 0]], .018, { c: '#c9d0da', seg: 8, tseg: 24 }); k.cap(.032, .2, { c: '#ffd23f', p: [0, .195, .385], r: [0, 0, 90], seg: 10 });
      [[0, .52, .06, .15], [-.17, .52, .02, .12], [.18, .52, 0, .13], [.04, .54, -.17, .13], [-.12, .58, -.12, .1], [.12, .62, .1, .08], [.26, .56, .16, .07]].forEach(([x, y, z, r]) => k.ball(r, { c: '#9fdcfb', c2: 'white', m: 'gloss', p: [x, y, z], seg: 10 }));
    });
    // 대걸레
    k.at({ p: [-.34, .3, .12], r: [-4, 0, 7] }, () => {
      k.cyl(.035, .035, 1.3, { c: '#f2b13c', c2: '#ffd36b', p: [0, .72, 0], seg: 12 }); k.cap(.05, .24, { c: '#e8453c', p: [0, 1.3, 0] }); k.box(.34, .1, .12, { c: '#e23f3a', c2: '#ff6b5e', p: [0, .06, 0], b: .04 }); k.cyl(.05, .06, .14, { c: '#e23f3a', p: [0, .15, 0], seg: 12 });
    });
    for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, x = -.32 + sin(a) * .1, z = .12 + cos(a) * .04, R = .28 + .05 * sin(i * 2.4), u = sin(a), w = cos(a); loft(k, [[x, .36, z, .03], [x + u * R * .55, .3, z + w * R * .45, .042], [x + u * R * .95, .14, z + w * R * .8, .045], [x + u * R * 1.15, .045, z + w * R * 1.05, .042]], { c: i % 2 ? '#ffe9c4' : '#f2c98f', c2: '#fff8ea', seg: 6, tseg: 6, up: [w, 0, -u] }); }
    k.cyl(.6, .63, .03, { c: '#8fd0f5', m: 'gloss', s: [1, 1, .74], p: [-.12, .012, .1], seg: 36 });
  },
  top(k) {
    k.ring(.62, .022, { c: '#ffd23f', arc: 130, r: [90, 0, 20], p: [0, .022, 0], tseg: 6 }); k.ring(.62, .022, { c: '#ffd23f', arc: 130, r: [90, 0, 200], p: [0, .022, 0], tseg: 6 });
    k.ring(.42, .02, { c: '#6cc6f2', arc: 120, r: [90, 0, 100], p: [0, .02, 0], tseg: 6 }); k.ring(.42, .02, { c: '#6cc6f2', arc: 120, r: [90, 0, 280], p: [0, .02, 0], tseg: 6 });
    k.at({ p: [0, .02, 0], r: [4, 0, -13] }, () => {
      const pr = [[.0, 0], [.03, .02], [.05, .1], [.18, .2], [.38, .36], [.52, .52], [.56, .62], [.53, .7], [.38, .77], [.18, .82], [.08, .86]];
      const cs = ['#d99a55', '#e8453c', '#ffd23f', '#2fa8dc', '#ff8fb3'], R = new THREE.SplineCurve(pr.map(p => new THREE.Vector2(...p)));
      const cut = [0, .28, .42, .53, .72, .84, 1];
      for (let i = 0; i < 6; i++) { const v = []; for (let j = 0; j <= 6; j++) { const q = R.getPoint(cut[i] + (cut[i + 1] - cut[i]) * j / 6); v.push([q.x, q.y]); } k.lathe(v, { c: ['#d99a55', '#e8453c', '#ffd23f', '#2fa8dc', '#ffd23f', '#e8453c'][i], m: 'gloss', sharp: true, seg: 36 }); }
      k.cyl(.05, .06, .3, { c: '#c98544', c2: '#eab06c', p: [0, .98, 0], seg: 14 }); k.ball([.09, .075, .09], { c: '#e8453c', c2: '#ff7466', m: 'gloss', p: [0, 1.15, 0] }); k.cone(.05, .12, { c: '#8a5a3a', p: [0, .03, 0], r: [180, 0, 0], seg: 12 });
    });
  },
  /* ---------- 2 ---------- */
  hop(k) {
    grass(k, .72, .1, { s: [1, 1, .72] }); tuft(k, -.3, .1, -.3); tuft(k, .1, .1, .34, 1.1); flower(k, .4, .1, -.3, 'yellow'); flower(k, -.2, .1, .36, 'pink');
    // 깡충 뛴 길: 바닥 → 토끼 → 바닥 화살표
    const A = { c: '#1f9fe8', c2: '#74d2ff', m: 'gloss' };
    k.tube([[-.6, .1, 0], [-.54, .34, 0], [-.32, .56, 0], [0, .64, 0], [.32, .55, 0], [.52, .32, 0]], .055, { ...A, seg: 12, tseg: 26 }); k.at({ p: [.575, .19, 0], r: [0, 0, 197] }, () => k.cone(.14, .24, { ...A, seg: 18 }));
    [[-.56, .1, .1], [-.68, .08, .04], [-.62, .09, -.1], [-.48, .06, .02]].forEach(([x, r, z]) => k.ball(r, { c: '#efdcb8', c2: '#fffaf0', p: [x, .14, z], seg: 10 }));
    k.at({ p: [-.02, .56, 0], r: [0, 66, 0] }, () => k.at({ r: [-14, 0, 0] }, () => lite(k, 14, () => animal(k, { c: '#c08a5a', belly: '#fff1dc', pose: 'run', ear: 'long', earIn: '#ffb3b8', tail: 'puff', tailC: 'white', nose: '#e8697a', mouth: 'smile', legs: .16, feet: '#fff1dc' }))));
  },
  pop(k) {
    // 멀쩡한 풍선 옆에서 빨간 풍선이 펑!
    k.lathe([[0, 0], [.3, 0], [.32, .04], [.27, .09], [0, .11]], { c: '#6a4fc8', c2: '#a58ff5', m: 'gloss' });
    const B = { c: '#1f7fdc', c2: '#6cc6f7', m: 'gloss' };
    k.tube([[-.02, .08, -.02], [-.12, .3, -.06], [-.36, .52, -.1], [-.44, .72, -.1]], .016, { c: '#7a6a78', seg: 6 }); k.tube([[.02, .08, 0], [.03, .28, .04], [.22, .4, .02], [.26, .62, 0]], .016, { c: '#7a6a78', seg: 6 });
    k.at({ p: [-.48, 1.1, -.1], r: [0, 0, 8] }, () => { blob(k, ([x, y, z]) => { const w = y < 0 ? 1 + y * .24 : 1; return [x * .33 * w, y * .39, z * .33 * w]; }, { ...B, seg: 24 }); k.cone(.06, .08, { ...B, p: [0, -.41, 0], seg: 12 }); k.ball([.04, .09, .02], { c: '#e0f4ff', m: 'gloss', p: [-.16, .15, .255], r: [-24, -32, 12], seg: 10 }); });
    k.at({ p: [.33, 1.06, .02] }, () => {
      k.star(.7, .06, { n: 9, inner: .56, c: '#ff6a14', c2: '#ff9a24', b: .02, p: [0, 0, -.04] }); k.star(.55, .12, { n: 9, inner: .58, c: '#ffd829', m: 'glow', r: [0, 0, 8], b: .02, p: [0, 0, -.03] }); k.star(.3, .17, { n: 9, inner: .6, c: '#fffbe0', m: 'glow', r: [0, 0, 26], b: .02, p: [0, 0, -.02] });
      const red = { c: '#c91f2a', c2: '#ff4a42', m: 'gloss' };
      const shred = (a, r0, l, w) => k.at({ r: [0, 0, a] }, () => { loft(k, [[-w * .5, r0, .09, .02, .02], [-w * .12, r0 + l * .22, .14, w * .8, .03], [w * .1, r0 + l * .55, .16, w, .032], [-w * .15, r0 + l * .82, .12, w * .55, .028], [w * .2, r0 + l, .06, .012, .012]], { ...red, up: [0, 0, 1], seg: 12, tseg: 14 }); k.ball([w * .2, l * .13, .01], { c: '#ffc9c4', m: 'gloss', p: [-w * .3, r0 + l * .5, .19], seg: 8 }); });
      shred(28, .3, .34, .11); shred(-38, .28, .36, .12); shred(96, .3, .3, .1); shred(-104, .3, .32, .11);
      loft(k, [[0, -.46, .02, .03, .03], [0, -.38, .06, .08, .05], [.02, -.26, .1, .17, .04], [-.05, -.16, .12, .06, .025]], { ...red, up: [0, 0, 1] }); k.cone(.06, .08, { ...red, p: [0, -.47, .02], seg: 12 });
      const cf = ['#1f9fe8', '#35b956', '#ff5f9a', '#8e63d6', '#17b0a8'];
      for (let i = 0; i < 15; i++) { const a = i * 2.4 + .3, r = .14 + (i % 5) * .105; k.at({ p: [cos(a) * r, sin(a) * r, .1 + (i % 2) * .03], r: [i * 40, i * 25, i * 70] }, () => i % 3 ? k.box(.1, .06, .02, { c: cf[i % 5], m: 'gloss', b: .006, seg: 1 }) : k.ball(.038, { c: cf[i % 5], m: 'gloss', seg: 8 })); }
    });
  },
  pot(k) {
    k.lathe([[0, .02], [.46, 0], [.54, .05], [.56, .2], [.56, .6], [.58, .64], [.55, .66], [.51, .62], [.5, .5], [0, .5]], { c: '#d5302c', c2: '#ff5e4c', m: 'gloss', seg: 36 });
    k.ring(.56, .034, { c: '#ffe3b8', m: 'gloss', p: [0, .64, 0], r: [90, 0, 0], seg: 36, tseg: 8 });
    k.both(s => k.tube([[.54 * s, .5, .15], [.72 * s, .52, .12], [.76 * s, .52, 0], [.72 * s, .52, -.12], [.54 * s, .5, -.15]], .045, { c: '#8f2024', c2: '#8f2024', m: 'gloss' }));
    k.cyl(.52, .52, .04, { c: '#ff9a2e', m: 'gloss', p: [0, .58, 0], seg: 32 });
    // 건더기
    [[-.26, .1, 0], [.05, .3, 40], [.3, .02, 80], [-.02, -.22, 20]].forEach(([x, z, r]) => k.cyl(.12, .12, .07, { c: '#ff7a1a', c2: '#ff9d3a', p: [x, .63, z], r: [24, r, 14], seg: 16 }));
    [[-.12, .28], [.22, .24], [-.36, -.1], [.14, .04]].forEach(([x, z], i) => { k.cyl(.035, .045, .1, { c: '#a5d66a', p: [x, .64, z], seg: 6 }); [0, 1, 2, 3].forEach(j => k.ball(.052, { c: '#3f9c46', c2: '#7fce57', p: [x + cos(j * 1.57) * .045, .72, z + sin(j * 1.57) * .045], seg: 7 })); });
    [[-.2, -.24], [.32, -.2], [-.04, .1]].forEach(([x, z], i) => k.box(.13, .13, .13, { c: '#ffd98a', c2: '#fff0c0', p: [x, .63, z], r: [20, i * 35, 12], b: .03 }));
    // 국자
    k.tube([[.16, .55, -.08], [.34, .84, -.14], [.5, 1.12, -.2], [.55, 1.2, -.22], [.63, 1.19, -.24], [.63, 1.12, -.24]], .032, { c: '#a9b4c4', c2: '#a9b4c4', m: 'gloss' }); k.tube([[.4, .945, -.16], [.52, 1.15, -.205]], .045, { c: '#7c4a2e', seg: 10, tseg: 4 });
    steam(k, -.24, .82, -.06, .42, .05, .032); steam(k, .02, .84, -.2, .5, .05, .034);
  },
  hot(k) {
    k.lathe([[0, .0], [.24, .0], [.25, .06], [.34, .12], [.52, .28], [.6, .5], [.6, .54], [.56, .54], [.5, .42], [0, .4]], { c: '#c9252b', c2: '#ff5a3c', m: 'gloss', seg: 36 });
    k.ring(.585, .036, { c: '#ffd257', m: 'gloss', p: [0, .53, 0], r: [90, 0, 0], seg: 36, tseg: 8 }); k.cyl(.55, .53, .04, { c: '#ff7a1f', m: 'gloss', p: [0, .5, 0], seg: 32 });
    // 불꽃 무늬
    k.at({ p: [.0, .37, .565], r: [22, 0, 0], s: .78 }, () => { flameS(k, .3, .42, .05, '#ff8a1f', '#ffb52e'); k.at({ p: [0, -.03, .025], s: .55 }, () => flameS(k, .3, .42, .05, '#ffe04a', '#fff3a0')); });
    // 달걀, 파, 면
    k.ball([.17, .06, .15], { c: 'white', p: [-.2, .54, .2], r: [12, 0, 0] }); k.ball([.08, .05, .08], { c: '#ffb01f', m: 'gloss', p: [-.2, .58, .21], seg: 12 });
    [[.2, .26], [.02, .34], [.3, .08], [-.02, .1], [.12, -.1]].forEach(([x, z]) => k.ring(.036, .016, { c: '#4fb34e', p: [x, .535, z], r: [80, x * 90, 0], seg: 12, tseg: 6 }));
    k.tube([[.28, .5, -.05], [.5, .72, -.2], [.72, .92, -.34]], .035, { c: '#a9b4c4', m: 'gloss', seg: 10 });
    const st = { seg: 12, tseg: 22, c2: '#ffe1cf' };
    [[-.27, 0, .62, 0], [.02, -.04, .8, 1], [.3, -.02, .58, 2]].forEach(([x, z, h, q]) => loft(k, [0, 1, 2, 3, 4, 5].map(i => [x + sin(i * PI / 2 + q) * .085, .56 + h * i / 5, z, [.03, .062, .066, .056, .045, .02][i]]), { ...st, up: [0, 0, 1], seg: 10, tseg: 16, c: '#ff8f6a', c2: '#ffe3d2' }));
  },
  dot(k) {
    // 스케치북 한 장에 콕! 찍은 큰 점 하나
    k.at({ r: [0, 14, 0] }, () => {
      k.at({ p: [0, .0, 0], r: [-16, 0, 0] }, () => {
        k.box(1.3, 1.26, .07, { c: '#f2a52e', c2: '#ffc95a', p: [0, .65, -.05], b: .03 }); k.box(1.22, 1.16, .03, { c: '#fff6e6', c2: '#fffdf8', p: [0, .62, 0], b: .012 });
        for (let i = 0; i < 9; i++) { k.ring(.055, .014, { c: '#7f8ca3', m: 'gloss', p: [-.5 + i * .125, 1.25, -.02], r: [0, 90, 0], seg: 14, tseg: 6 }); }
        k.cyl(.25, .25, .02, { c: '#1f5fe0', p: [-.04, .575, .02], r: [90, 0, 0], seg: 48 });
        // 사인펜: 촉이 점에 닿아 있음
        k.at({ p: [.1, .72, .04], r: [44, 0, -44], s: .92 }, () => { const B = { c: '#174bb8', c2: '#3f86ff', m: 'gloss' }; k.cone(.05, .14, { c: '#1f5fe0', p: [0, .07, 0], r: [180, 0, 0], seg: 12 }); k.lathe([[.05, .12], [.075, .16], [.1, .28], [0, .3]], { c: '#2b3550', sharp: true, seg: 18 }); k.cyl(.115, .115, .62, { c: '#f4f7ff', c2: '#ffffff', m: 'gloss', p: [0, .58, 0], seg: 22 }); k.cyl(.119, .119, .1, { ...B, p: [0, .36, 0], seg: 22 }); k.cyl(.119, .119, .06, { ...B, p: [0, .72, 0], seg: 22 }); k.lathe([[.12, .84], [.12, 1.02], [.09, 1.06], [0, 1.07]], { ...B, sharp: true, seg: 22 }); });
      });
      k.at({ p: [0, 0, -.62], r: [14, 0, 0] }, () => k.both(s => k.box(.09, .9, .05, { c: '#c98a3f', p: [.42 * s, .44, 0], b: .015 })));
    });
  },
  bug(k) {
    const G = { c: '#3fa83a', c2: '#a3e04a', m: 'gloss' };
    k.both(s => [[.3, .22, 24], [0, .27, 0], [-.32, .22, -26]].forEach(([z, x, a]) => k.tube([[.3 * s, .26, z - .1], [(.44 + x * .3) * s, .34, z * 1.2 - .1], [(.5 + x * .5) * s, .04, z * 1.5 - .1]], .036, { c: '#2c5a3a', seg: 8, tseg: 8 })));
    k.ball([.42, .3, .5], { c: '#2c5a3a', p: [0, .32, -.14] });
    k.both(s => k.at({ p: [.012 * s, .32, -.14], r: [0, 5 * s, -3 * s] }, () => blob(k, ([x, y, z]) => [max(0, x * s) * s * .47, max(-.12, y) * .43, z * .56], { ...G, seg: 28 })));
    lite(k, 12, () => { [[.22, .2, .13], [.32, -.12, .11], [.2, -.4, .1]].forEach(([x, z, r]) => k.both(s => { const n = Math.sqrt(max(0, 1 - (x / .47) ** 2 - (z / .56) ** 2)); k.ball([r, .03, r], { c: '#ffe04a', m: 'gloss', p: [x * s, .32 + n * .425, -.14 + z], r: [Math.atan2(z / .31, n / .43) / D * .9, 0, -Math.atan2(x / .22, n / .43) / D * s * .9], seg: 14 }); })); });
    k.at({ p: [0, .42, .42] }, () => lite(k, 14, () => {
      k.ball([.33, .3, .27], { c: '#2f8f3a', c2: '#7fd048' }); face(k, { R: [.33, .3, .27], eyes: 'big', eyeC: '#5a3a2a', nose: null, scale: 1.5, gap: 28, el: 14 });
      k.both(s => { k.tube([[.12 * s, .24, 0], [.18 * s, .44, .04], [.3 * s, .54, .12]], .022, { c: '#2c5a3a', seg: 8, tseg: 10 }); k.ball(.055, { c: '#ffb52e', m: 'gloss', p: [.31 * s, .55, .13], seg: 12 }); });
    }));
  },
  mug(k) {
    k.lathe([[0, .0], [.36, .0], [.42, .04], [.44, .14], [.44, .84], [.46, .88], [.43, .9], [.39, .86], [.38, .72], [0, .7]], { c: '#3a7bd5', c2: '#7ab8f7', m: 'gloss', seg: 36 });
    k.tube([[.41, .74, .02], [.6, .78, .02], [.75, .64, .02], [.75, .34, .02], [.6, .17, .02], [.41, .2, .02]], .062, { c: '#3a7bd5', c2: '#3a7bd5', m: 'gloss', tseg: 26 });
    k.cyl(.4, .4, .04, { c: '#6e3a1e', m: 'gloss', p: [0, .8, 0], seg: 32 });
    [[-.2, .16, 20], [.05, .24, 50], [.22, .06, 10], [-.03, -.04, 70], [-.22, -.12, 0], [.12, -.2, 30]].forEach(([x, z, r], i) => k.cyl(.095, .095, .14, { c: i % 2 ? '#ffc4d3' : '#fff3e4', c2: i % 2 ? '#ffdbe4' : 'white', p: [x, .86 + (i % 3) * .02, z], r: [18 - i * 9, r, 14], seg: 16 }));
    k.at({ p: [0, .43, .435], r: [0, 0, 0] }, () => k.heart(.34, .07, { c: '#ffd9e0', c2: 'white', m: 'gloss', b: .02 })); k.at({ p: [0, .43, -.435] }, () => k.heart(.34, .07, { c: '#ffd9e0', c2: 'white', m: 'gloss', b: .02 }));
    steam(k, -.12, 1.0, -.06, .46, .06, .04); steam(k, .14, 1.0, -.1, .38, .05, .034);
  },
  hug(k) {
    const g = { c: '#8f9bb0', belly: '#f4f1ee', stripe: '#6d788f', earIn: '#ffb9b9', scarf: '#ff8fb3' };
    const one = (s, o) => k.at({ p: [.375 * s, 0, 0], r: [0, -40 * s, 0] }, () => k.at({ r: [5, 0, 0] }, () => lite(k, 10, () => kitty(k, { pose: 'sit', eyes: 'happy', scarfAt: { p: [0, -.29, -.05] }, tail: 'none', ...o }))));
    one(-1, {}); one(1, g);
    const arm = (P, c, b) => { k.tube(P, .075, { c, seg: 8, tseg: 14 }); k.ball([.09, .085, .08], { c: b, p: P[P.length - 1], seg: 12 }); };
    arm([[-.36, .5, .2], [-.12, .5, .4], [.2, .47, .38], [.42, .46, .26]], FUR, 'cream'); arm([[.36, .56, -.2], [.0, .52, -.32], [-.34, .5, -.25], [-.52, .46, -.12]], '#8f9bb0', '#f4f1ee');
    k.tube([[-.38, .12, -.24], [-.62, .1, -.3], [-.74, .24, -.2], [-.68, .4, -.16]], .05, { c: FUR, r2: .04, seg: 8, tseg: 12 }); k.tube([[.38, .12, -.24], [.62, .1, -.3], [.74, .24, -.2], [.68, .4, -.16]], .05, { c: '#8f9bb0', r2: .04, seg: 8, tseg: 12 });
    k.heart(.38, .15, { c: '#e8355c', c2: '#ff7d99', m: 'gloss', p: [0, 1.4, .02], b: .055 });
  },
  rug(k) {
    // 마루판 위에 반쯤 펼친 러그
    const T = 20 * D; k.slab([[-.62, 0], [.66, 0], [.66, 1.28 * Math.tan(T) + .04], [-.62, .04]], 1.5, { c: '#b9794a', c2: '#d99b62', r: [0, 90, 0], b: .02 });
    [.13, .27, .41].forEach(y => k.box(1.44, .1, .03, { c: '#a9683d', c2: '#c98a54', p: [0, y - .02, -.655], b: .012, seg: 1 }));
    k.at({ p: [0, .055, .62], r: [20, 0, 0] }, () => {
      [-.5, -.25, 0, .25, .5].forEach(x => k.box(.012, .01, 1.3, { c: '#8f5832', p: [x, -.008, -.66], b: 0 }));
      // 무늬 있는 깔개 (앞 → 뒤로 줄무늬)
      const band = [['#d9443a', .1], ['#ffe2ae', .05], ['#1f9a94', .16], ['#ffe2ae', .05], ['#ffb52e', .1], ['#d9443a', .22], ['#ffb52e', .06]]; let z = -.1;
      band.forEach(([c, w]) => { k.box(1.14, .06, w + .01, { c, p: [0, .03, z - w / 2], b: .02, seg: 1 }); z -= w; });
      [-.42, -.21, 0, .21, .42].forEach((x, i) => { k.box(.1, .02, .1, { c: '#ffe2ae', p: [x, .062, -.33], r: [0, 45, 0], b: .006, seg: 1 }); k.box(.12, .02, .12, { c: '#ffe2ae', p: [x, .062, -.67], r: [0, 45, 0], b: .006, seg: 1 }); k.box(.06, .02, .06, { c: '#1f9a94', p: [x, .07, -.67], r: [0, 45, 0], b: .006, seg: 1 }); });
      for (let i = 0; i < 17; i++) k.at({ p: [-.54 + i * .0675, .025, -.1], r: [6, (i % 3 - 1) * 6, 0] }, () => k.cap(.018, .17, { c: '#fff0d0', p: [0, 0, .07], r: [90, 0, 0], seg: 6 }));
      // 말린 부분
      k.at({ p: [0, .23, -.94], r: [0, 0, 90] }, () => { k.cyl(.23, .23, 1.14, { c: '#d9443a', seg: 28 }); [-.42, 0, .42].forEach(y => k.cyl(.236, .236, .08, { c: '#ffb52e', p: [0, y, 0], seg: 28 })); [-.21, .21].forEach(y => k.cyl(.234, .234, .12, { c: '#1f9a94', p: [0, y, 0], seg: 28 })); k.both(s => { const v = []; for (let i = 0; i < 16; i++) { const a = i * .95, r = .215 - i * .0125; v.push([cos(a) * r, .572 * s, sin(a) * r]); } k.tube(v, .018, { c: '#ffe2ae', seg: 6, tseg: 40 }); }); });
    });
  },
  bun(k) {
    k.lathe([[0, .0], [.62, .0], [.72, .05], [.72, .1], [.66, .1], [0, .1]], { c: '#a9683a', c2: '#d9995b', sharp: true, seg: 36 }); k.ring(.69, .03, { c: '#c98a50', p: [0, .1, 0], r: [90, 0, 0], seg: 36, tseg: 8 });
    blob(k, ([x, y, z]) => { const r = 1 + .02 * sin(Math.atan2(x, z) * 5); return [x * .6 * r, .1 + (y > 0 ? .18 + y * .46 : .18 + max(y, -.9) * .2), z * .6 * r]; }, { c: '#e8a04c', c2: '#d9822e', m: 'gloss', seg: 36, tc: '#ffe0a3', tint: (x, y) => 1 - ss(.12, .34, y) });

    for (let i = 0; i < 34; i++) { const a = i * 2.4, r = .06 + Math.sqrt(i / 34) * .4, x = sin(a) * r, z = cos(a) * r, n = Math.sqrt(1 - (r / .6) ** 2); k.at({ p: [x, .283 + n * .46, z], r: [Math.atan2(z / .36, n / .46) / D, 0, -Math.atan2(x / .36, n / .46) / D] }, () => k.ball([.017, .01, .03], { c: '#fff0cc', p: [0, 0, 0], r: [0, i * 50, 0], seg: 6 })); }
  },
  run(k) {
    // 결승선으로 전력 질주
    k.box(1.6, .08, .82, { c: '#d9543c', c2: '#f07654', p: [0, .04, 0], b: .035 }); [-.33, 0, .33].forEach(z => k.box(1.54, .012, .035, { c: 'white', p: [0, .082, z], b: .004, seg: 1 }));
    for (let i = 0; i < 10; i++) k.box(.075, .012, .08, { c: i % 2 ? '#2b2f45' : 'white', p: [.52, .086, -.36 + i * .08], b: 0 }), k.box(.075, .012, .08, { c: i % 2 ? 'white' : '#2b2f45', p: [.595, .086, -.36 + i * .08], b: 0 });
    k.at({ p: [-.06, .3, 0], r: [0, 58, 0] }, () => k.at({ r: [20, 0, 0] }, () => lite(k, 12, () => doll(k, { hairStyle: 'pony', top: '#2f8fe8', pants: '#ffc21a', sock: 'skin', sleeve: 'skin', shoes: '#e8453c', hair: '#3b2a2a', mouth: 'open', headR: [-14, -8, 0], legs: [[-84, 46], [52, 40]], arms: [[62, 10, -88], [-70, 10, -78]] }))));
    // 가슴에 닿는 결승 테이프
    k.both(s => { k.cyl(.035, .04, .86, { c: '#8e63d6', c2: '#b79cff', m: 'gloss', p: [.5, .5, .4 * s], seg: 10 }); k.ball(.055, { c: '#ffc21a', m: 'gloss', p: [.5, .95, .4 * s], seg: 10 }); k.box(.04, .16, .1, { c: '#ff3f5f', p: [.47, .66, .33 * s], r: [0, 0, 12], b: 0 }); k.tube([[.5, .74, .4 * s], [.46, .72, .28 * s], [.36, .69, .14 * s], [.33, .68, 0]], .045, { c: '#ff3f5f', m: 'gloss', seg: 8, tseg: 10, caps: false }); });
    // 먼지와 속도선
    [[-.62, .16, .1, .13], [-.76, .13, -.02, .1], [-.54, .13, -.14, .09], [-.7, .3, .04, .07]].forEach(([x, y, z, r]) => k.ball(r, { c: '#e6cfae', c2: '#fff6e6', p: [x, y, z], seg: 12 }));
    [[.6, .36, .16], [.84, .5, -.08], [1.08, .42, .1], [1.3, .3, -.1]].forEach(([y, l, z]) => loft(k, [[-.62 - l, y, z, .008], [-.7, y, z, .028], [-.52, y, z, .032]], { c: '#2fa8ea', c2: '#8fd8ff', m: 'gloss', seg: 8, tseg: 6 }));
  },
  fun(k) {
    k.at({ r: [0, -10, 0] }, () => {
    // 롤러코스터 꼭대기에서 와아아!
    k.lathe([[0, 0], [1.02, 0], [1.06, .04], [.96, .1], [0, .11]], { c: '#4fae48', c2: '#93dc5c', sharp: true, seg: 32, s: [1.08, 1, .5] });
    const Y = x => .3 + .62 * Math.exp(-((x + .28) ** 2) / .36), dY = x => (Y(x + .01) - Y(x - .01)) / .02, xs = [...Array(13).keys()].map(i => -1.12 + i * 2.24 / 12);
    k.both(s => k.tube(xs.map(x => [x, Y(x), .2 * s]), .04, { c: '#e2302c', c2: '#ff5a4a', m: 'gloss', seg: 8, tseg: 30 })); k.tube(xs.map(x => [x, Y(x) - .13, 0]), .05, { c: '#ffb80f', m: 'gloss', seg: 8, tseg: 26 });
    for (let i = 0; i < 11; i++) { const x = -1.02 + i * .204, a = Math.atan(dY(x)) / D; k.at({ p: [x, Y(x) - .06, 0], r: [0, 0, a] }, () => k.box(.06, .05, .44, { c: '#ffd257', p: [0, .02, 0], b: 0 })); }
    [-.86, -.3, .28, .82].forEach(x => k.both(s => k.tube([[x, .08, .3 * s], [x, Y(x) - .1, .06 * s]], .036, { c: '#4a7fd8', c2: '#8fc4ff', seg: 7, tseg: 2, caps: false })));
    // 기차 칸과 두 아이 (두 팔 번쩍)
    k.at({ p: [.02, Y(.02) - .02, 0], r: [0, 0, -17] }, () => {
      loft(k, [[-.66, .22, 0, .3, .17], [-.2, .22, 0, .31, .17], [.3, .22, 0, .3, .17], [.56, .19, 0, .2, .12]], { c: '#1f74d8', c2: '#5cb8ff', m: 'gloss', n: 3.4, end: .5, seg: 22, tseg: 9 });
      k.box(.94, .04, .5, { c: '#173f8a', p: [-.18, .375, 0], b: .018 }); k.tube([[-.7, .4, .26], [.2, .4, .27], [.36, .39, 0], [.2, .4, -.27], [-.7, .4, -.26]], .035, { c: '#ffc21a', m: 'gloss', seg: 7, tseg: 24 });
      k.at({ p: [.67, .2, 0], r: [0, 90, 0] }, () => k.star(.12, .05, { c: '#ffd23f', m: 'gloss', b: .014 })); k.both(s => [-.42, .28].forEach(x => { k.cyl(.1, .1, .07, { c: '#3a3540', p: [x, .05, .24 * s], r: [90, 0, 0], seg: 14 }); k.ball([.045, .045, .05], { c: '#ffc21a', p: [x, .05, .26 * s], seg: 8 }); }));
      const P = (x, y, ry, o) => k.at({ p: [x, y, 0], r: [0, 0, 17] }, () => k.at({ r: [0, ry, 0], s: .76 }, () => lite(k, 10, () => { doll(k, { legs: [null, null], arms: [null, null], eyes: 'happy', mouth: 'open', headR: [-10, 0, 0], ...o }); k.both(s => { k.tube([[.17 * s, .64, 0], [.42 * s, .84, .02], [.5 * s, 1.16, .02], [.52 * s, 1.36, .02]], .062, { c: o.top, seg: 8, tseg: 9 }); k.ball([.075, .09, .06], { c: o.skin || 'skin', p: [.525 * s, 1.44, .02], seg: 10 }); }); })));
      P(.16, .06, 58, { hairStyle: 'pony', top: '#ff6f9f', hair: '#7a4326' }); P(-.48, .16, 58, { top: '#46b95b', hair: '#2f2630', skin: '#eab88c' });
    });
    [[1.3, .34, .1], [1.62, .4, .1], [1.94, .28, .1]].forEach(([y, l, z]) => loft(k, [[-.86 - l, y + l * .3, z, .008], [-.94, y + .02, z, .028], [-.8, y - .03, z, .03]], { c: '#2fa8ea', c2: '#8fd8ff', m: 'gloss', seg: 8, tseg: 6 }));
    });
  },
  /* ---------- 3 ---------- */
  cub(k) {
    lite(k, 15, () => animal(k, { c: '#a9683a', belly: '#f3cf9c', pose: 'sit', ear: 'round', earIn: '#e8a878', tail: 'puff', head: 1.12, snout: .07, feet: '#8f5530', nose: '#3b2a2a', mouth: 'none', onHead: k => { [-1, 0, 1].forEach(i => k.cone(.03, .13, { c: '#a9683a', p: [i * .035, .36, .04], r: [20, 0, -i * 24], seg: 8 })); k.both(s => k.ring(.028, .01, { c: 'ink', arc: 180, r: [0, 0, 180], p: [.028 * s, -.105, .457], seg: 10, tseg: 6 })); } }));
    // 꿀단지
    k.at({ p: [0, .04, .42], s: .92 }, () => {
      k.lathe([[0, 0], [.15, 0], [.21, .1], [.2, .24], [.15, .31], [.17, .35], [.13, .35], [0, .32]], { c: '#e8542f', c2: '#ff8a4c', m: 'gloss', seg: 22 });
      k.ball([.15, .06, .15], { c: '#ffc21a', m: 'gloss', p: [0, .35, 0], seg: 14 }); [[.3, .12], [-.35, .07], [1.0, .06]].forEach(([a, l]) => k.at({ r: [0, a * 57, 0] }, () => k.cap(.035, .1 + l, { c: '#ffb80f', m: 'gloss', p: [0, .34 - l / 2, .175], r: [-8, 0, 0], seg: 8 })));
    });
    k.both(s => { k.tube([[.22 * s, .56, .1], [.34 * s, .4, .26], [.21 * s, .26, .44]], .075, { c: '#a9683a', seg: 8, tseg: 8 }); k.ball([.08, .075, .08], { c: '#8f5530', p: [.2 * s, .24, .46], seg: 10 }); });
  },
  tub(k) {
    tubShape(k, '#ff8fae', '#ffc0d0');
    foam(k, .56); duck(k, { p: [.22, .86, .16], r: [0, 30, 0], s: .34 });
    // 수도꼭지
    k.tube([[-.84, .62, 0], [-.92, .8, 0], [-.9, 1.02, 0], [-.74, 1.1, 0], [-.6, 1.04, 0], [-.58, .94, 0]], .045, { c: '#f2a414', c2: '#ffd23f', m: 'gloss', tseg: 24 }); k.cap(.03, .24, { c: '#ffcf2e', m: 'gloss', p: [-.93, .92, 0], r: [90, 0, 0], seg: 8 }); k.both(s => k.ball(.045, { c: '#39a5ea', m: 'gloss', p: [-.93, .92, .13 * s], seg: 10 }));
  },
  cup(k) {
    k.lathe([[0, .0], [.28, .0], [.3, .03], [.52, .07], [.68, .13], [.68, .16], [.5, .11], [.3, .07], [0, .07]], { c: '#ffb01f', c2: '#ffdc5a', m: 'gloss', seg: 40 });
    k.at({ p: [0, .08, 0] }, () => {
      k.lathe([[0, .0], [.2, .0], [.21, .05], [.3, .1], [.44, .28], [.49, .55], [.52, .62], [.49, .63], [.45, .55], [.4, .36], [0, .3]], { c: '#12a59f', c2: '#5fe0cf', m: 'gloss', seg: 36 });
      k.ring(.5, .034, { c: '#ffdc5a', m: 'gloss', p: [0, .62, 0], r: [90, 0, 0], seg: 36, tseg: 8 }); k.cyl(.45, .45, .03, { c: '#c9702a', m: 'gloss', p: [0, .53, 0], seg: 30 });
      k.tube([[.46, .5, 0], [.62, .54, 0], [.71, .42, 0], [.63, .26, 0], [.42, .2, 0]], .045, { c: '#12a59f', c2: '#12a59f', m: 'gloss', tseg: 22 });
      k.spin(9, i => k.at({ p: [0, .36, .452], r: [16, 0, 0] }, () => k.ball([.055, .055, .022], { c: i % 2 ? '#ffdc5a' : 'white', m: 'gloss', seg: 12 })));
      steam(k, 0, .66, 0, .34, .05, .036);
    });
    k.at({ p: [.36, .17, .5], r: [0, 24, 0] }, () => { k.cap(.022, .4, { c: '#b9c4d2', c2: '#b9c4d2', m: 'gloss', r: [0, 0, 90], p: [.05, 0, 0], seg: 8 }); k.ball([.1, .03, .065], { c: '#d5deea', m: 'gloss', p: [-.18, .005, 0], seg: 14 }); });
  },
  pup(k) {
    lite(k, 15, () => animal(k, { c: '#ffe0b0', belly: '#fff8ec', pose: 'sit', ear: 'flop', earC: '#a35f2f', tail: 'curl', tailC: '#a35f2f', head: 1.16, feet: '#fff8ec', nose: '#3b2a2a', mouth: 'open', eyeScale: 1.2, onBody: k => k.ball([.16, .17, .1], { c: '#b87340', p: [.17, .08, -.16] }), onHead: k => {
      k.at({ p: onHead(26, 8, .865), r: [-8, 26, 0] }, () => k.ball([.155, .17, .055], { c: '#b87340', r: [0, 0, -14] }));
      k.ball([.045, .075, .02], { c: '#ff7d92', m: 'gloss', p: [0, -.235, .37], r: [16, 0, 0] });
      k.ring(.2, .045, { c: '#e8352f', m: 'gloss', p: [0, -.28, -.05], r: [90, 0, 0] }); k.cyl(.06, .06, .025, { c: '#ffc21a', m: 'gloss', p: [0, -.36, .19], r: [78, 0, 0], seg: 14 });
    } }));
    k.at({ p: [.05, .06, .56], r: [0, 16, 0] }, () => { k.cap(.045, .4, { c: '#ffeccb', c2: '#fffdf6', r: [0, 0, 90] }); k.both(s => k.both(q => k.ball(.065, { c: '#ffe7bf', c2: '#fffdf6', p: [.2 * s, 0, .05 * q], seg: 12 }))); });
  },
  ship(k) {
    k.at({ r: [0, -24, 0] }, () => {
      const O = (L, W, y, back = L) => { const v = []; for (let j = 0; j < 36; j++) { const a = j / 36 * PI * 2, u = cos(a), w = u > 0 ? Math.pow(1 - Math.pow(u, 1.9), .9) : Math.pow(1 - Math.pow(-u, 5), .5); v.push([u > 0 ? u * L : u * back, y(u), sign(sin(a)) * w * W]); } return v; };
      const deck = (y0, y1, a, b, c, c2) => { const A = O(a[0], a[1], u => y0 + (a[2] || 0) * max(0, u) ** 2, a[3]), B = O(b[0], b[1], u => y1 + (b[2] || 0) * max(0, u) ** 2, b[3]); skin(k, [[[0, y1, 0]], B, B, A, A, [[0, y0, 0]]], { c, c2, m: 'gloss' }); };
      deck(.1, .26, [.78, .25, 0, .74], [.86, .29, .03, .78], '#c9282a', '#f04c40'); deck(.26, .56, [.86, .295, .03, .78], [1.02, .35, .16, .84], '#1f5fc0', '#3f8fe8'); deck(.555, .62, [1.035, .365, .165, .855], [1.05, .37, .175, .86], '#fff3df', 'white');
      k.box(1.1, .2, .46, { c: '#ffeccf', c2: 'white', p: [-.16, .7, 0], b: .06 }); k.box(.78, .18, .38, { c: '#ffeccf', c2: 'white', p: [-.2, .88, 0], b: .05 }); k.box(.3, .18, .34, { c: '#ffeccf', c2: 'white', p: [.08, 1.04, 0], b: .05 });
      k.both(s => { for (let i = 0; i < 7; i++) k.box(.09, .08, .02, { c: '#2f8fe8', c2: '#7fd0ff', m: 'gloss', p: [-.6 + i * .145, .71, .232 * s], b: .008, seg: 1 }); for (let i = 0; i < 4; i++) k.box(.09, .07, .02, { c: '#2f8fe8', c2: '#7fd0ff', m: 'gloss', p: [-.48 + i * .15, .89, .192 * s], b: .008, seg: 1 }); [-.55, -.28, 0, .27].forEach(x => { const z = .325; k.at({ p: [x, .42, z * s] }, () => { k.ring(.05, .014, { c: '#ffd23f', m: 'gloss', seg: 14, tseg: 5 }); k.ball([.045, .045, .014], { c: '#8fd8ff', m: 'gloss', seg: 10 }); }); }); });
      k.box(.02, .08, .28, { c: '#2f8fe8', m: 'gloss', p: [.232, 1.05, 0], b: .006, seg: 1 });
      [[-.44, 0], [-.16, .02]].forEach(([x]) => k.at({ p: [x, 1.12, 0], r: [0, 0, 8] }, () => { k.cyl(.1, .115, .4, { c: '#e2342f', c2: '#ff6050', m: 'gloss', seg: 18 }); k.cyl(.107, .107, .08, { c: 'white', p: [0, .06, 0], seg: 18 }); k.cyl(.108, .104, .08, { c: '#33304a', p: [0, .18, 0], seg: 18 }); }));
      [[-.52, 1.42, .1], [-.63, 1.52, .13], [-.8, 1.6, .1]].forEach(([x, y, r]) => k.ball(r, { c: '#b9cde6', c2: '#f3f8fe', p: [x, y, 0], seg: 12 }));
      k.cyl(.014, .018, .4, { c: '#8a5a3a', p: [.6, .95, 0], seg: 8 }); k.slab([[0, 0], [-.2, -.07], [0, -.15]], .02, { c: '#ffc21a', p: [.6, 1.14, 0], b: .005 });
    });
    // 바다
    k.lathe([[0, 0], [1.02, 0], [1.06, .06], [1.02, .15], [0, .15]], { c: '#1277cf', c2: '#45b4f2', m: 'gloss', sharp: true, seg: 40, s: [1, 1, .72] });
    k.spin(12, i => k.at({ p: [0, .13, .0] }, () => { const a = i * 30 * D, z = 1 / Math.sqrt(sin(a) ** 2 + (cos(a) / .7) ** 2); k.ball([.17, .06, .09], { c: '#45b4f2', c2: '#d5f3ff', m: 'gloss', p: [0, 0, z * .94], seg: 12 }); }));
    [[.72, .4, .14], [.84, .28, .1], [.56, .5, .09]].forEach(([x, z, r]) => k.ball([r * 1.2, r * .7, r], { c: '#bfe6fb', c2: 'white', p: [x, .17, z], seg: 12 }));
  },
  shell(k) {
    k.lathe([[0, 0], [.66, 0], [.7, .04], [.56, .1], [.3, .14], [0, .15]], { c: '#e9bd76', c2: '#ffe3a6', s: [1, 1, .74], seg: 36 });
    k.at({ p: [-.04, .09, 0], r: [-14, 0, 5] }, () => {
      scallop(k, .92, .24, { c: '#ff5f8f', c2: '#ffb3c6', tc: '#fff0ea', bands: 1 }); k.at({ r: [0, 180, 0], p: [0, 0, -.01] }, () => scallop(k, .9, .16, { c: '#ff7ba0', c2: '#ffc4d2', tc: '#fff0ea', bands: 1 }));
      k.both(s => k.slab([[0, -.02], [.24 * s, -.0], [.18 * s, .17], [0, .16]], .1, { c: '#ff5f8f', c2: '#ff8fae', b: .02 }));
    });
    // 불가사리 + 작은 소라
    k.at({ p: [.42, .13, .3], r: [-62, 0, 14] }, () => { k.fan(5, () => loft(k, [[0, 0, 0, .06, .05], [0, .1, 0, .05, .04], [0, .19, 0, .022, .02]], { c: '#ff8a1f', c2: '#ffb347', up: [0, 0, 1], seg: 10, tseg: 6 })); k.fan(5, () => k.ball(.014, { c: '#fff0c8', p: [0, .08, .042], seg: 6 })); k.ball(.018, { c: '#fff0c8', p: [0, 0, .05], seg: 6 }); });
    k.at({ p: [-.46, .1, .3], r: [0, 0, 62] }, () => [[.1, 0], [.085, .08], [.065, .15], [.045, .21], [.025, .26]].forEach(([r, y], i) => k.ball([r, r * .7, r], { c: i % 2 ? '#fff0dc' : '#b78be0', m: 'gloss', p: [0, y, 0], seg: 12 })));
  },
  shoe(k) {
    k.at({ r: [0, -22, 0] }, () => {
      const ringAt = (y, x0, x1, w, n = 2.4, lift = 0) => { const v = []; for (let j = 0; j < 32; j++) { const a = j / 32 * PI * 2, cx = (x0 + x1) / 2, L = (x1 - x0) / 2, u = sign(cos(a)) * abs(cos(a)) ** (2 / n), q = sign(sin(a)) * abs(sin(a)) ** (2 / n); v.push([cx + u * L, y + lift * max(0, u) ** 3, q * w * (1 + .1 * u)]); } return v; };
      const st = (rows, o) => skin(k, rows.reverse(), { m: 'matte', ...o });
      // 밑창
      st([[[0, 0, 0]], ringAt(0, -.74, .8, .27, 2.6, .07), ringAt(.0, -.76, .84, .29, 2.6, .07), ringAt(.05, -.78, .87, .31, 2.6, .06), ringAt(.16, -.77, .87, .31, 2.6, .05), ringAt(.19, -.75, .84, .29, 2.6, .05), [[0, .19, 0]]], { c: '#ffe9cc', c2: 'white', m: 'gloss' });
      st([ringAt(.075, -.785, .876, .317, 2.6, .06), ringAt(.075, -.79, .882, .32, 2.6, .06), ringAt(.115, -.79, .882, .32, 2.6, .055), ringAt(.115, -.785, .876, .317, 2.6, .055)], { c: '#2f8fe8', m: 'gloss' });
      // 갑피: 위로 갈수록 앞이 뒤로 물러남
      st([ringAt(.17, -.72, .8, .27), ringAt(.26, -.74, .78, .285), ringAt(.36, -.735, .66, .275), ringAt(.45, -.72, .47, .25), ringAt(.54, -.71, .27, .225), ringAt(.64, -.71, .1, .205), ringAt(.74, -.73, -.0, .2), ringAt(.8, -.75, -.03, .2), ringAt(.82, -.72, -.06, .175), ringAt(.76, -.68, -.09, .15), ringAt(.6, -.62, -.1, .14), [[-.38, .5, 0]]], { c: '#e02f2f', c2: '#ff5a4a' });
      st([ringAt(.6, -.66, -.06, .165), [[-.36, .63, 0]]], { c: '#7a1f2a' });
      // 앞코, 뒤꿈치, 옆 줄무늬
      blob(k, ([x, y, z]) => [.48 + max(x, -.3) * .345, .18 + max(0, y) * .245 - max(0, x) * .02, z * .3], { c: '#ffe9cc', c2: 'white', m: 'gloss', seg: 24 });
      k.box(.09, .34, .22, { c: '#2f8fe8', c2: '#5fb4ff', p: [-.73, .58, 0], b: .04, r: [0, 0, 4] });
      k.both(s => k.both(q => k.at({ p: [-.21 + q * .085, .38, .262 * s], r: [-7 * s, 0, 24] }, () => k.box(.075, .32, .03, { c: 'white', b: .012 }))));
      // 혀와 끈
      k.at({ p: [.17, .66, 0], r: [0, 0, 47] }, () => k.box(.075, .5, .23, { c: '#ff8a7a', c2: '#ffb0a4', b: .035 }));
      for (let i = 0; i < 4; i++) { const t = i / 3, x = .4 - t * .31, y = .5 + t * .26; k.tube([[x - .06, y - .1, .2 - t * .02], [x + .015, y + .015, .1], [x + .025, y + .03, 0], [x + .015, y + .015, -.1], [x - .06, y - .1, -.2 + t * .02]], .026, { c: 'white', seg: 8, tseg: 12 }); }
      k.at({ p: [.12, .8, 0] }, () => { k.both(s => { k.at({ p: [.02, .01, .1 * s], r: [50 * s, 0, 0] }, () => k.ring(.085, .02, { c: 'white', r: [0, 90, 0], s: [1, 1.25, 1], seg: 16, tseg: 6 })); k.tube([[0, 0, .02 * s], [.08, -.03, .1 * s], [.1, -.14, .17 * s]], .018, { c: 'white', seg: 6, tseg: 8 }); }); k.ball(.035, { c: 'white', seg: 10 }); });
    });
  },
  chick(k) {
    const Y = { c: '#ffb31a', c2: '#ffe04a' };
    blob(k, ([x, y, z]) => { const w = 1 + .02 * sin(x * 17) * sin(y * 15 + 1) * sin(z * 16); return [x * .44 * w, .5 + y * .4 * w, (z * .42 - max(0, -z) * .06) * w]; }, { ...Y, seg: 28 });
    k.ball([.27, .25, .1], { c: '#ffe98a', c2: '#fff0a8', p: [0, .42, .345] });
    k.at({ p: [0, .98, .06] }, () => {
      k.ball([.36, .34, .34], { ...Y, seg: 28 }); face(k, { nose: null, mouth: 'none', scale: 1.3, gap: 27, el: 5, blush: '#ff8f6a' });
      k.at({ p: [0, -.05, .33], s: 1.25 }, () => { k.cone(.085, .17, { c: '#ff7a14', c2: '#ff9a3c', m: 'gloss', p: [0, .025, .06], r: [84, 0, 0], s: [1.1, 1, .62], seg: 14 }); k.cone(.06, .11, { c: '#e8620c', m: 'gloss', p: [0, -.03, .035], r: [104, 0, 0], s: [1.1, 1, .5], seg: 12 }); });
      [-1, 0, 1].forEach(i => k.at({ p: [0, .32, -.02], r: [-8, 0, -i * 26] }, () => k.ball([.035, .11, .035], { ...Y, p: [0, .06, 0], seg: 8 })));
    });
    k.both(s => k.at({ p: [.42 * s, .56, .0], r: [0, 0, 34 * s] }, () => { loft(k, [[0, .1, 0, .1, .05], [0, -.05, 0, .15, .06], [0, -.2, -.02, .12, .05], [0, -.31, -.06, .04, .03]], { c: '#ff9f10', c2: '#ffcf30', up: [1, 0, 0], seg: 12, tseg: 10 }); }));
    k.cone(.16, .34, { ...Y, p: [0, .5, -.42], r: [-48, 0, 0], seg: 14 });
    k.both(s => k.at({ p: [.17 * s, .03, .1] }, () => { k.cyl(.035, .035, .16, { c: '#ff7a14', p: [0, .06, -.02], seg: 8 }); [-28, 0, 28].forEach(a => k.at({ r: [0, a, 0] }, () => k.cap(.033, .2, { c: '#ff7a14', p: [0, 0, .08], r: [90, 0, 0], seg: 8 }))); }));
  },
  cheese(k) {
    const H = .62, tip = [-.86, .0], B = [.62, 0], C = [.36, .86];
    k.at({ r: [0, -8, 0], p: [0, 0, .3] }, () => {
      const sh = s => { s.moveTo(...tip); s.lineTo(...B); s.quadraticCurveTo(.68, .5, ...C); s.closePath(); };
      k.slab(sh, H, { c: '#ffb428', p: [0, H / 2, 0], r: [-90, 0, 0], b: .035 });
      k.slab(sh, .05, { c: '#ffdc52', p: [0, H - .005, 0], r: [-90, 0, 0], b: .02, s: [.985, .985, 1] });
      // 껍질
      k.slab(s => { s.moveTo(.6, -.015); s.quadraticCurveTo(.665, .5, .345, .875); s.lineTo(.42, .9); s.quadraticCurveTo(.76, .52, .69, -.015); s.closePath(); }, H + .03, { c: '#e8622a', c2: '#ff8a3c', p: [0, H / 2 + .005, 0], r: [-90, 0, 0], b: .02 });
      // 구멍 (아래 밝고 위 어두워서 파인 듯 보임)
      const disc = (r, z, c, c2, p, rot) => k.at({ p, r: rot }, () => skin(k, [[[0, 0, z]], Array.from({ length: 20 }, (_, j) => [sin(j / 10 * PI) * r, cos(j / 10 * PI) * r, z * .8]), Array.from({ length: 20 }, (_, j) => [sin(j / 10 * PI) * r * 1.03, cos(j / 10 * PI) * r * 1.03, 0])], { c, c2 }));
      const hole = (x, y, r) => { disc(r * 1.12, .026, '#ffe272', '#ffe272', [x, y, .008]); disc(r, .032, '#ffa412', '#c76a08', [x, y - .004, .008]); };
      [[-.42, .3, .085], [-.14, .44, .1], [.1, .2, .13], [.38, .42, .12], [.42, .12, .06], [-.22, .13, .06], [-.6, .16, .045]].forEach(h => hole(...h));
      const L = Math.hypot(1.22, .86); k.at({ p: [tip[0], 0, 0], r: [0, Math.atan2(.86, 1.22) / D, 0] }, () => k.at({ r: [0, 180, 0] }, () => [[-.4, .3, .08], [-.75, .42, .11], [-1.05, .2, .12], [-1.25, .45, .08]].forEach(h => hole(...h))));
      [[-.2, -.2, .09], [.14, -.16, .07], [.26, -.46, .1], [-.42, -.13, .05]].forEach(([x, z, r]) => { disc(r * 1.12, .02, '#fff0a0', '#fff0a0', [x, H + .018, z], [-90, 0, 0]); disc(r, .024, '#e8950f', '#f2ab24', [x, H + .018, z], [-90, 0, 0]); });
    });
  },
  chair(k) {
    const w = { c: '#b06a34', c2: '#d99350' }, d = { c: '#8f5228', c2: '#b06a34' };
    k.box(.96, .1, .9, { c: '#c47a3e', c2: '#e8a860', p: [0, .62, .02], b: .045 }); k.box(.8, .03, .74, { c: '#eab26c', p: [0, .665, .03], b: .012 });
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([x, z]) => k.at({ p: [x * .37, .3, z * .35], r: [z * -5, 0, x * 5] }, () => k.lathe([[0, -.31], [.045, -.31], [.05, -.2], [.07, -.08], [.05, .02], [.045, .06], [.07, .1], [.065, .28], [0, .3]], { ...w, seg: 14 })));
    k.both(s => { k.cap(.032, .76, { ...d, p: [.4 * s, .24, 0], r: [90, 0, 0], seg: 8 }); }); k.cap(.032, .8, { ...d, p: [0, .24, 0], r: [0, 0, 90], seg: 8 });
    k.at({ p: [0, .64, -.38], r: [-9, 0, 0] }, () => {
      k.both(s => k.lathe([[0, 0], [.055, 0], [.06, .2], [.045, .3], [.055, .5], [.05, .85], [0, .86]], { ...w, p: [.4 * s, 0, 0], seg: 14 }));
      [-.2, 0, .2].forEach(x => k.lathe([[0, .0], [.028, 0], [.045, .28], [.045, .42], [.028, .74], [0, .75]], { ...w, p: [x, 0, 0], seg: 10 }));
      k.slab(s => { s.moveTo(-.52, .72); s.quadraticCurveTo(0, .64, .52, .72); s.bezierCurveTo(.58, .86, .54, 1.0, .46, .98); s.quadraticCurveTo(0, 1.16, -.46, .98); s.bezierCurveTo(-.54, 1.0, -.58, .86, -.52, .72); }, .1, { c: '#c47a3e', c2: '#eab26c', b: .035 });
      [1, -1].forEach(s => k.heart(.17, .03, { c: '#e2433a', m: 'gloss', p: [0, .885, .05 * s], b: .01 }));
    });
  },
  peach(k) {
    blob(k, ([x, y, z]) => { const az = Math.atan2(x, z), c = Math.exp(-((az / .2) ** 2)), t = y > 0 ? y : 0, r = 1 - .11 * c * Math.sqrt(max(0, 1 - y * y * .9)); return [x * .6 * r, .55 + y * .54 - .09 * Math.exp(-((x * x + z * z) / .06)) * (y > 0 ? 1 : 0), z * .58 * r]; }, { c: '#ffb765', c2: '#ff6d78', seg: 40, tc: '#ff3f68', tint: (x, y, z) => .75 * ss(-.2, .6, x + (y - .5) * .7) });
    k.tube([[0, .98, 0], [.0, 1.08, -.01], [.05, 1.2, -.03]], .034, { c: '#7a4a2c' });
    k.at({ p: [.02, 1.07, 0], r: [-26, 18, -66] }, () => { k.leaf(.52, .24, .045, { c: '#2f9a45', c2: '#86d653', b: .015 }); k.box(.014, .42, .05, { c: '#c9ef8f', p: [0, .22, 0], b: .004, seg: 1 }); }); k.at({ p: [0, 1.06, 0], r: [-20, -20, 62] }, () => { k.leaf(.38, .19, .045, { c: '#2f9a45', c2: '#86d653', b: .015 }); k.box(.012, .3, .05, { c: '#c9ef8f', p: [0, .16, 0], b: .004, seg: 1 }); });
    // 반쪽과 씨
    k.at({ p: [.56, .27, .4], r: [58, 26, 0] }, () => { k.dome([.3, .28, .29], { c: '#ff6d78', c2: '#ffa86a', r: [180, 0, 0], seg: 24 }); k.cyl(.295, .3, .02, { c: '#ffd76a', p: [0, .005, 0], seg: 28, s: [1, 1, .97] }); k.ring(.15, .035, { c: '#ff9a6a', p: [0, .008, 0], r: [90, 0, 0], s: [1, 1, .35], seg: 20, tseg: 6 }); k.ball([.095, .07, .12], { c: '#8f3f2a', c2: '#c4664a', p: [0, .03, 0], seg: 14 }); });
  },
  three(k) {
    const O = { c: '#f24450', m: 'gloss', seg: 14, tseg: 22 };
    k.at({ p: [0, .16, -.2] }, () => { k.tube([[-.34, 1.12, 0], [-.1, 1.32, 0], [.22, 1.26, 0], [.32, 1.02, 0], [.18, .8, 0], [-.06, .73, 0]], .13, O); k.tube([[-.06, .73, 0], [.24, .66, 0], [.4, .4, 0], [.26, .12, 0], [-.08, .06, 0], [-.38, .26, 0]], .13, O); });
    k.lathe([[0, 0], [.84, 0], [.88, .04], [.84, .1], [0, .1]], { c: '#3aa7e8', c2: '#8fdcff', m: 'gloss', sharp: true, s: [1, 1, .66], seg: 36 });
    [-.52, 0, .52].forEach((x, i) => duck(k, { p: [x, .1, .28 - abs(x) * .12], r: [0, 22 - i * 12, 0], s: .46 }));
  },
  /* ---------- 4 ---------- */
  thumb(k) {
    const S = { c: '#f59a62', c2: '#ffc08c', seg: 16 };
    k.at({ r: [0, 14, 0] }, () => {
      loft(k, [[-.3, .42, 0, .24, .25], [0, .42, 0, .26, .36], [.24, .42, -.02, .22, .35]], { ...S, n: 2.8, seg: 24 });
      // 엄지
      loft(k, [[.0, .55, .0, .17, .2], [-.04, .82, .0, .145, .15], [-.05, 1.02, .0, .13, .135], [-.1, 1.22, .0, .135, .135], [-.15, 1.33, .0, .11, .11]], { ...S, up: [1, 0, 0], tseg: 18 });
      k.ball([.06, .1, .03], { c: '#ffe3cf', m: 'gloss', p: [-.12, 1.26, -.122], r: [8, 0, 10], seg: 12 });
      // 접은 네 손가락
      [.67, .5, .335, .175].forEach((y, i) => { const L = [0, .02, 0, -.05][i]; loft(k, [[.28 + L, y, -.08, .08, .085], [.4 + L, y, .06, .095, .092], [.3 + L, y - .005, .235, .1, .092], [.08, y - .01, .275, .1, .09], [-.08, y - .015, .24, .085, .08]], { ...S, seg: 12, tseg: 18 }); });
      // 소매
      k.at({ p: [-.44, .42, 0], r: [0, 0, 90] }, () => { k.cyl(.3, .3, .2, { c: '#fff1dc', seg: 28 }); k.ring(.285, .03, { c: 'white', p: [0, .1, 0], r: [90, 0, 0], tseg: 6 }); k.ring(.285, .03, { c: 'white', p: [0, -.1, 0], r: [90, 0, 0], tseg: 6 }); k.lathe([[0, .1], [.31, .1], [.34, .14], [.36, .4], [.33, .44], [0, .44]], { c: '#1f86ea', c2: '#1f86ea', sharp: true }); k.ball(.045, { c: '#ffc21a', m: 'gloss', p: [0, 0, .3], seg: 12 }); });
    });
  },
  bath(k) {
    lite(k, 17, () => tubShape(k, '#2f8fe8', '#7fd0ff'));
    k.at({ p: [.02, .22, -.02], s: .98 }, () => lite(k, 11, () => animal(k, { c: '#e0a060', belly: '#fff3dc', pose: 'sit', ear: 'flop', earC: '#9c5a2c', tail: 'none', eyes: 'happy', nose: '#3b2a2a', head: 1.1, onHead: k => [[0, .36, .04, .15], [-.14, .32, .06, .11], [.14, .33, .02, .12], [.03, .49, .02, .1], [-.02, .36, -.12, .13]].forEach(([x, y, z, r]) => k.ball(r, { c: '#a9def8', c2: 'white', m: 'gloss', p: [x, y, z] })) })));
    lite(k, 9, () => foam(k, .5)); k.both(s => k.ball([.1, .07, .1], { c: '#fff3dc', p: [.3 * s, .75, .5], seg: 12 }));
    // 샤워기
    k.tube([[-.84, .62, 0], [-.92, .8, 0], [-.92, 1.3, 0], [-.82, 1.5, 0], [-.62, 1.52, 0]], .036, { c: '#c0ccda', m: 'gloss', seg: 8, tseg: 20 }); k.at({ p: [-.56, 1.46, 0], r: [0, 0, 24] }, () => { k.cyl(.05, .15, .1, { c: '#c0ccda', c2: 'white', m: 'gloss', seg: 18 }); [[-.08, 0], [0, .06], [.08, -.02], [0, -.07]].forEach(([x, z], i) => k.cap(.017, .26 + i % 2 * .12, { c: '#3fb0f0', m: 'gloss', p: [x, -.15 - i % 2 * .06, z], seg: 8 })); });
  },
  teeth(k) {
    const top = u => .92 - .1 * (1 - u * u) , bot = u => .92 - .8 * Math.pow(max(0, 1 - Math.pow(abs(u), 2.3)), .62), Z = u => .26 * (1 - u * u);
    // 입 안
    skin(k, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => i / 4 - 1).map(u => [[u * .72, top(u), Z(u) - .08], [u * .72, (top(u) + bot(u)) / 2, Z(u) - .14], [u * .72, bot(u), Z(u) - .08], [u * .72, bot(u), Z(u) - .24], [u * .72, top(u), Z(u) - .24]].reverse()), { c: '#7a1230', c2: '#a01c40' });
    k.ball([.34, .2, .14], { c: '#ff5f7a', c2: '#ff8a9a', m: 'gloss', p: [0, .32, .1] });
    // 이
    const T = { c: '#e6f1ff', c2: '#ffffff', m: 'gloss', b: .045, seg: 3 };
    [-2.5, -1.5, -.5, .5, 1.5, 2.5].forEach(i => { const u = i * .27, h = [.33, .29, .22][Math.floor(abs(i))], w = [.205, .22, .24][Math.floor(abs(i))]; k.box(w, h, .12, { ...T, p: [u * .74, top(u) - .02 - h / 2, Z(u) - .02], r: [0, u * 38, 0] }); });
    [-1.5, -.5, .5, 1.5].forEach(i => { const u = i * .24; k.box(.185, .2, .11, { ...T, p: [u * .74, bot(u) + .125, Z(u) - .03], r: [0, u * 36, u * 30] }); });
    // 입술
    const lip = [], n = 9; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; lip.push([u * .76, top(u) + .035 + (abs(u) < .3 ? -.03 * (1 - abs(u) / .3) : .02), Z(u) - .02]); } for (let i = n - 1; i > 0; i--) { const u = i / n * 2 - 1; lip.push([u * .76, bot(u) - .02, Z(u) - .01]); }
    k.tube(lip, .082, { c: '#e2365f', c2: '#ff7a96', m: 'gloss', closed: true, tseg: 64, seg: 12 });
    // 반짝
    k.at({ p: [-.13, .68, .36], r: [0, 0, 0] }, () => k.star(.1, .03, { n: 4, inner: .3, c: '#ffd23f', m: 'glow', b: .004 }));
  },
  whale(k) {
    k.at({ p: [0, .06, 0], r: [0, -34, 0] }, () => {
      const R = [.56, .46, .66];
      blob(k, ([x, y, z]) => { const b = max(0, -z); return [x * R[0] * (1 - .3 * b * b), .48 + y * R[1] * (1 - .28 * b * b) + b * b * .06, z * R[2]]; }, { c: '#1f7fdc', c2: '#58b8f5', m: 'gloss', seg: 36, tc: '#eef8ff', tint: (x, y, z) => (1 - ss(.3, .37, y - max(0, z) * .05)) * ss(-.55, -.3, z) });
      // 배 주름
      [-.24, -.12, 0, .12, .24].forEach(x => k.tube([.1, .28, .46, .62, .78].map(q => { const el = -(q * 62 + 14) * D, z = cos(el) * R[2] * Math.sqrt(1 - (x / R[0]) ** 2), y = .48 + sin(el) * R[1] * Math.sqrt(1 - (x / R[0]) ** 2); return [x, y, z]; }), .009, { c: '#9fcdf0', seg: 5, tseg: 10, caps: false }));
      k.at({ p: [0, .48, 0] }, () => { k.both(s => { const a = 47 * D * s, e = 6 * D, p = [R[0] * sin(a) * cos(e), R[1] * sin(e), R[2] * cos(a) * cos(e)]; k.at({ p, r: [-6, 52 * s, 0] }, () => { k.ball([.075, .1, .04], { c: 'black', m: 'gloss' }); k.ball(.027, { c: '#ffffff', m: 'glow', p: [.024, .038, .035], seg: 8 }); }); k.ball([.075, .045, .03], { c: 'blush', p: [R[0] * .8 * s, -.085, R[2] * .58], r: [0, 56 * s, 0], seg: 12 }); }); k.tube([[-.24, -.03, .6], [-.13, -.09, .645], [0, -.11, .655], [.13, -.09, .645], [.24, -.03, .6]], .017, { c: '#184a86', seg: 8, tseg: 14 }); });
      // 꼬리와 지느러미
      loft(k, [[0, .5, -.5, .26, .22], [0, .58, -.74, .17, .14], [0, .74, -.94, .11, .09], [0, .92, -1.0, .09, .07]], { c: '#1f7fdc', c2: '#58b8f5', m: 'gloss' });
      k.both(s => loft(k, [[0, .92, -1.0, .08, .05], [.16 * s, 1.04, -1.04, .14, .05], [.34 * s, 1.1, -1.12, .1, .035], [.46 * s, 1.08, -1.2, .03, .02]], { c: '#1f7fdc', c2: '#58b8f5', m: 'gloss', up: [0, .4, 1], seg: 12 }));
      k.both(s => loft(k, [[.46 * s, .32, .12, .13, .05], [.66 * s, .2, .04, .13, .045], [.8 * s, .12, -.08, .05, .025]], { c: '#1a6cc4', c2: '#3f9fee', m: 'gloss', up: [.5 * s, 1, 0], seg: 12 }));
      // 물줄기
      k.at({ p: [0, .88, .06], s: 1.35 }, () => { const W = { c: '#5cc4f7', c2: '#c9efff', m: 'gloss', up: [0, 0, 1], seg: 10, tseg: 14 }; loft(k, [[0, 0, 0, .05], [0, .2, 0, .055], [0, .34, 0, .06]], W); k.both(s => { loft(k, [[0, .3, 0, .055], [.09 * s, .44, 0, .06], [.24 * s, .47, 0, .055], [.34 * s, .36, 0, .05], [.36 * s, .24, 0, .03]], W); }); k.ball(.07, { c: '#8fdcff', c2: 'white', m: 'gloss', p: [0, .47, 0], seg: 12 }); });
    });
    k.lathe([[0, 0], [.76, 0], [.8, .05], [.76, .14], [0, .14]], { c: '#0f9bb8', c2: '#5fdce0', m: 'gloss', sharp: true, seg: 36 }); k.spin(10, i => k.ball([.14, .05, .08], { c: '#7fe6e6', c2: 'white', m: 'gloss', p: [0, .13, .72], seg: 10 }));
  },
  wheel(k) {
    const w = { c: '#a9632f', c2: '#d99350' };
    grass(k, .56, .08, { s: [1, 1, .6] }); tuft(k, .36, .08, .16); tuft(k, -.4, .07, .1); flower(k, -.26, .07, .24, 'white');
    k.at({ p: [0, .82, 0], r: [-5, 0, 11] }, () => {
      k.lathe([[.56, -.085], [.72, -.085], [.72, .085], [.56, .085], [.56, -.085]], { ...w, sharp: true, r: [90, 0, 0], seg: 48 });
      k.lathe([[.71, -.1], [.765, -.1], [.765, .1], [.71, .1], [.71, -.1]], { c: '#5d6578', c2: '#8a93a8', m: 'gloss', sharp: true, r: [90, 0, 0], seg: 48 });
      lite(k, 6, () => k.fan(10, i => { k.lathe([[0, .1], [.05, .1], [.062, .2], [.04, .28], [.06, .44], [.05, .58], [0, .58]], { c: '#c27a3f', c2: '#e8ad66', seg: 10 }); k.box(.03, .17, .176, { c: '#8a4d22', p: [.02 + .19, .605, 0], r: [0, 0, -18], b: 0 }); }));
      k.cyl(.17, .17, .26, { ...w, r: [90, 0, 0], seg: 24 }); [1, -1].forEach(s => { k.ring(.165, .028, { c: '#5d6578', m: 'gloss', p: [0, 0, .1 * s], tseg: 8 }); k.ball([.12, .12, .06], { c: '#5d6578', c2: '#a3acc0', m: 'gloss', p: [0, 0, .13 * s] }); k.ball([.045, .045, .04], { c: '#ffc21a', m: 'gloss', p: [0, 0, .185 * s], seg: 12 }); k.fan(10, () => k.ball(.02, { c: '#5d6578', m: 'gloss', p: [0, .64, .088 * s], seg: 6 })); });
    });
    [1, -1].forEach(s => k.slab([[0, 0], [.2 * s, 0], [0, .15]], .24, { c: '#8a4d22', c2: '#b9794a', p: [.17 * s + (s > 0 ? 0 : 0), .07, 0], b: .015 }));
  },
  whisk(k) {
    // 크림이 담긴 접시
    k.lathe([[0, 0], [.3, 0], [.34, .04], [.48, .1], [.5, .13], [.46, .13], [.3, .08], [0, .08]], { c: '#1fa39c', c2: '#6fe0d4', m: 'gloss', seg: 36 });
    [[0, .13, .3, .1], [.02, .21, .21, .08], [-.01, .28, .13, .06]].forEach(([x, y, R, r]) => k.ring(R - r * .6, r, { c: '#ffdfb0', c2: '#fffaf0', m: 'gloss', p: [x, y, 0], r: [90, 0, 0], seg: 24, tseg: 8 })); k.ball([.22, .16, .22], { c: '#ffeccb', c2: '#fffaf0', m: 'gloss', p: [0, .16, 0] });
    k.at({ p: [.02, .2, 0], r: [6, 0, -13] }, () => {
      for (let i = 0; i < 6; i++) k.at({ r: [0, i * 30, 0] }, () => k.tube([[-.035, .84, 0], [-.1, .7, 0], [-.27, .42, 0], [-.26, .16, 0], [0, .0, 0], [.26, .16, 0], [.27, .42, 0], [.1, .7, 0], [.035, .84, 0]], .0165, { c: '#8fa0b8', c2: '#e3ebf5', m: 'gloss', seg: 6, tseg: 36, caps: false }));
      k.cyl(.07, .085, .14, { c: '#8fa0b8', c2: '#dbe4ef', m: 'gloss', p: [0, .88, 0], seg: 18 });
      k.lathe([[0, .94], [.075, .94], [.08, .98], [.065, 1.1], [.085, 1.3], [.075, 1.48], [.04, 1.54], [0, 1.55]], { c: '#e2342f', c2: '#ff6a55', m: 'gloss', seg: 20 }); k.ring(.077, .012, { c: '#ffd23f', m: 'gloss', p: [0, 1.0, 0], r: [90, 0, 0], tseg: 6 }); k.ring(.045, .016, { c: '#8fa0b8', m: 'gloss', p: [0, 1.58, 0], tseg: 6 });
    });
  },
  clock(k) {
    const r = { c: '#d42f33', c2: '#ff6257', m: 'gloss' }, g = { c: '#f0a012', c2: '#ffd84e', m: 'gloss' };
    k.both(s => k.at({ p: [.34 * s, .16, 0], r: [0, 0, 32 * s] }, () => { k.cap(.055, .32, g); k.ball(.075, { ...g, p: [0, -.13, 0], seg: 14 }); }));
    k.at({ p: [0, .7, 0] }, () => {
      k.lathe([[0, -.2], [.42, -.2], [.54, -.13], [.57, 0], [.56, .16], [.52, .2], [.47, .17], [0, .15]], { c: '#d42f33', m: 'gloss', r: [90, 0, 0], seg: 44 });
      k.ring(.525, .045, { ...g, p: [0, 0, .185], seg: 44, tseg: 10 }); k.cyl(.5, .5, .03, { c: '#fff3dd', c2: 'white', p: [0, 0, .17], r: [90, 0, 0], seg: 40 });
      k.fan(12, i => { i % 3 ? k.ball([.02, .02, .012], { c: '#2d4a8a', p: [0, .41, .188], seg: 8 }) : k.box(.045, .1, .02, { c: '#2d4a8a', p: [0, .395, .19], b: .008, seg: 1 }); });
      k.at({ r: [0, 0, 58] }, () => k.box(.055, .27, .025, { c: '#2b2d50', p: [0, .11, .205], b: .012 })); k.at({ r: [0, 0, -60] }, () => k.box(.04, .38, .022, { c: '#2b2d50', p: [0, .16, .225], b: .01 })); k.ball([.045, .045, .03], { c: '#e8352f', m: 'gloss', p: [0, 0, .235], seg: 14 });
      // 볼 빨간 얼굴
      k.both(s => k.ball([.045, .028, .01], { c: '#ff9d9d', p: [.2 * s, -.13, .187], seg: 12 })); k.ring(.06, .013, { c: '#2b2d50', arc: 180, r: [0, 0, 180], p: [0, -.15, .19], seg: 12, tseg: 6 });
      // 종과 망치
      k.both(s => k.at({ r: [0, 0, -34 * s] }, () => { k.cyl(.03, .03, .12, { ...g, p: [0, .6, 0], seg: 10 }); k.dome([.22, .2, .22], { ...g, p: [0, .63, 0], seg: 24 }); k.cyl(.22, .215, .025, { c: '#d98a10', m: 'gloss', p: [0, .632, 0], seg: 24 }); k.ball(.035, { ...g, p: [0, .845, 0], seg: 10 }); }));
      k.cap(.022, .26, { c: '#7a86a0', m: 'gloss', p: [0, .68, 0], seg: 8 }); k.cap(.045, .17, { c: '#7a86a0', c2: '#c9d3e2', m: 'gloss', p: [0, .8, 0], r: [0, 0, 90] });
      k.cyl(.07, .07, .08, { ...g, p: [0, 0, -.23], r: [90, 0, 0], seg: 14 }); k.both(s => { k.box(.05, .13, .03, { ...g, p: [.2 * s, .16, -.23], b: .012 }); k.box(.05, .05, .08, { ...g, p: [.2 * s, .16, -.2], b: .012 }); });
    });
  },
  rock(k) {
    // 여러 평면으로 깎아낸 바위 (모서리는 살짝 둥글게)
    const boulder = (P, s, o) => k.at({ p: P, s, r: [0, o.ry || 0, 0] }, () => blob(k, d => { let r = 0; o.n.forEach(([x, y, z, q]) => { const c = (d[0] * x + d[1] * y + d[2] * z) / Math.hypot(x, y, z); if (c > .05) r += Math.pow(c / q, 26); }); r = min(Math.pow(max(r, 1e-9), -1 / 26), 1.2); return [d[0] * r * o.k[0], d[1] * r * o.k[1], d[2] * r * o.k[2]]; }, { c: '#6f788c', c2: '#bcc4d1', seg: o.seg || 48, ...o }));
    const N = [[.1, 1, .15, .8], [0, -1, 0, .72], [1, .5, .5, .84], [-1, .5, .3, .84], [.25, .55, 1, .8], [-.55, -.1, 1, .92], [.6, -.1, 1, .95], [.1, .6, -1, .82], [1, 1.2, -.1, .9], [-.7, 1.4, .8, .88], [1, -.2, -.7, .95], [-.8, .3, -.9, .88], [-1, -.3, .1, 1]];
    boulder([0, .42, 0], 1, { n: N, k: [.86, .6, .68], tc: '#6fbf45', tint: (x, y, z) => ss(.3, .4, y + .06 * sin(x * 9) + .05 * cos(z * 11) + .12 * x) });
    boulder([.72, .17, .36], .36, { n: N, ry: 70, k: [.8, .62, .7], seg: 24, c: '#857b8c', c2: '#cfc6d2' }); boulder([-.7, .12, .4], .25, { n: N, ry: 200, k: [.8, .62, .7], seg: 22 }); boulder([-.42, .06, .62], .13, { n: N, ry: 120, k: [.8, .62, .7], seg: 16, c: '#857b8c', c2: '#cfc6d2' });
    [[-.56, .0, .52], [.4, .0, .6], [.95, .0, .14]].forEach(([x, y, z]) => tuft(k, x, y + .02, z, 1.5)); flower(k, .22, 0, .66, '#ffffff', 1.5); flower(k, -.18, .0, .66, '#ff8fb3', 1.4);
  },
  ring(k) {
    k.lathe([[0, 0], [.42, 0], [.5, .06], [.5, .14], [.42, .22], [.2, .25], [0, .24]], { c: '#6a3fc0', c2: '#a67cf0', seg: 36 }); k.ring(.485, .04, { c: '#ffc21a', m: 'gloss', p: [0, .1, 0], r: [90, 0, 0], seg: 36, tseg: 8 }); k.ball([.2, .03, .07], { c: '#4a2a92', p: [0, .24, 0] });
    k.at({ p: [0, .62, 0], r: [-4, 0, 0] }, () => {
      const g = { c: '#f29a08', c2: '#ffdb3f', m: 'gloss' };
      k.lathe([[.35, -.075], [.42, -.09], [.455, 0], [.42, .09], [.35, .075], [.34, 0], [.35, -.075]], { ...g, r: [90, 0, 0], seg: 48 });
      k.at({ p: [0, .46, 0] }, () => {
        k.cyl(.17, .07, .16, { ...g, p: [0, .02, 0], seg: 8 }); k.spin(4, () => k.at({ r: [0, 45, 0] }, () => k.tube([[.12, 0, 0], [.225, .15, 0], [.2, .235, 0]], .026, { ...g, seg: 8, tseg: 8 })));
        const flat = (geo, o) => { geo = geo.toNonIndexed(); geo.computeVertexNormals(); k.geo(geo, { m: 'gloss', ...o }); };
        flat(new THREE.CylinderGeometry(.25, .02, .24, 8), { c: '#0b6fd6', c2: '#36b4ff', p: [0, .08, 0] }); flat(new THREE.CylinderGeometry(.16, .25, .1, 8), { c: '#2fa8ff', c2: '#a5e8ff', p: [0, .25, 0] }); flat(new THREE.CylinderGeometry(.1, .16, .02, 8), { c: '#a5e8ff', c2: '#dff8ff', p: [0, .305, 0], r: [0, 22, 0] });
      });

      k.both(s => { k.ball(.045, { c: '#ff5f8f', m: 'gloss', p: [.2 * s, .4, .0], seg: 12 }); k.ball(.03, { ...g, p: [.27 * s, .345, 0], seg: 10 }); });
    });
  },
  king(k) {
    // 빨간 망토
    skin(k, [0, 1, 2, 3, 4, 5, 6].map(i => { const t = i / 6, v = [], y = .78 - t * .74, R = .2 + t * .27; for (let s = 1; s >= -1; s -= 2) for (let j = 0; j <= 16; j++) { const q = s > 0 ? j / 16 : 1 - j / 16, a = (100 + q * 160) * D, r = R + .02 * cos(q * 40) * t - (s > 0 ? 0 : .025); v.push([sin(a) * r * 1.08, y, cos(a) * r - .02]); } return v; }), { c: '#b81f2c', c2: '#ff4c4c' });
    k.tube(Array.from({ length: 9 }, (_, j) => { const a = (100 + j / 8 * 160) * D; return [sin(a) * .5, .055, cos(a) * .46 - .02]; }), .05, { c: '#f1e4d0', c2: '#fff', seg: 8, tseg: 24 });
    lite(k, 14, () => {
      kid(k, { hair: '#7a4326', top: '#3a6fd8', pants: '#fff0d8', shoes: '#7a4326', mouth: 'smile', onHead: k => k.at({ p: [0, .3, .0], r: [-7, 0, 0] }, () => {
        const g = { c: '#f29a08', c2: '#ffdb3f', m: 'gloss' }; k.cyl(.27, .25, .12, { ...g, p: [0, .02, 0], seg: 28 }); k.ring(.255, .03, { c: '#fff3e0', p: [0, -.03, 0], r: [90, 0, 0] });
        k.spin(6, i => { k.cone(.1, .24, { ...g, p: [0, .16, .235], s: [1.15, 1, .4], r: [6, 0, 0], seg: 10 }); k.ball(.04, { c: '#e8352f', c2: '#ff7a6a', m: 'gloss', p: [0, .29, .25], seg: 10 }); k.ball([.04, .045, .025], { c: i % 2 ? '#1f9fe8' : '#35b956', m: 'gloss', p: [0, .03, .272], seg: 10 }); }); k.ball([.22, .15, .22], { c: '#c2263a', p: [0, .07, 0] });
      }), onHand: (k, s) => s > 0 && k.at({ p: [.0, -.0, .05], r: [0, 0, -24] }, () => { k.cap(.026, .72, { c: '#f2a414', c2: '#ffd23f', m: 'gloss', p: [0, .02, 0] }); k.ball(.075, { c: '#1f9fe8', c2: '#8fdcff', m: 'gloss', p: [0, .42, 0] }); k.ring(.07, .018, { c: '#ffd23f', m: 'gloss', p: [0, .42, 0] }); k.ball(.03, { c: '#ffd23f', m: 'gloss', p: [0, .52, 0] }); }) });
      // 털 깃과 단추
      k.ring(.17, .065, { c: '#f1e4d0', c2: '#ffffff', p: [0, .7, .0], r: [80, 0, 0] }); [0, 1, 2, 3, 4].forEach(i => { const a = (i - 2) * 38 * D; k.ball(.016, { c: '#3b2f3a', p: [sin(a) * .225, .7 - cos(a) * .035, cos(a) * .225], seg: 6 }); });
      k.ball([.05, .05, .03], { c: '#ffc21a', m: 'gloss', p: [0, .6, .17] }); k.box(.36, .055, .3, { c: '#ffc21a', m: 'gloss', p: [0, .4, 0], b: .02 });
    });
  },
  wing(k) {
    // 뼈대 곡선을 따라 깃털을 3겹으로
    const F = (x, y, z, a, L, w, c, c2) => k.at({ p: [x, y, z], r: [0, 0, a] }, () => { loft(k, [[0, 0, 0, w * .55, .03], [.01, L * .3, .015, w, .04], [.02, L * .66, .01, w * 1.12, .035], [.035, L * .86, .0, w * .95, .028], [.045, L * .96, -.005, w * .6, .022], [.05, L, -.01, w * .22, .014]], { c, c2, up: [0, 0, 1], seg: 8, tseg: 15 }); k.box(.013, L * .8, .012, { c: '#6fb0ea', p: [.012, L * .45, .046], b: 0 }); });
    k.at({ p: [-.1, .12, 0], r: [0, 16, 0] }, () => {
      const E = new THREE.CatmullRomCurve3([[-.42, .08, 0], [-.54, .42, 0], [-.46, .8, 0], [-.18, 1.04, 0], [.1, 1.12, 0]].map(p => new THREE.Vector3(...p)));
      const row = (n, z, L0, L1, w, a0, a1, c, c2, t0 = 0, t1 = 1) => { for (let i = 0; i < n; i++) { const q = i / (n - 1), p = E.getPoint(t0 + (t1 - t0) * q); F(p.x, p.y, z + .014 * i, a0 + (a1 - a0) * q, L0 + (L1 - L0) * q, w, c, c2); } };
      row(8, -.12, .72, 1.02, .145, -112, -42, '#1f86ea', '#b5dcff', .04, .98); row(7, .01, .5, .66, .125, -112, -44, '#5fb0f5', '#e2f3ff', .05, .95); row(6, .11, .3, .38, .115, -112, -48, '#a5d5ff', '#ffffff', .08, .9);
      loft(k, [[-.4, .02, .09, .09], [-.53, .28, .09, .11], [-.53, .6, .09, .125], [-.38, .9, .09, .13], [-.1, 1.08, .09, .12], [.12, 1.13, .07, .07]], { c: '#d5ebff', c2: '#ffffff', up: [0, 0, 1], seg: 16, tseg: 24, end: 1 });
    });
    [[-.42, .13, .04, .18], [-.18, .13, .1, .2], [.06, .11, .06, .17], [-.62, .1, .04, .13], [.26, .09, .06, .12]].forEach(([x, y, z, r]) => k.ball([r * 1.15, r * .8, r], { c: '#ff9fc2', c2: '#ffe0ec', p: [x, y, z], seg: 14 }));
  },
  swing(k) {
    const w = { c: '#7f4d2b', c2: '#b3774a' };
    grass(k, .86, .09, { s: [1, 1, .7] }); tuft(k, .62, .09, .2, 1.2); tuft(k, -.3, .09, .36, 1.2); flower(k, .48, .09, .36, 'pink', 1.3); flower(k, -.12, .09, .42, 'yellow', 1.2);
    loft(k, [[-.56, .08, -.12, .2, .18], [-.55, .3, -.12, .13, .13], [-.58, .8, -.12, .115, .115], [-.52, 1.3, -.12, .11, .11], [-.42, 1.62, -.12, .09, .09]], { ...w, up: [0, 0, 1], seg: 14 }); loft(k, [[-.54, 1.2, -.12, .1, .1], [-.3, 1.42, -.1, .085, .085], [.1, 1.5, -.08, .075, .075], [.5, 1.47, -.06, .06, .06], [.74, 1.52, -.06, .035, .035]], { ...w, seg: 12 });
    [[-.62, 1.72, -.14, .34], [-.3, 1.86, -.16, .3], [-.86, 1.5, -.14, .22], [-.46, 1.62, .1, .24], [.02, 1.74, -.14, .2], [.72, 1.6, -.08, .19], [.54, 1.66, -.14, .14]].forEach(([x, y, z, r], i) => k.ball([r, r * .86, r], { c: i % 2 ? '#43a34a' : '#358f45', c2: i % 2 ? '#a0e06a' : '#86d45c', p: [x, y, z], seg: 18 }));
    [[-.5, 1.62, .33], [-.2, 1.8, .12], [.74, 1.55, .1], [-.86, 1.56, .08]].forEach(([x, y, z]) => k.ball(.045, { c: '#e8352f', m: 'gloss', p: [x, y, z], seg: 10 }));
    // 그네
    k.at({ p: [.2, 1.48, -.07], r: [-13, 0, 0] }, () => {
      k.both(s => { k.cyl(.02, .02, 1.02, { c: '#e0b878', c2: '#f3d6a0', p: [.235 * s, -.51, 0], seg: 8 }); k.ring(.085, .026, { c: '#e0b878', p: [.235 * s, 0, 0], r: [0, 90, 0], seg: 16, tseg: 6 }); k.ball(.045, { c: '#e0b878', p: [.235 * s, -1.08, 0], seg: 10 }); });
      k.box(.66, .075, .3, { c: '#e2433a', c2: '#ff7a62', p: [0, -1.02, 0], b: .03 }); k.both(s => k.box(.62, .012, .012, { c: '#b82f2c', p: [0, -.982, .05 * s], b: 0 }));
    });
  },
  /* ---------- 5 ---------- */
  phone(k) {
    const R = { c: '#d42f33', c2: '#ff6458', m: 'gloss' }, g = { c: '#f0a012', c2: '#ffd84e', m: 'gloss' };
    // 몸통 옆모습을 옆으로 밀어내기
    k.slab(s => { s.moveTo(-.44, 0); s.lineTo(.56, 0); s.quadraticCurveTo(.62, .02, .6, .12); s.quadraticCurveTo(.42, .3, .26, .56); s.quadraticCurveTo(.22, .62, .12, .62); s.lineTo(-.26, .62); s.quadraticCurveTo(-.34, .6, -.36, .5); s.quadraticCurveTo(-.4, .2, -.46, .1); s.closePath(); }, 1.12, { ...R, r: [0, -90, 0], p: [0, .05, 0], b: .07 });
    k.both(s => [-.32, .46].forEach(z => k.cyl(.07, .07, .06, { c: '#4a2a30', p: [.42 * s, .03, z], seg: 14 })));
    // 다이얼
    k.at({ p: [0, .39, .425], r: [-38, 0, 0] }, () => {
      k.cyl(.3, .32, .06, { c: '#fff0d8', c2: 'white', m: 'gloss', r: [90, 0, 0], seg: 36 }); k.ring(.255, .035, { ...g, p: [0, 0, .04], seg: 36, tseg: 8 }); k.ring(.13, .02, { ...g, p: [0, 0, .04], seg: 24, tseg: 6 });
      for (let i = 0; i < 10; i++) { const a = (i * 30 + 130) * D; k.cyl(.038, .038, .02, { c: '#33406e', p: [sin(a) * .192, cos(a) * .192, .034], r: [90, 0, 0], seg: 12 }); }
      k.cyl(.1, .1, .04, { c: '#1fa8d8', c2: '#1fa8d8', m: 'gloss', p: [0, 0, .035], r: [90, 0, 0], seg: 20 }); k.heart(.09, .02, { c: 'white', p: [0, 0, .06], b: .004 });
    });
    // 받침과 수화기
    k.both(s => { k.box(.12, .16, .34, { ...R, p: [.27 * s, .72, -.06], b: .04 }); [1, -1].forEach(z => k.cap(.04, .16, { ...g, p: [.27 * s, .8, -.06 + z * .15], seg: 10 })); });
    loft(k, [[-.5, .84, -.06, .08, .075], [-.36, .95, -.06, .085, .07], [0, .99, -.06, .08, .062], [.36, .95, -.06, .085, .07], [.5, .84, -.06, .08, .075]], { ...R, seg: 18 });
    k.both(s => k.at({ p: [.57 * s, .8, -.06], r: [0, 0, 24 * s] }, () => { k.cyl(.12, .16, .14, { ...R, p: [0, .0, 0], seg: 24 }); k.cyl(.165, .165, .05, { ...g, p: [0, -.08, 0], seg: 24 }); k.cyl(.13, .13, .02, { c: '#7c1a24', p: [0, -.105, 0], seg: 20 }); }));
    // 꼬불꼬불 선
    const v = []; for (let i = 0; i <= 90; i++) { const t = i / 90, a = t * PI * 2 * 11, cx = .62 + sin(t * PI) * .16, cy = .72 - t * .62 , cz = -.06 + t * -.06; v.push([cx + cos(a) * .045, cy, cz + sin(a) * .045]); }
    k.tube(v, .016, { c: '#7c1a24', seg: 5, tseg: 150 }); k.tube([[.62, .1, -.12], [.6, .06, -.1], [.5, .1, -.1]], .02, { c: '#7c1a24', seg: 6 });
  },
  photo(k) {
    // 카메라
    k.at({ p: [-.08, 0, -.12], r: [0, 6, 0] }, () => {
      k.box(1.1, .7, .36, { c: '#2fb0a6', c2: '#6fe0cf', p: [0, .37, 0], b: .1, m: 'gloss' }); k.box(1.115, .3, .37, { c: '#ffe7c4', c2: '#fff6e4', p: [0, .34, 0], b: .05 });
      k.box(.42, .16, .28, { c: '#2fb0a6', c2: '#6fe0cf', p: [-.02, .76, 0], b: .05, m: 'gloss' }); k.box(.26, .1, .04, { c: '#bfe9ff', c2: 'white', m: 'gloss', p: [-.02, .765, .135], b: .02 });
      k.at({ p: [-.02, .38, .18], r: [90, 0, 0] }, () => { k.cyl(.27, .29, .16, { c: '#3c4260', c2: '#5a628a', m: 'gloss', p: [0, .06, 0], seg: 32 }); k.ring(.25, .035, { c: '#ffc21a', m: 'gloss', p: [0, .15, 0], r: [90, 0, 0], seg: 32, tseg: 8 }); k.cyl(.21, .21, .03, { c: '#1c2340', p: [0, .14, 0], seg: 28 }); k.ball([.165, .06, .165], { c: '#1f5fd0', c2: '#7f9cff', m: 'gloss', p: [0, .145, 0] }); k.ball([.05, .02, .035], { c: '#ffffff', m: 'glow', p: [-.07, .2, -.075], seg: 10 }); });
      k.cyl(.075, .075, .08, { c: '#e2342f', c2: '#ff6a55', m: 'gloss', p: [.38, .75, 0], seg: 18 }); k.cyl(.1, .1, .06, { c: '#ffc21a', m: 'gloss', p: [-.4, .74, 0], seg: 18 }); k.ball(.04, { c: '#ffc21a', m: 'gloss', p: [.42, .6, .17], seg: 12 });
      k.both(s => k.ring(.045, .014, { c: '#ffc21a', m: 'gloss', p: [.565 * s, .6, 0], r: [0, 0, 0], seg: 14, tseg: 6 }));
      k.tube([[-.58, .58, 0], [-.7, .44, .06], [-.72, .16, .14], [-.62, .03, .26], [-.4, .035, .34]], .028, { c: '#e2703a', seg: 8 });
    });
    // 인화된 사진: 하늘·해·언덕·집
    k.at({ p: [.42, .335, .34], r: [-14, 12, -9] }, () => {
      k.box(.56, .66, .03, { c: '#fff2df', c2: 'white', b: .012 }); k.box(.46, .44, .02, { c: '#a9e0ff', c2: '#3fa8f0', p: [0, .055, .012], b: 0 });
      k.cyl(.06, .06, .02, { c: '#ffd829', m: 'glow', p: [.13, .17, .018], r: [90, 0, 0], seg: 16 });
      k.slab(s => { s.moveTo(-.23, -.165); s.lineTo(-.23, .0); s.quadraticCurveTo(-.08, .12, .06, .0); s.quadraticCurveTo(.14, .06, .23, .02); s.lineTo(.23, -.165); s.closePath(); }, .02, { c: '#3da54a', c2: '#8fdc62', p: [0, 0, .02], b: 0 });
      k.at({ p: [-.05, -.06, .032], s: .32 }, () => { k.ball([.3, .28, .06], { c: FUR }); k.both(s => { k.slab([[-.13, 0], [.13, 0], [.03 * s, .2]], .05, { c: FUR, p: [.18 * s, .2, 0], b: 0 }); k.ball([.035, .05, .02], { c: 'black', p: [.11 * s, .03, .06], seg: 8 }); }); k.ball([.12, .08, .03], { c: 'cream', p: [0, -.1, .045], seg: 12 }); k.ball([.03, .022, .02], { c: '#e8697a', p: [0, -.05, .075], seg: 8 }); });
    });
  },
  dolphin(k) {
    k.at({ r: [0, -26, 0] }, () => {
      const cy = x => 1.12 - 1.05 * (x - .12) ** 2, q = { c: '#2f8fd8', c2: '#63bdf2', m: 'gloss' };
      const X = [[-.72, .055, .05], [-.52, .1, .1], [-.26, .17, .19], [.02, .215, .235], [.3, .205, .22], [.52, .16, .165], [.62, .1, .1]];
      loft(k, X.map(([x, a, b]) => [x, cy(x), 0, a, b]), { ...q, seg: 24, tseg: 36, tc: '#eef8ff', tint: (x, y) => 1 - ss(-.09, -.03, (y - cy(x)) / (1 + .8 * abs(x - .12))) });
      loft(k, [[.6, cy(.6) - .02, 0, .085, .07], [.74, cy(.72) - .03, 0, .06, .045], [.86, cy(.8) - .045, 0, .042, .03]], { ...q, seg: 14, tc: '#eef8ff', tint: (x, y) => 1 - ss(-.075, -.04, y - cy(x * .72 + .17)) });
      k.both(s => { const x = .47; k.at({ p: [x, cy(x) + .03, .152 * s], r: [0, s > 0 ? 0 : 180, 0] }, () => { k.ball([.05, .064, .03], { c: 'black', m: 'gloss' }); k.ball(.02, { c: '#ffffff', m: 'glow', p: [.014, .024, .024], seg: 8 }); }); k.ball([.045, .025, .02], { c: 'blush', p: [.4, cy(.4) - .075, .185 * s], seg: 10 }); k.tube([[.52, cy(.52) - .02, .148 * s], [.6, cy(.6) - .035, .105 * s], [.74, cy(.72) - .035, .068 * s], [.85, cy(.8) - .045, .048 * s]], .008, { c: '#1a5f9e', seg: 5, tseg: 10 }); });
      loft(k, [[-.02, cy(0) + .16, 0, .13, .04], [-.1, cy(0) + .33, 0, .085, .03], [-.2, cy(0) + .44, 0, .03, .016]], { ...q, up: [0, 0, 1], seg: 12 });
      k.both(s => loft(k, [[.26, cy(.26) - .1, .16 * s, .085, .035], [.16, cy(.26) - .27, .28 * s, .07, .03], [.05, cy(.26) - .4, .34 * s, .025, .014]], { c: '#2378bd', c2: '#4aa9e6', m: 'gloss', up: [0, .3, s], seg: 12 }));
      k.both(s => loft(k, [[-.72, cy(-.72), 0, .06, .045], [-.84, cy(-.76) - .04, .13 * s, .085, .03], [-.95, cy(-.78) - .06, .27 * s, .025, .014]], { c: '#2378bd', c2: '#4aa9e6', m: 'gloss', up: [-.5, .8, 0], seg: 12 }));
    });
    // 파도와 물보라
    k.lathe([[0, 0], [.74, 0], [.78, .05], [.72, .13], [0, .15]], { c: '#0f86c9', c2: '#4fc8ee', m: 'gloss', sharp: true, seg: 36, s: [1, 1, .72] });
    k.at({ p: [-.52, .12, -.26] }, () => { k.spin(9, i => loft(k, [[0, 0, .13, .06], [0, .16, .2, .045], [0, .25 + (i % 3) * .05, .29, .022]], { c: '#4fc8ee', c2: '#e6faff', m: 'gloss', up: [0, 0, 1], seg: 8, tseg: 7 })); k.ring(.15, .055, { c: '#8fe0f8', c2: 'white', m: 'gloss', r: [90, 0, 0], p: [0, .02, 0], seg: 20, tseg: 8 }); });
    // 파도 물결
    k.tube([[-.1, .1, .1], [-.02, .34, .06], [-.06, .62, .02], [.04, .8, 0]], .1, { c: '#1f9fdc', c2: '#a5e8fa', m: 'gloss', r2: .055, seg: 10, tseg: 16 });
    [[.3, .13, .3, .11], [.5, .12, .16, .09], [.1, .13, .36, .1], [-.1, .13, .3, .1], [.12, .14, .02, .13]].forEach(([x, y, z, r]) => k.ball([r * 1.3, r * .7, r], { c: '#8fe0f8', c2: 'white', m: 'gloss', p: [x, y, z], seg: 12 }));
  },
  block(k) {
    const L = { A: k => { k.tube([[-.11, -.15, 0], [0, .16, 0], [.11, -.15, 0]].slice(0, 2), .03, W); k.tube([[0, .16, 0], [.11, -.15, 0]], .03, W); k.tube([[-.07, -.04, 0], [.07, -.04, 0]], .026, W); }, B: k => { k.tube([[-.09, -.15, 0], [-.09, .15, 0]], .03, W); [.075, -.075].forEach((y, i) => k.tube([[-.09, y + .075, 0], [.02, y + .075, 0], [.075 + i * .015, y, 0], [.02, y - .075, 0], [-.09, y - .075, 0]], .03, W)); }, C: k => k.ring(.13, .032, { ...W, arc: 260, r: [0, 0, 50], seg: 20, tseg: 8 }) }, W = { c: '#ffffff', seg: 8, tseg: 12 };
    const cube = (p, ry, c, c2, ch) => k.at({ p, r: [0, ry, 0] }, () => { k.box(.56, .56, .56, { c, c2, m: 'gloss', b: .055, seg: 3 }); [0, 180].forEach(a => k.at({ r: [0, a, 0] }, () => { k.box(.44, .44, .02, { c: c2, m: 'gloss', p: [0, 0, .276], b: .008, seg: 1 }); k.at({ p: [0, 0, .29] }, () => L[ch](k)); })); [90, 270].forEach(a => k.at({ r: [0, a, 0] }, () => { k.box(.44, .44, .02, { c: c2, m: 'gloss', p: [0, 0, .276], b: .008, seg: 1 }); a === 90 ? k.star(.16, .04, { c: '#ffffff', p: [0, 0, .29], b: .008 }) : k.heart(.26, .04, { c: '#ffffff', p: [0, 0, .29], b: .008 }); })); });
    cube([-.33, .28, .02], 8, '#d9302f', '#ff6a5c', 'A'); cube([.32, .28, .0], -9, '#1f7fdc', '#5cb4f8', 'B'); cube([-.02, .84, 0], 14, '#ff9d0a', '#ffcb3a', 'C');
    k.at({ p: [-.02, 1.12, 0], r: [0, 14, 0] }, () => k.slab([[-.3, 0], [.3, 0], [0, .34]], .4, { c: '#2f9e4a', c2: '#7fdc62', m: 'gloss', b: .035 }));
    k.at({ p: [-.76, .15, .22] }, () => { k.cyl(.13, .13, .26, { c: '#7d4fd0', c2: '#b08cf5', m: 'gloss', seg: 24 }); k.both(s => k.cyl(.115, .115, .3, { c: '#b08cf5', m: 'gloss', seg: 24 })); });
  },
  blue(k) {
    const B = { c: '#0b4fd0', c2: '#2f8bff', m: 'gloss' };
    // 바닥에 철퍼덕 번진 물감
    const pud = Array.from({ length: 90 }, (_, i) => { const a = i / 90 * PI * 2, r = .74 + .09 * sin(a * 5 + 1) + .06 * sin(a * 3) + .04 * sin(a * 8); return [cos(a) * r, sin(a) * r * .74]; });
    k.slab(pud, .09, { ...B, r: [-90, 0, 0], p: [0, .045, .08], b: .035 }); [[.92, .34, .09], [-.9, .3, .07], [.7, .62, .06], [-.6, .66, .08]].forEach(([x, z, r]) => k.ball([r * 1.2, r * .6, r], { ...B, p: [x, .03, z], seg: 14 }));
    // 넘쳐흐르는 페인트 통
    k.at({ p: [-.12, .07, -.12], r: [0, 0, 0] }, () => {
      k.lathe([[0, 0], [.4, 0], [.42, .03], [.42, .82], [.45, .85], [.45, .89], [.4, .9], [0, .86]], { c: '#8fb4dc', c2: '#eaf4ff', m: 'gloss', sharp: true, seg: 36 }); k.ring(.42, .018, { c: '#7fa4cf', m: 'gloss', p: [0, .1, 0], r: [90, 0, 0], seg: 36, tseg: 6 });
      k.lathe([[.44, .84], [.485, .88], [.46, .95], [.36, .97], [.2, .985], [0, 1.0]], { ...B, c: '#1f6cf0', seg: 36 });
      [[-46, .5, .085], [-20, .3, .07], [6, .66, .1], [30, .38, .075], [56, .2, .07], [96, .5, .09], [140, .3, .08], [180, .55, .09], [225, .34, .08], [275, .44, .085]].forEach(([a, l, r]) => k.at({ r: [0, a, 0] }, () => { k.at({ p: [0, .9 - l / 2, .428], s: [1, 1, .55] }, () => { k.cap(r, l + r, { ...B, seg: 12 }); k.ball([r * 1.2, r * 1.5, r * 1.4], { ...B, p: [0, -l / 2, 0], seg: 12 }); }); }));
      k.tube([[-.43, .8, 0], [-.52, 1.04, 0], [-.3, 1.32, 0], [.3, 1.32, 0], [.52, 1.04, 0], [.43, .8, 0]], .02, { c: '#7f93b0', c2: '#c9d6e8', m: 'gloss', seg: 8, tseg: 30 }); k.cap(.042, .26, { c: '#1d3f9a', c2: '#1d3f9a', p: [0, 1.365, 0], r: [0, 0, 90] });
      k.tube([[-.24, .975, .2], [-.12, .985, .27], [.02, .985, .29]], .018, { c: '#cfe6ff', m: 'gloss', seg: 6 });
    });
    // 블루베리
    [[-.46, .24, .42, .18, 20], [-.1, .23, .5, .17, -14], [-.3, .5, .4, .15, 30]].forEach(([x, y, z, r, a]) => k.at({ p: [x, y, z], r: [38, a, 0] }, () => { k.ball(r, { c: '#26368f', c2: '#6f8cf0', m: 'gloss', seg: 18 }); k.ring(r * .36, r * .1, { c: '#1b2768', p: [0, r * .95, 0], r: [90, 0, 0], seg: 12, tseg: 5 }); k.cyl(r * .3, r * .3, .02, { c: '#141d52', p: [0, r * .94, 0], seg: 10 }); k.spin(5, () => k.cone(r * .16, r * .32, { c: '#33479f', p: [0, r * 1.02, r * .4], r: [38, 0, 0], s: [1, 1, .5], seg: 5 })); }));
    // 붓
    k.at({ p: [.5, .12, .3], r: [0, 0, 14] }, () => { k.lathe([[0, 0], [.03, .02], [.095, .16], [.1, .28], [.08, .34], [0, .35]], { ...B, seg: 14 }); k.cyl(.07, .083, .16, { c: '#e0a012', c2: '#ffe07a', m: 'gloss', p: [0, .4, 0], seg: 14 }); k.lathe([[0, .48], [.055, .48], [.068, .6], [.04, .82], [.05, 1.0], [.02, 1.06], [0, 1.06]], { c: '#1d3f9a', c2: '#4f86f0', m: 'gloss', seg: 12 }); });
  },
  blink(k) {
    // 눈 떴다 ↔ 감았다: 같은 얼굴 두 개와 도는 화살표
    k.at({ r: [0, 24, 0] }, () => {
      const E = (az, el) => [[.35 * sin(az * D) * cos(el * D), .33 * sin(el * D), .33 * cos(az * D) * cos(el * D)], [-el, az, 0]];
      const eyes = open => s => { const [p, r] = E(25 * s, 7); k.at({ p, r }, () => {
        if (open) { k.ball([.083, .11, .04], { c: 'black', m: 'gloss' }); k.ball([.064, .05, .02], { c: '#3f8f6a', c2: '#2b2530', m: 'gloss', p: [0, -.045, .027], seg: 12 }); k.ball(.03, { c: '#ffffff', m: 'glow', p: [.026, .042, .034], seg: 8 }); k.ball(.014, { c: '#ffffff', m: 'glow', p: [-.03, -.03, .042], seg: 6 }); [0, 1, 2].forEach(i => k.cap(.014, .085, { c: 'ink', p: [s * (.045 + i * .028), .125 - i * .026, .0], r: [0, 0, -s * (16 + i * 24)], seg: 6 })); }
        else { k.ring(.082, .021, { c: 'ink', arc: 180, r: [0, 0, 180], p: [0, .035, .012], seg: 14, tseg: 6 }); [-1, 0, 1].forEach(i => k.cap(.015, .09, { c: 'ink', p: [i * .064, -.075 + abs(i) * .02, .012], r: [0, 0, i * 30], seg: 6 })); }
      }); };
      [1, 0].forEach(o => k.at({ p: [o ? -.5 : .5, .39, 0], s: 1.14 }, () => { catHead(k, 'none'); k.both(eyes(o)); }));
      // 반복 화살표
      const arc = (y, d, c) => { const P = [0, 1, 2, 3, 4].map(i => { const t = (i / 4 * 2 - 1) * d; return [t * .4, y + .16 * (1 - t * t) * (y > .5 ? 1 : -1), .12]; }); k.tube(P, .042, { c, m: 'gloss', seg: 9, tseg: 14 }); k.at({ p: P[4], r: [0, 0, y > .5 ? -128 * d : 52 * d] }, () => k.cone(.1, .18, { c, m: 'gloss', p: [0, .03, 0], seg: 14 })); };
      arc(1.02, 1, '#ff6a2c'); arc(-.12, -1, '#2f8fe8');
    });
  },
  clap(k) {
    const hand = (S, cf, cf2) => {
      loft(k, [[0, -.3, 0, .16, .1], [0, -.12, 0, .2, .115], [0, .06, 0, .25, .12], [0, .22, 0, .24, .105]], { ...S, up: [1, 0, 0], n: 2.6, seg: 20 });
      [[-.18, .44, -7, .062], [-.06, .53, -2, .066], [.065, .51, 3, .064], [.18, .4, 9, .056]].forEach(([z, l, a, r]) => k.at({ p: [0, .2, -z], r: [a, 0, 0] }, () => k.cap(r, l + .16, { ...S, p: [0, l / 2, 0], seg: 14 })));
      loft(k, [[-.02, -.1, .18, .09, .08], [-.03, .08, .33, .08, .075], [-.04, .25, .38, .062, .06]], { ...S, up: [1, 0, 0], seg: 12 });
      k.cyl(.21, .21, .1, { c: '#fff1dc', c2: 'white', p: [0, -.38, 0], seg: 22, s: [.8, 1, 1] }); k.cyl(.22, .26, .3, { c: cf, c2: cf2, p: [0, -.56, 0], seg: 22, s: [.85, 1, 1] });
    };
    k.at({ p: [0, .76, 0], r: [0, -34, 0] }, () => {
      k.at({ p: [.12, 0, .06], r: [16, 0, 9] }, () => hand({ c: '#f59a62', c2: '#ffc591' }, '#d9302f', '#ff6a5c')); k.at({ p: [-.12, 0, -.06], r: [-20, 0, -9] }, () => k.at({ s: [-1, 1, 1] }, () => hand({ c: '#f0935c', c2: '#ffbb86' }, '#1f7fdc', '#5cb4f8')));
    });
    // 짝! 소리 선
    [[-.52, 1.28, 52], [-.24, 1.5, 22], [.1, 1.55, -8], [.42, 1.42, -36]].forEach(([x, y, a]) => k.at({ p: [x, y, .1], r: [0, 0, a] }, () => loft(k, [[0, -.09, 0, .024], [0, .02, 0, .036], [0, .12, 0, .03]], { c: '#ffb80f', m: 'glow', up: [0, 0, 1], seg: 8, tseg: 5 })));
  },
  clam(k) {
    k.lathe([[0, 0], [.72, 0], [.76, .04], [.6, .1], [.3, .13], [0, .13]], { c: '#e9bd76', c2: '#ffe3a6', seg: 36, s: [1, 1, .84] });
    const A = { c: '#7d58d8', c2: '#c0a5fa', tc: '#f3eaff', bands: 1, ribs: 7, M: 65, I: 10, wave: .038 };
    k.at({ p: [0, .3, -.5] }, () => {
      k.at({ r: [90, 0, 0] }, () => scallop(k, 1.08, .26, { ...A, hollow: 1 }));
      k.at({ r: [-48, 0, 0] }, () => k.at({ r: [0, 180, 0] }, () => scallop(k, 1.08, .26, { ...A, hollow: 1 })));
      k.cap(.07, .36, { c: '#6a45c4', r: [0, 0, 90], p: [0, 0, -.02] });
    });
    // 말랑한 몸과 얼굴
    k.at({ p: [0, .3, .02] }, () => {
      k.ball([.6, .1, .46], { c: '#ff8fae', c2: '#ffc4d2', p: [0, .0, -.0], seg: 28 }); k.ball([.36, .24, .28], { c: '#ff8fae', c2: '#ffb8c9', p: [0, .16, -.12] });
      k.at({ p: [0, .22, -.12] }, () => face(k, { R: [.36, .24, .28], scale: 1.75, gap: 30, el: 14, nose: null, blush: '#ff5f86' }));
      k.ball(.12, { c: '#d5dcf5', c2: '#ffffff', m: 'gloss', p: [.27, .17, .24] }); k.ball(.03, { c: '#ffffff', m: 'glow', p: [.24, .235, .335], seg: 8 });
    });
  },
  flag(k) {
    k.lathe([[0, 0], [.34, 0], [.36, .04], [.32, .1], [.22, .12], [.2, .18], [0, .2]], { c: '#7d8698', c2: '#c0c7d2' }); k.cyl(.035, .042, 1.6, { c: '#b9793e', c2: '#e8b06a', p: [0, .88, 0], seg: 14 }); k.ball(.08, { c: '#f0a012', c2: '#ffd84e', m: 'gloss', p: [0, 1.72, 0] });
    const S = (u, v) => [.03 + u * 1.08, 1.6 - v * .7 - .06 * u + .05 * sin(u * 5) , .13 * sin(u * 7.2 + v * .6) * (u * .8 + .12)], N = 26, M = 8, rows = [];
    for (let j = 0; j <= M; j++) { const v = []; for (let i = 0; i <= N; i++) { const p = S(i / N, j / M); v.push([p[0], p[1], p[2] - .014]); } for (let i = N; i >= 0; i--) { const p = S(i / N, j / M); v.push([p[0], p[1], p[2] + .014]); } rows.push(v); }
    skin(k, rows, { c: '#d3222b', c2: '#ff4f45' });
    // 가장자리 재봉선과 고양이 발자국
    [.055, .945].forEach(v => k.tube(Array.from({ length: 12 }, (_, i) => { const p = S(.03 + i / 11 * .94, v); return [p[0], p[1], p[2]]; }), .02, { c: '#ffd84e', seg: 6, tseg: 24 }));
    [[.5, .6, .1], [.36, .42, .05], [.45, .3, .052], [.56, .3, .052], [.65, .42, .05]].forEach(([u, v, r]) => { const p = S(u, v), q = S(u + .02, v), a = Math.atan2(p[2] - q[2], q[0] - p[0]) / D; k.ball([r * (r > .08 ? 1.2 : 1), r, .028], { c: '#fff6e8', p, r: [0, a, 0], seg: 14 }); });
    k.both(s => k.ring(.05, .014, { c: '#f0a012', m: 'gloss', p: [0, s > 0 ? 1.52 : .98, 0], r: [90, 0, 0], seg: 14, tseg: 6 }));
    tuft(k, .3, .02, .2, 1.4); tuft(k, -.3, .02, .16, 1.2);
  },
  fly(k) {
    const B = { c: '#3d4a78', c2: '#7f95cc', m: 'gloss' };
    k.both(s => [[.24, 32], [0, 0], [-.24, -30]].forEach(([z, a]) => k.tube([[.18 * s, .34, z * .7], [.42 * s, .42, z * 1.2 + .02], [.56 * s, .22, z * 1.7 + .03], [.64 * s, .03, z * 2 + .04]], .03, { c: '#2c335c', seg: 7, tseg: 10 })));
    k.ball([.27, .25, .27], { ...B, p: [0, .44, .02] }); k.at({ p: [0, .43, -.38], r: [12, 0, 0] }, () => { k.ball([.29, .27, .38], { c: '#3f8f86', c2: '#7fd8c4', m: 'gloss', seg: 24 }); [-.16, .0, .15].forEach(z => k.ring(1, .05, { c: '#2c335c', p: [0, 0, z], s: [.283 * Math.sqrt(1 - (z / .38) ** 2), .263 * Math.sqrt(1 - (z / .38) ** 2), .5], seg: 24, tseg: 6 })); });
    // 날개
    k.both(s => k.at({ p: [.12 * s, .64, -.02], r: [26, 0, 24 * s], s: 1.15 }, () => { k.at({ r: [0, s * -30, 0] }, () => { const w = [[0, 0, .05, .05, .02], [.1 * s, .03, -.2, .17, .018], [.16 * s, .05, -.5, .2, .016], [.16 * s, .05, -.72, .16, .012], [.165 * s, .05, -.85, .06, .01]]; loft(k, w, { c: '#a9dcff', c2: '#dff3ff', m: 'gloss', seg: 18 }); k.tube([[-.03 * s, 0, .06], [-.06 * s, .03, -.2], [-.04 * s, .05, -.5], [.05 * s, .05, -.78], [.17 * s, .05, -.86], [.29 * s, .05, -.76], [.36 * s, .05, -.5], [.27 * s, .03, -.2], [.05 * s, 0, .06]], .014, { c: '#6fb4e8', closed: true, seg: 6, tseg: 40 }); k.tube([[.02 * s, .02, .0], [.12 * s, .05, -.4], [.16 * s, .06, -.72]], .009, { c: '#6fb4e8', seg: 5, tseg: 8 }); k.tube([[.08 * s, .05, -.26], [.22 * s, .06, -.5]], .008, { c: '#6fb4e8', seg: 5, tseg: 6 }); }); }));
    // 얼굴: 커다란 빨간 눈
    k.at({ p: [0, .52, .34] }, () => {
      k.ball([.27, .25, .22], { ...B }); k.both(s => { k.at({ p: [.17 * s, .1, .08], r: [-8, 26 * s, 0] }, () => { k.ball([.165, .2, .14], { c: '#c41f35', c2: '#ff5a55', m: 'gloss', seg: 24 }); k.ball([.05, .06, .02], { c: '#ffffff', m: 'glow', p: [.035 * s + .03, .085, .115], seg: 10 }); k.ball(.018, { c: '#ffffff', m: 'glow', p: [-.02, -.0, .137], seg: 8 }); }); k.tube([[.05 * s, .22, .06], [.07 * s, .34, .12], [.14 * s, .39, .18]], .014, { c: '#2c335c', seg: 6, tseg: 8 }); k.ball([.045, .03, .02], { c: '#ff9db0', p: [.13 * s, -.115, .175], seg: 10 }); });
      k.ring(.055, .013, { c: '#1f2444', arc: 180, r: [0, 0, 180], p: [0, -.09, .208], seg: 12, tseg: 6 });
    });
  },
  flame(k) {
    // 낮은 장작 위에서 크게 타오르는 불꽃
    const log = (r, l, p, a) => k.at({ p, r: a }, () => { k.cyl(r, r, l, { c: '#6d3d22', c2: '#9a5c34', r: [0, 0, 90], seg: 14 }); k.both(s => { k.cyl(r * .86, r * .86, .02, { c: '#f0c48a', p: [l / 2 * s, 0, 0], r: [0, 0, 90], seg: 14 }); k.ring(r * .45, r * .1, { c: '#c98a50', p: [l / 2 * s + .011 * s, 0, 0], r: [0, 90, 0], seg: 12, tseg: 5 }); }); });
    log(.085, .98, [0, .085, .1], [0, 24, 0]); log(.085, .98, [0, .09, -.06], [0, -30, 0]); log(.08, .8, [0, .2, .04], [0, 84, 4]);
    k.ball([.36, .06, .28], { c: '#ff5a14', m: 'glow', p: [0, .16, 0], seg: 14 });
    // 빨강 → 주황 → 노랑 → 하양 (겹겹이 앞으로)
    const fl = (s, x, y, z, c, c2, b = 1) => loft(k, [[x, y, z, .1 * s], [x, y + .1 * s, z, .25 * s], [x - .02 * b * s, y + .28 * s, z, .3 * s], [x - .05 * b * s, y + .48 * s, z, .22 * s], [x + .04 * b * s, y + .66 * s, z, .12 * s], [x + .09 * b * s, y + .82 * s, z, .045 * s], [x + .06 * b * s, y + .93 * s, z, .008]], { c, c2, m: 'glow', up: [0, 0, 1], seg: s > .9 ? 18 : 12, tseg: s > .9 ? 20 : 14 });
    k.at({ s: [1, 1, .55] }, () => {
      fl(1.5, 0, .14, 0, '#ff8a0a', '#f52c10'); fl(.82, -.36, .12, .02, '#ff8a0a', '#f52c10', -1); fl(.74, .36, .12, .02, '#ff8a0a', '#f52c10');
      [1, -1].forEach(s => { const L = (q, x, y, z, c, c2, b) => k.at({ s: [1, 1, .45], p: [0, 0, z * s] }, () => fl(q, x, y, 0, c, c2, b)); L(1.04, 0, .16, .34, '#ffd21f', '#ff9410'); L(.46, -.35, .16, .17, '#ffd21f', '#ff9410', -1); L(.42, .35, .16, .16, '#ffd21f', '#ff9410'); L(.6, 0, .19, .47, '#fffbe0', '#ffe23a'); });
    });
    [[-.42, 1.02, .05], [.46, 1.1, .045], [.3, 1.36, .035], [-.3, 1.42, .04]].forEach(([x, y, r]) => k.ball([r, r * 1.5, r], { c: '#ffb81f', c2: '#ff6a14', m: 'glow', p: [x, y, 0], seg: 8 }));
  },
  plane(k) {
    const W = { c: '#1f7fdc', c2: '#5cb8f8', m: 'gloss' }, R = { c: '#e2342f', c2: '#ff6a55', m: 'gloss' };
    k.at({ p: [0, .56, 0], r: [0, -36, 0] }, () => k.at({ r: [-10, 0, 0] }, () => {
      const body = [[0, .13, -.86, .05, .06], [0, .09, -.6, .13, .15], [0, .02, -.24, .215, .235], [0, 0, .2, .235, .25], [0, 0, .5, .21, .225], [0, -.02, .7, .13, .14]];
      loft(k, body, { c: '#cfe2f5', c2: '#ffffff', m: 'gloss', seg: 24, tseg: 30, end: 1 });
      k.both(s => k.tube([[.075, .1, -.84], [.14, .07, -.6], [.215, .01, -.24], [.236, -.015, .2], [.212, -.03, .5], [.135, -.045, .7], [.04, -.05, .815]].map(p => [p[0] * s, p[1], p[2]]), .02, { ...R, seg: 6, tseg: 26 })); k.ball(.045, { ...R, p: [0, -.04, .82], seg: 12 });
      // 큰 날개 + 엔진
      k.both(s => {
        loft(k, [[.14 * s, -.08, .1, .27, .05], [.52 * s, -.03, -.06, .2, .042], [.92 * s, .05, -.26, .125, .03], [1.02 * s, .13, -.32, .09, .025]], { ...W, up: [0, 1, 0], seg: 16 });
        loft(k, [[.04 * s, .15, -.76, .13, .032], [.38 * s, .19, -.9, .075, .024]], { ...W, seg: 12 });
        k.at({ p: [.46 * s, -.17, .1] }, () => { k.lathe([[0, -.17], [.06, -.17], [.1, -.04], [.11, .08], [.1, .16], [.075, .15]], { ...R, sharp: true, r: [90, 0, 0], seg: 20 }); k.cyl(.078, .078, .02, { c: '#33406e', p: [0, 0, .13], r: [90, 0, 0], seg: 16 }); k.ball([.03, .03, .03], { c: '#ffd23f', m: 'gloss', p: [0, 0, .145], seg: 10 }); });
      });
      loft(k, [[0, .15, -.68, .19, .04], [0, .4, -.86, .125, .034], [0, .56, -.98, .08, .026]], { ...R, up: [1, 0, 0], seg: 14 }); k.both(s => k.ball([.012, .05, .05], { c: '#ffd23f', m: 'gloss', p: [.034 * s, .38, -.86], seg: 12 }));
      // 조종석 유리와 동그란 창
      k.ball([.178, .13, .2], { c: '#1d4f9e', c2: '#5cb8f8', m: 'gloss', p: [0, .115, .5], r: [14, 0, 0], seg: 24 }); [-.06, .06].forEach(x => k.at({ p: [x, .115, .5], r: [14, 0, 0] }, () => k.ring(1, .012, { c: 'white', m: 'gloss', r: [0, 90, 0], s: [.19, .126, 1].map((v, i) => i < 2 ? v * .97 : v), arc: 180, seg: 20, tseg: 5 })));
      k.both(s => [-.38, -.23, -.08, .07, .22].forEach(z => k.ball([.02, .048, .042], { c: '#2f7fd0', c2: '#8fdcff', m: 'gloss', p: [(.196 + (z + .38) * .055) * s, .11, z], seg: 12 })));
    }));
    [[-.3, .12, .06, .19], [-.06, .14, .14, .22], [.2, .12, .06, .19], [.02, .27, -.02, .19], [.38, .09, .08, .12], [-.46, .09, .06, .11]].forEach(([x, y, z, r]) => k.ball([r * 1.2, r * .8, r], { c: '#a9d2f5', c2: '#ffffff', p: [x, y, z], seg: 14 }));
  },
  /* ---------- 6 ---------- */
  plate(k) {
    // 식탁 매트째로 비스듬히 세워서 접시·포크·숟가락이 다 보이게
    k.at({ p: [0, .53, .04], r: [-24, 0, 0] }, () => {
      k.box(1.56, 1.08, .06, { c: '#e8503f', c2: '#ff7f68', b: .025 }); [-.42, .42].forEach(y => k.box(1.5, .045, .02, { c: '#ffe2ae', p: [0, y, .03], b: .006, seg: 1 })); [-.7, .7].forEach(x => k.box(.045, 1.02, .02, { c: '#ffe2ae', p: [x, 0, .03], b: .006, seg: 1 }));
      k.at({ p: [0, .0, .03], r: [90, 0, 0] }, () => { k.lathe([[0, .02], [.26, .01], [.3, .04], [.43, .09], [.47, .12], [.45, .135], [.41, .125], [.3, .075], [.26, .055], [0, .05]], { c: '#eef3fb', c2: 'white', m: 'gloss', seg: 48 }); k.ring(.435, .013, { c: '#1f7fdc', m: 'gloss', p: [0, .137, 0], r: [90, 0, 0], seg: 48, tseg: 6 }); k.ring(.275, .008, { c: '#7fbdf5', m: 'gloss', p: [0, .068, 0], r: [90, 0, 0], seg: 40, tseg: 6 }); k.spin(8, i => k.ball([.026, .012, .026], { c: i % 2 ? '#ff7a9d' : '#1f7fdc', m: 'gloss', p: [0, .104, .362], r: [22, 0, 0], seg: 10 })); });
      const S = { c: '#8a9ab2', c2: '#e6edf6', m: 'gloss' };
      k.at({ p: [-.585, 0, .065] }, () => { loft(k, [[0, -.36, 0, .036, .018], [0, -.2, .01, .026, .018], [0, .06, .01, .022, .018], [0, .14, .01, .06, .02], [0, .2, .01, .07, .02]], { ...S, up: [0, 0, 1], seg: 12 }); [-.05, -.017, .017, .05].forEach(x => k.cap(.0125, .2, { ...S, p: [x, .3, .012], seg: 8 })); });
      k.at({ p: [.585, 0, .065] }, () => { loft(k, [[0, -.36, 0, .036, .018], [0, -.2, .01, .026, .018], [0, .1, .01, .02, .018]], { ...S, up: [0, 0, 1], seg: 12 }); k.ball([.085, .125, .035], { ...S, p: [0, .22, .015] }); k.ball([.062, .095, .02], { c: '#8a9ab2', c2: '#b9c6d8', m: 'gloss', p: [0, .225, .038], seg: 16 }); });
    });
    k.both(s => k.slab([[-.36, 0], [.02, 0], [-.22, .52]], .08, { c: '#a9632f', c2: '#d99350', p: [.42 * s, 0, 0], r: [0, -90, 0], b: .02 }));
  },
  plant(k) {
    k.lathe([[0, 0], [.26, 0], [.29, .03], [.37, .4], [.38, .42], [.43, .42], [.45, .45], [.45, .56], [.42, .58], [.38, .56], [.37, .5], [0, .5]], { c: '#c9552c', c2: '#f58a55', sharp: true, seg: 36 }); k.lathe([[0, 0], [.4, 0], [.44, .02], [.44, .06], [0, .06]], { c: '#a8431f', c2: '#c9552c', sharp: true, p: [0, -.02, 0] }); k.lathe([[0, .55], [.2, .55], [.385, .51]], { c: '#5a3524', c2: '#7a4a30', sharp: true });
    k.at({ p: [0, .23, .335], r: [8, 0, 0] }, () => { k.both(s => k.ball([.022, .032, .014], { c: 'black', m: 'gloss', p: [.085 * s, .02, 0], seg: 10 })); k.ring(.032, .009, { c: '#5a2414', arc: 180, r: [0, 0, 180], p: [0, .005, .008], seg: 10, tseg: 6 }); k.both(s => k.ball([.032, .02, .01], { c: '#ffb199', p: [.15 * s, -.025, -.012], seg: 10 })); });
    // 잎: 휘어지는 넓은 잎 + 잎맥
    const leaf = (a, tilt, L, w, c, c2) => k.at({ p: [0, .5, 0], r: [0, a, 0] }, () => k.at({ r: [tilt, 0, 0] }, () => {
      const P = [[0, 0, 0], [0, L * .3, .01], [0, L * .6, .05 * L], [0, L * .85, .16 * L], [0, L, .32 * L]];
      k.tube(P.slice(0, 3), .022, { c: '#3a8f3f', seg: 7, tseg: 8 }); loft(k, [[...P[1], .02, .014], [0, L * .46, .03 * L, w * .75, .022], [...P[2], w, .024], [...P[3], w * .72, .02], [...P[4], .012, .01]], { c, c2, up: [0, 0, 1], seg: 12, tseg: 16 });
      k.tube([[0, L * .34, .02 * L + .022], [0, L * .6, .05 * L + .026], [0, L * .85, .16 * L + .02], [0, L * .96, .27 * L + .012]], .009, { c: '#d3f59a', seg: 5, tseg: 10 });
    }));
    for (let i = 0; i < 5; i++) leaf(i * 72 + 20, 58, .74, .16, '#237a3c', '#5cc04f'); for (let i = 0; i < 5; i++) leaf(i * 72 - 14, 30, .92, .17, '#2f9146', '#86d653'); [0, 125, 240].forEach(a => leaf(a, 8, 1.0, .15, '#4cb04a', '#b4ec6a'));
  },
  sled(k) {
    k.at({ r: [0, -26, 0], p: [0, .1, 0] }, () => {
      const R = { c: '#d42f33', c2: '#ff5a4a', m: 'gloss' }, w = { c: '#c27a3f', c2: '#efb469' };
      k.both(s => { k.tube([[-.84, .05, .3 * s], [-.5, .035, .3 * s], [.4, .035, .3 * s], [.72, .08, .3 * s], [.93, .28, .3 * s], [.9, .52, .3 * s], [.74, .57, .3 * s], [.66, .47, .3 * s]], .04, { ...R, seg: 10, tseg: 44 }); [-.55, -.02, .48].forEach(x => { k.cyl(.034, .034, .32, { c: '#a9632f', p: [x, .19, .3 * s], seg: 10 }); }); k.box(1.42, .07, .07, { c: '#a9632f', c2: '#c27a3f', p: [-.06, .345, .3 * s], b: .02 }); });
      [-.55, -.02, .48].forEach(x => k.box(.08, .06, .66, { c: '#a9632f', p: [x, .335, 0], b: .02 }));
      [-.27, -.09, .09, .27].forEach(z => k.box(1.5, .055, .155, { ...w, p: [-.06, .405, z], b: .025 })); [-.55, .48].forEach(x => [-.27, -.09, .09, .27].forEach(z => k.ball([.022, .014, .022], { c: '#ffd23f', m: 'gloss', p: [x, .436, z], seg: 8 })));
      k.cap(.036, .72, { ...R, p: [.74, .57, 0], r: [90, 0, 0], seg: 10 });
      k.tube([[.76, .57, .22], [1.0, .5, .24], [1.14, .26, .16], [1.16, .12, 0], [1.14, .26, -.16], [1.0, .5, -.24], [.76, .57, -.22]], .02, { c: '#ffc21a', seg: 7, tseg: 34 });
    });
    // 눈밭
    k.lathe([[0, 0], [.94, 0], [.98, .05], [.92, .11], [.6, .13], [0, .13]], { c: '#8fc0ee', c2: '#ffffff', seg: 40, s: [1, 1, .74] }); [[-.56, .1, .32, .15], [-.36, .1, .46, .1], [.4, .1, -.46, .16], [.64, .1, -.3, .12], [.26, .1, .54, .09]].forEach(([x, y, z, r]) => k.ball([r * 1.3, r * .8, r], { c: '#a5cff5', c2: '#ffffff', p: [x, y, z], seg: 14 }));
    k.at({ p: [-.5, .1, -.42], s: 1.2 }, () => { k.cyl(.04, .05, .2, { c: '#7c5236', p: [0, .08, 0], seg: 8 }); [[.24, .34, .3], [.18, .3, .5], [.12, .24, .68]].forEach(([r, h, y]) => { k.cone(r, h, { c: '#1f7a55', c2: '#4fb383', p: [0, y, 0], seg: 14 }); k.cone(r * .62, h * .5, { c: '#d5ebff', c2: '#ffffff', p: [0, y + h * .27, 0], seg: 14 }); }); });
  },
  slide(k) {
    grass(k, .98, .08, { s: [1, 1, .56] });
    const Y = { c: '#ff9d0a', c2: '#ffd23f', m: 'gloss' }, B = { c: '#1f7fdc', c2: '#5cb4f8', m: 'gloss' }, R = { c: '#d9302f', c2: '#ff6a5c', m: 'gloss' };
    k.at({ p: [0, .04, 0] }, () => {
      // 미끄럼판 (물결 곡선) + 난간
      const P = [[-.22, 1.02], [-.06, .98], [.2, .72], [.46, .4], [.68, .2], [.92, .15]], C = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], p[1], 0))).getPoints(20);
      skin(k, C.map((p, i) => { const q = C[min(20, i + 1)], r = C[max(0, i - 1)], l = Math.hypot(q.x - r.x, q.y - r.y), nx = -(q.y - r.y) / l * .05, ny = (q.x - r.x) / l * .05; return [[p.x + nx, p.y + ny, .24], [p.x, p.y, .24], [p.x, p.y, -.24], [p.x + nx, p.y + ny, -.24]].reverse(); }), { ...Y, c: '#ffb41f', c2: '#ffdc4a' });
      k.both(s => k.tube(P.map(p => [p[0] + .02, p[1] + .09, .25 * s]), .05, { ...R, tseg: 30 }));
      k.cyl(.04, .04, .16, { ...B, p: [.84, .08, 0], seg: 10 }); k.both(s => k.cyl(.035, .035, .46, { ...B, p: [.36, .25, .18 * s], seg: 10 }));
      // 단과 사다리, 지붕
      k.box(.46, .07, .56, { ...R, p: [-.4, 1.0, 0], b: .025 });
      k.both(s => { k.cap(.04, 1.62, { ...B, p: [-.6, .8, .25 * s], seg: 12 }); k.cap(.04, 1.62, { ...B, p: [-.2, .8, .25 * s], seg: 12 }); k.cap(.026, .4, { ...Y, p: [-.4, 1.24, .25 * s], r: [0, 0, 90], seg: 8 }); k.tube([[-.98, .04, .2 * s], [-.62, 1.02, .2 * s]], .035, { ...B, seg: 8, tseg: 4 }); });
      [.2, .42, .64, .86].forEach(y => k.cap(.03, .42, { ...Y, p: [-.98 + (y - .04) * .367, y, 0], r: [90, 0, 0], seg: 8 }));
      k.cone(.52, .4, { c: '#2f9e4a', c2: '#8fe06a', p: [-.4, 1.78, 0], r: [0, 45, 0], seg: 4 }); k.box(.72, .06, .72, { c: '#2f9e4a', p: [-.4, 1.585, 0], b: .025 }); k.ball(.06, { ...Y, p: [-.4, 2.0, 0], seg: 12 });
    });
    tuft(k, .5, .07, .36, 1.4); tuft(k, -.2, .08, .4, 1.2); flower(k, .14, .07, .42, '#ff8fb3', 1.4); flower(k, -.78, .07, .3, '#ffffff', 1.4);
  },
  sleep(k) {
    const W = { c: '#b9743c', c2: '#e3a566' };
    // 밤하늘 머리판: 달과 별
    k.slab(s => { s.moveTo(-.62, 0); s.lineTo(.62, 0); s.lineTo(.62, 1.02); s.absarc(0, 1.02, .62, 0, PI); s.lineTo(-.62, 0); }, .1, { c: '#4a4fc0', c2: '#1c2a7c', p: [0, .1, -.72], b: .03, seg: 18 });
    k.tube([[-.62, .1], [-.62, .6], [-.62, 1.12], [-.44, 1.56], [0, 1.74], [.44, 1.56], [.62, 1.12], [.62, .6], [.62, .1]].map(([x, y]) => [x, y, -.72]), .07, { ...W, seg: 10, tseg: 34 });
    k.slab(s => { s.absarc(0, 0, .2, .8, PI * 2 - .8, false); s.quadraticCurveTo(-.03, 0, .2 * cos(.8), .2 * sin(.8)); }, .08, { c: '#ffc21a', c2: '#ffe873', m: 'gloss', p: [-.24, 1.38, -.64], r: [0, 0, 28], b: .025, seg: 16 });
    [[.16, 1.5, .07], [.42, 1.22, .085], [-.44, 1.08, .06], [.1, 1.24, .04]].forEach(([x, y, r], i) => k.star(r, .04, { c: '#ffe25a', m: i % 2 ? 'gloss' : 'glow', p: [x, y, -.65], r: [0, 0, i * 20], b: .01 }));
    // 침대
    k.both(s => { k.box(.08, .2, 1.36, { ...W, p: [.58 * s, .26, -.02], b: .03 }); k.both(q => k.cyl(.05, .05, .24, { ...W, p: [.56 * s, .1, .62 * q - .02], seg: 10 })); }); k.slab(s => { s.moveTo(-.62, 0); s.lineTo(.62, 0); s.lineTo(.62, .26); s.quadraticCurveTo(0, .42, -.62, .26); s.lineTo(-.62, 0); }, .09, { ...W, p: [0, .14, .7], b: .03 });
    k.box(1.1, .22, 1.3, { c: '#e8eefc', c2: 'white', p: [0, .34, -.02], b: .06 });
    // 베개와 아이
    k.at({ p: [0, .6, -.5], r: [-38, 0, 0] }, () => loft(k, [[-.4, 0, 0, .23, .11], [0, 0, 0, .25, .14], [.4, 0, 0, .23, .11]], { c: '#d5e2fb', c2: 'white', n: 2.8, seg: 18, tseg: 8, up: [0, 0, 1], end: .6 }));
    k.at({ p: [0, .84, -.3], r: [-24, 0, 7] }, () => lite(k, 14, () => {
      const R = [.33, .32, .31]; k.ball(R, { c: 'skin', seg: 26 }); k.both(s => k.ball(.055, { c: 'skin', p: [.32 * s, -.03, 0] })); face(k, { R, eyes: 'sleep', nose: '#f0a98a', scale: 1.25, el: -4 });
      k.ball([.345, .31, .31], { c: '#5a3524', p: [0, .03, -.07] }); k.ball([.2, .08, .12], { c: '#5a3524', p: [.09, .17, .2], r: [-10, 14, -18] }); k.ball([.13, .07, .11], { c: '#5a3524', p: [-.16, .16, .19], r: [-10, -20, 22] });
      // 수면 모자
      k.at({ p: [0, .2, -.03], r: [-12, 0, 0] }, () => { k.ring(.29, .062, { c: 'white', r: [90, 0, 0], seg: 24, tseg: 8 }); loft(k, [[0, .02, 0, .28, .27], [.02, .2, 0, .23, .22], [.14, .38, 0, .13], [.36, .4, .04, .075], [.5, .22, .08, .04]], { c: '#7a5ce8', c2: '#a58cff', seg: 16, end: .3, up: [0, 0, 1] }); k.ball(.085, { c: '#ffe25a', p: [.53, .15, .09] }); });
    }));
    // 이불
    loft(k, [[0, .5, -.16, .5, .12], [0, .53, .1, .56, .16], [0, .5, .4, .57, .15], [0, .42, .62, .56, .1]], { c: '#1f8fd8', c2: '#6cc6f7', n: 3, seg: 26, end: .5, up: [0, 1, 0] });
    k.tube([[-.56, .5, -.17], [-.3, .62, -.17], [0, .65, -.17], [.3, .62, -.17], [.56, .5, -.17]], .07, { c: 'white', seg: 9, tseg: 18 });
    [[-.3, .69, .1, 0], [.1, .705, .16, 20], [.36, .665, .36, -14], [-.12, .672, .4, 40], [-.38, .625, .5, 10]].forEach(([x, y, z, a]) => k.at({ p: [x, y, z], r: [-84, 0, a] }, () => k.star(.075, .03, { c: '#fff1a8', b: .006 }))); k.both(s => k.ball([.075, .06, .08], { c: 'skin', p: [.16 * s, .7, -.13], seg: 12 }));
    [[.5, 1.36, .15, -8, '#8e63d6'], [.68, 1.6, .2, 4, '#5f86ea'], [.94, 1.86, .27, 12, '#2fa8ea']].forEach(([x, y, s, a, c]) => k.slab([[-.5, .5], [.5, .5], [.5, .28], [-.12, -.28], [.5, -.28], [.5, -.5], [-.5, -.5], [-.5, -.28], [.12, .28], [-.5, .28]].map(p => [p[0] * s, p[1] * s]), .07, { c, m: 'gloss', p: [x - .1, y, -.3], r: [0, 20, a], b: .014 }));
  },
  bread(k) {
    k.box(1.62, .08, .8, { c: '#b9743c', c2: '#dca05e', p: [0, .04, 0], b: .035 }); k.both(s => k.box(1.5, .01, .012, { c: '#99592a', p: [0, .082, .2 * s], b: 0 }));
    const sh = g => s => { const w = .33 - g, b = .0 + g, t = .62 - g; s.moveTo(-w + .06, b); s.lineTo(w - .06, b); s.quadraticCurveTo(w, b, w, b + .06); s.lineTo(w, .3); s.bezierCurveTo(w + .13, .36, w + .1, t, w - .1, t); s.quadraticCurveTo(0, t + .05, -w + .1, t); s.bezierCurveTo(-w - .1, t, -w - .13, .36, -w, .3); s.lineTo(-w, b + .06); s.quadraticCurveTo(-w, b, -w + .06, b); };
    // 덩어리
    k.at({ p: [-.24, .08, 0], r: [0, 90, 0] }, () => { k.slab(sh(0), 1.0, { c: '#d98a3c', c2: '#a8551f', b: .06, seg: 18 }); k.slab(sh(.055), .05, { c: '#ffe2ae', c2: '#fff0cc', p: [0, 0, .492], b: .01, seg: 10 }); [-.3, -.08, .14].forEach(z => k.tube([[-.2, .645, z - .05], [0, .672, z], [.2, .645, z + .05]], .03, { c: '#f3c283', seg: 8, tseg: 10 })); });
    // 잘라 낸 식빵
    const slice = (p, r) => k.at({ p, r }, () => { k.slab(sh(0), .13, { c: '#d98a3c', c2: '#a8551f', b: .03, seg: 10 }); [1, -1].forEach(s => k.slab(sh(.05), .03, { c: '#ffe2ae', c2: '#fff0cc', p: [0, 0, .06 * s], b: .008, seg: 10 })); [[-.12, .2], [.1, .34], [-.04, .44], [.14, .14], [-.16, .36], [.02, .26]].forEach(([x, y]) => k.both(s => k.ball([.018, .014, .006], { c: '#eebf7c', p: [x, y, .076 * s], seg: 6 }))); });
    slice([.42, .08, .02], [0, 84, 5]); slice([.55, .075, .14], [-62, 40, 0]);
  },
};

/* 삼각형 예산(단어당 9천 이하): 부품이 많은 모델은 분할 수를 낮춰서 만들기 */
const LOD = { win: 14, blink: 20, sit: 14, zip: 20, dip: 16, sip: 14, pot: 16, hot: 20, dot: 20, hug: 12, fun: 9, tub: 15, bath: 10, cup: 20, ship: 16, shell: 16, chair: 14, whale: 18, whisk: 18, clock: 26, ring: 28, king: 14, wing: 20, dolphin: 18, block: 16, blue: 16, clam: 18, fly: 14, flame: 18, plane: 18, plate: 32, plant: 8, sled: 14, sleep: 12 };
export default Object.fromEntries(Object.entries(WORDS3).map(([id, f]) => [id, LOD[id] ? k => lite(k, LOD[id], () => f(k)) : f]));
