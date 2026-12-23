/* =========================================================
   layout: 뉴욕 골목 지도 (글자 타일 → 월드 좌표, 길찾기)
   타일 1칸 = 4m. 북쪽(-Z)이 지도 위쪽, 모모는 남쪽에서 출발합니다.
     #  건물          M  벽화가 그려질 건물 (트인 쪽 면, 출발점에서 보여야 함)
     .  골목          o  작은 광장/마당(직사각형)   -  인도
     =  차도(못 감)   x  횡단보도              ,  인도처럼 보이지만 못 가는 곳(공사 울타리 너머)
     _  나무 부두(갈 수 있음)   ~  강물   ^  잔디밭(낮은 울타리)   S  출발
   단어·선물 자리는 지도마다 여러 벌(s): '단어1 단어2 단어3 단어4 > 선물' (칸,줄). 스테이지 key 가 한 벌을 고릅니다.
   * 는 단어가 셋인 스테이지에서 빼는 자리.
   고칠 때 규칙: 걷는 길 80~140m, 한 구간 12~32m, 길 폭 2칸 이상, 단어마다 등 뒤에 벽 + 오는 길을 바라봄.
   ========================================================= */
import { rng } from './kit.js';

export const TILE = 4;
const T = {
  // 지그재그 뒷골목 + 큰길 하나
  zigzag: { m: `
#########################
##########oooo###########
##########oooo###########
##########oooo###########
###########..############
###########..############
#####........############
#####........############
#####..##################
,,,,-----------------,,,,
==========xx=============
==========xx=============
,,,,-----------------,,,,
########....#############
########....#############
##########..#MM##########
##########......#########
##########......#########
#############..##########
#############..##########
#############S.##########
#############..##########
#########################`, s: ['15,16* 10,15 8,9 8,6 > 12,1', '10,15 8,9 5,8* 10,6 > 11,1', '10,15 8,9 8,6 12,7* > 12,1'] },
  // 브라운스톤 주택가: 가운데 차도가 북쪽 스카이라인까지 뻗음
  stoop: { m: `
#########,,==,,##########
#########,,==,,##########
######ooo--==--##########
######ooo--==--##########
######ooo--==--..########
######ooo--==--..########
#########--xx--..########
#########--xx--..########
#########--==--..########
#########--==--MM########
#########--==--oo########
#######..--==--oo########
#######..--==--oo########
#######..--==--oo########
#########--==--oo########
#########--xx--oo########
#########--xx--oo########
#########--==S-##########
#########--==--##########
#########--==--##########
#########,,==,,##########
#########,,==,,##########`, s: ['9,15* 16,13 16,7 9,8 > 7,2', '16,12 16,7 9,6 6,5* > 8,2', '16,13 16,7 15,4* 9,9 > 7,3', '16,13 16,7 9,8 14,3* > 15,10'] },
  // 가운데 마당을 둘러싼 골목들
  court: { m: `
#########################
###########ooo###########
###########ooo###########
###########ooo###########
############..###########
######............#######
######............#######
######..ooooooo...#######
######..ooooooo...#######
######..ooooooo...#######
######..ooooooo...#######
######............#######
##########..#############
##########..#MM##########
,,,,-----------------,,,,
===========xx============
===========xx============
,,,,-----------------,,,,
############..###########
############S.###########
############..###########
#########################`, s: ['10,12 10,5 17,5 17,11* > 12,7', '9,14 6,10 6,5 13,4* > 10,9', '10,13 6,8 8,5 13,1* > 14,8', '10,12 6,6 13,4 13,11* > 10,8', '10,13 6,11 10,5 17,8* > 12,9'] },
  // ㄱ자 골목 + 꽃 마당
  elbow: { m: `
#########################
#####oooo################
#####oooo.....###########
#####oooo.....###########
############..###########
############..###########
###########ooooooo#######
###########ooooooo#######
###########ooooooo#######
################..#######
###########...##..#######
#########MM#..##..#######
,,,,-----------------,,,,
=========xx==============
=========xx==============
,,,,-----------------,,,,
#########..##############
#########S.##############
#########..##############
#########################`, s: ['13,11 17,11 11,8 13,2* > 16,6', '12,10 17,9 16,6* 12,5 > 7,1', '7,12 12,10 17,11 17,6* > 12,6', '13,11 17,8 12,4* 11,8 > 14,6', '13,11 17,10 12,5 11,2* > 7,1'] },
  // 큰길 두 개를 건너는 긴 산책
  avenues: { m: `
#########################
###########oooo##########
###########oooo##########
###########oooo##########
############..###########
,,,,-----------------,,,,
==========xx=============
==========xx=============
,,,,-----------------,,,,
########....#############
########......###########
########......###########
############..###########
##########....###########
##########....#MM########
,,,,-----------------,,,,
=============xx==========
=============xx==========
,,,,-----------------,,,,
##############S.#########
##############..#########
#########################`, s: ['10,14 13,13* 8,10 13,4 > 12,1', '12,12 8,10 11,9* 8,5 > 13,1', '10,14 12,10 9,11* 8,5 > 13,1', '11,13 12,10 8,5* 13,4 > 12,1', '10,13 8,10 11,9* 13,4 > 12,1'] },
  // 넓은 광장 + ㅏ자 큰길
  plaza: { m: `
#########,,==,,##########
#########,,==,,##########
#########--==--##########
#########--==--##########
#####oooo--==--..########
#####oooo--==--..########
#####oooo--xx--##########
#########--xx-MM#########
#########--==-ooo########
#########--==-ooo########
#########--==-ooo########
,,,,-------xx--------,,,,
=============xx==========
=============xx==========
,,,,-----------------,,,,
#############..##########
#############S.##########
#############..##########
#########################`, s: ['16,10 9,10 5,6* 8,4 > 14,8', '16,9 16,4* 9,7 5,5 > 8,4', '16,10 15,4 9,8 8,4* > 14,8'] },
  // Y 자로 갈라지는 골목: 뾰족 건물 코에 벽화, 큰길에서 다시 만남
  fork: { m: `
#########################
#########ooooooo#########
#########ooooooo#########
#########ooooooo#########
,,,,-----------------,,,,
===========xxx===========
===========xxx===========
,,,,-----------------,,,,
######..##.....##..######
######..#########..######
######....#####....######
########..#MMM#..########
########.........########
########.........########
##########.....##########
###########...###########
###########...###########
###########.S.###########
###########...###########
#########################`, s: ['8,13 6,10 10,8 14,8* > 11,1', '15,10 13,8 14,1* 9,2 > 12,3', '16,13 18,10 13,8 11,1* > 14,2', '9,10 11,8 12,1* 15,2 > 10,3', '14,12 8,11 6,8* 11,8 > 14,1'] },
  // 공원 옆길: 잔디 사이 산책로와 작은 미술관
  park: { m: `
########^^^^^^^^^^^^^^^^^
#####.....^^^ooooo^^^^^^^
#####........ooooo^^^^^^^
########.....ooooo^^^^^^^
########..^^^ooooo^^^^^^^
########........^^^^^^^^^
########..####..^^^^^^^^^
########..####..^^^^^^^^^
########..MMM#..^^^^^^^^^
########........^^^^^^^^^
########........^^^^^^^^^
,,,,-----------------,,,,
===========xx============
===========xx============
,,,,-----------------,,,,
###########...###########
###########.S.###########
###########...###########
#########################`, s: ['13,9 8,8 7,1 10,5* > 14,1', '8,10 9,7 8,4 7,1* > 14,3', '13,9* 8,10 9,7 8,4 > 15,2', '13,9 9,14* 8,10 9,7 > 13,2', '13,9 8,9 9,6 6,1* > 13,2'] },
  // 강가 산책로와 나무 부두
  pier: { m: `
##,==,#########~~~~~~~~~~
##,==,######--_~~~~~~~~~~
##-==-######--_______~~~~
##-==-######--_______~~~~
##-==-######--_______~~~~
##-==-######--_~~~~~~~~~~
##-==-......--_~~~~~~~~~~
##-xx-......--_~~~~~~~~~~
##-xx-######--_~~~~~~~~~~
##-==-######--_~~~~~~~~~~
##-==-######--_~~~~~~~~~~
##-==-###MMM--_~~~~~~~~~~
##-==-...-----_~~~~~~~~~~
##-==-...-----_~~~~~~~~~~
##-==-###-----_~~~~~~~~~~
##-==-###-----_~~~~~~~~~~
##-==-###-----_~~~~~~~~~~
##,==,###-----_~~~~~~~~~~
##,==,###---S-_~~~~~~~~~~
##,==,###-----_~~~~~~~~~~
##,==,#########~~~~~~~~~~`, s: ['7,12 6,6 9,7 12,1* > 15,3', '9,17* 7,12 6,6 9,7 > 14,2', '9,14 6,12 8,6 11,7* > 15,3'] },
  // 마당 두 개가 큰길을 사이에 두고 이어짐
  twin: { m: `
#########################
#####oooooo##############
#####oooooo......########
#####oooooo......########
#####oooooo####..########
###############..########
,,,,-----------------,,,,
========xx===============
========xx===============
,,,,-----------------,,,,
######..#################
######..#################
######..##MMM############
######..ooooooooo########
######..ooooooooo..######
########ooooooooo..######
########ooooooooo..######
########ooooooooo########
########oooSooooo########
########ooooooooo########
#########################`, s: ['13,13 14,19* 8,18 9,13 > 16,14', '16,17 18,14 14,19 8,16* > 15,13', '8,16* 13,13 18,16 16,19 > 16,14', '8,17 6,14* 9,13 14,19 > 15,13', '8,13 8,19 13,13 16,18* > 16,14'] },
  // 어긋난 시장 거리: 가운데 무늬 길, 옆 골목 끝엔 택시 길
  market: { m: `
####################,==,#
####ooooo###########,==,#
####ooooo.....######-==-#
####ooooo.....######-==-#
####ooooo##.ooo.####-==-#
###########.ooo.####-==-#
###########.ooo.####-==-#
###########.ooo.....-==-#
###########.ooo.....-==-#
#######MMM#.ooo.####-==-#
######..........####-==-#
######..........####-==-#
###....ooo.#########-==-#
###....ooo.#########-==-#
######.ooo.#########-==-#
######.ooo.#########-==-#
######.oSo.#########,==,#
######.ooo.#########,==,#
####################,==,#`, s: ['3,12* 10,13 15,10 14,4 > 7,1', '10,10 17,7 11,6 10,2* > 14,4', '5,12* 10,10 15,6 13,2 > 5,2', '6,10 5,13 10,12 16,7* > 12,5', '10,12 15,6 11,4 4,4* > 6,1'] },
  // 큰길 모퉁이: 넓은 인도를 따라 ㄱ자로 돌아감
  corner: { m: `
#############,,===,,#####
#############,,===,,#####
#############--===--#####
#############--===--oooo#
#############--===--oooo#
#############--xxx--oooo#
#############--xxx--oooo#
#############--===--#####
#########......===--#####
#########......===--#####
####MMM##....--===--#####
###ooooo#####--===--#####
###ooooo#...#--===--#####
###ooooo#...#--===--#####
,,-------------xxx-----,,
,,---S---------xxx-----,,
,,-------------xxx-----,,
========xx===============
========xx===============
,,,,-----------------,,,,
#########################
#########################`, s: ['7,11* 11,13 12,8 19,7 > 22,3', '11,13 12,8 19,7 23,3* > 20,4'] },
};
export const TEMPLATES = Object.keys(T);
/** 지도마다 단어·선물 자리 벌 수 (검사 도구용) */
export const SPOT_SETS = Object.fromEntries(TEMPLATES.map(k => [k, T[k].s.length]));

