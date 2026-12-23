/* =========================================================
   buildings: 뉴욕 건물 (벽·창문·가게·비상계단·옥상·벽화·네온 간판)
   1) '#' 칸을 8~12m 너비의 건물들로 나누고  2) 바깥에 드러난 면마다 입면을 짜고
   3) 재질 6종 × 구역 몇 개의 큰 메시로 합칩니다.
   ========================================================= */
import { THREE, rng } from '../kit.js';
import { Geo, Pen, M, lin, mul, mix } from './buildings-geo.js';
import { AT, NART, ROOMS, uvR, signColor, makeMaterials } from './buildings-mat.js';
import { part, KIND } from './buildings-parts.js';
import { makeSigns, muralTexture } from './buildings-signs.js';

const FINE = { fine: true }, TILE = 4, IRON = '#363c52', CREAM = '#fff4e0', SNOW = '#f4f8ff';

/** 벽화가 놓인 벽 (벽화 자리는 layout 이 보장함) */
const onEdge = (L, m) => L.edges.find(e => e.nx === m.nx && e.nz === m.nz && (m.nz ? Math.abs(e.z0 - m.z) < .1 && m.x - m.w / 2 > e.x0 - .1 && m.x + m.w / 2 < e.x1 + .1 : Math.abs(e.x0 - m.x) < .1 && m.z - m.w / 2 > e.z0 - .1 && m.z + m.w / 2 < e.z1 + .1));

/* ---------- 1. 칸 → 건물 나누기 ---------- */
function planBuildings(L, T, q) {
  const C = L.cols, R = L.rows, id = new Int16Array(C * R).fill(-1), list = [], at = (c, r) => c >= 0 && r >= 0 && c < C && r < R ? id[r * C + c] : -2;
  const sun = T.sun.dir, sl = Math.hypot(sun[0], sun[2]) || 1;
  const add = (cells, o) => { const b = { i: list.length, cells: [], ...o }; cells.forEach(([c, r]) => { id[r * C + c] = b.i; b.cells.push([c, r]); }); list.push(b); return b; };
  const tilesOf = e => e.kinds.map((k, i) => { const x = e.nz ? e.x0 + (i + .5) * TILE : e.x0 - e.nx * 2, z = e.nz ? e.z0 - e.nz * 2 : e.z0 + (i + .5) * TILE; return [Math.floor((x - L.x0) / TILE), Math.floor((z - L.z0) / TILE)]; });
  const back = new Map();
  // 벽화 벽은 한 건물로
  const me = L.mural && onEdge(L, L.mural);
  if (me) { const ts = tilesOf(me).filter(([c, r]) => { const [x, z] = L.center(c, r); return Math.abs(me.nz ? x - L.mural.x : z - L.mural.z) < L.mural.w / 2; }); const b = add(ts, { mural: true }); back.set(b, [-me.nx, -me.nz]); }
  const E = L.edges.slice().sort((a, b) => (b.kinds.includes('-') ? 100 : 0) + b.len - (a.kinds.includes('-') ? 100 : 0) - a.len);
  for (const e of E) {
    const ts = tilesOf(e); let run = [];
    const flush = () => { if (!run.length) return; let n = run.length, i = 0;
      if (n === 1) { const [c, r] = run[0], nb = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].map(([a, b]) => at(a, b)).filter(v => v >= 0 && !list[v].mural && list[v].cells.length < 4); if (nb.length) { const b = list[nb[0]]; id[r * C + c] = b.i; b.cells.push([c, r]); run = []; return; } }
      while (n) { const k = n <= 3 ? n : n === 4 ? 2 : q() < .55 ? 2 : 3; const b = add(run.slice(i, i + k), {}); back.set(b, [-e.nx, -e.nz]); i += k; n -= k; } run = []; };
    ts.forEach(([c, r]) => { if (at(c, r) === -1) run.push([c, r]); else flush(); }); flush();
  }
  // 뒤로 깊이 늘리기 (2칸까지)
  for (let d = 1; d <= 2; d++) for (const [b, [dx, dz]] of back) { const f = b.cells.slice(0, b.n0 = b.n0 || b.cells.length).map(([c, r]) => [c + dx * d, r + dz * d]); if (f.every(([c, r]) => L.at(c, r) === '#' && at(c, r) === -1)) f.forEach(([c, r]) => { id[r * C + c] = b.i; b.cells.push([c, r]); }); }
  // 남은 안쪽 칸: 3×3 이하 덩어리
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (L.at(c, r) === '#' && at(c, r) === -1) { let w = 1, h = 1; const ok = (a, b) => a < C && b < R && L.at(a, b) === '#' && at(a, b) === -1; while (w < 3 && ok(c + w, r)) w++; const row = b => { for (let a = 0; a < w; a++) if (!ok(c + a, b)) return false; return true; }; while (h < 3 && row(r + h)) h++; const cs = []; for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) cs.push([c + a, r + b]); add(cs, { inner: true }); }
  // 성격 정하기
  let last = -1; list.forEach((b, i) => {
    let sh = -1, front = 0, walk = false; b.cells.forEach(([c, r]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => { const k = L.at(c + dx, r + dz); if (at(c + dx, r + dz) !== -2 && k !== '#') { front++; if (k === '-' || k === ',') walk = true; sh = Math.max(sh, -(dx * sun[0] + dz * sun[2]) / sl); } }));
    b.style = b.mural ? 'brickwalk' : q.pick(T.styles); b.walk = walk; let w = q.int(T.walls.length); if (w === last) w = (w + 1) % T.walls.length; last = w; b.wall = T.walls[w]; b.trim = q.pick(T.trim); if (Math.abs(lum(b.trim) - lum(b.wall)) < .12) b.trim = CREAM; if (lum(b.trim) < .42) b.trim = mix(b.trim, '#cfd6e6', .13); { const l = lum(b.wall) ** 2; b.wall = mix(b.wall, [l, l, l], .2); }
    // 해를 가리는 쪽 건물은 낮게 → 골목에 햇빛
    b.st = b.inner ? 4 + q.int(3) : sh > .35 ? (q() < .28 ? 4 : 3) : 4 + (q() < .45 ? 1 : 0) + (q() < .12 ? 1 : 0); if (b.mural) b.st = Math.max(4, b.st);
    b.hg = b.style === 'castiron' ? 4.3 : 4.1; b.hs = b.style === 'castiron' ? 3.6 : 3.3; b.H = b.hg + (b.st - 1) * b.hs + .35 + (i % 4) * .17; b.sh = q.int(4);
    b.x = b.z = 0; b.cells.forEach(([c, r]) => { const [x, z] = L.center(c, r); b.x += x / b.cells.length; b.z += z / b.cells.length; });
    b.surf = b.style === 'castiron' ? [0, .55] : b.style === 'brownstone' && q() < .55 ? [1, 0] : [0, 0];
  });
  return { list, at, C, R };
}
const lum = c => { const [r, g, b] = lin(c); return Math.sqrt(r * .3 + g * .59 + b * .11); };

/** 건물마다 드러난 면을 이어서 목록으로 */
function facesOf(L, P) {
  const out = []; const { list, at, C, R } = P;
  for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const hz = dz !== 0, A = hz ? R : C, B = hz ? C : R;
    for (let a = 0; a < A; a++) { let run = null; const end = () => { if (run) out.push(run); run = null; };
      for (let i = 0; i <= B; i++) { const c = hz ? i : a, r = hz ? a : i, me = i < B ? at(c, r) : -1; if (me < 0) { end(); continue; }
        const nb = at(c + dx, r + dz); let y0 = 0, type = 'open', key; if (nb === -2) { type = 'rim'; key = 'rim'; } else if (nb >= 0) { if (nb === me || list[nb].H >= list[me].H - .05) { end(); continue; } type = 'party'; y0 = list[nb].H; key = 'p' + nb; } else key = 'o';
        if (!run || run.b !== me || run.key !== key) { end(); run = { b: me, key, type, y0, nx: dx, nz: dz, i0: i, kinds: [], a, hz }; } run.i1 = i + 1; run.kinds.push(L.at(c + dx, r + dz)); } }
  }
  for (const f of out) {
    const ln = f.a + (f.nx + f.nz > 0 ? 1 : 0), w = f.hz ? L.z0 + ln * TILE : L.x0 + ln * TILE, o = f.hz ? L.x0 : L.z0; f.W = (f.i1 - f.i0) * TILE;
    // 바깥에서 볼 때 왼쪽 끝
    const rx = f.nz, rz = -f.nx, asc = (f.hz ? rx : rz) > 0, s = asc ? f.i0 : f.i1; f.x = f.hz ? o + s * TILE : w; f.z = f.hz ? w : o + s * TILE; f.cx = f.x + rx * f.W / 2; f.cz = f.z + rz * f.W / 2; f.uo = (Math.round((f.x + f.z) / 2) % 8) * 2; if (!asc) f.kinds.reverse();
    // 끝 모양: 볼록(모퉁이) / 이어짐 / 오목
    const probe = (d) => { const px = f.cx + rx * d * (f.W / 2 + .5), pz = f.cz + rz * d * (f.W / 2 + .5), solid = (x, z) => { const c = Math.floor((x - L.x0) / TILE), r = Math.floor((z - L.z0) / TILE); return at(c, r) === -2 ? false : L.at(c, r) === '#'; }; if (solid(px + f.nx * .5, pz + f.nz * .5)) return 'in'; return solid(px - f.nx * .5, pz - f.nz * .5) ? 'flat' : 'out'; }; f.e0 = probe(-1); f.e1 = probe(1);
  }
  return out;
}

/* ---------- 가려진 면 빼기 ----------
   카메라가 있는 칸에서 보이는 벽면만 골라 인덱스 버퍼를 다시 채운다 → 드로우콜 1개로 삼각형 1/3 */
