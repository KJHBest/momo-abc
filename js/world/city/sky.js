/* =========================================================
   sky: 하늘·빛·안개·날씨 + 뉴욕 스카이라인 + 지도 밖 건물 골짜기
   - 하늘/스카이라인은 톤매핑을 거치지 않고 테마의 #색 그대로 화면에 나옵니다 (안개색과 정확히 이어짐)
   - sun: 그림자 틀이 info.focus 를 따라가며 텍셀 단위로만 움직임 (그림자 떨림 없음)
   - T.vista 랜드마크는 정북쪽, 남북으로 뻗은 길이 있으면 그 길 한가운데에 서 있습니다
   ========================================================= */
import { THREE, rng } from '../kit.js';
import { makeEnv } from '../env.js';
import { noiseTex, leafShape, LEAF_IX } from './street.js';

const TILE = 4, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), mul = (a, k) => a.map((v, i) => v * (Array.isArray(k) ? k[i] : k));
const V = (h) => new THREE.Vector3(...hex(h));

/* ---------- 동네별 빛 (T.sun.dir 을 여기서 다시 조율) ----------
   골목은 폭 8m, 건물은 10~17m. 해를 남쪽 뒤에서 높게 두면 북쪽 벽이 환하고 그림자는 대각선으로 떨어짐 */
const MOOD = {
  village: { dir: [.3, 1, .5], i: 4.1, c: '#ffeccb', hemi: 1.05, env: .5, sil: '#7d9cc0', lit: '#fff0d6', shade: '#a9c0dd', win: '#ffd98a', cloud: ['#ffffff', '#b9d3ee'], cover: 1, shaft: '#fff0c8' },
  soho: { sky: { top: '#4b7ccd', mid: '#c3aed6', low: '#ffd59c' }, fog: '#fdd3ae', hs: '#c4c2f2', hg: '#cf9a7c', dir: [.32, 1, .54], i: 4.7, c: '#ffb765', hemi: 1.0, env: .5, sil: '#c98a86', lit: '#ffd9a0', shade: '#a8788e', win: '#ffd07a', cloud: ['#fff2d8', '#f0a58a'], cover: 1, shaft: '#ffc678' },
  alphabet: { dir: [-.3, 1, .5], i: 4.0, c: '#fff3dc', hemi: 1.1, env: .55, sil: '#6fa3cf', lit: '#ffffff', shade: '#9cc3e6', win: '#ffe29a', cloud: ['#ffffff', '#a9d4f6'], cover: 1.1, shaft: '#fff6d8' },
  dumbo: { dir: [.3, 1, .52], i: 4.1, c: '#ffeccd', hemi: 1.05, env: .5, sil: '#7f9cc2', lit: '#fff0dc', shade: '#a2b8d6', win: '#ffd98a', cloud: ['#ffffff', '#b4cbe8'], cover: 1, shaft: '#ffefc8' },
  autumn: { hs: '#dfe2f4', dir: [.32, 1, .52], i: 4.4, c: '#ffcf8e', hemi: 1.0, env: .5, sil: '#a99aa6', lit: '#ffe6bb', shade: '#a79cae', win: '#ffd07a', cloud: ['#fffaee', '#d6c3bd'], cover: .9, shaft: '#ffd694' },
  chinatown: { hs: '#b4a4f2', far: 195, dir: [.34, 1, .54], i: 3.0, c: '#ff9c72', hemi: 1.35, env: .6, sil: '#7a4f92', lit: '#ff9f8a', shade: '#5c4390', win: '#ffcf70', cloud: ['#ffc6a4', '#a25a9c'], cover: 1, shaft: null },
  broadway: { hs: '#9a9cff', hg: '#d08a86', far: 215, dir: [-.3, 1, .5], i: 1.6, c: '#a9b8ff', hemi: 1.6, env: .75, sil: '#3b3a8c', lit: '#7a72d8', shade: '#2c2c74', win: '#ffd884', cloud: ['#8a6fd0', '#3b3590'], cover: .8, shaft: null, moon: 1 },
  snow: { far: 180, sky: { top: '#3d5fb0', mid: '#87a3e0', low: '#f8cdd6' }, fog: '#b3c4e6', exp: .98, dir: [.32, 1, .5], i: 2.1, c: '#ffd2b0', hemi: .85, env: .45, sil: '#93aad4', lit: '#ffeeea', shade: '#8ba2ce', win: '#ffd58a', cloud: ['#ffffff', '#b4c6e8'], cover: 1.2, shaft: null },
};

/* ---------- 하늘색 공용 함수 ---------- */
const SKY = /* glsl */`
uniform vec3 uTop, uMid, uLow, uFog, uSunD, uSunC; uniform float uNight;
vec3 skyCol(vec3 d){
  float h = d.y; vec3 c = mix(uLow, uMid, smoothstep(.03, .2, h)); c = mix(c, uTop, smoothstep(.13, .62, h));
  c = mix(uFog, c, smoothstep(-.02, .085, h));
  float s = max(dot(d, uSunD), 0.); c += uSunC * (pow(s, 5.) * .16 + pow(s, 40.) * .22) * (1. - uNight * .8);
  return c;
}
float dith(){ return (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; }
// c = 화면에 보일 sRGB 색. 후처리(렌더 타깃)로 그릴 때는 톤매핑을 거꾸로 풀어 비슷한 색이 되게 함
vec4 fin(vec3 c, float a){
  c = clamp(c, 0., 1.) + dith();
#ifndef TONE_MAPPING
  c = pow(max(c, 0.), vec3(2.2)); c = min(c, .92); c = (.6 * c) * (.03 + c * .9 + c * c * .8) / (1.02 - c * c * .75) * 1.25 + c * .25;
#endif
  return vec4(c, a);
}`;

