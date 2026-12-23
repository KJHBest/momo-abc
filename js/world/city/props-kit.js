/* =========================================================
   props-kit: 소품·이웃들이 함께 쓰는 저수준 도구
   - UMAT: 매트/유광/금속/발광을 정점 속성 하나로 합친 재질 → 소품 전체가 구역당 드로우콜 1개
   - K: kit.Build + 가벼운 깎은 상자, 글자판(공용 아틀라스), 바람 흔들림
   - Baker: 모델을 도시 구역별 메시 하나로 굽기
   - Halos / Pools: 빛 번짐, 빛 원뿔, 바닥 그림자·빛 웅덩이
   ========================================================= */
import { Build, THREE } from '../kit.js';

const D2R = Math.PI / 180;

/* ---------- 공용 글자 아틀라스 ---------- */
const AT = 1024, REG = {};
let atlasTex = null;
const FONT = '"Arial Rounded MT Bold","Nunito","Trebuchet MS","Helvetica Neue",Arial,sans-serif';
/** 글자가 칸에 꼭 맞게 */
function fit(g, s, x, y, w, h, c, k = .8) {
  let px = h * k; g.font = `900 ${px}px ${FONT}`; const m = g.measureText(s).width; if (m > w * .9) { px *= w * .9 / m; g.font = `900 ${px}px ${FONT}`; }
  g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + w / 2, y + h / 2 + px * .05); g.strokeStyle = c; g.lineJoin = 'round'; g.lineWidth = px * .045; g.strokeText(s, x + w / 2, y + h / 2 + px * .05);
}
export const STREETS = ['A AVE', 'B ST', 'MOMO ST', 'CAT ALLEY', 'ABC AVE', 'APPLE ST'];
export function atlas() {
  if (atlasTex) return atlasTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = AT; const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, AT, AT);
  let cx = 40, cy = 4, rowH = 0; // 왼쪽 위 32px 은 순백 (글자 없는 정점용)
  const cell = (name, w, h, bg, draw) => {
    if (cx + w + 8 > AT) { cx = 4; cy += rowH + 8; rowH = 0; }
    g.save(); g.fillStyle = bg; g.fillRect(cx - 3, cy - 3, w + 6, h + 6); g.beginPath(); g.rect(cx - 3, cy - 3, w + 6, h + 6); g.clip(); draw(cx, cy, w, h); g.restore();
    REG[name] = [(cx + 1) / AT, 1 - (cy + h - 1) / AT, (cx + w - 1) / AT, 1 - (cy + 1) / AT]; cx += w + 8; rowH = Math.max(rowH, h);
  };
  const line = (x, y, w, h, c, t = 4, r = 8) => { g.strokeStyle = c; g.lineWidth = t; g.beginPath(); g.roundRect(x + t, y + t, w - t * 2, h - t * 2, r); g.stroke(); };
  STREETS.forEach(s => cell(s, 230, 58, '#1f7a4a', (x, y, w, h) => { line(x, y, w, h, '#fff', 3); fit(g, s, x, y, w, h, '#fff', .68); }));
  const plate = (n, s, w, h, bg, c, ln) => cell(n, w, h, bg, (x, y) => { if (ln) line(x, y, w, h, ln, 4); fit(g, s, x + 6, y, w - 12, h, c, .7); });
  plate('MAIL', 'MAIL', 150, 58, '#2f6fd0', '#ffffff');
  plate('NEWS', 'NEWS', 150, 58, '#fff6e2', '#d9483b');
  plate('TAXI', 'TAXI', 150, 58, '#fffbe6', '#2b2530');
  plate('HOT DOGS', 'HOT DOGS', 300, 64, '#fff4d8', '#d9382f', '#d9382f');
  plate('FRUIT', 'FRUIT', 220, 64, '#fff4d8', '#2f7d4f', '#2f7d4f');
  plate('SUBWAY', 'SUBWAY', 250, 64, '#23262f', '#ffffff');
  plate('TACOS', 'TACOS', 220, 64, '#2fb5a6', '#fff6e2', '#fff6e2');
  plate('ICE CREAM', 'ICE CREAM', 290, 64, '#ff8fb3', '#fffbf0', '#fffbf0');
  plate('CAFE', 'CAFE', 170, 60, '#3b2f3a', '#ffe9c9', '#ffe9c9');
  plate('FLOWERS', 'FLOWERS', 230, 60, '#fff4e2', '#e6547f', '#e6547f');
  plate('OPEN', 'OPEN', 150, 56, '#fff4d8', '#e8453c', '#e8453c');
  plate('BOOKS', 'BOOKS', 130, 50, '#d9ab74', '#7a4f2c');
  plate('TOYS', 'TOYS', 130, 50, '#d9ab74', '#a8433a');
  plate('APPLES', 'APPLES', 150, 50, '#d9ab74', '#3f7a45');
  plate('ABC 123', 'ABC 123', 170, 50, '#fff4d8', '#3b2f3a');
  plate('JAZZ', 'JAZZ', 150, 50, '#3b2f3a', '#ffd23f');
  cell('CLOSED', 250, 120, '#fffaf0', (x, y, w, h) => { line(x, y, w, h, '#2b2530', 5, 12); fit(g, 'SIDEWALK', x + 10, y + 12, w - 20, 48, '#2b2530', .9); fit(g, 'CLOSED', x + 10, y + 58, w - 20, 48, '#d9483b', .95); });
  cell('stripes', 256, 40, '#fff6ea', (x, y, w, h) => { g.fillStyle = '#ff7a2c'; for (let i = -2; i < 9; i++) { g.beginPath(); g.moveTo(x + i * 36, y + h + 4); g.lineTo(x + i * 36 + 18, y + h + 4); g.lineTo(x + i * 36 + 58, y - 4); g.lineTo(x + i * 36 + 40, y - 4); g.fill(); } });
  cell('checker', 256, 24, '#fff6d8', (x, y, w, h) => { g.fillStyle = '#2b2530'; for (let i = 0; i < 22; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) g.fillRect(x + i * 12, y + j * 12, 12, 12); });
  cell('walk', 110, 110, '#1d1a22', (x, y) => { g.fillStyle = '#fffdf2'; g.strokeStyle = '#fffdf2'; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(x + 60, y + 20, 11, 0, 7); g.fill(); g.lineWidth = 14; g.beginPath(); g.moveTo(x + 57, y + 42); g.lineTo(x + 52, y + 66); g.stroke(); g.lineWidth = 10; g.beginPath(); g.moveTo(x + 52, y + 66); g.lineTo(x + 66, y + 80); g.lineTo(x + 70, y + 98); g.moveTo(x + 52, y + 66); g.lineTo(x + 42, y + 82); g.lineTo(x + 28, y + 96); g.moveTo(x + 57, y + 42); g.lineTo(x + 74, y + 54); g.lineTo(x + 84, y + 50); g.moveTo(x + 55, y + 42); g.lineTo(x + 38, y + 50); g.lineTo(x + 34, y + 64); g.stroke(); });
  cell('hand', 110, 110, '#1d1a22', (x, y) => { g.strokeStyle = '#ff8a3c'; g.fillStyle = '#ff8a3c'; g.lineCap = 'round'; g.lineWidth = 11; [[36, 34, 40, 62], [49, 22, 51, 60], [63, 22, 62, 60], [77, 32, 73, 62], [24, 62, 42, 80]].forEach(a => { g.beginPath(); g.moveTo(x + a[0], y + a[1]); g.lineTo(x + a[2], y + a[3]); g.stroke(); }); g.beginPath(); g.roundRect(x + 35, y + 56, 44, 42, 16); g.fill(); });
  const paper = (n, h1, pc) => cell(n, 110, 130, '#fffaf0', (x, y, w) => { fit(g, h1, x + 4, y + 6, w - 8, 26, '#2b2530', .9); g.fillStyle = pc; g.beginPath(); g.roundRect(x + 10, y + 38, w - 20, 40, 6); g.fill(); g.fillStyle = '#b9b3aa'; for (let i = 0; i < 4; i++) { g.fillRect(x + 10, y + 86 + i * 10, 42, 5); g.fillRect(x + 58, y + 86 + i * 10, 42, 5); } });
  paper('paper1', 'CAT NEWS', '#6cc6f2'); paper('paper2', 'GOOD DAY', '#ff9a3c');
  cell('menu', 110, 150, '#2f3b38', (x, y, w) => { g.strokeStyle = '#b9794a'; g.lineWidth = 9; g.strokeRect(x + 2, y + 2, w - 4, 146); fit(g, 'MENU', x + 10, y + 12, w - 20, 30, '#ffe9c9', .9); ['TEA', 'CAKE', 'MILK'].forEach((s, i) => fit(g, s, x + 16, y + 48 + i * 30, w - 32, 26, ['#ffd23f', '#ff8fb3', '#a9dbff'][i], .85)); });
  [['lineA', 'A', '#2d6fd8'], ['lineB', 'B', '#ff8a2c'], ['lineC', 'C', '#35a35c']].forEach(([n, s, c]) => cell(n, 64, 64, '#23262f', (x, y) => { g.fillStyle = c; g.beginPath(); g.arc(x + 32, y + 32, 29, 0, 7); g.fill(); fit(g, s, x, y, 64, 64, '#fff', .74); }));
  cell('scratch', 90, 90, '#fff6ea', (x, y) => { g.strokeStyle = '#e8453c'; g.lineWidth = 7; g.strokeRect(x + 24, y + 38, 42, 34); g.strokeRect(x + 3, y + 3, 84, 84); }); // 농구 백보드
  cell('page', 90, 110, '#fffaf0', (x, y) => { fit(g, 'Bb', x, y + 6, 90, 50, '#e6547f', .9); g.fillStyle = '#c9c0b4'; for (let i = 0; i < 5; i++) g.fillRect(x + 14, y + 62 + i * 9, 62, 4); });
  /* 동네 소품용 (props-local) */
  plate('POPCORN', 'POPCORN', 250, 60, '#d9342f', '#fff6d8'); plate('COCOA', 'COCOA', 200, 62, '#fff4dc', '#7a4030'); plate('SHOW', 'SHOW', 180, 62, '#2b2540', '#ffe08a');
  [['A', '#e8453c'], ['B', '#1f7fc8'], ['C', '#d9890c']].forEach(([s, c]) => cell('bk' + s, 100, 100, '#fffaf0', (x, y) => fit(g, s, x + 6, y + 4, 88, 92, c, .98)));
  cell('paintA', 110, 110, '#bfe6ff', (x, y) => { g.fillStyle = '#8fd06a'; g.fillRect(x, y + 76, 110, 34); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x + 88, y + 22, 13, 0, 7); g.fill(); g.strokeStyle = '#3f8f46'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 50, y + 98); g.lineTo(x + 50, y + 52); g.stroke(); g.fillStyle = '#ff6f91'; for (let i = 0; i < 6; i++) { const a = i * 1.047; g.beginPath(); g.arc(x + 50 + Math.cos(a) * 17, y + 44 + Math.sin(a) * 17, 11, 0, 7); g.fill(); } g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x + 50, y + 44, 10, 0, 7); g.fill(); });
  cell('paintB', 110, 110, '#ffd9b0', (x, y) => { g.fillStyle = '#ff9a3c'; g.beginPath(); g.moveTo(x + 22, y + 18); g.lineTo(x + 46, y + 38); g.lineTo(x + 64, y + 38); g.lineTo(x + 88, y + 18); g.lineTo(x + 90, y + 62); g.arc(x + 55, y + 64, 35, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = '#3b2f3a'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + 55 + 15 * s, y + 60, 5, 0, 7); g.fill(); } g.fillStyle = '#ff7a8c'; g.beginPath(); g.arc(x + 55, y + 72, 4, 0, 7); g.fill(); });
  if (cy + rowH > AT) console.warn('props atlas 넘침', cy + rowH);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.shared = true;
  return (atlasTex = t);
}

