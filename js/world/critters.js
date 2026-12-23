/* =========================================================
   critters: 동물·아이 공용 부품 (모든 캐릭터가 같은 얼굴체를 쓰도록)
   모두 앞(+Z)을 봅니다. 크기는 대략 키 1~1.4, build({size}) 로 맞추세요.
   ========================================================= */

import { THREE } from './kit.js';

/** 머리 표면 위 점: az(좌우 도), el(상하 도) */
function on(R, az, el, out = 1) {
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return [R[0] * Math.sin(a) * Math.cos(e) * out, R[1] * Math.sin(e) * out, R[2] * Math.cos(a) * Math.cos(e) * out];
}

/** 두 거리 함수를 폭 q 로 부드럽게 합치기 */
export const smin = (a, b, q) => { const h = Math.max(q - Math.abs(a - b), 0) / q; return Math.min(a, b) - h * h * q / 4; };
/** 부드럽게 이어진 덩어리: f(x,y,z) = 거리 함수(안쪽 음수)의 겉면을 가운데 C 에서 방사형으로 찾음. o.paint(x,y,z) → 색 */
export function blob(k, f, o = {}) {
  const nu = o.nu || 32, nv = o.nv || 22, C = o.C || [0, 0, 0], R = o.R || 1, pos = [], nor = [], idx = [], e = .002;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const a = i / nu * Math.PI * 2, b = j / nv * Math.PI, d = [Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)], F = t => f(C[0] + d[0] * t, C[1] + d[1] * t, C[2] + d[2] * t);
    let hiT = R, loT = 0; for (let t = R; t > 0; t -= R / 24) if (F(t) < 0) { loT = t; hiT = t + R / 24; break; } for (let n = 0; n < 12; n++) { const m = (loT + hiT) / 2; if (F(m) < 0) loT = m; else hiT = m; }
    const p = C.map((c, n) => c + d[n] * loT); pos.push(...p); const g = [0, 1, 2].map(n => { const q = p.slice(), r = p.slice(); q[n] += e; r[n] -= e; return f(...q) - f(...r); }), l = Math.hypot(...g) || 1; nor.push(...g.map(v => v / l));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = j * (nu + 1) + i, q = p + nu + 1; if (j) idx.push(p, q, p + 1); if (j < nv - 1) idx.push(p + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); k.geo(g, o);
  if (o.paint) { const a = k.parts[k.parts.length - 1].g.attributes.color, c = new THREE.Color(); idx.forEach((v, i) => { c.set(o.paint(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2])); a.setXYZ(i, c.r, c.g, c.b); }); }
  return k;
}

/** 입이 주둥이에 파묻히지 않게: 지금까지 만든 면(k.parts)을 재서 앞으로 얼마나 내밀지 (0~.05). 부르는 쪽마다 주둥이 모양이 달라서 필요 */
function proud(k, w, lo, up, zf) {
  const inv = new THREE.Matrix4().copy(k.mtx).invert(), v = new THREE.Vector3(), T = [], y0 = lo(0), y1 = up(1); let need = 0;
  for (const { g } of k.parts) {
    const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count;
    for (let i = 0; i < n; i += 3) {
      const t = []; for (let j = 0; j < 3; j++) { v.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(inv); t.push(v.x, v.y, v.z); }
      if (Math.max(t[2], t[5], t[8]) < -.1 || Math.min(t[0], t[3], t[6]) > w / 2 || Math.max(t[0], t[3], t[6]) < -w / 2 || Math.min(t[1], t[4], t[7]) > y1 || Math.max(t[1], t[4], t[7]) < y0) continue;
      T.push(t);
    }
  }
  for (let i = -4; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    const u = i / 4 * .92, x = u * w / 2, y = up(u) + (lo(u) - up(u)) * j / 4, z = zf(x, y);
    for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of T) {
      const D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(D) < 1e-9) continue;
      const a = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / D, b = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / D; if (a < 0 || b < 0 || a + b > 1) continue;
      const e = a * az + b * bz + (1 - a - b) * cz - z; if (e < .05 && e > need) need = e;
    }
  }
  return need;
}

/** 활짝 웃는 입: 윗변이 평평하고 입꼬리가 올라간 D 모양. 원점 = 윗변 가운데, w 너비, d 깊이.
 *  얼굴 곡면을 따라 휘며(muz: 주둥이 위) 윗니와 혀가 보임 */
