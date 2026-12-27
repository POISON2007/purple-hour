import * as THREE from 'three';
import { createScene } from './scene';
import { createRain } from './rain';
import { createInput } from './input/Input';
import { createPhysics } from './physics/Physics';
import { createPlaceholder } from './player/Player';

const loading = document.getElementById('loading')!;
const info = document.getElementById('info')!;

try {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  document.body.appendChild(renderer.domElement);

  const { scene, lamp, solids } = createScene();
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

  const player = createPlaceholder();
  scene.add(player);
  const input = createInput(renderer.domElement);
  const start = new THREE.Vector3(0, 0, 3);
  let yaw = 0, pitch = 0.25, facing = Math.PI, speed = 0, heading = 0;
  const target = new THREE.Vector3(), dir = new THREE.Vector3();

  let last = performance.now(), frames = 0, since = last, first = true;
  createPhysics(solids, start).then((physics) => renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    rain.update(dt);
    lamp.intensity = 28 + Math.sin(now * 0.004) * 4;

    const look = input.look();
    yaw -= look.dx * 0.005;
    pitch = THREE.MathUtils.clamp(pitch + look.dy * 0.004, -0.2, 1.1);

    const m = input.move(), amount = Math.hypot(m.x, m.y);
    const wanted = amount * (input.running() ? 4.6 : 2.2);
    speed = THREE.MathUtils.damp(speed, wanted, 10, dt);
    if (amount > 0.05) {
      // Stick direction relative to where the camera looks.
      heading = Math.atan2(m.x, m.y) + yaw;
      facing += Math.atan2(Math.sin(heading - facing), Math.cos(heading - facing)) * Math.min(1, dt * 12);
    }
    const p = physics.move(Math.sin(heading) * speed * dt, Math.cos(heading) * speed * dt, dt);
    player.position.set(p.x, p.y, p.z);
    player.rotation.y = facing;

    // Over-the-shoulder camera that pulls in instead of passing through walls.
    target.set(p.x + Math.cos(yaw) * 0.35, p.y + 0.65, p.z - Math.sin(yaw) * 0.35);
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const dist = Math.max(0.3, physics.cast(target, dir, 3.6) - 0.2);
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.position.y = Math.max(0.2, camera.position.y);
    camera.lookAt(target);
    player.visible = dist > 1; // avoid filling the screen when backed against a wall
    renderer.render(scene, camera);
    if (first) { loading.hidden = true; first = false; }
    if (++frames && now - since > 1000) {
      info.textContent = `TEST BUILD 0.2 (placeholder art)\nFPS ${Math.round((frames * 1000) / (now - since))}\nDraw calls ${renderer.info.render.calls}\nLeft: move   Right: look`;
      frames = 0;
      since = now;
    }
  })).catch(fail);
} catch (err) {
  fail(err);
}

function fail(err: unknown) {
  console.error(err);
  loading.textContent = 'The game could not start. Try reloading, or update Chrome.';
}
