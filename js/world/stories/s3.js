/* 동화 디오라마: bug (깔개 위의 벌레) · ship (모모와 큰 배)  — 만드는 법은 ../diorama.js 맨 위 설명 */
import { THREE } from '../kit.js';
import { face } from '../critters.js';

const { sin, cos, PI, abs, max, min, pow, sign, floor, exp, sqrt } = Math, D = PI / 180;
const lerp = (a, b, t) => a + (b - a) * t, V3 = THREE.Vector3;

/** 표면에 딱 붙이기: n 방향이 ax 축('z' 얼굴 부품, 'y' 납작한 점)이 되는 {p, r} */
function stick(p, n, ax = 'z') {
  const v = new V3(...n).normalize(), q = new THREE.Quaternion();
  if (ax === 'z') q.setFromEuler(new THREE.Euler(-Math.asin(v.y), Math.atan2(v.x, v.z), 0, 'YXZ')); else q.setFromUnitVectors(new V3(0, 1, 0), v);
  const e = new THREE.Euler().setFromQuaternion(q); return { p, r: [e.x / D, e.y / D, e.z / D] };
}
/** 타원체 위의 점. az 좌우, el 상하 (도) */
const ell = (R, az, el, out = 1, ax) => { const a = az * D, e = el * D, d = [sin(a) * cos(e), sin(e), cos(a) * cos(e)]; return stick(d.map((v, i) => v * R[i] * out), d.map((v, i) => v / R[i]), ax); };

/* =========================================================
   1. 깔개 위의 벌레 — 늘 같은 거실, 빨간 깔개, 청록 컵
   ========================================================= */
/** 초록 벌레. 발 = 원점, 길이 약 1.2 (단어 카드 bug 와 같은 색). 앞다리 두 개는 팔처럼 씀 */
const BUG = (() => {
  const K = '#2c5a3a', R = [.35, .32, .3], S = [.45, .37, .53];
  const leg = (k, s, z, x) => { const f = [(.55 + x) * s, -.27, z * 1.5]; k.tube([[.25 * s, -.02, z], [(.47 + x * .6) * s, .1, z * 1.2], f], .042, { c: K, seg: 7, tseg: 7, caps: false }); k.ball([.06, .035, .075], { c: K, p: f, seg: 8 }); };
  const arm = s => k => { k.tube([[0, 0, 0], [.2 * s, .08, .06], [.31 * s, -.2, .12]], .042, { c: K, seg: 7, tseg: 7, caps: false }); k.ball([.06, .05, .07], { c: K, p: [.31 * s, -.21, .13], seg: 8 }); };
  return {
    body: { p: [0, .3, 0], make: k => {
      k.ball([.415, .3, .49], { c: '#b4e066', c2: '#e2f2a6', m: 'gloss', p: [0, 0, -.03], seg: 26 }); [-.24, -.06, .12].forEach(z => k.tube([-1, -.5, 0, .5, 1].map(a => { const q = sqrt(1 - ((z + .03) / .49) ** 2); return [sin(a) * .418 * q, -cos(a) * .302 * q, z]; }), .011, { c: '#86b848', m: 'gloss', seg: 5, tseg: 8, caps: false }));
      k.at({ p: [0, .07, -.03] }, () => { k.dome(S, { arc: 112, c: '#3fa83a', c2: '#a3e04a', m: 'gloss', seg: 30 }); k.at({ p: [0, S[1] * cos(112 * D), 0], s: [S[0] * .927, 1, S[2] * .927] }, () => k.ring(1, .035, { c: '#2f8a36', m: 'gloss', r: [90, 0, 0], s: [1, 1, .7], seg: 36, tseg: 6 })); k.tube([62, 90, 125, 160, 176].map(e => { const a = e * D; return [0, S[1] * sin(a) * 1.004, S[2] * cos(a) * 1.004]; }), .012, { c: K, m: 'gloss', seg: 5, tseg: 16, caps: false });
        [[38, 52, .1], [90, 44, .125], [142, 50, .1], [62, 14, .085], [122, 14, .085]].forEach(([az, el, r]) => k.both(s => { const q = ell(S, az * s, el, 1, 'y'); k.ball([r, .022, r], { c: '#ffe04a', m: 'gloss', ...q, seg: 12 }); })); });
    } },
    la: { in: 'body', shadow: false, make: k => { leg(k, 1, 0, .05); leg(k, -1, -.27, 0); } }, lb: { in: 'body', shadow: false, make: k => { leg(k, -1, 0, .05); leg(k, 1, -.27, 0); } },
    al: { in: 'body', p: [.24, -.03, .27], shadow: false, make: arm(1) }, ar: { in: 'body', p: [-.24, -.03, .27], shadow: false, make: arm(-1) },
    head: { in: 'body', p: [0, .14, .46], make: k => {
      k.ball(R, { c: '#4db045', c2: '#a8e05a', m: 'gloss', seg: 24 }); k.both(s => k.ball([.055, .034, .018], { c: '#ff9d9d', m: 'gloss', ...ell(R, 47 * s, -15, .985), seg: 10 }));
      k.at(ell(R, 0, -19, 1.0), () => { k.ball([.075, .055, .02], { c: '#8e2f3a', m: 'gloss', seg: 12 }); k.ball([.045, .022, .016], { c: '#ff8f98', m: 'gloss', p: [0, -.026, .01], seg: 8 }); k.ball([.082, .02, .024], { c: '#7fcc50', m: 'gloss', p: [0, .042, .0], seg: 10 }); });
    } },
    ant: { in: 'head', p: [0, .24, .02], shadow: false, make: k => k.both(s => { k.tube([[.11 * s, 0, 0], [.17 * s, .19, .03], [.29 * s, .29, .1]], .024, { c: K, m: 'gloss', seg: 7, tseg: 8, caps: false }); k.ball(.062, { c: '#ffb52e', m: 'gloss', p: [.3 * s, .3, .11], seg: 12 }); }) },
    eyes: { in: 'head', make: k => face(k, { R, eyes: 'big', eyeC: '#5a3a2a', nose: null, mouth: 'none', blush: null, scale: 1.45, gap: 27, el: 13 }) },
    shut: { in: 'head', make: k => face(k, { R, eyes: 'happy', nose: null, mouth: 'none', blush: null, scale: 1.6, gap: 27, el: 11 }) },
  };
})();
/** 세 발씩 번갈아 종종걸음. a = 세기 0~1 */
function scuttle(b, ph, a) {
  const j = b.j, s = sin(ph), c = cos(ph); j.la.position.set(0, max(0, c) * .06 * a, s * .09 * a); j.lb.position.set(0, max(0, -c) * .06 * a, -s * .09 * a);
  for (const s of [1, -1]) { const a = s > 0 ? j.al : j.ar; a.scale.setScalar(1); a.position.x = .24 * s; } j.al.rotation.set(-max(0, -c) * .35 * a, s * .3 * a, 0); j.ar.rotation.set(-max(0, c) * .35 * a, s * .3 * a, 0); j.body.position.y = j.body.rest.p.y + abs(sin(ph)) * .025 * a; j.body.rotation.z = s * .05 * a;
}
/** 몸을 일으켜 서기 0~1 (얼굴은 그대로 앞을 봄) */
function rear(b, u) { b.j.body.rotation.x = -u * 1.3; b.j.head.rotation.x = u * 1.22; if (u > .01) b.j.body.position.y = b.j.body.rest.p.y + u * .22; for (const l of [b.j.la, b.j.lb]) { l.rotation.x = u * 1.2; l.position.z -= u * .27; } }
/** 두 팔 들기 (일어섰을 때). s=1 왼팔 */
const armUp = (b, s, v) => { const a = b.j[s > 0 ? 'al' : 'ar']; a.rotation.set(-.35 * min(1, v), -s * v * .62, 0); a.scale.setScalar(1 + min(1, v) * .32); a.position.x = s * (.24 + .1 * min(1, v)); };
const feelers = (b, t, k = 1) => { b.j.ant.rotation.set(sin(t * 3.1) * .1 * k, 0, sin(t * 4.3) * .09 * k); };

