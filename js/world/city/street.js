/* =========================================================
   street: 뉴욕 골목 바닥 전부 (자갈·벽돌·아스팔트·인도·차도·연석·페인트·분필·눈·낙엽·물웅덩이)
   - 모모는 언제나 y=0 을 걷습니다. 차도만 -0.12 로 내려가고 횡단보도는 다시 0 으로 올라옵니다.
   - 바닥 재질은 하나의 셰이더(ground)를 나눠 씀: 월드 좌표 UV + 큰 얼룩 노이즈 + 벽 그늘(AO) + 젖은 반사 + 눈
   - 빛 웅덩이는 지도 전체를 덮는 작은 조명 지도(LM) 한 장: RGB = 빛, A = 벽 그늘/건물 자리
   ========================================================= */
import { THREE, rng } from '../kit.js';
import { buildExtra, hasExtra } from './street-extra.js';

const TILE = 4, ROAD_Y = -.12, EXT = 200, RAMP = 1.1;
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };

/* ---------- 공용 텍스처 (한 번 만들고 계속 재사용) ---------- */
const cache = {};
/** 이어 붙는 256² 노이즈: R 큰 얼룩, G 중간 얼룩, B 부드러운 웅덩이, A 잔무늬 */
export function noiseTex() {
  if (cache.noise) return cache.noise;
  const S = 256, d = new Uint8Array(S * S * 4), q = rng('ground-noise');
  const layer = (base, oct, ch) => {
    const out = new Float32Array(S * S); let amp = 1, n = base;
    for (let o = 0; o < oct; o++, n *= 2, amp *= .5) {
      const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = q();
      const ix = new Int32Array(S), fx = new Float32Array(S); for (let i = 0; i < S; i++) { const u = i / S * n, k = Math.floor(u), f = u - k; ix[i] = k; fx[i] = f * f * (3 - 2 * f); }
      for (let y = 0; y < S; y++) { const y0 = ix[y] * n, y1 = ((ix[y] + 1) % n) * n, fy = fx[y]; for (let x = 0; x < S; x++) { const a = ix[x], b = (a + 1) % n, f = fx[x], t = g[y0 + a] + (g[y0 + b] - g[y0 + a]) * f, u = g[y1 + a] + (g[y1 + b] - g[y1 + a]) * f; out[y * S + x] += (t + (u - t) * fy) * amp; } }
    }
    let lo = 1e9, hi = -1e9; for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; }
    for (let i = 0; i < out.length; i++) d[i * 4 + ch] = (out[i] - lo) / (hi - lo) * 255;
  };
  layer(4, 5, 0); layer(9, 4, 1); layer(6, 2, 2); layer(48, 2, 3);
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.userData.shared = true;
  return cache.noise = t;
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (a, k = 1) => `rgb(${a.map(v => clamp(v * k, 0, 255) | 0).join()})`;

/** 바닥 무늬 한 벌 (4m × 4m 이어 붙임): col = 색, nh = 법선 xy + 높이 */
function surf(kind) {
  if (cache[kind]) return cache[kind];
  const S = 1024, q = rng('surf-' + kind), [C, g] = cv(S), [H, h] = cv(S);
  let grain = 10, hgrain = 0, bump = 1;
  // 돌 하나: 색 + 볼록한 높이
  const stone = (x, y, w, d, col, r, top = 215) => {
    for (const ox of x + w > S ? [0, -S] : [0]) for (const oy of y + d > S ? [0, -S] : [0]) {
      const X = x + ox, Y = y + oy;
      const gr = g.createLinearGradient(X, Y, X + w * .3, Y + d); gr.addColorStop(0, css(col, 1.13)); gr.addColorStop(.55, css(col)); gr.addColorStop(1, css(col, .84));
      g.fillStyle = gr; rr(g, X, Y, w, d, r); g.fill();
      for (let i = 0; i < 6; i++) { const k = i * Math.min(w, d) * .045, v = 70 + (top - 70) * Math.sin((i + 1) / 6 * Math.PI / 2); h.fillStyle = css([v, v, v]); rr(h, X + k, Y + k, w - k * 2, d - k * 2, Math.max(2, r - k * .3)); h.fill(); }
    }
  };
  if (kind === 'cobble') {
    g.fillStyle = '#5a5048'; g.fillRect(0, 0, S, S); h.fillStyle = '#303030'; h.fillRect(0, 0, S, S);
    const rows = 16, rh = S / rows, pal = [[196, 188, 180], [178, 176, 178], [204, 190, 172], [166, 160, 160], [188, 172, 158], [172, 180, 190], [214, 204, 190]];
    for (let r = 0; r < rows; r++) { const n = 10, cut = []; for (let i = 0; i < n; i++) cut.push((i + (r % 2) * .5 + q.range(-.13, .13)) * S / n); for (let i = 0; i < n; i++) { const a = cut[i], b = i < n - 1 ? cut[i + 1] : cut[0] + S; const c = q.pick(pal), k = q.range(.88, 1.06); stone((a + 3 + S) % S, r * rh + 3 + q.range(-1, 1), b - a - 6, rh - 6, c.map(v => v * k), 15, q.range(195, 225)); } }
    grain = 13; hgrain = 7; bump = 2.6;
  } else if (kind === 'brick') {
    g.fillStyle = '#8d7a6a'; g.fillRect(0, 0, S, S); h.fillStyle = '#505050'; h.fillRect(0, 0, S, S);
    const N = 20, u = S / N, pal = [[206, 128, 100], [192, 112, 88], [218, 146, 114], [180, 104, 84], [212, 158, 126], [198, 120, 104]];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (x - y + 40) % 4; if (k !== 0 && k !== 3) continue; const c = q.pick(pal), t = q.range(.9, 1.08); stone(x * u + 2.5, y * u + 2.5, (k ? u : u * 2) - 5, (k ? u * 2 : u) - 5, c.map(v => v * t), 7, q.range(180, 205)); }
    grain = 12; hgrain = 6; bump = 1.7;
  } else if (kind === 'walk') {
    g.fillStyle = '#d2cdc6'; g.fillRect(0, 0, S, S); h.fillStyle = '#b8b8b8'; h.fillRect(0, 0, S, S);
    const n = 3, u = S / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = q.range(-9, 9), X = x * u, Y = y * u; g.fillStyle = css([212 + v, 206 + v, 198 + v]); g.fillRect(X, Y, u, u);
      const gr = g.createRadialGradient(X + u * q.range(.3, .7), Y + u * q.range(.3, .7), 10, X + u / 2, Y + u / 2, u * .7); gr.addColorStop(0, 'rgba(255,250,240,.16)'); gr.addColorStop(1, 'rgba(120,108,98,.13)'); g.fillStyle = gr; g.fillRect(X, Y, u, u);
      g.strokeStyle = 'rgba(255,250,242,.5)'; g.lineWidth = 7; g.strokeRect(X + 10, Y + 10, u - 20, u - 20);
      for (const [w, c, k] of [[13, '#8e8880', '#808080'], [6, '#6d665f', '#3a3a3a']]) { g.strokeStyle = c; h.strokeStyle = k; g.lineWidth = h.lineWidth = w; g.strokeRect(X, Y, u, u); h.strokeRect(X, Y, u, u); }
    }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(110,100,92,${q.range(.05, .16)})`; g.beginPath(); g.ellipse(q() * S, q() * S, q.range(5, 16), q.range(4, 12), q() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 5200; i++) { const x = q() * S, y = q() * S, l = q(); g.fillStyle = l < .5 ? `rgba(120,108,100,${q.range(.12, .4)})` : `rgba(255,252,244,${q.range(.2, .6)})`; g.beginPath(); g.arc(x, y, q.range(.8, 2.1), 0, TAU); g.fill(); }
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(96,86,84,${q.range(.25, .45)})`; g.beginPath(); g.ellipse(q() * S, q() * S, q.range(4, 7), q.range(3, 6), q() * 3, 0, TAU); g.fill(); }
    grain = 20; hgrain = 12; bump = 1;
  } else if (kind === 'lawn') { // 짧은 잔디: 누운 풀잎 획
    g.fillStyle = '#c6cfae'; g.fillRect(0, 0, S, S); h.fillStyle = '#707070'; h.fillRect(0, 0, S, S); g.lineCap = h.lineCap = 'round';
    for (let i = 0; i < 15000; i++) { const x = q() * S, y = q() * S, a = -Math.PI / 2 + q.range(-.7, .7), l = q.range(9, 22), v = q(), e = [x + Math.cos(a) * l, y + Math.sin(a) * l]; g.strokeStyle = v < .45 ? `rgba(118,140,88,${q.range(.25, .6)})` : v < .9 ? `rgba(226,236,188,${q.range(.25, .6)})` : 'rgba(250,244,190,.5)'; g.lineWidth = q.range(2, 4); g.beginPath(); g.moveTo(x, y); g.lineTo(...e); g.stroke(); const b = v < .45 ? 80 : 170; h.strokeStyle = `rgb(${b},${b},${b})`; h.lineWidth = 3; h.beginPath(); h.moveTo(x, y); h.lineTo(...e); h.stroke(); }
    grain = 10; hgrain = 6; bump = 1.1;
  } else if (kind === 'wood') { // 부두 널빤지 (한 장 25cm)
    g.fillStyle = '#4a382c'; g.fillRect(0, 0, S, S); h.fillStyle = '#181818'; h.fillRect(0, 0, S, S); const n = 16, u = S / n, pal = [[196, 158, 120], [184, 146, 110], [206, 170, 132], [176, 142, 112], [198, 166, 136]];
    for (let i = 0; i < n; i++) { const c = q.pick(pal), k = q.range(.9, 1.08), y = i * u; const cut = q.range(.15, .85) * S; stone(0, y + 2.5, cut - 2, u - 5, c.map(v => v * k), 4, 200); stone(cut + 2, y + 2.5, S - cut - 4, u - 5, c.map(v => v * k * q.range(.92, 1.06)), 4, 200);
      for (let j = 0; j < 9; j++) { g.strokeStyle = `rgba(${j % 2 ? '96,66,44' : '236,206,170'},${q.range(.12, .32)})`; g.lineWidth = q.range(1, 2.6); const yy = y + q.range(8, u - 8), x0 = q() * S * .6, w = q.range(120, 420); g.beginPath(); g.moveTo(x0, yy); g.quadraticCurveTo(x0 + w / 2, yy + q.range(-6, 6), x0 + w, yy + q.range(-3, 3)); g.stroke(); }
      for (const x of [14, cut - 14, cut + 14, S - 14]) for (const v of [.28, .72]) { g.fillStyle = '#5a4a40'; g.beginPath(); g.arc(x, y + u * v, 3.6, 0, TAU); g.fill(); } }
    grain = 10; hgrain = 5; bump = 1.4;
  } else { // asphalt
    g.fillStyle = '#c6c4c4'; g.fillRect(0, 0, S, S); h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
    for (let i = 0; i < 9000; i++) { const x = q() * S, y = q() * S, s = q.range(2, 5.5), l = q(); g.fillStyle = l < .5 ? `rgba(90,88,92,${q.range(.15, .5)})` : `rgba(255,252,246,${q.range(.12, .5)})`; g.beginPath(); g.arc(x, y, s / 2, 0, TAU); g.fill(); const v = l < .5 ? 100 : 165; h.fillStyle = `rgba(${v},${v},${v},.8)`; h.beginPath(); h.arc(x, y, s / 2 + .6, 0, TAU); h.fill(); }
    grain = 16; hgrain = 8; bump = .9;
  }
  const cd = g.getImageData(0, 0, S, S).data, hd = h.getImageData(0, 0, S, S).data, n = S * S;
  // 빠른 의사난수로 알갱이 + 법선
  const hh = new Float32Array(n); let s = 1234567;
  const R = () => (s = (Math.imul(s, 1664525) + 1013904223) | 0, (s >>> 16) / 65536 - .5);
  for (let i = 0; i < n; i++) { const e = R() * grain; cd[i * 4] += e; cd[i * 4 + 1] += e; cd[i * 4 + 2] += e; hh[i] = hd[i * 4] + R() * hgrain; }
  const out = new Uint8ClampedArray(n * 4), M = S - 1, k = bump * .9;
  for (let y = 0; y < S; y++) { const r = y * S, u = ((y - 1) & M) * S, d = ((y + 1) & M) * S; for (let x = 0; x < S; x++) { const i = r + x, o = i << 2; out[o] = 127.5 + (hh[r + ((x - 1) & M)] - hh[r + ((x + 1) & M)]) * k; out[o + 1] = 127.5 + (hh[u + x] - hh[d + x]) * k; out[o + 2] = hh[i]; out[o + 3] = 255; } }
  const mk = (data, srgb) => { const t = new THREE.DataTexture(data, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.userData.shared = true; return t; };
  return cache[kind] = { col: mk(new Uint8Array(cd.buffer), true), nh: mk(new Uint8Array(out.buffer), false) };
}

