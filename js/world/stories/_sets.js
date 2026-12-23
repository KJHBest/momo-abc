/* =========================================================
   _sets: 팝업북 무대 세트 (땅·배경 종이 층·빛) + 소품 P + 효과 FX
   d.stage({ kind, time, ... }) 옵션과 돌려주는 값(S)
   ─ 공통 옵션: time 'day'|'golden'|'sunset'|'dusk'|'rain'|'night'|'nightfall'(낮 색 세트의 밤), clouds:false, front:false(앞쪽 풀 장식 끄기), seed
   meadow  햇살 들판. path:false, tree:'right'|'left'|false(큰 나무), → S.tree(흔들 수 있는 그룹), S.branch [x,y,z] 가지 위 앉을 자리
   farm    농장 마당. barn:'left'|'right'|false, fence:true|z값|false, hay, mill:false, mud:[x,z,rx,rz] 진흙 웅덩이 → S.barn, S.mill, S.mud{x,z}
   forest  숲길. path:true, log:false → S.shafts
   room    거실. window:'left'|'right'|'center'|false, rug:[색,x,z,r]|false, table:[x,z,폭,높이], shelf, lamp, sofa, night 는 time:'night' → S.table{x,y,z}, S.lamp
   bedroom room + 침대. bed:[x,z] → S.bed{x,y,z}(이불 윗면), 창밖 달·별
   pier    나무 부두 + 바다(걷는 판 y 0, 물 y -0.32) lighthouse → S.sea
   sea     바다 단면 (물 y 0, 잘린 물 케이크) → S.waterY(x,z) 물결 높이. low 로 물을 낮춤
   beach   모래사장 + 파도. palm, parasol → S.sea
   station 시골 기차역 승강장 (y 0). 선로는 z = S.railZ, 레일 윗면 y = S.railY. shelter:'left'|'right'|false, → S.lamp
   train   객실 안. 큰 창 밖으로 풍경이 흐름. mullion:true 가운데 창살 → S.win{x,y,w,h,z}, S.seat{y,z}, S.speed(값), S.pass(obj,{x,y,z}) 창밖을 지나가게
   hill    둥근 언덕 꼭대기 (밤 기본) → S.top [x,y,z]
   sky     땅 없는 하늘. 구름이 뒤로 흐름 → S.speed(값)
   ========================================================= */
import { Build, THREE, MATS, rng } from '../kit.js';

export const TIME = { value: 0 }, WIND = { value: 1 };
const PI = Math.PI, D = PI / 180, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const noise = (x, z) => .5 + .25 * (sin(x * 1.7 + z * 2.3) + sin(x * -2.9 + z * 1.3 + 2) * .6 + sin(x * 5.1 + z * 4.3) * .4);

/* ---------- 빛과 하늘 ---------- */
export const MOODS = {
  day: { env: 'day', top: '#4db0f0', mid: '#a5dcfa', low: '#fff2cf', stars: 0, fog: '#d9eef2', near: 8, far: 26, sun: '#ffeec8', sunI: 2.9, dir: [-.5, .95, .62], hemiS: '#cfe6ff', hemiG: '#a8a05c', hemiI: .62, rim: '#fff6e0', rimI: .9, envI: .2, exp: 1.0 },
  golden: { env: 'day', top: '#6fb4e8', mid: '#ffdca6', low: '#fff0c4', stars: 0, fog: '#ffe6bd', near: 8, far: 26, sun: '#ffd592', sunI: 3.2, dir: [-.7, .7, .6], hemiS: '#ffe6cc', hemiG: '#b08850', hemiI: .62, rim: '#ffd9a0', rimI: 1.3, envI: .2, exp: 1.0 },
  sunset: { env: 'day', top: '#6a62c4', mid: '#ff9a7c', low: '#ffd98c', stars: 0, fog: '#ffb48e', near: 7, far: 24, sun: '#ffa45e', sunI: 3.4, dir: [.85, .42, .42], hemiS: '#ffc6b0', hemiG: '#a3705e', hemiI: .8, rim: '#ffb070', rimI: 2.0, envI: .2, exp: 1.02 },
  dusk: { env: 'day', top: '#262a72', mid: '#7a5cb8', low: '#f7a08c', stars: .75, fog: '#8c74b4', near: 7, far: 24, sun: '#b8b4ff', sunI: 1.5, dir: [-.5, .8, .5], hemiS: '#a9a0ee', hemiG: '#7a5c7a', hemiI: 1.25, rim: '#ff9f86', rimI: 1.6, envI: .24, exp: 1.12 },
  rain: { env: 'rain', top: '#6f8fae', mid: '#a4bfd0', low: '#dbe5e2', stars: 0, fog: '#b4c8d2', near: 5, far: 20, sun: '#eaf2fa', sunI: 1.5, dir: [-.3, 1, .6], hemiS: '#d2e2ee', hemiG: '#8f9a8c', hemiI: 1.35, rim: '#d5ecff', rimI: 1.1, envI: .36, exp: 1.02 },
  night: { env: 'night', top: '#10164a', mid: '#2b3a96', low: '#7d74cf', stars: 1, fog: '#4650a8', near: 7, far: 26, sun: '#e2e4ff', sunI: 2.5, dir: [-.5, .8, .75], hemiS: '#a7aef2', hemiG: '#7a6a9c', hemiI: 1.45, rim: '#a8c0ff', rimI: 2.0, envI: .4, exp: 1.2 },
  nightfall: { env: 'day', top: '#141b56', mid: '#34429c', low: '#8a78c8', stars: 1, fog: '#5a5aa8', near: 6, far: 22, sun: '#b4c0ff', sunI: 1.25, dir: [-.5, .8, .6], hemiS: '#8f98ee', hemiG: '#5a4f86', hemiI: .95, rim: '#a8c0ff', rimI: 1.4, envI: .14, exp: 1.06 }, // 낮 색 세트(들판·농장)를 밤으로 만들 때
  room: { env: 'day', top: '#6cc0f2', mid: '#b9e4fb', low: '#fdf3d4', stars: 0, fog: '#ffe9cf', near: 12, far: 40, sun: '#ffe6bc', sunI: 2.6, dir: [-.55, .8, .75], hemiS: '#fff0dc', hemiG: '#c08a60', hemiI: .8, rim: '#fff0d8', rimI: .5, envI: .24, exp: 1.0 },
  roomNight: { env: 'night', top: '#10164a', mid: '#2b3a96', low: '#6d68c4', stars: 1, fog: '#4a4a90', near: 12, far: 40, sun: '#ffd9a8', sunI: 2.1, dir: [.5, .75, .75], hemiS: '#b9acee', hemiG: '#96687a', hemiI: 1.15, rim: '#a8bcff', rimI: 1.0, envI: .3, exp: 1.14 },
};
export function makeSky() {
  const C = () => ({ value: new THREE.Color() });
  const u = { top: C(), mid: C(), low: C(), stars: { value: 0 }, asp: { value: 2.4 }, uT: TIME, sunP: { value: new THREE.Vector4(.2, .8, 0, 0) }, sunC: { value: new THREE.Color('#fff2b8') }, moonP: { value: new THREE.Vector4(.8, .8, 0, .5) }, hz: { value: .45 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 top, mid, low, sunC; uniform float stars, asp, uT, hz; uniform vec4 sunP, moonP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float star(vec2 q, float n, float big){ vec2 g = q * n, c = floor(g), f = fract(g) - .5; float r = h(c); if (r > .42) return 0.; vec2 o = (vec2(h(c + 3.1), h(c + 7.7)) - .5) * .7; f -= o; float s = big * (.5 + h(c + 1.7)), tw = .6 + .4 * sin(uT * (1. + 2. * h(c + 5.)) + r * 60.);
        float d = length(f), k = smoothstep(s, s * .35, d) + .55 * smoothstep(s * 3.2, 0., abs(f.x) * 3.5 + abs(f.y)) * step(1.05, .5 + h(c + 1.7)) + .55 * smoothstep(s * 3.2, 0., abs(f.y) * 3.5 + abs(f.x)) * step(1.05, .5 + h(c + 1.7)); return k * tw; }
      void main(){ float y = clamp((v.y - hz) / (1. - hz), 0., 1.); vec3 c = mix(low, mid, smoothstep(0., .5, y)); c = mix(c, top, smoothstep(.35, 1.1, y)); vec2 a = vec2(asp, 1.);
        if (stars > .01) { vec2 q = v * a; float s = star(q, 7., .05) + star(q + 3.3, 13., .05) * .7 + star(q + 9.1, 24., .06) * .4; c += vec3(1., .95, .82) * s * stars * smoothstep(.0, .35, y); }
        if (sunP.z > 0.) { vec2 p = (v - sunP.xy) * a; float d = length(p), an = atan(p.y, p.x), r = sunP.z; float ray = .5 + .5 * sin(an * 14. + uT * .25); c = mix(c, sunC, (.42 * exp(-max(d - r, 0.) / (r * 1.6)) + .14 * ray * exp(-max(d - r, 0.) / (r * 2.6))) * sunP.w); c = mix(c, mix(sunC, vec3(1.), .35), smoothstep(r, r - .006, d) * min(1., sunP.w)); }
        if (moonP.z > 0.) { vec2 p = (v - moonP.xy) * a; float d = length(p), r = moonP.z, m = smoothstep(r, r - .005, d) * smoothstep(r * .86 - .005, r * .86, length(p - vec2(r * moonP.w, r * .28))); c = mix(c, vec3(1., .93, .74), .30 * exp(-max(d - r * .6, 0.) / (r * 1.3))); c = mix(c, vec3(1., .9, .62), m); }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); mesh.frustumCulled = false; mesh.renderOrder = -100; mesh.name = 'sky';
  return { mesh, u,
    set(m) { u.top.value.set(m.top); u.mid.value.set(m.mid); u.low.value.set(m.low); u.stars.value = m.stars; },
    aspect(a) { u.asp.value = a; }, horizon(y) { u.hz.value = y; },
    /** 화면 좌표(0~1, 왼아래 원점)에 해. s = 반지름(화면 높이 대비), k 세기 */
    sun(x, y, s = .08, c, k = 1) { u.sunP.value.set(x, y, s, k); if (c) u.sunC.value.set(c); },
    /** cut 0.3~1: 초승달 정도, 3 이상이면 보름달 */
    moon(x, y, s = .09, cut = .55) { u.moonP.value.set(x, y, s, cut); } };
}

/* ---------- 특수 재질 ---------- */
const windMat = MATS.matte.clone(); windMat.name = 'kit-dio-wind'; windMat.side = THREE.DoubleSide;
windMat.onBeforeCompile = s => {
  s.uniforms.uT = TIME; s.uniforms.uW = WIND;
  s.vertexShader = 'uniform float uT, uW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { float hh = max(position.y, 0.); hh = hh * hh / (hh + .25); vec3 dw = vec3(1., 0., .25); vec2 o = position.xz;
    #ifdef USE_INSTANCING
      dw = (vec4(dw, 0.) * instanceMatrix).xyz; o = instanceMatrix[3].xz;
    #endif
    float g = sin(uT * (1.6 + uW * .8) + o.x * 1.3 + o.y * .7) * (.10 + .05 * uW) + sin(uT * (4. + uW * 2.) + o.x * 4.7) * .035 * uW + max(0., uW - 1.) * .34; transformed += dw * hh * g; }`);
};
windMat.customProgramCacheKey = () => 'dio-wind';

// 구름·종이 테두리: 그늘에서도 뽀얗게
MATS.paper = MATS.matte.clone(); MATS.paper.name = 'kit-dio-paper'; MATS.paper.emissive = new THREE.Color('#fff'); MATS.paper.emissiveIntensity = .42;

const WAVE = 'float wv(vec2 p){ return .045 * sin(p.x * 1.6 + uT * 1.3) + .032 * sin(p.x * 2.7 - p.y * 2.1 + uT * 1.7) + .025 * sin(p.y * 3.4 + uT * 1.1 + p.x * .6); }\n';
export const waveY = (x, z, k = 1) => { const t = TIME.value; return k * (.045 * sin(x * 1.6 + t * 1.3) + .032 * sin(x * 2.7 - z * 2.1 + t * 1.7) + .025 * sin(z * 3.4 + t * 1.1 + x * .6)); };
/** 물. c 얕은 색, c2 깊은 색, amp 물결 배율 */
function waterMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .78, envMapIntensity: .55, metalness: 0, vertexColors: true, transparent: !!o.alpha, opacity: o.alpha || 1 }); m.name = 'dio-water';
  m.onBeforeCompile = s => {
    s.uniforms.uT = TIME; s.uniforms.uA = { value: o.amp === undefined ? 1 : o.amp }; s.uniforms.uF = { value: new THREE.Color(o.foam || '#f2fdff') };
    s.vertexShader = 'uniform float uT, uA; attribute float aW; varying vec3 vP; varying float vW;\n' + WAVE + s.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ float e = .06, a = wv(position.xz), b = wv(position.xz + vec2(e, 0.)), c = wv(position.xz + vec2(0., e)); if (normal.y > .5) objectNormal = normalize(vec3((a - b) * uA * 2.2, e, (a - c) * uA * 2.2)); }')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += wv(position.xz) * uA * aW; vP = position; vW = aW;');
    s.fragmentShader = 'uniform float uT; uniform vec3 uF; varying vec3 vP; varying float vW;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vP.xz; vec2 q = p * vec2(1.1, 2.2) + vec2(sin(p.y * 1.7 + uT * .5), cos(p.x * 1.3 + uT * .4)) * .35; float a = sin(q.x * 2.1 + sin(q.y * 1.9 + uT * .6)) * sin(q.y * 2.4 + cos(q.x * 1.4 - uT * .5)); float dd = abs(a - .42), fw = fwidth(a) + .001; float l = smoothstep(.05 + fw, .015, dd); diffuseColor.rgb = mix(diffuseColor.rgb, uF, l * .36 * step(.99, vW) * smoothstep(-9., -1., p.y)); }`);
  };
  m.customProgramCacheKey = () => 'dio-water'; return m;
}

