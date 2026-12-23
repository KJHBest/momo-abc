/* buildings-signs: 단어 네온사인 + 큰 글자 벽화 */
import { THREE, rng } from '../kit.js';
import { Pen, Geo } from './buildings-geo.js';
import { canvas, FONT, rr, star, heart, catFace, fit } from './buildings-mat.js';

/* ---------- 한 획 글꼴 (어린이 글자꼴: 한 층짜리 a, g). x높이 = 1 ---------- */
const arc = (cx, cy, rx, ry, a, b, n) => { n = n || Math.max(4, Math.round(Math.abs(b - a) / 24)); const o = []; for (let i = 0; i <= n; i++) { const t = (a + (b - a) * i / n) * Math.PI / 180; o.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); } return o; };
const O = arc(.44, .5, .44, .5, 0, 360, 24);
const G = {
  a: [.88, [arc(.44, .5, .44, .5, 28, 332, 22), [[.88, 1], [.88, 0]]]], b: [.88, [[[0, 1.6], [0, 0]], arc(.44, .5, .44, .5, 152, -152, 22)]], c: [.8, [arc(.46, .5, .46, .5, 48, 312, 19)]], d: [.88, [arc(.44, .5, .44, .5, 28, 332, 22), [[.88, 1.6], [.88, 0]]]],
  e: [.88, [[[.02, .5], ...arc(.44, .5, .44, .5, 0, 318, 20)]]], f: [.62, [[...arc(.5, 1.28, .3, .32, 60, 180, 6), [.2, 0]], [[-.02, 1], [.54, 1]]]], g: [.88, [arc(.44, .5, .44, .5, 28, 332, 22), [[.88, 1], ...arc(.46, -.14, .42, .42, 0, -145, 8)]]], h: [.82, [[[0, 1.6], [0, 0]], [[0, .55], ...arc(.41, .58, .41, .42, 180, 0, 8), [.82, 0]]]],
  i: [.1, [[[.05, 1], [.05, 0]], 'dot']], j: [.34, [[[.3, 1], ...arc(-.02, -.18, .32, .38, 0, -110, 6)], 'dotj']], k: [.74, [[[0, 1.6], [0, 0]], [[.68, 1], [.02, .42]], [[.24, .6], [.74, 0]]]], l: [.1, [[[.05, 1.6], [.05, 0]]]],
  m: [1.3, [[[0, 1], [0, 0]], [[0, .6], ...arc(.325, .66, .325, .34, 180, 0, 7), [.65, 0]], [[.65, .6], ...arc(.975, .66, .325, .34, 180, 0, 7), [1.3, 0]]]], n: [.8, [[[0, 1], [0, 0]], [[0, .55], ...arc(.4, .58, .4, .42, 180, 0, 8), [.8, 0]]]], o: [.88, [O]], p: [.88, [[[0, 1], [0, -.55]], arc(.44, .5, .44, .5, 152, -152, 22)]],
  q: [.98, [arc(.44, .5, .44, .5, 28, 332, 22), [[.88, 1], [.88, -.5], [1.04, -.36]]]], r: [.54, [[[0, 1], [0, 0]], [[0, .5], ...arc(.4, .56, .4, .44, 180, 62, 6)]]], s: [.68, [[...arc(.34, .745, .31, .255, 42, 262, 9), ...arc(.34, .255, .33, .255, 82, -142, 9)]]], t: [.6, [[[.24, 1.42], ...arc(.5, .26, .26, .26, 180, 300, 6)], [[-.02, 1], [.56, 1]]]],
  u: [.8, [[[0, 1], ...arc(.4, .42, .4, .42, 180, 360, 8)], [[.8, 1], [.8, 0]]]], v: [.8, [[[0, 1], [.4, 0], [.8, 1]]]], w: [1.16, [[[0, 1], [.29, 0], [.58, .86], [.87, 0], [1.16, 1]]]], x: [.76, [[[0, 1], [.76, 0]], [[.76, 1], [0, 0]]]], y: [.8, [[[0, 1], [.42, .02]], [[.82, 1], [.24, -.55]]]], z: [.74, [[[.02, 1], [.74, 1], [0, 0], [.76, 0]]]], '-': [.5, [[[0, .5], [.5, .5]]]], ' ': [.4, []],
};
/** 단어 → 획 목록 [{pts, hl}], 폭·높이 (글자 단위) */
function layoutWord(text, hl) {
  let x = 0, y0 = 0, y1 = 1; const out = [];
  [...text.toLowerCase()].forEach((ch, i) => {
    const g = G[ch] || G['-'], h = !!(hl && hl[i]);
    for (const s of g[1]) { let p = s; if (s === 'dot') p = [[.05, 1.36], [.05, 1.42]]; if (s === 'dotj') p = [[.3, 1.36], [.3, 1.42]]; out.push({ hl: h, pts: p.map(q => { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); return [q[0] + x, q[1]]; }) }); }
    x += g[0] + .36;
  });
  return { strokes: out, w: x - .36, y0, y1 };
}
const NEON = [['#ff2f86', '#ffe14a'], ['#16cfff', '#ff5aa8'], ['#ffc814', '#35e6ff'], ['#1ff0a0', '#ff8f2e']];
const V = `#include <common>\n#include <fog_pars_vertex>\nattribute vec4 col; varying vec3 vC, vN, vV, vW; void main(){ vC = col.rgb * col.rgb; vN = normalize(normalMatrix * normal); vW = normal; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); vV = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`;
const F = `#include <common>\n#include <fog_pars_fragment>\nuniform float uOn, uAmb; varying vec3 vC, vN, vV, vW; void main(){ float d = saturate(dot(normalize(vN), normalize(vV))); vec3 off = mix(vec3(.085,.09,.15), vec3(.42,.47,.60), pow(1. - d, 2.2) * .55 + .5 * pow(saturate(vW.y), 8.)) * uAmb;
  vec3 on = mix(vC, mix(vC, vec3(1.), .8), smoothstep(.66, .98, d)) * 1.06; gl_FragColor = vec4(mix(off, on, uOn), 1.);\n#include <colorspace_fragment>\n#include <fog_fragment>\n}`;

