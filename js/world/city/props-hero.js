/* =========================================================
   props-hero: 단어 받침대 4종 + 커다란 선물 상자
   ========================================================= */
import { THREE, rng } from '../kit.js';
import { K, umat } from './props-kit.js';

/* ---------- 공용 빛 텍스처 ---------- */
let TX = null;
function tex() {
  if (TX) return TX; const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.shared = true; return t; };
  return (TX = {
    disc: mk(256, 256, g => { const r = g.createRadialGradient(128, 128, 40, 128, 128, 128); r.addColorStop(0, '#1a1a1a'); r.addColorStop(.3, '#2a2a2a'); r.addColorStop(.5, '#b0b0b0'); r.addColorStop(.64, '#505050'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }),
    beam: mk(8, 128, g => { const r = g.createLinearGradient(0, 128, 0, 0); r.addColorStop(0, '#1c1c1c'); r.addColorStop(.18, '#8a8a8a'); r.addColorStop(.4, '#5c5c5c'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 8, 128); }),
    ray: mk(64, 256, g => { for (let x = 0; x < 64; x++) { const k = Math.pow(1 - Math.abs(x - 31.5) / 32, 1.6), r = g.createLinearGradient(0, 256, 0, 0); r.addColorStop(0, `rgba(255,255,255,${k})`); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(x, 0, 1, 256); } }),
    glow: mk(128, 128, g => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.3, '#777'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }),
  });
}
const add = (map, o = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false, forceSinglePass: true, ...o }); // 한 번에 그리기: 양면 투명을 두 번 그리면 매 프레임 재질 열쇠를 새로 만듦

