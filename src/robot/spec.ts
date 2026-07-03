import { ROBOT, COLORS } from "../config";

// ロボット1台分の可変パラメータ。物理定数はconfig.tsのROBOTを共有し、
// 個体差(色・モデル・名前)だけをここで持つ。
export interface RobotSpec {
  name: string;
  color: number;
  // public/models/ 以下のglTFファイル名。存在しなければプリミティブ表示のまま。
  modelUrl?: string;
  chassis: typeof ROBOT.chassis;
  wheel: typeof ROBOT.wheel;
  drive: typeof ROBOT.drive;
  arm: typeof ROBOT.arm;
  angularDamping: number;
  linearDamping: number;
}

export function createPlayerSpec(): RobotSpec {
  return {
    name: "Player",
    color: COLORS.player,
    modelUrl: "models/leopard.glb",
    chassis: ROBOT.chassis,
    wheel: ROBOT.wheel,
    drive: ROBOT.drive,
    arm: ROBOT.arm,
    angularDamping: ROBOT.angularDamping,
    linearDamping: ROBOT.linearDamping,
  };
}

export function createDummySpec(): RobotSpec {
  return {
    name: "Dummy",
    color: COLORS.dummy,
    modelUrl: "models/dummy.glb",
    chassis: ROBOT.chassis,
    wheel: ROBOT.wheel,
    drive: ROBOT.drive,
    arm: ROBOT.arm,
    angularDamping: ROBOT.angularDamping,
    linearDamping: ROBOT.linearDamping,
  };
}
