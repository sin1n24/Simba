import type { DummyMode } from "./dummy";

export interface UICallbacks {
  onStart: () => void;
  onDummyModeChange: (mode: DummyMode) => void;
  onCameraToggle: () => void;
  onReset: () => void;
}

const overlayBase =
  "position: fixed; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; z-index: 20;";

export class UI {
  private titleEl: HTMLDivElement;
  private hudEl: HTMLDivElement;
  private resultEl: HTMLDivElement;
  private resultTextEl: HTMLDivElement;
  private deviceLabelEl: HTMLSpanElement;

  constructor(root: HTMLElement, callbacks: UICallbacks) {
    this.titleEl = document.createElement("div");
    this.titleEl.style.cssText = `${overlayBase} background: rgba(13,17,23,0.92); text-align: center; gap: 16px; padding: 24px;`;
    this.titleEl.innerHTML = `
      <h1 style="font-size: 42px; margin: 0; letter-spacing: 2px;">Simba</h1>
      <p style="margin: 0; color: #9ca3af;">かわロボ練習シミュレータ</p>
      <p style="margin: 8px 0; color: #d1d5db; font-size: 14px; max-width: 320px; line-height: 1.6;">
        操作: ゲームパッド(左右スティックで戦車式操縦、トリガーでアーム)<br/>
        またはスマホの画面下スティック+右上ボタン
      </p>
    `;
    const startBtn = document.createElement("button");
    startBtn.textContent = "はじめる";
    startBtn.style.cssText =
      "font-size: 20px; padding: 12px 40px; border-radius: 999px; border: none; background: #2b6cb0; color: #fff; cursor: pointer;";
    startBtn.addEventListener("click", () => {
      callbacks.onStart();
      this.hideTitle();
    });
    this.titleEl.appendChild(startBtn);
    root.appendChild(this.titleEl);

    // --- HUD ---
    this.hudEl = document.createElement("div");
    this.hudEl.style.cssText =
      "position: fixed; top: 12px; left: 12px; z-index: 15; display: flex; flex-direction: column; gap: 8px; font-size: 13px; color: #e5e7eb; background: rgba(0,0,0,0.35); padding: 10px 12px; border-radius: 10px; display: none;";

    const deviceRow = document.createElement("div");
    deviceRow.textContent = "入力: ";
    this.deviceLabelEl = document.createElement("span");
    this.deviceLabelEl.textContent = "-";
    deviceRow.appendChild(this.deviceLabelEl);
    this.hudEl.appendChild(deviceRow);

    const modeRow = document.createElement("div");
    modeRow.style.cssText = "display: flex; gap: 6px;";
    const modes: { mode: DummyMode; label: string }[] = [
      { mode: "static", label: "静止" },
      { mode: "patrol", label: "往復" },
      { mode: "chase", label: "追尾" },
    ];
    for (const { mode, label } of modes) {
      const btn = document.createElement("button");
      btn.textContent = label;
      btn.style.cssText = hudButtonStyle;
      btn.addEventListener("click", () => callbacks.onDummyModeChange(mode));
      modeRow.appendChild(btn);
    }
    this.hudEl.appendChild(modeRow);

    const actionRow = document.createElement("div");
    actionRow.style.cssText = "display: flex; gap: 6px;";
    const camBtn = document.createElement("button");
    camBtn.textContent = "視点切替";
    camBtn.style.cssText = hudButtonStyle;
    camBtn.addEventListener("click", () => callbacks.onCameraToggle());
    const resetBtn = document.createElement("button");
    resetBtn.textContent = "リセット";
    resetBtn.style.cssText = hudButtonStyle;
    resetBtn.addEventListener("click", () => callbacks.onReset());
    actionRow.appendChild(camBtn);
    actionRow.appendChild(resetBtn);
    this.hudEl.appendChild(actionRow);

    root.appendChild(this.hudEl);

    // --- 勝敗表示 ---
    this.resultEl = document.createElement("div");
    this.resultEl.style.cssText = `${overlayBase} background: transparent; pointer-events: none; display: none;`;
    const resultText = document.createElement("div");
    resultText.style.cssText =
      "font-size: 48px; font-weight: bold; color: #fff; text-shadow: 0 2px 12px rgba(0,0,0,0.8);";
    this.resultEl.appendChild(resultText);
    this.resultTextEl = resultText;
    root.appendChild(this.resultEl);
  }

  private hideTitle() {
    this.titleEl.style.display = "none";
    this.hudEl.style.display = "flex";
  }

  setActiveDeviceLabel(label: string) {
    const jp: Record<string, string> = { gamepad: "ゲームパッド", touch: "タッチ", keyboard: "キーボード(デバッグ)" };
    this.deviceLabelEl.textContent = jp[label] ?? label;
  }

  showResult(text: string) {
    this.resultTextEl.textContent = text;
    this.resultEl.style.display = "flex";
  }

  hideResult() {
    this.resultEl.style.display = "none";
  }
}

const hudButtonStyle =
  "font-size: 12px; padding: 6px 10px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.25); background: rgba(255,255,255,0.08); color: #e5e7eb; cursor: pointer;";