/* ---------- 합쳐진 재질 ---------- */
export const U = { uT: { value: 0 }, uSig: { value: 0 }, uSg: { value: new THREE.Vector4(0, 0, 1, 1) } }; // uSig 1 = 차가 서는 때. uSg = (걷는 사람, 차 빨강, 차 초록, 손바닥) 밝기
let sgOff = 9;
/** 신호 바꾸기: 걷는 사람 → 손바닥 깜빡깜빡(2.2초, 차는 아직 빨강) → 손바닥 + 차 초록. 사람 신호는 언제나 그림 하나만 켜짐 */
export function signal(walk, dt) { const v = U.uSg.value; if (walk) { sgOff = 0; U.uSig.value = 1; v.set(1, 1, 0, 0); return; } sgOff += dt; if (sgOff < 2.2) { U.uSig.value = 1; v.set(0, 1, 0, sgOff * 2.3 % 1 < .6 ? 1 : 0); } else { U.uSig.value = 0; v.set(0, 0, 1, 1); } }
export const signalReset = () => { sgOff = 9; signal(false, 0); };
/** 지금 보행 신호인지. info.walk 가 없으면(시험 화면) 모모가 횡단보도에 가까운지로 정함 */
export function walking(L, info) { if (info.walk !== undefined) return !!info.walk; const m = info.momo; for (let i = 0; i < L.crosswalks.length; i++) { const c = L.crosswalks[i]; if (Math.abs(m.x - c.x) < c.w / 2 + (c.walk === 'x' ? 4 : 1.6) && Math.abs(m.z - c.z) < c.d / 2 + (c.walk === 'z' ? 4 : 1.6)) return true; } return false; }
const UMS = {};
/** aRM = (거칠기, 금속, 발광, 흔들림). 발광 .2 = 걷는 사람, .3 = 차 빨강, .4 = 차 초록, .5 = 손바닥, ≥.7 = 항상 켜짐.
 *  kind: 'fade' 카메라 코앞에서 점점이 투명(기본), 'solid' 멀리 있는 것(discard 가 없어 숨은 면 제거가 됨), 'inst' InstancedMesh 전용 */
