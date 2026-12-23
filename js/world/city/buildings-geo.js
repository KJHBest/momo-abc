/* buildings-geo: 건물용 초경량 기하 작성기
   - 모든 정점은 같은 32바이트 구조(pos, normal, col, ext, uv)로 재질별 큰 버퍼에 바로 기록
   - col = sqrt(선형색) + a:AO,  ext = 재질마다 뜻이 다른 0~1 값 4개 */
import { THREE, Build } from '../kit.js';

const cc = new THREE.Color(), cache = new Map();
/** '#hex' → 선형 [r,g,b] (캐시) */
export function lin(c) { if (Array.isArray(c)) return c; let v = cache.get(c); if (!v) { cc.set(c); v = [cc.r, cc.g, cc.b]; cache.set(c, v); } return v; }
export const mul = (c, k) => { c = lin(c); return [c[0] * k, c[1] * k, c[2] * k]; };
export const mix = (a, b, t) => { a = lin(a); b = lin(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };

export class Geo {
  constructor(cap = 2048) { this.n = 0; this.ni = 0; this.cap = cap; this.icap = cap * 2; this.pos = new Float32Array(cap * 3); this.uv = new Float32Array(cap * 2); this.nor = new Int8Array(cap * 4); this.col = new Uint8Array(cap * 4); this.ext = new Uint8Array(cap * 4); this.idx = new Uint32Array(this.icap); this.segs = []; this.cls = 1; this.own = -1; this.s0 = 0; }
  /** 이후 도형의 주인(면 번호)과 등급(0 그림자 있음, 1 보통, 2 가까울 때만)을 기록 → 나중에 보이는 면만 골라 그림 */
  mark(own, cls) { if (this.ni > this.s0) this.segs.push([this.own, this.cls, this.s0, this.ni]); this.s0 = this.ni; this.own = own; this.cls = cls; }
  need(v, i) {
    if (this.n + v > this.cap) { while (this.n + v > this.cap) this.cap *= 2; for (const [k, s] of [['pos', 3], ['uv', 2], ['nor', 4], ['col', 4], ['ext', 4]]) { const o = this[k], q = new o.constructor(this.cap * s); q.set(o); this[k] = q; } }
    if (this.ni + i > this.icap) { while (this.ni + i > this.icap) this.icap *= 2; const q = new Uint32Array(this.icap); q.set(this.idx); this.idx = q; }
  }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.n, A = (a, s, z) => new THREE.BufferAttribute(a.slice(0, n * s), s, z);
    g.setAttribute('position', A(this.pos, 3)); g.setAttribute('normal', A(this.nor, 4, true)); g.setAttribute('uv', A(this.uv, 2)); g.setAttribute('col', A(this.col, 4, true)); g.setAttribute('ext', A(this.ext, 4, true));
    this.mark(-1, 1); g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni), 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

/* 재질 값 [거칠기, 금속, 발광, 눈 안 쌓임] */
export const M = { matte: [.82, 0, 0, 0], paint: [.5, 0, 0, 0], gloss: [.22, 0, 0, 0], iron: [.42, .35, 0, 0], metal: [.32, .85, 0, 0], brass: [.3, .8, 0, 0], glow: [.6, 0, 1, 1], half: [.7, 0, .45, 1], in: [.8, 0, .12, 1], cloth: [.95, 0, 0, 0] };
export const WHITE_UV = [.002, .998];

/** 그리기 도구: 현재 행렬·대상 버퍼를 들고 다닌다 */
export class Pen {
  constructor() { this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.g = null; this.c = [1, 1, 1]; this.c2 = null; this.e = M.matte; this.ao = 1; this.cast = false; this.fine = false; this.own = -1; }
  /** 이동·회전(도)·균일 배율을 겹쳐 적용하고 fn 실행 */
  at(p, r, s, fn) {
    const o = this.m, d = Math.PI / 180, [a, b, c] = r ? [r[0] * d, r[1] * d, r[2] * d] : [0, 0, 0], k = s || 1;
    const cx = Math.cos(a), sx = Math.sin(a), cy = Math.cos(b), sy = Math.sin(b), cz = Math.cos(c), sz = Math.sin(c);
    // XYZ 오일러 (three 와 동일), 열 우선
    const R = [cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz, -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz, sy, -sx * cy, cx * cy].map(v => v * k), n = new Array(12);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) n[i * 3 + j] = o[j] * R[i * 3] + o[3 + j] * R[i * 3 + 1] + o[6 + j] * R[i * 3 + 2];
    for (let j = 0; j < 3; j++) n[9 + j] = o[j] * p[0] + o[3 + j] * p[1] + o[6 + j] * p[2] + o[9 + j];
    this.m = n; fn(this); this.m = o; return this;
  }
  /** 월드 기준 벽 좌표계로: x=벽 오른쪽, y=위, z=바깥 */
  frame(x, z, nx, nz) { this.m = [nz, 0, -nx, 0, 1, 0, nx, 0, nz, x, 0, z]; return this; }
  world(x, y, z) { const m = this.m; return [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]]; }
  use(g, c, o) { this.g = g; const k = o && o.fine ? 2 : this.fine ? 2 : this.cast ? 0 : 1; if (g.cls !== k || g.own !== this.own) g.mark(this.own, k); this.c = lin(c); this.e = (o && o.m && (M[o.m] || o.m)) || M.matte; this.c2 = o && o.c2 ? lin(o.c2) : null; this.ao = o && o.ao !== undefined ? o.ao : 1; return this; }
  v(x, y, z, nx, ny, nz, u, w, t = 0, ao = this.ao) {
    const g = this.g, m = this.m, i = g.n++, p = i * 3, q = i * 4;
    g.pos[p] = m[0] * x + m[3] * y + m[6] * z + m[9]; g.pos[p + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]; g.pos[p + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
    let X = m[0] * nx + m[3] * ny + m[6] * nz, Y = m[1] * nx + m[4] * ny + m[7] * nz, Z = m[2] * nx + m[5] * ny + m[8] * nz; const l = 127 / (Math.hypot(X, Y, Z) || 1);
    g.nor[q] = X * l; g.nor[q + 1] = Y * l; g.nor[q + 2] = Z * l;
    let [a, b, c] = this.c; if (this.c2 && t) { const d = this.c2; a += (d[0] - a) * t; b += (d[1] - b) * t; c += (d[2] - c) * t; }
    g.col[q] = Math.sqrt(a) * 255 + .5; g.col[q + 1] = Math.sqrt(b) * 255 + .5; g.col[q + 2] = Math.sqrt(c) * 255 + .5; g.col[q + 3] = ao * 255;
    const e = this.e; g.ext[q] = e[0] * 255; g.ext[q + 1] = e[1] * 255; g.ext[q + 2] = e[2] * 255; g.ext[q + 3] = e[3] * 255;
    g.uv[i * 2] = u; g.uv[i * 2 + 1] = w; return i;
  }
  tri(a, b, c) { const g = this.g; g.idx[g.ni++] = a; g.idx[g.ni++] = b; g.idx[g.ni++] = c; }
  /** 네 점(반시계) + 법선 + uv 사각 [u0,v0,u1,v1] (없으면 흰 점) */
  quad(a, b, c, d, n, uv, ao) {
    this.g.need(4, 6); const U = uv || [WHITE_UV[0], WHITE_UV[1], WHITE_UV[0], WHITE_UV[1]], k = ao || [this.ao, this.ao, this.ao, this.ao];
    const i = this.v(a[0], a[1], a[2], n[0], n[1], n[2], U[0], U[1], 0, k[0]); this.v(b[0], b[1], b[2], n[0], n[1], n[2], U[2], U[1], 0, k[1]); this.v(c[0], c[1], c[2], n[0], n[1], n[2], U[2], U[3], 1, k[2]); this.v(d[0], d[1], d[2], n[0], n[1], n[2], U[0], U[3], 1, k[3]);
    this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3);
  }
  /** 앞(+Z)을 보는 사각형 */
  rect(x0, y0, x1, y1, z, uv, ao) { this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], uv, ao); }
  /** 각진 상자 (min/max). faces: 그릴 면 'fbudlr' */
  box(x0, y0, z0, x1, y1, z1, faces = 'fudlr') {
    for (const f of faces) {
      if (f === 'f') this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
      else if (f === 'b') this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
      else if (f === 'u') this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
      else if (f === 'd') this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
      else if (f === 'r') this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
      else this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    }
  }
  /** 모서리를 깎아 둥글어 보이는 상자 (44 삼각형). 중심 기준 */
  cbox(x, y, z, w, h, d, b) {
    w /= 2; h /= 2; d /= 2; b = Math.min(b === undefined ? Math.min(w, h, d) * .35 : b, Math.min(w, h, d) * .98); this.g.need(24, 132);
    const id = (sx, sy, sz, ax) => { const o = B + ((sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0)) * 3 + ax; return o; }, B = this.g.n;
    for (let i = 0; i < 8; i++) { const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, sz = i & 4 ? 1 : -1, t = sy > 0 ? 1 : 0; this.v(x + sx * w, y + sy * (h - b), z + sz * (d - b), sx, 0, 0, WHITE_UV[0], WHITE_UV[1], t); this.v(x + sx * (w - b), y + sy * h, z + sz * (d - b), 0, sy, 0, WHITE_UV[0], WHITE_UV[1], t); this.v(x + sx * (w - b), y + sy * (h - b), z + sz * d, 0, 0, sz, WHITE_UV[0], WHITE_UV[1], t); }
    const f = (a, b2, c, e, s) => { if (s > 0) { this.tri(a, b2, c); this.tri(a, c, e); } else { this.tri(a, c, b2); this.tri(a, e, c); } };
    for (const s of [1, -1]) {
      f(id(s, -1, 1, 0), id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, 1, 1, 0), s);
      f(id(-1, s, 1, 1), id(1, s, 1, 1), id(1, s, -1, 1), id(-1, s, -1, 1), s);
      f(id(-1, -1, s, 2), id(1, -1, s, 2), id(1, 1, s, 2), id(-1, 1, s, 2), s);
      for (const t of [1, -1]) {
        f(id(s, t, 1, 0), id(s, t, -1, 0), id(s, t, -1, 1), id(s, t, 1, 1), s * t);     // x-y 모서리
        f(id(s, -1, t, 2), id(s, -1, t, 0), id(s, 1, t, 0), id(s, 1, t, 2), s * t);     // x-z
        f(id(-1, s, t, 2), id(1, s, t, 2), id(1, s, t, 1), id(-1, s, t, 1), s * t);     // y-z
        for (const u of [1, -1]) { const a = id(s, t, u, 0), b2 = id(s, t, u, 1), c = id(s, t, u, 2); s * t * u > 0 ? this.tri(a, b2, c) : this.tri(a, c, b2); }
      }
    }
  }
  /** 원기둥/원뿔대: 중심 아래 (x,y,z), 위로 h */
  cyl(x, y, z, rb, rt, h, seg = 10, caps = 'u') {
    this.g.need(seg * 4 + 8, seg * 12); const B = this.g.n, sl = (rb - rt) / h, W = WHITE_UV;
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); this.v(x + s * rb, y, z + c * rb, s, sl, c, W[0], W[1], 0); this.v(x + s * rt, y + h, z + c * rt, s, sl, c, W[0], W[1], 1); }
    for (let i = 0; i < seg; i++) { const a = B + i * 2; this.tri(a, a + 2, a + 3); if (rt > .001) this.tri(a, a + 3, a + 1); }
    for (const cp of caps) { const up = cp === 'u', r = up ? rt : rb, Y = up ? y + h : y; if (r < .001) continue; const c0 = this.v(x, Y, z, 0, up ? 1 : -1, 0, W[0], W[1], up ? 1 : 0); for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; this.v(x + Math.sin(a) * r, Y, z + Math.cos(a) * r, 0, up ? 1 : -1, 0, W[0], W[1], up ? 1 : 0); if (i) up ? this.tri(c0, c0 + i, c0 + i + 1) : this.tri(c0, c0 + i + 1, c0 + i); } }
  }
  /** 타원체. half=true 이면 위 반쪽 */
  ball(x, y, z, rx, ry = rx, rz = rx, seg = 10, half) {
    const rows = Math.max(3, Math.round(seg * (half ? .35 : .6))); this.g.need((rows + 1) * (seg + 1), rows * seg * 6); const B = this.g.n, top = half ? Math.PI / 2 : Math.PI;
    for (let j = 0; j <= rows; j++) { const p = j / rows * top, sp = Math.sin(p), cp = Math.cos(p); for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, s = Math.sin(a) * sp, c = Math.cos(a) * sp; this.v(x + s * rx, y + cp * ry, z + c * rz, s / rx, cp / ry, c / rz, WHITE_UV[0], WHITE_UV[1], half ? cp : (cp + 1) / 2); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = B + j * (seg + 1) + i, b = a + seg + 1; if (j) this.tri(a, b, a + 1); if (half || j < rows - 1) this.tri(a + 1, b, b + 1); }
  }
  /** 관: 점들을 직선으로 잇는다 (곡선은 미리 잘게). flat=평면(z고정) 곡선용 안정 프레임 */
  tube(pts, r, seg = 6, cap = true) {
    const n = pts.length; this.g.need(n * (seg + 1) + 2, n * seg * 6 + seg * 6); const B = this.g.n; let px = 0, py = 0, pz = 1;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      if (!i && Math.abs(tz) > .9) { px = 1; pz = 0; }
      let d = px * tx + py * ty + pz * tz, bx = px - tx * d, by = py - ty * d, bz = pz - tz * d; l = Math.hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l; px = bx; py = by; pz = bz;
      const nx = by * tz - bz * ty, ny = bz * tx - bx * tz, nz = bx * ty - by * tx; let k = 1;
      if (i && i < n - 1) { const e = pts[i], f = pts[i - 1], g = pts[i + 1], ax = e[0] - f[0], ay = e[1] - f[1], az = e[2] - f[2], cx = g[0] - e[0], cy = g[1] - e[1], cz = g[2] - e[2], q = (ax * cx + ay * cy + az * cz) / (Math.hypot(ax, ay, az) * Math.hypot(cx, cy, cz) || 1); k = Math.min(1.8, 1 / Math.sqrt(Math.max(.2, (1 + q) / 2))); }
      for (let j = 0; j <= seg; j++) { const an = j / seg * Math.PI * 2, c = Math.cos(an), s = Math.sin(an), X = nx * c * k + bx * s, Y = ny * c * k + by * s, Z = nz * c * k + bz * s; this.v(p[0] + X * r, p[1] + Y * r, p[2] + Z * r, X, Y, Z, WHITE_UV[0], WHITE_UV[1], i / (n - 1)); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = B + i * (seg + 1) + j, b = a + seg + 1; this.tri(a, a + 1, b); this.tri(a + 1, b + 1, b); }
    if (cap) for (const e of [0, n - 1]) { const p = pts[e], q = pts[e ? e - 1 : 1], l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) || 1, t = [(p[0] - q[0]) / l, (p[1] - q[1]) / l, (p[2] - q[2]) / l]; const c = this.v(p[0] + t[0] * r * .8, p[1] + t[1] * r * .8, p[2] + t[2] * r * .8, t[0], t[1], t[2], WHITE_UV[0], WHITE_UV[1], e ? 1 : 0); for (let j = 0; j < seg; j++) { const a = B + e * (seg + 1) + j; e ? this.tri(a, a + 1, c) : this.tri(a, c, a + 1); } }
  }
  /** 얇은 막대 (두 점 사이, 사각 단면, 끝면 없음 → 8 삼각형) */
  bar(a, b, r) { this.tube([a, b], r, 4, false); }
  /** kit 의 Build 로 만든 틀(tpl)을 찍기. A,B = 표시색 자리에 넣을 색 */
  stamp(t, A, B) {
    const g = this.g, n = t.n; g.need(n, n); A = A && lin(A); B = B && lin(B); const c0 = this.c, e0 = this.e; this.c2 = null;
    for (let i = 0; i < n; i++) { const k = i * 3, f = t.tag[i]; this.c = f === 1 && A ? A : f === 2 && B ? B : [t.col[k], t.col[k + 1], t.col[k + 2]]; this.e = t.mat[i]; g.idx[g.ni++] = this.v(t.pos[k], t.pos[k + 1], t.pos[k + 2], t.nor[k], t.nor[k + 1], t.nor[k + 2], WHITE_UV[0], WHITE_UV[1]); }
    this.c = c0; this.e = e0;
  }
}

