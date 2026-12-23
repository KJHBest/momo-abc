/* =========================================================
   life: 움직이는 것들 (달리는 차, 비둘기, 이웃, 맨홀 김, 반딧불)
   반환: group, npcs[]{x,z,name,ko,group,hidden}, obstacles[], occluders[], cars[], onHonk(차가 모모를 기다릴 때), crossClear(), update()
   이웃은 카메라와 모모 사이에 끼면 쏙 작아져 숨음(hidden). info.walk 이면 차가 모든 횡단보도 앞에 섬
   모두 미리 만들어 두고 재사용. 매 프레임 새 객체를 만들지 않습니다.
   ========================================================= */
import { THREE, rng } from '../kit.js';
import { K, Sight, U, umat, nearMat, setBand, bandShadow, bandShared, slicer, walking } from './props-kit.js';
import { car, carWheel, CAR, PAINT, TAXI } from './props-cars.js';
import { plan, ROAD_Y } from './props-plan.js';
import { makeNpc } from './props-npc.js';

/** 창가 고양이가 건물의 문·창문·간판과 겹치지 않게, 후보 벽마다 이미 있는 장식 꼭짓점을 세어 가장 빈 곳을 고름 */
function pickWall(s, all, scene) {
  if (!scene) return; const A = s.alts.filter(a => all.every(n => n === s || Math.hypot(n.x - a.x, n.z - a.z) > 5.5)); if (!A.length) return;
  const n = new Float32Array(A.length); scene.traverse(o => { if (!o.isMesh || !/^bld-(vin|glass|pane|decal|glow)$/.test(o.name)) return; const p = o.geometry.attributes.position, st = o.name === 'bld-vin' ? 2 : 1;
    for (let i = 0; i < p.count; i += st) { const y = p.getY(i); if (y < 1 || y > 3.7) continue; const x = p.getX(i), z = p.getZ(i); for (let j = 0; j < A.length; j++) { const a = A[j], dx = x - a.x, dz = z - a.z; if (Math.abs(dx * a.nz - dz * a.nx) < 1.35 && Math.abs(dx * a.nx + dz * a.nz) < .75) n[j] += st; } } });
  let b = 0; for (let j = 1; j < A.length; j++) if (n[j] < n[b]) b = j; Object.assign(s, A[b]); s.crowd = n[b];
}

