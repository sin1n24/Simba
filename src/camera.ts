import * as THREE from "three";
import { CAMERA } from "./config";

export type CameraMode = "operator" | "follow";

// operator: リングサイド固定(実際の大会での操縦位置を模す。デフォルト)
// follow: 自機後方上空からの追従俯瞰
export class GameCamera {
  readonly camera: THREE.PerspectiveCamera;
  mode: CameraMode = "operator";

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.05, 100);
  }

  toggle() {
    this.mode = this.mode === "operator" ? "follow" : "operator";
  }

  update(targetPos: THREE.Vector3, targetForward: THREE.Vector3) {
    if (this.mode === "operator") {
      this.camera.position.set(...CAMERA.cornerPosition);
      this.camera.lookAt(targetPos);
      return;
    }
    const behind = targetForward.clone().multiplyScalar(-CAMERA.followDistance);
    const desired = targetPos
      .clone()
      .add(behind)
      .add(new THREE.Vector3(0, CAMERA.followHeight, 0));
    this.camera.position.lerp(desired, 0.12);
    this.camera.lookAt(targetPos.clone().add(new THREE.Vector3(0, 0.1, 0)));
  }

  onResize(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}
