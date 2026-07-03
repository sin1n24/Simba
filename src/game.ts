import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { createRing, type Ring } from "./ring";
import { Robot } from "./robot/robot";
import { createPlayerSpec, createDummySpec } from "./robot/spec";
import { DummyController, type DummyMode } from "./dummy";
import type { ControlInput, InputSource } from "./input/types";
import { ZERO_INPUT } from "./input/types";
import { MATCH } from "./config";

export type GameState = "title" | "practice" | "result";

export interface GameCallbacks {
  onResult?: (text: string) => void;
  onResultEnd?: () => void;
  onActiveDeviceChange?: (label: string) => void;
}

const PLAYER_SPAWN = new THREE.Vector3(-0.5, 0.6, 0.3);
const DUMMY_SPAWN = new THREE.Vector3(0.5, 0.6, -0.3);

export class Game {
  state: GameState = "title";

  readonly player: Robot;
  readonly dummy: Robot;
  private ring: Ring;
  private dummyAI = new DummyController();
  private inputSources: InputSource[];
  private activeInput: InputSource | null = null;
  private resultTimer = 0;
  private loser: "player" | "dummy" | null = null;
  private callbacks: GameCallbacks;

  constructor(world: RAPIER.World, scene: THREE.Scene, inputSources: InputSource[], callbacks: GameCallbacks = {}) {
    this.ring = createRing(world, scene);
    this.player = new Robot(world, scene, createPlayerSpec(), PLAYER_SPAWN, 0);
    this.dummy = new Robot(world, scene, createDummySpec(), DUMMY_SPAWN, Math.PI);
    this.inputSources = inputSources;
    this.activeInput = inputSources[0] ?? null;
    this.callbacks = callbacks;
  }

  start() {
    this.state = "practice";
  }

  setDummyMode(mode: DummyMode) {
    this.dummyAI.setMode(mode);
  }

  private resolvePlayerInput(): ControlInput {
    let input: ControlInput = ZERO_INPUT;
    for (const src of this.inputSources) {
      const polled = src.poll();
      if (src.hasActivity(polled)) {
        if (this.activeInput !== src) {
          this.activeInput = src;
          this.callbacks.onActiveDeviceChange?.(src.deviceLabel);
        }
      }
      if (src === this.activeInput) {
        input = polled;
      }
    }
    return input;
  }

  step(dt: number) {
    if (this.state === "title") return;

    const playerInput = this.resolvePlayerInput();

    if (this.state === "result") {
      this.player.setControl(ZERO_INPUT);
      this.dummy.setControl(ZERO_INPUT);
      this.player.update(dt);
      this.dummy.update(dt);
      this.resultTimer -= dt;
      if (this.resultTimer <= 0) {
        this.respawnLoser();
        this.state = "practice";
        this.callbacks.onResultEnd?.();
      }
      return;
    }

    this.player.setControl(playerInput);
    const dummyInput = this.dummyAI.computeInput(
      dt,
      this.dummy.getPosition(),
      this.dummy.getForward(),
      this.player.getPosition(),
    );
    this.dummy.setControl(dummyInput);

    this.player.update(dt);
    this.dummy.update(dt);

    if (this.player.isFallen() || this.player.isOutOfBounds(this.ring.topY)) {
      this.enterResult("負け…", "player");
    } else if (this.dummy.isFallen() || this.dummy.isOutOfBounds(this.ring.topY)) {
      this.enterResult("一本！", "dummy");
    }
  }

  private enterResult(text: string, loser: "player" | "dummy") {
    this.state = "result";
    this.loser = loser;
    this.resultTimer = MATCH.resultDisplaySeconds + MATCH.respawnDelaySeconds;
    this.callbacks.onResult?.(text);
  }

  private respawnLoser() {
    if (this.loser === "player") this.player.reset();
    if (this.loser === "dummy") this.dummy.reset();
    this.loser = null;
  }
}
