/* =========================================================
   props: 뉴욕 골목 소품 (자리는 props-plan, 모델은 props-models, 재질·굽기는 props-kit)
   반환: group, obstacles[], occluders[]{x,z,w,d,y0,y1}, pedestals[i]{top,setState,group}, giftBox{group,setReady,open}, lights[], update()
   만드는 동안 12ms 마다 화면에 차례를 넘김. ctx.alive() 가 false 를 주면 그만두고 null, ctx.progress(0~1) 로 진행을 알림 (둘 다 없어도 됨)
   ========================================================= */
import { THREE, rng } from '../kit.js';
import { face, ears } from '../critters.js';
import { K, Baker, Halos, Pools, Sight, U, mat, nearMat, setBand, bandShadow, signal, signalReset, slicer, walking } from './props-kit.js';
import { M, lantern, subwayHole } from './props-models.js';
import { car, foodtruck, PAINT, TAXI, CAR } from './props-cars.js';
import { plan, ROAD_Y } from './props-plan.js';
import { makePedestals, makeGift } from './props-hero.js';

const NV = { can: 4, boxes: 3, tree: 3, treeA: 3, pine: 2, pot: 6, bags: 3, milk: 3, bike: 4, cafe: 4, lamp: 2, signal: 3, signpost: 3, hydrant: 3, planter: 3, round: 2, buckets: 2, crates: 2, snowpile: 2, leafpile: 2, fruit: 2 };
const CLOTH = ['#ff7a5c', '#6cc6f2', '#ffd23f', '#fff6e6', '#8fd0a0', '#ff8fb3', '#a98be0', '#3d86e0', '#ffb648'];

/* 원형 모델 보관함: 최근 두 동네 것만 남겨, 다시 하기·같은 동네에서는 새로 만들지 않음 */
const STORE = new Map();
function protoStore(id) { let m = STORE.get(id); if (m) STORE.delete(id); else m = new Map(); STORE.set(id, m); for (const k of STORE.keys()) { if (STORE.size <= 2) break; STORE.delete(k); } return m; }

