/* =========================================================
   letters: 알파벳 52자의 획 (쓰는 순서·방향) + 따라 쓰기 판정
   - 대문자 키 100, 소문자 키 64, 바닥 0, 꼬리 -36.  x 는 오른쪽, y 는 위로
   - LETTERS.A = [획, 획, …], 획 = [[x,y], …] (쓰는 방향 그대로, 점은 좌표 하나)
   - 미국 유치원 인쇄체(Zaner-Bloser) 순서, 모양은 게임 글꼴 Andika 에 맞춤 (a·g 는 한 층)
   ========================================================= */
const LETTERS = (() => {
  // 타원 호: 중심, 반지름, 시작각 → 끝각 (0=오른쪽, 90=위)
  const arc = (cx, cy, rx, ry, a0, a1) => { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 7)); return Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; }); };
  const bez = (a, b, c, d) => Array.from({ length: 15 }, (_, i) => { const t = i / 14, u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
  const stem = [[0, 100], [0, 0]], bowl = (end) => arc(26, 32, 26, 32, 38, end);
  return {
    A: [[[34, 100], [0, 0]], [[34, 100], [68, 0]], [[12, 35], [56, 35]]],
    B: [stem, [[0, 100], ...arc(23, 76, 23, 24, 90, -90), [0, 52], ...arc(25, 26, 26, 26, 90, -90), [0, 0]]],
    C: [arc(39, 50, 39, 50, 48, 312)],
    D: [stem, [[0, 100], ...arc(18, 50, 44, 50, 90, -90), [0, 0]]],
    E: [stem, [[0, 100], [48, 100]], [[0, 52], [42, 52]], [[0, 0], [48, 0]]],
    F: [stem, [[0, 100], [48, 100]], [[0, 52], [42, 52]]],
    G: [[...arc(39, 50, 39, 50, 48, 318), [71, 44], [44, 44]]],
    H: [stem, [[60, 100], [60, 0]], [[0, 52], [60, 52]]],
    I: [[[19, 100], [19, 0]], [[0, 100], [38, 100]], [[0, 0], [38, 0]]],
    J: [[[42, 100], ...arc(21, 25, 21, 25, 0, -142)]],
    K: [stem, [[52, 100], [2, 46], [56, 0]]],
    L: [[[0, 100], [0, 0], [48, 0]]],
    M: [stem, [[0, 100], [38, 4], [76, 100]], [[76, 100], [76, 0]]],
    N: [stem, [[0, 100], [60, 0], [60, 100]]],
    O: [arc(38, 50, 38, 50, 62, 422)],
    P: [stem, [[0, 100], ...arc(24, 74, 26, 26, 90, -90), [0, 48]]],
    Q: [arc(38, 50, 38, 50, 62, 422), [[46, 24], [80, -9]]],
    R: [stem, [[0, 100], ...arc(24, 75, 25, 25, 90, -90), [12, 50], [56, 0]]],
    S: [[[60, 84], ...bez([60, 84], [52, 104], [4, 108], [4, 77]), ...bez([4, 77], [4, 48], [63, 56], [63, 26]), ...bez([63, 26], [63, -8], [10, -8], [2, 15])]],
    T: [[[34, 100], [34, 0]], [[0, 100], [68, 100]]],
    U: [[[0, 100], ...arc(29, 30, 29, 30, 180, 360), [58, 100]]],
    V: [[[0, 100], [33, 0], [66, 100]]],
    W: [[[0, 100], [23, 0], [47, 94], [71, 0], [94, 100]]],
    X: [[[0, 100], [62, 0]], [[62, 100], [0, 0]]],
    Y: [[[0, 100], [32, 46]], [[64, 100], [32, 46], [32, 0]]],
    Z: [[[0, 100], [56, 100], [0, 0], [58, 0]]],

    a: [[...bowl(360), [52, 64], [52, 0]]],
    b: [[[0, 100], [0, 0], ...arc(26, 32, 26, 32, 180, -172)]],
    c: [arc(27, 32, 27, 32, 45, 315)],
    d: [[...bowl(360), [52, 100], [52, 0]]],
    e: [[[1, 33], ...arc(27, 32, 27, 32, 2, 316)]],
    f: [[...arc(37, 82, 19, 18, 45, 180), [18, 0]], [[0, 64], [40, 64]]],
    g: [[...bowl(360), [52, 64], ...arc(27, -13, 25, 23, 0, -140)]],
    h: [[[0, 100], [0, 0], ...arc(25, 38, 25, 26, 180, 0), [50, 0]]],
    i: [[[0, 64], [0, 0]], [[0, 88]]],
    j: [[[24, 64], ...arc(4, -16, 20, 20, 0, -128)], [[24, 88]]],
    k: [stem, [[44, 64], [2, 29], [48, 0]]],
    l: [stem],
    m: [[[0, 64], [0, 0], ...arc(21, 42, 21, 22, 180, 0), [42, 0], ...arc(63, 42, 21, 22, 180, 0), [84, 0]]],
    n: [[[0, 64], [0, 0], ...arc(25, 38, 25, 26, 180, 0), [50, 0]]],
    o: [arc(28, 32, 28, 32, 62, 422)],
    p: [[[0, 64], [0, -36], ...arc(26, 32, 26, 32, 180, -172)]],
    q: [[...bowl(360), [52, 64], [52, -36]]],
    r: [[[0, 64], [0, 0], ...arc(24, 38, 24, 26, 180, 48)]],
    s: [[...bez([43, 53], [36, 67], [2, 69], [2, 49]), ...bez([2, 49], [2, 30], [45, 36], [45, 16]), ...bez([45, 16], [45, -5], [8, -5], [1, 10])]],
    t: [[[18, 90], ...arc(32, 14, 14, 14, 180, 305)], [[0, 64], [40, 64]]],
    u: [[[0, 64], ...arc(25, 25, 25, 25, 180, 360), [50, 64], [50, 0]]],
    v: [[[0, 64], [25, 0], [50, 64]]],
    w: [[[0, 64], [18, 0], [36, 60], [54, 0], [72, 64]]],
    x: [[[0, 64], [46, 0]], [[46, 64], [0, 0]]],
    y: [[[0, 64], [27, 3]], [[52, 64], [22, -12], ...bez([22, -12], [15, -30], [9, -38], [-3, -33])]],
    z: [[[0, 64], [46, 64], [0, 0], [48, 0]]],
  };
})();

