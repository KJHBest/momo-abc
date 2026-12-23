/* 단어 모델 4: 블렌드(br·cr·dr·fr·gr·tr·st·sn·sp·sw) / 매직 e / 이중모음 / r 통제 모음 */
import { THREE, rng } from '../kit.js';
import { animal, kid, ears, face } from '../critters.js';

/* ---------- 이 파일 전용 도우미 ---------- */
const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2;
const mix = (a, b, t) => a + (b - a) * t;

/** 두께 있는 자유곡면 (천·왕관·상자·입). f(u,v) → [x,y,z], close = u 방향으로 이어짐. 가장자리는 둥글게 마감 */
function sheet(k, f, nu, nv, th, o = {}) {
  const pos = [], nor = [], idx = [], e = 1e-3, A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), P = [], NN = [], TU = [], TV = [];
  const cl = o.close, at = (u, v) => new THREE.Vector3(...f(u, v));
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, u0 = cl ? u - e : Math.max(0, u - e), u1 = cl ? u + e : Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e);
    A.copy(at(u1, v)).sub(at(u0, v)); B.copy(at(u, v1)).sub(at(u, v0));
    N.crossVectors(A, B); if (N.lengthSq() < 1e-13) { const w = v < .5 ? v + .04 : v - .04; N.crossVectors(at(u1, w).sub(at(u0, w)), at(u, w + e).sub(at(u, w - e))); } N.normalize();
    P.push(at(u, v)); NN.push(N.clone()); TU.push(A.clone().normalize()); TV.push(B.clone().normalize());
  }
  const id = (i, j) => i * (nv + 1) + j, put = (p, n) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); return pos.length / 3 - 1; };
  const grid = (rows, flip) => { for (let a = 0; a < rows.length - 1; a++) for (let b = 0; b < rows[0].length - 1; b++) { const p = rows[a][b], q = rows[a + 1][b], r = rows[a + 1][b + 1], s = rows[a][b + 1]; flip ? idx.push(p, r, q, p, s, r) : idx.push(p, q, r, p, r, s); } };
  for (const s of [1, -1]) { const rows = []; for (let i = 0; i <= nu; i++) { rows.push([]); for (let j = 0; j <= nv; j++) { const q = id(i, j); rows[i].push(put(P[q].clone().addScaledVector(NN[q], s * th / 2), NN[q].clone().multiplyScalar(s))); } } grid(rows, s < 0); }
  const rim = (list, out, flip) => { const rows = list.map((q, i) => [[1, 0], [0, 1], [-1, 0]].map(([n, t]) => { const d = NN[q].clone().multiplyScalar(n).addScaledVector(out[q], t); return put(P[q].clone().addScaledVector(d, th / 2), d); })); grid(rows, flip); };
  const neg = l => l.map(v => v.clone().negate()), us = [...Array(nu + 1).keys()], vs = [...Array(nv + 1).keys()];
  rim(us.map(i => id(i, nv)), TV, false); rim(us.map(i => id(i, 0)), neg(TV), true);
  if (!cl) { rim(vs.map(j => id(nu, j)), TU, true); rim(vs.map(j => id(0, j)), neg(TU), false); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return k.geo(g, o);
}
/** 얼굴체와 같은 점 눈 + 하이라이트 */
const eye = (k, p, q = 1, r = [0, 0, 0]) => k.at({ p, r, s: q }, () => { k.ball([.045, .06, .028], { c: 'black', m: 'gloss' }); k.ball(.015, { c: '#ffffff', m: 'glow', p: [.014, .022, .026] }); });
const smile = (k, p, w = .05, r = [0, 0, 0], t = .011) => k.ring(w, t, { c: 'ink', arc: 180, r: [r[0], r[1], 180], p, seg: 12, tseg: 6 });
/** 주황 아기 고양이 (모모 스타일): 줄무늬 + 하늘색 목도리 */
const FUR = '#f9983c', STR = '#dd6f22';
function kitten(k, o = {}) {
  animal(k, { c: FUR, belly: 'cream', ear: 'point', tail: 'long', nose: 'pink', tipC: 'cream', pose: 'sit', ...o, onHead: q => { [-1, 0, 1].forEach(i => q.ball([.022, .02, .1], { c: STR, p: [i * .085, .312 - Math.abs(i) * .012, .1], r: [30, 0, 0] })); o.onHead && o.onHead(q); } });
  const st = (o.pose || 'sit') === 'sit', lie = o.pose === 'lie';
  k.at({ p: st ? [0, .635, .04] : lie ? [0, .25, .2] : [0, .53, .19], r: [st ? 6 : lie ? 60 : 52, 0, 0] }, () => { k.ring(.2, .062, { c: '#5cb8ee', r: [90, 0, 0], seg: 20, tseg: 8 }); if (o.knot !== false) k.at({ p: [.1, -.02, .2] }, () => { k.ball(.062, { c: '#4aa6e0' }); k.cap(.045, .2, { c: '#5cb8ee', p: [.03, -.1, .02], r: [-12, 0, 18] }); }); });
}
/** 두 발로 선 아기 고양이 (kid 자세 그대로 사용) */
const catKid = (k, o = {}) => { const FC = o.skin || FUR, SC = o.stripe || STR; const ball = k.ball, at0 = k.at; if (o.headR) k.at = (q, fn) => at0.call(k, q.p && q.p[0] === 0 && q.p[1] === 1 ? { ...q, r: o.headR } : q, fn); k.ball = (r, q) => r === .055 ? k : ball(r, q); /* 사람 귀는 빼기 */ kid(k, { skin: FUR, top: FUR, pants: FUR, shoes: 'cream', nose: 'pink', hairStyle: 'none', ...o, onHead: q => { ears(q, 'point', { c: FC }); [-1, 0, 1].forEach(i => q.ball([.022, .02, .1], { c: SC, p: [i * .085, .292 - Math.abs(i) * .012, .1], r: [30, 0, 0] })); q.both(s => [0, 1].forEach(i => q.cap(.007, .16, { c: '#fff3df', p: [.31 * s, -.1 - i * .06, .17], r: [0, 25 * s, 90 + (i ? 10 : -4) * s] }))); o.onHead && o.onHead(q); } }); k.ball = ball; if (o.headR) k.at = at0; if (!o.top) k.ball([.13, .17, .1], { c: 'cream', p: [0, .48, .085] }); if (o.scarf !== false) k.ring(.17, .06, { c: '#5cb8ee', p: [0, .715, .01], r: [90, 0, 0] }); if (o.tail !== false) k.tube([[0, .32, -.14], [.06, .3, -.32], [.16, .48, -.42], [.14, .7, -.4]], .05, { c: FC, c2: SC }); };
/** 안에서 만드는 공의 분할 수 상한 (털·갑옷에 가려지는 몸통용) */
const lean = (k, n, fn) => { k.max = n; fn(); k.max = 0; };
/** 음표 */
const note = (k, p, c, q, two) => k.at({ p, s: q }, () => { k.ball([.1, .075, .06], { c, r: [0, 0, 22], p: [0, .075, 0], m: 'gloss' }); k.cap(.022, .42, { c, p: [.08, .28, 0], m: 'gloss' }); if (two) { k.ball([.1, .075, .06], { c, r: [0, 0, 22], p: [.3, .1, 0], m: 'gloss' }); k.cap(.022, .42, { c, p: [.38, .31, 0], m: 'gloss' }); k.box(.34, .08, .05, { c, p: [.23, .49, 0], r: [0, 0, 5], m: 'gloss' }); } else k.tube([[.08, .47, 0], [.18, .38, 0], [.2, .26, 0]], .03, { r2: .012, c, m: 'gloss' }); });
/** 편지 봉투 (앞면 +Z, 가운데가 원점): 덮개 선 + 우표 + 소인 */
const letter = (k, w, h, c, c2, stamp, o) => k.at(o, () => {
  k.box(w, h, .035, { c, b: .014 }); k.slab([[-w * .485, h * .485], [w * .485, h * .485], [0, -h * .06]], .012, { c: c2, p: [0, 0, .021], b: .004 }); k.both(s => k.cap(.007, w * .56, { c: c2, p: [w * .27 * s, -h * .24, .018], r: [0, 0, 62 * s] }));
  k.ball([.05, .05, .018], { c: '#e2303c', p: [0, -h * .05, .03], m: 'gloss' }); if (stamp) { k.box(w * .19, h * .3, .014, { c: '#fffdf8', p: [w * .36, h * .3, .034], b: 0 }); k.box(w * .145, h * .23, .016, { c: stamp, p: [w * .36, h * .3, .036], b: 0 }); k.star(w * .05, .016, { c: '#fff6d8', p: [w * .36, h * .3, .04], b: 0 }); }
});
/** 풀밭 원판 */
const turf = (k, r, o = {}) => k.lathe([[0, 0], [r * .92, 0], [r, .04], [r * .97, .1], [r * .8, .13], [0, .14]], { c: '#4f9c48', c2: '#8ed05c', seg: 32, ...o });
const flower = (k, p, c = 'pink', q = 1) => k.at({ p, s: q }, () => { k.cyl(.01, .012, .12, { c: 'green', p: [0, .06, 0], seg: 6 }); k.at({ p: [0, .13, 0], r: [35, 0, 0] }, () => { k.fan(5, () => k.ball([.03, .034, .015], { c, p: [0, .04, 0] })); k.ball(.024, { c: 'yellow', p: [0, 0, .012] }); }); });
const tuft = (k, p, q = 1, c = '#5fb84e') => k.at({ p, s: q }, () => [-28, 0, 26].forEach((a, i) => k.cone(.022, .16, { c, c2: '#a4dc6a', p: [-S(a * PI / 180) * .07, .07, i % 2 * .02], r: [0, 0, a], seg: 6 })));
/** 물방울: 꼭지점이 위 (높이 약 2.6 r) */
const drop = (k, r, o = {}) => k.lathe([[0, -r], [r * .62, -r * .8], [r, 0], [r * .72, r * .72], [r * .26, r * 1.35], [0, r * 1.75]], { c: '#2f8fe6', c2: '#8fdcff', m: 'gloss', seg: 20, ...o });
/** 바퀴 (축 = X) */
const wheel = (k, p, r, w, o = {}) => k.at({ p, r: [0, 90, 0] }, () => { k.ring(r - w * .42, w * .5, { c: o.c || '#3a3540', seg: 26, tseg: 10, s: [1, 1, 1.15] }); k.cyl(r - w * .6, r - w * .6, w * .8, { c: o.hub || 'cream', r: [90, 0, 0] }); k.ball([r * .3, r * .3, w * .56], { c: o.cap || 'gold', m: 'gloss' }); });

