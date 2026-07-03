import * as THREE from "three";
import type { ControlInput } from "./input/types";

export type DummyMode = "static" | "patrol" | "chase";

// ダミー相手の思考ルーチン。Robotの物理・見た目は自機と共有し、
// このクラスは毎フレームのControlInputを計算するだけ。
export class DummyController {
  mode: DummyMode = "static";
  private patrolTimer = 0;
  private patrolForward = true;

  setMode(mode: DummyMode) {
    this.mode = mode;
    this.patrolTimer = 0;
  }

  computeInput(
    dt: number,
    dummyPos: THREE.Vector3,
    dummyForward: THREE.Vector3,
    playerPos: THREE.Vector3,
  ): ControlInput {
    switch (this.mode) {
      case "static":
        return { left: 0, right: 0, arm: 0 };

      case "patrol": {
        this.patrolTimer += dt;
        if (this.patrolTimer > 2.5) {
          this.patrolForward = !this.patrolForward;
          this.patrolTimer = 0;
        }
        const v = this.patrolForward ? 0.5 : -0.5;
        return { left: v, right: v, arm: 0 };
      }

      case "chase": {
        const toPlayer = playerPos.clone().sub(dummyPos);
        toPlayer.y = 0;
        const dist = toPlayer.length();
        toPlayer.normalize();

        const fwd = dummyForward.clone();
        fwd.y = 0;
        fwd.normalize();

        const cross = fwd.x * toPlayer.z - fwd.z * toPlayer.x;
        const dot = fwd.x * toPlayer.x + fwd.z * toPlayer.z;
        const angle = Math.atan2(cross, dot);
        const turn = THREE.MathUtils.clamp(angle * 1.5, -1, 1);
        const forward = dot > 0.3 ? 0.55 : 0.25;
        const arm = dist < 0.35 ? 1 : 0;

        return {
          left: clamp(forward + turn),
          right: clamp(forward - turn),
          arm,
        };
      }
    }
  }
}

function clamp(v: number): number {
  return Math.max(-1, Math.min(1, v));
}