let glowTex = null;
function glowTexture() { if (glowTex) return glowTex; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.5)'); r.addColorStop(.65, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); glowTex = new THREE.CanvasTexture(c); glowTex.colorSpace = THREE.SRGBColorSpace; glowTex.userData.shared = true; return glowTex; }

/* =========================================================
   땅: 앞쪽이 둥글게 잘린 케이크 조각 + 그 앞은 책장 종이. 연기 구역(y=0)은 평평
   ========================================================= */
export const FRONT = (x) => 1.2 - .045 * x * x + .035 * sin(x * 2.1 + .6) + .02 * sin(x * 5.3);
function ground(o = {}) {
  const w = o.w || 17, back = o.back === undefined ? -5.6 : o.back, zf = o.edge || FRONT, th = o.thick || .3, H = o.height || (() => 0), top = o.top, soil = o.soil || ['#a8734b', '#7f5138'], drip = o.drip === undefined ? 1 : o.drip;
  const nx = o.nx || 84, nz = o.nz || 30, pos = [], col = [], idx = [], c = new THREE.Color(), a = new THREE.Color(), b = new THREE.Color();
  const row = (f) => { for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, x = (u * .55 + u * abs(u) * .45) * w / 2; const [y, z, k] = f(x, i); pos.push(x, y, z); col.push(k.r, k.g, k.b); } };
  const link = () => { const n = nx + 1, r = pos.length / 3 / n; for (let j = r - 2, i = 0; i < nx; i++) { const p = j * n + i; idx.push(p, p + n, p + 1, p + 1, p + n, p + n + 1); } };
  const paint = (x, z) => c.set(top(x, z, a, b));
  for (let j = 0; j <= nz; j++) { const v = j / nz, k = 1 - (1 - v) ** 1.6; row(x => { const z = lerp(back, zf(x) - .09, k); return [H(x, z), z, paint(x, z)]; }); if (j) link(); }
  for (const t of [35, 65, 90]) { row(x => { const z = zf(x) - .09; return [H(x, z) - .09 * (1 - cos(t * D)), z + .09 * sin(t * D), paint(x, z)]; }); link(); }
  const lip = (x) => H(x, zf(x)) - .11 - drip * (.03 + .045 * abs(sin(x * 6.3 + sin(x * 2.3))));
  row(x => [lip(x), zf(x) + .004, paint(x, zf(x)).multiplyScalar(.86)]); link();
  const S = [new THREE.Color(soil[0]), new THREE.Color(soil[1])];
  row(x => [lip(x), zf(x) - .025, c.copy(S[0])]); link();
  row(x => [-th * .62, zf(x) - .02, c.copy(S[0]).lerp(S[1], .35)]);  link();
  row(x => [-th * .62, zf(x) - .02, c.copy(S[1])]);
  row(x => [-th, zf(x) - .03, c.copy(S[1]).multiplyScalar(.8)]); link();
  // 책장 종이: 땅 밑으로 갈수록 그늘
  const pg = [[-.1, .42], [.02, .55], [.14, .8], [.34, .97], [.8, 1], [5, 1]], pc = new THREE.Color(o.page || '#fff1d8');
  pg.forEach(([dz, k], i) => { row(x => [-th, zf(x) + dz, c.copy(pc).multiply(b.set('#c99f78').lerp(a.set('#ffffff'), k))]); if (i) link(); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, MATS.matte); m.receiveShadow = true; m.castShadow = false; m.name = 'ground'; return m;
}
/** 물판. y = 물 높이, cut 이면 앞면이 잘린 물 케이크 */
function water(o = {}) {
  const w = o.w || 18, back = o.back || -13, zf = o.edge || FRONT, nx = 64, nz = 40, pos = [], col = [], W = [], idx = [], nor = [], c = new THREE.Color(), A = new THREE.Color(o.c || '#45cfe2'), B = new THREE.Color(o.c2 || '#1f84cf'), far = new THREE.Color(o.far || '#78c8f0');
  const row = (f, ny) => { for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, x = (u * .55 + u * abs(u) * .45) * w / 2, [y, z, k, q] = f(x); pos.push(x, y, z); col.push(k.r, k.g, k.b); W.push(q); nor.push(0, ny, 1 - ny); } };
  const link = () => { const n = nx + 1, r = pos.length / 3 / n; for (let j = r - 2, i = 0; i < nx; i++) { const p = j * n + i; idx.push(p, p + n, p + 1, p + 1, p + n, p + n + 1); } };
  for (let j = 0; j <= nz; j++) { const v = 1 - (1 - j / nz) ** 1.9; row(x => { const z = lerp(back, zf(x), v); c.copy(B).lerp(A, sm(-5, 1.2, z)).lerp(far, sm(-6, -13, z) * .8); return [0, z, c, sm(back, back + 3, z)]; }, 1); if (j) link(); }
  if (o.cut) { const F = new THREE.Color('#eafcff'), M = new THREE.Color(o.front || '#46b9dc'), Z = new THREE.Color(o.deep || '#1c6fb0'), d = o.cut;
    row(x => [0, zf(x) + .002, c.copy(F), .985], 0); row(x => [-.05, zf(x) + .006, c.copy(F), .98], 0); link(); row(x => [-.05, zf(x) + .004, c.copy(M), .98], 0); row(x => [-d * .5, zf(x), c.copy(M).lerp(Z, .5), .5], 0); link(); row(x => [-d, zf(x), c.copy(Z), 0], 0); link(); }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['color', col, 3], ['normal', nor, 3], ['aW', W, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx);
  const m = new THREE.Mesh(g, waterMat(o)); m.receiveShadow = true; m.name = 'water'; m.position.y = o.y || 0; return m;
}
/** 물 케이크 앞에 놓이는 책장 */
function paper(y, zf = FRONT) { return ground({ back: 1, nz: 1, thick: .02, height: () => -40, top: () => '#fff1d8', edge: zf, drip: 0 }); }

/* =========================================================
   P: 소품. 모두 (k, o) — o.p o.r o.s 로 자리 잡음
   ========================================================= */
