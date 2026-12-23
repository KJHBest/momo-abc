/* buildings-mat: 건물 재질 6종과 캔버스 그림판(벽돌, 간판·낙서, 창문 속 방) */
import { THREE, rng } from '../kit.js';
import { pickArt, shutter, tag, poster } from './buildings-art.js';

export const FONT = "'Andika','Arial Rounded MT Bold','Trebuchet MS',sans-serif";
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb = true, an = 8) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; return t; };
const TAU = Math.PI * 2;

/* ---------- 2D 그림 도우미 ---------- */
export const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
export function star(g, x, y, R, n = 5, k = .5, rot = 0) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot - Math.PI / 2 + i * Math.PI / n, r = i % 2 ? R * k : R; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }
export function heart(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * .55); g.bezierCurveTo(x - s * 1.1, y - s * .15, x - s * .55, y - s * .85, x, y - s * .3); g.bezierCurveTo(x + s * .55, y - s * .85, x + s * 1.1, y - s * .15, x, y + s * .55); g.closePath(); }
const ink = '#33283a';
/** 색칠 + 굵은 테두리 */
export const pop = (g, f, lw = 8, s = ink) => { g.lineJoin = g.lineCap = 'round'; g.lineWidth = lw; g.strokeStyle = s; g.stroke(); g.fillStyle = f; g.fill(); };
export function catFace(g, x, y, s, c = '#ff9f45', o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round'; const L = o.line || ink;
  g.beginPath(); g.moveTo(-.86, -.1); g.lineTo(-.8, -.98); g.quadraticCurveTo(-.74, -1.08, -.62, -.98); g.lineTo(-.28, -.68); g.quadraticCurveTo(0, -.76, .28, -.68); g.lineTo(.62, -.98); g.quadraticCurveTo(.74, -1.08, .8, -.98); g.lineTo(.86, -.1); g.bezierCurveTo(1.12, .82, .5, .86, 0, .86); g.bezierCurveTo(-.5, .86, -1.12, .82, -.86, -.1); g.closePath(); g.lineWidth = .15; g.strokeStyle = L; g.stroke(); g.fillStyle = c; g.fill();
  g.fillStyle = '#ffb7c4'; for (const k of [1, -1]) { g.beginPath(); g.moveTo(.68 * k, -.8); g.lineTo(.42 * k, -.58); g.lineTo(.72 * k, -.42); g.fill(); }
  g.strokeStyle = 'rgba(190,80,20,.75)'; g.lineWidth = .09; for (const a of [-.2, 0, .2]) { g.beginPath(); g.moveTo(a, -.66); g.lineTo(a * .8, -.42 + Math.abs(a) * -.3); g.stroke(); }
  g.fillStyle = '#fff4e2'; g.beginPath(); g.ellipse(0, .42, .44, .32, 0, 0, TAU); g.fill();
  g.fillStyle = L; for (const k of [1, -1]) { if (o.happy) { g.lineWidth = .1; g.strokeStyle = L; g.beginPath(); g.arc(.4 * k, .12, .15, Math.PI, TAU); g.stroke(); } else { g.fillStyle = L; g.beginPath(); g.ellipse(.4 * k, .04, .14, .19, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(.4 * k + .05, -.04, .055, 0, TAU); g.fill(); } }
  g.fillStyle = '#ff8f9d'; for (const k of [1, -1]) { g.globalAlpha = .7; g.beginPath(); g.ellipse(.66 * k, .32, .14, .09, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  g.fillStyle = '#e8637a'; g.beginPath(); g.ellipse(0, .26, .09, .065, 0, 0, TAU); g.fill();
  g.strokeStyle = L; g.lineWidth = .06; for (const k of [1, -1]) { g.beginPath(); g.arc(.11 * k, .35, .11, k > 0 ? .1 : 0, Math.PI * (k > 0 ? 1 : .9)); g.stroke(); }
  g.restore();
}
export function fish(g, x, y, s, c) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(.95, 0); g.bezierCurveTo(.6, -.7, -.3, -.62, -.55, -.08); g.lineTo(-1, -.45); g.quadraticCurveTo(-.86, 0, -1, .45); g.lineTo(-.55, .08); g.bezierCurveTo(-.3, .62, .6, .7, .95, 0); g.closePath(); g.lineWidth = .14; g.lineJoin = 'round'; g.strokeStyle = ink; g.stroke(); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = .07; for (const k of [-.2, .08]) { g.beginPath(); g.arc(k, 0, .3, -.9, .9); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(.58, -.12, .13, 0, TAU); g.fill(); g.fillStyle = ink; g.beginPath(); g.arc(.61, -.12, .07, 0, TAU); g.fill(); g.restore(); }
export function crown(g, x, y, s) { g.beginPath(); g.moveTo(x - s, y + s * .6); g.lineTo(x - s * 1.1, y - s * .5); g.lineTo(x - s * .5, y); g.lineTo(x, y - s * .8); g.lineTo(x + s * .5, y); g.lineTo(x + s * 1.1, y - s * .5); g.lineTo(x + s, y + s * .6); g.closePath(); }
export function drips(g, q, x0, x1, y, c, len = 40) { g.fillStyle = c; for (let x = x0; x < x1; x += 16 + q() * 26) { const w = 5 + q() * 6, h = len * (.3 + q()); g.beginPath(); g.roundRect ? g.roundRect(x, y - 8, w, h + 8, w / 2) : g.rect(x, y - 8, w, h + 8); g.fill(); g.beginPath(); g.arc(x + w / 2, y + h - 1, w * .72, 0, TAU); g.fill(); } }
/** 글자 그리기: f 뒤에 f·i·l 이 오면 글꼴이 둘을 한 글자로 붙이므로 한 글자씩 나눠 그림 (가운데 정렬) */
const put = (g, fn, t, x, y) => { if (!/f[fijlt]/i.test(t)) return g[fn](t, x, y); const ch = [...t], ws = ch.map(c => g.measureText(c).width); let a = x - ws.reduce((p, w) => p + w, 0) / 2; g.textAlign = 'left'; ch.forEach((c, i) => { g[fn](c, a, y); a += ws[i]; }); g.textAlign = 'center'; };
/** 폭에 맞춘 굵은 글자 */
export function fit(g, t, x, y, w, h, o = {}) { let s = h; const f = () => { g.font = `${o.wt || 'bold'} ${s}px ${o.font || FONT}`; }; f(); const m = g.measureText(t).width; if (m > w) { s *= w / m; f(); } g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; if (o.stroke) { g.lineWidth = s * (o.lw || .16); g.strokeStyle = o.stroke; put(g, 'strokeText', t, x, y + s * .36); } g.fillStyle = o.fill || '#fff'; put(g, 'fillText', t, x, y + s * .36); return s; }

/* ---------- 벽 무늬: RG = 노멀, B = 벽돌마다의 명암(줄눈 = 0) ---------- */
function bakeSurface(S, draw) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); draw(g, S);
  const im = g.getImageData(0, 0, S, S), d = im.data, H = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) H[i] = d[i * 4]; // R = 높이, B = 명암
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, l = H[y * S + ((x - 1) & (S - 1))], r = H[y * S + ((x + 1) & (S - 1))], u = H[((y - 1) & (S - 1)) * S + x], b = H[((y + 1) & (S - 1)) * S + x]; let nx = (l - r) / 255 * 1.6, ny = (b - u) / 255 * 1.6; const k = 1 / Math.hypot(nx, ny, 1); d[i * 4] = (nx * k * .5 + .5) * 255; d[i * 4 + 1] = (ny * k * .5 + .5) * 255; d[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); const t = tex(c, false, 8); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function brickTex() {
  return bakeSurface(512, (g, S) => {
    const q = rng('brick'), rows = 14, cols = 5, h = S / rows, w = S / cols;
    for (let j = 0; j < rows; j++) for (let i = -1; i <= cols; i++) {
      const id = rng('b' + j + ',' + ((i + cols) % cols)), x = i * w + (j % 2 ? w / 2 : 0), y = j * h, v = 95 + id() * 150, sh = id();
      const ht = 205 + id() * 50; g.fillStyle = `rgb(${ht * .72 | 0},0,${v * .94 | 0})`; rr(g, x + 3, y + 3, w - 6, h - 6, 7); g.fill();
      g.fillStyle = `rgb(${ht | 0},0,${v | 0})`; rr(g, x + 5.5, y + 5, w - 11, h - 10, 5); g.fill();
      if (sh > .8) { g.fillStyle = `rgba(${ht * .8 | 0},0,${v * .8 | 0},1)`; g.beginPath(); g.ellipse(x + w * (.2 + id() * .6), y + h * (.35 + id() * .3), 5 + id() * 8, 3 + id() * 2, 0, 0, TAU); g.fill(); }
    }
    void q;
  });
}
function stoneTex() { // 큰 돌 블록 (8×4 단), 잔잔한 결
  return bakeSurface(512, (g, S) => {
    const rows = 4, cols = 2, h = S / rows, w = S / cols;
    for (let j = 0; j < rows; j++) for (let i = -1; i <= cols; i++) { const id = rng('s' + j + ',' + ((i + cols) % cols)), x = i * w + (j % 2 ? w / 2 : 0), v = 185 + id() * 45; g.fillStyle = `rgb(150,0,${v * .9 | 0})`; rr(g, x + 2.5, j * h + 2.5, w - 5, h - 5, 6); g.fill(); g.fillStyle = `rgb(210,0,${v | 0})`; rr(g, x + 5, j * h + 5, w - 10, h - 10, 4); g.fill(); g.globalAlpha = .1; for (let k = 0; k < 14; k++) { g.fillStyle = k % 2 ? '#fff' : '#805080'; g.beginPath(); g.ellipse(x + 14 + id() * (w - 28), j * h + 12 + id() * (h - 24), 4 + id() * 14, 2 + id() * 4, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  });
}

/* ---------- 그림판 A: 간판·셔터·가게 안·포스터 ---------- */
const A1 = 1024, uvA = (x, y, w, h, H = A1) => [(x + 1) / A1, 1 - (y + h - 1) / H, (x + w - 1) / A1, 1 - (y + 1) / H];
export const AT = { sign: i => uvA((i % 2) * 512, 64 + (i >> 1) * 128, 512, 128), open: uvA(64, 0, 128, 64), no: i => uvA(192 + i * 64, 0, 64, 64), stripe: uvA(832, 0, 192, 64), shutter: i => i < 4 ? uvA(i * 256, 320, 256, 256) : uvA((i - 4) * 204, 832, 200, 192), room: i => uvA(i * 512, 576, 512, 256), 
  // 아래는 투명 그림판(decal)
  poster: i => uvA(i * 128, 768, 128, 192), ghost: i => uvA(0, i * 128, 512, 128), tag: i => i < 2 ? uvA(512 + i * 256, 0, 256, 256) : uvA((i - 2) % 4 * 256, i < 6 ? 256 : 512, 256, 256) };
export const NART = { shutter: 9, tag: 10, poster: 8 };
const SIGNC = [['#23425e', '#ffe9b8', '#ff7a5c'], ['#d9483b', '#fff4dc', '#ffd23f'], ['#1f6b57', '#fff1cf', '#ffb52e'], ['#f3c03e', '#4a2c3a', '#d9483b'], ['#5b3f86', '#ffe9b8', '#ff8fb3'], ['#fff1d8', '#c43d35', '#2d6a8a']];
export const signColor = (T, i) => SIGNC[(i * 2 + T.id.length) % SIGNC.length];

function drawAtlas(T, art) {
  const [c, g] = canvas(A1, A1), q = rng('atlas:' + T.id); g.fillStyle = '#fff'; g.fillRect(0, 0, A1, A1);
  // OPEN 팻말, 문 번호
  g.fillStyle = '#fff6e2'; g.fillRect(64, 0, 128, 64); g.strokeStyle = '#d9483b'; g.lineWidth = 6; rr(g, 70, 6, 116, 52, 12); g.stroke(); fit(g, 'OPEN', 128, 33, 96, 34, { fill: '#d9483b' });
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#2d4a6a' : '#2f6b50'; g.fillRect(192 + i * 64, 0, 64, 64); g.strokeStyle = '#ffe9b8'; g.lineWidth = 3; rr(g, 196 + i * 64, 6, 56, 52, 14); g.stroke(); fit(g, String(q.int(80) + 12), 224 + i * 64, 33, 44, 34, { fill: '#ffe9b8' }); }
  // 가게 간판
  T.shops.forEach((s, i) => {
    const x = (i % 2) * 512, y = 64 + (i >> 1) * 128, [bg, fg, ac] = signColor(T, i); g.save(); g.beginPath(); g.rect(x, y, 512, 128); g.clip();
    const gr = g.createLinearGradient(0, y, 0, y + 128); gr.addColorStop(0, bg); gr.addColorStop(1, bg); g.fillStyle = gr; g.fillRect(x, y, 512, 128); g.globalAlpha = .12; g.fillStyle = '#000'; g.fillRect(x, y + 96, 512, 32); g.fillStyle = '#fff'; g.fillRect(x, y, 512, 22); g.globalAlpha = 1;
    g.strokeStyle = ac; g.lineWidth = 5; rr(g, x + 12, y + 11, 488, 106, 20); g.stroke(); g.lineWidth = 2; g.strokeStyle = fg; rr(g, x + 20, y + 19, 472, 90, 14); g.stroke();
    const sz = fit(g, s, x + 256, y + 66, 372, 84, { fill: 'rgba(0,0,0,.35)' }); g.save(); g.translate(-3, -4); fit(g, s, x + 256, y + 66, 372, 84, { fill: fg }); g.restore();
    const hw = Math.min(200, g.measureText(s).width / 2) + 26; void sz; for (const k of [1, -1]) { star(g, x + 256 + k * hw, y + 64, 15); g.fillStyle = ac; g.fill(); if (hw < 180) { g.beginPath(); g.arc(x + 256 + k * (hw + 26), y + 64, 5, 0, TAU); g.fill(); } }
    g.restore();
  });
  // 셔터 그림 9장 (스테이지마다 다른 묶음) + 가로 골 명암
  const slat = (x, y, w, h, n) => { const d = h / n; for (let k = 0; k < n; k++) { g.fillStyle = 'rgba(20,16,40,.26)'; g.fillRect(x, y + (k + .81) * d, w, d * .19); g.fillStyle = 'rgba(20,16,40,.1)'; g.fillRect(x, y + (k + .56) * d, w, d * .25); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y + k * d, w, d * .19); } };
  art.sh.forEach((m, i) => { const x = i < 4 ? i * 256 : (i - 4) * 204, y = i < 4 ? 320 : 832, w = i < 4 ? 256 : 200, h = i < 4 ? 256 : 192; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(1, h / w); shutter(g, i, m, q, w); g.restore(); slat(x, y, w, h, 16); });
  // 가게 안 선반
  for (let r = 0; r < 2; r++) {
    const x = r * 512, y = 576; g.save(); g.beginPath(); g.rect(x, y, 512, 256); g.clip(); const gr = g.createLinearGradient(0, y, 0, y + 256); gr.addColorStop(0, r ? '#ffdf9e' : '#ffe7b4'); gr.addColorStop(1, r ? '#e79a5e' : '#d98a52'); g.fillStyle = gr; g.fillRect(x, y, 512, 256);
    g.globalAlpha = .25; for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? '#fff' : '#d9783f'; g.fillRect(x + k * 32, y, 16, 256); } g.globalAlpha = 1;
    for (let s = 0; s < 3; s++) { const sy = y + 84 + s * 72; let px = x + 10; while (px < x + 495) { const w = 14 + q() * 26, h = 22 + q() * 26, cl = q.pick(['#e8453c', '#3d86e0', '#ffd23f', '#4fb35b', '#ff8fb3', '#fff4e2', '#8e63d6', '#2fb5a6']); g.fillStyle = cl; if (q() < .4) { g.beginPath(); g.arc(px + w / 2, sy - w / 2, w / 2, 0, TAU); g.fill(); } else { rr(g, px, sy - h, w, h, 5); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(px + 3, sy - h * .62, w - 6, h * .26); } g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(px + 3, sy - h + 4, 3, h * .5); px += w + 5 + q() * 9; } g.fillStyle = '#8a4f2f'; g.fillRect(x, sy, 512, 9); g.fillStyle = 'rgba(90,40,20,.28)'; g.fillRect(x, sy + 9, 512, 10); }
    g.restore();
  }
  return tex(c);
}
/* ---------- 그림판 C: 벽에 바로 칠한 그림 (투명) ---------- */
function drawDecals(T, art) {
  const [c, g] = canvas(1024, 1024), q = rng('decal:' + T.id);
  const fade = (x, y, w, h, n) => { g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = .15 + q() * .4; g.beginPath(); g.ellipse(x + q() * w, y + q() * h, 3 + q() * 22, 1 + q() * 4, 0, 0, TAU); g.fill(); } g.restore(); };
  [['FRESH MILK', '#fff2dc', '#2f5d7a'], ['PIANO SHOP', '#ffe0a0', '#7a3b34']].forEach(([t, f, b], i) => { g.save(); g.beginPath(); g.rect(0, i * 128, 512, 128); g.clip(); g.globalAlpha = .6; g.fillStyle = b; rr(g, 6, i * 128 + 6, 500, 116, 8); g.fill(); g.globalAlpha = .88; g.strokeStyle = f; g.lineWidth = 5; rr(g, 16, i * 128 + 15, 480, 98, 6); g.stroke(); fit(g, t, 256, i * 128 + 65, 440, 82, { fill: f }); g.restore(); fade(0, i * 128, 512, 128, 150); });
  art.tg.forEach((m, i) => { const x = i < 2 ? 512 + i * 256 : (i - 2) % 4 * 256, y = i < 2 ? 0 : i < 6 ? 256 : 512; g.save(); g.beginPath(); g.rect(x, y, 256, 256); g.clip(); g.translate(x, y); tag(g, i, m, q); g.restore(); fade(x, y, 256, 256, 20); });
  art.po.forEach((o, i) => { g.save(); g.beginPath(); g.rect(i * 128, 768, 128, 192); g.clip(); g.translate(i * 128, 768); poster(g, o); g.restore(); });
  const t = tex(c); t.premultiplyAlpha = false; return t;
}
/* ---------- 그림판 B: 창문 속 방 24종 (6×4칸) ---------- */
export const ROOMS = 24;
export const uvR = i => { const c = i % 6, r = Math.floor(i / 6), w = 1024 / 6; return [(c * w + 1.5) / 1024, 1 - ((r + 1) * 256 - 1.5) / 1024, ((c + 1) * w - 1.5) / 1024, 1 - (r * 256 + 1.5) / 1024]; };
function drawRooms(T) {
  const [c, g] = canvas(1024, 1024), q = rng('rooms:' + T.id), w = 1024 / 6, h = 256;
  const CU = ['#ff8f7a', '#ffd98a', '#8fd0c8', '#fff4e2', '#b7a0e8', '#f58ab0', '#9fc36a', '#e8685a'];
  for (let i = 0; i < ROOMS; i++) {
    const x = (i % 6) * w, y = Math.floor(i / 6) * h; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const wall = q.pick([['#ffd98f', '#f2a35c'], ['#ffe4a8', '#e8935a'], ['#ffcf9a', '#dd7f5f'], ['#f7e0a0', '#d9a05c']]), gr = g.createRadialGradient(x + w / 2, y + 90, 10, x + w / 2, y + 120, 190); gr.addColorStop(0, wall[0]); gr.addColorStop(1, wall[1]); g.fillStyle = gr; g.fillRect(x, y, w, h);
    // 방 안: 전등 / 액자 / 책장
    const k = i % 6; if (k < 2) { g.fillStyle = '#6a4632'; g.fillRect(x + w / 2 - 1.5, y, 3, 52); g.fillStyle = k ? '#e8453c' : '#2fb5a6'; g.beginPath(); g.arc(x + w / 2, y + 74, 28, Math.PI, TAU); g.fill(); g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(x + w / 2, y + 76, 11, 0, TAU); g.fill(); }
    else if (k === 2) { g.fillStyle = '#8a4f2f'; g.fillRect(x + 28, y + 66, w - 56, 96); for (let s = 0; s < 2; s++) { let px = x + 34; while (px < x + w - 42) { const bw = 7 + q() * 8, bh = 26 + q() * 12; g.fillStyle = q.pick(CU); g.fillRect(px, y + 110 + s * 46 - bh, bw, bh); px += bw + 1.5; } } }
    else if (k === 3) { g.fillStyle = '#fff4e2'; g.fillRect(x + 48, y + 50, 72, 56); g.fillStyle = '#6cc6f2'; g.fillRect(x + 54, y + 56, 60, 44); g.fillStyle = '#4fb35b'; g.beginPath(); g.arc(x + 70, y + 108, 26, Math.PI, TAU); g.fill(); }
    g.fillStyle = 'rgba(120,60,40,.22)'; g.fillRect(x, y + 200, w, 56);
    // 커튼
    const cu = q.pick(CU), sty = i % 4, fold = (x0, x1) => { for (let a = x0; a < x1; a += 9) { g.fillStyle = 'rgba(90,40,60,.16)'; g.fillRect(a, y, 3.4, h); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(a + 5, y, 2, h); } };
    if (sty === 0) { for (const s of [0, 1]) { g.save(); g.beginPath(); if (s) { g.moveTo(x + w, y); g.lineTo(x + w * .5, y); g.quadraticCurveTo(x + w * .62, y + 130, x + w * .86, y + 160); g.lineTo(x + w * .84, y + h); g.lineTo(x + w, y + h); } else { g.moveTo(x, y); g.lineTo(x + w * .5, y); g.quadraticCurveTo(x + w * .38, y + 130, x + w * .14, y + 160); g.lineTo(x + w * .16, y + h); g.lineTo(x, y + h); } g.closePath(); g.fillStyle = cu; g.fill(); g.clip(); fold(s ? x + w * .5 : x, s ? x + w : x + w * .5); g.restore(); } }
    else if (sty === 1) { const H2 = 70 + q() * 60; g.fillStyle = cu; g.fillRect(x, y, w, H2); g.save(); g.beginPath(); g.rect(x, y, w, H2); g.clip(); fold(x, x + w); g.restore(); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x, y + H2, w, 5); g.fillRect(x + w / 2 - 1, y + H2, 2, 20); g.beginPath(); g.arc(x + w / 2, y + H2 + 24, 5, 0, TAU); g.fill(); }
    else if (sty === 2) { const n = 6 + q.int(10); for (let s = 0; s < n; s++) { g.fillStyle = 'rgba(255,248,232,.92)'; g.fillRect(x, y + s * 12, w, 8.5); g.fillStyle = 'rgba(110,70,60,.25)'; g.fillRect(x, y + s * 12 + 8.5, w, 2); } }
    else { for (const s of [0, 1]) { g.save(); g.beginPath(); g.rect(s ? x + w * .8 : x, y, w * .2, h); g.clip(); g.fillStyle = cu; g.fillRect(x, y, w, h); fold(x, x + w); g.restore(); } g.fillStyle = cu; for (let s = 0; s < 5; s++) { g.beginPath(); g.arc(x + (s + .5) * w / 5, y + 10, w / 9, 0, Math.PI); g.fill(); } g.fillRect(x, y, w, 12); }
    // 창가: 고양이, 화분, 곰 인형, 꽃병
    const o = i % 8, bx = x + w * (.35 + q() * .3), by = y + 224;
    if (o === 1 || o === 6) { const cc = o === 1 ? '#4a3a4c' : '#fff4e2'; g.fillStyle = cc; g.beginPath(); g.ellipse(bx, by - 14, 30, 38, 0, 0, TAU); g.fill(); g.lineWidth = 11; g.strokeStyle = cc; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx + 24, by + 8); g.quadraticCurveTo(bx + 58, by + 4, bx + 50, by - 30); g.stroke(); catFace(g, bx, by - 62, 27, cc, { line: o === 1 ? '#2b2030' : '#6a5560' }); }
    else if (o === 3 || o === 4) { g.fillStyle = '#d9704a'; g.beginPath(); g.moveTo(bx - 20, by - 18); g.lineTo(bx + 20, by - 18); g.lineTo(bx + 14, by + 22); g.lineTo(bx - 14, by + 22); g.fill(); g.fillStyle = '#4fa35b'; for (let s = 0; s < 7; s++) { g.save(); g.translate(bx, by - 20); g.rotate((s - 3) * .42); g.beginPath(); g.ellipse(0, -34, 9, 34, 0, 0, TAU); g.fill(); g.restore(); } if (o === 4) { g.fillStyle = '#ff6f91'; for (const [a, b] of [[-26, -58], [2, -74], [28, -56]]) { g.beginPath(); g.arc(bx + a, by + b, 10, 0, TAU); g.fill(); } } }
    else if (o === 7) { g.fillStyle = '#b9794a'; for (const [a, b, r] of [[0, 0, 26], [0, -40, 21], [-16, -56, 8], [16, -56, 8], [-24, -4, 10], [24, -4, 10]]) { g.beginPath(); g.arc(bx + a, by + b, r, 0, TAU); g.fill(); } g.fillStyle = '#ffe9c9'; g.beginPath(); g.arc(bx, by - 35, 9, 0, TAU); g.fill(); g.fillStyle = ink; for (const s of [-8, 8]) { g.beginPath(); g.arc(bx + s, by - 44, 3, 0, TAU); g.fill(); } g.beginPath(); g.arc(bx, by - 38, 3.4, 0, TAU); g.fill(); }
    // 안쪽 그늘
    const s1 = g.createLinearGradient(0, y, 0, y + 46); s1.addColorStop(0, 'rgba(60,24,40,.5)'); s1.addColorStop(1, 'rgba(60,24,40,0)'); g.fillStyle = s1; g.fillRect(x, y, w, 46); const s2 = g.createLinearGradient(x, 0, x + 26, 0); s2.addColorStop(0, 'rgba(60,24,40,.35)'); s2.addColorStop(1, 'rgba(60,24,40,0)'); g.fillStyle = s2; g.fillRect(x, y, 26, h);
    g.restore();
  }
  return tex(c);
}
export function blobTex() { const [c, g] = canvas(128, 128), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [.2, .72], [.45, .32], [.7, .1], [1, 0]].forEach(([a, v]) => r.addColorStop(a, `rgba(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0},1)`)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return tex(c, false, 2); }

