/* =========================================================
   kit: 모든 3D 모델이 함께 쓰는 "장난감 비닐" 모델링 킷
   - 도형을 쌓고 build() 하면 재질별로 합쳐진 Group 하나가 나옵니다 (드로우콜 ≤ 5)
   - 단위 1 = 1m, 앞쪽 = +Z, 바닥 = y 0
   - 회전은 모두 도(degree), 색은 '#rrggbb'
   ========================================================= */
import * as THREE from '../../vendor/three.min.js';

const D2R = Math.PI / 180;

/* 카메라 코앞(1~2.3m)을 가리는 물건은 점점이 투명해짐: 사다리·간판·나무가 모모를 가리지 않도록.
   재질에 defines.NO_NEAR_FADE 를 주면 제외 (모모, 건물 벽) */
THREE.ShaderChunk.opaque_fragment = `#if !defined(NO_NEAR_FADE)
{ float nfD = 1. / gl_FragCoord.w; if (nfD < 2.3 && nfD != 1.) { float nfN = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (nfN > smoothstep(.95, 2.3, nfD)) discard; } }
#endif
` + THREE.ShaderChunk.opaque_fragment;
export const solidNear = (root, test) => root.traverse(o => { [].concat(o.material || []).forEach(m => { if (!m.isMaterial || (test && !test(m))) return; if (!m.defines) m.defines = {}; if (!('NO_NEAR_FADE' in m.defines)) { m.defines.NO_NEAR_FADE = ''; m.needsUpdate = true; } }); });

/* ---------- 공용 재질 (전부 정점 색) ---------- */
export const MATS = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.85 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false }),
};
Object.entries(MATS).forEach(([k, m]) => { m.name = 'kit-' + k; });

/* ---------- 공용 색 ---------- */
export const PAL = {
  white: '#fff8ee', cream: '#ffe9c9', black: '#2b2530', ink: '#3b2f3a', gray: '#9aa0ab', dark: '#565a68',
  red: '#e8453c', coral: '#ff7a5c', orange: '#ff9a3c', amber: '#ffb52e', yellow: '#ffd23f', lime: '#a8d84a',
  green: '#4fb35b', forest: '#2f7d4f', teal: '#2fb5a6', sky: '#6cc6f2', blue: '#3d86e0', navy: '#2d4a8a',
  purple: '#8e63d6', lilac: '#c3a3f0', pink: '#ff8fb3', rose: '#e6547f', brown: '#8a5a3a', tan: '#c99665',
  sand: '#e8cf9a', wood: '#b9794a', gold: '#f5b82e', silver: '#c9d0da', skin: '#ffd2b0', blush: '#ff9d9d',
};
const col = new THREE.Color();
const colB = new THREE.Color();
const resolve = (c) => PAL[c] || c || '#ffffff';

/** 저장된 색상 난수처럼 쓰는 시드 난수 */
export function rng(seed) {
  let h = 2166136261;
  for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const f = () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (n) => Math.floor(f() * n);
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = f.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return f;
}

/**
 * 도형 쌓기 도구.
 * 모든 도형 메서드의 마지막 인자 o:
 *   c  색 ('#hex' 또는 PAL 이름)      c2 위쪽 색(세로 그라데이션, 아래 c → 위 c2)
 *   p  [x,y,z] 도형 중심 위치          r  [rx,ry,rz] 도(degree)
 *   s  배율 (숫자 또는 [x,y,z])        m  재질 'matte'|'gloss'|'metal'|'glow'|'glass'
 */
export class Build {
  constructor() { this.parts = []; this.mtx = new THREE.Matrix4(); this.extra = []; }