export function laugh(k, w, d, o = {}) {
  const q = o.q || 1, up = u => w * .13 * u * u, lo = u => up(u) - d * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.5)), .58);
  const zf = (x, y) => { const X = x / q, Y = Math.max(0, -y / q); return q * (o.muz ? -2.6 * X * X - .1 * Y - 5.4 * Y * Y : -1.4 * X * X - .24 * Y - 1.5 * Y * Y); };
  const part = (c, U, a, b, lift, skirt) => {
    const nu = 12, nv = 2, W = nv + 1, pos = [], idx = [], g = new THREE.BufferGeometry();
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = (i / nu * 2 - 1) * U, x = u * w / 2, y = a(u) + (b(u) - a(u)) * j / nv; pos.push(x, y, zf(x, y) + lift); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = i * W + j; idx.push(p, p + 1, p + W, p + 1, p + W + 1, p + W); }
    if (skirt) for (let i = 0; i < nu; i++) [[i * W + nv, (i + 1) * W + nv], [(i + 1) * W, i * W]].forEach(([p, r]) => { const n = pos.length / 3; [p, r].forEach(e => pos.push(pos[e * 3], pos[e * 3 + 1], pos[e * 3 + 2])); [p, r].forEach(e => pos.push(pos[e * 3], pos[e * 3 + 1], pos[e * 3 + 2] - .03 * q)); idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); });
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.geo(g, { c });
  };
  k.at({ p: o.p }, () => {
    const z0 = proud(k, w, lo, up, zf); k.at({ p: [0, 0, z0] }, () => {
    part('#8a2436', 1, up, lo, .004 * q, true);
    part('#ff8492', .74, u => -d * (.6 - .16 * Math.cos(u * 2)), u => lo(u) + d * .05, .0065 * q);
    part('#ffffff', .8, u => up(u) - d * .03, u => up(u) - d * .24, .0065 * q); });
  });
}

/** 얼굴. 원점 = 머리 중심.
 *  R [rx,ry,rz] 머리 반지름, eyes 'dot'|'big'|'happy'|'sleep'|'wink'|'sad', eyeC 홍채색, gap 눈 간격(도), el 눈 높이(도),
 *  mouth 'smile'|'open'(활짝 웃음)|'oh'(동그란 놀란 입)|'sad'|'none', nose 색|null, blush 색|null, scale 눈 크기 배율, mz 주둥이 돌출(입·코를 앞으로) */
export function face(k, o = {}) {
  const R = o.R || [.36, .34, .34], gap = o.gap || 24, el = o.el === undefined ? 4 : o.el, q = (o.scale || 1) * R[1] / .34, mz = o.mz || 0;
  const eyes = o.eyes || 'dot';
  k.both(s => {
    const p = on(R, gap * s, el, .97);
    const closed = eyes === 'happy' || eyes === 'sleep' || (eyes === 'wink' && s < 0);
    k.at({ p, r: [-el, gap * s, 0] }, () => {
      if (closed) k.ring(.055 * q, .014 * q, { c: 'ink', arc: 180, r: [0, 0, eyes === 'sleep' ? 180 : 0], p: [0, eyes === 'sleep' ? .02 : -.02, .012], seg: 12, tseg: 6 });
      else if (eyes === 'big') {
        k.ball([.075 * q, .092 * q, .035 * q], { c: 'white', m: 'gloss' });
        k.ball([.06 * q, .076 * q, .03 * q], { c: o.eyeC || 'green', m: 'gloss', p: [0, -.002, .012] });
        k.ball([.036 * q, .052 * q, .022 * q], { c: 'black', m: 'gloss', p: [0, -.002, .026] });
        k.ball(.017 * q, { c: '#ffffff', m: 'glow', p: [.018 * q, .03 * q, .042], seg: 8 });
      } else {
        k.ball([.045 * q, .06 * q, .028 * q], { c: 'black', m: 'gloss' });
        k.ball(.015 * q, { c: '#ffffff', m: 'glow', p: [.014 * q, .022 * q, .026], seg: 8 });
      }
      if (eyes === 'sad') k.cap(.012 * q, .09 * q, { c: 'ink', r: [0, 0, 90 - 22 * s], p: [0, .1 * q, .015] });
    });
    if (o.blush !== null) k.ball([.05 * q, .03 * q, .016], { c: o.blush || 'blush', p: on(R, (gap + 17) * s, el - 17, .975), r: [12, (gap + 17) * s, 0], seg: 12 });
  });
  const f = on(R, 0, el - 14, 1);
  if (o.nose !== null) k.ball([.036 * q, .026 * q, .024 * q], { c: o.nose || 'ink', m: 'gloss', p: [0, f[1] + .012, f[2] + mz + .006], seg: 12 });
  const my = f[1] - .055 * q, mzp = f[2] + mz - .004;
  if (o.mouth === 'open') laugh(k, .112 * q, .064 * q, { p: [0, my + .012 * q, mzp + .003], muz: !!mz, q });
  else if (o.mouth === 'oh') { k.ball([.046 * q, .042 * q, .011], { c: '#8e2f3a', p: [0, my - .014, mzp + .002] }); k.ball([.028 * q, .018 * q, .009], { c: '#ff8f98', p: [0, my - .034 * q, mzp + .007], seg: 10 }); }
  else if (o.mouth === 'sad') k.ring(.04 * q, .011 * q, { c: 'ink', arc: 180, p: [0, my - .03, mzp], seg: 10, tseg: 6 });
  else if (o.mouth !== 'none') k.both(s => k.ring(.026 * q, .01 * q, { c: 'ink', arc: 180, r: [0, 0, 180], p: [.026 * q * s, my + .012, mzp], seg: 10, tseg: 6 }));
}

