import * as THREE from 'three';

/** Rain over the garden only; the hall (z < -14) stays dry. */
export function createRain(count = 1400) {
  const pos = new Float32Array(count * 6);
  const drop = (i: number, y: number) => {
    const x = Math.random() * 30 - 15, z = Math.random() * 30 - 13.5;
    pos.set([x, y, z, x, y - 0.35, z], i * 6);
  };
  for (let i = 0; i < count; i++) drop(i, Math.random() * 12);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#9aa0c8', transparent: true, opacity: 0.3 }));
  lines.frustumCulled = false;
  return {
    lines,
    update(dt: number) {
      for (let i = 0; i < count; i++) {
        const o = i * 6, step = 12 * dt;
        pos[o + 1] -= step;
        pos[o + 4] -= step;
        if (pos[o + 4] < 0) drop(i, 12);
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