/* ---------- 텍스처 ---------- */
const cache = {};
function winTex() { // 먼 건물의 아주 작은 창문: R 켜짐, G 창 자리, B 색조
  if (cache.win) return cache.win;
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'), q = rng('far-win'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const on = q() < .5; g.fillStyle = `rgb(${on ? q.range(130, 255) | 0 : 0},255,${q() < .25 ? 255 : 0})`; g.fillRect(x * 16 + 4, y * 16 + 3, 8, 10); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.userData.shared = true; return cache.win = t;
}
function facadeTex() { // 지도 밖 건물 외벽 (8×8 칸): 색 + (R 켜진 창, G 벽돌 자리)
  if (cache.fac) return cache.fac;
  const S = 1024, P = 128, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return [c, c.getContext('2d')]; }, [C, g] = mk(), [E, e] = mk(), q = rng('facade');
  g.fillStyle = '#f0ebe6'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 8) for (let x = (y / 8 % 2) * 10; x < S; x += 20) { const v = 222 + q() * 33 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 18.5, 6.8); }
  e.fillStyle = '#00ff00'; e.fillRect(0, 0, S, S);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const x = c * P, y = r * P, X = x + 34, Y = y + 22, W = 60, H = 80, lit = q() < .55, col = q.pick(['#ffd48a', '#ffc070', '#ffe2a8', '#ffdf9a', '#a8dcff']);
    g.fillStyle = 'rgba(60,40,40,.28)'; g.fillRect(X - 5, Y - 4, W + 12, H + 16);
    e.fillStyle = '#000000'; e.fillRect(X - 9, Y - 15, W + 18, H + 26);
    g.fillStyle = '#f4e8d6'; g.fillRect(X - 9, Y - 15, W + 18, 13); g.fillRect(X - 9, Y + H, W + 18, 9); g.fillRect(X - 5, Y - 3, W + 10, H + 4); g.fillStyle = '#cdbba4'; g.fillRect(X - 9, Y - 4, W + 18, 3); g.fillRect(X - 9, Y + H + 8, W + 18, 3);
    const gr = g.createLinearGradient(X, Y, X + W * .4, Y + H); gr.addColorStop(0, '#6d93b2'); gr.addColorStop(.5, '#4a6a88'); gr.addColorStop(1, '#3c5672'); g.fillStyle = gr; g.fillRect(X, Y, W, H);
    g.fillStyle = 'rgba(230,245,255,.28)'; g.beginPath(); g.moveTo(X + 8, Y + H); g.lineTo(X + 34, Y); g.lineTo(X + 48, Y); g.lineTo(X + 22, Y + H); g.fill();
    if (q() < .5) { g.fillStyle = q.pick(['#f6ead8', '#ffd9c4', '#dfeaf2']); g.fillRect(X, Y, W, q.range(12, 36)); }
    if (lit) { e.fillStyle = '#ff0000'; e.fillRect(X, Y, W, H); const k = e.createLinearGradient(0, Y, 0, Y + H); k.addColorStop(0, 'rgba(0,0,0,.05)'); k.addColorStop(1, 'rgba(0,0,0,.45)'); e.fillStyle = k; e.fillRect(X, Y, W, H); }
    g.fillStyle = '#fbf3e4'; g.fillRect(X, Y + H / 2 - 3, W, 6); g.fillRect(X + W / 2 - 2, Y, 4, H); e.fillStyle = '#000'; e.fillRect(X, Y + H / 2 - 3, W, 6); e.fillRect(X + W / 2 - 2, Y, 4, H);
    if (q() < .16) { g.fillStyle = '#b9bcc2'; g.fillRect(X + 10, Y + H - 24, 40, 24); g.fillStyle = '#7f848c'; for (let i = 0; i < 4; i++) g.fillRect(X + 14, Y + H - 20 + i * 5, 32, 2); e.fillStyle = '#000'; e.fillRect(X + 10, Y + H - 24, 40, 24); }
    else if (q() < .3) { g.fillStyle = '#a4603c'; g.fillRect(X + 2, Y + H - 4, W - 4, 11); for (let i = 0; i < 9; i++) { g.fillStyle = q.pick(['#5f9c48', '#7bb556', '#ff8a9c', '#ffd25a']); g.beginPath(); g.arc(X + 6 + i * 6, Y + H - 6 - q() * 6, 5, 0, TAU); g.fill(); } }
  }
  const t = (c, s) => { const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; if (s) x.colorSpace = THREE.SRGBColorSpace; x.userData.shared = true; return x; };
  return cache.fac = { col: t(C, true), mask: t(E, false) };
}
function cloudTex() { // 뭉게구름 6종 (2×3 칸): 공들을 부드럽게 녹여 붙인 높이맵에 빛을 비춤. R 밝기, A 모양
  if (cache.cloud) return cache.cloud;
  const CW = 288, CH = 144, W = CW * 2, H = CH * 3, out = new Uint8Array(W * H * 4), q = rng('clouds-7'), nz = noiseTex().image.data, N = (x, y, c) => nz[(((y | 0) & 255) * 256 + ((x | 0) & 255)) * 4 + c] / 255, Z = new Float32Array(CW * CH), A = new Float32Array(CW * CH);
  for (let k = 0; k < 6; k++) {
    const ox = (k % 2) * CW, oy = (2 - Math.floor(k / 2)) * CH, base = 34, puffs = [], n = 6 + k % 3, peak = q.range(.32, .68);
    for (let i = 0; i < n; i++) { const u = (i + .5) / n, h = Math.exp(-Math.pow((u - peak) / .24, 2)), r = 14 + h * 21 + q() * 5, x = 44 + u * 200, y = base + r * .55 + h * 26; puffs.push([x, y, 0, r]); for (let j = 0; j < 4; j++) { const a = q() * Math.PI, rr = r * q.range(.4, .66); puffs.push([x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .75, r * q.range(-.1, .55), rr]); } }
    Z.fill(-60); A.fill(0);
    for (const [px, py, pz, r] of puffs) { const R = r * 1.12; for (let y = Math.max(0, py - R | 0); y < Math.min(CH, py + R + 1); y++) for (let x = Math.max(0, px - R | 0); x < Math.min(CW, px + R + 1); x++) { const w = (N(x * 1.1 + ox, y * 1.1 + oy, 1) - .5) * 7, dx = x - px, dy = y - py, d = Math.hypot(dx, dy) - w * .55; if (d > r) continue; const i = y * CW + x, z = pz + Math.sqrt(Math.max(0, r * r - d * d)) + w * .5, m = Z[i], g = clamp(.5 + (z - m) / 26, 0, 1); Z[i] = m + (z - m) * g + 13 * g * (1 - g); A[i] = Math.max(A[i], clamp((r - d) / (r * .2 + 2), 0, 1)); } }
    for (let y = 1; y < CH - 1; y++) for (let x = 1; x < CW - 1; x++) { const i = y * CW + x, o = ((y + oy) * W + x + ox) * 4; let a = A[i]; a *= clamp((y - base + 9 + (N(x, y, 1) - .5) * 10) / 13, 0, 1); if (a <= 0) { out[o] = out[o + 1] = out[o + 2] = 190; continue; }
      let gx = 0, gy = 0; for (const s of [2, 4, 8]) { const l = Z[y * CW + Math.max(0, x - s)], r = Z[y * CW + Math.min(CW - 1, x + s)], t = Z[Math.min(CH - 1, y + s) * CW + x], b = Z[Math.max(0, y - s) * CW + x], c = Z[i], f = (v) => v < -20 ? c - 5 : v; gx += (f(l) - f(r)) / (2 * s); gy += (f(b) - f(t)) / (2 * s); }
      gx /= 3; gy /= 3; const l = 1 / Math.sqrt(gx * gx + gy * gy + 1), dif = clamp((gx * -.42 + gy * .78 + .5) * l, -.4, 1), v = clamp(.38 + dif * .46 + (y - base) / CH * .34, 0, 1) * 255; out[o] = out[o + 1] = out[o + 2] = v; out[o + 3] = a * a * (3 - 2 * a) * 255; }
  }
  const t = new THREE.DataTexture(out, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.userData.shared = true; return cache.cloud = t;
}

/* ---------- 멀리 있는 도시: 빛을 미리 칠한 도형 모으기 ---------- */
class Far {
  constructor(m, sun) { this.p = []; this.c = []; this.t = []; this.d = []; this.i = []; this.n = 0; this.m = m; this.S = sun; this.M = null; }
  sh(col, nx, ny, nz) { const s = clamp(nx * this.S[0] + ny * this.S[1] + nz * this.S[2], -1, 1), k = clamp(s * .75 + .42, 0, 1); return mix(mul(mix(col, this.m.shade, .5), .86), mix(col, this.m.lit, .52), k); }
  poly(pts, col, k, win = 0, uv) { // 볼록 다각형 (반시계), 평면 음영
    if (this.M) pts = pts.map(p => this.M(p));
    const [a, b, c] = pts, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    const s = this.sh(col, ...n), b0 = this.n; pts.forEach((p, i) => { this.p.push(...p); this.c.push(...s); const w = uv ? uv[i] : [0, 0]; this.t.push(w[0], w[1]); this.d.push(k, win); this.n++; });
    for (let i = 1; i < pts.length - 1; i++) this.i.push(b0, b0 + i, b0 + i + 1);
  }
  /** n각 기둥/뿔대: r0(아래)·r1(위) 는 [반폭x, 반폭z] */
  prism(x, y, z, r0, r1, h, n, col, k, win = 0, rot = 0) {
    const A = (i, r, Y) => { const a = (i + .5) / n * TAU + rot, q = n === 4 ? Math.SQRT2 : 1; return [x + Math.cos(a) * r[0] * q, Y, z + Math.sin(a) * r[1] * q]; }, uw = 1 / 13, uh = 1 / 36;
    for (let i = 0; i < n; i++) { const a = A(i, r0, y), b = A(i + 1, r0, y), c = A(i + 1, r1, y + h), d = A(i, r1, y + h), w = Math.hypot(a[0] - b[0], a[2] - b[2]), o = ((x * 7 + z * 3 + i * 5) | 0) / 8; const uv = [[o + w * uw, y * uh], [o, y * uh], [o, (y + h) * uh], [o + w * uw, (y + h) * uh]]; if (r1[0] + r1[1] < .02) this.poly([b, a, d], col, k, win, uv); else this.poly([b, a, d, c], col, k, win, uv); }
    if (r1[0] > .02 && r1[1] > .02) this.poly(Array.from({ length: n }, (_, i) => A(n - 1 - i, r1, y + h)), col, k);
  }
  box(x, y, z, w, h, d, col, k, win = 0) { this.prism(x, y, z, [w / 2, d / 2], [w / 2, d / 2], h, 4, col, k, win); }
  bar(a, b, t, col, k) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), u = d.map(v => v / l); let s = [-u[1], u[0], 0]; if (Math.hypot(...s) < .01) s = [1, 0, 0]; const m = Math.hypot(...s); s = s.map(v => v / m * t / 2); const f = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]]; const P = (o, i, j) => o.map((v, q) => v + s[q] * i + f[q] * j); for (const [i, j, i2, j2] of [[1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1], [1, -1, 1, 1]]) this.poly([P(a, i, j), P(b, i, j), P(b, i2, j2), P(a, i2, j2)], col, k); }
  /** (r, y) 앞면 실루엣을 z 두께로 밀어낸 판 */
  slab(pts, z0, z1, col, k, x = 0, y = 0, z = 0, turn = 0) { const T = (u, v, w) => turn ? [x + w, y + v, z - u] : [x + u, y + v, z + w], c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]); for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; this.poly([T(a[0], a[1], z1), T(a[0], a[1], z0), T(b[0], b[1], z0), T(b[0], b[1], z1)], col, k); this.poly([T(c[0], c[1], z1), T(a[0], a[1], z1), T(b[0], b[1], z1)], col, k); this.poly([T(c[0], c[1], z0), T(b[0], b[1], z0), T(a[0], a[1], z0)], col, k); } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(this.d, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/* ---------- 랜드마크 (높이 ≈ 70, 원점 = 바닥 가운데) ---------- */
const HERO = {
  empire(f, k, n) {
    const c = hex('#e9d6bb'), rib = hex('#f7ead2'), s = hex('#c4ccd6');
    f.box(0, 0, 0, 38, 11, 26, c, k, 1); f.box(0, 11, 0, 29, 9, 20, c, k, 1); f.box(0, 20, 0, 22, 4, 17, c, k, 1);
    f.box(0, 24, 0, 18, 27, 14, c, k, 1); f.box(0, 24, 0, 11, 30.5, 16, c, k, 1); f.box(0, 24, 0, 20, 23, 9, c, k, 1); f.box(0, 51, 0, 13.5, 4.5, 11, c, k, 1);
    for (const x of [-9, -5.5, 5.5, 9]) f.box(x, 24, 0, .9, x * x > 50 ? 25 : 32, x * x > 50 ? 14.6 : 16.6, rib, k);
    for (const x of [-2, 2]) f.box(x, 24, 0, .55, 32, 16.6, rib, k);
    f.box(0, 55.5, 0, 9.5, 2.2, 8.5, rib, k); f.box(0, 57.7, 0, 7, 1.8, 6.6, c, k); f.prism(0, 59.5, 0, [2.5, 2.5], [2, 2], 6.2, 8, s, k); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; f.box(Math.cos(a) * 2.5, 59.5, Math.sin(a) * 2.5, 1, 4.8, 1, rib, k); }
    f.prism(0, 65.7, 0, [2.3, 2.3], [.6, .6], 2.2, 8, rib, k); f.prism(0, 67.9, 0, [.42, .42], [.08, .08], 9, 6, s, k);
    if (n > .4) { const gl = [1, .62, .78]; f.glow([[-6.3, 55.6, 4.5], [6.3, 55.6, 4.5], [4.8, 57.6, 4.5], [-4.8, 57.6, 4.5]], gl); for (const x of [-1.3, 0, 1.3]) f.glow([[x - .3, 60, 2.8], [x + .3, 60, 2.8], [x + .3, 65, 2.4], [x - .3, 65, 2.4]], [1, .92, .8]); f.glow([[-.5, 76, .4], [.5, 76, .4], [.5, 77, .4], [-.5, 77, .4]], [1, .35, .35]); }
  },
  chrysler(f, k, n) {
    const c = hex('#ecdfd0'), d = hex('#9aa4b4'), s = hex('#dfe9f4'), w = n > .3 ? [1, .92, .62] : hex('#6f8cb0');
    f.box(0, 0, 0, 34, 12, 26, c, k, 1); f.box(0, 12, 0, 25, 9, 20, c, k, 1); f.box(0, 21, 0, 15, 25, 15, c, k, 1); f.box(0, 21, 0, 5.4, 26, 15.7, d, k, 1); f.box(0, 21, 0, 15.7, 26, 5.4, d, k, 1);
    f.box(0, 46, 0, 16.2, 1.1, 16.2, s, k); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) f.prism(x * 8.4, 45.6, z * 8.4, [1, 1], [.1, .1], 2.6, 4, s, k); f.box(0, 47, 0, 12.6, 3, 12.6, c, k, 1);
    for (let i = 0; i < 6; i++) { // 겹겹이 쌓인 해바라기 아치
      const r = 6.3 - i * .98, y = 49.4 + i * 2.55, H = r * 1.5, t = 6.4 - i * .98, pts = [[r, 0]]; for (let j = 1; j < 12; j++) { const a = j / 12 * Math.PI; pts.push([Math.cos(a) * r, Math.sin(a) * H]); } pts.push([-r, 0]);
      const cc = mix(s, d, i % 2 * .28); f.slab(pts, -t, t, cc, k, 0, y, 0); f.slab(pts, -t, t, cc, k, 0, y, 0, 1);
      const m = Math.max(3, 7 - i); for (let j = 0; j < m; j++) { const a = Math.PI * (j + .5) / m, h = .13 + .03 * i, P = (e, q) => [Math.cos(e) * r * q, y + Math.sin(e) * H * q]; const A = P(a - h, .72), B = P(a + h, .72), C2 = P(a, .95); for (const [zz, tr] of [[t + .06, 0], [t + .06, 1]]) { const Q = p => tr ? [zz, p[1], -p[0]] : [p[0], p[1], zz]; f.glow([Q(A), Q(C2), Q(B)], w, n > .3 ? 0 : k); } }
    }
    f.prism(0, 65.5, 0, [1.5, 1.5], [.45, .45], 6, 8, s, k); f.prism(0, 71.5, 0, [.45, .45], [.05, .05], 9, 6, s, k);
  },
  wtc(f, k, n) { // 모서리를 깎아 올린 유리 탑
    const g1 = hex('#a9cbe6'), g2 = hex('#e4f1fb'), y0 = 8, y1 = 62, a = 9.4, b = 6.4 * Math.SQRT2; f.box(0, 0, 0, 20, y0, 20, hex('#dfe8f0'), k, 1);
    const B = [[-a, -a], [a, -a], [a, a], [-a, a]], T = [[0, -b], [b, 0], [0, b], [-b, 0]]; // T[i] 는 B[i]-B[i+1] 변 가운데 위
    for (let i = 0; i < 4; i++) { const p = B[i], q = B[(i + 1) % 4], t = T[i], u = T[(i + 3) % 4], P = (v, y) => [v[0], y, v[1]], uv = [[0, 0], [1.5, 0], [.75, 1.5]]; f.poly([P(q, y0), P(p, y0), P(t, y1)], i % 2 ? g1 : g2, k, .8, uv); f.poly([P(p, y0), P(u, y1), P(t, y1)], i % 2 ? g2 : mix(g1, g2, .35), k, .5, uv); }
    f.poly([...T].reverse().map(v => [v[0], y1, v[1]]), g2, k); f.box(0, y1 - 1, 0, 9.6, 2.2, 9.6, hex('#eef6fc'), k); f.prism(0, 63, 0, [4.4, 4.4], [4.4, 4.4], .8, 12, g2, k); f.prism(0, 63.8, 0, [1, 1], [.7, .7], 6, 8, g2, k); f.prism(0, 69.8, 0, [.6, .6], [.05, .05], 12, 6, g2, k);
    if (n > .2) { f.glow([[-4.4, 62.2, 4.9], [4.4, 62.2, 4.9], [4.4, 62.9, 4.9], [-4.4, 62.9, 4.9]], [.7, .9, 1]); f.glow([[-.6, 80, .4], [.6, 80, .4], [.6, 81.2, .4], [-.6, 81.2, .4]], [1, .5, .5]); }
  },
  bridge(f, k, n) { // 뾰족 아치 돌탑 + 케이블
    const st = hex('#d9b99a'), st2 = hex('#efd8bb'), cb = hex('#f3ead9'), dk = hex('#8c6a58');
    const tower = (X) => { const M = f.M, w = 11, D = 4.4; f.M = p => M([p[0] + X, p[1], p[2]]);
      // 기둥 3개 + 뾰족 아치 두 개
      for (const [x, ww] of [[-9, 4.4], [0, 3.6], [9, 4.4]]) { f.box(x, 0, 0, ww, 34, D * 2, st, k); f.box(x, 0, 0, ww + 1.4, 13, D * 2 + 1.6, st, k); f.box(x, 0, 0, ww * .5, 36, D * 2 + 1.1, st2, k); }
      for (const s of [-1, 1]) { const x0 = s < 0 ? -6.8 : 1.8, x1 = s < 0 ? -1.8 : 6.8, mx = (x0 + x1) / 2, N = 7; for (const z of [D, -D]) for (let i = 0; i < N; i++) for (const e of [0, 1]) { const u = i / N, v = (i + 1) / N, X0 = e ? x1 : x0, Yc = t => 27 + 7 * Math.sin(Math.acos(1 - t)), Xc = t => X0 + (mx - X0) * t; const Q = [[Xc(u), Yc(u), z], [Xc(v), Yc(v), z], [Xc(v), 36.5, z], [Xc(u), 36.5, z]]; f.poly((e ? 1 : 0) ^ (z < 0 ? 1 : 0) ? Q.reverse() : Q, st, k); const I = [[Xc(u), Yc(u), -D], [Xc(u), Yc(u), D], [Xc(v), Yc(v), D], [Xc(v), Yc(v), -D]]; f.poly(e ? I : I.reverse(), dk, k); } }
      f.box(0, 36, 0, w * 2 + .6, 5, D * 2 + .4, st, k); f.box(0, 41, 0, w * 2 + 3, 1.3, D * 2 + 2.6, st2, k); f.box(0, 42.3, 0, w * 2 + 1.4, 1.7, D * 2 + 1, st, k); f.box(0, 34.6, 0, w * 2 + 1.6, .9, D * 2 + 1.4, st2, k); f.box(0, 13, 0, w * 2 + 2.6, 1.2, D * 2 + 3, st2, k);
      f.bar([0, 44, 0], [0, 53, 0], .35, cb, k); f.poly([[.2, 52.8, 0], [.2, 48.6, 0], [3.6, 48.2, .8], [6.8, 48.9, 0], [6.8, 53, 0], [3.6, 52.3, .8]].reverse(), hex('#ff8a4a'), k * .6); f.poly([[.2, 52.8, 0], [.2, 48.6, 0], [3.6, 48.2, .8], [6.8, 48.9, 0], [6.8, 53, 0], [3.6, 52.3, .8]], hex('#ff8a4a'), k * .6);
      f.M = M; };
    const span = 104, deck = 14.2; tower(0); tower(span); tower(-span);
    f.box(0, deck, 0, span * 3.2, 1.5, 9.2, hex('#b98d78'), k); f.box(0, deck + 1.5, 4.5, span * 3.2, .9, .3, cb, k);
    const cab = (x) => { const u = ((x / span) % 1 + 1) % 1; return 18 + 24.4 * Math.pow(Math.abs(u - .5) * 2, 2); };
    for (const z of [-4.2, 4.2]) { let p = null; for (let i = -40; i <= 40; i++) { const x = i * 3.9, c = [x, cab(x), z]; if (p) f.bar(p, c, .75, cb, k); p = c; if (i % 1 === 0 && cab(x) > deck + 3) f.bar([x, deck + 1, z], [x, cab(x), z], .2, cb, k); } }
    for (const X of [-span, 0, span]) for (const s of [-1, 1]) for (let i = 1; i < 9; i++) f.bar([X + s * 1.5, 41, 4.4], [X + s * (6 + i * 4.6), deck + 1.4, 4.4], .2, cb, k);
    if (n > .2) for (let i = -30; i <= 30; i++) f.glow([[i * 5.2 - .3, cab(i * 5.2) + .4, 4.6], [i * 5.2 + .3, cab(i * 5.2) + .4, 4.6], [i * 5.2, cab(i * 5.2) + 1.1, 4.6]], [1, .9, .6]);
  },
};
Far.prototype.glow = function (pts, col, k = 0) { if (this.M) pts = pts.map(p => this.M(p)); const b = this.n; pts.forEach(p => { this.p.push(...p); this.c.push(...col); this.t.push(0, 0); this.d.push(k * .8, 0); this.n++; }); for (let i = 1; i < pts.length - 1; i++) this.i.push(b, b + i, b + i + 1); };