/** 가벼운 Build: 둥근 상자는 모따기 상자로, 곡면은 분할을 줄여서 */
const chamfer = (w, h, d, b) => { const g = new Geo(24), p = new Pen(); p.use(g, '#ffffff'); p.cbox(0, 0, 0, w, h, d, b); const o = new THREE.BufferGeometry(), nn = new Float32Array(g.n * 3); for (let i = 0; i < g.n; i++) for (let k = 0; k < 3; k++) nn[i * 3 + k] = g.nor[i * 4 + k] / 127; o.setAttribute('position', new THREE.BufferAttribute(g.pos.slice(0, g.n * 3), 3)); o.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); o.setIndex(Array.from(g.idx.subarray(0, g.ni))); return o; };
export class Lite extends Build {
  box(w, h, d, o = {}) { const b = o.b === undefined ? Math.min(w, h, d) * .16 : o.b; return this._add(b > 0 ? chamfer(w, h, d, b) : new THREE.BoxGeometry(w, h, d), o); }
  ball(r, o = {}) { const R = Array.isArray(r) ? r : [r, r, r], m = Math.max(...R); return super.ball(r, { ...o, seg: Math.min(o.seg || 12, m < .06 ? 5 : m < .13 ? 6 : m < .22 ? 8 : 10) }); }
  cyl(a, b, h, o = {}) { return super.cyl(a, b, h, { ...o, seg: Math.min(o.seg || 12, Math.max(a, b) < .05 ? 4 : 12) }); }
  cap(r, h, o = {}) { const s = r < .05 ? 4 : 6; return this._add(new THREE.CapsuleGeometry(r, Math.max(.001, h - r * 2), r < .05 ? 1 : 2, s), o); }
  ring(R, r, o = {}) { return super.ring(R, r, { ...o, seg: Math.min(o.seg || 14, R < .12 ? 6 : 14), tseg: Math.min(o.tseg || 6, R < .12 ? 4 : 6) }); }
  slab(s, d, o = {}) { return super.slab(s, d, { ...o, b: 0, seg: Math.min(o.seg || 6, 6) }); }
}
const KM = { matte: M.matte, gloss: M.gloss, metal: M.metal, glow: M.glow, glass: M.gloss };
/** Build 에 쌓은 도형 → 찍기용 틀. 색 '#ff00ff' 는 A, '#00ffff' 는 B 로 바뀐다 */
export function tpl(k) {
  let n = 0; k.parts.forEach(p => n += p.g.attributes.position.count);
  const t = { n, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Float32Array(n * 3), tag: new Uint8Array(n), mat: new Array(n) }; let o = 0;
  k.parts.forEach(({ g, m }) => { const c = g.attributes.color.array, q = g.attributes.position.count; t.pos.set(g.attributes.position.array, o * 3); t.nor.set(g.attributes.normal.array, o * 3); t.col.set(c, o * 3); const tag = c[0] === 1 && c[1] === 0 && c[2] === 1 ? 1 : c[0] === 0 && c[1] === 1 && c[2] === 1 ? 2 : 0; for (let i = 0; i < q; i++) { t.tag[o + i] = tag; t.mat[o + i] = KM[m]; } o += q; g.dispose(); });
  k.parts = []; return t;
}