/** 잎 덩어리 L 겉면에 작은 잎을 붙여 나무다운 결을 만듦 */
const tint = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color('#fbffb0'), k).getHexString();
function leaves(k, L, q, n, C, m) { const A = tint(C[1], .1), B = tint(C[1], .25); for (let i = 0; i < n; i++) { const b = L[i % L.length], a = q() * PI, e = -.35 + q() * 1.5, ce = cos(e), nx = cos(a) * ce, ny = sin(e), nz = sin(a) * ce; k.at({ p: [(b[0] + nx * b[3]) * m, b[1] + ny * b[3], b[2] + nz * b[3]], r: [(1 - ny) * 52 + 14, nx * 60 * m, 0] }, () => k.ball([.034, .012, .062], { c: C[1], c2: i % 3 ? A : B, r: [0, (q() - .5) * 90, 0], seg: 5 })); } }
const at = (k, o, fn) => k.at({ p: o.p, r: o.r, s: o.s }, fn);
export const P = {
  /** 둥근 나무. c [아래,위] 잎 색 */
  tree(k, o = {}) { const C = o.c || ['#2f9440', '#a4dc4e'], T = o.trunk || ['#7d4d35', '#ab744d'], q = rng('tree' + (o.seed || 0)), lo = o.lo; at(k, o, () => {
    k.lathe([[0, 0], [.27, 0], [.16, .12], [.11, .5], [.13, 1.0], [0, 1.05]], { c: T[0], c2: T[1], seg: lo ? 7 : 12, sharp: !!lo }); if (!lo) k.spin(4, () => k.tube([[.1, .1, 0], [.24, .04, 0], [.36, 0, 0]], .055, { c: T[0], r2: .02, seg: 6, tseg: 4, caps: false }));
    const L = lo ? [[0, 1.72, 0, .66], [-.48, 1.42, .05, .44], [.5, 1.46, .02, .45], [-.1, 2.06, .02, .44], [.06, 1.3, .3, .4]] : [[0, 1.7, 0, .62], [-.5, 1.38, .05, .42], [.52, 1.42, .02, .43], [.08, 1.3, .4, .42], [-.27, 2.02, .05, .42], [.3, 2.0, -.05, .4], [0, 1.4, -.35, .4]];
    L.forEach(b => k.ball(b[3], { c: C[0], c2: C[1], p: [b[0] + (q() - .5) * .1, b[1] + (q() - .5) * .12, b[2]], seg: lo ? 12 : 20 }));
    if (!lo) leaves(k, L, q, 90, C, 1);
    if (o.fruit) for (let i = 0; i < 8; i++) { const a = i * 2.4, y = 1.3 + (i * .37 % 1) * .8; k.ball(.07, { c: o.fruit, m: 'gloss', p: [cos(a) * .55, y, .38 + sin(a) * .2], seg: 10 }); } }); },
  /** 뾰족 나무 */
  pine(k, o = {}) { const C = o.c || ['#2c7a55', '#7cc46c']; at(k, o, () => { k.cyl(.09, .13, .5, { c: '#80513a', p: [0, .22, 0], seg: 10 }); [[.62, .62, .7], [.5, 1.08, .62], [.36, 1.5, .58]].forEach(([r, y, h], i) => k.lathe([[0, -h * .12], [r * .75, -h * .2], [r, -h * .22], [r * .97, -h * .08], [r * .5, h * .35], [.02, h * .8]], { c: C[0], c2: C[1], p: [0, y, 0], r: [0, i * 20, 0], seg: 14 })); if (o.snow) k.ball(.08, { c: 'white', p: [0, 2, 0] }); }); },
  /** 덤불 */
  bush(k, o = {}) { const sg = o.lo ? 9 : 15; const C = o.c || ['#2f8f42', '#97d64c']; at(k, o, () => { [[0, .28, 0, .34], [-.32, .2, .04, .25], [.33, .21, .02, .26], [.1, .2, .22, .22], [-.14, .42, -.05, .22]].forEach(b => k.ball(b[3], { c: C[0], c2: C[1], p: b, seg: sg })); if (o.berry) for (let i = 0; i < 8; i++) k.ball(.035, { c: o.berry, m: 'gloss', p: [-.4 + i * .115, .24 + .14 * sin(i * 2.3), .25 + .06 * cos(i * 4)], seg: 8 }); }); },
  /** 풀 한 포기 */
  tuft(k, o = {}) { const q = rng('g' + (o.seed || 0)), C = o.c || ['#4ea548', '#b5e36a'], n = o.n || 5; at(k, o, () => { for (let i = 0; i < n; i++) { const a = (i / (n - 1 || 1) - .5) * 64, h = .16 + q() * .14; k.cone(.024, h, { c: C[0], c2: C[1], p: [sin(a * D) * h * .5 + (i - n / 2) * .012, cos(a * D) * h * .5 - .01, (q() - .5) * .08], r: [(q() - .5) * 30, 0, -a], seg: 4 }); } }); },
  /** 꽃. c 꽃잎 색, kind 'daisy'|'tulip'|'bell' */
  flower(k, o = {}) { const h = o.h || .24, c = o.c || 'white'; at(k, o, () => { k.cyl(.009, .012, h, { c: '#4d9a45', p: [0, h / 2, 0], seg: 5 }); k.ball([.05, .012, .022], { c: '#6cba4e', p: [.045, h * .35, 0], r: [0, 0, 28], seg: 6 });
    if (o.kind === 'tulip') { k.lathe([[0, -.01], [.045, .01], [.055, .05], [.035, .1], [.02, .1], [0, .05]], { c, c2: o.c2 || c, p: [0, h, 0], seg: 7, sharp: true }); }
    else k.at({ p: [0, h, 0], r: [38, 0, 0] }, () => { for (let i = 0; i < 6; i++) k.at({ r: [0, i * 60, 0] }, () => k.ball([.027, .012, .045], { c, p: [0, 0, .05], seg: o.hi ? 8 : 5 })); k.ball([.034, .024, .034], { c: o.mid || 'amber', p: [0, .012, 0], seg: 8 }); }); }); },
  /** 풀·꽃 흩뿌리기. where(x,z) → 놓아도 되는지. 바람 재질(wind:true)로 build 하세요 */
  flora(k, o = {}) { const q = rng('flora' + (o.seed || 0)), W = o.where || (() => true), x1 = o.x || 6.5, z0 = o.z0 === undefined ? -4 : o.z0, CS = o.colors || ['white', '#ff8fb3', '#ffd23f', '#c3a3f0']; let n = o.grass === undefined ? 70 : o.grass, f = o.flowers === undefined ? 26 : o.flowers, g = 0;
    while ((n > 0 || f > 0) && g++ < 900) { const x = (q() * 2 - 1) * x1, z = lerp(z0, FRONT(x) - .16, q() ** .8); if (!W(x, z)) continue; if (n > 0) { n--; P.tuft(k, { p: [x, 0, z], s: .8 + q() * .7, r: [0, q() * 360, 0], seed: g % 9, c: o.c, n: 4 }); } else { f--; const c = q.pick(CS); P.flower(k, { p: [x, 0, z], s: .85 + q() * .5, r: [0, q() * 50 - 25, 0], c, kind: q() < .3 ? 'tulip' : 'daisy', h: .16 + q() * .14 }); } } },
  /** 뭉게구름 */
  cloud(k, o = {}) { const C = o.c || ['#cfe3f8', '#ffffff'], q = rng('cl' + (o.seed || 0)); at(k, o, () => { [[0, .16, .42, .34], [-.46, .06, .3, .24], [.48, .07, .32, .26], [-.82, -.04, .2, .16], [.86, -.03, .2, .17], [.2, .3, .26, .24], [-.2, .26, .24, .22]].forEach(b => k.ball([b[2] * 1.12, b[3] * (1 + q() * .16), .24], { m: 'paper', c: C[0], c2: C[1], p: [b[0], b[1], (q() - .5) * .16], seg: 15 })); k.ball([.95, .12, .2], { m: 'paper', c: C[0], c2: C[1], p: [0, -.09, 0], seg: 18 }); }); },
  /** 종이 언덕(배경 층). f(x) → 윗선 높이. 크림색 종이 테두리 */
  card(k, f, o = {}) { const x0 = o.x0 === undefined ? -11 : o.x0, x1 = o.x1 === undefined ? 11 : o.x1, n = o.n || 44, y0 = o.y0 === undefined ? -1.2 : o.y0, line = (e) => { const a = [[x1, y0], [x0, y0]]; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); a.push([x, f(x) + e]); } return a.reverse(); }; k.slab(line(0), .07, { c: o.c, c2: o.c2, b: .018, p: [0, 0, o.z || 0] }); if (o.rim !== false) k.slab(line(o.rimW || .06), .05, { m: 'paper', c: o.rim || '#fff6e2', b: 0, p: [0, 0, (o.z || 0) - .05] }); },
  /** 나무 울타리. x0~x1, z 방향은 o.p */
  fence(k, o = {}) { const x0 = o.x0 === undefined ? -7 : o.x0, x1 = o.x1 === undefined ? 7 : o.x1, C = o.c || ['#fff8ec', '#ffffff'], h = o.h || .62, st = o.step || .25, q = rng('fence' + (o.seed || 0)); at(k, o, () => { [.2, .45].forEach(y => k.box(x1 - x0, .07, .04, { m: 'paper', c: C[0], p: [(x0 + x1) / 2, h * y / .62, -.035], b: .012, seg: 1 })); for (let x = x0; x <= x1 + .001; x += st) { const hh = h * (.96 + q() * .08); k.slab([[-.07, 0], [.07, 0], [.07, hh - .08], [0, hh], [-.07, hh - .08]], .045, { m: 'paper', c: C[0], c2: C[1], b: .012, p: [x, 0, 0], r: [0, 0, (q() - .5) * 3] }); } }); },
  /** 둥근 건초 더미 */
  hay(k, o = {}) { const q = rng('hay' + (o.seed || 0)); at(k, o, () => { k.cyl(.44, .44, .7, { c: '#e9b949', p: [0, .44, 0], r: [90, 0, 0], seg: 22 }); [.36, .26, .16, .06].forEach((r, i) => k.ring(r, .03, { c: i % 2 ? '#d79f35' : '#f6cf66', p: [0, .44, .35], seg: 18, tseg: 5 })); [-.2, .2].forEach(z => k.ring(.445, .02, { c: '#b9772c', p: [0, .44, z], seg: 22, tseg: 5 })); for (let i = 0; i < 16; i++) { const a = q() * 6.28; k.cone(.014, .2, { c: '#f8d977', p: [cos(a) * .46, .44 + sin(a) * .46, (q() - .5) * .6], r: [q() * 50, 0, a / D - 90 + (q() - .5) * 60], seg: 4 }); } }); },
  /** 네모 건초 */
  bale(k, o = {}) { const q = rng('bale' + (o.seed || 0)); at(k, o, () => { k.box(.9, .46, .5, { c: '#dda83c', c2: '#f7cf62', p: [0, .23, 0], b: .07 }); [-.22, .22].forEach(x => k.box(.035, .475, .515, { c: '#b9772c', p: [x, .23, 0], b: .012, seg: 1 })); for (let i = 0; i < 20; i++) k.cone(.012, .16, { c: '#fbe08a', p: [(q() - .5) * .86, .12 + q() * .36, .25], r: [70 + q() * 30, 0, q() * 180], seg: 4 }); }); },
  /** 빨간 헛간 (너비 2.6, 높이 2.7) */
  barn(k, o = {}) { const R = o.c || ['#c93f35', '#e2574a'], W = 'white', prof = [[-1.25, 0], [1.25, 0], [1.25, 1.35], [.82, 2.05], [0, 2.45], [-.82, 2.05], [-1.25, 1.35]]; at(k, o, () => {
    k.slab(prof, 1.9, { c: R[0], c2: R[1], p: [0, 0, -.95], b: .02 }); for (let i = -5; i <= 5; i++) k.box(.02, 1.3, .02, { c: '#a93228', p: [i * .22, .66, .012], b: 0 });
    const roof = [[-1.42, 1.22], [-.92, 2.12], [0, 2.58], [.92, 2.12], [1.42, 1.22]]; for (let i = 0; i < 4; i++) { const [a, b] = [roof[i], roof[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); k.box(L + .06, .11, 2.2, { c: '#6f5a63', c2: '#8d7782', p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -.92], r: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) / D], b: .03 }); k.box(L + .05, .1, .06, { c: W, p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .02, .2], r: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) / D], b: .02 }); }
    k.box(1.06, 1.16, .05, { c: '#b5372e', p: [0, .58, .03], b: .01 }); [-.27, .27].forEach(x => { k.box(.5, 1.08, .05, { c: R[1], p: [x, .55, .06], b: .015 }); [[0, 1.05, .5, .07], [0, .05, .5, .07]].forEach(([a, y, w, h]) => k.box(w, h, .04, { c: W, p: [x + a, y, .1], b: .012, seg: 1 })); [-1, 1].forEach(s => { k.box(.06, 1.05, .04, { c: W, p: [x + .22 * s, .55, .1], b: .012, seg: 1 }); k.box(.055, 1.06, .03, { c: W, p: [x, .55, .095], r: [0, 0, 24 * s], b: .01, seg: 1 }); }); });
    k.cyl(.26, .26, .05, { c: W, p: [0, 1.72, .03], r: [90, 0, 0], seg: 22 }); k.cyl(.19, .19, .06, { c: o.lit ? '#ffd98a' : '#5a3a40', m: o.lit ? 'glow' : 'matte', p: [0, 1.72, .04], r: [90, 0, 0], seg: 20 }); [0, 90].forEach(r => k.box(.4, .035, .03, { c: W, p: [0, 1.72, .08], r: [0, 0, r], b: .008, seg: 1 }));
    [-1.22, 1.22].forEach(x => k.box(.08, 1.3, .06, { c: W, p: [x, .66, .02], b: .015, seg: 1 })); }); },
  silo(k, o = {}) { at(k, o, () => { k.cyl(.48, .48, 2.3, { c: '#d9dde2', c2: '#f4f2ec', p: [0, 1.15, 0], seg: 20 }); [.4, .95, 1.5, 2.05].forEach(y => k.ring(.485, .025, { c: '#aab2bd', p: [0, y, 0], r: [90, 0, 0], seg: 22, tseg: 5 })); k.dome([.52, .4, .52], { c: '#c93f35', c2: '#f0705f', p: [0, 2.3, 0], seg: 18 }); k.ball(.06, { c: 'gold', p: [0, 2.72, 0], seg: 8 }); }); },
  /** 작은 집. c 벽, roof 지붕, lit 창불 */
  house(k, o = {}) { const c = o.c || '#fff0d6', r = o.roof || '#e2604a'; at(k, o, () => { k.slab([[-.5, 0], [.5, 0], [.5, .6], [0, 1.05], [-.5, .6]], .8, { c, p: [0, 0, 0], b: .02 }); [-1, 1].forEach(s => k.box(.8, .08, 1.0, { c: r, c2: o.roof2 || r, p: [.3 * s, .82, 0], r: [0, 0, -42 * s], b: .025 })); k.box(.16, .34, .16, { c: '#b96a50', p: [.28, 1.05, -.12], b: .02 }); k.box(.22, .38, .05, { c: o.door || '#3f8f8a', p: [-.18, .19, .41], b: .02 }); k.ball(.018, { c: 'gold', p: [-.11, .19, .45], seg: 6 }); k.box(.26, .26, .04, { c: 'white', p: [.2, .34, .405], b: .02 }); k.box(.19, .19, .04, { c: o.lit ? '#ffd27a' : '#8fd0ee', m: o.lit ? 'glow' : 'matte', p: [.2, .34, .415], b: .01 }); k.box(.02, .19, .05, { c: 'white', p: [.2, .34, .42], b: 0 }); k.box(.19, .02, .05, { c: 'white', p: [.2, .34, .42], b: 0 }); k.cyl(.09, .09, .05, { c: o.lit ? '#ffd27a' : '#8fd0ee', m: o.lit ? 'glow' : 'matte', p: [0, .74, .39], r: [90, 0, 0], seg: 12 }); }); },
  rock(k, o = {}) { const C = o.c || ['#8d8fa0', '#cfd2d8']; at(k, o, () => { k.ball([.5, .34, .4], { c: C[0], c2: C[1], p: [0, .2, 0], seg: 14 }); k.ball([.3, .22, .28], { c: C[0], c2: C[1], p: [.36, .12, .12], r: [0, 0, -12], seg: 12 }); if (o.moss) { k.ball([.3, .1, .26], { c: '#5faf4c', c2: '#a6da5c', p: [-.06, .49, 0], seg: 12 }); k.ball([.13, .06, .12], { c: '#6cba4e', p: [-.3, .4, .12], seg: 8 }); } }); },
  mushroom(k, o = {}) { const c = o.c || '#e8453c'; at(k, o, () => { k.lathe([[0, 0], [.09, 0], [.06, .08], [.055, .18], [0, .2]], { c: 'cream', seg: 10 }); k.lathe([[0, .15], [.1, .15], [.17, .165], [.16, .22], [.1, .3], [0, .33]], { c, c2: o.c2 || '#ff7a5c', m: 'gloss', seg: 14 }); [[0, .325, .02, .03], [.09, .27, .08, .026], [-.1, .26, .07, .024], [.02, .24, .145, .022], [-.05, .29, -.09, .024]].forEach(a => k.ball([a[3], a[3] * .6, a[3]], { c: 'white', p: a, seg: 7 })); }); },
  fern(k, o = {}) { const C = o.c || ['#2f8450', '#8fce5c']; at(k, o, () => { for (let i = 0; i < 7; i++) { const a = -78 + i * 26; k.at({ r: [(i % 2 ? 24 : -8), 0, -a] }, () => k.leaf(.5 - abs(a) * .0016, .085, .02, { c: C[0], c2: C[1], b: .005, seg: 4 })); } }); },
  palm(k, o = {}) { at(k, o, () => { const pts = [[0, 0, 0], [.1, .6, 0], [.26, 1.2, 0], [.5, 1.8, 0]]; k.tube(pts, .12, { c: '#a87849', r2: .075, seg: 9, tseg: 12 }); for (let i = 1; i < 9; i++) { const u = i / 9; k.ring(.115 - u * .035, .018, { c: '#8a5d38', p: [.5 * u ** 1.6, 1.8 * u, 0], r: [90, 0, 0], seg: 12, tseg: 5 }); } for (let i = 0; i < 8; i++) k.at({ p: [.5, 1.8, 0], r: [0, i * 45 + 10, 0] }, () => { for (let j = 0; j < 7; j++) { const u = j / 7; k.at({ p: [0, .16 * sin(u * 2.6) - u * u * .42, .05 + u * .86], r: [u * 62 - 14, 0, 0] }, () => k.ball([.15 * (1 - u * .7), .03, .13], { c: '#2f9448', c2: '#7ecb55', seg: 8 })); } }); [[0, .1], [.09, -.05], [-.09, -.04]].forEach(([x, z]) => k.ball(.085, { c: '#7a4a2c', p: [.5 + x, 1.73, z], seg: 10 })); }); },
  lamppost(k, o = {}) { at(k, o, () => { k.lathe([[0, 0], [.15, 0], [.13, .08], [.06, .14], [.045, .3], [.04, 2.0], [0, 2.0]], { c: '#33475e', seg: 12, sharp: true }); k.tube([[0, 1.9, 0], [.02, 2.15, 0], [.2, 2.25, 0], [.34, 2.14, 0]], .03, { c: '#33475e', seg: 8 }); k.lathe([[.02, .2], [.08, .17], [.2, .02], [.19, 0], [0, .03]], { c: '#33475e', p: [.34, 1.96, 0], seg: 14 }); k.ball([.1, .08, .1], { c: '#ffe6a6', m: 'glow', p: [.34, 1.95, 0], seg: 12 }); }); },
  bench(k, o = {}) { const c = o.c || '#c98a52'; at(k, o, () => { [-.02, .13, .28].forEach(z => k.box(1.3, .05, .12, { c, p: [0, .38, z - .14], b: .015 })); [.56, .72].forEach(y => k.box(1.3, .11, .045, { c, p: [0, y, -.24], r: [-8, 0, 0], b: .015 })); [-.52, .52].forEach(x => { k.box(.06, .38, .4, { c: '#33475e', p: [x, .19, -.01], b: .02 }); k.box(.05, .5, .05, { c: '#33475e', p: [x, .58, -.27], r: [-8, 0, 0], b: .015 }); }); }); },
  /** 병·책·화분 같은 실내 소품 */
  plant(k, o = {}) { at(k, o, () => { k.lathe([[0, 0], [.15, 0], [.2, .28], [.22, .3], [.18, .31], [0, .27]], { c: o.c || '#e8835a', c2: '#f7a77c', seg: 16, sharp: true }); for (let i = 0; i < 9; i++) k.at({ p: [0, .27, 0], r: [0, i * 137, 0] }, () => k.leaf(.52 - (i % 3) * .07, .15, .02, { c: '#2f8f55', c2: '#8fd06a', b: .005, seg: 5, r: [14 + (i % 3) * 22, 0, 0] })); }); },
  books(k, o = {}) { const q = rng('bk' + (o.seed || 0)), C = ['#e8604c', '#3f9fb0', '#ffc24a', '#7f6fc2', '#5fae6a', '#ff9db8', '#fff0d6']; at(k, o, () => { let x = 0; for (let i = 0; i < (o.n || 7); i++) { const w = .05 + q() * .04, h = .24 + q() * .1; k.box(w, h, .2, { c: C[(i + (o.seed || 0)) % 7], p: [x + w / 2, h / 2, 0], b: .01, seg: 1 }); x += w + .004; } }); },
  frame(k, o = {}) { const w = o.w || .5, h = o.h || .4; at(k, o, () => { k.box(w, h, .04, { c: o.c || '#c98a52', b: .015 }); k.box(w - .09, h - .09, .045, { c: '#fff4de', b: .008 }); if (o.art) k.at({ p: [0, 0, .028] }, () => o.art(k)); }); },
  gull(k, o = {}) { at(k, o, () => { k.ball([.05, .05, .13], { c: 'white', seg: 10 }); k.both(s => k.tube([[0, .02, 0], [.12 * s, .09, 0], [.26 * s, .03, -.02]], .02, { c: 'white', r2: .008, seg: 6, tseg: 6 })); k.cone(.014, .05, { c: 'orange', p: [0, 0, .14], r: [90, 0, 0], seg: 6 }); }); },
  lighthouse(k, o = {}) { at(k, o, () => { k.ball([.9, .3, .5], { c: '#8a8f9c', c2: '#c3c7cc', p: [0, 0, 0], seg: 14 }); for (let i = 0; i < 5; i++) { const r = .3 - i * .032; k.cyl(r - .032, r, .34, { c: i % 2 ? '#fff6ea' : '#e2574a', p: [0, .4 + i * .34, 0], seg: 18 }); } k.cyl(.2, .2, .05, { c: '#33475e', p: [0, 2.0, 0], seg: 16 }); k.cyl(.11, .11, .22, { c: '#ffe59a', m: 'glow', p: [0, 2.13, 0], seg: 12 }); k.cone(.18, .2, { c: '#e2574a', p: [0, 2.34, 0], seg: 16 }); }); },
};

