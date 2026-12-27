import * as THREE from 'three';
import { createBuilder, tiledBox, type Builder } from './Builder';
import { createMaterials, type Materials } from './Textures';

/** Garden (z -14..16), mansion front (z = -14) and entrance hall (z -26..-14). */
export function createLevel() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0f0b1a');
  scene.fog = new THREE.FogExp2('#1b1230', 0.026);

  const m = createMaterials();
  const b = createBuilder();

  scene.add(new THREE.HemisphereLight('#a79cd8', '#241d30', 1.5));
  const moon = new THREE.DirectionalLight('#bcc6f5', 1.8);
  moon.position.set(-9, 18, 14);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 60 });
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.03;
  scene.add(moon);

  const lights: THREE.PointLight[] = [];
  const light = (color: string, power: number, range: number, x: number, y: number, z: number) => {
    const l = new THREE.PointLight(color, power, range);
    l.position.set(x, y, z);
    scene.add(l);
    lights.push(l);
    return l;
  };

  ground(b, m);
  fence(b, m);
  garden(b, m);
  facade(b, m);
  hall(b, m);
  skyline(b, m);
  b.build(scene);

  light('#ffae5c', 14, 10, -2.6, 3, -12.6);
  light('#ffae5c', 14, 10, 2.6, 3, -12.6);
  const fountainLight = light('#8d4dff', 16, 10, 0, 1.8, 0);
  light('#ffae5c', 30, 14, 0, 3.8, -19);
  const hallViolet = light('#8d4dff', 10, 9, -5, 2.4, -23);

  // Moon disc
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), new THREE.MeshBasicMaterial({ color: '#cfd3ff', fog: false }));
  disc.position.set(-28, 32, -60);
  disc.lookAt(0, 2, 10);
  scene.add(disc);

  // Moving front doors, hinged at the outer edges.
  const leaf = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 1.3, 0, -14);
    const door = new THREE.Mesh(tiledBox(1.3, 3.4, 0.14), m.wood);
    door.position.set(-side * 0.65, 1.7, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), m.brass);
    knob.position.set(-side * 1.12, 1.4, 0.12);
    pivot.add(door, knob);
    door.castShadow = true;
    scene.add(pivot);
    return pivot;
  };
  const doors = [leaf(-1), leaf(1)];
  const doorSolid = new THREE.Box3(new THREE.Vector3(-1.3, 0, -14.1), new THREE.Vector3(1.3, 3.4, -13.9));

  // Small glints mark things worth inspecting.
  const glint = (x: number, y: number, z: number) => {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), m.windowViolet);
    s.position.set(x, y, z);
    scene.add(s);
    return s;
  };
  const glints = {
    note: glint(-4.6, 0.95, 4),
    key: glint(0.9, 0.95, 0.9),
    ledger: glint(3.5, 1.35, -19),
  };

  return { scene, moon, lights, fountainLight, hallViolet, doors, doorSolid, glints, solids: b.solids };
}

function ground(b: Builder, m: Materials) {
  b.solid(60, 1, 60, 0, -0.5, -5);
  b.box(m.soil, 60, 0.2, 40, 0, -0.11, 6);
  b.box(m.cobble, 4, 0.04, 30, 0, 0.0, 1);
  b.box(m.cobble, 12, 0.03, 10, 0, 0.0, 0);
  b.box(m.cobble, 8, 0.05, 3, 0, 0.0, -12.5);
}

function fence(b: Builder, m: Materials) {
  const run = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.round(len / 0.4);
    for (let i = 0; i <= n; i++) {
      const x = x1 + ((x2 - x1) * i) / n, z = z1 + ((z2 - z1) * i) / n;
      b.cylinder(m.iron, 0.025, 0.025, 2.4, x, 1.2, z, 5);
      b.cylinder(m.iron, 0, 0.06, 0.18, x, 2.48, z, 4);
    }
    const along = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    for (const y of [0.3, 2.1]) b.box(m.iron, along ? len : 0.07, 0.07, along ? 0.07 : len, (x1 + x2) / 2, y, (z1 + z2) / 2);
    b.solid(along ? len : 0.3, 4, along ? 0.3 : len, (x1 + x2) / 2, 2, (z1 + z2) / 2);
  };
  run(-12, -14, -12, 16);
  run(12, -14, 12, 16);
  run(-12, 16, -1.6, 16);
  run(1.6, 16, 12, 16);
  run(-1.6, 16.05, 1.6, 16.05); // closed gate
  for (const x of [-1.8, 1.8]) {
    b.box(m.stone, 0.6, 3.2, 0.6, x, 1.6, 16, true);
    b.box(m.trim, 0.8, 0.2, 0.8, x, 3.3, 16);
    b.add(m.windowViolet, new THREE.SphereGeometry(0.16, 10, 8), x, 3.55, 16);
  }
}

