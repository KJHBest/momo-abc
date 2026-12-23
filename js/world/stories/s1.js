/* 동화 디오라마: hat (모모의 모자) · hen (빨간 암탉)  — 만드는 법은 ../diorama.js 맨 위 설명 */
import { THREE } from '../kit.js';
import { face } from '../critters.js';

const { sin, cos, PI, abs, max, min } = Math;

/* =========================================================
   1. 모모의 모자 — 늘 같은 들판, 오른쪽에 큰 나무와 가지
   ========================================================= */
const HAT = { p: [0, -.24, -.05], r: [-8, 0, 9], s: .64 }; // 두 귀 사이에 살짝 삐딱하게

/** 박쥐: 몸·머리·두 날개가 따로 움직임. 발 = 원점, 키 약 0.95 */
const BAT = (() => {
  const C = '#7f5fcb', D = '#5c42a0', L = '#dccbfb', R = [.33, .3, .3];
  const wing = s => k => k.at({ s: [s, 1, 1] }, () => {
    k.slab(q => { q.moveTo(0, .12); q.quadraticCurveTo(.16, .34, .4, .5); q.quadraticCurveTo(.68, .44, .82, .04); q.quadraticCurveTo(.7, .12, .6, -.08); q.quadraticCurveTo(.48, .06, .38, -.16); q.quadraticCurveTo(.27, 0, .16, -.16); q.quadraticCurveTo(.09, -.06, 0, -.1); }, .05, { c: '#9470da', c2: '#bfa3f4', b: .018, seg: 7 });
    k.tube([[0, .06, .01], [.16, .3, .01], [.4, .5, .01]], .036, { c: C, seg: 7, tseg: 8 }); [[.82, .04], [.6, -.08], [.38, -.16]].forEach(([x, y]) => k.tube([[.4, .49, .01], [(.4 + x) / 2 + .03, (.49 + y) / 2 + .03, .01], [x, y, .01]], .026, { c: C, r2: .012, seg: 6, tseg: 6 })); k.ball(.045, { c: C, p: [.4, .5, .01], seg: 10 });
  });
  return {
    body: { make: k => { k.ball([.23, .27, .2], { c: D, c2: C, p: [0, .3, 0] }); k.ball([.155, .19, .11], { c: L, p: [0, .29, .112] }); k.both(s => { k.ball([.07, .05, .09], { c: D, p: [.1 * s, .035, .07], seg: 12 }); [-1, 0, 1].forEach(i => k.ball(.02, { c: L, p: [.1 * s + i * .034, .02, .15], seg: 6 })); }); } },
    wl: { in: 'body', p: [.16, .4, -.05], make: wing(1) }, wr: { in: 'body', p: [-.16, .4, -.05], make: wing(-1) },
    head: { in: 'body', p: [0, .72, .04], make: k => {
      k.ball(R, { c: C, c2: '#9275dc', seg: 26 }); k.ball([.15, .1, .06], { c: L, p: [0, -.1, .255], seg: 14 });
      k.both(s => k.at({ p: [.21 * s, .22, 0], r: [-4, -10 * s, -24 * s] }, () => { k.cone(.145, .36, { c: C, p: [0, .11, 0], s: [1, 1, .5], seg: 16 }); k.cone(.095, .26, { c: '#ffa9c4', p: [0, .1, .036], s: [1, 1, .45], seg: 14 }); k.ball([.05, .03, .016], { c: '#ff9ab8', p: [0, 0, 0], seg: 6 }); }));
      k.both(s => k.ball([.05, .032, .018], { c: '#ff93b4', p: [.215 * s, -.07, .222], r: [8, 42 * s, 0], seg: 10 })); k.ball([.032, .024, .024], { c: '#ff8fb3', m: 'gloss', p: [0, -.035, .31], seg: 10 });
      k.ring(.05, .012, { c: 'ink', arc: 170, r: [8, 0, 185], p: [0, -.085, .3], seg: 12, tseg: 6 }); k.both(s => k.cone(.016, .045, { c: '#ffffff', p: [.032 * s, -.138, .297], r: [180, 0, 0], seg: 6 }));
    } },
    eyes: { in: 'head', make: k => face(k, { R, eyes: 'dot', nose: null, mouth: 'none', blush: null, scale: 1.45, gap: 25, el: 7 }) },
    shut: { in: 'head', make: k => face(k, { R, eyes: 'sleep', nose: null, mouth: 'none', blush: null, scale: 1.45, gap: 25, el: 7 }) },
  };
})();
/** 바람 구름: 볼을 부풀려 후~ 부는 얼굴. +X 쪽으로 붐 */
const WINDY = {
  body: { make: k => { const c = { m: 'paper', c: '#a9cdf0', c2: '#ffffff', seg: 22 };
    [[-.5, .1, -.05, .42], [-.15, .36, -.08, .46], [-.85, -.08, -.05, .3], [-.35, -.2, -.05, .36], [.12, -.16, -.12, .34]].forEach(b => k.ball(b[3], { ...c, p: b })); } },
  head: { in: 'body', p: [.08, .06, .1], make: k => { const c = { m: 'paper', c: '#bcd9f5', c2: '#ffffff', seg: 26 }; k.ball([.43, .42, .4], c);
    k.at({ p: [.0, .1, .37], r: [-8, 6, 0] }, () => k.both(s => { k.ring(.062, .017, { c: '#3f5f94', arc: 180, r: [0, 0, 0], p: [.03 + .15 * s, .0, .015], seg: 12, tseg: 6 }); k.cap(.016, .13, { c: '#7ea6d6', p: [.03 + .15 * s, .13, .0], r: [0, 0, 90 - 20 * s], seg: 6 }); }));
  } },
  cheek: { in: 'head', p: [.16, -.12, .26], make: k => { k.ball([.19, .17, .15], { m: 'paper', c: '#ffc4cf', c2: '#ffe9ea', seg: 18 }); k.ball([.17, .15, .13], { m: 'paper', c: '#ffc4cf', c2: '#ffe9ea', p: [.13, .0, -.24], seg: 16 }); } },
  lips: { in: 'head', p: [.4, -.1, .12], make: k => { k.ring(.06, .032, { c: '#f07f95', r: [0, 68, 0], seg: 16, tseg: 8 }); k.ball([.02, .05, .05], { c: '#8a3f58', p: [-.005, 0, 0], seg: 10 }); } },
};
/** 바람 줄기: 끝이 말린 리본. grow(u) 로 그려지는 정도 */
function windLines(d, list, o = {}) {
  return list.map(([x, y, z, L, c, ph], i) => {
    const pts = []; for (let j = 0; j <= 10; j++) { const u = j / 10; pts.push(new THREE.Vector3(u * L, .09 * sin(u * 5 + ph), 0)); } for (let j = 1; j <= 10; j++) { const a = -PI / 2 + j / 10 * PI * 1.65, r = c * (1 - j * .035); pts.push(new THREE.Vector3(L + cos(a) * r, .09 * sin(5 + ph) + c + sin(a) * r, 0)); }
    const R = .034, g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, R, 6), u = { a: { value: 0 }, b: { value: 0 }, c: { value: new THREE.Color(o.color || '#ffffff') } };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, toneMapped: false, vertexShader: `uniform float a, b; varying float w; void main(){ w = smoothstep(a, mix(a, b, .55), uv.x) * smoothstep(b, mix(b, a, .1), uv.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position - normal * ${R} * (1. - w), 1.); }`, fragmentShader: 'uniform vec3 c; varying float w; void main(){ if (w < .02) discard; gl_FragColor = vec4(c, min(1., w * 3.) * .95);\n#include <colorspace_fragment>\n}' });
    const me = new THREE.Mesh(g, m), s = d.add(me, { p: [x, y, z], pop: 'none', shadow: 'none' }); s.draw = (k) => { u.a.value = d.seg(k, .5, 1.25); u.b.value = d.lin(k, 0, .6) + .001; s.visible = u.b.value > u.a.value + .01; }; s.off = i * .13; s.draw(0); return s;
  });
}
const hatField = (d, o = {}) => d.stage({ kind: 'meadow', ...o });
/** 나비: 날개가 팔락. path(t,[x,y,z]) */
function butterfly(d, c, path) {
  const w = s => k => { k.ball([.1, .012, .085], { m: 'paper', c, c2: c, p: [.1 * s, 0, .05], r: [0, 24 * s, 0], seg: 14 }); k.ball([.07, .012, .06], { m: 'paper', c, p: [.075 * s, 0, -.065], r: [0, -20 * s, 0], seg: 12 }); k.ball([.04, .014, .034], { c: '#fff6da', p: [.115 * s, 0, .06], seg: 8 }); };
  const b = d.actor({ body: { make: k => { k.ball([.016, .016, .07], { c: '#6b4a40', seg: 8 }); k.ball(.022, { c: '#6b4a40', p: [0, 0, .07], seg: 8 }); k.both(s => k.tube([[0, .01, .08], [.03 * s, .02, .13]], .004, { c: '#6b4a40', seg: 4, tseg: 3 })); } }, a: { in: 'body', make: w(1) }, b: { in: 'body', make: w(-1) } }, { shadow: false, s: .92 });
  const p = [0, 0, 0], q = [0, 0, 0]; d.anim(t => { path(t, p); path(t + .05, q); b.g.position.set(p[0], p[1], p[2]); b.g.rotation.set(-1.0, (q[0] - p[0]) * 9, (p[0] - q[0]) * 9); const f = sin(t * 15) * .6 + .35; b.j.a.rotation.z = f; b.j.b.rotation.z = -f; }); b.pos = p; return b;
}

