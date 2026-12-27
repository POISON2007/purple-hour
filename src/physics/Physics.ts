import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

const HALF = 0.5, RADIUS = 0.3;
export const FOOT = HALF + RADIUS;

export async function createPhysics(solids: THREE.Box3[], start: THREE.Vector3) {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  for (const b of solids) {
    const s = b.getSize(new THREE.Vector3()).multiplyScalar(0.5), c = b.getCenter(new THREE.Vector3());
    world.createCollider(RAPIER.ColliderDesc.cuboid(s.x, s.y, s.z).setTranslation(c.x, c.y, c.z));
  }
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(start.x, FOOT + 0.02, start.z));
  const capsule = world.createCollider(RAPIER.ColliderDesc.capsule(HALF, RADIUS), body);
  const controller = world.createCharacterController(0.02);
  controller.enableSnapToGround(0.3);
  controller.enableAutostep(0.3, 0.2, false);
  world.step();
  let fall = 0;

  return {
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
