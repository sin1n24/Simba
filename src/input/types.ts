// 全入力デバイス共通の正規化入力。
export interface ControlInput {
  left: number; // 左側駆動 -1(後退)〜+1(前進)
  right: number; // 右側駆動 -1〜+1
  arm: number; // アーム -1(振り上げ)〜+1(振り下ろし)、0で保持
}

export const ZERO_INPUT: ControlInput = { left: 0, right: 0, arm: 0 };

// 各入力ソースはpoll()で現在の入力を返す。
// hasActivity()がtrueを返したフレームのデバイスを「採用中」として扱う(複数デバイス同時接続時の切替用)。
export interface InputSource {
  readonly deviceLabel: string;
  poll(): ControlInput;
  hasActivity(input: ControlInput): boolean;
}

export function inputHasActivity(input: ControlInput, deadZone = 0.05): boolean {
  return (
    Math.abs(input.left) > deadZone ||
    Math.abs(input.right) > deadZone ||
    Math.abs(input.arm) > deadZone
  );
}
