/* =========================================================
   momo: 주인공 모모 (통통한 주황 아기 고양이, 하늘색 목도리 + 빨간 탐험 배낭)
   - 몸·머리는 SDF(부드러운 덩어리)로 조각한 뒤 뼈대에 붙인 스킨 메시 하나 → 관절에 틈이 없음
   - 줄무늬·배·입·발바닥 젤리는 셰이더가 "기본 자세 좌표"에 그림 → 몸에 딱 붙고 언제나 선명
   - 앞 = +Z, 바닥 = y 0, 키 약 1.25m (귀 끝)
   사용: const m = createMomo(); scene.add(m.group); m.setSpeed(5); m.update(dt, t);
   ========================================================= */
import { THREE, Build, rng } from './kit.js';

const V3 = THREE.Vector3, D2R = Math.PI / 180, PI = Math.PI, TAU = PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* =========================================================
   1. 뼈대 (기본 자세의 관절 위치)
   ========================================================= */
const HIPS = [0, .40, -.15], CHEST = [0, .42, .10], NECK = [0, .605, .245], HEAD = [0, .66, .26];
const HC = [0, .835, .335], HR = [.322, .285, .28];          // 머리 중심·반지름
const EARB = [.182, 1.03, .315], EART = [.254, 1.205, .305];  // 귀 뿌리·끝
const LEGS = [[.132, .235, 0], [-.132, .235, 0], [.165, -.225, 1], [-.165, -.225, 1]]; // [x, z, 뒷다리?] 앞왼·앞오·뒤왼·뒤오
const HIPY = .40, KNEEY = .235, ANKY = .072;
const TN = 8, TL = .098, TE = [4, 26, 56, 82, 100, 96, 70, 36].map(d => d * D2R); // 꼬리 마디 수·길이·각도
const TP = [[0, .445, -.375]]; for (let i = 0; i < TN; i++) { const p = TP[i]; TP.push([0, p[1] + Math.sin(TE[i]) * TL, p[2] - Math.cos(TE[i]) * TL]); }
const SN = 5, SL = .072, KNOT = [.185, .645, .15];            // 목도리 자락 마디

const BONES = ['root', 'hips', 'chest', 'neck', 'head', 'earL', 'earR'];
for (let i = 0; i < 4; i++) BONES.push('up' + i, 'lo' + i, 'pw' + i);
for (let i = 0; i < TN; i++) BONES.push('t' + i);
for (let i = 0; i < SN; i++) BONES.push('sa' + i);
for (let i = 0; i < SN; i++) BONES.push('sb' + i);
const BI = {}; BONES.forEach((n, i) => { BI[n] = i; });
const REST = { root: [0, 0, 0], hips: HIPS, chest: CHEST, neck: NECK, head: HEAD, earL: EARB, earR: [-EARB[0], EARB[1], EARB[2]] };
LEGS.forEach((l, i) => { REST['up' + i] = [l[0], HIPY, l[1]]; REST['lo' + i] = [l[0], KNEEY, l[1]]; REST['pw' + i] = [l[0], ANKY, l[1]]; });
for (let i = 0; i < TN; i++) REST['t' + i] = TP[i];
for (let i = 0; i < SN; i++) { REST['sa' + i] = [KNOT[0], KNOT[1], KNOT[2] - SL * i]; REST['sb' + i] = [KNOT[0], KNOT[1], KNOT[2] - SL * i]; }
const PARENT = { hips: 'root', chest: 'hips', neck: 'chest', head: 'chest', earL: 'head', earR: 'head' }; // 나머지는 전부 root

/* =========================================================
   2. 조각: SDF → 매끈한 메시
   ========================================================= */
const E = (c, r, k, b) => ({ t: 0, c, r, k, b });
const C = (a, e, ra, rb, k, b, fl) => ({ t: 1, a, d: [e[0] - a[0], e[1] - a[1], e[2] - a[2]], ra, rb, k, b, fl });
function pd(p, x, y, z) {
  if (p.t === 0) {
    const a = x - p.c[0], b = y - p.c[1], c = z - p.c[2], [r, s, t] = p.r;
    const k0 = Math.sqrt(a * a / (r * r) + b * b / (s * s) + c * c / (t * t)), k1 = Math.sqrt(a * a / (r * r * r * r) + b * b / (s * s * s * s) + c * c / (t * t * t * t));
    return k1 < 1e-6 ? -Math.min(r, s, t) : k0 * (k0 - 1) / k1;
  }
  const d = p.d; let a = x - p.a[0], b = y - p.a[1], c = z - p.a[2];
  const h = clamp((a * d[0] + b * d[1] + c * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]), 0, 1);
  a -= d[0] * h; b -= d[1] * h; c -= d[2] * h; let q = a * a + b * b + c * c;
  if (p.fl) { const f = p.fl, n = a * f[0] + b * f[1] + c * f[2]; q += n * n * (f[3] * f[3] - 1); return (Math.sqrt(q) - lerp(p.ra, p.rb, h)) / 1.35; }
  return Math.sqrt(q) - lerp(p.ra, p.rb, h);
}
function sdf(L, x, y, z) {
  let d = 1e3; const fl = L.floor ? -.006 - y : -1e3;
  for (let i = 0; i < L.length; i++) {
    const p = L[i], e = pd(p, x, y, z), k = p.k;
    if (p.sub) { const h = Math.max(k - Math.abs(d + e), 0) / k; d = Math.max(d, -e) + h * h * k * .25; } else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; }
  }
  if (fl > -.03) { const h = Math.max(.03 - Math.abs(d - fl), 0) / .03; d = Math.max(d, fl) + h * h * .03 * .25; } // 발바닥은 납작하게
  return d;
}
const mir = (f) => [f(1), f(-1)];
const BODY = [
  E([0, .40, -.17], [.268, .25, .262], .1, 'hips'),
  E([0, .375, .0], [.25, .225, .27], .12, 'mid'),
  E([0, .425, .165], [.222, .24, .2], .12, 'chest'),
  C([0, .5, .2], [0, .68, .27], .17, .15, .08, 'chest'),
  ...mir(s => E([.165 * s, .335, -.215], [.135, .175, .165], .07, 'hips')),
  ...mir(s => E([.12 * s, .34, .215], [.108, .15, .115], .07, 'chest')),
  E([0, .40, .335], [.1, .13, .05], .11, 'chest'),
  ...LEGS.flatMap(([x, z, h], i) => [
    C([x, HIPY - .04, z], [x, KNEEY, z], h ? .1 : .088, h ? .092 : .08, .05, 'up' + i),
    C([x, KNEEY, z], [x, ANKY + .01, z], h ? .09 : .08, h ? .082 : .079, .05, 'lo' + i),
    E([x * 1.02, .06, z + .034], [.096, .068, h ? .122 : .116], .035, 'pw' + i),
  ]),
  ...TE.map((_, i) => C(TP[i], TP[i + 1], [.078, .068, .066, .068, .072, .076, .076, .062][i], [.068, .066, .068, .072, .076, .075, .062, .03][i], i ? .02 : .09, 't' + i)),
];
BODY.floor = true;
const earN = (s) => [.37 * s, -.1, .92];
const HEADP = [
  E(HC, HR, .05, 'head'),
  ...mir(s => E([.168 * s, .762, .37], [.15, .124, .165], .09, 'head')),          // 볼살
  ...mir(s => E([.05 * s, .742, .568], [.078, .058, .066], .06, 'head')),            // 주둥이
  E([0, .705, .53], [.08, .045, .075], .05, 'head'),
  ...mir(s => C([.25 * s, .80, .335], [.350 * s, .782, .31], .07, .013, .05, 'head')), // 볼 털
  ...mir(s => C([.22 * s, .735, .345], [.312 * s, .702, .32], .06, .013, .05, 'head')),
  C([0, 1.075, .40], [.014, 1.172, .435], .042, .012, .05, 'head'),                     // 정수리 털
  C([.035, 1.08, .385], [.078, 1.142, .405], .036, .012, .04, 'head'),
  C([-.035, 1.08, .385], [-.062, 1.146, .415], .036, .012, .04, 'head'),
  ...mir(s => C([EARB[0] * s, EARB[1], EARB[2]], [EART[0] * s, EART[1], EART[2]], .112, .032, .05, s > 0 ? 'earL' : 'earR', [...earN(s), 1.5])),
  ...mir(s => Object.assign(C([(EARB[0] + .034) * s, EARB[1] + .045, EARB[2] + .086], [(EART[0] + .006) * s, EART[1] - .05, EART[2] + .050], .068, .016, .05, 'x', [...earN(s), 1.35]), { sub: true })),
];