export async function create(ctx) {
  const { L, T, quality } = ctx, hi = quality !== 'low', P = plan(L, T), q = rng('life:' + L.key), group = new THREE.Group(), sight = new Sight(L), slice = slicer(ctx); group.name = 'life';
  const wipe = () => { if (beams) beams.material.map.dispose(); group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && !o.material.userData.shared) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); }); group.removeFromParent(); }; let beams = null;

  /* ---------- 이웃 ---------- */
  for (const s of P.npc) if (s.alts) pickWall(s, P.npc, ctx.scene);
  const npcs = []; for (const s of P.npc) {
    if (!await slice()) { wipe(); return null; }
    const n = makeNpc(s, T), ms = []; group.add(n.g); n.g.traverse(o => { if (o.isMesh && o.userData.nb) { ms.push(o); bandShadow(o); } });
    npcs.push({ x: s.x, z: s.z, name: n.name, ko: n.ko, group: n.g, n, s, ms, k: 1, hidden: false, seen: true, free: 0, R: s.t === 'vendor' ? 1.3 : s.t === 'window' || s.t === 'rat' ? 0 : n.moves ? 1.2 : .95 }); // R: 카메라~모모 선에서 이만큼 안이면 숨음 (0 = 가릴 일이 없음)
  }

  /* ---------- 달리는 차 ---------- */
  const lanes = []; // {pts:[x,z,길이...], len, stops:[정지선], hw}
  const mk = (pts) => { const p = [], S = [0]; let l = 0; for (let i = 0; i < pts.length; i++) { p.push(pts[i][0], pts[i][1]); if (i) { l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); S.push(l); } } const o = { p, S, n: pts.length, len: l, stops: [], cars: [] };
    for (let ci = 0; ci < L.crosswalks.length; ci++) { const c = L.crosswalks[ci]; for (let i = 1; i < o.n; i++) { const ax = p[i * 2 - 2], az = p[i * 2 - 1], bx = p[i * 2], bz = p[i * 2 + 1], d = S[i] - S[i - 1]; let hit = -1; for (let s = 0; s <= d; s += .5) { const x = ax + (bx - ax) * s / d, z = az + (bz - az) * s / d; if (Math.abs(x - c.x) < c.w / 2 && Math.abs(z - c.z) < c.d / 2) { hit = s; break; } } if (hit >= 0) { o.stops.push({ ci, s: S[i - 1] + hit - 1.9, e: S[i - 1] + hit + (Math.abs(bx - ax) > Math.abs(bz - az) ? c.w : c.d) }); break; } } } lanes.push(o); return o; };
  const zr = L.roads.find(r => r.axis === 'z'), xrs = L.roads.filter(r => r.axis === 'x'), EXT = 46;
  const laneX = (r, dir) => { const i = L.roads.indexOf(r); return r.w > 9 ? 2 : P.pside[i] === dir ? .9 : 2; }; // 주차된 쪽 차선은 가운데로 붙음
  for (const r of xrs) { const zE = r.c + laneX(r, 1), zW = r.c - laneX(r, -1); mk([[r.a - EXT, zE], [r.b + EXT, zE]]); if (!(zr && Math.abs(zr.b - (r.c - r.w / 2)) < 6)) mk([[r.b + EXT, zW], [r.a - EXT, zW]]); else { // T 자 교차로: 우회전으로 드나듦
      const up = zr.c + 1.9, dn = zr.c - 1.9, top = zr.a - EXT, arc = (cx, cz, r0, a0, a1) => { const o = []; for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; o.push([cx + Math.cos(a) * r0, cz + Math.sin(a) * r0]); } return o; }; const R = 4.2; // 서쪽으로 가던 차가 북쪽으로 / 남쪽으로 오던 차가 서쪽으로
      mk([[r.b + EXT, zW], ...arc(up + R, zW - R, R, Math.PI / 2, Math.PI), [up, top]]); mk([[dn, top], ...arc(dn - R, zW - R, R, 0, Math.PI / 2), [r.a - EXT, zW]]); } }
  if (zr && !xrs.some(r => Math.abs(zr.b - (r.c - r.w / 2)) < 6)) { const e = zr.b > L.z0 + L.rows * 4 - 5 ? EXT : 0; mk([[zr.c + 2, zr.b + e], [zr.c + 2, zr.a - EXT]]); mk([[zr.c - 2, zr.a - EXT], [zr.c - 2, zr.b + e]]); }

  const kinds = q.shuffle(['taxi', 'taxi', 'hatch', 'taxi', 'van', 'hatch', 'taxi', 'hatch']), cars = [], shared = {}, nCar = Math.min(hi ? 7 : 4, lanes.length * 2 + 1), mIn = umat('inst'); let pi = q.int(5); if (!await slice()) { wipe(); return null; }
  for (let i = 0; i < nCar; i++) {
    const kd = kinds[i], v = kd === 'taxi' ? 0 : pi++ % 5, key = kd + v; if (!shared[key]) { const k = new K(); car(k, kd, kd === 'taxi' ? TAXI : PAINT[v], T, { wheels: false, logo: v % 2 ? 'star' : 'heart', roof: kd === 'hatch' ? (T.snow ? 'tree' : v % 2 ? 'board' : null) : null }); shared[key] = k.mesh({ name: 'car-' + kd, ao: .25, snow: T.snow * .5 }); }
    const m = new THREE.Mesh(shared[key].geometry, umat('solid')); m.userData.nb = shared[key].userData.nb; bandShared(m); setBand(m, 20); m.castShadow = hi; m.receiveShadow = true; m.name = 'car-' + kd; group.add(m); const ln = lanes[i % lanes.length], D = CAR[kd]; const c = { m, D, ln, s: 0, v: 5, max: q.range(5.2, 7), spin: 0, pitch: 0, wait: 0, x: 0, z: 0, yaw: 0, ph: q() * 6, horn: 0 }; ln.cars.push(c); cars.push(c);
  }
  for (const l of lanes) l.cars.forEach((c, i) => { c.s = (i + .3 + q() * .4) / l.cars.length * l.len; });
  const wk = new K(); carWheel(wk, .36); const wheels = new THREE.InstancedMesh(wk.mesh().geometry, mIn, Math.max(1, cars.length * 4)); wheels.frustumCulled = false; wheels.castShadow = false; wheels.receiveShadow = true; wheels.name = 'car-wheels'; if (cars.length) group.add(wheels);
  // 전조등 빛 (밤)
  if (T.night > .5 && cars.length) { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), im = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const t = y / 127, w = .22 + t * .7, d = Math.min(Math.abs(x / 31.5 - .62), Math.abs(x / 31.5 - 1.38)), a = Math.max(0, 1 - d / w) ** 2 * (1 - t) ** 1.4 * Math.min(1, t * 9); const v = a * 255; im.data.set([v, v * .92, v * .7, 255], (y * 64 + x) * 4); } g.putImageData(im, 0, 0); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; beams = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4, 7).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, 5.2), new THREE.MeshBasicMaterial({ map: tx, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, color: '#b89a70', fog: false }), cars.length); beams.frustumCulled = false; beams.renderOrder = 3; beams.name = 'car-beams'; group.add(beams); }

  /* ---------- 비둘기 ---------- */
  const flocks = P.flock.slice(0, 6), NB = flocks.length > 1 ? (hi ? 20 : 10) : 0, birds = []; let bodyI = null, wingI = null;
  if (NB) {
    const k = new K(); k.ball([.095, .09, .15], { c: '#8f9bb0', c2: '#b3bccd', p: [0, .15, 0], r: [-14, 0, 0], seg: 9 }); k.ball([.065, .075, .065], { c: '#4f9a94', c2: '#8a7fc0', p: [0, .235, .1], seg: 8 }); k.ball([.066, .064, .066], { c: '#8794ab', p: [0, .315, .125], seg: 9 }); k.cone(.02, .06, { c: '#ffb648', p: [0, .305, .2], r: [90, 0, 0], seg: 6 }); k.both(s => { k.ball(.017, { c: 'black', m: 'gloss', p: [.05 * s, .33, .158], seg: 5 }); k.bar([.035 * s, .08, 0], [.035 * s, .01, .01], .009, { c: '#ff8a6a', seg: 4 }); k.bx(.045, .012, .06, { c: '#ff8a6a', p: [.035 * s, .008, .025], b: 0 }); }); k.bx(.09, .02, .15, { c: '#6b7890', p: [0, .15, -.19], r: [12, 0, 0], b: .008 });
    const w = new K(); w.ball([.11, .018, .1], { c: '#7f8ca4', c2: '#a9b4c8', p: [.1, 0, -.01], seg: 9 }); w.ball([.06, .012, .07], { c: '#59657d', p: [.19, 0, -.04], seg: 7 }); w.bx(.1, .012, .02, { c: '#4a556b', p: [.1, .016, -.06], b: 0 });
    bodyI = new THREE.InstancedMesh(k.mesh().geometry, mIn, NB); wingI = new THREE.InstancedMesh(w.mesh().geometry, mIn, NB * 2); bodyI.castShadow = hi; for (const m of [bodyI, wingI]) { m.frustumCulled = false; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); } bodyI.name = 'pigeons'; wingI.name = 'pigeon-wings';
    const ng = Math.min(flocks.length - 1, Math.ceil(NB / 5)); for (let i = 0; i < NB; i++) { const f = i % ng, a = Math.floor(i / ng) * 1.257 + f + q() * .5, r = q.range(.55, 1.15); birds.push({ f, x: flocks[f].x + Math.cos(a) * r, z: flocks[f].z + Math.sin(a) * r, y: 0, yaw: q() * 6.28, st: 0, t: q() * 3, d: 0, fx: 0, fz: 0, tx: 0, tz: 0, ph: q() * 6.28, s: q.range(1.0, 1.25), wx: 0, wz: 0, ox: Math.cos(a) * r, oz: Math.sin(a) * r }); }
  }

  /* ---------- 김 / 반딧불 (셰이더가 알아서 움직임) ---------- */
  const fx = []; const quads = (n, set) => { const A = new Float32Array(n * 12), B = new Float32Array(n * 16), I = new Uint16Array(n * 6), v = [0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) { set(i, v); for (let j = 0; j < 4; j++) { A.set([v[0], v[1], v[2]], (i * 4 + j) * 3); B.set([j === 1 || j === 2 ? 1 : -1, j > 1 ? 1 : -1, v[3], v[4]], (i * 4 + j) * 4); } const o = i * 4; I.set([o, o + 1, o + 2, o, o + 2, o + 3], i * 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('aK', new THREE.BufferAttribute(B, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g; };
  if (P.steam.length) { const PF = hi ? 11 : 7, g = quads(P.steam.length * PF, (i, v) => { const s = P.steam[Math.floor(i / PF)]; v[0] = s.x; v[1] = s.stack ? 2.15 : s.y + .02; v[2] = s.z; v[3] = (i % PF) / PF + q() * .05; v[4] = s.stack ? 1.15 : .8; }), c = new THREE.Color(T.sky.low).lerp(new THREE.Color('#ffffff'), .55);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uT: U.uT, uC: { value: c } }, vertexShader: 'attribute vec4 aK; varying vec2 vU; varying float vA, vS; uniform float uT; void main(){ float a = fract(uT * .16 + aK.z); vU = aK.xy; vS = aK.z * 40.; vA = smoothstep(0., .14, a) * pow(1. - a, 1.3); vec3 p = position + vec3(sin(a * 5. + aK.z * 20.) * .28 * a + a * a * .9, a * 3. * aK.w, cos(a * 4. + aK.z * 31.) * .25 * a); vec4 m = modelViewMatrix * vec4(p, 1.); float r = aK.z * 9. + a * 1.4; vec2 q = mat2(cos(r), sin(r), -sin(r), cos(r)) * aK.xy; m.xy += q * (.22 + a * 1.05) * aK.w; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 vU; varying float vA, vS; uniform vec3 uC; void main(){ vec2 u = vU; float d = length(u + .13 * vec2(sin(u.y * 6. + vS), cos(u.x * 6. + vS * 1.7))); float a = smoothstep(.92, .1, d) * vA * .34; gl_FragColor = vec4(uC, a);\n#include <colorspace_fragment>\n}' }); const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 7; me.name = 'steam'; group.add(me); fx.push(me); }
  if (T.night > .5) { const pts = [...L.coins, ...L.spots, L.gift, L.start], n = hi ? 70 : 36, g = quads(n, (i, v) => { const p = pts[i % pts.length]; v[0] = p.x + q.range(-3.4, 3.4); v[1] = q.range(.5, 3.4); v[2] = p.z + q.range(-3.4, 3.4); v[3] = q() * 6.28; v[4] = q.range(.045, .085); });
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uC: { value: new THREE.Color(T.snow ? '#cfe6ff' : '#ffc94a').multiplyScalar(.8) } }, vertexShader: 'attribute vec4 aK; varying vec2 vU; varying float vA; uniform float uT; void main(){ float s = aK.z; vU = aK.xy; vA = pow(.5 + .5 * sin(uT * 1.7 + s * 5.), 2.); vec3 p = position + vec3(sin(uT * .5 + s) * .8, sin(uT * .8 + s * 2.) * .35, cos(uT * .43 + s * 1.3) * .8); vec4 m = modelViewMatrix * vec4(p, 1.); m.xy += aK.xy * aK.w * 1.6; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 vU; varying float vA; uniform vec3 uC; void main(){ float d = length(vU); float a = max(0., 1. - d); a = a * a * .7 + smoothstep(.32, .1, d); gl_FragColor = vec4(uC * a * vA, 1.);\n#include <colorspace_fragment>\n}' }); const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 8; me.name = 'fireflies'; group.add(me); fx.push(me); }

  /* ---------- 매 프레임 ---------- */
  const O = new THREE.Object3D(), O2 = new THREE.Object3D(), M4 = new THREE.Matrix4(), Mb = new THREE.Matrix4(), WX = [1, -1, 1, -1], RAD = Math.PI / 180;
  const pose = (c) => { const l = c.ln; let i = 1; while (i < l.n - 1 && l.S[i] < c.s) i++; const a = l.S[i - 1], k = (c.s - a) / (l.S[i] - a), x0 = l.p[i * 2 - 2], z0 = l.p[i * 2 - 1], dx = l.p[i * 2] - x0, dz = l.p[i * 2 + 1] - z0; c.x = x0 + dx * k; c.z = z0 + dz * k; return Math.atan2(dx, dz); };
  for (const c of cars) c.yaw = pose(c);
  /** (x,z) 가 카메라 → 모모 선(뒤로 ext m 더)의 r m 안에 있는지. 카메라 바로 앞도 포함 */
  const onLine = (x, z, cx, cz, m, r, ext) => { let dx = m.x - cx, dz = m.z - cz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const a = (x - cx) * dx + (z - cz) * dz; return a > -.6 && a < l - .35 + ext && Math.abs((x - cx) * dz - (z - cz) * dx) < r; };
  let tick = 0;
  const api = {
    group, npcs, obstacles: P.npcObstacles, occluders: P.npcOccluders, cars, onHonk: null, plan: P,
    /** 지금 횡단보도(모모에게서 14m 안) 위를 지나는 차가 없는지. 건너기 직전에 확인하면 좋음 */
    crossClear(m) { for (let i = 0; i < cars.length; i++) { const c = cars[i], a = c.s - c.D.len / 2, b = c.s + c.D.len / 2; if (Math.hypot(c.x - m.x, c.z - m.z) > 14) continue; for (let j = 0; j < c.ln.stops.length; j++) { const st = c.ln.stops[j]; if (b > st.s + 1 && a < st.e) return false; } } return true; },
    update(dt, t, info) {
      dt = Math.min(dt, .1); U.uT.value = t; const m = info.momo, f = info.focus || m, cam = info.cam.position, cx = cam.x, cz = cam.z, ce = info.cam.matrixWorld.elements, busy = !!info.busy, scan = tick++ % 6; const blind = sight.wall(Math.floor((cx - L.x0) / L.tile), Math.floor((cz - L.z0) / L.tile));
      /* 이웃 */
      for (let i = 0; i < npcs.length; i++) { const n = npcs[i]; const df = Math.hypot(n.x - f.x, n.z - f.z);
        // 카메라와 모모 사이에 끼면 숨기: 움직이는 이웃은 연출 중에는 근처에서 아예 비켜 있음
        if (n.R) { const bad = onLine(n.x, n.z, cx, cz, m, busy ? n.R + .3 : n.R, busy ? 2.6 : 0) || n.n.moves && busy && df < 11; if (bad) { n.free = 0; n.hidden = true; } else if (n.hidden && (n.free += dt) > .5) n.hidden = false; if (n.hidden && n.k < .02 && n.n.jump && n.free === 0) { n.n.jump(n.s, m); n.n.tick(0, t, n.s, m, n); } n.k += ((n.hidden ? 0 : 1) - n.k) * Math.min(1, dt * (n.hidden ? 16 : 7)); n.group.scale.setScalar(Math.max(.001, n.k)); }
        if (i % 6 === scan || tick < 3) { const w = n.n.moves ? 1.6 : 1.3; n.seen = df < 5 || blind || sight.clear(cx, cz, n.x - w, n.z - w) || sight.clear(cx, cz, n.x + w, n.z - w) || sight.clear(cx, cz, n.x + w, n.z + w) || sight.clear(cx, cz, n.x - w, n.z + w); const dc = Math.hypot(n.x - cx, n.z - cz) - 1.5, mt = nearMat(dc); for (let j = 0; j < n.ms.length; j++) { setBand(n.ms[j], Math.min(dc, df)); n.ms[j].material = mt; } }
        n.group.visible = df < 60 && n.seen && n.k > .02; if (n.n.tick && df < 45) n.n.tick(dt, t, n.s, m, n); if (df > 45 || !n.group.visible) continue; const dx = m.x - n.x, dz = m.z - n.z, ry = n.group.rotation.y, c = Math.cos(ry), s = Math.sin(ry), lx = dx * c - dz * s, lz = dx * s + dz * c; n.n.anim(dt, t, Math.hypot(dx, dz), Math.atan2(lx, lz), lx); }
      /* 차 */
      const walk = U.uSig.value > .5 || walking(L, info); let nw = 0, nb = 0;
      for (let i = 0; i < cars.length; i++) {
        const c = cars[i], l = c.ln, front = c.s + c.D.len / 2, tail = c.s - c.D.len / 2; let gap = 1e9, forMomo = false, lead = 1e9, busyE = -1;
        for (let j = 0; j < l.cars.length; j++) { const o = l.cars[j]; if (o === c) continue; let d = o.s - c.s; if (d < 0) d += l.len; gap = Math.min(gap, d - (o.D.len + c.D.len) / 2 - 1.6); if (o.v < 1.2) lead = Math.min(lead, c.s + d - o.D.len / 2); }
        for (let j = 0; j < l.stops.length; j++) { const st = l.stops[j]; if (front > st.s + 1 && tail < st.e) busyE = Math.max(busyE, st.e); } // 지금 밟고 있는 횡단보도의 끝: 다음 정지선이 너무 가까우면 거기 서지 않고 지나감
        for (let j = 0; j < l.stops.length; j++) { const st = l.stops[j], cw = L.crosswalks[st.ci], on = Math.abs(m.x - cw.x) < cw.w / 2 + .6 && Math.abs(m.z - cw.z) < cw.d / 2 + .6; if ((on || walk && st.s - c.D.len > busyE || lead < st.e + c.D.len + 1.7) && front < st.s + .8) { const d = st.s - front; if (d < gap) { gap = d; forMomo = on && d < 3 && m.speed < .2; } } } // 앞차가 밀려 있으면 횡단보도 위에 걸치지 않게 앞에서 기다림
        { const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), dx = m.x - c.x, dz = m.z - c.z, fw = dx * sy + dz * cy - c.D.len / 2, sd = Math.abs(dx * cy - dz * sy); if (fw > -.5 && fw < 7 && sd < 1.7) { const d = fw - 1.6; if (d < gap) { gap = d; forMomo = true; } } }
        const goal = gap < .15 ? 0 : Math.min(c.max, gap * 1.15), a = goal < c.v ? 7 : 2.4, v0 = c.v; c.v += Math.max(-a * dt * (gap < 1 ? 3 : 1), Math.min(a * dt, goal - c.v)); if (c.v < .02) c.v = 0; c.s += c.v * dt; if (c.s >= l.len) c.s -= l.len;
        if (forMomo && c.v < .1) { c.wait += dt; if (c.wait > 6 && c.horn <= 0 && api.onHonk) { api.onHonk(c); c.horn = 9; } } else c.wait = 0; if (c.horn > 0) c.horn -= dt;
        let e = pose(c) - c.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); c.yaw += e * Math.min(1, dt * 7); c.pitch += (Math.max(-.05, Math.min(.06, (v0 - c.v) / Math.max(dt, .001) * .012)) - c.pitch) * Math.min(1, dt * 6); c.spin += c.v * dt / c.D.r;
        const df = Math.hypot(c.x - f.x, c.z - f.z), ed = Math.min(c.s, l.len - c.s), sc = Math.min(1, ed / 3 + .02), dc = Math.hypot(c.x - cx, c.z - cz) - c.D.len / 2;
        if (i % 6 === scan || c.seen === undefined) { const a = c.D.len / 2 + 1.2, sx = Math.sin(c.yaw) * a, sz = Math.cos(c.yaw) * a; c.seen = df < 7 || blind || sight.clear(cx, cz, c.x + sx, c.z + sz) || sight.clear(cx, cz, c.x - sx, c.z - sz) || sight.clear(cx, cz, c.x, c.z); } setBand(c.m, Math.min(dc, df)); c.m.material = nearMat(dc);
        const vis = df < 95 && c.seen, back = (c.x - cx) * ce[8] + (c.z - cz) * ce[10] > 5; c.m.visible = vis;
        if (vis) { const idle = Math.sin(t * 22 + c.ph) * .004 * (c.v < .3 ? 1 : .3); c.m.position.set(c.x, ROAD_Y + Math.abs(Math.sin(t * 5 + c.ph)) * .018 * Math.min(1, c.v / 4) + idle, c.z); c.m.rotation.set(c.pitch, c.yaw, Math.sin(t * 2.3 + c.ph) * .008, 'YXZ'); c.m.scale.setScalar(sc); }
        O.position.set(c.x, ROAD_Y, c.z); O.rotation.set(0, c.yaw, 0); O.scale.setScalar(sc); O.updateMatrix(); if (!vis || back) continue; if (beams) { Mb.copy(O.matrix); Mb.elements[13] += .06; beams.setMatrixAt(nb++, Mb); }
        for (let w = 0; w < 4; w++) { const s = WX[w], k = c.D.r / .36; O2.position.set(c.D.x * s, c.D.r, c.D.z[w >> 1]); O2.rotation.set(s > 0 ? c.spin : -c.spin, s > 0 ? 0 : Math.PI, 0, 'YXZ'); O2.scale.setScalar(k); O2.updateMatrix(); wheels.setMatrixAt(nw++, M4.multiplyMatrices(O.matrix, O2.matrix)); }
      }
      if (cars.length) { wheels.count = nw; wheels.visible = nw > 0; wheels.instanceMatrix.needsUpdate = true; } if (beams) { beams.count = nb; beams.visible = nb > 0; beams.instanceMatrix.needsUpdate = true; }
      /* 비둘기 (보이는 것만 앞에서부터 채워 그림) */
      let ni = 0; for (let i = 0; i < birds.length; i++) {
        const b = birds[i]; let flap = 0, px = 0;
        if (b.st === 0) { const d = Math.hypot(m.x - b.x, m.z - b.z); if (d < 2.1 + Math.min(1.6, m.speed * .35) + (b.ph % 1) * .5) scare(b.f, m); b.t -= dt; const ph = (t * .9 + b.ph) % 4; if (ph < 2) px = Math.max(0, Math.sin(ph * 9.4)) * .75; else { if (b.t < 0) { b.t = 1.5 + (b.ph * 7 + t) % 2.4; const a = (b.ph * 13 + t * 3) % 6.283; b.wx = flocks[b.f].x + Math.cos(a) * 1; b.wz = flocks[b.f].z + Math.sin(a) * 1; } const dx = b.wx - b.x, dz = b.wz - b.z, D = Math.hypot(dx, dz); if (b.wx && D > .15 && D < 4) { b.x += dx / D * dt * .42; b.z += dz / D * dt * .42; let e = Math.atan2(dx, dz) - b.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); b.yaw += e * Math.min(1, dt * 6); px = -.08 + Math.sin(t * 13 + b.ph) * .07; } } b.y = 0; }
        else { b.d += dt; if (b.d > 0) { const k = Math.min(1, b.d / b.t), e = k * k * (3 - 2 * k), ox = b.x, oz = b.z; b.x = b.fx + (b.tx - b.fx) * e; b.z = b.fz + (b.tz - b.fz) * e; b.y = Math.sin(Math.PI * Math.pow(k, .8)) * (4.2 + b.ph * .35); if (Math.hypot(b.x - ox, b.z - oz) > .001) { let y = Math.atan2(b.x - ox, b.z - oz) - b.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); b.yaw += y * Math.min(1, dt * 9); } flap = Math.sin(t * 26 + b.ph) * .85 + .1; px = -.35 + k * .35; if (k >= 1) { b.st = 0; b.y = 0; b.wx = 0; b.t = 1; } } }
        if (i % 6 === scan || b.seen === undefined) b.seen = Math.hypot(b.x - f.x, b.z - f.z) < 40 && (blind || sight.clear(cx, cz, b.x, b.z)); if (!b.seen || (b.x - cx) * ce[8] + (b.z - cz) * ce[10] > 3) continue;
        O.position.set(b.x, b.y, b.z); O.rotation.set(px, b.yaw, 0, 'YXZ'); O.scale.setScalar(b.s); O.updateMatrix(); bodyI.setMatrixAt(ni, O.matrix);
        for (let w = 0; w < 2; w++) { const s = w ? -1 : 1; if (b.st) { O2.position.set(.07 * s, .19, 0); O2.rotation.set(0, w ? Math.PI : 0, flap, 'YXZ'); O2.scale.setScalar(1.25); } else { O2.position.set(.088 * s, .185, .07); O2.rotation.set(-1.25 * s, 1.5, 0, 'YXZ'); O2.scale.set(1.05, 1, .9); } O2.updateMatrix(); wingI.setMatrixAt(ni * 2 + w, M4.multiplyMatrices(O.matrix, O2.matrix)); } ni++;
      }
      if (birds.length) { bodyI.count = ni; wingI.count = ni * 2; bodyI.visible = wingI.visible = ni > 0; bodyI.instanceMatrix.needsUpdate = true; wingI.instanceMatrix.needsUpdate = true; }
    },
    dispose() { wipe(); }, // 공용 재질·글자 아틀라스는 다음 스테이지에서 다시 씀
  };
  /** 한 무리가 함께 날아올라 비어 있는 다른 자리로 */
  function scare(fi, m) { let best = -1, bd = -1; for (let j = 0; j < flocks.length; j++) { if (j === fi) continue; let used = 0; for (let i = 0; i < birds.length; i++) if (birds[i].f === j) used = 1; const d = Math.hypot(flocks[j].x - m.x, flocks[j].z - m.z), w = (used ? 0 : 100) - Math.abs(d - 13); if (d > 6 && w > bd - 200 * (best < 0)) { bd = w; best = j; } } if (best < 0) return; let n = 0; for (let i = 0; i < birds.length; i++) { const b = birds[i]; if (b.f !== fi || b.st) continue; b.f = best; b.st = 1; b.d = -(n++ % 5) * .07; b.fx = b.x; b.fz = b.z; b.tx = flocks[best].x + b.ox; b.tz = flocks[best].z + b.oz; b.t = 1.5 + Math.hypot(b.tx - b.fx, b.tz - b.fz) * .075; } }
  return api;
}
