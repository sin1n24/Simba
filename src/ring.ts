import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { RING } from "./config";

export interface Ring {
  group: THREE.Group;
  topY: number;
}

// MVPは平面リングのみ。壁は無し(場外に落ちられることが仕様)。
export function createRing(world: RAPIER.World, scene: THREE.Scene): Ring {
  const group = new THREE.Group();

  const platformGeom = new THREE.BoxGeometry(RING.size, RING.height, RING.size);
  const platformMat = new THREE.MeshStandardMaterial({ color: RING.floorColor });
  const platformMesh = new THREE.Mesh(platformGeom, platformMat);
  platformMesh.position.set(0, RING.height / 2, 0);
  platformMesh.receiveShadow = true;
  group.add(platformMesh);

  const platformBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(0, RING.height / 2, 0),
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(RING.size / 2, RING.height / 2, RING.size / 2).setFriction(0.9),
    platformBody,
  );

  // 場外に落ちた後の安全網兼、見た目の地面(場外判定は高さ差で先に成立するため物理的にはほぼ触れない)
  const groundY = -2;
  const groundGeom = new THREE.PlaneGeometry(30, 30);
  const groundMat = new THREE.MeshStandardMaterial({ color: RING.wallColor });
  const groundMesh = new THREE.Mesh(groundGeom, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = groundY;
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  const groundBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, groundY, 0));
  world.createCollider(RAPIER.ColliderDesc.cuboid(15, 0.1, 15), groundBody);

  scene.add(group);
  return { group, topY: RING.height };
}