export async function create(ctx) {
  const { L, T, quality } = ctx, hi = quality !== 'low', P = plan(L, T), q = rng('props-look:' + L.key), group = new THREE.Group(); group.name = 'props';
  const bk = new Baker(14, { snow: T.snow * .92 }), halo = new Halos(), pool = new Pools(), on = T.night > .12, glow = Math.max(0, Math.min(1, T.night * 1.25 - .13)), lights = [], protos = protoStore(T.id), lp = (1 - T.snow * .72) * .55; // 바닥 빛은 눈 위에서 약하게
  const proto = (key, fn) => { let p = protos.get(key); if (!p) { const k = new K(); fn(k); protos.set(key, p = k.fold()); } return p; };
  const slice = slicer(ctx), prog = (v) => ctx.progress && ctx.progress(v), quit = () => { group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); return null; };
  /** 가려졌는지 살필 점: 발자국 네 모서리 + 여유 m */
  const see = (x, z, w, d, ry, m = .7) => { const a = ry * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), X = (w * c + d * s) / 2 + m, Z = (w * s + d * c) / 2 + m; return [x - X, z - Z, x + X, z - Z, x + X, z + Z, x - X, z + Z]; };
  signalReset(); if (!await slice()) return quit();

  /* ---- 너구리가 살 쓰레기통 고르기 ---- */
  let coon = null; { let bd = 1e9; for (const it of P.items) if (it.m === 'can') { let d = 1e9; for (const p of [...L.coins, ...L.spots]) d = Math.min(d, Math.hypot(p.x - it.x, p.z - it.z)); if (d < bd) { bd = d; coon = it; } if (it.v % 4 === 3) it.v = 0; } if (coon) coon.v = 3; }

  /* ---- 소품 ---- */
  let ni = 0; for (const it of P.items) {
    if (!await slice()) return quit(); prog(ni++ / P.items.length * .6);
    const d = M[it.m], v = it.v % (NV[it.m] || 1), t = d.tint || .03, k = 1 + q.range(-t, t), wr = q.range(-t, t) * .6;
    bk.add(proto(it.m + v, kk => d.f(kk, v, T)), mat(it.x, it.y, it.z, it.ry, it.s), { ao: .38, tint: [k + wr, k, k - wr], snow: d.snow, see: see(it.x, it.z, d.w, d.d, it.ry, it.m === 'tree' || it.m === 'treeA' ? 1.8 : it.m === 'lamp' || it.m === 'signal' ? 1.4 : .7) });
    if (it.m !== 'subway' && it.m !== 'rack') { const g = d.h > 3 ? .8 : 1; pool.dark(it.x, it.z, d.w * g + .5, d.d * g + .5, it.ry, d.big && d.h < 3 ? .34 : .4); }
    const a = it.ry * Math.PI / 180, s = Math.sin(a), c = Math.cos(a);
    if (it.m === 'lamp') { const x = it.x + s * 1.25, z = it.z + c * 1.25; if (on) { halo.dot(x, 4.62, z, 1.4 + T.night * .8, '#ffc878', .22 + glow * .34).cone(x, 4.5, .02, z, 4.6, '#ffc67a', .02 + glow * .13); pool.light(x, z, 8.5, '#ffb866', .4 * glow * lp, ROAD_Y + .03); pool.light(it.x - s * .6, it.z - c * .6, 6.5, '#ffb866', .3 * glow * lp); } lights.push({ x, z, r: 4.6, c: '#ffc67a', i: glow }); }
    if (it.m === 'subway' && on) for (const e of [-1, 1]) halo.dot(it.x + s * 1.92 + c * 1.03 * e, 2.54, it.z + c * 1.92 - s * 1.03 * e, 1.7, '#6dffa0', .3 + glow * .5);
    if (it.m === 'barricade') for (const e of [-1, 1]) halo.dot(it.x + c * .6 * e + s * .1, 1.17, it.z - s * .6 * e + c * .1, .8, '#ffa63c', .35 + glow * .4, .95);
    if (it.m === 'pine') { halo.dot(it.x, 4.46, it.z, 1.5, '#ffdb7a', .7, .3); if (on) pool.light(it.x, it.z, 4, '#ffcf8a', .16 * glow * lp); }
    if (it.m === 'dumpling' && on) { halo.dot(it.x + s * .4, 1.5, it.z + c * .4, 2.2, '#ff8a4a', .35); pool.light(it.x + s * .8, it.z + c * .8, 4, '#ff9a5a', .3 * glow * lp); }
    if (it.m === 'fruit' && on) { halo.dot(it.x + s * .7, 1.9, it.z + c * .7, 1.8, '#ffd08a', .25 * glow + .1); pool.light(it.x + s * 1, it.z + c * 1, 5, '#ffc27a', .3 * glow * lp); }
  }

  /* ---- 주차된 차 + 푸드 트럭 ---- */
  for (const c of P.parked) {
    if (!await slice()) return quit();
    const tr = c.kind === 'truck', v = tr ? c.v : c.kind === 'taxi' ? 0 : c.v % 5;
    bk.add(proto('car' + c.kind + v, k => tr ? foodtruck(k, v, T) : car(k, c.kind, c.kind === 'taxi' ? TAXI : PAINT[v], { ...T, night: 0 }, { roof: c.kind === 'hatch' ? (T.snow && v % 2 ? 'tree' : v === 1 ? 'board' : null) : null, logo: v % 2 ? 'star' : 'heart' })), mat(c.x, ROAD_Y, c.z, c.ry), { ao: .3, see: see(c.x, c.z, 2.2, 5, c.ry) });
    pool.dark(c.x, c.z, tr ? 2.7 : 2.4, tr ? 5.4 : CAR[c.kind].len + .7, c.ry, .5, ROAD_Y + .025);
    if (tr && on) { const a = c.ry * Math.PI / 180, x = c.x - Math.cos(a) * 1.5, z = c.z + Math.sin(a) * 1.5; halo.dot(x, 1.9, z, 3, '#ffd08a', .3 * glow + .1); pool.light(x - Math.cos(a) * .6, z + Math.sin(a) * .6, 6.5, '#ffc27a', .4 * glow * lp); lights.push({ x, z, r: 4, c: '#ffc27a', i: glow }); }
  }

  /* ---- 김 나는 굴뚝 ---- */
  for (const s of P.steam) if (s.stack) { bk.add(proto('steamstack', k => M.steamstack.f(k, 0, T)), mat(s.x, s.y, s.z), { ao: .3, see: see(s.x, s.z, .8, .8, 0) }); pool.dark(s.x, s.z, 1.4, 1.4, 0, .4, ROAD_Y + .025); }

  /* ---- 머리 위 줄 ---- */
  for (const l of P.lines) { if (!await slice()) return quit(); line(l); }
  function line(l) {
    const [ax, ay, az] = l.a, [bx, by, bz] = l.b, len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, cx = (ax + bx) / 2, cy = (ay + by) / 2, cz = (az + bz) / 2, k = new K();
    const sag = l.t === 'tape' ? .05 : Math.min(1.1, len * (l.t === 'laundry' ? .035 : .06)), tilt = (by - ay), Y = (u) => tilt * (u - .5) - sag * 4 * u * (1 - u), X = (u) => (u - .5) * len, w = (u) => .06 * 4 * u * (1 - u);
    const ca = Math.cos(yaw * Math.PI / 180), sa = Math.sin(yaw * Math.PI / 180), at = (u, dy = 0) => [cx + X(u) * ca, cy + Y(u) + dy, cz - X(u) * sa];
    if (l.t === 'tape') { const n = 6; for (let i = 0; i < n; i++) { const u = (i + .5) / n; k.sign('stripes', len / n + .01, .13, { p: [X(u), Y(u), .004], r: [0, 0, 0], sw: .02 }); k.sign('stripes', len / n + .01, .13, { p: [X(u), Y(u), -.004], r: [0, 180, 0], sw: .02 }); } k.both(s => { k.cyl(.035, .035, 1, { c: '#ff7a2c', p: [len / 2 * s, -.42, 0], seg: 8 }); k.cyl(.16, .2, .07, { c: '#4b4a55', p: [len / 2 * s, -.885, 0], seg: 12 }); }); }
    else {
      const pts = []; for (let i = 0; i <= 10; i++) pts.push([X(i / 10), Y(i / 10), 0]); const rope = (r, c, o) => k.tube(pts, r, { c, seg: 5, tseg: 16, caps: false, sw: (x) => w(x / len + .5), ...o });
      k.both(s => { k.cyl(.11, .11, .05, { c: '#8a8f98', rm: [.4, .4, 0], p: [(len / 2 - .03) * s, Y(s > 0 ? 1 : 0), 0], r: [0, 0, 90], seg: 10 }); k.ring(.07, .02, { c: '#5a606b', p: [(len / 2 - .1) * s, Y(s > 0 ? 1 : 0), 0], seg: 9, tseg: 5 }); });
      if (l.t === 'laundry') { rope(.016, '#efe3cf'); const n = Math.max(4, Math.floor(len / 1.12)); for (let i = 0; i < n; i++) { const u = (i + .62) / (n + .25); k.at({ p: [X(u), Y(u), 0], r: [0, (i * 37 % 13) - 6, 0] }, () => cloth(k, (i * 5 + l.v) % 7, CLOTH[(i * 4 + l.v) % 9], CLOTH[(i * 4 + l.v + 5) % 9], w(u))); } }
      if (l.t === 'flags') { rope(.018, '#fff1dc'); const n = Math.floor(len / .52); for (let i = 0; i < n; i++) { const u = (i + .5) / n, sw = (x, y) => w(u) + Math.max(0, -y + Y(u)) * .22; k.slab([[-.2, 0], [.2, 0], [0, -.46]], .014, { c: CLOTH[(i + l.v) % 9], b: 0, p: [X(u), Y(u) - .01, 0], sw }); } }
      if (l.t === 'bulbs') { rope(.02, '#4a4552'); const n = Math.floor(len / .8); for (let i = 0; i < n; i++) { const u = (i + .5) / n, y = Y(u); k.cyl(.04, .05, .1, { c: '#4a4552', p: [X(u), y - .06, 0], seg: 7, sw: w(u) }); k.ball([.085, .1, .085], { c: on ? '#ffe2a0' : '#fff0cc', m: on ? 'glow' : 'gloss', p: [X(u), y - .18, 0], seg: 9, sw: w(u) }); if (on) halo.dot(...at(u, -.18), .8, '#ffb85a', .12 + glow * .26, .18); } if (on) for (let i = 0, n = Math.max(1, Math.round(len / 5)); i < n; i++) { const p = at((i + .5) / n); pool.light(p[0], p[2], 7, '#ffb866', .13 * glow * lp); } }
      if (l.t === 'xmas') { rope(.085, '#2f7d4f', { c2: '#5aa868', seg: 7, tseg: 22 }); const n = Math.floor(len / .42), C = ['#ff5a4a', '#ffd23f', '#6fd08a', '#7fc8ff', '#ff9ad0']; for (let i = 0; i < n; i++) { const u = (i + .5) / n, a = i * 2.1; k.ball(.065, { c: C[i % 5], m: 'glow', p: [X(u), Y(u) - .06 + Math.cos(a) * .05, Math.sin(a) * .1], seg: 7, sw: w(u) }); if (i % 2) halo.dot(...at(u, -.06), .6, C[i % 5], .4, .5); } k.at({ p: [0, Y(.5) - .45, 0] }, () => { k.star(.36, .1, { c: '#ffd95a', m: 'glow', sw: w(.5) }); k.bar([0, .3, 0], [0, .45, 0], .01, { c: '#fff1dc', seg: 4, sw: w(.5) }); }); halo.dot(...at(.5, -.45), 2, '#ffcf6a', .6); }
      if (l.t === 'lantern') { rope(.02, '#7a2a24'); const n = Math.max(3, Math.floor(len / 1.5)); for (let i = 0; i < n; i++) { const u = (i + .5) / n, big = i % 2 ? .25 : .32; k.at({ p: [X(u), Y(u) - big * 1.5, 0] }, () => lantern(k, big, i % 3 === 2 ? '#ffae34' : '#e8392f', w(u) + .02)); halo.dot(...at(u, -big * 1.5), 1.8, i % 3 === 2 ? '#ffb04a' : '#ff6a3c', .1 + glow * .2); } if (on) for (let i = 0, n = Math.max(1, Math.round(len / 5)); i < n; i++) { const p = at((i + .5) / n); pool.light(p[0], p[2], 7, '#ff7a4a', .15 * glow * lp); } }
    }
    bk.add(k.fold(), mat(cx, cy, cz, yaw), { snow: l.t === 'xmas' ? .8 : l.t === 'laundry' ? 0 : .5, see: [...see(ax, az, 0, 0, 0, .6), cx, cz, ...see(bx, bz, 0, 0, 0, .6)] });
  }

  prog(.7); const cells = await bk.buildSliced(group, slice), sight = new Sight(L); if (!await slice()) return quit();
  for (const m of cells) { const s = m.geometry.boundingSphere; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; Object.assign(m.userData, { x: s.center.x, z: s.center.z, hx: (b.max.x - b.min.x) / 2, hz: (b.max.z - b.min.z) / 2, bx: (b.max.x + b.min.x) / 2, bz: (b.max.z + b.min.z) / 2 }); bandShadow(m); if (!hi) m.castShadow = false; }

  /* ---- 받침대 + 선물 ---- */
  prog(.95); const pedestals = makePedestals(L, T, group); if (!await slice()) return quit(); const giftBox = makeGift(L, T, group);
  for (const s of L.spots) pool.dark(s.x, s.z, 2.3, 2.3, 0, .42); pool.dark(L.gift.x, L.gift.z, 2.5, 2.5, 0, .45);
  for (const b of [pool.build(), halo.build()]) if (b) group.add(b);

  /* ---- 지하철 구멍: 바닥 깊이를 지우고 그 아래 계단을 그림 ---- */
  if (P.subway) {
    const s = P.subway, h = new THREE.Group(); h.position.set(s.x, 0, s.z); h.rotation.y = s.ry * Math.PI / 180;
    // 각 화소에서 시선이 바닥 구멍(1.82×3.7)을 지나는지 보고, 깊이는 바닥 바로 위 값으로 바꿔 씀
    const k = new K(); subwayHole(k); const inn = k.mesh({ name: 'subway-hole' }); inn.castShadow = inn.receiveShadow = false; h.updateMatrixWorld(true);
    inn.material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthFunc: THREE.LessEqualDepth, uniforms: { uInv: { value: h.matrixWorld.clone().invert() }, uK: { value: 1 - T.night * .5 } },
      vertexShader: 'attribute vec4 color; varying vec3 vC, vW; flat out float vI; void main(){ vI = float(gl_VertexID / 4); vC = color.rgb; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vC, vW; flat in float vI; uniform mat4 projectionMatrix, uInv; uniform float uK;
      void main(){ vec3 d = vW - cameraPosition; float t = (.03 - cameraPosition.y) / d.y; if (t <= 0. || t > 1.02) discard; vec3 h = cameraPosition + d * t, l = (uInv * vec4(h, 1.)).xyz; if (abs(l.x) > .91 || abs(l.z - .05) > 1.86) discard;
        vec4 c = projectionMatrix * viewMatrix * vec4(h, 1.); gl_FragDepth = c.z / c.w * .5 + .5 - 1.2e-4 - vI * 1.5e-6; // 안쪽 면은 멀리 있는 것부터 차례로 덮어 그림
        gl_FragColor = vec4(vC * uK, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); h.add(inn); group.add(h);
  }

  /* ---- 너구리 ---- */
  let rac = null; if (coon) {
    const k = new K(), g = '#8b8f9e', R = [.3, .27, .27]; k.ball([.2, .26, .18], { c: g, p: [0, -.36, 0], seg: 12 }); k.ball(R, { c: g, c2: '#a5a9b8', seg: 18 }); k.both(s => { k.ball([.13, .1, .1], { c: '#4a4a5a', p: [.12 * s, .02, .19], r: [0, 0, -18 * s], seg: 12 }); k.ball([.07, .055, .05], { c: '#4a4a5a', p: [.2 * s, -.27, .27], seg: 8 }); }); k.ball([.12, .09, .1], { c: '#f3ede2', p: [0, -.08, .23], seg: 12 }); k.ball([.05, .1, .05], { c: '#f3ede2', p: [0, .12, .235], r: [-24, 0, 0], seg: 8 }); ears(k, 'round', { R: [.27, .27, .27], c: '#6b6f7e', in: '#f3d9d9' }); face(k, { R: [.31, .27, .295], blush: null, mz: .06, scale: 1.05 });
    rac = k.mesh({ name: 'raccoon' }); let a = Math.PI, b = 1e9; for (const p of [...L.coins, ...L.spots, L.start]) { const d = Math.hypot(p.x - coon.x, p.z - coon.z); if (d < b) { b = d; a = Math.atan2(p.x - coon.x, p.z - coon.z); } } rac.position.set(coon.x, .3, coon.z); rac.rotation.y = a; group.add(rac);
  }

  const heroes = [...pedestals.map((p, i) => [p.group, L.spots[i]]), [giftBox.group, L.gift], ...(rac ? [[rac, coon]] : [])].map(([g, p]) => { const ms = []; g.traverse(o => { if (o.isMesh && o.userData.nb) { ms.push(o); bandShadow(o); } }); return { x: p.x, z: p.z, ms }; }); // 받침대·선물·너구리도 거리에 따라 잔부품을 줄임
  let tick = 0, up = 0, cx0 = 1e9, cz0 = 1e9, coonOn = true;
  return {
    group, obstacles: P.obstacles, occluders: P.occluders, pedestals, giftBox, lights, plan: P,
    update(dt, t, info) {
      U.uT.value = t; const m = info.momo, f = info.focus || m;
      signal(walking(L, info), dt);
      // 구역마다: 건물에 가려지면 끄고, 거리에 맞춰 잔부품을 줄이고, 코앞(4m)만 점점이 투명해지는 재질로
      const cx = info.cam.position.x, cz = info.cam.position.z, jump = Math.abs(cx - cx0) + Math.abs(cz - cz0) > .9;
      if (tick++ % 5 === 0 || jump) { cx0 = cx; cz0 = cz; const blind = sight.wall(Math.floor((cx - L.x0) / L.tile), Math.floor((cz - L.z0) / L.tile)); for (let i = 0; i < cells.length; i++) { const s = cells[i], u = s.userData, dc = Math.hypot(Math.max(0, Math.abs(cx - u.bx) - u.hx), Math.max(0, Math.abs(cz - u.bz) - u.hz)), df = Math.hypot(Math.max(0, Math.abs(f.x - u.bx) - u.hx), Math.max(0, Math.abs(f.z - u.bz) - u.hz)), d = Math.min(dc, df); s.visible = d < 6 || blind || sight.any(cx, cz, u.see); if (s.visible) { setBand(s, hi ? d : d * 1.5); s.material = nearMat(dc); } }
        const show = (x, z, r) => { const d = Math.hypot(x - f.x, z - f.z); return d < 6 || d < 70 && (blind || sight.clear(cx, cz, x - r, z - r) || sight.clear(cx, cz, x + r, z - r) || sight.clear(cx, cz, x + r, z + r) || sight.clear(cx, cz, x - r, z + r)); };
        for (let i = 0; i < pedestals.length; i++) pedestals[i].group.visible = show(L.spots[i].x, L.spots[i].z, 1.4); giftBox.group.visible = show(L.gift.x, L.gift.z, 1.8);
        for (let i = 0; i < heroes.length; i++) { const h = heroes[i], d = Math.min(Math.hypot(h.x - cx, h.z - cz), Math.hypot(h.x - f.x, h.z - f.z)); for (let j = 0; j < h.ms.length; j++) setBand(h.ms[j], d); }
        if (rac) coonOn = show(coon.x, coon.z, 1); }
      if (rac) { const d = Math.hypot(m.x - coon.x, m.z - coon.z); rac.visible = d < 32 && coonOn; if (rac.visible) { const w = d < 1.9 ? 0 : d < 8 ? 1 : Math.sin(t * .7) > -.2 ? .75 : 0; up += (w - up) * Math.min(1, dt * (w < up ? 9 : 4)); rac.position.y = .48 + up * .52 + Math.sin(t * 2.2) * .012; rac.rotation.z = Math.sin(t * 1.3) * .08 * up; const a = Math.atan2(m.x - coon.x, m.z - coon.z); if (d < 9) { let e = a - rac.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); rac.rotation.y += e * Math.min(1, dt * 4); } } }
      for (let i = 0; i < pedestals.length; i++) pedestals[i].update(dt, t, m); giftBox.update(dt, t);
    },
    dispose() { group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && !o.material.userData.shared) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); }); group.removeFromParent(); signalReset(); }, // 공용 재질·글자판은 다음 스테이지에서 다시 씀
  };
}