/* ---------- 데칼 그림책 (1024², 128px 칸 8×8) ---------- */
const AT = { man1: [0, 0, 2, 2], man2: [2, 0, 2, 2], grate: [4, 0, 2, 2], arrow: [6, 0, 2, 2], cat: [0, 2, 2, 2], flower: [2, 2, 2, 2], sun: [4, 2, 2, 2], rainbow: [6, 2, 2, 2], crack1: [0, 4, 2, 2], crack2: [2, 4, 2, 2], patch: [4, 4, 2, 2], bike: [6, 4, 2, 2], A: [0, 6, 1, 1], B: [1, 6, 1, 1], C: [2, 6, 1, 1], D: [3, 6, 1, 1], E: [4, 6, 1, 1], F: [5, 6, 1, 1], G: [6, 6, 1, 1], heart: [7, 6, 1, 1], slow: [0, 7, 3, 1], star: [3, 7, 1, 1], fish: [4, 7, 1, 1], abc: [6, 7, 2, 1] };
const FONT = "'Fredoka','Arial Rounded MT Bold','Nunito',Arial,sans-serif";
function atlas() {
  if (cache.atlas) return cache.atlas;
  const [C, g] = cv(1024), q = rng('atlas'), P = 128;
  const cell = (k, fn) => { const [x, y, w, d] = AT[k]; g.save(); g.beginPath(); g.rect(x * P + 1, y * P + 1, w * P - 2, d * P - 2); g.clip(); g.translate(x * P, y * P); g.lineCap = g.lineJoin = 'round'; fn(w * P, d * P); g.restore(); };
  const erase = (w, d, n, r) => { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = q.range(.3, .95); g.beginPath(); g.arc(q() * w, q() * d, q.range(.5, r), 0, TAU); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  const chalk = (k, fn) => cell(k, (w, d) => { fn(w, d); erase(w, d, w * d / 22, 1.5); });
  const S = (c, w, fn) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); fn(); g.stroke(); };
  // 맨홀: 별 무늬 / 격자 무늬
  const iron = (fn) => (w) => { const c = w / 2; const gr = g.createRadialGradient(c, c * .8, 10, c, c, c); gr.addColorStop(0, '#8b8a90'); gr.addColorStop(1, '#66646c'); g.fillStyle = 'rgba(40,34,36,.55)'; g.beginPath(); g.arc(c, c + 1, 124, 0, TAU); g.fill(); g.fillStyle = '#96949a'; g.beginPath(); g.arc(c, c, 118, 0, TAU); g.fill(); g.fillStyle = '#413d45'; g.beginPath(); g.arc(c, c, 107, 0, TAU); g.fill(); g.fillStyle = gr; g.beginPath(); g.arc(c, c, 101, 0, TAU); g.fill(); fn(c); };
  const raised = (fn) => { g.save(); g.translate(0, 3); g.fillStyle = g.strokeStyle = '#48444c'; fn(); g.restore(); g.fillStyle = g.strokeStyle = '#b3b1b8'; fn(); };
  cell('man1', iron(c => raised(() => { g.lineWidth = 7; for (const r of [88, 40]) { g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.arc(c + Math.cos(a) * 64, c + Math.sin(a) * 64, 9, 0, TAU); g.fill(); } g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, r = i % 2 ? 13 : 30; g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } g.fill(); })));
  cell('man2', iron(c => raised(() => { g.save(); g.beginPath(); g.arc(c, c, 94, 0, TAU); g.clip(); for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { rr(g, c + i * 21 - 7.5, c + j * 21 - 7.5, 15, 15, 4); g.fill(); } g.restore(); })));
  cell('grate', (w) => { rr(g, 18, 46, 220, 164, 14); g.fillStyle = 'rgba(40,34,36,.5)'; g.fill(); rr(g, 22, 50, 212, 154, 12); g.fillStyle = '#8a888e'; g.fill(); rr(g, 34, 62, 188, 130, 6); g.fillStyle = '#26222a'; g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = '#9d9ba2'; rr(g, 40 + i * 20.6, 60, 9, 134, 4); g.fill(); g.fillStyle = '#6a6870'; g.fillRect(46 + i * 20.6, 62, 3, 130); } g.fillStyle = '#8a888e'; g.fillRect(34, 122, 188, 10); });
  cell('arrow', () => { g.fillStyle = '#fff'; g.beginPath(); [[128, 14], [186, 104], [148, 98], [148, 244], [108, 244], [108, 98], [70, 104]].forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); erase(256, 256, 700, 2.2); });
  cell('bike', () => { g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 11; for (const x of [70, 186]) { g.beginPath(); g.arc(x, 150, 42, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(70, 150); g.lineTo(104, 92); g.lineTo(166, 92); g.lineTo(128, 150); g.lineTo(70, 150); g.moveTo(128, 150); g.lineTo(98, 78); g.moveTo(84, 78); g.lineTo(114, 78); g.moveTo(186, 150); g.lineTo(158, 70); g.lineTo(178, 66); g.stroke(); erase(256, 256, 600, 2); });
  // 분필 그림
  const W = '#fffdf6';
  chalk('cat', () => { S('#ffb765', 9, () => { g.arc(128, 142, 70, 0, TAU); }); S('#ffb765', 9, () => { g.moveTo(66, 108); g.lineTo(62, 40); g.lineTo(110, 74); g.moveTo(190, 108); g.lineTo(194, 40); g.lineTo(146, 74); }); g.fillStyle = W; for (const x of [102, 154]) { g.beginPath(); g.ellipse(x, 134, 8, 11, 0, 0, TAU); g.fill(); } S('#ff9dbb', 7, () => { g.moveTo(122, 154); g.lineTo(134, 154); g.lineTo(128, 162); g.closePath(); }); S(W, 6, () => { g.arc(115, 166, 13, 0, Math.PI); g.moveTo(154, 166); g.arc(141, 166, 13, 0, Math.PI); }); S(W, 5, () => { for (const s of [-1, 1]) for (const k of [-10, 4, 18]) { g.moveTo(128 + s * 44, 156 + k * .5); g.lineTo(128 + s * 100, 148 + k * 1.5); } }); });
  chalk('flower', () => { S('#8fe08a', 10, () => { g.moveTo(128, 136); g.quadraticCurveTo(120, 190, 132, 242); g.moveTo(126, 206); g.quadraticCurveTo(84, 204, 76, 172); g.moveTo(128, 214); g.quadraticCurveTo(168, 212, 178, 184); }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; S('#ff9dbb', 9, () => g.ellipse(128 + Math.cos(a) * 42, 86 + Math.sin(a) * 42, 26, 18, a, 0, TAU)); } g.fillStyle = '#ffe26a'; g.beginPath(); g.arc(128, 86, 19, 0, TAU); g.fill(); });
  chalk('sun', () => { S('#ffe26a', 10, () => g.arc(128, 128, 50, 0, TAU)); S('#ffc163', 10, () => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.moveTo(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70); const r = i % 2 ? 96 : 112; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } }); S(W, 7, () => { g.arc(128, 134, 24, .3, Math.PI - .3); }); g.fillStyle = W; for (const x of [110, 146]) { g.beginPath(); g.arc(x, 118, 7, 0, TAU); g.fill(); } });
  chalk('rainbow', () => { ['#ff8f8a', '#ffbf69', '#ffe673', '#92e08e', '#84cdf8', '#c5a6f5'].forEach((c, i) => S(c, 13, () => g.arc(128, 190, 112 - i * 15, Math.PI, 0))); S(W, 9, () => { for (const x of [34, 222]) { g.moveTo(x - 26, 210); g.arc(x - 10, 200, 14, Math.PI, 0); g.arc(x + 14, 204, 12, Math.PI, 0); g.lineTo(x + 28, 214); g.lineTo(x - 26, 214); } }); });
  chalk('heart', (w) => S('#ff8fb3', 10, () => { g.moveTo(64, 108); g.bezierCurveTo(-8, 56, 26, 6, 64, 40); g.bezierCurveTo(102, 6, 136, 56, 64, 108); }));
  chalk('star', () => S('#ffe673', 8, () => { for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, r = i % 2 ? 24 : 52; g.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); } }));
  chalk('fish', () => { S('#84cdf8', 8, () => { g.ellipse(54, 64, 36, 22, 0, 0, TAU); g.moveTo(88, 60); g.lineTo(116, 42); g.lineTo(114, 86); g.lineTo(88, 68); }); g.fillStyle = W; g.beginPath(); g.arc(36, 58, 5, 0, TAU); g.fill(); S(W, 5, () => { g.arc(60, 64, 10, -1, 1); }); });
  chalk('abc', () => { g.font = `700 104px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; [['a', '#ff9dbb', 48], ['b', '#ffe26a', 126], ['c', '#84cdf8', 204]].forEach(([t, c, x]) => { g.strokeStyle = c; g.strokeText(t, x, 66); }); });
  'ABCDEFG'.split('').forEach(t => cell(t, () => { g.font = `700 112px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(t, 64, 70); erase(128, 128, 130, 1.8); }));
  cell('slow', () => { g.font = `700 126px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('SLOW', 192, 70, 370); erase(384, 128, 500, 2.2); });
  // 금 간 자국 / 땜빵
  const crack = (k, n) => cell(k, () => { for (const [c, w, o] of [['rgba(255,250,240,.22)', 3, 2.5], ['rgba(38,32,36,.8)', 4, 0]]) { const p = rng('crk' + k); const walk = (x, y, a, len, wd) => { g.strokeStyle = c; for (let i = 0; i < len; i++) { g.lineWidth = Math.max(.8, wd * (1 - i / len) * w / 4); g.beginPath(); g.moveTo(x, y + o); a += p.range(-.6, .6); x += Math.cos(a) * 11; y += Math.sin(a) * 11; g.lineTo(x, y + o); g.stroke(); if (p() < .16 && wd > 2) walk(x, y, a + p.pick([-1, 1]) * p.range(.7, 1.2), len * .45, wd * .6); } }; for (let i = 0; i < n; i++) walk(128, 128, i / n * TAU + .4, 11, 4); } });
  crack('crack1', 2); crack('crack2', 3);
  cell('patch', () => { rr(g, 18, 40, 220, 172, 16); g.fillStyle = 'rgba(62,58,66,.42)'; g.fill(); g.lineWidth = 6; g.strokeStyle = 'rgba(34,30,36,.6)'; g.stroke(); for (let i = 0; i < 900; i++) { g.fillStyle = q() < .5 ? 'rgba(20,18,22,.35)' : 'rgba(255,250,240,.16)'; g.fillRect(24 + q() * 206, 46 + q() * 158, 2.4, 2.4); } });
  // 투명한 곳의 색을 칸 평균색으로 채워 가장자리 검은 테를 없앰
  const im = g.getImageData(0, 0, 1024, 1024).data;
  for (const [x, y, w, d] of Object.values(AT)) { const s = [0, 0, 0, 0]; for (let j = y * P; j < (y + d) * P; j += 4) for (let i = x * P; i < (x + w) * P; i += 4) { const k = (j * 1024 + i) * 4, a = im[k + 3]; s[0] += im[k] * a; s[1] += im[k + 1] * a; s[2] += im[k + 2] * a; s[3] += a; } const c = s.slice(0, 3).map(v => v / Math.max(1, s[3])); for (let j = y * P; j < (y + d) * P; j++) for (let i = x * P; i < (x + w) * P; i++) { const k = (j * 1024 + i) * 4; if (im[k + 3] < 40) { im[k] = c[0]; im[k + 1] = c[1]; im[k + 2] = c[2]; } } }
  const t = new THREE.DataTexture(new Uint8Array(im.buffer), 1024, 1024); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.shared = true;
  return cache.atlas = t;
}

/** 잎·꽃잎 한 장 (둥근 6각, 살짝 오목) */
export const leafShape = (l, w, round) => { const p = [0, 0, 0], e = round ? [[0, 1], [.75, .62], [.95, -.1], [0, -.95], [-.95, -.1], [-.75, .62]] : [[0, 1.05], [.62, .45], [.95, -.2], [0, -1], [-.95, -.2], [-.62, .45]]; e.forEach(([x, z]) => p.push(x * w, Math.abs(x) * w * .45 + z * z * l * .15, z * l)); return p; };
export const LEAF_IX = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 1];

/* ---------- 바닥 셰이더 ---------- */
const PARS = /* glsl */`
varying vec3 vWP; varying vec3 vNW; varying vec2 vG;
#ifdef PAINT
varying float vWear;
#endif
uniform sampler2D uCol, uNH, uNoise, uLM; uniform vec4 uMap; uniform float uWet, uSnow, uSn, uPud, uNight, uBump, uTime, uRough;
uniform vec3 uTint, uWall, uSkyT, uSkyL, uSpotP[4]; uniform vec4 uSpotC[4];
vec4 lmAt(vec2 p){ return texture2D(uLM, (p - uMap.xy) * uMap.zw); }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
#ifdef REFL
// 젖은 바닥 반사: 조명 지도(A = 건물 자리)를 따라 짧게 걸어가 벽을 만나면 그 벽의 창문·네온을 되비춤
vec3 mirror(vec3 o, vec3 d, float soft){
  float hl = max(length(d.xz), .02), st = STP / hl, t = .15 / hl, hit = -1.;
  for (int i = 0; i < STEPS; i++) { float t1 = t + st; float a = lmAt(o.xz + d.xz * t1).a; if (a > .5) { float e0 = t1 - st, e1 = t1; for (int j = 0; j < 4; j++) { t = (e0 + e1) * .5; if (lmAt(o.xz + d.xz * t).a > .5) e1 = t; else e0 = t; } hit = (e0 + e1) * .5; break; } t = t1; st *= 1.13; }
  vec3 sky = mix(uSkyL, uSkyT, clamp(d.y * 1.5 + .25, 0., 1.));
  if (hit < 0.) return mix(mix(uWall, sky, .5), sky, smoothstep(.02, .16, d.y));
  vec3 p = o + d * hit; float e = .6;
  vec2 g = vec2(lmAt(p.xz + vec2(e, 0.)).a - lmAt(p.xz - vec2(e, 0.)).a, lmAt(p.xz + vec2(0., e)).a - lmAt(p.xz - vec2(0., e)).a);
  float u = abs(g.x) > abs(g.y) ? p.z : p.x, h = p.y; vec2 blk = floor((p.xz + normalize(g + 1e-4) * .8) / 11.);
  float top = 11. + 7. * h21(blk);
  vec2 cl = vec2(u / 2.5, h / 3.4), id = floor(cl), f = fract(cl); float s = .06 + soft;
  float w = smoothstep(.24 - s, .24 + s, f.x) * smoothstep(.76 + s, .76 - s, f.x) * smoothstep(.2 - s, .2 + s, f.y) * smoothstep(.82 + s, .82 - s, f.y);
  float r = h21(id + blk * 7.); vec3 wc = r > .8 ? vec3(1., .3, .5) : r > .66 ? vec3(.25, .65, 1.) : vec3(1., .56, .17);
  vec3 c = uWall * (.75 + .5 * h21(blk + 3.)); c = mix(c, mix(sky * .55, wc * .85, step(1. - uNight * .62, h21(id * 1.7 + blk))), w * .85);
  vec3 L = lmAt(p.xz - normalize(g + 1e-4) * .9).rgb; c += L * L * 1.7 * smoothstep(3.6, 1.6, h) * smoothstep(-.4, .6, h);
  for (int i = 0; i < 4; i++) { vec2 q = p.xz - uSpotP[i].xz; float du = length(q) / 1.7, dv = (h - uSpotP[i].y) / 1.; c += uSpotC[i].rgb * uSpotC[i].a * 4.5 * exp(-du * du * du * du - dv * dv); }
  c = max(mix(vec3(dot(c, vec3(.3, .55, .15))), c, 1. + uNight * .5), 0.);
  return mix(c, sky, smoothstep(top - .3, top + .3, h));
}
#endif
`;
const MAPF = /* glsl */`
vec4 n1 = texture2D(uNoise, vWP.xz * .0271), n2 = texture2D(uNoise, vWP.zx * .117 + .37), lm = lmAt(vWP.xz), nh = texture2D(uNH, vG);
#ifdef DECAL
vec4 tx = texture2D(uCol, vG); nh = vec4(.5, .5, .6, 1.); diffuseColor.a *= tx.a;
#else
vec4 tx = texture2D(uCol, vG);
#endif
float up = step(.6, vNW.y), near = smoothstep(.0, .5, lm.a), macro = n1.r * .55 + n2.g * .45;
vec3 alb = tx.rgb * uTint * mix(.8, 1.16, macro) * mix(vec3(1.05, 1., .95), vec3(.95, 1., 1.05), n1.g);
#ifdef PAINT
alb = diffuseColor.rgb * (.55 + .55 * tx.g) * mix(.9, 1.08, macro);
float worn = smoothstep(.42, .66, n2.r * .6 + texture2D(uNoise, vWP.xz * .41).a * .4 + (.5 - nh.b) * .5);
diffuseColor.a *= 1. - max(vWear, 0.) * worn; float ice = step(vWear, -.5);
#else
alb *= diffuseColor.rgb;
#endif
#ifdef SLAB
alb *= .9 + .17 * h21(floor(vWP.xz * .75 + .001) + 11.);
#endif
// 벽 밑: 그늘 + 때
float dirt = smoothstep(.1, .55, lm.a + (n2.r - .5) * .3);
alb *= mix(vec3(1.), vec3(.76, .7, .66), dirt * .55 * (1. - uSnow)) * (1. - .42 * near * near);
// 물
float wt = uWet * up, pf = n1.b * .5 + n2.b * .42 + (1. - nh.b) * .16;
float pud = smoothstep(.0, .05, pf - uPud) * step(.001, wt) * up, damp = clamp(wt * (.55 + .7 * smoothstep(.3, .65, pf)), 0., 1.);
damp = max(damp, smoothstep(-.09, .0, pf - uPud) * step(.001, wt) * .8); 
alb *= mix(1., .58, damp) * (1. - .42 * pud);
#ifdef PAINT
pud = mix(pud, .5, ice); damp *= 1. - ice; if (ice > .5) alb = diffuseColor.rgb * (.92 + .14 * macro);
#endif
// 눈
float sn = 0.;
if (uSnow > 0.) { sn = up * smoothstep(.0, .2, n2.g * .5 + n1.r * .6 + near * .8 + (1. - nh.b) * .45 - (1.42 - uSn)) * uSnow;
#ifdef PAINT
sn *= 1. - ice * .75;
#endif
 float tr = texture2D(uNoise, vWP.xz * .33).r; alb = mix(alb, mix(vec3(.52, .62, .84), vec3(.76, .81, .93), tr * .5 + n1.g * .5), sn); pud *= 1. - sn; damp *= 1. - sn; }
diffuseColor.rgb = alb;
#ifdef DECAL
diffuseColor.a *= 1. - sn * .85;
#endif
`;
const NORF = /* glsl */`
vec2 bn = (nh.xy * 2. - 1.) * uBump * (1. - pud) * (1. - sn * .75);
if (sn > .01) { float e = .05; bn += sn * 1.1 * vec2(texture2D(uNoise, (vWP.xz - vec2(e, 0.)) * .33).r - texture2D(uNoise, (vWP.xz + vec2(e, 0.)) * .33).r, texture2D(uNoise, (vWP.xz - vec2(0., e)) * .33).r - texture2D(uNoise, (vWP.xz + vec2(0., e)) * .33).r); }
if (up > .5) normal = normalize((viewMatrix * vec4(normalize(vNW + vec3(bn.x, 0., bn.y)), 0.)).xyz);
`;
const EMIF = /* glsl */`
vec3 pool = lm.rgb * lm.rgb * (1.2 + uNight * .7) * (1. - uSnow * .7);
for (int i = 0; i < 4; i++) { vec2 q = vWP.xz - uSpotP[i].xz; pool += uSpotC[i].rgb * uSpotC[i].a * exp(-dot(q, q) * .16) * 1.1; }
totalEmissiveRadiance += pool * (alb * 1.15 + .03);
#ifdef REFL
float gl = max(pud, damp * uWet * .62);
if (gl > .02) {
  vec3 V = normalize(vWP - cameraPosition); float rip = (texture2D(uNoise, vWP.xz * .19 + uTime * .012).a - .5) + (texture2D(uNoise, vWP.zx * .27 - uTime * .015).a - .5);
  vec3 rn = normalize(vec3(bn.x * .22 * (1. - pud) + rip * .012, 1., bn.y * .22 * (1. - pud) + rip * .035));
  vec3 rd = reflect(V, rn); rd.y = abs(rd.y); float fr = mix(.07, 1., pow(1. - clamp(-V.y, 0., 1.), 3.));
  // 거친 곳은 위아래로 번진 반사
  float jit = (h21(floor(vWP.xz * 90.)) - .5) * (1. - pud) * .08; rd.y = max(.015, rd.y + jit);
  vec3 mr = mirror(vWP, normalize(rd), (1. - pud) * .16);
  totalEmissiveRadiance += mr * fr * gl * 1.05; diffuseColor.rgb *= 1. - .5 * fr * gl;
}
#endif
`;
function groundMat(U, s, o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...(o.mat || {}) });
  m.defines = { ...m.defines, ...(o.def || {}) }; if (U.refl) Object.assign(m.defines, U.hi ? { REFL: 1, STEPS: 16, STP: '.85' } : { REFL: 1, STEPS: 8, STP: '1.7' });
  const own = { uCol: { value: s.col }, uNH: { value: s.nh }, uTint: { value: new THREE.Color(o.tint || '#ffffff') }, uSn: { value: o.sn ?? .8 }, uPud: { value: o.pud ?? .62 }, uBump: { value: o.bump ?? 1 }, uRough: { value: o.rough ?? .9 } };
  m.userData.own = own;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U.u, own);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vWP; varying vec3 vNW; varying vec2 vG;
#ifdef PAINT
attribute float wear; varying float vWear;
#endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vNW = normal; vG = uv;
#ifdef PAINT
vWear = wear;
#endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <alphatest_fragment>', MAPF + '#include <alphatest_fragment>')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(uRough - nh.b * .12, .34, damp * .8);\n#ifdef REFL\nroughnessFactor = mix(roughnessFactor, .6, max(pud, damp * .7));\n#else\nroughnessFactor = mix(roughnessFactor, .05, pud);\n#endif\nroughnessFactor = mix(roughnessFactor, .82, sn);')
      .replace('#include <normal_fragment_maps>', NORF)
      .replace('#include <emissivemap_fragment>', EMIF);
  };
  m.customProgramCacheKey = () => 'street-ground';
  return m;
}

/* ---------- 납작한 도형 모으기 ---------- */
class Flat {
  constructor(alpha) { this.p = []; this.n = []; this.t = []; this.c = []; this.w = []; this.i = []; this.a = alpha; this.k = 0; }
  v(x, y, z, u, v, c, a = 1, w = 0, n) { this.p.push(x, y, z); if (n) this.n.push(...n); else this.n.push(0, 1, 0); this.t.push(u, v); this.c.push(c[0], c[1], c[2]); if (this.a) this.c.push(a); this.w.push(w); return this.k++; }
  face(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /** 위를 보는 사각형 (북서→남서→남동→북동) */
  rect(x0, z0, x1, z1, y, c, a = 1, w = 0) { const s = 1 / TILE, f = (x, z) => this.v(x, y, z, x * s, z * s, c, a, w); this.face(f(x0, z0), f(x0, z1), f(x1, z1), f(x1, z0)); }
  /** 임의 네 점 [x,z] 또는 [x,y,z], 알파는 점마다 */
  quad(pts, y, c, a = 1, w = 0) { if (pts.length < 4) pts = [...pts, pts[2]]; const s = 1 / TILE, A = Array.isArray(a) ? a : [a, a, a, a], id = pts.map((p, i) => { const x = p[0], z = p[p.length - 1], Y = p.length > 2 ? p[1] : y; return this.v(x, Y, z, x * s, z * s, c, A[i], w); }); const [q0, q1, q2] = pts, cr = (q1[0] - q0[0]) * (q2[q2.length - 1] - q0[q0.length - 1]) - (q1[q1.length - 1] - q0[q0.length - 1]) * (q2[0] - q0[0]); if (cr > 0) this.face(id[0], id[3], id[2], id[1]); else this.face(...id); }
  ring(x, z, r0, r1, y, c, a = 1, w = 0, a0 = 0, a1 = TAU, n = 40) { for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n; this.quad([[x + Math.cos(p) * r0, z + Math.sin(p) * r0], [x + Math.cos(p) * r1, z + Math.sin(p) * r1], [x + Math.cos(q) * r1, z + Math.sin(q) * r1], [x + Math.cos(q) * r0, z + Math.sin(q) * r0]], y, c, a, w); } }
  disc(x, z, r, y, c, a = 1, w = 0, n = 36) { this.ring(x, z, .001, r, y, c, a, w, 0, TAU, n); }
  line(x0, z0, x1, z1, t, y, c, a = 1, w = 0) { const d = Math.hypot(x1 - x0, z1 - z0) || 1, px = -(z1 - z0) / d * t / 2, pz = (x1 - x0) / d * t / 2; this.quad([[x0 + px, z0 + pz], [x1 + px, z1 + pz], [x1 - px, z1 - pz], [x0 - px, z0 - pz]], y, c, a, w); }
  /** 데칼: 그림책 칸을 x,z 에 w×d 크기, rot(라디안) 으로 */
  decal(k, x, z, w, d, rot = 0, y = .01, a = 1, c = [1, 1, 1]) { const [u, v, cw, ch] = AT[k], S = Math.sin(rot), C = Math.cos(rot), e = 1 / 1024, U0 = u / 8 + e, V0 = v / 8 + e, U1 = (u + cw) / 8 - e, V1 = (v + ch) / 8 - e; const f = (a1, b1, p, q) => { const X = a1 * w / 2, Z = b1 * d / 2; return this.v(x + X * C - Z * S, y, z + X * S + Z * C, p, q, c, a, 0); }; this.face(f(-1, -1, U0, V0), f(-1, 1, U0, V1), f(1, 1, U1, V1), f(1, -1, U1, V0)); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, this.a ? 4 : 3)); if (this.a) g.setAttribute('wear', new THREE.Float32BufferAttribute(this.w, 1)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/* ---------- 동네별 바닥 색 ---------- */
const LOOK = {
  village: { alley: '#ffffff', stone: '#d8cdbd', yard: ['#3f9d8a', '#e98a5a', '#fff6e4'] },
  soho: { alley: '#f0d4bc', stone: '#dcc8b2', yard: ['#c96a4c', '#f0b858', '#fff1dc'] },
  alphabet: { alley: '#aaa8ac', stone: '#dcd6cc', yard: ['#2f8fc0', '#ff8a5c', '#fff6e4'] },
  dumbo: { alley: '#e2d6ca', stone: '#d6cabb', yard: ['#3568a8', '#e9a24a', '#fff3e0'] },
  autumn: { alley: '#f6dcc4', stone: '#dccbb2', yard: ['#a8553c', '#e6a848', '#fff0da'] },
  chinatown: { alley: '#8a8494', stone: '#b8a8a8', yard: ['#b8403c', '#f0b050', '#ffe9c4'] },
  broadway: { walk: '#8f86a0', alley: '#75708c', stone: '#9a90ac', yard: ['#5a3fa8', '#ff6f9c', '#ffe9c4'] },
  snow: { alley: '#b4bccc', stone: '#d4dae6', yard: ['#4d86c4', '#d9584a', '#ffffff'] },
};
const POOLS = { chinatown: ['#ff6a4a', '#ffb84a', '#ff4a5e', '#ffd98a', '#ff8a3a', '#46d8b8'], broadway: ['#ff5fa8', '#ffb83a', '#ffcf70', '#4fb8ff', '#ffb040', '#ff7a4a', '#3fe0d0', '#ffd98a'], other: ['#ffc878', '#ffb45a', '#ffd9a0', '#ffc070'] };

export async function create(ctx) {
  const { L, T, quality } = ctx, hi = quality !== 'low', q = rng('street:' + L.key), look = LOOK[T.id] || LOOK.village;
  const group = new THREE.Group(); group.name = 'street';
  const { rows: R, cols: C, x0: X0, z0: Z0 } = L, X1 = X0 + C * TILE, Z1 = Z0 + R * TILE, at = L.at;
  const inMap = (c, r) => c >= 0 && r >= 0 && c < C && r < R;
  const isRoad = (h) => h === '=' || h === 'x', isWalk = (h) => h === '-' || h === ',';
  const near = (x, z, d) => [L.start, L.gift, ...L.spots].some(o => Math.hypot(o.x - x, o.z - z) < d);
  const wet = Math.max(T.wet, T.floor.alley === 'asphalt' && !T.snow ? .07 : 0);

  /* ----- 조명 지도 ----- */
  const PX = 5, LW = C * TILE * PX, LH = R * TILE * PX, lights = [], pal = POOLS[T.id] || POOLS.other;
  const occ = new Float32Array(LW * LH); for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) occ[y * LW + x] = L.solid(Math.floor(x / PX / TILE), Math.floor(y / PX / TILE)) ? 1 : 0;
  const tmp = new Float32Array(LW * LH), B = 3;
  for (let k = 0; k < 3; k++) { // 상자 흐림 3번 ≈ 가우시안
    for (let y = 0; y < LH; y++) { let s = 0; for (let i = -B; i <= B; i++) s += occ[y * LW + clamp(i, 0, LW - 1)]; for (let x = 0; x < LW; x++) { tmp[y * LW + x] = s / (B * 2 + 1); s += occ[y * LW + Math.min(LW - 1, x + B + 1)] - occ[y * LW + Math.max(0, x - B)]; } }
    for (let x = 0; x < LW; x++) { let s = 0; for (let i = -B; i <= B; i++) s += tmp[clamp(i, 0, LH - 1) * LW + x]; for (let y = 0; y < LH; y++) { occ[y * LW + x] = s / (B * 2 + 1); s += tmp[Math.min(LH - 1, y + B + 1) * LW + x] - tmp[Math.max(0, y - B) * LW + x]; } }
  }
  const lmData = new Uint8Array(LW * LH * 4), lmTex = new THREE.DataTexture(lmData, LW, LH); lmTex.magFilter = lmTex.minFilter = THREE.LinearFilter;
  const paintLM = () => {
    const [, g] = cv(LW, LH); g.fillStyle = '#000'; g.fillRect(0, 0, LW, LH); g.globalCompositeOperation = 'lighter'; g.setTransform(PX, 0, 0, PX, -X0 * PX, -Z0 * PX);
    for (const l of lights) { const c = new THREE.Color(l.c), s = `${c.getStyle().slice(4, -1)}`; g.save(); g.translate(l.x, l.z); g.scale(l.sx || 1, l.sz || 1); const gr = g.createRadialGradient(0, 0, 0, 0, 0, l.r); gr.addColorStop(0, `rgba(${s},${l.i})`); gr.addColorStop(.35, `rgba(${s},${l.i * .62})`); gr.addColorStop(.7, `rgba(${s},${l.i * .17})`); gr.addColorStop(1, `rgba(${s},0)`); g.fillStyle = gr; g.fillRect(-l.r, -l.r, l.r * 2, l.r * 2); g.restore(); }
    const d = g.getImageData(0, 0, LW, LH).data; for (let i = 0, n = LW * LH; i < n; i++) { lmData[i * 4] = d[i * 4]; lmData[i * 4 + 1] = d[i * 4 + 1]; lmData[i * 4 + 2] = d[i * 4 + 2]; lmData[i * 4 + 3] = occ[i] * 255; }
    lmTex.needsUpdate = true;
  };
  if (T.night > .1) {
    for (const e of L.edges) { const shop = isWalk(e.kinds[0]), step = shop ? 4.6 : 8.5; for (let s = step * .5; s < e.len; s += step * q.range(.85, 1.15)) { if (!shop && q() < .25) continue; const k = s / e.len, x = e.x0 + (e.x1 - e.x0) * k + e.nx * 1, z = e.z0 + (e.z1 - e.z0) * k + e.nz * 1; if (x < X0 + 3 || x > X1 - 3 || z < Z0 + 3 || z > Z1 - 3) continue; lights.push({ x, z, r: shop ? q.range(2.6, 3.6) : q.range(2.4, 3.2), sx: e.nx ? .8 : 1.15, sz: e.nz ? .8 : 1.15, c: q.pick(pal), i: (shop ? .85 : .7) * Math.min(1, T.night + .1) }); } }
    for (const w of L.crosswalks) lights.push({ x: w.x, z: w.z, r: 7, c: T.id === 'broadway' ? '#ffd9a0' : '#ffe0b0', i: .45 * T.night });
    lights.push({ x: L.gift.x, z: L.gift.z, r: 7, c: '#ffcf80', i: .55 * T.night });
  }
  paintLM();

  /* ----- 공용 유니폼 ----- */
  const V3 = (h) => new THREE.Color(h), wall = V3(T.walls[0]).lerp(V3(T.walls[1]), .5).multiplyScalar(T.night > .5 ? .22 : .5);
  const spotP = [], spotC = [], hue = ['#ff5f9e', '#ffb52e', '#38c8ff', '#8dff6a'];
  for (let i = 0; i < 4; i++) { const s = L.spots[i] || L.spots[0], c = V3(hue[i]); spotP.push(new THREE.Vector3(s.wx, 4.4, s.wz)); spotC.push(new THREE.Vector4(c.r, c.g, c.b, 0)); }
  const U = { hi, refl: wet > 0, u: { uNoise: { value: noiseTex() }, uLM: { value: lmTex }, uMap: { value: new THREE.Vector4(X0, Z0, 1 / (C * TILE), 1 / (R * TILE)) }, uWet: { value: wet }, uSnow: { value: T.snow }, uNight: { value: T.night }, uTime: { value: 0 }, uWall: { value: wall }, uSkyT: { value: V3(T.sky.top) }, uSkyL: { value: V3(T.sky.low) }, uSpotP: { value: spotP }, uSpotC: { value: spotC } } };
  const pudL = wet > .5 ? .525 : wet > .1 ? .635 : .68;

  /* ----- 바닥 조각 ----- */
  const ONE = [1, 1, 1], fl = {}, F = (k) => fl[k] || (fl[k] = new Flat(false)), paint = new Flat(true), dec = new Flat(true);
  // 마당 모양 정하기
  const yards = []; { const seen = new Set(); for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { if (at(c, r) !== 'o' || seen.has(c + ',' + r)) continue; const st = [[c, r]]; seen.add(c + ',' + r); let a = c, b = c, d = r, e = r; while (st.length) { const [x, y] = st.pop(); a = Math.min(a, x); b = Math.max(b, x); d = Math.min(d, y); e = Math.max(e, y); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + i, y + j) === 'o' && !seen.has((x + i) + ',' + (y + j))) { seen.add((x + i) + ',' + (y + j)); st.push([x + i, y + j]); } } yards.push({ c0: a, c1: b, r0: d, r1: e, x0: X0 + a * TILE, x1: X0 + (b + 1) * TILE, z0: Z0 + d * TILE, z1: Z0 + (e + 1) * TILE }); } }
  yards.sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0));
  const plans = T.snow ? ['rink', 'garden', 'hop'] : q.shuffle(['court', 'hop', 'garden']); if (!T.snow && plans[0] === 'garden' && q() < .5) [plans[0], plans[1]] = [plans[1], plans[0]];
  yards.forEach((y, i) => { const w = y.x1 - y.x0, d = y.z1 - y.z0; y.kind = Math.min(w, d) < 7 ? (plans[i % 3] === 'court' ? 'hop' : plans[i % 3]) : plans[i % 3]; if (y.kind === 'court' && Math.min(w, d) < 8) y.kind = 'hop'; if (Math.min(w, d) < 5) y.kind = 'sun'; if (Math.min(w, d) < 13 && Math.max(w, d) / Math.min(w, d) > 1.65) y.kind = 'market'; });
  const yardAt = (c, r) => yards.find(y => c >= y.c0 && c <= y.c1 && r >= y.r0 && r <= y.r1), alleyK = T.floor.alley;
  const kindOf = (c, r) => { const h = at(c, r); return h === '.' ? 'alley' : h === 'o' ? (['garden', 'sun', 'rink', 'market'].includes(yardAt(c, r).kind) ? 'yardB' : 'yardA') : isWalk(h) ? 'walk' : isRoad(h) ? 'road' : h === '^' ? 'lawn' : h === '_' ? 'deck' : null; };
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const k = kindOf(c, r); if (!k) continue; const x = X0 + c * TILE, z = Z0 + r * TILE; if (k === 'lawn') { for (const i of [0, 2]) F(k).rect(x + i, z, x + i + 2, z + TILE, .012, i ? [1.07, 1.06, 1.02] : [.92, .95, .94]); continue; } F(k).rect(x, z, x + TILE, z + TILE, at(c, r) === '=' ? ROAD_Y : 0, ONE); }
  // 지도 밖으로 이어지는 길
  const extTo = (c, r, dc, dr) => { const k = kindOf(c, r); if (!k) return; const x = X0 + c * TILE, z = Z0 + r * TILE, y = isRoad(at(c, r)) ? ROAD_Y : 0; for (let s = 0; s < EXT; s += 20) { const a = s, b = s + 20; if (dc) F(k).rect(dc > 0 ? X1 + a : X0 - b, z, dc > 0 ? X1 + b : X0 - a, z + TILE, y, ONE); else F(k).rect(x, dr > 0 ? Z1 + a : Z0 - b, x + TILE, dr > 0 ? Z1 + b : Z0 - a, y, ONE); } };
  for (let r = 0; r < R; r++) { extTo(0, r, -1, 0); extTo(C - 1, r, 1, 0); }
  for (let c = 0; c < C; c++) { extTo(c, 0, 0, -1); extTo(c, R - 1, 0, 1); }
  // 맨 아래 바탕. 강이 있으면 그쪽은 비워 둠 (물은 지도 한쪽 끝까지 이어져야 함), 공원은 지평선까지 잔디
  { const wc = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (at(c, r) === '~') wc.push(c); const e = at(C - 1, R >> 1); F('road').rect(wc.length && e !== '~' ? X0 + (Math.max(...wc) + 1) * TILE : -420, -420, wc.length && e === '~' ? X0 + Math.min(...wc) * TILE : 420, 420, -.5, [.8, .8, .8]);
    const open = (c) => { const l = []; for (let r = 0; r < R; r++) if (at(c, r) === '^') l.push(r); return l.length > 4 ? l : null; }, E = open(C - 1), W2 = open(0); for (const [l, s] of [[E, 1], [W2, -1]]) if (l) F('lawn').rect(s > 0 ? X1 : -420, -420, s > 0 ? 420 : X0, Z0 + (Math.max(...l) + 1) * TILE, -.004, [.96, .98, .96]);
    if (E || W2) { let a = C, b = 0; for (let c = 0; c < C; c++) if (at(c, 0) === '^') { a = Math.min(a, c); b = Math.max(b, c + 1); } if (b > a) F('lawn').rect(X0 + a * TILE, -420, X0 + b * TILE, Z0, -.004, [.96, .98, .96]); } }

  /* ----- 연석: 차도와 인도 사이 ----- */
  const stone = lin(look.stone), curbs = [];
  const W = F('walk'), rel = lin(look.walk || T.floor.walk), cs = stone.map((v, i) => v / Math.max(.05, rel[i]) * 1.02);
  const curb = (x0, z0, x1, z1, nx, nz) => { // n = 차도 쪽
    const len = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / len, tz = (z1 - z0) / len; curbs.push({ x0, z0, x1, z1, nx, nz, len });
    const prof = [[-.3, .004, 0, 1], [.0, .004, 0, 1], [.05, -.012, .6, .8], [.075, -.05, 1, .15], [.08, ROAD_Y - .01, 1, 0]];
    for (let s = 0; s < len; ) { const seg = Math.min(len - s, 1.5), k = q.range(.9, 1.08), c = cs.map(v => v * k), e = s + seg - .025, u0 = q.int(3) / 3;
      for (const [a, b, m] of [[s, e, 1], [e, s + seg, .45]]) for (let i = 0; i < prof.length - 1; i++) { const id = []; for (const [j, t] of [[i, a], [i, b], [i + 1, b], [i + 1, a]]) { const p = prof[j], x = x0 + tx * t + nx * p[0], z = z0 + tz * t + nz * p[0]; id.push(W.v(x, p[1], z, u0 + .06 + (t - s) / TILE * .55, .06 + (p[0] - p[1] + .3) / TILE, c.map(v => v * m), 1, 0, [nx * p[2], p[3], nz * p[2]])); } const flip = tx * nz - tz * nx < 0; if (flip) W.face(id[0], id[1], id[2], id[3]); else W.face(id[0], id[3], id[2], id[1]); }
      s += seg; }
    // 물받이 그늘
    const f = (o) => [[x0 + nx * o, z0 + nz * o], [x1 + nx * o, z1 + nz * o]], [a, b] = f(.07), [c, d] = f(.62);
    paint.quad([a, b, d, c], ROAD_Y + .005, [.02, .018, .025], [.55, .55, 0, 0], 0);
  };
  const runs = new Map(); // 같은 선 위 조각을 이어 붙이기
  const addRun = (key, a, b) => { const l = runs.get(key) || runs.set(key, []).get(key), t = l[l.length - 1]; if (t && Math.abs(t[1] - a) < .01) t[1] = b; else l.push([a, b]); };
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { if (at(c, r) !== '=') continue; for (const [dc, dr] of [[0, -1], [0, 1]]) { const h = at(c + dc, r + dr); if (inMap(c, r + dr) && h !== '#' && !isRoad(h)) addRun(`h|${Z0 + (r + (dr > 0 ? 1 : 0)) * TILE}|${-dr}`, X0 + c * TILE, X0 + (c + 1) * TILE); } }
  for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) { if (at(c, r) !== '=') continue; for (const dc of [-1, 1]) { const h = at(c + dc, r); if (inMap(c + dc, r) && h !== '#' && !isRoad(h)) addRun(`v|${X0 + (c + (dc > 0 ? 1 : 0)) * TILE}|${-dc}`, Z0 + r * TILE, Z0 + (r + 1) * TILE); } }
  for (const [k, l] of runs) { const [t, p, n] = k.split('|'), h = t === 'h', P = +p, N = +n, lo = h ? X0 : Z0, hi2 = h ? X1 : Z1; for (let [a, b] of l) { if (a <= lo + .01) { h ? curb(lo - 90, P, lo, P, 0, N) : curb(P, lo - 90, P, lo, N, 0); } if (b >= hi2 - .01) { h ? curb(hi2, P, hi2 + 90, P, 0, N) : curb(P, hi2, P, hi2 + 90, N, 0); } h ? curb(a, P, b, P, 0, N) : curb(P, a, P, b, N, 0); } }

  /* ----- 횡단보도 + 차선 ----- */
  const WHITE = lin(T.id === 'broadway' ? '#e6e2f4' : '#fbf6ea'), YEL = lin('#f6b52a'), ry = ROAD_Y + .006;
  for (const w of L.crosswalks) {
    const ax = w.walk === 'z', len = ax ? w.w : w.d, wid = ax ? w.d : w.w; // len = 차가 가는 방향 길이, wid = 걷는 방향 길이
    const P = (a, b) => ax ? [w.x + a, w.z + b] : [w.x + b, w.z + a], PY = (a, y, b) => ax ? [w.x + a, y, w.z + b] : [w.x + b, y, w.z + a];
    for (const s of [-1, 1]) { // 경사로
      const h = len / 2, n = [ax ? s * .11 : 0, 1, ax ? 0 : s * .11], id = [[h, 0, -wid / 2], [h, 0, wid / 2], [h + RAMP, ROAD_Y - .006, wid / 2], [h + RAMP, ROAD_Y - .006, -wid / 2]].map(([a, y, b]) => { const p = PY(a * s, y, b); return F('road').v(p[0], p[1], p[2], p[0] / TILE, p[2] / TILE, ONE, 1, 0, n); });
      const flip = (s > 0) === ax; flip ? F('road').face(id[0], id[1], id[2], id[3]) : F('road').face(id[0], id[3], id[2], id[1]);
      for (let i = 0; i < wid / 1; i++) { const b = -wid / 2 + .5 + i, ye = ROAD_Y + .02; paint.quad([PY((h + .12) * s, .0, b - .28), PY((h + .12) * s, .0, b + .28), PY((h + RAMP - .15) * s, ye, b + .02), PY((h + RAMP - .15) * s, ye, b - .02)], 0, WHITE, .92, .5); }
    }
    const base = lin({ alphabet: '#3fa6b8', soho: '#b8604a', village: '#7c6a86', chinatown: '#b03c3a', broadway: '#4b3a9a', dumbo: '#4a6d96', autumn: '#a5623f', snow: '#5c79ab' }[T.id] || '#777777'); // 살짝 물들인 바탕
    paint.quad([P(-len / 2 + .1, -wid / 2), P(len / 2 - .1, -wid / 2), P(len / 2 - .1, wid / 2), P(-len / 2 + .1, wid / 2)], .005, base, .62, .5);
    const n = Math.round(wid / 1); for (let i = 0; i < n; i++) { const b = -wid / 2 + (i + .5) * wid / n, h = wid / n * .29, e = len / 2 - .9; paint.quad([P(-e, b - h), P(e, b - h), P(e, b + h), P(-e, b + h)], .006, WHITE, .97, .38); }
    for (const s of [-1, 1]) paint.quad([P(s * (len / 2 - .45), -wid / 2), P(s * (len / 2 - .45), wid / 2), P(s * (len / 2 - .2), wid / 2), P(s * (len / 2 - .2), -wid / 2)], .006, WHITE, .95, .5);
    // 점자 블록
    for (const s of [-1, 1]) { const e = len / 2 - .7; paint.quad([P(-e, s * (wid / 2 + .12)), P(e, s * (wid / 2 + .12)), P(e, s * (wid / 2 + .8)), P(-e, s * (wid / 2 + .8))], .006, lin('#f2b437'), 1, .15); for (let a = -e + .12; a < e; a += .23) for (let k = 0; k < 3; k++) { const p = P(a, s * (wid / 2 + .24 + k * .22)); paint.ring(p[0], p[1], .001, .062, .008, lin('#ffd878'), 1, 0, 0, TAU, 6); } }
  }
  for (const o of L.roads) {
    const ax = o.axis === 'x', full = ax ? [X0, X1] : [Z0, Z1], a0 = o.a <= full[0] + .01 ? o.a - EXT : o.a + .7, b0 = o.b >= full[1] - .01 ? o.b + EXT : o.b - .7;
    const P = (a, b) => ax ? [a, o.c + b] : [o.c + b, a], hw = o.w / 2, cw = L.crosswalks.filter(w => Math.abs((ax ? w.z : w.x) - o.c) < hw && (ax ? w.x > o.a && w.x < o.b : w.z > o.a && w.z < o.b)).map(w => ax ? [w.x - w.w / 2, w.x + w.w / 2] : [w.z - w.d / 2, w.z + w.d / 2]).sort((p, r) => p[0] - r[0]);
    const seg = []; let s = a0; for (const [p, r] of cw) { seg.push([s, p - RAMP - .5]); s = r + RAMP + .5; } seg.push([s, b0]);
    const bar = (a, b, u, v, c, al = .95, wr = .5) => { for (let t = a; t < b; t += 24) paint.quad([P(t, u), P(Math.min(b, t + 24), u), P(Math.min(b, t + 24), v), P(t, v)], ry, c, al, wr); };
    const dirR = ax ? 1 : -1; // +축 방향으로 가는 차의 오른쪽 (우측통행)
    const lane = o.w > 10 ? 3.1 : hw - .5;
    for (const [a, b] of seg) {
      if (b - a < 1) continue;
      // 바퀴 자국
      for (const u of [-1, 1]) for (const k of [.28, .72]) { const m = u * lane * k; for (let t = a; t < b; t += 40) { const e = Math.min(b, t + 40), D = [.02, .02, .03]; paint.quad([P(t, m - .4), P(e, m - .4), P(e, m), P(t, m)], ry, D, [0, 0, .2, .2]); paint.quad([P(t, m), P(e, m), P(e, m + .4), P(t, m + .4)], ry, D, [.2, .2, 0, 0]); } }
      bar(a, b, -.2, -.075, YEL, 1, .45); bar(a, b, .075, .2, YEL, 1, .45);
      if (o.w > 10) { // 넓은 길: 초록 자전거길 + 주차 칸
        const g = lin('#4aa56a'); bar(a, b, 3.35, 5.05, g, .85, .6); bar(a, b, 3.22, 3.34, WHITE); bar(a, b, 5.06, 5.18, WHITE);
        bar(a, b, -3.34, -3.22, WHITE); for (let t = Math.ceil(a / 6) * 6; t < b; t += 6) bar(t, t + .12, -5.6, -3.22, WHITE);
        for (let t = a + 6; t < b; t += 18) if (Math.abs(t) < 90) { const p = P(t, 4.2); dec.decal('bike', p[0], p[1], 1.5, 1.5, ax ? Math.PI / 2 : 0, ROAD_Y + .012); }
      }
    }
    cw.forEach(([p, r]) => { for (const [e, d] of [[p - RAMP - .75, 1], [r + RAMP + .75, -1]]) { const u = d * dirR, lo = u > 0 ? .4 : -lane, hi3 = u > 0 ? lane : -.4; bar(e - .22, e + .22, lo, hi3, WHITE, 1, .4); const m = u * lane * .5, rot = ax ? d * Math.PI / 2 : d > 0 ? Math.PI : 0; const q1 = P(e - d * 3.2, m), q2 = P(e - d * 7, m); dec.decal('arrow', q1[0], q1[1], 1.6, 2.6, rot, ROAD_Y + .012, .92); if (Math.abs(q2[0]) < 80) dec.decal('slow', q2[0], q2[1], 2.7, 1.9, rot, ROAD_Y + .012, .92); } });
    // 맨홀·배수구·땜빵
    for (let t = Math.max(o.a, a0) + 4; t < Math.min(o.b, b0); t += q.range(7, 11)) { if (cw.some(([p, r]) => t > p - 2.8 && t < r + 2.8)) continue; const u = q.pick([-1, 1]), k = q(), p = P(t, u * lane * .5); if (k < .5) dec.decal(q.pick(['man1', 'man2']), p[0], p[1], 1.25, 1.25, q() * 6, ROAD_Y + .012); else if (k < .8) dec.decal('patch', p[0], p[1], q.range(1.8, 2.8), q.range(1.6, 2.4), ax ? 0 : Math.PI / 2, ROAD_Y + .01); else dec.decal('crack1', p[0], p[1], 3, 3, q() * 6, ROAD_Y + .01); const g = P(t + 2, u * (hw - .5)); dec.decal('grate', g[0], g[1], 1.05, 1.05, ax ? 0 : Math.PI / 2, ROAD_Y + .012); }
  }

  /* ----- 벽 밑 디딤돌 띠, 바닥 경계석 ----- */
  const dark = stone.map(v => v * .42), sc = stone.map(v => v * .93);
  for (const e of L.edges) {
    const len = e.len, tx = (e.x1 - e.x0) / len, tz = (e.z1 - e.z0) / len, B0 = -.02, B1 = .42; if (isWalk(e.kinds[0])) continue;
    for (let s = 0; s < len; s += 1) { const k = q.range(.88, 1.06), a = s + .012, b = Math.min(len, s + 1) - .012, f = (t, o) => [e.x0 + tx * t + e.nx * o, e.z0 + tz * t + e.nz * o]; paint.quad([f(s, B0), f(s + 1, B0), f(s + 1, B1 + .03), f(s, B1 + .03)], .004, dark, .8); paint.quad([f(a, B0), f(b, B0), f(b, B1), f(a, B1)], .006, sc.map(v => v * k), 1, .12); }
  }
  const band = (x0, z0, x1, z1, hw2 = .17) => { const h = Math.abs(x1 - x0) > .01, len = Math.abs(h ? x1 - x0 : z1 - z0); for (let s = 0; s < len; s += .8) { const k = q.range(.88, 1.08), a = Math.min(x0, x1), b = Math.min(z0, z1); const f = h ? [a + s, b - hw2, a + s + .8, b + hw2] : [a - hw2, b + s, a + hw2, b + s + .8]; paint.rect(f[0], f[1], f[2], f[3], .005, dark, .85); paint.rect(f[0] + .015, f[1] + .015, f[2] - .015, f[3] - .015, .006, stone.map(v => v * k), 1, .1); } };
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const h = at(c, r); for (const [dc, dr] of [[1, 0], [0, 1]]) { const k = at(c + dc, r + dr); if (h === '#' || k === '#' || h === '~' || k === '~' || isRoad(h) || isRoad(k)) continue; const cl = (v) => isWalk(v) ? 1 : v === 'o' ? 2 : v === '^' ? 4 : v === '_' ? 5 : 3; if (cl(h) === cl(k)) continue; const x = X0 + (c + 1) * TILE, z = Z0 + (r + 1) * TILE; dc ? band(x, z - TILE, x, z) : band(x - TILE, z, x, z); } }

  /* ----- 마당 그림 ----- */
  const [ya, yb, yc] = look.yard.map(lin), Y = .006;
  const chalkAt = (k, x, z, s, rot = 0, a = .95) => dec.decal(k, x, z, k === 'abc' ? s * 2 : s, s, rot, .011, a);
  const hop = (x, z, s = .95) => { // 알파벳 사방치기 (남 → 북)
    const cols = ['#ff7f6a', '#ffc247', '#5cc48a', '#4fb0e8', '#b58af0', '#ff94bb', '#ffa552'].map(lin), box = (cx, cz, i, t) => { paint.rect(cx - s / 2, cz - s / 2, cx + s / 2, cz + s / 2, Y, yc, .97, .3); paint.rect(cx - s / 2 + .06, cz - s / 2 + .06, cx + s / 2 - .06, cz + s / 2 - .06, Y, cols[i], .95, .4); dec.decal(t, cx, cz, s * .78, s * .78, 0, .011); };
    const S = s; box(x, z + S * 2.5, 0, 'A'); box(x, z + S * 1.5, 1, 'B'); box(x - S / 2, z + S * .5, 2, 'C'); box(x + S / 2, z + S * .5, 3, 'D'); box(x, z - S * .5, 4, 'E'); box(x - S / 2, z - S * 1.5, 5, 'F'); box(x + S / 2, z - S * 1.5, 6, 'G');
    paint.ring(x, z - S * 2, .001, S * .98, Y, yc, .97, .3, Math.PI, TAU, 20); paint.ring(x, z - S * 2.03, .001, S * .9, Y, lin('#ffe07a'), .97, .35, Math.PI, TAU, 20); dec.decal('heart', x, z - S * 2.45, .8, .8, 0, .011);
  };
  const tufts = [], blooms = [];
  for (const y of yards) {
    const w = y.x1 - y.x0, d = y.z1 - y.z0, cx = (y.x0 + y.x1) / 2, cz = (y.z0 + y.z1) / 2;
    if (y.kind === 'court') {
      const m = 1.1, hx = w / 2 - m, hz = d / 2 - m, t = .1; paint.rect(cx - hx, cz - hz, cx + hx, cz + hz, Y, ya, .95, .16);
      const kw = Math.min(2.1, hx * .4), kd = Math.min(5, hz * 1), zb = cz - hz, r3 = Math.min(hx - .7, hz * 1.35, 6.4);
      paint.ring(cx, zb + 1.2, .001, r3, Y, yb, .95, .18, 0, Math.PI, 40); paint.rect(cx - r3, zb, cx + r3, zb + 1.2, Y, yb, .95, .18);
      paint.rect(cx - kw, zb, cx + kw, zb + kd, Y, ya.map(v => v * .72), .97, .16);
      const ln = (a, b, c, e) => paint.line(a, b, c, e, t, Y, yc, .97, .4);
      ln(cx - kw, zb, cx - kw, zb + kd); ln(cx + kw, zb, cx + kw, zb + kd); ln(cx - kw, zb + kd, cx + kw, zb + kd);
      paint.ring(cx, zb + kd, 1.5 - t, 1.5, Y, yc, .97, .4, 0, TAU, 40); paint.ring(cx, zb + 1.2, r3 - t, r3, Y, yc, .97, .4, 0, Math.PI, 44); ln(cx - r3 + t / 2, zb, cx - r3 + t / 2, zb + 1.2); ln(cx + r3 - t / 2, zb, cx + r3 - t / 2, zb + 1.2);
      for (const [a, b, c, e] of [[-1, -1, 1, -1], [-1, 1, 1, 1], [-1, -1, -1, 1], [1, -1, 1, 1]]) ln(cx + a * hx, cz + b * hz, cx + c * hx, cz + e * hz);
      if (d > 23) { // 깊은 마당: 남쪽에도 반쪽 코트와 가운데 원
        const zt = cz + hz; paint.ring(cx, zt - 1.2, .001, r3, Y, yb, .95, .18, Math.PI, TAU, 40); paint.rect(cx - r3, zt - 1.2, cx + r3, zt, Y, yb, .95, .18); paint.rect(cx - kw, zt - kd, cx + kw, zt, Y, ya.map(v => v * .72), .97, .16); ln(cx - kw, zt - kd, cx - kw, zt); ln(cx + kw, zt - kd, cx + kw, zt); ln(cx - kw, zt - kd, cx + kw, zt - kd); paint.ring(cx, zt - kd, 1.5 - t, 1.5, Y, yc, .97, .4, 0, TAU, 40); paint.ring(cx, zt - 1.2, r3 - t, r3, Y, yc, .97, .4, Math.PI, TAU, 44); for (const s of [-1, 1]) ln(cx + s * (r3 - t / 2), zt - 1.2, cx + s * (r3 - t / 2), zt);
        ln(cx - hx, cz, cx + hx, cz); paint.ring(cx, cz, .001, 2.5, Y, ya.map(v => v * .72), .97, .16); paint.ring(cx, cz, 2.5, 2.62, Y, yc, .97, .4); dec.decal('star', cx, cz, 2.6, 2.6, 0, .011);
      } else { paint.ring(cx, cz + hz, .001, 1.7, Y, yb, .9, .4, Math.PI, TAU, 24); paint.ring(cx, cz + hz, 1.7, 1.8, Y, yc, .97, .4, Math.PI, TAU, 24); dec.decal('star', cx, cz + hz - .85, 1.3, 1.3, 0, .011); }
      if (w > 20) { for (const s of [-1, 1]) hop(cx + s * (hx - 1.9), cz + .4, .9); }
    } else if (y.kind === 'hop') {
      const cols = ['#ffcf5a', '#5cc6c0', '#ff9a7a', '#a8d86a', '#8fbef5'].map(lin);
      for (let i = 0, n = Math.round(w * d / 16); i < n; i++) { // 말랑한 색 얼룩
        const r = q.range(1, 1.9), x = q.range(y.x0 + r + .3, y.x1 - r - .3), z = q.range(y.z0 + r + .3, y.z1 - r - .3), c = cols[i % cols.length], p1 = q() * 6, p2 = q() * 6, N = 48, R2 = (a) => r * (1 + .16 * Math.sin(a * 2 + p1) + .1 * Math.sin(a * 3 + p2)); for (let k = 0; k < N; k++) { const a = k / N * TAU, b = (k + 1) / N * TAU; paint.quad([[x, z], [x + Math.cos(a) * R2(a), z + Math.sin(a) * R2(a)], [x + Math.cos(b) * R2(b), z + Math.sin(b) * R2(b)], [x, z]], Y, c, .85, .24); } }
      const s = d > 9 ? 1.05 : .88, hx = L.gift && L.gift.x > y.x0 && L.gift.x < y.x1 && L.gift.z > y.z0 && L.gift.z < y.z1 ? (L.gift.x < cx ? y.x1 - 2.4 : y.x0 + 2.4) : cx; hop(hx, cz + s * .3, s);
      for (const [k, z2] of [['rainbow', 2.2], ['sun', 1.8], ['cat', 1.8]]) { const x = q.range(y.x0 + 1.4, y.x1 - 1.4), z = q.range(y.z0 + 1.4, y.z1 - 1.4); if (Math.abs(x - hx) > 2.2) chalkAt(k, x, z, z2, q.range(-.4, .4)); }
    } else if (y.kind === 'garden' || y.kind === 'sun') {
      const rad = Math.min(w, d) / 2 - (y.kind === 'sun' ? .35 : .7), pal2 = ['#e9c48a', '#c9694a', '#f3e3c4', '#4f9a8e', '#e39a52'].map(lin), k = rad / 5;
      if (y.kind === 'garden' && !T.snow) { // 풀밭 모서리
        const gc = lin(T.tree === 'autumn' ? '#a8a24a' : '#6fae4e'); for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = sx > 0 ? y.x1 : y.x0, pz = sz > 0 ? y.z1 : y.z0, ex = Math.max(0, w / 2 - rad - .35), n = 14, ri = rad + .42; for (let i = 0; i < n; i++) { const a = i / n * Math.PI / 2, b = (i + 1) / n * Math.PI / 2, A = [cx + sx * (Math.cos(a) * ri), cz + sz * Math.sin(a) * ri], B2 = [cx + sx * (Math.cos(b) * ri), cz + sz * Math.sin(b) * ri], X = (v) => clamp(v, y.x0 + .5, y.x1 - .5), Z = (v) => clamp(v, y.z0 + .5, y.z1 - .5), o1 = a < Math.PI / 4 ? [px - sx * .5, A[1]] : [A[0], pz - sz * .5], o2 = b <= Math.PI / 4 + .001 ? [px - sx * .5, B2[1]] : [B2[0], pz - sz * .5]; paint.quad([[X(A[0]), Z(A[1])], [X(o1[0]), Z(o1[1])], [X(o2[0]), Z(o2[1])], [X(B2[0]), Z(B2[1])]], Y, gc, 1, .1); } paint.quad([[clamp(cx + sx * ri * .7071, y.x0 + .5, y.x1 - .5), pz - sz * .5], [px - sx * .5, pz - sz * .5], [px - sx * .5, clamp(cz + sz * ri * .7071, y.z0 + .5, y.z1 - .5)], [cx + sx * ri * .7071, cz + sz * ri * .7071]], Y, gc, 1, .1);
          for (let i = 0, N = Math.min(150, w * d * .42); i < N; i++) { const x = px - sx * q.range(.6, w / 2 - .6), z = pz - sz * q.range(.6, d / 2 - .6); if (Math.hypot(x - cx, z - cz) > ri + .15 && !near(x, z, 1.2)) (i % 4 === 3 ? blooms : tufts).push([x, z]); }
          for (let i = 0, N = w * d * .08; i < N; i++) { const r = q.range(.5, 1.3), x = px - sx * q.range(.6 + r, Math.max(1.3 + r, w / 2 - .6)), z = pz - sz * q.range(.6 + r, Math.max(1.3 + r, d / 2 - .6)); if (Math.hypot(x - cx, z - cz) > ri + r * 1.1) paint.ring(x, z, .001, r, Y, i % 2 ? gc.map(v => v * .8) : gc.map((v, k) => v * (k === 2 ? .9 : 1.25)), [0, .55, .55, 0].reverse(), .2, 0, TAU, 22); } }
      }
      const ringT = (r0, r1, n, cs2, gap = .02) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + gap / r1, b = (i + 1) / n * TAU - gap / r1; paint.ring(cx, cz, r0 + .015, r1 - .015, Y, cs2[i % cs2.length].map(v => v * q.range(.88, 1.08)), 1, .14, a, b, n > 30 ? 1 : 2); } };
      paint.disc(cx, cz, rad + .04, .005, lin('#5b4a42'), 1, 0, 48);
      ringT(rad * .93, rad, 48, [stone]); ringT(rad * .8, rad * .92, 40, [pal2[1], pal2[0]]); ringT(rad * .7, rad * .79, 40, [pal2[4], pal2[1]]);
      paint.disc(cx, cz, rad * .69, Y, pal2[2], 1, .12, 40);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = rad * (i % 2 ? .52 : .67), h = .16, s = (aa, r2) => [cx + Math.cos(aa) * r2, cz + Math.sin(aa) * r2]; paint.quad([s(a - h, rad * .27), s(a, r), s(a + h, rad * .27), s(a, rad * .2)], Y, i % 2 ? pal2[4] : pal2[3], 1, .12); }
      ringT(rad * .2, rad * .27, 20, [pal2[1], pal2[0]]); paint.disc(cx, cz, rad * .19, Y, lin('#f5b82e'), 1, .1, 24);
    } else if (y.kind === 'market') { // 긴 장터 길: 가운데로 이어지는 색 돌 융단
      const v = d >= w, len = v ? d : w, hw = Math.min(w, d) / 2 - .9, X = (a, b) => v ? [cx + b, cz + a] : [cx + a, cz + b], pm = [ya, yb, yc, lin('#e39a52'), lin('#4f9a8e')], rc = (a0, b0, a1, b1, c, y2 = Y) => { const p = X(a0, b0), r = X(a1, b1); paint.rect(Math.min(p[0], r[0]), Math.min(p[1], r[1]), Math.max(p[0], r[0]), Math.max(p[1], r[1]), y2, c, 1, .16); }, st = -len / 2 + .5, n = Math.round((len - 1) / 2.4), u = (len - 1) / n;
      for (let i = 0; i < n * 3; i++) for (const s of [-1, 1]) rc(st + i * u / 3 + .02, s * hw, st + (i + 1) * u / 3 - .02, s * (hw - .34), (i % 2 ? stone : pm[0]).map(c => c * q.range(.9, 1.06)));
      for (let i = 0; i < n; i++) { const m = st + (i + .5) * u, k = hw - .5, a = pm[i % 2 ? 0 : 1], b = pm[i % 2 ? 4 : 3]; const D = (r1, r2, c) => paint.quad([X(m - r1, 0), X(m, r2), X(m + r1, 0), X(m, -r2)], Y, c, 1, .14); D(u * .49, k, a); D(u * .37, k * .74, pm[2]); D(u * .25, k * .5, b); for (const s of [-1, 1]) for (const e of [-1, 1]) paint.quad([X(m + e * u * .49, s * k), X(m + e * u * .49, s * k * .36), X(m + e * u * .17, s * k)], Y, pm[2].map(c => c * .94), .9, .2); }
    } else if (y.kind === 'rink') { // 작은 얼음판
      const rx = w / 2 - .9, rz = d / 2 - .9, n = 48, sq = (a) => { const c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), -.25); return [c * k, s * k]; };
      for (const [k, c, al] of [[1, lin('#eef6ff'), 1], [.955, lin('#4f9fdc'), 1], [.93, lin('#86cbf5'), 1], [.72, lin('#a4dcfb'), .8]]) for (let i = 0; i < n; i++) { const a = sq(i / n * TAU), b = sq((i + 1) / n * TAU); paint.quad([[cx, cz], [cx + a[0] * rx * k, cz + a[1] * rz * k], [cx + b[0] * rx * k, cz + b[1] * rz * k], [cx, cz]], Y, c, al, k < 1 ? -1 : 0); }
      for (let i = 0; i < 26; i++) { const r = q.range(.8, Math.min(rx, rz) * .85), a = q() * 6, x = cx + q.range(-.5, .5) * rx, z = cz + q.range(-.4, .4) * rz; if (Math.abs(x - cx) + r > rx * .92 || Math.abs(z - cz) + r > rz * .92) continue; paint.ring(x, z, r, r + .035, Y, [1.3, 1.35, 1.4], .75, -1, a, a + q.range(1, 2.6), 16); }
    }
  }

  /* ----- 골목 장식: 맨홀·금·땜빵·분필 ----- */
  const ally = [], walks = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const h = at(c, r); if (h === '.') ally.push(L.center(c, r)); else if (h === '-') walks.push(L.center(c, r)); }
  const used = []; const place = (x, z, d) => !near(x, z, 1.5) && used.every(u => Math.hypot(u[0] - x, u[1] - z) > d) && used.push([x, z]);
  q.shuffle(ally).forEach(([x, z], i) => { x += q.range(-1, 1); z += q.range(-1, 1); if (L.inBuilding(x + 1.1, z) || L.inBuilding(x - 1.1, z) || L.inBuilding(x, z + 1.1) || L.inBuilding(x, z - 1.1) || !place(x, z, 4)) return; const k = i % 7;
    if (k === 0) dec.decal('man1', x, z, 1.15, 1.15, q() * 6); else if (k === 1) dec.decal('grate', x, z, 1, 1); else if (k === 2) dec.decal('man2', x, z, 1.05, 1.05, q() * 6);
    else if (alleyK === 'asphalt') { if (k === 3) dec.decal('patch', x, z, 2.4, 2.2, q.pick([0, Math.PI / 2])); else if (k < 6) dec.decal(q.pick(['crack1', 'crack2']), x, z, 2.8, 2.8, q() * 6, .01, .85); else chalkAt(q.pick(['cat', 'flower', 'sun', 'rainbow']), x, z, 1.7, q.range(-.5, .5)); }
    else if (k === 5) chalkAt(q.pick(['heart', 'star', 'fish', 'flower']), x, z, .9, q.range(-.5, .5), .8); });
  q.shuffle(walks).slice(0, 26).forEach(([x, z], i) => { x += q.range(-1, 1); z += q.range(-1.1, 1.1); if (!place(x, z, 3.6)) return; const k = i % 6; if (k < 3) chalkAt(['cat', 'flower', 'sun', 'rainbow', 'abc', 'heart', 'star', 'fish'][q.int(8)], x, z, k ? 1.4 : 1.1, q.range(-.4, .4)); else if (k === 3) dec.decal('man2', x, z, .8, .8); else dec.decal(q.pick(['crack1', 'crack2']), x, z, 1.9, 1.9, q() * 6, .01, .55); });

  /* ----- 메시 만들기 ----- */
  const asph = surf('asphalt'), conc = surf('walk'), roadTint = V3(T.floor.road).multiplyScalar(T.snow ? 1.7 : 1.45), alleyTint = V3(look.alley);
  const add = (f, mat, name, ro) => { if (!f || !f.i.length) return; const m = new THREE.Mesh(f.geo(), mat); m.name = 'street-' + name; m.receiveShadow = true; m.matrixAutoUpdate = false; if (ro) m.renderOrder = ro; group.add(m); return m; };
  const bumpK = { cobble: 1, brick: .8, asphalt: .7 }[alleyK];
  add(fl.alley, groundMat(U, surf(alleyK), { tint: alleyTint, pud: pudL, bump: bumpK, sn: .82 }), 'alley');
  add(fl.yardA, groundMat(U, asph, { tint: alleyK === 'asphalt' ? alleyTint : roadTint, pud: pudL + .07, bump: .7, sn: .7 }), 'yardA');
  add(fl.yardB, groundMat(U, alleyK === 'brick' ? surf('brick') : alleyK === 'cobble' ? surf('cobble') : conc, { tint: alleyK === 'asphalt' ? V3(T.floor.walk).multiplyScalar(1.1) : alleyTint, pud: pudL + .04, bump: .8, sn: .7 }), 'yardB');
  add(fl.walk, groundMat(U, conc, { def: { SLAB: 1 }, tint: V3(look.walk || T.floor.walk).multiplyScalar(1.25), pud: pudL + .07, bump: .8, sn: .95 }), 'walk');
  if (fl.lawn) add(fl.lawn, groundMat(U, surf('lawn'), { tint: { autumn: '#a9a04a', broadway: '#4f8468', chinatown: '#6f9a58', soho: '#86ab52' }[T.id] || '#7cb356', pud: .9, bump: .8, sn: .95 }), 'lawn');
  if (fl.deck) add(fl.deck, groundMat(U, surf('wood'), { tint: T.night > .5 ? '#a08a92' : '#e2cdb8', pud: pudL + .08, bump: .8, sn: .8 }), 'deck');
  add(fl.road, groundMat(U, asph, { tint: roadTint, pud: pudL + .02, bump: .7, sn: .52 }), 'road');
  const tr = { transparent: true, depthWrite: false, polygonOffset: true };
  add(paint, groundMat(U, asph, { def: { PAINT: 1 }, mat: { ...tr, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, pud: pudL + .07, bump: .5, rough: .8, sn: .5 }), 'paint', 1);
  add(dec, groundMat(U, { col: atlas(), nh: asph.nh }, { def: { DECAL: 1 }, mat: { ...tr, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }, pud: pudL + .03, bump: .5, rough: .75, sn: .5 }), 'decal', 2);

  /* ----- 잔디밭·강·부두 (있는 지도만) ----- */
  const extra = hasExtra(L) ? buildExtra(ctx, { near, tufts, blooms, lights, noise: noiseTex() }) : null; if (extra && T.night > .1) paintLM();

  /* ----- 낙엽·꽃잎·풀 ----- */
  const leafN = Math.round((T.weather === 'leaves' ? 950 : T.weather === 'petals' ? 620 : T.tree === 'green' ? 170 : 0) * (hi ? 1 : .5));
  if (leafN) {
    const petal = T.weather === 'petals', g = new THREE.BufferGeometry(), l = petal ? .062 : .115, w = petal ? .05 : .075;
    g.setAttribute('position', new THREE.Float32BufferAttribute(leafShape(l, w, petal), 3)); g.setIndex(LEAF_IX); g.computeVertexNormals();
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide }), leafN), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color();
    const cols = petal ? ['#ffb7cd', '#ffd3e0', '#ff9dbd', '#fff0f4'] : T.weather === 'leaves' ? ['#e8742c', '#f2a93b', '#c9452e', '#f6c94c', '#a8542c', '#d98a2e'] : ['#7fae4a', '#9cc45a', '#c9b04a', '#6b9a44'];
    const tot = L.edges.reduce((s, e) => s + e.len, 0), piles = []; L.edges.forEach(e => { for (let i = 0; i < Math.max(1, e.len / 9); i++) piles.push([e, q() * e.len]); });
    curbs.filter(c => c.len < 89).forEach(c => piles.push([{ x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1, len: c.len, nx: c.nx, nz: c.nz, gut: 1 }, q() * c.len]));
    for (let i = 0; i < leafN; i++) {
      let x, y = .012, zz; const k = q();
      if (k < .72) { const [e, s0] = q.pick(piles), s = clamp(s0 + (q() + q() + q() - 1.5) * 2, 0, e.len), o = e.gut ? .12 + q() * q() * .6 : .1 + q() * q() * 1.3; x = e.x0 + (e.x1 - e.x0) * s / e.len + e.nx * o; zz = e.z0 + (e.z1 - e.z0) * s / e.len + e.nz * o; if (e.gut) y += ROAD_Y; else y += Math.max(0, .06 - o * .1) * q(); }
      else { const [a, b] = q.pick(k < .9 || !walks.length ? (ally.length ? ally : walks) : walks); x = a + q.range(-2, 2); zz = b + q.range(-2, 2); }
      E.set(q.range(-.35, .35), q() * 6.28, q.range(-.35, .35)); m.setMatrixAt(i, M.compose(P.set(x, y, zz), Q.setFromEuler(E), S.setScalar(q.range(.75, 1.35)))); m.setColorAt(i, col.set(q.pick(cols)).multiplyScalar(q.range(.85, 1.1)));
    }
    m.name = 'street-leaves'; m.receiveShadow = true; m.computeBoundingSphere(); group.add(m);
  }
  if (T.tree === 'green' || T.tree === 'autumn') L.edges.forEach(e => { if (isWalk(e.kinds[0])) return; for (let s = q() * 5; s < e.len; s += q.range(2.5, 7)) { const x = e.x0 + (e.x1 - e.x0) * s / e.len + e.nx * .06, z = e.z0 + (e.z1 - e.z0) * s / e.len + e.nz * .06; if (!near(x, z, 2)) tufts.push([x, z]); } });
  if (tufts.length) {
    const p = [], c = [], idx = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3, r = .05 + (i % 3) * .02, h = .13 + (i % 4) * .045, X = Math.cos(a), Z = Math.sin(a), k = i * 3; p.push(X * r * .4 - Z * .02, 0, Z * r * .4 + X * .02, X * r * .4 + Z * .02, 0, Z * r * .4 - X * .02, X * (r + .06), h, Z * (r + .06)); c.push(.55, .6, .5, .55, .6, .5, 1.15, 1.2, 1); idx.push(k, k + 1, k + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .9 }), tufts.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), gs = T.tree === 'autumn' ? ['#b5a84a', '#c99a3e', '#8f9a44'] : ['#6fb04c', '#8cc25a', '#5a9a48'];
    tufts.forEach(([x, z], i) => { m.setMatrixAt(i, M.compose(P.set(x, 0, z), Q.setFromAxisAngle(up, q() * 6), S.setScalar(q.range(.8, 1.6)))); m.setColorAt(i, col.set(q.pick(gs))); }); m.name = 'street-tufts'; m.receiveShadow = true; m.computeBoundingSphere(); group.add(m);
  }

  if (blooms.length) { // 잔디 사이 작은 꽃
    const p = [], c = [], idx = [], H = .16; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = (i + .5) / 6 * TAU, e = (i + 1) / 6 * TAU, k = i * 4, P = (t, r, y) => p.push(Math.cos(t) * r, y, Math.sin(t) * r); P(0, 0, H); P(a, .05, H + .012); P(b, .085, H + .02); P(e, .05, H + .012); for (let j = 0; j < 4; j++) c.push(1, 1, 1); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    const k = p.length / 3; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.push(Math.cos(a) * .028, H + .022, Math.sin(a) * .028); c.push(1.1, .72, .12); } idx.push(k, k + 2, k + 1, k, k + 3, k + 2, k, k + 4, k + 3, k, k + 5, k + 4); const m0 = p.length / 3; p.push(-.012, 0, 0, .012, 0, 0, 0, H, 0); c.push(.1, .35, .08, .1, .35, .08, .1, .35, .08); idx.push(m0, m0 + 1, m0 + 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 }), blooms.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color(), cs3 = ['#ffffff', '#ffe27a', '#ff9dbd', '#c9a6ff', '#ff8a6a'];
    blooms.forEach(([x, z], i) => { m.setMatrixAt(i, M.compose(P.set(x, 0, z), Q.setFromEuler(E.set(q.range(-.2, .3), q() * 6, q.range(-.2, .2))), S.setScalar(q.range(1, 1.7)))); m.setColorAt(i, col.set(q.pick(cs3))); }); m.name = 'street-blooms'; m.receiveShadow = true; m.computeBoundingSphere(); group.add(m);
  }

  /* ----- 눈 둔덕 ----- */
  if (T.snow) {
    const s = new Flat(false), bank = (x0, z0, x1, z1, nx, nz, len, W0, H0, two) => {
      const n = Math.max(2, Math.round(len / (len > 80 ? 1.5 : .45))), K = 5, ph = q() * 50; let prev = null;
      for (let i = 0; i <= n; i++) { const t = i / n * len, X = x0 + (x1 - x0) * i / n, Z = z0 + (z1 - z0) * i / n; let a = .55 + .3 * Math.sin(t * .9 + ph) + .25 * Math.sin(t * 2.3 + ph * 2) + .12 * Math.sin(t * 5.1 + ph); a = clamp(a, 0, 1.1) * Math.min(1, i * .5, (n - i) * .5); for (const o of L.spots) a *= clamp((Math.hypot(o.wx - X, o.wz - Z) - 1.6) / 1.2, 0, 1); const w = W0 * (.45 + .6 * a), h = H0 * a, cur = [];
        for (let k = 0; k <= K; k++) { const u = two ? k / K * 2 - 1 : k / K, hh = h * Math.pow(1 - u * u, two ? 1.1 : 1.35), nn = [nx * u, .4 + (1 - Math.abs(u)) * .8, nz * u], l = Math.hypot(...nn), sh = .9 + .1 * (1 - Math.abs(u)), o = two ? .2 + w * u * .62 : w * u, y = two ? ROAD_Y * clamp((o + .1) * 4, 0, 1) : 0; cur.push(s.v(X + nx * o, y + hh - .014, Z + nz * o, 0, 0, [.72 * sh, .78 * sh, .9 * sh], 1, 0, nn.map(v => v / l))); }
        if (prev) for (let k = 0; k < K; k++) { const f = [prev[k], prev[k + 1], cur[k + 1], cur[k]]; ((x1 - x0) * nz - (z1 - z0) * nx) < 0 ? s.face(f[0], f[3], f[2], f[1]) : s.face(...f); } prev = cur; } };
    L.edges.forEach(e => bank(e.x0, e.z0, e.x1, e.z1, e.nx, e.nz, e.len, .75, .34));
    curbs.forEach(c => { bank(c.x0, c.z0, c.x1, c.z1, c.nx, c.nz, c.len, .95, .36, true); });
    const m = add(s, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide }), 'snowbank'); if (m) m.castShadow = false;
  }

  /* ----- 밖에서 쓰는 것 ----- */
  const goal = [0, 0, 0, 0];
  return {
    group, obstacles: extra ? extra.obstacles : [], yards,
    /** 네온 간판이 켜지면 바닥에도 색빛이 번짐 */
    spotLight(i, on = true, color) { if (color) { const c = V3(color); spotC[i].set(c.r, c.g, c.b, spotC[i].w); } goal[i] = on ? .45 + .55 * T.night : 0; },
    /** 가로등·노점 등의 빛 웅덩이 추가: [{x,z,r,c:'#hex',i:0~1}] */
    addLights(list) { lights.push(...list.map(l => ({ r: 4, c: '#ffd9a0', i: .7, ...l }))); paintLM(); },
    update(dt, t, info) { U.u.uTime.value = t; if (extra) extra.update(dt, t, info); for (let i = 0; i < 4; i++) { const w = spotC[i].w; if (w !== goal[i]) spotC[i].w = Math.abs(goal[i] - w) < .004 ? goal[i] : w + (goal[i] - w) * Math.min(1, dt * 5); } },
    dispose() { if (extra) extra.dispose(); group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); }); lmTex.dispose(); },
  };
}