/** 귀. kind 'point'|'round'|'flop'|'long'|'tiny' (머리 중심 기준, R 머리 반지름) */
export function ears(k, kind, o = {}) {
  const R = o.R || [.36, .34, .34], c = o.c, i = o.in || 'pink';
  if (!kind || kind === 'none') return;
  k.both(s => {
    if (kind === 'point') k.at({ p: [R[0] * .6 * s, R[1] * .78, 0], r: [-4, 0, -20 * s] }, () => { k.cone(.13, .26, { c, p: [0, .08, 0], s: [1, 1, .55], seg: 18 }); k.cone(.08, .18, { c: i, p: [0, .065, .034], s: [1, 1, .5], seg: 14 }); });
    if (kind === 'round') k.at({ p: [R[0] * .72 * s, R[1] * .72, 0] }, () => { k.ball([.12, .12, .06], { c }); k.ball([.075, .075, .035], { c: i, p: [0, 0, .035] }); });
    if (kind === 'tiny') k.ball([.07, .06, .04], { c, p: [R[0] * .92 * s, R[1] * .45, 0], r: [0, 0, -30 * s] });
    if (kind === 'flop') k.ball([.08, .2, .1], { c, p: [R[0] * .98 * s, R[1] * .1, -.02], r: [0, 0, 14 * s] });
    if (kind === 'long') k.at({ p: [R[0] * .42 * s, R[1] * .85, -.02], r: [-6, 0, -10 * s] }, () => { k.ball([.075, .27, .05], { c, p: [0, .2, 0] }); k.ball([.045, .2, .03], { c: i, p: [0, .2, .028] }); });
  });
}

/**
 * 네발 동물 (장난감 비율: 큰 머리, 짧은 다리)
 *  c 몸 색, belly 배/주둥이 색, pose 'stand'|'sit'|'lie'|'run', ear, earC, earIn, eyes, mouth, nose, blush
 *  tail 'long'|'puff'|'curl'|'short'|'none', tailC, legs 다리 길이(.22), len 몸 길이(.42), fat 몸 굵기(1), neck 목 길이(0), head 머리 배율(1)
 *  muzzle 주둥이 크기(0 이면 없음, 기본 .16), snout 주둥이 앞으로 길이(.06), feet 발 색
 *  onHead(k) / onBody(k): 추가 장식 (해당 부위 중심 좌표계)
 */
