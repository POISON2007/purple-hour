import * as THREE from 'three';
import { createScene } from './scene';
import { createRain } from './rain';

const loading = document.getElementById('loading')!;
const info = document.getElementById('info')!;

try {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  document.body.appendChild(renderer.domElement);

  const { scene, lamp } = createScene();
  const rain = createRain();
  scene.add(rain.lines);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  const resize = () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  };
  addEventListener('resize', resize);
  resize();

  // Drag to look around. Proves touch input works; movement comes next.
  let yaw = 0, pointer: number | null = null, lastX = 0;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { pointer = e.pointerId; lastX = e.clientX; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === pointer) { yaw += (e.clientX - lastX) * 0.004; lastX = e.clientX; } });
  const release = (e: PointerEvent) => { if (e.pointerId === pointer) pointer = null; };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);

  let last = performance.now(), frames = 0, since = last, first = true;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    rain.update(dt);
    lamp.intensity = 28 + Math.sin(now * 0.004) * 4;
    camera.position.set(Math.sin(yaw) * 7, 2.6, Math.cos(yaw) * 7 - 4);
    camera.lookAt(0, 1.5, -6);
    renderer.render(scene, camera);
    if (first) { loading.hidden = true; first = false; }
    if (++frames && now - since > 1000) {
      info.textContent = `TEST BUILD 0.1 (placeholder art)\nFPS ${Math.round((frames * 1000) / (now - since))}\nDraw calls ${renderer.info.render.calls}\nDrag to look around`;
      frames = 0;
      since = now;
    }
  });
} catch (err) {
  console.error(err);
  loading.textContent = 'This browser could not start 3D graphics (WebGL2). Try updating Chrome.';
}
