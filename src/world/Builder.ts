import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Collects static geometry and merges it per material to keep draw calls low. */
export function createBuilder() {
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const solids: THREE.Box3[] = [];

  const add = (mat: THREE.Material, geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    geo.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(1, 1, 1),
    ));
    if (!parts.has(mat)) parts.set(mat, []);
    // Merging needs every part in the same layout.
    parts.get(mat)!.push(geo.index ? geo.toNonIndexed() : geo);
  };

  return {
    add,
    solids,
    solid(w: number, h: number, d: number, x: number, y: number, z: number) {
      solids.push(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x, y, z), new THREE.Vector3(w, h, d)));
    },
    box(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, solid = false) {
      add(mat, tiledBox(w, h, d), x, y, z);
      if (solid) this.solid(w, h, d, x, y, z);
    },
    cylinder(mat: THREE.Material, top: number, bottom: number, h: number, x: number, y: number, z: number, sides = 10, rx = 0, rz = 0) {
      add(mat, new THREE.CylinderGeometry(top, bottom, h, sides), x, y, z, rx, 0, rz);
    },
    build(scene: THREE.Scene) {
      for (const [mat, list] of parts) {
        const mesh = new THREE.Mesh(mergeGeometries(list), mat);
        mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
      }
    },
  };
}
export type Builder = ReturnType<typeof createBuilder>;

/** Box whose texture repeats every `tile` metres instead of stretching. */
export function tiledBox(w: number, h: number, d: number, tile = 2) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  faces.forEach(([u, v], f) => {
    for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, (uv.getX(i) * u) / tile, (uv.getY(i) * v) / tile);
  });
  return geo;
}