/* =========================================================
   FX
   ========================================================= */
const helpers = {
  /** 부드러운 빛 번짐 */
  glow(d, p, size = 1, c = '#ffe2a0', k = .6, o = {}) { const m = new THREE.SpriteMaterial({ map: glowTexture(), color: c, opacity: k, transparent: true, blending: o.normal ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), s = new THREE.Sprite(m); s.scale.setScalar(size); const g = d.add(s, { p, pop: 'none', ...o }); g.mat = m; return g; },
  /** 진짜 점광원 하나 + 번짐 (밤 방에서만) */
  lamp(d, p, c = '#ffb866', i = 6, r = 5) { const L = new THREE.PointLight(c, i, r, 1.8); const g = d.add(L, { p, pop: 'none' }); g.light = L; helpers.glow(d, p, 1.7, c, .3); return g; },
  /** 반짝이: p 둘레 r 안에서 n 개 */
  sparkle(d, p, r = .6, n = 7, c = '#fff3b0', o = {}) { return d.swarm(k => { k.star(.07, .012, { n: 4, inner: .28, c, m: 'glow', b: 0 }); }, n, (q, i, t) => { const u = (t * (o.speed || .55) + i * .618) % 1, j = Math.floor(t * (o.speed || .55) + i * .618), a = (i * 2.4 + j * 1.9), e = .55 + .45 * sin(i * 7.7 + j * 3.1); q.position.set(cos(a) * r * e, sin(a) * r * e * .9, .12 + (i % 3) * .05); q.rotation.z = u * 1.4; q.scale.setScalar(Math.max(.001, sin(u * PI)) * (o.size || 1) * (o.k ? o.k(t) : 1)); }, { p, shadow: false }); },
  hearts(d, p, n = 6, o = {}) { return d.swarm(k => k.heart(.17, .05, { c: '#ff5f86', c2: '#ff9db8', m: 'gloss', seg: 5 }), n, (q, i, t) => { const u = (t * .3 + i / n) % 1; q.position.set(sin(i * 2.7) * (o.r || .5) + sin(u * 5 + i) * .08, u * (o.h || 1.2), cos(i * 1.7) * .15); q.rotation.set(0, sin(t * 2 + i) * .5, sin(t * 1.6 + i) * .2); q.scale.setScalar(Math.max(.001, sin(Math.min(1, u * 5) * PI / 2) * (1 - sm(.7, 1, u)))); }, { p, shadow: false }); },
  /** 바람에 날리는 꽃잎/나뭇잎. c 색 */
  petals(d, n = 14, c = '#ffb3cf', o = {}) { return d.swarm(k => k.ball([.05, .008, .032], { c, c2: o.c2 || c, seg: 6 }), n, (q, i, t) => { const W = 9, sp = (o.speed || .35) * (1 + (i % 4) * .2); const x = ((t * sp + i * 1.37 + 90) % W) - W / 2; q.position.set(x, .35 + ((i * .77) % 1) * 2.2 + sin(t * 1.1 + i) * .16 - (o.fall || 0) * (x + W / 2) * .1, -1.8 + ((i * .53) % 1) * 2.9); q.rotation.set(t * 1.3 + i, t * .9, t * 1.7 + i * 2); }, { shadow: false, ...o }); },
  /** 햇살 속 먼지 */
  motes(d, n = 16, c = '#fff2c0', o = {}) { return d.swarm(k => k.ball(.012, { c, m: 'glow', seg: 5 }), n, (q, i, t) => { q.position.set(-3.4 + ((i * .618) % 1) * 6.8 + sin(t * .3 + i) * .3, .2 + ((i * .37) % 1) * 2 + sin(t * .5 + i * 2) * .14, -1 + ((i * .81) % 1) * 2); q.scale.setScalar(.5 + .5 * sin(t * 1.3 + i * 1.9) + .3); }, { shadow: false, ...o }); },
  /** 비 (y1 에서 y0 으로) */
  rain(d, n = 110, o = {}) { const y0 = o.y0 || 0, y1 = o.y1 || 3.6, H = y1 - y0; d.swarm(k => k.cap(.006, .17, { c: '#e6f6ff', m: 'glow', seg: 4 }), n, (q, i, t) => { const u = (t * (1.5 + (i % 5) * .1) + i * .618) % 1; q.position.set(-4.6 + ((i * .7548) % 1) * 9.2 - u * .3, y1 - u * H, -2.6 + ((i * .5698) % 1) * 3.9); q.rotation.z = -.08; }, { shadow: false }); return d.swarm(k => k.ring(.1, .007, { c: '#f2fbff', m: 'glow', r: [90, 0, 0], seg: 14, tseg: 4 }), o.rings || 14, (q, i, t) => { const v = t * 1.1 + i * .37, u = v % 1, j = Math.floor(v); q.position.set(-4 + ((i * .71 + j * .37) % 1) * 8, y0 + .012, -1.1 + ((i * .43 + j * .59) % 1) * 2.1); q.scale.setScalar(Math.max(.001, u * 1.3)); q.scale.y = Math.max(.001, 1 - u); }, { shadow: false }); },
  /** 김·연기 뭉치가 위로 */
  steam(d, p, o = {}) { const n = o.n || 6; return d.swarm(k => k.ball(.12, { c: o.c || '#ffffff', c2: '#ffffff', seg: 10 }), n, (q, i, t) => { const u = (t * (o.speed || .4) + i / n) % 1; q.position.set((o.dx || 0) * u + sin(u * 6 + i * 2) * .06, u * (o.h || .8), 0); q.scale.setScalar(Math.max(.001, sin(Math.min(1, u * 1.15) * PI) ** .7 * (.4 + u) * (o.size || 1) * (o.k ? o.k(t) : 1))); }, { p, shadow: false, ...o }); },
  /** 물/진흙 튀기기. 돌려받은 fire(u) 에 0~1 을 매 프레임 주면 그 진행도로 그림 */
  splash(d, p, o = {}) { const n = o.n || 16; let u = 0; const g = d.swarm(k => k.lathe([[0, -.055], [.04, -.04], [.052, -.005], [.03, .045], [0, .09]], { sharp: true, c: o.c || '#8fe0f5', c2: o.c2 || '#e8fbff', m: 'gloss', seg: 7 }), n, (q, i) => { const a = i * 2.399, r = (.35 + .65 * ((i * .618) % 1)) * (o.r || .8), h = (.5 + .5 * ((i * .377) % 1)) * (o.h || 1), y = 4 * h * u * (1 - u); q.position.set(cos(a) * r * u, y, sin(a) * r * u * .6); q.rotation.z = -cos(a) * (.4 + u * 1.6); q.scale.setScalar(u <= 0 || u >= 1 ? .0001 : (o.size || 1) * (1.1 - u * .5)); }, { p, shadow: false }); g.visible = false; g.fire = (v) => { u = v; g.visible = v > 0 && v < 1; }; return g; },
};
export const FX = { windMat, helpers };

/* =========================================================
   세트
   ========================================================= */
/** 바닥 조각 하나 (앞 가장자리는 FRONT 곡선을 따라 잘림) */
function tileTop(k, x0, x1, z0, z1, c) { const n = z1 > FRONT(x0) - .03 || z1 > FRONT(x1) - .03 ? Math.max(1, Math.ceil((x1 - x0) / .2)) : 1, P3 = []; for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), A = Math.min(z1, FRONT(a) - .03), B = Math.min(z1, FRONT(b) - .03); if (A <= z0 && B <= z0) continue; const A1 = Math.max(A, z0), B1 = Math.max(B, z0); P3.push(a, 0, z0, a, 0, A1, b, 0, B1, a, 0, z0, b, 0, B1, b, 0, z0); } if (!P3.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); k.geo(g, { c }); }
/** 마루 널 */
function floorPlanks(d, Z, C, o = {}) { d.build(k => { const w = o.w || .29, q = rng('plank'); for (let z = Z, r = 0; z < 1.3; z += w, r++) for (let x = -7.2 - (r * .618 % 1) * 1.6; x < 7.2; x += 1.6) tileTop(k, x, x + 1.588, z, z + w - .012, q.pick(C)); }, { p: [0, .006, 0], pop: 'none', shadow: false }); }
/** 네모 타일 바닥 (체크무늬) */
function floorTiles(d, z0, C, o = {}) { d.build(k => { const w = o.w || .5; for (let z = z0, r = 0; z < 1.3; z += w, r++) for (let x = -7.5, i = 0; x < 7.5; x += w, i++) tileTop(k, x, x + w - .012, z, z + w - .012, C[(i + r) % C.length]); }, { p: [0, .006, 0], pop: 'none', shadow: false }); }
const _a = new THREE.Color(), _b = new THREE.Color();
const blend = (stops) => { let s = _a.set(stops[0]); for (let i = 1; i < stops.length; i += 2) s = s.lerp(_b.set(stops[i]), clamp(stops[i + 1], 0, 1)); return s; };
/** 하늘 구름 3개가 천천히 흐름 */
function clouds(d, o = {}) { const L = o.list || [[-3.9, 2.55, -7, 1.15, 0], [1.3, 3.0, -8, .95, 1], [4.9, 2.35, -6.6, 1.05, 2]]; L.forEach(([x, y, z, s, n], i) => { const g = d.build(k => P.cloud(k, { seed: n, c: o.c }), { p: [x, y, z], s, pop: 'drop', shadow: false, delay: .1 + i * .06 }); d.anim(t => { g.position.x = sin(t * .06 + i * 2) * .5; g.position.y = sin(t * .5 + i) * .04; }); }); }
const hillF = (y, a, f, ph) => (x) => y + a * sin(x * f + ph) + a * .4 * sin(x * f * 2.3 + ph * 1.7);
/** 배경 종이 언덕 여러 겹. layers: [z, y, 진폭, 주파수, 위상, 아래색, 위색] */
function hills(d, layers, extra) { layers.forEach((l, i) => { const f = hillF(l[1], l[2], l[3], l[4]); d.build(k => { P.card(k, f, { c: l[5], c2: l[6] }); if (extra) extra(k, i, f); }, { p: [0, 0, l[0]], pop: 'fold', shadow: 'none', delay: .04 + i * .07 }); }); }
const TREE_GREEN = [['#3f9a48', '#b2e062'], ['#4aa552', '#c4e86e'], ['#2f8d55', '#93d468']];
/** 화면 앞 양쪽 구석의 풀·꽃 (비율이 바뀌어도 구석에 붙음) */
function corners(d, o = {}) { [-1, 1].forEach(s => d.build(k => { const C = o.c; P.tuft(k, { p: [0, 0, 0], s: 2.3, n: 6, seed: 3, c: C }); P.tuft(k, { p: [.26 * s, 0, .05], s: 1.8, n: 6, seed: 5, c: C }); P.tuft(k, { p: [-.26 * s, 0, .06], s: 1.4, seed: 1, c: C }); if (o.flowers !== false) { P.flower(k, { hi: 1, p: [-.12 * s, 0, .1], s: 1.7, c: s < 0 ? 'white' : '#ff8fb3', h: .22 }); P.flower(k, { hi: 1, p: [.18 * s, 0, .12], s: 1.4, c: s < 0 ? '#ffd23f' : 'white', mid: s < 0 ? '#ff9a3c' : 'amber', h: .17 }); P.flower(k, { p: [.4 * s, 0, 0], s: 1.6, c: s < 0 ? '#ff7a5c' : '#c3a3f0', h: .3, kind: 'tulip' }); } }, { p: [.28, 0, o.z || .68], edge: s, min: 2.0, wind: true, shadow: false, delay: .3 })); }

