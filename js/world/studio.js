/* =========================================================
   studio: 단어 모델을 카드·퀴즈·도감에 보여 주는 작은 사진관
   - Studio.thumb(id)        → 투명 배경 사진 dataURL (한 번 찍으면 캐시)
   - Studio.live(box, id)    → 손가락으로 돌려 볼 수 있는 실시간 3D. 반환값.stop() 으로 정리
   WebGL 컨텍스트는 하나만 만들어 나눠 씁니다 (iPad 컨텍스트 수 제한).
   ========================================================= */
import { THREE } from './kit.js';
import { makeEnv } from './env.js';
import { wordModel, hasModel, ready } from './words/index.js';

const N = 640;
let R = null, scene, cam, holder, dead = null;
const thumbs = new Map();

function boot() {
  if (dead) throw dead; if (R) return;
  try { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); } catch (e) { dead = e; throw e; }
  R.debug.checkShaderErrors = false;
  R.domElement.addEventListener('webglcontextrestored', () => { scene.environment = makeEnv(R, {}); });
  R.setPixelRatio(1); R.setSize(N, N, false); R.setClearColor(0, 0);
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene(); scene.environment = makeEnv(R, {}); scene.environmentIntensity = .5;
  const sun = new THREE.DirectionalLight('#fff1dc', 2.5); sun.position.set(1.6, 3, 2.4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: .5, far: 8 }); sun.shadow.radius = 5; sun.shadow.normalBias = .012;
  const rim = new THREE.DirectionalLight('#bcd8ff', 1.1); rim.position.set(-2.4, 1.6, -2);
  scene.add(sun, rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), new THREE.ShadowMaterial({ opacity: .2, color: '#5a3d2b' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  holder = new THREE.Group(); scene.add(holder);
  cam = new THREE.PerspectiveCamera(26, 1, .1, 20);
}
function aim(obj, pitch = 14, pad = 1.16) {
  const bb = new THREE.Box3().setFromObject(obj), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
  const rad = Math.hypot(Math.hypot(s.x, s.z), s.y) / 2 * .5 + Math.max(s.y, Math.hypot(s.x, s.z) * .82) / 2 * .5;
  const d = rad * pad / Math.tan(cam.fov * Math.PI / 360), e = pitch * Math.PI / 180;
  cam.position.set(0, c.y + Math.sin(e) * d, Math.cos(e) * d); cam.lookAt(0, c.y, 0);
}
function shoot(id, yaw, size) {
  holder.clear(); const m = wordModel(id); holder.add(m); holder.rotation.y = yaw;
  holder.rotation.y = 0; holder.updateMatrixWorld(true); aim(holder); holder.rotation.y = yaw;
  R.setViewport(0, 0, size, size); R.setScissor(0, 0, size, size); R.setScissorTest(true); R.clear(); R.render(scene, cam);
}
function copy(cv) { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(R.domElement, 0, N - cv.height, cv.width, cv.height, 0, 0, cv.width, cv.height); }

export const Studio = {
  ready, has: hasModel,
  async thumb(id, px = 320) {
    await ready;
    if (!hasModel(id)) return null;
    const key = id + px;
    if (!thumbs.has(key)) { boot(); shoot(id, -.42, px); const c = document.createElement('canvas'); c.width = c.height = px; copy(c); thumbs.set(key, c.toDataURL('image/png')); holder.children.forEach(m => m.traverse(o => { if (o.geometry) o.geometry.dispose(); })); }
    return thumbs.get(key);
  },
  /** 카드용 실시간 보기 */
  live(box, id, px = N) {
    boot();
    const cv = document.createElement('canvas'); cv.width = cv.height = px; cv.className = 'model-live'; box.appendChild(cv);
    const REST = -.42; let yaw = REST - .9, vel = 0, drag = null, raf = 0, off = false, t0 = 0, lt = 0, shown = 9, turned = false, sway = .35;
    { const m = wordModel(id); if (m) { const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); if (s.z < Math.max(s.x, s.y) * .36) sway = .16; } } // 납작한 모형은 옆면만 보이지 않게 조금만 흔듦
    const down = e => { drag = e.clientX; turned = true; vel = 0; cv.setPointerCapture(e.pointerId); e.stopPropagation(); };
    const move = e => { if (drag === null) return; vel = (e.clientX - drag) * .012; yaw += vel; drag = e.clientX; };
    const up = () => { drag = null; };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const loop = t => {
      if (off) return; raf = requestAnimationFrame(loop); if (!t0) t0 = lt = t; if (!cv.isConnected && t - t0 > 500) return api.stop();
      if (t - lt < 30 && t !== t0) return; // 초당 30번이면 충분
      const dt = Math.max(0, Math.min(.05, (t - lt) / 1000)); lt = t; const age = (t - t0) / 1000;
      if (drag === null) {
        if (Math.abs(vel) > .004) { vel *= .9; yaw += vel; }
        else if (age < .55) { const k = age / .55, e = 1 - Math.pow(1 - k, 3); yaw = REST - .9 * (1 - e) + Math.sin(k * Math.PI) * .12; }                 // 앞모습으로 휙
        else if (age > (turned ? 0 : 2.2)) { const goal = REST + Math.sin((age - 2.2) * .8) * sway, d = Math.atan2(Math.sin(goal - yaw), Math.cos(goal - yaw)); yaw += d * Math.min(1, dt * 1.6); }
      }
      if (Math.abs(yaw - shown) < .002) return; shown = yaw; shoot(id, yaw, px); copy(cv);
    };
    const api = { stop() { off = true; cancelAnimationFrame(raf); cv.remove(); } };
    raf = requestAnimationFrame(loop);
    return api;
  },
};