/* ---------- 받침대 ---------- */
const TOP = .35;
const PED = [
  (k) => { // 뒤집은 나무 궤짝 무대
    k.cyl(.78, .78, .07, { c: '#d9a468', p: [0, .315, 0], seg: 28 }); for (let i = 0; i < 14; i++) { const a = i / 14 * 360; k.at({ r: [0, a, 0] }, () => k.bx(.315, .26, .06, { c: ['#b9794a', '#c98d58', '#a86a3f', '#d09a63'][i % 4], p: [0, .15, .7] })); }
    [.07, .235].forEach(y => k.cyl(.755, .755, .035, { c: '#e9b949', rm: [.35, .5, 0], p: [0, y, 0], seg: 28, open: true })); for (let i = -4; i <= 4; i++) { const x = i * .168, w = Math.sqrt(.74 * .74 - x * x) * 2; k.bx(.155, .012, w, { c: ['#dba86c', '#e6b77c', '#cf9a5c'][(i + 9) % 3], p: [x, .35, 0], b: .004 }); }
  },
  (k) => { // 전선 감는 나무 얼레
    k.both(s => k.cyl(.8, .8, .075, { c: s > 0 ? '#d09a63' : '#b9794a', p: [0, .1915 + .121 * s, 0], seg: 30 })); k.cyl(.6, .6, .17, { c: '#e8574a', p: [0, .19, 0], seg: 26, open: true }); for (let i = 0; i < 4; i++) k.ring(.6, .024, { c: ['#e8453c', '#ff6a56'][i % 2], p: [0, .125 + i * .043, 0], r: [90, 0, 0], seg: 28, tseg: 6 });
    k.cyl(.2, .2, .012, { c: '#8f5c37', p: [0, .352, 0], seg: 18 }); k.spin(8, () => k.cyl(.035, .035, .015, { c: '#e9b949', rm: [.35, .5, 0], p: [0, .353, .66], seg: 8 })); k.ring(.79, .02, { c: '#e9b949', rm: [.35, .5, 0], p: [0, .35, 0], r: [90, 0, 0], seg: 32, tseg: 6 });
  },
  (k) => { // 돌 받침 + 놋쇠 테
    k.lathe([[0, 0], [.8, 0], [.8, .07], [.7, .1], [.68, .2], [.72, .24], [.79, .27], [.79, .35], [0, .35]], { c: '#9a8a74', c2: '#b8a88e', sharp: true, seg: 32 }); k.ring(.79, .026, { c: '#efbe4a', rm: [.3, .55, 0], p: [0, .318, 0], r: [90, 0, 0], seg: 34, tseg: 7 }); k.cyl(.62, .62, .008, { c: '#b9503c', p: [0, .354, 0], seg: 28 }); k.star(.42, .012, { c: '#efbe4a', rm: [.35, .4, 0], b: 0, p: [0, .36, 0], r: [-90, 0, 0] }); k.spin(10, () => k.ball([.04, .04, .02], { c: '#efbe4a', rm: [.3, .55, 0], p: [0, .155, .69], seg: 8 }));
  },
  (k) => { // 파란 극장 무대
    k.cyl(.79, .8, .27, { c: '#3a63a8', c2: '#4f82cc', m: 'gloss', p: [0, .145, 0], seg: 30 }); k.cyl(.8, .8, .07, { c: '#d8c39c', p: [0, .315, 0], seg: 30 }); k.cyl(.7, .7, .01, { c: '#d9603f', p: [0, .354, 0], seg: 28 }); k.spin(16, () => k.ball(.04, { c: '#ffe08a', m: 'glow', p: [0, .15, .8], seg: 8 }));
  },
];
const COL = { todo: new THREE.Color('#ffc45a'), near: new THREE.Color('#fff0a8'), got: new THREE.Color('#7dffb0') };
export function makePedestals(L, T, parent) {
  const X = tex(), q = rng('ped:' + L.key), k0 = q.int(4), ringG = new THREE.TorusGeometry(.93, .045, 8, 44).rotateX(Math.PI / 2), discG = new THREE.PlaneGeometry(3.7, 3.7).rotateX(-Math.PI / 2), beamG = new THREE.CylinderGeometry(1.05, .9, 2.6, 28, 1, true).translate(0, 1.3, 0), day = 1 - T.night, dayK = 1 - T.night * .45;
  return L.spots.map((s, i) => {
    const g = new THREE.Group(); g.name = 'pedestal' + i; g.position.set(s.x, 0, s.z); g.rotation.y = Math.atan2(s.nx, s.nz); const k = new K(); PED[(k0 + i) % 4](k); g.add(k.mesh({ name: 'pedestal' }));
    const ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: '#ffc45a', toneMapped: false })), disc = new THREE.Mesh(discG, add(X.disc)), beam = new THREE.Mesh(beamG, add(X.beam)); ring.position.y = .05; disc.position.y = .045; disc.renderOrder = 3; beam.renderOrder = 1; beam.material.side = THREE.BackSide; g.add(ring, disc, beam); parent.add(g); // 빛기둥은 뒤쪽 면만: 모형 앞에 빛을 덧칠하지 않음
    let st = 'todo', a = 0, b = 0; const c = COL.todo.clone();
    return {
      top: TOP, group: g,
      setState(v) { if (COL[v]) st = v; },
      update(dt, t, m) {
        if (!g.visible) return; const kk = Math.min(1, dt * 5); c.lerp(COL[st], kk); a += ((st === 'near' ? 1 : st === 'got' ? .5 : .62) - a) * kk; b += ((st === 'near' ? .3 : st === 'got' ? .2 : .6) - b) * kk; // 가까이 오면 고리는 밝게, 빛기둥은 약하게(모형 색이 잘 보이게)
        const p = .5 + .5 * Math.sin(t * (st === 'near' ? 5.5 : 2.4) + i); ring.material.color.copy(c).multiplyScalar(.78 + .22 * p); ring.scale.setScalar(1 + (st === 'got' ? 0 : .025 * p)); disc.material.color.copy(c).multiplyScalar(a * (.24 + .2 * p) * dayK * (1 - day * .4)); disc.scale.setScalar(1 + .06 * p); beam.material.color.copy(c).multiplyScalar(b * (.16 + .08 * p) * (1 - day * .5)); beam.scale.y = .85 + a * .35;
      },
    };
  });
}

