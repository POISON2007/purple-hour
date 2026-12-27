import * as THREE from 'three';

/** Temporary test scene. Every shape here is a placeholder, not final art. */
export function createScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#120d1c');
  scene.fog = new THREE.FogExp2('#1a1228', 0.045);

  scene.add(new THREE.HemisphereLight('#b4abe0', '#2a2336', 2.2));
  const moon = new THREE.DirectionalLight('#c0c8f0', 2.2);
  moon.position.set(-3, 8, 8);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  scene.add(moon);

  const stone = new THREE.MeshStandardMaterial({ color: '#3a3542', roughness: 0.35, metalness: 0.1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), stone);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const pillar = new THREE.BoxGeometry(0.7, 4, 0.7);
  for (let i = 0; i < 5; i++) {
    for (const x of [-3, 3]) {
      const m = new THREE.Mesh(pillar, stone);
      m.position.set(x, 2, -i * 4);
      m.castShadow = true;
      scene.add(m);
    }
  }

  const lamp = new THREE.PointLight('#8d4dff', 30, 14);
  lamp.position.set(0, 3, -10);
  scene.add(lamp);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2), new THREE.MeshBasicMaterial({ color: '#c9a6ff' }));
  orb.position.copy(lamp.position);
  scene.add(orb);

  // Courtyard walls
  const wall = (w: number, d: number, x: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.5, d), stone);
    m.position.set(x, 1.25, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  wall(20, 0.5, 0, -22);
  wall(20, 0.5, 0, 8);
  wall(0.5, 30, -10, -7);
  wall(0.5, 30, 10, -7);

  // Collision boxes come from every upright mesh, plus the ground.
  scene.updateMatrixWorld(true);
  const solids = [new THREE.Box3(new THREE.Vector3(-30, -1, -30), new THREE.Vector3(30, 0, 30))];
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh && o.geometry.type === 'BoxGeometry') solids.push(new THREE.Box3().setFromObject(o));
  });

  return { scene, lamp, solids };
}