export const SETS = {
  /* ---------- 들판 ---------- */
  meadow(d, o) {
    if (!o.time) d.mood('day'); d.sky.sun(.17, .84, .07, '#fff0a8'); d.sky.horizon(.42);
    if (o.clouds !== false) clouds(d);
    hills(d, [[-6.2, 1.25, .32, .5, .6, '#7cc986', '#bcebaa'], [-5.0, .82, .26, .62, 2.4, '#63ba60', '#abe070'], [-3.9, .42, .2, .75, 4.4, '#4fae48', '#96d64e']], (k, i, f) => {
      if (i === 0) [-6.4, -5.7, 3.4, 4.1, 6.6].forEach((x, j) => P.tree(k, { p: [x, f(x) - .1, -.06], s: [.32, .36, .12], lo: 1, seed: j, c: ['#6fbb78', '#b8e69a'] }));
      if (i === 1) { P.house(k, { p: [-2.7, f(-2.7) - .1, .1], s: .62, r: [0, 12, 0] }); [-3.7, -1.9, 5.6, 0.9].forEach((x, j) => P.tree(k, { p: [x, f(x) - .1, .08], s: [.42, .42, .22], lo: 1, seed: j + 5, c: ['#4fa759', '#a5dd70'] })); }
      if (i === 2) [-6.3, -4.7, 3.2, 5.0].forEach((x, j) => P.bush(k, { p: [x, f(x) - .12, .12], s: .8, lo: 1 })); });
    const path = o.path === false ? () => 0 : (x, z) => { const c = -.35 + .55 * sin(z * .8 + .4) - (z < -1 ? (z + 1) * .35 : 0), w = .52 + z * .05; return 1 - sm(w * .75, w * 1.1, abs(x - c)); };
    d.add(ground({ top: (x, z) => blend(['#69bb3c', '#97d64c', noise(x, z) * 1.1 - .1, '#4fa53a', sm(.55, .9, noise(x * .6 + 4, z * .8)), '#f2d79c', path(x, z), '#e2bd7c', path(x, z) * noise(x * 3, z * 4) * .5]) }), { pop: 'none' });
    d.build(k => P.flora(k, { seed: o.seed || 'm', grass: 74, flowers: 28, where: (x, z) => path(x, z) < .2 && !(abs(x) < 1.7 && z > -.75 && z < .75) }), { wind: true, shadow: false, pop: 'grow', delay: .15 });
    d.build(k => { P.rock(k, { p: [-2.15, 0, -1.5], s: .5, moss: true }); P.rock(k, { p: [3.4, 0, -.1], s: .42 }); P.bush(k, { p: [-3.3, 0, -2.2], s: 1.2 }); P.bush(k, { p: [4.3, 0, -2.0], s: 1.1 }); P.fence(k, { p: [-4.7, 0, -1.7], x0: -2.6, x1: .9, r: [0, 8, 0] }); }, { delay: .18 });
    const L = d.build(k => P.tree(k, { seed: 2, c: TREE_GREEN[1], fruit: '#ff5a4a' }), { p: [-3.75, 0, -2.6], s: 1.15, delay: .2 }); d.anim(t => { L.rotation.z = sin(t * .9) * .012; });
    const S = {};
    if (o.tree !== false) { const m = o.tree === 'left' ? -1 : 1, T = S.tree = d.add(bigTree(m), { p: [2.25 * m, 0, -1.25], delay: .16 }); d.anim(t => { T.rotation.z = sin(t * .8) * .007 * WIND.value; }); S.branch = [.72 * m, 1.42, -.9]; }
    if (o.front !== false) corners(d); return S;
  },

  /* ---------- 농장 ---------- */
  farm(d, o) {
    if (!o.time) d.mood('golden'); d.sky.horizon(.42); if (o.time !== 'night' && !o.noSun) d.sky.sun(.8, .8, .075, '#ffeaa0');
    if (o.clouds !== false) clouds(d, { list: [[-4.6, 3.0, -8, .9, 0], [1.0, 2.85, -7.4, 1.0, 1], [5.6, 2.6, -7.4, .95, 2]], c: ['#ffe2c4', '#fffaf0'] });
    hills(d, [[-6.4, 1.05, .28, .45, 1.8, '#b6cf7a', '#e3e8a0'], [-5.2, .62, .2, .6, .3, '#8dbb58', '#cadd78']], (k, i, f) => {
      if (i === 0) [-4.9, -3.9, .6, 1.3, 4.6].forEach((x, j) => P.tree(k, { lo: 1, p: [x, f(x) - .1, -.05], s: [.34, .36, .14], seed: j, c: ['#94b860', '#d0dd86'] }));
      if (i === 1) { [-6.2, 5.9, 4.9].forEach((x, j) => P.tree(k, { p: [x, f(x) - .1, .08], s: [.5, .5, .24], lo: 1, seed: j, c: ['#6aa850', '#bfe070'] })); P.house(k, { p: [2.2, f(2.2) - .1, .1], s: .6, r: [0, -14, 0], roof: '#5f8fb8' }); } });
    const M = o.mud, mud = M ? (x, z) => { const a = Math.atan2(z - M[1], x - M[0]), q = Math.hypot((x - M[0]) / M[2], (z - M[1]) / M[3]) + .06 * sin(a * 5) + .04 * sin(a * 3 + 1); return 1 - sm(.92, 1.0, q); } : () => 0;
    const yard = (x, z) => 1 - sm(.8, 1.25, Math.hypot(x / 3.6, (z - .1) / 1.35) + (noise(x * 1.4, z * 1.4) - .5) * .5);
    d.add(ground({ nx: 100, top: (x, z) => blend(['#78b83c', '#abd44e', noise(x, z), '#e6bd70', yard(x, z), '#cd9a50', yard(x, z) * noise(x * 2.4, z * 3.1) * .75, '#8a5a3c', M ? mud(x, z) : 0]) }), { pop: 'none' });
    const S = {};
    if (M) { d.build(k => { const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI, r = 1 - .06 * sin(a * 5) - .04 * sin(a * 3 + 1); pts.push([cos(a) * M[2] * r, sin(a) * M[3] * r]); } k.slab(pts, .06, { c: '#7b4d33', c2: '#93613f', m: 'gloss', r: [-90, 0, 0], p: [0, -.012, 0], b: .025 }); for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI + .1; k.ball([.13 + (i % 3) * .04, .06, .1], { c: '#9c6a47', c2: '#b98358', p: [cos(a) * M[2] * 1.0, .0, sin(a) * M[3] * 1.02], r: [0, -a / D, 0], seg: 9 }); } }, { p: [M[0], 0, M[1]], delay: .1 }); S.mud = { x: M[0], z: M[1] }; }
    if (o.barn !== false) { const m = o.barn === 'right' ? 1 : -1; S.barn = d.build(k => { P.barn(k, { r: [0, -14 * m, 0], lit: o.time === 'night' || o.time === 'dusk' }); P.silo(k, { p: [1.75 * m, 0, -1.2] }); P.bush(k, { p: [-1.5 * m, 0, .2], s: .8 }); }, { p: [2.75 * m, 0, -2.9], delay: .14 }); }
    if (o.mill !== false) { const m = o.barn === 'right' ? -1 : 1; d.build(k => { k.both(s => k.tube([[.34 * s, 0, .1], [.09 * s, 2.0, 0]], .035, { c: '#b98a5e', seg: 6, tseg: 2 })); k.tube([[0, 0, -.34], [0, 2.0, -.03]], .035, { c: '#a87a50', seg: 6, tseg: 2 }); [.5, 1.0, 1.5].forEach(y => k.box(.62 - y * .3, .04, .03, { c: '#c99a6a', p: [0, y, .06], b: .01, seg: 1 })); k.ball(.09, { c: '#8a5d38', p: [0, 2.05, .04], seg: 10 }); }, { p: [3.5 * m, 0, -3.6], delay: .2 });
      const W = S.mill = d.build(k => { k.fan(8, i => k.slab([[-.05, .1], [.05, .1], [.13, .62], [-.03, .62]], .03, { c: i % 2 ? '#fff4e0' : '#ef6a55', r: [0, 16, 0], b: .008 })); k.ball([.09, .09, .06], { c: 'gold', p: [0, 0, .03], seg: 10 }); }, { p: [3.5 * m, 2.05, -3.45], delay: .24 }); d.anim((t, dt) => { W.rotation.z -= dt * 1.1 * WIND.value; }); }
    if (o.fence !== false) d.build(k => P.fence(k, { x0: -7, x1: 7, c: ['#f6e6cc', '#fffaf0'], h: .66 }), { p: [0, 0, typeof o.fence === 'number' ? o.fence : -1.35], delay: .12 });
    if (o.hay !== false) d.build(k => { P.hay(k, { p: [3.1, 0, -.75], r: [0, -28, 0], s: .95 }); P.bale(k, { p: [-3.35, 0, -.62], r: [0, 16, 0] }); P.bale(k, { p: [-3.75, .46, -.72], r: [0, -8, 0], s: .9, seed: 2 }); }, { delay: .22 });
    d.build(k => { P.flora(k, { seed: o.seed || 'f', grass: 60, flowers: 14, colors: ['white', '#ffd23f', '#ff9a5c'], c: ['#6aa53c', '#cbe26a'], where: (x, z) => yard(x, z) < .25 && !(abs(x) < 1.6 && z > -.75 && z < .8) }); const q = rng('straw'); for (let i = 0; i < 34; i++) k.cap(.008, .12 + q() * .1, { c: '#fbe08a', p: [(q() * 2 - 1) * 2.6, .01, -.8 + q() * 1.8], r: [90, q() * 180, 0], seg: 3 }); }, { wind: true, shadow: false, delay: .15 });
    if (o.front !== false) corners(d, { c: ['#6aa53c', '#d2e674'] }); return S;
  },

  /* ---------- 숲길 ---------- */
  forest(d, o) {
    if (!o.time) d.mood('day', { top: '#8fd0a8', mid: '#c9ecb4', low: '#fbf6cc', fog: '#cdeab0', near: 7, far: 22, hemiG: '#7f9a5c', sun: '#fff0b8' }); d.sky.horizon(.3); d.sky.sun(.42, .82, .1, '#fffbd8', .8);
    const trunks = (z, xs, c, c2, w) => d.build(k => { xs.forEach((x, i) => { const q = w * (.8 + (i * .37 % 1) * .5), b = (i % 2 ? 1 : -1) * .12; k.slab(s => { s.moveTo(-q * 1.7, -.4); s.quadraticCurveTo(-q, .1, -q * .8, 1.4); s.lineTo(-q * .7 + b, 5); s.lineTo(q * .7 + b, 5); s.lineTo(q * .8, 1.4); s.quadraticCurveTo(q, .1, q * 1.7, -.4); s.closePath(); }, .1, { c, c2, p: [x, 0, 0], b: .03 }); }); }, { p: [0, 0, z], pop: 'fold', shadow: 'none', delay: .05 + (z + 6) * .04 });
    const leafy = (z, y, c, c2, ph) => d.build(k => { P.card(k, x => y + .3 * sin(x * .9 + ph) + .16 * abs(sin(x * 3.1 + ph)), { c, c2, n: 90, y0: -1 }); }, { p: [0, 0, z], pop: 'fold', shadow: 'none', delay: .04 });
    leafy(-7, 1.5, '#9fd38c', '#d6efab', 0); trunks(-5.8, [-6.4, -4.9, -3.1, -1.5, 1.3, 2.9, 4.4, 6.2], '#9cc291', '#c2dda6', .15); leafy(-4.9, .72, '#74bd6a', '#b3e07c', 2); trunks(-4.0, [-5.4, -3.6, -2.3, 2.1, 3.8, 5.8], '#8a8a62', '#a9b07a', .2);
    // 위쪽 나뭇잎 천장
    d.build(k => { for (let i = 0; i < 15; i++) { const x = -7 + i; k.ball([.8, .5 + .12 * sin(i * 2.1), .4], { c: '#4a9f50', c2: '#a9dc66', p: [x, 3.1 + .22 * sin(i * 1.7) + abs(x) * -.05, .2 * cos(i * 3)], seg: 18 }); } }, { p: [0, 0, -2.6], pop: 'drop', delay: .1, wind: false });
    const path = o.path === false ? () => 0 : (x, z) => { const c = .2 + .7 * sin(z * .55 + .2), w = .95; return 1 - sm(w * .7, w * 1.15, abs(x * .55 - c * .3) - (z > -.9 ? .5 : 0)); };
    d.add(ground({ top: (x, z) => blend(['#5da648', '#8ecb58', noise(x, z) * 1.1, '#3f8a45', sm(.5, .9, noise(x * .7 + 9, z)), '#e5c58c', path(x, z), '#cfa56a', path(x, z) * noise(x * 3, z * 3.4) * .7]), soil: ['#8d6042', '#6a4432'] }), { pop: 'none' });
    const big = (s, x, z, r) => { const g = d.build(k => { k.lathe([[0, 0], [r * 2.1, 0], [r * 1.3, .22], [r, .8], [r * .95, 2.2], [r * 1.05, 4]], { c: '#6f4a38', c2: '#a37450', seg: 16 }); k.spin(5, i => k.tube([[r, .16, 0], [r * 1.8, .05, 0], [r * 2.7, -.02, 0]], r * .34, { c: '#7a5240', r2: .03, seg: 7, tseg: 5, caps: false })); k.ball([r * .9, .22, .1], { c: '#6cb84e', c2: '#a6da5c', p: [-.1 * s, .5, r * .8], seg: 10 }); k.both(q => k.ball([.2, .05, .16], { c: '#e8a55a', c2: '#ffd08a', p: [q * r * .7, 1.1 + q * .16, r * .85], seg: 10 })); }, { p: [x, 0, z], edge: s, min: 2.3, delay: .16 }); return g; };
    big(-1, .5, -1.5, .3); big(1, .25, -.9, .36);
    d.build(k => { P.flora(k, { seed: o.seed || 'fo', grass: 60, flowers: 10, c: ['#3f9448', '#a9dc62'], colors: ['white', '#c3a3f0'], where: (x, z) => path(x, z) < .3 && !(abs(x) < 1.8 && z > -.7 && z < .7) }); [[-2.7, -1.9], [2.9, -2.2], [-4.2, -.4], [4.2, -.2], [1.7, -2.6]].forEach(([x, z], i) => P.fern(k, { p: [x, 0, z], s: 1.1, r: [0, i * 40, 0] })); }, { wind: true, shadow: false, delay: .2 });
    d.build(k => { [[-2.35, -.72, .9], [-2.62, -.55, .6], [2.55, .3, .8], [2.75, .42, .55], [-1.6, -2.1, .8]].forEach(([x, z, s], i) => P.mushroom(k, { p: [x, 0, z], s, c: i % 2 ? '#f29a3c' : '#e8453c', c2: i % 2 ? '#ffc36a' : '#ff7a5c' })); P.rock(k, { p: [2.2, 0, -1.7], s: .6, moss: true }); P.bush(k, { p: [-3.4, 0, -2.6], s: 1.2, c: ['#3a8a48', '#8fce5c'], berry: '#e8453c' }); }, { delay: .24 });
    const S = {}, sg = new THREE.PlaneGeometry(1, 6); S.shafts = [-1.5, .3, 1.7].map((x, i) => { const m = new THREE.MeshBasicMaterial({ color: '#fff4b0', transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, map: shaftTex(), fog: false }); const g = d.add(new THREE.Mesh(sg, m), { p: [x, 1.8, -2.2 + i * .3], r: [0, 0, -24], s: [.8 + i * .2, 1, 1], pop: 'none' }); d.anim(t => { m.opacity = .16 + .06 * sin(t * .7 + i * 2); }); return g; });
    d.motes(16, '#fff6b8'); if (o.front !== false) corners(d, { c: ['#3a8a48', '#a9dc62'] }); return S;
  },

  /* ---------- 거실 / 침실 ---------- */
  room(d, o) {
    const night = o.time === 'night' || o.time === 'dusk' || o.night; d.mood(night ? 'roomNight' : 'room', o.mood); d.sky.horizon(.35);
    const Z = -1.75, S = {}, wx = o.window === 'right' ? 1.75 : o.window === 'center' ? 0 : -1.75, win = o.window === false ? null : { x: wx, y: 1.62, w: 1.5, h: 1.15 }; S.win = win && { ...win, z: Z };
    const C = o.wall || (night ? ['#8d8ac8', '#9a97d4'] : ['#ffd08e', '#ffdca6']), trim = o.trim || '#fff8ea';
    if (win) { d.build(k => { P.card(k, hillF(.95, .16, .8, 1), { x0: -6, x1: 6, c: '#7cc06a', c2: '#bfe58a' }); P.tree(k, { p: [win.x + .55, .75, .2], s: .55, lo: 1, seed: 3 }); }, { p: [0, 0, Z - 2.4], pop: 'none' }); if (night) d.sky.moon(.5 + win.x * .16, .8, .075); }
    d.build(k => { // 벽: 창 구멍을 비워 두고 세로 줄무늬
      const st = .3; for (let x = -7.2; x < 7.2; x += st) { const c = C[Math.round((x + 9) / st) % 2], cx = x + st / 2, inW = win && abs(cx - win.x) < win.w / 2 - .01; if (!inW) k.box(st + .001, 4.2, .1, { c, p: [cx, 2.1, 0], b: 0 }); else { const a = win.y - win.h / 2, b = win.y + win.h / 2; k.box(st + .001, a, .1, { c, p: [cx, a / 2, 0], b: 0 }); k.box(st + .001, 4.2 - b, .1, { c, p: [cx, (4.2 + b) / 2, 0], b: 0 }); } }
      k.box(14.4, .74, .06, { c: trim, p: [0, .37, .07], b: .01 }); k.box(14.4, .07, .12, { c: trim, p: [0, .76, .08], b: .02 }); k.box(14.4, .14, .1, { c: trim, p: [0, .07, .1], b: .02 }); for (let x = -7; x < 7; x += .7) k.box(.52, .42, .03, { c: night ? '#e9e0f4' : '#ffeccf', p: [x + .35, .42, .105], b: .012, seg: 1 });
      if (win) { const W = win.w, H = win.h; k.at({ p: [win.x, win.y, .06] }, () => { k.both(s => k.box(.1, H + .1, .14, { c: 'white', p: [W / 2 * s, 0, 0], b: .02 })); [-1, 1].forEach(s => k.box(W + .1, .1, .14, { c: 'white', p: [0, H / 2 * s, 0], b: .02 })); k.box(.05, H, .06, { c: 'white', b: .01 }); k.box(W, .05, .06, { c: 'white', b: .01 }); k.box(W + .34, .07, .26, { c: 'white', p: [0, -H / 2 - .06, .08], b: .02 }); k.cap(.028, W + .8, { c: '#b9794a', p: [0, H / 2 + .2, .1], r: [0, 0, 90], seg: 8 });
        const cu = o.curtain || (night ? '#e08fae' : '#ff9a7c'); k.both(s => { for (let i = 0; i < 4; i++) k.lathe([[.075, -.72], [.07, -.3], [.05, .1], [.065, .68], [0, .7]], { c: cu, c2: '#ffd0b8', p: [(W / 2 + .3 - i * .1) * s, 0, .12 + (i % 2) * .03], seg: 8 }); k.box(.42, .06, .09, { c: 'gold', p: [(W / 2 + .15) * s, -.12, .16], b: .02 }); }); }); }
    }, { p: [0, 0, Z], pop: 'none' });
    d.add(ground({ back: Z - .1, nz: 6, top: () => '#8f5a34', soil: ['#b9794a', '#8f5938'], drip: 0 }), { pop: 'none' });
    floorPlanks(d, Z, ['#d9934f', '#e3a35c', '#cd8746', '#dd9a55']);
    if (o.rug) { const [c, x, z, r] = o.rug; S.rug = { x, z, r }; d.build(k => { k.at({ s: [1, 1, .62] }, () => { [[1, c, .03], [.86, '#fff3dc', .036], [.78, c, .042], [.5, '#ffd98a', .047], [.42, '#fff3dc', .052], [.2, c, .057]].forEach(([q, cc, h]) => k.cyl(r * q - .01, r * q, h, { c: cc, p: [0, h / 2, 0], seg: 44 })); for (let i = 0; i < 40; i++) k.at({ r: [0, i * 9, 0] }, () => k.cap(.014, .12, { c: '#fff3dc', p: [0, .015, r + .03], r: [90, 0, 0], seg: 4 })); for (let i = 0; i < 16; i++) k.at({ r: [0, i * 22.5, 0] }, () => k.ball([.06, .012, .09], { c: i % 2 ? '#fff3dc' : '#ffd98a', p: [0, .04, r * .64], seg: 7 })); }); }, { p: [x, 0, z], delay: .1 }); }
    if (o.table) { const [x, z, w, h] = o.table, t = S.table = { x, y: h, z }; d.build(k => { k.cyl(w / 2, w / 2, .09, { c: '#c98550', c2: '#dd9c62', p: [0, h - .045, 0], seg: 40, s: [1, 1, .62] }); k.cyl(w / 2 - .06, w / 2 - .12, .07, { c: '#a9693d', p: [0, h - .12, 0], seg: 36, s: [1, 1, .62] }); k.lathe([[.0, 0], [.34, 0], [.3, .06], [.1, .14], [.08, h * .5], [.12, h - .12]], { c: '#a9693d', c2: '#c98550', seg: 18 }); }, { p: [x, 0, z], delay: .14 }); }
    if (o.shelf !== false) { const x = win && win.x > 0 ? -2.2 : 2.35; d.build(k => { k.box(1.5, .07, .28, { c: '#c98550', p: [0, 1.45, .16], b: .015 }); k.box(1.5, .07, .28, { c: '#c98550', p: [0, 2.02, .16], b: .015 }); [-.6, .6].forEach(a => [1.36, 1.93].forEach(y => k.box(.05, .14, .2, { c: '#a9693d', p: [a, y, .13], b: .015 }))); P.books(k, { p: [-.66, 1.485, .16], n: 8, seed: 1 }); P.books(k, { p: [.05, 2.055, .16], n: 6, seed: 4 }); P.plant(k, { p: [.42, 1.485, .17], s: .5 }); k.ball(.14, { c: '#6cc6f2', c2: '#3d86e0', m: 'gloss', p: [-.42, 2.2, .16] }); k.star(.12, .05, { c: 'gold', p: [.6, 2.18, .16] }); }, { p: [x, 0, Z + .05], delay: .2 }); }
    if (o.lamp !== false) { const x = o.lampX || 3.25; d.build(k => { k.lathe([[0, 0], [.22, 0], [.2, .05], [.03, .08], [.025, 1.5], [0, 1.5]], { c: '#a9693d', seg: 14, sharp: true }); k.lathe([[.34, 1.32], [.33, 1.34], [.2, 1.78], [.19, 1.78]], { c: night ? '#ffc86e' : '#ffd9a0', c2: night ? '#ffe2a6' : '#fff0d0', m: night ? 'glow' : 'matte', seg: 22, sharp: true }); }, { p: [x, 0, -1.2], delay: .2 }); if (night) S.lamp = d.lamp([x, 1.55, -.8], '#ffb868', 5, 6); }
    d.build(k => { P.frame(k, { p: [!win ? -1.6 : win.x ? (win.x < 0 ? .35 : -.35) : -1.95, 1.72, .08], w: .55, h: .66, art: k => { k.ball([.12, .1, .015], { c: '#ff9a3c', p: [0, -.02, 0] }); k.both(s => k.cone(.05, .1, { c: '#ff9a3c', p: [.07 * s, .1, 0], s: [1, 1, .2], seg: 8 })); } }); P.plant(k, { p: [-3.5, 0, .45], s: 1.5 }); }, { p: [0, 0, Z], delay: .18 });
    if (o.sofa) d.build(k => { const c = '#5fb3a8', c2 = '#84d0c2'; k.box(2.1, .4, .8, { c, c2, p: [0, .3, 0], b: .12 }); k.box(2.1, .75, .3, { c, c2, p: [0, .62, -.32], b: .13 }); k.both(s => { k.box(.3, .62, .84, { c, c2, p: [1.05 * s, .36, 0], b: .13 }); k.box(.86, .18, .62, { c: c2, p: [.44 * s, .54, .04], b: .08 }); k.box(.4, .36, .14, { c: s > 0 ? '#ffc24a' : '#ff8f7a', p: [.7 * s, .76, -.08], r: [-16, 0, 10 * s], b: .07 }); }); }, { p: [o.sofa[0], 0, o.sofa[1]], delay: .16 });
    return S;
  },
  bedroom(d, o) {
    const S = SETS.room(d, { time: 'night', shelf: false, window: 'center', rug: ['#7f8fe0', 0, .55, 1.2], lampX: 2.9, ...o }), [x, z] = o.bed || [0, -.55], y = .62;
    d.build(k => { const w = '#c98550', w2 = '#e0a56c'; k.box(2.5, .16, 1.2, { c: w, p: [0, .26, 0], b: .05 }); k.both(s => [-.5, .5].forEach(q => k.cyl(.06, .05, .22, { c: '#a9693d', p: [1.12 * s, .1, q], seg: 10 }))); k.box(.14, 1.0, 1.3, { c: w, c2: w2, p: [-1.28, .55, 0], b: .06 }); k.box(.14, .66, 1.3, { c: w, c2: w2, p: [1.28, .4, 0], b: .06 }); k.both(s => { k.ball(.085, { c: w2, p: [-1.28, 1.1, .58 * s] }); k.ball(.075, { c: w2, p: [1.28, .78, .58 * s] }); }); k.box(2.4, .26, 1.14, { c: '#fff6ea', p: [0, .45, 0], b: .1, seg: 3 }); k.box(.56, .2, .84, { c: '#ffffff', c2: '#eaf0ff', p: [-.9, .64, 0], r: [0, 0, 10], b: .09, seg: 3 }); }, { p: [x, 0, z], delay: .12 }); S.bed = { x, y: y - .04, z }; return S;
  },

  /* ---------- 부두 · 바다 · 해변 ---------- */
  pier(d, o) {
    const S = SETS.sea(d, { ...o, y: -.34, noCut: true }); const Y = -.34;
    d.add(water({ y: Y, cut: .3, ...seaC(o) }), { pop: 'none' }); const pp = paper(); pp.position.y = Y - .3 + .02; d.add(pp, { pop: 'none' });
    d.build(k => { const x0 = o.x0 === undefined ? -7 : o.x0, x1 = o.x1 === undefined ? .9 : o.x1, q = rng('pier'); for (let x = x0; x < x1; x += .27) k.box(.255, .075, 1.62, { c: ['#cf9660', '#c4884f', '#d9a46d'][Math.floor(q() * 3)], p: [x + .13, -.04, .05 + (q() - .5) * .06], b: .018, seg: 1 }); [-.6, .7].forEach(z => k.box(x1 - x0, .1, .1, { c: '#9a6640', p: [(x0 + x1) / 2, -.13, z], b: .02 })); for (let x = x1 - .16; x > x0; x -= 1.55) [-.74, .84].forEach(z => { k.cyl(.085, .095, .95, { c: '#8a5836', c2: '#b9794a', p: [x, -.15, z], seg: 10 }); k.cyl(.1, .1, .05, { c: '#f4efe2', p: [x, .33, z], seg: 10 }); k.ring(.095, .025, { c: '#f0dcb4', p: [x, .16, z], r: [90, 0, 0], seg: 12, tseg: 6 }); });
      for (let x = x1 - .16, i = 0; x - 1.55 > x0; x -= 1.55, i++) k.tube([[x, .2, -.74], [x - .78, .05, -.74], [x - 1.55, .2, -.74]], .022, { c: '#f0dcb4', seg: 6, tseg: 8, caps: false }); }, { delay: .1 });
    return S;
  },
  sea(d, o) {
    if (!o.time) d.mood('day', { low: '#e9f8f2', fog: '#c9ebf5' }); d.sky.horizon(.42); if (!o.time || o.time === 'day') d.sky.sun(.83, .83, .065, '#fff0a8'); if (o.time === 'sunset') d.sky.sun(.64, .56, .13, '#ffe08a');
    const S = { y: o.y || 0, waterY: (x, z) => (o.y || 0) + waveY(x, z) };
    if (o.clouds !== false) clouds(d, { c: o.time === 'sunset' ? ['#f59aa0', '#ffe2c0'] : undefined, list: [[-4.6, 2.6, -8, 1.1, 0], [.4, 3.15, -9, .9, 1], [5.2, 2.7, -8, 1.0, 2]] });
    d.build(k => { P.card(k, x => .45 + .75 * Math.exp(-((x + 5.2) ** 2) * .16) + .5 * Math.exp(-((x - 7) ** 2) * .3) - .75 * sm(3, 0, abs(x)) + (o.y || 0), { x0: -13, x1: 13, c: '#5fae88', c2: '#a9dba0' }); }, { p: [0, 0, -11.5], pop: 'fold', shadow: 'none' });
    if (o.lighthouse !== false) d.build(k => P.lighthouse(k), { p: [-4.4, (o.y || 0) - .05, -7.5], delay: .15 });
    if (o.gulls !== false) [[-1.7, 2.25, -3, 0], [1.9, 2.4, -3.4, 2], [.7, 2.65, -4, 4]].forEach(([x, y, z, ph]) => { const g = d.build(k => P.gull(k), { p: [x, y, z], s: 1.1, pop: 'drop', shadow: false }); d.anim(t => { g.position.set(sin(t * .35 + ph) * .7, sin(t * .9 + ph) * .1, 0); g.rotation.set(0, cos(t * .35 + ph) > 0 ? 1.4 : -1.4, sin(t * .5 + ph) * .1); g.scale.y = 1 + .5 * sin(t * 5 + ph); }); });
    if (!o.noCut) { d.add(water({ y: o.y || 0, cut: .42, ...seaC(o) }), { pop: 'none' }); const pp = paper(); pp.position.y = (o.y || 0) - .4; d.add(pp, { pop: 'none' }); }
    return S;
  },
  beach(d, o) {
    const S = SETS.sea(d, { ...o, y: -.1, noCut: true, gulls: o.gulls }); const shore = (x) => -1.15 + .22 * sin(x * .8 + .5) + .08 * sin(x * 2.1);
    d.add(water({ y: -.1, back: -13, edge: x => shore(x) + .75, ...seaC(o) }), { pop: 'none' });
    d.add(ground({ back: -2.2, height: (x, z) => -.24 * sm(shore(x) + .55, shore(x) - .5, z), top: (x, z) => blend(['#f5d896', '#ffe9b8', noise(x * 1.5, z * 2), '#e3bd78', noise(x * 4, z * 5) * .35, '#d2a566', sm(shore(x) + .75, shore(x) + .3, z)]), soil: ['#e8bf7c', '#c99658'], drip: 0 }), { pop: 'none' });
    // 밀려왔다 나가는 거품 띠
    const foam = (w, c) => { const pos = [], idx = [], n = 80; for (let i = 0; i <= n; i++) { const x = -8 + i * .2, z = shore(x); pos.push(x, 0, z + w * (.5 + .3 * sin(x * 5) + .2 * sin(x * 11)), x, 0, z - .18); if (i) { const p = i * 2; idx.push(p - 2, p, p - 1, p - 1, p, p + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false })); };
    [['#ffffff', 0, .16], ['#d9f6fb', 2.2, .3]].forEach(([c, ph, w]) => { const g = d.add(foam(w, c), { p: [0, .012 + ph * .001, .3], pop: 'none' }), m = g.children[0].material; d.anim(t => { const u = sin(t * .9 + ph); g.position.z = u * .2; m.opacity = .55 + .35 * u; }); });
    if (o.palm !== false) { const g = d.build(k => { P.palm(k, { s: 1.08 }); P.rock(k, { p: [-.35, 0, .3], s: .45, c: ['#b09a86', '#e2d2bc'] }); P.tuft(k, { p: [.4, 0, .25], s: 1.6 }); }, { p: [-3.05, 0, -.55], delay: .16 }); d.anim(t => { g.rotation.z = sin(t * .8) * .02; }); }
    if (o.parasol !== false) d.build(k => { k.at({ r: [6, 0, -14] }, () => { k.cyl(.025, .025, 1.9, { c: 'white', p: [0, .9, 0], seg: 8 }); for (let i = 0; i < 8; i++) { const g = new THREE.SphereGeometry(1, 5, 7, i * PI / 4, PI / 4, 0, PI * .42); g.scale(.95, .62, .95); k.geo(g, { c: i % 2 ? 'white' : '#ff6f5c', p: [0, 1.3, 0] }); const h = new THREE.SphereGeometry(.99, 5, 7, i * PI / 4, PI / 4, 0, PI * .42); h.scale(.95, .6, .95); k.geo(h, { c: i % 2 ? '#e8dccb' : '#d9503f', p: [0, 1.29, 0], s: [1, 1, 1] }); } k.ball(.045, { c: 'gold', p: [0, 1.94, 0], seg: 8 }); }); k.box(1.1, .03, .6, { c: '#5cc2e6', p: [.25, .015, .25], r: [0, 12, 0], b: .01 }); [-.35, 0, .35].forEach(x => k.box(.12, .034, .6, { c: 'white', p: [.25 + x, .017, .25 - x * .2], r: [0, 12, 0], b: .01 })); }, { p: [2.95, 0, -.45], delay: .2 });
    d.build(k => { const q = rng('sh'); for (let i = 0; i < 16; i++) { const x = (q() * 2 - 1) * 4.6, z = -.2 + q() * 1.2; if (abs(x) < 1.3 && z < .75) continue; i % 3 ? k.ball([.04, .02, .035], { c: ['#ffb3c0', '#fff1da', '#c99e74'][i % 3], p: [x, .01, z], seg: 7 }) : k.at({ p: [x, .012, z], r: [-90, 0, q() * 90] }, () => k.star(.09, .03, { c: '#ff8a5c', inner: .45 })); } }, { delay: .24, shadow: false }); return S;
  },

  /* ---------- 기차역 ---------- */
  station(d, o) {
    if (!o.time) d.mood('rain'); d.sky.horizon(.4); const wet = !o.time || o.time === 'rain', S = { railZ: -2.15, railY: -.22 }, pz = -1.3;
    if (o.clouds !== false) clouds(d, { list: [[-3.6, 2.5, -6.6, 1.4, 0], [.4, 2.9, -7.2, 1.3, 1], [4.0, 2.45, -6.4, 1.4, 2]], c: wet ? ['#8ea6ba', '#dce7ee'] : undefined });
    hills(d, wet ? [[-6.4, 1.2, .3, .5, 1, '#86ab9c', '#b7d0bf'], [-5.0, .72, .22, .65, 3, '#6a9f7c', '#a3c99a']] : [[-6.4, 1.2, .3, .5, 1, '#8ccf8a', '#c8ecb0'], [-5.0, .72, .22, .65, 3, '#74c06a', '#b7e37e']], (k, i, f) => { if (i) { [-5.4, -4.3, 3.4, 5.4].forEach((x, j) => P.pine(k, { p: [x, f(x) - .15, .1], s: [.6, .62, .3] })); P.house(k, { p: [1.8, f(1.8) - .1, .12], s: .55, lit: wet || o.time === 'night', roof: '#5f7fa8' }); } });
    d.add(ground({ back: -4.6, nz: 26, height: (x, z) => z < pz + .02 ? -.36 : 0, top: (x, z) => z < pz ? blend(['#8d8f98', '#a8a49e', noise(x * 5, z * 6), '#6aa05c', sm(-3.1, -3.5, z)]) : wet ? '#7d8f9e' : '#b9aa96', soil: ['#b0a89c', '#8a8078'], drip: 0 }), { pop: 'none' });
    floorTiles(d, pz + .5, wet ? ['#a3b6c4', '#b4c5cf', '#9bafbe'] : ['#dccdb6', '#e8dbc6', '#d5c4aa'], { w: .42 });
    if (wet) d.build(k => { [[-1.7, .55, .62], [1.5, .3, .5], [3.6, .2, .6], [-3.9, .1, .5]].forEach(([x, z, r]) => k.cyl(r, r, .006, { c: '#8fb4cf', c2: '#a9cbe0', m: 'gloss', p: [x, .008, z], s: [1, 1, .42], seg: 28 })); }, { shadow: false });
    d.build(k => { k.box(15, .1, .2, { c: '#f0ece2', p: [0, -.03, pz + .06], b: .02 }); k.box(15, .015, .17, { c: '#ffc93a', p: [0, .008, pz + .36], b: .004, seg: 1 }); for (let x = -7.4; x < 7.5; x += .14) k.ball([.035, .012, .035], { c: '#ffe07a', p: [x, .016, pz + .36], seg: 6 }); k.box(15, .3, .08, { c: '#a89f94', p: [0, -.2, pz], b: 0 });
      for (let x = -7.3; x < 7.4; x += .42) k.box(.18, .07, 1.15, { c: '#7d5a44', p: [x, -.33, S.railZ], b: .015, seg: 1 }); [-.38, .38].forEach(z => { k.box(15, .05, .06, { c: '#b9c2cc', m: 'metal', p: [0, S.railY - .03, S.railZ + z], b: .01, seg: 1 }); k.box(15, .04, .1, { c: '#7a808c', p: [0, S.railY - .07, S.railZ + z], b: .005, seg: 1 }); }); }, { pop: 'none' });
    d.build(k => P.fence(k, { x0: -7, x1: 7, c: wet ? ['#dfe6e6', '#f4f6f2'] : undefined, h: .6 }), { p: [0, -.34, -3.5], delay: .1 });
    if (o.shelter !== false) { const m = o.shelter === 'right' ? 1 : -1; d.build(k => { k.both(s => { k.cyl(.05, .06, 1.95, { c: '#2f7a78', p: [.95 * s, .97, -.4], seg: 10 }); k.tube([[.95 * s, 1.5, -.4], [.85 * s, 1.8, -.2], [.62 * s, 1.9, .0]], .03, { c: '#2f7a78', seg: 6 }); }); for (let i = 0; i < 9; i++) k.box(.29, .07, 1.3, { c: i % 2 ? '#fff3dc' : '#ee6a55', p: [-1.16 + i * .29, 2.0, -.1], r: [10, 0, 0], b: .02 }); for (let i = 0; i < 9; i++) k.cyl(.145, .145, .05, { c: i % 2 ? '#fff3dc' : '#ee6a55', p: [-1.16 + i * .29, 1.88, .54], r: [90, 0, 0], seg: 14 }); k.box(1.9, .9, .06, { c: '#bfe0dc', p: [0, 1.25, -.44], b: .02 }); k.box(1.9, .5, .07, { c: '#3f9490', p: [0, .55, -.44], b: .02 }); P.bench(k, { p: [0, 0, -.05], s: 1.0 }); }, { p: [2.35 * m, 0, -.42], delay: .14 }); }
    d.build(k => { P.lamppost(k, { r: [0, o.shelter === 'right' ? 0 : 180, 0] }); }, { p: [(o.shelter === 'right' ? -1 : 1) * 2.55, 0, -.8], delay: .2 }); S.lamp = [(o.shelter === 'right' ? -1 : 1) * 2.55 + (o.shelter === 'right' ? .34 : -.34), 1.95, -.8]; d.glow(S.lamp, 1.6, '#ffc86a', .5);
    d.build(k => { P.plant(k, { p: [0, 0, 0], s: 1.2, c: '#5f8fb8' }); P.flower(k, { p: [.1, .3, .1], s: 1.6, c: '#ff8fb3' }); P.flower(k, { p: [-.12, .3, .06], s: 1.5, c: '#ffd23f' }); }, { p: [.4, 0, .35], edge: o.shelter === 'right' ? -1 : 1, min: 2.3, delay: .24 });
    if (wet && o.rain !== false) d.rain(110); return S;
  },

  /* ---------- 객실 안 ---------- */
  train(d, o) {
    const night = o.time === 'night'; d.mood(night ? 'roomNight' : 'room', o.mood); d.sky.horizon(.4); if (!night) d.sky.sun(.76, .84, .06, '#fff0a8'); const Z = -.95, win = { x: 0, y: 1.42, w: 3.7, h: 1.3, z: Z, ...o.win }, S = { win, seat: { y: .52, z: -.38 } }; let sp = 1; S.speed = v => { sp = v; };
    const nc = (c, k = .6) => night ? '#' + new THREE.Color(c).lerp(new THREE.Color('#3040b4'), k).getHexString() : c, tc = night ? ['#2c5a78', '#5f93a8'] : undefined;
    // 창밖 풍경 띠: 뒤로 흐르며 되풀이
    const strip = (z, L, rate, fn) => { const g = d.build(k => [-1, 0, 1].forEach(i => k.at({ p: [i * L, 0, 0] }, () => fn(k, L, i))), { p: [0, 0, z], pop: 'none' }); let x = 0; d.anim((t, dt) => { x = (x + dt * rate * sp) % L; g.position.x = -x; }); return g; };
    const per = (L, y, a, n, ph) => (x) => y + a * sin(x / L * 2 * PI * n + ph) + a * .4 * sin(x / L * 2 * PI * (n * 2 + 1) + ph * 2);
    const layer = (z, L, rate, y, a, n, ph, c, c2, extra) => { const f = per(L, y, a, n, ph), g = d.build(k => { P.card(k, f, { x0: -L * 1.5, x1: L * 1.5, n: 90, c, c2 }); if (extra) [-1, 0, 1].forEach(i => extra(k, x => x + i * L, f)); }, { p: [0, 0, z], pop: 'none' }); let x = 0; d.anim((t, dt) => { x = (x + dt * rate * sp) % L; g.position.x = -x; }); };
    clouds(d, { list: [[-3.2, 2.7, -9, .9, 0], [2.6, 2.9, -9.5, .8, 1]] });
    layer(-8.5, 12, .35, 1.35, .3, 2, 0, nc('#8ccf8a'), nc('#c8ecb0')); layer(-6.6, 12, .8, .95, .22, 2, 2, nc('#6fbc68'), nc('#b7e37e'), (k, X, f) => { [-4.5, -1.2, 3.1].forEach((x, i) => P.tree(k, { p: [X(x), f(X(x)) - .1, .1], s: [.5, .5, .2], lo: 1, lo: 1, seed: i, c: tc })); if (o.house !== false) P.house(k, { p: [X(1.1), f(X(1.1)) - .08, .1], s: .55, lit: night, c: nc('#fff0d6', .45), roof: nc('#e2604a', .45) }); });
    d.add(ground({ back: -7.2, edge: () => Z - .5, nz: 14, height: () => .25, top: (x, z) => blend([nc('#6fbd45', .7), nc('#9bd854', .7), noise(x, z)]), page: nc('#6fbd45', .7) }), { pop: 'none' });
    strip(-4.4, 10, 2.0, (k, L) => { P.fence(k, { x0: -L / 2, x1: L / 2 - .3, p: [0, .25, 0], step: .5, h: .42, c: night ? ['#8f97cf', '#aab2e0'] : undefined }); [-3, .5, 3.4].forEach(x => P.bush(k, { p: [x, .25, .5], s: .7, lo: 1, c: tc })); });
    const passers = []; S.pass = (g, q = {}) => { const L = q.L || 12, o0 = q.x || 0; passers.push(g); const rate = q.rate || 1.4; let x = o0; d.anim((t, dt) => { x -= dt * rate * sp; while (x < -L / 2) x += L; g.slot.position.x = x; }); return g; };
    const C = o.wall || ['#f0c987', '#ffe2ac'], wood = '#b9703f', y0 = win.y - win.h / 2, y1 = win.y + win.h / 2, gap = .95, sw = 2.3, side = win.w / 2 + gap + sw / 2;
    const WS = [[win.x, win.w], [win.x - side, sw], [win.x + side, sw]]; // 가운데 큰 창 + 양옆 창
    const cab = S.cab = d.build(k => { k.box(15, y0, .16, { c: wood, c2: '#cf8a52', p: [0, y0 / 2, 0], b: 0 }); k.box(15, 2.6, .16, { c: C[0], c2: C[1], p: [0, y1 + 1.3, 0], b: 0 });
      [-1, 1].forEach(m => { k.box(gap, win.h, .16, { c: C[0], p: [win.x + m * (win.w / 2 + gap / 2), win.y, 0], b: 0 }); k.box(3, win.h, .16, { c: C[0], p: [win.x + m * (side + sw / 2 + 1.5), win.y, 0], b: 0 });
        k.at({ p: [win.x + m * (win.w / 2 + gap / 2), win.y + .1, .1] }, () => { k.ball([.13, .17, .03], { c: 'gold' }); k.tube([[0, -.04, 0], [0, -.09, .12], [0, .02, .16]], .02, { c: 'gold', seg: 6 }); k.lathe([[.05, 0], [.12, .06], [.13, .16], [.09, .24], [.08, .24]], { c: '#fff0c8', c2: '#ffe09a', m: night ? 'glow' : 'matte', p: [0, .02, .16], seg: 14 }); }); });
      for (let x = -7.5; x < 7.5; x += .5) k.box(.42, y0 * .55, .04, { c: '#c67f48', p: [x + .25, y0 * .5, .09], b: .015, seg: 1 }); k.box(15, .07, .24, { c: '#d9995f', p: [0, y0 - .02, .08], b: .02 });
      WS.forEach(([X, W], n) => k.at({ p: [X, win.y, .06] }, () => { const r = .1; k.slab(s => { const a = W / 2 + r, b = win.h / 2 + r, q = .22; s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.quadraticCurveTo(a, -b, a, -b + q); s.lineTo(a, b - q); s.quadraticCurveTo(a, b, a - q, b); s.lineTo(-a + q, b); s.quadraticCurveTo(-a, b, -a, b - q); s.lineTo(-a, -b + q); s.quadraticCurveTo(-a, -b, -a + q, -b); const h = new THREE.Path(), A = a - r * 1.2, B = b - r * 1.2; h.moveTo(-A + q, -B); h.quadraticCurveTo(-A, -B, -A, -B + q); h.lineTo(-A, B - q); h.quadraticCurveTo(-A, B, -A + q, B); h.lineTo(A - q, B); h.quadraticCurveTo(A, B, A, B - q); h.lineTo(A, -B + q); h.quadraticCurveTo(A, -B, A - q, -B); h.closePath(); s.holes.push(h); }, .12, { c: '#8a4f30', c2: '#a9653c', b: .025, seg: 6 }); if (!n && o.mullion) k.box(.07, win.h, .06, { c: '#a9653c', b: .015 });
        k.cap(.022, W + .5, { c: 'gold', p: [0, win.h / 2 + .06, .16], r: [0, 0, 90], seg: 8 }); k.both(s => { for (let i = 0; i < 3; i++) k.lathe([[.08, -.7], [.075, -.2], [.055, .1], [.07, .7]], { c: '#cf4a3c', c2: '#f58a70', p: [(W / 2 + .14 - i * .1) * s, .0, .14 + (i % 2) * .03], seg: 8 }); k.box(.34, .06, .1, { c: 'gold', p: [(W / 2 + .04) * s, -.15, .18], b: .02 }); }); }));
      k.box(15, .06, .34, { c: 'gold', m: 'metal', p: [0, 2.42, .2], b: .02 }); [-1.4, 1.5, -4, 4.3].forEach((x, i) => k.box(.6, .34, .3, { c: i % 2 ? '#5f9fb8' : '#e0a24a', p: [x, 2.62, .2], b: .06 })); }, { p: [0, 0, Z], pop: 'none' });
    if (night) [-1, 1].forEach(m => d.glow([win.x + m * (win.w / 2 + gap / 2), win.y + .22, Z + .4], 1.3, '#ffc070', .35));
    if (o.seat !== false) d.build(k => { const c = '#3f8f8a', c2 = '#66b8ac'; k.box(3.9, .2, .72, { c, c2, p: [0, .42, 0], b: .08 }); k.box(3.9, .3, .6, { c: wood, p: [0, .17, 0], b: .03 }); for (let i = -4; i <= 4; i++) k.ball(.02, { c: 'gold', p: [i * .42, .42, .36], seg: 6 }); }, { p: [0, 0, -.42], pop: 'none' });
    d.add(ground({ back: Z, nz: 6, top: () => '#7a3f30', soil: ['#8a4f30', '#6d3c28'], drip: 0 }), { pop: 'none' }); floorTiles(d, Z, ['#b8573f', '#f0c79a'], { w: .36 });
    d.anim(t => { cab.position.y = sin(t * 7) * .004 * sp; }); return S;
  },

  /* ---------- 언덕 (밤) ---------- */
  hill(d, o) {
    if (!o.time) d.mood('night'); d.sky.horizon(.3); const night = !o.time || o.time === 'night'; if (night && o.moon !== false) d.sky.moon(...(o.moon || [.14, .8, .1, .5]));
    hills(d, night ? [[-6.6, .62, .3, .5, 1.2, '#4a5cae', '#7f8ed6'], [-5.2, .26, .2, .7, 3, '#3a5a9a', '#6f93c4']] : [[-6.6, .62, .3, .5, 1.2, '#8ccf8a', '#c8ecb0'], [-5.2, .26, .2, .7, 3, '#74c06a', '#b7e37e']], (k, i, f) => { if (!i) [[-4.6, .55], [-3.7, .48], [-5.5, .45], [4.4, .5], [5.2, .55]].forEach(([x, s], j) => P.house(k, { p: [x, f(x) - .06, .1], s, lit: night, c: night ? '#8f8fcf' : '#fff0d6', roof: night ? ['#5a5aa8', '#7a5aa0'][j % 2] : '#e2604a' })); else [-6, -4.9, 3, 4, 6.2].forEach(x => P.pine(k, { p: [x, f(x) - .15, .1], s: [.55, .6, .25], c: night ? ['#2c5a86', '#5f8fb4'] : undefined })); });
    const H = (x, z) => 1.15 * Math.exp(-((x / 3.1) ** 4 * .6 + x * x * .02 + Math.max(0, abs(z + .1) - .5) ** 2 * .28)) - 1.15, S = { top: [0, 0, -.2] };
    d.add(ground({ height: H, thick: .75, top: (x, z) => blend(night ? ['#4f9f74', '#86cf86', noise(x, z) * 1.1, '#3b8078', sm(.55, .9, noise(x * .7 + 3, z))] : ['#7cc64f', '#a6dd62', noise(x, z)]), soil: night ? ['#7a5f86', '#584470'] : undefined, page: night ? '#e2d5ee' : undefined }), { pop: 'none' });
    d.build(k => { const q = rng('hill'); for (let i = 0; i < 70; i++) { const x = (q() * 2 - 1) * 5.4, z = -3 + q() * 4.1; if (abs(x) < 1.7 && z > -.9 && z < .7) continue; const y = H(x, z) - .01; i % 4 ? P.tuft(k, { p: [x, y, z], s: .9 + q() * .7, r: [0, q() * 360, 0], seed: i % 8, n: 4, c: night ? ['#3f8a70', '#9adf9a'] : undefined }) : P.flower(k, { p: [x, y, z], s: 1 + q() * .4, c: q.pick(['white', '#ffd98a', '#c9b8ff']), h: .18 }); } }, { shadow: false, delay: .15 });
    if (o.tree !== false) { const T = d.build(k => P.tree(k, { seed: 4, c: night ? ['#2f7a70', '#7cc99a'] : undefined, trunk: night ? ['#5c4670', '#8a6a8a'] : undefined }), { p: [o.tree === 'left' ? -2.9 : 2.9, H(2.9, -1.3) - .06, -1.3], s: 1.2, delay: .18 }); d.anim(t => { T.rotation.z = sin(t * .8) * .012; }); }
    if (night) d.swarm(k => k.ball(.018, { c: '#fff2a0', m: 'glow', seg: 6 }), 12, (q, i, t) => { q.position.set(-3 + ((i * .618) % 1) * 6 + sin(t * .4 + i * 2) * .5, .2 + ((i * .37) % 1) * .8 + sin(t * .7 + i) * .15, -.8 + ((i * .81) % 1) * 1.6); q.scale.setScalar(Math.max(.05, .6 + .7 * sin(t * 1.7 + i * 2.3))); }, { shadow: false }); return S;
  },

  /* ---------- 하늘 ---------- */
  sky(d, o) {
    if (!o.time) d.mood('night'); const night = !o.time || o.time === 'night'; d.sky.horizon(0); if (night && o.moon !== false) d.sky.moon(...(o.moon || [.13, .76, .11, .5])); let sp = o.speed === undefined ? 1 : o.speed;
    const C = night ? ['#6a74cc', '#d5d8ff'] : ['#cfe4fa', '#ffffff']; const far = night ? ['#4451ac', '#8a94e2'] : ['#bfe0f8', '#f4fbff'];
    [[-3.8, .1, -5, 1.5, 0, .5], [2.7, .7, -5.5, 1.3, 1, .45], [6.4, -.2, -5, 1.6, 2, .5], [-1.0, -.62, -2.4, 1.35, 1, .9], [3.6, -.75, -2.0, 1.5, 0, 1], [-5.2, -.7, -2.2, 1.5, 2, .95], [.9, -1.0, .2, 1.5, 2, 1.5], [-3.4, -1.0, .3, 1.3, 0, 1.5], [4.9, -1.05, .2, 1.5, 1, 1.5]].forEach(([x, y, z, s, n, r], i) => { const g = d.build(k => P.cloud(k, { seed: n + i, c: z < -4 ? far : C }), { p: [0, 0, z], s, shadow: false, pop: 'grow', delay: .05 + i * .03 }), W = 13; let X = x; g.position.set(x, y + .4, 0); d.anim((t, dt) => { X -= dt * .35 * r * sp; if (X < -W / 2) X += W; if (X > W / 2) X -= W; g.position.set(X, y + .4 + sin(t * .7 + i * 1.7) * .04, 0); }); });
    return { speed: v => { sp = v; } };
  },
};
const seaC = (o) => o.time === 'sunset' ? { c: '#ff9f86', c2: '#8a6fc0', far: '#ffc08a', front: '#d9829a', deep: '#6a4f9c', foam: '#fff0d0' } : o.time === 'night' ? { c: '#3f7fc4', c2: '#27408c', far: '#5a68b8', front: '#2f62ac', deep: '#1c2f70', foam: '#cfe0ff' } : {};
let _shaft = null;
function shaftTex() { if (_shaft) return _shaft; const c = document.createElement('canvas'); c.width = 32; c.height = 64; const g = c.getContext('2d'); for (let x = 0; x < 32; x++) { const a = sin((x + .5) / 32 * PI) ** 2, l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, `rgba(255,255,255,${a})`); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(x, 0, 1, 64); } _shaft = new THREE.CanvasTexture(c); _shaft.userData.shared = true; return _shaft; }