/** 점박이 강아지 (단어 카드 pup 과 같은 색). pose 'sit'|'stand', 키 약 1.35 */
const PUP = (sit, hug) => {
  const A = '#ffdfae', A2 = '#ffeccb', W = '#fff8ec', B = '#b87340', E = '#a35f2f', R = [.41, .385, .375];
  const leg = (h, w = 1) => k => { k.cap(.085 * w, h, { c: A, c2: A2, p: [0, -h / 2 + .05, 0], seg: 12 }); k.ball([.1, .065, .125], { c: W, p: [0, -h + .075, .035], seg: 12 }); };
  const parts = {
    body: { make: k => {
      if (sit) {
        k.ball([.3, .38, .28], { c: A, c2: A2, p: [0, .36, -.05], r: [-14, 0, 0], seg: 22 }); k.ball([.21, .28, .17], { c: W, p: [0, .37, .1], r: [-10, 0, 0], seg: 16 }); k.ball([.17, .18, .11], { c: B, p: [.17, .43, -.2], seg: 14 });
        k.both(s => { k.ball([.135, .16, .21], { c: A, c2: A2, p: [.25 * s, .16, .03], seg: 14 }); k.ball([.085, .06, .13], { c: W, p: [.29 * s, .055, .22], seg: 10 }); });
      } else {
        k.ball([.28, .26, .43], { c: A, c2: A2, p: [0, .5, -.06], seg: 22 }); k.ball([.21, .17, .34], { c: W, p: [0, .415, -.02], seg: 14 }); k.ball([.18, .13, .17], { c: B, p: [.1, .66, -.2], r: [0, 0, -20], seg: 14 });
      }
      const n = sit ? [0, .665, .03] : [0, .69, .24]; k.at({ p: n, r: [sit ? 6 : 28, 0, 0] }, () => { k.ring(.205, .05, { c: '#e8352f', r: [90, 0, 0], seg: 24, tseg: 8 }); k.cyl(.065, .065, .03, { c: '#ffc21a', p: [0, -.09, .235], r: [80, 0, 0], seg: 14 }); });
    } },
    tail: { in: 'body', shadow: false, p: sit ? [0, .17, -.29] : [0, .6, -.45], make: k => { k.tube(sit ? [[0, 0, 0], [0, .06, -.16], [.02, .22, -.24], [.05, .36, -.2]] : [[0, 0, 0], [0, .12, -.12], [0, .28, -.15], [0, .4, -.08]], .062, { c: E, r2: .045, seg: 8, tseg: 9, caps: false }); k.ball(.07, { c: W, p: sit ? [.055, .38, -.19] : [0, .42, -.065], seg: 10 }); } },
    head: { in: 'body', p: sit ? [0, .98, .08] : [0, .9, .36], make: k => {
      k.ball(R, { c: A, c2: A2, seg: 26 }); { const q = ell(R, 26, 10, .86); k.ball([.165, .19, .07], { c: B, p: q.p, r: q.r, seg: 16 }); }
      k.ball([.19, .13, .16], { c: W, p: [0, -.115, .3], seg: 18 }); k.ball([.062, .046, .04], { c: '#3b2a2a', m: 'gloss', p: [0, -.045, .455], seg: 12 }); k.ball([.018, .01, .01], { c: '#ffffff', m: 'gloss', p: [.015, -.018, .488], seg: 6 });
      k.ball([.07, .06, .03], { c: '#8e2f3a', p: [0, -.205, .405], r: [28, 0, 0], seg: 12 }); k.ball([.045, .085, .022], { c: '#ff7d92', m: 'gloss', p: [0, -.25, .425], r: [10, 0, 0], seg: 12 });
      k.both(s => { k.ring(.042, .011, { c: '#3b2a2a', arc: 170, r: [18, 0, 185], p: [.042 * s, -.132, .447], seg: 10, tseg: 5 }); k.ball([.06, .037, .018], { c: '#ff9d9d', ...ell(R, 45 * s, -15, .985), seg: 10 }); });
    } },
    el: { in: 'head', p: [.34, .2, -.02], shadow: false, make: k => { k.ball([.075, .24, .13], { c: '#8f5026', c2: E, p: [.05, -.17, 0], r: [0, 0, 14], seg: 14 }); } }, er: { in: 'head', p: [-.34, .2, -.02], shadow: false, make: k => { k.ball([.075, .24, .13], { c: '#8f5026', c2: E, p: [-.05, -.17, 0], r: [0, 0, -14], seg: 14 }); } },
    eyes: { in: 'head', make: k => face(k, { R, nose: null, mouth: 'none', blush: null, scale: 1.45, gap: 25, el: 6 }) },
    shut: { in: 'head', make: k => face(k, { R, eyes: 'happy', nose: null, mouth: 'none', blush: null, scale: 1.4, gap: 25, el: 6 }) },
  };
  if (sit) { parts.fl = { in: 'body', p: [.13, .43, .16], make: leg(hug ? .6 : .46, hug ? 1.12 : 1) }; parts.fr = { in: 'body', p: [-.13, .43, .16], make: leg(hug ? .6 : .46, hug ? 1.12 : 1) }; if (hug) { parts.fl.p = [.3, .56, .12]; parts.fr.p = [-.24, .56, .1]; } }
  else { const pair = (h) => k => k.both(s => k.at({ p: [.17 * s, 0, 0] }, () => leg(h, 1.05)(k))); parts.ff = { in: 'body', p: [0, .38, .2], make: pair(.4) }; parts.bb = { in: 'body', p: [0, .38, -.3], make: pair(.4) }; }
  return parts;
};
/** 귀·꼬리 흔들기. v = 신남 0~1, up = 귀 쫑긋 */
function wag(p, t, v, up = 0) { p.j.tail.rotation.set(0, sin(t * (6 + v * 10)) * (.25 + v * .5), sin(t * (6 + v * 10)) * (.15 + v * .35)); const e = sin(t * 2.2) * .04 + up * .75 + v * .12 * sin(t * 11); p.j.el.rotation.z = e; p.j.er.rotation.z = -e; }

/** 청록 컵 + 노란 받침. 벽은 거의 곧은 비탈 (벌레가 뛰어오름) */
const CUPW = v => [.315 + .115 * v, .12 + .76 * v];
function cup(k) {
  k.lathe([[0, 0], [.3, 0], [.33, .03], [.56, .06], [.72, .12], [.72, .15], [.54, .1], [.32, .07], [0, .07]], { c: '#ffb01f', c2: '#ffdc5a', m: 'gloss', seg: 36 });
  const g = { m: 'gloss' }, T = '#12a59f', T2 = '#5fe0cf'; k.lathe([[0, .07], [.27, .07], [.302, .09], [.32, .15], [.374, .5], [.43, .88], [.43, .9]], { ...g, c: T, c2: T2, seg: 36 }); k.lathe([[.43, .9], [.4, .88], [.37, .7], [.36, .6]].reverse(), { ...g, c: '#0f8f8a', seg: 30 }); k.lathe([[.36, .6], [.37, .7], [.4, .88], [.43, .9]].reverse(), { ...g, c: '#d9f5ee', seg: 30 });
  k.ring(.425, .03, { ...g, c: '#ffdc5a', p: [0, .9, 0], r: [90, 0, 0], seg: 36, tseg: 8 }); k.cyl(.392, .392, .02, { ...g, c: '#9a5a30', p: [0, .8, 0], seg: 28 }); [[.1, .06, .1], [-.12, -.05, .08], [.02, -.17, .07]].forEach(([x, z, r]) => k.ball([r, .03, r], { ...g, c: '#fff0dc', p: [x, .815, z], seg: 10 }));
  k.tube([[-.38, .72, 0], [-.56, .76, 0], [-.66, .62, 0], [-.6, .42, 0], [-.35, .34, 0]], .052, { ...g, c: T, seg: 10, tseg: 20, caps: false });
  [[.3, 12, 0, '#ffdc5a', .04], [.55, 12, 15, '#ffffff', .05]].forEach(([v, n, o, c, r]) => { for (let i = 0; i < n; i++) { const a = (i * 360 / n + o) * D, [R, y] = CUPW(v); k.ball([r, .016, r], { ...g, c, ...stick([sin(a) * R, y, cos(a) * R], [sin(a), -.15, cos(a)], 'y'), seg: 10 }); } });
}
/** 폭신한 둥근 깔개: 두툼한 고리를 겹쳐 짠 모양 + 술 */
function rug(k, R = 1.45, Z = .64) {
  const C = ['#e8574a', '#ff7a66', '#fff0d2', '#fff7e4', '#ffc24a', '#fff0d2', '#e8574a', '#ff7a66', '#e8574a', '#ff7a66', '#ffc24a', '#fff0d2'], n = C.length, w = R / n;
  k.at({ s: [1, 1, Z] }, () => {
    k.cyl(R - .02, R, .04, { c: '#c9453b', p: [0, .02, 0], seg: 48 }); C.forEach((c, i) => { const r = R - w * (i + .5); if (r > .08) k.ring(r, w * .56, { c, p: [0, .036, 0], r: [90, 0, 0], s: [1, 1, .62], seg: 48, tseg: 6 }); }); k.ball([.09, .035, .09], { c: '#fff0d2', p: [0, .045, 0], seg: 12 });
    for (let i = 0; i < 44; i++) k.at({ r: [0, i * 360 / 44, 0] }, () => k.cap(.02, .17, { c: i % 2 ? '#fff0d2' : '#ffe0a8', p: [0, .02, R + .06], r: [90, 0, (i % 3 - 1) * 9], seg: 5 }));
    for (let i = 0; i < 20; i++) k.at({ r: [0, i * 18, 0] }, () => k.ball([.045, .016, .07], { c: i % 2 ? '#3fae9f' : '#e8574a', p: [0, .083, R - w * 3], seg: 8 }));
  });
}
/** 알록달록 고무공. 중심 = 원점 */
function toyBall(k, r = .38) {
  ['#ef4f45', '#fff6e6', '#ffc93a', '#fff6e6', '#3f9fe8', '#fff6e6'].forEach((c, i) => { const g = new THREE.SphereGeometry(r, 5, 18, i * PI / 3, PI / 3); k.geo(g, { c, m: 'gloss' }); }); k.both(s => k.ball([.075, .02, .075], { c: '#ef4f45', m: 'gloss', p: [0, r * .985 * s, 0], seg: 14 }));
}
/** 구불구불 피어오르는 김 두 줄 */
function steamCurl(d, p, h = .6) { [[-.09, 0, 1], [.11, .7, .8]].forEach(([x, ph, s]) => { const g = d.build(k => { const v = []; for (let i = 0; i <= 8; i++) { const u = i / 8; v.push([sin(u * 7 + ph) * (.03 + u * .05), u * h * s, 0]); } k.tube(v, .034, { c: '#ffffff', m: 'glass', r2: .008, seg: 8, tseg: 26, caps: false }); }, { p: [p[0] + x, p[1], p[2]], pop: 'none', shadow: false }); d.anim(t => { const u = (t * .32 + ph) % 1; g.position.y = u * .16; g.scale.set(1 + sin(t * 2 + ph * 5) * .5, .55 + .6 * sin(min(1, u * 1.1) * PI), 1); }); }); }
const living = (d, o = {}) => d.stage({ kind: 'room', window: 'left', sofa: [1.75, -1.18], lampX: 3.35, ...o });
/** 강아지 살림살이: 뼈다귀와 밥그릇 (늘 같은 자리) */
function pupThings(d, bone = true) {
  d.build(k => { k.lathe([[0, 0], [.27, 0], [.21, .16], [.18, .16], [.16, .1], [0, .1]], { c: '#4f8fdc', c2: '#7fb8f5', sharp: true, seg: 24 }); for (let i = 0; i < 14; i++) k.ball([.045, .04, .045], { c: i % 2 ? '#a8642f' : '#c98448', p: [cos(i * 2.4) * .1 * (i % 3) * .6, .13 + (i % 4) * .012, sin(i * 2.4) * .1 * (i % 3) * .6], seg: 7 });
    if (bone) k.at({ p: [.55, .06, .12], r: [0, 24, 0] }, () => { k.cap(.045, .4, { c: '#fff3dc', r: [0, 0, 90] }); k.both(s => k.both(q => k.ball(.068, { c: '#fff3dc', p: [.2 * s, 0, .05 * q], seg: 10 }))); }); }, { p: [-2.35, 0, -.85], delay: .2 });
}
/** 퐁퐁 떠오르는 하트 */
const loveUp = (d, p, n, r, h, size) => d.swarm(k => k.heart(.17, .06, { c: '#ff4f7c', c2: '#ff86aa', seg: 12, b: .024 }), n, (q, i, t) => { const u = (t * .26 + i / n) % 1; q.position.set(((i * .618 + .3) % 1 * 2 - 1) * r + sin(u * 5 + i) * .09, u * h, (i % 3 - 1) * .1); q.rotation.set(0, sin(t * 2 + i) * .4, sin(t * 1.6 + i) * .22); q.scale.setScalar(max(.001, size * (.75 + (i % 3) * .2) * d.back(min(1, u * 6)) * (1 - d.seg(u, .75, 1)))); }, { p, shadow: false });
/** 색종이: 여러 색이 팔랑팔랑 */
const confetti = (d, n = 9) => ['#ffc21a', '#ff6f9c', '#3fa9f0'].forEach((c, j) => d.swarm(k => k.box(.1, .062, .008, { c, m: 'gloss', b: 0 }), n, (q, i, t) => { const a = i * 3 + j, u = (t * (.16 + (a % 4) * .015) + a * .618) % 1; q.position.set(((a * .381) % 1 * 2 - 1) * 2.3 + sin(t * 1.4 + a) * .12, 2.3 - u * 2.25, -.7 + ((a * .277) % 1) * 1.2); q.rotation.set(t * 2.2 + a, t * 1.3 + a, a); q.scale.setScalar(max(.001, sin(u * PI) ** .4)); }, { shadow: false }));