function garden(b: Builder, m: Materials) {
  // Dry fountain
  b.cylinder(m.stone, 1.9, 2.0, 0.55, 0, 0.27, 0, 24);
  b.cylinder(m.soil, 1.6, 1.6, 0.06, 0, 0.57, 0, 24);
  b.cylinder(m.stone, 0.18, 0.35, 1.8, 0, 1.4, 0, 10);
  b.cylinder(m.stone, 0.8, 0.25, 0.3, 0, 2.2, 0, 18);
  b.add(m.windowViolet, new THREE.OctahedronGeometry(0.22), 0, 2.75, 0);
  b.solid(2.8, 1.6, 2.8, 0, 0.8, 0);

  // Bench with the first note
  b.box(m.wood, 0.7, 0.12, 2, -4.7, 0.55, 4, true);
  b.box(m.wood, 0.12, 0.8, 2, -5.05, 0.95, 4);
  for (const z of [3.15, 4.85]) b.box(m.iron, 0.6, 0.55, 0.08, -4.7, 0.27, z);
  b.box(m.paperNote, 0.3, 0.02, 0.4, -4.6, 0.63, 4);

  // Lamp posts
  for (const [x, z] of [[-2.6, 9], [2.6, 9], [-2.6, -6], [2.6, -6]]) {
    b.cylinder(m.iron, 0.06, 0.1, 3, x, 1.5, z);
    b.add(m.flame, new THREE.SphereGeometry(0.11, 8, 6), x, 3.12, z);
    b.cylinder(m.iron, 0.02, 0.25, 0.22, x, 3.36, z, 6);
    b.solid(0.25, 3, 0.25, x, 1.5, z);
  }

  // Dead trees: repeatable pseudo-random branches
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const up = new THREE.Vector3(0, 1, 0);
  const branch = (from: THREE.Vector3, dir: THREE.Vector3, len: number, radius: number, depth: number) => {
    const to = from.clone().addScaledVector(dir, len);
    const geo = new THREE.CylinderGeometry(radius * 0.6, radius, len, 5);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir));
    const mid = from.clone().lerp(to, 0.5);
    b.add(m.bark, geo, mid.x, mid.y, mid.z);
    if (depth === 0) return;
    for (let i = 0; i < 3; i++) {
      const next = dir.clone().add(new THREE.Vector3(rnd() * 1.8 - 0.9, rnd() * 0.7, rnd() * 1.8 - 0.9)).normalize();
      branch(to, next, len * 0.72, radius * 0.6, depth - 1);
    }
  };
  for (const [x, z] of [[-8, 8], [8, 5], [-9, -5], [9, -8], [7, 12]]) {
    branch(new THREE.Vector3(x, 0, z), up, 2.2, 0.28, 3);
    b.solid(0.6, 3, 0.6, x, 1.5, z);
  }

  // Overgrown hedges and gravestones
  for (const [x, z] of [[-11, 12], [-11, 2], [-11, -10], [11, 9], [11, -2], [11, -11], [-6, 14], [5, 14]]) {
    for (let i = 0; i < 4; i++) {
      b.add(m.leaf, new THREE.IcosahedronGeometry(0.5 + rnd() * 0.4, 1), x + rnd() - 0.5, 0.45, z + rnd() * 1.6 - 0.8);
    }
    b.solid(1.2, 1.4, 2, x, 0.7, z);
  }
  for (const [x, z] of [[6, -1], [7.4, -2], [6.3, -3.4], [8.4, -0.4]]) {
    b.box(m.stone, 0.6, 0.9, 0.18, x, 0.45, z, true);
    b.cylinder(m.stone, 0.3, 0.3, 0.18, x, 0.9, z, 12, Math.PI / 2);
  }
}

function archedWindow(b: Builder, m: Materials, glass: THREE.Material, x: number, y: number, z: number) {
  b.box(glass, 1.1, 1.7, 0.08, x, y, z);
  b.add(glass, new THREE.CircleGeometry(0.55, 16, 0, Math.PI), x, y + 0.85, z + 0.045);
  b.add(m.trim, new THREE.TorusGeometry(0.62, 0.09, 6, 16, Math.PI), x, y + 0.85, z + 0.07);
  for (const dx of [-0.62, 0, 0.62]) b.box(m.trim, dx ? 0.14 : 0.07, 1.75, 0.12, x + dx, y, z + 0.05);
  b.box(m.trim, 1.5, 0.14, 0.25, x, y - 0.92, z + 0.08);
  b.box(m.trim, 1.2, 0.07, 0.12, x, y, z + 0.05);
}