function skyline(m, q, cx, cz, hero, n) {
  const f = new Far({ lit: hex(m.lit), shade: hex(m.shade) }, m.sunN), base = hex(m.sil), warm = [hex('#c98f78'), hex('#d8b796'), hex('#b0a4b4'), hex('#93a9c4')];
  const ang = (x, z) => Math.atan2(x - cx, -(z - cz)), HA = hero ? Math.atan2(hero.x - cx, -(hero.z - cz)) : 0;
  for (const [R0, R1, h0, h1, k, cnt, wid] of [[330, 372, 58, 112, .74, 60, 26], [245, 285, 34, 78, .55, 56, 22], [172, 200, 20, 42, .34, 58, 17]]) {
    for (let i = 0; i < cnt; i++) {
      const a = (i + q.range(-.3, .3)) / cnt * TAU, R = q.range(R0, R1), x = cx + Math.sin(a) * R, z = cz - Math.cos(a) * R; let dA = Math.abs(Math.atan2(Math.sin(a - HA), Math.cos(a - HA)));
      if (hero && dA < (k < .6 ? .2 : .09)) continue; const clump = .62 + .38 * Math.sin(a * 5 + 1.3) * Math.sin(a * 2 + .4), h = q.range(h0, h1) * (.55 + .65 * clump), w = wid * q.range(.55, 1), d = w * q.range(.7, 1), c = mix(base, q.pick(warm), .42), s = q(), M = f.M;
      const ca = Math.cos(-a), sa = Math.sin(-a); f.M = p => [x + p[0] * ca + p[2] * sa, p[1], z - p[0] * sa + p[2] * ca];
      if (s < .26) { f.box(0, 0, 0, w, h, d, c, k, 1); if (k < .4 || q() < .4) { f.prism(w * .2, h + 1.4, 0, [1.7, 1.7], [1.7, 1.7], 3.2, 8, c, k); f.prism(w * .2, h + 4.6, 0, [2, 2], [.1, .1], 1.6, 8, c, k); f.box(w * .2, h, 0, 2.2, 1.5, 2.2, c, k); } else f.box(0, h, 0, w * .4, 3, d * .4, c, k); }
      else if (s < .6) { f.box(0, 0, 0, w, h * .55, d, c, k, 1); f.box(0, h * .55, 0, w * .74, h * .25, d * .74, c, k, 1); f.box(0, h * .8, 0, w * .48, h * .2, d * .48, c, k, 1); if (q() < .5) f.prism(0, h, 0, [.8, .8], [.05, .05], h * .2, 4, c, k); }
      else if (s < .76) { f.box(0, 0, 0, w * .8, h * .86, d * .8, c, k, 1); f.prism(0, h * .86, 0, [w * .4, d * .4], [w * .04, d * .04], h * .2, 4, mix(c, hex('#8fc4b4'), .4), k); f.prism(0, h * 1.06, 0, [.5, .5], [.05, .05], h * .09, 4, c, k); }
      else if (s < .88) { f.prism(0, 0, 0, [w * .4, d * .4], [w * .4, d * .4], h, 8, c, k, 1); f.prism(0, h, 0, [w * .34, d * .34], [w * .05, d * .05], h * .1, 8, c, k); }
      else { f.box(0, 0, 0, w * .9, h * .92, d, c, k, 1); f.poly([[-w * .45, h * .92, d / 2], [w * .45, h * .92, d / 2], [w * .45, h * 1.12, d / 2]], c, k); f.poly([[-w * .45, h * .92, d / 2], [w * .45, h * 1.12, d / 2], [w * .45, h * 1.12, -d / 2], [-w * .45, h * .92, -d / 2]], c, k); }
      f.M = M;
    }
  }
  if (hero) for (const h of [hero, ...(hero.more || [])]) { const C = Math.cos(h.r || 0), S = Math.sin(h.r || 0), s = h.s || 1; f.M = p => [h.x + (p[0] * C + p[2] * S) * s, p[1] * s, h.z + (-p[0] * S + p[2] * C) * s]; HERO[h.k](f, h.haze, n); f.M = null; }
  return f.geo();
}