/** 빨래 한 장. 원점 = 줄에 걸린 곳 */
function cloth(k, t, c, c2, base) {
  const sw = (y0) => (x, y) => base + Math.max(0, y0 - y) * .17, y0 = k.mtx.elements[13], S = (sh, o = {}) => k.slab(sh, .02, { c, b: 0, sw: sw(y0), ...o }), pin = (x) => k.bx(.03, .1, .04, { c: '#e0a35e', p: [x, .01, 0], sw: base, b: 0 });
  if (t === 0 || t === 4) { S([[-.2, -.02], [.2, -.02], [.44, -.16], [.36, -.36], [.24, -.28], [.25, -.82], [-.25, -.82], [-.24, -.28], [-.36, -.36], [-.44, -.16]]); if (t) for (let i = 0; i < 3; i++) S([[-.24, -.4 - i * .14], [.24, -.4 - i * .14], [.24, -.46 - i * .14], [-.24, -.46 - i * .14]], { c: c2, s: [1.02, 1, 1.5] }); else k.star(.12, .035, { c: c2, b: 0, p: [0, -.42, 0], sw: sw(y0) }); pin(-.16); pin(.16); }
  else if (t === 1) { S([[-.24, 0], [.24, 0], [.3, -.95], [.07, -.95], [0, -.35], [-.07, -.95], [-.3, -.95]]); S([[-.245, 0], [.245, 0], [.25, -.09], [-.25, -.09]], { c: c2, s: [1, 1, 1.5] }); pin(-.18); pin(.18); }
  else if (t === 2) { k.cloth((u, v) => [(u - .5) * .82, -v * .95, Math.sin(u * 7) * .035 * v], 5, 4, { c, sw: sw(y0) }); [.62, .78].forEach(y => k.cloth((u, v) => [(u - .5) * .825, -y - v * .07, Math.sin(u * 7) * .035 * y + .012], 5, 1, { c: c2, sw: sw(y0) })); pin(-.34); pin(.34); }
  else if (t === 3) { [-.17, .17].forEach((x, i) => { S([[-.08 + x, 0], [.08 + x, 0], [.08 + x, -.3], [.22 + x, -.36], [.2 + x, -.48], [-.02 + x, -.48], [-.08 + x, -.4]], { c: i ? c2 : c }); S([[-.082 + x, 0], [.082 + x, 0], [.082 + x, -.07], [-.082 + x, -.07]], { c: '#fff6e6', s: [1, 1, 1.5] }); pin(x); }); }
  else if (t === 5) { S([[-.17, 0], [.17, 0], [.14, -.34], [.4, -.92], [-.4, -.92], [-.14, -.34]]); S([[-.145, -.32], [.145, -.32], [.17, -.4], [-.17, -.4]], { c: c2, s: [1, 1, 1.6] }); for (let i = 0; i < 4; i++) k.ball([.04, .04, .018], { c: '#fff6e6', p: [-.18 + i * .12, -.6 - (i % 2) * .16, 0], seg: 6, sw: sw(y0) }); pin(-.12); pin(.12); }
  else { k.cloth((u, v) => [(u - .5) * .95, -v * .72, Math.sin(u * 9 + 1) * .04 * v], 6, 3, { c: '#fff6e6', sw: sw(y0) }); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) k.ball([.05, .05, .045], { c, p: [-.33 + j * .22, -.14 - i * .21, 0], seg: 6, sw: sw(y0) }); pin(-.4); pin(.4); }
}
