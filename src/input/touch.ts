import type { ControlInput, InputSource } from "./types";

const STICK_RADIUS = 45; // px。この半径で±1に正規化

class VirtualStick {
  private base: HTMLDivElement;
  private knob: HTMLDivElement;
  private pointerId: number | null = null;
  private valueY = 0; // -1(下)〜+1(上)

  constructor(container: HTMLElement, side: "left" | "right") {
    this.base = document.createElement("div");
    this.base.className = "simba-stick-base";
    this.base.style.cssText = `
      position: fixed; bottom: 24px; ${side}: 24px;
      width: 96px; height: 96px; border-radius: 50%;
      background: rgba(255,255,255,0.12); border: 2px solid rgba(255,255,255,0.3);
      touch-action: none; z-index: 10;
    `;
    this.knob = document.createElement("div");
    this.knob.style.cssText = `
      position: absolute; left: 50%; top: 50%;
      width: 44px; height: 44px; margin-left: -22px; margin-top: -22px;
      border-radius: 50%; background: rgba(255,255,255,0.55);
      pointer-events: none; transition: none;
    `;
    this.base.appendChild(this.knob);
    container.appendChild(this.base);

    this.base.addEventListener("pointerdown", (e) => {
      this.pointerId = e.pointerId;
      this.base.setPointerCapture(e.pointerId);
      this.onMove(e);
    });
    this.base.addEventListener("pointermove", (e) => {
      if (e.pointerId !== this.pointerId) return;
      this.onMove(e);
    });
    const release = (e: PointerEvent) => {
      if (e.pointerId !== this.pointerId) return;
      this.pointerId = null;
      this.valueY = 0;
      this.knob.style.transform = "translate(0px, 0px)";
    };
    this.base.addEventListener("pointerup", release);
    this.base.addEventListener("pointercancel", release);
  }

  private onMove(e: PointerEvent) {
    const rect = this.base.getBoundingClientRect();
    const cy = rect.top + rect.height / 2;
    const dy = e.clientY - cy;
    const clamped = Math.max(-STICK_RADIUS, Math.min(STICK_RADIUS, dy));
    this.valueY = -clamped / STICK_RADIUS; // 上 = +1
    this.knob.style.transform = `translate(0px, ${clamped}px)`;
  }

  get value(): number {
    return this.valueY;
  }
}

class ArmButton {
  private el: HTMLDivElement;
  private held = false;

  constructor(container: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "simba-arm-button";
    this.el.textContent = "叩く";
    this.el.style.cssText = `
      position: fixed; top: 24px; right: 24px;
      width: 84px; height: 84px; border-radius: 50%;
      background: rgba(220,60,60,0.5); border: 2px solid rgba(255,255,255,0.35);
      color: #fff; font-size: 14px; display: flex; align-items: center; justify-content: center;
      touch-action: none; z-index: 10; user-select: none;
    `;
    container.appendChild(this.el);

    this.el.addEventListener("pointerdown", (e) => {
      this.held = true;
      this.el.setPointerCapture(e.pointerId);
      this.el.style.background = "rgba(220,60,60,0.85)";
    });
    const release = () => {
      this.held = false;
      this.el.style.background = "rgba(220,60,60,0.5)";
    };
    this.el.addEventListener("pointerup", release);
    this.el.addEventListener("pointercancel", release);
  }

  // 押下=振り下ろし(+1)、離す=振り上げ(-1)。触っていない間は自然に構えへ戻る簡易UX。
  get value(): number {
    return this.held ? 1 : -1;
  }
}

export class TouchInputSource implements InputSource {
  readonly deviceLabel = "touch";
  private leftStick: VirtualStick;
  private rightStick: VirtualStick;
  private armButton: ArmButton;
  private container: HTMLDivElement;

  constructor(root: HTMLElement = document.body) {
    this.container = document.createElement("div");
    root.appendChild(this.container);
    this.leftStick = new VirtualStick(this.container, "left");
    this.rightStick = new VirtualStick(this.container, "right");
    this.armButton = new ArmButton(this.container);
  }

  static isTouchCapable(): boolean {
    return "ontouchstart" in window || navigator.maxTouchPoints > 0;
  }

  poll(): ControlInput {
    return {
      left: this.leftStick.value,
      right: this.rightStick.value,
      arm: this.armButton.value,
    };
  }

  hasActivity(input: ControlInput): boolean {
    // アームは常に-1か+1を返すため駆動軸のみで活動判定する
    return Math.abs(input.left) > 0.02 || Math.abs(input.right) > 0.02;
  }

  setVisible(visible: boolean) {
    this.container.style.display = visible ? "block" : "none";
  }

  dispose() {
    this.container.remove();
  }
}