const bug = [
  /* 1. A bug is on a rug. — 폭신한 깔개를 한 바퀴 돌고 한가운데서 손 인사 */
  (d) => {
    living(d); d.camera({ at: [0, .54, .12], w: 3.7, h: 2.1, pitch: 16 }); pupThings(d, false);
    d.build(k => rug(k, 1.5, .66), { p: [0, 0, .12], shadow: false, delay: .08 }); d.build(k => toyBall(k, .3), { p: [-1.75, .3, -.35], r: [30, 20, 40], delay: .2 });
    const b = d.actor(BUG, { p: [0, .075, .15], s: .78, delay: .2 }), g = b.g; d.motes(12);
    d.story(9.5, (k, u, dt) => {
      const go = d.lin(k, .2, 3.9), a = go * 2 * PI, run = d.seg(k, .15, .4) * (1 - d.seg(k, 3.7, 3.95)); g.position.set(sin(a) * .78, 0, (cos(a) - 1) * -.02 + (cos(a) - 1) * .2 + .06);
      let y = PI / 2 - a; const face = d.seg(k, 3.8, 4.25); y = go >= 1 ? lerp(PI / 2 - 2 * PI, -2 * PI + .12, face) : go <= 0 ? .12 + PI / 2 * d.seg(k, 0, .2) : y; if (k > 9.2) y = -2 * PI + .12; g.rotation.y = y;
      scuttle(b, d.t * 19, run); const up = d.back(d.lin(k, 4.4, 4.8)) * (1 - d.seg(k, 7.4, 7.9)); rear(b, up * .85); if (up > .01) { armUp(b, -1, up * (1.35 + sin(d.t * 11) * .4)); armUp(b, 1, up * .25); }
      b.j.head.rotation.z = up * sin(d.t * 2.6) * .13 + (k > 8 ? sin(k * 4) * .08 : 0); b.j.head.rotation.y = run * .35; g.position.y = (k > 4.3 && k < 5.1 ? sin(d.lin(k, 4.3, 5.1) * PI) * .16 : 0); feelers(b, d.t, 1 + run);
    });
  },

  /* 2. Up, up, up! The bug runs up a cup. — 컵 벽을 세 번에 나눠 다다다! 꼭대기에서 만세 */
  (d) => {
    const TY = .62, S = 1.14, C = [-.22, TY + .035, .1], AZ = 68 * D; living(d, { table: [0, .1, 3.5, TY], sofa: null }); const cam = d.camera({ at: [.02, 1.3, .1], w: 3.1, h: 1.76, pitch: 8 });
    d.build(k => { k.cyl(1.02, 1.05, .03, { c: '#fff6e8', p: [0, .015, 0], s: [1, 1, .72], seg: 40 }); for (let i = 0; i < 28; i++) k.at({ r: [0, i * 360 / 28, 0] }, () => 0); for (let i = 0; i < 30; i++) { const a = i * 12 * D; k.ball([.085, .016, .085], { c: i % 2 ? '#ff9db0' : '#fff6e8', p: [cos(a) * 1.04, .015, sin(a) * .75], seg: 10 }); } }, { p: [C[0], TY, C[2]], delay: .1 }); // 레이스 받침 천
    d.build(k => { // 쿠키 접시 · 각설탕 · 숟가락
      k.at({ p: [-1.12, 0, -.28] }, () => { k.lathe([[0, 0], [.22, 0], [.4, .07], [.4, .09], [.22, .035], [0, .035]], { c: '#8fc4f0', c2: '#f4fbff', m: 'gloss', seg: 28 }); [[-.12, .08, .06, 0], [.14, .08, .02, 40], [0, .135, -.02, 80]].forEach(([x, y, z, r]) => k.at({ p: [x, y, z], r: [x * 30, r, 6] }, () => { k.cyl(.165, .175, .055, { c: '#c98a48', c2: '#e8b56e', seg: 18 }); for (let i = 0; i < 6; i++) k.ball([.03, .02, .03], { c: '#5f3520', p: [cos(i * 2.4) * .1, .03, sin(i * 2.4) * .09], seg: 7 }); })); });
      [[1.12, .07, .1, 12], [1.28, .07, -.02, -20], [1.18, .2, .03, 34]].forEach(([x, y, z, r]) => k.box(.135, .13, .135, { c: '#ffffff', p: [x, y, z], r: [0, r, 0], b: .025 }));
      k.at({ p: [.98, .025, .56], r: [0, 14, 0] }, () => { k.cap(.022, .46, { c: '#ffd25e', m: 'gloss', r: [0, 0, 90], seg: 8 }); k.ball([.1, .025, .068], { c: '#ffd25e', m: 'gloss', p: [-.28, .0, 0], seg: 14 }); }); }, { p: [0, TY, 0], delay: .16 });
    d.build(k => cup(k), { p: C, s: S, delay: .12 }); steamCurl(d, [C[0] - .1, C[1] + .86 * S, C[2] - .05], .62);
    const b = d.actor(BUG, { p: C, s: .54, delay: .24 }), g = b.g, X = new V3(), Y = new V3(), Z = new V3(), M = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, .12, 0)), qh = new THREE.Quaternion(), qg = new THREE.Quaternion(), eh = new THREE.Euler(), P = [0, 0, 0], out = new V3(sin(AZ), 0, cos(AZ));
    const wall = v => { const [r, y] = CUPW(v); return [out.x * (r + .01) * S, y * S, out.z * (r + .01) * S]; }; { Y.set(out.x, -.15, out.z).normalize(); Z.set(out.x * .15, 1, out.z * .15).normalize(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z); qa.setFromRotationMatrix(M); }
    // 달린 자리에 남는 속도 줄
    const q0 = { v: 0, on: 0 }; d.swarm(k => k.lathe([[0, -.24], [.022, -.05], [.026, .1], [0, .2]], { c: '#ffffff', m: 'glow', seg: 7 }), 3, (o, i, t) => { const [x, y, z] = wall(max(0, q0.v - .36)); const s = (i - 1) * .16; o.position.set(x + cos(AZ) * s + out.x * .1, y - .05 + abs(i - 1) * -.05 + sin(t * 30 + i) * .02, z - sin(AZ) * s + out.z * .1); o.rotation.z = -.12; o.scale.setScalar(max(.001, q0.on * (i === 1 ? 1 : .7))); }, { p: C, shadow: false });
    const spk = { on: 0 }; d.sparkle([C[0] + .3, C[1] + 1.42, C[2] + .1], .62, 8, '#fff0a0', { k: () => spk.on, size: .8 });
    const rim = [sin(.6) * .4 * S, .925 * S, cos(.6) * .4 * S];
    d.story(9, (k) => {
      const v = .27 + .22 * d.seg(k, .5, 1.35) + .22 * d.seg(k, 1.85, 2.7) + .22 * d.seg(k, 3.2, 4.05), dash = max(d.seg(k, .45, .6) * (1 - d.seg(k, 1.25, 1.4)), d.seg(k, 1.8, 1.95) * (1 - d.seg(k, 2.6, 2.75)), d.seg(k, 3.15, 3.3) * (1 - d.seg(k, 3.95, 4.1))), hop = d.lin(k, 4.4, 4.9), off = d.lin(k, 7.7, 8.3);
      const wide = d.seg(k, 3.9, 4.6) * (1 - d.seg(k, 8, 8.8)); cam.at[1] = lerp(1.3, 1.6, wide); cam.h = lerp(1.76, 2.24, wide); // 꼭대기에 오르면 카메라도 따라 올라감
      q0.v = v; q0.on = dash; const w = wall(v); scuttle(b, d.t * 26, k < 4.3 ? .18 + dash * .82 : 0); let q = 0;
      if (off > 0) { d.arc(rim, wall(.27), .35, off, P); q = 1 - off; g.quaternion.copy(qa).slerp(qb, 1 - d.seg(k, 7.9, 8.3)); } else if (hop > 0) { d.arc(w, rim, .22, hop, P); q = d.seg(k, 4.5, 4.9); g.quaternion.copy(qa).slerp(qb, d.seg(k, 4.4, 4.85)); } else { P[0] = w[0]; P[1] = w[1]; P[2] = w[2]; g.quaternion.copy(qa); }
      g.position.set(...P); const ch = d.seg(k, 4.9, 5.2) * (1 - d.seg(k, 7.3, 7.7)); g.position.y += ch * abs(sin((k - 4.9) * 6.5)) * .06; spk.on = ch;
      rear(b, q * .9); if (q > .05) { armUp(b, 1, q * (1.2 + sin(d.t * 10) * .25 * ch)); armUp(b, -1, q * (1.2 - sin(d.t * 10) * .25 * ch)); }
      const climb = 1 - q; b.j.head.rotation.z = (1 - climb) * sin(d.t * 3) * .1; if (climb > 0) { qh.setFromEuler(eh.set(-.3 - dash * .16 + sin(d.t * 26) * .03 * dash, -.42, -.1)); qg.copy(g.quaternion).multiply(b.j.body.quaternion).invert().multiply(qh); b.j.head.quaternion.slerp(qg, climb); } // 매달려서도 얼굴은 우리 쪽 const pant = climb * (1 - dash); b.j.body.scale.setScalar(1 + pant * .035 * sin(d.t * 13)); feelers(b, d.t, 1 + dash * 1.5);
    });
  },

  /* 3. A pup sees the bug. — 컵 위의 벌레와 눈이 딱! 강아지 귀가 쫑긋, 코를 킁킁 */
  (d) => {
    const TY = .34, C = [-.86, TY, .16]; living(d, { table: [-.95, .12, 1.75, TY] }); d.camera({ at: [.12, .88, 0], w: 4.1, h: 2.3, pitch: 7 }); d.build(k => rug(k, 1.35, .6), { p: [.75, 0, .2], shadow: false, delay: .06 });
    d.build(k => cup(k), { p: C, s: .84, delay: .14 }); const b = d.actor(BUG, { p: [C[0] + .12, TY + .77, C[2] + .1], r: 52, s: .47, delay: .24 }), p = d.actor(PUP(true), { p: [.36, .06, .22], r: -47, s: .93, delay: .18 }), m = d.momo({ p: [1.45, .05, -.2], r: -38, pose: 'sit', look: [-.7, 1.3, .3], delay: .2 });
    d.motes(10); const H = p.j.head;
    d.story(8, (k) => {
      const see = d.seg(k, .3, .6), near = d.seg(k, 2.2, 3.0) * (1 - d.seg(k, 6.9, 7.6)), pop = k > .35 && k < .95 ? sin(d.lin(k, .35, .95) * PI) : 0, sn = near * sin(d.t * 17) * .03;
      p.j.body.rotation.x = near * .17; p.g.position.y = pop * .1; H.rotation.x = lerp(.15, -.24, see) - near * .02 + sn; H.rotation.y = lerp(.5, -.36, see) * (1 - d.seg(k, 7.6, 8)) + .5 * d.seg(k, 7.6, 8); H.rotation.z = d.kf([1.1, 0, 1.5, .24, 2.1, .24, 2.5, -.05, 3.6, -.05, 4.1, -.26, 5.2, -.26, 5.7, .1, 6.8, 0], k); wag(p, d.t, see * .9, pop * .9 + near * .12);
      const wv = d.seg(k, 3.2, 3.6) * (1 - d.seg(k, 6.2, 6.7)); scuttle(b, 0, 0); rear(b, .25 + wv * .6); armUp(b, 1, .3 + wv * (1.1 + sin(d.t * 12) * .4)); armUp(b, -1, .2 + wv * .3); b.j.head.rotation.y = sin(d.t * 1.1) * .06 - .18; b.j.head.rotation.z = wv * sin(d.t * 3) * .12; feelers(b, d.t, 1 + wv); b.g.position.y = k > .9 && k < 1.4 ? sin(d.lin(k, .9, 1.4) * PI) * .1 : 0;
      d.beat(k, 5.2, () => m.play('wave'));
    });
  },

  /* 4. The pup and the bug have fun. — 벌레가 공 위에서 데굴데굴, 강아지는 코로 통! */
  (d) => {
    living(d); d.camera({ at: [.08, .88, 0], w: 4.3, h: 2.42, pitch: 9 }); pupThings(d); d.build(k => rug(k, 1.75, .56), { p: [.05, 0, .16], shadow: false, delay: .06 });
    const r = .37, B = d.build(k => toyBall(k, r), { p: [0, r + .06, .3], delay: .16 }), b = d.actor(BUG, { p: [0, r * 2 + .06, .3], r: -58, s: .54, delay: .24 }), p = d.actor(PUP(false), { p: [-.85, .06, .16], r: 58, s: .98, delay: .18 }); confetti(d);
    const T = 5; let rot = 0, lx = 0;
    d.story(T, (k) => {
      // 0: 코로 통 → 오른쪽으로 굴러감 → 되돌아옴
      const u = k / T, x = -.02 + 1.2 * sin(u * PI) ** .9, air = k < .8 ? sin(k / .8 * PI) : 0, H = p.j.head; if (dtOk(k)) rot -= (x - lx) / r; lx = x; B.position.set(x, air * .16, 0); B.rotation.z = rot; B.rotation.x = .3;
      const fly = k < 1 ? sin(k * PI) : 0, spin = d.seg(k, .1, .9); b.g.position.set(x, air * .16 + fly * .2, 0); b.g.rotation.y = (-58 + 66 * sin(spin * PI)) * D; const v = cos(u * PI); scuttle(b, d.t * 24, k > .95 ? 1 : .2); rear(b, fly * .8 + .16); if (k > .95) b.j.body.rotation.z = -v * .12; else { armUp(b, 1, 1.3 * fly); armUp(b, -1, 1.3 * fly); } feelers(b, d.t, 2);
      // 강아지: 깡충깡충 따라가다 엎드려 놀자! 하고 다시 코로 통
      const run = d.seg(k, .5, .9) * (1 - d.seg(k, 2.5, 2.8)), bow = d.seg(k, 2.8, 3.1) * (1 - d.seg(k, 4.2, 4.5)), ph = k * 9, hop = abs(sin(ph)); p.g.position.set(.34 * d.seg(k, .5, 1.6) * (1 - d.seg(k, 2.0, 2.9)), hop * .2 * run + (k > 4.55 ? sin(d.lin(k, 4.55, 5) * PI) * .05 : 0), 0); p.j.body.rotation.x = run * sin(ph * 2 + .6) * -.16 + bow * .3; p.j.body.position.y = -bow * .02;
      p.j.ff.rotation.x = run * (sin(ph * 2) * .7 - .2) - bow * 1.1; p.j.bb.rotation.x = run * -sin(ph * 2) * .7 - bow * .3; H.rotation.x = -.12 - bow * .5 + d.kf([0, -.35, .35, .1, 4.4, .12, 4.75, .32, 5, -.35], k); H.rotation.z = sin(d.t * 4) * .1 * (1 - run); wag(p, d.t, 1, hop * run * .9);
    });
    function dtOk(k) { return k > .02; }
  },

  /* 5. Hug! The bug and the pup are pals. — 품에 꼬옥, 하트가 퐁퐁. 모모는 흐뭇하게 손 흔들기 */
  (d) => {
    living(d); d.camera({ at: [.3, .8, 0], w: 3.7, h: 2.08, pitch: 6 }); d.build(k => rug(k, 1.55, .6), { p: [.2, 0, .14], shadow: false, delay: .06 }); d.build(k => toyBall(k, .3), { p: [-1.45, .3, -.2], r: [30, 20, 40], delay: .2 });
    const p = d.actor(PUP(true, true), { p: [-.22, .06, .1], r: 8, s: 1.12, delay: .16 }), b = d.actor(BUG, { p: [.0, .07, .52], r: 6, s: .54, delay: .26 }), m = d.momo({ p: [1.3, .05, -.02], r: -28, pose: 'sit', look: [-.1, .8, .7], delay: .2 });
    p.sleep(true); b.sleep(true); loveUp(d, [-.15, 1.1, .1], 9, .95, 1.0, 1.35);
    d.story(6, (k) => {
      const sq = d.seg(k, .3, .9) * (1 - d.seg(k, 2.6, 3.2)) + d.seg(k, 3.6, 4.1) * (1 - d.seg(k, 5.2, 5.8)), sw = sin(d.t * 2.1); // 두 번 꼬옥
      p.j.fl.rotation.set(-.98 - sq * .06, 0, -.1 - sq * .14); p.j.fr.rotation.set(-.84 - sq * .06, 0, .3 + sq * .12); p.g.rotation.z = sw * .05; p.j.head.rotation.set(-.06 + sq * .07, .1, .3 + sq * .05 + sw * .03); p.j.head.position.set(-.13, p.j.head.rest.p.y + .03, p.j.head.rest.p.z); wag(p, d.t, .6 + sq * .4);
      scuttle(b, 0, 0); rear(b, 1); b.g.position.set(-sw * .02, sq * .03, -sq * .035); b.g.rotation.z = sw * .05 + .06; b.j.body.scale.set(1 + sq * .05, 1, 1 - sq * .03); b.j.head.rotation.z = .1 + sq * .08; armUp(b, 1, .75 + sq * .3); armUp(b, -1, .75 + sq * .3); feelers(b, d.t);
      d.beat(k, 1.4, () => m.play('wave'));
    });
  },
];