const hat = [
  /* 1. Momo is a cat. — 모모를 크게, 손 흔들며 인사. 나비가 코앞을 맴돔 */
  (d) => {
    hatField(d); d.camera({ at: [.1, .88, 0], w: 4.0, h: 2.26, pitch: 5 });
    const m = d.momo({ p: [-.1, 0, .12], r: 8, pose: 'sit', delay: .2 });
    const b = butterfly(d, '#ff8a5c', (t, p) => { const a = t * .8; p[0] = .1 + cos(a) * 1.15; p[1] = 1.15 + sin(a * 2.1) * .22; p[2] = .42 + sin(a) * .42; });
    butterfly(d, '#8fb8ff', (t, p) => { const a = -t * .6 + 2; p[0] = 1.5 + cos(a) * .5; p[1] = .75 + sin(a * 2.3) * .16; p[2] = .1 + sin(a) * .3; });
    d.petals(9, '#ffffff', { c2: '#ffd9e6', speed: .2 });
    d.story(7.5, (k) => { d.beat(k, .02, () => m.play('wave')); d.beat(k, 4.3, () => m.play('happy')); if (k > 2.9 && k < 4.2 || k > 6) m.look(b.pos[0], b.pos[1], b.pos[2] + .3); else m.look(null); });
  },

  /* 2. Momo has a red hat. — 모자 상자에서 빨간 모자가 퐁! 머리 위로 */
  (d) => {
    hatField(d); d.camera({ at: [-.1, .96, 0], w: 4.2, h: 2.45, pitch: 5 });
    const m = d.momo({ p: [.32, 0, .1], r: -6, pose: 'stand', delay: .2 }), H = d.word('hat', { pop: 'none' }), P0 = [-1.02, .5, .22];
    const box = d.build(k => { // 동그란 모자 상자
      k.cyl(.4, .38, .4, { c: '#f7b6c8', c2: '#ffd6e0', p: [0, .2, 0], seg: 32 }); for (let i = 0; i < 16; i++) if (i % 2) k.at({ r: [0, i * 22.5, 0] }, () => k.box(.07, .39, .02, { c: '#fff6ea', p: [0, .2, .388], b: .005, seg: 1 })); k.ring(.395, .022, { c: '#fff6ea', p: [0, .4, 0], r: [90, 0, 0], seg: 32, tseg: 6 }); k.cyl(.37, .37, .01, { c: '#c9607a', p: [0, .4, 0], seg: 28 });
      for (let i = 0; i < 11; i++) { const a = i * 2.4; k.ball([.12, .09, .1], { c: '#fff1f4', c2: '#ffffff', p: [cos(a) * .22, .42, sin(a) * .2], r: [i * 30, 0, i * 50], seg: 7 }); } }, { p: [-1.02, 0, .22], r: 12, delay: .12 });
    d.build(k => { k.cyl(.43, .43, .1, { c: '#e6839f', c2: '#f7a8bd', p: [0, .05, 0], seg: 32 }); k.cyl(.36, .43, .02, { c: '#ffc9d6', p: [0, .105, 0], seg: 32 }); k.both(s => k.ring(.1, .026, { c: '#fff6ea', p: [.09 * s, .15, 0], r: [0, 0, 24 * s], s: [1.1, .7, 1.8], seg: 14 })); k.ball(.04, { c: '#fff6ea', p: [0, .15, 0] }); }, { p: [-1.52, .34, .02], r: [6, 30, 62], delay: .16 });
    const h0 = new THREE.Vector3(), e = new THREE.Vector3(), pos = [0, 0, 0], S = { on: 0 }; d.sparkle([.32, 1.1, .42], .78, 9, '#fff0a0', { k: t => S.on });
    d.petals(8, '#ffd2df', { speed: .22 });
    let worn = null; const put = v => { if (v === worn) return; worn = v; if (v) m.wear(H, HAT); else { d.root.add(H.slot); H.slot.rotation.set(0, 0, 0); H.slot.scale.setScalar(HAT.s); } };
    d.root.add(H.slot);
    d.story(9, (k) => {
      const u = d.lin(k, .75, 1.45), w = k >= 1.45 && k < 8.4; put(w); S.on = d.seg(k, 1.4, 1.7) * (1 - d.seg(k, 7.8, 8.3));
      if (!w) { const back = k >= 8.4; const v = back ? 1 - d.lin(k, 8.4, 9) : u; m.api.headTop.getWorldPosition(h0); d.root.worldToLocal(h0); e.copy(h0); d.arc([P0[0], P0[1] + (k < .75 && !back ? .06 * abs(sin(k * 9)) : 0), P0[2]], [e.x, e.y - .16, e.z], .75, v, pos); H.slot.position.set(...pos); H.slot.rotation.set(0, v * PI * 2, .2 * (1 - v)); }
      box.scale.y = 1 + .07 * sin(k * 18) * (1 - d.seg(k, .5, 1)) * d.seg(k, 0, .1);
      if (k < 1.4) m.look(-1.1 + u * 1.3, .5 + u, .9); else m.look(null);
      d.beat(k, 1.5, () => m.play('happy')); d.beat(k, 4.4, () => m.play('wave'));
    });
  },

  /* 3. The wind is fast! — 볼 부푼 구름이 후~, 모자가 날아가고 모모가 깜짝 */
  (d) => {
    const S = hatField(d, { clouds: false }); d.camera({ at: [-.72, 1.0, 0], w: 4.95, h: 2.72, pitch: 4 });
    const W = d.actor(WINDY, { p: [-2.35, 1.6, -.2], s: .86, pop: 'drop', delay: .1, shadow: false });
    const m = d.momo({ p: [-.5, 0, .2], r: -16, pose: 'stand', delay: .2 }), H = d.word('hat', { pop: 'none' });
    const L = windLines(d, [[-1.6, 1.72, .3, 2.3, .17, 0], [-1.6, 1.42, .35, 1.5, .2, 1.2], [-1.65, 1.0, .1, 2.6, .16, 2.4], [-1.4, 2.0, -.3, 2.5, .15, 3.2], [-1.6, .55, .6, 2.6, .13, .7], [-1.5, .28, .75, 1.7, .1, 2]]);
    const leaf = d.petals(26, '#8fcf4a', { c2: '#f2c84a', speed: 2.6 }), h0 = new THREE.Vector3(); let worn = null;
    const put = v => { if (v === worn) return; worn = v; if (v) m.wear(H, HAT); else { m.api.headTop.getWorldPosition(h0); d.root.worldToLocal(h0); d.root.add(H.slot); H.slot.scale.setScalar(HAT.s); } };
    d.story(7, (k, u, dt) => {
      const gust = k < .5 ? 1 + k * 3 : d.kf([0, 2.5, 5, 2.6, 6.2, 1.3, 7, 1], k); d.wind(gust); put(k < .62 || k > 6.55);
      if (!worn) { const v = d.lin(k, .62, 6.55), a = min(1, (k - .62) / 1.3), loop = (k - .62) * 1.5; // 휘말려 올라가 하늘에서 빙글빙글
        const X = -.5 + d.back(a * .9) * .72 + cos(loop * 1.2) * .22 * a, Y = 1.2 + a * .7 + sin(loop * 1.7) * .13 * a, Z = .25 - a * .15; const back = d.seg(k, 5.9, 6.55);
        H.slot.position.set(d.lerp(X, h0.x, back), d.lerp(Y, h0.y - .2, back), d.lerp(Z, h0.z, back)); H.slot.rotation.set(sin(loop * 2) * .45 * (1 - back), loop * 2.4 * (1 - back), (-.5 + sin(loop * 2.6) * .4) * (1 - back)); }
      L.forEach((s, i) => { const x = (k * .8 + s.off * 2.3) % 1.3; s.draw(k > 6.1 || k < .1 ? 0 : x); });
      const puff = d.kf([0, 1, .35, 1.22, .6, .96, 5.8, .98, 6.4, 1.05, 7, 1], k); W.j.cheek.scale.setScalar(puff + .03 * sin(k * 22)); W.j.head.position.x = W.j.head.rest.p.x + d.kf([0, 0, .35, -.09, .6, .09, 5.8, .08, 6.6, 0], k); W.j.lips.scale.setScalar(d.kf([0, .8, .35, .7, .6, 1.25, 5.8, 1.2, 6.5, .8], k)); W.g.position.y = sin(d.t * 1.6) * .05;
      d.beat(k, .66, () => m.play('surprise')); if (!worn) m.look(H.slot.position.x, H.slot.position.y, H.slot.position.z + .4); else m.look(-1, 1.4, 1);
      const run = d.seg(k, 1.95, 2.35) * (1 - d.seg(k, 3.9, 4.3)), back = d.seg(k, 5.3, 6.5); m.speed(run > .2 ? 7 * run : back > .02 && back < .98 ? 1.6 : 0); m.g.position.x = d.seg(k, 2, 4.2) * .62 * (1 - back); m.g.rotation.y = (-16 + run * 88 - d.seg(k, 5.1, 5.5) * (1 - d.seg(k, 6.3, 6.7)) * 60) / 57.3;
      d.beat(k, 4.35, () => m.play('surprise'));
      if (S.tree) S.tree.rotation.z = -.012 * gust + .012 * gust * sin(d.t * 5);
    });
  },

  /* 4. The hat lands on a bat. — 가지에 앉은 박쥐 머리 위로 모자가 사뿐 */
  (d) => {
    const S = hatField(d); d.camera({ at: [.0, 1.24, 0], w: 4.7, h: 2.78, pitch: 2 });
    const B = d.actor(BAT, { p: [.5, S.branch[1] - .03, S.branch[2] + .02], r: -8, s: .86, delay: .26 }), H = d.word('hat', { pop: 'none' }), m = d.momo({ p: [-.72, 0, .32], r: 22, pose: 'sit', look: [.6, 1.9, .2], delay: .18 });
    d.petals(8, '#a8dc5e', { speed: .3 }); B.j.head.add(H.slot);
    const S2 = { on: 0 }; d.sparkle([.5, 2.1, -1.3], .95, 9, '#fff0a0', { k: () => S2.on });
    d.story(8.5, (k) => {
      const v = d.lin(k, .1, 1.7), hit = d.lin(k, 1.7, 2.2), sq = k > 1.7 ? Math.exp(-(k - 1.7) * 4.5) * cos((k - 1.7) * 17) : 0, off = d.seg(k, 8, 8.5);
      // 나뭇잎처럼 좌우로 흔들리며 내려옴
      H.slot.position.set(sin(v * 9) * .5 * (1 - v) - 1.75 * (1 - v) ** 1.4 - .02, .26 + (1 - v) * .4 + abs(sin(v * 9)) * .16 * (1 - v) + off * .5 - sq * .02, -.02 + (1 - v) * .4); H.slot.rotation.set(-.1, (1 - v) * 3, sin(v * 9 + .9) * .5 * (1 - v) + .1); H.slot.scale.setScalar(.86 * (1 - off * .999));
      if (k < .1) H.slot.scale.setScalar(.86 * d.seg(k, 0, .1) + .001);
      B.j.head.scale.set(1 + sq * .1, 1 - sq * .16, 1 + sq * .1); B.j.body.rotation.z = sin(k * 1.8) * .03;
      const fl = k > 1.65 && k < 3.2 ? sin((k - 1.65) * 26) * .55 * (1 - d.seg(k, 2.7, 3.2)) : sin(k * 2) * .06; B.j.wl.rotation.z = fl - .08; B.j.wr.rotation.z = -fl + .08;
      B.j.head.rotation.x = k < 1.7 ? -.32 * d.seg(k, .1, .5) : -.32 * (1 - hit); B.j.head.rotation.z = d.kf([3.2, 0, 3.7, .16, 4.4, -.12, 5.2, .1, 6, 0], k); S2.on = d.seg(k, 1.7, 1.9) * (1 - d.seg(k, 6.5, 7.5));
      d.beat(k, 1.85, () => m.play('surprise')); d.beat(k, 4.4, () => m.play('wave')); m.look(.5 + H.slot.position.x * .5, 1.7 + H.slot.position.y * .4, .2);
    });
  },

  /* 5. The bat and the cat nap. — 나무 그늘 아래 나란히 새근새근 */
  (d) => {
    hatField(d, { time: 'golden' }); d.sky.sun(.16, .72, .085, '#ffe6a0'); d.camera({ at: [.8, .74, 0], w: 3.9, h: 2.15, pitch: 6 });
    d.build(k => { // 담요
      k.cyl(1.2, 1.24, .035, { c: '#7fc4e8', c2: '#9ad6f2', p: [0, .018, 0], s: [1, 1, .62], seg: 40 }); k.cyl(1.05, 1.05, .04, { c: '#fff3dc', p: [0, .02, 0], s: [1, 1, .62], seg: 40 }); k.cyl(.93, .93, .045, { c: '#7fc4e8', p: [0, .0225, 0], s: [1, 1, .62], seg: 40 }); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .28 + (i * .37 % 1) * .55; k.star(.07, .012, { c: '#fff3dc', p: [cos(a) * r, .05, sin(a) * r * .6], r: [-90, 0, i * 40], inner: .5 }); } }, { p: [.55, 0, .12], delay: .1 });
    const m = d.momo({ p: [.62, .03, .05], r: -24, pose: 'sleep', delay: .18 });
    const B = d.actor(BAT, { p: [-.12, .05, .36], r: 16, s: .74, delay: .24 }); B.sleep(true); B.g.rotation.z = -.34; B.g.rotation.x = -.05; B.j.wl.rotation.set(0, -1.15, -.35); B.j.wr.rotation.set(0, 1.15, .35);
    const H = d.word('hat', { p: [.25, .84, .42], s: 1.0, r: [8, 10, -14], delay: .3 });
    const bub = d.build(k => { k.ball(.1, { c: '#d6f2ff', c2: '#ffffff', m: 'glass', seg: 18 }); k.ball([.022, .03, .01], { c: '#ffffff', m: 'glow', p: [-.035, .04, .085], seg: 8 }); }, { p: [.83, .30, .88], pop: 'none', shadow: false });
    d.petals(10, '#a8dc5e', { c2: '#f2d06a', speed: .16 }); d.motes(14, '#fff0b0');
    const y0 = H.position.y; d.anim((t) => { const b = sin(t * 1.55); H.position.y = y0 + b * .014; H.rotation.z = -.24 + b * .02; B.j.body.scale.set(1 + b * .012, 1 - b * .02, 1 + b * .02); B.j.head.rotation.x = .12 + b * .03; const u = (t / 4.05) % 1, s = u < .86 ? (.25 + .75 * sin(u / .86 * PI * .5 + (sin(u * 22) * .03))) : max(.001, 1 - (u - .86) * 7.2); bub.scale.setScalar(s * 1.15); bub.position.set(.04 * s, .05 * s, 0); });
  },
];