/** (x,y,z) 둘레 R 안에서 의미 있는 조각만 추림 */
function near(L, x, y, z, R) { let m = 1e3; for (const p of L) if (!p.sub) m = Math.min(m, pd(p, x, y, z)); const o = L.filter(p => p.sub || pd(p, x, y, z) < m + R); o.floor = L.floor; return o; }
function surfaceNets(L, lo, hi, h) {
  const n = lo.map((a, i) => Math.ceil((hi[i] - a) / h)), X = n[0] + 1, Y = n[1] + 1, Z = n[2] + 1, W = new Float32Array(X * Y * Z).fill(1), id = (i, j, k) => i + X * (j + Y * k), B = 4;
  for (let k = 0; k < Z; k += B) for (let j = 0; j < Y; j += B) for (let i = 0; i < X; i += B) {
    const c = (B - 1) / 2, d = sdf(L, lo[0] + (i + c) * h, lo[1] + (j + c) * h, lo[2] + (k + c) * h);
    if (Math.abs(d) > h * B * 1.5) { if (d < 0) for (let c2 = k; c2 < Math.min(Z, k + B); c2++) for (let b = j; b < Math.min(Y, j + B); b++) for (let a = i; a < Math.min(X, i + B); a++) W[id(a, b, c2)] = -1; continue; }
    const Q = near(L, lo[0] + (i + c) * h, lo[1] + (j + c) * h, lo[2] + (k + c) * h, h * B * 2 + .14);
    for (let c2 = k; c2 < Math.min(Z, k + B); c2++) for (let b = j; b < Math.min(Y, j + B); b++) for (let a = i; a < Math.min(X, i + B); a++) W[id(a, b, c2)] = sdf(Q, lo[0] + a * h, lo[1] + b * h, lo[2] + c2 * h);
  }
  const map = new Int32Array(X * Y * Z).fill(-1), pos = [], idx = [];
  const EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { v[q] = W[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, c = 0;
    for (const [a, b] of EDG) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); sx += lerp(a & 1, b & 1, t); sy += lerp(a >> 1 & 1, b >> 1 & 1, t); sz += lerp(a >> 2, b >> 2, t); c++; }
    map[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + sx / c) * h, lo[1] + (j + sy / c) * h, lo[2] + (k + sz / c) * h);
  }
  const quad = (a, b, c, d, f) => f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c);
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
    const s = W[id(i, j, k)] < 0;
    if (s !== W[id(i + 1, j, k)] < 0) quad(map[id(i, j - 1, k - 1)], map[id(i, j, k - 1)], map[id(i, j, k)], map[id(i, j - 1, k)], s);
    if (s !== W[id(i, j + 1, k)] < 0) quad(map[id(i - 1, j, k - 1)], map[id(i - 1, j, k)], map[id(i, j, k)], map[id(i, j, k - 1)], s);
    if (s !== W[id(i, j, k + 1)] < 0) quad(map[id(i - 1, j - 1, k)], map[id(i, j - 1, k)], map[id(i, j, k)], map[id(i - 1, j, k)], s);
  }
  return { pos, idx };
}
const _g = [0, 0, 0];
function grad(L, x, y, z, e = .004) {
  const a = sdf(L, x + e, y - e, z - e), b = sdf(L, x - e, y - e, z + e), c = sdf(L, x - e, y + e, z - e), d = sdf(L, x + e, y + e, z + e);
  const gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d, l = Math.hypot(gx, gy, gz) || 1;
  _g[0] = gx / l; _g[1] = gy / l; _g[2] = gz / l; return _g;
}
/** 점 (x,y,z) 에서 d 방향으로 밖→안으로 나아가 표면을 찾음 */
function hit(L, o, d) { const p = o.slice(); for (let i = 0; i < 60; i++) { const s = sdf(L, ...p); if (s < .0004) break; for (let k = 0; k < 3; k++) p[k] += d[k] * s * .85; } return p; }

/** 뼈 가중치 4개 */
function weigh(L, x, y, z, out) {
  const D = new Map(); let dm = 1e3, tail = 1e3, tb = null;
  for (const p of L) {
    if (p.b === 'x') continue; const d = pd(p, x, y, z);
    if (p.b[0] === 't') { if (d < tail) { tail = d; tb = p; } continue; }
    if (p.b === 'mid') { const t = clamp((z + .1) / .2, 0, 1); for (const [n, w] of [['hips', 1 - t], ['chest', t]]) if (w > .01) D.set(n, Math.min(D.has(n) ? D.get(n) : 1e3, d - .03 * Math.log(w) * 1)); } else D.set(p.b, Math.min(D.has(p.b) ? D.get(p.b) : 1e3, d));
  }
  D.forEach(d => { dm = Math.min(dm, d); }); dm = Math.min(dm, tail);
  const list = [], sg = b => b === 'hips' || b === 'chest' ? .035 : .022;
  D.forEach((d, b) => { const w = Math.exp(-(d - dm) / sg(b)); if (w > .01) list.push([BI[b], w]); });
  let tu = 0, tw = 0;
  if (tb) {
    tw = Math.exp(-(tail - dm) / .02);
    const i = +tb.b.slice(1), h = clamp(((x - tb.a[0]) * tb.d[0] + (y - tb.a[1]) * tb.d[1] + (z - tb.a[2]) * tb.d[2]) / (TL * TL), 0, 1); tu = i + h;
    if (tw > .01) { const f = tu - .5, a = clamp(Math.floor(f), 0, TN - 1), b = Math.min(a + 1, TN - 1), t = clamp(f - a, 0, 1); list.push([BI['t' + a], tw * (1 - t)], [BI['t' + b], tw * t]); }
  }
  list.sort((a, b) => b[1] - a[1]); list.length = Math.min(4, list.length); const s = list.reduce((a, b) => a + b[1], 0);
  for (let i = 0; i < 4; i++) { out.i[i] = list[i] ? list[i][0] : 0; out.w[i] = list[i] ? list[i][1] / s : 0; }
  let all = 0; D.forEach((d, b) => { all += Math.exp(-(d - dm) / sg(b)); });
  out.u = tu / TN; out.tw = tw / (tw + all);
}

function sculpt() {
  const parts = [surfaceNets(BODY, [-.36, -.03, -.92], [.36, 1.12, .50], .0205), surfaceNets(HEADP, [-.44, .5, .0], [.44, 1.31, .70], .0195)];
  const n = (parts[0].pos.length + parts[1].pos.length) / 3, P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 4), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), I = [];
  const o = { i: [0, 0, 0, 0], w: [0, 0, 0, 0], u: 0, tw: 0 }; let q = 0;
  parts.forEach((m, pi) => {
    const LA = pi ? HEADP : BODY, OA = pi ? BODY : HEADP, base = q, cache = new Map();
    for (let i = 0; i < m.pos.length; i += 3, q++) {
      let x = m.pos[i], y = m.pos[i + 1], z = m.pos[i + 2]; const key = Math.floor(x * 12 + 20) + 64 * (Math.floor(y * 12 + 20) + 64 * Math.floor(z * 12 + 20));
      let ce = cache.get(key); if (!ce) { const a = (Math.floor(x * 12) + .5) / 12, b = (Math.floor(y * 12) + .5) / 12, c = (Math.floor(z * 12) + .5) / 12; cache.set(key, ce = [near(LA, a, b, c, .30), near(OA, a, b, c, .30)]); } const L = ce[0], O = ce[1];
      for (let r = 0; r < 2; r++) { const g = grad(L, x, y, z), d = clamp(sdf(L, x, y, z), -.01, .01); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
      const g = grad(L, x, y, z, .006), nx = g[0], ny = g[1], nz = g[2];
      P.set([x, y, z], q * 3); N.set([nx, ny, nz], q * 3);
      let ao = 1; for (const [h, k] of [[.045, 5], [.13, 2.4]]) { const X = x + nx * h, Y = y + ny * h, Z = z + nz * h; ao -= k * Math.max(0, h - Math.min(sdf(L, X, Y, Z), sdf(O, X, Y, Z), Y + .05)); }
      weigh(L, x, y, z, o);
      A.set([clamp(ao, .15, 1), o.u, pi ? 0 : o.tw, pi], q * 4); SI.set(o.i, q * 4); SW.set(o.w, q * 4);
    }
    for (const i of m.idx) I.push(i + base);
  });
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('aM', new THREE.BufferAttribute(A, 4));
  G.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); G.setIndex(I);
  return G;
}

/* =========================================================
   3. 재질
   ========================================================= */
const lin = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(5)},${c.g.toFixed(5)},${c.b.toFixed(5)})`; };
const f = (x) => { const s = (+x).toFixed(5); return s; };
const FUR = '#fc8d2f', FURHI = '#ff9c3e', FURLO = '#ee7b2b', STR = '#cd500c', CREAM = '#fff3df', LINE = '#6b3a22';
const earAx = (() => { const d = [EART[0] - EARB[0], EART[1] - EARB[1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l, l]; })();

const RIM = `{ float rm = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.6); outgoingLight += (reflectedLight.indirectDiffuse * 1.5 + reflectedLight.directDiffuse * .35) * rm; }`;
function furMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: .82, metalness: 0 }); m.name = 'momo-fur'; m.shadowSide = THREE.DoubleSide;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec4 aM; varying vec4 vM; varying vec3 vR; varying vec3 vRN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = aM; vR = position; vRN = normal;');
    s.fragmentShader = `varying vec4 vM; varying vec3 vR; varying vec3 vRN; uniform float uMouth, uSmile, uBlush;
