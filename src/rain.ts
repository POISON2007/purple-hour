import * as THREE from 'three';

export function createRain(count = 700) {
  const pos = new Float32Array(count * 6);
  const drop = (i: number, y: number) => {
    const x = Math.random() * 24 - 12, z = Math.random() * 24 - 16;
    pos.set([x, y, z, x, y - 0.35, z], i * 6);
  };
  for (let i = 0; i < count; i++) drop(i, Math.random() * 10);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#8a90b8', transparent: true, opacity: 0.35 }));
  lines.frustumCulled = false;
  const update = (dt: number) => {
    for (let i = 0; i < count; i++) {
      const o = i * 6, step = 11 * dt;
      pos[o + 1] -= step;
      pos[o + 4] -= step;
      if (pos[o + 4] < 0) drop(i, 10);
    }
    geo.attributes.position.needsUpdate = true;
  };
  return { lines, update };
}