function facade(b: Builder, m: Materials) {
  // Front wall with a doorway 2.6 m wide and 3.4 m tall.
  b.box(m.brick, 10.7, 9, 0.6, -6.65, 4.5, -14.1, true);
  b.box(m.brick, 10.7, 9, 0.6, 6.65, 4.5, -14.1, true);
  b.box(m.brick, 2.6, 5.6, 0.6, 0, 6.2, -14.1, true);
  b.box(m.trim, 24.4, 0.3, 0.9, 0, 4.6, -14);
  b.box(m.trim, 24.6, 0.45, 1, 0, 9.1, -14);

  // Gothic door arch and steps
  b.add(m.stone, new THREE.TorusGeometry(1.5, 0.18, 8, 20, Math.PI), 0, 3.4, -13.72);
  for (const x of [-1.5, 1.5]) b.box(m.stone, 0.36, 3.4, 0.4, x, 1.7, -13.72, true);

  const glass = [m.windowWarm, m.windowViolet, m.trim];
  [-9.5, -6, -3, 3, 6, 9.5].forEach((x, i) => {
    archedWindow(b, m, glass[i % 3 === 1 ? 2 : 0], x, 2.2, -13.78);
    archedWindow(b, m, glass[i === 4 ? 1 : i % 2 ? 0 : 2], x, 6.3, -13.78);
  });
  archedWindow(b, m, m.windowViolet, 0, 6.5, -13.78);

  // Roof gables and towers
  for (const x of [-7.5, 0, 7.5]) b.add(m.trim, new THREE.ConeGeometry(2.6, 3.4, 4), x, 11, -14.6, 0, Math.PI / 4);
  for (const x of [-12.4, 12.4]) {
    b.cylinder(m.brick, 1.3, 1.5, 11, x, 5.5, -14.4, 8);
    b.add(m.trim, new THREE.ConeGeometry(1.8, 3.8, 8), x, 12.9, -14.4);
    b.solid(2.4, 11, 2.4, x, 5.5, -14.4);
  }

  // Door lanterns
  for (const x of [-2.2, 2.2]) {
    b.box(m.iron, 0.3, 0.08, 0.4, x, 3.25, -13.6);
    b.add(m.flame, new THREE.SphereGeometry(0.1, 8, 6), x, 3.02, -13.45);
  }
}

function hall(b: Builder, m: Materials) {
  b.box(m.planks, 14, 0.06, 12, 0, 0.0, -20);
  b.box(m.rug, 2.6, 0.02, 9, 0, 0.04, -19);
  b.box(m.trim, 14, 0.2, 12, 0, 5.1, -20, true);
  b.box(m.paper, 0.4, 5, 12, -7.2, 2.5, -20, true);
  b.box(m.paper, 0.4, 5, 12, 7.2, 2.5, -20, true);
  b.box(m.paper, 14.8, 5, 0.4, 0, 2.5, -26.2, true);
  for (const x of [-6.95, 6.95]) b.box(m.wood, 0.12, 1.1, 12, x, 0.55, -20);

  // Staircase (collapsed, blocked)
  for (let i = 0; i < 9; i++) b.box(m.wood, 3.4, 0.25, 0.4, 0, 0.12 + i * 0.25, -23 - i * 0.34);
  b.solid(3.6, 3, 3.4, 0, 1.5, -24.6);
  for (const x of [-1.85, 1.85]) b.box(m.wood, 0.25, 1.4, 0.25, x, 0.7, -22.9);

  // Table with the ledger
  b.box(m.wood, 1.6, 0.1, 0.9, 3.5, 0.95, -19, true);
  for (const x of [2.8, 4.2]) for (const z of [-19.35, -18.65]) b.box(m.wood, 0.09, 0.9, 0.09, x, 0.45, z);
  b.box(m.paperNote, 0.55, 0.05, 0.4, 3.5, 1.03, -19);
  b.cylinder(m.brass, 0.03, 0.09, 0.3, 4, 1.15, -19);
  b.add(m.flame, new THREE.SphereGeometry(0.045, 8, 6), 4, 1.35, -19);

  // Locked library door and portraits
  b.box(m.wood, 0.1, 3, 1.6, -6.95, 1.5, -20);
  b.add(m.brass, new THREE.SphereGeometry(0.07, 8, 6), -6.82, 1.35, -19.45);
  for (const z of [-17, -20, -23]) {
    b.box(m.brass, 0.08, 1.7, 1.2, 6.95, 2.4, z);
    b.box(m.soil, 0.1, 1.5, 1, 6.93, 2.4, z);
  }

  // Chandelier
  b.cylinder(m.iron, 0.02, 0.02, 0.9, 0, 4.55, -19);
  b.add(m.brass, new THREE.TorusGeometry(0.7, 0.04, 6, 20), 0, 4.1, -19, Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.add(m.flame, new THREE.SphereGeometry(0.05, 6, 4), Math.cos(a) * 0.7, 4.2, -19 + Math.sin(a) * 0.7);
  }
}

function skyline(b: Builder, m: Materials) {
  let seed = 21;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 40; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (20 + rnd() * 18), z = -30 + rnd() * 60, h = 5 + rnd() * 12;
    b.box(m.trim, 3 + rnd() * 3, h, 3, x, h / 2, z);
    for (let k = 0; k < 5; k++) b.box(m.city, 0.1, 0.3, 0.22, x - side * 3.05, 1 + rnd() * (h - 2), z + rnd() * 2 - 1);
  }
}
