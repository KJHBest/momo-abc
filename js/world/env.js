/* env: 반사/주변광용 환경맵을 코드로 만들기 (HDR 파일 불필요) */
import { THREE } from './kit.js';

/** 하늘-수평선-땅 그라데이션 + 부드러운 조명판으로 PMREM 환경맵 생성 */
export function makeEnv(renderer, o = {}) {
  const sc = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { a: { value: new THREE.Color(o.sky || '#bfe0ff') }, b: { value: new THREE.Color(o.horizon || '#fff1dc') }, c: { value: new THREE.Color(o.ground || '#b9a48f') } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; uniform vec3 a,b,c; void main(){ float h = normalize(d).y; vec3 q = h > 0. ? mix(b, a, pow(h, .55)) : mix(b, c, pow(-h, .4)); gl_FragColor = vec4(q, 1.); }',
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), mat); sc.add(dome);
  const boxes = o.lights || [{ p: [18, 26, 14], s: [16, 16], c: '#fff4e0', i: 7 }, { p: [-24, 12, 10], s: [10, 18], c: '#dcecff', i: 2.4 }, { p: [6, 10, -28], s: [22, 8], c: '#ffe6f0', i: 1.6 }];
  const tmp = [dome.geometry, mat];
  boxes.forEach(b => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(b.c).multiplyScalar(b.i), side: THREE.DoubleSide });
    const me = new THREE.Mesh(new THREE.PlaneGeometry(b.s[0], b.s[1]), m); me.position.set(...b.p); me.lookAt(0, 0, 0); sc.add(me); tmp.push(m, me.geometry);
  });
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(sc, 0.03, 0.1, 100); pm.dispose(); tmp.forEach(t => t.dispose());
  return rt.texture;
}
