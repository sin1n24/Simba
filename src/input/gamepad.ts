import type { ControlInput, InputSource } from "./types";
import { inputHasActivity, ZERO_INPUT } from "./types";

// USBプロポコンバーター等は製品ごとに軸/ボタン配置が異なるため、
// ここを書き換える(または将来設定画面から変更する)ことで割当を調整できる。
export interface GamepadAxisMap {
  leftStickAxis: number; // 戦車式左側駆動(縦軸)
  rightStickAxis: number; // 戦車式右側駆動(縦軸)
  invertLeft: boolean;
  invertRight: boolean;
  armTriggerPositiveButton: number; // 振り下ろし(RT想定)
  armTriggerNegativeButton: number; // 振り上げ(LT想定)
  armAxisFallback: number; // ボタン数が足りない機体向けの代替軸(右スティック横など)
  deadZone: number;
}

export const defaultGamepadAxisMap: GamepadAxisMap = {
  leftStickAxis: 1,
  rightStickAxis: 3,
  invertLeft: true,
  invertRight: true,
  armTriggerPositiveButton: 7,
  armTriggerNegativeButton: 6,
  armAxisFallback: 2,
  deadZone: 0.12,
};

function applyDeadZone(v: number, dz: number): number {
  if (Math.abs(v) < dz) return 0;
  const sign = v > 0 ? 1 : -1;
  return sign * ((Math.abs(v) - dz) / (1 - dz));
}

export class GamepadInputSource implements InputSource {
  readonly deviceLabel = "gamepad";
  map: GamepadAxisMap;
  private index: number | null = null;

  constructor(map: GamepadAxisMap = defaultGamepadAxisMap) {
    this.map = map;
    window.addEventListener("gamepadconnected", (e) => {
      this.index = e.gamepad.index;
    });
    window.addEventListener("gamepaddisconnected", (e) => {
      if (this.index === e.gamepad.index) this.index = null;
    });
  }

  isConnected(): boolean {
    return this.index !== null;
  }

  poll(): ControlInput {
    const pads = navigator.getGamepads?.();
    if (!pads) return ZERO_INPUT;
    const pad = this.index !== null ? pads[this.index] : Array.from(pads).find((p) => p !== null) ?? null;
    if (!pad) return ZERO_INPUT;
    if (this.index === null) this.index = pad.index;

    const m = this.map;
    const rawLeft = pad.axes[m.leftStickAxis] ?? 0;
    const rawRight = pad.axes[m.rightStickAxis] ?? 0;
    let left = applyDeadZone(m.invertLeft ? -rawLeft : rawLeft, m.deadZone);
    let right = applyDeadZone(m.invertRight ? -rawRight : rawRight, m.deadZone);

    let arm = 0;
    const posBtn = pad.buttons[m.armTriggerPositiveButton];
    const negBtn = pad.buttons[m.armTriggerNegativeButton];
    if (posBtn || negBtn) {
      arm = (posBtn?.value ?? 0) - (negBtn?.value ?? 0);
    } else {
      arm = applyDeadZone(pad.axes[m.armAxisFallback] ?? 0, m.deadZone);
    }

    return { left, right, arm };
  }

  hasActivity(input: ControlInput): boolean {
    return this.isConnected() && inputHasActivity(input);
  }
}
