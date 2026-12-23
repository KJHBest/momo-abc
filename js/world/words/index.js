/* 단어 264개의 3D 모델 모음.
   각 파일은 { 단어id: (k) => {...} } 를 내보냅니다. k = Build (../kit.js) */
import { Build, THREE } from '../kit.js';

const FILES = ['w1', 'w2', 'w3', 'w4'];
const DEFS = {};
export const ready = Promise.all(FILES.map(f => import(`./${f}.js`).catch(() => import(`./${f}.js?retry`)).then(m => Object.assign(DEFS, m.default), e => console.warn('word models', f, e.message))));

const cache = new Map(), MAX = 28; // 최근에 쓴 단어만 기억 (아이패드 메모리 절약)
export const hasModel = (id) => !!DEFS[id];
/** 단어 모델 (캐시된 원본의 얕은 복제: 기하·재질은 공유하므로 dispose 하지 마세요) */
export function wordModel(id) {
  if (!DEFS[id]) return null;
  let src = cache.get(id); cache.delete(id);
  if (!src) { const k = new Build(); DEFS[id](k); src = k.build({ size: 1 }); }
  cache.set(id, src); if (cache.size > MAX) cache.delete(cache.keys().next().value); // 화면에 있는 것은 장면이 들고 있으므로 안전
  const g = new THREE.Group();
  src.children.forEach(c => { const m = new THREE.Mesh(c.geometry, c.material); m.applyMatrix4(c.matrix); m.castShadow = c.castShadow; m.receiveShadow = c.receiveShadow; m.name = c.name; g.add(m); });
  g.name = 'word:' + id;
  return g;
}
export const wordIds = () => Object.keys(DEFS);