/* =========================================================
   2. 모모와 큰 배 — 늘 같은 배 (파란 몸, 빨간 굴뚝, 웃는 얼굴)
   ========================================================= */
/** 배 둘레선. u>0 앞(+X)은 둥글게 모이고 뒤는 뭉툭 */
const ring = (L, B, W, y, sh = 0, n = 44) => { const v = []; for (let j = 0; j < n; j++) v.push(hullP(j / n * 2 * PI, L, B, W, y, sh)); return v; };
const hullP = (a, L, B, W, y, sh = 0) => { const u = cos(a), w = u > 0 ? pow(1 - pow(u, 2.5), .72) : pow(1 - pow(-u, 5), .5); return [u > 0 ? u * L : u * B, y + sh * max(0, u) ** 2, sign(sin(a)) * (abs(sin(a)) < 1e-6 ? 0 : w) * W]; };
/** 둘레선 여러 줄을 잇는 껍질 (아래→위) */
function shellGeo(rows) { const n = rows[0].length, pos = rows.flat(2), idx = []; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const p = j * n + i, q = j * n + (i + 1) % n; idx.push(p, p + n, q, q, p + n, q + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const DECK = .98; // 갑판 높이 (배 좌표)
const H0 = [1.95, 1.75, .78, .1], H1 = [2.3, 1.9, .95, .98]; // 파란 몸통 아래·위 [앞, 뒤, 폭, 높이]
/** 몸통 겉면의 점과 방향. a 둘레 각(라디안), v 높이 0~1 */
function onHull(a, v) { const f = (A, V) => { const p = hullP(A, H0[0], H0[1], H0[2], H0[3]), q = hullP(A, H1[0], H1[1], H1[2], H1[3], .3); return new V3(...p).lerp(new V3(...q), V); }, P = f(a, v), n = new V3().crossVectors(f(a, v + .02).sub(P), f(a + .02, v).sub(P)).normalize(); return stick(P.toArray(), n.toArray()); }
/** 큰 배. 물 = y 0, 앞 = +X, 길이 약 4.4, 키 약 3.1. 얼굴은 뱃머리 */
const SHIP = (o = {}) => {
  const G = { m: 'gloss' }, W = '#fff8ec', A = .5, V = .66, F = -.62; // F = 얼굴 중심 (늘 보이는 왼쪽 뱃전 쪽으로 돌려 둠)
  const eye = (k, s, fn) => k.at(onHull(F + A * s, V), () => fn(k));
  return {
    hull: { make: k => {
      k.geo(shellGeo([ring(1.75, 1.6, .66, -.42), ring(1.95, 1.75, .78, .1)]), { ...G, c: '#b52a2a', c2: '#ec4a3e' }); const mid = (t) => ring(lerp(H0[0], H1[0], t), lerp(H0[1], H1[1], t), lerp(H0[2], H1[2], t), lerp(H0[3], H1[3], t), .3 * t);
      k.geo(shellGeo([mid(.0), mid(.05), mid(.1)]), { ...G, c: W }); k.geo(shellGeo([mid(.1), mid(.4), mid(.7), mid(1)]), { ...G, c: '#2f78dc', c2: '#62b0fa' });
      k.geo(shellGeo([ring(2.3, 1.9, .95, .97, .3), ring(2.37, 1.95, 1.0, .99, .3), ring(2.38, 1.96, 1.01, 1.1, .32), ring(2.31, 1.9, .95, 1.13, .32), ring(2.24, 1.84, .89, 1.1, .32), ring(2.2, 1.82, .87, .95, .28)]), { ...G, c: W }); k.geo(shellGeo([ring(2.24, 1.85, .9, .97, .27), ring(.01, .01, .01, 1.0)]), { c: '#d29a62' });
      // 선실 3층
      k.box(2.35, .5, 1.24, { c: '#fff0d8', c2: W, p: [-.42, 1.24, 0], b: .12 }); k.box(1.72, .42, 1.0, { c: '#fff0d8', c2: W, p: [-.42, 1.68, 0], b: .1 }); k.box(.72, .44, .92, { c: '#fff0d8', c2: W, p: [.1, 2.08, 0], b: .1 }); [[2.42, 1.3, 1.49, -.42], [1.8, 1.06, 1.885, -.42], [.82, 1.0, 2.3, .1]].forEach(([a, b, y, x]) => k.box(a, .06, b, { c: '#ff6f5c', p: [x, y, 0], b: .025 }));
      k.both(s => { for (let i = 0; i < 6; i++) k.box(.24, .2, .03, { ...G, c: '#2f86d8', c2: '#9fe0ff', p: [-1.38 + i * .38, 1.26, .62 * s], b: .02 }); for (let i = 0; i < 4; i++) k.box(.24, .17, .03, { ...G, c: '#2f86d8', c2: '#9fe0ff', p: [-1.02 + i * .38, 1.69, .5 * s], b: .02 }); k.box(.46, .19, .03, { ...G, c: '#2f86d8', c2: '#9fe0ff', p: [.1, 2.1, .46 * s], b: .03 });
        [2.02, 2.32, 2.6].forEach((a) => k.at(onHull(a * s - .28 * s, .6), () => { k.ring(.1, .03, { ...G, c: '#ffd23f', seg: 18, tseg: 6 }); k.ball([.09, .09, .025], { ...G, c: '#9fe0ff', seg: 12 }); }));
        k.at({ p: [-1.25, 1.62, .54 * s] }, () => { k.ball([.3, .1, .12], { c: '#ff9a3c', c2: '#ffc06a', seg: 12 }); k.box(.56, .03, .2, { c: W, p: [0, .07, 0], b: .012, seg: 1 }); }); k.at({ p: [.63, 1.24, .626 * s] }, () => { for (let i = 0; i < 8; i++) k.ring(.115, .036, { c: i % 2 ? '#ffffff' : '#ef4f45', arc: 45, r: [0, 0, i * 45], seg: 5, tseg: 6 }); }); });
      k.box(.03, .18, .7, { ...G, c: '#2f86d8', c2: '#9fe0ff', p: [.462, 2.1, 0], b: .02 }); [-.36, 0, .36].forEach(z => k.box(.03, .2, .22, { ...G, c: '#2f86d8', c2: '#9fe0ff', p: [.75, 1.26, z], b: .02 }));
      // 뱃머리 난간 · 돛대 · 만국기
      const rail = [-1.0, -.8, -.6, -.4, -.2, 0, .2, .4, .6, .8, 1.0].map(a => hullP(a, 2.28, 1.9, .93, 1.12, .32)); k.tube(rail.map(p => [p[0], p[1] + .26, p[2]]), .02, { c: '#ffd25e', seg: 6, tseg: 36 }); rail.forEach(p => k.cyl(.013, .013, .26, { c: W, p: [p[0], p[1] + .13, p[2]], seg: 5 }));
      const F0 = [[1.25, 2.55, 0], [.1, 2.74, 0], [-1.75, 1.9, 0]]; k.cyl(.02, .028, 1.55, { c: '#a9693d', p: [1.25, 1.8, 0], seg: 8 }); k.ball(.045, { c: 'gold', p: [1.25, 2.6, 0], seg: 8 }); k.cyl(.018, .018, .5, { c: '#a9693d', p: [.1, 2.52, 0], seg: 6 }); k.cyl(.02, .024, .95, { c: '#a9693d', p: [-1.75, 1.45, 0], seg: 6 }); const bow = [2.2, 1.55, 0], pts = [bow, ...F0];
      for (let j = o.open ? 1 : 0; j < 3; j++) { const a = pts[j], b = pts[j + 1], q = u => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - .18 * 4 * u * (1 - u) * (j ? 1 : .6), 0], n = [5, 5, 8][j]; k.tube([q(0), q(.25), q(.5), q(.75), q(1)], .008, { c: W, seg: 4, tseg: 12, caps: false }); for (let i = 0; i < n; i++) { const p = q((i + .5) / n); k.slab([[-.075, 0], [.075, 0], [0, -.16]], .016, { c: ['#ef4f45', '#ffd23f', '#3fae9f', '#ff8fb3', '#6cc6f2'][(i + j * 2) % 5], p, b: 0 }); } }
      // 볼 · 입
      k.both(s => k.at(onHull(F + (A + .2) * s, .4), () => k.ball([.13, .08, .02], { ...G, c: '#ff8fa0', seg: 14 }))); const sm = [-.3, -.2, -.1, 0, .1, .2, .3].map(a => { const q = onHull(F + a, .26 + .16 * (a / .3) ** 2); return q.p; }); k.tube(sm.map((p, i) => [p[0] + .012, p[1], p[2] - .012]), .026, { ...G, c: '#16356e', seg: 7, tseg: 22 });
    } },
    stack: { in: 'hull', p: [-.82, 1.9, 0], make: k => [0, .62].forEach((x, i) => k.at({ p: [x - .35, 0, 0], r: [0, 0, 6], s: i ? .92 : 1 }, () => { k.cyl(.2, .22, .85, { ...G, c: '#d8322c', c2: '#ff6050', p: [0, .4, 0], seg: 20 }); k.cyl(.214, .216, .2, { ...G, c: '#fff8ec', p: [0, .46, 0], seg: 20 }); k.cyl(.225, .212, .15, { ...G, c: '#2c3a5c', p: [0, .8, 0], seg: 20 }); k.cyl(.15, .15, .01, { c: '#1c2540', p: [0, .878, 0], seg: 14 }); k.both(s => k.heart(.17, .03, { c: '#ff5f86', p: [0, .46, .215 * s], r: [0, s < 0 ? 180 : 0, 0], b: .008, seg: 5 })); })) },
    eyes: { in: 'hull', make: k => k.both(s => eye(k, s, k => { k.ball([.2, .24, .05], { ...G, c: '#ffffff', seg: 20 }); k.ball([.125, .165, .05], { ...G, c: '#2b2530', p: [.02 * -s, -.01, .02], seg: 16 }); k.ball(.048, { c: '#ffffff', m: 'glow', p: [.03, .07, .068], seg: 8 }); k.ball(.024, { c: '#ffffff', m: 'glow', p: [-.045, -.06, .066], seg: 6 }); })) },
    shut: { in: 'hull', make: k => k.both(s => eye(k, s, k => k.ring(.15, .03, { ...G, c: '#16356e', arc: 180, p: [0, -.06, .02], seg: 16, tseg: 6 }))) },
  };
};
/** 물 위의 하얀 거품 띠. pts = 둘레 점 (y 0) */
function foamRing(k, pts, w) { const n = pts.length, pos = [], idx = [], c = pts.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[2] / n], [0, 0]); pts.forEach((p, i) => { const dx = p[0] - c[0], dz = p[2] - c[1], l = Math.hypot(dx, dz), a = i / n * 2 * PI, o = w * (.55 + .3 * sin(a * 11) + .2 * sin(a * 7 + 1)); pos.push(p[0] - dx / l * .12, 0, p[2] - dz / l * .12, p[0] + dx / l * o * .55, .035, p[2] + dz / l * o * .55, p[0] + dx / l * o, -.03, p[2] + dz / l * o); }); for (let i = 0; i < n; i++) { const a = i * 3, b = (i + 1) % n * 3; for (let j = 0; j < 2; j++) idx.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.geo(g, { c: '#ffffff', m: 'paper' }); }
/** 뽀얀 굴뚝 연기 */
const puffs = (d, o) => d.swarm(k => { k.ball(.13, { c: '#dbe8f6', c2: '#ffffff', m: 'paper', seg: 12 }); k.ball(.09, { c: '#dbe8f6', c2: '#ffffff', m: 'paper', p: [.1, -.02, .03], seg: 10 }); k.ball(.085, { c: '#dbe8f6', c2: '#ffffff', m: 'paper', p: [-.09, .03, .02], seg: 10 }); }, o.n, (q, i, t) => { const u = (t * .3 + i / o.n) % 1; q.position.set(o.dx * u * u + sin(u * 5 + i * 2) * .05, u * o.h, 0); q.rotation.z = i * 2 + u; q.scale.setScalar(max(.001, sin(min(1, u * 1.1) * PI) ** .7 * (.4 + u) * o.size * o.k())); }, { shadow: false });
/** 배를 띄움: 물결 따라 출렁 + 물거품 띠 + 굴뚝 연기. S.puff = 연기 세기 */
function sail(d, o = {}) {
  const sh = d.actor(SHIP(o), { shadow: o.shadow, pop: 'grow', delay: .14, ...o }), s = o.s || 1, st = { puff: 1, toot: 0, sh };
  const fo = d.build(k => foamRing(k, ring(1.98, 1.78, .82, 0, 0, 90), .2), { p: o.p, r: o.r, s, shadow: false, pop: 'grow', delay: .16 }); d.anim(t => { const u = 1 + sin(t * 1.3) * .012; fo.scale.set(s * u, s, s * (1 + sin(t * 1.3) * .03)); fo.position.y = .05 * s; });
  d.anim(t => { sh.g.position.y = sin(t * 1.15) * .035 * s; sh.g.rotation.z = sin(t * .9 + .6) * .014; const q = st.toot; sh.j.stack.scale.set(1 + q * .1, 1 - q * .14, 1 + q * .1); });
  if (o.smoke !== false) { const c = new V3(); [-1.17, -.55].forEach((x, i) => { const g = puffs(d, { n: 5, h: 1.0 * s, dx: .6 * s, size: 1.35 * s, k: () => st.puff }); d.anim(() => { c.set(x - .1, 2.85, 0); sh.j.hull.localToWorld(c); g.slot.position.copy(c); }); }); }
  return st;
}