/** 이야기 나무: 굵은 줄기 + 옆으로 뻗은 가지(앉을 수 있음) + 풍성한 잎. m = -1 이면 좌우 반대 */
function bigTree(m) {
  const k = new Build(), q = rng('big'), A = '#84523a', B = '#b57f56';
  k.lathe([[0, 0], [.5, 0], [.33, .16], [.25, .5], [.23, 1.2], [.27, 1.9], [.2, 2.6]], { c: A, c2: B, seg: 18 }); k.spin(6, i => k.tube([[.22, .2, 0], [.46, .07, 0], [.68 + (i % 2) * .12, -.01, 0]], .1, { c: A, r2: .03, seg: 7, tseg: 5, caps: false }));
  for (let i = 0; i < 9; i++) { const a = i * 40 * D; k.tube([[cos(a) * .3, .25, sin(a) * .3], [cos(a + .1) * .235, .8, sin(a + .1) * .235], [cos(a - .06) * .225, 1.5, sin(a - .06) * .225]], .02, { c: '#74452f', r2: .012, seg: 5, tseg: 8, caps: false }); }
  k.ring(.085, .03, { c: '#74452f', p: [-.05 * m, .98, .225], seg: 14, tseg: 6 }); k.ball([.075, .085, .02], { c: '#55301f', p: [-.05 * m, .98, .225], seg: 10 });
  k.tube([[0, 1.2, 0], [-.45 * m, 1.36, .12], [-.95 * m, 1.36, .28], [-1.55 * m, 1.32, .36], [-1.95 * m, 1.4, .38]], .115, { c: B, r2: .035, seg: 10, tseg: 20 }); k.tube([[-1.0 * m, 1.36, .28], [-1.2 * m, 1.5, .2], [-1.36 * m, 1.66, .18]], .035, { c: B, r2: .015, seg: 6, tseg: 6 }); k.tube([[0, 1.7, 0], [.4 * m, 2.0, .1], [.8 * m, 2.2, .1]], .1, { c: B, r2: .05, seg: 8, tseg: 8 });
  const G = ['#3a9446', '#a8dc5e'], L = [[0, 2.7, .1, .85], [-.75, 2.62, .15, .62], [-1.32, 2.78, .1, .44], [.75, 2.55, .1, .66], [.3, 2.25, .45, .48], [-.35, 2.3, .4, .42], [0, 3.2, -.1, .7], [1.2, 2.3, 0, .46], [-.5, 3.1, 0, .6]];
  L.forEach(b => k.ball(b[3], { c: G[0], c2: G[1], p: [b[0] * m, b[1], b[2]], seg: 20 })); leaves(k, L, q, 120, G, m);
  [[-1.95, 1.42, .38, 40], [-1.88, 1.42, .4, -30], [-1.38, 1.68, .18, 10], [-1.34, 1.68, .2, -50]].forEach(([x, y, z, r]) => k.leaf(.2, .07, .018, { c: '#4fa84a', c2: '#a8dc5e', p: [x * m, y, z], r: [0, 0, r * m], b: .004, seg: 4 }));
  return k.build({ center: false });
}