float mH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float mN(vec3 x){ vec3 i = floor(x), q = fract(x); q = q * q * (3. - 2. * q); return mix(mix(mix(mH(i), mH(i + vec3(1,0,0)), q.x), mix(mH(i + vec3(0,1,0)), mH(i + vec3(1,1,0)), q.x), q.y), mix(mix(mH(i + vec3(0,0,1)), mH(i + vec3(1,0,1)), q.x), mix(mH(i + vec3(0,1,1)), mH(i + vec3(1,1,1)), q.x), q.y), q.z); }
float le(float u, float v, float u0, float v0, float hu, float L){ float q = (v - v0) / L; return abs(u - u0) - hu * (1. - q * q); }
float el(vec3 p, vec3 c, vec3 r){ return (length((p - c) / r) - 1.) * min(r.x, min(r.y, r.z)); }
float cov(float d, float w){ float e = max(fwidth(d), w); return 1. - smoothstep(-e, e, d); }
vec3 furCol(inout float ro){
  vec3 p = vR; float ax = abs(p.x), nz = mN(p * vec3(70., 70., 70.)) - .5, n2 = mN(p * 22.) - .5; vec3 nn = normalize(vRN);
  float wob = nz * .007 + n2 * .008, d = 1.;
  vec3 c = mix(${lin(FURLO)}, ${lin(FUR)}, smoothstep(-.7, .15, nn.y)); c = mix(c, ${lin(FURHI)}, smoothstep(.35, 1., nn.y) * .8);
  if (vM.w > .5) {
    vec3 h = p - vec3(0., ${f(HC[1])}, ${f(HC[2])}); float ps = atan(h.z, h.y), az = atan(ax, h.z);
    /* 이마 M 무늬 → 정수리 → 뒤통수 */
    d = le(p.x, ps, 0., .30, .027, .74);
    d = min(d, le(ax, ps, .088 + .035 * (.9 - ps), .42, .025, .56));
    d = min(d, (le(ps - ax * ax * 3.2, p.x, -.92, 0., .115, .235)) * .27);
    d = min(d, (le(ps - ax * ax * 3.2, p.x, -1.42, 0., .115, .225)) * .27);
    d = min(d, (le(ps - ax * ax * 3.2, p.x, -1.9, 0., .1, .17)) * .27);
    d = min(d, le(h.y - .10 * (az - 1.3), az, .012, 1.50, .017, .40));
    d = min(d, le(h.y - .05 * (az - 1.3), az, -.062, 1.42, .017, .40));
    /* 귀 */
    vec2 e = vec2(ax, p.y) - vec2(${f(EARB[0])}, ${f(EARB[1])}); float al = dot(e, vec2(${f(earAx[0])}, ${f(earAx[1])})) / ${f(earAx[2])}, ac = dot(e, vec2(${f(earAx[1])}, ${f(-earAx[0])}));
    c = mix(c, ${lin(STR)}, cov(d + wob, .0035) * .92 * (1. - smoothstep(-.16, .02, al) * smoothstep(.09, .12, ax)));
    c = mix(c, ${lin('#c9591a')}, smoothstep(.62, 1.05, al + nz * .12) * .75);
    float inn = cov(max(abs(ac) - .082 * (1.02 - al), .02 - al * .2) + wob * .5, .006) * smoothstep(.25, .55, nn.z) * step(.05, al);
    c = mix(c, mix(${lin('#ff9fa6')}, ${lin('#ffc4bd')}, smoothstep(.1, .9, al)), inn);
    float tuft = cov(le(ac + .035, al, 0., .02, .022, .55 + nz * .2), .006); c = mix(c, ${lin(CREAM)}, tuft * smoothstep(.2, .5, nn.z) * step(.06, al) * .9);
    /* 주둥이·턱 크림색 */
    float mz = min(el(p, vec3(0., .725, .56), vec3(.165, .088, .20)), el(p, vec3(0., .64, .42), vec3(.23, .075, .2)));
    c = mix(c, ${lin(CREAM)}, cov(mz + wob, .008) * smoothstep(-.15, .2, nn.z + .3));
    /* 눈썹 점 */
    /* 볼터치 */
    float bl = length((p - vec3(sign(p.x) * .222, .752, .52)) / vec3(.066, .044, .12)); c = mix(c, ${lin('#ff5f6e')}, (1. - smoothstep(.2, 1.05, bl)) * .72 * uBlush);
    /* 입: ω + 벌린 입 */
    if (p.z > .5) {
      vec2 m = vec2(ax, p.y - .7365); float arc = -.022 * sqrt(max(0., 1. - pow((ax - .031) / .031, 2.))); float inw = step(ax, .062);
      float open = uMouth * .078, w = .05 + .008 * uMouth;
      vec2 q = vec2(ax / w, (m.y + .008) / max(open + .012, .001)); float hole = max(length(q) - 1., (m.y - arc) * 30.) * .03;
      float wh = cov(hole, .002) * smoothstep(.03, .12, uMouth);
      vec3 mc = mix(${lin('#8e2f3a')}, ${lin('#ff8f96')}, cov((length(vec2(ax / (w * .8), (m.y + open * 1.02) / max(open * .62, .001))) - 1.) * .03, .003)); c = mix(c, mc, wh); ro = mix(ro, .35, wh);
      float ln = abs(length(vec2(ax - .031, m.y)) - .0315); ln = max(ln - .0042, m.y - .003 ); ln = min(ln, max(ax - .0038, max(m.y - .02, -m.y - .004)));
      float ln2 = abs(hole) - .0032; ln = min(ln, mix(1., max(ln2, m.y - arc - .004), step(.05, uMouth)));
      float fr0 = max(abs(length(vec2(ax, m.y + .046)) - .036) - .0042, max(-.026 - m.y, ax - .030)); ln = mix(ln, fr0, step(.5, uSmile));
      c = mix(c, ${lin(LINE)}, cov(ln, .0016));
      vec2 fr = vec2(ax - .066, p.y - .752); float dots = min(length(fr) - .0036, min(length(fr - vec2(.018, -.012)) - .0036, length(fr - vec2(.004, -.022)) - .0036)); c = mix(c, ${lin('#d8a27c')}, cov(dots, .0015) * .8);
    }
  } else {
    /* 등 줄무늬: s = 등뼈를 따라 뒤로 간 거리 */
    float zc = -.13, yc = .40, dz = zc - p.z, ry = p.y - yc; float s = dz < 0. ? dz : .25 * atan(dz, ry); float rad = dz < 0. ? ry : length(vec2(dz, ry)); float an = atan(ax, rad);
    float k = s + an * an * .035;
    d = le(k, an, -.19, 0., .022, 1.25); d = min(d, le(k, an, -.085, 0., .025, 1.45)); d = min(d, le(k, an, .02, 0., .026, 1.2)); d = min(d, le(k, an, .125, 0., .027, 1.4)); d = min(d, le(k, an, .225, 0., .025, 1.15)); 
    d = min(d, le(k, an, -.035, 1.45, .014, .42)); d = min(d, le(k, an, .075, 1.42, .014, .42));
    float sm = cov(d + wob, .0035) * max(smoothstep(.02, .05, dz), smoothstep(.0, .03, ry));
    /* 다리 줄무늬 */
    float fz = p.z > 0. ? .235 : -.225; vec2 lo = vec2(ax - (p.z > 0. ? .132 : .165), p.z - fz); float la = atan(lo.y, lo.x);
    float leg = smoothstep(-.05, -.035, lo.x) * (1. - smoothstep(.36, .38, p.y));
    float hq = p.z > 0. ? 0. : .75, ly = p.y + .014 * abs(la); d = min(le(ly, la, .168, 0., .0135, 1.6), le(ly, la, .226, -.1 - hq * .3, .014, 1.35)); d = min(d, mix(1., le(ly, la, .285, -.7, .014, 1.0), step(p.z, 0.)));
    sm = max(sm, cov(d + wob, .0035) * leg);
    c = mix(c, ${lin(STR)}, sm * .92 * (1. - smoothstep(.2, .5, vM.z)));
    /* 가슴·배·양말 */
    float cr = min(el(p, vec3(0., .43, .40), vec3(.155, .24, .19)), el(p, vec3(0., .16, .04), vec3(.17, .115, .40)));
    c = mix(c, ${lin(CREAM)}, cov(cr + wob * 1.4, .012));
    float sock = p.y - .112 + .008 * sin(la * 5.); c = mix(c, ${lin(CREAM)}, cov(sock + wob, .006));
    /* 발가락 선 + 발바닥 젤리 */
    vec2 t = vec2(ax - (p.z > 0. ? .135 : .168), p.z - fz - .034); 
    float tl = abs(abs(t.x) - .03) - .0038 * smoothstep(.052, .09, t.y); c = mix(c, ${lin('#a8683f')}, cov(tl, .0016) * smoothstep(.055, .075, t.y) * smoothstep(.012, .03, p.y) * (1. - smoothstep(.078, .092, p.y)) * .85);
    float bn = length((t - vec2(0., -.012)) / vec2(.040, .034)) - 1.; bn = min(bn, length((t - vec2(0., .062)) / vec2(.0155, .020)) - 1.); bn = min(bn, length((vec2(abs(t.x), t.y) - vec2(.040, .044)) / vec2(.0155, .020)) - 1.);
    c = mix(c, ${lin('#ff96a0')}, cov(bn * .02, .003) * smoothstep(.3, .75, -nn.y) * step(p.y, .05));
    /* 꼬리 고리 + 크림색 끝 */
    float tu = vM.y; float rg = abs(fract(tu * 6.2 + .28) - .5) - .17; vec3 tc = mix(c, ${lin(STR)}, cov(rg + nz * .05, .035) * step(tu, .80) * .92); tc = mix(tc, ${lin(CREAM)}, smoothstep(-.012, .012, tu - .81 + nz * .03));
    c = mix(c, tc, smoothstep(.45, .6, vM.z));
  }
  c *= 1. + nz * .07 + n2 * .05;
  return c * mix(vec3(.62, .36, .28), vec3(1.), pow(vM.x, .8));
}
` + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n float mRo = roughness; diffuseColor.rgb = furCol(mRo);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mRo;')
      .replace('#include <opaque_fragment>', RIM + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'momo-fur';
  return m;
}
/** 눈: 홍채·동공·반짝임·눈꺼풀까지 전부 셰이더 */
function eyeMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: .1, metalness: 0 }); m.name = 'momo-eye';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec3 aE; attribute vec3 aHN; uniform float uLid; varying vec3 vE;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mix(normal, aHN, uLid * .9));').replace('#include <begin_vertex>', '#include <begin_vertex>\n vE = aE; transformed -= aHN * uLid * .013 * (1. - dot(aE.xy, aE.xy));');
    s.fragmentShader = `varying vec3 vE; uniform float uLid, uHappy, uSad, uWide, uT; uniform vec2 uLook; vec3 eEm; float eRo;