/** 스테이지마다 정해진 지도 만들기. key 로 모양·좌우 반전·단어 자리가 결정됨 (set 은 검사 도구용) */
export function makeLayout(key, nSpots = 4, force, set) {
  const q = rng('layout:' + key);
  const name = force || q.pick(TEMPLATES), flip = q() < .5, sets = T[name].s; if (set === undefined) set = rng('spots:' + key).int(sets.length);
  let rows = T[name].m.trim().split('\n').map(r => r.trim());
  if (flip) rows = rows.map(r => r.split('').reverse().join(''));
  const R = rows.length, C = rows[0].length, X0 = -C * TILE / 2, Z0 = -R * TILE / 2;
  const raw = (c, r) => (rows[r] && rows[r][c]) || '#';
  const cc = (c, r) => [X0 + (c + .5) * TILE, Z0 + (r + .5) * TILE], tc = x => Math.floor((x - X0) / TILE), tr = z => Math.floor((z - Z0) / TILE);
  // S 를 바닥 종류로 바꾸기: 이웃에서 가장 흔한 바닥
  const under = (c, r) => { const cnt = {}; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const h = raw(c + dc, r + dr); if ('.o-'.includes(h)) cnt[h] = (cnt[h] || 0) + 1; } return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || '.'; };
  const g = rows.map((row, r) => row.split('').map((ch, c) => ch === 'S' ? under(c, r) : ch === 'M' ? '#' : ch));
  const at = (c, r) => (g[r] && g[r][c]) || '#';
  const solid = (c, r) => at(c, r) === '#', inB = (x, z) => solid(tc(x), tr(z)), can = (c, r) => '.o-x_'.includes(at(c, r));

  // 출발점: 골목 폭의 가운데
  let start; const Ms = []; rows.forEach((row, r) => row.split('').forEach((ch, c) => { if (ch === 'S') { const [x, z] = cc(c, r); start = { x, z, yaw: Math.PI }; } if (ch === 'M') Ms.push([c, r]); }));
  { const c = tc(start.x), r = tr(start.z), a = can(c + 1, r), b = can(c - 1, r); if (a && !b) start.x += TILE / 2; else if (b && !a) start.x -= TILE / 2; start.z -= .7; }
  // 벽화: M 칸들의 남쪽 면
  const c0 = Math.min(...Ms.map(m => m[0])), c1 = Math.max(...Ms.map(m => m[0])), mr = Ms[0][1]; if (Ms.some(([c, r]) => r !== mr || solid(c, r + 1))) throw new Error(`layout ${name}: 벽화 앞이 막힘`);
  const mural = { x: X0 + (c0 + c1 + 1) / 2 * TILE, z: Z0 + (mr + 1) * TILE, nx: 0, nz: 1, w: (c1 - c0 + 1) * TILE };

  // 단어 자리: 벽을 등지고, 걸어오는 길에서 가장 잘 읽히는 쪽을 봄
  const nav = new Nav(g, C, R, X0, Z0), [sp, gt] = sets[set % sets.length].split('>'), cell = s => { let [c, r] = s.split(',').map(v => parseInt(v)); if (flip) c = C - 1 - c; return [c, r]; };
  const spots = []; let prev = start;
  let pick = sp.trim().split(' '); if (nSpots < pick.length && sp.includes('*')) pick = pick.filter(s => !s.includes('*')); // 세 단어 스테이지는 * 자리를 빼야 걷는 구간이 고름
  pick.slice(0, nSpots).forEach((s, i) => {
    const [c, r] = cell(s), [x, z] = cc(c, r), o = spotAt(c, r, prev); if (!o) throw new Error(`layout ${name}: 단어 자리 ${s} 뒤에 벽이 없음`);
    spots.push({ i, ...o }); prev = { x, z };
  });
  const [gx, gz] = cc(...cell(gt.trim())), gift = { x: gx, z: gz };
  function spotAt(c, r, from) {
    if (!can(c, r)) return null; const [x, z] = cc(c, r), p = nav.path(from, { x, z }) || [from]; let a = p[0];
    { let l = 0; for (let k = p.length - 1; k > 0; k--) { const d = Math.hypot(p[k].x - p[k - 1].x, p[k].z - p[k - 1].z); if (l + d >= 8) { const t = (8 - l) / d; a = { x: p[k].x + (p[k - 1].x - p[k].x) * t, z: p[k].z + (p[k - 1].z - p[k].z) * t }; break; } l += d; } }
    let best = null, bs = -9; for (const [dc, dr] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { if (!solid(c + dc, r + dr) || !can(c, r) || solid(c - dc, r - dr) || Ms.some(m => m[0] === c + dc && m[1] === r + dr)) continue; const l = Math.hypot(a.x - x, a.z - z) || 1, f = (-(a.x - x) * dc - (a.z - z) * dr) / l; if (f > bs) { bs = f; best = [dc, dr]; } }
    if (!best) return null; const [dc, dr] = best;
    return { x: x + dc * .55, z: z + dr * .55, nx: -dc || 0, nz: -dr || 0, wx: x + dc * TILE / 2, wz: z + dr * TILE / 2, face: bs };
  }

  // 바닥에 닿은 건물 면을 이어 붙인 선분들 (바깥쪽 법선 nx,nz)
  const edges = [];
  const push = (list) => list.forEach(e => edges.push(e));
  for (const [dc, dr] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const horiz = dr !== 0, A = horiz ? R : C, B = horiz ? C : R, out = [];
    for (let a = 0; a < A; a++) { let run = null; for (let b = 0; b <= B; b++) { const c = horiz ? b : a, r = horiz ? a : b; const ok = b < B && solid(c, r) && !solid(c + dc, r + dr) && g[r + dr] && g[r + dr][c + dc] !== undefined; const kind = ok ? at(c + dc, r + dr) : null;
      if (ok) { if (!run) run = { b0: b, kinds: [] }; run.kinds.push(kind); }
      else if (run) { const L0 = run.b0 * TILE, L1 = b * TILE; out.push(horiz ? { x0: X0 + L0, x1: X0 + L1, z0: Z0 + (a + (dr > 0 ? 1 : 0)) * TILE, z1: Z0 + (a + (dr > 0 ? 1 : 0)) * TILE, nx: 0, nz: dr, len: L1 - L0, kinds: run.kinds } : { x0: X0 + (a + (dc > 0 ? 1 : 0)) * TILE, x1: X0 + (a + (dc > 0 ? 1 : 0)) * TILE, z0: Z0 + L0, z1: Z0 + L1, nx: dc, nz: 0, len: L1 - L0, kinds: run.kinds }); run = null; } } }
    push(out);
  }
  // 차도 (세로 길은 가로 길과 만나는 곳에서 끝남)
  const roads = [], isR = r2 => !!g[r2] && g[r2].filter(h => h === '=' || h === 'x').length > C * .8;
  for (let r = 0; r < R; r++) if (isR(r) && !isR(r - 1)) { let e = r; while (isR(e + 1)) e++; roads.push({ axis: 'x', c: Z0 + (r + e + 1) / 2 * TILE, w: (e - r + 1) * TILE, a: X0, b: X0 + C * TILE }); }
  { let c = 0; const nr = g.filter((_, r) => !isR(r)).length, col = (cx) => g.filter((row, r) => !isR(r) && (row[cx] === '=' || row[cx] === 'x')).length > (roads.length ? R * .4 : nr * .8); while (c < C) { if (col(c)) { let e = c; while (col(e + 1)) e++; let last = 0; g.every((row, r) => { if (isR(r) || !(row[c] === '=' || row[c] === 'x')) return false; last = r; return true; }); roads.push({ axis: 'z', c: X0 + (c + e + 1) / 2 * TILE, w: (e - c + 1) * TILE, a: Z0, b: Z0 + (last + 1) * TILE }); c = e; } c++; } }
  const crosswalks = []; const seen = new Set();
  g.forEach((row, r) => row.forEach((ch, c) => { if (ch !== 'x' || seen.has(c + ',' + r)) return; let c1 = c, r1 = r; while (g[r][c1 + 1] === 'x') c1++; while (g[r1 + 1] && g[r1 + 1][c] === 'x') r1++; for (let i = r; i <= r1; i++) for (let j = c; j <= c1; j++) seen.add(j + ',' + i);
    const x0 = X0 + c * TILE, x1 = X0 + (c1 + 1) * TILE, z0 = Z0 + r * TILE, z1 = Z0 + (r1 + 1) * TILE; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; const road = roads.find(o => o.axis === 'x' ? Math.abs(cz - o.c) < o.w / 2 && !g[r].includes('#') : Math.abs(cx - o.c) < o.w / 2);
    crosswalks.push({ x: cx, z: cz, w: x1 - x0, d: z1 - z0, walk: road && road.axis === 'x' ? 'z' : 'x' }); }));

  const L = { key, name, flip, set, tile: TILE, cols: C, rows: R, x0: X0, z0: Z0, grid: g, at, solid, center: cc, tileAt: (x, z) => at(tc(x), tr(z)), inBuilding: inB, start, spots, gift, mural, edges, roads, crosswalks, nav, coins: [] };
  // 글자 동전: 출발 → 단어들 → 선물 길을 따라
  const stops = [start, ...L.spots, gift]; let acc = 0;
  for (let i = 1; i < stops.length; i++) {
    const p = nav.path(stops[i - 1], stops[i]); if (!p) continue;
    for (let j = 1; j < p.length; j++) { const a = p[j - 1], b = p[j], d = Math.hypot(b.x - a.x, b.z - a.z); let s = 0; while (acc + (d - s) >= 4.2) { s += 4.2 - acc; acc = 0; const x = a.x + (b.x - a.x) * s / d, z = a.z + (b.z - a.z) * s / d; if ([start, gift, ...L.spots].every(o => Math.hypot(o.x - x, o.z - z) > 2.6) && L.coins.every(o => Math.hypot(o.x - x, o.z - z) > 3)) L.coins.push({ x, z }); } acc += d - s; }
  }
  return L;
}

