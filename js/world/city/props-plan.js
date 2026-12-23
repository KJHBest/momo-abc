/* =========================================================
   props-plan: 소품·이웃·자동차 자리 정하기 (props.js 와 life.js 가 같은 계획표를 나눠 씀)
   규칙: 단어 자리·출발·선물·동전·횡단보도는 비워 두고, 지나갈 폭은 언제나 3m 이상.
         단어·선물을 찍는 카메라 구역(zone)에는 0.7m 보다 높은 것을 두지 않음.
         표지 화면(L.key === 'title')에서는 모모와 카메라 사이(차도 쪽)를 비움.
   ========================================================= */
import { rng } from '../kit.js';
import { Nav } from '../layout.js';
import { M } from './props-models.js';
import { CAR } from './props-cars.js';

const memo = new WeakMap(), D = 180 / Math.PI;
/** 가리는 상자들 [x, z, w, d, y0, y1] (모델 기준). 없으면 w×d×h 전체 */
const TREE = [[0, 0, .5, .5, 0, 3.2], [0, 0, 3, 3, 3.1, 6.2]];
const OCC = {
  tree: TREE, treeA: TREE, pine: [[0, 0, 2, 2, .6, 3], [0, 0, 1.2, 1.2, 3, 4.7]], lamp: [[0, 0, .4, .4, 0, 5.4], [0, .75, .4, 1.2, 4.4, 5.6]], signal: [[0, 0, .5, .5, 0, 5.2], [0, 0, .95, .6, 2.1, 4.1]], signpost: [[0, 0, .2, .2, 0, 3.3], [.68, 0, 1.24, .1, 2.88, 3.22]],
  cafe: [[0, 0, 1.8, 1, 0, 1], [0, 0, 2.3, 2.3, 1.85, 2.5]], hoop: [[0, 0, .7, .7, 0, 3], [0, .66, 1.4, .8, 2.3, 3.5]], subway: [[0, 0, 2.3, 4, 0, 1.3], [0, 1.92, 2.3, .5, 0, 2.85]], icecart: [[0, 0, 1.5, .9, 0, 1.3], [0, 0, 1.9, 1.9, 1.9, 2.5]], cone: [], leafpile: [], snowpile: [],
};
const NOCC = { vendor: [[0, .48, 2.1, 1.1, 0, 1.4], [.35, .3, 2.6, 2.6, 2.4, 3.5], [-.1, -.5, .95, .8, 0, 2]], busker: [[0, .1, 1.5, 1.2, 0, 1.45]], bunny: [[0, 0, 1.5, 1.2, 0, 1.45]], tortoise: [[0, 0, 1.8, .7, 0, 1.6]] };
const boxes = (L0, x, z, ry, s = 1, y = 0, out = []) => { const a = ry / D, c = Math.cos(a), n = Math.sin(a); for (const [ox, oz, w, d, y0, y1] of L0) if (y1 * s + y > .7) out.push({ x: x + (ox * c + oz * n) * s, z: z + (oz * c - ox * n) * s, w: (Math.abs(w * c) + Math.abs(d * n)) * s, d: (Math.abs(w * n) + Math.abs(d * c)) * s, y0: y + y0 * s, y1: y + y1 * s }); return out; };
/** 동네마다 다른 살림: curb 길가, wall 벽 앞 [모델, 개수], sets 골목 무더기 번호, line 머리 위 줄 */
const LOCAL = {
  village: { curb: ['bench', 'easel', 'hydrant', 'planter', 'rack', 'bookcart', 'mailbox', 'planter'], wall: [['bookcart', 2], ['easel', 2]], sets: [3, 4, 5, 8, 9, 1], own: [[['easel', 0], ['pot', 1.2]], [['bookcart', 0], ['crates', 1.7]]], line: ['flags', 'laundry', 'flags', 'bulbs'] },
  soho: { curb: ['rack', 'sculpt', 'basket', 'planter', 'hydrant', 'sculpt2', 'signpost', 'news'], wall: [['rail', 2], ['sculpt', 1]], sets: [2, 3, 4, 5, 9, 10], own: [[['rail', 0], ['boxes', 1.7]], [['sculpt2', 0], ['pot', 1.4], ['pot', -1.4]]], line: ['bulbs', 'laundry', 'bulbs', 'laundry'] },
  alphabet: { curb: ['blocks', 'hydrant', 'news', 'boombox', 'boxes', 'bench', 'mailbox', 'basket'], wall: [['blocks', 2], ['boombox', 2]], sets: [0, 1, 2, 6, 7, 8], own: [[['blocks', 0], ['milk', 1.4]], [['boombox', 0], ['can', 1.2]]], line: ['laundry', 'flags', 'laundry', 'flags'] },
  dumbo: { curb: ['dock', 'rack', 'crates', 'hydrant', 'basket', 'reel', 'bench', 'signpost'], wall: [['icecart', 1], ['reel', 2], ['dock', 1]], sets: [1, 2, 3, 6, 8, 7], own: [[['reel', 0], ['pallet', 1.5]], [['dock', 0], ['crates', 1.8]]], line: ['bulbs', 'flags', 'bulbs', 'laundry'] },
  autumn: { curb: ['bench', 'hay', 'planter', 'mailbox', 'pumpkins', 'basket', 'hydrant', 'bench'], wall: [['scarecrow', 1], ['hay', 2], ['apples', 2]], sets: [1, 3, 5, 9], own: [[['pumpkins', 0], ['leafpile', 1.3]], [['leafpile', 0], ['pot', 1.1]], [['hay', 0], ['pumpkins', 1.5]], [['apples', 0], ['leafpile', 1.4]]], line: ['flags', 'bulbs', 'laundry', 'flags'] },
  chinatown: { curb: ['crates', 'bamboo', 'basket', 'boxes', 'hydrant', 'milk', 'bamboo', 'signpost'], wall: [['stonelion', 2], ['bamboo', 3]], sets: [1, 2, 6, 7, 0], own: [[['bamboo', 0], ['crates', 1.4]], [['stonelion', 0], ['bamboo', 1.2]]], line: ['lantern', 'lantern', 'bulbs', 'lantern', 'laundry'] },
  broadway: { curb: ['news', 'ropes', 'basket', 'showsign', 'hydrant', 'mailbox', 'ropes', 'signpost'], wall: [['popcorn', 1], ['showsign', 2], ['ropes', 1]], sets: [0, 2, 7, 10, 6], own: [[['ropes', 0]], [['showsign', 0], ['boxes', 1.5]]], line: ['bulbs', 'flags', 'bulbs', 'bulbs'] },
  snow: { curb: ['mailbox', 'sled', 'bench', 'snowpile', 'hydrant', 'gifts', 'basket', 'snowpile'], wall: [['cocoa', 1], ['sled', 2], ['gifts', 2]], sets: [1, 2, 5, 8], own: [[['snowpile', 0], ['boxes', 1.6]], [['snowpile', 0], ['can', 1.3]], [['snowman', 0]], [['gifts', 0], ['snowpile', 1.4]], [['sled', 0], ['snowpile', 1.5]]], line: ['xmas', 'xmas', 'bulbs', 'laundry'] },
};
export const ROAD_Y = -.12;
/** 이웃들이 차지하는 자리 (m) */
const NPC = { vendor: { w: 2.1, d: 2.1 }, busker: { w: 1.7, d: 1.5 }, bunny: { w: 1.7, d: 1.25 }, tortoise: { w: 1.8, d: .8 }, rat: { w: 5.2, d: .62, soft: 1 }, window: { w: 1.9, d: .1, soft: 1 }, skater: { w: 0, d: 0, soft: 1 } };