export function umat(kind = 'fade') {
  if (UMS[kind]) return UMS[kind];
  const UM = UMS[kind] = new THREE.MeshStandardMaterial({ vertexColors: true, map: atlas() }); UM.name = kind === 'fade' ? 'kit-uber' : 'kit-uber-' + kind; UM.userData.shared = true; if (kind === 'solid') UM.defines.NO_NEAR_FADE = '';
  UM.onBeforeCompile = (s) => {
    s.uniforms.uT = U.uT; s.uniforms.uSg = U.uSg;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRM; varying vec3 vRM; uniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vRM = aRM.xyz;
      if (aRM.w > .002) { float ph = position.x * 1.7 + position.z * 1.3, gust = .65 + .35 * sin(uT * .5 + position.x * .11);
        transformed += vec3(sin(uT * 1.9 + ph + position.y), sin(uT * 2.7 + ph) * .22, cos(uT * 1.6 + ph * 1.2 + position.y)) * (aRM.w * .36 * gust); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRM; uniform vec4 uSg;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;')
      .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
      { float gl = vRM.z; if (gl > .15) { float on = gl > .7 ? 1. : gl > .45 ? uSg.w : gl > .35 ? uSg.z : gl > .25 ? uSg.y : uSg.x;
        gl_FragColor.rgb = mix(diffuseColor.rgb * (gl > .45 || gl < .25 ? .08 : .2), diffuseColor.rgb, on); } }`);
  };
  UM.customProgramCacheKey = () => 'kit-uber-2';
  return UM;
}
/** 카메라에서 d m 떨어진 물건에 맞는 재질 (표면까지 4m 안쪽만 코앞 투명 재질) */
export const nearMat = (d) => d < 4 ? umat('fade') : umat('solid');
const RM = { matte: [.78, 0, 0], gloss: [.24, 0, 0], metal: [.34, .8, 0], glow: [.8, 0, 1], glass: [.1, 0, 0], sigW: [.6, 0, .2], sigR: [.5, 0, .3], sigC: [.5, 0, .4], sigH: [.6, 0, .5] };

/* ---------- 모델링 ---------- */
/** 깎은 상자: 44 삼각형인데 법선이 이어져 둥글어 보임 */
function chamfer(w, h, d, b) {
  const X = w / 2, Y = h / 2, Z = d / 2, P = [], N = [], I = [];
  const F = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  const H = [X, Y, Z], id = {};
  F.forEach(([n, u, v], f) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, c]) => {
    const sg = [0, 1, 2].map(i => n[i] + u[i] * a + v[i] * c); // 각 축의 부호
    const p = [0, 1, 2].map(i => sg[i] * (n[i] ? H[i] : H[i] - b));
    id[f + ':' + sg.map(Math.sign).join()] = P.length / 3; P.push(...p); N.push(...n);
  }));
  const g3 = (a, bb, c) => { // 바깥을 보도록 감기 순서 정리
    const A = P.slice(a * 3, a * 3 + 3), B = P.slice(bb * 3, bb * 3 + 3), C = P.slice(c * 3, c * 3 + 3), e = B.map((x, i) => x - A[i]), f = C.map((x, i) => x - A[i]);
    const cr = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const m = A.map((x, i) => x + B[i] + C[i]);
    cr[0] * m[0] + cr[1] * m[1] + cr[2] * m[2] >= 0 ? I.push(a, bb, c) : I.push(a, c, bb);
  };
  for (let f = 0; f < 6; f++) { const o = f * 4; g3(o, o + 1, o + 2); g3(o, o + 2, o + 3); }
  const face = (ax, s) => ax === 0 ? (s > 0 ? 0 : 1) : ax === 1 ? (s > 0 ? 2 : 3) : (s > 0 ? 4 : 5);
  if (b > 0) {
    for (const [a, c, e] of [[0, 1, 2], [0, 2, 1], [1, 2, 0]]) for (const sa of [1, -1]) for (const sc of [1, -1]) {
      const v = (f, se) => { const s = []; s[a] = sa; s[c] = sc; s[e] = se; return id[f + ':' + s.join()]; }; const fa = face(a, sa), fc = face(c, sc);
      g3(v(fa, -1), v(fa, 1), v(fc, 1)); g3(v(fa, -1), v(fc, 1), v(fc, -1));
    }
    for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) { const s = ':' + [sx, sy, sz].join(); g3(id[face(0, sx) + s], id[face(1, sy) + s], id[face(2, sz) + s]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  return g;
}
/** 울퉁불퉁한 덩어리 (나뭇잎, 눈더미) */
function lump(r, det, amp, seed) {
  const R = Array.isArray(r) ? r : [r, r, r], g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + amp * (Math.sin(x * 4.3 + seed) * Math.cos(y * 4.7 + seed * 1.7) + Math.sin(z * 5.1 + seed * .6) * .8);
    const l = Math.hypot(x / R[0], y / R[1], z / R[2]); n.setXYZ(i, x / R[0] / l, y / R[1] / l, z / R[2] / l); p.setXYZ(i, x * f * R[0], y * f * R[1], z * f * R[2]);
  }
  return g;
}
export class K extends Build {
  _add(geo, o = {}) { super._add(geo, o); const p = this.parts[this.parts.length - 1]; p.sw = o.sw !== undefined ? o.sw : this.sw; p.uv = o.uv; p.rm = o.rm; return this; }
  /* 기본 조각 수를 크기에 맞춰 줄임 (작은 눈·발·손잡이에 삼각형을 낭비하지 않도록) */
  ball(r, o = {}) { if (o.seg) return super.ball(r, o); const m = Array.isArray(r) ? Math.max(...r) : r; return super.ball(r, { ...o, seg: m < .035 ? 6 : m < .08 ? 9 : m < .16 ? 12 : m < .3 ? 15 : 20 }); }
  cap(r, h, o = {}) { return this._add(new THREE.CapsuleGeometry(r, Math.max(.001, h - r * 2), 3, o.seg || (r < .05 ? 7 : 10)), o); }
  tube(pts, r, o = {}) { return super.tube(pts, r, o.caps === undefined && r < .05 ? { ...o, caps: false } : o); }
  /** 가벼운 둥근 상자 */
  bx(w, h, d, o = {}) { return this._add(chamfer(w, h, d, o.b === undefined ? (Math.min(w, h, d) < .046 ? 0 : Math.min(.04, Math.min(w, h, d) * .22)) : o.b), o); }
  lump(r, o = {}) { return this._add(lump(r, o.det === undefined ? 2 : o.det, o.amp === undefined ? .07 : o.amp, o.seed || 1), o); }
  /** 아틀라스 글자판 (앞 +Z). o.glow 로 발광 */
  sign(name, w, h, o = {}) { atlas(); return this._add(new THREE.PlaneGeometry(w, h), { c: '#ffffff', m: 'matte', ...o, uv: REG[name] }); }
  /** 얇은 막대: 두 점 사이 */
  bar(a, b, r, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), g = new THREE.CylinderGeometry(o.r2 === undefined ? r : o.r2, r, L, o.seg || 7, 1, o.open !== false);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return this._add(g, o);
  }
  /** 두 가지 색 천 우산/차양 지붕: 반지름 R, 높이 h, 조각 n, 아래 물결 장식 */
  parasol(R, h, c1, c2, n = 8, o = {}) {
    for (let i = 0; i < n; i++) {
      const P = [], a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832, S = 3, ring = (k, y, rr) => { const a = a0 + (a1 - a0) * k; return [Math.cos(a) * rr, y, Math.sin(a) * rr]; };
      const prof = [[0, h], [R * .5, h * .72], [R, 0]];
      for (let j = 0; j < 2; j++) for (let s = 0; s < S; s++) { const A = ring(s / S, prof[j][1], prof[j][0]), B = ring((s + 1) / S, prof[j][1], prof[j][0]), C = ring(s / S, prof[j + 1][1], prof[j + 1][0]), D = ring((s + 1) / S, prof[j + 1][1], prof[j + 1][0]); if (j) P.push(...A, ...B, ...C); P.push(...B, ...D, ...C); }
      const v = (s) => -.05 - .13 * Math.sin(Math.PI * s / S);
      for (let s = 0; s < S; s++) { const A = ring(s / S, 0, R), B = ring((s + 1) / S, 0, R), C = ring(s / S, v(s), R * 1.01), D = ring((s + 1) / S, v(s + 1), R * 1.01); P.push(...A, ...B, ...C, ...B, ...D, ...C); }
      const n0 = P.length; for (let q = 0; q < n0; q += 9) P.push(P[q], P[q + 1] - .015, P[q + 2], P[q + 6], P[q + 7] - .015, P[q + 8], P[q + 3], P[q + 4] - .015, P[q + 5]); // 안쪽 면
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
      this._add(g, { ...o, c: i % 2 ? c2 : c1 });
    }
    return this;
  }
  /** 천 (양면). f(u,v) → [x,y,z], u·v 0~1, sw(u,v) 흔들림 0~1 */
  cloth(f, nu, nv, o = {}) {
    const P = [], pt = (i, j) => f(i / nu, j / nv);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i, j + 1), d = pt(i + 1, j + 1); P.push(...a, ...c, ...b, ...b, ...c, ...d); }
    const n0 = P.length; const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); smooth(g0);
    const Q = P.slice(), N = Array.from(g0.attributes.normal.array); for (let q = 0; q < n0; q += 9) for (const k of [0, 6, 3]) { Q.push(P[q + k] - N[q + k] * .012, P[q + k + 1] - N[q + k + 1] * .012, P[q + k + 2] - N[q + k + 2] * .012); N.push(-N[q + k], -N[q + k + 1], -N[q + k + 2]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    return this._add(g, o);
  }
  /** 정점을 합쳐 압축된 원형(proto) 만들기 */
  fold(o = {}) { const r = foldParts(this.parts, o); this.parts = []; return r; }
  /** 바로 쓰는 메시 (움직이는 물건용) */
  mesh(o = {}) { return protoMesh(this.fold(o), o); }
}
function smooth(g) { // 비색인 도형의 매끈한 법선
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, M = new Map(), key = i => Math.round(p.getX(i) * 500) + '_' + Math.round(p.getY(i) * 500) + '_' + Math.round(p.getZ(i) * 500);
  for (let i = 0; i < p.count; i++) { const k = key(i), a = M.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); M.set(k, a); }
  for (let i = 0; i < p.count; i++) { const a = M.get(key(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
}
const QUV = [0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 1], WHITE = 16 / AT;
/* 해시 버퍼 재사용 */
let HT = new Int32Array(1 << 15), HM = 0;
function foldParts(parts) {
  let n = 0; for (const p of parts) n += p.g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 3), col = new Uint16Array(n * 3), rm = new Uint8Array(n * 4), uv = new Uint16Array(n * 2), idx = new Uint32Array(n);
  let size = 1 << 12; while (size < n * 2) size <<= 1; if (HT.length < size) HT = new Int32Array(size); HM = HT.length - 1; HT.fill(-1);
  let m = 0, ii = 0;
  for (const p of parts) {
    const P = p.g.attributes.position.array, N = p.g.attributes.normal.array, C = p.g.attributes.color.array, cnt = p.g.attributes.position.count, r = p.rm || RM[p.m] || RM.matte, sw = p.sw, from = m;
    const r0 = r[0] * 255 | 0, r1 = r[1] * 255 | 0, r2 = r[2] * 255 | 0; const isF = typeof sw === 'function', s0 = isF ? 0 : (sw || 0) * 255 | 0;
    for (let i = 0; i < cnt; i++) {
      const a = i * 3, x = P[a], y = P[a + 1], z = P[a + 2], nx = Math.round(Math.max(-1, Math.min(1, N[a])) * 127), ny = Math.round(Math.max(-1, Math.min(1, N[a + 1])) * 127), nz = Math.round(Math.max(-1, Math.min(1, N[a + 2])) * 127), cr = C[a] * 65535 | 0, cg = C[a + 1] * 65535 | 0, cb = C[a + 2] * 65535 | 0;
      const uu = p.uv ? (p.uv[0] + (p.uv[2] - p.uv[0]) * QUV[i % 6 * 2]) * 65535 | 0 : WHITE * 65535 | 0, vv = p.uv ? (p.uv[1] + (p.uv[3] - p.uv[1]) * QUV[i % 6 * 2 + 1]) * 65535 | 0 : (1 - WHITE) * 65535 | 0;
      let h = Math.imul(Math.round(x * 2000), 73856093) ^ Math.imul(Math.round(y * 2000), 19349663) ^ Math.imul(Math.round(z * 2000), 83492791) ^ Math.imul(nx * 65536 + ny * 256 + nz, 2654435761) ^ Math.imul(cr + cg * 3, 40503) ^ uu;
      h = (h ^ (h >>> 15)) & HM; let j;
      while ((j = HT[h]) >= 0) {
        if (j >= from && nor[j * 3] === nx && nor[j * 3 + 1] === ny && nor[j * 3 + 2] === nz && Math.abs(pos[j * 3] - x) < 4e-4 && Math.abs(pos[j * 3 + 1] - y) < 4e-4 && Math.abs(pos[j * 3 + 2] - z) < 4e-4 && col[j * 3] === cr && col[j * 3 + 1] === cg && col[j * 3 + 2] === cb && uv[j * 2] === uu && uv[j * 2 + 1] === vv) break;
        h = (h + 1) & HM;
      }
      if (j < 0) { j = m++; HT[h] = j; pos[j * 3] = x; pos[j * 3 + 1] = y; pos[j * 3 + 2] = z; nor[j * 3] = nx; nor[j * 3 + 1] = ny; nor[j * 3 + 2] = nz; col[j * 3] = cr; col[j * 3 + 1] = cg; col[j * 3 + 2] = cb; rm[j * 4] = r0; rm[j * 4 + 1] = r1; rm[j * 4 + 2] = r2; rm[j * 4 + 3] = isF ? Math.max(0, Math.min(255, sw(x, y, z) * 255)) : s0; uv[j * 2] = uu; uv[j * 2 + 1] = vv; }
      idx[ii++] = j;
    }
    p.g.dispose();
  }
  return { n: m, ni: ii, pos: pos.slice(0, m * 3), nor: nor.slice(0, m * 3), col: col.slice(0, m * 3), rm: rm.slice(0, m * 4), uv: uv.slice(0, m * 2), idx: idx.slice(0, ii) };
}
function makeGeo(n, pos, nor4, col4, rm, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor4, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(col4, 4, true)); g.setAttribute('aRM', new THREE.BufferAttribute(rm, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true));
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? idx : new Uint16Array(idx), 1)); g.computeBoundingSphere(); return g;
}
export function protoMesh(p, o = {}) {
  const b = new Baker(1e6, o); b.add(p, new THREE.Matrix4()); const m = b.build(null)[0]; if (o.name) m.name = o.name; return m;
}
export const protoGeo = (p, o) => protoMesh(p, o).geometry;

/* ---------- 굽기 ---------- */
const SNOW = new THREE.Color('#f4f8ff');
/** 거리별 생략: 붙어 있는 조각의 지름이 큰 것부터 인덱스를 늘어놓고, 먼 구역은 앞부분만 그림 (화면에서 약 15px 보다 작은 조각만 빠짐).
 *  DET[i] 이상 조각까지의 인덱스 수 = proto.nb[i], 마지막 칸은 전부 */
const DET = [.9, .6, .4, .21, .1], NBAND = DET.length + 1, FAR = [44, 30, 20, 11, 6.5];
/** 표면까지 거리 d → 그릴 단계 (0 = 가장 큰 조각만) */
export const bandOf = (d) => { let i = 0; while (i < 5 && d <= FAR[i]) i++; return i; };
function sortParts(p) {
  const id = new Map(), par = new Int32Array(p.n), own = new Int32Array(p.n), find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let i = 0; i < p.n; i++) { par[i] = i; const k = (Math.round(p.pos[i * 3] * 2000) * 73856093) ^ (Math.round(p.pos[i * 3 + 1] * 2000) * 19349663) ^ (Math.round(p.pos[i * 3 + 2] * 2000) * 83492791); const o = id.get(k); if (o === undefined) id.set(k, own[i] = i); else own[i] = o; }
  for (let i = 0; i < p.ni; i += 3) { const a = find(own[p.idx[i]]), b = find(own[p.idx[i + 1]]); par[b] = a; par[find(own[p.idx[i + 2]])] = find(a); }
  const bx = new Map(); for (let i = 0; i < p.n; i++) { const r = find(own[i]); let b = bx.get(r); if (!b) bx.set(r, b = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]); for (let j = 0; j < 3; j++) { const v = p.pos[i * 3 + j]; if (v < b[j]) b[j] = v; if (v > b[j + 3]) b[j + 3] = v; } }
  for (const b of bx.values()) { const d = Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]); let k = 0; while (k < DET.length && d < DET[k]) k++; b.k = k; }
  const idx = new p.idx.constructor(p.ni), band = new Uint8Array(p.ni / 3), nb = new Array(NBAND).fill(0); for (let i = 0; i < band.length; i++) nb[band[i] = bx.get(find(own[p.idx[i * 3]])).k] += 3;
  const w = []; let q = 0; for (let k = 0; k < NBAND; k++) { w.push(q); q += nb[k]; nb[k] = q; } for (let i = 0; i < band.length; i++) { const k = band[i]; idx[w[k]++] = p.idx[i * 3]; idx[w[k]++] = p.idx[i * 3 + 1]; idx[w[k]++] = p.idx[i * 3 + 2]; }
  p.nb = nb; p.idx = idx; return p;
}
export class Baker {
  /** cell: 구역 크기(m), o.snow 0~1 = 윗면에 쌓인 눈 */
  constructor(cell = 20, o = {}) { this.cell = cell; this.map = new Map(); this.snow = o.snow || 0; this.tris = 0; }
  /** o: tint [r,g,b] 곱하기, ao 바닥 어둡기(0~1), snow 배율, see [x,z,…] 가려졌는지 살필 점들, h 키(m) */
  add(proto, mtx, o = {}) {
    if (proto.nb === undefined) sortParts(proto);
    const e = mtx.elements, k = Math.floor(e[12] / this.cell) + ',' + Math.floor(e[14] / this.cell);
    let c = this.map.get(k); if (!c) this.map.set(k, c = { list: [], n: 0, ni: 0, nb: new Array(NBAND).fill(0), see: [] });
    c.list.push([proto, mtx.clone(), o]); c.n += proto.n; c.ni += proto.ni; for (let i = 0; i < NBAND; i++) c.nb[i] += proto.nb[i]; if (o.see) for (const v of o.see) c.see.push(v); this.tris += proto.ni / 3; return this;
  }
  build(grp) { const out = [], g = this.cells(out, grp); while (!g.next().done); return out; }
  /** build 와 같지만 구역마다 slice() 를 기다려 화면이 멈추지 않게 함. slice 가 false 를 주면 그만둠 */
  async buildSliced(grp, slice) { const out = [], g = this.cells(out, grp); while (!g.next().done) if (await slice() === false) { this.map.clear(); break; } return out; }
  * cells(out, grp) {
    const mat = umat();
    for (const c of this.map.values()) {
      const P = new Float32Array(c.n * 3), N = new Int8Array(c.n * 4), C = new Uint16Array(c.n * 4), R = new Uint8Array(c.n * 4), UV = new Uint16Array(c.n * 2), I = c.n > 65535 ? new Uint32Array(c.ni) : new Uint16Array(c.ni);
      let v = 0; const w = [0, ...c.nb.slice(0, -1)];
      for (const [p, M, o] of c.list) {
        const e = M.elements, s = Math.hypot(e[0], e[1], e[2]) || 1, t = o.tint, ao = o.ao === undefined ? 0 : o.ao, sn = this.snow * (o.snow === undefined ? 1 : o.snow), y0 = e[13];
        for (let i = 0; i < p.n; i++) {
          const a = i * 3, b = (v + i) * 4, x = p.pos[a], y = p.pos[a + 1], z = p.pos[a + 2], nx = p.nor[a], ny = p.nor[a + 1], nz = p.nor[a + 2];
          const wy = e[1] * x + e[5] * y + e[9] * z + e[13]; P[(v + i) * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[(v + i) * 3 + 1] = wy; P[(v + i) * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          const Ny = (e[1] * nx + e[5] * ny + e[9] * nz) / s; N[b] = (e[0] * nx + e[4] * ny + e[8] * nz) / s; N[b + 1] = Ny; N[b + 2] = (e[2] * nx + e[6] * ny + e[10] * nz) / s;
          let k = 1; if (ao && p.rm[i * 4 + 2] === 0) { const h = Math.min(1, Math.max(0, (wy - y0) / .45)); k = 1 - ao * (1 - h) * (1 - h); }
          let r = p.col[a] * k, g = p.col[a + 1] * k, bl = p.col[a + 2] * k; if (t) { r *= t[0]; g *= t[1]; bl *= t[2]; }
          let rough = p.rm[i * 4], met = p.rm[i * 4 + 1];
          if (sn > 0 && Ny > 60 && p.rm[i * 4 + 2] === 0) { const w = Math.min(1, (Ny - 60) / 38) * sn; r += (SNOW.r * 65535 - r) * w; g += (SNOW.g * 65535 - g) * w; bl += (SNOW.b * 65535 - bl) * w; rough += (215 - rough) * w; met *= 1 - w; }
          C[b] = Math.min(65535, r); C[b + 1] = Math.min(65535, g); C[b + 2] = Math.min(65535, bl); C[b + 3] = 65535;
          R[b] = rough; R[b + 1] = met; R[b + 2] = p.rm[i * 4 + 2]; R[b + 3] = p.rm[i * 4 + 3];
          UV[(v + i) * 2] = p.uv[i * 2]; UV[(v + i) * 2 + 1] = p.uv[i * 2 + 1];
        }
        for (let b = 0, i = 0; b < NBAND; b++) { let k = w[b]; for (; i < p.nb[b]; i++) I[k++] = p.idx[i] + v; w[b] = k; } v += p.n;
      }
      const g = makeGeo(c.n, P, N, C, R, UV, I), me = new THREE.Mesh(g, mat), u = me.userData; me.castShadow = me.receiveShadow = true; me.name = 'props'; u.nb = c.nb; u.see = new Float32Array(c.see); u.all = u.cast = c.ni;
      out.push(me); if (grp) grp.add(me); yield;
    }
    this.map.clear();
  }
}
/** 구역 메시의 그릴 양 정하기. d = 카메라(모모)에서 표면까지. 그림자는 한 단계 거칠게 */
export function setBand(me, d) { const u = me.userData, b = bandOf(d); u.all = u.nb[b]; u.cast = u.nb[b > 4 ? 3 : b > 2 ? 2 : b > 0 ? 1 : 0]; me.geometry.setDrawRange(0, u.all); }
const shadowOn = function () { this.geometry.setDrawRange(0, this.userData.cast); }, shadowOff = function () { this.geometry.setDrawRange(0, this.userData.all); };
export const bandShadow = (me) => { me.onBeforeShadow = shadowOn; me.onAfterShadow = shadowOff; };

/** 같은 geometry 를 여러 메시가 나눠 쓸 때: 그리기 직전에 자기 양으로 맞춤 */
export const bandShared = (me) => { me.onBeforeRender = shadowOff; me.onBeforeShadow = shadowOn; };
/** 12ms 넘게 일했으면 화면에 한 번 양보. 취소되면(ctx.alive() 가 false) false */
export function slicer(ctx) { let t0 = performance.now(); return async () => { if (performance.now() - t0 > 12) { await new Promise(r => setTimeout(r)); t0 = performance.now(); } return !(ctx.alive && !ctx.alive()); }; }

/* ---------- 건물에 가려졌는지 (평면 시선 검사) ---------- */
/** 가장 낮은 건물도 10.7m 라서, 거리의 물건은 지도 타일만 보고 가림을 알 수 있음. 지도 밖은 트인 곳으로 봄 */
export class Sight {
  constructor(L) { this.L = L; this.w = L.cols; this.h = L.rows; this.s = new Uint8Array(L.cols * L.rows); for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.cols; c++) this.s[r * L.cols + c] = L.solid(c, r) ? 1 : 0; }
  wall(c, r) { return c >= 0 && r >= 0 && c < this.w && r < this.h && this.s[r * this.w + c] === 1; }
  /** (ax,az) → (bx,bz) 사이에 건물이 없는지. 두 끝 칸은 보지 않음 */
  clear(ax, az, bx, bz) {
    const L = this.L, t = L.tile, x = (ax - L.x0) / t, z = (az - L.z0) / t, dx = (bx - ax) / t, dz = (bz - az) / t, sx = dx < 0 ? -1 : 1, sz = dz < 0 ? -1 : 1, ex = Math.floor(x + dx), ez = Math.floor(z + dz), ix = dx ? Math.abs(1 / dx) : 1e9, iz = dz ? Math.abs(1 / dz) : 1e9;
    let c = Math.floor(x), r = Math.floor(z), tx = dx ? (dx < 0 ? x - c : c + 1 - x) * ix : 1e9, tz = dz ? (dz < 0 ? z - r : r + 1 - z) * iz : 1e9;
    for (let n = 0; n < 80; n++) { if (tx > 1 && tz > 1) return true; if (tx < tz) { c += sx; tx += ix; } else { r += sz; tz += iz; } if (c === ex && r === ez) return true; if (this.wall(c, r)) return false; }
    return true;
  }
  /** 점 목록 [x,z,…] 가운데 하나라도 보이는지 */
  any(ax, az, P) { for (let i = 0; i < P.length; i += 2) if (this.clear(ax, az, P[i], P[i + 1])) return true; return P.length === 0; }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
/** 위치 + Y회전(도) + 배율 행렬 */
export function mat(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) { return _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx * D2R, ry * D2R, rz * D2R)), _s.set(s, s, s)); }

/* ---------- 빛 번짐 / 빛 원뿔 (더하기 섞기, 드로우콜 1개) ---------- */
const FOGV = '\n#include <fog_pars_vertex>\n', FOGF = `
#include <fog_pars_fragment>
float clear_() {
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      return exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      return 1. - smoothstep(fogNear, fogFar, vFogDepth);
    #endif
  #else
    return 1.;
  #endif
}`;
const lin = new THREE.Color();
export class Halos {
  constructor() { this.l = []; }
  /** 둥근 번짐: 위치, 지름, 색, 세기, 반짝임 0~1 */
  dot(x, y, z, size, c, i = 1, tw = 0) { this.l.push([x, y, z, size, size, c, i, tw]); return this; }
  /** 아래로 퍼지는 빛 원뿔: 꼭대기 y1, 바닥 y0, 바닥 폭 w */
  cone(x, y1, y0, z, w, c, i = .3) { this.l.push([x, (y0 + y1) / 2, z, w, y1 - y0, c, i, -1]); return this; }
  build() {
    const n = this.l.length; if (!n) return null;
    const A = new Float32Array(n * 12), B = new Float32Array(n * 16), C = new Float32Array(n * 16), I = new Uint16Array(n * 6);
    this.l.forEach(([x, y, z, w, h, c, i, tw], k) => {
      lin.set(c); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], j) => { A.set([x, y, z], (k * 4 + j) * 3); B.set([a, b, w / 2, h / 2], (k * 4 + j) * 4); C.set([lin.r * i, lin.g * i, lin.b * i, tw], (k * 4 + j) * 4); });
      const o = k * 4; I.set([o, o + 1, o + 2, o, o + 2, o + 3], k * 6);
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('aK', new THREE.BufferAttribute(B, 4)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, toneMapped: false, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: { value: 0 } },
      vertexShader: `attribute vec4 aK, aC; varying vec2 vU; varying vec4 vC; uniform float uT; ${FOGV}
      void main() { vU = aK.xy; vC = aC; vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        if (aC.w < -.5) { vC.rgb *= smoothstep(1.5, 5., length(mvPosition.xz)); vec3 up = mat3(viewMatrix) * vec3(0., 1., 0.); vec3 rt = normalize(cross(up, -mvPosition.xyz)); mvPosition.xyz += rt * aK.x * aK.z + up * aK.y * aK.w; }
        else { float d = length(mvPosition.xyz); vC.rgb *= smoothstep(1.5, 5., d); mvPosition.xy += aK.xy * aK.zw * (1. + clamp((d - 16.) / 90., 0., .3)); mvPosition.xyz *= 1. - min(.35 / d, .3); vC.rgb *= 1. - aC.w * (.5 + .5 * sin(uT * 3. + position.x * 7. + position.z * 5.)); }
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; ${FOGF}
      void main() { float a;
        if (vC.w < -.5) { float t = (1. - vU.y) * .5, hw = mix(.1, 1., t); a = smoothstep(1., 0., abs(vU.x) / hw); a *= a * pow(1. - t, 1.15) * smoothstep(0., .04, t); }
        else { float d = length(vU); a = max(0., 1. - d); a = a * a * a * .75 + exp(-d * d * 26.) * .5 * step(d, 1.); }
        gl_FragColor = vec4(vC.rgb * a * clear_(), 1.);
        #include <colorspace_fragment>
      }`,
    });
    const me = new THREE.Mesh(g, m); me.name = 'props-halo'; me.renderOrder = 8; me.frustumCulled = false; me.onBeforeRender = () => { m.uniforms.uT.value = U.uT.value; }; return me;
  }
}
/* ---------- 바닥 그림자 + 빛 웅덩이 (드로우콜 1개) ---------- */
export class Pools {
  constructor() { this.l = []; }
  /** 접지 그림자: 폭 w, 깊이 d, 회전 ry(도), 세기 */
  dark(x, z, w, d, ry = 0, i = .42, y = .025) { this.l.push([x, y, z, w, d, ry, null, i]); return this; }
  light(x, z, w, c, i = .5, y = .03) { this.l.push([x, y, z, w, w, 0, c, i]); return this; }
  build() {
    const n = this.l.length; if (!n) return null;
    const A = new Float32Array(n * 12), B = new Float32Array(n * 8), C = new Float32Array(n * 16), I = new Uint16Array(n * 6);
    this.l.forEach(([x, y, z, w, d, ry, c, i], k) => {
      const ca = Math.cos(ry * D2R), sa = Math.sin(ry * D2R); c ? lin.set(c) : lin.setRGB(0, 0, 0);
      [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([a, b], j) => { const u = a * w / 2, v = b * d / 2; A.set([x + u * ca + v * sa, y, z - u * sa + v * ca], (k * 4 + j) * 3); B.set([a, b], (k * 4 + j) * 2); C.set(c ? [lin.r * i, lin.g * i, lin.b * i, 0] : [.05, .02, .06, i], (k * 4 + j) * 4); });
      const o = k * 4; I.set([o, o + 1, o + 2, o, o + 2, o + 3], k * 6);
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('aK', new THREE.BufferAttribute(B, 2)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: true, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      vertexShader: `attribute vec2 aK; attribute vec4 aC; varying vec2 vU; varying vec4 vC; ${FOGV}
      void main() { vU = aK; vC = aC; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; ${FOGF}
      void main() { float a; if (vC.a > 0.) { vec2 q = max(abs(vU) - .45, 0.) / .55; a = 1. - min(1., length(q)); a = a * a * (3. - 2. * a); } else { float d = min(1., length(vU)); a = pow(1. - d, 1.6); }
        a *= clear_(); gl_FragColor = vec4(vC.rgb * a, 1.);
        #include <colorspace_fragment>
        gl_FragColor = vec4(vC.a > 0. ? vec3(0.) : gl_FragColor.rgb, vC.a * a);
      }`,
    });
    const me = new THREE.Mesh(g, m); me.name = 'props-pool'; me.renderOrder = 2; me.frustumCulled = false; return me;
  }
}
