import GUI from "lil-gui";
import { ROBOT } from "./config";
import type { Game } from "./game";
import type { GamepadAxisMap } from "./input/gamepad";

// ?debug クエリでのみ main.ts から呼ばれる。本番UIには出さない。
export function attachDebugGui(game: Game, gamepadMap: GamepadAxisMap) {
  const gui = new GUI({ title: "Simba debug" });

  const refresh = () => {
    game.player.applyWheelTuning();
    game.dummy.applyWheelTuning();
  };

  const wheelFolder = gui.addFolder("足回り(横滑り対策)");
  wheelFolder.add(ROBOT.wheel, "frictionSlip", 0.5, 6, 0.1).onChange(refresh);
  wheelFolder.add(ROBOT.wheel, "sideFrictionStiffness", 0.2, 4, 0.1).onChange(refresh);
  wheelFolder.add(ROBOT.wheel, "suspensionStiffness", 5, 60, 1).onChange(refresh);

  const driveFolder = gui.addFolder("駆動");
  driveFolder.add(ROBOT.drive, "maxEngineForce", 1, 20, 0.5);
  driveFolder.add(ROBOT.drive, "maxSpeed", 0.2, 3, 0.1);

  const armFolder = gui.addFolder("アーム(起き上がり要件)");
  armFolder.add(ROBOT.arm, "maxMotorTorque", 1, 30, 0.5);
  armFolder.add(ROBOT.arm, "motorSpeed", 0.5, 8, 0.1);
  armFolder.add(ROBOT.arm, "holdStiffness", 5, 200, 1);

  const inputFolder = gui.addFolder("ゲームパッド軸割当");
  inputFolder.add(gamepadMap, "leftStickAxis", 0, 7, 1);
  inputFolder.add(gamepadMap, "rightStickAxis", 0, 7, 1);
  inputFolder.add(gamepadMap, "invertLeft");
  inputFolder.add(gamepadMap, "invertRight");
  inputFolder.add(gamepadMap, "armTriggerPositiveButton", 0, 17, 1);
  inputFolder.add(gamepadMap, "armTriggerNegativeButton", 0, 17, 1);

  gui.close();
}