/** 통통한 물 왕관 (첨벙!) */
const CR = { c: '#6fd4ef', c2: '#f4fdff', m: 'paper' };
/** 튀는 방울. fire(u) 로 0~1 진행. 방울마다 조금씩 늦게 떠남 */
function drops(d, p, o = {}) {
  const n = o.n || 14; let u = 0; const g = d.swarm(k => k.lathe([[0, -.055], [.04, -.04], [.052, -.005], [.03, .045], [0, .09]], { sharp: true, c: o.c || '#7fd6f2', c2: o.c2 || '#ffffff', m: 'paper', seg: 7 }), n, (q, i) => { const j = (i * .733 % 1) * .3, v = (u - j) / .7, a = i * 2.399, r = (.35 + .65 * (i * .618 % 1)) * o.r, h = (.45 + .55 * (i * .377 % 1)) * o.h; if (v <= 0 || v >= 1) { q.scale.setScalar(.0001); return; } q.position.set(cos(a) * r * (.15 + v), 4 * h * v * (1 - v), sin(a) * r * (.15 + v) * .6); q.rotation.z = -cos(a) * (.4 + v * 1.6); q.scale.setScalar((o.size || 1) * (.7 + (i % 3) * .3) * (1.1 - v * .5)); }, { p, shadow: false });
  g.visible = false; g.fire = v => { u = v; g.visible = v > 0 && v < 1; }; return g;
}
function crown(k, n = 8) {
  const N = n * 8, M = 7, tip = (a) => .16 + .5 * pow(abs(cos(a * n / 2)), 1.5) * (.8 + .2 * sin(a * 3 + 1)), rad = v => .2 + .06 * v + .3 * v * v, rows = (e) => { const L = []; for (let j = 0; j <= M; j++) { const v = j / M, r = []; for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, h = tip(a), V = v * h / .66; r.push([cos(a) * (rad(V) - e), v * h - .03, sin(a) * (rad(V) - e)]); } L.push(r); } return L; };
  k.geo(shellGeo([...rows(0), ...rows(.045).reverse()]), { c: '#38b4e4', c2: '#ffffff', m: 'paper' });
  for (let i = 0; i < n; i++) { const a = i * 2 * PI / n, h = tip(a), r = rad(h / .66); k.ball([.055, .065, .055], { c: '#e4f9ff', c2: '#ffffff', m: 'paper', p: [cos(a) * r, h - .02, sin(a) * r], seg: 9 }); k.ball(.034 + (i % 3) * .008, { c: '#bfeefb', c2: '#ffffff', m: 'paper', p: [cos(a) * (r + .1), h + .12 + (i % 2) * .08, sin(a) * (r + .1)], seg: 8 }); }
}
/** 첨벙 여러 개: list[i] = {x,y,z,u(0~1),s} 를 매 프레임 바꾸면 됨 */
function splashes(d, list) {
  d.swarm(k => crown(k), list.length, (o, i) => { const q = list[i], u = q.u; o.position.set(q.x, q.y - .02, q.z); o.rotation.y = i * 1.3; const h = u <= 0 || u >= 1 ? 0 : sin(pow(u, .6) * PI); o.scale.set(q.s * (.55 + u * .75), max(.001, q.s * h * 1.1), q.s * (.55 + u * .75)); if (!h) o.scale.setScalar(.0001); }, { shadow: false });
  d.swarm(k => k.ring(.5, .035, { c: '#ffffff', m: 'glow', r: [90, 0, 0], s: [1, .35, 1], seg: 28, tseg: 5 }), list.length * 2, (o, i) => { const q = list[i >> 1], u = q.u * 1.15 - (i & 1) * .15; o.position.set(q.x, q.y + .045, q.z); const e = u > 0 && u < 1 ? 1 : 0; o.scale.set(e ? q.s * (.4 + u * 1.7) : .0001, e ? max(.05, 1 - u) : .0001, e ? q.s * (.4 + u * 1.7) * .6 : .0001); }, { shadow: false });
  return list.map(q => { const f = drops(d, [q.x, q.y, q.z], { n: 14, r: .75 * q.s, h: .85 * q.s, size: .9 * q.s }); return f; });
}