/* =========================================================
   2. 빨간 암탉 — 늘 같은 농장 마당과 짚 둥지
   ========================================================= */
/** 빨간 암탉. 발 = 원점, 키 약 1.15 */
const HEN = (sit) => {
  const A = '#c22f22', B = '#ee5a3c', D2 = '#8f1f1c', Y = '#ffb021', R = [.235, .225, .235], y = sit ? -.2 : 0;
  const wing = s => k => { k.ball([.075, .2, .28], { c: D2, c2: '#d8432e', p: [.03 * s, -.13, -.05], r: [14, 0, 0], seg: 18 }); [0, 1, 2].forEach(i => k.ball([.05, .06, .15], { c: i % 2 ? '#d8432e' : '#a92a20', p: [.055 * s, -.25 + i * .085, -.2 + i * .02], r: [24, 0, 0], seg: 10 })); };
  return {
    legs: { make: k => { if (!sit) k.both(s => { k.cap(.032, .24, { c: Y, p: [.13 * s, .13, .02], seg: 8 }); [-32, 0, 32, 180].forEach(a => k.ball([.032, .024, .085], { c: Y, p: [.13 * s + sin(a * PI / 180) * .07, .024, .03 + cos(a * PI / 180) * .07], r: [0, a, 0], seg: 8 })); }); } },
    body: { p: [0, .22 + y, 0], make: k => {
      k.ball([.4, .36, .46], { c: A, c2: B, p: [0, .3, -.02], r: [-8, 0, 0], seg: 28 }); k.ball([.3, .27, .2], { c: '#ff9a62', c2: '#ffbf85', p: [0, .25, .27], seg: 20 });
      for (let i = 0; i < 9; i++) k.ball([.05, .03, .022], { c: '#ffb27a', p: [((i % 3) - 1) * .13 + (i > 5 ? .0 : .0), .16 + Math.floor(i / 3) * .11, .448 - abs((i % 3) - 1) * .035 - abs(Math.floor(i / 3) - .8) * .012], r: [-10, ((i % 3) - 1) * 24, 0], seg: 8 });
      [-30, -10, 10, 30].forEach((a, i) => k.at({ p: [0, .42, -.36], r: [0, a, 0] }, () => k.ball([.085, .28, .06], { c: i % 2 ? D2 : '#6e1a1c', c2: i % 2 ? '#e2503a' : '#b02c24', p: [0, .16, -.1], r: [-32, 0, 0], seg: 12 })));
      k.lathe([[.3, .36], [.26, .5], [.22, .66], [.2, .74], [0, .8]], { c: A, c2: B, p: [0, 0, .14], seg: 22 }); if (sit) k.ball([.44, .2, .48], { c: A, c2: B, p: [0, .14, -.02], seg: 22 }); } },
    wl: { in: 'body', p: [.37, .42, -.02], make: wing(1) }, wr: { in: 'body', p: [-.37, .42, -.02], make: wing(-1) },
    head: { in: 'body', p: [0, .82, .2], make: k => { k.ball(R, { c: '#e04a32', c2: '#f26a48', seg: 24 }); k.cone(.075, .17, { c: Y, c2: '#ffd25e', p: [0, -.02, .285], r: [94, 0, 0], s: [1.15, 1, .8], seg: 14, m: 'gloss' }); k.both(s => { k.ball([.042, .08, .036], { c: '#ff3b38', m: 'gloss', p: [.036 * s, -.15, .225], seg: 12 }); k.ball([.045, .028, .016], { c: '#ff9a86', p: [.15 * s, -.065, .17], r: [6, 42 * s, 0], seg: 10 }); });
      [[.14, .2, .06], [.04, .26, .085], [-.08, .235, .07]].forEach(([z, Y2, q]) => k.ball([.042, q * 1.3, q], { c: '#ff3b38', m: 'gloss', p: [0, Y2, z], seg: 14 })); } },
    eyes: { in: 'head', make: k => face(k, { R, nose: null, mouth: 'none', blush: null, el: 10, gap: 33, scale: 1.4 }) },
    shut: { in: 'head', make: k => face(k, { R, eyes: 'happy', nose: null, mouth: 'none', blush: null, el: 10, gap: 33, scale: 1.4 }) },
  };
};
/** 짚 둥지. R 반지름 (안쪽 바닥 y .16) */
function nest(k, R = .62) {
  const C = ['#d9a441', '#c08a30', '#f0c45c', '#a8752a', '#f7d77e'];
  k.lathe([[0, .02], [R * .72, .02], [R * .98, .12], [R * 1.04, .27], [R * .92, .36], [R * .78, .31], [R * .6, .18], [0, .14]], { c: '#8a5c22', c2: '#c8923a', seg: 30 });
  for (let i = 0; i < 118; i++) { const h = (i * .7548) % 1, a = i * 2.3999, f = (i * .5698) % 1, th = (-74 + h * 190) / 57.3, len = (30 + f * 24) / 57.3, tw = (f - .5) * 1.1, r = .115 + f * .02;
    const q = e => { const T = th + e * tw, Q = a + e * len, X = R * .95 + cos(T) * r * 1.05 - (sin(T) < -.3 ? .08 : 0); return [sin(Q) * X, .225 + sin(T) * r * 1.25, cos(Q) * X]; };
    k.tube([q(-.55), q(0), q(.55)], .018 + (i % 3) * .004, { c: C[i % 5], r2: .011, seg: 4, tseg: 4, caps: false }); }
  for (let i = 0; i < 12; i++) { const a = i * 2.4 + .4; k.at({ r: [0, a * 57.3, 0] }, () => k.tube([[0, .26, R * .96], [.05, .34, R * 1.14], [.02, .36 - (i % 3) * .06, R * 1.3]], .012, { c: C[(i + 2) % 5], r2: .006, seg: 4, tseg: 4, caps: false })); }
}
const egg = (k, o = {}) => k.lathe([[0, -.14], [.07, -.125], [.112, -.05], [.108, .02], [.075, .105], [.035, .145], [0, .152]], { c: o.c || '#ffe2c2', c2: '#fffaf2', m: 'gloss', seg: 18 });
/** 달걀 10개 자리: 뒤 3 · 가운데 4 · 앞 3 (다 보이게 뒤가 높음) */
const EGGS = [[-.27, .43, -.24], [0, .45, -.27], [.27, .43, -.24], [-.4, .355, -.02], [-.135, .375, -.03], [.135, .375, -.03], [.4, .355, -.02], [-.27, .3, .2], [0, .31, .22], [.27, .3, .2]];
const TILT = i => [(i * 37 % 11 - 5) * .03, 0, (i * 53 % 13 - 6) * .05];
/** 병아리 (가벼운 버전: 열 마리용). 발 = 원점, 키 약 .42 */
function chick(k, o = {}) {
  const c = { c: '#ffb41a', c2: '#ffe14c' }; if (!o.head) { k.ball([.14, .125, .145], { ...c, p: [0, .16, 0], seg: 14 }); k.cone(.05, .1, { ...c, p: [0, .19, -.14], r: [-60, 0, 0], seg: 8 }); k.both(s => { k.ball([.03, .07, .085], { c: '#ff9f10', c2: '#ffc72a', p: [.135 * s, .17, -.01], r: [16, 0, -14 * s], seg: 9 }); k.ball([.03, .012, .045], { c: '#ff7a14', p: [.055 * s, .012, .03], seg: 7 }); k.cyl(.01, .01, .06, { c: '#ff7a14', p: [.055 * s, .04, .01], seg: 5 }); }); }
  k.at({ p: o.head ? [0, 0, 0] : [0, .325, .03] }, () => { k.ball([.125, .118, .118], { ...c, seg: 16 }); k.cone(.03, .065, { c: '#ff7a14', c2: '#ff9a3c', p: [0, -.012, .135], r: [94, 0, 0], s: [1.2, 1, .7], seg: 8 }); k.both(s => { k.ball([.018, .025, .012], { c: 'black', m: 'gloss', p: [.05 * s, .02, .105], seg: 8 }); k.ball(.006, { c: '#ffffff', m: 'glow', p: [.055 * s, .03, .116], seg: 5 }); k.ball([.02, .012, .008], { c: '#ff8f6a', p: [.08 * s, -.022, .088], r: [0, 40 * s, 0], seg: 6 }); }); [-1, 0, 1].forEach(i => k.ball([.011, .035, .011], { ...c, p: [i * .022, .125, -.005], r: [-8, 0, -i * 28], seg: 6 })); });
}
const farmyard = (d, o = {}) => d.stage({ kind: 'farm', ...o });