function makeVis(L, P, faces, mesh, segs, low) {
  const g = mesh.geometry, src = g.index.array, dst = src.slice(), at = new THREE.BufferAttribute(dst, 1); at.setUsage(THREE.DynamicDrawUsage); g.setIndex(at);
  const nO = faces.length + P.list.length, own = Array.from({ length: nO + 1 }, () => [[], [], []]); segs.forEach(([o, c, a, b]) => own[o < 0 ? nO : o][c].push(a, b));
  const { C, R } = P, hh = new Float32Array(C * R); P.list.forEach(b => b.cells.forEach(([c, r]) => { hh[r * C + c] = b.H; }));
  const cell = (x, z) => { const c = Math.floor((x - L.x0) / TILE), r = Math.floor((z - L.z0) / TILE); return c < 0 || r < 0 || c >= C || r >= R ? -1 : r * C + c; };
  // 검사할 점들 (벽에서 1.1m 앞, 여러 높이) / 옥상은 칸마다
  const pts = Array.from({ length: nO }, () => []);
  faces.forEach((f, i) => { const H = P.list[f.b].H, rx = f.nz, rz = -f.nx, n = Math.max(2, Math.ceil(f.W / 2.6)); for (let k = 0; k <= n; k++) { const u = .15 + (f.W - .3) * k / n; for (const d of [.25, 1.15]) for (const y of [Math.max(2, f.y0 + .6), (f.y0 + H) / 2, H + .6]) pts[i].push(f.x + rx * u + f.nx * d, y, f.z + rz * u + f.nz * d); } });
  P.list.forEach((b, i) => b.cells.forEach(([c, r]) => { const [x, z] = L.center(c, r); for (const y of [1, 3.4, 6]) for (const d of [-1.3, 1.3]) pts[faces.length + i].push(x + d, b.H + y, z + d); }));
  const clear = (x, y, z, X, Y, Z, c0) => { const d = Math.hypot(X - x, Z - z), n = Math.max(1, Math.ceil(d / 1.1)); for (let i = 1; i < n; i++) { const t = i / n, c = cell(x + (X - x) * t, z + (Z - z) * t); if (c >= 0 && c !== c0 && hh[c] > y + (Y - y) * t) return false; } return true; };
  /* 칸마다 '보이는 면 표'를 만드는 일은 무거워서 여러 프레임에 나눔. 아직 안 본 면은 보이는 것으로 침 (pending = visible).
     표 값: 0 안 보임, 1 멀리 보임, 2 가까이 보임 (잔 소품·그림자까지) */
  const FROM = [[0, 0], [-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]], cache = new Map(), idle = []; let run = null;
  const entry = (x, y, z) => {
    const c0 = cell(x, z), yb = y < 5 ? 0 : Math.round(y / 3), key = c0 < 0 ? 1e6 + (Math.round(x / 8) + 200) * 4e4 + (Math.round(z / 8) + 200) * 64 + yb : c0 * 64 + yb; let e = cache.get(key); if (e) return e;
    const sx = c0 < 0 ? x : L.x0 + (c0 % C + .5) * TILE, sz = c0 < 0 ? z : L.z0 + (Math.floor(c0 / C) + .5) * TILE, Y = yb ? y + 1.5 : 4.2, lim = yb ? 58 : low ? 20 : 32, v = new Uint8Array(nO + 1).fill(1), nr = new Uint8Array(nO); v[nO] = 2;
    for (let o = 0; o < nO; o++) { const q = pts[o]; for (let i = 0; i < q.length; i += 3) if (Math.hypot(q[i] - sx, q[i + 1] - Y, q[i + 2] - sz) < lim) { nr[o] = v[o] = 2; break; } }
    cache.set(key, e = { v, nr, c0, sx, sz, Y, o: 0 }); return e;
  };
  /** 남은 면을 until(ms) 까지만 검사. 다 끝나면 true */
  const work = (e, until) => { for (; e.o < nO; e.o++) { if (performance.now() > until) return false; const q = pts[e.o]; let hit = 0; for (let i = 0; i < q.length && !hit; i += 3) for (const [a, b] of FROM) if (clear(e.sx + a, e.Y, e.sz + b, q[i], q[i + 1], q[i + 2], e.c0)) { hit = 1; break; } e.v[e.o] = hit ? e.nr[e.o] || 1 : 0; } return true; };
  let a0 = null, b0 = null, da = 0, db = 0, nCast = 0, nAll = 0; const now = new Uint8Array(nO + 1);
  const put = (list, n) => { for (let i = 0; i < list.length; i += 2) { dst.set(src.subarray(list[i], list[i + 1]), n); n += list[i + 1] - list[i]; } return n; };
  // 순서: 가까운 면의 그림자 부품 | 먼 면의 그림자 부품 | 보통 | 잔 소품(가까울 때만)
  const fill = () => { let n = 0; for (let o = 0; o <= nO; o++) if (now[o] > 1) n = put(own[o][0], n); nCast = n; for (let o = 0; o <= nO; o++) { if (now[o] === 1) n = put(own[o][0], n); if (now[o] && now[o] < 3) n = put(own[o][1], n); } for (let o = 0; o <= nO; o++) if (now[o] === 2) n = put(own[o][2], n); nAll = n; g.setDrawRange(0, n); at.clearUpdateRanges(); at.addUpdateRange(0, n); at.needsUpdate = true; };
  now.fill(2); fill(); mesh.castShadow = true;
  mesh.onBeforeShadow = () => g.setDrawRange(0, nCast); mesh.onAfterShadow = () => g.setDrawRange(0, nAll);
  // 카메라 방향(16방위)도 함께: 등 뒤의 면은 빼되, 가까운 그림자 부품은 남긴다
  const dir = new THREE.Vector3(); let sec = -2;
  // 출발 칸은 지금 다 해 두고, 나머지 걷는 칸은 출발점에서 가까운 순서로 한가할 때 미리
  work(entry(L.start.x, 2.9, L.start.z + 5.6), Infinity); work(entry(L.start.x, 3, L.start.z), Infinity);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if ('.o-x_'.includes(L.at(c, r))) idle.push(L.center(c, r)); idle.sort((a, b) => Math.hypot(a[0] - L.start.x, a[1] - L.start.z) - Math.hypot(b[0] - L.start.x, b[1] - L.start.z));
  const NB = [[4, 0], [-4, 0], [0, 4], [0, -4], [4, 4], [-4, 4], [4, -4], [-4, -4]];
  return info => {
    const cam = info.cam, c = cam && cam.position, m = info.momo || c; if (!c) return; const ea = entry(c.x, c.y, c.z), eb = c.y < 5 ? entry(m.x, 3, m.z) : ea, t0 = performance.now(), a = ea.v, b = eb.v;
    // 급한 것(지금 선 칸) 2ms, 그다음 이웃 칸·나머지 칸은 1.2ms 씩
    if (ea.o < nO || eb.o < nO) { if (work(ea, t0 + 2)) work(eb, t0 + 2); }
    else { if (run && run.o >= nO) run = null; if (!run && c.y < 5) for (let i = 0; i < 8 && !run; i++) { const n = NB[i], x = c.x + n[0], z = c.z + n[1], k = cell(x, z); if (k < 0 || hh[k]) continue; const e = entry(x, 3, z); if (e.o < nO) run = e; } if (!run) while (idle.length && !run) { const p = idle.shift(), e = entry(p[0], 3, p[1]); if (e.o < nO) run = e; } if (run) work(run, t0 + 1.2); }
    dir.set(0, 0, -1).applyQuaternion(cam.quaternion); const sc = Math.abs(dir.y) > .5 ? -1 : (Math.round(Math.atan2(dir.x, dir.z) / (Math.PI / 8)) + 16) % 16;
    const fa = ea.o >= nO ? 1 : 0, fb = eb.o >= nO ? 1 : 0; if (a === a0 && b === b0 && sc === sec && fa === da && fb === db) return; a0 = a; b0 = b; da = fa; db = fb; sec = sc;
    const half = Math.min(3.1, Math.atan(Math.tan((cam.fov || 55) * Math.PI / 360) * (cam.aspect || 1.5)) + .36), dx = Math.sin(sc * Math.PI / 8), dz = Math.cos(sc * Math.PI / 8), k = Math.cos(half);
    let ch = false; for (let i = 0; i <= nO; i++) {
      let v = Math.max(a[i], b[i]); const q = v && sc >= 0 && i < nO ? pts[i] : null;
      if (q) { let on = false; for (let j = 0; j < q.length && !on; j += 3) { const x = q[j] - c.x, z = q[j + 2] - c.z, d = Math.hypot(x, z); on = d < 5 || x * dx + z * dz > k * d; } if (!on) v = v === 2 ? 3 : 0; } // 3 = 그림자만
      if (v !== now[i]) { now[i] = v; ch = true; }
    }
    if (ch) fill();
  };
}