/** 네온사인들. pens = {vin} 배경판은 건물 재질에 합쳐 그림 */
export function makeSigns(L, T, words, pen, geoAt, blob) {
  const group = new THREE.Group(), signs = [], blobs = [], [c, g] = canvas(1024, 1024); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const night = T.night || 0, p2 = new Pen(); void blob;
  L.spots.forEach((s, i) => {
    const w = words[i] || { text: 'abc', hl: [] }, W = layoutWord(w.text, w.hl), [c1, c2] = NEON[i % 4], hgt = W.y1 - W.y0;
    const k = Math.min(2.72 / W.w, 1.02 / hgt, .62), bw = Math.max(1.5, W.w * k + .62), bh = Math.max(1.12, hgt * k + .52), cy = 2.72 + bh / 2, ox = -W.w * k / 2, oy = cy - (W.y0 + W.y1) / 2 * k, Z = .2;
    // 판 + 볼트 + 벽 받침
    pen.frame(s.wx, s.wz, s.nx, s.nz); pen.cast = true; const V0 = geoAt(s.wx + s.nx, s.wz + s.nz).vin;
    pen.use(V0, '#5b6178', { m: 'iron' }); for (const a of [-1, 1]) for (const b of [-1, 1]) pen.cbox(a * (bw / 2 - .3), cy + b * (bh / 2 - .24), .07, .09, .12, .16);
    pen.use(V0, '#4b4f78', { m: 'paint', c2: '#5b608c' }); roundPlate(pen, bw, bh, .2, cy, .12, .19);
    pen.use(V0, '#1f2038', { m: 'paint', c2: '#2a2b4a' }); roundPlate(pen, bw - .1, bh - .1, .16, cy, .15, Z);
    pen.use(V0, '#cfd6e6', { m: 'metal' }); for (const a of [-1, 1]) for (const b of [-1, 1]) pen.ball(a * (bw / 2 - .15), cy + b * (bh / 2 - .15), Z, .028, .028, .02, 7, false);
    // 유리관
    pen.cast = false;
    const N = new Geo(4096); p2.frame(s.wx, s.wz, s.nx, s.nz); const R = Math.min(.052, Math.max(.037, k * .084));
    p2.use(N, c2); const q = .115, X = bw / 2 - q, Y = bh / 2 - q, rc = .16, bd = [...arc(X - rc, Y - rc, rc, rc, 0, 90, 4), ...arc(-X + rc, Y - rc, rc, rc, 90, 180, 4), ...arc(-X + rc, -Y + rc, rc, rc, 180, 270, 4), ...arc(X - rc, -Y + rc, rc, rc, 270, 350, 4)].map(a => [a[0], a[1] + cy, Z + .035]); bd.push([X, cy + Y - rc - .02, Z + .035]); p2.tube(bd, .017, 5);
    for (const st of W.strokes) { p2.use(N, st.hl ? c2 : c1); p2.tube(st.pts.map(a => [ox + a[0] * k, oy + a[1] * k, Z + .075]), st.hl ? R * 1.14 : R, 7); }
    // 전극 끝 고무 + 받침대
    for (const st of W.strokes) { pen.use(V0, '#11121f', { m: 'gloss' }); const a = st.pts[0]; pen.cyl(ox + a[0] * k, oy + a[1] * k - .02, Z + .01, .022, .022, .04, 6); pen.ball(ox + a[0] * k, oy + a[1] * k, Z + .045, .024, .024, .03, 6); }
    // 후광 그림: 획을 굵고 옅게 여러 번
    const px = Math.min(790 / (bw + 1.5), 250 / (bh + 1.5)), cxp = 400, cyp = i * 256 + 128, P = a => [cxp + (ox + a[0] * k) * px, cyp - (oy + a[1] * k - cy) * px];
    const stroke = (list, col, lw, al) => { if (!list.length) return; g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = lw * px; g.beginPath(); for (const pts of list) pts.forEach((a, j) => j ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); g.stroke(); }, SA = W.strokes.filter(e => e.hl).map(e => e.pts.map(P)), SB = W.strokes.filter(e => !e.hl).map(e => e.pts.map(P)), BD = [bd.map(a => [cxp + a[0] * px, cyp - (a[1] - cy) * px])];
    g.save(); g.beginPath(); g.rect(0, i * 256, 1024, 256); g.clip();
    g.globalAlpha = 1; stroke(BD, c2, .03, .5); stroke(SB, c1, .13, 1); stroke(SA, c2, .14, 1);
    g.restore();
    const H = new Geo(64); p2.use(H, '#ffffff'); const qw = 790 / px / 2, qh = 250 / px / 2, UV = [5 / 1024, 1 - (cyp + 125) / 1024, 795 / 1024, 1 - (cyp - 125) / 1024], BU = [802 / 1024, 1 - (cyp + 110) / 1024, 1022 / 1024, 1 - (cyp - 110) / 1024];
    p2.rect(-qw, cy - qh, qw, cy + qh, Z + .02, UV);
    p2.rect(-bw * .5 - 1.5, .1, bw * .5 + 1.5, cy + 2.2, .05, BU);
    p2.use(H, new THREE.Color().setScalar((.3 + night * .7) * (1 - .4 * (T.snow || 0))).toArray()); p2.quad([-2.9, .06, 4.6], [2.9, .06, 4.6], [2.9, .06, -1.2], [-2.9, .06, -1.2], [0, 1, 0], BU);
    blobs.push(() => { const rg = g.createRadialGradient(912, cyp, 0, 912, cyp, 110); for (let n = 0; n <= 8; n++) rg.addColorStop(n / 8, `rgba(${new THREE.Color(c1).toArray().map(v => Math.round(Math.sqrt(v) * 255)).join()},${(.62 * Math.pow(1 - n / 8, 2.2)).toFixed(3)})`); g.fillStyle = rg; g.fillRect(800, i * 256, 224, 256); });
    const mt = new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uOn: { value: 0 }, uAmb: { value: 1 - night * .62 } }, fog: true, toneMapped: false });
    const mh = new THREE.MeshBasicMaterial({ map: tx, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    const hg = H.geometry(), vc = new Float32Array(36); for (let n = 0; n < 12; n++) for (let e = 0; e < 3; e++) vc[n * 3 + e] = (H.col[n * 4 + e] / 255) ** 2; hg.setAttribute('color', new THREE.BufferAttribute(vc, 3)); hg.deleteAttribute('col'); hg.deleteAttribute('ext');
    const tube = new THREE.Mesh(N.geometry(), mt), halo = new THREE.Mesh(hg, mh); halo.visible = false; halo.renderOrder = 6; tube.castShadow = false; tube.name = 'neon-' + w.text; group.add(tube, halo);
    const gain = .78 + night * .22; let lit = false, seq = -1, done = null, ph = i * 1.7, last = -1;
    const lv = v => { if (Math.abs(v - last) < .004) return; last = v; mt.uniforms.uOn.value = v; halo.visible = v > .01; mh.color.setScalar(v * gain); };
    const finish = () => { if (seq >= 0) { seq = -1; lit = true; lv(1); } if (done) { const d = done; done = null; d(); } };
    signs.push({
      id: w.id, colors: NEON[i % NEON.length], position: new THREE.Vector3(s.wx + s.nx * .3, cy, s.wz + s.nz * .3), width: bw, height: bh,
      light() { if (lit) return Promise.resolve(); if (seq < 0) seq = 0; return new Promise(r => { const prev = done; done = () => { prev && prev(); r(); }; setTimeout(finish, 1500); }); },
      set(on) { seq = -1; lit = !!on; lv(lit ? 1 : 0); if (done) { const d = done; done = null; d(); } }, get lit() { return lit; },
      _tick(dt, t) {
        if (seq >= 0) { seq += dt; const f = FL.find(e => seq < e[0]); if (f) lv(f[1]); else finish(); }
        else if (lit) lv(1 - .035 + .035 * Math.sin(t * 2.1 + ph) - (Math.sin(t * .37 + ph * 3) > .9992 ? .35 : 0));
      },
      dispose() { mt.dispose(); mh.dispose(); tube.geometry.dispose(); halo.geometry.dispose(); },
    });
  });
  bloom(c, g, L.spots.length); g.globalCompositeOperation = 'lighter'; blobs.forEach(f => f());
  return { group, signs, tex: tx };
}
/** 획 그림 → 부드러운 빛 번짐: 절반씩 줄였다가 두 배씩 키우며 더하기 (filter 없이 사파리에서도 동작) */
function bloom(c, g, rows) {
  const lv = [c]; for (let s = 512; s >= 16; s /= 2) { const [d, h] = canvas(s, s); h.imageSmoothingEnabled = true; h.imageSmoothingQuality = 'high'; h.drawImage(lv[lv.length - 1], 0, 0, s, s); lv.push(d); }
  const wt = [.0, .5, .62, .7, .8, .85, .6]; for (let i = lv.length - 1; i > 0; i--) { const t = lv[i - 1], h = t.getContext('2d'), s = t.width; h.globalCompositeOperation = 'source-over'; h.globalAlpha = 1; if (i > 1) { h.globalAlpha = 1 - wt[i - 1]; h.fillStyle = '#000'; h.fillRect(0, 0, s, s); } else { h.fillStyle = '#000'; h.fillRect(0, 0, s, s); } h.globalCompositeOperation = 'lighter'; h.globalAlpha = 1; h.imageSmoothingEnabled = true; h.imageSmoothingQuality = 'high'; h.drawImage(lv[i], 0, 0, s, s); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; // 줄 가장자리는 검게 사그라들게
  for (let r = 0; r < rows; r++) { const y = r * 256; for (const [x0, y0, x1, y1, x, yy, w, h] of [[0, y, 0, y + 46, 0, y, 800, 46], [0, y + 256, 0, y + 210, 0, y + 210, 800, 46], [0, 0, 60, 0, 0, y, 60, 256], [800, 0, 740, 0, 740, y, 60, 256]]) { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(.15, 'rgba(0,0,0,.9)'); q.addColorStop(.5, 'rgba(0,0,0,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x, yy, w, h); } g.fillStyle = '#000'; g.fillRect(800, y, 224, 256); }
}
// 깜빡깜빡 → 켜짐 (약 0.9초)
const FL = [[.07, .9], [.15, .05], [.21, .6], [.33, .02], [.4, 1], [.48, .25], [.56, .85], [.63, .3], [.74, 1.15], [.9, 1]];

/** 둥근 판 (앞면 + 옆면) */
function roundPlate(p, w, h, r, cy, z0, z1) {
  const g = p.g, q = [], X = w / 2 - r, Y = h / 2 - r; for (const [sx, sy, a] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= 5; i++) { const t = (a + i * 18) * Math.PI / 180; q.push([sx * X + Math.cos(t) * r, sy * Y + Math.sin(t) * r, Math.cos(t), Math.sin(t)]); }
  const n = q.length; g.need(n * 3 + 2, n * 9); const b = .02, c0 = p.v(0, cy, z1, 0, 0, 1, .002, .998, .5); q.forEach(a => p.v(a[0] - a[2] * b, cy + a[1] - a[3] * b, z1, 0, 0, 1, .002, .998, (a[1] / h + .5))); q.forEach(a => p.v(a[0], cy + a[1], z1 - b, a[2], a[3], 0, .002, .998, (a[1] / h + .5))); q.forEach(a => p.v(a[0], cy + a[1], z0, a[2], a[3], 0, .002, .998, (a[1] / h + .5)));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, f = c0 + 1, m = f + n, e = m + n; p.tri(c0, f + i, f + j); p.tri(f + i, m + i, m + j); p.tri(f + i, m + j, f + j); p.tri(m + i, e + i, e + j); p.tri(m + i, e + j, m + j); }
}
export { roundPlate };

/* ---------- 벽화 ---------- */
export async function muralTexture(T, o, W, H) {
  try { await Promise.race([Promise.all([document.fonts.load("bold 200px 'Andika'", o.big), document.fonts.load("bold 40px 'Andika'", 'abc')]), new Promise(r => setTimeout(r, 1500))]); } catch { /* 글꼴이 없어도 계속 */ }
  const w = 1024, h = Math.round(1024 * H / W), [c, g] = canvas(w, h), q = rng('mural:' + o.big + T.id), u = h / 600; g.lineJoin = g.lineCap = 'round';
  const PAL = { village: ['#ffcf5a', '#ff8f6b', '#2f7f8f'], soho: ['#ff9a6b', '#f2607a', '#4a3a78'], alphabet: ['#7fe0e8', '#3d9be0', '#5b3fa0'], dumbo: ['#ffb27a', '#f0617a', '#2f4f8f'], autumn: ['#ffd27a', '#f28a4a', '#8a3f4a'], chinatown: ['#ffd25a', '#f0524a', '#7a2a5a'], broadway: ['#ff7ac0', '#7a4ae0', '#2a2a78'], snow: ['#bfe8ff', '#6fa8e8', '#3a4a90'] }[T.id] || ['#ffcf5a', '#ff8f6b', '#2f7f8f'];
  // 가장자리: 붓질처럼 살짝 울퉁불퉁
  g.beginPath(); const e = 10 * u, E = (a) => 5 * u + Math.abs(Math.sin(a * .021) * 3 + Math.sin(a * .063 + 1) * 2.4) * u; for (let x = 20; x <= w - 20; x += 12) g.lineTo(x, E(x)); for (let y = 20; y <= h - 26 * u; y += 12) g.lineTo(w - E(y + 300), y); for (let x = w - 20; x >= 20; x -= 12) g.lineTo(x, h - 18 * u - E(x + 77)); for (let y = h - 26 * u; y >= 20; y -= 12) g.lineTo(E(y + 900), y); g.closePath(); void e;
  g.save(); g.clip();
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, PAL[1]); bg.addColorStop(.75, PAL[0]); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  // 햇살
  g.save(); g.translate(w / 2, h * .66); for (let i = 0; i < 24; i += 2) { g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, w, i * Math.PI / 12, (i + 1) * Math.PI / 12); g.fill(); } g.restore();
  // 도시 실루엣 두 겹
  const sky = (base, col, win, s, n) => { g.fillStyle = col; let x = -10; while (x < w) { const bw = (38 + q() * 54) * s, bh = (70 + q() * 170) * s * u, y = base - bh, k = q.int(5); g.fillStyle = col; g.fillRect(x, y, bw, h); if (k === 0) { g.fillRect(x + bw * .2, y - 20 * s * u, bw * .6, 24 * u); g.fillRect(x + bw * .36, y - 44 * s * u, bw * .28, 40 * u); g.fillRect(x + bw * .48, y - 92 * s * u, bw * .05, 60 * u); } if (k === 1) { g.beginPath(); g.moveTo(x, y + 1); g.lineTo(x + bw / 2, y - 46 * s * u); g.lineTo(x + bw, y + 1); g.fill(); } if (k === 2) { g.fillRect(x + bw * .3, y - 16 * u, 3, 18 * u); g.fillRect(x + bw * .62, y - 16 * u, 3, 18 * u); g.fillRect(x + bw * .24, y - 42 * u, bw * .48, 28 * u); g.beginPath(); g.moveTo(x + bw * .2, y - 41 * u); g.lineTo(x + bw * .48, y - 60 * u); g.lineTo(x + bw * .76, y - 41 * u); g.fill(); } g.fillStyle = win; for (let a = x + 9; a < x + bw - 10; a += 15 * s) for (let b = y + 12; b < h; b += 20 * s) if (q() < n) g.fillRect(a, b, 6.5 * s, 9 * s); x += bw + 2; } };
  g.globalAlpha = .55; sky(h * .78, PAL[1], 'rgba(255,255,255,.35)', 1.15, .4); g.globalAlpha = 1; sky(h * .9, PAL[2], '#ffe48a', .92, .42);
  // 별·하트·구름
  const bits = []; const put = (x, y, r, f) => { if (bits.every(b => Math.hypot(b[0] - x, b[1] - y) > b[2] + r + 14)) { bits.push([x, y, r]); f(); } };
  for (let i = 0; i < 40; i++) { const x = 40 + q() * (w - 80), y = (34 + q() * 250) * u, r = (13 + q() * 17) * u, k = q.int(4), cl = q.pick(['#fff6e0', '#ffe14a', '#ffffff', PAL[2]]); put(x, y, r, () => { if (k < 2) { star(g, x, y, r, 5, .5, q() - .5); g.fillStyle = cl; g.fill(); } else if (k === 2) { heart(g, x, y, r); g.fillStyle = '#ff5d7a'; g.fill(); } else { g.strokeStyle = cl; g.lineWidth = 6 * u; g.beginPath(); g.arc(x, y, r * .66, 0, 7); g.stroke(); } }); }
  // 택시 체크 띠
  const ty = h - 74 * u, cs = 25 * u; g.fillStyle = '#ffc72e'; g.fillRect(0, ty, w, 80 * u); g.fillStyle = '#2b2530'; for (let i = 0; i * cs < w; i++) g.fillRect(i * cs, ty + (i % 2 ? cs : 0), cs, cs); g.fillStyle = '#fff6e0'; g.fillRect(0, ty - 7 * u, w, 7 * u);
  // 글자: fl·fi 가 한 글자로 붙지 않게, 재기·테두리·색칠·하이라이트를 모두 한 글자씩 같은 자리(xs)에 그림
  const big = o.big, fs = 100, chs = [...big], trk = chs.length > 1 ? 3 : 0; g.font = `bold ${fs}px ${FONT}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const ms = chs.map(ch => g.measureText(ch)), xs = []; ms.reduce((x, k) => (xs.push(x), x + k.width + trk), 0); const mx = (f) => Math.max(...ms.map(f)), nL = mx((k) => -xs[ms.indexOf(k)] + k.actualBoundingBoxLeft), mw = nL + mx((k) => xs[ms.indexOf(k)] + k.actualBoundingBoxRight), mh = mx(k => k.actualBoundingBoxAscent) + mx(k => k.actualBoundingBoxDescent), each = (fn) => chs.forEach((ch, i) => fn(ch, xs[i] * s, i));
  const s = Math.min(w * .68 / mw, h * .64 / mh, h * .9 / fs), S = fs * s; g.font = `bold ${S}px ${FONT}`; const cat = w - mw * s > 230, X = w * (cat ? .45 : .5) - (mw * s) / 2 + nL * s, Y = h * .485 - mh * s / 2 + mx(k => k.actualBoundingBoxAscent) * s, lw = Math.min(S * .15, 62 * u);
  g.strokeStyle = 'rgba(43,28,60,.45)'; g.lineWidth = lw * 2.1; each((ch, x) => g.strokeText(ch, X + x + 15 * u, Y + 19 * u));
  g.strokeStyle = '#2b2145'; g.lineWidth = lw * 2; for (let i = 14; i >= 0; i -= 2) each((ch, x) => g.strokeText(ch, X + x + i * u * .8, Y + i * u));
  g.strokeStyle = '#fffaf0'; g.lineWidth = lw * 1.12; each((ch, x) => g.strokeText(ch, X + x, Y));
  const CL = [['#ff4f5e', '#ff8a3c'], ['#2f7fe6', '#33c4e8'], ['#1fa866', '#8ad63f'], ['#8a4fe0', '#f06ac0'], ['#ff8a1f', '#ffc72e']], k0 = q.int(5);
  each((ch, x, i) => { const C2 = CL[(k0 + i) % 5], gr = g.createLinearGradient(0, Y - mh * s, 0, Y + mh * s * .2); gr.addColorStop(0, C2[1]); gr.addColorStop(.85, C2[0]); g.fillStyle = gr; g.fillText(ch, X + x, Y); g.lineWidth = lw * .16; g.strokeStyle = C2[0]; g.strokeText(ch, X + x, Y); });
  // 위쪽 하이라이트: 글자 안쪽만
  const [c2, g2] = canvas(w, h); g2.font = g.font; g2.fillStyle = '#fff'; each((ch, x) => g2.fillText(ch, X + x, Y)); g2.globalCompositeOperation = 'destination-out'; each((ch, x) => g2.fillText(ch, X + x + lw * .17, Y + lw * .21)); g.globalAlpha = .5; g.drawImage(c2, 0, 0); g.globalAlpha = 1;
  if (o.small && o.small !== o.big) { const sw = Math.min(w * .34, 40 * u * (o.small.length + 1.6)), sx = w * .045, low = chs.some((ch, i) => 'gjpqy_'.includes(ch) && X + xs[i] * s < sx + sw + lw), sy = ty - (low ? 26 : 78) * u; // 아래로 내려온 획(g, y …)을 가리지 않게 띠 위로 내림
    g.save(); g.translate(sx + sw / 2, sy + 32 * u); g.rotate(-.045); rr(g, -sw / 2, -34 * u, sw, 70 * u, 20 * u); g.lineWidth = 9 * u; g.strokeStyle = '#2b2145'; g.stroke(); g.fillStyle = '#fffaf0'; g.fill(); fit(g, o.small, 0, -2 * u, sw - 34 * u, 56 * u, { fill: '#e8453c' }); g.restore(); }
  // 글자 옆에서 손 흔드는 주황 고양이
  if (cat) { const cs2 = Math.min((w - mw * s) * .24, 92 * u), cx = w - cs2 * 1.32, cy = ty - cs2 * .8; catFace(g, cx, cy, cs2, '#ff9f45', { happy: true }); g.fillStyle = '#ff9f45'; g.strokeStyle = '#33283a'; g.lineWidth = cs2 * .13; g.beginPath(); g.ellipse(cx - cs2 * .98, cy - cs2 * .62, cs2 * .24, cs2 * .3, -.4, 0, 7); g.stroke(); g.fill(); g.fillStyle = '#ffb7c4'; g.beginPath(); g.ellipse(cx - cs2 * .98, cy - cs2 * .56, cs2 * .1, cs2 * .1, 0, 0, 7); g.fill(); }
  // 붓 얼룩·세월
  g.globalAlpha = .05; for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? '#fff' : '#402040'; g.beginPath(); g.ellipse(q() * w, q() * h, 20 + q() * 70, 4 + q() * 12, q() * .3, 0, 7); g.fill(); } g.globalAlpha = 1; g.restore();
  // 아래로 흐른 물감
  for (let i = 0; i < 12; i++) { const x = 40 + q() * (w - 80), wd = 5 + q() * 5; g.fillStyle = q.pick(['#ffc72e', '#2b2530', '#ffc72e']); rr(g, x, h - 30 * u, wd, (8 + q() * 20) * u, wd / 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