export function animal(k, o = {}) {
  const c = o.c || 'tan', b = o.belly || 'cream', L = o.legs === undefined ? .22 : o.legs, len = o.len || .42, fat = o.fat || 1, nk = o.neck || 0, pose = o.pose || 'stand';
  const R = [.36, .34, .34], hs = o.head || 1, bw = .27 * fat, feet = o.feet || c;
  let hp, hr = [0, 0, 0];
  if (pose === 'sit') {
    k.ball([bw * 1.02, .36, bw], { c, p: [0, .34, -.04], r: [-14, 0, 0] });
    k.ball([bw * .7, .26, bw * .6], { c: b, p: [0, .33, .1], r: [-10, 0, 0] });
    k.both(s => {
      k.ball([.12, .15, .19], { c, p: [bw * .86 * s, .15, .04] });
      k.ball([.075, .055, .11], { c: feet, p: [bw * .95 * s, .05, .2] });
      k.cap(.066, .36, { c, p: [.12 * s, .22, .2], r: [-8, 0, 0] });
      k.ball([.075, .055, .09], { c: feet, p: [.12 * s, .05, .25] });
    });
    hp = [0, .92 + nk, .07];
    if (nk) k.cap(.13, nk + .3, { c, p: [0, .66 + nk / 2, .02] });
    if (o.onBody) k.at({ p: [0, .34, -.04] }, () => o.onBody(k));
    tail(k, o, [0, .16, -bw - .02], true);
  } else if (pose === 'lie') {
    k.ball([bw * 1.12, .22, len], { c, p: [0, .2, -.06] });
    k.both(s => { k.ball([.07, .06, .15], { c: feet, p: [.15 * s, .06, len * .85] }); k.ball([.1, .1, .16], { c, p: [bw * s, .1, -len * .62] }); });
    hp = [0, .36 + nk, len * .62]; hr = [6, 0, 0];
    if (o.onBody) k.at({ p: [0, .2, -.06] }, () => o.onBody(k));
    tail(k, o, [0, .18, -len - .02], true);
  } else {
    const run = pose === 'run', y = L + bw * .82;
    k.ball([bw, bw * .92, len], { c, p: [0, y, -.06], r: [run ? -8 : 0, 0, 0] });
    k.ball([bw * .74, bw * .62, len * .8], { c: b, p: [0, y - bw * .34, -.04], r: [run ? -8 : 0, 0, 0] });
    k.both(s => [1, -1].forEach(f => {
      const a = run ? (f > 0 ? -48 : 46) : 0, x = bw * .62 * s, z = -.06 + len * .56 * f;
      k.at({ p: [x, y - bw * .3, z], r: [a, 0, 0] }, () => { const h = L + bw * .52; k.cap(.082 * Math.sqrt(fat), h, { c, p: [0, -h / 2 + .06, 0] }); k.ball([.088, .055, .1], { c: feet, p: [0, -h + .1, .02] }); });
    }));
    if (nk) k.cap(.13, nk + .4, { c, p: [0, y + nk / 2 + .08, len * .66], r: [14, 0, 0] });
    hp = [0, y + .3 + nk, len * .72 + nk * .12];
    if (o.onBody) k.at({ p: [0, y, -.06] }, () => o.onBody(k));
    tail(k, o, [0, y + .04, -len - .04], false);
  }
  k.at({ p: hp, r: hr, s: hs }, () => {
    k.ball(R, { c, seg: 28 });
    const mz = o.muzzle === undefined ? .16 : o.muzzle, sn = o.snout === undefined ? .06 : o.snout;
    if (mz) k.ball([mz * 1.12, mz * .78, mz * .7 + sn], { c: o.muzzleC || b, p: [0, -.1, .25 + sn * .35] });
    ears(k, o.ear === undefined ? 'point' : o.ear, { R, c: o.earC || c, in: o.earIn });
    face(k, { R, eyes: o.eyes, eyeC: o.eyeC, mouth: o.mouth, nose: o.nose, blush: o.blush, gap: o.gap, el: o.el, scale: o.eyeScale, mz: mz ? .25 + sn * .35 + (mz * .7 + sn) * .93 - .322 : 0 });
    if (o.onHead) o.onHead(k);
  });
}
function tail(k, o, p, low) {
  const c = o.tailC || o.c || 'tan', t = o.tail || 'short';
  if (t === 'none') return;
  k.at({ p }, () => {
    if (t === 'short') k.ball([.06, .06, .11], { c, p: [0, .02, -.05], r: [30, 0, 0] });
    if (t === 'puff') k.ball(.11, { c, p: [0, .02, -.03] });
    if (t === 'long') k.tube(low ? [[0, 0, 0], [.18, -.06, -.12], [.38, -.06, .02], [.46, .02, .2]] : [[0, 0, 0], [0, .06, -.18], [0, .24, -.28], [0, .46, -.24]], .055, { c, r2: .04, c2: o.tipC });
    if (t === 'curl') k.tube([[0, 0, 0], [0, .12, -.14], [0, .3, -.12], [0, .32, .02], [0, .22, .04]], .055, { c, r2: .04 });
    if (t === 'bushy') { k.ball([.12, .26, .14], { c, p: [0, .2, -.16], r: [-28, 0, 0] }); k.ball([.085, .11, .1], { c: o.tipC || 'cream', p: [0, .4, -.27], r: [-28, 0, 0] }); }
  });
}