const hen = [
  /* 1. A red hen has a nest. — 자랑스레 가슴을 펴고 지푸라기를 얹음. 모모는 울타리 뒤에서 빼꼼 */
  (d) => {
    farmyard(d, { fence: -.62, hay: true }); d.camera({ at: [.05, .82, 0], w: 4.4, h: 2.35, pitch: 7 });
    d.build(k => nest(k, .66), { p: [.62, 0, .32], delay: .16 }); const H = d.actor(HEN(), { p: [-.55, 0, .3], r: 42, delay: .22 });
    const m = d.momo({ p: [1.75, .1, -1.12], r: -24, pose: 'stand', look: [-.2, .8, .6], delay: .2 });
    const straw = d.build(k => { [-8, 0, 9].forEach((a, i) => k.cap(.014, .5, { c: ['#f7d77e', '#e0ab45', '#f0c45c'][i], r: [0, 0, 90 + a], seg: 6 })); }, { pop: 'none' }), base = [0, 0, 0]; H.j.head.add(straw.slot);
    d.story(6.5, (k) => {
      const go = d.seg(k, .2, .9) * (1 - d.seg(k, 1.9, 2.5)), drop = k > 1.45; // 몸을 숙여 둥지에 짚을 얹고, 다시 가슴을 폄
      H.j.body.rotation.x = go * .62; H.j.head.rotation.x = go * .35 - d.seg(k, 2.4, 2.9) * .16 + (k > 2.9 ? sin(k * 3) * .04 : 0); H.g.position.x = go * .1;
      if (!drop) { if (straw.slot.parent !== H.j.head) H.j.head.add(straw.slot); straw.slot.position.set(0, -.04, .36); straw.slot.rotation.set(0, 0, 0); straw.slot.scale.setScalar(k < .1 && d.t > 2 ? .001 + k * 10 : 1); }
      else { if (straw.slot.parent !== d.root) { d.root.attach(straw.slot); base[0] = straw.slot.position.x; base[1] = straw.slot.position.y; base[2] = straw.slot.position.z; } const f = d.seg(k, 1.45, 1.75); straw.slot.position.set(d.lerp(base[0], .4, f), d.lerp(base[1], .4, f * f), d.lerp(base[2], .5, f)); }
      const pr = d.seg(k, 2.5, 3) * (1 - d.seg(k, 5.9, 6.4)), fl = sin(k * 22) * .3 * d.seg(k, 2.6, 2.8) * (1 - d.seg(k, 3.5, 3.8)); H.j.wl.rotation.z = pr * .5 + fl; H.j.wr.rotation.z = -pr * .5 - fl; H.g.position.y = abs(sin(k * 11)) * .05 * d.seg(k, 2.6, 2.8) * (1 - d.seg(k, 3.5, 3.8)); H.j.body.scale.setScalar(1 + pr * .04);
      m.g.position.y = d.kf([0, -.62, .7, -.62, 1.3, 0, 5.9, 0, 6.5, -.62], k); m.look(k < 3 ? .3 : -.4, .7, .8);
    });
  },

  /* 2. Ten eggs are in the nest. — 달걀이 하나씩 통통 튀며 열까지 세기 */
  (d) => {
    farmyard(d, { hay: true }); d.camera({ at: [.08, .66, 0], w: 3.7, h: 2.0, pitch: 15 });
    d.build(k => nest(k, .74), { p: [0, 0, .22], delay: .14 }); const H = d.actor(HEN(), { p: [-1.2, 0, -.06], r: 48, delay: .2 }), m = d.momo({ p: [1.18, 0, -.02], r: -42, pose: 'sit', look: [0, .4, .3], delay: .2 });
    const hop = new Float32Array(10), S = { i: -1, on: 0 };
    d.swarm(k => egg(k), 10, (o, i) => { const e = EGGS[i], r = TILT(i); o.position.set(e[0], e[1] - .05 + hop[i] * .3, .22 + e[2]); o.rotation.set(r[0] - .2, 0, r[2] + sin(hop[i] * 3) * .25); const s = 1.12 + hop[i] * .1; o.scale.setScalar(s); }, { pop: 'grow', delay: .22 });
    const ring = d.glow([0, .5, .5], .75, '#fff2a8', 0); let cur = 0;
    d.story(9, (k) => { // 0.5초마다 하나
      const n = (k - .4) / .55; for (let i = 0; i < 10; i++) { const u = n - i; let h = u > 0 && u < 1 ? sin(u * PI) : 0; if (k > 6.4 && k < 7.6) h = max(h, max(0, sin((k - 6.4) * 9 - i * .5)) * .55); hop[i] = h; }
      cur = max(0, min(9, Math.floor(n))); const e = EGGS[cur], act = n > 0 && n < 10; ring.position.set(e[0], e[1] - .4 + hop[cur] * .3, e[2] + .05); ring.mat.opacity = act ? .16 * hop[cur] : 0;
      if (act) m.look(e[0] * 1.2, e[1] + hop[cur] * .5, .5 + e[2]); else m.look(null); H.j.head.rotation.x = act ? .28 + hop[cur] * -.18 : .05; H.j.head.rotation.y = act ? e[0] * .5 : 0; d.beat(k, 6.35, () => m.play('wave'));
      const f = k > 6.4 && k < 7.6 ? sin(k * 24) * .4 + .4 : 0; H.j.wl.rotation.z = f; H.j.wr.rotation.z = -f; });
  },

  /* 3. The hen sits and sits. — 해가 지고 달이 떠도 그대로 앉아 있는 암탉, 모모는 하품 */
  (d) => {
    farmyard(d, { noSun: true, time: 'golden' }); d.camera({ at: [.1, .84, 0], w: 4.4, h: 2.4, pitch: 5 });
    d.build(k => nest(k, .74), { p: [-.3, 0, .2], delay: .14 }); d.swarm(k => egg(k), 4, (o, i) => { o.position.set(-.3 + [-.46, -.2, .2, .46][i], .34, .2 + [.26, .42, .42, .26][i]); o.rotation.set(-.3, 0, [.5, .2, -.2, -.5][i]); }, { pop: 'grow', delay: .2 });
    const H = d.actor(HEN(true), { p: [-.3, .28, .14], r: 14, delay: .2 }), m = d.momo({ p: [1.3, 0, .1], r: -30, pose: 'stand', look: [-.2, .9, .6], delay: .2 });
    const st = d.build(k => { k.star(.1, .03, { c: '#ffe59a', m: 'glow' }); }, { p: [0, 0, -30], pop: 'none' }); st.visible = false;
    d.story(14, (k) => { // 낮 → 노을 → 밤 → 새벽 → 낮
      if (k < 3.2) d.mix('golden', 'sunset', d.seg(k, .3, 3)); else if (k < 6) d.mix('sunset', 'dusk', d.seg(k, 3.2, 5.6)); else if (k < 9.6) d.mix('dusk', 'nightfall', d.seg(k, 6, 7) * (1 - d.seg(k, 8.6, 9.6))); else if (k < 11.6) d.mix('dusk', 'sunset', d.seg(k, 9.6, 11.4)); else d.mix('sunset', 'golden', d.seg(k, 11.6, 13.6));
      const s = d.lin(k, 0, 5.2); if (k < 5.6) d.sky.sun(.46 + s * .22, .97 - s * s * .62, .085 + s * .035, ['#fff0a8', '#ffd070'][+(k > 2)], 1); else if (k > 10) { const r = d.seg(k, 10, 14); d.sky.sun(.46 - .22 * (1 - r), .35 + r * .62, .085 + .03 * (1 - r), '#ffe9a0', d.seg(k, 10, 11)); } else d.sky.sun(0, 0, 0);
      const mo = d.lin(k, 5, 10.6); if (mo > 0 && mo < 1) d.sky.moon(.36 + mo * .3, .3 + sin(mo * PI) * .56, .075, .55); else d.sky.moon(0, 0, 0);
      const b = sin(d.t * 2.1); H.j.body.scale.set(1 + b * .012, 1 + b * .018, 1 + b * .012); H.j.head.rotation.z = sin(d.t * .8) * .06; const zz = k > 5.4 && k < 10.4; H.sleep(zz); H.j.head.rotation.x = d.kf([5, 0, 6, .3, 9.8, .3, 10.6, -.06, 11, 0], k) + b * .02;
      const wig = d.kf([11, 0, 11.2, 1, 12, 1, 12.3, 0], k); H.g.rotation.y = 14 / 57.3 + sin(k * 14) * .08 * wig; H.j.wl.rotation.z = .3 * wig * abs(sin(k * 12)); H.j.wr.rotation.z = -.3 * wig * abs(sin(k * 12));
      d.beat(k, 2.0, () => m.play('yawn')); d.beat(k, 5.0, () => m.play('yawn')); d.beat(k, 6.8, () => m.pose('sleep')); d.beat(k, 10.4, () => m.pose('stand')); d.beat(k, .02, () => m.pose('stand')); });
  },

  /* 4. Peck, peck, peck! — 톡톡톡 금이 가고 껍데기가 들썩, 부리가 쏙 */
  (d) => {
    farmyard(d, { hay: false }); d.camera({ at: [.02, .66, 0], w: 3.5, h: 1.95, pitch: 14 });
    d.build(k => nest(k, .78), { p: [0, 0, .26], delay: .14 }); const Z = .26, H = d.actor(HEN(), { p: [-1.2, 0, -.36], r: 46, delay: .2 }), m = d.momo({ p: [1.2, 0, -.42], r: -38, pose: 'stand', look: [0, .5, .4], delay: .2 });
    const HATCH = { 4: 0, 8: 1, 5: 2, 7: 3 }, ids = [4, 8, 5, 7], rest = [0, 1, 2, 3, 6, 9], knock = (k, i) => { const p = (k - .3 - i * .22) % 1.35, b = p > 0 && p < .66 ? abs(sin(p / .22 * PI)) : 0; return k > .3 ? b : 0; };
    // 금 간 달걀 (아직 안 나온 여섯 개): 톡톡 흔들림
    d.swarm(k => { egg(k); const z = [[-.09, .03], [-.05, .055], [-.02, .02], [.015, .06], [.05, .02], [.09, .05]], q = ([x, y]) => [x, y, Math.sqrt(max(0, 1 - (x / .112) ** 2)) * (.109 - max(0, y) * .2) + .002]; k.tube(z.map(q), .0042, { c: '#a8744c', seg: 4, tseg: 16, caps: false }); k.tube([q(z[2]), q([-.015, -.03]), q([.01, -.055])], .0036, { c: '#a8744c', seg: 4, tseg: 6, caps: false }); }, 6, (o, i, t) => { const e = EGGS[rest[i]], b = knock((t * 1) % 20, i + 1); o.position.set(e[0], e[1] - .04 + b * .02, Z + e[2]); o.rotation.set(-.2, TILT(i)[2], TILT(rest[i])[2] + sin(t * 40 + i) * .1 * b); o.scale.setScalar(1.12); }, { pop: 'grow', delay: .22 });
    // 깨어나는 네 개: 아래 껍데기 + 위 뚜껑 + 병아리 머리
    const zig = (k, up) => { const g = new THREE.LatheGeometry((up ? [[.112, 0], [.108, .02], [.075, .105], [.035, .145], [0, .152]] : [[0, -.14], [.07, -.125], [.112, -.05], [.1125, 0]]).map(p => new THREE.Vector2(p[0], p[1])), 20), p = g.attributes.position, n = up ? 5 : 4, e = up ? 0 : 3; for (let i = 0; i <= 20; i++) { const v = i * n + e; p.setY(v, p.getY(v) + (i % 2 ? .034 : -.012)); } const b = g.clone(); b.index.array.reverse(); b.scale(.95, .97, .95); g.computeVertexNormals(); b.computeVertexNormals(); k.geo(g, { c: '#fff2e0', c2: '#fffaf2', m: 'gloss' }); k.geo(b, { c: '#f3cda6' }); };
    const st = new Float32Array(4), pk = new Float32Array(4), place = (o, i, y = 0) => { const e = EGGS[ids[i]]; o.position.set(e[0], e[1] - .02 + y, Z + e[2] + .02); o.rotation.set(-.12, 0, TILT(ids[i])[2] * .6 + sin(d.t * 40 + i) * .09 * pk[i] * (1 - st[i])); o.scale.setScalar(1.22); };
    d.swarm(k => zig(k, 0), 4, (o, i) => place(o, i), { pop: 'grow', delay: .22 });
    d.swarm(k => chick(k, { head: 1 }), 4, (o, i, t) => { place(o, i, -.09 + st[i] * .135 + pk[i] * .02); o.rotation.y = sin(t * 1.6 + i * 2) * .35 * st[i]; o.rotation.x = -.12 - pk[i] * .25 * (1 - st[i]); o.scale.setScalar(.95); }, { pop: 'grow', delay: .22 });
    d.swarm(k => zig(k, 1), 4, (o, i, t) => { place(o, i, st[i] * .235 + pk[i] * .035 * (1 - st[i])); o.rotation.z += st[i] * (i % 2 ? .3 : -.28) + sin(t * 2 + i) * .04 * st[i]; }, { pop: 'grow', delay: .22 });
    const bits = ids.map((e, i) => d.splash([EGGS[e][0], EGGS[e][1] + .05, Z + EGGS[e][2]], { n: 7, r: .4, h: .3, size: .5, c: '#fff2e0', c2: '#fffaf2' }));
    d.story(10, (k) => { for (let i = 0; i < 4; i++) { const t0 = 2.0 + i * .75; st[i] = d.back(d.lin(k, t0, t0 + .35)) * (1 - d.seg(k, 9.3, 9.9)); pk[i] = k < t0 ? knock(k, i) : knock(k, i) * .3; bits[i].fire(d.lin(k, t0, t0 + .7)); if (k > 1.98 + i * .75 && k < 2.02 + i * .75 + .1) S.last = i; }
      d.beat(k, 2.1, () => m.play('surprise')); d.beat(k, 5.2, () => m.play('wave')); const e = EGGS[ids[S.last]]; m.look(e[0], e[1] + .2, .7); H.j.head.rotation.x = .22 + sin(d.t * 3) * .05; H.j.head.rotation.y = e[0] * .7; const f = k > 2 && k < 5.5 ? .25 + .25 * sin(k * 20) : .05; H.j.wl.rotation.z = f; H.j.wr.rotation.z = -f; H.g.position.y = f > .06 ? abs(sin(k * 9)) * .04 : 0; });
    const S = { last: 0 };
  },

  /* 5. Ten little chicks! Yes! — 암탉을 앞세운 열 마리 행진, 맨 뒤에 모모 */
  (d) => {
    farmyard(d, { fence: -1.5, hay: false }); d.camera({ at: [0, .8, 0], w: 5.2, h: 2.5, pitch: 12 });
    const H = d.actor(HEN(), { p: [1.72, 0, .12], r: 24, delay: .1 }), m = d.momo({ p: [-1.78, 0, -.18], r: 30, pose: 'stand', delay: .15 });
    d.build(k => nest(k, .5), { p: [.1, 0, -.95], delay: .1 }); d.swarm(k => zigShell(k), 4, (o, i) => { o.position.set([-.14, .12, .3, -.45][i], [.3, .32, .1, .06][i], [-.95, -.9, -.4, -.5][i]); o.rotation.set(.4 * i, i, .5 - i * .4); }, { pop: 'grow', delay: .2 });
    // 두 줄로 물결치는 병아리 줄 (앞뒤로 어긋나 열 마리가 다 보임)
    const PX = i => 1.16 - i * .262, PZ = i => .42 + (i % 2 ? .3 : -.12) + sin(i * .7) * .05;
    d.swarm(k => chick(k), 10, (o, i, t) => { const k = t - .5 - i * .06, inn = d.seg(k, 0, 1.6), x = PX(i) - (1 - inn) * 1.4, walk = 1 - d.seg(t, 2.0 + i * .03, 2.4 + i * .03), cyc = max(0, t - 2.4) % 5, wave = cyc < 2.4 ? max(0, sin(cyc * 7 - i * .55)) : 0, hop = walk * abs(sin(t * 9 + i * 1.3)) * .05 + (t > 2.4 ? wave * .2 : 0); o.position.set(x, hop, PZ(i)); o.rotation.set(t > 2.4 ? -.1 * wave : 0, walk * 1.25 + (1 - walk) * (.42 + sin(t * 1.3 + i) * .2), sin(t * 9 + i) * .08 * walk); const s = (i % 3 === 0 ? 1.12 : 1.04) * min(1, max(.001, d.back(d.lin(t, .1 + i * .03, .5 + i * .03)))); o.scale.set(s * (1 + wave * -.04), s * (1 + wave * .06), s); });
    const CC = ['#ffd23f', '#ff8fb3', '#6cc6f2']; CC.forEach((c, j) => d.petals(8, c, { speed: .3 + j * .08, s: 1 }));
    d.story(5, (k) => { const y = k > .8 && k < 3.4, f = y ? sin(k * 24) * .5 + .6 : 0; H.j.wl.rotation.z = f; H.j.wr.rotation.z = -f; H.g.position.y = y ? abs(sin(k * 7)) * .12 : 0; H.j.head.rotation.x = y ? -.2 : sin(k * 3) * .05; d.beat(k, .9, () => m.play('happy')); d.beat(k, 3.1, () => m.play('happy')); if (k < .8) m.look(.4, .4, 1); else m.look(null); });
  },
];
function zigShell(k) { const g = new THREE.LatheGeometry([[0, -.12], [.075, -.105], [.125, -.03], [.128, .02]].map(p => new THREE.Vector2(...p)), 16), p = g.attributes.position; for (let i = 0; i <= 16; i++) p.setY(i * 4 + 3, .02 + (i % 2 ? .035 : -.01)); const b = g.clone(); b.index.array.reverse(); b.scale(.94, .97, .94); g.computeVertexNormals(); b.computeVertexNormals(); k.geo(g, { c: '#fff2e0', c2: '#fffaf2', m: 'gloss' }); k.geo(b, { c: '#f3cda6' }); }

export default { hat, hen };