/** 물고기: 몸 + 꼬리(살랑). 중심 = 원점, 앞 = +Z, 길이 약 1 */
const FISH = (c, c2, f, st) => { const G = { m: 'gloss' }, R = [.2, .27, .34]; return {
  body: { make: k => { k.ball(R, { ...G, c, c2, seg: 20 }); k.ball([.155, .19, .29], { ...G, c: '#fff1d6', p: [0, -.09, .03], seg: 22 }); if (st) [-8, 28].forEach((a, i) => { const z = -sin(a * D) * .34, q = cos(a * D); k.ring(1, .05, { ...G, c: st, p: [0, 0, z], s: [R[0] * q * 1.0, R[1] * q * 1.0, .6], seg: 22, tseg: 5 }); });
    k.ball([.03, .15, .19], { ...G, c: f, p: [0, .25, -.04], r: [-24, 0, 0], seg: 10 }); k.ball([.025, .09, .11], { ...G, c: f, p: [0, -.25, -.08], r: [28, 0, 0], seg: 8 }); k.both(s => { k.ball([.03, .07, .13], { ...G, c: f, p: [.21 * s, -.06, -.02], r: [24, -34 * s, 20 * s], seg: 9 });
      const e = ell(R, 47 * s, 14, .97); k.at(e, () => { k.ball([.075, .085, .035], { ...G, c: '#ffffff', seg: 12 }); k.ball([.046, .058, .03], { ...G, c: '#2b2530', p: [0, 0, .016], seg: 10 }); k.ball(.018, { ...G, c: '#ffffff', p: [.012, .025, .042], seg: 6 }); }); k.ball([.035, .022, .012], { ...G, c: '#ff8f8f', ...ell(R, 52 * s, -14, .98), seg: 8 }); }); k.ring(.045, .02, { ...G, c: '#f0705f', p: [0, -.04, .335], s: [1.1, .8, 1], seg: 12, tseg: 6 }); } },
  tail: { in: 'body', p: [0, .01, -.3], make: k => { k.ball([.05, .09, .1], { ...G, c, c2, p: [0, 0, -.02], seg: 10 }); [1, -1].forEach(s => k.ball([.028, .085, .19], { ...G, c: f, p: [0, .11 * s, -.17], r: [38 * s, 0, 0], seg: 10 })); } },
}; };