/* ---------- 지도 밖 건물 골짜기 ---------- */
class Blocks {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.i = []; this.k = 0; }
  quad(a, b, c, d, n, col, uv) { [a, b, c, d].forEach((p, i) => { this.p.push(...p); this.n.push(...n); this.c.push(...col); const u = uv ? uv[i] : [-9, -9]; this.t.push(u[0], u[1]); }); this.i.push(this.k, this.k + 1, this.k + 2, this.k, this.k + 2, this.k + 3); this.k += 4; }
  /** 상자. win = 창문 무늬, lit = 빛나는 판 */
  box(x0, y0, z0, x1, y1, z1, col, win, lit) {
    const U = 1 / 19.2, W = 1 / 25.6, o = win ? (((Math.round(x0 + z0) % 8) + 8) % 8) * .125 : 0, uv = (w) => win ? [[o, y0 * W], [o + w * U, y0 * W], [o + w * U, y1 * W], [o, y1 * W]] : lit ? [[-9, -8], [-9, -8], [-9, -8], [-9, -8]] : null;
    const snap = (w) => Math.max(1, Math.round(w / 2.4)) * 2.4, wx = snap(x1 - x0), wz = snap(z1 - z0);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col, uv(wx)); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], col, uv(wx));
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], col, uv(wz)); this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col, uv(wz));
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], win ? [.5, .47, .46] : col);
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
function canyon(L, T, q) {
  const b = new Blocks(), X0 = L.x0, Z0 = L.z0, X1 = X0 + L.cols * TILE, Z1 = Z0 + L.rows * TILE, lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const walls = T.walls.map(lin), trims = T.trim.map(lin), awn = T.awn.map(lin), snow = T.snow ? [.9, .94, 1] : null, glass = lin(T.night > .4 ? '#ffc36a' : '#8fb0c4');
  // 건물 하나. A 축 = 길 방향, fronts = 길을 보는 면 (-1: 작은 쪽, 1: 큰 쪽)
  const house = (ax, a0, a1, c0, c1, h, fronts, near) => {
    const P = (a, c) => ax === 'x' ? [a, c] : [c, a], B = (a, y, c, a2, y2, c2, col, win, lit) => { const p = P(a, c), r = P(a2, c2); b.box(Math.min(p[0], r[0]), y, Math.min(p[1], r[1]), Math.max(p[0], r[0]), y2, Math.max(p[1], r[1]), col, win, lit); };
    const col = q.pick(walls).map(v => v * q.range(.85, 1.12)), tr = q.pick(trims); B(a0, 0, c0, a1, h, c1, col, true);
    B(a0 - .05, h - .5, c0 - .5, a1 + .05, h + .35, c1 + .5, tr); B(a0, h - .95, c0 - .22, a1, h - .5, c1 + .22, tr.map(v => v * .82)); if (snow) B(a0, h + .35, c0 - .5, a1, h + .6, c1 + .5, snow);
    if (near) for (const s of fronts) { const c = s < 0 ? c0 : c1, w = a1 - a0; B(a0, 0, c, a1, 3.5, c + s * .28, tr); B(a0, 3.3, c, a1, 3.75, c + s * .5, tr.map(v => v * .8));
      const n = Math.max(1, Math.round(w / 4)); for (let i = 0; i < n; i++) { const u0 = a0 + (i + .12) * w / n, u1 = a0 + (i + .88) * w / n; B(u0, .5, c + s * .1, u1, 2.9, c + s * .33, glass, false, T.night > .4); const ac = q.pick(awn); // 차양
        const p0 = P(u0 - .15, c + s * .3), p1 = P(u1 + .15, c + s * .3), p2 = P(u1 + .15, c + s * 1.25), p3 = P(u0 - .15, c + s * 1.25), nn = ax === 'x' ? [0, .8, s * .6] : [s * .6, .8, 0], Q = [[p0[0], 3.2, p0[1]], [p1[0], 3.2, p1[1]], [p2[0], 2.6, p2[1]], [p3[0], 2.6, p3[1]]]; const flip = (ax === 'x') === (s > 0); flip ? b.quad(Q[3], Q[2], Q[1], Q[0], nn, snow || ac) : b.quad(Q[0], Q[1], Q[2], Q[3], nn, snow || ac); B(u0 - .15, 2.35, c + s * 1.22, u1 + .15, 2.62, c + s * 1.27, ac); } }
    if (q() < .5) { const a = q.range(a0 + 2, a1 - 2), c = (c0 + c1) / 2 + q.range(-2, 2), w = lin('#a87850'), [x, z] = P(a, c); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(x + i * .8 - .1, h, z + j * .8 - .1, x + i * .8 + .1, h + 2, z + j * .8 + .1, [.2, .18, .18]); const N = 10, R = 1.35; for (let i = 0; i < N; i++) { const u = i / N * TAU, v = (i + 1) / N * TAU, A = [x + Math.cos(u) * R, z + Math.sin(u) * R], C = [x + Math.cos(v) * R, z + Math.sin(v) * R], m = (u + v) / 2; b.quad([C[0], h + 1.9, C[1]], [A[0], h + 1.9, A[1]], [A[0], h + 4.4, A[1]], [C[0], h + 4.4, C[1]], [Math.cos(m), 0, Math.sin(m)], w.map(k => k * (i % 2 ? 1 : .86))); const O = (e) => [x + (e[0] - x) * 1.12, h + 4.35, z + (e[1] - z) * 1.12]; b.quad(O(C), O(A), [x, h + 5.7, z], [x, h + 5.7, z], [Math.cos(m) * .7, .7, Math.sin(m) * .7], snow || lin('#6d4c3a')); } }
    else { const a = q.range(a0 + 1.5, a1 - 3); B(a, h, (c0 + c1) / 2 - 1.2, a + 2.4, h + 2.6, (c0 + c1) / 2 + 1.2, col); }
  };
  const side = (ax, dir, n, get, lo, edge) => { // 지도 한 변: 열린 칸을 피해 건물 줄
    const runs = []; let s = null; for (let i = 0; i <= n; i++) { const sol = i < n && get(i); if (sol && s === null) s = i; if (!sol && s !== null) { runs.push([lo + s * TILE, lo + i * TILE, s === 0, i === n]); s = null; } }
    const any = !(runs.length === 1 && runs[0][2] && runs[0][3]);
    for (const [a, c, first, last] of runs) {
      const rows = []; if (!any) rows.push([a, c, []]); else if (first || last) { const w = Math.min(c - a, 17); rows.push(first ? [c - w, c, [1]] : [a, a + w, [-1]]); } else if (c - a > 26) rows.push([a, a + 13, [-1]], [c - 13, c, [1]]); else rows.push([a, c, [-1, 1]]);
      if (any) for (const [r0, r1, f] of rows) { let d = 0; while (d < 128) { const w = q.range(9, 15), h = 3.2 * Math.round(q.range(3.6, 6.6)) + (d > 60 ? 6.4 : 0) + .6, p = edge + dir * d, r = edge + dir * (d + w - .02); house(ax, Math.min(p, r), Math.max(p, r), r0, r1, h, f, d < 75); d += w; } }
      else for (let u = a; u < c - 6; ) { const w = q.range(11, 17), h = 3.2 * Math.round(q.range(4.5, 9)) + .6, o = edge + dir * q.range(1, 3); house(ax === 'x' ? 'z' : 'x', u, Math.min(c, u + w), Math.min(o, o + dir * 15), Math.max(o, o + dir * 15), h, [], false); u += w; }
    }
  };
  side('x', -1, L.rows, r => L.solid(0, r), Z0, X0); side('x', 1, L.rows, r => L.solid(L.cols - 1, r), Z0, X1);
  side('z', -1, L.cols, c => L.solid(c, 0), X0, Z0); side('z', 1, L.cols, c => L.solid(c, L.rows - 1), X0, Z1);
  return b.geo();
}