  _add(geo, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (geo !== g) geo.dispose();
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    if (!g.attributes.normal) g.computeVertexNormals();
    // 색 (로컬 높이 기준 그라데이션)
    const pos = g.attributes.position, n = pos.count, arr = new Float32Array(n * 3);
    col.set(resolve(o.c));
    if (o.c2) {
      colB.set(resolve(o.c2)); g.computeBoundingBox();
      const y0 = g.boundingBox.min.y, h = Math.max(1e-5, g.boundingBox.max.y - y0);
      for (let i = 0; i < n; i++) { const t = (pos.getY(i) - y0) / h; arr[i * 3] = col.r + (colB.r - col.r) * t; arr[i * 3 + 1] = col.g + (colB.g - col.g) * t; arr[i * 3 + 2] = col.b + (colB.b - col.b) * t; }
    } else for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    const m = xf(o); m.premultiply(this.mtx);
    g.applyMatrix4(m);
    if (m.determinant() < 0) flip(g);
    this.parts.push({ g, m: o.m || 'matte' });
    return this;
  }

  /* ---- 도형 ---- */
  /** 모서리가 둥근 상자. o.b = 둥글기 반지름 (기본: 짧은 변의 12%) , o.b=0 이면 각진 상자 */
  box(w, h, d, o = {}) {
    const b = o.b === undefined ? Math.min(w, h, d) * 0.12 : Math.min(o.b, Math.min(w, h, d) * 0.499);
    return this._add(b > 0 ? new THREE.RoundedBoxGeometry(w, h, d, o.seg || 2, b) : new THREE.BoxGeometry(w, h, d), o);
  }
  /** 공 / 타원체: ball(r) 또는 ball([rx,ry,rz]) */
  ball(r, o = {}) {
    const R = Array.isArray(r) ? r : [r, r, r], q = o.seg || 20;
    const g = new THREE.SphereGeometry(1, q, Math.max(5, Math.round(q * 0.56))); g.scale(R[0], R[1], R[2]);
    // 비균일 배율 → 법선 다시
    const p = g.attributes.position, nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i) / (R[0] * R[0]), p.getY(i) / (R[1] * R[1]), p.getZ(i) / (R[2] * R[2])).normalize(); nn.setXYZ(i, v.x, v.y, v.z); }
    return this._add(g, o);
  }
  /** 반구 (위쪽). dome(r 또는 [rx,ry,rz]) */
  dome(r, o = {}) {
    const R = Array.isArray(r) ? r : [r, r, r], q = o.seg || 20;
    const g = new THREE.SphereGeometry(1, q, Math.round(q * 0.4), 0, Math.PI * 2, 0, (o.arc || 90) * D2R); g.scale(R[0], R[1], R[2]); g.computeVertexNormals();
    return this._add(g, o);
  }
  /** 원기둥/원뿔대: cyl(위 반지름, 아래 반지름, 높이) — Y축 방향 */
  cyl(rt, rb, h, o = {}) { return this._add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 24, 1, !!o.open), o); }
  cone(r, h, o = {}) { return this._add(new THREE.ConeGeometry(r, h, o.seg || 24), o); }
  /** 끝이 둥근 막대 (Y축 방향, 전체 길이 h) */
  cap(r, h, o = {}) { return this._add(new THREE.CapsuleGeometry(r, Math.max(0.001, h - r * 2), 6, o.seg || 14), o); }
  /** 고리: 기본은 XY 평면(앞을 봄). arc 는 도 */
  ring(R, r, o = {}) { return this._add(new THREE.TorusGeometry(R, r, o.tseg || 10, o.seg || 28, (o.arc || 360) * D2R), o); }
  /** 회전체: pts = [[반지름, y], ...] 아래→위. 점 사이를 부드럽게 이음 (각진 모양은 o.sharp = true) */
  lathe(pts, o = {}) {
    let v = pts.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1]));
    if (!o.sharp && v.length > 2) v = new THREE.SplineCurve(v).getPoints(Math.min(40, v.length * 5)).map(q => (q.x = Math.max(0, q.x), q));
    const g = new THREE.LatheGeometry(v, o.seg || 28);
    return this._add(g, o);
  }
  /** 관: pts = [[x,y,z],...] 를 부드럽게 잇는 관. o.r2 를 주면 r → r2 로 가늘어짐, o.closed */
  tube(pts, r, o = {}) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), !!o.closed);
    const ts = o.tseg || Math.max(8, pts.length * 6), rs = o.seg || 10;
    const g = new THREE.TubeGeometry(curve, ts, r, rs, !!o.closed);
    if (o.r2 !== undefined) {
      const pos = g.attributes.position, c = new THREE.Vector3();
      for (let i = 0; i <= ts; i++) { curve.getPointAt(i / ts, c); const k = 1 + (o.r2 / r - 1) * (i / ts); for (let j = 0; j <= rs; j++) { const q = i * (rs + 1) + j; pos.setXYZ(q, c.x + (pos.getX(q) - c.x) * k, c.y + (pos.getY(q) - c.y) * k, c.z + (pos.getZ(q) - c.z) * k); } }
      g.computeVertexNormals();
    }
    this._add(g, o);
    if (o.caps !== false && !o.closed) {
      const a = pts[0], b = pts[pts.length - 1], e = o.r2 === undefined ? r : o.r2;
      const M = this.mtx; this.mtx = M.clone().multiply(xf(o));
      this.ball(r, { c: o.c, m: o.m, p: a, seg: 10 }); if (e > 0.004) this.ball(e, { c: o.c2 || o.c, m: o.m, p: b, seg: 10 });
      this.mtx = M;
    }
    return this;
  }
  /** 납작한 모양 밀어내기 (XY 평면, 두께 d 는 Z, 가운데 정렬).
   *  shape: [[x,y],...] 점 목록 | THREE.Shape | (shape)=>void 로 그리기. o.b = 모서리 둥글기 */
  slab(shape, d, o = {}) {
    let s = shape;
    if (typeof shape === 'function') { s = new THREE.Shape(); shape(s); }
    else if (Array.isArray(shape)) { s = new THREE.Shape(); shape.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); }
    const b = o.b === undefined ? Math.min(0.03, d * 0.25) : o.b;
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - b * 2), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: o.seg || 14 });
    g.translate(0, 0, -(d - b * 2) / 2);
    return this._add(g, o);
  }
  /** 임의의 geometry */
  geo(g, o = {}) { return this._add(g, o); }

  /* ---- 자주 쓰는 모양 ---- */
  heart(size, d, o = {}) { const k = size / 2; return this.slab(s => { s.moveTo(0, -k); s.bezierCurveTo(-k * 1.5, -k * .1, -k * .95, k * 1.05, 0, k * .45); s.bezierCurveTo(k * .95, k * 1.05, k * 1.5, -k * .1, 0, -k); }, d, o); }
  star(R, d, o = {}) { const pts = []; const n = o.n || 5, q = o.inner || 0.5; for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, r = i % 2 ? R * q : R; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } return this.slab(pts, d, o); }
  leaf(len, w, d, o = {}) { return this.slab(s => { s.moveTo(0, 0); s.quadraticCurveTo(w, len * .4, 0, len); s.quadraticCurveTo(-w, len * .4, 0, 0); }, d, o); }

  /* ---- 묶기 ---- */
  /** 안쪽 도형을 한꺼번에 이동/회전/확대: at({p,r,s}, () => {...}) */
  at(o, fn) { const M = this.mtx; this.mtx = M.clone().multiply(xf(o)); fn(this); this.mtx = M; return this; }
  /** 좌우 대칭: both(s => k.ball(.1,{p:[s*.3,0,0]})) → s = 1, -1 */
  both(fn) { fn(1); fn(-1); return this; }
  /** n 개를 Y축 둘레로 반복 */
  spin(n, fn) { for (let i = 0; i < n; i++) this.at({ r: [0, 360 / n * i, 0] }, () => fn(i)); return this; }
  /** n 개를 Z축 둘레로 반복 (정면에서 보이는 방사형) */
  fan(n, fn) { for (let i = 0; i < n; i++) this.at({ r: [0, 0, 360 / n * i] }, () => fn(i)); return this; }

  /** 캔버스 그림을 붙인 판 (글자·무늬가 꼭 필요할 때만; 드로우콜 +1). draw(ctx, W, H) */
  decal(w, h, draw, o = {}) {
    const px = o.px || 256, W = Math.round(w >= h ? px : px * w / h), H = Math.round(w >= h ? px * h / w : px);
    const c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d'), W, H);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const mat = o.m === 'glow' ? new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .7 });
    mat.polygonOffset = true; mat.polygonOffsetFactor = -2;
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    me.applyMatrix4(this.mtx.clone().multiply(xf(o))); this.extra.push(me);
    return this;
  }

  /** 완성. o.size: 가장 긴 변을 이 길이로 맞춤. o.center !== false 이면 x/z 가운데, 바닥 y=0 */
  build(o = {}) {
    const byM = {}; this.parts.forEach(p => (byM[p.m] = byM[p.m] || []).push(p.g));
    const grp = new THREE.Group();
    for (const [m, list] of Object.entries(byM)) {
      const g = list.length > 1 ? THREE.mergeGeometries(list, false) : list[0];
      if (list.length > 1) list.forEach(x => x.dispose());
      const me = new THREE.Mesh(g, MATS[m]); me.castShadow = m !== 'glass' && m !== 'glow'; me.receiveShadow = m !== 'glow'; me.name = m;
      grp.add(me);
    }
    this.extra.forEach(e => grp.add(e));
    if (o.center !== false || o.size) {
      const bb = new THREE.Box3().setFromObject(grp), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
      const k = o.size ? o.size / Math.max(sz.x, sz.y, sz.z) : 1;
      const M = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(o.center === false ? 0 : -c.x, o.center === false ? 0 : -bb.min.y, o.center === false ? 0 : -c.z));
      grp.children.forEach(ch => { if (ch.geometry && !this.extra.includes(ch)) ch.geometry.applyMatrix4(M); else ch.applyMatrix4(M); });
    }
    if (o.size) grp.children.forEach(ch => { if (ch.isMesh && !this.extra.includes(ch)) { const g = THREE.mergeVertices(ch.geometry, 1e-5); ch.geometry.dispose(); ch.geometry = g; } }); // 같은 꼭짓점을 합쳐 메모리 1/5
    grp.children.forEach(ch => ch.geometry && ch.geometry.computeBoundingSphere());
    this.parts = []; this.extra = [];
    return grp;
  }
}