/** 획을 네모 칸 안 좌표로: 한 칸 = 2 간격 점 목록. 칸 크기 V, 공책 줄 위치(cap·mid·base) 포함 */
function letterGeo(ch) {
  const src = LETTERS[ch], all = src.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(0, ...ys), y1 = Math.max(64, ...ys);
  const V = Math.max(138, y1 - y0 + 40, x1 - x0 + 38), ox = (V - x0 - x1) / 2, base = V / 2 + (y0 + y1) / 2;
  const strokes = src.map(s => {
    const p = s.map(([x, y]) => [x + ox, base - y]);
    if (p.length === 1) return { dot: true, pts: p, len: 0 };
    const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const len = cum[cum.length - 1], n = Math.round(len / 2), pts = []; let k = 1;
    for (let i = 0; i <= n; i++) { const d = len * i / n; while (k < p.length - 1 && cum[k] < d) k++; const w = cum[k] - cum[k - 1] || 1, t = (d - cum[k - 1]) / w; pts.push([p[k - 1][0] + (p[k][0] - p[k - 1][0]) * t, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * t]); }
    // 이미 쓴 선을 되짚어 올라가는 부분 (b, n, r …): 손을 떼고 건너뛰어도 됨
    const back = pts.map((q, i) => { for (let j = 0; j < i - 4; j++) if (Math.hypot(pts[j][0] - q[0], pts[j][1] - q[1]) < 1.6) return true; return false; });
    return { pts, len, back, d: 'M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') };
  });
  return { ch, V, base, mid: base - 64, cap: base - 100, strokes };
}
/** 글자 하나를 획 그대로 그린 작은 그림 (글꼴이 없어도 같은 모양) */
function letterSVG(ch, w = 15) {
  const g = letterGeo(ch);
  return `<svg class="letter-svg" viewBox="0 0 ${g.V} ${g.V}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${ch}">${g.strokes.map(s => s.dot ? `<circle cx="${s.pts[0][0]}" cy="${s.pts[0][1]}" r="${w * .16}"/>` : `<path d="${s.d}"/>`).join('')}</svg>`;
}

/* ---------- 따라 쓰기 판정 ----------
   물감은 길을 따라 차례로만 채워짐. 삐뚤빼뚤은 넉넉히 봐주고(TOL), 길 밖에서 움직인 거리(stray)가 쌓이면 그 획만 다시.
   두 번 틀리면 easy: 점을 하나씩 짚기만 해도 됨. 거기서도 두 번 틀리면 on.help() → 모모가 대신 써 줌. */