const envs = { r: null, m: {} };
/** WebGL 이 끊겼다 돌아오면 환경 반사 그림(렌더 타깃)이 비므로 저장해 둔 것을 버림. 다음에 refreshEnv() 가 새로 구움 */
export function resetEnvs() { envs.m = {}; envs.r = null; }

export async function create(ctx) {
  const { L, T, renderer, scene, quality } = ctx, hi = quality !== 'low', q = rng('sky:' + L.key), m = { ...(MOOD[T.id] || MOOD.village) }, K = { ...T.sky, ...m.sky }, FC = m.fog || T.fog.c;
  const group = new THREE.Group(); group.name = 'sky';
  const D = new THREE.Vector3(...m.dir).normalize(), night = T.night; m.sunN = [D.x, D.y, D.z];

  /* ----- 분위기 ----- */
  scene.background = new THREE.Color(FC); scene.fog = new THREE.Fog(FC, T.fog.near, m.far || Math.max(T.fog.far, 195)); renderer.toneMappingExposure = m.exp || T.exposure;
  const P35 = [D.x * 34, D.y * 34, D.z * 34], neon = T.id === 'broadway' || T.id === 'chinatown';
  // makeEnv 의 렌더 타깃은 밖에서 해제할 수 없어 동네마다 한 번만 만들고 재사용
  const bakeEnv = () => { if (envs.r !== renderer) { envs.r = renderer; envs.m = {}; } return envs.m[T.id] || (envs.m[T.id] = makeEnv(renderer, { sky: K.top, horizon: K.low, ground: T.hemi.ground, lights: neon
    ? [{ p: P35, s: [12, 12], c: T.sun.c, i: 3 }, { p: [-26, 9, 6], s: [8, 16], c: '#ff5fa8', i: 4.5 }, { p: [26, 10, -4], s: [8, 16], c: T.id === 'broadway' ? '#4fb8ff' : '#ffb04a', i: 4 }, { p: [0, 12, -30], s: [20, 7], c: '#ffd98a', i: 3 }]
    : [{ p: P35, s: [13, 13], c: m.c, i: 9 }, { p: [-24, 14, 8], s: [12, 16], c: '#dcecff', i: 2 }, { p: [4, 12, -30], s: [26, 8], c: K.low, i: 1.8 }] })); };
  let env = scene.environment = bakeEnv(); const refreshEnv = () => { env = scene.environment = bakeEnv(); }; scene.environmentIntensity = m.env;
  const hemi = new THREE.HemisphereLight(m.hs || T.hemi.sky, m.hg || T.hemi.ground, m.hemi); group.add(hemi);
  const sun = new THREE.DirectionalLight(m.c, m.i), SZ = hi ? 56 : 44, MP = hi ? 2048 : 1024; sun.castShadow = true; sun.shadow.mapSize.set(MP, MP); sun.shadow.radius = hi ? 2.2 : 1.6; sun.shadow.bias = -.0004; sun.shadow.normalBias = .045;
  Object.assign(sun.shadow.camera, { left: -SZ / 2, right: SZ / 2, top: SZ / 2, bottom: -SZ / 2, near: 2, far: 150 }); group.add(sun, sun.target);
  const rx = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), D).normalize(), ry = new THREE.Vector3().crossVectors(D, rx).normalize(), ctr = new THREE.Vector3(), fw = new THREE.Vector3(), texel = SZ / MP;

  /* ----- 하늘 돔 ----- */
  const u = { uTop: { value: V(K.top) }, uMid: { value: V(K.mid) }, uLow: { value: V(K.low) }, uFog: { value: V(FC) }, uSunD: { value: D }, uSunC: { value: V(T.sun.c) }, uNight: { value: night }, uT: { value: 0 }, uNoise: { value: noiseTex() }, uCam: { value: new THREE.Vector3() } };
  const zr = L.roads.find(r => r.axis === 'z'), hx = zr ? zr.c : clamp(L.start.x * .4 + (L.gift ? L.gift.x : 0) * .4, -20, 20), hz = L.z0 - 150;
  const moonD = new THREE.Vector3(zr ? -.3 : -.2, .27, -1).normalize();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, defines: { ...(m.moon ? { MOON: 1 } : {}), ...(night > .5 ? { STARS: 1 } : {}) }, uniforms: { ...u, uMoon: { value: moonD }, uCl: { value: V(m.cloud[0]) } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: SKY + /* glsl */`
varying vec3 vD; uniform sampler2D uNoise; uniform float uT; uniform vec3 uMoon, uCl;
void main(){ vec3 d = normalize(vD), c = skyCol(d); float h = max(d.y, 0.);
  // 높은 새털구름
  vec2 p = d.xz / (h + .22); float w = texture2D(uNoise, p * vec2(.05, .16) + uT * .0006).r * .65 + texture2D(uNoise, p.yx * .13 + uT * .001).g * .35;
  c = mix(c, uCl, smoothstep(.5, .85, w) * smoothstep(.06, .4, h) * .5);
#ifdef STARS
  vec2 g = vec2(atan(d.x, d.z) * 26., d.y * 34.), id = floor(g), f = fract(g) - .5; float r = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5), r2 = fract(r * 91.7);
  f += (vec2(r, r2) - .5) * .7; float st = smoothstep(.09 + .05 * r2, .0, length(f)) * step(.62, r); c += st * (.55 + .45 * sin(uT * (1. + r2 * 2.) + r * 40.)) * smoothstep(.1, .35, h) * (1. - smoothstep(.5, .8, w)) * uNight;
#endif
#ifdef MOON
  float a = dot(d, uMoon); vec3 mx = normalize(cross(vec3(0., 1., 0.), uMoon)); vec2 mp = vec2(dot(d, mx), dot(d, cross(uMoon, mx))) / .062;
  float dm = length(mp), cr = smoothstep(.5, .7, texture2D(uNoise, mp * .06 + .3).r); c += vec3(.55, .5, .85) * (pow(max(a, 0.), 180.) * .5 + pow(max(a, 0.), 24.) * .3); c = mix(c, mix(vec3(1., .96, .84), vec3(.9, .82, .78), cr * .6) * (1. - .1 * dm), smoothstep(1., .96, dm) * step(0., a));
#else
  float s = dot(d, uSunD); c += vec3(1., .95, .8) * smoothstep(.9990, .9994, s) * (1. - uNight);
#endif
  gl_FragColor = fin(c, 1.); }` }));
  dome.frustumCulled = false; dome.renderOrder = -10; dome.name = 'sky-dome'; group.add(dome);

  /* ----- 뭉게구름 ----- */
  { const p = [], t = [], ix = []; const N = Math.round(17 * m.cover); let k = 0; const add = (a, e, w, c) => { const R = 300, h = w * .5, cx = Math.sin(a) * R, cz = -Math.cos(a) * R, cy = Math.tan(e) * R, tx = Math.cos(a), tz = Math.sin(a), U = (c % 2) / 2, W = 1 - Math.floor(c / 2) / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(cx + tx * i * w / 2, cy + j * h / 2, cz + tz * i * w / 2); t.push(U + (i + 1) / 4, W - (1 - (j + 1) / 2) / 3); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4; };
    for (let i = 0; i < N; i++) { const a = (i + q.range(-.3, .3)) / N * TAU; add(a, q.range(.2, .42), q.range(110, 190), q.int(6)); if (i % 2) add(a + .2, q.range(.12, .18), q.range(70, 110), q.int(6)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix);
    const c = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...u, uTex: { value: cloudTex() }, uA: { value: V(m.cloud[0]) }, uB: { value: V(m.cloud[1]) } },
      vertexShader: 'varying vec2 vUv; varying vec3 vD; uniform float uT; void main(){ float a = uT * .0045, C = cos(a), S = sin(a); vec3 p = vec3(position.x * C - position.z * S, position.y, position.x * S + position.z * C); vUv = uv; vD = p; vec4 q = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.); gl_Position = q.xyww; }',
      fragmentShader: SKY + 'varying vec2 vUv; varying vec3 vD; uniform sampler2D uTex; uniform vec3 uA, uB; void main(){ vec4 t = texture2D(uTex, vUv); vec3 d = normalize(vD); float s = max(dot(d, uSunD), 0.); vec3 c = mix(uB, uA, smoothstep(.4, .92, t.r)); c += uSunC * pow(s, 6.) * .2; c = mix(skyCol(d), c, .5 + .45 * smoothstep(.1, .3, d.y)); gl_FragColor = fin(c, t.a * mix(.96, .7, uNight)); }' }));
    c.frustumCulled = false; c.renderOrder = -9; c.name = 'sky-clouds'; group.add(c); }

  /* ----- 스카이라인 + 랜드마크 ----- */
  const more = [], alt = T.vista === 'empire' ? ['chrysler', 'wtc'] : T.vista === 'chrysler' ? ['empire', 'wtc'] : ['empire', 'chrysler'];
  L.roads.filter(r => r.axis === 'x').forEach((r, i) => { for (const s of [-1, 1]) more.push({ k: alt[(s > 0 ? 0 : 1) ^ (i % 2)], x: s * 205, z: r.c, r: s * -Math.PI / 2, s: .8, haze: .4 }); });
  const farM = new THREE.Mesh(skyline(m, q, 0, 0, { k: T.vista, x: hx, z: hz, s: 1.02, haze: .16, more }, night), new THREE.ShaderMaterial({ uniforms: { ...u, uWin: { value: winTex() }, uWinC: { value: V(m.win) } },
    vertexShader: 'attribute vec3 aCol; attribute vec2 aD; varying vec3 vC, vW; varying vec2 vU, vK; void main(){ vC = aCol; vU = uv; vK = aD; vW = position; vec4 p = projectionMatrix * viewMatrix * vec4(position, 1.); p.z = min(p.z, p.w * .99995); gl_Position = p; }',
    fragmentShader: SKY + /* glsl */`varying vec3 vC, vW; varying vec2 vU, vK; uniform sampler2D uWin; uniform vec3 uWinC;
void main(){ vec3 w = texture2D(uWin, vU).rgb * vK.y, d = normalize(vW - cameraPosition), c = vC; c *= 1. - .2 * w.g * (1. - uNight * .6);
  vec3 hz = skyCol(vec3(d.x, max(d.y * .55, .0), d.z)); float k = max(vK.x, exp(-vW.y / 20.) * .85); c = mix(c, hz, k);
  c = mix(c, mix(uWinC, vec3(.75, .88, 1.), w.b * .7), w.r * uNight * mix(.95, .5, vK.x)); gl_FragColor = fin(c, 1.); }` }));
  farM.name = 'sky-skyline'; farM.matrixAutoUpdate = false; farM.frustumCulled = false; group.add(farM);

  /* ----- 지도 밖 건물 ----- */
  const fac = facadeTex(), bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, map: fac.col }); const fu = { uMask: { value: fac.mask }, uNt: { value: night } };
  bm.onBeforeCompile = (s) => { Object.assign(s.uniforms, fu); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMask; uniform float uNt;')
    .replace('#include <map_fragment>', 'vec4 mk = vec4(0., 1., 0., 1.); vec3 tc = vec3(1.); if (vMapUv.x > -5.) { mk = texture2D(uMask, vMapUv); tc = texture2D(map, vMapUv).rgb; } else mk.r = step(-8.5, vMapUv.y);')
    .replace('#include <color_fragment>', 'diffuseColor.rgb = tc * mix(vec3(1.), vColor.rgb, mk.g);')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += mk.r * mix(vec3(1., .66, .3), vColor.rgb, step(vMapUv.x, -5.)) * uNt * 1.1;'); };
  bm.customProgramCacheKey = () => 'sky-blocks';
  const blocks = new THREE.Mesh(canyon(L, T, q), bm); blocks.name = 'sky-blocks'; blocks.matrixAutoUpdate = false; blocks.receiveShadow = true; group.add(blocks);

  /* ----- 날씨 ----- */
  const anim = { ...u, uC: { value: new THREE.Vector3() } }, W = T.weather, FINT = SKY;
  if (W === 'snow') {
    const n = hi ? 1100 : 500, a = new Float32Array(n * 3), b = new Float32Array(n); for (let i = 0; i < n; i++) { a[i * 3] = q(); a[i * 3 + 1] = q(); a[i * 3 + 2] = q(); b[i] = q(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aS', new THREE.BufferAttribute(b, 1));
    const s = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...anim, uPx: { value: 1 } },
      vertexShader: 'attribute float aS; uniform float uT, uPx; uniform vec3 uC; varying float vA; void main(){ vec3 B = vec3(30., 15., 30.); vec3 p = position * B; p.y -= uT * (1. + aS * .9); p.x += sin(uT * (.5 + aS) + aS * 40.) * .5 + uT * .35; p.z += cos(uT * (.4 + aS * .7) + aS * 60.) * .5; vec3 o = vec3(uC.x, 7., uC.z) - B * .5; p = mod(p - o, B) + o; vec4 v = viewMatrix * vec4(p, 1.); vA = smoothstep(.6, 2.2, -v.z) * smoothstep(17., 11., -v.z) * (.65 + .35 * aS); gl_PointSize = min(26., uPx * (.05 + aS * .06) / -v.z); gl_Position = projectionMatrix * v; }',
      fragmentShader: FINT + 'varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = fin(vec3(1.), vA * smoothstep(1., .35, r)); }' }));
    s.onBeforeRender = (r, sc, cam) => { s.material.uniforms.uPx.value = r.domElement.height * cam.projectionMatrix.elements[5] * .5; }; s.frustumCulled = false; s.renderOrder = 5; s.name = 'sky-snow'; group.add(s);
  } else if (W === 'petals' || W === 'leaves') {
    const pt = W === 'petals', n = Math.round((pt ? 170 : 150) * (hi ? 1 : .5)), l = pt ? .05 : .11, w = pt ? .04 : .07, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(leafShape(l, w, pt), 3)); g.setIndex(LEAF_IX); g.instanceCount = n;
    const a = new Float32Array(n * 4), c = new Float32Array(n * 3), cols = (pt ? ['#ffc4d6', '#ffdfe9', '#ff9fc0', '#fff3f6'] : ['#f07a2c', '#f7b23f', '#d24a30', '#ffd257', '#b75f30']).map(hex); for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) a[i * 4 + j] = q(); const k = q.pick(cols); c.set(k, i * 3); }
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3));
    const s = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...anim, uF: { value: pt ? .55 : .8 } },
      vertexShader: 'attribute vec4 aS; attribute vec3 aC; uniform float uT, uF; uniform vec3 uC; varying vec3 vC; varying float vL; void main(){ vec3 B = vec3(24., 9., 24.); float t = uT * (.7 + aS.w * .6) + aS.w * 50.; vec3 p = aS.xyz * B; p.y -= uT * uF * (.8 + aS.w * .5); p.x += sin(t * 1.3) * .8 + uT * .45; p.z += cos(t) * .6 - uT * .15; vec3 o = vec3(uC.x, 4.4, uC.z) - B * .5; p = mod(p - o, B) + o; float a = t * 2.1, b = sin(t * 1.7) * 1.1; mat3 ry = mat3(cos(a), 0., -sin(a), 0., 1., 0., sin(a), 0., cos(a)), rx = mat3(1., 0., 0., 0., cos(b), sin(b), 0., -sin(b), cos(b)); vec3 n = ry * rx * vec3(0., 1., 0.); float k = smoothstep(12., 9., length(p.xz - uC.xz)) * smoothstep(1.6, 3.4, distance(p, cameraPosition)); vC = aC; vL = .74 + .3 * abs(n.y); gl_Position = projectionMatrix * viewMatrix * vec4(p + ry * rx * position * (k * (.8 + aS.x * .6)), 1.); }',
      fragmentShader: FINT + 'varying vec3 vC; varying float vL; void main(){ gl_FragColor = fin(vC * vL, 1.); }' }));
    s.frustumCulled = false; s.name = 'sky-' + W; group.add(s);
  }
  /* ----- 햇살 기둥 + 떠다니는 먼지 (낮) ----- */
  if (m.shaft) {
    const p = [], a = [], t = [], ix = [], es = q.shuffle(L.edges.filter(e => e.kinds[0] === '.' && e.len >= 7 && e.nx * D.x + e.nz * D.z < -.25)); let k = 0;
    es.slice(0, 9).forEach(e => { const n = 2 + q.int(2), c = q.range(.3, .7) * e.len, tx = (e.x1 - e.x0) / e.len, tz = (e.z1 - e.z0) / e.len; for (let i = 0; i < n; i++) { const s0 = c + i * 1.7 - 2, w = q.range(.5, 1.3), H = 11.5, g = H / D.y, x = e.x0 + tx * s0 + e.nx * .3, z = e.z0 + tz * s0 + e.nz * .3; for (const [f, h, al] of [[0, 1, 0], [1, 1, 0], [0, .62, 1], [1, .62, 1], [0, 0, 0], [1, 0, 0]]) { p.push(x + tx * w * f - D.x * g * (1 - h), H * h + .05, z + tz * w * f - D.z * g * (1 - h)); a.push(al); t.push(f, h); } ix.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 5, k + 2, k + 5, k + 4); k += 6; } });
    if (k) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(a, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix);
      const s = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...u, uS: { value: V(m.shaft) } }, vertexShader: 'attribute float aA; varying float vA; varying vec2 vU; varying float vD; varying vec3 vP; void main(){ vA = aA; vU = uv; vP = position; vec4 v = viewMatrix * vec4(position, 1.); vD = -v.z; gl_Position = projectionMatrix * v; }', fragmentShader: FINT + 'varying float vA, vD; varying vec2 vU; varying vec3 vP; uniform vec3 uS; uniform float uT; uniform sampler2D uNoise; void main(){ float e = sin(vU.x * 3.14159); float n = texture2D(uNoise, vec2(vP.x + vP.z, vP.y) * .02 + uT * .004).r; gl_FragColor = vec4(uS * vA * e * e * (.5 + n) * .15 * smoothstep(9., 4.5, cameraPosition.y) * smoothstep(1.5, 5., vD) * smoothstep(46., 20., vD), 1.); }' })); s.name = 'sky-shafts'; s.renderOrder = 6; group.add(s); }
    const n = hi ? 130 : 60, b = new Float32Array(n * 3), c = new Float32Array(n); for (let i = 0; i < n; i++) { b[i * 3] = q(); b[i * 3 + 1] = q(); b[i * 3 + 2] = q(); c[i] = q(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b, 3)); g.setAttribute('aS', new THREE.BufferAttribute(c, 1));
    const s = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...anim, uS: { value: V(m.shaft) }, uPx: { value: 1 } }, vertexShader: 'attribute float aS; uniform float uT, uPx; uniform vec3 uC; varying float vA; void main(){ vec3 B = vec3(18., 6., 18.); vec3 p = position * B; p += vec3(sin(uT * .3 + aS * 30.), sin(uT * .22 + aS * 50.) * .6, cos(uT * .26 + aS * 20.)) * .7 + vec3(uT * .12, uT * .04, 0.); vec3 o = vec3(uC.x, 3.1, uC.z) - B * .5; p = mod(p - o, B) + o; vec4 v = viewMatrix * vec4(p, 1.); vA = smoothstep(1., 3., -v.z) * smoothstep(13., 7., -v.z) * (.35 + .65 * pow(.5 + .5 * sin(uT * (.6 + aS) + aS * 70.), 3.)); gl_PointSize = min(9., uPx * (.022 + aS * .03) / -v.z); gl_Position = projectionMatrix * v; }', fragmentShader: 'varying float vA; uniform vec3 uS; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(uS * vA * .6 * smoothstep(1., 0., r), 1.); }' }));
    s.onBeforeRender = (r, sc, cam) => { s.material.uniforms.uPx.value = r.domElement.height * cam.projectionMatrix.elements[5] * .5; }; s.frustumCulled = false; s.renderOrder = 7; s.name = 'sky-motes'; group.add(s);
  }

  const update = (dt, t, info) => {
    u.uT.value = t; const f = info && info.focus; if (!f) return; const cam = info.cam;
    fw.set(0, 0, 0); if (cam) { cam.getWorldDirection(fw); fw.y = 0; if (fw.lengthSq() > 1e-4) fw.normalize(); }
    anim.uC.value.set(cam ? cam.position.x + fw.x * 7 : f.x, 0, cam ? cam.position.z + fw.z * 7 : f.z);
    // 그림자 틀: 보는 쪽으로 조금 앞당기고 텍셀에 맞춰 스냅
    ctr.set(f.x + fw.x * 9, 0, f.z + fw.z * 9); const a = Math.round(ctr.dot(rx) / texel) * texel - ctr.dot(rx), b = Math.round(ctr.dot(ry) / texel) * texel - ctr.dot(ry); ctr.addScaledVector(rx, a).addScaledVector(ry, b);
    sun.target.position.copy(ctr); sun.position.copy(ctr).addScaledVector(D, 75);
  };
  update(0, 0, { focus: L.start });
  return { group, sun, hemi, update, refreshEnv, sunDir: D, vista: { x: hx, z: hz }, dispose() { group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); sun.dispose(); if (scene.environment === env) scene.environment = null; } };
}
