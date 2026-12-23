/* =========================================================
   street-extra: 골목 말고 다른 바닥이 있는 지도에서만 쓰는 것
   ^ 잔디밭: 나무, 무릎 높이 울타리, 바위, 돗자리   ~ 강: 물결, 돌 축대, 난간, 돛단배·페리   _ 나무 부두: 벤치, 가로등, 망원경
   모델은 소품 도구(props-kit)를 빌려 쓰고, 정적인 것은 구역별 한 덩어리로 굽습니다.
   ========================================================= */
import { THREE, rng } from '../kit.js';
import { K, Baker, umat, protoMesh, mat, setBand, bandShadow } from './props-kit.js';
import { M } from './props-models.js';

const TILE = 4, WATER_Y = -1.35, D2R = Math.PI / 180;
export const hasExtra = (L) => L.grid.some(r => r.some(h => h === '^' || h === '~' || h === '_'));

/** 배 몸통: 앞이 뾰족하고 옆이 볼록한 껍데기 + 갑판. 앞 = +X */
function hull(k, len, wid, h, c, deck, o = {}) {
  const n = 12, st = [], P = [], D = []; for (let i = 0; i <= n; i++) { const t = i / n, w = wid / 2 * Math.pow(Math.sin(Math.min(1, (1 - t) * (o.stern || 1.9) + .001) * Math.PI / 2), .8) * (t < .12 ? .8 + t * 1.7 : 1), top = h * (1 + Math.pow(t, 3) * .45); st.push([(t - .5) * len, w, top]); }
  const pr = (s, a) => { const y = a * s[2], b = .45 + .55 * Math.sqrt(a); return [s[0] - (1 - a) * len * .05 * (s[0] > 0 ? 1 : 0), y, s[1] * b]; };
  for (let i = 0; i < n; i++) for (const sd of [1, -1]) for (let j = 0; j < 3; j++) { const q = [pr(st[i], j / 3), pr(st[i + 1], j / 3), pr(st[i + 1], (j + 1) / 3), pr(st[i], (j + 1) / 3)].map(p => [p[0], p[1], p[2] * sd]); const t = sd > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; t.forEach(v => P.push(...q[v])); }
  { const s = st[0]; P.push(s[0], 0, -s[1] * .45, s[0], 0, s[1] * .45, s[0], s[2], s[1], s[0], 0, -s[1] * .45, s[0], s[2], s[1], s[0], s[2], -s[1]); }
  for (let i = 0; i < n; i++) { const a = st[i], b = st[i + 1], y = .88; D.push(a[0], a[2] * y, a[1] * .95, b[0], b[2] * y, b[1] * .95, b[0], b[2] * y, -b[1] * .95, a[0], a[2] * y, a[1] * .95, b[0], b[2] * y, -b[1] * .95, a[0], a[2] * y, -a[1] * .95); }
  const mk = (p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
  k.geo(mk(P), { c, c2: o.c2 }); k.geo(mk(D), { c: deck });
}
const cloth = (k, a, b, c, bulge, col) => k.cloth((u, v) => { const x = a[0] + (b[0] - a[0]) * u * (1 - v) + (c[0] - a[0]) * v, y = a[1] + (b[1] - a[1]) * u * (1 - v) + (c[1] - a[1]) * v; return [x, y, Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.2) * Math.PI * .8 + .3) * bulge * (1 - v * .6)]; }, 5, 6, { c: col });
const BOATS = {
  sail(k, c, s1, s2) { hull(k, 5.4, 1.9, .8, c, '#d9a56a', { c2: '#fff6e6' }); k.bx(1.5, .42, 1, { c: '#fff6e6', p: [.3, .95, 0] }); k.bar([.2, .8, 0], [.2, 7.4, 0], .05, { c: '#e9d5b0' }); k.bar([.2, 1.5, 0], [-2.4, 1.45, 0], .04, { c: '#e9d5b0' }); cloth(k, [.1, 1.6], [-2.35, 1.6], [.1, 7.1], .5, s1); cloth(k, [.4, 1.3], [2.5, 1.1], [.3, 6.2], .4, s2); k.cloth((u, v) => [.2 - u * .7, 7.3 + v * .3 - u * .1, Math.sin(u * 4) * .06], 3, 1, { c: '#ff6a5a' }); },
  tug(k) { hull(k, 7, 2.9, 1.25, '#d9483b', '#c99a66', { c2: '#ef6a52' }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.ring(.24, .09, { c: '#2f3440', p: [-2.2 + i * 1.3, .72, s * 1.42], seg: 12, tseg: 6 }); k.bx(2.6, 1.3, 1.8, { c: '#fff4de', p: [.2, 1.8, 0], b: .12 }); k.bx(1.6, 1.05, 1.5, { c: '#fff4de', p: [.7, 2.95, 0], b: .12 }); k.bx(1.8, .14, 1.7, { c: '#2f8fa0', p: [.7, 3.52, 0] }); for (const s of [-1, 1]) { k.bx(1.3, .45, .03, { c: '#8fd0ee', m: 'glass', p: [.7, 3.05, s * .76] }); for (const x of [-.6, .2, 1]) k.cyl(.17, .17, .04, { c: '#8fd0ee', m: 'glass', p: [x, 1.9, s * .91], r: [90, 0, 0], seg: 14 }); } k.bx(.03, .45, 1.1, { c: '#8fd0ee', m: 'glass', p: [1.51, 3.05, 0] }); k.cyl(.3, .34, 1.5, { c: '#f5b82e', p: [-.7, 3, 0], seg: 14 }); k.cyl(.31, .31, .3, { c: '#2f3440', p: [-.7, 3.7, 0], seg: 14 }); },
  ferry(k, on) { hull(k, 34, 9, 2.6, '#e87a2c', '#c9b49a', { c2: '#f59a44', stern: 3.2 }); const w = on ? { c: '#ffd98a', m: 'glow' } : { c: '#7fb6d8', m: 'glass' }; [[27, 3, 7.8, 4], [24, 2.6, 7, 6.7]].forEach(([l, h, d, y]) => { k.bx(l, h, d, { c: '#ffe9cf', p: [-.8, y, 0], b: .2 }); k.bx(l + 1, .22, d + .8, { c: '#e87a2c', p: [-.8, y + h / 2, 0] }); for (const s of [-1, 1]) for (let i = 0; i < 11; i++) k.bx(l / 11 * .66, 1.1, .06, { ...w, p: [-.8 - l / 2 + l / 11 * (i + .5), y + .15, s * (d / 2 + .01)] }); }); k.bx(4, 2, 5, { c: '#ffe9cf', p: [7, 9.2, 0], b: .2 }); k.bx(3.2, .9, 5.06, { ...w, p: [7.3, 9.4, 0] }); k.bx(.06, .9, 4, { ...w, p: [9.01, 9.4, 0] }); k.cyl(1.1, 1.3, 3, { c: '#e87a2c', p: [-3, 9.6, 0], seg: 18 }); k.cyl(1.12, 1.12, .6, { c: '#2d4a8a', p: [-3, 10.6, 0], seg: 18 }); },
  buoy(k) { k.cyl(.55, .62, .5, { c: '#e8453c', p: [0, .1, 0], seg: 14 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.bar([Math.cos(a) * .4, .35, Math.sin(a) * .4], [Math.cos(a) * .1, 1.6, Math.sin(a) * .1], .04, { c: '#e8453c' }); } k.ball(.17, { c: '#ffd23f', m: 'glow', p: [0, 1.75, 0], seg: 10 }); },
};
const PROPS = {
  hoop(k) { const c = '#3f6a52'; k.tube([[-.48, 0, 0], [-.48, .3, 0], [-.3, .43, 0], [.3, .43, 0], [.48, .3, 0], [.48, 0, 0]], .02, { c, seg: 4, tseg: 9 }); k.tube([[-.98, 0, 0], [-.98, .3, 0], [-.8, .4, 0], [-.2, .4, 0], [-.02, .3, 0], [-.02, 0, 0]], .02, { c, p: [.5, 0, .03], seg: 4, tseg: 9 }); },
  rock(k, v) { const c = ['#8e8a90', '#9c958e'][v % 2]; k.lump([1.25, .75, .95], { c, c2: '#bdb6ae', p: [0, .22, 0], amp: .16, seed: 3 + v, det: 2 }); k.lump([.7, .45, .6], { c, c2: '#b3aca6', p: [1.05, .12, .5], amp: .16, seed: 7 + v, det: 1 }); k.lump([.4, .16, .36], { c: '#6f9a4e', c2: '#8cbc5c', p: [-.35, .84, .05], amp: .15, seed: 2 }); },
  picnic(k, v) { const cs = [['#e8453c', '#fff6ea'], ['#3d86e0', '#fff6ea'], ['#f5a62e', '#fff6ea']][v % 3]; for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) k.bx(.36, .02, .36, { c: cs[(i + j) % 2], p: [(i - 2.5) * .36, .04, (j - 2) * .36], b: 0 }); k.lathe([[0, 0], [.24, 0], [.3, .3], [.27, .3], [.22, .05]], { c: '#c98f52', c2: '#e2b070', p: [.55, .05, -.4], seg: 14 }); k.tube([[-.27, .3, 0], [-.2, .55, 0], [.2, .55, 0], [.27, .3, 0]], .022, { c: '#b07a42', p: [.55, .05, -.4], seg: 6, tseg: 12 }); for (const [x, z, c] of [[.5, -.36, '#e8453c'], [.66, -.42, '#7fc04a'], [.52, -.52, '#ffb52e']]) k.ball(.1, { c, p: [x, .38, z], seg: 10 }); k.cyl(.17, .14, .03, { c: '#ffffff', p: [-.35, .07, .2], seg: 16 }); k.ball([.12, .07, .1], { c: '#ffcf8a', c2: '#e8a04a', p: [-.35, .12, .2], seg: 12 }); k.ball(.24, { c: '#ff8fb3', c2: '#ffd1e0', p: [1.5, .24, .7], seg: 16 }); },
  hedge(k) { k.lump([1.15, .62, .55], { c: '#4c8a45', c2: '#7fbf5c', p: [0, .5, 0], amp: .1, seed: 5, det: 2 }); },
  rail(k, v) { const c = ['#4f8f94', '#e8eef0'][0]; k.cyl(.06, .07, 1.06, { c, p: [0, .53, 0], seg: 8 }); k.ball(.085, { c: '#f5c24a', p: [0, 1.12, 0], seg: 9 }); k.cyl(.11, .13, .07, { c, p: [0, .035, 0], seg: 8 }); if (v) return; k.bar([0, 1, 0], [2, 1, 0], .045, { c }); for (const y of [.22, .48, .74]) k.bar([0, y, 0], [2, y, 0], .02, { c, seg: 5 }); },
  bollard(k) { k.lathe([[.2, 0], [.2, .08], [.13, .14], [.12, .4], [.22, .48], [.2, .58], [0, .62]].reverse(), { c: '#3f4a55', c2: '#5f6d7a', seg: 14 }); k.ring(.17, .035, { c: '#e9d5b0', p: [0, .28, 0], r: [82, 0, 0], seg: 16, tseg: 6 }); k.ring(.18, .035, { c: '#d9c090', p: [0, .22, 0], r: [96, 0, 8], seg: 16, tseg: 6 }); },
  viewer(k) { const c = '#4aa3b8'; k.cyl(.2, .24, .08, { c: '#5f6d7a', p: [0, .04, 0], seg: 14 }); k.cyl(.07, .1, 1.1, { c: '#8fa0ac', p: [0, .6, 0], seg: 12 }); k.at({ p: [0, 1.3, 0], r: [-6, 0, 0] }, () => { k.ball([.25, .2, .2], { c, c2: '#7fcbd8', seg: 18 }); for (const s of [-1, 1]) { k.cyl(.085, .075, .3, { c: '#e9eef2', p: [s * .1, .02, .22], r: [90, 0, 0], seg: 14 }); k.cyl(.07, .07, .02, { c: '#26303a', m: 'gloss', p: [s * .1, .02, .375], r: [90, 0, 0], seg: 14 }); k.cyl(.05, .05, .1, { c: '#26303a', p: [s * .09, .02, -.2], r: [90, 0, 0], seg: 10 }); k.ball(.045, { c: '#ff7a5c', p: [s * .27, -.02, 0], seg: 8 }); } }); },
  ring(k) { k.cyl(.045, .05, 1.5, { c: '#fff6e6', p: [0, .75, 0], seg: 8 }); k.bx(.66, .66, .06, { c: '#fff6e6', p: [0, 1.2, .05] }); for (let i = 0; i < 8; i++) k.ring(.24, .065, { c: i % 2 ? '#ffffff' : '#ff6a4a', p: [0, 1.2, .12], r: [0, 0, i * 45], arc: 45, seg: 5, tseg: 8 }); },
  pile(k) { k.cyl(.19, .19, 2.3, { c: '#7a5a42', c2: '#a07a58', p: [0, -1.05, 0], seg: 10 }); k.cyl(.2, .2, .1, { c: '#5a4636', p: [0, .14, 0], seg: 10 }); },
};
const proto = {}; // 스테이지가 바뀌어도 다시 쓰는 원형
const P = (key, fn, o) => proto[key] || (proto[key] = (() => { const k = new K(); fn(k); return k.fold(o); })());

/** ctx, { near(x,z,d), tufts, blooms, lights } → { obstacles, water, update, dispose } (메시는 장면에 바로 붙임) */
export function buildExtra(ctx, { near, tufts, blooms, lights, noise }) {
  const { L, T, quality } = ctx, hi = quality !== 'low', q = rng('extra:' + L.key), at = L.at, { rows: R, cols: C, x0: X0, z0: Z0 } = L, X1 = X0 + C * TILE, Z1 = Z0 + R * TILE;
  const group = new THREE.Group(); group.name = 'street-extra'; const trees = new THREE.Group(); trees.name = 'street-trees'; const obstacles = [], movers = [], bandM = [];
  const can = (c, r) => '.o-x_,'.includes(at(c, r)), inMap = (c, r) => c >= 0 && r >= 0 && c < C && r < R, tc = x => Math.floor((x - X0) / TILE), tr = z => Math.floor((z - Z0) / TILE);
  const day = T.night < .4, B = new Baker(34, { snow: T.snow }), BT = new Baker(36, { snow: T.snow }), BF = new Baker(1e6, { snow: T.snow });
  const put = (k, x, y, z, ry = 0, s = 1, o) => B.add(k, mat(x, y, z, ry, s), o);
  const m0 = L.mural, S = L.start, sight = (x, z) => { const cz = S.z + 5.6, t = (cz - z) / (cz - m0.z); if (t < 0 || t > 1.02) return false; const cx = S.x + (m0.x - S.x) * t; return Math.abs(x - cx) < 2 + m0.w / 2 * t + 1.5; };
  /** 이 점에서 걸을 수 있는 칸까지 거리 */
  const walkD = (x, z) => { let d = 99; const c = tc(x), r = tr(z); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (can(c + i, r + j)) { const bx = X0 + (c + i) * TILE, bz = Z0 + (r + j) * TILE; d = Math.min(d, Math.hypot(Math.max(bx - x, 0, x - bx - TILE), Math.max(bz - z, 0, z - bz - TILE))); } return d; };
  const lawn = (x, z) => at(tc(x), tr(z)) === '^' && inMap(tc(x), tr(z)); let water = null, uT = null;

  /* ---------- 잔디밭 ---------- */
  const cells = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (at(c, r) === '^') cells.push([c, r]);
  if (cells.length) {
    const hoop = P('hoop', k => PROPS.hoop(k));
    for (const [c, r] of cells) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!can(c + dc, r + dr)) continue; const [x, z] = L.center(c, r); for (let i = 0; i < 4; i++) { const u = -1.5 + i; put(hoop, x + dc * 1.78 + (dr ? u : 0), 0, z + dr * 1.78 + (dc ? u : 0), dc ? 90 : 0); } }
    const kind = T.tree === 'autumn' ? 'treeA' : T.tree === 'pine' ? 'pine' : 'tree', tp = [0, 1, 2].map(v => P(kind + v + (T.snow ? 's' : ''), k => M[kind].f(k, v, T))), pts = [];
    // 멀리서만 보이는 나무: 같은 모양, 잎 덩어리와 줄기만 거칠게 (삼각형 1/4)
    const tl = [0, 1, 2].map(v => P(kind + v + (T.snow ? 's' : '') + 'lo', k => { const { lump, tube, lathe } = k; k.lump = (a, o) => lump.call(k, a, { ...o, det: 1 }); k.tube = (a, b, o) => b < .04 ? k : tube.call(k, a, b, { ...o, seg: 5, tseg: 3 }); k.lathe = (a, o) => lathe.call(k, a, { ...o, seg: 9 }); M[kind].f(k, v, T); }));
    const spread = (x, z, d) => pts.every(p => Math.hypot(p[0] - x, p[1] - z) > d);
    for (let i = 0; i < 900 && pts.length < (hi ? 30 : 18); i++) { const [c, r] = q.pick(cells), [cx, cz] = L.center(c, r), x = cx + q.range(-1.9, 1.9), z = cz + q.range(-1.9, 1.9); const w = walkD(x, z); if (w < 1.9 || !spread(x, z, 5.4) || sight(x, z) || near(x, z, 5) || (L.gift.z < z && z - L.gift.z < 10 && Math.abs(x - L.gift.x) < 4)) continue; if ([[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([a, b]) => L.inBuilding(x + a, z + b))) continue; pts.push([x, z]); BT.add((w > 7 ? tl : tp)[pts.length % 3], mat(x, .02, z, q.range(0, 360), q.range(.85, 1.25)), { tint: [q.range(.92, 1.06), 1, q.range(.9, 1.04)] }); }
    // 지도 밖으로 이어지는 공원: 멀수록 드문드문
    for (let i = 0, n = 0; i < 700 && n < (hi ? 46 : 26); i++) { const e = q.int(3), x = e ? X1 + q() * q() * 90 + 1 : q.range(X0, X1), z = e ? q.range(Z0 - 60, Z1) : Z0 - 1 - q() * 60, c = Math.min(C - 1, Math.max(0, tc(x))), r = Math.min(R - 1, Math.max(0, tr(z))), X = L.flip ? -x : x; const cc2 = L.flip ? C - 1 - c : c; if (inMap(tc(X), tr(z)) || at(cc2, r) !== '^' || !spread(X, z, 6.5)) continue; pts.push([X, z]); n++; BF.add(tl[i % 3], mat(X, .02, z, q.range(0, 360), q.range(1, 1.5)), { tint: [q.range(.9, 1.05), 1, q.range(.9, 1.04)] }); }
    const lp = (fn, n, d, pr) => { let k = 0; for (let i = 0; i < 300 && k < n; i++) { const [c, r] = q.pick(cells), [cx, cz] = L.center(c, r), x = cx + q.range(-1.6, 1.6), z = cz + q.range(-1.6, 1.6), w = walkD(x, z); if (w < pr[0] || w > pr[1] || !spread(x, z, d)) continue; if ([[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([a, b]) => !lawn(x + a, z + b))) continue; pts.push([x, z]); fn(x, z, k++); } };
    lp((x, z, i) => put(P('rock' + i % 2, k => PROPS.rock(k, i)), x, 0, z, q.range(0, 360), q.range(.8, 1.3), { ao: .3 }), 4, 3.4, [1.7, 9]);
    if (T.snow) lp((x, z, i) => put(P('snowman', k => M.snowman.f(k, i, T)), x, 0, z, Math.atan2(S.x - x, S.z - z) / D2R, 1.1), 2, 3, [1.4, 5]);
    else if (day) lp((x, z, i) => put(P('picnic' + i % 3, k => PROPS.picnic(k, i)), x, .01, z, q.range(-30, 30)), 3, 2.8, [1.5, 7]);
    lp((x, z) => { for (let i = -1; i < 2; i++) put(P('hedge', k => PROPS.hedge(k)), x + i * 1.6, 0, z, q.range(-8, 8), q.range(.9, 1.1), { tint: T.tree === 'autumn' ? [1.5, .85, .5] : undefined }); }, 3, 4, [1.9, 12]);
    // 풀 다발과 꽃: 길가일수록 촘촘
    for (let i = 0, n = 0; i < 2400 && n < (hi ? 420 : 200); i++) { const [c, r] = q.pick(cells), [cx, cz] = L.center(c, r), x = cx + q.range(-1.9, 1.9), z = cz + q.range(-1.9, 1.9), w = walkD(x, z); if (w < .3 || q() < w * .16) continue; n++; (q() < .3 ? blooms : tufts).push([x, z]); }
  }

  /* ---------- 강 ---------- */
  const wc = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (at(c, r) === '~') wc.push([c, r]);
  if (wc.length) {
    const east = at(C - 1, R >> 1) === '~', qx = east ? X0 + Math.min(...wc.map(w => w[0])) * TILE : X0 + (Math.max(...wc.map(w => w[0])) + 1) * TILE, sg = east ? 1 : -1;
    // 물: 두 겹 물결 법선 + 축대 밑 거품 + 햇살 반짝임 (밤에는 불빛이 길게 비침)
    const col = { broadway: ['#1c2458', '#3a3f8a'], chinatown: ['#5a4f7e', '#a8688a'], snow: ['#5f86b4', '#9db9da'], soho: ['#3f7f96', '#c99a86'], autumn: ['#3a7a8e', '#86a8ac'] }[T.id] || ['#2f86ac', '#7cc4dc'];
    const u = { uT: { value: 0 }, uNoise: { value: noise }, uDeep: { value: new THREE.Color(col[0]) }, uLite: { value: new THREE.Color(col[1]) }, uQ: { value: new THREE.Vector2(qx, sg) }, uN: { value: T.night } }; uT = u.uT;
    const wm = new THREE.MeshStandardMaterial({ roughness: .16, metalness: 0, color: '#ffffff' }); wm.name = 'street-water';
    wm.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; uniform sampler2D uNoise; uniform float uT, uN; uniform vec3 uDeep, uLite; uniform vec2 uQ;
float wv(vec2 p){ return texture2D(uNoise, p * vec2(.021, .034) + vec2(uT * .006, uT * .010)).r * .6 + texture2D(uNoise, p.yx * vec2(.052, .083) + vec2(-uT * .013, uT * .008)).g * .4; }`)
        .replace('#include <color_fragment>', `
float dC = length(vW - cameraPosition), h0 = wv(vW.xz), fl = 1. / (1. + dC * .02), e = .35;
vec2 gr = vec2(h0 - wv(vW.xz + vec2(e, 0.)), h0 - wv(vW.xz + vec2(0., e))) * 5. * fl;
float sh = (vW.x - uQ.x) * uQ.y, crest = smoothstep(.52, .68, h0);
diffuseColor.rgb = mix(uDeep, uLite, clamp(crest * .55 + dC * .0035, 0., .8));
float lap = sin(sh * 3.2 - uT * 1.1 + h0 * 14.) * .5 + .5, foam = smoothstep(1.5, 0., sh + (h0 - .5) * 3. ) * smoothstep(.45, .8, lap) + smoothstep(.72, .76, h0) * .25 * fl;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .97, 1.) * (1. - uN * .55), clamp(foam, 0., 1.) * .75);`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gr.x, 1., gr.y, 0.)).xyz);')
        .replace('#include <emissivemap_fragment>', `
float gl = texture2D(uNoise, vW.xz * vec2(.33, .47) + vec2(uT * .031, -uT * .023)).a * texture2D(uNoise, vW.zx * vec2(.41, .29) - uT * .027).a;
totalEmissiveRadiance += vec3(1., .97, .86) * smoothstep(.42, .5, gl) * (1. - uN) * .55 * smoothstep(90., 10., dC);
if (uN > .3) { float st = texture2D(uNoise, vec2(vW.z * .045, vW.x * .004 + uT * .004)).b, hh = fract(floor(vW.z / 7.) * .37); vec3 nc = hh < .33 ? vec3(1., .62, .25) : hh < .66 ? vec3(1., .35, .6) : vec3(.3, .7, 1.); totalEmissiveRadiance += nc * smoothstep(.6, .95, st) * smoothstep(.45, .62, h0) * uN * .7 * smoothstep(0., 30., sh); }`);
    }; wm.customProgramCacheKey = () => 'street-water';
    const g = new THREE.PlaneGeometry(420, 840, 1, 1); g.rotateX(-Math.PI / 2); water = new THREE.Mesh(g, wm); water.position.set(qx + sg * 210, WATER_Y, 0); water.name = 'street-water'; water.receiveShadow = true; group.add(water);
    // 돌 축대
    { const k = new K(), len = 460, cs = ['#a89e96', '#b8ada2', '#988f8a']; for (let i = 0; i < 230; i++) { const z = -len / 2 + i * 2 + 1; if (Math.abs(z) > 110 && i % 4) continue; const l = Math.abs(z) > 110 ? 8 : 2; for (let j = 0; j < 2; j++) k.bx(.5, .8, l - .04, { c: cs[(i * 7 + j * 3) % 3], p: [-sg * .2, -.45 - j * .82, z + (l > 2 ? 3 : 0) + (j ? .5 : 0)], b: .05 }); k.bx(.62, .16, l, { c: '#c9beb2', p: [-sg * .24, -.05, z + (l > 2 ? 3 : 0)], b: .03 }); } B.add(k.fold(), mat(qx, 0, 0)); }
    // 난간: 걷는 곳과 물이 만나는 선
    const rl = P('rail', k => PROPS.rail(k, 0)), rp = P('railp', k => PROPS.rail(k, 1));
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (can(c, r)) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (at(c + dc, r + dr) !== '~') continue; const [x, z] = L.center(c, r); for (let i = 0; i < 2; i++) { const v = -2 + i * 2; put(rl, x + dc * 1.82 + (dr ? v : 0), 0, z + dr * 1.82 + (dc ? v + 2 : 0), dc ? 90 : 0); } put(rp, x + dc * 1.82 + (dr ? 2 : 0), 0, z + dr * 1.82 + (dc ? -2 : 0)); }
    // 부두 기둥 + 옆판
    const pl = P('pile', k => PROPS.pile(k)), sk = P('skirt', k => { k.bx(4, .34, .16, { c: '#8a6448', p: [0, -.2, 0], b: .02 }); k.bx(4, .16, .12, { c: '#6b4c38', p: [0, -.5, -.05], b: .02 }); });
    const deck = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (at(c, r) === '_') { const [x, z] = L.center(c, r); deck.push([x, z, c, r]); if ((x - qx) * sg < 0) continue; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(c + dc, r + dr) === '~') { put(sk, x + dc * 2.02, 0, z + dr * 2.02, dc > 0 ? 90 : dc < 0 ? -90 : dr > 0 ? 0 : 180); for (const v of [-1, 1]) put(pl, x + dc * 1.98 + (dr ? v : 0), 0, z + dr * 1.98 + (dc ? v : 0)); } }
    // 벤치·망원경·가로등·구명환: 물을 바라봄
    const lamp = P('lamp' + (T.night > .15 ? 1 : 0) + (T.snow ? 's' : ''), k => M.lamp.f(k, 0, T)), bench = P('bench', k => M.bench.f(k, 0, T)), side = []; for (const [x, z, c, r] of deck) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(c + dc, r + dr) === '~') side.push([x, z, dc, dr]);
    const used = [], order = ['lamp', 'bench', 'viewer', 'bollard', 'bench', 'ring', 'lamp', 'bollard']; let oi = 0; side.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    for (const [x, z, dc, dr] of side) { const kd = order[oi % order.length], ox = x + dc * (kd === 'bench' ? 1.05 : 1.3), oz = z + dr * (kd === 'bench' ? 1.05 : 1.3), ry = dc ? dc * 90 : dr > 0 ? 0 : 180; if (near(ox, oz, 2.6) || used.some(([a, b]) => Math.hypot(a - ox, b - oz) < 3.7)) continue; used.push([ox, oz]); oi++;
      if (kd === 'lamp') { put(lamp, ox, 0, oz, ry + 180); obstacles.push({ x: ox, z: oz, r: .25 }); lights.push({ x: ox - dc * 1.25, z: oz - dr * 1.25, r: 4.5, c: '#ffd9a0', i: .7 * T.night }); }
      else if (kd === 'bench') { put(bench, ox, 0, oz, ry); obstacles.push({ x: ox, z: oz, w: dc ? .7 : 1.8, d: dc ? 1.8 : .7 }); }
      else { put(P(kd, k => PROPS[kd](k)), ox, 0, oz, kd === 'ring' ? ry + 180 : ry); obstacles.push({ x: ox, z: oz, r: .3 }); } }
    // 배: 멀리 떠 있음
    const boat = (key, fn, dx, z, ry, v = 0, s = 1) => { const m = protoMesh(P('b-' + key, fn)); m.material = umat('solid'); m.castShadow = false; m.name = 'boat-' + key; m.scale.setScalar(s); m.position.set(qx + sg * dx, WATER_Y - .15, z); m.rotation.order = 'YXZ'; m.rotation.y = ry; group.add(m); movers.push({ m, ry, v, ph: q() * 6, z0: z, big: key[0] === 'f' }); };
    boat('sailA', k => BOATS.sail(k, '#fff6ea', '#ffffff', '#ff8a6a'), 26, Z0 + 22, 1.9, .35); boat('sailB', k => BOATS.sail(k, '#3d86e0', '#ffe27a', '#fff6ea'), 44, Z0 + 52, 1.2, -.3, 1.15); if (hi) boat('sailC', k => BOATS.sail(k, '#e8453c', '#ffffff', '#8fd0ee'), 66, Z0 - 6, 1.7, .25, 1.2);
    boat('tug', k => BOATS.tug(k), 34, Z0 - 22, 1.4, .5); boat('ferry' + (day ? 0 : 1), k => BOATS.ferry(k, !day), 84, Z0 + 24, 1.57, 1.1); boat('buoy', k => BOATS.buoy(k), 13, Z0 + 36, 0); 
  }
  for (const [bk, gp, cast] of [[B, group, true], [BT, trees, true]]) for (const m of bk.build(gp)) { m.castShadow = cast; m.matrixAutoUpdate = false; m.name = gp.name; bandShadow(m); bandM.push(m); }
  for (const m of BF.build(trees)) { m.name = 'street-trees-far'; m.castShadow = false; m.matrixAutoUpdate = false; m.material = umat('solid'); m.geometry.setDrawRange(0, m.userData.nb[2]); } // 지도 밖 나무는 늘 멀리 있음
  ctx.scene.add(group, trees); // 가까울 때 투명해지는 공용 재질을 쓰므로 street 그룹 밖에 둠
  const fade = umat('fade'), solid = umat('solid'); let tick = 0;
  const bands = (x, z) => { for (const m of bandM) { const s = m.geometry.boundingSphere, d = Math.max(0, Math.hypot(s.center.x - x, s.center.z - z) - s.radius); setBand(m, d); m.material = d < 5 ? fade : solid; } }; bands(S.x, S.z + 5.6); for (const m of bandM) m.material = fade;
  return {
    obstacles, water: !!water,
    update(dt, t, info) {
      if (uT) uT.value = t; if (tick++ % 12 === 0 && info && info.cam) bands(info.cam.position.x, info.cam.position.z);
      for (const o of movers) { const m = o.m; m.position.y = WATER_Y - (o.big ? .5 : .12) + Math.sin(t * .9 + o.ph) * (o.big ? .05 : .09); m.rotation.x = Math.sin(t * .8 + o.ph) * (o.big ? .008 : .05); m.rotation.z = Math.sin(t * .63 + o.ph * 2) * (o.big ? .005 : .03); if (o.v) { const a = o.ry, f = Math.sin(t * .02 * o.v + o.ph) * 9; m.position.z = o.z0 - Math.sin(a) * f; } }
    },
    dispose() { for (const g of [group, trees]) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && !o.material.userData.shared) o.material.dispose(); }); if (g.parent) g.parent.remove(g); } },
  };
}