export function plan(L, T) {
  if (memo.has(L)) return memo.get(L);
  const q = rng('props:' + L.key + ':' + T.id), nav = L.nav, f = nav.f.slice(), W = nav.w, H = nav.h, tl = L.tile;
  const items = [], obstacles = [], rects = [], lines = [], npc = [], parked = [], npcObstacles = [];
  const base = new Nav(L.grid, L.cols, L.rows, L.x0, L.z0).f; // 건물 계단 등이 이미 막은 칸을 알아내기 위한 원래 지도
  const taken = (x, z, rx, rz) => { for (let j = nav.iz(z - rz + .1); j <= nav.iz(z + rz - .1); j++) for (let i = nav.ix(x - rx + .1); i <= nav.ix(x + rx - .1); i++) { const k = j * W + i; if (base[k] && !nav.f[k]) return true; } return false; };
  const G = (i, j) => i >= 0 && j >= 0 && i < W && j < H ? f[j * W + i] : 0;
  const kind = (x, z) => L.tileAt(x, z), walk = (h) => h === '.' || h === 'o' || h === '-' || h === 'x';
  const route = [L.start, ...L.coins, ...L.spots, L.gift], near = (x, z) => { let d = 1e9; for (const p of route) d = Math.min(d, Math.hypot(p.x - x, p.z - z)); return d; };
  const rd = (p, x, z, rx, rz) => Math.hypot(Math.max(0, Math.abs(p.x - x) - rx), Math.max(0, Math.abs(p.z - z) - rz)); // 점~상자 거리
  /* ---- 카메라 구역: 단어 앞(벽에서 8m, 양옆 5m), 선물 앞(모모가 다가오는 쪽 8m) ---- */
  const title = L.key === 'title', home = LOCAL[T.id] || LOCAL.soho, side = L.flip ? -1 : 1, stand = (s) => ({ x: s.x + s.nx * 2.1, z: s.z + s.nz * 2.1 });
  const legs = [], stops = [L.start, ...L.spots.map(stand), { x: L.gift.x, z: L.gift.z + 2.4 }]; for (let i = 1; i < stops.length; i++) { const p = nav.path(stops[i - 1], stops[i]); if (p) for (let j = 1; j < p.length; j++) legs.push([p[j - 1], p[j]]); }
  const segD = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * k - x, a.z + dz * k - z); }, wayD = (x, z) => { let d = 1e9; for (const [a, b] of legs) d = Math.min(d, segD(x, z, a, b)); return d; };
  const gDir = []; { const add = (p) => { const dx = p.x - L.gift.x, dz = p.z - L.gift.z, d = Math.hypot(dx, dz); if (d > .5 && gDir.every(g => g[0] * dx / d + g[1] * dz / d < .94)) gDir.push([dx / d, dz / d]); }; if (legs.length) add(legs[legs.length - 1][0]); for (const s of L.spots) { const p = stand(s), dx = p.x - L.gift.x, dz = p.z - L.gift.z, d = Math.hypot(dx, dz) || 1, e = nav.nearest(L.gift.x + dx / d * 2.5, L.gift.z + dz / d * 2.5); if (e) add(e); } }
  const first = L.mural && (() => { const m = L.mural, a = L.start, n = 60; for (let i = 1; i < n; i++) if (L.inBuilding(a.x + (m.x + m.nx * .5 - a.x) * i / n, a.z + (m.z + m.nz * .5 - a.z) * i / n)) return false; return true; })(); // 출발점에서 벽 글자가 바로 보이는지
  /** 첫 화면(출발점 카메라)에서 벽 글자를 가리는 자리인지. r = 물건 반폭 */
  const hides = (x, z, r) => { if (!first) return false; const m = L.mural, cx = L.start.x, cz = L.start.z + 5.5, k = ((m.x - cx) * m.nx + (m.z - cz) * m.nz) / ((x - cx) * m.nx + (z - cz) * m.nz || 1e-6); return k > 1 && k < 60 && Math.abs((cx + (x - cx) * k - m.x) * m.nz - (cz + (z - cz) * k - m.z) * m.nx) < m.w / 2 + r * k; };
  function zone(x, z, rx, rz, h) {
    if (h <= .7) return title && Math.abs(x - L.start.x) < 1.2 + rx && z < L.start.z + 8 && z > L.start.z - 48;
    if (title) { const u = (x - L.start.x) * side, r = rx; if (u - r < 1.6 && u + r > -7.5 && z - rz < L.start.z + 8 && z + rz > L.start.z - 48) return true; }
    for (const s of L.spots) { const dx = x - s.wx, dz = z - s.wz, a = dx * s.nx + dz * s.nz, b = Math.abs(dx * s.nz - dz * s.nx), ra = Math.abs(s.nx) * rx + Math.abs(s.nz) * rz, rb = Math.abs(s.nz) * rx + Math.abs(s.nx) * rz; if (a + ra > -.2 && a - ra < 8 && b - rb < 5 && !(a + ra < 1.25 && b - rb > 2.7 && h <= 1.6)) return true; } // 단어와 같은 벽에 바짝 붙은 낮은 것은 화면 배경이라 괜찮음
    for (const [nx, nz] of gDir) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const dx = x + i * rx - L.gift.x, dz = z + j * rz - L.gift.z, a = dx * nx + dz * nz; if (a > 0 && a < 8 && Math.abs(dx * nz - dz * nx) < 4) return true; }
    return false;
  }
  const ext = (w, d, ry) => { const a = ry / D, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return [(w * c + d * s) / 2, (w * s + d * c) / 2]; };

  /** 놓아도 되는지. n = 지나갈 쪽 방향 [nx,nz], o.free 이면 네 방향 모두 확인, o.out 이면 못 가는 구역용(길 검사 없음) */
  function ok(x, z, rx, rz, n, o = {}) {
    for (const r of rects) if (Math.abs(r[0] - x) < r[2] + rx + .12 && Math.abs(r[1] - z) < r[3] + rz + .12) return false;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const h = kind(x + a * (rx - .02), z + b * (rz - .02)); if (o.out ? h !== ',' : !(h === '.' || h === 'o' || h === '-')) return false; }
    if (zone(x, z, rx + (o.crown || 0), rz + (o.crown || 0), o.h || 0)) return false;
    if (o.out) return true;
    if (o.tall && !o.lean && rx > .4 && Math.hypot(L.start.x - x, L.start.z - z) < 7 || o.tall && Math.hypot(L.start.x - x, L.start.z - z) < 5) return false; // 첫 화면을 나무가 가리지 않게
    if (rd(L.start, x, z, rx, rz) < 2.7 || rd(L.gift, x, z, rx, rz) < 3.2) return false;
    if (o.h > 2 && !o.tall && Math.hypot(L.gift.x - x, L.gift.z - z) < (o.thin ? 5.5 : 8.2)) return false; // 선물 앞 카메라 자리
    for (const s of L.spots) { if (rd(s, x, z, rx, rz) < 2.35) return false; if (o.tall && Math.hypot(s.x - x, s.z - z) < 4.4) return false; if (o.h > 2 && !o.tall && Math.hypot(s.x + s.nx * 3 - x, s.z + s.nz * 3 - z) < 6.6) return false; } // 단어 앞 카메라 자리에 파라솔이 끼지 않게
    if (o.h > 2 && !o.force && hides(x, z, .3)) return false; // 첫 화면에서 벽 글자 앞을 기둥이 가로지르지 않게
    if (o.h > 1.2) { const m = L.mural, dx = x - m.x, dz = z - m.z, a = dx * m.nx + dz * m.nz, b = Math.abs(dx * m.nz + dz * m.nx); if (a > -1 && a < (o.tall ? 12 : 4) && b < m.w / 2 + .6) return false; }
    if (taken(x, z, rx, rz)) return false;
    if (!o.soft) for (const c of L.coins) if (rd(c, x, z, rx, rz) < .95) return false;
    for (const c of L.crosswalks) if (Math.abs(c.x - x) < c.w / 2 + rx + .25 && Math.abs(c.z - z) < c.d / 2 + rz + (o.corner ? .1 : 1.6)) return false; else if (Math.abs(c.z - z) < c.d / 2 + rz + .25 && Math.abs(c.x - x) < c.w / 2 + rx + (o.corner ? .1 : 1.6)) return false;
    if (n && !nav.free(x + n[0] * (rx + .75), z + n[1] * (rz + .75))) return false; // 건물 계단 등과 겹침
    if (o.soft) return true;
    const p = .45, i0 = nav.ix(x - rx - p), i1 = nav.ix(x + rx + p), j0 = nav.iz(z - rz - p), j1 = nav.iz(z + rz + p);
    const run = (i, j, di, dj) => { let k = 0; while (k < 4 && G(i + di * (k + 1), j + dj * (k + 1))) k++; return k; };
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const front = n && n[0] * dx + n[1] * dz > .5; if (!front && !o.free) continue;
      const pad = (dx ? rx : rz) > .55 ? 14 : 3; // 양옆 1.5m(깊은 물건은 7m)까지 살펴 엇갈린 소품·골목 입구 옆도 넉넉하게
      if (dx) for (let j = j0 - pad; j <= j1 + pad; j++) { const k = run(dx > 0 ? i1 : i0, j, dx, 0); if (k < 4 && (k || (front && j >= j0 && j <= j1))) return false; }
      else for (let i = i0 - pad; i <= i1 + pad; i++) { const k = run(i, dz > 0 ? j1 : j0, 0, dz); if (k < 4 && (k || (front && i >= i0 && i <= i1))) return false; }
    }
    return true;
  }
  function occupy(x, z, rx, rz, soft, list = obstacles) { rects.push([x, z, rx, rz]); if (soft) return; list.push({ x, z, w: rx * 2, d: rz * 2 }); const p = .45; for (let j = nav.iz(z - rz - p); j <= nav.iz(z + rz + p); j++) for (let i = nav.ix(x - rx - p); i <= nav.ix(x + rx + p); i++) if (i >= 0 && j >= 0 && i < W && j < H) f[j * W + i] = 0; }
  /** 모델 하나 놓기 (벽/연석 기준이 정해진 중심 좌표) */
  function put(m, x, z, ry, n, o = {}) {
    const d = M[m], s = o.s || 1, [rx, rz] = ext(d.w * s, d.d * s, ry), tall = d.h > 3; if (!ok(x, z, rx, rz, n, { ...o, tall, h: d.h, crown: m === 'tree' || m === 'treeA' ? 1 : m === 'pine' ? .5 : 0, thin: m === 'swing', soft: o.soft || d.soft })) return null;
    occupy(x, z, rx, rz, d.soft || o.out); const it = { m, x, z, ry: ry + (o.jit ? q.range(-o.jit, o.jit) : 0), s, v: o.v === undefined ? q.int(6) : o.v, y: o.y || 0 }; items.push(it); return it;
  }
  const wall = (e, s, off) => { const h = e.nz !== 0; return [e.x0 + (h ? s : 0) + e.nx * off, e.z0 + (h ? 0 : s) + e.nz * off]; }, yaw = (nx, nz) => Math.atan2(nx, nz) * D;
  /** 벽에 등을 붙여 놓기: u = 벽을 따라 옮긴 거리 */
  const against = (m, site, u = 0, o = {}) => { const e = site.e, ry = yaw(e.nx, e.nz), d = M[m], sg = e.nz !== 0 ? e.nz : -e.nx, [x, z] = wall(e, site.s + u * sg, d.d * (o.s || 1) / 2 + .1 + (o.off || 0)); if (site.s + u * sg - d.w / 2 < .15 || site.s + u * sg + d.w / 2 > e.len - .15) return null; return put(m, x, z, ry, [e.nx, e.nz], { jit: 3, ...o }); };
  const sites = (ks, step = 1) => { const out = []; for (const e of L.edges) for (let s = 1; s <= e.len - 1; s += step) { const k = e.kinds[Math.min(e.kinds.length - 1, Math.floor(s / tl))]; if (ks.includes(k)) { const [x, z] = wall(e, s, 1.2); out.push({ e, s, x, z, k, d: near(x, z) }); } } return out; };

  /* ---- 1. 횡단보도 모서리: 신호등 ---- */
  const sigs = new Set(); for (const c of L.crosswalks) for (const [sx, sz] of [[1, 1], [-1, -1], [-1, 1], [1, -1]]) {
    const wz = c.walk === 'z', x = wz ? c.x + sx * (c.w / 2 + .55) : c.x + sx * (c.d ? c.w / 2 + .42 : 0), z = wz ? c.z + sz * (c.d / 2 + .42) : c.z + sz * (c.d / 2 + .55);
    // 표지판·차 신호가 차도를 보도록: 모델 +Z = 건너는 방향
    const sig = () => put('signal', x, z, wz ? (sz > 0 ? 180 : 0) : (sx > 0 ? -90 : 90), null, { corner: 1 });
    const end = wz ? sz : sx, key = L.crosswalks.indexOf(c) + ':' + end; // 건너는 양 끝마다 하나씩: 어느 쪽에서 와도 건너편 신호가 보임
    if (sx * sz > 0) { if (sig()) sigs.add(c).add(key); } else if (!sigs.has(key) && sig()) sigs.add(c).add(key); // 대각선 두 모퉁이가 먼저, 안 되면 나머지 모퉁이
    else if (sx > 0 && sz < 0 && !sigs.has(c)) { for (let e = 0; e < 4.5 && !sigs.has(c); e += .8) for (const [a, b] of [[1, 1], [-1, -1], [-1, 1], [1, -1]]) if (put('signal', wz ? c.x + a * (c.w / 2 + .55 + e) : c.x + a * (c.w / 2 + .42), wz ? c.z + b * (c.d / 2 + .42) : c.z + b * (c.d / 2 + .55 + e), wz ? (b > 0 ? 180 : 0) : (a > 0 ? -90 : 90), null, { corner: 1, force: 1 })) { sigs.add(c); break; } } // 모퉁이가 단어 앞이면 연석을 따라 조금 비켜서
    else put(q() < .5 ? 'basket' : 'hydrant', wz ? x + sx * .1 : x, wz ? z : z + sz * .1, wz ? (sz > 0 ? 0 : 180) : (sx > 0 ? 90 : -90), null, { corner: 1 });
  }

  /* ---- 2. 공사 울타리: '-' 와 ',' 가 만나는 곳 ---- */
  const gates = [];
  for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.cols; c++) if (L.at(c, r) === ',') for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (walk(L.at(c + dc, r + dr))) { const [x, z] = L.center(c, r); gates.push({ x: x + dc * 2, z: z + dr * 2, nx: dc, nz: dr }); }
  gates.forEach((g, i) => { // 울타리는 ',' 쪽으로 0.55m 물러나 있음
    const ry = yaw(g.nx, g.nz), ux = Math.cos(ry / D), uz = -Math.sin(ry / D), at = (m, u, o, v = 0, r = 0) => { const x = g.x + ux * u - g.nx * o, z = g.z + uz * u - g.nz * o, [rx, rz] = ext(M[m].w, M[m].d, ry); rects.push([x, z, rx, rz]); items.push({ m, x, z, ry: ry + r, s: 1, v, y: 0 }); };
    if (i % 2 === 0) { at('closed', -.95, .6, 0, 4); at('barricade', .86, .55, 0, -3); } else { at('barricade', -.98, .55, 0, 3); at('barricade', .92, .62, 0, -4); }
    at('cone', -1.72, .28); at('cone', 1.74, .32); at('cone', i % 2 ? .1 : -.05, 1.25);
    lines.push({ t: 'tape', a: [g.x - ux * 1.95 - g.nx * .9, .92, g.z - uz * 1.95 - g.nz * .9], b: [g.x + ux * 1.95 - g.nx * .9, .92, g.z + uz * 1.95 - g.nz * .9] });
  });

  /* ---- 연석을 따라가는 좌표 ---- */
  const curbs = []; for (const o of L.roads) for (const s of [-1, 1]) curbs.push({ o, s, ax: o.axis === 'x', c: o.c + s * o.w / 2, n: o.axis === 'x' ? [0, s] : [s, 0] });
  const curbPt = (k, u, off) => k.ax ? [u, k.c + k.s * off] : [k.c + k.s * off, u];
  const byCurb = (m, k, u, o = {}) => { const d = M[m], [x, z] = curbPt(k, u, d.d / 2 + (o.off === undefined ? .14 : o.off)), h = kind(x, z), toWalk = yaw(...k.n); return put(m, x, z, toWalk + (o.road ? 180 : 0), k.n, { out: h === ',', ...o }); };

  /* ---- 3. 지하철 입구 ---- */
  let subway = null;
  { const cand = []; const d = M.subway;
    for (const k of curbs) for (let u = k.o.a + 3; u < k.o.b - 3; u += 1) { const [x, z] = curbPt(k, u, d.w / 2 + .35), h = kind(x, z); if (h === '-') { if ([-4.6, 0, 4.6].every(e => walk(kind(...curbPt(k, u + e, 6))))) cand.push({ k, u, x, z, w: near(x, z) + (near(x, z) < 3 ? 6 : 0) }); } else if (h === ',') { let g = 1e9; for (const t of gates) if (Math.abs(k.ax ? t.z - z : t.x - x) < 2.5) g = Math.min(g, Math.abs(k.ax ? t.x - x : t.z - z)); if (g > 4 && g < 9) cand.push({ k, u, x, z, out: 1, w: 9 + g + near(x, z) * .4 }); } }
    if (title) cand.length = 0; cand.sort((a, b) => a.w - b.w); // 표지에는 지하철 입구를 두지 않음
    for (const c of cand) { const a = c.k.ax; let dir = 1; { let gd = 1e9; for (const p of c.out ? gates : route) { const e = Math.hypot(p.x - c.x, p.z - c.z); if (e < gd) { gd = e; dir = Math.sign(a ? p.x - c.x : p.z - c.z) || 1; } } } const ry = a ? (dir > 0 ? 90 : -90) : (dir > 0 ? 0 : 180); const it = put('subway', c.x, c.z, ry, c.k.n, { out: c.out, v: 0 }); if (it) { subway = it; rects.push([c.x + (a ? dir * 3 : 0), c.z + (a ? 0 : dir * 3), 1, 1]); break; } } }

  /* ---- 4. 이웃 자리 ---- */
  const want = 4 + q.int(3), far = (x, z, d) => npc.every(n => Math.hypot(n.x - x, n.z - z) > d);
  const S1 = q.shuffle(sites(['.', 'o', '-'])).sort((a, b) => Math.round(a.d / 3) - Math.round(b.d / 3));
  const order = ['vendor', ...q.shuffle(['busker', 'bunny', 'rat', 'skater', 'tortoise', 'window'])]; if (T.id === 'broadway' || T.id === 'soho') { order.splice(order.indexOf('busker'), 1); order.unshift('busker'); }
  const wallNpc = (t, ks, sep) => { const d = NPC[t], alts = []; for (const s of S1) { if (!ks.includes(s.k) || !far(s.x, s.z, sep) || s.d < 1.2) continue; if (s.s < d.w / 2 + .3 || s.s > s.e.len - d.w / 2 - .3) continue; const [x, z] = wall(s.e, s.s, d.d / 2 + .1), ry = yaw(s.e.nx, s.e.nz), [rx, rz] = ext(d.w, d.d, ry); if (t !== 'rat' && Math.hypot(L.start.x - x, L.start.z - z) < 5) continue; if (t === 'window' && L.spots.some(p => Math.hypot(p.wx - x, p.wz - z) < 5)) continue; if (t === 'window' && Math.hypot(L.mural.x - x, L.mural.z - z) < L.mural.w / 2 + 2) continue; if (!ok(x, z, rx, rz, [s.e.nx, s.e.nz], { soft: d.soft, h: t === 'vendor' ? 2.8 : t === 'window' ? 0 : 1.15 })) continue; if (t === 'window') { alts.push({ x, z, ry, nx: s.e.nx, nz: s.e.nz }); if (alts.length < 40) continue; break; } occupy(x, z, rx, rz, d.soft, npcObstacles); npc.push({ t, x, z, ry, nx: s.e.nx, nz: s.e.nz, len: d.w }); return true; } if (alts.length) npc.push({ t, ...alts[0], alts, len: d.w }); /* 창문·문이 없는 벽은 life.js 가 건물을 보고 고름 */ return alts.length > 0; };
  for (const t of order) {
    if (npc.length >= want) break;
    if (t === 'skater') { // 뻥 뚫린 직선 길. 모모가 다니는 길에서 2m 옆, 단어 5m·선물 8m 밖
      if (title) continue; let best = null; for (let i = 0; i < 420; i++) { const p = q.pick(route), ax = q() < .5, len = q.range(5.5, 12), x = p.x + q.range(-7, 7), z = p.z + q.range(-7, 7), a = ax ? { x: x - len / 2, z } : { x, z: z - len / 2 }, b = ax ? { x: x + len / 2, z } : { x, z: z + len / 2 }; let good = far(x, z, 7) && Math.hypot(L.start.x - x, L.start.z - z) > 6; for (let s = 0; good && s <= len * 2; s++) { const u = s / 2, px = a.x + (ax ? u : 0), pz = a.z + (ax ? 0 : u), h = kind(px, pz); if (!(h === '.' || h === 'o' || h === '-') || !G(nav.ix(px), nav.iz(pz)) || !G(nav.ix(px + .5), nav.iz(pz + .5)) || !G(nav.ix(px - .5), nav.iz(pz - .5)) || L.spots.some(o => Math.hypot(o.x - px, o.z - pz) < 5) || Math.hypot(L.gift.x - px, L.gift.z - pz) < 8 || wayD(px, pz) < 2) good = false; } if (good && (!best || len > best.len)) best = { t, x, z, ry: ax ? 90 : 0, a, b, len, nx: 0, nz: 1 }; }
      if (best) npc.push(best);
    } else wallNpc(t, t === 'vendor' ? ['.', 'o', '-'] : t === 'rat' ? ['.', '-', 'o'] : ['.', 'o', '-'], 8) || wallNpc(t, ['.', 'o', '-'], 5.5);
  }

  /* ---- 5. 마당 ---- */
  const yards = []; { const seen = new Set(); for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.cols; c++) { if (L.at(c, r) !== 'o' || seen.has(c + ',' + r)) continue; const st = [[c, r]]; seen.add(c + ',' + r); let a = c, b = c, d = r, e = r; while (st.length) { const [x, y] = st.pop(); a = Math.min(a, x); b = Math.max(b, x); d = Math.min(d, y); e = Math.max(e, y); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + i) + ',' + (y + j); if (L.at(x + i, y + j) === 'o' && !seen.has(k)) { seen.add(k); st.push([x + i, y + j]); } } } const [x0, z0] = L.center(a, d), [x1, z1] = L.center(b, e); yards.push({ x0: x0 - 2, z0: z0 - 2, x1: x1 + 2, z1: z1 + 2 }); } }
  for (const y of yards) {
    const w = y.x1 - y.x0, d = y.z1 - y.z0, cx = (y.x0 + y.x1) / 2, cz = (y.z0 + y.z1) / 2, hasGift = L.gift.x > y.x0 && L.gift.x < y.x1 && L.gift.z > y.z0 && L.gift.z < y.z1;
    if (Math.min(w, d) >= 8 && w >= 12 && !hasGift) [[0, 0], [-1.6, 0], [1.6, 0], [-3.4, 0], [3.4, 0], [0, 1], [-2, 1], [2, 1], [-5, 1], [5, 1]].some(([dx, so]) => put('hoop', cx + dx, so ? y.z1 - .6 : y.z0 + .6, so ? 180 : 0, null, { free: 1, v: 0 }));
    if (w >= 12 && d >= 8) for (const [x, z, r] of q.shuffle([[y.x0 + 2.6, y.z1 - 1.4, 180], [y.x1 - 2.6, y.z1 - 1.4, 180], [y.x0 + 1.2, cz, 90], [y.x1 - 1.2, cz, -90], [y.x0 + 2.4, y.z0 + 1.3, 0], [y.x1 - 2.4, y.z0 + 1.3, 0]])) if (put('swing', x, z, r, null, { free: 1, v: 0 })) break;
    const T1 = T.tree === 'pine' ? 'pine' : T.tree === 'autumn' ? 'treeA' : T.tree === 'green' ? 'tree' : null;
    let nt = 0; for (const [sx, sz] of q.shuffle([[-1, -1], [1, -1], [1, 1], [-1, 1]])) { if (nt > 2) break; const x = cx + sx * (w / 2 - .85), z = cz + sz * (d / 2 - .85); if (T1 && nt < 2 && put(T1, x, z, 0, null, { free: 1 })) nt++; else if (put('round', cx + sx * (w / 2 - 1), cz + sz * (d / 2 - 1), 0, null, { free: 1 })) nt++; }
    let nc = 0; const maxC = w * d > 200 ? 3 : w * d > 100 ? 2 : 1; for (let i = 0; i < 90 && nc < maxC; i++) { const x = q.range(y.x0 + 1.2, y.x1 - 1.2), z = q.range(y.z0 + 1.2, y.z1 - 1.2); if (put('cafe', x, z, q.int(4) * 90, null, { free: 1 })) nc++; }
    if (T.snow) for (let i = 0, n = 0; i < 40 && !n; i++) if (put('snowman', q.range(y.x0 + 1, y.x1 - 1), q.range(y.z0 + 1, y.z1 - 1), q.range(-30, 30), null, { free: 1 })) n = 1;
  }

  /* ---- 6. 벽 앞 가게·가판대 ---- */
  const S2 = q.shuffle(sites(['-', 'o', '.'])).sort((a, b) => Math.round(a.d / 4) - Math.round(b.d / 4)), once = (m, ks, n, fn) => { let c = 0; for (const s of S2) { if (c >= n) break; if (!ks.includes(s.k)) continue; const it = against(m, s, 0, { jit: 0 }); if (it) { c++; fn && fn(s, it); } } };
  for (const [m, n] of home.wall.slice(0, 1)) once(m, ['-', 'o', '.'], n);
  once('fruit', T.lanterns ? ['-', '.'] : ['-', 'o', '.'], 1, (s) => { against('crates', s, 2.1) || against('crates', s, -2.1); });
  for (const [m, n] of home.wall.slice(1)) once(m, ['-', 'o', '.'], n);
  if (T.lanterns) once('dumpling', ['.', '-', 'o'], 2, (s) => against('milk', s, 1.5));
  once('buckets', ['-', '.', 'o'], T.snow ? 0 : 1, (s) => { against('menu', s, -1.3) || against('menu', s, 1.3); against('pot', s, 1.4); });

  /* ---- 7. 길가 띠 ---- */
  const tree = T.tree === 'pine' ? 'pine' : T.tree === 'autumn' ? 'treeA' : T.tree ? 'tree' : 'planter';
  for (const k of curbs) {
    const a = Math.max(k.o.a, k.ax ? L.x0 : L.z0) + 2, b = k.o.b - 2, ph = q.range(0, 6);
    for (let u = a + ph; u < b; u += 14.5) { byCurb('lamp', k, u, { road: 1, off: .1 }) || byCurb('lamp', k, u + 1.6, { road: 1, off: .1 }) || byCurb('lamp', k, u - 1.6, { road: 1, off: .1 }); }
    for (let u = a + ph + 4.6; u < b; u += tree === 'planter' ? 14.5 : 7.2) byCurb(tree, k, u, { off: .06 }) || byCurb(tree, k, u + 1.4, { off: .06 });
    let bag = q.shuffle(home.curb), i = 0;
    for (let u = a + 1; u < b; u += q.range(2.2, 3.6)) { if (q() < .22) continue; const m = bag[i % bag.length]; const it = byCurb(m, k, u, { off: m === 'bench' ? .16 : .14 }); if (it) { i++; if (m === 'rack') for (const o of [-.42, .42]) if (q() < .8) { const [x, z] = curbPt(k, u + o, M.rack.d / 2 + .14 + o * .4); items.push({ m: 'bike', x, z, ry: it.ry + (o > 0 ? 6 : 184), s: 1, v: q.int(4), y: 0 }); } } }
  }

  /* ---- 8. 골목 벽: 살림살이 무더기 ---- */
  const SETS = [
    [['can', 0], ['bags', 1.15], ['can', -.95]], [['crates', 0], ['milk', 1.3], ['ladderbroom', -1.1]], [['boxes', 0], ['pallet', -1.4], ['can', 1.2]], [['bike', 0], ['pot', 1.35]], [['planter', 0], ['pot', 1.25], ['pot', -1.25]],
    [['bench', 0], ['pot', 1.4]], [['milk', 0], ['crates', -1.35]], [['bags', 0], ['boxes', 1.45]], [['pallet', 0], ['ladderbroom', 1.05], ['bags', -1.4]], [['pot', 0], ['menu', .8]], [['news', 0], ['basket', 1.35]]];
  let sets = q.shuffle([...home.sets.map(i => SETS[i]), ...home.own]), si = 0;
  for (const e of L.edges) for (let s = q.range(1.4, 3); s < e.len - 1; s += q.range(3.4, 5.4)) {
    const k = e.kinds[Math.min(e.kinds.length - 1, Math.floor(s / tl))]; if (!['.', 'o', '-', ','].includes(k) || q() < (k === ',' ? .5 : .12)) continue;
    const set = sets[si++ % sets.length], flip = q() < .5 ? 1 : -1, x = { e, s }; let n = 0; for (const [m, u] of set) if (against(m, x, u * flip, { jit: m === 'bike' ? 1 : 5, out: k === ',' })) n++;
    if (!n) for (const m of q.shuffle(['pot', 'can', 'milk', 'ladderbroom'])) if (against(m, x, 0, { jit: 5, out: k === ',' })) break;
  }

  /* ---- 9. 머리 위: 빨래줄·전구·등 ---- */
  const clearLine = (x, z, ax) => L.spots.every(s => { const al = ax ? Math.abs(s.wz - z) : Math.abs(s.wx - x), ac = ax ? Math.abs(s.wx - x) : Math.abs(s.wz - z); return !(al < 3.4 && ac < 9); }) && !(L.mural && Math.hypot(L.mural.x + L.mural.nx * 4 - x, L.mural.z + L.mural.nz * 4 - z) < 6.5);
  const sky = (a, b) => { for (let i = 0; i <= 8; i++) { const x = a[0] + (b[0] - a[0]) * i / 8, z = a[2] + (b[2] - a[2]) * i / 8; if (Math.abs(x - L.start.x) < 4 && z < L.start.z + 9 && z > L.start.z - 10) return false; } return true; }; // 하늘에서 내려오는 첫 카메라 길을 비움
  const mids = [], cast = (x, z, nx, nz, max) => { for (let d = 1; d <= max; d += 1) if (L.inBuilding(x + nx * (d + .5), z + nz * (d + .5))) return d; return 0; };
  const kindsL = home.line; let li = q.int(4);
  const cl = []; for (const e of L.edges) { if (e.nx < 0 || e.nz < 0) continue; for (let s = 1.5; s <= e.len - 1.5; s += 1) { const k = e.kinds[Math.min(e.kinds.length - 1, Math.floor(s / tl))]; if (k === '-' || k === ',') continue; const [x, z] = wall(e, s, 0), d = cast(x, z, e.nx, e.nz, k === 'o' || T.night > .5 ? 30 : 17); if (d < 5) continue; cl.push({ x, z, nx: e.nx, nz: e.nz, d, k, w: q() + (d > 9 ? .8 : 0) }); } }
  cl.sort((a, b) => a.w - b.w);
  for (const c of cl) { const mx = c.x + c.nx * c.d / 2, mz = c.z + c.nz * c.d / 2, ax = c.nx !== 0; if (!clearLine(mx, mz, ax) || !sky([c.x, 0, c.z], [c.x + c.nx * c.d, 0, c.z + c.nz * c.d])) continue; if (mids.some(m => Math.hypot(m[0] - mx, m[1] - mz) < (m[2] === ax ? 5.2 : 7.5)) || mids.length > 22) continue; mids.push([mx, mz, ax]);
    const t = c.d > 9 ? (T.lanterns ? 'lantern' : T.snow ? 'xmas' : q() < .3 ? 'flags' : 'bulbs') : kindsL[li++ % kindsL.length], y = t === 'laundry' ? q.range(6.1, 7.4) : q.range(5.5, 6.6), sk = c.d > 9 ? 0 : q.range(-.5, .5); lines.push({ t, a: [c.x + (ax ? 0 : -sk), y, c.z + (ax ? -sk : 0)], b: [c.x + c.nx * c.d + (ax ? 0 : sk), y + q.range(-.3, .3), c.z + c.nz * c.d + (ax ? sk : 0)], v: q.int(9) }); }

  /* ---- 10. 주차된 차 ---- */
  const pside = L.roads.map(() => q() < .5 ? 1 : -1); let truck = 0; const zr = L.roads.find(r => r.axis === 'z'), xr = L.roads.filter(r => r.axis === 'x');
  const cross = (o, u, half) => L.crosswalks.some(c => Math.abs(o.axis === 'x' ? c.z - o.c : c.x - o.c) < o.w / 2 && Math.abs((o.axis === 'x' ? c.x : c.z) - u) < half + (o.axis === 'x' ? c.w : c.d) / 2 + 2.2) || (o.axis === 'x' && zr && Math.abs(zr.b - (o.c - o.w / 2)) < 6 && Math.abs(u - zr.c) < zr.w / 2 + half + 3) || (o.axis === 'z' && xr.some(r => Math.abs(r.c - u) < r.w / 2 + half + 4));
  L.roads.forEach((o, ri) => { for (const s of o.w > 9 ? [1, -1] : [pside[ri]]) { const us = []; for (let u = o.a + 4; u < o.b - 4; u += 1) us.push(u); const P = (u, off) => o.axis === 'x' ? [u, o.c + s * (o.w / 2 - off)] : [o.c + s * (o.w / 2 - off), u], ry = o.axis === 'x' ? 90 * s : (s > 0 ? 180 : 0);
    const bare = (x, z, half) => zone(x, z, o.axis === 'x' ? half : 1, o.axis === 'x' ? 1 : half, 1.9);
    if (!truck) { const c = us.filter(u => !cross(o, u, 2.6) && !bare(...P(u, 1.15), 2.6) && !hides(...P(u, 1.15), 2.6)).map(u => { const [x, z] = P(u, 1.15); return [u, near(x, z)]; }).filter(a => a[1] > 3).sort((a, b) => a[1] - b[1])[0]; if (c && c[1] < 16) { const [x, z] = P(c[0], 1.05); parked.push({ kind: 'truck', x, z, ry, v: q.int(2), u: c[0], half: 2.6, s, ri }); truck = 1; } }
    for (let u = o.a + q.range(2, 6); u < o.b - 3; u += q.range(4.6, 7.5)) { if (q() < .25) continue; const kd = q.pick(['taxi', 'hatch', 'hatch', 'van', 'taxi']), h = CAR[kd].len / 2; if (cross(o, u, h) || parked.some(p => p.ri === ri && p.s === s && Math.abs(p.u - u) < p.half + h + .5)) continue; const [x, z] = P(u, CAR[kd].wid / 2 + .14); if (bare(x, z, h) || kd === 'van' && hides(x, z, h)) continue; parked.push({ kind: kd, x, z, ry: ry + q.range(-1.5, 1.5), v: q.int(10), u, half: h, s, ri }); } } });

  /* ---- 11. 김 나는 굴뚝·맨홀 (차선을 피해 차도 한가운데 선 위) ---- */
  const steam = []; L.roads.forEach((o, ri) => { const us = []; for (let u = o.a + 6; u < o.b - 6; u += 2) { const [x, z] = o.axis === 'x' ? [u, o.c] : [o.c, u]; if (!cross(o, u, 1.5)) us.push([u, near(x, z), x, z]); } us.sort((a, b) => a[1] - b[1]); if (us[0]) { const side = o.w > 9 ? 0 : 0, c = us[Math.min(us.length - 1, q.int(4))]; steam.push({ x: c[2], z: c[3] + side, stack: o.w > 9, y: ROAD_Y }); } });
  { const al = q.shuffle(sites(['.', '-'])).filter(s => s.d < 9 && L.spots.every(p => Math.hypot(p.x - s.x, p.z - s.z) > 4)); for (const s of al) { const x = s.x + s.e.nx * 1.4, z = s.z + s.e.nz * 1.4; if (steam.length > 3) break; if (steam.every(t => Math.hypot(t.x - x, t.z - z) > 12) && !rects.some(r => Math.abs(r[0] - x) < r[2] + .6 && Math.abs(r[1] - z) < r[3] + .6)) steam.push({ x, z, y: 0, grate: 1 }); } }

  /* ---- 12. 비둘기 자리 ---- */
  const flock = []; for (let i = 0; i < 400 && flock.length < 6; i++) { const p = q.pick(route), x = p.x + q.range(-2.5, 2.5), z = p.z + q.range(-2.5, 2.5); if (G(nav.ix(x), nav.iz(z)) && G(nav.ix(x + 1), nav.iz(z)) && G(nav.ix(x - 1), nav.iz(z)) && G(nav.ix(x), nav.iz(z + 1)) && G(nav.ix(x), nav.iz(z - 1)) && kind(x, z) !== 'x' && Math.hypot(L.start.x - x, L.start.z - z) > 7 && Math.hypot(L.gift.x - x, L.gift.z - z) > 4 && flock.every(o => Math.hypot(o.x - x, o.z - z) > 7) && npc.every(o => Math.hypot(o.x - x, o.z - z) > 3)) flock.push({ x, z }); }

  /* ---- 마지막 안전 검사: 출발점에서 단어·동전·선물까지 폭 3m 길이 이어지는지. 막히면 범인을 이분 탐색으로 찾아 치움 ---- */
  { const all = [...obstacles, ...npcObstacles], n = W * H, near1 = (p, m, max) => { const ci = nav.ix(p.x), cj = nav.iz(p.z), r = Math.ceil(max / nav.cs) + 1; let b = -1, bd = max; for (let j = Math.max(0, cj - r); j <= Math.min(H - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(W - 1, ci + r); i++) if (m[j * W + i]) { const d = Math.hypot(nav.px(i) - p.x, nav.pz(j) - p.z); if (d <= bd) { bd = d; b = j * W + i; } } return b; };
    const flood = (m) => { const v = new Uint8Array(n), s = near1(L.start, m, 4); if (s < 0) return v; const st = [s]; v[s] = 1; while (st.length) { const c = st.pop(), x = c % W; if (x && m[c - 1] && !v[c - 1]) v[c - 1] = st.push(c - 1) && 1; if (x < W - 1 && m[c + 1] && !v[c + 1]) v[c + 1] = st.push(c + 1) && 1; if (c >= W && m[c - W] && !v[c - W]) v[c - W] = st.push(c - W) && 1; if (c < n - W && m[c + W] && !v[c + W]) v[c + W] = st.push(c + W) && 1; } return v; };
    const fails = (k) => { const m = nav.f.slice(); for (let a = 0; a < k; a++) { const o = all[a], rx = o.w / 2 + .45, rz = o.d / 2 + .45; for (let j = Math.max(0, nav.iz(o.z - rz)); j <= Math.min(H - 1, nav.iz(o.z + rz)); j++) for (let i = Math.max(0, nav.ix(o.x - rx)); i <= Math.min(W - 1, nav.ix(o.x + rx)); i++) m[j * W + i] = 0; }
      const e = new Uint8Array(n); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const c = j * W + i; e[c] = m[c] & m[c - 1] & m[c + 1] & m[c - W] & m[c + W] & m[c - W - 1] & m[c - W + 1] & m[c + W - 1] & m[c + W + 1]; }
      const wide = flood(e), thin = flood(m); let bad = 0; for (const t of [...L.spots, L.gift]) if (near1(t, wide, 2.1) < 0) bad++; for (const c of L.coins) if (near1(c, thin, .55) < 0) bad++; return bad; };
    const b0 = fails(0); for (let g = 0; g < 14 && fails(all.length) > b0; g++) { let lo = 0, hi = all.length; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (fails(mid) > b0) hi = mid; else lo = mid; } const o = all.splice(hi - 1, 1)[0], cut = (l, f) => { const i = l.findIndex(f); if (i >= 0) l.splice(i, 1); }, same = e => Math.abs(e.x - o.x) < 1e-6 && Math.abs(e.z - o.z) < 1e-6; cut(obstacles, e => e === o); cut(npcObstacles, e => e === o); cut(items, same); cut(npc, same); } }

  /* ---- 가리는 물건 목록 (카메라가 자리를 고를 때 씀) ---- */
  const occluders = [], npcOccluders = [];
  for (const it of items) { const d = M[it.m]; if (d.h > .7 || OCC[it.m]) boxes(OCC[it.m] || [[0, 0, d.w, d.d, 0, d.h]], it.x, it.z, it.ry, it.s, it.y, occluders); }
  for (const c of parked) boxes([[0, 0, c.kind === 'truck' ? 2.1 : CAR[c.kind].wid + .3, c.kind === 'truck' ? 4.8 : CAR[c.kind].len, 0, c.kind === 'truck' ? 2.9 : c.kind === 'van' ? 2.2 : 1.85]], c.x, c.z, c.ry, 1, ROAD_Y, occluders);
  for (const s of steam) if (s.stack) occluders.push({ x: s.x, z: s.z, w: .7, d: .7, y0: 0, y1: 2.2 });
  for (const n of npc) if (NOCC[n.t]) boxes(NOCC[n.t], n.x, n.z, n.ry, 1, 0, npcOccluders);

  const P = { items, obstacles, npcObstacles, occluders, npcOccluders, lines, npc, parked, steam, flock, subway, gates, pside, yards, f, zone };
  memo.set(L, P); return P;
}
