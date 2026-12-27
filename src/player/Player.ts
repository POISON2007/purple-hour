import * as THREE from 'three';

/** PLACEHOLDER body. It is replaced by the protagonist model in Phase 2. */
export function createPlaceholder() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#b9a6d9', roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1, 4, 12), mat);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.18), mat);
  nose.position.set(0, 0.45, 0.33);
  body.castShadow = true;
  group.add(body, nose);
  return group;
}