class LetterTrace {
  constructor(ch, on = {}) { this.geo = letterGeo(ch); this.on = on; this.k = 0; this.fails = 0; this.helped = 0; this.easy = false; this.done = false; this.enter(); }
  get st() { return this.geo.strokes[this.k]; }
  get pos() { return this.st.pts[this.i]; }
  /** 전체 진행 0~1 */
  get part() { const L = s => s.len || 12; let a = 0, n = 0; this.geo.strokes.forEach((s, j) => { n += L(s); a += this.done || j < this.k ? L(s) : j === this.k ? L(s) * this.i / Math.max(1, s.pts.length - 1) : 0; }); return a / n; }
  enter() {
    this.i = this.poke = 0; this.stray = this.trav = 0; this.lock = false; this.near = false; const s = this.st, n = s.pts.length - 1;
    const c = Math.max(1, Math.round(s.len / 22)); this.dots = s.dot ? [0] : Array.from({ length: c + 1 }, (_, j) => Math.round(n * j / c)); this.hit = 0;
  }
  dist(p, i) { const q = this.st.pts[i]; return Math.hypot(p[0] - q[0], p[1] - q[1]); }
  tol() { return this.easy ? 22 : 17; }
  down(p) {
    this.last = p; this.prev = null; this.dir = [0, 0]; this.lock = this.done; this.free = 0; if (this.done) return;
    const s = this.st, T = this.tol(); this.near = false;
    if (s.dot) { if (this.dist(p, 0) <= 24) this.finish(); return; }
    if (this.dist(p, this.i) <= T * 1.35) this.near = true;
    else if (this.i && this.dist(p, 0) <= T) { this.i = 0; this.hit = 0; this.near = true; } // 처음부터 다시 쓰기
    else if (!this.easy) { let j = this.i; while (j < s.pts.length - 1 && j - this.i < 11) j++; if (s.back[j] || s.back[this.i]) for (j = this.i; j < s.pts.length && (s.back[j] || j - this.i < 11); j++) if (this.dist(p, j) <= T * .8) { this.i = j; this.near = true; break; } }
    this.step(p, 0); if (this.done || this.lock) return;
    if (this.near) this.poke = 0; else if (++this.poke >= 6) this.fail(); // 엉뚱한 곳만 콕콕 찍는 아이도 도움을 받게
  }
  move(p) {
    if (!this.last || this.done) return; const a = this.last, d = Math.hypot(p[0] - a[0], p[1] - a[1]), n = Math.max(1, Math.ceil(d / 2));
    for (let j = 1; j <= n && !this.lock && !this.done; j++) this.step([a[0] + (p[0] - a[0]) * j / n, a[1] + (p[1] - a[1]) * j / n], d / n);
    this.last = p;
  }
  up() { this.last = null; this.near = false; }
  /** 손이 길과 같은 쪽으로 가고 있는지 (가로지르는 낙서 거르기) */
  along() {
    const v = this.dir, L = v ? Math.hypot(v[0], v[1]) : 0, P = this.st.pts; if (L < 3) return true;
    for (let j = Math.max(0, this.i - 2); j < Math.min(P.length - 1, this.i + 11); j++) { const x = P[j + 1][0] - P[j][0], y = P[j + 1][1] - P[j][1]; if ((x * v[0] + y * v[1]) > .35 * L * Math.hypot(x, y)) return true; }
    return false;
  }
  step(p, d) {
    const s = this.st, T = this.tol(), i0 = this.i, N = s.pts.length - 1, E = this.easy;
    if (d) { const q = this.prev || p, k = Math.exp(-d / 9); this.dir = [this.dir[0] * k + p[0] - q[0], this.dir[1] * k + p[1] - q[1]]; } else this.dir = [0, 0];
    this.prev = p;
    if (s.dot) { if (this.dist(p, 0) <= 13) return this.finish(); if (this.free > 0) this.free -= d; else this.stray += d; if (this.stray > 60) this.fail(); return; }
    const go = this.along();
    let best = 1e9, bi = this.i; for (let j = this.i; j <= Math.min(N, this.i + 11); j++) { const e = this.dist(p, j); if (e < best - .01) { best = e; bi = j; } }
    if (best <= T) { this.near = true; this.free = 0; if (go) this.i = bi; else this.stray += d * .7; }
    if (E && go) while (this.hit < this.dots.length && (this.dots[this.hit] <= this.i || this.dist(p, this.dots[this.hit]) <= 15)) { this.i = Math.max(this.i, this.dots[this.hit++]); this.near = true; this.on.dot && this.on.dot(this.hit); if (d) break; }
    if (best > T && this.i === i0) {
      let ok = false; for (let j = Math.max(0, this.i - 16); j < this.i && !ok; j++) ok = this.dist(p, j) <= T;
      if (!ok) { this.near = false; if (this.free > 0) this.free -= d; else this.stray += d; } else this.stray += d * .5;
    } else if (this.i > i0) this.stray = Math.max(0, this.stray - (this.i - i0) * .5);
    if (!(this.free > 0)) this.trav += d;
    if (this.stray > (E ? 55 + s.len * .6 : 34 + s.len * .5) || this.trav > s.len * (E ? 3 : 2.3) + (E ? 70 : 45)) return this.fail();
    if (this.i >= N - (E ? 4 : 3)) this.finish();
  }
  finish() {
    this.i = this.st.pts.length - 1; const k = this.k;
    const e = this.st.pts[this.i];
    if (k === this.geo.strokes.length - 1) this.done = true; else { this.k++; this.enter(); this.free = this.dist(e, 0) * 1.3 + 30; } // 손을 안 떼고 다음 획으로 가도 됨
    this.on.stroke && this.on.stroke(k); if (this.done) this.on.done && this.on.done();
  }
  fail() {
    this.fails++; this.enter(); this.lock = true; this.last = null;
    if (!this.easy && this.fails >= 2) { this.easy = true; this.easyAt = this.fails; }
    if (this.easy && this.fails >= this.easyAt + 2) { this.easyAt = this.fails; this.helped++; this.on.help && this.on.help(); } else this.on.fail && this.on.fail(this.fails);
  }
}