/* ========================================================= */
export async function create(ctx) {
  const { L, T, opts } = ctx, q = rng('buildings:' + L.key), night = T.night || 0, group = new THREE.Group(); group.name = 'buildings';
  const mural = L.mural, mats = makeMaterials(T, L.key), P = planBuildings(L, T, q), faces = facesOf(L, P), obstacles = [], p = new Pen();
  // 재질마다 버퍼 하나 (vin 은 보이는 면만 골라 그림: 아래 '가려진 면 빼기')
  const G = { wall: new Geo(16384), vin: new Geo(262144), glass: new Geo(4096), decal: new Geo(64), pane: new Geo(256), glow: new Geo(2048) }, geoAt = () => G;
  let F = null, B = null;
  const V = (c, o) => p.use(G.vin, c, o), fines = fn => (...a) => { const o = p.fine; p.fine = true; fn(...a); p.fine = o; }, casts = fn => (...a) => { const o = p.cast; p.cast = true; fn(...a); p.cast = o; };

  /* ----- 놓아도 되는 자리인지: 단어·출발·선물·동전·횡단보도 피하기, 길 폭 3m 지키기 ----- */
  const canStick = (u0, u1, pr) => {
    const a = p.world(u0 - .1, 0, 0), b = p.world(u1 + .1, 0, pr), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), z0 = Math.min(a[2], b[2]), z1 = Math.max(a[2], b[2]);
    const near = (o, r) => Math.hypot(Math.max(x0 - o.x, 0, o.x - x1), Math.max(z0 - o.z, 0, o.z - z1)) < r;
    if (L.spots.some(s => near(s, 2.3)) || near(L.start, 2) || near(L.gift, 3.1) || L.coins.some(c => near(c, .9)) || L.crosswalks.some(c => near(c, 2.6 + Math.max(0, Math.max(c.w, c.d) / 2 - 2)))) return false;
    for (let u = u0; u <= u1 + .01; u += Math.max(.5, (u1 - u0) / 3)) { let free = 0; for (let d = .5; d < 8; d += 1) { const w = p.world(u, 0, d), k = L.tileAt(w[0], w[2]); if (k === '#' || k === '=') break; free++; } if (free - pr < 3) return false; }
    return true;
  };
  const block = (u0, u1, d) => { const a = p.world(u0, 0, 0), b = p.world(u1, 0, d); obstacles.push({ x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, w: Math.abs(a[0] - b[0]), d: Math.abs(a[2] - b[2]) }); };

  /* ----- 작은 부품들 ----- */
  const snowcap = (x0, x1, z0, z1, y, h = .09) => { if (!T.snow) return; if (h < .11 && x1 - x0 < 5) { V(SNOW, { m: 'matte', fine: x1 - x0 < 1.3 }); p.box(x0 - .03, y - .01, z0, x1 + .03, y + h * .85, z1 + .035); return; } V(SNOW, { m: 'matte' }); p.cbox((x0 + x1) / 2, y + h * .42, (z0 + z1) / 2, x1 - x0 + .05, h, z1 - z0 + .06, h * .45); };
  const icicles = (x0, x1, y, z) => { if (!T.snow) return; for (let x = x0 + .1; x < x1; x += .16 + q() * .4) { V('#dff0ff', { m: 'gloss', fine: true }); p.at([x, y, z], [180, 0, 0], 1, () => p.cyl(0, 0, 0, .03 + q() * .02, 0, .14 + q() * .26, 4, '')); } };
  const pool = (x, y, w, h, c, k, z = .035) => { if (night < .05) return; p.use(G.glow, mul(c, k * night)); p.rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, z, [0, 0, 1, 1]); };
  const floorPool = (x, z, w, d, c, k) => { if (night < .05) return; p.use(G.glow, mul(c, k * night * (1 - .62 * (T.snow || 0)))); p.quad([x - w / 2, .07, z + d / 2], [x + w / 2, .07, z + d / 2], [x + w / 2, .07, z - d / 2], [x - w / 2, .07, z - d / 2], [0, 1, 0], [0, 0, 1, 1]); };
  const tex = (uv, x0, y0, x1, y1, z, o) => { V('#ffffff', o); p.rect(x0, y0, x1, y1, z, uv); };
  const decal = (uv, x0, y0, x1, y1, c = '#ffffff') => { p.use(G.decal, c, { m: [.85, 0, night * .12, 1] }); p.rect(x0, y0, x1, y1, .012, uv); };
  const wallE = () => B.style === 'castiron' && F && F.alley ? [0, 0, 0, 0] : [B.surf[0], B.surf[1], 0, 0];
  const lamp = (name, x, y, c, k = 1) => { V('#ffffff', FINE); p.at([x, y, 0], null, 1, () => p.stamp(part(name), c || IRON)); pool(x, y - .9, 2.7, 3.2, '#ffb052', .5 * k); floorPool(x, .9, 3.4, 2.8, '#ff9f45', .32 * k); };

  /** 벽 구멍 + 안쪽 면 */
  const hole = (x0, y0, x1, y1, d, c) => {
    F.holes.push([x0, y0, x1, y1]); V(c, { m: 'matte', ao: .72 }); const a = [.5, .78, .78, .5], b = [.78, .5, .5, .78];
    p.quad([x0, y0, 0], [x0, y0, -d], [x0, y1, -d], [x0, y1, 0], [1, 0, 0], null, b); p.quad([x1, y0, -d], [x1, y0, 0], [x1, y1, 0], [x1, y1, -d], [-1, 0, 0], null, a); p.quad([x0, y1, -d], [x1, y1, -d], [x1, y1, 0], [x0, y1, 0], [0, -1, 0], null, [.4, .4, .62, .62]); p.quad([x0, y0, 0], [x1, y0, 0], [x1, y0, -d], [x0, y0, -d], [0, 1, 0], null, b);
  };
  const glassQ = (x0, y0, x1, y1, z, lit, room) => { p.use(G.glass, '#ffffff', { m: [lit, 0, 0, 1] }); p.rect(x0, y0, x1, y1, z, uvR(room === undefined ? q.int(ROOMS) : room)); };
  const isLit = () => q() < night * .8 ? .72 + q() * .28 : 0;
  /** 창틀: 바깥 틀 + 가운데 가로대 + 세로대 n */
  const sash = (x0, y0, x1, y1, z, c, nv = 0, nh = 1, t = .065) => {
    V(c, { m: 'paint' }); const D = .07; p.box(x0, y0, z, x0 + t, y1, z + D, 'fr'); p.box(x1 - t, y0, z, x1, y1, z + D, 'fl'); p.box(x0, y1 - t, z, x1, y1, z + D, 'fd'); p.box(x0, y0, z, x1, y0 + t * 1.3, z + D, 'fu');
    for (let i = 1; i <= nh; i++) { const y = y0 + (y1 - y0) * i / (nh + 1); p.box(x0, y - t * .4, z, x1, y + t * .4, z + D * .9, 'fud'); } for (let i = 1; i <= nv; i++) { const x = x0 + (x1 - x0) * i / (nv + 1); p.box(x - t * .32, y0, z, x + t * .32, y1, z + D * .7, 'flr'); }
  };
  const FRAME = ['#fff4e0', '#3f5a5a', '#5a3a36', '#33405e', '#fff4e0'];
  /** 창문 하나 (가운데 x, 아래 y) */
  const win = (x, y, w, h, st, o = {}) => {
    const x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, tr = B.trim, fc = o.frame || B.frame; hole(x0, y, x1, y1, .24, mix(B.wall, tr, st === 'castiron' ? .6 : .25)); glassQ(x0, y, x1, y1, -.2, isLit(), o.room);
    if (st === 'brickwalk') sash(x0, y, x1, y1, -.2, fc, 3, 3, .05); else if (st === 'castiron') sash(x0, y, x1, y1, -.2, fc, 1, 1, .075); else sash(x0, y, x1, y1, -.2, fc, st === 'brownstone' ? 1 : 0, 1);
    V(tr, { m: 'matte' }); p.box(x0 - .1, y - .13, 0, x1 + .1, y, .13); snowcap(x0 - .1, x1 + .1, .0, .14, y, .1);
    if (st === 'tenement') { V(tr, { m: 'matte', c2: mix(tr, '#ffffff', .25) }); p.box(x0 - .14, y1, 0, x1 + .14, y1 + .27, .09); p.box(x - .13, y1 - .03, 0, x + .13, y1 + .35, .14); }
    else if (st === 'brownstone') { V(tr, { m: 'matte' }); p.box(x0 - .13, y, 0, x0, y1, .07, 'flr'); p.box(x1, y, 0, x1 + .13, y1, .07, 'flr'); p.box(x0 - .13, y1, 0, x1 + .13, y1 + .16, .1); p.box(x0 - .24, y1 + .16, 0, x1 + .24, y1 + .27, .24); for (const s of [x0 - .16, x1 + .06]) p.box(s, y1 - .04, 0, s + .1, y1 + .16, .18); snowcap(x0 - .24, x1 + .24, 0, .24, y1 + .27); }
    else if (st === 'brickwalk') { archTop(x, y1, w, .0, .22, tr); }
    if (o.arch) archFill(x0, x1, y1, w * .34, tr);
    if (o.extra === 'flowers') { V('#fff', FINE); p.at([x, y - .02, .1], null, Math.min(1.2, w / 1.12), () => p.stamp(part('flowers'), q.pick(['#fff4e0', '#4d7f8f', '#8a4f3a', '#d9704a']), q.pick(['#ff5d8a', '#e8453c', '#ff9a3c', '#c77bea']))); if (T.snow) snowcap(x - w * .5, x + w * .5, .08, .36, y + .24, .08); }
    if (o.extra === 'ac') { V('#fff', FINE); p.at([x + (w > 1.1 ? .12 : 0), y + .03, -.05], null, 1, () => p.stamp(part('ac'))); snowcap(x - .3, x + .52, -.0, .38, y + .55, .12); }
    if (o.extra === 'pots') { V('#fff', FINE); [-.3, .3].forEach((d, i) => { if (q() < .8) p.at([x + d, y, .02], [0, q() * 360, 0], .62 + q() * .2, () => p.stamp(part(i % 2 ? 'succulent' : 'pot'), q.pick(['#ff6f9d', '#ffd23f', '#57bfae']))); }); }
  };
  /** 납작한 벽돌 아치 장식 */
  const archTop = (x, y, w, z, t, c) => { V(c, { m: 'matte' }); const n = 7, W = w + .2; for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5, a = -u * 26; p.at([x + u * W, y + t * .5 + (.25 - u * u) * .32, z], [0, 0, a], 1, () => p.box(-W / n / 2 + .012, -t / 2 - .04, 0, W / n / 2 - .012, t / 2, i === 3 ? .13 : .08, 'fudlr')); } };
  /** 네모 구멍 위쪽을 둥근 아치로 */
  const archFill = (x0, x1, y1, h, c) => {
    const n = 7, cx = (x0 + x1) / 2, r = (x1 - x0) / 2, pt = i => { const a = Math.PI * i / n; return [cx - Math.cos(a) * r, y1 - h + Math.sin(a) * h]; };
    V(mix(B.wall, c, .5), { m: 'matte' }); for (let i = 0; i < n; i++) { const a = pt(i), b = pt(i + 1); p.quad([a[0], a[1], -.02], [b[0], b[1], -.02], [b[0], y1 + .01, -.02], [a[0], y1 + .01, -.02], [0, 0, 1]); const nx = cx - (a[0] + b[0]) / 2, ny = y1 - h - (a[1] + b[1]) / 2; p.quad([a[0], a[1], -.2], [b[0], b[1], -.2], [b[0], b[1], -.02], [a[0], a[1], -.02], [nx, ny, 0], null, [.5, .5, .7, .7]); }
    V(c, { m: 'matte' }); const q2 = i => { const a = Math.PI * i / n; return [Math.cos(a), Math.sin(a)]; }, R = (i, k, z) => { const [a, b] = q2(i); return [cx - a * (r + k), y1 - h + b * (h + k), z]; }; for (let i = 0; i < n; i++) { p.quad(R(i, 0, .1), R(i + 1, 0, .1), R(i + 1, .16, .1), R(i, .16, .1), [0, 0, 1]); const [a, b] = q2(i + .5); p.quad(R(i, .16, .1), R(i + 1, .16, .1), R(i + 1, .16, 0), R(i, .16, 0), [-a, b, 0]); p.quad(R(i, 0, 0), R(i + 1, 0, 0), R(i + 1, 0, .1), R(i, 0, .1), [a, -b, 0]); }
  };

  /** 벽에 붙은 반원 기둥 + 기둥머리 */
  const column = (x, y0, y1) => { const n = 5, z = .06, R = (i, r, y) => { const a = Math.PI * i / n; return [x - Math.cos(a) * r, y, z + Math.sin(a) * r]; }; for (const [a, b, ra, rb] of [[y0, y1, .15, .125], [y1, y1 + .2, .125, .2]]) for (let i = 0; i < n; i++) { const m = Math.PI * (i + .5) / n; p.quad(R(i, ra, a), R(i + 1, ra, a), R(i + 1, rb, b), R(i, rb, b), [-Math.cos(m), 0, Math.sin(m)]); } p.box(x - .22, y1 + .2, 0, x + .22, y1 + .3, .3); };
  /** 구멍을 뺀 벽 채우기 */
  const wallWith = (W, y0, y1, bands) => {
    const H = F.holes, ys = [...new Set([y0, y1, ...bands.map(b => b[0]), ...H.flatMap(h => [h[1], h[3]])].map(v => Math.round(v * 1000) / 1000))].filter(v => v >= y0 - .002 && v <= y1 + .002).sort((a, b) => a - b);
    for (let j = 0; j < ys.length - 1; j++) {
      const a = ys[j], b = ys[j + 1], mid = (a + b) / 2, hs = H.filter(h => h[1] < mid && h[3] > mid).sort((u, v) => u[0] - v[0]); let x = 0, col = B.wall, sf = wallE(); for (const bd of bands) if (mid > bd[0]) { col = bd[1]; if (bd[2]) sf = bd[2]; }
      const f = y => (y < .05 ? .66 : y < 1.2 ? .9 : y > y1 - .9 ? .8 : 1); p.use(G.wall, col, { m: sf }); const ao = [f(a), f(a), f(b), f(b)];
      const seg = (u0, u1) => { if (u1 - u0 > .004) p.rect(u0, a, u1, b, 0, [(u0 + F.uo) / 2, a / 2, (u1 + F.uo) / 2, b / 2], ao); };
      for (const h of hs) { seg(x, h[0]); x = Math.max(x, h[2]); } seg(x, W);
    }
  };

  /** 줄무늬 차양 (물결 치마) */
  const awning = casts((x0, x1, y, c1, c2, dep = 1.05, drop = .5) => {
    const n = Math.max(4, Math.round((x1 - x0) / .34)), s = (x1 - x0) / n, ym = y - drop * .38, zm = dep * .55, yb = y - drop, nn = [0, dep, drop];
    for (let i = 0; i < n; i++) {
      const a = x0 + i * s, b = a + s, c = i % 2 ? c2 : c1; V(c, { m: 'cloth', c2: mix(c, '#ffffff', .12) });
      p.quad([a, ym, zm], [b, ym, zm], [b, y, .02], [a, y, .02], [0, dep * .55, drop * .38]); p.quad([a, yb, dep], [b, yb, dep], [b, ym, zm], [a, ym, zm], [0, dep * .45, drop * .62]);
      V(c, { m: 'cloth' }); const v = .13, z = dep + .005; p.quad([a, yb - v, z], [b, yb - v, z], [b, yb, z], [a, yb, z], [0, .1, 1]); p.g.need(7, 15); const c0 = p.v((a + b) / 2, yb - v, z, 0, 0, 1, .002, .998); for (let k = 0; k <= 5; k++) { const t = Math.PI + Math.PI * k / 5; p.v((a + b) / 2 + Math.cos(t) * s / 2, yb - v + Math.sin(t) * .1, z, 0, 0, 1, .002, .998); if (k) p.tri(c0, c0 + k, c0 + k + 1); }
      V(mul(c, .5), { m: [.95, 0, .12 + night * .3, 1] }); p.quad([a, y - .03, .02], [b, y - .03, .02], [b, yb - .02, dep], [a, yb - .02, dep], [0, -1, .2]); p.quad([b, yb - v, dep - .01], [a, yb - v, dep - .01], [a, yb, dep - .01], [b, yb, dep - .01], [0, 0, -1]);
    }
    for (const [x, d] of [[x0, -1], [x1, 1]]) { V(c1, { m: 'cloth' }); const A = [x, y, .02], C1 = [x, ym, zm], D = [x, yb, dep], E1 = [x, yb - .13, dep], F1 = [x, y - .5, .02]; p.g.need(5, 9); const i = p.v(...A, d, 0, 0, .002, .998); [C1, D, E1, F1].forEach(k => p.v(...k, d, 0, 0, .002, .998)); for (let k = 1; k < 4; k++) d < 0 ? p.tri(i, i + k + 1, i + k) : p.tri(i, i + k, i + k + 1); }
    void nn; if (T.snow) { V(SNOW, { m: 'matte' }); p.quad([x0 + .05, yb + .1, dep], [x1 - .05, yb + .1, dep], [x1 - .05, y + .1, .02], [x0 + .05, y + .1, .02], [0, dep, drop]); p.quad([x0 + .05, yb, dep + .012], [x1 - .05, yb, dep + .012], [x1 - .05, yb + .1, dep], [x0 + .05, yb + .1, dep], [0, .2, 1]); icicles(x0 + .1, x1 - .1, yb - .2, dep); }
  });

  /** 문짝: 아래 판 + 유리 */
  const door = (x, y, w, h, c, z, o = {}) => {
    V(c, { m: 'paint', c2: mix(c, '#ffffff', .1) }); p.rect(x - w / 2, y, x + w / 2, y + h, z); V(mul(c, .72), { m: 'paint' }); const gh = o.glass === undefined ? .52 : o.glass;
    if (gh) { const y0 = y + h * (1 - gh) - .06; V(mix(c, '#ffffff', .22), { m: 'paint' }); p.box(x - w * .36, y0 - .05, z, x + w * .36, y + h - .1, z + .04, 'fudlr'); glassQ(x - w * .3, y0 + .02, x + w * .3, y + h - .17, z + .045, night > .05 ? .9 : 0, o.room); if (o.bars) { V(IRON, { m: 'iron' }); for (let i = 1; i < 4; i++) p.box(x - w * .3 + i * w * .15 - .012, y0, z + .045, x - w * .3 + i * w * .15 + .012, y + h - .16, z + .075, 'flr'); } }
    V(mix(c, '#ffffff', .16), { m: 'paint' }); const ph = gh ? h * (1 - gh) - .32 : h * .4; p.box(x - w * .34, y + .16, z, x + w * .34, y + .16 + ph, z + .035, 'fudlr'); if (!gh) p.box(x - w * .34, y + h * .54, z, x + w * .34, y + h - .16, z + .035, 'fudlr');
    V('#ffcf4a', { m: 'brass' }); p.ball(x + w * .4, y + h * .45, z + .07, .05, .05, .05, 7); V('#c99a3a', { m: 'brass' }); p.box(x - w * .36, y + .03, z, x + w * .36, y + .13, z + .02, 'fu');
  };

  /* ----- 가게 앞 ----- */
  let shopN = q.int(T.shops.length);
  const shop = (x0, x1, blade) => {
    const si = shopN++ % T.shops.length, name = T.shops[si], [bg, fg, ac] = signColor(T, si), W = x1 - x0, aw = T.awn[si % T.awn.length], dL = q() < .5, dw = 1.25, top = 3.02, pil = .2, D = .85, em = .26 + night * .3;
    const wood = mix(bg, '#33283a', lum(bg) > .75 ? .55 : .12), dx = dL ? x0 + pil + dw / 2 + .05 : x1 - pil - dw / 2 - .05, s0 = dL ? x0 + pil + dw + .16 : x0 + pil, s1 = dL ? x1 - pil : x1 - pil - dw - .16;
    // 진열장 (안쪽 방 + 물건)
    F.holes.push([x0 + .02, 0, x1 - .02, top]);
    V('#ffffff', { m: [.8, 0, em, 1] }); p.rect(s0, .5, s1, top, -D, AT.room(si % 2)); V('#e8a868', { m: [.8, 0, em * .7, 1] }); p.quad([s0, .5, 0], [s0, .5, -D], [s0, top, -D], [s0, top, 0], [1, 0, 0]); p.quad([s1, .5, -D], [s1, .5, 0], [s1, top, 0], [s1, top, -D], [-1, 0, 0]); V('#ffe9c0', { m: [.8, 0, em, 1] }); p.quad([s0, top, -D], [s1, top, -D], [s1, top, 0], [s0, top, 0], [0, -1, 0]); V('#c98a55', { m: [.6, 0, em * .5, 1] }); p.quad([s0, .56, 0], [s1, .56, 0], [s1, .56, -D], [s0, .56, -D], [0, 1, 0]);
    p.fine = true; const ic = part(KIND[name] || 'star'), n = Math.max(2, Math.min(3, Math.floor((s1 - s0) / .95))); for (let i = 0; i < n; i++) { const x = s0 + (s1 - s0) * (i + .5) / n, big = i === (n >> 1); V('#fff1d8', { m: 'in' }); const hh = big ? .34 : .16; p.cyl(x, .56, -.42, .26, .22, hh, 10); if (big) p.at([x, .56 + hh + .43, -.42], [0, (q() - .5) * 40, 0], .82, () => p.stamp(ic)); else for (let j = 0; j < 4; j++) { V(q.pick([ac, aw, '#ffd23f', '#57bfae', '#ff8fb3', '#fff4e0']), { m: 'in' }); const a = (j % 2 - .5) * .26, yy = .56 + hh + (j > 1 ? .3 : 0); j % 3 ? p.box(x + a - .12, yy, -.54, x + a + .12, yy + .28, -.3) : p.cyl(x + a, yy, -.42, .12, .12, .28, 8); } }
    for (let i = 0; i < 2; i++) { const x = s0 + (s1 - s0) * (i ? .74 : .26); V('#3a3048', { m: 'iron' }); p.bar([x, top, -.4], [x, top - .32, -.4], .012); V(aw, { m: 'gloss' }); p.cyl(x, top - .5, -.4, .17, .05, .2, 10, ''); V('#fff0c0', { m: 'glow' }); p.ball(x, top - .5, -.4, .08, .08, .08, 8); }
    p.fine = false;
    // 유리 + 살
    p.use(G.pane, '#ffffff', { m: 'gloss' }); p.rect(s0, .5, s1, top, -.04); V(wood, { m: 'paint' }); const bays = Math.max(1, Math.round((s1 - s0) / 1.5)); for (let i = 0; i <= bays; i++) { const x = s0 + (s1 - s0) * i / bays; p.box(x - .04, .5, -.08, x + .04, top, .03, 'flr'); } p.box(s0, 2.42, -.08, s1, 2.5, .02, 'fud'); p.box(s0, .44, -.1, s1, .56, .08);
    V(mix(wood, '#ffffff', .06), { m: 'paint' }); p.box(s0 - .03, 0, -.06, s1 + .03, .46, 0, 'f'); V(ac, { m: 'paint' }); for (let i = 0; i < bays; i++) { const a = s0 + (s1 - s0) * i / bays + .12, b = s0 + (s1 - s0) * (i + 1) / bays - .12; p.box(a, .1, 0, b, .38, .035, 'fudlr'); }
    // 문
    V(wood, { m: 'paint' }); p.box(dx - dw / 2 - .08, 0, -.4, dx - dw / 2, top, .02, 'fr'); p.box(dx + dw / 2, 0, -.4, dx + dw / 2 + .08, top, .02, 'fl'); p.quad([dx - dw / 2, 2.62, -.36], [dx + dw / 2, 2.62, -.36], [dx + dw / 2, top, -.36], [dx - dw / 2, top, -.36], [0, 0, 1]); V('#a89a92'); p.quad([dx - dw / 2, .03, .02], [dx + dw / 2, .03, .02], [dx + dw / 2, .03, -.4], [dx - dw / 2, .03, -.4], [0, 1, 0], null, [.9, .9, .55, .55]);
    door(dx, .04, dw, 2.56, ac, -.34, { glass: .62, room: 2 }); tex(AT.open, dx - .22, 1.52, dx + .22, 1.74, -.27, { m: [.7, 0, .15 + night * .5, 1] });
    // 기둥 + 간판 + 처마
    V(wood, { m: 'paint', c2: mix(wood, '#ffffff', .08) }); for (const x of [x0 + pil / 2, x1 - pil / 2]) { p.box(x - pil / 2, 0, 0, x + pil / 2, 3.86, .12, 'flr'); V(ac, { m: 'paint' }); p.box(x - pil / 2 + .05, .5, .12, x + pil / 2 - .05, 2.8, .14, 'flr'); V(wood, { m: 'paint' }); p.cbox(x, .2, .08, pil + .1, .4, .2, .04); p.cbox(x, 3.86, .1, pil + .12, .2, .3, .05); }
    const sw = Math.min(W - pil * 2 - .1, 5.2), cx = (x0 + x1) / 2, sh = Math.min(.72, sw / 4), sy = 3.2; V(wood, { m: 'paint' }); p.box(x0 + pil, top, 0, x1 - pil, 3.92, .08, 'fud'); V(bg, { m: 'paint' }); p.cbox(cx, sy + sh / 2, .13, sw, sh + .08, .12, .04); tex(AT.sign(si % 4), cx - sh * 2, sy, cx + sh * 2, sy + sh, .195, { m: [.45, 0, night * .32, 1] });
    V(wood, { m: 'paint', c2: mix(wood, '#ffffff', .15) }); p.cbox(cx, 4.0, .16, W + .06, .14, .36, .05); snowcap(x0, x1, 0, .34, 4.07, .13); icicles(x0, x1, 3.93, .32);
    awning(x0 + .1, x1 - .1, 3.12, aw, CREAM, 1.05, .5);
    const nl = 2; for (let i = 0; i < nl; i++) { const x = cx + (i - (nl - 1) / 2) * sw / nl; V('#fff', FINE); p.at([x, 4.12, .02], null, .78, () => p.stamp(part('goose'), IRON)); } pool(cx, 3.6, W * 1.1, 1.7, '#ffc070', .24, .21); pool(cx, 1.7, W * 1.3, 4, '#ffb050', .2, .05); floorPool(cx, 1.5, W * 1.25, 4.6, '#ffa850', .52);
    // 튀어나온 입체 상징
    if (blade) { p.fine = true; const bx = blade > 0 ? x1 - .1 : x0 + .1; V(IRON, { m: 'iron' }); p.tube([[bx, 5.12, 0], [bx, 5.12, 1.3]], .035, 6); p.tube([[bx, 4.6, 0], [bx, 4.98, .2], [bx, 5.1, .62]], .022, 5, false); p.ball(bx, 5.12, 1.32, .06, .06, .06, 7); p.bar([bx, 5.12, .5], [bx, 4.9, .55], .012); p.bar([bx, 5.12, 1.05], [bx, 4.9, 1.0], .012); V('#fff'); const e0 = M.matte[2]; M.matte[2] = M.gloss[2] = night * .3; p.at([bx, 4.36, .78], [0, 90, 0], 1.06, () => p.stamp(ic)); M.matte[2] = M.gloss[2] = e0; p.fine = false; }
  };

  /* ----- 골목 쪽 1층 소품: [이름, 너비, 그리기(가운데 x)] ----- */
  const GRAY = '#7d8597', used = [], bagOf = {}; let mtN = 0;
  /** 섞은 주머니에서 그림 하나: 25m(+여유) 안에 같은 그림이 있으면 다른 것. 다 가까우면 -1 */
  const take = (kd, x) => { const w = p.world(x, 1.5, 0), b = bagOf[kd] || (bagOf[kd] = q.shuffle([...Array(NART[kd]).keys()])); for (let i = 0; i < b.length; i++) if (used.every(u => u[0] !== kd || u[1] !== b[i] || Math.hypot(u[2] - w[0], u[3] - w[2]) >= 26.5)) { const [v] = b.splice(i, 1); b.push(v); used.push([kd, v, w[0], w[2]]); return v; } return -1; };
  const slats = (x, x0, y0, x1, y1) => { const i = take('shutter', x); if (i >= 0) tex(AT.shutter(i), x0, y0, x1, y1, -.14, { m: [.5, .1, night * .1, 1] }); else { const c = q.pick(T.awn); for (let k = 0, n = 11, d = (y1 - y0) / n; k < n; k++) { V(mix(c, k % 2 ? '#ffffff' : '#30304a', .12), { m: 'paint' }); p.rect(x0, y0 + k * d, x1, y0 + (k + 1) * d, -.14); } } };
  const ALLEY = {
    shutter: [3.1, x => { const w = 1.36, h = 2.75; hole(x - w, 0, x + w, h, .2, GRAY); slats(x, x - w, .1, x + w, h); V('#4a4f63', { m: 'iron' }); p.box(x - w, 0, -.14, x + w, .11, -.05, 'fu'); V(B.trim); p.box(x - w - .16, 0, 0, x - w, h, .07, 'flr'); p.box(x + w, 0, 0, x + w + .16, h, .07, 'flr'); V('#8f97a8', { m: 'iron', c2: '#aab2c2' }); p.cbox(x, h + .14, .12, w * 2 + .3, .34, .36, .08); snowcap(x - w - .15, x + w + .15, -.02, .3, h + .31); icicles(x - w, x + w, h - .03, .28); lamp('goose', x, h + .75); }],
    back: [2.1, x => { const c = q.pick(['#3f7f8c', '#c9503f', '#5a7a4a', '#d9973a', '#5f5f9a']), st = canStick(x - .85, x + .85, .75), y = st ? .4 : .06, w = 1.12, h = 2.25; hole(x - w / 2, y, x + w / 2, y + h, .18, B.trim); door(x, y, w, h, c, -.14, { glass: .34, bars: 1 }); V(B.trim); p.box(x - w / 2 - .13, y - .0, 0, x - w / 2, y + h, .08, 'flr'); p.box(x + w / 2, y, 0, x + w / 2 + .13, y + h, .08, 'flr'); p.box(x - w / 2 - .2, y + h, 0, x + w / 2 + .2, y + h + .2, .12);
      if (st) { V('#b9b2ae', { c2: '#cfc8c2' }); p.cbox(x, .2, .36, 1.6, .4, .72, .04); p.cbox(x, .1, .82, 1.6, .2, .3, .04); V(IRON, { m: 'iron' }); for (const s of [-.74, .74]) { p.tube([[x + s, .4, .1], [x + s, 1.25, .1], [x + s, 1.25, .62], [x + s, .95, .92], [x + s, 0, .92]], .025, 5); } block(x - .85, x + .85, .98); }
      V(mix(c, '#ffffff', .1), { m: 'paint' }); p.at([x, y + h + .5, 0], [18, 0, 0], 1, () => p.box(-.85, -.03, 0, .85, .03, .72)); V(IRON, { m: 'iron' }); for (const s of [-.72, .72]) p.bar([x + s, y + h + .1, .02], [x + s, y + h + .36, .5], .018); snowcap(x - .84, x + .84, .1, .66, y + h + .42, .1); lamp('cage', x + .95, 2.15); V('#ffffff'); tex(AT.no(q.int(10)), x - .98, 1.75, x - .74, 1.99, .03, { m: 'paint' }); }],
    wood: [2.4, x => { const c = q.pick(['#9c5f38', '#7a4a34', '#b87842']), w = 1.7, h = 2.4; hole(x - w / 2, .04, x + w / 2, h, .16, B.trim); for (let i = 0; i < 8; i++) { V(mul(c, .85 + ((i * 5) % 4) * .09), { m: 'matte' }); p.box(x - w / 2 + i * w / 8 + .008, .06, -.14, x - w / 2 + (i + 1) * w / 8 - .008, h, -.09, 'flr'); } V(IRON, { m: 'iron' }); for (const y of [.5, 1.85]) for (const s of [-1, 1]) { p.box(Math.min(x + s * .1, x + s * .82), y, -.09, Math.max(x + s * .1, x + s * .82), y + .1, -.06, 'fud'); p.ball(x + s * .12, y + .05, -.07, .07, .07, .03, 7); } for (const s of [-1, 1]) p.at([x + s * .1, 1.15, -.05], null, 1, () => p.tube([[-.05, 0, 0], [-.05, -.12, .02], [.05, -.12, .02], [.05, 0, 0]], .014, 5)); archTop(x, h, w, 0, .26, B.trim); lamp('lantern', x, h + .62, IRON, .8); }],
    posters: [1.9, x => { const n = 2; for (let i = 0; i < n; i++) { const pk = take('poster', x); if (pk < 0) continue; p.at([x - .45 + i * .9, 1.75 + (i % 2 ? .12 : -.04), .015 + i * .006], [0, 0, (q() - .5) * 9], 1, () => { p.use(G.decal, '#ffffff', { m: [.9, 0, night * .12, 0] }); p.rect(-.42, -.63, .42, .63, 0, AT.poster(pk)); V('#efe6d2'); for (const [a, b] of [[-.36, .58], [.36, .58]]) p.rect(a - .07, b - .04, a + .07, b + .04, .004); }); } }],
    tag: [2.6, x => { const i = take('tag', x); if (i >= 0) decal(AT.tag(i), x - 1.25, .55, x + 1.25, 3.05); else ALLEY.barwin[1](x); }],
    meters: [1.5, x => { mtN++; V('#6f8f9c', { m: 'iron', fine: true }); p.tube([[x - .62, .02, .12], [x - .62, 2.0, .12], [x + .5, 2.0, .12]], .035, 6); p.tube([[x - .46, .76, .12], [x + .62, .76, .12], [x + .62, .02, .12]], .035, 6); V('#fff', FINE); for (const d of [-.38, .02, .42]) p.at([x + d, 1.42, 0], null, 1, () => p.stamp(part('meter'))); V('#e8b23a', { m: 'paint' }); p.at([x - .62, .4, .14], null, 1, () => p.cyl(0, -.03, .0, .09, .09, .05, 8)); }],
    vent: [1.5, x => { V('#a9b1c0', { m: 'iron', c2: '#c5ccd8' }); p.cbox(x, 1.7, .16, 1.0, .85, .34, .06); V('#5d6478', { m: 'iron' }); for (let i = 0; i < 5; i++) p.box(x - .38, 1.4 + i * .125, .32, x + .38, 1.46 + i * .125, .36, 'fud'); V('#c5ccd8', { m: 'iron' }); const top = B.hg + B.hs * .8; p.cyl(x, 2.1, .2, .17, .17, top - 2.1, 10, ''); for (let y = 2.4; y < top; y += .95) p.cyl(x, y, .2, .195, .195, .09, 10, ''); p.at([x, top, .2], null, 1, () => { p.tube([[0, -.05, 0], [0, .16, .05], [0, .26, .2], [0, .26, .42]], .175, 9); }); F.block.push([x - .35, x + .35]); snowcap(x - .5, x + .5, 0, .33, 2.12); }],
    barwin: [1.7, x => { const y = 1.35; hole(x - .55, y, x + .55, y + 1.15, .22, B.trim); glassQ(x - .55, y, x + .55, y + 1.15, -.19, night > .05 ? .95 : 0); V(IRON, { m: 'iron' }); for (let i = 0; i <= 5; i++) p.bar([x - .5 + i * .2, y + .02, .05], [x - .5 + i * .2, y + 1.13, .05], .018); p.box(x - .6, y + .3, .04, x + .6, y + .34, .07, 'fud'); p.box(x - .6, y + .82, .04, x + .6, y + .86, .07, 'fud'); V(B.trim); p.box(x - .7, y - .14, 0, x + .7, y, .13); p.box(x - .7, y + 1.15, 0, x + .7, y + 1.4, .09); snowcap(x - .7, x + .7, 0, .13, y); V('#fff'); if (q() < .7) p.at([x + .2, y, .06], null, .7, () => p.stamp(part('pot'), '#ffd23f')); }],
    lampOnly: [.9, x => lamp('cage', x, 2.6)],
    dock: [4.2, x => { const w = 1.55, st = canStick(x - 1.95, x + 1.95, .95), y = st ? .85 : .02, h = 2.6; hole(x - w, y, x + w, y + h, .2, GRAY); slats(x, x - w, y + .02, x + w, y + h); if (st) { V('#a9a29c', { c2: '#c2bab2' }); p.cbox(x, .42, .45, 3.8, .85, .96, .05); for (let i = 0; i < 6; i++) { V(i % 2 ? '#3a3448' : '#ffc72e', { m: 'paint' }); p.box(x - 1.86 + i * .62, .62, .92, x - 1.24 + i * .62, .8, .945, 'fud'); } V('#33303f', { m: 'gloss' }); for (const s of [-1.1, 1.1]) p.cbox(x + s, .32, .97, .3, .34, .14, .05); block(x - 1.95, x + 1.95, 1); }
      V('#5f6b86', { m: 'iron', c2: '#7f8ba6' }); p.cbox(x, y + h + .3, .55, 3.7, .13, 1.15, .04); V(IRON, { m: 'iron' }); for (const s of [-1.6, 1.6]) p.bar([x + s, y + h + 1.15, .02], [x + s, y + h + .36, 1.0], .02); snowcap(x - 1.85, x + 1.85, 0, 1.12, y + h + .36, .14); lamp('goose', x, y + h + 1.0); }],
  };
  /** 벽을 따라 늘어진 전구 줄 */
  const festoon = fines((x0, x1, y) => { const n = Math.max(1, Math.round((x1 - x0) / 2.6)), w = (x1 - x0) / n, pts = []; for (let i = 0; i < n; i++) for (let k = 0; k <= 6; k++) { if (i && !k) continue; const t = k / 6; pts.push([x0 + (i + t) * w, y - Math.sin(t * Math.PI) * .32, .2]); } V('#3a3048', { m: 'iron' }); p.tube(pts, .012, 4, false); for (let i = 0; i <= n; i++) p.box(x0 + i * w - .03, y - .04, 0, x0 + i * w + .03, y + .04, .2, 'fudlr'); pts.forEach((a, i) => { if (i % 2 === 0) return; V(['#ffe08a', '#ffb347', '#ff8f7a', '#ffe9b0'][(i >> 1) % 4], { m: [.3, 0, .35 + night * .65, 1] }); p.ball(a[0], a[1] - .1, a[2], .062, .08, .062, 7); V('#3a3048'); p.cyl(a[0], a[1] - .05, a[2], .03, .025, .05, 5, ''); }); pool((x0 + x1) / 2, y - .3, (x1 - x0) * 1.25, 1.9, '#ffb050', .36); });

  /* ----- 브라운스톤 현관 계단 ----- */
  const stoop = casts((x, right) => {
    const deep = canStick(x - 1.15, x + 1.15, 2.05), ok = deep || canStick(x - 1.15, x + 1.15, 1.05), n = deep ? 6 : 4, pr = deep ? 1.9 : 1.02, y = ok ? n * .19 : .2, w = 1.5, h = 2.5, c = q.pick(['#2f6b57', '#a8323a', '#2d4a7a', '#33283a', '#c98a2f']), st = mix(B.wall, B.trim, .35);
    hole(x - w / 2, y, x + w / 2, y + h + .42, .36, B.trim); for (const s of [-1, 1]) door(x + s * w / 4, y, w / 2 - .02, h, c, -.3, { glass: .5, room: 0 }); glassQ(x - w / 2, y + h + .04, x + w / 2, y + h + .42, -.3, night > .05 ? 1 : 0, 0); V(c, { m: 'paint' }); p.box(x - w / 2, y + h, -.32, x + w / 2, y + h + .06, -.22, 'fud');
    V(B.trim); for (const s of [-1, 1]) { const a = x + s * (w / 2 + .16); p.box(a - .15, y - .02, 0, a + .15, y + h + .42, .16, 'flr'); p.cbox(a, y + .14, .1, .38, .3, .26, .03); p.cbox(a, y + h + .36, .1, .38, .16, .28, .04); p.box(a - .1, y + h + .46, 0, a + .1, y + h + .72, .34); } p.box(x - w / 2 - .32, y + h + .42, 0, x + w / 2 + .32, y + h + .66, .16); V(B.trim, { c2: mix(B.trim, '#ffffff', .25) }); p.cbox(x, y + h + .8, .26, w + .95, .2, .56, .06); snowcap(x - w / 2 - .45, x + w / 2 + .45, 0, .52, y + h + .9, .14); icicles(x - 1.1, x + 1.1, y + h + .7, .5);
    V('#fff', FINE); for (const s of [-1, 1]) p.at([x + s * (w / 2 + .52), y + 1.75, 0], null, 1, () => p.stamp(part('lantern'), IRON)); pool(x, y + 1.6, 4.2, 3.6, '#ffb75a', .6, .17); floorPool(x, 1.8, 4.2, 4, '#ffa850', .4); tex(AT.no(q.int(10)), x + w / 2 + .38, y + 1.98, x + w / 2 + .66, y + 2.26, .03, { m: 'paint' });
    if (!ok) { V('#b9aea6'); p.cbox(x, .1, .14, w + .3, .2, .34, .04); return; }
    for (let i = 0; i < n; i++) { const d = pr - i * (pr - .55) / (n - 1), t = (i + 1) * .19; V(mul(st, .93 + (i % 2) * .05), { c2: mix(st, '#ffffff', .12) }); p.cbox(x, t - .095, d / 2, w + .34, .2, d, .035); snowcap(x - w / 2 - .1, x + w / 2 + .1, i === n - 1 ? .05 : d - (pr - .55) / (n - 1), d, t, .05); }
    V(IRON, { m: 'iron' }); for (const s of [-1, 1]) { const a = x + s * (w / 2 + .1), r = (z, k) => [a, k + .02, z]; V(st); p.cbox(a + s * .1, .24, pr + .02, .3, .5, .3, .05); V(IRON, { m: 'iron' }); p.cyl(a + s * .1, .48, pr + .02, .045, .04, .62, 8); V('#ffcf4a', { m: 'brass' }); p.ball(a + s * .1, 1.17, pr + .02, .075, .075, .075, 9); V(IRON, { m: 'iron' }); p.tube([r(.06, y + .92), r(.5, y + .92), [a + s * .08, 1.02, pr - .02]], .032, 6); const m = deep ? 8 : 5; for (let i = 0; i <= m; i++) { const z = .1 + (pr - .16) * i / m, k = z < .5 ? 0 : (z - .5) / (pr - .5), yy = y - Math.floor(Math.max(0, (z - .5) / ((pr - .5) / (n - 1)))) * .19; p.bar([a + s * .08 * k, Math.max(.18, yy - .05), z], [a + s * .08 * k, y + .92 + (1.02 - y - .92) * k, z], .014); } }
    V('#fff'); for (const s of [-1, 1]) if (q() < .75) p.at([x + s * (w / 2 + .48), 0, .3], null, .8, () => p.stamp(part('bush'), q.pick(['#d9704a', '#fff4e0', '#4d7f8f']))); block(x - w / 2 - .35, x + w / 2 + .35, pr + .15); void right;
  });

  /* ----- 돌출창 (3면) : 2~3층 ----- */
  const bayWin = casts((x, y0, y1, w) => {
    const d = .8, s = .55, c = mix(B.trim, B.wall, .25), pts = [[x - w / 2 - s, 0], [x - w / 2, d], [x + w / 2, d], [x + w / 2 + s, 0]], fl = Math.round((y1 - y0) / B.hs);
    for (let k = 0; k < 3; k++) { const a = pts[k], b = pts[k + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / Math.PI; p.at([a[0], y0, a[1]], [0, ang, 0], 1, () => {
      for (let f = 0; f < fl; f++) { const Y = f * B.hs, wy = Y + .75, wh = B.hs - 1.25, m = k === 1 ? .2 : .13; V(c, { c2: mix(c, '#ffffff', .1) }); p.rect(0, Y, len, wy, 0); p.rect(0, wy + wh, len, Y + B.hs, 0); p.rect(0, wy, m, wy + wh, 0); p.rect(len - m, wy, len, wy + wh, 0); V(mix(c, '#ffffff', .2)); p.box(.1, Y + .16, 0, len - .1, Y + .58, .035, 'fudlr'); glassQ(m, wy, len - m, wy + wh, -.05, isLit()); sash(m, wy, len - m, wy + wh, -.05, B.frame, k === 1 ? 2 : 0, 1, .055); V(B.trim); p.box(-.03, wy - .1, 0, len + .03, wy, .09, 'fudlr'); p.box(-.03, Y - .08, 0, len + .03, Y + .08, .1, 'fudlr'); if (T.snow) snowcap(0, len, 0, .1, wy, .08); }
      V(B.trim, { c2: mix(B.trim, '#ffffff', .2) }); p.box(-.06, fl * B.hs, -.04, len + .06, fl * B.hs + .22, .16); }); }
    // 지붕과 아래 받침
    const top = y1 + .22; V('#5a6b74', { m: 'iron' }); const P2 = k => pts.map(a => [x + (a[0] - x) * k, a[1] * k]); const lid = (y, yy, k, up) => { const a = P2(1.04), b = P2(k); for (let i = 0; i < 3; i++) { const n = up ? [0, 1, .5] : [0, -1, .5]; const Q = [[a[i][0], y, a[i][1]], [a[i + 1][0], y, a[i + 1][1]], [b[i + 1][0], yy, b[i + 1][1]], [b[i][0], yy, b[i][1]]]; up ? p.quad(Q[0], Q[1], Q[2], Q[3], n) : p.quad(Q[3], Q[2], Q[1], Q[0], n); } }; lid(top, top + .4, .2, true); if (T.snow) { V(SNOW); lid(top + .08, top + .5, .2, true); } V(B.trim, { ao: .8 }); lid(y0 - .06, y0 - .6, .25, false);
  });

  /* ----- 비상계단: 층마다 발판, 지그재그 계단, 화분 ----- */
  const fireEscape = casts((x0, x1, floors, y0) => {
    const D = 1.1, z0 = .04, flip = q.int(2);
    floors.forEach((y, i) => {
      V(IRON, { m: 'iron' }); for (let k = 0; k < 6; k++) p.box(x0, y, z0 + k * D / 6 + .02, x1, y + .05, z0 + (k + 1) * D / 6 - .035, 'fud'); p.box(x0 - .02, y - .06, D, x1 + .02, y + .07, D + .05); p.box(x0 - .02, y - .06, 0, x0 + .04, y + .07, D, 'dlru'); p.box(x1 - .04, y - .06, 0, x1 + .02, y + .07, D, 'dlru');
      const rail = (a, b, n) => { for (const h of [.52, .98]) p.bar([a[0], y + h, a[1]], [b[0], y + h, b[1]], h > .9 ? .026 : .016); for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; p.bar([x, y, z], [x, y + .98, z], k % n ? .012 : .026); } }; rail([x0, D], [x1, D], Math.round((x1 - x0) / .3)); rail([x0, .04], [x0, D], 4); rail([x1, .04], [x1, D], 4);
      for (const x of [x0 + .25, x1 - .25]) p.bar([x, y - .72, .02], [x, y - .04, D - .1], .022);
      // 다음 층으로 가는 계단
      if (i < floors.length - 1) { const Y = floors[i + 1], L2 = Math.min(x1 - x0 - .8, 2.5), s = (i + flip) % 2 ? 1 : -1, cx = (x0 + x1) / 2, a = cx - s * L2 / 2, b = cx + s * L2 / 2; for (const z of [.5, .95]) { p.tube([[a, y + .06, z], [b, Y + .02, z]], .032, 4, false); p.bar([a, y + .82, z], [b, Y + .8, z], .016); } for (let k = 1; k < 12; k++) { const t = k / 12, xx = a + (b - a) * t, yy = y + (Y - y) * t; p.box(xx - .1, yy, .5, xx + .1, yy + .03, .95, 'fud'); } }
      if (T.snow) { snowcap(x0, x1, .08, D, y + .05, .1); snowcap(x0, x1, D - .02, D + .05, y + .98, .05); icicles(x0, x1, y - .05, D); }
      const n = 1 + q.int(3); V('#fff', FINE); for (let k = 0; k < n; k++) p.at([x0 + .3 + q() * (x1 - x0 - .6), y + .05, D - .22], [0, q() * 360, 0], .85 + q() * .3, () => p.stamp(part(q() < .6 ? 'pot' : 'succulent'), q.pick(['#ff6f9d', '#ffd23f', '#ff9a3c', '#c77bea', '#57bfae'])));
    });
    // 아래 사다리
    if (y0 !== null) { V(IRON, { m: 'iron' }); const x = flip ? x0 + .42 : x1 - .42, y = floors[0]; for (const s of [-.19, .19]) p.bar([x + s, y0, D + .1], [x + s, y + 1.0, D + .1], .022); for (let h = y0 + .15; h < y + .9; h += .3) p.bar([x - .19, h, D + .1], [x + .19, h, D + .1], .014); }
  });

  /* ----- 처마 ----- */
  const cornice = casts((W, y, st, f) => {
    const l = (d) => f.e0 === 'out' ? -d : .0, r = (d) => f.e1 === 'out' ? W + d : W, tr = B.trim, tl = mix(tr, '#ffffff', .22), step = (n, w, fn) => { const k = Math.max(2, Math.round(W / n)); for (let i = 0; i < k; i++) fn((i + .5) * W / k); };
    const bar = (y0, y1, d, o) => { V(tr, o || { c2: tl }); const a = l(d), b = r(d); p.cbox((a + b) / 2, (y0 + y1) / 2, d / 2 - .02, b - a, y1 - y0, d + .04, Math.min(.06, (y1 - y0) * .3)); };
    if (st === 'brownstone') { bar(y - .95, y - .82, .14); bar(y - .82, y - .22, .07); step(.95, 0, x => { V(tr); p.box(x - .11, y - .8, 0, x + .11, y - .2, .3); p.box(x - .08, y - .92, 0, x + .08, y - .8, .18); V(tl); p.box(x + .2, y - .68, .05, x + .75, y - .36, .1, 'fudlr'); }); bar(y - .22, y - .06, .42); bar(y - .06, y + .12, .6); snowcap(l(.6), r(.6), 0, .58, y + .12, .2); icicles(l(.5), r(.5), y - .06, .56); }
    else if (st === 'tenement') { bar(y - .8, y - .68, .12); step(.55, 0, x => { V(tr); p.box(x - .09, y - .55, 0, x + .09, y - .18, .24); }); bar(y - .2, y - .04, .34); bar(y - .04, y + .1, .48); if (W > 7) { const cx = W / 2; V(tr, { c2: tl }); p.cbox(cx, y + .42, .1, 2.2, .6, .22, .06); p.at([cx, y + .72, .1], [90, 0, 0], 1, () => p.cyl(0, -.1, 0, .62, .62, .2, 14, 'ud')); V(tl); p.at([cx, y + .72, .2], [90, 0, 0], 1, () => p.cyl(0, 0, 0, .34, .34, .05, 12)); } snowcap(l(.48), r(.48), 0, .46, y + .1, .18); icicles(l(.4), r(.4), y - .04, .44); }
    else if (st === 'castiron') { bar(y - .7, y - .56, .16); step(.7, 0, x => { V(tl); p.at([x, y - .38, 0], [0, 0, 45], 1, () => p.box(-.11, -.11, 0, .11, .11, .09, 'fudlr')); }); bar(y - .2, y - .02, .4); bar(y - .02, y + .12, .54); step(2.66, 0, x => { V(tr); p.cbox(x + W / Math.max(2, Math.round(W / 2.66)) / 2 - .001, y + .4, .14, .3, .5, .3, .05); p.cyl(x + W / Math.max(2, Math.round(W / 2.66)) / 2, y + .64, .14, .14, 0, .34, 6, ''); }); snowcap(l(.54), r(.54), 0, .52, y + .12, .18); icicles(l(.45), r(.45), y - .02, .5); }
    else { step(.42, 0, x => { V(mul(B.wall, 1.05)); p.box(x - .1, y - .62, 0, x + .1, y - .2, .12); }); bar(y - .2, y + .0, .18, { c2: tl }); snowcap(l(.18), r(.18), 0, .16, y, .14); }
  });

  /* ========== 2. 면마다 입면 짜기 ========== */
  let fi = 0;
  for (const f of faces) {
    F = f; B = P.list[f.b]; B.frame = B.frame || q.pick(FRAME); p.own = f.i = fi++; p.frame(f.x, f.z, f.nx, f.nz); f.holes = []; f.block = [];
    const { W } = f, st = B.style, H = B.H, par = f.type === 'open' ? .75 : .45, inner = f.type !== 'open';
    // 옆으로 이웃한 같은 줄의 벽보다 튀어나온 난간 뒷면
    V(mul(B.wall, .8)); p.box(0, H - .02, -.28, W, H + par, -.0, 'b'); V(B.trim, { c2: mix(B.trim, '#ffffff', .15) }); p.cbox(W / 2, H + par + .05, -.13, W + .02, .14, .42, .04); snowcap(-.04, W + .04, -.32, .06, H + par + .1, .17);
    if (inner) { // 이웃 지붕 위로 보이는 옆벽
      if (f.type === 'party' && H - f.y0 > 2.6 && W >= 4) { const n = Math.floor(W / 4); for (let i = 0; i < n; i++) for (let s = 1; s < B.st; s++) { const y = B.hg + (s - 1) * B.hs + .85; if (y > f.y0 + .7 && y + 1.6 < H - .5 && q() < .8) win((i + .5) * W / n, y, 1.1, 1.6, 'plain'); } }
      wallWith(W, f.y0 - .05, H + par, []); continue;
    }
    const wx = (x, z) => (x - f.x) * f.nz + (z - f.z) * -f.nx, near = (x, z) => Math.abs((x - f.x) * f.nx + (z - f.z) * f.nz) < .3;
    const zones = []; L.spots.forEach(s => { if (s.nx === f.nx && s.nz === f.nz && near(s.wx, s.wz)) { const u = wx(s.wx, s.wz); if (u > 0 && u < W) zones.push([u - 1.98, u + 1.98, 0, 4.55]); } });
    let mz = null; if (mural && mural.nx === f.nx && mural.nz === f.nz && near(mural.x, mural.z)) { const u = wx(mural.x, mural.z); if (u > 0 && u < W) { const mh = Math.min(6.7, Math.max(5.2, mural.w * .58)); mz = [u - mural.w / 2 + .15, u + mural.w / 2 - .15, .55, .55 + mh]; zones.push([mz[0] - .1, mz[1] + .1, 0, mz[3] + .75]); f.mural = mz; } }
    const hit = (x0, x1, y0, y1) => zones.some(z => x0 < z[1] && x1 > z[0] && y0 < z[3] && y1 > z[2]);
    const walk = f.kinds.filter(k => k === '-' || k === ',').length > f.kinds.length / 2, base = st === 'castiron' ? null : mix(B.wall, st === 'brownstone' ? B.trim : '#3a3448', st === 'brownstone' ? .3 : .32);
    f.alley = !walk; const bn = Math.max(1, Math.round(W / (st === 'castiron' ? 2.66 : st === 'brickwalk' ? 2.9 : 2.45))), bw = W / bn;
    // 벽화와 같은 줄의 비상계단·돌출 간판은 멀리 떨어뜨려 골목에서 비스듬히 봐도 글자가 가리지 않게
    const mu = mural && mural.nx === f.nx && mural.nz === f.nz && near(mural.x, mural.z) ? wx(mural.x, mural.z) : null, clearM = u => mu === null || Math.abs(u - mu) > mural.w / 2 + 11;
    const fe = (st === 'tenement' || (st === 'brickwalk' && q() < .4)) && W > 7 && !mz ? 1 : 0, bays = []; for (let i = 0; i < bn; i++) bays.push((i + .5) * bw);
    let feI = -1; if (fe) { const c = []; for (let i = 0; i < bn - 1; i++) if (clearM(bays[i] + bw / 2) && !zones.some(z => bays[i] - 1 < z[1] && bays[i + 1] + 1 > z[0])) c.push(i); if (c.length) feI = q.pick(c); }
    const feR = feI >= 0 ? [bays[feI] - 1, bays[feI + 1] + 1] : null;
    // --- 1층 ---
    let segs = [[f.e0 === 'in' ? 1.15 : .3, W - (f.e1 === 'in' ? 1.15 : .3)]]; zones.forEach(z => { segs = segs.flatMap(([a, b]) => z[0] >= b || z[1] <= a ? [[a, b]] : [[a, z[0] - .05], [z[1] + .05, b]].filter(s => s[1] - s[0] > .8)); });
    let stoopX = null;
    for (const [a, b] of segs) {
      const len = b - a;
      if (walk && st === 'brownstone' && len > 3.4 && q() < .72) { const right = q() < .5, sx = right ? b - 1.45 : a + 1.45; stoop(sx, right); stoopX = sx; let u0 = right ? a : sx + 1.5, u1 = right ? sx - 1.5 : b; const n = Math.floor((u1 - u0) / 2.1); for (let i = 0; i < n; i++) win(u0 + (u1 - u0) * (i + .5) / n, 1.45, 1.15, 1.95, st, { extra: q() < .75 ? 'flowers' : null }); }
      else if (walk && len > 3.2) { const n = Math.max(1, Math.round(len / 6.2)), w = len / n; for (let i = 0; i < n; i++) shop(a + i * w + (i ? .08 : 0), a + (i + 1) * w - (i < n - 1 ? .08 : 0), clearM(a + (i + .5) * w) && (i === n - 1 || q() < .5) ? (q() < .5 ? 1 : -1) : 0); }
      else {
        const sd = (L.start.x - f.x) * f.nx + (L.start.z - f.z) * f.nz, su = wx(L.start.x, L.start.z), behind = f.nz < 0 && sd > 0 && sd < 9 && su > -4 && su < W + 4; // 출발 카메라 바로 뒤 벽엔 튀어나온 것 금지
        const pool0 = behind ? ['posters', 'tag', 'barwin', 'meters'] : walk ? ['back', 'barwin', 'posters'] : st === 'brickwalk' ? ['dock', 'shutter', 'tag', 'back', 'posters', 'vent', 'barwin', 'meters', 'wood'] : ['back', 'shutter', 'barwin', 'tag', 'wood', 'meters', 'posters', 'vent', 'shutter']; let left = len, pick = [], tries = 0; const bag = q.shuffle(pool0);
        while (left > .9 && tries++ < 24) { const k = bag[tries % bag.length] || 'lampOnly', w = ALLEY[k][0]; if (w + .15 <= left && (k !== 'meters' || (mtN < 2 && !pick.includes(k))) && (pick[pick.length - 1] !== k) && !(w > 2.5 && pick.some(e => ALLEY[e][0] > 2.5) && len < 9)) { pick.push(k); left -= w + .15; } }
        if (!pick.length) pick = len > .9 ? ['lampOnly'] : []; pick = q.shuffle(pick); const gap = left / (pick.length + 1); let u = a + gap; pick.forEach(k => { const w = ALLEY[k][0]; if (k === 'vent' && feR && u + w / 2 + .4 > feR[0] && u + w / 2 - .4 < feR[1]) k = 'posters'; ALLEY[k][1](u + w / 2); u += w + .15 + gap; });
        if (!walk && len > 5 && q() < .55) festoon(a + .2, b - .2, 3.72);
      }
    }
    // --- 위층 창문 ---
    let bayI = -1; if (st === 'brownstone' && W > 7) { const c = bays.map((_, i) => i).filter(i => i > 0 || f.e0 !== 'in').filter(i => bays[i] > 1.7 && bays[i] < W - 1.7 && !hit(bays[i] - 1.6, bays[i] + 1.6, B.hg - .5, B.hg + 1) && !(stoopX !== null && Math.abs(stoopX - bays[i]) < 1.7 && B.hg < 4.4)); if (c.length && q() < .7) bayI = q.pick(c); }
    const wS = { tenement: [1.12, 1.8], brownstone: [1.12, 1.95], castiron: [1.75, 2.5], brickwalk: [1.95, 2.05], }[st];
    for (let s = 1; s < B.st; s++) { const y = B.hg + (s - 1) * B.hs + (st === 'castiron' ? .5 : .78);
      bays.forEach((x, i) => { if (i === bayI && s <= Math.min(2, B.st - 2)) return; if (hit(x - wS[0] / 2 - .1, x + wS[0] / 2 + .1, y - .2, y + wS[1] + .3) || f.block.some(b => x - wS[0] / 2 < b[1] && x + wS[0] / 2 > b[0] && s === 1)) return; const onFe = feI >= 0 && (i === feI || i === feI + 1), r = q(); win(x, y, Math.min(wS[0], bw - .7), wS[1], st, { arch: st === 'castiron', extra: onFe ? null : st === 'castiron' || st === 'brickwalk' ? (r < .12 ? 'pots' : null) : r < .2 ? 'flowers' : r < (st === 'tenement' ? .36 : .24) && !T.snow ? 'ac' : r < .45 ? 'pots' : null }); });
      // 층 사이 띠 / 주철 기둥
      const yb = B.hg + (s - 1) * B.hs; if (st === 'castiron') { V(B.trim, { c2: mix(B.trim, '#fff', .15) }); const l = f.e0 === 'out' ? -.22 : 0, r = f.e1 === 'out' ? W + .22 : W; if (!hit(0, W, yb - .1, yb + .2)) { p.cbox((l + r) / 2, yb + .06, .11, r - l, .26, .24, .05); snowcap(l, r, 0, .22, yb + .19, .09); } for (let i = 0; i <= bn; i++) { const x = Math.min(W - .19, Math.max(.19, i * bw)); if (hit(x - .2, x + .2, yb, yb + 3)) continue; V(B.trim); p.box(x - .19, yb + .19, 0, x + .19, yb + .5, .3); column(x, yb + .5, yb + B.hs - .56); } }
      else if (s === 1 && !mz) { const l = f.e0 === 'out' ? -.1 : 0, r = f.e1 === 'out' ? W + .1 : W; V(B.trim); p.box(l, yb + .02, 0, r, yb + .2, .11); snowcap(l, r, 0, .11, yb + .2, .08); }
      else if (st === 'brickwalk' && !hit(0, W, yb, yb + .4)) for (let i = 1; i < bn; i++) { V('#3a4058', { m: 'iron' }); p.at([i * bw, yb + .15, .03], null, 1, () => { for (let k = 0; k < 5; k++) p.at([0, 0, 0], [0, 0, k * 72], 1, () => p.box(-.035, 0, -.02, .035, .2, .03, 'fulr')); p.ball(0, 0, .03, .06, .06, .04, 7); }); }
    }
    if (bayI >= 0) bayWin(bays[bayI], B.hg + .22, B.hg + .22 + Math.min(2, B.st - 2) * B.hs, 1.5);
    if (feI >= 0) { const fl = []; for (let s = 1; s < B.st; s++) fl.push(B.hg + (s - 1) * B.hs + .28); fireEscape(bays[feI] - .95, bays[feI + 1] + .95, fl, walk ? 3.6 : 2.7); }
    // 모퉁이돌, 빗물관
    if (st !== 'castiron') for (const [e, x, s] of [[f.e0, 0, 1], [f.e1, W, -1]]) if (e === 'out' && st !== 'brickwalk') { for (let y = .0, i = 0; y < H - 1; y += .52, i++) { if (hit(x - .5, x + .5, y, y + .5)) continue; const w = i % 2 ? .52 : .34; V(mix(B.trim, B.wall, .18)); p.box(Math.min(x - s * .045, x + s * w), y + .02, 0, Math.max(x - s * .045, x + s * w), y + .5, .045); } }
    if (f.e1 !== 'out' && !zones.some(z => z[1] > W - .35)) { const x = W - .15, c = q.pick(['#8a5a3a', '#5f8f86', '#4a5068']); V(c, { m: 'iron' }); p.cyl(x, .25, .12, .06, .06, H - 1.1, 7, ''); p.tube([[x, .3, .12], [x, .1, .16], [x, .06, .34]], .06, 7); for (let y = 1.4; y < H - 1; y += 2.2) p.cyl(x, y, .12, .08, .08, .07, 7, ''); p.cbox(x, H - .82, .15, .3, .3, .28, .05); }
    cornice(W, H, st, f);
    const bands = []; if (base && !mz) { bands.push([0, base, st === 'brownstone' ? [1, 0, 0, 0] : wallE()], [.75, B.wall, wallE()]); }
    if (st === 'brickwalk' && !walk && !mz) { bands.length = 0; bands.push([0, B.pt = B.pt || q.pick(['#3f6f7a', '#e0a63f', '#b9503f', '#e6dcc8', '#5f6fa0']), [0, .3, 0, 0]], [1.05, B.wall, wallE()]); }
    wallWith(W, 0, H + par, bands);
    if (mz) { for (const s of [.28, .72]) { V('#fff'); const x = mz[0] + (mz[1] - mz[0]) * s; p.at([x, mz[3] + .28, 0], null, 1.7, () => p.stamp(part('goose'), '#2f3a54')); pool(x, mz[3] - 1.5, (mz[1] - mz[0]) * .7, 5, '#ffc987', .13, .05); } }
  }

  /* ========== 3. 지붕 ========== */
  for (const b of P.list) {
    B = b; p.own = faces.length + b.i; p.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; const c = q.pick(['#8b8791', '#a59c96', '#7d8794', '#9a8a86', '#8f9a94']), set = new Set(b.cells.map(e => e.join()));
    p.use(G.wall, c, { m: [0, 1, 0, 0] }); for (const [i, j] of b.cells) { const x = L.x0 + i * TILE, z = L.z0 + j * TILE; p.quad([x, b.H, z + 4], [x + 4, b.H, z + 4], [x + 4, b.H, z], [x, b.H, z], [0, 1, 0], [x / 2, z / 2, x / 2 + 2, z / 2 + 2]); }
    // 옥상 소품: 칸마다 하나씩
    p.cast = true;
    const cs = q.shuffle(b.cells), put = (name, [i, j], r, s, A, B2, dx = 0, dz = 0) => { const [x, z] = L.center(i, j); V('#fff'); p.at([x + dx, b.H, z + dz], [0, r, 0], s, () => p.stamp(part(name), A, B2)); return [x + dx, z + dz]; };
    const full = cs.filter(([i, j]) => set.size > 1 && ((set.has([i + 1, j].join()) || set.has([i - 1, j].join())) || (set.has([i, j + 1].join()) || set.has([i, j - 1].join()))));
    let k = 0; const nxt = () => full[k++] || null; let e;
    if (!b.mural && full.length && q() < (b.inner ? .16 : .4) && (e = nxt())) { const [x, z] = put('tower', e, q.int(4) * 90, .92 + q() * .16); if (T.snow) { V(SNOW); p.cyl(x, b.H + 5.18, z, 1.4, .1, .95, 14, ''); p.cyl(x, b.H + 5.08, z, 1.36, 1.4, .1, 14, 'd'); } }
    p.fine = true;
    if (full.length > 2 && q() < .7 && (e = nxt())) { put('hatch', e, q.int(4) * 90, 1, mix(b.wall, '#ffffff', .1)); if (T.snow) { const [x, z] = L.center(...e); V(SNOW); p.cbox(x, b.H + 2.55, z, 2.7, .24, 2.7, .1); } }
    if (!b.inner && full.length > 2 && q() < .25 && (e = nxt())) { put('coop', e, q.int(4) * 90, 1.05); }
    if ((!b.inner || q() < .4) && (e = nxt())) put('chimney', e, q() < .5 ? 90 : 0, 1, mul(b.wall, .95), b.trim, 1, -1);
    if ((!b.inner || q() < .4) && (e = nxt())) { put('turbine', e, 0, 1, null, null, -.8, .7); if (q() < .6) put('ac', e, q.int(4) * 90, 1.7, null, null, .8, -.6); }
    if (!b.inner && (e = cs[cs.length - 1])) q() < .5 ? put('antenna', e, q() * 180, 1.1, null, null, .9, .9) : put('dish', e, q() * 360, 1.1, null, null, -1, 1);
    // 옥상 파티 전구
    if (!b.inner && full.length > 3 && q() < .3) { const [a, z] = L.center(...full[0]), [a2, z2] = L.center(...full[full.length - 1]); if (Math.hypot(a - a2, z - z2) > 3) { V('#6a4632'); for (const [x, y] of [[a, z], [a2, z2]]) p.cyl(x, b.H, y, .06, .05, 2.8, 6); const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([a + (a2 - a) * t, b.H + 2.75 - Math.sin(t * Math.PI) * .7, z + (z2 - z) * t]); } V('#3a3048'); p.tube(pts, .015, 4, false); pts.forEach((o, i) => { V(['#ffe08a', '#ff8f7a', '#8fe0d0'][i % 3], { m: [.3, 0, .3 + night * .7, 1] }); p.ball(o[0], o[1] - .1, o[2], .09, .11, .09, 5); }); } }
    p.fine = false;
  }
  p.cast = false; p.own = -1;

  /* ========== 4. 그림자용 간단한 껍데기 (틈새도 막아 줌) ========== */
  const X = new Geo(1024); p.use(X, '#4a3a44'); for (const b of P.list) for (const [i, j] of b.cells) { p.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; const x = L.x0 + i * TILE, z = L.z0 + j * TILE, y = b.H - .06; p.quad([x, y, z + 4], [x + 4, y, z + 4], [x + 4, y, z], [x, y, z], [0, 1, 0]); }
  for (const f of faces) { p.frame(f.x, f.z, f.nx, f.nz); const d = f.type === 'open' ? -.98 : -.3, a = f.e0 === 'out' ? .98 : 0, b = f.e1 === 'out' ? .98 : 0; p.rect(a, f.y0, f.W - b, P.list[f.b].H - .06, d); }

  /* ========== 5. 네온 + 벽화 + 메시 만들기 ========== */
  const neon = makeSigns(L, T, opts.words || [], p, geoAt); group.add(neon.group); const extra = [neon.tex];
  const mf = faces.find(f => f.mural);
  if (mf) { const [a, b, y0, y1] = mf.mural, t = await muralTexture(T, opts.mural || { big: 'Aa' }, b - a, y1 - y0), g = new Geo(8); p.frame(mf.x, mf.z, mf.nx, mf.nz); p.use(g, '#ffffff'); const mk = (x, y, u, v) => { p.e = [((x + mf.uo) / 2) / 16, (y / 2) / 16, v, 1]; return p.v(x, y, .008, 0, 0, 1, u, v); }; mk(a, y0, 0, 0); mk(b, y0, 1, 0); mk(b, y1, 1, 1); mk(a, y1, 0, 1); p.tri(0, 1, 2); p.tri(0, 2, 3); const me = new THREE.Mesh(g.geometry(), mats.mural(t)); me.name = 'mural'; me.receiveShadow = true; me.renderOrder = 1; group.add(me); extra.push(t); }
  const proxy = new THREE.Mesh(X.geometry(), mats.proxy); proxy.castShadow = true; proxy.name = 'bld-proxy'; group.add(proxy);
  for (const k of Object.keys(G)) { if (!G[k].ni) continue; const me = new THREE.Mesh(G[k].geometry(), mats[k]); me.name = 'bld-' + k; me.receiveShadow = k !== 'glow' && k !== 'pane'; me.renderOrder = { decal: 1, pane: 2, glow: 5 }[k] || 0; me.frustumCulled = false; group.add(me); if (k === 'vin') G.vinMesh = me; }
  const vis = makeVis(L, P, faces, G.vinMesh, G.vin.segs, ctx.quality === 'low'), vm = G.vinMesh; for (const k of Object.keys(G)) G[k] = null;
  // 코앞 투명 재질도 로딩 때 함께 컴파일되도록 안 보이는 메시로 달아 둠
  { const w = new THREE.Mesh(vm.geometry, mats.vinFade); w.name = 'bld-vin-warm'; w.visible = false; w.receiveShadow = true; group.add(w); }
  /** 카메라에서 가장 가까운 벽까지 (차양·비상계단이 1.4m 나오므로 여유를 두고 3.9m 에서 바꿈) */
  const wallNear = c => { if (c.y > 14) return false; for (const e of L.edges) { const dx = Math.max(Math.min(e.x0, e.x1) - c.x, 0, c.x - Math.max(e.x0, e.x1)), dz = Math.max(Math.min(e.z0, e.z1) - c.z, 0, c.z - Math.max(e.z0, e.z1)); if (dx * dx + dz * dz < 15.2) return true; } return false; };

  return {
    group, signs: neon.signs, obstacles,
    update(dt, t, info) { if (info) { vis(info); if (info.cam) vm.material = wallNear(info.cam.position) ? mats.vinFade : mats.vin; } for (let i = 0; i < neon.signs.length; i++) neon.signs[i]._tick(dt, t); },
    dispose() { neon.signs.forEach(s => s.dispose()); extra.forEach(t => t.dispose()); group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && !o.material.map.userData.shared) o.material.map.dispose(); o.material.dispose(); } }); },
  };
}
