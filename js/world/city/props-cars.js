/* =========================================================
   props-cars: 장난감 자동차 (앞 = +Z, 바닥 y 0). 주차된 차와 달리는 차가 함께 사용
   car(k, kind, colors, T, { wheels }) / foodtruck(k, v, T) / CAR[kind] = 바퀴 위치·길이
   ========================================================= */
import { THREE } from '../kit.js';
import { face, ears } from '../critters.js';

export const CAR = {
  taxi: { r: .36, z: [1.12, -1.12], x: .74, len: 3.8, wid: 1.78 },
  hatch: { r: .34, z: [.92, -.92], x: .7, len: 3.2, wid: 1.68 },
  van: { r: .37, z: [1.2, -1.15], x: .76, len: 4, wid: 1.86 },
};
const GLASS = '#35507a', GLASS2 = '#7fb4dc';

export function carWheel(k, r = .36, hub = '#eef2f6') { // 축 = X, 휠캡은 +X 쪽
  k.cyl(r, r, .2, { c: '#3a3742', r: [0, 0, 90], seg: 16 }); k.ring(r * .85, .035, { c: '#4b4856', p: [.1, 0, 0], r: [0, 90, 0], seg: 14, tseg: 3 });
  k.cyl(r * .62, r * .62, .03, { c: hub, m: 'gloss', p: [.1, 0, 0], r: [0, 0, 90], seg: 14 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.bx(.01, r * .22, r * .22, { c: '#7d8794', p: [.12, Math.cos(a) * r * .37, Math.sin(a) * r * .37], r: [a * 57.3, 0, 0], b: 0 }); } k.ball([.04, r * .17, r * .17], { c: '#ffffff', m: 'gloss', p: [.115, 0, 0], seg: 6 });
}
/** 옆모습 밀어내기: 그림은 X = 앞쪽 */
const side = (k, draw, w, o) => k.slab(draw, w, { seg: 5, ...o, r: [0, -90, 0] });
const lights = (k, x, y, z, on, tz, ty) => k.both(s => {
  k.lathe([[.13, -.12], [.19, 0], [.18, .05], [.15, .06]], { c: '#eef2f6', m: 'gloss', p: [x * s, y, z], r: [90, 0, 0], seg: 14, sharp: true }); k.ball([.155, .155, .07], { c: on ? '#fff3c4' : '#fffbe8', m: on ? 'glow' : 'gloss', p: [x * s, y, z + .05], seg: 12 });
  k.bx(.24, .16, .06, { c: on ? '#ff5a4a' : '#d9342c', m: on ? 'glow' : 'gloss', p: [x * s, ty, tz] });
});

export function car(k, kind, C, T, o = {}) {
  const c = C[0], c2 = C[1] || C[0], on = T.night > .3, d = CAR[kind], W = d.wid, g = { m: 'gloss' };
  if (kind === 'taxi') {
    side(k, s => { s.moveTo(-1.74, .3); s.lineTo(-1.55, .3); s.absarc(-1.12, .34, .45, Math.PI, 0, true); s.lineTo(.66, .3); s.absarc(1.12, .34, .45, Math.PI, 0, true); s.lineTo(1.8, .3); s.quadraticCurveTo(1.93, .62, 1.76, .84); s.quadraticCurveTo(1.45, .98, .8, 1.02); s.lineTo(-1.2, 1.02); s.quadraticCurveTo(-1.75, 1.02, -1.84, .84); s.quadraticCurveTo(-1.92, .55, -1.74, .3); }, W, { c, c2, ...g, b: .13 });
    side(k, s => { s.moveTo(-1.28, .96); s.quadraticCurveTo(-1.02, 1.42, -.78, 1.5); s.lineTo(.22, 1.5); s.quadraticCurveTo(.5, 1.42, .84, .96); }, W - .28, { c: GLASS, c2: GLASS2, ...g, b: .1 });
    k.bx(W - .32, .12, 1.12, { c: c2, ...g, p: [0, 1.53, -.28], b: .055 });
  } else if (kind === 'hatch') {
    side(k, s => { s.moveTo(-1.42, .28); s.absarc(-.92, .32, .43, Math.PI, 0, true); s.lineTo(.5, .28); s.absarc(.92, .32, .43, Math.PI, 0, true); s.lineTo(1.46, .28); s.quadraticCurveTo(1.68, .5, 1.52, .8); s.quadraticCurveTo(1.25, 1.06, .7, 1.06); s.lineTo(-.95, 1.08); s.quadraticCurveTo(-1.45, 1.05, -1.55, .75); s.quadraticCurveTo(-1.62, .45, -1.42, .28); }, W, { c, c2, ...g, b: .15 });
    side(k, s => { s.moveTo(-1.18, 1.0); s.quadraticCurveTo(-1.0, 1.56, -.5, 1.62); s.lineTo(.0, 1.62); s.quadraticCurveTo(.5, 1.5, .74, 1.0); }, W - .26, { c: GLASS, c2: GLASS2, ...g, b: .13 });
    k.ball([(W - .24) / 2, .16, .62], { c: C[2] || '#fff6e6', ...g, p: [0, 1.6, -.22], seg: 16 }); k.both(s => [d.z[0], d.z[1]].forEach(z => k.ring(.44, .06, { c, ...g, p: [(W / 2 - .02) * s, .32, z], r: [0, 90, 0], arc: 180, seg: 14, tseg: 6 })));
  } else {
    side(k, s => { s.moveTo(-1.85, .32); s.lineTo(-1.58, .32); s.absarc(-1.15, .36, .45, Math.PI, 0, true); s.lineTo(.75, .32); s.absarc(1.2, .36, .45, Math.PI, 0, true); s.lineTo(1.86, .32); s.quadraticCurveTo(2.0, .7, 1.88, 1.0); s.quadraticCurveTo(1.7, 1.12, 1.52, 1.14); s.quadraticCurveTo(1.3, 1.95, .92, 2.1); s.lineTo(-1.7, 2.1); s.quadraticCurveTo(-1.95, 2.08, -1.95, 1.8); s.lineTo(-1.95, .6); }, W, { c, c2, ...g, b: .14 });
    k.at({ p: [0, 1.52, 1.42], r: [-24, 0, 0] }, () => k.bx(W - .34, .72, .12, { c: GLASS, c2: GLASS2, ...g })); k.both(s => k.slab([[.28, 1.22], [1.32, 1.22], [1.05, 1.85], [.28, 1.85]], .06, { c: GLASS, c2: GLASS2, ...g, p: [(W / 2) * s, 0, 0], r: [0, -90, 0], b: .015 }));
    k.bx(W + .02, .16, 3.1, { c: C[2] || '#fff6e6', ...g, p: [0, .98, -.3], b: .03 });
    k.both(s => k.at({ p: [(W / 2 + .025) * s, 1.52, -.85], r: [0, 90 * s, 0] }, () => { k.cyl(.36, .36, .03, { c: '#fff6e6', r: [90, 0, 0], seg: 20 }); if (o.logo === 'star') { k.star(.27, .04, { c: '#ffc02e', p: [0, 0, .03] }); } else k.heart(.42, .04, { c: '#e6547f', p: [0, .02, .03] }); }));
  }
  const L = d.len / 2, ly = kind === 'van' ? .78 : .72;
  lights(k, W * .32, ly, L - (kind === 'van' ? .04 : .06), on, -L + .07, ly + .03);
  k.both(s => k.bx(W * .94, .16, .16, { c: '#e6ebf0', ...g, p: [0, .42, (L - .02) * s], b: .07 })); // 범퍼
  k.tube([[-.24, .64, L - .03], [0, .56, L + .015], [.24, .64, L - .03]], .032, { c: '#5a4a55', seg: 6, tseg: 8 }); // 웃는 그릴
  k.sign('ABC 123', .42, .13, { p: [0, .43, L + .064] }); k.sign('ABC 123', .42, .13, { p: [0, .43, -L - .064], r: [0, 180, 0] });
  k.both(s => { // 문·손잡이·사이드미러·창틀
    const x = W / 2 + .003; if (kind !== 'van') { k.bx(.012, .56, .02, { c: '#6b4a2a', rm: [.9, 0, 0], p: [x * s, .72, -.18] }); k.bx(.04, .05, .2, { c: '#eef2f6', ...g, p: [x * s, .86, .02] }); k.bx(.04, .05, .2, { c: '#eef2f6', ...g, p: [x * s, .86, -.62] }); k.bx(.07, .5, .09, { c: c2, ...g, p: [(W / 2 - .115) * s, 1.24, -.22] }); }
    { const mz = kind === 'van' ? 1.3 : kind === 'hatch' ? .5 : .58, my = kind === 'van' ? 1.36 : 1.14; k.bar([(W / 2 - .12) * s, my - .08, mz], [(W / 2 + .1) * s, my, mz], .028, { c, ...g }); k.ball([.085, .075, .05], { c, ...g, p: [(W / 2 + .12) * s, my + .02, mz], seg: 9 }); }
  });
  if (kind === 'taxi') {
    k.both(s => k.sign('checker', 2.5, .15, { p: [(W / 2 + .012) * s, .62, 0], r: [0, 90 * s, 0], s: [.52, 1, 1] }));
    k.bx(.66, .24, .24, { c: '#fffbe6', p: [0, 1.72, -.28], b: .05, m: on ? 'glow' : 'gloss' }); k.sign('TAXI', .5, .19, { p: [0, 1.72, -.155], m: on ? 'glow' : 'matte' }); k.sign('TAXI', .5, .19, { p: [0, 1.72, -.405], r: [0, 180, 0], m: on ? 'glow' : 'matte' });
  }
  if (o.roof === 'board') { k.both(s => k.bar([-.55, 1.72 + .06, .32 * s - .2], [.55, 1.72 + .06, .32 * s - .2], .02, { c: '#c9d0da' })); k.ball([.24, .045, 1.05], { c: '#ffd23f', c2: '#ff8fb3', ...g, p: [-.12, 1.85, -.2], seg: 14 }); }
  if (o.roof === 'tree') { k.lathe([[0, .75], [.2, .3], [.42, -.55], [.3, -.62], [0, -.5]].reverse(), { c: '#23694a', c2: '#4b9b66', p: [0, 2.0, -.2], r: [90, 0, 0], seg: 10 }); k.bx(.9, .03, .06, { c: '#e8453c', p: [0, 1.86, .1] }); }
  if (o.wheels !== false) d.z.forEach(z => k.both(s => k.at({ p: [d.x * s, d.r, z], r: [0, s > 0 ? 0 : 180, 0] }, () => carWheel(k, d.r))));
}

/** 푸드 트럭: 판매 창은 +X 쪽 (인도 쪽으로 두기) */
export function foodtruck(k, v, T) {
  const on = T.night > .15, C = [['#2fb5a6', '#48cdbd', 'TACOS'], ['#ff8fb3', '#ffabc6', 'ICE CREAM']][v % 2], g = { m: 'gloss' }, W = 2;
  side(k, s => { s.moveTo(-2.3, .4); s.lineTo(-1.95, .4); s.absarc(-1.45, .42, .48, Math.PI, 0, true); s.lineTo(1.1, .4); s.absarc(1.6, .42, .48, Math.PI, 0, true); s.lineTo(2.3, .4); s.quadraticCurveTo(2.42, .8, 2.3, 1.1); s.quadraticCurveTo(2.15, 1.25, 2.0, 1.28); s.quadraticCurveTo(1.9, 2.3, 1.5, 2.62); s.lineTo(-2.1, 2.62); s.quadraticCurveTo(-2.36, 2.6, -2.36, 2.3); s.lineTo(-2.36, .7); }, W, { c: C[0], c2: C[1], ...g, b: .14 });
  k.bx(W + .03, .34, 3.9, { c: '#fff6e6', ...g, p: [0, 1.08, -.35], b: .04 }); k.at({ p: [0, 1.72, 1.93], r: [-14, 0, 0] }, () => k.bx(W - .36, .8, .1, { c: GLASS, c2: GLASS2, ...g }));
  k.at({ p: [-W / 2, 0, -.55], r: [0, -90, 0] }, () => { // 판매 창
    k.bx(1.9, .98, .08, { c: '#fff6e6', p: [0, 1.76, .01] }); k.bx(1.7, .8, .06, { c: '#ffcf86', c2: '#ffe9bd', m: on ? 'glow' : 'matte', p: [0, 1.76, .04] });
    k.at({ p: [-.1, 1.66, .12], s: .82 }, () => { k.ball([.34, .3, .2], { c: '#fffaf0', p: [0, -.34, 0], seg: 12 }); k.ball([.36, .34, .3], { c: v % 2 ? '#fff3e6' : '#c98a55', p: [0, .02, 0], seg: 18 }); const R = [.36, .34, .3]; k.at({ p: [0, .02, 0] }, () => { k.ball([.17, .12, .1], { c: 'cream', p: [0, -.1, .25], seg: 12 }); ears(k, v % 2 ? 'long' : 'round', { R, c: v % 2 ? '#fff3e6' : '#c98a55' }); face(k, { R, mz: .02, mouth: 'open' }); }); k.cyl(.2, .17, .16, { c: '#ffffff', p: [0, .4, 0], seg: 12 }); k.lump([.25, .14, .22], { c: '#ffffff', p: [0, .53, 0], det: 1 }); });
    k.bx(2, .07, .42, { c: '#d09a63', p: [0, 1.31, .2] }); const n = 8; for (let i = 0; i < n; i++) { const c = i % 2 ? '#fff6e6' : '#e8453c', x = -1.05 + (i + .5) * 2.1 / n; k.at({ p: [x, 2.3, .36], r: [22, 0, 0] }, () => k.bx(2.1 / n + .003, .04, .8, { c, b: .008 })); k.cyl(1.05 / n, 1.05 / n, .035, { c, p: [x, 2.14, .74], r: [90, 0, 0], seg: 10 }); }
    k.at({ p: [.55, 1.32, .28] }, () => { [['#e8453c', 0], ['#4fb35b', .13]].forEach(([c, x]) => { k.cyl(.045, .05, .18, { c, ...g, p: [x, .09, 0], seg: 9 }); k.cone(.035, .08, { c: '#fff6e6', p: [x, .22, 0], seg: 7 }); }); });
    k.sign(C[2], v % 2 ? 1.5 : 1.3, v % 2 ? .33 : .378, { p: [0, 1.06, .045] });
  });
  k.at({ p: [0, 2.72, -.9] }, () => { if (v % 2) { k.cone(.34, .8, { c: '#e3a55c', p: [0, .42, 0], r: [180, 0, 0], seg: 14 }); [['#ff8fb3', 0, .98, 0, .36], ['#fff3e0', .06, 1.36, .02, .3], ['#8fe0c8', -.02, 1.68, 0, .24]].forEach(([c, x, y, z, r], i) => k.lump(r, { c, p: [x, y, z], seed: i, amp: .04 })); k.ball(.09, { c: '#e8453c', ...g, p: [0, 1.96, 0], seg: 10 }); } else { k.at({ r: [0, 90, 0], p: [0, -.02, 0] }, () => { k.both(q => k.slab(z => { z.moveTo(-.8, 0); z.quadraticCurveTo(-.78, .82, 0, .84); z.quadraticCurveTo(.78, .82, .8, 0); }, .09, { c: '#e8b04a', c2: '#ffd070', p: [0, 0, .17 * q], r: [9 * q, 0, 0], seg: 8 })); for (let i = 0; i < 9; i++) { const a = .3 + i * .318; k.lump([.15, .14, .15], { c: ['#6fbf4a', '#e8453c', '#a8543a'][i % 3], c2: ['#a4dc66', '#ff7a5c', '#c9704a'][i % 3], p: [Math.cos(a) * .66, Math.sin(a) * .74 + .06, 0], det: 1, seed: i }); } }); } });
  lights(k, .68, .86, 2.32, on, -2.32, .9); k.both(s => k.bx(1.9, .18, .18, { c: '#e6ebf0', ...g, p: [0, .5, 2.34 * s], b: .07 })); k.tube([[-.28, .78, 2.32], [0, .69, 2.37], [.28, .78, 2.32]], .035, { c: '#5a4a55', seg: 6, tseg: 8 }); k.sign('ABC 123', .42, .13, { p: [0, .51, 2.434] });
  [1.6, -1.45].forEach(z => k.both(s => k.at({ p: [.84 * s, .4, z], r: [0, s > 0 ? 0 : 180, 0] }, () => carWheel(k, .4))));
  for (let i = 0; i < 9; i++) { const z = 1.2 - i * .42; k.ball(.055, { c: ['#ffd23f', '#ff7a5c', '#6cc6f2'][i % 3], m: on ? 'glow' : 'gloss', p: [-W / 2 - .02, 2.56 - .05 * (i % 2), z], seg: 7 }); }
}
export const PAINT = [['#3fae9f', '#62cdbd', '#fff6e6'], ['#ff8a6a', '#ffa98c', '#fff6e6'], ['#5b9be8', '#86bcf7', '#fff6e6'], ['#e8566a', '#f47d8c', '#fff6e6'], ['#a98be0', '#c4aaf2', '#fff6e6']];
export const TAXI = ['#f5b21c', '#ffd048'];
export const SHEET = {
  taxi: { f: (k, v, T) => car(k, 'taxi', TAXI, T) }, hatch: { f: (k, v, T) => car(k, 'hatch', PAINT[v % 5], T, { roof: v % 2 ? 'board' : null }) }, van: { f: (k, v, T) => car(k, 'van', PAINT[(v + 2) % 5], T, { logo: v % 2 ? 'milk' : 'heart' }) }, foodtruck: { f: foodtruck },
};
export { THREE };
