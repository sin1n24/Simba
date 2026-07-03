import "./style.css";
import { initPhysics, createScene } from "./world";
import { Game } from "./game";
import { GameCamera } from "./camera";
import { UI } from "./ui";
import { GamepadInputSource, defaultGamepadAxisMap } from "./input/gamepad";
import { TouchInputSource } from "./input/touch";
import { KeyboardInputSource } from "./input/keyboard";
import { PHYSICS } from "./config";

async function main() {
  const app = document.getElementById("app");
  if (!app) throw new Error("#app が見つかりません");

  const canvas = document.createElement("canvas");
  canvas.className = "simba-canvas";
  app.appendChild(canvas);

  const world = await initPhysics();
  const { scene, renderer } = createScene(canvas);
  const gameCamera = new GameCamera(window.innerWidth / window.innerHeight);

  const gamepadMap = { ...defaultGamepadAxisMap };
  const gamepad = new GamepadInputSource(gamepadMap);
  const touch = new TouchInputSource(app);
  const keyboard = new KeyboardInputSource();
  const inputSources = [gamepad, touch, keyboard];

  let game: Game;
  const ui = new UI(app, {
    onStart: () => game.start(),
    onDummyModeChange: (mode) => game.setDummyMode(mode),
    onCameraToggle: () => gameCamera.toggle(),
    onReset: () => location.reload(),
  });

  game = new Game(world, scene, inputSources, {
    onResult: (text) => ui.showResult(text),
    onResultEnd: () => ui.hideResult(),
    onActiveDeviceChange: (label) => ui.setActiveDeviceLabel(label),
  });

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    gameCamera.onResize(window.innerWidth / window.innerHeight);
  }
  window.addEventListener("resize", resize);
  resize();

  if (new URLSearchParams(location.search).has("debug")) {
    const { attachDebugGui } = await import("./debug");
    attachDebugGui(game, gamepadMap);
    // 動作確認用。本番ビルドでもdebugクエリ時のみ有効
    (window as unknown as { __simba: unknown }).__simba = { game, world, gamepad, touch, keyboard, inputSources };
  }

  let lastTime = performance.now();
  let accumulator = 0;

  function frame(now: number) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - lastTime) / 1000, 0.25);
    lastTime = now;
    accumulator += dt;

    let steps = 0;
    while (accumulator >= PHYSICS.fixedTimeStep && steps < PHYSICS.maxSubSteps) {
      world.step();
      game.step(PHYSICS.fixedTimeStep);
      accumulator -= PHYSICS.fixedTimeStep;
      steps++;
    }

    gameCamera.update(game.player.getPosition(), game.player.getForward());
    renderer.render(scene, gameCamera.camera);
  }
  requestAnimationFrame(frame);
}

main();