/* ---------- 모델 ---------- */
const defs = {
  brush(k) {
    // 종이에 빨간 물감을 쓱! 칠하는 커다란 붓
    k.at({ r: [0, 14, 0] }, () => {
      k.at({ p: [-.12, 0, 0], r: [-32, 0, 0] }, () => {
        k.box(1.36, .92, .05, { c: '#f1e6d2', c2: '#fffdf8', p: [0, .47, 0], b: .015 });
        const R = { c: '#e01f2e', m: 'gloss' }, P = [[-.5, .62], [-.36, .72], [-.24, .62], [-.16, .44], [-.04, .36], [.08, .46], [.14, .56]];
        k.at({ s: [1, 1, .16], p: [0, 0, .03] }, () => k.tube(P.map(p => [p[0], p[1], 0]), .1, { ...R, seg: 8, tseg: 28 })); [[-.46, .3, .04], [-.32, .22, .026], [.28, .2, .034]].forEach(([x, y, r]) => k.ball([r, r, .014], { ...R, p: [x, y, .03] })); k.ball([.035, .06, .014], { ...R, p: [-.24, .5, .03] });
      });
      k.at({ p: [.04, .4, .02], r: [16, 0, -38], s: 1.12 }, () => {
        k.lathe([[0, 0], [.025, .03], [.085, .15], [.135, .31], [.142, .42], [.14, .44]], { c: '#d5152a', c2: '#ff3f38', m: 'gloss', seg: 20 }); k.lathe([[.141, .4], [.143, .46], [.132, .56], [.12, .62]], { c: '#d99a52', c2: '#f0c27e', seg: 20, s: [.985, 1, .985] });
        for (let i = 0; i < 8; i++) k.at({ r: [0, i * 45, 0] }, () => k.cone(.056, .13 + (i % 2) * .05, { c: '#ff3f38', m: 'gloss', p: [0, .47 + (i % 2) * .025, .122], r: [-4, 0, 0], s: [1, 1, .45], seg: 8 }));
        k.lathe([[.12, .54], [.13, .56], [.12, .7], [.105, .82], [.1, .84]], { c: '#8fa3bd', c2: '#f1f6fc', m: 'gloss', sharp: true, seg: 24 }); [.6, .76].forEach(y => k.ring(.122 - (y - .6) * .08, .014, { c: '#c9d5e4', m: 'gloss', p: [0, y, 0], r: [90, 0, 0] }));
        k.lathe([[0, .82], [.095, .83], [.12, .98], [.105, 1.2], [.07, 1.5], [.06, 1.62], [.045, 1.7], [0, 1.72]], { c: '#1673e0', c2: '#4fb4ff', m: 'gloss', seg: 24 }); k.lathe([[.066, 1.53], [.064, 1.62], [.046, 1.705], [0, 1.725]], { c: '#ffc21c', m: 'gloss', seg: 20, s: [1.06, 1.005, 1.06] });
      });
    });
  },
  bridge(k) {
    const arc = x => .62 - x * x * .52;
    k.cyl(.98, .9, .16, { c: '#8a6a4a', c2: '#a98258', p: [0, .08, 0], seg: 36 });
    [1, -1].forEach(s => k.slab(q => { const a = .42; q.moveTo(C(a + .55) * .97, S(a + .55) * .97); for (let i = 1; i <= 12; i++) { const t = mix(a + .55, -a - .55, i / 12); q.lineTo(C(t) * .97, S(t) * .97); } q.quadraticCurveTo(.36, -.2, .5, .1); q.quadraticCurveTo(.62, .5, C(.97) * .97, S(.97) * .97); }, .2, { c: '#58aa4c', c2: '#7cc955', p: [0, .22, 0], r: [-90, 0, s > 0 ? 0 : 180], b: .05 }));
    k.cyl(.9, .9, .12, { c: '#45b4ee', p: [0, .17, 0], m: 'gloss', seg: 36 });
    [[-.05, .62, .2], [.12, .8, .14], [.02, -.6, .2], [-.1, .4, .12]].forEach(([x, z, w]) => k.cap(.016, w, { c: '#d9f5ff', p: [x, .235, z], r: [0, 25, 90] }));
    for (let i = 0; i < 11; i++) { const x = (i - 5) * .155, y = arc(x); k.box(.142, .07, .72, { c: i % 2 ? '#d59a5c' : '#c4854a', p: [x, y, 0], r: [0, 0, Math.atan(-1.04 * x) * 180 / PI], b: .02, seg: 1 }); }
    k.both(s => {
      const pt = (x, h) => [x, arc(x) + h, .33 * s];
      k.tube([-.84, -.45, 0, .45, .84].map(x => pt(x, -.07)), .05, { c: '#9c6236' });
      k.tube([-.8, -.45, 0, .45, .8].map(x => pt(x, .36)), .042, { c: '#e0a565' });
      [-.8, -.4, 0, .4, .8].forEach(x => { const e = Math.abs(x) > .7; k.cap(e ? .058 : .04, e ? .62 : .46, { c: '#b97842', p: pt(x, e ? .15 : .16) }); if (e) k.ball(.072, { c: '#ffcf57', p: pt(x, .48), m: 'gloss' }); });
    });
    tuft(k, [-.78, .3, .42], 1); tuft(k, [.72, .3, .5], .9); flower(k, [.86, .3, .22], 'pink'); flower(k, [-.68, .3, .58], 'white');
  },
  crab(k) {
    const c = '#f0443a', d = '#d92f2b', hi = '#ff7a5c';
    k.ball([.5, .33, .36], { c: d, c2: hi, p: [0, .4, 0], m: 'gloss', seg: 28 });
    k.ball([.4, .2, .3], { c: '#ffd9b8', p: [0, .29, .06], seg: 20 });
    k.both(s => {
      k.cap(.04, .26, { c, p: [.15 * s, .76, .14], r: [8, 0, -8 * s] }); k.ball(.105, { c: '#fff8ee', p: [.17 * s, .9, .16], m: 'gloss' }); eye(k, [.165 * s, .9, .255], 1.15);
      k.ball([.055, .032, .02], { c: '#ffb09a', p: [.29 * s, .42, .305], r: [0, 42 * s, 0] });
      [0, 1, 2].forEach(i => k.tube([[.34 * s, .32, .14 - i * .16], [.62 * s, .4, .16 - i * .2], [.76 * s, .03, .2 - i * .25]], .058, { r2: .026, c }));
      k.tube([[.4 * s, .46, .16], [.64 * s, .5, .26], [.68 * s, .68, .26]], .07, { c });
      k.at({ p: [.68 * s, .88, .26], r: [0, 0, -14 * s], s: [s, 1, 1] }, () => {
        k.ball([.185, .19, .13], { c: d, c2: hi, m: 'gloss' });
        k.tube([[.09, .1, 0], [.17, .26, 0], [.08, .42, 0], [-.03, .46, 0]], .092, { r2: .022, c: hi, m: 'gloss' });
        k.tube([[-.1, .08, 0], [-.17, .2, 0], [-.12, .32, 0]], .072, { r2: .02, c: hi, m: 'gloss' });
      });
    });
    smile(k, [0, .43, .352], .06, [0, 0, 0], .014);
    [[-.18, .66, -.05], [.12, .69, -.1], [0, .64, -.2]].forEach(p => k.ball([.045, .02, .045], { c: '#ffb09a', p }));
  },
  crown(k) {
    const n = 7, R = .52, h = u => { const t = (u * n + 9) % 1, a = 1 - Math.abs(t * 2 - 1); return .4 + Math.pow(a, 1.25) * .42; };
    sheet(k, (u, v) => { const a = u * TAU, r = R + v * h(u) * .2; return [S(a) * r, .06 + v * h(u), C(a) * r]; }, n * 10, 6, .05, { close: true, c: '#ee8f0c', c2: '#ffc21c', m: 'gloss' });
    [[.09, .062], [.36, .034]].forEach(([y, r]) => k.ring(R + y * .2 + .012, r, { c: '#ffb71a', p: [0, y, 0], r: [90, 0, 0], m: 'gloss', seg: 40 }));
    k.dome([.5, .3, .5], { c: '#b3214a', c2: '#e8446c', p: [0, .1, 0], seg: 24 }); k.cyl(.5, .5, .08, { c: '#b3214a', p: [0, .08, 0] });
    for (let i = 0; i < n; i++) k.at({ r: [0, (i + .5) * 360 / n, 0] }, () => {
      k.ball(.075, { c: '#ffb71a', c2: '#ffdc50', p: [0, .92, R + .17], m: 'gloss' });
      const col = ['#e8344a', '#2f8fe6', '#35b866'][i % 3];
      k.ball([.085, .105, .045], { c: col, p: [0, .225, R + .062], m: 'gloss' }); k.ring(.092, .018, { c: '#ffcf3a', p: [0, .225, R + .055], s: [1, 1.18, 1], m: 'gloss', seg: 18, tseg: 6 });
      k.at({ r: [0, 180 / n, 0] }, () => k.ball(.036, { c: '#fff3dc', p: [0, .225, R + .065], m: 'gloss' }));
      k.ball([.03, .045, .02], { c: '#fff3dc', p: [0, .54, R + .125], m: 'gloss' });
    });
  },
  cricket(k) {
    // 가을밤에 귀뚤귀뚤: 짙은 갈색, 뒤로 넘긴 긴 더듬이, 납작한 날개
    const g = '#7d4a2c', d = '#4a2a1c', l = '#a9693c';
    turf(k, .84, { c: '#2f7d57', c2: '#62b36a', s: [1, 1, .62] }); [[-.62, .16, 1.5], [.66, -.12, 1.9], [.4, .34, 1.1], [-.3, -.34, 1.6]].forEach(([x, z, q]) => tuft(k, [x, .1, z], q, '#3f9a5c'));
    k.at({ p: [0, .12, 0], r: [0, -44, 0], s: .96 }, () => { k.max = 15;
      k.ball([.25, .2, .44], { c: d, c2: g, p: [0, .33, -.2], r: [-5, 0, 0] }); k.ball([.2, .12, .38], { c: '#e0b070', p: [0, .24, -.14], r: [-5, 0, 0] });
      k.both(s => { k.at({ p: [.1 * s, .47, -.24], r: [-7, 3 * s, -14 * s] }, () => { k.ball([.16, .07, .42], { c: '#8f5a32', c2: '#c98a50' }); [-.2, -.02, .16].forEach(z => k.tube([[-.1, .058, z], [0, .078, z - .03], [.1, .052, z]], .014, { c: '#5d3520', tseg: 4, seg: 5, caps: false })); }); k.tube([[.08 * s, .33, -.58], [.14 * s, .4, -.76], [.2 * s, .52, -.86]], .028, { r2: .01, c: d }); });
      k.ball([.245, .225, .17], { c: '#5a3322', c2: '#8a5230', p: [0, .4, .16] });
      k.at({ p: [0, .52, .4], r: [0, 34, 0], s: .98 }, () => {
        k.ball([.29, .28, .26], { c: g, c2: l, seg: 24 });
        k.both(s => { k.ball([.075, .09, .03], { c: '#fff3dc', p: [.13 * s, .04, .222], r: [0, 25 * s, 0], m: 'gloss' }); eye(k, [.13 * s, .035, .243], 1.15, [0, 25 * s, 0]); k.ball([.045, .028, .016], { c: '#ff8f7a', p: [.2 * s, -.085, .175], r: [0, 40 * s, 0] }); });
        smile(k, [0, -.08, .25], .055, [0, 0, 0], .014);
      });
      k.both(s => k.tube([[.1 * s, .76, .44], [.17 * s, 1.0, .4], [.34 * s, 1.1, .0], [.46 * s, 1.0, -.5], [.52 * s, .86, -.86]], .02, { r2: .009, c: d, tseg: 16, seg: 5 }));
      k.both(s => {
        k.tube([[.17 * s, .3, -.14], [.36 * s, .52, -.4], [.43 * s, .74, -.62]], .125, { r2: .055, c: '#6b3d26', c2: l }); k.tube([[.43 * s, .74, -.62], [.45 * s, .38, -.72], [.43 * s, .05, -.76]], .046, { r2: .034, c: d }); k.ball([.05, .035, .11], { c: d, p: [.43 * s, .035, -.72] });
        [.22, .0].forEach((z, i) => k.tube([[.14 * s, .3, z], [.34 * s, .3, z + .06 - i * .06], [.38 * s, .03, z + .12 - i * .14]], .036, { c: d }));
      });
    });
    k.max = 0; k.at({ r: [0, 20, 0] }, () => { note(k, [.36, .98, .06], '#7a5ce8', .95, true); note(k, [.06, 1.16, .0], '#ff7a1c', .72, false); });
  },
  dress(k) {
    const P = '#ff7fae', L = '#ffb3cf';
    const skirt = (y0, y1, r0, r1, amp, c, c2) => sheet(k, (u, v) => { const a = u * TAU, r = mix(r0, r1, Math.pow(v, .85)) * (1 + amp * v * C(a * 11)); return [S(a) * r, mix(y0, y1, v) + .02 * v * C(a * 11), C(a) * r * .74]; }, 66, 5, .035, { close: true, c, c2 });
    skirt(.7, .13, .2, .56, .06, P, '#ff9cc2'); skirt(.62, .03, .2, .53, .07, '#fff0f5', '#ffe0ec'); skirt(.72, .38, .215, .43, .07, '#ff96bd', L);
    k.lathe([[.19, .68], [.215, .78], [.25, .94], [.255, 1.04], [.2, 1.1], [.12, 1.12]], { c: P, c2: '#ff9cc2', s: [1, 1, .72], seg: 26 });
    k.ball([.135, .03, .1], { c: '#d9507f', p: [0, 1.108, 0] });
    k.both(s => { k.ball([.15, .13, .14], { c: P, c2: L, p: [.27 * s, 1.0, 0], r: [0, 0, -24 * s] }); k.ring(.085, .026, { c: '#fff0f5', p: [.345 * s, .915, 0], r: [90, 38 * s, 0], seg: 16, tseg: 6 }); k.ball([.1, .035, .05], { c: '#fff6fa', p: [.075 * s, 1.09, .115], r: [35, 0, -24 * s] }); });
    k.ring(.212, .04, { c: '#e6487d', p: [0, .72, 0], r: [90, 0, 0], s: [1, .76, 1], m: 'gloss' });
    k.at({ p: [0, .72, .19] }, () => { k.both(s => { k.ball([.085, .055, .035], { c: '#e6487d', p: [.075 * s, .01, 0], r: [0, 0, 18 * s], m: 'gloss' }); k.cap(.026, .2, { c: '#e6487d', p: [.045 * s, -.1, .03], r: [-20, 0, 14 * s] }); }); k.ball(.038, { c: '#ff8fb3', m: 'gloss', p: [0, 0, .015] }); });
    [.86, .96].forEach(y => k.ball(.02, { c: 'white', p: [0, y, y > .9 ? .186 : .172], m: 'gloss' }));
  },
  drip(k) {
    const m = { c: '#7f96b2', c2: '#c9dbee', m: 'gloss' };
    k.lathe([[0, 0], [.5, 0], [.62, .05], [.66, .2], [.6, .22], [.54, .12], [0, .1]], { c: '#7fc4e8', c2: '#e6f6ff', m: 'gloss', seg: 36, p: [.02, 0, .1] });
    k.cyl(.56, .54, .05, { c: '#49b3f0', p: [.02, .13, .1], m: 'gloss' }); [.14, .26].forEach((r, i) => k.ring(r, .016, { c: '#dff6ff', p: [-.16, .16, .16], r: [90, 0, 0], seg: 24, tseg: 5 }));
    k.at({ r: [0, -90, 0], p: [0, 0, .1] }, () => { // 앞(+Z) → 왼쪽(-X)
      k.cyl(.12, .15, .5, { ...m, p: [0, .34, -.42] }); k.ring(.13, .035, { c: '#8fa1b5', p: [0, .16, -.42], r: [90, 0, 0], m: 'gloss' });
      k.tube([[0, .5, -.42], [0, 1.02, -.42], [0, 1.1, -.24], [0, 1.1, -.02], [0, 1.04, .13], [0, .9, .16]], .115, { ...m, seg: 16, tseg: 30 });
      k.cyl(.145, .145, .09, { c: '#8fa1b5', p: [0, .88, .16], m: 'gloss' });
      k.cyl(.05, .07, .2, { ...m, p: [0, 1.26, -.3] });
      k.at({ p: [0, 1.38, -.3] }, () => { k.spin(4, () => { k.cap(.05, .24, { c: '#e8453c', p: [.12, 0, 0], r: [0, 0, 90], m: 'gloss' }); k.ball(.068, { c: '#ff6a55', p: [.24, 0, 0], m: 'gloss' }); }); k.ball([.09, .06, .09], { c: '#ffd9a0', p: [0, .03, 0], m: 'gloss' }); });
      drop(k, .2, { p: [0, .5, .16], c: '#1f7fe0', c2: '#6fd0ff' }); k.ball([.034, .06, .03], { c: '#ffffff', m: 'glow', p: [.14, .57, .24] });
    });
  },
  frame(k) {
    const rect = (w, h, r) => q => { q.moveTo(-w + r, -h); q.lineTo(w - r, -h); q.quadraticCurveTo(w, -h, w, -h + r); q.lineTo(w, h - r); q.quadraticCurveTo(w, h, w - r, h); q.lineTo(-w + r, h); q.quadraticCurveTo(-w, h, -w, h - r); q.lineTo(-w, -h + r); q.quadraticCurveTo(-w, -h, -w + r, -h); };
    const hole = (w, h, r, iw, ih, ir) => q => { rect(w, h, r)(q); const p = new THREE.Path(); rect(iw, ih, ir)(p); q.holes.push(p); };
    k.at({ p: [0, .6, 0], r: [-9, 0, 0] }, () => {
      k.slab(hole(.6, .52, .07, .4, .32, .03), .12, { c: '#8f5a30', c2: '#b97a45', b: .035 });
      k.slab(hole(.55, .47, .06, .45, .37, .04), .13, { c: '#d9995b', c2: '#efb878', b: .03, p: [0, 0, .045] });
      k.slab(hole(.425, .345, .04, .385, .305, .02), .07, { c: '#ffb71a', c2: '#ffcf3a', b: .014, p: [0, 0, .06], m: 'gloss' });
      k.both(x => k.both(y => { k.ball([.075, .075, .04], { c: '#ffb71a', p: [.5 * x, .42 * y, .11], m: 'gloss' }); [0, 90].forEach(a => k.ball([.03, .06, .025], { c: '#ffcf3a', p: [(.5 - (a ? .1 : 0)) * x, (.42 - (a ? 0 : .1)) * y, .108], r: [0, 0, a], m: 'gloss' })); }));
      k.ring(.05, .016, { c: '#d9a02a', p: [0, .555, 0], m: 'gloss' });
    });
    k.both(s => k.box(.12, .9, .05, { c: '#7c4c28', p: [.47 * s, .44, -.2], r: [17, 0, 0] })); k.box(.86, .06, .04, { c: '#7c4c28', p: [0, .16, -.28] });
  },
  fries(k) {
    const r = rng('fries');
    const se = (a, w, d) => { const c = C(a), s = S(a), q = .5; return [Math.sign(s) * Math.pow(Math.abs(s), q) * w, Math.sign(c) * Math.pow(Math.abs(c), q) * d]; };
    const top = u => { const c = C(u * TAU); return c > 0 ? .62 - .16 * Math.pow(c, 1.5) * 1 : .62 + .2 * Math.pow(-c, .7); };
    const wall = (g, off) => (u, v) => { const [x, z] = se(u * TAU, .33 + off, .15 + off), y = v * top(u) * g, t = 1 + y * .42; return [x * t, .02 + y, z * t]; };
    sheet(k, wall(1, 0), 64, 6, .035, { close: true, c: '#d9281f', c2: '#f4513e' });
    k.box(.62, .05, .27, { c: '#c4231b', p: [0, .03, 0] });
    k.star(.13, .05, { c: '#ffd23f', p: [0, .24, .185], r: [-6, 0, 0] });
    for (let i = 0; i < 26; i++) { const x = -.36 + (i % 9) * .09 + r.range(-.015, .015), z = [.1, 0, -.1][Math.floor(i / 9)], h = r.range(.6, .85) + (z < 0 ? .14 : 0) + (z > .05 ? -.1 : 0); k.box(.078, h, .078, { c: r.pick(['#ff9200', '#ffa60a', '#ff9c05']), c2: '#ffc61a', p: [x * 1.02, .4 + h / 2, z], r: [r.range(-5, 5) + z * 40, r.range(-20, 20), -x * 28 + r.range(-6, 6)], b: .014, seg: 1 }); }
  },
  grass(k) {
    const r = rng('grass'); k.lathe([[0, 0], [.55, 0], [.62, .08], [.52, .2], [.28, .27], [0, .28]], { c: '#8a5a36', c2: '#6fae45', seg: 28 });
    k.lathe([[.61, .09], [.58, .17], [.4, .27], [0, .31]], { c: '#4f9c48', c2: '#6cbf4c', seg: 28 });
    for (let i = 0; i < 52; i++) { const a = i * 2.4, d = Math.sqrt(i / 52) * .5, h = mix(1.05, .62, d / .5) * r.range(.78, 1.12), l = d * .62 + r.range(.02, .14), b = a + r.range(-.5, .5), x = S(a) * d, z = C(a) * d, y = .24 - d * d * .4; k.at({ p: [x, y, z], r: [0, b * 180 / PI, 0] }, () => k.tube([[0, 0, 0], [0, h * .55, l * .22], [0, h, l]], .085, { r2: .008, c: r.pick(['#2f8a36', '#3fa03f', '#55b53c']), c2: r.pick(['#93dc4c', '#7ccc46', '#b4e85a']), tseg: 5, seg: 6, caps: false, s: [1, 1, .55] })); }
    k.at({ p: [-.24, .2, .5], r: [48, -20, 0] }, () => { k.dome([.09, .075, .1], { c: '#e8453c', m: 'gloss' }); k.ball(.05, { c: 'black', p: [0, .02, .09] }); [[.04, .06, 0], [-.045, .055, .02], [.02, .055, -.055]].forEach(p => k.ball(.018, { c: 'black', p })); });
    flower(k, [.3, .2, .46], '#fff6e8', 1.35); flower(k, [.46, .14, .3], '#ffd0e0', 1.1);
  },
  grin(k) {
    const on = (x, y, o = 1) => .34 * Math.sqrt(Math.max(.01, 1 - (x / .36) ** 2 - (y / .34) ** 2)) * o;
    kitten(k, { eyes: 'happy', mouth: 'none', nose: null, muzzle: 0, head: 1.32, eyeScale: 1.2, el: 12, onHead: q => {
      const W = .225, up = t => -.075 - .03 * (1 - t * t) + .035 * t * t, dn = t => up(t) - .005 - .165 * Math.sqrt(Math.max(0, 1 - t * t * .98));
      const m = (a, b, w, o) => (u, v) => { const t = (u * 2 - 1) * w, x = t * W, y = mix(dn(t), up(t), mix(a, b, v)); return [x, y, on(x, y) + o]; };
      sheet(q, m(-.1, 1.1, 1, 0), 24, 6, .024, { c: '#7d2434' }); sheet(q, m(.5, .99, .9, .012), 24, 3, .024, { c: '#fffdf6', m: 'gloss' }); sheet(q, m(.03, .3, .62, .012), 14, 3, .02, { c: '#ff7f8e' });
      [-.6, -.3, 0, .3, .6].forEach(t => { const x = t * W, y = mix(dn(t), up(t), .74); q.cap(.004, .06, { c: '#cdbfae', p: [x, y, on(x, y) + .025] }); });
      q.ball([.036, .026, .022], { c: 'pink', m: 'gloss', p: [0, -.045, .345] });
      q.both(s => [0, 1].forEach(i => q.cap(.007, .2, { c: '#fff3df', p: [.4 * s, -.06 - i * .07, .16], r: [0, 25 * s, 90 + (i ? 10 : -4) * s] })));
    } });
  },
  train(k) {
    k.at({ r: [0, -44, 0] }, () => {
      for (let i = 0; i < 7; i++) k.box(.72, .06, .11, { c: '#a06a3c', p: [0, .03, -.63 + i * .21], b: 0 }); k.both(s => k.box(.05, .06, 1.5, { c: '#aab4c2', p: [.24 * s, .085, 0], m: 'gloss' }));
      k.box(.46, .14, 1.24, { c: '#e8453c', p: [0, .36, 0], b: .04 }); k.both(s => k.box(.03, .05, 1.2, { c: 'gold', p: [.235 * s, .36, 0], b: .01 }));
      k.cap(.235, .92, { c: '#3d86e0', c2: '#3d86e0', p: [0, .66, .16], r: [90, 0, 0], m: 'gloss' }); k.cyl(.245, .245, .2, { c: '#2d5fb8', p: [0, .66, .5], r: [90, 0, 0], m: 'gloss' }); k.ring(.19, .034, { c: 'gold', p: [0, .66, .6], m: 'gloss' });
      [-.02, .26].forEach(z => k.ring(.238, .022, { c: 'gold', p: [0, .66, z], m: 'gloss' }));
      k.ball([.16, .16, .06], { c: '#ffe9c9', p: [0, .66, .6] }); k.ball([.08, .08, .05], { c: '#ffe36a', p: [0, .66, .65], m: 'glow' });
      k.lathe([[.075, .85], [.075, 1.02], [.14, 1.14], [.15, 1.2], [.1, 1.21], [.09, 1.16]], { c: '#e8453c', p: [0, 0, .4], sharp: true, seg: 20 }); k.ring(.145, .025, { c: 'gold', p: [0, 1.18, .4], r: [90, 0, 0], m: 'gloss' });
      k.dome(.1, { c: 'gold', p: [0, .88, .1], m: 'gloss' }); k.cyl(.1, .1, .06, { c: 'gold', p: [0, .87, .1], m: 'gloss' });
      k.box(.56, .3, .5, { c: '#e8453c', p: [0, .57, -.4], b: .04 }); k.both(x => k.both(z => k.box(.07, .4, .07, { c: '#e8453c', p: [.24 * x, .86, -.4 + .21 * z], b: .02 }))); k.box(.42, .3, .02, { c: '#2d3f66', p: [0, .84, -.6] });
      k.box(.68, .09, .64, { c: '#2d5fb8', p: [0, 1.09, -.4], b: .04, m: 'gloss' }); k.box(.44, .07, .44, { c: '#3d86e0', p: [0, 1.15, -.4], b: .03, m: 'gloss' });
      k.both(s => { [[.44, .13], [.13, .13], [-.36, .19]].forEach(([z, r]) => { k.at({ p: [.26 * s, r + .11, z], r: [0, 90, 0] }, () => { k.ring(r - .03, .034, { c: '#ffb71a', seg: 20, tseg: 6, m: 'gloss' }); k.cyl(r - .03, r - .03, .035, { c: '#b8302a', r: [90, 0, 0] }); k.fan(3, () => k.cap(.014, r * 1.7, { c: '#ffcf3a', p: [0, 0, .02 * s] })); k.ball(.04, { c: '#ffcf3a', m: 'gloss', p: [0, 0, .02 * s] }); }); }); k.cap(.024, .7, { c: '#dfe6ee', p: [.315 * s, .24, .1], r: [84, 0, 0], m: 'gloss' }); });
      k.at({ p: [0, .22, .66] }, () => { k.slab([[-.27, -.1], [.27, -.1], [.2, .1], [-.2, .1]], .1, { c: '#ffb71a', r: [-24, 0, 0], m: 'gloss' }); [-.12, 0, .12].forEach(x => k.cap(.018, .19, { c: '#d98a1c', p: [x, 0, .055], r: [-24, 0, -x * 60] })); });
      [[0, 1.3, .36, .1], [.03, 1.42, .24, .14], [-.02, 1.56, .04, .17], [.1, 1.5, .1, .1]].forEach(([x, y, z, r]) => k.ball(r, { c: '#dfe9f5', c2: '#ffffff', p: [x, y, z] }));
    });
  },
  truck(k) {
    k.at({ r: [0, -42, 0] }, () => {
      k.box(.6, .12, 1.4, { c: '#5a6478', p: [0, .26, 0], b: .04 });
      k.box(.7, .72, .86, { c: '#f5e2c4', c2: '#fff3dc', p: [0, .7, -.28], b: .06, seg: 3 }); k.box(.72, .15, .87, { c: '#e8453c', p: [0, .58, -.28], b: .03 }); [-.55, -.01].forEach(z => k.box(.73, .74, .045, { c: '#e8453c', p: [0, .7, z], b: .02 }));
      k.both(s => k.heart(.24, .03, { c: '#ff7a5c', p: [.355 * s, .8, -.28], r: [0, 90 * s, 0] }));
      k.box(.64, .36, .5, { c: '#d9342c', c2: '#f0554a', p: [0, .5, .44], b: .08, seg: 3, m: 'gloss' }); k.box(.6, .4, .4, { c: '#f0554a', p: [0, .78, .38], b: .1, seg: 3, m: 'gloss' });
      k.box(.5, .24, .03, { c: '#bfe8ff', c2: '#7cc9f2', p: [0, .8, .575], b: .014, m: 'gloss' }); k.both(s => { k.box(.03, .22, .22, { c: '#bfe8ff', c2: '#7cc9f2', p: [.297 * s, .81, .4], b: .014, m: 'gloss' }); k.ball([.075, .075, .04], { c: '#fff2b0', p: [.22 * s, .52, .69], m: 'gloss' }); k.ring(.075, .018, { c: '#dfe6ee', p: [.22 * s, .52, .69], m: 'gloss', seg: 18 }); k.cap(.014, .1, { c: '#dfe6ee', p: [.324 * s, .56, .33], r: [90, 0, 0] }); k.box(.05, .13, .07, { c: '#c42a24', p: [.36 * s, .76, .56], b: .02 }); k.box(.12, .07, .04, { c: '#e8453c', p: [.24 * s, .3, -.71], m: 'gloss' }); });
      [0, 1, 2].forEach(i => k.cap(.012, .2, { c: '#8c1f1b', p: [0, .46 + i * .045, .694], r: [0, 0, 90] })); smile(k, [0, .52, .69], .01);
      k.box(.7, .1, .1, { c: '#dfe6ee', p: [0, .3, .7], b: .045, m: 'gloss' });
      k.both(s => [.42, -.46].forEach(z => { wheel(k, [.31 * s, .19, z], .19, .15); k.at({ p: [.33 * s, .2, z], r: [0, 90, 0] }, () => k.ring(.22, .03, { c: z > 0 ? '#c42a24' : '#5a6478', arc: 180, seg: 16 })); }));
    });
  },
  stop(k) {
    const oct = R => [...Array(8)].map((_, i) => [C(PI / 8 + i * PI / 4) * R, S(PI / 8 + i * PI / 4) * R]);
    k.lathe([[0, 0], [.34, 0], [.36, .05], [.3, .11], [.1, .15], [0, .15]], { c: '#7d8798', c2: '#b3bdca', seg: 28 });
    k.cyl(.05, .05, 1.3, { c: '#9fabba', c2: '#d3dce6', p: [0, .7, -.02], m: 'gloss' }); k.ball(.055, { c: '#d3dce6', p: [0, 1.35, -.02], m: 'gloss' });
    k.at({ p: [0, 1.12, .07] }, () => {
      k.slab(oct(.56), .08, { c: '#fff4ea', b: .025, m: 'gloss' }); k.slab(oct(.495), .06, { c: '#d81f1f', c2: '#f2352f', p: [0, 0, .032], b: .015, m: 'gloss' });
      k.at({ p: [-.01, -.13, .075], s: 1.12 }, () => { const w = { c: '#fffaf2' }; k.slab(s => { s.moveTo(-.07, -.13); s.lineTo(.07, -.13); s.quadraticCurveTo(.135, -.11, .135, 0); s.lineTo(.135, .11); s.lineTo(-.135, .11); s.lineTo(-.135, 0); s.quadraticCurveTo(-.135, -.11, -.07, -.13); }, .06, { ...w, b: .022 }); [[-.1, .26, 5], [-.034, .31, 1], [.034, .29, -2], [.1, .23, -6]].forEach(([x, h, a]) => k.cap(.032, h, { ...w, p: [x, .06 + h / 2, 0], r: [0, 0, a], s: [1, 1, .85] })); k.cap(.034, .2, { ...w, p: [.17, .03, 0], r: [0, 0, -42], s: [1, 1, .85] }); });
      k.both(s => k.ball(.026, { c: '#aab4c2', p: [0, .43 * s, .068], m: 'gloss' }));
    });
    tuft(k, [-.27, .08, .12], 1.1); tuft(k, [.25, .08, .16], .9); flower(k, [.3, .06, -.02], 'yellow', .9);
  },
  stick(k) {
    const b = '#8a5226', l = '#b8773e';
    k.at({ r: [0, 0, -24] }, () => {
      k.tube([[0, .02, 0], [.05, .3, .02], [-.02, .62, 0], [.05, .92, 0], [.0, 1.22, .02], [.06, 1.5, 0]], .095, { r2: .058, c: b, c2: l, tseg: 26, caps: false });
      k.tube([[.03, .86, 0], [.18, 1.06, .02], [.24, 1.28, 0]], .058, { r2: .04, c: '#a26530', c2: l }); k.tube([[0, .5, 0], [-.13, .62, .03], [-.17, .74, .04]], .046, { r2: .034, c: '#955a2a', c2: l });
      k.at({ p: [.063, 1.505, 0], r: [0, 0, -14] }, () => { k.cyl(.058, .06, .03, { c: '#f0cc92' }); k.ring(.03, .006, { c: '#c08a4c', p: [0, .016, 0], r: [90, 0, 0] }); });
      k.at({ p: [-.17, .745, .04], r: [0, 0, 12] }, () => k.cyl(.034, .036, .02, { c: '#f0cc92' }));
      k.ball([.05, .062, .03], { c: '#6d3d18', p: [.02, .3, .09] }); k.ball([.025, .035, .02], { c: '#4f2b10', p: [.02, .3, .108] });
      [[.0, .5, .078, 9], [.015, .72, .074, -8], [.035, 1.04, .07, 6], [-.03, .13, .08, 4], [.03, 1.32, .06, -6]].forEach(([x, y, z, a]) => k.cap(.009, .15, { c: '#6d3d18', p: [x, y, z], r: [0, 0, a] }));
      k.at({ p: [.245, 1.28, 0] }, () => { k.leaf(.34, .15, .035, { c: '#3f9a3c', c2: '#8fd64c', r: [0, -14, -30] }); k.leaf(.28, .13, .035, { c: '#4fae44', c2: '#a3e05a', r: [0, 10, 26] }); k.cap(.007, .24, { c: '#c9f08a', p: [.065, .13, .018], r: [0, 0, -29] }); });
    });
  },
  snail(k) {
    const b = '#ffb877';
    k.at({ r: [0, -52, 0] }, () => {
      k.tube([[0, .04, -1], [0, .09, -.7], [0, .13, -.3], [0, .16, .1], [0, .2, .4], [0, .36, .58], [0, .58, .6]], .02, { r2: .175, c: '#f59a50', c2: '#ffc98f', seg: 14, tseg: 28 });
      k.ball([.2, .055, .6], { c: '#ffe2bd', p: [0, .055, 0] });
      const sp = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = -1.9 + t * TAU * 2.15, R = .36 * Math.pow(1 - t, .85); sp.push([0, .6 + S(a) * R, -.2 + C(a) * R]); }
      k.tube(sp, .235, { r2: .05, c: '#d8468f', c2: '#ff86a8', tseg: 72, seg: 14, m: 'gloss' });
      k.both(s => { const q = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = -1.9 + t * TAU * 2.15, R = .36 * Math.pow(1 - t, .85), w = mix(.235, .05, t); q.push([s * w * .98, .6 + S(a) * R, -.2 + C(a) * R]); } k.tube(q, .032, { r2: .012, c: '#ffd9a0', tseg: 60, seg: 6 }); });
      k.at({ p: [0, .68, .62], r: [0, 62, 0] }, () => {
        k.ball([.225, .21, .2], { c: b, c2: '#ffd9b0' });
        k.both(s => { k.cap(.032, .3, { c: b, p: [.1 * s, .27, 0], r: [0, 0, -12 * s] }); k.ball(.085, { c: '#fff8ee', p: [.135 * s, .44, .01], m: 'gloss' }); eye(k, [.135 * s, .44, .082], 1); k.ball([.042, .026, .015], { c: 'blush', p: [.15 * s, -.04, .145], r: [0, 44 * s, 0] }); });
        smile(k, [0, -.02, .196], .055, [0, 0, 0], .013);
      });
    });
  },
  snow(k) {
    const flake = (c, c2) => { k.fan(6, () => { k.cyl(.036, .046, .52, { seg: 8, c, c2, p: [0, .25, 0], m: 'gloss' }); [.24, .37].forEach((y, i) => k.both(s => k.cyl(.026, .034, i ? .15 : .21, { seg: 7, c, c2, p: [(i ? .05 : .075) * s, y + (i ? .045 : .06), 0], r: [0, 0, -52 * s], m: 'gloss' }))); k.ball(.055, { c: c2, p: [0, .52, 0], m: 'gloss', seg: 9 }); }); k.ball([.1, .1, .06], { c: c2, m: 'gloss' }); };
    k.lathe([[0, 0], [.66, 0], [.76, .06], [.68, .19], [.44, .3], [.2, .37], [0, .38]], { c: '#7fb6ee', c2: '#ffffff', seg: 30 });
    k.ball([.3, .17, .24], { c: '#8fc2f2', c2: '#ffffff', p: [-.42, .16, .22] }); k.ball([.26, .15, .24], { c: '#8fc2f2', c2: '#ffffff', p: [.45, .14, .2] }); k.ball([.22, .12, .2], { c: '#8fc2f2', c2: '#ffffff', p: [.05, .12, .5] });
    k.at({ p: [0, .84, 0], r: [0, 0, 8] }, () => flake('#2f9df0', '#8fd8ff'));
    k.at({ p: [-.6, .5, .14], s: .48, r: [0, 0, 12] }, () => flake('#6a8df5', '#b9ccff')); k.at({ p: [.6, .43, .18], s: .42, r: [0, 0, -10] }, () => flake('#35bfe0', '#a6f0ff'));
    [[-.16, .33, .3, .07], [.24, .3, .36, .055], [.02, .24, .7, .045]].forEach(([x, y, z, r]) => k.ball(r, { c: '#d3e6f9', c2: '#ffffff', p: [x, y, z] }));
  },
  spoon(k) {
    const m = { c: '#8fa6c4', c2: '#f2f7fd', m: 'metal' };
    k.at({ r: [-6, 0, -26] }, () => {
      k.at({ p: [0, 1.3, 0] }, () => { const f = d => (u, v) => { const a = u * TAU, w = .27 * v, y = C(a) * v; return [S(a) * w * (1 - .1 * y), y * .37, -.13 * (1 - v * v) - .0 + .02 * y]; }; sheet(k, f(), 30, 7, .035, { close: true, ...m }); k.ring(1, .07, { c: '#eef4fb', s: [.268, .37, .25], p: [0, 0, .005], m: 'gloss', seg: 32, tseg: 6 }); k.ball([.045, .1, .015], { c: '#ffffff', m: 'glow', p: [-.12, .12, -.07], r: [0, 40, -18] }); });
      k.tube([[0, .06, .03], [0, .3, .05], [0, .6, .0], [0, .84, -.03], [0, .98, -.02]], .062, { ...m, s: [1, 1, .7], r2: .058, c: '#8fa6c4', c2: '#e3ecf6' });
      k.ball([.115, .23, .045], { c: '#8fa6c4', c2: '#e3ecf6', p: [0, .22, .04], m: 'metal' }); k.heart(.12, .04, { c: '#ff6f91', p: [0, .24, .075], m: 'gloss' });
    });
  },
  spider(k) {
    const c = '#7a4fd0', d = '#5b35ab', l = '#a883f2';
    k.ball([.4, .36, .4], { c: d, c2: l, p: [0, .56, -.34], seg: 26 }); [[0, .9, -.3, .1], [-.2, .84, -.22, .06], [.2, .84, -.22, .06], [.3, .68, -.1, .05], [.36, .52, -.36, .07], [.3, .72, -.52, .05]].forEach(([x, y, z, r]) => k.ball([r, r * .5, r], { c: '#ffd23f', p: [x, y, z], r: [z < -.4 ? -40 : 10, 0, -x * 170] }));
    k.at({ p: [0, .52, .2] }, () => {
      k.ball([.36, .33, .3], { c, c2: l, seg: 26 });
      k.both(s => { k.ball([.115, .13, .06], { c: '#fffaf2', p: [.13 * s, .07, .255], r: [0, 18 * s, 0], m: 'gloss' }); eye(k, [.12 * s, .065, .315], 1.35, [0, 10 * s, 0]); k.ball(.042, { c: '#fffaf2', p: [.25 * s, .215, .14], m: 'gloss' }); k.ball(.022, { c: 'black', p: [.262 * s, .222, .178], m: 'gloss' }); k.ball([.05, .03, .016], { c: '#ff9ac0', p: [.22 * s, -.07, .222], r: [0, 40 * s, 0] }); });
      smile(k, [0, -.06, .295], .07, [0, 0, 0], .014); k.both(s => k.cone(.016, .045, { c: '#fffaf2', p: [.03 * s, -.145, .275], r: [180, 0, 0] }));
    });
    k.both(s => [[.24, .34], [.08, .14], [-.1, -.12], [-.24, -.42]].forEach(([z, e], i) => { k.tube([[.24 * s, .46, z], [.56 * s, .86 - (i % 3 ? 0 : .06), mix(z, e, .6)], [.78 * s, .46, e * 1.25], [.88 * s, .03, e * 1.5]], .055, { r2: .03, c: d, c2: d, tseg: 14, seg: 8 }); k.ball(.066, { c: '#ffd23f', p: [.88 * s, .045, e * 1.5] }); }));
  },
  spin(k) {
    k.at({ p: [0, .1, 0], r: [0, 0, 9] }, () => catKid(k, { pose: 'arms', eyes: 'happy', mouth: 'open' }));
    k.lathe([[0, 0], [.6, 0], [.64, .03], [.6, .06], [0, .07]], { c: '#8a6bea', c2: '#b79cff', seg: 32 }); k.ring(.42, .02, { c: '#e6dbff', p: [0, .068, 0], r: [90, 0, 0] });
    const arrow = (a0, y0, y1, R0, c) => { const pts = []; for (let i = 0; i <= 9; i++) { const t = i / 9, a = (a0 + t * 215) * PI / 180; pts.push([S(a) * R0, mix(y0, y1, t), C(a) * R0]); } k.tube(pts, .02, { r2: .068, c, m: 'gloss', tseg: 26, seg: 8 }); const a = (a0 + 215) * PI / 180; k.at({ p: pts[9], r: [0, a * 180 / PI, 0] }, () => k.cone(.15, .26, { c, p: [.1, .012, 0], r: [0, 0, -86], m: 'gloss' })); };
    arrow(-170, .26, .5, .64, '#1fb8d8'); arrow(10, .26, .5, .64, '#ff5f94');
  },
  swim(k) {
    k.box(1.7, .36, 1.3, { c: '#2f9fdc', c2: '#8fdcf8', p: [0, .18, 0], b: .12, seg: 3 }); k.box(1.72, .09, 1.32, { c: '#f4fbff', p: [0, .32, 0], b: .044 }); k.box(1.44, .1, 1.04, { c: '#1690dc', p: [0, .335, 0], b: .05, m: 'gloss' });
    for (let i = 0; i < 9; i++) k.both(s => k.box(.1, .03, .1, { c: '#ff7f5c', p: [-.68 + i * .17, .354, .585 * s], b: 0 }));
    [[-.45, .4, .26], [.42, .4, .2], [.5, -.3, .24], [-.52, -.3, .2]].forEach(([x, z, w]) => k.tube([[x - w / 2, .39, z], [x - w / 5, .39, z + .03], [x + w / 5, .39, z - .03], [x + w / 2, .39, z]], .015, { c: '#d6f4ff', tseg: 10, seg: 5 }));
    const sk = '#ffbf94', R = [.33, .32, .31];
    k.ball([.27, .16, .2], { c: '#ff7a3c', p: [0, .4, -.06] }); k.ring(.36, .032, { c: '#e6f9ff', p: [0, .385, .02], r: [90, 0, 0] });
    k.at({ p: [0, .74, .06], r: [-4, 0, -6] }, () => { k.ball(R, { c: sk, seg: 26 }); face(k, { R, nose: '#f0a98a', mouth: 'open', el: -8 }); k.dome([.352, .32, .335], { c: '#e8303a', c2: '#ff6a5c', p: [0, .05, -.03], arc: 92, r: [-14, 0, 0], m: 'gloss' }); k.ring(.338, .02, { c: '#2b62c9', p: [0, .15, -.02], r: [78, 0, 0] }); k.both(s => { k.ring(.082, .022, { c: '#2b62c9', p: [.115 * s, .165, .285], r: [-28, 22 * s, 0], m: 'gloss' }); k.ball([.075, .075, .025], { c: '#9fe6ff', p: [.115 * s, .165, .28], r: [-28, 22 * s, 0], m: 'gloss' }); }); });
    k.tube([[.2, .42, -.04], [.42, .56, -.04], [.55, .8, .02], [.56, 1.04, .1]], .08, { r2: .066, c: sk }); k.ball([.075, .1, .06], { c: sk, p: [.56, 1.12, .12] }); k.cap(.026, .11, { c: sk, p: [.485, 1.1, .13], r: [0, 0, 40] });
    k.tube([[-.22, .42, .04], [-.46, .47, .24], [-.52, .41, .48]], .074, { r2: .064, c: sk }); k.ball([.065, .045, .09], { c: sk, p: [-.53, .4, .54] });
    k.both(s => k.ball([.06, .12, .055], { c: sk, p: [.13 * s, .45, -.42], r: [-30, 0, 0] })); [[-.26, .56, -.44, .07], [.28, .6, -.42, .065], [.02, .66, -.46, .05]].forEach(([x, y, z, r]) => { k.ball(r, { c: '#5cc4f5', c2: '#d9f6ff', p: [x, y, z], m: 'gloss' }); k.cone(r * .9, y - .34, { c: '#8fd8fb', p: [x, .36 + (y - .36) / 2, z], m: 'gloss', seg: 10 }); });
    k.both(s => k.tube([[.7, .3, -.16 + .16 * s], [.7, .62, -.16 + .16 * s], [.8, .7, -.16 + .16 * s], [.91, .58, -.16 + .16 * s], [.91, .02, -.16 + .16 * s]], .028, { c: '#92a5bb', m: 'gloss', seg: 7 }));
  },
  swan(k) {
    // 연못에 뜬 하얀 백조
    const w = { c: '#cddcf2', c2: '#ffffff' };
    const pond = [...Array(36).keys()].map(i => { const a = i / 36 * TAU, r = 1 + .04 * S(a * 3 + 1) + .025 * S(a * 5); return [C(a) * r * .98, S(a) * r * .66]; });
    k.slab(pond.map(p => [p[0] * 1.07, p[1] * 1.09]), .1, { c: '#5aa84a', c2: '#8fd45f', p: [0, .05, 0], r: [-90, 0, 0], b: .035 }); k.slab(pond, .05, { c: '#2f9fe6', c2: '#5cc4f5', p: [0, .095, 0], r: [-90, 0, 0], b: .015, m: 'gloss' });
    k.at({ p: [.06, .1, -.02], r: [0, -58, 0] }, () => {
      [[.44, .62], [.56, .76]].forEach(([a, b]) => k.ring(1, .016, { c: '#d9f4ff', p: [0, .026, -.06], r: [90, 0, 0], s: [a * .8, b * .95, 1], seg: 32 }));
      sheet(k, (u, v) => { const a = u * TAU, t = v * PI, z = -C(t), r = S(t); const up = Math.max(0, -z - .1); return [S(a) * r * .33, .24 + C(a) * r * .25 + up * up * .42 + (C(a) > 0 ? 0 : .02), z * .6 - .06]; }, 20, 12, .01, { close: true, ...w });
      k.tube([[0, .26, .36], [0, .42, .56], [0, .66, .6], [0, .9, .47], [0, 1.12, .4], [0, 1.27, .48]], .13, { r2: .078, ...w, tseg: 24, seg: 12 });
      k.at({ p: [0, 1.29, .52], r: [14, 0, 0] }, () => { k.ball([.115, .11, .15], { c: '#eaf1fc', c2: '#ffffff' }); k.at({ p: [0, -.02, .13], r: [96, 0, 0] }, () => k.lathe([[.062, 0], [.058, .08], [.04, .17], [.02, .21], [0, .22]], { c: '#ff8a14', c2: '#ff6a10', m: 'gloss', s: [1.05, 1, .8] })); k.ball([.05, .045, .05], { c: '#2b2530', p: [0, .035, .135], m: 'gloss' }); k.both(s => { k.ball([.02, .03, .03], { c: 'black', p: [.098 * s, .02, .06], m: 'gloss' }); k.ball(.009, { c: '#ffffff', m: 'glow', p: [.113 * s, .032, .068] }); k.ball([.012, .02, .03], { c: '#ffb0b8', p: [.103 * s, -.03, .02] }); }); });
      // 살짝 든 날개 (깃털 세 겹)
      k.both(s => [[0, .3, .5, .0], [1, .24, .42, .1], [2, .18, .34, .19]].forEach(([i, h, l, y]) => k.at({ p: [(.29 - i * .012) * s, .32 + y, -.08 - i * .06], r: [-14 - i * 9, -7 * s, 16 * s] }, () => { k.max = 14; k.ball([.065, h * .62, l * .92], w); k.max = 8; [0, 1].forEach(j => k.ball([.04, .06, .15], { ...w, p: [.0, -.03 + j * .1 - i * .01, -l * .86 + j * .06], r: [-12, 0, 0] })); k.max = 0; })));
      [-14, 0, 14].forEach(a => k.at({ p: [0, .36, -.58], r: [0, a, 0] }, () => k.ball([.05, .035, .16], { ...w, p: [0, .03, -.1], r: [28, 0, 0] })));
    });
    const pad = (x, z, r, a, fl) => k.at({ p: [x, .13, z], r: [0, a, 0] }, () => { k.slab(s => { s.absarc(0, 0, r, .35, TAU - .35, false); s.lineTo(r * .12, 0); }, .03, { c: '#2f9e4a', c2: '#5fc45a', r: [-90, 0, 0], b: 0, seg: 12 }); if (fl) k.at({ p: [-r * .1, .03, 0] }, () => { [[6, .1, 58], [5, .075, 28]].forEach(([n, l, t], j) => k.spin(n, () => k.at({ r: [t, 0, 0] }, () => k.cone(.036, l * 2, { c: '#ff6f9f', c2: '#ffd0de', p: [0, l * .9, 0], s: [1, 1, .5], seg: 6 })))); k.ball(.034, { c: '#ffc21c', p: [0, .06, 0] }); }); });
    pad(-.58, .36, .19, 60, true); pad(.66, .34, .15, -30, false); pad(-.2, .5, .1, 140, false);
  },
  gate(k) {
    const w = '#d08a4a', w2 = '#f0b878', d = '#a5662f';
    k.box(1.7, .14, .66, { c: '#4f9c48', c2: '#86cc55', p: [0, .07, 0], b: .065, seg: 3 }); [[-.1, .2, .2], [.14, .06, .17], [-.12, -.14, .16], [.1, .27, .1]].forEach(([x, z, r]) => k.ball([r, .03, r * .7], { c: '#d9cdb8', p: [x, .14, z] }));
    k.both(s => { k.box(.17, 1.06, .17, { c: d, c2: '#c98546', p: [.66 * s, .62, 0], b: .03 }); k.box(.23, .06, .23, { c: '#8a5226', p: [.66 * s, 1.16, 0], b: .02 }); k.ball(.09, { c: '#ffb71a', p: [.66 * s, 1.25, 0], m: 'gloss' }); });
    for (let i = 0; i < 6; i++) { const x = -.45 + i * .18, h = .66 + .26 * C((x / .45) * 1.25); k.slab([[-.068, 0], [.068, 0], [.068, h - .07], [0, h], [-.068, h - .07]], .06, { c: w, c2: w2, p: [x, .2, .02], b: .016 }); }
    [.34, .68].forEach(y => k.box(1.12, .1, .05, { c: '#b87239', p: [0, y, .07], b: .016 })); k.box(.09, .98, .045, { c: '#b87239', p: [0, .51, .066], r: [0, 0, -71.5], b: .014 });
    [.34, .68].forEach(y => { k.box(.2, .06, .03, { c: '#565a68', p: [-.5, y, .105], b: .014 }); k.cap(.03, .14, { c: '#565a68', p: [-.575, y, .1] }); k.ball(.016, { c: '#c9d0da', p: [-.46, y, .122] }); });
    k.ring(.055, .018, { c: '#ffb71a', p: [.46, .56, .13], m: 'gloss' }); k.box(.08, .1, .04, { c: '#ffb71a', p: [.46, .62, .105], m: 'gloss' });
    flower(k, [-.72, .13, .2], '#ff6f91', 1.7); flower(k, [.7, .13, .22], '#fff4e2', 1.7); flower(k, [.52, .13, .25], '#ff9a3c', 1.3); tuft(k, [-.52, .13, .2], 1.2); tuft(k, [.62, .13, -.22], 1.2); tuft(k, [-.62, .13, -.2], 1.2);
  },
  game(k) {
    k.at({ p: [0, .56, 0], r: [-16, 0, 0] }, () => {
      const c = '#4b57d8', c2 = '#8b86ff';
      k.slab(s => { s.moveTo(0, .33); s.bezierCurveTo(.2, .33, .26, .4, .42, .4); s.bezierCurveTo(.68, .4, .76, .1, .82, -.2); s.bezierCurveTo(.88, -.5, .62, -.62, .48, -.4); s.bezierCurveTo(.4, -.26, .34, -.2, .2, -.2); s.lineTo(-.2, -.2); s.bezierCurveTo(-.34, -.2, -.4, -.26, -.48, -.4); s.bezierCurveTo(-.62, -.62, -.88, -.5, -.82, -.2); s.bezierCurveTo(-.76, .1, -.68, .4, -.42, .4); s.bezierCurveTo(-.26, .4, -.2, .33, 0, .33); }, .3, { c, c2, b: .11, m: 'gloss', seg: 10 });
      k.both(s => { k.ball([.15, .24, .16], { c, p: [.62 * s, -.25, -.05], r: [0, 0, 18 * s], m: 'gloss' }); k.box(.3, .1, .16, { c: '#2f3a9e', p: [.44 * s, .4, -.04], r: [0, 0, -3 * s], b: .045, m: 'gloss' }); });
      k.at({ p: [-.44, .13, .155] }, () => { k.cyl(.19, .19, .03, { c: '#3a45b8', r: [90, 0, 0] }); k.box(.3, .1, .09, { c: '#fff4e2', b: .025, p: [0, 0, .03] }); k.box(.1, .3, .09, { c: '#fff4e2', b: .025, p: [0, 0, .03] }); });
      k.at({ p: [.44, .13, .155] }, () => { k.cyl(.2, .2, .03, { c: '#3a45b8', r: [90, 0, 0] }); [['#ffc21c', 0, 1], ['#f0353f', 1, 0], ['#35c05e', 0, -1], ['#28b6f0', -1, 0]].forEach(([q, x, y]) => k.ball([.068, .068, .055], { c: q, p: [x * .115, y * .115, .03], m: 'gloss' })); });
      k.both(s => { k.cyl(.125, .125, .04, { c: '#2f3a9e', p: [.19 * s, -.1, .15], r: [90, 0, 0] }); k.cyl(.05, .06, .09, { c: '#ff6f91', p: [.19 * s, -.1, .19], r: [90, 0, 0] }); k.lathe([[0, .0], [.09, 0], [.1, .025], [.085, .05], [.05, .04], [0, .036]], { c: '#ff6f91', c2: '#ff9db4', p: [.19 * s, -.1, .22], r: [90, 0, 0], m: 'gloss' }); });
      k.star(.06, .04, { c: '#ffc21c', p: [0, .2, .16], m: 'gloss' }); k.both(s => k.cap(.018, .09, { c: '#fff4e2', p: [.12 * s, .2, .155], r: [0, 0, 70] }));
    });
  },
  cape(k) {
    // 뒤돌아본 슈퍼 고양이: 커다란 빨간 망토가 주인공
    const cp = (u, v) => { const a = (u - .5) * 2, w = mix(.2, .84, Math.pow(v, .75)), fold = S(a * 11 + 1) * .05 * v; return [a * w - .16 * v * v, .8 - v * .72 + .05 * v * v * a * a, -.13 - .3 * Math.pow(v, 1.2) * (1 - a * a * .5) + fold]; };
    k.at({ r: [0, 176, 0] }, () => {
      catKid(k, { skin: '#9fb0c6', stripe: '#6d809b', pose: 'stand', scarf: false, tail: false, top: '#2f7fe0', pants: '#2f7fe0', shoes: '#ffb71a', mouth: 'smile', headR: [0, -104, 0] });
      sheet(k, cp, 36, 10, .04, { c: '#d3121f', c2: '#ff4038' }); k.ring(.19, .066, { c: '#ff3b3b', p: [0, .74, 0], r: [90, 0, 0] }); k.ball([.07, .07, .04], { c: '#ffb71a', p: [0, .7, .22], m: 'gloss' });
      k.at({ p: [-.07, .4, -.44], r: [18, 180, 0] }, () => { k.star(.25, .06, { c: '#ffc21c', c2: '#ffe05a', m: 'gloss', b: .018 }); });
    });
  },
  bike(k) {
    k.at({ r: [0, -58, 0] }, () => {
      const t = '#12a7a0', T = (a, b, r = .034, c = t) => k.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, { c, m: 'gloss', tseg: 4, seg: 9 });
      const F = [0, .32, .56], B = [0, .32, -.56], P = [0, .3, -.1], H = [0, .82, .36], Q = [0, .76, -.22];
      [F, B].forEach(p => k.at({ p, r: [0, 90, 0] }, () => { k.ring(.275, .052, { c: '#3a3540', seg: 32, tseg: 8 }); k.ring(.225, .02, { c: '#fff1da', seg: 28, tseg: 6 }); k.fan(4, () => k.cyl(.008, .008, .44, { c: '#c3ccd8', seg: 5, r: [0, 0, 22] })); k.ball([.05, .05, .06], { c: '#ff6a4c', m: 'gloss' }); }));
      T(H, P); T(Q, P); T(H, Q); k.both(s => { T([.045 * s, .32, -.56], [.02 * s, .3, -.1], .022); T([.045 * s, .32, -.56], [.015 * s, .72, -.22], .022); T([.05 * s, .32, .56], [.03 * s, .7, .4], .026); });
      T(Q, [0, .88, -.26], .026, '#c3ccd8'); k.ball([.1, .055, .16], { c: '#8a4a2a', p: [0, .92, -.26], m: 'gloss' });
      T(H, [0, .96, .32], .026, '#c3ccd8'); k.tube([[-.24, 1.02, .16], [-.17, 1.03, .3], [0, .97, .33], [.17, 1.03, .3], [.24, 1.02, .16]], .024, { c: '#c3ccd8', m: 'gloss' }); k.both(s => { k.cap(.036, .16, { c: '#ff6a4c', p: [.25 * s, 1.015, .13], r: [90, 0, -14 * s] }); });
      k.at({ p: [0, .84, .56] }, () => { k.lathe([[0, -.12], [.13, -.12], [.18, .12], [.155, .12], [.11, -.08], [0, -.08]], { c: '#c98546', c2: '#efbd7c', sharp: true, seg: 20 }); [-.04, .04].forEach(y => k.ring(.152 + y * .2, .012, { c: '#a5662f', p: [0, y, 0], r: [90, 0, 0] })); k.ring(.17, .022, { c: '#a5662f', p: [0, .12, 0], r: [90, 0, 0] }); [[-.07, .02, '#ff6f91'], [.07, .04, '#ffc21c'], [0, -.06, '#fff4e2']].forEach(([x, z, c]) => flower(k, [x, .06, z], c, 1.5)); });
      k.at({ p: P, r: [0, 90, 0] }, () => { k.ring(.075, .02, { c: '#ffb71a', p: [0, 0, .06], m: 'gloss' }); k.both(s => { k.cap(.017, .2, { c: '#8fa1b5', p: [.06 * s, -.06 * s, .07 * s], r: [0, 0, 45] }); k.box(.13, .035, .09, { c: '#ff6a4c', p: [.125 * s, -.125 * s, .12 * s] }); }); });
      [F, B].forEach((p, i) => k.at({ p, r: [0, 90, 0] }, () => k.ring(.355, .03, { c: t, arc: i ? 130 : 110, r: [0, 0, i ? 30 : 60], seg: 18, m: 'gloss', s: [1, 1, 1.8] })));
      k.ball(.045, { c: '#ff3b3b', p: [0, .56, -.86], m: 'gloss' }); T([.05, .3, -.2], [.2, .03, -.28], .02, '#8fa1b5');
    });
  },
  five(k) {
    k.lathe([[0, 0], [.76, 0], [.8, .05], [.76, .11], [0, .12]], { c: '#3a8fe0', c2: '#7cc6ff', seg: 32 }); k.cyl(.42, .46, .12, { c: '#ffe2b0', p: [0, .16, -.2] });
    k.at({ p: [.03, .22, -.2], s: 1.12 }, () => {
      const n = [[.25, .98, 0], [-.02, .98, 0], [-.2, .98, 0], [-.22, .8, 0], [-.235, .6, 0], [-.1, .635, 0], [.1, .64, 0], [.26, .5, 0], [.27, .28, 0], [.12, .13, 0], [-.08, .12, 0], [-.25, .24, 0]];
      k.tube(n.slice().reverse(), .145, { c: '#e8303f', c2: '#ff6a4c', m: 'gloss', tseg: 60, seg: 14, s: [1, 1, 1.15] });
      k.tube(n.slice(0, 3).map(([x, y]) => [x - .02, y + .06, .125]), .016, { c: '#ffc4b4', m: 'glow' });
    });
    [['#ffbe14', -46, .62], ['#35b84c', -11, .62], ['#ff6f9f', 24, .62], ['#8a5ce8', 59, .62], ['#1fb0e0', 94, .62]].forEach(([c, a, d]) => { const x = S(a * PI / 180) * d * .98, z = C(a * PI / 180) * d - .02; k.at({ p: [x, .27, z], r: [-10, a * .35, 0] }, () => k.star(.18, .1, { c, m: 'gloss', b: .035, inner: .54 })); });
  },
  dice(k) {
    const die = (c, pip, o) => k.at(o, () => { k.box(.62, .62, .62, { c, b: .11, seg: 3, m: 'gloss' }); const f = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, -1], [1, 1], [-1, -1]], 5: [[-1, 1], [1, -1], [1, 1], [-1, -1], [0, 0]], 6: [[-1, 1], [1, -1], [1, 1], [-1, -1], [-1, 0], [1, 0]] };
      [[0, 0, 5], [0, 180, 2], [0, 90, 3], [0, -90, 4], [-90, 0, 6], [90, 0, 1]].forEach(([x, y, n]) => k.at({ r: [x, y, 0] }, () => f[n].forEach(([a, b]) => k.ball([n === 1 ? .085 : .062, n === 1 ? .085 : .062, .018], { c: n === 1 ? '#ff4b46' : pip, p: [a * .165, b * .165, .305] })))); });
    die('#e2252f', '#fffaf2', { p: [-.3, .31, .08], r: [0, 14, 0] }); die('#fff1dc', '#3b3a66', { p: [.42, .4, -.04], r: [0, -22, 17] });
  },
  bone(k) {
    k.at({ r: [0, 0, -40] }, () => {
      const c = { c: '#f2bf7c', c2: '#ffe9c4', m: 'gloss' };
      k.lathe([[.17, -.5], [.135, -.3], [.12, 0], [.135, .3], [.17, .5]], c); k.both(y => k.both(s => k.ball([.2, .19, .17], { ...c, c: y > 0 ? '#f8d49c' : '#efb870', p: [.14 * s, .58 * y, 0], r: [0, 0, 20 * s * y] })));
      k.ball([.05, .035, .015], { c: '#ffffff', m: 'glow', p: [-.2, .64, .14], r: [0, -20, 30] });
      k.ring(.128, .036, { c: '#ff4f74', r: [90, 0, 0] }); k.at({ p: [0, 0, .17], r: [0, 22, 40], s: 1.25 }, () => { k.both(s => { k.ball([.115, .085, .045], { c: '#ff4f74', p: [.115 * s, .02, 0], r: [0, 0, 22 * s], m: 'gloss' }); k.ball([.06, .04, .02], { c: '#d92d55', p: [.11 * s, .02, .034], r: [0, 0, 22 * s] }); k.cap(.03, .17, { c: '#ff4f74', p: [.05 * s, -.09, -.01], r: [0, 0, 22 * s] }); }); k.ball(.05, { c: '#ff86a0', p: [0, 0, .025], m: 'gloss' }); });
    });
  },
  home(k) {
    // 앞벽을 연 우리 집: 거실 소파에 모인 고양이 가족, 지붕 위 하트
    k.at({ r: [0, 14, 0] }, () => {
      k.lathe([[0, 0], [1.02, 0], [1.08, .04], [1.0, .1], [0, .12]], { c: '#4f9c48', c2: '#8ed05c', seg: 28, s: [1, 1, .72] });
      const y = .12, wa = '#ffd98f';
      k.box(1.5, .07, .92, { c: '#b9743c', c2: '#d9995b', p: [0, y + .035, -.06], b: .02, seg: 1 }); k.box(1.46, .84, .06, { c: '#ffc76a', c2: '#ffe6ad', p: [0, y + .48, -.48], b: .01, seg: 1 }); k.both(s => { k.box(.07, .84, .9, { c: '#f0a85c', c2: wa, p: [.72 * s, y + .48, -.06], b: .02, seg: 1 }); k.box(.1, .86, .1, { c: '#fff6e6', p: [.71 * s, y + .48, .38], b: .02, seg: 1 }); }); k.box(1.52, .08, .96, { c: '#fff6e6', p: [0, y + .93, -.06], b: .02, seg: 1 });
      k.slab([[-.74, 0], [.74, 0], [0, .6]], .84, { c: '#ffb85c', c2: '#ffdf9c', p: [0, y + .95, -.08], b: .01 });
      k.both(s => { k.box(1.12, .1, 1.06, { c: '#d9342c', c2: '#ff5f4a', p: [.45 * s, y + 1.24, -.06], r: [0, 0, -39.5 * s], b: .04, seg: 2 }); k.box(1.14, .035, .05, { c: '#fff6e6', p: [.44 * s, y + 1.19, .455], r: [0, 0, -39.5 * s], b: .01, seg: 1 }); });
      k.cap(.055, 1.08, { c: '#b8241f', p: [0, y + 1.63, -.06], r: [90, 0, 0] }); k.box(.17, .34, .17, { c: '#c0693f', p: [.5, y + 1.36, -.26], b: .02 }); k.box(.22, .06, .22, { c: '#fff0d4', p: [.5, y + 1.54, -.26], b: .02 });
      k.heart(.42, .13, { c: '#f0203c', c2: '#ff6a7c', m: 'gloss', b: .04, p: [0, y + 1.98, .0] }); k.heart(.24, .05, { c: '#ff5f7c', m: 'gloss', b: .012, p: [0, y + 1.17, .37] });
      // 거실: 소파, 스탠드, 액자, 깔개
      const F = y + .07; k.ball([.52, .014, .2], { c: '#ff8fb3', p: [-.04, F + .008, .2] });
      k.box(.92, .2, .34, { c: '#1f9f94', c2: '#4fcabb', p: [-.08, F + .12, -.2], b: .05, seg: 1 }); k.box(.94, .34, .13, { c: '#1f9f94', c2: '#4fcabb', p: [-.08, F + .28, -.38], b: .05, seg: 1 }); k.both(s => k.cap(.075, .36, { c: '#178a80', c2: '#3fbcae', p: [-.08 + .49 * s, F + .24, -.18], r: [90, 0, 0] }));
      k.box(.34, .22, .02, { c: '#c0693f', p: [-.1, F + .63, -.44], b: .008 }); k.box(.28, .16, .02, { c: '#bfe8ff', p: [-.1, F + .63, -.43], b: 0 }); k.heart(.1, .02, { c: '#ff5f7c', p: [-.1, F + .63, -.415], b: 0 });
      k.cyl(.07, .08, .03, { c: '#8a5226', p: [.56, F + .015, -.18] }); k.cyl(.014, .014, .44, { c: '#8a5226', p: [.56, F + .23, -.18] }); k.cyl(.075, .13, .16, { c: '#ffd23f', c2: '#fff3b0', m: 'glow', p: [.56, F + .5, -.18] });
      const ring = k.ring, cap = k.cap; k.ring = (R, r, o) => ring.call(k, R, r, { ...o, seg: 7, tseg: 4 }); k.cap = (r, h, o) => k.lathe([[0, -h / 2], [r, -h / 2 + r * .6], [r, h / 2 - r * .6], [0, h / 2]], { ...o, sharp: true, seg: 7 });
      const cat = (p, s, c, st, r) => k.at({ p, s, r: [0, r, 0] }, () => lean(k, 7, () => animal(k, { c, belly: 'cream', ear: 'point', pose: 'sit', tail: 'none', nose: 'pink', eyes: 'happy', eyeScale: 1.35, head: 1.1, onHead: q => [-1, 0, 1].forEach(i => q.ball([.026, .02, .1], { c: st, p: [i * .085, .312 - Math.abs(i) * .012, .1], r: [30, 0, 0] })) })));
      cat([-.34, F + .2, -.16], .43, '#8fa0b8', '#66788f', 8); cat([.16, F + .2, -.16], .41, '#fff0dc', '#e8b88a', -8); cat([-.08, F + .02, .16], .34, FUR, STR, 0);
      k.ring = ring; k.cap = cap; flower(k, [-.9, .1, .3], '#ff6f91', 1.4); flower(k, [.9, .1, .26], '#ffbe14', 1.4); tuft(k, [.78, .1, .42], 1.2);
    });
  },
  cube(k) {
    k.box(1, 1, 1, { c: '#fff0d6', p: [0, .5, 0], b: .1, seg: 3 });
    const P = (r, c, fn) => k.at({ p: [0, .5, 0], r }, () => { k.box(.82, .82, .08, { c, p: [0, 0, .475], b: .039, m: 'gloss' }); k.at({ p: [0, 0, .525] }, fn); }), w = { c: '#fff8ea', m: 'gloss', b: .015 };
    P([0, 0, 0], '#ee2f3c', () => k.star(.3, .07, { ...w, c: '#ffc21c', inner: .52 })); P([0, 90, 0], '#1e86e6', () => k.heart(.5, .07, { ...w, c: '#ff8fb3' })); P([-90, 0, 0], '#ffb80f', () => { k.cyl(.23, .23, .03, { c: '#2fb35a', r: [90, 0, 0], m: 'gloss' }); });
    P([0, 180, 0], '#2fb35a', () => k.slab([[-.28, -.24], [.28, -.24], [0, .27]], .07, { ...w, c: '#fff0d6' })); P([0, -90, 0], '#8a5ce8', () => k.ball([.27, .27, .045], { c: '#7ce0ff', m: 'gloss' }));
  },
  cute(k) {
    // 반짝이는 큰 눈, 발그레한 볼의 분홍 아기 토끼와 하트
    const P = '#ffc4d2', W = '#fffaf6';
    k.at({ r: [0, 12, 0] }, () => {
      lean(k, 18, () => animal(k, { c: P, belly: W, pose: 'sit', ear: 'none', tail: 'puff', tailC: W, head: 1.45, muzzle: 0, nose: null, mouth: 'none', feet: W, eyes: 'dot', eyeScale: 1.75, gap: 29, el: -7, blush: null, fat: .86, onHead: q => {
        const at = (az, el, out = .97) => { const a = az * PI / 180, e = el * PI / 180; return [.36 * S(a) * C(e) * out, .34 * S(e) * out, .34 * C(a) * C(e) * out]; };
        q.both(s => {
          q.at({ p: at(29 * s, -7), r: [7, 29 * s, 0] }, () => { q.ball([.056, .04, .016], { c: '#9a5a3a', p: [0, -.052, .04], m: 'gloss' }); q.ball([.03, .036, .01], { c: '#ffffff', p: [.024, .044, .046], m: 'glow' }); q.ball(.015, { c: '#ffffff', p: [-.03, -.036, .052], m: 'glow' }); });
          q.ball([.078, .05, .02], { c: '#ff6f92', p: at(50 * s, -25), r: [22, 50 * s, 0] });
          q.ring(.028, .0095, { c: '#a8405c', arc: 180, r: [0, 0, 180], p: [.028 * s, -.128, .322] });
        });
        q.ball([.036, .026, .022], { c: '#ff5f8a', p: [0, -.098, .325], m: 'gloss' });
        // 쫑긋한 귀 하나, 접힌 귀 하나
        q.at({ p: [-.15, .29, -.02], r: [-4, 0, 14] }, () => { q.ball([.09, .24, .055], { c: P, p: [0, .18, 0] }); q.ball([.052, .175, .03], { c: '#ff8fae', p: [0, .18, .034] }); });
        q.at({ p: [.15, .29, -.02], r: [-4, 0, -16] }, () => { q.ball([.09, .16, .055], { c: P, p: [0, .11, 0] }); q.ball([.052, .11, .03], { c: '#ff8fae', p: [0, .1, .034] }); q.at({ p: [.035, .24, .035], r: [24, 0, -128] }, () => { q.ball([.085, .15, .05], { c: P, p: [0, .09, 0] }); }); });
        q.at({ p: [.12, .33, .13], r: [-22, 8, -12] }, () => { q.both(s => q.ball([.095, .068, .038], { c: '#f0275a', c2: '#ff6a90', p: [.085 * s, 0, 0], r: [0, 0, 24 * s], m: 'gloss' })); q.ball(.038, { c: '#c91a48', m: 'gloss' }); });
      } }));
      // 가슴 앞에 하트를 꼭 안은 앞발
      k.heart(.34, .13, { c: '#f0203c', c2: '#ff5a78', m: 'gloss', p: [0, .4, .33], r: [-8, 0, 0], b: .04 });
      k.both(s => { k.tube([[.18 * s, .5, .08], [.27 * s, .42, .26], [.16 * s, .37, .4]], .06, { c: P }); k.ball([.068, .062, .055], { c: W, p: [.145 * s, .37, .42] }); });
    });
    [[-.7, 1.28, .28, -14, '#ff3f6e'], [.72, 1.16, .25, 14, '#ff5a86'], [-.64, .66, .17, 10, '#ff7a9e'], [.64, .6, .18, -12, '#ff3f6e'], [.46, 1.66, .16, 8, '#ff7a9e']].forEach(([x, y, q, a, c]) => k.heart(q, q * .32, { c, c2: '#ff8fb0', m: 'gloss', p: [x, y, .1], r: [0, 24, a], b: q * .1 }));
  },
  mute(k) {
    // 음소거: 금지 표시에 갇힌 큼직한 스피커 (소리 물결 없음)
    k.at({ p: [0, 1.03, 0], r: [0, 16, 0] }, () => {
      const B = { c: '#1d3570', c2: '#4f86e6', m: 'gloss' };
      k.at({ s: [1.06, 1.06, .55], p: [-.05, 0, 0] }, () => { k.box(.42, .54, .46, { ...B, p: [-.46, 0, 0], b: .09, seg: 3 }); k.at({ r: [0, 0, -90], p: [.02, 0, 0] }, () => { k.lathe([[.22, -.36], [.25, -.34], [.62, .3], [.66, .36], [.62, .4], [.57, .36], [.22, .06], [0, .02]], { ...B, sharp: true, seg: 36 }); k.ring(.625, .05, { c: '#ffc21c', c2: '#ffe27a', m: 'gloss', p: [0, .38, 0], r: [90, 0, 0], seg: 36 }); k.dome([.22, .16, .22], { c: '#ffc21c', c2: '#ffe27a', m: 'gloss', p: [0, .05, 0] }); }); });
      k.at({ p: [0, 0, .36] }, () => { k.ring(.94, .09, { c: '#e3192c', c2: '#ff403c', m: 'gloss', seg: 44, tseg: 12 }); k.at({ r: [0, 0, 45] }, () => k.box(.155, 1.84, .15, { c: '#e3192c', c2: '#ff403c', m: 'gloss', b: .07, seg: 3 })); });
    });
  },
  mule(k) {
    // 짐을 잔뜩 진 갈색 노새: 말보다 긴 귀, 당나귀보다 긴 다리와 목
    k.at({ r: [0, -16, 0] }, () => lean(k, 20, () => animal(k, { c: '#96623d', belly: '#d9ab7c', muzzleC: '#f0d9bb', ear: 'none', feet: '#3f2d28', tail: 'none', legs: .44, neck: .2, len: .48, head: .86, muzzle: .19, snout: .15, nose: null, mouth: 'none', onHead: q => {
      smile(q, [0, -.125, .585], .06, [8, 0, 0], .013);
      q.both(s => { q.at({ p: [.17 * s, .28, -.04], r: [-6, 0, -24 * s] }, () => { q.ball([.082, .24, .05], { c: '#7c4e30', p: [0, .19, 0] }); q.ball([.047, .17, .03], { c: '#ffc9a8', p: [0, .18, .03] }); }); q.ball([.026, .036, .016], { c: '#5d4038', p: [.075 * s, -.05, .573], r: [-14, 18 * s, 0] }); });
      [[.36, .14], [.41, .02], [.36, -.13], [.24, -.27], [.06, -.34], [-.13, -.36], [-.32, -.35]].forEach(([y, z], i) => q.box(.1, .17, .13, { c: '#33211c', c2: '#5d3a2a', p: [0, y, z], r: [[-20, -5, 24, 50, 72, 84, 88][i] * -1, 0, 0], b: .04 }));
      q.tube([[-.3, -.02, .22], [-.2, -.13, .4], [0, -.03, .5], [.2, -.13, .4], [.3, -.02, .22]], .022, { c: '#d9342c' }); q.both(s => q.ball(.038, { c: '#ffc21c', p: [.27 * s, -.06, .27], m: 'gloss' })); },
      onBody: q => {
        q.ball([.3, .12, .3], { c: '#2f9e8f', p: [0, .17, -.06] });
        q.both(s => { q.at({ p: [.42 * s, .06, -.06], r: [0, 0, 5 * s] }, () => { q.box(.27, .34, .46, { c: '#c98546', c2: '#efbd7c', b: .02 }); [-.12, .02, .16].forEach(y => q.box(.285, .022, .47, { c: '#96592a', p: [0, y - .02, 0], b: 0 })); [-.21, .21].forEach(z => q.box(.29, .36, .05, { c: '#a9682f', p: [0, 0, z], b: .012 })); [[-.05, .1], [.06, -.08], [-.02, -.02]].forEach(([x, z], i) => q.ball(.085, { c: ['#e8303a', '#ffb71a', '#e8303a'][i], p: [x, .18, z], m: 'gloss' })); }); });
        q.ball([.24, .17, .27], { c: '#c9a878', c2: '#f3dfb8', p: [0, .37, -.08] }); q.ring(.215, .024, { c: '#8a5226', p: [0, .37, -.08], s: [1.14, .82, 1], r: [0, 0, 0] }); q.cap(.1, .74, { c: '#3f78c8', c2: '#7fb4f0', p: [0, .56, -.08], r: [0, 0, 90] }); [-.2, .2].forEach(x => q.ring(.1, .016, { c: '#ffc21c', p: [x, .56, -.08], r: [0, 90, 0] }));
        q.tube([[0, .06, -.46], [0, .02, -.6], [0, -.16, -.66], [0, -.4, -.62]], .07, { r2: .035, c: '#33211c', c2: '#5d3a2a' }); } })));
  },
  bee(k) {
    k.cyl(.05, .06, .3, { c: '#3f9a44', p: [0, .15, 0] }); k.both(s => k.ball([.24, .04, .11], { c: '#4fae44', c2: '#93dc58', p: [.22 * s, .06, .05], r: [0, 20 * s, 14 * s] }));
    k.at({ p: [0, .3, 0] }, () => { k.spin(10, i => k.ball([.13, .035, .25], { c: i % 2 ? '#ff86b0' : '#ff6f9f', p: [0, .02, .36], r: [-12, 0, 0], seg: 12 })); k.ball([.24, .09, .24], { c: '#c96a1f', c2: '#ffa12e', p: [0, .03, 0] }); });
    k.at({ p: [0, .7, 0], r: [0, -34, 0] }, () => {
      const Y = '#ffb40a', br = '#5a3420'; k.at({ r: [10, 0, 0] }, () => {
        k.ball([.31, .3, .42], { c: '#ff9f05', c2: '#ffc928', p: [0, 0, -.18], seg: 26 }); [[-.3, .305], [-.06, .312]].forEach(([z, r]) => { const t = (z + .18) / .42, q = Math.sqrt(1 - t * t); k.ring(.31 * q - .034, .05, { c: br, p: [0, 0, z], s: [1, .97, 1.25], seg: 28 }); }); k.cone(.06, .16, { c: br, p: [0, 0, -.62], r: [-90, 0, 0] });
        k.both(s => { k.ball([.2, .035, .3], { c: '#bfe6ff', c2: '#eaf8ff', p: [.24 * s, .4, -.24], r: [22, 38 * s, 44 * s], m: 'gloss' }); k.ball([.13, .03, .2], { c: '#a9dbfb', c2: '#dff4ff', p: [.27 * s, .28, -.42], r: [14, 60 * s, 34 * s], m: 'gloss' }); [-.05, -.25].forEach(z => k.cap(.026, .14, { c: br, p: [.13 * s, -.31, z] })); });
      });
      k.at({ p: [0, .1, .24], r: [0, 38, 0] }, () => { const R = [.3, .285, .27]; k.ball(R, { c: '#ffb40a', c2: '#ffcb30' }); face(k, { R, nose: null, el: 2, scale: 1.25 }); k.both(s => { k.tube([[.09 * s, .25, .04], [.13 * s, .42, .08], [.2 * s, .5, .12]], .02, { c: br }); k.ball(.046, { c: br, p: [.21 * s, .51, .125] }); }); });
    });
  },
  sheep(k) {
    const w = { c: '#d9cfe8', c2: '#fffdf8' };
    k.at({ r: [0, -26, 0] }, () => lean(k, 17, () => animal(k, { c: '#f2bf98', belly: '#f2bf98', muzzleC: '#ffd9bb', ear: 'none', nose: '#d97a7a', feet: '#5a4a56', tail: 'none', muzzle: .15, legs: .24, head: .92,
      onHead: q => { q.both(s => { q.ball([.17, .07, .08], { c: '#eeb48a', p: [.43 * s, .02, -.04], r: [0, 0, -22 * s] }); q.ball([.1, .035, .03], { c: '#ff9fa8', p: [.45 * s, .01, .02], r: [0, 0, -22 * s] }); }); [[0, .32, .12, .15], [.17, .29, .06, .13], [-.17, .29, .06, .13], [.09, .4, -.03, .14], [-.09, .4, -.03, .14], [.24, .2, -.1, .15], [-.24, .2, -.1, .15], [0, .3, -.2, .18]].forEach(([x, y, z, r]) => q.ball(r, { ...w, p: [x, y, z] })); },
      onBody: q => { q.ball([.36, .32, .46], { ...w, p: [0, .06, -.04] }); for (let i = 0; i < 24; i++) { const t = (i + .5) / 24, y = 1 - t * 1.5, a = i * 2.4, h = Math.sqrt(1 - y * y); q.ball(.14, { ...w, p: [S(a) * h * .33, .06 + y * .27, -.04 + C(a) * h * .42], seg: 9 }); } q.ball(.13, { ...w, p: [0, .14, -.52] }); } })));
    tuft(k, [-.42, 0, .42], 1.3); tuft(k, [.38, 0, .2], 1.2); flower(k, [-.5, 0, .28], '#ff6f91', 1.2);
  },
  feet(k) {
    const sk = '#ffa978', s2 = '#ffcfa8';
    k.both(s => k.at({ p: [.25 * s, 0, 0], r: [0, 10 * s, 0] }, () => {
      k.cap(.15, .7, { c: sk, c2: s2, p: [0, .42, -.2] }); k.ball([.17, .15, .2], { c: sk, p: [0, .15, -.22] }); k.ball([.18, .16, .36], { c: sk, c2: s2, p: [0, .14, .06], r: [10, 0, 0], seg: 24 }); k.ball([.21, .11, .2], { c: sk, c2: s2, p: [.0, .11, .28] });
      [[-.155, .1, .43], [-.045, .072, .49], [.04, .064, .475], [.115, .058, .44], [.18, .052, .385]].forEach(([x, r, z]) => { k.ball([r, r * .92, r * 1.1], { c: '#ffc49b', p: [x * s, r * .95, z] }); k.ball([r * .58, r * .2, r * .5], { c: '#ff9fb0', p: [x * s, r * 1.72, z + r * .62], r: [38, 0, 0], m: 'gloss' }); });
      k.lathe([[.165, .62], [.215, .62], [.225, .7], [.215, .8], [.2, .81], [.21, 1.0], [.12, 1.02], [0, 1.02]], { c: '#2a63b8', c2: '#4b8fe6', p: [0, 0, -.2] }); k.ring(.212, .03, { c: '#8fc0f7', p: [0, .635, -.2], r: [90, 0, 0] }); k.ring(.216, .012, { c: '#ffc56a', p: [0, .78, -.2], r: [90, 0, 0] });
    }));
  },
  tea(k) {
    k.lathe([[0, .0], [.3, 0], [.34, .04], [.62, .1], [.7, .15], [.66, .165], [.36, .09], [0, .08]], { c: '#f58fae', c2: '#ffe0ea', m: 'gloss', seg: 32 }); k.ring(.67, .018, { c: '#ffb71a', p: [0, .155, 0], r: [90, 0, 0], m: 'gloss' });
    k.at({ p: [0, .08, 0] }, () => {
      k.lathe([[0, 0], [.2, 0], [.22, .05], [.36, .17], [.45, .4], [.47, .62], [.43, .62], [.41, .5], [0, .5]], { c: '#ff9fbc', c2: '#fff1f4', m: 'gloss', seg: 32 }); k.ring(.45, .024, { c: '#ffb71a', p: [0, .62, 0], r: [90, 0, 0], m: 'gloss' });
      k.cyl(.425, .425, .03, { c: '#a8480c', p: [0, .555, 0], m: 'gloss' }); k.tube([[.43, .5, 0], [.64, .53, 0], [.7, .36, 0], [.6, .2, 0], [.37, .2, 0]], .048, { c: '#ff8fb0', m: 'gloss', tseg: 22 });
      [[-.5, 24], [.15, 28], [.8, 24]].forEach(([a, z]) => k.at({ r: [0, a * 180 / PI, 0] }, () => k.at({ p: [0, .36, .43], r: [-10, 0, 0] }, () => { k.fan(5, () => k.ball([.036, .044, .018], { c: '#ef3f6e', p: [0, .055, 0] })); k.ball(.03, { c: '#ffc21c', p: [0, 0, .012] }); k.both(s => k.ball([.04, .02, .012], { c: '#3fae58', p: [.115 * s, -.05, -.01], r: [0, 0, 28 * s] })); })));
      k.tube([[-.2, .56, .22], [-.25, .64, .38], [-.27, .52, .49], [-.275, .3, .5]], .009, { c: '#fff8ee', seg: 5 }); k.slab([[-.07, -.1], [.07, -.1], [.07, .05], [0, .11], [-.07, .05]], .025, { c: '#4fb35b', p: [-.275, .22, .5], r: [0, -28, 0] }); k.leaf(.09, .05, .012, { c: '#d9f5b8', p: [-.28, .16, .517], r: [0, -28, 0] });
      [[-.14, .55, .02, 1], [.03, .55, -.06, 1.25], [.18, .55, .02, .95]].forEach(([x, y, z, q], i) => k.tube([[x, y, z], [x + .06, y + .14 * q, z], [x - .05, y + .3 * q, z], [x + .05, y + .46 * q, z], [x + .01, y + .58 * q, z]], .034, { r2: .012, c: '#a9c9ea', c2: '#e3effb', tseg: 20 }));
    });
  },
  sea(k) {
    // 바다 한 조각: 물속엔 물고기·산호, 물 위엔 돛단배와 해, 앞쪽 모서리는 모래사장
    const W = 1.0, Dp = .62, top = (x, z) => .62 + S(x * 7 + z * 3) * .028 + S(x * 3.4 - z * 6) * .022;
    k.box(2 * W, .16, 2 * Dp, { c: '#e0b56a', c2: '#ffe0a0', p: [0, .08, 0], b: .04 }); k.box(2 * W - .02, .5, 2 * Dp - .02, { c: '#0a5fc4', c2: '#35b4f2', p: [0, .36, 0], b: .015 });
    k.geo((() => { const n = 22, m = 12, v = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const x = mix(-W, W, i / n), z = mix(-Dp, Dp, j / m); v.push(x, top(x, z), z); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })(), { c: '#1fa0e8', c2: '#7fdcfb', m: 'gloss' });
    k.tube([...Array(15).keys()].map(i => { const x = mix(-W, W, i / 14); return [x, top(x, Dp) - .005, Dp]; }), .026, { c: '#dff6ff', tseg: 28, seg: 6 }); k.tube([...Array(9).keys()].map(i => { const z = mix(Dp, -Dp, i / 8); return [W, top(W, z) - .005, z]; }), .026, { c: '#dff6ff', tseg: 16, seg: 6 });
    // 물속 단면
    const fish = (p, q, c, c2, dir, r = 0) => k.at({ p, s: [q * dir, q, q], r: [0, r, 0] }, () => { k.ball([.15, .1, .05], { c, c2, m: 'gloss' }); k.slab([[.1, 0], [.24, .1], [.2, 0], [.24, -.1]], .04, { c, b: .008 }); k.ball([.02, .085, .03], { c: '#fffaf0', p: [-.02, 0, .032] }); k.ball(.026, { c: '#fff', p: [-.085, .02, .036] }); k.ball(.016, { c: 'black', p: [-.09, .02, .058], m: 'gloss' }); });
    fish([-.42, .42, Dp + .02], 1.15, '#ff7a1c', '#ffa94a', 1); fish([.12, .32, Dp + .02], .85, '#ffcb1f', '#ffe873', -1); fish([.5, .47, Dp + .02], .72, '#ff5f94', '#ffa0c0', 1); fish([W + .02, .4, -.14], .95, '#ff7a1c', '#ffa94a', 1, 90);
    const coral = (p, c, q) => k.at({ p, s: q }, () => { [[0, 0, .3], [-.07, 28, .2], [.07, -26, .23]].forEach(([x, a, l]) => k.at({ p: [x * .3, .04, 0], r: [0, 0, a] }, () => k.cap(.03, l, { c, c2: '#ffb0a0', p: [0, l / 2 - .02, 0] }))); });
    coral([-.8, .14, Dp + .01], '#ff4f5e', 1.1); coral([.82, .14, Dp + .01], '#ff4f5e', .9); [-.62, -.56, .34, .4].forEach((x, i) => k.tube([[x, .14, Dp + .01], [x + .03, .24, Dp + .015], [x - .025, .32, Dp + .01], [x + .015, .4 + (i % 2) * .05, Dp + .01]], .022, { r2: .01, c: '#2fb35a', c2: '#8fe06a', seg: 6 })); k.at({ p: [-.16, .16, Dp + .03], r: [-14, 0, 12] }, () => k.star(.075, .035, { c: '#ff9a1c', b: .012 }));
    [[-.2, .5], [.3, .55], [.33, .47], [.72, .3]].forEach(([x, y], i) => k.ball(.018 + (i % 2) * .008, { c: '#d9f6ff', p: [x, y, Dp + .01], m: 'gloss' }));
    // 돛단배와 해
    k.at({ p: [.12, .66, -.1], r: [0, 12, -4], s: 1.12 }, () => { k.slab(s => { s.moveTo(-.3, .15); s.lineTo(.32, .15); s.quadraticCurveTo(.2, -.05, .06, -.05); s.lineTo(-.18, -.05); s.quadraticCurveTo(-.26, 0, -.3, .15); }, .2, { c: '#d9342c', c2: '#ff6a55', b: .04, m: 'gloss' }); k.cap(.018, .74, { c: '#a5662f', p: [0, .5, 0] }); k.slab(s => { s.moveTo(.03, .22); s.lineTo(.3, .22); s.quadraticCurveTo(.2, .58, .03, .84); s.lineTo(.03, .22); }, .035, { c: '#ffffff', b: .012 }); k.slab(s => { s.moveTo(-.03, .24); s.lineTo(-.24, .24); s.quadraticCurveTo(-.14, .5, -.03, .7); s.lineTo(-.03, .24); }, .035, { c: '#ffd23f', b: .012 }); });
    k.slab(s => { s.absarc(0, 0, .34, 0, PI, false); s.lineTo(.34, 0); }, .07, { c: '#ff9a1c', c2: '#ffdc4a', m: 'glow', p: [-.52, .6, -Dp + .06], b: .02, seg: 18 }); [15, 52, 90, 128, 165].forEach(a => k.at({ p: [-.52, .6, -Dp + .06], r: [0, 0, a - 90] }, () => k.cap(.026, .12, { c: '#ffb71a', p: [0, .46, 0], m: 'glow' })));
    [[-.62, .16, .24], [.66, .1, .2], [-.3, .34, .16], [.62, .4, .18]].forEach(([x, z, w]) => k.tube([[x - w / 2, top(x - w / 2, z) + .006, z], [x, top(x, z) + .012, z + .03], [x + w / 2, top(x + w / 2, z) + .006, z]], .016, { c: '#eafaff', tseg: 8, seg: 5 }));
  },
  rain(k) {
    const w = { c: '#7f9fd0', c2: '#e3edfb' };
    [[0, 1.12, 0, .34], [-.36, 1.02, .02, .25], [.37, 1.03, 0, .27], [-.16, 1.27, -.05, .25], [.2, 1.26, -.04, .23], [-.6, .95, 0, .16], [.62, .95, 0, .17], [-.12, .96, .14, .23], [.17, .96, .13, .24]].forEach(([x, y, z, r]) => k.ball(r, { ...w, p: [x, y, z] }));
    k.at({ p: [0, 1.08, .06] }, () => face(k, { R: [.36, .34, .3], nose: null, mouth: 'smile', gap: 26, blush: '#ff9fb8' }));
    k.lathe([[0, 0], [.6, 0], [.68, .03], [.58, .055], [0, .065]], { c: '#2f8fe6', c2: '#8fdcff', m: 'gloss', seg: 32, s: [1, 1, .72] }); [[-.28, .12], [.24, .18]].forEach(([x, z]) => k.ring(.12, .013, { c: '#e6f9ff', p: [x, .068, z], r: [90, 0, 0] }));
    [[-.5, .5, .02], [-.27, .3, .14], [-.03, .56, .16], [.22, .33, .16], [.47, .52, .04], [-.36, .62, -.14], [.08, .26, -.14], [.36, .66, -.14]].forEach(([x, y, z], i) => { drop(k, i > 4 ? .066 : .086, { p: [x, y, z], c: '#1a7fe6', c2: '#56bdfb', seg: 12 }); k.cyl(.007, .007, .9, { c: '#a9d6f7', p: [x, .47, z], seg: 5 }); });
  },
  mail(k) {
    // 부채꼴로 펼친 편지들과 소포, 뒤에는 작은 우체통
    k.lathe([[0, 0], [.94, 0], [.98, .03], [.9, .07], [0, .08]], { c: '#4f9c48', c2: '#8ed05c', seg: 32, s: [1, 1, .62] });
    k.at({ p: [.56, .06, -.3], r: [0, -24, 0], s: .72 }, () => {
      k.box(.13, .84, .13, { c: '#a5662f', c2: '#c98546', p: [0, .42, 0], b: .025 }); const pr = (w, h) => s => { s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.absarc(0, h, w, 0, PI); s.lineTo(-w, 0); };
      k.at({ p: [0, .82, .02] }, () => { k.slab(pr(.26, .22), .66, { c: '#1f6fd8', c2: '#4f9ff2', b: .035, m: 'gloss' }); k.slab(pr(.27, .22), .05, { c: '#1859b0', p: [0, -.005, .32], b: .02, m: 'gloss' }); k.box(.05, .035, .06, { c: '#ffc21c', p: [0, .34, .36], m: 'gloss' }); k.at({ p: [.29, .24, .0] }, () => { k.ball(.04, { c: '#ffc21c', m: 'gloss' }); k.box(.03, .34, .05, { c: '#e2252f', p: [.03, .16, 0], b: .012, m: 'gloss' }); k.box(.03, .14, .2, { c: '#e2252f', p: [.03, .29, -.09], b: .012, m: 'gloss' }); }); });
    });
    k.at({ p: [-.2, .07, .16], r: [-9, 14, 0], s: 1.3 }, () => { k.at({ p: [0, -.16, 0] }, () => {
      const L = (a, z, x, c, c2, st) => k.at({ r: [0, 0, a], p: [x, 0, z] }, () => letter(k, .72, .48, c, c2, st, { p: [0, .62, 0] }));
      L(25, -.1, .02, '#ffb3c6', '#ff8fae', '#3f86e0'); L(-25, -.05, .02, '#a9dcff', '#74bff5', '#35b866'); L(0, .01, .02, '#fff6e2', '#f3dcb4', '#e8453c'); }); });
    k.at({ p: [.52, .08, .3], r: [0, -10, 0], s: 1.02 }, () => { k.box(.42, .32, .32, { c: '#c98546', c2: '#e8b070', p: [0, .16, 0], b: .02 }); k.box(.06, .33, .33, { c: '#e2303c', p: [-.06, .16, 0], b: .005 }); k.box(.43, .05, .33, { c: '#e2303c', p: [0, .17, 0], b: .005 }); k.both(s => k.ball([.075, .05, .04], { c: '#ff5a55', p: [-.06 + .075 * s, .365, 0], r: [0, 0, 24 * s], m: 'gloss' })); k.ball(.032, { c: '#c41f2d', p: [-.06, .35, 0], m: 'gloss' }); k.box(.12, .11, .012, { c: '#fff6e2', p: [.12, .255, .162], b: 0 }); k.box(.085, .08, .014, { c: '#3f86e0', p: [.12, .255, .164], b: 0 }); });
    flower(k, [-.76, .06, .16], '#ffffff', 1.2); tuft(k, [.78, .06, .1], 1.2);
  },
  day(k) {
    k.at({ p: [0, .98, -.12] }, () => {
      k.ball([.44, .44, .2], { c: '#ffa412', c2: '#ffd234', seg: 26, m: 'gloss' }); k.fan(12, i => k.slab([[-.085, .4], [.085, .4], [.02, i % 2 ? .6 : .7], [-.02, i % 2 ? .6 : .7]], .1, { c: i % 2 ? '#ffc21c' : '#ff9a1a', b: .03, m: 'gloss' }));
      k.at({ p: [0, 0, -.04] }, () => face(k, { R: [.42, .42, .26], nose: null, mouth: 'open', gap: 24, el: 8, scale: .95, blush: '#ff7a5c' }));
    });
    k.lathe([[0, 0], [.82, 0], [.88, .05], [.8, .16], [.5, .3], [.2, .38], [0, .4]], { c: '#4fae3f', c2: '#a5e05a', seg: 32, s: [1, 1, .72] }); k.ball([.42, .22, .26], { c: '#66bb48', c2: '#a5e05a', p: [-.4, .18, .16] }); k.ball([.36, .17, .22], { c: '#5fb544', c2: '#98d852', p: [.42, .15, .2] });
    [['#ff5f7e', -.5, .36, .24, 1.7], ['#ffffff', -.26, .32, .38, 1.6], ['#8a5ce8', .1, .25, .46, 1.6], ['#ff8a2a', .4, .28, .34, 1.7], ['#ff5f7e', .62, .2, .26, 1.4]].forEach(([c, x, y, z, q]) => flower(k, [x, y, z], c, q)); tuft(k, [-.08, .2, .52], 1.4); tuft(k, [.27, .2, .46], 1.2); tuft(k, [-.66, .2, .3], 1.3);
    const w = { c: '#c5dcf5', c2: '#ffffff' }; [[.44, .72, .16], [.6, .7, .12], [.3, .7, .11], [.48, .82, .11]].forEach(([x, y, r]) => k.ball(r, { ...w, p: [x, y, .06] })); k.cyl(.012, .02, .4, { c: '#dcecfb', p: [.46, .45, .04] });
    k.at({ p: [-.44, .6, .22], r: [20, 24, 14] }, () => { k.cap(.014, .13, { c: '#3b2f3a' }); k.both(s => { k.ball([.07, .06, .01], { c: '#1fa8e8', p: [.065 * s, .03, 0], r: [0, 24 * s, 20 * s] }); k.ball([.05, .042, .01], { c: '#7fd8ff', p: [.05 * s, -.045, 0], r: [0, 24 * s, -20 * s] }); }); }); k.cyl(.006, .008, .3, { c: '#4fae3f', p: [-.45, .46, .21] });
  },
  hay(k) {
    const r = rng('hay'), c = ['#e89a12', '#ffb71f', '#f5a814', '#ffc93a'];
    k.lathe([[0, 0], [.66, 0], [.74, .08], [.68, .3], [.48, .58], [.24, .78], [0, .84]], { c: '#c67608', c2: '#eda01a', seg: 24 });
    const pr = [[.7, 0], [.74, .08], [.68, .3], [.48, .58], [.24, .78], [.02, .84]], at = y => { for (let i = 1; i < pr.length; i++) if (y <= pr[i][1]) return mix(pr[i - 1][0], pr[i][0], (y - pr[i - 1][1]) / (pr[i][1] - pr[i - 1][1])); return .02; };
    for (let i = 0; i < 340; i++) { const y = .84 * Math.pow((i + .5) / 340, 1.1), a = i * 2.4, R = at(y) + r.range(-.01, .05), L = r.range(.24, .42); k.at({ p: [S(a) * R, y + .01, C(a) * R], r: [0, a * 180 / PI, 0] }, () => k.cyl(.012, .028, L, { c: r.pick(c), c2: r.pick(['#ffe070', '#ffd23f', '#ffc21c']), r: [r.range(4, 34) + y * 50, 0, r.range(-62, 62)], seg: 5, open: true })); }
    for (let i = 0; i < 16; i++) { const a = r() * TAU, d = r.range(.72, .9); k.cyl(.012, .012, .24, { c: r.pick(c), p: [S(a) * d, .015, C(a) * d], r: [90, r() * 180, 0], seg: 5 }); }
    k.at({ p: [.36, .72, .1], r: [12, 0, -24] }, () => { k.cap(.034, 1.05, { c: '#8a5226', c2: '#c98546', p: [0, .28, 0] }); k.box(.3, .05, .05, { c: '#7d8798', p: [0, -.24, 0], m: 'gloss' }); [-.13, 0, .13].forEach(x => k.cyl(.02, .008, .34, { c: '#8fa1b5', p: [x, -.4, 0], m: 'gloss' })); });
    k.at({ p: [-.28, .66, .36], r: [0, -4, 0], s: .52 }, () => { k.ball([.3, .28, .28], { c: '#ffd21c', c2: '#ffe96a', p: [0, .1, 0] }); k.at({ p: [0, .42, .04] }, () => { k.ball([.25, .24, .23], { c: '#ffd92e', c2: '#ffee80' }); face(k, { R: [.25, .24, .23], nose: null, mouth: 'none', el: 8, scale: 1.25 }); k.cone(.05, .11, { c: '#ff7a1c', p: [0, -.02, .26], r: [90, 0, 0], s: [1.3, 1, .9], seg: 12 }); [-14, 8].forEach(q => k.cap(.016, .11, { c: '#ffb71a', p: [q * -.003, .27, 0], r: [0, 0, q] })); }); k.both(s => k.ball([.07, .14, .17], { c: '#ffc21c', p: [.28 * s, .12, -.02], r: [0, 0, 24 * s] })); });
  },
  tray(k) {
    const d = '#a5602c', m = '#d99a58';
    k.at({ p: [0, .4, 0], r: [30, 0, 0] }, () => {
      const rr = (w, h, r) => s => { s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); };
      k.at({ r: [-90, 0, 0] }, () => { k.slab(rr(.86, .54, .14), .07, { c: m, b: .02 }); k.slab(s => { rr(.88, .56, .16)(s); const p = new THREE.Path(); rr(.79, .47, .1)(p); s.holes.push(p); }, .15, { c: d, p: [0, 0, .05], b: .03 }); [-.26, 0, .26].forEach(y => k.box(1.5, .012, .012, { c: '#bd7c3f', p: [0, y, .037], b: 0 })); });
      k.both(s => { k.tube([[.84 * s, .1, -.24], [.97 * s, .17, -.2], [1.0 * s, .19, 0], [.97 * s, .17, .2], [.84 * s, .1, .24]], .05, { c: '#8a4a20' }); });
      const ck = (x, y, z, r, a = [0, 0, 0], c = '#dc8a34') => k.at({ p: [x, y, z], r: a }, () => { k.lathe([[0, -.03], [r * .85, -.03], [r, .005], [r * .9, .05], [r * .5, .068], [0, .072]], { c, c2: '#f5b262', seg: 16 }); [[.1, .5], [2.2, .62], [4.1, .55], [5.4, .7], [3.1, .15]].forEach(([q, e]) => k.ball([.038, .024, .038], { c: '#5a2d16', p: [S(q) * r * e, .062 - e * e * .012, C(q) * r * e] })); });
      ck(-.5, .1, .16, .21); ck(-.42, .1, -.24, .2); ck(-.02, .1, .22, .22); ck(.03, .1, -.23, .2); ck(-.24, .19, -.02, .215, [8, 50, 6]); 
      k.at({ p: [.5, .04, .02], r: [-12, 0, 0] }, () => { k.lathe([[0, .02], [.15, .02], [.17, .06], [.19, .44], [.175, .44], [.16, .36], [0, .36]], { c: '#8fcdf2', c2: '#eefaff', m: 'gloss', sharp: true }); k.cyl(.166, .166, .02, { c: '#ffffff', p: [0, .37, 0] }); k.heart(.13, .03, { c: '#ff5f7e', p: [0, .24, .18], r: [-3, 0, 0], m: 'gloss' }); k.cyl(.02, .02, .4, { c: '#ff5f7e', p: [.06, .5, -.02], r: [0, 0, -14], seg: 10 }); });
    });
    k.both(s => { k.cap(.045, .6, { c: '#8a4a20', p: [.5 * s, .3, -.36], r: [0, 0, 0] }); k.cap(.04, .22, { c: '#8a4a20', p: [.5 * s, .09, .4] }); }); k.cap(.035, 1.0, { c: '#8a4a20', p: [0, .2, -.36], r: [0, 0, 90] });
  },
  play(k) {
    k.cyl(.86, .86, .05, { c: '#7cc9f2', p: [0, .025, 0] }); k.ring(.8, .02, { c: '#fff4e2', p: [0, .05, 0], r: [90, 0, 0] });
    k.at({ p: [-.3, .02, .02], r: [0, 10, 0], s: .92 }, () => kid(k, { pose: 'sit', hair: '#6d3d1c', hairStyle: 'short', top: '#ffb71a', pants: '#2f6fd0', shoes: '#f0303c', mouth: 'open' }));
    const b = (x, y, z, s, c, r, f) => k.at({ p: [x, y, z], r: [0, r, 0] }, () => { k.box(s, s, s, { c, b: .025, m: 'gloss' }); f && k.at({ p: [0, 0, s / 2] }, () => f(k)); });
    b(.34, .18, -.18, .26, '#f0303c', 8, () => k.star(.09, .03, { c: '#ffe08a' })); b(.62, .18, -.12, .26, '#2fa84f', 24, () => k.heart(.14, .03, { c: '#fff4e2' })); b(.47, .44, -.16, .25, '#2f7fe0', 14, () => k.ball([.075, .075, .02], { c: '#ffc21c' })); b(.48, .685, -.16, .23, '#8a5ce8', 30, () => k.star(.08, .03, { c: '#ffc9d8' }));
    k.slab([[-.15, 0], [.15, 0], [0, .2]], .15, { c: '#ff7f2a', p: [.48, .8, -.16], r: [0, 14, 0], m: 'gloss' });
    k.at({ p: [.3, .23, .42], r: [20, 0, 24] }, () => { k.ball(.185, { c: '#fff4ea', m: 'gloss' }); for (let i = 0; i < 6; i++) if (i % 2 === 0) sheet(k, (u, v) => { const a = (i + u) * TAU / 6, t = mix(.12, PI - .12, v); return [S(t) * C(a) * .186, C(t) * .186, S(t) * S(a) * .186]; }, 4, 8, .012, { c: ['#f0303c', '#ffb71a', '#1f8fe6'][i / 2], m: 'gloss' }); });
    k.at({ p: [-.52, .05, .46], r: [0, 24, 0], s: .38 }, () => { const c = '#c07a3a'; k.ball([.26, .28, .22], { c, p: [0, .28, 0] }); k.ball([.17, .19, .1], { c: '#f2cf9a', p: [0, .27, .15] }); k.both(s => { k.ball([.1, .1, .18], { c, p: [.2 * s, .1, .2] }); k.ball([.08, .18, .09], { c, p: [.28 * s, .36, .05], r: [0, 0, 40 * s] }); k.ball(.11, { c, p: [.23 * s, .92, 0] }); }); k.at({ p: [0, .72, .02] }, () => { k.ball([.3, .27, .26], { c }); k.ball([.13, .1, .1], { c: '#f2cf9a', p: [0, -.06, .21] }); face(k, { R: [.3, .27, .26], mz: .05, blush: null, scale: 1.1 }); }); });
  },
  boat(k) {
    k.lathe([[0, 0], [.86, 0], [.92, .05], [.84, .1], [0, .11]], { c: '#1d8fdc', c2: '#6fd0fb', m: 'gloss', seg: 32, s: [1, 1, .66] }); [[-.62, .2, .1], [-.5, .3, .08], [.58, .24, .09], [.68, .1, .07], [-.7, .04, .07]].forEach(([x, z, r]) => k.ball([r, r * .6, r], { c: '#cfeafd', c2: '#ffffff', p: [x, .13, z] }));
    const hull = (u, v) => { const a = u * TAU, n = Math.sign(S(a)) * Math.pow(Math.abs(S(a)), .8), t = mix(.5, 1, Math.pow(v, .6)), e = n > 0 ? 1.12 : .95; return [n * .66 * t * e, .08 + v * .3 + Math.pow(Math.abs(n), 3) * .1 * v, C(a) * .28 * t * (1 - .25 * Math.max(0, n) ** 2)]; };
    sheet(k, hull, 40, 6, .045, { close: true, c: '#d21f2c', c2: '#ff4b3e', m: 'gloss' }); sheet(k, (u, v) => { const p = hull(u, 1 - v * .16); return [p[0] * 1.03, p[1] + .02, p[2] * 1.05]; }, 40, 1, .05, { close: true, c: '#fff4e2' });
    k.ball([.6, .05, .235], { c: '#d99a58', p: [.03, .3, 0] }); k.cyl(.03, .038, 1.16, { c: '#a5662f', p: [.02, .84, 0] }); k.ball(.045, { c: '#ffb71a', p: [.02, 1.43, 0], m: 'gloss' });
    const sail = (sx, w, y0, h, c, c2, bul) => (u, v) => { const x = w * (1 - v) * u; return [.02 + sx * (.05 + x), y0 + h * v + .0, S(u * PI * .9) * bul * (1 - v * .6)]; };
    sheet(k, sail(1, .62, .5, .86, 0, 0, .1), 10, 10, .03, { c: '#ffffff' }); const mk = (sx, w, y0, h, bul, a, b, o) => sheet(k, (u, v) => sail(sx, w, y0, h, 0, 0, bul)(u, mix(a, b, v)), 10, 3, .034, o);
    mk(1, .62, .5, .86, .1, .02, .2, { c: '#1f8fe6' }); mk(1, .62, .5, .86, .1, .4, .58, { c: '#ffb71a' });
    sheet(k, sail(-1, .46, .5, .7, 0, 0, .09), 8, 10, .03, { c: '#ff8a2a', c2: '#ffb71a' });
    k.cap(.024, .72, { c: '#a5662f', p: [.36, .465, .02], r: [0, 0, 90] }); k.slab([[0, .09], [.24, .02], [0, -.06]], .025, { c: '#ffb71a', p: [.04, 1.34, 0], r: [0, 0, 4] });
    k.ring(.085, .03, { c: '#fff4e2', p: [-.12, .27, .285], r: [16, 0, 0], m: 'gloss' }); k.ball([.05, .05, .02], { c: '#2f6fd0', p: [-.12, .27, .28], m: 'gloss' }); k.ring(.085, .03, { c: '#fff4e2', p: [.2, .27, .285], r: [16, 0, 0], m: 'gloss' }); k.ball([.05, .05, .02], { c: '#2f6fd0', p: [.2, .27, .28], m: 'gloss' });
  },
  coat(k) {
    const c = '#d31f2c', c2 = '#f0403e', fu = { c: '#9c5f2e', c2: '#d99a58' };
    const body = o => (u, v) => { const a = u * TAU, r = mix(.31, .46, Math.pow(1 - v, 1.3)) - (v > .8 ? (v - .8) * .75 : 0), w = r * (1 + .03 * S(v * PI) * C(a * 9)) + o; return [S(a) * w, .06 + v * .98, C(a) * w * .66]; };
    sheet(k, body(0), 45, 9, .05, { close: true, c, c2 });
    k.slab([[-.02, .02], [.075, .0], [.075, .7], [.02, .75], [-.02, .75]], .05, { c: '#b01824', p: [0, .08, .285], r: [-6.5, 0, 0], b: .016 });
    const puff = (R, y, rz, n, q) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; k.ball(q, { ...fu, p: [S(a) * R, y, C(a) * R * rz], seg: 10 }); } };
    k.ring(1, .05, { c: '#a81722', p: [0, .1, 0], r: [90, 0, 0], s: [.478, .32, .8], seg: 32, tseg: 6 }); puff(.19, 1.04, .8, 11, .095); k.ball([.15, .05, .1], { c: '#7d1420', p: [0, 1.03, 0] });
    k.both(s => {
      k.tube([[.22 * s, .97, 0], [.36 * s, .84, .01], [.47 * s, .6, .04], [.5 * s, .42, .08]], .125, { r2: .112, c, c2, seg: 12 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.ball(.062, { ...fu, p: [.505 * s + S(a) * .085, .4, .085 + C(a) * .085], seg: 9 }); } k.ball(.08, { c: '#7d1420', p: [.505 * s, .385, .085] });
      k.box(.2, .17, .06, { c: '#e2323a', p: [.24 * s, .35, .262], r: [-8, 30 * s, 0], b: .025 }); k.box(.22, .06, .07, { c: '#a81722', p: [.24 * s, .44, .256], r: [-8, 30 * s, 0], b: .022 });
    });
    [.3, .5, .7, .86].forEach((y, i) => { const z = [.325, .295, .265, .25][i]; k.at({ p: [.03, y, z], r: [-8, 0, 0] }, () => { k.cap(.034, .17, { c: '#ffb71a', r: [0, 0, 90], m: 'gloss' }); k.both(s => k.cap(.013, .1, { c: '#fff3e0', p: [.11 * s, 0, -.012], r: [0, 0, 90] })); }); });
    k.tube([[0, 1.06, 0], [0, 1.17, 0], [.06, 1.22, 0], [.07, 1.3, 0], [0, 1.35, 0], [-.07, 1.3, 0]], .018, { c: '#8fa1b5', m: 'gloss', seg: 7 });
  },
  soap(k) {
    k.at({ s: [1, 1, .74] }, () => k.lathe([[0, .04], [.5, .04], [.56, 0], [.66, .02], [.84, .14], [.87, .19], [.8, .19], [.6, .1], [0, .09]], { c: '#1fa99a', c2: '#a8f0e0', m: 'gloss', seg: 32 }));
    k.at({ p: [0, .36, 0], r: [26, 8, -5] }, () => {
      k.box(1.06, .38, .66, { c: '#ff4f8a', c2: '#ff9dc0', b: .16, seg: 4, m: 'gloss' }); k.at({ p: [0, .185, 0], r: [-90, 0, 0] }, () => { k.ring(1, .05, { c: '#ff8fb5', s: [.38, .21, .5], m: 'gloss', seg: 32, tseg: 6 }); k.heart(.24, .05, { c: '#fff0f5', p: [0, 0, 0], m: 'gloss' }); });
    });
    [[-.42, .5, -.08, .13], [-.54, .36, .1, .11], [-.36, .4, .22, .12], [-.2, .57, -.1, .1], [-.58, .27, .28, .1], [-.3, .26, .4, .11], [-.1, .22, .46, .08], [-.68, .24, .1, .085], [-.44, .24, .38, .08]].forEach(([x, y, z, r]) => k.ball(r, { c: '#bfe3fb', c2: '#ffffff', p: [x, y, z], m: 'gloss' }));
    [[.46, .66, .1, .17, '#7fc8ff'], [.24, .84, -.02, .12, '#ff9fd0'], [.56, .9, -.02, .1, '#9fe8c8'], [.4, 1.04, 0, .07, '#c3a3f0'], [-.36, .72, .0, .13, '#a9b8ff'], [-.24, .9, -.02, .08, '#7fd8ff'], [.6, .3, .34, .11, '#8fd0ff']].forEach(([x, y, z, r, c]) => { k.ball(r, { c, p: [x, y, z], m: 'glass' }); k.ring(r * .985, .006, { c, p: [x, y, z], r: [-14, 24, 0], tseg: 5, seg: 24 }); k.ball([r * .22, r * .3, r * .1], { c: '#ffffff', m: 'glow', p: [x - r * .15, y + r * .5, z + r * .82], r: [-30, 0, 30] }); });
  },
  bowl(k) {
    const r = rng('bowl');
    k.lathe([[0, 0], [.3, 0], [.32, .06], [.5, .16], [.68, .4], [.72, .6], [.67, .61], [.62, .5], [0, .48]], { c: '#1f7fe0', c2: '#6fc0ff', m: 'gloss', seg: 32 }); k.ring(.695, .035, { c: '#fff4e2', p: [0, .605, 0], r: [90, 0, 0], m: 'gloss' });
    for (let i = 0; i < 9; i++) k.at({ r: [0, i * 40 + 4, 0] }, () => k.star(.085, .03, { c: '#ffd23f', p: [0, .36, .665], r: [28, 0, 0], m: 'gloss', b: .01 }));
    k.dome([.65, .1, .65], { c: '#fffaf0', p: [0, .53, 0], m: 'gloss' });
    const c = ['#ff4b5c', '#ffb01a', '#35b84c', '#8a5ce8', '#ff8a2a']; for (let i = 0; i < 30; i++) { const a = i * 2.4, d = Math.sqrt(i / 30) * .52; k.ring(.078, .036, { c: c[i % 5], p: [S(a) * d, .67 + (1 - d * d * 3.4) * .1, C(a) * d], r: [r.range(-62, -12), r.range(-34, 34), 0], seg: 11, tseg: 6 }); }
    k.at({ p: [.3, .72, -.12], r: [-8, 0, -48] }, () => { k.cap(.034, .86, { c: '#8fa6c4', c2: '#eef4fb', p: [0, .3, 0], m: 'metal' }); k.ball([.075, .13, .03], { c: '#dbe6f2', p: [0, .72, 0], m: 'metal' }); });
  },
  window(k) {
    const W = .62, H = .66;
    k.at({ p: [0, .84, 0] }, () => {
      k.box(1.12, 1.2, .05, { c: '#8fdcff', c2: '#3f9fee', p: [0, 0, -.02], b: 0 }); k.box(1.1, .3, .08, { c: '#58b548', c2: '#a0dc58', p: [0, -.42, -.02], b: 0 }); k.both(q => k.ball([.13, .13, .035], { c: '#ffc21c', p: [.24, .32, .01 * q - .02], m: 'gloss' })); [[-.3, .3, .1], [-.18, .33, .12], [-.06, .29, .085]].forEach(([x, y, r]) => k.ball([r, r * .8, .06], { c: '#ffffff', p: [x, y, -.02] }));
      [[0, H, 2 * W + .12, .11], [0, -H, 2 * W + .12, .11]].forEach(([x, y, w, h]) => k.box(w, h, .16, { c: '#c98546', c2: '#f0b878', p: [x, y, 0], b: .03 })); k.both(s => k.box(.11, 2 * H, .16, { c: '#c98546', c2: '#f0b878', p: [W * s, 0, 0], b: .03 })); k.box(.055, 1.24, .11, { c: '#fff4e2', b: .02, seg: 1 }); k.box(1.18, .055, .11, { c: '#fff4e2', b: .02, seg: 1 });
      k.box(1.62, .09, .36, { c: '#c98546', c2: '#f0b878', p: [0, -H - .06, .08], b: .035 }); k.both(s => k.box(.09, .13, .2, { c: '#a5662f', p: [.55 * s, -H - .15, .06] }));
      k.cap(.034, 1.72, { c: '#a5662f', p: [0, H + .14, .2], r: [0, 0, 90] }); k.both(s => { k.ball(.066, { c: '#ffb71a', p: [.88 * s, H + .14, .2], m: 'gloss' }); k.box(.05, .05, .2, { c: '#a5662f', p: [.6 * s, H + .14, .1] }); });
      const cur = s => (u, v) => { const t = u * s > 0 ? u : u, pinch = v < .62 ? mix(1, .36, Math.sin(v / .62 * PI / 2) ** 2) : mix(.36, .6, (v - .62) / .38), o = .8, x = o - t * .56 * pinch; return [s * x, H + .14 - v * 1.24, .2 + S(t * PI * 7) * .035 * (.5 + pinch)]; };
      k.both(s => { sheet(k, cur(s), 24, 8, .025, { c: '#e8345c', c2: '#ff7f9c' }); k.at({ p: [.71 * s, H + .14 - .62 * 1.24, .21] }, () => { k.ring(.108, .026, { c: '#ffc21c', r: [90, 0, 0], s: [1, .62, 1.4], m: 'gloss' }); }); }); for (let i = 0; i < 9; i++) k.ring(.045, .012, { c: '#ffc21c', p: [(i - 4) * .19, H + .14, .2], r: [0, 90, 0], m: 'gloss', seg: 10, tseg: 5 });
      sheet(k, (u, v) => { const x = (u - .5) * 1.62; return [x, H + .15 - v * (.2 + .05 * Math.abs(C(u * PI * 5))), .245 + S(u * PI * 20) * .018 * v]; }, 50, 1, .02, { c: '#ff6f8f', c2: '#ff9db4' });
      k.at({ p: [.2, -H - .01, .16] }, () => { k.cyl(.1, .075, .14, { c: '#ff7f3a', c2: '#ffa45c', p: [0, .07, 0] }); k.ring(.1, .018, { c: '#ff9a5c', p: [0, .14, 0], r: [90, 0, 0] }); flower(k, [0, .12, 0], '#ff5f94', 1.6); flower(k, [-.07, .12, .02], '#ffffff', 1.2); flower(k, [.08, .12, .02], '#ffd23f', 1.2); });
      k.at({ p: [0, 0, -.05], r: [0, 180, 0] }, () => { k.box(.055, 1.24, .05, { c: '#fff4e2', b: .02, seg: 1 }); k.box(1.18, .055, .05, { c: '#fff4e2', b: .02, seg: 1 }); });
    });
  },
  pillow(k) {
    const pil = (w, h, d, o) => { const f = s => (u, v) => { const x = (u * 2 - 1) * s, y = v * 2 - 1, p = 1 - .1 * (1 - y * y), q = 1 - .08 * (1 - x * x), z = d * Math.pow(Math.max(0, (1 - x * x) * (1 - y * y)), .42); return [x * w * p, y * h * q, s * z]; }; [1, -1].forEach(s => sheet(k, f(s), 20, 16, .004, o)); };
    const seam = (w, h, r, c) => { const p = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const t = j / 3 - 1, [x, y] = [[t, -1], [1, t], [-t, 1], [-1, -t]][i]; p.push([x * w * (1 - .1 * (1 - y * y)), y * h * (1 - .08 * (1 - x * x)), 0]); } k.tube(p, r, { c, closed: true, tseg: 72, seg: 7 }); };
    k.at({ p: [0, .5, 0], r: [-24, 0, -4] }, () => {
      pil(.86, .56, .38, { c: '#6fa8f0', c2: '#cfe3ff' }); seam(.86, .56, .032, '#fff4e2'); k.both(x => k.both(y => { k.ball(.055, { c: '#ffc21c', p: [.87 * x, .565 * y, 0], m: 'gloss' }); [-24, 0, 24].forEach(a => k.cap(.014, .13, { c: '#ffd86a', p: [(.87 + .055 * C((45 + a) * PI / 180)) * x, (.565 + .055 * S((45 + a) * PI / 180)) * y, 0], r: [0, 0, (-45 + a) * x * y] })); }));
      const on = (x, y) => .38 * Math.pow(Math.max(0, (1 - (x / .8) ** 2) * (1 - (y / .52) ** 2)), .42), put = (x, y, fn) => k.both(s => k.at({ p: [x * s, y, on(x, y) * s], r: [-y * 40, (s > 0 ? 0 : 180) + x * 22 * s, 0] }, fn));
      put(0, .0, () => k.slab(s => { s.absarc(0, 0, .2, .5, TAU - .5, false); s.quadraticCurveTo(-.02, 0, .2 * C(.5), .2 * S(.5)); }, .05, { c: '#ffc21c', b: .018, r: [0, 0, 28] })); put(.27, .15, () => k.star(.085, .04, { c: '#fff8ea', b: .012 })); put(-.36, -.17, () => k.star(.075, .04, { c: '#fff8ea', b: .012 })); put(.34, -.2, () => k.star(.06, .04, { c: '#fff8ea', b: .01 })); put(-.34, .2, () => k.star(.065, .04, { c: '#fff8ea', b: .01 }));
    });
  },
  light(k) {
    k.at({ p: [0, .06, 0] }, () => {
      k.lathe([[0, -.06], [.24, -.06], [.27, 0], [.2, .05], [0, .06]], { c: '#3a4a6e', c2: '#6a80b0' }); k.cyl(.17, .15, .3, { c: '#8fa6c4', c2: '#dbe6f2', p: [0, .2, 0], m: 'gloss' }); [.1, .18, .26, .34].forEach(y => k.ring(.17, .026, { c: '#aebfd4', p: [0, y, 0], r: [90 + 5, 0, 0], m: 'gloss' }));
      k.lathe([[.17, .36], [.2, .46], [.35, .68], [.47, .94], [.43, 1.2], [.26, 1.38], [0, 1.44]], { c: '#ffb71a', c2: '#ffe45c', m: 'gloss', seg: 32 }); k.ball([.07, .15, .03], { c: '#ffffff', m: 'glow', p: [-.2, 1.13, .335], r: [-14, -26, -26] }); k.ball([.035, .045, .02], { c: '#ffffff', m: 'glow', p: [-.33, .93, .315], r: [0, -40, 0] });
      k.at({ p: [0, .92, 0] }, () => face(k, { R: [.455, .4, .455], nose: null, mouth: 'open', gap: 20, el: 0, scale: 1.05, blush: '#ff8a4c' }));
      k.cyl(.78, .78, .015, { c: '#ffe45c', p: [0, .95, -.12], r: [90, 0, 0], m: 'glass' }); for (let i = 0; i < 9; i++) { const a = (-118 + i * 29.5) * PI / 180; k.cap(.043, i % 2 ? .17 : .25, { c: '#ff9a0a', c2: '#ffc21c', p: [S(a) * .74, .95 + C(a) * .74, -.12], r: [0, 0, -a * 180 / PI], m: 'gloss' }); }
    });
  },
  night(k) {
    sheet(k, (u, v) => { const y = 1.52 * S(v * PI / 2), w = y > .74 ? Math.sqrt(Math.max(.0004, .61 - (y - .74) ** 2)) : .78; return [(u * 2 - 1) * w, .06 + y, -.14]; }, 6, 22, .15, { c: '#6f62dc', c2: '#17287c' }); k.tube([[-.79, .08], [-.79, .4], [-.79, .74], [-.684, 1.135], [-.395, 1.424], [0, 1.53], [.395, 1.424], [.684, 1.135], [.79, .74], [.79, .4], [.79, .04]].map(([x, y]) => [x, y + .05, -.14]), .085, { c: '#8b7af5', c2: '#5566dc', m: 'gloss', tseg: 44, seg: 10, s: [1, 1, 1.15] });
    k.lathe([[0, 0], [.88, 0], [.92, .05], [.8, .13], [0, .16]], { c: '#2a7a68', c2: '#4fb58a', seg: 32, s: [1, 1, .5] });
    k.slab(s => { s.absarc(0, 0, .34, .75, TAU - .75, false); s.quadraticCurveTo(-.06, 0, .34 * C(.75), .34 * S(.75)); }, .14, { c: '#ffb71a', c2: '#ffe05a', p: [-.16, 1.02, .02], r: [0, 0, 24], b: .045, m: 'gloss', seg: 20 }); k.at({ p: [-.335, .99, .092], r: [0, 0, 20] }, () => { k.ring(.035, .011, { c: '#8a4a10', arc: 180, r: [0, 0, 180], p: [0, .04, 0] }); smile(k, [.03, -.05, 0], .03, [0, 0, 0], .009); });
    [[.36, 1.22, .12], [.52, .88, .09], [.2, .8, .07], [-.13, .56, .07], [.1, 1.36, .075], [-.63, .92, .05], [.36, .62, .05]].forEach(([x, y, r], i) => k.star(r, .05, { c: '#ffe25a', p: [x, y, -.05], r: [0, 0, i * 17], m: i % 2 ? 'gloss' : 'glow', b: .012, inner: .5 })); [[-.4, 1.1, 1], [.4, .9, 1], [0, .7, 1.4], [.1, 1.25, 1]].forEach(([x, y, q]) => k.star(.09 * q, .05, { c: '#ffe25a', p: [x, y, -.25], r: [0, 180, 14], m: 'gloss', b: .012 }));
    k.at({ p: [.36, .14, .12] }, () => { k.box(.28, .22, .22, { c: '#e8945c', c2: '#ffc08a', p: [0, .11, 0] }); k.slab([[-.2, 0], [.2, 0], [0, .19]], .28, { c: '#c22f52', c2: '#ef5470', p: [0, .21, 0] }); k.box(.085, .1, .03, { c: '#ffe873', p: [-.06, .13, .11], m: 'glow', b: .008 }); k.box(.075, .15, .03, { c: '#5a3048', p: [.07, .08, .11], b: .01 }); });
    [[-.42, .14, .16, 1], [-.62, .12, .06, .75], [.66, .12, .08, .7]].forEach(([x, y, z, q]) => k.at({ p: [x, y, z], s: q }, () => { k.cyl(.03, .035, .1, { c: '#6d3d1c', p: [0, .04, 0] }); [[.17, .24, .16], [.13, .22, .3], [.09, .18, .42]].forEach(([r, h, yy]) => k.cone(r, h, { c: '#1f7a5c', c2: '#5cc894', p: [0, yy, 0], seg: 14 })); }));
  },
  knight(k) {
    const A = { c: '#7f95b5', c2: '#e3ecf7', m: 'gloss' }, g = { c: '#ffb71a', m: 'gloss' };
    lean(k, 16, () => kid(k, { hairStyle: 'none', top: '#a9bbd3', pants: '#8095b4', shoes: '#c9d6e6', onHead: q => {
      q.geo(new THREE.SphereGeometry(.4, 26, 10, 0, TAU, 0, PI * .4), { ...A, p: [0, -.0, -.01] }); sheet(q, (u, v) => { const a = mix(.8, TAU - .8, u), t = mix(PI * .37, PI * .78, v), r = S(t) * .4; return [S(a) * r, C(t) * .4, C(a) * r - .01]; }, 24, 6, .03, A);
      sheet(q, (u, v) => { const e = u * 2 - 1, a = e * 1.5, n = e * e * e * e, t = mix(mix(.19, .31, n), mix(.365, .35, n), v) * PI, q = mix(.438, .41, n); return [S(a) * S(t) * q, C(t) * q + .005, C(a) * S(t) * q]; }, 22, 4, .035, { c: '#c3d1e4', c2: '#ffffff', m: 'gloss' }); [-.28, -.14, 0, .14, .28].forEach(a => q.cap(.012, .11, { c: '#4a5a7a', p: [S(a) * .376, .225, C(a) * .376 + .01], r: [-38, a * 57, 0] }));
      q.both(s => q.ball([.045, .06, .06], { ...g, p: [.405 * s, .06, .02] })); q.ring(.36, .032, { ...g, p: [0, -.24, -.01], r: [90, 0, 0] });
      // 깃털 볏: 앞은 크고 뒤로 갈수록 작아지며 뒤로 눕는 깃털들
      [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => { const t = (-8 + i * 16.5) * PI / 180, h = .23 - i * .013; q.at({ p: [0, C(t) * .4, -S(t) * .4 - .01], r: [-(t * 180 / PI) - 22 - i * 2, 0, 0] }, () => { q.ball([.05 - i * .002, h, .095], { c: i % 2 ? '#d31a28' : '#f0303a', c2: '#ff8a70', p: [0, h * .72, 0], seg: 12 }); q.ball([.04, h * .4, .06], { c: '#ff8a70', p: [0, h * 1.38, -.05], r: [-34, 0, 0], seg: 10 }); }); });
      q.at({ p: [0, .38, .06], r: [8, 0, 0] }, () => q.cyl(.05, .075, .07, { ...g, p: [0, .02, .02] }));
    } }));
    k.ball([.225, .22, .19], { ...A, p: [0, .54, .0] }); k.slab([[-.15, 0], [.15, 0], [.13, -.24], [-.13, -.24]], .03, { c: '#2f6fd0', p: [0, .44, .17], r: [-4, 0, 0] }); k.star(.07, .03, { ...g, p: [0, .33, .19] }); k.ring(.205, .03, { ...g, p: [0, .42, 0], r: [90, 0, 0], s: [1, .84, 1] });
    k.both(s => { k.ball([.12, .1, .12], { ...A, p: [.235 * s, .68, 0], r: [0, 0, -20 * s] }); k.ball([.075, .065, .06], { ...A, p: [.095 * s, .17, .06] }); k.ball(.078, { c: '#8095b4', p: [.31 * s, .37, .01], m: 'gloss' }); });
    k.at({ p: [.36, .42, .14], r: [-6, 0, -13] }, () => { k.cap(.03, .22, { c: '#8a4a20', p: [0, -.04, 0] }); k.ball(.045, { ...g, p: [0, -.16, 0] }); k.box(.26, .055, .06, { ...g, p: [0, .08, 0] }); k.slab([[-.055, 0], [.055, 0], [.05, .56], [0, .68], [-.05, .56]], .045, { c: '#a9bdd6', c2: '#f4f8fd', p: [0, .1, 0], m: 'gloss', b: .018 }); k.cap(.008, .5, { c: '#8fa6c4', p: [0, .37, .022] }); });
    k.at({ p: [-.36, .38, .17], r: [0, -20, 0] }, () => { const sh = q => s => { s.moveTo(-.2 * q, .2 * q); s.quadraticCurveTo(0, .26 * q, .2 * q, .2 * q); s.bezierCurveTo(.22 * q, -.08 * q, .12 * q, -.2 * q, 0, -.28 * q); s.bezierCurveTo(-.12 * q, -.2 * q, -.22 * q, -.08 * q, -.2 * q, .2 * q); }; k.slab(sh(1.12), .05, { ...g, b: .018 }); k.slab(sh(.94), .05, { c: '#c41f2d', c2: '#ff4b46', p: [0, 0, .02], b: .015, m: 'gloss' }); k.star(.11, .05, { ...g, p: [0, -.01, .045], b: .015 }); });
  },
  high(k) {
    // 구름보다 높은 빌딩 꼭대기의 고양이, 옆에는 조그만 집과 위아래 화살표
    k.lathe([[0, 0], [.52, 0], [.56, .04], [.5, .1], [0, .12]], { c: '#4fae3f', c2: '#93dc58', seg: 30, s: [1, 1, .8] });
    k.at({ p: [-.06, .1, -.04], r: [0, 14, 0] }, () => {
      const B = { c: '#2f6fd0', c2: '#6cb4f8' }, win = (w, y0, n, d, m) => [0, 90, 180, 270].forEach(a => k.at({ r: [0, a, 0] }, () => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.box(w, .075, .02, { c: (i + j) % 4 ? '#fff0b8' : '#ffd23f', p: [(j - (m - 1) / 2) * w * 1.55, y0 + i * .135, d], b: 0 }); }));
      k.box(.5, .9, .5, { ...B, p: [0, .45, 0], b: .03 }); k.box(.54, .05, .54, { c: '#fff0d4', p: [0, .9, 0], b: .02 }); win(.09, .16, 5, .25, 3); k.box(.4, .74, .4, { c: '#3f86e0', c2: '#8fd0ff', p: [0, 1.28, 0], b: .03 }); k.box(.46, .06, .46, { c: '#fff0d4', p: [0, 1.67, 0], b: .02 }); win(.09, 1.03, 5, .2, 2);
      k.at({ p: [0, 1.7, .02], s: .37 }, () => lean(k, 13, () => catKid(k, { pose: 'arms', eyes: 'happy', mouth: 'open' })));
    });
    // 구름 띠
    const w = { c: '#a9c9ec', c2: '#ffffff' }; [[-.42, 1.06, .1, .13], [-.27, 1.02, .24, .14], [-.1, 1.04, .32, .11], [.08, 1.0, .32, .13], [.25, 1.05, .22, .11], [-.56, 1.03, .02, .1], [-.38, 1.13, .16, .11], [.0, 1.1, .3, .1], [-.3, 1.04, -.32, .13], [.06, 1.02, -.36, .13], [.24, 1.06, -.2, .11]].forEach(([x, y, z, r]) => k.ball([r * 1.15, r * .9, r], { ...w, p: [x, y, z] }));
    // 조그만 집과 나무
    k.at({ p: [-.4, .1, .16], r: [0, 12, 0] }, () => { k.box(.17, .13, .14, { c: '#ffd9a8', c2: '#fff0d4', p: [0, .065, 0], b: .01 }); k.slab([[-.12, 0], [.12, 0], [0, .11]], .18, { c: '#d9342c', c2: '#ff5f4a', p: [0, .125, 0], b: .01 }); k.box(.045, .08, .02, { c: '#8a5226', p: [0, .045, .068], b: 0 }); });
    k.at({ p: [.02, .1, .36] }, () => { k.cyl(.014, .018, .08, { c: '#8a5226', p: [0, .04, 0] }); k.ball([.06, .075, .06], { c: '#3f9a44', c2: '#93dc58', p: [0, .13, 0] }); });
    // 위아래 화살표
    k.at({ p: [.42, 1.1, .1], r: [0, 24, 0] }, () => k.slab([[-.055, -.66], [.055, -.66], [.055, .66], [.15, .66], [0, .92], [-.15, .66], [-.055, .66]].slice(0, 0).concat([[0, -.96], [.16, -.7], [.06, -.7], [.06, .7], [.16, .7], [0, .96], [-.16, .7], [-.06, .7], [-.06, -.7], [-.16, -.7]]), .1, { c: '#ff5a1c', c2: '#ffa51a', b: .025, m: 'gloss' }));
  },
  boot(k) {
    const y = { c: '#f59c00', c2: '#ffd21c', m: 'gloss' };
    k.lathe([[0, 0], [.6, 0], [.68, .03], [.58, .055], [0, .065]], { c: '#1d8fdc', c2: '#7fd8fb', m: 'gloss', seg: 32, s: [1.08, 1, .8] }); [[-.62, .16, .07], [-.5, .36, .05], [.6, .2, .06], [.44, .42, .045]].forEach(([x, z, r]) => drop(k, r, { p: [x, .08 + r, z], seg: 12 }));
    k.at({ p: [.14, .04, -.02], r: [0, -50, 0], s: 1.1 }, () => {
      k.lathe([[0, .1], [.2, .1], [.235, .2], [.215, .4], [.235, .7], [.27, .98], [.22, .99], [.19, .7], [0, .66]], { ...y, p: [0, 0, -.2], s: [.92, 1, 1.08] }); k.ball([.242, .235, .44], { c: '#f59c00', c2: '#ffcb1a', m: 'gloss', p: [0, .21, .1], seg: 24 });
      k.slab(s => { s.absarc(0, .28, .275, PI, 0, true); s.quadraticCurveTo(.2, 0, .27, -.24); s.absarc(0, -.22, .27, 0, PI, true); s.quadraticCurveTo(-.2, 0, -.275, .28); }, .13, { c: '#e2412f', c2: '#ff6a4c', r: [-90, 0, 180], s: [1, 1, 1], p: [0, .06, .02], b: .035 });
      k.ring(.245, .04, { c: '#e2412f', c2: '#ff6a4c', p: [0, .98, -.2], r: [90, 0, 0], s: [.94, 1.1, 1], m: 'gloss' }); k.both(s => k.tube([[.235 * s, .9, -.28], [.27 * s, 1.1, -.24], [.27 * s, 1.1, -.16], [.235 * s, .9, -.12]], .022, { c: '#e2412f', seg: 7 }));
      k.at({ p: [.222, .62, -.2], r: [0, 90, 0] }, () => { k.fan(5, () => k.ball([.045, .055, .022], { c: '#fff8ea', p: [0, .07, 0] })); k.ball(.042, { c: '#ff6a1c', p: [0, 0, .016] }); }); k.at({ p: [-.222, .62, -.2], r: [0, -90, 0] }, () => { k.fan(5, () => k.ball([.045, .055, .022], { c: '#fff8ea', p: [0, .07, 0] })); k.ball(.042, { c: '#ff6a1c', p: [0, 0, .016] }); });
      k.ball([.02, .07, .012], { c: '#fff6c8', m: 'glow', p: [.115, .8, .032], r: [9, 26, 0] });
    });
  },
  shark(k) {
    const b = '#3f7fb8', b2 = '#7fbce8';
    k.lathe([[0, 0], [.76, 0], [.84, .04], [.74, .09], [0, .1]], { c: '#1583de', c2: '#6fd0fb', m: 'gloss', seg: 32, s: [1, 1, .7] }); [[-.62, .1, .3, .08], [-.48, .1, .42, .1], [.6, .1, .26, .1], [.72, .1, .1, .07], [.46, .1, .4, .07]].forEach(([x, y, z, r]) => k.ball([r, r * .8, r], { c: '#bfe6fb', c2: '#ffffff', p: [x, y, z] }));
    k.at({ p: [.06, .5, 0], r: [0, -36, 0] }, () => k.at({ r: [-7, 0, 0] }, () => {
      const R = z => .36 * Math.pow(Math.max(0, Math.sin(PI * Math.pow((z + .95) / 1.62, 1.25))), .62) + .03;
      const f = (a0, a1, o) => (u, v) => { const z = mix(-.95, .665, v), a = mix(a0, a1, u), r = R(z) + o; return [S(a) * r * .95, C(a) * r + (z < -.3 ? (-.3 - z) * .28 : 0), z]; };
      sheet(k, f(-2.1, 2.1, 0), 22, 18, .02, { c: b, c2: b2, m: 'gloss' }); sheet(k, f(2.05, TAU - 2.05, -.004), 12, 18, .02, { c: '#ffffff', c2: '#f2f8ff', m: 'gloss' });
      k.at({ p: [0, .3, -.12] }, () => k.slab(s => { s.moveTo(.24, 0); s.quadraticCurveTo(.02, .16, -.2, .42); s.quadraticCurveTo(-.22, .2, -.2, 0); }, .09, { c: b, c2: b2, r: [0, -90, 0], b: .035, m: 'gloss' }));
      k.at({ p: [0, .2, -.92] }, () => k.slab(s => { s.moveTo(.12, .0); s.quadraticCurveTo(-.08, .16, -.24, .46); s.quadraticCurveTo(-.3, .2, -.13, .0); s.quadraticCurveTo(-.2, -.1, -.22, -.3); s.quadraticCurveTo(-.02, -.18, .12, 0); }, .08, { c: b, c2: b2, r: [0, -90, 0], b: .03, m: 'gloss' }));
      k.both(s => { k.at({ p: [.28 * s, -.12, .12], r: [0, 0, -34 * s] }, () => k.slab(q => { q.moveTo(-.02 * s, .15); q.quadraticCurveTo(.3 * s, .04, .4 * s, -.24); q.quadraticCurveTo(.16 * s, -.18, -.02 * s, -.12); }, .07, { c: b, c2: b2, r: [-90, 0, 0], b: .028, m: 'gloss' }));
        const p = f(0, 1, 0)(1.02, .82); eye(k, [p[0] * s, p[1], p[2]], 1.5, [0, 62 * s, 0]); k.ball([.022, .035, .045], { c: '#ff9db0', p: [.255 * s, -.02, .44] });
        [0, 1, 2].forEach(i => k.cap(.011, .14, { c: '#2c5f90', p: [(.338 - i * .0) * s, .02, .2 - i * .065], r: [14, 0, -4 * s] })); });
      const m = (a, t, o) => { const q = 1 - a * a, b = PI + a * 1.3 - Math.sign(a) * .12 * t * q, z = .55 - .27 * a * a - .05 * t * q, r = R(z) + o; return [S(b) * r * -.95, C(b) * r, z]; };
      sheet(k, (u, v) => m(1 - u * 2, v * 2 - .5, .008), 22, 4, .026, { c: '#a02a40' });
      k.ball([.046, .046, .03], { c: '#5f9fcf', p: [0, .0, .655], m: 'gloss' });
      for (let i = -3; i <= 3; i++) { const p = m(i / 4.2, -.35, .02); k.cone(.027, .05, { c: '#ffffff', p: [p[0], p[1] - .008, p[2]], r: [180, 0, 0], seg: 7, m: 'gloss' }); }
    }));
  },
  farm(k) {
    turf(k, .96); const y = .13;
    k.at({ p: [-.16, y, -.24], r: [0, 12, 0], s: 1.16 }, () => {
      const pr = (w, h, m, t) => [[-w, 0], [w, 0], [w, h], [w * .62, m], [0, t], [-w * .62, m], [-w, h]]; k.slab(pr(.4, .42, .68, .82), .74, { c: '#cf2430', c2: '#ef4a40', b: .015 });
      const roof = [[-.46, .39], [-.265, .705], [0, .865]]; k.both(s => { for (let i = 0; i < 2; i++) { const [a, b] = [roof[i], roof[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); k.box(L + .03, .055, .84, { c: '#5a4a5e', c2: '#8a7690', p: [(a[0] + b[0]) / 2 * -s, (a[1] + b[1]) / 2, 0], r: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) * -180 / PI * s], b: .02 }); } });
      const w = { c: '#fff8ee', b: .01 }; k.at({ p: [0, .22, .375] }, () => { k.box(.4, .42, .02, { c: '#a81722', b: .005 }); k.both(s => { k.box(.045, .44, .05, { ...w, p: [.2 * s, 0, 0] }); k.box(.445, .045, .05, { ...w, p: [0, .205 * s, 0] }); k.box(.04, .56, .04, { ...w, r: [0, 0, 44 * s] }); }); }); k.box(.17, .15, .04, { ...w, p: [0, .58, .37] }); k.box(.11, .09, .05, { c: '#4a2a34', p: [0, .58, .375], b: .008 }); k.box(.22, .18, .02, { ...w, p: [.405, .24, .0], r: [0, 90, 0] }); k.box(.16, .12, .03, { c: '#ffd94a', p: [.408, .24, 0], r: [0, 90, 0], b: .008, m: 'glow' });
    });
    k.at({ p: [.53, y, -.34], s: 1.12 }, () => { k.cyl(.19, .19, .8, { c: '#a9b9cc', c2: '#e6eef7', p: [0, .4, 0], m: 'gloss' }); [.16, .36, .56].forEach(h => k.ring(.19, .016, { c: '#7f93ad', p: [0, h, 0], r: [90, 0, 0] })); k.dome([.21, .19, .21], { c: '#d9342c', c2: '#ff6a55', p: [0, .78, 0], m: 'gloss' }); k.ball(.035, { c: '#ffb71a', p: [0, .98, 0], m: 'gloss' }); });
    k.at({ p: [.5, y - .01, .3], r: [0, -20, 0], s: .36 }, () => animal(k, { c: '#ffa3b6', belly: '#ffc4cf', ear: 'point', earIn: '#ff7f9c', tail: 'none', fat: 1.2, muzzle: .12, snout: .05, nose: null, mouth: 'none', onHead: q => { q.cyl(.12, .12, .1, { c: '#ff7f9c', p: [0, -.08, .4], r: [90, 0, 0] }); q.both(s => q.ball([.024, .036, .014], { c: '#a8405c', p: [.045 * s, -.08, .455] })); } }));
    for (let i = 0; i < 3; i++) { k.cap(.06, .56 - i * .06, { c: '#8a5a34', p: [-.44 + i * .02, y, .28 + i * .17], r: [0, 0, 90] }); for (let j = 0; j < 4 - (i > 1 ? 1 : 0); j++) { const x = -.64 + j * .13 + i * .03, z = .28 + i * .17; k.cone(.032, .09, { c: '#ff8a1c', p: [x, y + .06, z], r: [180, 0, 0], seg: 8 }); [-22, 22].forEach(a => k.cone(.016, .11, { c: '#3f9a3c', p: [x - S(a * PI / 180) * .04, y + .14, z], r: [0, 0, a], seg: 6 })); } }
    [.14, .28, .42].forEach((x, i) => k.slab([[-.03, 0], [.03, 0], [.03, .15], [0, .2], [-.03, .15]], .03, { c: '#fff8ee', p: [x + .28, y - .03, .62 - i * .075], r: [0, 28, 0] })); k.box(.36, .03, .02, { c: '#fff8ee', p: [.56, y + .07, .565], r: [0, 28, 0] });
  },
  fork(k) {
    const m = { c: '#8fa6c4', c2: '#e3ecf6', m: 'metal' };
    k.at({ r: [-6, 0, -26] }, () => {
      k.tube([[0, .06, .03], [0, .3, .05], [0, .6, .0], [0, .84, -.03], [0, .98, -.02]], .062, { ...m, s: [1, 1, .7], r2: .058 }); k.ball([.115, .23, .045], { ...m, p: [0, .22, .04] }); k.heart(.12, .04, { c: '#2f8fe6', p: [0, .24, .075], m: 'gloss' });
      sheet(k, (u, v) => { const x = (u - .5) * 2, w = mix(.06, .238, Math.pow(Math.sin(v * PI / 2), .8)); return [x * w, .9 + v * .34, -.02 - .07 * Math.sin(v * PI * .8) * (1 - x * x * .6)]; }, 12, 10, .055, m);
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .143; k.tube([[x, 1.2, -.045], [x, 1.38, -.05], [x, 1.55, -.01], [x, 1.7, .055]], .042, { ...m, r2: .02, seg: 9, tseg: 14 }); } [-1, 0, 1].forEach(i => k.ball([.03, .03, .03], { ...m, p: [i * .143, 1.21, -.045] }));
    });
  },
  corn(k) {
    k.at({ r: [0, 0, -14] }, () => {
      const R = t => .27 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), .55) * (.86 + .14 * Math.sin(Math.min(1, t * 2.4) * PI / 2)); k.lathe([[0, .2], [.23, .24], [.245, .6], [.22, 1.0], [.15, 1.3], [.07, 1.42], [0, 1.45]], { c: '#e08a00', c2: '#f5a814', seg: 20 });
      for (let j = 0; j < 14; j++) { const t = j / 13.6, y = .32 + t * 1.14, r = R(t), n = j > 12 ? 5 : j > 11 ? 8 : j > 9 ? 9 : 11; for (let i = 0; i < n; i++) { const a = (i + (j % 2 ? .5 : 0)) / n * TAU; k.ball([Math.max(.045, r * .31), .057, .05], { c: (i * 7 + j * 5) % 9 ? '#ffb000' : '#ffc83a', c2: '#ffdc4a', p: [S(a) * r, y, C(a) * r], r: [0, a * 180 / PI, 0], seg: 6, m: 'gloss' }); } }
      const leaf = (az, w, h, out, c, c2) => k.at({ r: [0, az, 0] }, () => sheet(k, (u, v) => { const x = (u - .5) * 2, W = w * Math.sin(Math.pow(v, .62) * PI * .97 + .03), a = x * W / .3; return [S(a) * (.34 + out * v * v * .5), .06 + v * h - v * v * v * out * .32, C(a) * (.36 + .03 * v) + out * v * v - .12 * (1 - v) ** 3]; }, 8, 9, .025, { c, c2 }));
      leaf(72, .3, 1.12, .3, '#2f8f3a', '#9ddc52'); leaf(-82, .3, 1.05, .34, '#2f8f3a', '#9ddc52'); leaf(180, .34, 1.2, .1, '#3f9a3c', '#8fd64c'); leaf(-6, .3, .56, .12, '#47a63e', '#aee45c'); leaf(130, .28, .8, .2, '#47a63e', '#aee45c');
      k.lathe([[0, 0], [.1, 0], [.12, .04], [.2, .12], [.28, .26], [.2, .32]], { c: '#2f8f3a', c2: '#5cb848' }); k.cap(.07, .2, { c: '#7cb848', p: [0, .02, 0] });
    });
  },
  horn(k) {
    const g = { c: '#e88f00', c2: '#ffcf2e', m: 'gloss' }, p = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = (231 + t * 437) * PI / 180; p.push([C(a) * .38, .47 + S(a) * .38, mix(-.13, .08, t)]); }
    k.tube(p, .062, { ...g, r2: .09, tseg: 76, seg: 12 });
    k.at({ p: p[24], r: [0, 0, -42] }, () => k.lathe([[.088, -.03], [.1, .2], [.14, .46], [.25, .68], [.42, .8], [.44, .84], [.27, .73], [.12, .5], [0, .44]], { ...g, seg: 30 }));
    const q = p[0]; k.at({ p: q, r: [0, 0, 51] }, () => { k.cyl(.048, .06, .62, { ...g, p: [0, .3, 0] }); [.14, .5].forEach(y => k.ring(.058, .02, { c: '#ffe27a', p: [0, y, 0], r: [90, 0, 0], m: 'gloss' })); k.lathe([[.045, .58], [.05, .66], [.12, .76], [.125, .79], [.06, .75], [0, .72]], { c: '#8fa6c4', c2: '#eef4fb', m: 'gloss' }); });
    k.at({ p: [0, .86, -.02] }, () => { k.ring(.1, .03, { c: '#e2252f', r: [0, 90, 0] }); k.both(s => { k.ball([.11, .075, .04], { c: '#f0303c', p: [.1 * s, .02, .09], r: [0, 0, 20 * s], m: 'gloss' }); k.tube([[.02 * s, 0, .09], [.07 * s, -.14, .12], [.1 * s, -.3, .1]], .026, { c: '#e2252f', r2: .036 }); }); k.ball(.045, { c: '#ff7a6a', p: [0, 0, .11], m: 'gloss' }); });
    k.lathe([[0, 0], [.36, 0], [.38, .05], [.3, .09], [.1, .1], [0, .08]], { c: '#7a3fb8', c2: '#a878e8', seg: 28 });
  },
  storm(k) {
    const w = { c: '#3f4a78', c2: '#8f9ccc' };
    [[0, 1.2, 0, .34], [-.36, 1.1, .02, .26], [.38, 1.11, 0, .27], [-.17, 1.37, -.05, .25], [.2, 1.35, -.04, .23], [-.6, 1.04, 0, .16], [.63, 1.04, 0, .17], [-.12, 1.03, .14, .23], [.17, 1.03, .13, .24]].forEach(([x, y, z, r]) => k.ball(r, { ...w, p: [x, y, z] }));
    k.at({ p: [0, 1.16, .06] }, () => { face(k, { R: [.36, .34, .3], nose: null, mouth: 'none', gap: 25, blush: '#ff8fb8', scale: 1.15 }); k.both(s => k.cap(.018, .13, { c: '#1f2748', p: [.15 * s, .13, .285], r: [0, 24 * s, 90 + 20 * s] })); k.ball([.045, .035, .02], { c: '#1f2748', p: [0, -.12, .292] }); });
    const bolt = (p, q, r) => k.slab([[.06, .5], [-.2, .02], [-.03, .04], [-.12, -.5], [.22, .12], [.05, .1], [.22, .5]], .11, { c: '#ff9a00', c2: '#ffe23a', p, s: q, r: [0, 0, r], b: .025, m: 'gloss' }); bolt([.02, .52, .1], 1.04, 0); bolt([-.42, .6, .0], .62, 10); bolt([.47, .6, .0], .62, -8);
    k.lathe([[0, 0], [.6, 0], [.68, .03], [.58, .055], [0, .065]], { c: '#3a4a86', c2: '#6f86c8', m: 'gloss', seg: 32, s: [1, 1, .72] }); k.ball([.16, .03, .12], { c: '#ffe23a', p: [-.06, .06, .1], m: 'glow' });
    [[-.6, .34, .08], [-.2, .28, -.16], [.27, .32, .2], [.64, .4, .06], [.2, .6, -.14], [-.24, .5, .18]].forEach(([x, y, z]) => { k.at({ p: [x, y, z], r: [0, 0, -14] }, () => { drop(k, .062, { c: '#2f8fe6', c2: '#8fdcff', seg: 10 }); }); k.cyl(.007, .007, 1.0, { c: '#a3b8e6', p: [x + .02, .54, z], r: [0, 0, -14], seg: 5 }); });
  },
  bird(k) {
    const b = '#1f86e0', b2 = '#6fc4ff', o = '#ff8a14';
    k.tube([[-.62, .1, .0], [-.2, .12, .04], [.2, .1, 0], [.66, .16, -.04]], .075, { c: '#8a5226', c2: '#b9793f', r2: .055 }); k.leaf(.26, .11, .03, { c: '#3f9a3c', c2: '#9ddc52', p: [.5, .2, 0], r: [-10, 0, -20] }); k.leaf(.2, .09, .03, { c: '#4fae44', c2: '#a3e05a', p: [-.5, .16, .02], r: [-10, 0, 30] }); k.both(s => k.cap(.05, .2, { c: '#8a5226', p: [.4 * s, .05, 0], r: [90, 0, 0] }));
    k.at({ p: [0, .56, 0], r: [0, -14, 0] }, () => {
      k.ball([.36, .37, .37], { c: b, c2: b2, seg: 26 }); k.ball([.27, .27, .16], { c: '#fff0d8', p: [0, -.1, .235] });
      k.at({ p: [0, .1, .02] }, () => face(k, { R: [.36, .34, .36], nose: null, mouth: 'none', el: 8, gap: 26, scale: 1.2 })); k.at({ p: [0, .06, .36] }, () => { k.cone(.078, .17, { c: o, c2: '#ffb71a', p: [0, .012, .05], r: [96, 0, 0], s: [1.15, 1, .8], seg: 14, m: 'gloss' }); k.cone(.055, .1, { c: '#e06a08', p: [0, -.04, .02], r: [74, 0, 0], s: [1.1, 1, .7], seg: 12 }); });
      k.both(s => { k.at({ p: [.34 * s, 0, -.02], r: [14, 0, 26 * s] }, () => { k.ball([.07, .25, .2], { c: '#1668bc', c2: '#3a9cf0', p: [0, -.04, -.02] }); [0, 1, 2].forEach(i => k.ball([.035, .13, .065], { c: '#0f56a0', c2: '#1f7fd8', p: [.02 * s, -.2 + i * .035, -.04 - i * .085], r: [30 + i * 10, 0, 0] })); }); k.cap(.02, .14, { c: o, p: [.12 * s, -.38, .06] }); [-22, 0, 22].forEach(a => k.cap(.02, .11, { c: o, p: [.12 * s + S(a * PI / 180) * .04, -.395, .11], r: [70, a, 0] })); });
      [-16, 0, 16].forEach(a => k.ball([.06, .035, .24], { c: '#1668bc', c2: '#3a9cf0', p: [S(a * PI / 180) * .16, -.02 + (a ? 0 : .03), -.46], r: [22, a, 0] })); [[-18, .1], [0, .15], [18, .1]].forEach(([a, h]) => k.ball([.035, h, .04], { c: b, c2: b2, p: [-a * .003, .37 + h * .5, -.02], r: [-14, 0, a] }));
    });
  },
  girl(k) {
    const ball = k.ball; k.ball = (r, o) => r === .055 ? k : ball(r, o); // 묶은 머리 밖으로 귀가 나오지 않게
    kid(k, { hairStyle: 'pony', skirt: true, top: '#ff6f9f', pose: 'wave', hair: '#7a4320', mouth: 'smile', shoes: '#e2303c', onHead: q => { q.at({ p: [.2, .29, .13], r: [-30, 30, -30] }, () => { q.fan(5, () => q.ball([.04, .05, .02], { c: '#ffffff', p: [0, .055, 0] })); q.ball(.035, { c: '#ffc21c', p: [0, 0, .015] }); }); } }); k.ball = ball;
    k.ring(.302, .024, { c: '#fff0f5', p: [0, .285, 0], r: [90, 0, 0] }); k.ring(.185, .028, { c: '#d9336c', p: [0, .53, 0], r: [90, 0, 0], s: [1.1, .92, 1] }); k.both(s => { k.ball([.075, .03, .045], { c: '#fff6fa', p: [.06 * s, .7, .125], r: [30, 0, -22 * s] }); k.cyl(.083, .083, .06, { c: '#fff4f0', p: [.095 * s, .12, 0] }); }); [[-.17, .37, .2], [.0, .36, .27], [.17, .37, .2], [-.08, .44, .19], [.09, .44, .19]].forEach(([x, y, z]) => k.ball([.024, .024, .012], { c: '#ffe0ea', p: [x, y, z], r: [-22, x * 170, 0] }));
  },
  shirt(k) {
    const B = '#1f78d8', W = '#fff4e6', N = 9, f = (u, v) => { const a = u * TAU, sh = v > .78 ? Math.pow((v - .78) / .22, 1.6) : 0, w = mix(.46, .43, v) - sh * .24, d = mix(.27, .25, v) - sh * .13; return [Math.sign(S(a)) * Math.pow(Math.abs(S(a)), .8) * w, .04 + v * .98, Math.sign(C(a)) * Math.pow(Math.abs(C(a)), .8) * d]; };
    for (let i = 0; i < N; i++) sheet(k, (u, v) => f(u, mix(i / N, (i + 1) / N, v)), 40, i > 6 ? 4 : 1, .05, { close: true, c: i % 2 ? W : B });
    k.both(s => k.at({ p: [.33 * s, .86, 0], r: [0, 0, 56 * s] }, () => { [[B, 0, .12], [W, -.115, .115], [B, -.225, .11]].forEach(([c, y, h]) => k.cyl(.185, .19, h, { c, p: [0, y, 0], s: [1, 1, .95], open: true })); k.ring(.187, .022, { c: '#0f56a8', p: [0, -.275, 0], r: [90, 0, 0], seg: 22 }); k.cyl(.186, .186, .02, { c: '#0c3f7c', p: [0, -.268, 0] }); k.ball([.185, .12, .176], { c: B, p: [0, .06, 0] }); }));
    k.ring(1, .19, { c: '#0f56a8', p: [0, 1.0, .01], r: [82, 0, 0], s: [.2, .135, .22], seg: 26, tseg: 8 }); k.ball([.18, .02, .11], { c: '#0c3f7c', p: [0, .985, 0] }); k.ring(1, .05, { c: '#0f56a8', p: [0, .05, 0], r: [90, 0, 0], s: [.47, .28, .6], seg: 30, tseg: 6 });
    k.at({ p: [.2, .68, .262], r: [-2, 12, 0] }, () => { k.box(.19, .18, .03, { c: '#ffb71a', b: .014 }); k.star(.06, .03, { c: '#ff4b46', p: [0, -.005, .018] }); });
  },
  purse(k) {
    const c = '#f0387c', c2 = '#ff86b2', g = { c: '#ffb71a', m: 'gloss' };
    k.at({ p: [0, .02, 0] }, () => {
      const bag = o => s => { s.moveTo(-.4 - o, 0 - o); s.quadraticCurveTo(-.62 - o, 0 - o, -.6 - o, .26); s.quadraticCurveTo(-.56 - o, .56 + o, -.36, .62 + o); s.lineTo(.36, .62 + o); s.quadraticCurveTo(.56 + o, .56 + o, .6 + o, .26); s.quadraticCurveTo(.62 + o, 0 - o, .4 + o, 0 - o); s.lineTo(-.4 - o, 0 - o); };
      k.slab(bag(0), .42, { c, c2, b: .14, m: 'gloss', seg: 14, p: [0, .02, 0] }); k.ball([.6, .33, .27], { c, c2, p: [0, .315, 0], m: 'gloss' });
      sheet(k, (u, v) => { const x = (u - .5) * 2, w = .5 - .1 * v * v, y = .66 - v * .34 * (1 - x * x * .45), z = v < .25 ? mix(.02, .19, v * 4) : .19 + .05 * Math.sin((v - .25) / .75 * PI * .7); return [x * w, y + (v < .25 ? 0 : 0), z * (1 - x * x * .18) + .02]; }, 20, 12, .045, { c: '#d9226a', c2: '#ff5f98', m: 'gloss' });
      k.cap(.045, .98, { ...g, p: [0, .665, 0], r: [0, 0, 90] }); k.ball([.09, .09, .05], { ...g, p: [0, .33, .3] }); k.heart(.09, .03, { c: '#fff4f8', p: [0, .33, .35], m: 'gloss' });
      k.both(s => { k.ring(.06, .02, { ...g, p: [.4 * s, .73, 0] }); }); k.tube([[-.4, .77, 0], [-.35, 1.02, 0], [-.18, 1.2, 0], [0, 1.25, 0], [.18, 1.2, 0], [.35, 1.02, 0], [.4, .77, 0]], .04, { c: '#d9226a', m: 'gloss', tseg: 36 }); for (let i = 0; i < 9; i++) { const a = (i - 4) * .3; k.ball(.026, { ...g, p: [S(a) * .4, .82 + C(a) * .425 + (Math.abs(i - 4) > 2 ? .0 : .01), .032] }); }
      k.at({ p: [.38, .72, .1], r: [0, 14, -14] }, () => { k.both(s => k.ball([.1, .07, .04], { c: '#ffd9e8', p: [.09 * s, .01, 0], r: [0, 0, 22 * s] })); k.ball(.042, { ...g, p: [0, 0, .02] }); });
    });
  },
};