/** 파란 고래. 물 = y 0, 앞 = +Z, 폭 약 2 */
const WHALE = (() => {
  const G = { m: 'gloss' }, B = '#1f7fdc', B2 = '#62bff7', R = [1.0, .86, 1.12], C = [0, .2, 0];
  const flip = s => k => { k.ball([.42, .09, .22], { ...G, c: '#1a6cc4', c2: '#4aa8f0', p: [.36 * s, 0, -.02], r: [0, 14 * s, 0], seg: 16 }); k.ball([.36, .05, .17], { ...G, c: '#d9efff', p: [.36 * s, -.055, .0], r: [0, 14 * s, 0], seg: 12 }); };
  return {
    body: { make: k => k.at({ p: C }, () => {
      k.ball(R, { ...G, c: B, c2: B2, seg: 46 }); k.ball([.93, .62, 1.04], { ...G, c: '#e4f3ff', c2: '#ffffff', p: [0, -.27, .115], seg: 46 }); [-.42, -.21, 0, .21, .42].forEach(x => k.tube([-6, -20, -36, -52].map(e => { const a = Math.asin(x / .93); return [x, -.27 + .625 * sin(e * D) * cos(a), .115 + 1.047 * cos(e * D) * cos(a)]; }), .012, { ...G, c: '#a8cfee', seg: 5, tseg: 8, caps: false }));
      k.both(s => k.ball([.14, .085, .03], { ...G, c: '#ff9dac', ...ell(R, 43 * s, 1, .99), seg: 12 })); k.tube([-30, -20, -10, 0, 10, 20, 30].map(a => { const q = ell(R, a, -1 + (a / 30) ** 2 * 9, 1.0); return q.p; }), .026, { ...G, c: '#174a86', seg: 7, tseg: 22 }); k.ball([.13, .05, .11], { ...G, c: '#1a6cc4', p: [0, .845, -.02], seg: 12 }); k.ball([.075, .04, .06], { ...G, c: '#174a86', p: [0, .875, -.02], seg: 10 });
      [[-.3, .74, -.35, .06], [.32, .72, -.4, .07], [.16, .75, -.62, .05]].forEach(([x, y, z, r]) => k.ball([r, .02, r], { ...G, c: '#a8dcff', p: [x, y * (1 - abs(z) * .12), z], r: [-24, 0, -x * 50], seg: 8 }));
    }) },
    tail: { in: 'body', p: [0, .22, -.85], make: k => { k.tube([[0, 0, .2], [0, .06, -.35], [0, .5, -.78], [0, 1.25, -.9]], .5, { ...G, c: B, c2: '#4aa8f0', r2: .13, seg: 14, tseg: 16, caps: false }); k.at({ p: [0, 1.32, -.91], r: [-14, 0, 0], s: 1.3 }, () => { k.slab(q => { q.moveTo(0, -.12); q.bezierCurveTo(.16, -.1, .42, .0, .72, .36); q.bezierCurveTo(.5, .42, .2, .38, 0, .17); q.bezierCurveTo(-.2, .38, -.5, .42, -.72, .36); q.bezierCurveTo(-.42, .0, -.16, -.1, 0, -.12); }, .17, { ...G, c: '#2a88e2', c2: B2, b: .06, seg: 12 }); k.ball([.17, .17, .1], { ...G, c: '#2a88e2', p: [0, .02, 0], seg: 12 }); }); } },
    fl: { in: 'body', p: [.88, .1, .32], shadow: false, make: flip(1) }, fr: { in: 'body', p: [-.88, .1, .32], shadow: false, make: flip(-1) },
    eyes: { in: 'body', p: C, make: k => k.both(s => k.at(ell(R, 37 * s, 17, .985), () => { k.ball([.115, .15, .05], { ...G, c: 'black', seg: 16 }); k.ball(.045, { c: '#ffffff', m: 'glow', p: [.03, .055, .042], seg: 8 }); k.ball(.02, { c: '#ffffff', m: 'glow', p: [-.03, -.05, .046], seg: 6 }); })) },
    shut: { in: 'body', p: C, make: k => k.both(s => k.at(ell(R, 37 * s, 15, 1.0), () => k.ring(.11, .025, { ...G, c: '#174a86', arc: 180, p: [0, -.03, .0], seg: 14, tseg: 6 }))) },
  };
})();
/** 고래 분수: 기둥 + 양옆으로 떨어지는 물방울. st.k 세기 */
function fountain(d, to, p, st, o = {}) {
  const H = o.h || .9; const col = d.build(k => { k.lathe([[.0, 0], [.075, 0], [.06, .3], [.075, .55], [.12, .72], [0, .8]], { ...CR, seg: 12 }); k.spin(7, i => { k.tube([[0, .66, .04], [0, .84, .18], [0, .8, .36], [0, .58, .46]], .06, { ...CR, r2: .03, seg: 7, tseg: 8, caps: false }); k.ball(.05, { c: '#f4fdff', m: 'gloss', p: [0, .55, .465], seg: 7 }); }); k.ball([.17, .1, .17], { c: '#ffffff', m: 'gloss', p: [0, .8, 0], seg: 10 }); }, { p, to, pop: 'none', shadow: false });
  d.swarm(k => k.ball([.045, .06, .045], { c: '#7fd6f2', c2: '#ffffff', m: 'paper', seg: 7 }), 34, (q, i, t) => { const u = (t * .85 + i * .618) % 1, a = i * 2.4, r = .35 + (i * .37 % 1) * .6; q.position.set(cos(a) * r * u, H * (.55 + 1.9 * u - 3.1 * u * u) * (.6 + .4 * st.k), sin(a) * r * u); q.scale.setScalar(max(.0001, st.k * (1.2 - u * .5))); }, { p, to, shadow: false });
  d.anim(t => { const k = st.k; col.visible = k > .02; col.scale.set((.75 + .25 * k) * (1 + sin(t * 13) * .04), max(.001, k * H / .85 * (1 + sin(t * 17) * .035)), .75 + .25 * k); }); return col;
}
/** 분홍 가리비 조개. 밑 = 원점, 키 약 1 */
function scallop(k) {
  const n = 9, G = { m: 'gloss' }; for (const z of [1, -1]) { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 132, L = .8 - abs(a) * .0016, w = .088; k.at({ p: [0, .1, 0], r: [0, 0, -a] }, () => k.at({ p: [0, 0, .015 * z], r: [z * 5, 0, 0] }, () => { k.lathe([[.016, 0], [w * .55, L * .35], [w * .98, L * .72], [w * .95, L * .92], [w * .5, L * 1.02], [0, L * 1.04]], { ...G, c: '#ff4a80', c2: '#ffb0c6', s: [1, 1, .95], seg: 9 }); k.lathe([[w * .8, L * .56], [w * .94, L * .62], [w * .985, L * .67]], { ...G, c: '#ffe6ea', s: [1.02, 1, 1.0], seg: 9 }); })); } }
  k.both(s => k.slab([[0, 0], [.27 * s, .02], [.2 * s, .2], [0, .2]], .13, { ...G, c: '#ff5f8f', c2: '#ff93b0', b: .035 })); k.ball([.12, .1, .1], { ...G, c: '#ff7ba0', p: [0, .1, 0], seg: 12 });
}

const harbor = (d, o = {}) => d.stage({ kind: 'pier', x1: .15, ...o });