/* ---------- 선물 상자 ---------- */
export function makeGift(L, T, parent) {
  const X = tex(), g = new THREE.Group(), box = new THREE.Group(), lidG = new THREE.Group(), lock = new THREE.Group(); g.name = 'gift'; g.position.set(L.gift.x, 0, L.gift.z); parent.add(g); g.add(box); box.add(lidG, lock);
  const PINK = '#f2456f', PINK2 = '#ff7394', GOLD = '#ffc02e', GOLD2 = '#ffdf73', DOT = '#ffe3ea', W = 1.46, H = 1.02, LW = 1.62;
  { const k = new K(); k.box(W, H, W, { c: PINK, c2: PINK2, m: 'gloss', p: [0, H / 2, 0], b: .07, seg: 2 }); k.bx(W - .2, .02, W - .2, { c: '#8f2246', p: [0, H + .005, 0], b: 0 }); // 몸통 + 물방울
    for (let f = 0; f < 4; f++) k.at({ r: [0, f * 90, 0] }, () => { k.bx(.3, H + .01, .03, { c: GOLD, c2: GOLD2, m: 'gloss', p: [0, H / 2, W / 2 + .006], b: .01 }); [[-.5, .24], [-.31, .53], [-.52, .8], [.5, .24], [.31, .53], [.52, .8]].forEach(([x, y]) => k.cyl(.072, .072, .014, { c: DOT, m: 'gloss', p: [x, y, W / 2 + .004], r: [90, 0, 0], seg: 14 })); });
    box.add(k.mesh({ name: 'gift-box' })); }
  { const k = new K(); k.box(LW, .3, LW, { c: '#ff5c80', c2: '#ff8aa6', m: 'gloss', p: [0, .15, 0], b: .07, seg: 2 }); for (let f = 0; f < 4; f++) k.at({ r: [0, f * 90, 0] }, () => { k.bx(.32, .3, .03, { c: GOLD, c2: GOLD2, m: 'gloss', p: [0, .15, LW / 2 + .006], b: .01 }); [-.62, -.36, .36, .62].forEach(x => k.cyl(.05, .05, .012, { c: DOT, m: 'gloss', p: [x, .15, LW / 2 + .004], r: [90, 0, 0], seg: 12 })); });
    k.bx(.32, .03, LW, { c: GOLD2, m: 'gloss', p: [0, .305, 0], b: .01 }); k.bx(LW, .03, .32, { c: GOLD2, m: 'gloss', p: [0, .306, 0], b: .01 });
    // 리본 고리 6개 + 꼬리
    for (let i = 0; i < 6; i++) k.at({ p: [0, .33, 0], r: [0, i * 60 + 15, 0] }, () => { const up = i % 2 ? 1.18 : .82; k.cloth((u, v) => { const a = u * Math.PI * 2, r = .27; return [(v - .5) * (.15 + .17 * Math.sin(u * Math.PI)), Math.sin(a) * r * .5 * up + Math.sin(u * Math.PI) * .24 * up, .02 + Math.sin(u * Math.PI) * .5]; }, 12, 2, { c: GOLD, c2: GOLD2, m: 'gloss' }); });
    k.ball([.15, .12, .15], { c: GOLD2, m: 'gloss', p: [0, .43, 0], seg: 14 }); k.both(s => k.cloth((u, v) => [(.1 + u * .62) * s + (v - .5) * .12, .33 + Math.sin(u * 3.1) * .13 - Math.max(0, u - .75) * .25, .32 + (v - .5) * .16 + u * .28], 8, 2, { c: GOLD, c2: GOLD2, m: 'gloss' }));
    const m = k.mesh({ name: 'gift-lid' }); lidG.add(m); lidG.position.y = H - .02; }
  { const k = new K(), R = W / 2 + .075; // 사슬 + 자물쇠
    for (const y of [.56]) for (let f = 0; f < 4; f++) k.at({ r: [0, f * 90, 0] }, () => { const n = 9; for (let i = 0; i < n; i++) k.ring(.085, .026, { c: '#dfe6ee', rm: [.28, .55, 0], p: [(i - (n - 1) / 2) * .178, y - Math.sin((i + .5) / n * 3.1416) * .035, R], r: [i % 2 ? 62 : 0, 0, 0], s: [1.25, 1, 1], seg: 10, tseg: 5 }); });
    k.at({ p: [0, .42, R + .1] }, () => { k.ring(.13, .035, { c: '#e7edf3', rm: [.25, .6, 0], arc: 180, p: [0, .13, 0], seg: 14, tseg: 8 }); k.both(s => k.cyl(.035, .035, .08, { c: '#e7edf3', rm: [.25, .6, 0], p: [.13 * s, .1, 0], seg: 8 })); k.box(.42, .34, .16, { c: '#3f7fd6', c2: '#6fa8f2', m: 'gloss', p: [0, -.08, 0], b: .06 }); k.heart(.17, .03, { c: '#fff1c4', p: [0, -.07, .09] }); k.ball([.024, .03, .012], { c: 'ink', p: [0, -.065, .112], seg: 8 }); });
    lock.add(k.mesh({ name: 'gift-lock' })); }
  /* 빛 */
  const beams = new THREE.Group(), rm = add(X.ray, { opacity: 0, blending: THREE.NormalBlending, side: THREE.DoubleSide }); { const P = [], V = [], I = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, w = i % 2 ? .2 : .32, l = i % 2 ? 2.5 : 3.3, c = Math.cos(a), s = Math.sin(a), o = P.length / 3; P.push(c * .3 + s * w * .25, s * .3 - c * w * .25, 0, c * .3 - s * w * .25, s * .3 + c * w * .25, 0, c * l - s * w, s * l + c * w, 0, c * l + s * w, s * l - c * w, 0); V.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(o, o + 1, o + 2, o, o + 2, o + 3); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); G.setIndex(I); const r = new THREE.Mesh(G, rm); r.renderOrder = 5; beams.add(r); } beams.position.y = 1; g.add(beams);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4).rotateX(-Math.PI / 2), add(X.disc, { color: '#000' })); halo.position.y = .05; halo.renderOrder = 3; g.add(halo);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: X.glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, color: '#000' })); flash.position.y = 1.2; flash.renderOrder = 9; flash.visible = false; g.add(flash);
  /* 색종이 */
  const N = 90, cg = new K().star(.11, .03, { c: '#ffffff', b: 0 }).fold(), cgG = new THREE.BufferGeometry(); cgG.setAttribute('position', new THREE.BufferAttribute(cg.pos, 3)); cgG.setIndex(Array.from(cg.idx)); cgG.computeVertexNormals();
  const conf = new THREE.InstancedMesh(cgG, new THREE.MeshBasicMaterial({ toneMapped: false }), N), q = rng('conf'), V = new Float32Array(N * 8), cc = new THREE.Color(); for (let i = 0; i < N; i++) { const a = q() * 6.283, sp = q.range(.8, 3.6); V.set([Math.cos(a) * sp, q.range(5, 9.5), Math.sin(a) * sp, q.range(2, 8), q.range(-6, 6), q() * 6, q.range(.7, 1.7), q()], i * 8); conf.setColorAt(i, cc.set(['#ff5c80', '#ffd23f', '#6cc6f2', '#8fe0a0', '#c3a3f0', '#ff9a3c'][i % 6])); } conf.visible = false; conf.frustumCulled = false; g.add(conf);
  const o3 = new THREE.Object3D(); let ready = false, rk = 0, op = -1, done = null, lockY = 0, sc = 1;
  const cam = new THREE.Vector3();
  flash.onBeforeRender = (r, s, c) => { cam.setFromMatrixPosition(c.matrixWorld); }; beams.children[0].onBeforeRender = (r, s, c) => { cam.setFromMatrixPosition(c.matrixWorld); };
  return {
    group: g,
    setReady(v) { ready = !!v; if (op < 0) lock.visible = true; },
    /** 뚜껑이 날아가고 빛이 터짐. 1.3초쯤 뒤 resolve */
    open() { if (op >= 0) return Promise.resolve(); ready = true; op = 0; lock.visible = false; conf.visible = flash.visible = true; return new Promise(r => { done = r; setTimeout(() => { if (done) { done(); done = null; } }, 3200); }); },
    reset() { op = -1; rk = 0; ready = false; lock.visible = true; lock.position.y = 0; lock.scale.setScalar(1); lidG.position.set(0, H - .02, 0); lidG.rotation.set(0, 0, 0); lidG.visible = true; conf.visible = flash.visible = false; },
    update(dt, t) {
      rk += ((ready ? 1 : 0) - rk) * Math.min(1, dt * 3.2); beams.rotation.set(0, Math.atan2(cam.x - g.position.x, cam.z - g.position.z), t * .22);
      if (op < 0) {
        const b = ready ? Math.abs(Math.sin(t * 3.6)) : 0, sq = ready ? 1 - .07 * (1 - Math.min(1, b * 3)) : 1 + .008 * Math.sin(t * 1.8); box.position.y = b * .26 * rk; box.scale.set(1 + (1 - sq) * .7, sq, 1 + (1 - sq) * .7); box.rotation.y = ready ? Math.sin(t * 1.8) * .12 * rk : 0; lidG.rotation.z = ready ? Math.sin(t * 7.2) * .02 : 0;
        if (lock.visible) { lock.scale.setScalar(1 + rk * .35); lock.position.y = -rk * 1.2; if (ready && rk > .8) lock.visible = false; if (!ready) lock.rotation.z = Math.sin(t * 1.4) * .006; }
      } else {
        op += dt; const p = op; lidG.position.y = H + Math.max(-.02, p * 9.5 - 9 * p * p * .8); lidG.position.x = p * 1.5; lidG.position.z = -p * 1.1; lidG.rotation.set(-p * 3.2, p * 2, -p * 4); if (p > 1.15) lidG.visible = false; const s = p < .12 ? 1 - p * 2.4 : 1 + .22 * Math.exp(-(p - .12) * 5) * Math.cos((p - .12) * 18); box.scale.set(2 - s, s, 2 - s); box.position.y = 0;
        flash.scale.setScalar(2 + 3 * (1 - Math.exp(-p * 4))); flash.material.color.setRGB(1, .66, .22).multiplyScalar(.5 * Math.min(1, p * 9) * Math.max(0, 1 - p / 1.1)); if (p > 1.1) flash.visible = false; // 바닥에 잘리지 않고, 상자 무늬가 보일 만큼만
        if (p < 3.2) { for (let i = 0; i < N; i++) { const j = i * 8, dr = 1 / (1 + p * .55), y = 1.1 + V[j + 1] * p * dr - 3.4 * p * p * dr; o3.position.set(V[j] * p * dr + Math.sin(p * 3 + V[j + 5]) * .12, Math.max(.04, y), V[j + 2] * p * dr); o3.rotation.set(V[j + 3] * p, V[j + 4] * p, V[j + 5]); o3.scale.setScalar(V[j + 6] * Math.min(1, p * 8) * Math.max(0, Math.min(1, (3.2 - p) * 1.6))); o3.updateMatrix(); conf.setMatrixAt(i, o3.matrix); } conf.instanceMatrix.needsUpdate = true; } else conf.visible = false;
        if (p > 1.3 && done) { done(); done = null; }
      }
      const e = op >= 0 ? Math.max(.4, 1.05 - op * .35) : rk * (.62 + .18 * Math.sin(t * 3)); rm.opacity = Math.min(1, e * 1.4) * (T.night > .5 ? .7 : 1); rm.color.setRGB(1, .78, .22); beams.visible = e > .01; halo.material.color.setRGB(1, .55, .16).multiplyScalar(.12 + e * .24);
    },
  };
}