/** 밀어내기 도형의 둥근 모서리를 매끈하게 (45도보다 꺾인 곳만 각을 남김) */
function crease(g) {
  g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, map = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e4)).join(), N = i => [n.getX(i), n.getY(i), n.getZ(i)], src = [...Array(p.count).keys()].map(N);
  for (let i = 0; i < p.count; i++) { const q = key(i); map.has(q) ? map.get(q).push(i) : map.set(q, [i]); }
  for (const l of map.values()) for (const i of l) { const a = src[i], r = [0, 0, 0]; for (const j of l) { const b = src[j]; if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > .62) { r[0] += b[0]; r[1] += b[1]; r[2] += b[2]; } } const L = Math.hypot(...r) || 1; n.setXYZ(i, r[0] / L, r[1] / L, r[2] / L); }
  return g;
}
/* ---------- 작은 부품은 자동으로 면 수를 줄임 (동물·아이 공용 부품 포함) ---------- */
function lod(k, Q) {
  const { ball, box, ring, cyl, lathe, slab, tube, _add } = k, sc = () => k.mtx.getMaxScaleOnAxis();
  const q = r => Math.max(7, Math.round((r > .24 ? 24 : r > .16 ? 18 : r > .125 ? 15 : r > .09 ? 13 : r > .045 ? 10 : 7) * Q)), n = v => Math.max(5, Math.round(v * Q));
  let sm = false;
  k._add = (g, o) => _add.call(k, sm ? crease(g) : g, o);
  k.slab = (...a) => { sm = true; slab.apply(k, a); sm = false; return k; };
  k.tube = (p, r, o = {}) => tube.call(k, p, r, { ...o, seg: n(o.seg || (r > .09 ? 12 : r > .045 ? 9 : 7)), tseg: n(o.tseg || Math.max(6, p.length * 5)) });
  k.lathe = (p, o = {}) => { const v = p.map(e => new THREE.Vector2(...e)); return lathe.call(k, o.sharp || v.length < 3 ? p : new THREE.SplineCurve(v).getPoints(Math.min(30, v.length * 3)).map(e => [e.x, e.y]), { ...o, sharp: true, seg: n(Math.min(o.seg || 24, 32)) }); };
  k.ball = (r, o = {}) => ball.call(k, r, { ...o, seg: Math.min(o.seg ? Math.max(o.seg, 24 * (o.seg > 20)) * Math.max(1, Q) : 99, k.max || 99, q((Array.isArray(r) ? Math.max(...r) : r) * sc())) });
  k.cap = (r, h, o = {}) => { const s = r * sc(); return k.geo(new THREE.CapsuleGeometry(r, Math.max(.001, h - r * 2), s > .12 ? 5 : s > .03 ? 3 : 2, n(s > .12 ? 18 : s > .07 ? 12 : s > .035 ? 9 : 6)), o); };
  k.box = (w, h, d, o = {}) => box.call(k, w, h, d, { ...o, seg: o.seg || (Math.max(w, h, d) < (Q > 1.1 ? .5 : .95) ? 1 : 2) });
  k.ring = (R, r, o = {}) => ring.call(k, R, r, { ...o, tseg: o.tseg || (r > .05 ? 10 : 6), seg: n(o.seg || (R > .3 ? 32 : R > .12 ? 20 : 14)) });
  k.cyl = (a, b, h, o = {}) => cyl.call(k, a, b, h, { ...o, seg: n(o.seg || (Math.max(a, b) > .3 ? 36 : Math.max(a, b) > .08 ? 20 : 10)) });
  return k;
}
/** 모델별 곡면 촘촘함 (모델당 약 9천 삼각형 안에서 가장 매끈하게 맞춘 값) */
const Q = { home: 0.8, cute: 0.9, mute: 1.5, swan: 1.1, brush: 1.5, bridge: 1.15, crab: 0.9, cricket: 0.95, drip: 1.4, frame: 1.4, fries: 1.5, grass: 1.2, grin: 0.95, train: 0.9, stop: 1.5, stick: 1.5, snail: 1.1, snow: 1.05, spoon: 1.5, swim: 0.9, sweet: 1.1, gate: 1.2, game: 1.5, cape: 1.1, bike: 0.9, five: 1.5, dice: 1.2, bone: 1.5, cube: 1.5, flute: 1.5, mule: 0.9, tube: 1.5, bee: 0.95, sheep: 0.85, feet: 0.95, tea: 1.05, sea: 0.9, rain: 0.85, mail: 1.5, day: 0.9, hay: 1.25, tray: 0.95, play: 0.9, boat: 1.4, bowl: 1.15, window: 0.9, pillow: 1.35, light: 1.45, night: 1.5, knight: 0.8, high: 1.05, shark: 1.2, farm: 1.1, fork: 1.5, corn: 0.95, horn: 1.15, storm: 0.95, bird: 0.95, girl: 0.95, shirt: 1.1, purse: 1.45 };
export default Object.fromEntries(Object.entries(defs).map(([id, f]) => [id, (k, q) => { k.max = 0; f(lod(k, q || Q[id] || 1)); }]));