/**
 * 아이/사람 (치비 비율). pose 'stand'|'run'|'sit'|'wave'|'arms'(양팔 들기)|'swim'
 *  skin, hair 색, hairStyle 'short'|'bob'|'pony'|'bun'|'curly'|'none', top 색, pants 색, shoes 색, skirt true
 *  onHead(k), onHand(k, side) (오른손 = side 1)
 */
export function kid(k, o = {}) {
  const sk = o.skin || 'skin', hair = o.hair || 'brown', top = o.top || 'coral', pants = o.pants || 'navy', shoes = o.shoes || 'red', pose = o.pose || 'stand';
  const R = [.33, .32, .31], y0 = pose === 'sit' ? -.14 : 0;
  k.at({ p: [0, y0, 0], r: [pose === 'run' ? 8 : 0, 0, 0] }, () => {
    if (o.skirt) k.cyl(.16, .3, .3, { c: top, p: [0, .42, 0] });
    k.ball([.2, .25, .16], { c: top, p: [0, .5, 0] });
    if (!o.skirt) k.ball([.19, .13, .155], { c: pants, p: [0, .34, 0] });
    k.both(s => {
      const la = pose === 'run' ? 42 * s : pose === 'sit' ? -86 : 0;
      k.at({ p: [.095 * s, .32, 0], r: [la, 0, 0] }, () => { k.cap(.078, .3, { c: o.skirt ? sk : pants, p: [0, -.12, 0] }); k.ball([.085, .06, .125], { c: shoes, p: [0, -.27, .04] }); });
      let ar = [0, 0, 24 * s]; if (pose === 'run') ar = [-46 * s, 0, 18 * s]; if (pose === 'wave' && s > 0) ar = [0, 0, 152]; if (pose === 'arms') ar = [0, 0, 148 * s]; if (pose === 'sit') ar = [-40, 0, 12 * s];
      k.at({ p: [.18 * s, .64, 0], r: ar }, () => { k.cap(.062, .32, { c: top, p: [0, -.12, 0] }); k.ball(.066, { c: sk, p: [0, -.29, 0] }); if (o.onHand) k.at({ p: [0, -.31, 0] }, () => o.onHand(k, s)); });
    });
    k.at({ p: [0, 1.0, .02] }, () => {
      k.ball(R, { c: sk, seg: 28 }); k.both(s => k.ball(.055, { c: sk, p: [.32 * s, -.03, 0] }));
      face(k, { R, nose: o.nose === undefined ? '#f0a98a' : o.nose, eyes: o.eyes, mouth: o.mouth, blush: o.blush, el: -2 });
      const hs = o.hairStyle || 'short';
      if (hs !== 'none') {
        k.ball([.352, .335, .33], { c: hair, p: [0, .045, -.06], seg: 28 });
        k.at({ p: [0, .16, .16], r: [-20, 0, 0] }, () => { k.ball([.19, .1, .13], { c: hair, p: [.11, .02, .01], r: [0, 16, -20] }); k.ball([.15, .09, .12], { c: hair, p: [-.15, .01, -.01], r: [0, -20, 24] }); });
        if (hs === 'bob' || hs === 'pony') k.both(s => k.ball([.075, .22, .15], { c: hair, p: [.3 * s, -.06, -.06] }));
        if (hs === 'bob') k.ball([.31, .28, .16], { c: hair, p: [0, -.06, -.2] });
        if (hs === 'pony') k.both(s => { k.ball([.09, .17, .09], { c: hair, p: [.4 * s, -.06, -.08], r: [0, 0, 22 * s] }); k.ball(.045, { c: 'pink', p: [.355 * s, .07, -.08] }); });
        if (hs === 'bun') k.ball(.13, { c: hair, p: [0, .36, -.06] });
        if (hs === 'curly') for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.ball(.12, { c: hair, p: [Math.cos(a) * .27, .2 + Math.sin(a * 2) * .03, Math.sin(a) * .26 - .05], seg: 10 }); }
      }
      if (o.onHead) o.onHead(k);
    });
  });
}