/* ---------- 길찾기 (0.5m 격자 A*) ---------- */
export class Nav {
  constructor(g, C, R, X0, Z0) {
    this.cs = .5; this.k = TILE / this.cs; this.w = C * this.k; this.h = R * this.k; this.x0 = X0; this.z0 = Z0;
    this.f = new Uint8Array(this.w * this.h); // 1 = 갈 수 있음
    const ok = ch => '.o-x_'.includes(ch);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) this.f[j * this.w + i] = ok(g[Math.floor(j / this.k)][Math.floor(i / this.k)]) ? 1 : 0;
    this._shrink(1); // 벽에서 0.5m 떨어지기
  }
  _shrink(n) { for (let t = 0; t < n; t++) { const s = this.f.slice(); for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { if (!s[j * this.w + i]) continue; if (!this._g(s, i + 1, j) || !this._g(s, i - 1, j) || !this._g(s, i, j + 1) || !this._g(s, i, j - 1)) this.f[j * this.w + i] = 0; } } }
  _g(a, i, j) { return i >= 0 && j >= 0 && i < this.w && j < this.h ? a[j * this.w + i] : 0; }
  ix(x) { return Math.floor((x - this.x0) / this.cs); } iz(z) { return Math.floor((z - this.z0) / this.cs); }
  px(i) { return this.x0 + (i + .5) * this.cs; } pz(j) { return this.z0 + (j + .5) * this.cs; }
  free(x, z) { return !!this._g(this.f, this.ix(x), this.iz(z)); }
  /** 장애물 등록: {x,z,r} 원 또는 {x,z,w,d} 상자(축 정렬). 모모 몸 반지름만큼 넓혀서 막음 */
  block(o, pad = .45) { const rx = (o.r || o.w / 2) + pad, rz = (o.r || o.d / 2) + pad; for (let j = this.iz(o.z - rz); j <= this.iz(o.z + rz); j++) for (let i = this.ix(o.x - rx); i <= this.ix(o.x + rx); i++) { if (i < 0 || j < 0 || i >= this.w || j >= this.h) continue; if (o.r && Math.hypot(this.px(i) - o.x, this.pz(j) - o.z) > rx) continue; this.f[j * this.w + i] = 0; } }
  nearest(x, z, max = 80) { const ci = this.ix(x), cj = this.iz(z); if (this._g(this.f, ci, cj)) return { x, z }; let best = null, bd = 1e9; for (let r = 1; r < max; r++) { for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !this._g(this.f, i, j)) continue; const d = Math.hypot(this.px(i) - x, this.pz(j) - z); if (d < bd) { bd = d; best = { x: this.px(i), z: this.pz(j) }; } } if (best && r * this.cs > bd) break; } return best; }
  /** from 에서 stops 전부로 걸어갈 수 있는지: 네 방향 물채우기 한 번 (path 의 대각선은 양옆이 비어야 하므로 결과가 같음) */
  reachable(from, stops) {
    const a = this.nearest(from.x, from.z), W = this.w, H = this.h, f = this.f; if (!a) return false;
    const v = new Uint8Array(W * H), q = new Int32Array(W * H); let n = 0, h = 0; const s = this.iz(a.z) * W + this.ix(a.x); v[s] = 1; q[n++] = s;
    while (h < n) { const c = q[h++], x = c % W; if (x && f[c - 1] && !v[c - 1]) { v[c - 1] = 1; q[n++] = c - 1; } if (x < W - 1 && f[c + 1] && !v[c + 1]) { v[c + 1] = 1; q[n++] = c + 1; } if (c >= W && f[c - W] && !v[c - W]) { v[c - W] = 1; q[n++] = c - W; } if (c < W * (H - 1) && f[c + W] && !v[c + W]) { v[c + W] = 1; q[n++] = c + W; } }
    return stops.every(o => { const b = this.nearest(o.x, o.z); return !!b && v[this.iz(b.z) * W + this.ix(b.x)] === 1; });
  }
  line(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(d / (this.cs * .4))); for (let i = 0; i <= n; i++) if (!this.free(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; }
  path(a, b) {
    a = this.nearest(a.x, a.z); b = this.nearest(b.x, b.z); if (!a || !b) return null;
    if (this.line(a, b)) return [a, b];
    const W = this.w, s = this.iz(a.z) * W + this.ix(a.x), e = this.iz(b.z) * W + this.ix(b.x), ei = e % W, ej = (e / W) | 0;
    const G = new Float32Array(W * this.h).fill(1e9), P = new Int32Array(W * this.h).fill(-1), done = new Uint8Array(W * this.h), heap = [];
    const H = n => { const dx = Math.abs(n % W - ei), dy = Math.abs(((n / W) | 0) - ej); return Math.max(dx, dy) + .4142 * Math.min(dx, dy); };
    const up = (n, f) => { let i = heap.push([f, n]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let m = i; const x = i * 2 + 1, y = x + 1; if (x < heap.length && heap[x][0] < heap[m][0]) m = x; if (y < heap.length && heap[y][0] < heap[m][0]) m = y; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t[1]; };
    G[s] = 0; up(s, H(s));
    while (heap.length) {
      const n = pop(); if (n === e) break; if (done[n]) continue; done[n] = 1; const i = n % W, j = (n / W) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const x = i + di, y = j + dj; if (!this._g(this.f, x, y)) continue; if (di && dj && (!this._g(this.f, x, j) || !this._g(this.f, i, y))) continue; const m = y * W + x; let c = di && dj ? 1.4142 : 1; // 벽에 바짝 붙는 길은 조금 비싸게
        if (!this._g(this.f, x + 1, y) || !this._g(this.f, x - 1, y) || !this._g(this.f, x, y + 1) || !this._g(this.f, x, y - 1)) c += .5; if (G[n] + c < G[m]) { G[m] = G[n] + c; P[m] = n; up(m, G[m] + H(m)); } }
    }
    if (P[e] < 0) return null;
    const pts = []; for (let n = e; n >= 0; n = P[n]) pts.push({ x: this.px(n % W), z: this.pz((n / W) | 0) }); pts.reverse(); pts[0] = a; pts[pts.length - 1] = b;
    const out = [pts[0]]; let i = 0; while (i < pts.length - 1) { let j = Math.min(pts.length - 1, i + 60); while (j > i + 1 && !this.line(pts[i], pts[j])) j--; out.push(pts[j]); i = j; }
    return out;
  }
}