const ship = [
  /* 1. Momo sees a big ship. — 부두 끝의 모모 앞에 집채만 한 배. 뿌우~ 하고 인사 */
  (d) => {
    harbor(d, { lighthouse: false }); d.camera({ at: [.35, 1.32, 0], w: 5.4, h: 3.1, pitch: 5 });
    const S = sail(d, { p: [1.75, -.36, -1.9], r: 222, s: 1.12 }), m = d.momo({ p: [-1.25, 0, .16], r: 52, pose: 'stand', look: [.9, 2.0, .9], delay: .22 });
    d.build(k => { k.cyl(.2, .2, .07, { c: '#f0dcb4', p: [0, .035, 0], seg: 18 }); [0, 1, 2].forEach(i => k.ring(.17 - i * .015, .045, { c: i % 2 ? '#e2c690' : '#f0dcb4', p: [0, .05 + i * .07, 0], r: [90, 0, 0], seg: 20, tseg: 6 })); }, { p: [-2.35, 0, -.25], delay: .2 });
    d.story(8, (k) => {
      const toot = max(d.seg(k, .5, .7) * (1 - d.seg(k, 1.0, 1.2)), d.seg(k, 1.4, 1.6) * (1 - d.seg(k, 2.1, 2.3))); S.toot = toot * (1 + .3 * sin(d.t * 40)); S.puff = 1 + toot * .7; S.sh.j.hull.rotation.x = 0; S.sh.j.hull.position.y = toot * .05;
      d.beat(k, .75, () => m.play('surprise')); d.beat(k, 3.6, () => m.play('wave')); S.sh.sleep(k > 4.4 && k < 6.2); const n = d.seg(k, 4.3, 4.7) * (1 - d.seg(k, 6, 6.4)); S.sh.j.hull.rotation.z = sin(k * 5) * .02 * n;
    });
  },

  /* 2. Fish splash in the sea. — 알록달록 물고기들이 차례로 폴짝, 첨벙! */
  (d) => {
    const S = d.stage({ kind: 'sea', lighthouse: false }); d.camera({ at: [0, .62, 0], w: 5.1, h: 2.5, pitch: 10 }); sail(d, { p: [-2.6, -.1, -7.4], r: 222, s: .6, shadow: false });
    // [x0, x1, z, 높이, 시작, 크기, 색…]
    const L = [[-1.95, -1.15, .3, 1.0, 0, 1.12, '#ff7a1a', '#ffa63f', '#ffc93a', '#fff1d6'], [-1.0, -.2, -.55, 1.25, .42, 1.12, '#f2b01e', '#ffe05a', '#ff7a3c', '#ff9a3c'], [.62, -.3, .55, .62, .8, 1.0, '#e8478a', '#ff8fbf', '#ffc93a', null], [.95, 1.8, .2, 1.0, .2, 1.12, '#7a55d6', '#b794f6', '#ff8fb3', '#ffd23f'], [1.5, .6, -1.1, 1.35, .62, 1.05, '#e23b3b', '#ff7a66', '#ffd23f', '#ffffff']], T = 2.9, FLY = 1.8;
    const F = L.map(l => d.actor(FISH(l[6], l[7], l[8], l[9]), { p: [0, 0, 0], s: l[5], pop: 'none' })), sp = L.flatMap(l => [{ x: l[0], y: 0, z: l[2], u: 0, s: .6 }, { x: l[1], y: 0, z: l[2], u: 0, s: .85 }]), fire = splashes(d, sp), P = [0, 0, 0];
    d.anim(t => { t += 1.2; F.forEach((f, i) => { const l = L[i], k = (t + l[4] * T) % T, u = (k - .25) / FLY, dir = sign(l[1] - l[0]); d.arc([l[0], -.4, l[2]], [l[1], -.4, l[2]], l[3] + .4, u, P); f.g.visible = u > 0 && u < 1; f.g.position.set(...P);
      const vy = 4 * (l[3] + .4) * (1 - 2 * u), vx = abs(l[1] - l[0]); f.g.rotation.set(-Math.atan2(vy, vx * 2.2), dir * (PI / 2 - .42), 0, 'YXZ'); f.j.tail.rotation.y = sin(t * 19 + i) * .5; f.j.body.rotation.y = sin(t * 19 + i + 1.4) * .1; f.j.body.rotation.z = sin(u * PI * 2) * .18 * dir;
      const y0 = S.waterY(l[0], l[2]), y1 = S.waterY(l[1], l[2]), a = sp[i * 2], b = sp[i * 2 + 1]; a.y = y0; b.y = y1; a.u = d.lin(k, .3, 1.0); b.u = d.lin(k, .25 + FLY * .9, T + .0); fire[i * 2].fire(a.u); fire[i * 2 + 1].fire(b.u); }); });
  },

  /* 3. A whale says hi with a big splash! — 지느러미 흔들흔들, 분수 쏴아, 꼬리로 첨벙! 모모는 뱃머리에서 */
  (d) => {
    const S = d.stage({ kind: 'sea', lighthouse: false }); d.camera({ at: [.12, 1.06, -.35], w: 5.2, h: 2.85, pitch: 9 });
    const B = sail(d, { p: [3.35, -.1, -.95], r: 204, s: 1.02, open: true }), W = d.actor(WHALE, { p: [-.95, -.05, -.05], r: 24, s: .84, delay: .16 }), m = d.momo({ p: [0, 0, 0], s: .92, pose: 'stand', delay: .22, r: -42, look: [-1, 1.2, .8] });
    B.sh.j.hull.add(m.slot); m.slot.position.set(1.62, DECK + .12, -.1); m.slot.rotation.y = -204 * D; d.slots = d.slots.filter(s => s.slot !== m.slot);
    const st = { k: 0 }; fountain(d, W.j.body, [0, 1.07, -.02], st, { h: 1.0 }); const sp = [{ x: -1.95, y: 0, z: -.6, u: 0, s: 1.95 }, { x: -.05, y: 0, z: .75, u: 0, s: .55 }], fire = splashes(d, sp);
    const fo = d.build(k => { const v = []; for (let i = 0; i < 80; i++) { const a = i / 80 * 2 * PI; v.push([cos(a) * .97, 0, sin(a) * 1.08]); } foamRing(k, v, .26); }, { p: [-.95, .03, -.05], r: 24, s: .84, shadow: false }); d.anim(t => { const u = .84 * (1 + sin(t * 1.6) * .03); fo.scale.set(u, .84, u); });
    d.story(7, (k) => {
      const up = d.kf([0, .13, .7, .24, 5.8, .24, 6.6, .13], k), hi = d.seg(k, .6, 1) * (1 - d.seg(k, 5.6, 6.2)), sl = d.kf([1.2, 0, 1.7, -.35, 1.95, .75, 2.4, .1, 3.8, 0, 4.2, -.35, 4.45, .75, 4.9, 0], k); W.g.position.y = up + sin(d.t * 1.6) * .04; W.j.body.rotation.x = -up * .5; W.j.body.rotation.z = sin(d.t * 1.3) * .04;
      W.j.fr.rotation.z = -hi * .3 - .15; W.j.fl.rotation.set(hi * -1.25, 0, hi * (.95 + sin(k * 9) * .4) - .1, 'ZXY'); W.j.fl.scale.setScalar(1 + hi * .3); W.j.tail.rotation.x = -sl * .55; W.j.tail.rotation.z = .42 + sin(d.t * 2) * .07; W.j.tail.rotation.y = -.25; st.k = d.back(d.seg(k, .4, 1)) * (1 - d.seg(k, 5.9, 6.6));
      sp[0].u = max(d.lin(k, 1.86, 3.3) % 1, d.lin(k, 4.36, 5.8) % 1); sp[1].u = d.lin(k, 2.05, 2.9) % 1; fire[0].fire(sp[0].u); fire[1].fire(sp[1].u); W.sleep(k > 2.9 && k < 3.9);
      d.beat(k, .9, () => m.play('wave')); d.beat(k, 4.6, () => m.play('wave')); });
  },

  /* 4. Momo finds a shell on the beach. — 모래를 킁킁, 분홍 조개가 쏙! */
  (d) => {
    d.stage({ kind: 'beach', lighthouse: false }); d.camera({ at: [.05, .78, 0], w: 4.1, h: 2.3, pitch: 9 }); sail(d, { p: [1.5, -.15, -7.4], r: 205, s: .7, shadow: false });
    const m = d.momo({ p: [-.66, 0, .02], r: 38, pose: 'stand', look: [.55, .35, .8], delay: .18 }), X = [.5, 0, .5];
    d.build(k => { const c = { c: '#ecc988', c2: '#ffe9b8' }; k.ball([.42, .11, .3], { ...c, seg: 20 }); for (let i = 0; i < 9; i++) { const a = i * 40 * D; k.ball([.12, .07, .1], { ...c, p: [cos(a) * .38, .0, sin(a) * .27], seg: 9 }); } }, { p: X, delay: .15 });
    const H = d.build(k => scallop(k), { p: [X[0], 0, X[2]], r: -14, s: .72, pop: 'none' }), sand = drops(d, [X[0], .08, X[2]], { n: 22, r: .75, h: .6, size: .75, c: '#dcae62', c2: '#ffe4a8' }), sk = { on: 0 }; d.sparkle([X[0], .55, X[2] - .05], .62, 9, '#ffffff', { k: () => sk.on, size: 1.1 }); const gl = d.glow([X[0], .45, X[2] - .35], 1.7, '#ffd9a0', 0);
    const crab = d.word('crab', { p: [1.62, 0, .3], r: -22, s: .4, delay: .26 });
    d.story(8.5, (k) => {
      const dig = d.seg(k, .3, .5) * (1 - d.seg(k, 1.5, 1.7)), up = d.back(d.lin(k, 1.5, 2.0)) * (1 - d.seg(k, 7.9, 8.4)); H.position.y = lerp(-.34, .07, up); H.rotation.z = .05 + sin(k * 26) * .07 * dig + sin(d.t * 2) * .03 * up; H.scale.setScalar(.72 * (1 + (k > 2 && k < 2.6 ? .08 * sin((k - 2) * 20) * exp(-(k - 2) * 5) : 0)));
      sand.fire(k < 1.5 ? (k > .4 ? ((k - .4) * 1.8) % 1 : 0) : d.lin(k, 1.5, 2.15) % 1); sk.on = up; gl.mat.opacity = .3 * min(1, up); d.beat(k, .02, () => m.play('sniff')); d.beat(k, 2.1, () => m.play('surprise')); d.beat(k, 4.2, () => m.play('wave'));
      crab.position.x = sin(d.t * 1.1) * .16; crab.position.y = abs(sin(d.t * 8)) * .02; crab.rotation.z = sin(d.t * 8) * .05;
    });
  },

  /* 5. What a fun trip! Thank you, ship! — 노을 진 부두에서 손을 흔드는 모모, 배는 하트 연기를 퐁퐁 */
  (d) => {
    harbor(d, { time: 'sunset', lighthouse: false }); d.sky.sun(.17, .52, .13, '#ffe08a'); d.camera({ at: [.25, 1.16, 0], w: 4.9, h: 2.8, pitch: 5 });
    const S = sail(d, { p: [1.85, -.36, -2.4], r: 226, s: 1.06, smoke: false }), m = d.momo({ p: [-1.1, 0, .2], r: 40, pose: 'sit', look: [.9, 1.6, 1.2], delay: .22 });
    d.build(k => scallop(k), { p: [-.42, 0, .42], r: 12, s: .42, delay: .26 }); loveUp(d, [.95, 2.35, -2.3], 6, .35, 1.0, 1.9); loveUp(d, [-1.0, 1.05, .25], 5, .5, .85, 1.0); d.sparkle([.3, 1.7, -.6], 1.7, 8, '#fff0b0');
    d.story(6, (k) => { d.beat(k, .1, () => m.play('wave')); d.beat(k, 3.1, () => m.play('wave')); const n = d.seg(k, 1.2, 1.6) * (1 - d.seg(k, 4.6, 5.0)); S.sh.sleep(n > .5); S.sh.j.hull.rotation.z = sin(k * 5) * .025 * n; S.toot = max(0, sin(k * 5)) * n * .7; });
  },
];

export default { bug, ship };