function xf(o) {
  const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0], s = o.s === undefined ? [1, 1, 1] : Array.isArray(o.s) ? o.s : [o.s, o.s, o.s];
  return new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * D2R, r[1] * D2R, r[2] * D2R)), new THREE.Vector3(...s));
}
function flip(g) {
  for (const n of ['position', 'normal', 'color']) { const a = g.attributes[n].array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } }
}
/** 같은 모델을 여러 곳에: scatter(group, [{p:[x,y,z], r:Y회전도 | [rx,ry,rz], s:배율}]) → 재질당 InstancedMesh 1개 */
export function scatter(src, list, o = {}) {
  const g = new THREE.Group(), ms = list.map(e => xf({ p: e.p, r: Array.isArray(e.r) ? e.r : [0, e.r || 0, 0], s: e.s === undefined ? 1 : e.s }));
  src.updateMatrixWorld(true);
  src.traverse(me => { if (!me.isMesh) return; const im = new THREE.InstancedMesh(me.geometry, me.material, list.length), rel = me.matrixWorld, M = new THREE.Matrix4(); ms.forEach((m, i) => im.setMatrixAt(i, M.multiplyMatrices(m, rel))); im.castShadow = o.shadow === undefined ? me.castShadow : o.shadow; im.receiveShadow = me.receiveShadow; im.computeBoundingSphere(); g.add(im); });
  return g;
}
/** 그룹의 기하 메모리 해제 (공용 재질은 남김) */
export function disposeGroup(g) {
  g.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    ms.forEach(m => { if (!m.name.startsWith('kit-')) { for (const k of ['map', 'emissiveMap', 'normalMap', 'bumpMap', 'roughnessMap', 'alphaMap']) if (m[k] && !m[k].userData.shared) m[k].dispose(); if (!m.userData.shared) m.dispose(); } });
    if (o.isInstancedMesh) o.dispose();
  });
}
export { THREE };