/* ---------- 재질 ---------- */
let SHARED = null; // 벽돌·돌·빛 번짐은 스테이지가 바뀌어도 다시 쓴다
export function makeMaterials(T, key = '') {
  const art = pickArt(T, rng('art:' + T.id + key));
  SHARED = SHARED || { brick: brickTex(), stone: stoneTex(), blob: blobTex() }; for (const t of Object.values(SHARED)) t.userData.shared = true;
  const VS = ['#include <common>', '#include <common>\nattribute vec4 col; attribute vec4 ext; varying vec4 vCol; varying vec4 vExt; varying float vSnow; varying vec3 vWP; uniform float uSnow;'], VB = ['#include <begin_vertex>', '#include <begin_vertex>\nvCol = vec4(col.rgb * col.rgb, col.a); vExt = ext; vWP = position; vSnow = uSnow * smoothstep(.45, .85, normal.y) * (1. - ext.w);'], FS = 'varying vec4 vCol; varying vec4 vExt; varying float vSnow; varying vec3 vWP;\n';
  const snow = { value: T.snow || 0 }, SNOWC = 'vec3(.90,.94,1.)';
  const patch = (m, uni, f) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, uni, { uSnow: snow }); s.vertexShader = s.vertexShader.replace(...VS).replace(...VB); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FS + (f.head || '')); for (const [a, b] of f.rep) s.fragmentShader = s.fragmentShader.replace(a, b); }; m.customProgramCacheKey = () => 'bld-' + m.name; return m; };
  const std = (name, o) => { const m = new THREE.MeshStandardMaterial(o); m.name = 'bld-' + name; return m; };
  const wet = T.wet || 0;

  const wallRep = (paint) => [['#include <map_fragment>', `
    ${paint ? 'vec3 wt = texture2D(uBrick, vWuv).rgb;' : 'vec3 wt = mix(texture2D(uBrick, vWuv).rgb, texture2D(uStone, vWuv * .72).rgb, vExt.x); wt = mix(wt, vec3(.5,.5,.8), vExt.y);'}
    float br = smoothstep(.08, .34, wt.b), va = (wt.b - .66);
    float big = sin(vWP.x*.7+sin(vWP.y*.9)*1.3)*sin(vWP.z*.63+vWP.y*.41+1.7);
    ${paint ? 'vec4 mp = texture2D(map, vMapUv); vec3 bc = mp.rgb * (1. + va * .18); vec3 mo = bc * .8; diffuseColor.a *= mp.a;' : `vec3 bc = vCol.rgb * (1. + va * mix(.95,.35,vExt.x)) * (1. + big*.07); bc *= mix(vec3(1.07,.98,.9), vec3(.95,1.,1.07), step(.62, fract(wt.b*7.3)) * (1.-vExt.x));
    vec3 mo = mix(vCol.rgb * mix(.62,.5,vExt.x), vec3(.74,.67,.6), mix(.42,.0,vExt.x));`}
    diffuseColor.rgb = mix(mo, bc, br) * vCol.a;
    diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOWC}, vSnow);`],
  ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.95, uRough, br), .9, vSnow);'],
  ['#include <normal_fragment_maps>', `{ vec3 uv0 = normalize((viewMatrix * vec4(0.,1.,0.,0.)).xyz), tg = cross(uv0, normal); float tl = length(tg); if (tl > .3) { tg /= tl; vec3 bt = cross(normal, tg); vec2 nn = (wt.rg * 2. - 1.) * 1.15; normal = normalize(normal + tg * nn.x + bt * nn.y); } }`]];
  const wUni = { uBrick: { value: SHARED.brick }, uStone: { value: SHARED.stone }, uRough: { value: .86 - wet * .42 } }, wHead = 'uniform sampler2D uBrick, uStone; uniform float uRough; varying vec2 vWuv;\n';
  const wuv = (m, code) => { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.vertexShader = s.vertexShader.replace('varying vec3 vWP;', 'varying vec3 vWP; varying vec2 vWuv;').replace('vWP = position;', 'vWP = position; ' + code); }; return m; };
  const wall = wuv(patch(std('wall', {}), wUni, { head: wHead, rep: wallRep(false) }), 'vWuv = uv;');
  const mural = t => { const m = wuv(patch(std('mural', { map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { ...wUni, uSelf: { value: T.night * .2 } }, { head: wHead + 'uniform float uSelf;\n', rep: [...wallRep(true), ['#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * uSelf * mix(.7, 1.1, vExt.z);']] }), 'vWuv = ext.xy * 16.;'); return m; };

  const tail = [['#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb *= vCol.rgb * vCol.a; diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOWC}, vSnow);`], ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vExt.x, .9, vSnow);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = vExt.y * (1. - vSnow);'], ['#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vExt.z * uEm * (1. - vSnow);']];
  const em = { uEm: { value: 1.5 } };
  // vin 은 두 벌: 보통은 discard 없는 재질(숨은 면 제거가 됨), 카메라가 벽 가까이 갔을 때만 코앞 투명 재질
  const vmap = drawAtlas(T, art), mkVin = () => patch(std('vin', { map: vmap }), em, { head: 'uniform float uEm;\n', rep: tail }), vin = mkVin(), vinFade = mkVin(); vin.defines.NO_NEAR_FADE = '';
  const decal = patch(std('decal', { map: drawDecals(T, art), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), em, { head: 'uniform float uEm;\n', rep: tail });
  // 유리: 방 그림 + 하늘 반사(프레넬)
  const S = c => new THREE.Color(c);
  const glass = patch(std('glass', { map: drawRooms(T), roughness: .06 }), { uHi: { value: S(T.sky.top).lerp(S(T.sky.mid), .4) }, uLo: { value: S(T.sky.low) }, uDay: { value: 1 - T.night * .82 } }, { head: 'uniform vec3 uHi, uLo; uniform float uDay;\n', rep: [
    ['#include <map_fragment>', '#include <map_fragment>\nvec3 room = diffuseColor.rgb; diffuseColor.rgb = mix(room * vec3(.40,.44,.56), room * .55, vExt.x);'],
    ['#include <emissivemap_fragment>', `{ vec3 vw = normalize(vWP - cameraPosition), wn = normalize((vec4(normal, 0.) * viewMatrix).xyz), rf = reflect(vw, wn); float fr = .16 + .84 * pow(1. - saturate(-dot(vw, wn)), 3.);
      float cl = sin(vWP.x*.9 + vWP.z*1.1 + vWP.y*1.6) * .5 + .5; vec3 sky = mix(uLo, uHi, smoothstep(-.1, .7, rf.y)) * (.72 + .4 * smoothstep(.55, .8, cl));
      totalEmissiveRadiance += sky * fr * uDay * (1. - vExt.x * .55) * .8 + room * vec3(1.12,.94,.72) * vExt.x * 1.15; diffuseColor.rgb *= 1. - fr * uDay * .6; }`]] });
  const pane = std('pane', { color: '#dff2ff', roughness: .04, transparent: true, opacity: .13, depthWrite: false }); pane.defines.NO_NEAR_FADE = ''; // 유리는 벽 안쪽이라 카메라 코앞에 올 일이 없음
  const glow = new THREE.MeshBasicMaterial({ map: SHARED.blob, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false }); glow.name = 'bld-glow';
  glow.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace(...VS).replace('uniform float uSnow;', '').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCol = vec4(col.rgb * col.rgb, 1.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCol;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vCol.rgb;'); };
  const proxy = new THREE.MeshBasicMaterial({ color: '#4a3a44' }); proxy.shadowSide = THREE.FrontSide; proxy.name = 'bld-proxy';
  return { wall, vin, vinFade, decal, glass, pane, glow, proxy, mural };
}
