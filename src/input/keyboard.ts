import type { ControlInput, InputSource } from "./types";
import { inputHasActivity } from "./types";

// 開発・デバッグ用フォールバック。UIには表示しない。
// W/S: 前進/後退(両輪) A/D: その場旋回 Q/E: アーム上げ/下げ
export class KeyboardInputSource implements InputSource {
  readonly deviceLabel = "keyboard";
  private keys = new Set<string>();

  constructor() {
    window.addEventListener("keydown", (e) => this.keys.add(e.code));
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
  }

  poll(): ControlInput {
    const forward = this.pressed("KeyW") - this.pressed("KeyS");
    const turn = this.pressed("KeyD") - this.pressed("KeyA");
    const arm = this.pressed("KeyE") - this.pressed("KeyQ");
    return {
      left: clamp(forward - turn),
      right: clamp(forward + turn),
      arm: clamp(arm),
    };
  }

  hasActivity(input: ControlInput): boolean {
    return inputHasActivity(input);
  }

  private pressed(code: string): number {
    return this.keys.has(code) ? 1 : 0;
  }
}

function clamp(v: number): number {
  return Math.max(-1, Math.min(1, v));
}
