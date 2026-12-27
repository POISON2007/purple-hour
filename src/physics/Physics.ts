import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

const HALF = 0.5, RADIUS = 0.3;
export const FOOT = HALF + RADIUS;

export async function createPhysics() {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, FOOT + 0.05, 13));
  const capsule = world.createCollider(RAPIER.ColliderDesc.capsule(HALF, RADIUS), body);
  const controller = world.createCharacterController(0.02);
  controller.enableSnapToGround(0.3);
  controller.enableAutostep(0.3, 0.2, false);
  let fall = 0;

  return {
    addSolid(b: THREE.Box3) {
      const s = b.getSize(new THREE.Vector3()).multiplyScalar(0.5), c = b.getCenter(new THREE.Vector3());
      return world.createCollider(RAPIER.ColliderDesc.cuboid(s.x, s.y, s.z).setTranslation(c.x, c.y, c.z));
    },
    removeSolid(collider: RAPIER.Collider) {
      world.removeCollider(collider, false);
    },
    /** Call once after adding solids so that queries can see them. */
    settle() {
      world.step();
    },
    teleport(x: number, z: number) {
      body.setTranslation({ x, y: FOOT + 0.05, z }, false);
      body.setNextKinematicTranslation({ x, y: FOOT + 0.05, z });
      fall = 0;
      world.step();
    },
    /** Move the player, sliding along walls. Returns the new body centre. */
    move(dx: number, dz: number, dt: number) {
      fall -= 9.81 * dt;
      controller.computeColliderMovement(capsule, { x: dx, y: fall * dt, z: dz });
      if (controller.computedGrounded()) fall = 0;
      const m = controller.computedMovement(), p = body.translation();
      body.setNextKinematicTranslation({ x: p.x + m.x, y: p.y + m.y, z: p.z + m.z });
      world.timestep = dt;
      world.step();
      return body.translation();
    },
    /** Distance to the first wall along a ray, ignoring the player. */
    cast(from: THREE.Vector3, dir: THREE.Vector3, max: number) {
      const hit = world.castRay(new RAPIER.Ray(from, dir), max, true, undefined, undefined, capsule);
      return hit ? hit.timeOfImpact : max;
    },
  };
}
