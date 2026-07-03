import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { RobotSpec } from "./spec";

const gltfLoader = new GLTFLoader();

export interface RobotVisual {
  group: THREE.Group;
  chassisMesh: THREE.Mesh;
  armPivot: THREE.Group;
  armMesh: THREE.Mesh;
}

// プリミティブでロボットの見た目を組み立てる。
// spec.modelUrl があれば非同期でglTFを試し読みし、成功したらプリミティブと差し替える。
// 当たり判定は常にプリミティブ形状ベース(物理側)のままで、これは見た目だけを差し替える。
export function createRobotVisual(spec: RobotSpec): RobotVisual {
  const group = new THREE.Group();
  group.name = spec.name;

  const chassisGeom = new THREE.BoxGeometry(
    spec.chassis.width,
    spec.chassis.height,
    spec.chassis.depth,
  );
  const chassisMat = new THREE.MeshStandardMaterial({ color: spec.color });
  const chassisMesh = new THREE.Mesh(chassisGeom, chassisMat);
  chassisMesh.castShadow = true;
  chassisMesh.receiveShadow = true;
  group.add(chassisMesh);

  // アームの回転軸(ピボット)をシャーシ前端・上寄りに置き、そこにアーム本体をぶら下げる。
  const armPivot = new THREE.Group();
  armPivot.position.set(0, spec.chassis.height * 0.3, -spec.chassis.depth / 2);
  group.add(armPivot);

  const armGeom = new THREE.BoxGeometry(
    spec.arm.thickness,
    spec.arm.thickness,
    spec.arm.length,
  );
  armGeom.translate(0, 0, -spec.arm.length / 2); // ピボット基準で前方に伸びるように原点をずらす
  const armMat = new THREE.MeshStandardMaterial({ color: spec.color });
  const armMesh = new THREE.Mesh(armGeom, armMat);
  armMesh.castShadow = true;
  armPivot.add(armMesh);

  if (spec.modelUrl) {
    gltfLoader.load(
      `models/${spec.modelUrl.replace(/^models\//, "")}`,
      (gltf) => {
        chassisMesh.visible = false;
        armMesh.visible = false;
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            (obj as THREE.Mesh).castShadow = true;
            (obj as THREE.Mesh).receiveShadow = true;
          }
        });
        group.add(gltf.scene);
      },
      undefined,
      () => {
        // モデル未配置は正常な状態(仮置きプリミティブのまま表示)なのでエラー表示しない
      },
    );
  }

  return { group, chassisMesh, armPivot, armMesh };
}