float ec(float d){ float e = max(fwidth(d), .012); return 1. - smoothstep(-e, e, d); }
vec3 eyeCol(){
  vec2 p = vE.xy; float sd = vE.z, r = length(p), ox = p.x * sd; eEm = vec3(0.); eRo = .09;
  vec2 q = p - uLook * vec2(.17, .13);
  vec3 c = ${lin('#33190f')};
  float ir = length(q / vec2(.875, .895));
  float g = clamp(.5 - q.y * .62, 0., 1.);
  vec3 iris = mix(${lin('#0f6b3a')}, ${lin('#3fc464')}, smoothstep(.12, .62, g)); iris = mix(iris, ${lin('#c8fb86')}, smoothstep(.58, 1., g));
  float a = atan(q.y, q.x); iris *= .93 + .10 * sin(a * 23.) * smoothstep(.45, .85, ir) ;
  float im = ec(ir - 1.); c = mix(c, iris, im); eEm += iris * im * (.16 + .30 * smoothstep(.45, 1., g));
  float pu = ec(length((q - vec2(0., .02)) / (vec2(.44, .55) * uWide)) - 1.); c = mix(c, ${lin('#140a08')}, pu); eEm *= 1. - pu;
  float cr = ec(max(length((q - vec2(0., -.08)) / vec2(.62, .60)) - 1., 1. - length((q - vec2(0., .10)) / vec2(.66, .62)))); eEm += ${lin('#e9ffb0')} * cr * .35;
  vec2 l = p - uLook * .06; float tw = 1. + .06 * sin(uT * 2.3);
  float hl = ec(length((l - vec2(-.27, .37)) / vec2(.25, .27) / tw) - 1.); hl = max(hl, ec(length((l - vec2(.31, -.36)) / vec2(.125, .13) * tw) - 1.)); hl = max(hl, ec(length((l - vec2(.10, .60)) / vec2(.075, .07)) - 1.) * .9);
  c = mix(c, vec3(1.), hl); eEm = mix(eEm, vec3(.85), hl);
  /* 눈꺼풀 */
  float cu = mix(-.30 + .42 * p.x * p.x, .30 - .72 * p.x * p.x, uHappy);
  float up = mix(mix(1.45, -.30, uLid) - p.x * p.x * mix(.5, -.42, smoothstep(.7, 1., uLid)), mix(1.45, cu, uLid), uHappy) - uSad * (.66 + .55 * ox) * (1. - uLid), lo = mix(-1.45, cu, max(uHappy * uLid, smoothstep(.55, 1., uLid)));
  float cl = max(p.y - up, lo - p.y), lid = smoothstep(-.015, .015, cl);
  float shut = smoothstep(.75, .98, uLid);
  vec3 fur = ${lin(FUR)} * .97;
  float ln = max(abs(p.y - mix(up, cu, shut)) - .085 * (1. - .55 * p.x * p.x), abs(p.x) - .84); float lash = ec(ln) * smoothstep(.04, .25, uLid + uSad);
  c = mix(c, fur, lid); eEm *= 1. - lid; eRo = mix(eRo, .82, lid);
  c = mix(c, ${lin('#4a2414')}, lash); eEm *= 1. - lash; eRo = mix(eRo, .6, lash);
  return c;
}
` + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = eyeCol();')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = eRo;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += eEm;')
      .replace('#include <opaque_fragment>', 'if (eRo > .5) ' + RIM + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'momo-eye';
  return m;
}
function knitTexture() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = '#b9c4cc'; g.fillRect(0, 0, S, S);
  const n = 4, w = S / n; g.fillStyle = '#fff';
  for (let i = 0; i < n; i++) for (let j = -1; j <= n; j++) for (const s of [-1, 1]) { g.save(); g.translate((i + .5) * w + s * w * .235, (j + .5) * w); g.rotate(s * .52); g.beginPath(); g.ellipse(0, 0, w * .21, w * .56, 0, 0, TAU); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* =========================================================
   4. 천(목도리·배낭 끈), 눈알, 배낭, 코·수염
   ========================================================= */
/** 단면을 길을 따라 밀어 만든 천 조각들을 한 메시로 */
function clothGeometry() {
  const P = [], N = [], UV = [], CO = [], SI = [], SW = [], I = [], col = new THREE.Color();
  const push = (p, uv, c, w) => { P.push(...p); UV.push(...uv); col.set(c); CO.push(col.r, col.g, col.b); for (let i = 0; i < 4; i++) { SI.push(w[i] ? w[i][0] : 0); SW.push(w[i] ? w[i][1] : 0); } };
  const grid = (nu, nv, fn, inv) => { const b = P.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) fn(i / nu, j / nv); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j, d = a + nv + 1; if (inv) I.push(a, d, a + 1, a + 1, d, d + 1); else I.push(a, a + 1, d, a + 1, d + 1, d); } };
  const BLUE = '#8fd0f4', BLUE2 = '#74bdea', WH = '#ffffff';
  // 목에 감긴 두 겹
  const ring = (y, z, rx, rz, tilt, a, b, c, ph) => grid(44, 12, (u, v) => {
    const t = u * TAU, q = v * TAU, fold = 1 + .09 * Math.sin(t * 5 + ph), dx = Math.sin(t), dz = Math.cos(t), rr = a * fold * Math.cos(q), yy = b * fold * Math.sin(q);
    let X = dx * (rx + rr), Z = dz * (rz + rr), Y = yy; const cs = Math.cos(tilt), sn = Math.sin(tilt); push([X, y + Y * cs - Z * sn, z + Y * sn + Z * cs], [u * 10, v * 2.4], c, [[BI.neck, 1]]);
  });
  ring(.607, .25, .185, .185, .36, .058, .05, BLUE, 0); ring(.655, .245, .158, .160, .30, .052, .044, BLUE2, 2);
  // 매듭
  grid(14, 10, (u, v) => { const a = u * TAU, b = (v - .5) * PI; push([KNOT[0] + .012 + Math.cos(b) * Math.sin(a) * .05, KNOT[1] + Math.sin(b) * .056, KNOT[2] + Math.cos(b) * Math.cos(a) * .062], [u * 3, v * 2], BLUE, [[BI.neck, 1]]); }, true);
  // 두 자락 (기본 자세: -Z 로 곧게 뻗음, 넓은 면이 ±X)
  const strip = (pre, len, wd, c) => {
    const w = (d) => { const g = d / SL - .5, a = clamp(Math.floor(g), 0, SN - 1), b = Math.min(a + 1, SN - 1), t = clamp(g - a, 0, 1); return [[BI[pre + a], 1 - t], [BI[pre + b], t]]; };
    const rows = 20; grid(rows, 12, (u, v) => { const d = u * len, q = v * TAU, wdt = wd * (.62 + .38 * sstep(0, .35, u)) * .5, cap = u > .999 ? .0 : 1, cx = Math.cos(q), sx = Math.sin(q); const y = Math.sign(cx) * Math.pow(Math.abs(cx), .55) * wdt, x = Math.sign(sx) * Math.pow(Math.abs(sx), .7) * .0135 * (cap ? 1 : .3);
      const band = (u > .60 && u < .68) || (u > .76 && u < .84); push([KNOT[0] + x, KNOT[1] + y, KNOT[2] - d], [y * 7, d * 7], band ? WH : c, w(d)); }, true);
    for (let i = 0; i < 6; i++) grid(3, 6, (u, v) => { const r = .0085 * (u < .4 ? .8 : 1) * (u > .99 ? .2 : 1), q = v * TAU, y0 = (i / 5 - .5) * wd * .86; push([KNOT[0] + Math.cos(q) * r, KNOT[1] + y0 + Math.sin(q) * r, KNOT[2] - len + .004 - u * .036], [.12, .1], i % 2 ? WH : BLUE2, w(len)); });
  };
  strip('sa', .345, .115, BLUE); strip('sb', .25, .105, BLUE2);
  // 배낭 끈: 몸 표면을 따라감
  const o = { i: [0, 0, 0, 0], w: [0, 0, 0, 0] }, strap = (z0, z1, wd) => grid(48, 6, (u, v) => {
    const a = u * TAU, dir = [Math.sin(a), Math.cos(a), 0], z = lerp(z0, z1, (1 - Math.cos(a)) / 2), p = hit(BODY, [dir[0] * .5, .40 + dir[1] * .5, z], [-dir[0], -dir[1], 0]), q = v * TAU, off = .005 + .009 * Math.cos(q);
    weigh(BODY, p[0], p[1], p[2], o); push([p[0] + dir[0] * off, p[1] + dir[1] * off, p[2] + Math.sin(q) * wd], [.12, .1], '#c93630', o.i.map((b, i) => [b, o.w[i]]));
  });
  strap(-.05, .05, .022);
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); G.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3));
  G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); G.setIndex(I); G.computeVertexNormals();
  return G;
}
function eyeGeometry() {
  const P = [], N = [], AE = [], HN = [], I = [], RX = .088, RY = .108, BU = .021, ni = 7, nj = 40;
  for (const s of [1, -1]) {
    const az = 23 * s * D2R, e = -1 * D2R, d = [Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)], surf = hit(HEADP, [HC[0] + d[0] * .6, HC[1] + d[1] * .6, HC[2] + d[2] * .6], [-d[0], -d[1], -d[2]]), g = grad(HEADP, ...surf, .03);
    const z = new V3(g[0], g[1] * .6, g[2]).normalize(), x = new V3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), b = P.length / 3, p = new V3(), n = new V3();
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) {
      const r = Math.pow(i / ni, .85), a = j / nj * TAU, u = r * Math.cos(a), v = r * Math.sin(a);
      p.set(...surf).addScaledVector(x, u * RX).addScaledVector(y, v * RY).addScaledVector(z, .12);
      const q = hit(HEADP, [p.x, p.y, p.z], [-z.x, -z.y, -z.z]), h = grad(HEADP, ...q, .012); n.set(h[0], h[1], h[2]); HN.push(n.x, n.y, n.z);
      p.set(...q).addScaledVector(z, .0015 + BU * (1 - r * r)); n.addScaledVector(x, 2 * BU * u / RX).addScaledVector(y, 2 * BU * v / RY).normalize();
      P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); AE.push(u, v, s);
    }
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = b + i * (nj + 1) + j, q = a + nj + 1; I.push(a, q, a + 1, a + 1, q, q + 1); }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('aE', new THREE.Float32BufferAttribute(AE, 3)); G.setAttribute('aHN', new THREE.Float32BufferAttribute(HN, 3)); G.setIndex(I);
  return G;
}
function noseAndWhiskers() {
  const k = new Build(), n = hit(HEADP, [0, .778, .9], [0, 0, -1]);
  k.ball([.0275, .0185, .02], { c: '#f77f92', c2: '#ffa3ae', m: 'gloss', p: [0, n[1] + .003, n[2] + .002], seg: 16 });
  k.ball([.016, .015, .014], { c: '#f77f92', m: 'gloss', p: [0, n[1] - .009, n[2] + .003], seg: 12 });
  k.ball([.008, .0045, .005], { c: '#fff', m: 'gloss', p: [-.008, n[1] + .012, n[2] + .018], seg: 8 });
  k.both(s => [[.752, .775, .29], [.738, .742, .30], [.724, .706, .28]].forEach(([y0, y1, len], i) => { const p = hit(HEADP, [.085 * s, y0, .9], [0, 0, -1]); const x = p[0]; k.tube([[x, y0, p[2] - .006], [x + s * len * .5, lerp(y0, y1, .5) + .014, p[2] - .035], [x + s * len, y1 - .004, p[2] - .12]], .0034, { r2: .0012, c: '#fffaf0', seg: 5, tseg: 7, caps: false, m: 'gloss' }); }));
  return k.build({ center: false });
}
/** 배낭: 원점 = 등에 닿는 아래쪽, -Z = 바깥면, +Y = 위 */
function backpack() {
  const k = new Build(), R = '#e5392f', R2 = '#f2564a', DK = '#b92b28', Y = '#ffc933';
  k.box(.25, .235, .135, { c: DK, c2: R, b: .055, seg: 3, p: [0, .125, 0] });
  k.box(.262, .125, .152, { c: R, c2: R2, b: .055, seg: 3, p: [0, .19, -.004] });                 // 덮개
  k.box(.165, .092, .05, { c: R, c2: R2, b: .022, seg: 2, p: [0, .068, -.075] });                // 주머니
  k.both(s => k.box(.045, .1, .085, { c: R, c2: R2, b: .02, seg: 2, p: [.132 * s, .07, 0] }));
  k.both(s => { k.box(.024, .125, .012, { c: '#8a4b2a', b: .005, seg: 1, p: [.07 * s, .165, -.083] }); k.box(.036, .03, .014, { c: Y, m: 'gloss', b: .006, seg: 1, p: [.07 * s, .128, -.088] }); });
  k.at({ p: [0, .068, -.101] }, () => { k.ball([.016, .013, .006], { c: 'white', p: [0, -.008, 0], seg: 12 }); [[-.018, .005], [-.0065, .015], [.0065, .015], [.018, .005]].forEach(p => k.ball([.0062, .0075, .005], { c: 'white', p: [p[0], p[1], 0], seg: 8 })); });
  // 돌돌 만 담요
  k.at({ p: [0, .278, .005], r: [0, 0, 90] }, () => { k.cyl(.043, .043, .25, { c: '#3fae9b', seg: 20 }); k.both(s => { k.ball([.043, .012, .043], { c: '#3fae9b', p: [0, .125 * s, 0], seg: 16 }); k.ring(.026, .006, { c: '#fff3df', p: [0, .1345 * s, 0], r: [90, 0, 0], seg: 16, tseg: 6 }); k.ball([.011, .006, .011], { c: '#fff3df', p: [0, .1345 * s, 0], seg: 8 }); k.ring(.0435, .0075, { c: '#8a4b2a', p: [0, .07 * s, 0], r: [90, 0, 0], seg: 18, tseg: 6 }); k.cyl(.0442, .0442, .02, { c: '#fff3df', p: [0, .035 * s, 0], seg: 20, open: true }); }); });
  return k.build({ center: false });
}
function blobShadow() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.72)'); q.addColorStop(.7, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#3a2230', transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.rotation.x = -PI / 2; m.position.y = .018; m.renderOrder = 1; m.name = 'momo-blob'; return m;
}

/* =========================================================
   5. 자세 데이터와 애니메이션 도우미
   ========================================================= */
/* h* 엉덩이(이동 x,y,z / 회전 p,w,r), c* 가슴 회전, d* 머리 이동, n* 머리 회전(몸 기준 아닌 바로 선 기준), F[다리][x,y,z,발각] */
const KEYS = ['hx', 'hy', 'hz', 'hp', 'hw', 'hr', 'cp', 'cw', 'cr', 'dx', 'dy', 'dz', 'np', 'nw', 'nr'];
const mk = (o, F, te, tl) => { const p = { F: F.map(a => a.slice()), te: te.slice(), tl: tl.slice() }; KEYS.forEach(k => { p[k] = o[k] || 0; }); return p; };
const Z4 = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
const POSE = {
  stand: mk({}, Z4, TE, [-.14, -.38, -.60, -.68, -.58, -.34, -.02, .26]),
  sit: mk({ hy: -.152, hz: .05, hp: -.60, cp: -.06, dy: .015, dz: .05 }, [[-.012, 0, -.03, 0], [.012, 0, -.03, 0], [.045, 0, .27, 0], [-.045, 0, .27, 0]], [-.45, -.2, 0, 0, 0, .05, .2, .45], [.15, .55, 1.0, 1.4, 1.75, 2.1, 2.4, 2.6]),
  sleep: mk({ hy: -.165, hz: .02, hp: .02, hw: -.32, cp: .06, cw: .62, cr: -.05, dx: .03, dy: -.225, dz: .02, np: .10, nw: .75, nr: -.20 }, [[.13, 0, .06, 0], [.16, 0, .10, 0], [.05, 0, .16, 0], [.05, 0, .10, 0]], [-1.0, -.8, -.4, -.1, 0, 0, 0, -.1], [.35, .85, 1.35, 1.75, 2.05, 2.3, 2.5, 2.65]),
};
const RUNTE = [.45, .72, .86, .82, .62, .40, .25, .2];
/** 키프레임 (부드럽게): [t0,v0,t1,v1,...] */
function kf(a, t) { if (t <= a[0]) return a[1]; for (let i = 2; i < a.length; i += 2) if (t < a[i]) { const u = (t - a[i - 2]) / (a[i] - a[i - 2]); return lerp(a[i - 1], a[i + 1], u * u * (3 - 2 * u)); } return a[a.length - 1]; }
class Spring { constructor(k, d, x = 0) { this.k = k; this.d = d; this.x = x; this.v = 0; } to(g, dt) { const n = dt > .018 ? 3 : 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += ((g - this.x) * this.k - this.v * this.d) * h; this.x += this.v * h; } return this.x; } }

const CLIPS = { // 길이(초)
  happy: 1.5, wave: 2.7, surprise: 1.15, sniff: 1.7, sad: 2.3, lick: 3.0, yawn: 2.4, look: 2.6,
};
const K = {
  hSq: [0, 1, .2, .74, .3, 1.16, .5, 1.02, .68, 1.1, .8, .70, .96, 1.13, 1.1, .95, 1.24, 1.02, 1.36, 1], hSpin: [.24, 0, .78, 1], hTuck: [.26, 0, .42, 1, .6, 1, .76, 0], hArm: [0, 0, .2, 0, .34, 1, .66, 1, .8, 0],
  sSq: [0, 1, .07, .82, .16, 1.17, .36, .94, .5, 1.03, .65, 1],
};

let SHARED = null; // 조각은 한 번만 (여러 번 만들어도 빠르게)
const shared = () => SHARED || (SHARED = { fur: sculpt(), cloth: clothGeometry(), eyes: eyeGeometry(), knit: knitTexture() });

/* =========================================================
   6. createMomo
   ========================================================= */
export function createMomo() {
  const S = shared(), rnd = rng('momo'), group = new THREE.Group(); group.name = 'momo';
  /* ---- 뼈 ---- */
  const B = {}, bones = BONES.map(n => { const b = new THREE.Bone(); b.name = n; B[n] = b; return b; });
  BONES.forEach(n => { if (n === 'root') return; const p = PARENT[n] || 'root', a = REST[n], r = REST[p]; B[p].add(B[n]); B[n].position.set(a[0] - r[0], a[1] - r[1], a[2] - r[2]); });
  group.add(B.root); group.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(bones), I4 = new THREE.Matrix4();
  /* ---- 메시 ---- */
  const U = { uMouth: { value: 0 }, uSmile: { value: 0 }, uBlush: { value: 1 } }, UE = { uLid: { value: 0 }, uHappy: { value: 0 }, uSad: { value: 0 }, uWide: { value: 1 }, uT: { value: 0 }, uLook: { value: new THREE.Vector2() } };
  const furM = furMaterial(U), eyeM = eyeMaterial(UE);
  const clothM = new THREE.MeshStandardMaterial({ map: S.knit, bumpMap: S.knit, bumpScale: 1.2, vertexColors: true, roughness: .95, side: THREE.DoubleSide }); clothM.name = 'momo-cloth';
  clothM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', RIM + '\n#include <opaque_fragment>'); }; clothM.customProgramCacheKey = () => 'momo-cloth';
  const skin = (g, m) => { const me = new THREE.SkinnedMesh(g, m); me.bind(skel, I4); me.frustumCulled = false; me.castShadow = me.receiveShadow = true; group.add(me); return me; };
  skin(S.fur, furM); skin(S.cloth, clothM);
  const attach = (o, bone) => { const r = REST[bone]; o.position.set(o.position.x - r[0], o.position.y - r[1], o.position.z - r[2]); B[bone].add(o); return o; };
  const eyes = attach(new THREE.Mesh(S.eyes, eyeM), 'head'), nose = attach(noseAndWhiskers(), 'head');
  nose.children.forEach(m => { m.castShadow = false; });
  const packP = new THREE.Group(); packP.position.set(0, .60, -.085); packP.scale.setScalar(1.08); const pack = backpack(); packP.add(pack); attach(packP, 'chest'); const PACKR = .04; packP.rotation.x = PACKR;
  const headTop = new THREE.Object3D(); headTop.position.set(0, 1.32, .33); attach(headTop, 'head');
  const blob = blobShadow(); group.add(blob);

  /* ---- 상태 ---- */
  let speed = 0, sv = 0, turn = 0, phase = 0, T = 0, idleT = 0, nextIdle = 2.2, pref = 'stand', look = null, mouthTo = 0, clip = null, blinkT = 1.2, blink = 0, twT = 1.5, twSide = 0, twA = 0, scarfPh = 0, lastY = 0, alone = true;
  const lookV = new V3(), P = mk({}, Z4, TE, POSE.stand.tl);
  const sSit = new Spring(70, 13), sSlp = new Spring(40, 12), sTurn = new Spring(60, 13), sYaw = new Spring(80, 15), sPit = new Spring(90, 16), sHy = new Spring(260, 17), sHead = new Spring(170, 15), sPack = new Spring(190, 11), sMouth = new Spring(420, 34), sLid = new Spring(900, 55), sHap = new Spring(600, 48), sSad = new Spring(120, 20), sWide = new Spring(200, 18, 1), sSq = new Spring(320, 17, 1);
  const earX = [new Spring(230, 13), new Spring(210, 12)], earZ = [new Spring(230, 13), new Spring(210, 12)];
  const tE = TE.map((e, i) => new Spring(150 - i * 13, 14 - i * .7, e)), tLx = TE.map((_, i) => new Spring(120 - i * 11, 11.5 - i * .75, POSE.stand.tl[i]));
  /* 계산용 임시 (프레임마다 새로 만들지 않음) */
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qC = new THREE.Quaternion(), qCi = new THREE.Quaternion(), eu = new THREE.Euler(), v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), mH = new THREE.Matrix4(), mC = new THREE.Matrix4(), mCi = new THREE.Matrix4(), mB = new THREE.Matrix4(), UPN = new V3(0, -1, 0);
  const tRest = TE.map(e => new V3(0, Math.sin(e), -Math.cos(e))), hipOff = LEGS.map((l, i) => { const r = l[2] ? HIPS : CHEST; return new V3(l[0] - r[0], HIPY - r[1], l[1] - r[2]); }), tailOff = new V3(TP[0][0] - HIPS[0], TP[0][1] - HIPS[1], TP[0][2] - HIPS[2]);
  const headOff = new V3(HEAD[0] - CHEST[0], HEAD[1] - CHEST[1], HEAD[2] - CHEST[2]), neckOff = new V3(NECK[0] - CHEST[0], NECK[1] - CHEST[1], NECK[2] - CHEST[2]);
  const knotOff = new V3(KNOT[0] - NECK[0], KNOT[1] - NECK[1], KNOT[2] - NECK[2]), mN2 = new THREE.Matrix4();
  // 목도리 자락: 마디 방향마다 용수철 (d = 방향, v = 속도)
  const SC = [0, 1].map(() => ({ d: Array.from({ length: SN }, () => new V3(.2, -1, 0)), v: Array.from({ length: SN }, () => new V3()), p: Array.from({ length: SN + 1 }, () => new V3()) }));
  const COL = [[0, .425, .165, .222, .24, .2], [0, .375, 0, .25, .225, .27], [0, .40, -.17, .268, .25, .262], [.12, .34, .215, .108, .15, .115], [0, .74, -.085, .15, .16, .09]].map(a => [a[0] - CHEST[0], a[1] - CHEST[1], a[2] - CHEST[2], a[3] + .022, a[4] + .022, a[5] + .022]);

  function end() { const c = clip; clip = null; if (c) c.res(); }
  function start(name, idle) { if (clip) end(); return new Promise(res => { clip = { name, t: 0, d: CLIPS[name], res, idle: !!idle, side: rnd() < .5 ? 1 : -1 }; }); }

  /** 두 마디 IK: 다리 i 의 고관절 v0 → 발목 v1, 무릎이 pole 쪽으로 굽음 */
  function leg(i, pole, toe, roll) {
    const L1 = HIPY - KNEEY, L2 = KNEEY - ANKY, up = B['up' + i], lo = B['lo' + i], pw = B['pw' + i];
    v2.subVectors(v1, v0); let d = v2.length() || 1e-4; const st = Math.max(1, d / ((L1 + L2) * .998)), a = L1 * st, b = L2 * st; v2.multiplyScalar(1 / d);
    const x = clamp((a * a - b * b + d * d) / (2 * d), -a, a), h = Math.sqrt(Math.max(0, a * a - x * x));
    v3.copy(pole).addScaledVector(v2, -pole.dot(v2)).normalize();
    v4.copy(v0).addScaledVector(v2, x).addScaledVector(v3, h); // 무릎
    const thin = 1 / Math.sqrt(st);
    aim(up, v0, v4, v3, thin, st); aim(lo, v4, v1, v3, thin, st);
    pw.position.copy(v1); eu.set(toe, 0, roll); pw.quaternion.setFromEuler(eu);
  }
  const ax = new V3(), ay = new V3(), az = new V3();
  function aim(b, from, to, pole, thin, st) { // 뼈의 -Y 를 to 로, 앞면(±Z)은 pole 방향 유지
    ay.subVectors(from, to).normalize(); az.copy(pole); if (pole.z < 0) az.negate(); az.addScaledVector(ay, -az.dot(ay)).normalize(); ax.crossVectors(ay, az);
    mB.makeBasis(ax, ay, az); b.quaternion.setFromRotationMatrix(mB); b.position.copy(from); b.scale.set(thin, st, thin);
  }

  const poleV = new V3();
  function update(dt) {
    dt = clamp(dt || 0, 0, .05); T += dt; const t = T;
    /* ---- 속도·걸음 ---- */
    sv += (speed - sv) * Math.min(1, dt * 11); if (sv < .015 && speed === 0) sv = 0;
    const moving = sv > .15, gw = sstep(.05, .7, sv), trot = sstep(2, 4, sv), gal = sstep(5.9, 7.6, sv), run = sstep(3, 7.5, sv);
    const duty = sv < 2 ? lerp(.62, .5, sv / 2) : sv < 5 ? lerp(.5, .31, (sv - 2) / 3) : lerp(.31, .25, clamp((sv - 5) / 3, 0, 1));
    const sweep = sv < 1 ? lerp(.12, .29, sv) : sv < 5 ? lerp(.29, .47, (sv - 1) / 4) : lerp(.47, .60, clamp((sv - 5) / 3, 0, 1));
    phase = (phase + sv * duty / sweep * dt) % 1;
    const vT = sTurn.to(clamp(turn, -4, 4), dt);

    /* ---- 기본 자세 (서기·앉기·잠) ---- */
    if (moving || clip && !clip.idle) idleT = 0; else idleT += dt;
    const want = moving ? 'stand' : clip && (clip.name === 'wave' || clip.name === 'lick' && !clip.idle) ? 'sit' : clip && !clip.idle && clip.name !== 'sad' && clip.name !== 'sniff' ? 'stand' : pref === 'stand' && idleT > 6 ? 'sit' : pref;
    const wS = sSit.to(want === 'sit' ? 1 : 0, dt), wZ = clamp(sSlp.to(want === 'sleep' ? 1 : 0, dt), 0, 1.02), wSt = clamp(1 - Math.max(wS, wZ), 0, 1);
    for (let i = 0; i < KEYS.length; i++) { const k = KEYS[i]; P[k] = lerp(lerp(POSE.stand[k], POSE.sit[k], wS), POSE.sleep[k], wZ); }
    for (let l = 0; l < 4; l++) for (let j = 0; j < 4; j++) P.F[l][j] = lerp(lerp(0, POSE.sit.F[l][j], wS), POSE.sleep.F[l][j], wZ);
    for (let i = 0; i < TN; i++) { P.te[i] = lerp(lerp(POSE.stand.te[i], POSE.sit.te[i], clamp(wS, 0, 1)), POSE.sleep.te[i], wZ); P.tl[i] = lerp(lerp(POSE.stand.tl[i], POSE.sit.tl[i], clamp(wS, 0, 1)), POSE.sleep.tl[i], wZ); }
    // 앉거나 일어나는 중에는 발이 바닥을 쓸지 않도록 살짝 듦
    const mid = Math.sin(clamp(wS, 0, 1) * PI) * .05 + Math.sin(clamp(wZ, 0, 1) * PI) * .03; P.F[2][1] += mid; P.F[3][1] += mid;

    /* ---- 숨쉬기 ---- */
    const br = Math.sin(t * lerp(2.5, 1.5, wZ)), bA = lerp(.016, .034, wZ) * (1 - gw * .7);
    P.hy += br * .003 * (1 - gw); P.dy += br * .006 * (1 - gw) + wZ * br * .006; P.np += br * .012;

    /* ---- 걸음 ---- */
    let y = 0, bob = 0, sq = 1, spin = 0, earB = 0, earD = 0, puff = 1, lid = 0, hap = 0, sad = 0, wide = 1, mouth = mouthTo, wag = 1, wagS = 1, lkX = 0, lkY = 0, tailUp = 0;
    if (gw > .001) {
      const ph = phase * TAU, c2 = Math.cos(2 * (ph - PI * duty)), bA2 = lerp(.010, .036, trot) * (1 - gal);
      for (let l = 0; l < 4; l++) {
        const o = l === 2 ? 0 : l === 3 ? lerp(.5, .09, gal) : l === 0 ? lerp(lerp(.25, .5, trot), .54, gal) : lerp(lerp(.75, 1, trot), .63, gal);
        const u = ((phase - o) % 1 + 1) % 1, F = P.F[l], hind = l > 1; let z, up = 0, toe = 0;
        if (u < duty) { const k = u / duty; z = sweep * (.5 - k); toe = .55 * sstep(.6, 1, k) * (.4 + run); up = .035 * sstep(.6, 1, k) * (.4 + run); if (k < .15) toe -= (1 - k / .15) * .22; }
        else { const k = (u - duty) / (1 - duty), m = (1 - duty) / duty; // 땅 속도와 이어지는 흔들기
          const h0 = -.5, h1 = .5, s0 = -m, k2 = k * k, k3 = k2 * k; z = sweep * ((2 * k3 - 3 * k2 + 1) * h0 + (k3 - 2 * k2 + k) * s0 * .55 + (-2 * k3 + 3 * k2) * h1 + (k3 - k2) * s0 * .55);
          const lift = lerp(.055, hind ? .135 : .15, run) * lerp(1, .85, gal); up = lift * Math.pow(Math.sin(PI * Math.pow(k, .85)), 1.1) + .035 * (.4 + run) * (1 - sstep(0, .3, k)); toe = lerp(.55 * (.4 + run), 0, sstep(0, .22, k)) + (hind ? 1.15 : 1.0) * lerp(.45, 1, run) * Math.sin(PI * clamp(k * 1.35, 0, 1)) - .22 * sstep(.75, 1, k); }
        F[0] -= Math.sign(LEGS[l][0]) * .022 * run * gw; F[1] += up * gw; F[2] += (z + (hind ? .015 : .0)) * gw; F[3] += toe * gw;
      }
      bob += (-c2 * bA2 + lerp(0, .012, trot)) * gw; sq *= 1 - c2 * .028 * trot * (1 - gal) * gw;
      const sw = Math.sin(ph - PI * duty + .4); // 엉덩이 씰룩
      P.hr += sw * lerp(.085, .06, trot) * (1 - gal) * gw; P.hw += Math.cos(ph - PI * duty) * lerp(.13, .09, trot) * (1 - gal) * gw; P.hx += sw * .016 * (1 - gal) * gw;
      P.cw -= P.hw * 1.5 * (1 - wS); P.cr -= P.hr * 1.4 * (1 - wS);
      const g1 = ph - TAU * (duty * .5 + .05); // 전력질주: 모았다 펴기
      bob += gal * (.030 - .045 * Math.cos(2 * g1)) * gw; P.hp += gal * gw * Math.sin(g1 + .5) * .17; P.cp += gal * gw * -Math.sin(g1 + .9) * .20; sq *= 1 + gal * .035 * Math.sin(2 * g1 + .5);
      P.hy += bob - lerp(0, .022, run) * gw; P.hp += .035 * run; P.np += (.05 * Math.sin(2 * ph + 1) * lerp(1, .6, trot) + .07 * run) * gw; P.dy -= bob * .35; P.dz += .03 * run * gw; P.nr += -sw * .035 * gw;
      earB += run * .42 + trot * .12 * c2; 
      for (let i = 0; i < TN; i++) { const w = sstep(4.6, 7.8, sv) * .95; P.te[i] = lerp(P.te[i], RUNTE[i] + Math.sin(2 * ph - i * .75) * .20, w) - trot * .07 * (1 - w) * gw + Math.sin(2 * ph - i * .7) * .035 * i * trot * (1 - w); P.tl[i] = lerp(P.tl[i], Math.sin(ph - i * .55) * .05 * (i + 1) - .22 * Math.sin((i + 1) / TN * 2.6), w) + Math.sin(ph - i * .42) * .06 * i * gw * (1 - w); }
      wag *= 1 - gw * .7;
    }
    P.hr -= vT * .055 * gw; P.cr -= vT * .02 * gw; P.nr -= vT * .035 * gw; P.cw += vT * .07 * gw; P.hw += vT * .03; // 도는 쪽으로 기울기

    /* ---- 혼자 놀기 ---- */
    if (alone && !moving && !clip && want !== 'sleep' && (nextIdle -= dt) < 0) { nextIdle = 2.5 + rnd() * 3.5; const r = rnd(); if (wS > .8) start(r < .34 ? 'lick' : r < .5 ? 'yawn' : 'look', true); else if (wSt > .9) start(r < .75 ? 'look' : 'sniff', true); }
    if (moving && clip && clip.idle) end();

    /* ---- 한 번 동작 ---- */
    let nodP = 0, nodY = 0, nodR = 0;
    if (clip) {
      clip.t += dt; const c = clip.t, D = clip.d, n = clip.name, W = sstep(0, .22, c) * (1 - sstep(D - .3, D, c));
      if (n === 'happy') {
        sq *= kf(K.hSq, c); const u = clamp((c - .26) / .52, 0, 1); y += 4 * .62 * u * (1 - u); spin = kf(K.hSpin, c) * TAU; const tk = kf(K.hTuck, c), a = kf(K.hArm, c);
        P.F[0][0] += .10 * a; P.F[1][0] -= .10 * a; P.F[0][2] += .13 * a; P.F[1][2] += .13 * a; P.F[0][1] += .15 * tk; P.F[1][1] += .15 * tk; P.F[2][1] += .06 * tk; P.F[3][1] += .06 * tk; P.F[2][2] -= .10 * tk; P.F[3][2] -= .10 * tk; P.F[2][0] += .05 * tk; P.F[3][0] -= .05 * tk; for (let l = 0; l < 4; l++) P.F[l][3] += (l < 2 ? -.5 : .9) * tk;
        P.hp -= .30 * tk; P.np -= .10 * W; hap = W; lid = Math.max(lid, W); mouth = Math.max(mouth, W); tailUp = W; earB -= .15 * W; wag = 3; wagS = 2.4;
        P.hy -= .05 * (1 - sstep(.05, .28, c)) * sstep(0, .1, c);
      } else if (n === 'wave') {
        const w = sstep(.3, .62, c) * (1 - sstep(D - .5, D - .15, c)), s = Math.sin((c - .55) * 11) * sstep(.55, .75, c) * (1 - sstep(D - .7, D - .4, c)), F = P.F[1];
        F[0] = lerp(F[0], -.215 - s * .07, w); F[1] = lerp(F[1], .575 + Math.abs(s) * .012, w); F[2] = lerp(F[2], .15, w); F[3] = lerp(F[3], -1.55, w); clip.roll = w * (.25 + s * .45);
        P.nr += w * (.11 + s * .03); P.cr += w * .07; P.hx += w * .015; mouth = Math.max(mouth, w * .75); hap = sstep(1.0, 1.15, c) * (1 - sstep(D - .8, D - .6, c)); lid = Math.max(lid, hap); wag = 2.2; wagS = 1.7;
      } else if (n === 'surprise') {
        const u = clamp((c - .08) / .3, 0, 1); y += 4 * .2 * u * (1 - u); sq *= kf(K.sSq, c); wide = 1 - .42 * W; earB -= .34 * W; puff = 1 + .55 * W; tailUp = W; mouth = Math.max(mouth, W * .42); P.dy += .03 * W; P.dz -= .05 * W; P.np -= .10 * W; P.F[0][0] += .03 * W; P.F[1][0] -= .03 * W; nodY = Math.sin(c * 60) * .02 * (1 - sstep(.3, .7, c)); wag = .2;
      } else if (n === 'sniff') {
        P.dy -= .15 * W; P.dz += .11 * W; P.np += .34 * W + Math.sin(c * 26) * .035 * W; P.nw += Math.sin(c * 3.4) * .16 * W; P.hp += .10 * W; P.cp += .06 * W; earB -= .12 * W; lkY = -.4 * W; P.F[0][2] += .02 * W;
      } else if (n === 'sad') {
        earD = W; sad = W; P.dy -= .055 * W; P.np += .24 * W; nodY = Math.sin(c * 9) * .15 * sstep(.45, .7, c) * (1 - sstep(1.3, 1.6, c)); tailUp = -W; wag = .25; P.hy -= .02 * W; lkY = -.35 * W; sq *= 1 - .03 * W;
      } else if (n === 'lick') {
        const w = sstep(0, .5, c) * (1 - sstep(D - .5, D, c)), s = Math.sin(c * 9), F = P.F[0]; F[0] = lerp(F[0], -.075, w); F[1] = lerp(F[1], .60 + s * .02, w); F[2] = lerp(F[2], .185, w); F[3] = lerp(F[3], -.6, w);
        P.np += w * (.17 + s * .07); P.nw += .14 * w; P.nr += .13 * w; lid = Math.max(lid, w); mouth = Math.max(mouth, w * (.35 + s * .25));
      } else if (n === 'yawn') {
        const w = sstep(.1, .8, c) * (1 - sstep(1.6, 2.1, c)); P.np -= .24 * w; mouth = Math.max(mouth, w * 1.15); lid = Math.max(lid, w); earB += .3 * w; P.dy += .02 * w; sq *= 1 + .03 * w;
      } else if (n === 'look') {
        const a = kf([0, 0, .35, 1, 1.1, 1, 1.5, -1, 2.2, -1, 2.6, 0], c) * clip.side; P.nw += a * .5; P.nr += a * .08; P.np -= .05 * W; lkX = a * .8; earB -= .06 * W;
      }
      if (clip && clip.t >= clip.d) end();
    }

    /* ---- 시선 ---- */
    let ly = 0, lp = 0, eyeX = lkX, eyeY = lkY;
    if (look && wZ < .5) {
      v0.copy(look); group.updateWorldMatrix(true, false); group.worldToLocal(v0); v0.y -= HC[1]; v0.z -= .2; const yaw = Math.atan2(v0.x, v0.z), pit = Math.atan2(v0.y, Math.hypot(v0.x, v0.z)), fade = 1 - sstep(1.9, 2.7, Math.abs(yaw));
      ly = clamp(yaw, -1.0, 1.0) * fade; lp = clamp(-pit, -.5, .45) * fade; eyeX += clamp((yaw - sYaw.x) * 1.4, -1, 1) * fade; eyeY += clamp((pit + sPit.x) * 1.4, -1, 1) * fade;
    } else if (gw > .5) ly = clamp(vT * .16, -.4, .4);
    P.nw += sYaw.to(ly, dt); P.np += sPit.to(lp, dt);

    /* ---- 몸통 뼈 ---- */
    sSq.to(sq, dt); const Q = clip && clip.name === 'happy' ? sq : lerp(sq, sSq.x, .6), xz = 1 / Math.sqrt(Q), R = B.root; const yb = y + bob, vy = dt > .001 ? (yb - lastY) / dt : 0; lastY = yb;
    R.position.set(0, Math.max(0, y), 0); R.rotation.set(0, spin, 0); R.scale.set(xz, Q, xz);
    B.hips.position.set(HIPS[0] + P.hx, HIPS[1] + P.hy, HIPS[2] + P.hz); eu.set(P.hp, P.hw, P.hr); B.hips.quaternion.setFromEuler(eu); B.hips.scale.set(1 + br * bA, 1 + br * bA * .8, 1); B.hips.updateMatrix(); mH.copy(B.hips.matrix);
    eu.set(P.cp, P.cw, P.cr); B.chest.quaternion.setFromEuler(eu); B.chest.updateMatrix(); mC.multiplyMatrices(mH, B.chest.matrix); mCi.copy(mC).invert(); qC.setFromRotationMatrix(mC); qCi.copy(qC).invert();
    /* ---- 머리·목·귀 ---- */
    const lag = sHead.to(clamp(vy, -3, 3), dt), bodyP = P.hp + P.cp;
    v1.set(P.dx, P.dy - lag * .010, P.dz).applyQuaternion(qCi); B.head.position.copy(headOff).add(v1);
    eu.set(P.np + bodyP * .12 + lag * .03 + nodP, P.nw + nodY + (P.hw + P.cw) * .35, P.nr + nodR + (P.hr + P.cr) * .3, 'YXZ'); q0.setFromEuler(eu); eu.order = 'XYZ'; B.head.quaternion.copy(qCi).multiply(q0);
    eu.set(bodyP * .35 + P.np * .15, (P.hw + P.cw) * .7 + P.nw * .12, (P.hr + P.cr) * .8); q1.setFromEuler(eu); B.neck.quaternion.copy(qCi).multiply(q1); v2.copy(v1).multiplyScalar(.45); B.neck.position.copy(neckOff).add(v2); B.neck.updateMatrix(); mN2.multiplyMatrices(mC, B.neck.matrix);
    if ((twT -= dt) < 0) { twT = 1.2 + rnd() * 3.5; twSide = rnd() < .5 ? 0 : 1; twA = 1; } twA = Math.max(0, twA - dt * 6);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, tw = i === twSide ? twA * Math.sin(twA * 14) : 0; const ex = earX[i].to(-earB - earD * .75 - lag * .13 - wZ * .15, dt), ez = earZ[i].to(earD * .62 + earB * .35 + lag * .05 + wZ * .28 + tw * .45, dt); eu.set(ex, earD * .2 * s, -ez * s); B[i ? 'earR' : 'earL'].quaternion.setFromEuler(eu); }
    /* ---- 배낭 ---- */
    const pj = sPack.to(clamp(-vy, -3, 3), dt); packP.position.y = .60 - CHEST[1] + Math.max(0, pj * .010); packP.rotation.set(PACKR + pj * .035 + wS * .36, 0, -P.hr * .5 - vT * .02);
    /* ---- 다리 ---- */
    for (let l = 0; l < 4; l++) {
      const g = LEGS[l], F = P.F[l], s = Math.sign(g[0]); v0.copy(hipOff[l]).applyMatrix4(g[2] ? mH : mC); v1.set(g[0] + F[0], ANKY + F[1], g[1] + F[2]);
      const fold = Math.max(wS, wZ); if (g[2]) poleV.set(.55 * s * fold, .25 * fold, 1); else if (l === 0 && clip && clip.name === 'lick') poleV.set(.6, -1, -.2); else poleV.set(l === 1 && clip && clip.name === 'wave' ? -.9 : .25 * s * fold, 0, -1); leg(l, poleV, F[3], l === 1 && clip && clip.roll ? clip.roll : 0);
    }
    /* ---- 꼬리: 마디마다 용수철로 늦게 따라감 ---- */
    v0.copy(tailOff).applyMatrix4(mH); const hY = P.hw; let len = TL;
    for (let i = 0; i < TN; i++) {
      const f1 = (i + 1) / TN; let e = P.te[i] - lag * .05 * f1 * wSt, l = P.tl[i] + Math.sin(t * 1.9 * wagS - i * .62) * .17 * wag * f1 * lerp(1, .25, Math.max(wS * (i < 6 ? 1 : 0), 0)) * (1 - wZ * .9) - hY * .8 + vT * .16 * f1 * gw;
      if (i > 5 && wS > .5) e += Math.max(0, Math.sin(t * 1.3)) * .35 * wS; if (tailUp > 0) e = lerp(e, 1.45 + i * .02, tailUp * .8 * (i > 0 ? 1 : .4)); else if (tailUp < 0) e = lerp(e, -.35 + i * .05, -tailUp * wSt);
      e = tE[i].to(e, dt); l = tLx[i].to(l, dt); const cl = Math.cos(l); v2.set(Math.sin(l), Math.sin(e) * cl, -Math.cos(e) * cl); const b = B['t' + i];
      if (v0.y + v2.y * len < .068) { v2.y = (.068 - v0.y) / len; v2.normalize(); }
      b.position.copy(v0); b.quaternion.setFromUnitVectors(tRest[i], v2); b.scale.set(puff, puff, puff); v0.addScaledVector(v2, len);
    }
    /* ---- 목도리 자락: 서 있으면 옆구리로 늘어지고, 달리면 뒤로 펄럭 ---- */
    v4.copy(knotOff).applyMatrix4(mN2); const fly = sstep(.6, 5, sv), om = lerp(1.7, 19, clamp(sv / 8, 0, 1)); scarfPh = (scarfPh + om * dt) % (TAU * 8);
    for (let n = 0; n < 2; n++) { const s = SC[n]; s.p[0].copy(v4);
      for (let i = 0; i < SN; i++) { const f1 = (i + 1) / SN, d = s.d[i], v = s.v[i], wv = Math.sin(scarfPh - i * 1.05 + n * 1.3), wc = Math.sin(scarfPh * .5 - i * .8 + n * 2.1), am = lerp(.05, .95, fly) * f1;
        const tx = lerp(.16 + n * .10, .62 - n * .18, fly) + wc * am * .55 - vT * .16 * fly * f1, ty = lerp(-1, -.02 + n * .30 + .10 * run, fly) + wv * am - lag * .09 * f1, tz = lerp(-.10 - n * .28, -1, fly), k = 260 - i * 26, dp = 20 - i * 1.6;
        for (let r = 0, h = dt / 2; r < 2; r++) { v.x += ((tx - d.x) * k - v.x * dp) * h; v.y += ((ty - d.y) * k - v.y * dp) * h; v.z += ((tz - d.z) * k - v.z * dp) * h; d.addScaledVector(v, h); }
        const p = s.p[i + 1]; v2.copy(d).normalize(); p.copy(s.p[i]).addScaledVector(v2, SL);
        v3.copy(p).applyMatrix4(mCi); let mv = false; for (let c = 0; c < COL.length; c++) { const q = COL[c], x = (v3.x - q[0]) / q[3], yy = (v3.y - q[1]) / q[4], z = (v3.z - q[2]) / q[5], l = Math.sqrt(x * x + yy * yy + z * z); if (l < 1 && l > .01) { v3.set(q[0] + x / l * q[3], q[1] + yy / l * q[4], q[2] + z / l * q[5]); mv = true; } }
        if (mv) { p.copy(v3).applyMatrix4(mC); v2.subVectors(p, s.p[i]).normalize(); p.copy(s.p[i]).addScaledVector(v2, SL); } if (p.y < .03) p.y = .03; }
      const pre = n ? 'sb' : 'sa'; for (let i = 0; i < SN; i++) { const b = B[pre + i], a = s.p[i]; az.subVectors(a, s.p[i + 1]).normalize(); // 뼈의 -Z 가 다음 마디, 넓은 면은 몸 바깥쪽
        ax.copy(a).applyMatrix4(mCi); ax.y += .02; ax.z = 0; ax.normalize().applyQuaternion(qC); ax.addScaledVector(az, -ax.dot(az)).normalize(); ay.crossVectors(az, ax); mB.makeBasis(ax, ay, az); b.quaternion.setFromRotationMatrix(mB); b.position.copy(a); }
    }
    /* ---- 얼굴 ---- */
    if ((blinkT -= dt) < 0) { blinkT = rnd() < .2 ? .22 : 1.6 + rnd() * 3.4; blink = 1; } blink = Math.max(0, blink - dt * 6.2); const bl = blink > 0 ? Math.sin(Math.min(1, (1 - blink) * 1.25) * PI) : 0;
    if (wZ > .4) { lid = 1; hap = 0; }
    UE.uLid.value = clamp(Math.max(clamp(sLid.to(Math.max(lid, sad * .12), dt), 0, 1), hap > .3 ? 0 : bl), 0, 1); UE.uHappy.value = clamp(sHap.to(hap > .05 ? 1 : 0, dt), 0, 1); UE.uSad.value = clamp(sSad.to(sad, dt), 0, 1); UE.uWide.value = sWide.to(wide * (1 + .03 * Math.sin(t * .9)), dt); UE.uT.value = t;
    const lk = UE.uLook.value, kE = Math.min(1, dt * 14); lk.x += (clamp(eyeX, -1, 1) - lk.x) * kE; lk.y += (clamp(eyeY, -1, 1) - lk.y) * kE;
    U.uSmile.value = UE.uSad.value;
    U.uMouth.value = clamp(sMouth.to(mouth, dt), 0, 1.25);
    /* ---- 바닥 그림자 ---- */
    const hg = clamp(y / .7, 0, 1); blob.scale.set(lerp(.86, .62, hg), lerp(lerp(1.22, 1.05, wS), .72, hg) * lerp(1, 1.12, run), 1); blob.position.z = lerp(-.02, 0, wS); blob.material.opacity = lerp(.42, .16, hg);
  }
  update(0);

  return {
    group, height: 1.25, headTop, update,
    /** 땅 위 속도(m/s): 0 가만히 … 5 걷기 … 8 달리기 */
    setSpeed(v) { speed = Math.max(0, +v || 0); },
    /** 도는 속도(rad/s), + = 왼쪽(rotation.y 증가) */
    setTurn(r) { turn = +r || 0; },
    setPose(p) { if (POSE[p]) { pref = p; idleT = 0; if (p === 'sleep' && clip && clip.idle) end(); } },
    /** 혼자 놀기(핥기·하품·두리번)를 켜고 끔: 동화 장면에서는 끔 */
    setIdle(on) { alone = !!on; if (!on && clip && clip.idle) end(); },
    /** 배낭 보이기/감추기 */
    setPack(on) { packP.visible = !!on; },
    /** 월드 좌표를 바라봄. null 이면 해제 */
    lookAt(v) { look = v ? lookV.copy(v) : null; },
    setMouth(o) { mouthTo = clamp(+o || 0, 0, 1); },
    /** 'happy'|'wave'|'surprise'|'sniff'|'sad' (+ 'lick'|'yawn'|'look'). 끝나면(또는 끊기면) resolve */
    play(n) { return CLIPS[n] ? start(n) : Promise.resolve(); },
    dispose() { if (clip) end(); group.removeFromParent(); skel.dispose(); [furM, eyeM, clothM, blob.material.map, blob.material, blob.geometry, S.fur, S.cloth, S.eyes, S.knit].forEach(o => o.dispose()); [nose, pack].forEach(g => g.traverse(m => m.geometry && m.geometry.dispose())); },
  };
}
