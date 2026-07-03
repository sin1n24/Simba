import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import type { RobotSpec } from "./spec";
import { createRobotVisual } from "./visual";
import type { ControlInput } from "../input/types";
import { MATCH } from "../config";

// 車両の「前」はローカル-Z方向とする(three.jsの一般的なforward慣習に合わせる)。
// エンジン出力の符号が実機と逆に感じる場合はここを反転する。
const FORWARD_SIGN = 1;

export class Robot {
  readonly spec: RobotSpec;
  readonly group: THREE.Group;

  private world: RAPIER.World;
  private chassisBody: RAPIER.RigidBody;
  private armBody: RAPIER.RigidBody;
  private armJoint: RAPIER.RevoluteImpulseJoint;
  private vehicle: RAPIER.DynamicRayCastVehicleController;
  private visual: ReturnType<typeof createRobotVisual>;

  private control: ControlInput = { left: 0, right: 0, arm: 0 };
  private armHoldAngle: number | null = null;
  private fallenTimer = 0;
  private spawnPos: THREE.Vector3;
  private spawnYaw: number;

  constructor(
    world: RAPIER.World,
    scene: THREE.Scene,
    spec: RobotSpec,
    spawnPos: THREE.Vector3,
    spawnYaw: number,
  ) {
    this.world = world;
    this.spec = spec;
    this.spawnPos = spawnPos.clone();
    this.spawnYaw = spawnYaw;

    const { chassis, wheel } = spec;

    // --- シャーシ ---
    const chassisRotation = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      spawnYaw,
    );
    const chassisDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawnPos.x, spawnPos.y, spawnPos.z)
      .setRotation({ x: chassisRotation.x, y: chassisRotation.y, z: chassisRotation.z, w: chassisRotation.w })
      .setLinearDamping(spec.linearDamping)
      .setAngularDamping(spec.angularDamping);
    this.chassisBody = world.createRigidBody(chassisDesc);

    const volume = chassis.width * chassis.height * chassis.depth;
    const density = chassis.mass / volume;
    const chassisCollider = RAPIER.ColliderDesc.cuboid(
      chassis.width / 2,
      chassis.height / 2,
      chassis.depth / 2,
    )
      .setDensity(density)
      .setTranslation(0, chassis.centerOfMassOffsetY, 0)
      .setFriction(0.6);
    world.createCollider(chassisCollider, this.chassisBody);

    // --- 車両(レイキャストホイール4本) ---
    this.vehicle = world.createVehicleController(this.chassisBody);
    this.vehicle.indexUpAxis = 1;
    // rapier3d-compatの型定義上のセッター名が indexForwardAxis ではなく setIndexForwardAxis になっている実装上のクセ
    this.vehicle.setIndexForwardAxis = 2;

    const hx = wheel.xOffset;
    const hy = chassis.height / 2;
    const hz = wheel.zOffset;
    // FL, FR, RL, RR
    const wheelPositions: RAPIER.Vector[] = [
      { x: -hx, y: -hy, z: hz },
      { x: hx, y: -hy, z: hz },
      { x: -hx, y: -hy, z: -hz },
      { x: hx, y: -hy, z: -hz },
    ];
    for (const pos of wheelPositions) {
      this.vehicle.addWheel(
        pos,
        { x: 0, y: -1, z: 0 },
        { x: 1, y: 0, z: 0 },
        wheel.suspensionRestLength,
        wheel.radius,
      );
    }
    this.applyWheelTuning();

    // --- アーム ---
    const armPivotLocal = { x: 0, y: chassis.height * 0.3, z: -chassis.depth / 2 };
    const armDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(
        spawnPos.x + armPivotLocal.x,
        spawnPos.y + armPivotLocal.y,
        spawnPos.z + armPivotLocal.z,
      )
      .setRotation({ x: chassisRotation.x, y: chassisRotation.y, z: chassisRotation.z, w: chassisRotation.w })
      .setAngularDamping(0.4);
    this.armBody = world.createRigidBody(armDesc);
    const armVolume = spec.arm.thickness * spec.arm.thickness * spec.arm.length;
    const armCollider = RAPIER.ColliderDesc.cuboid(
      spec.arm.thickness / 2,
      spec.arm.thickness / 2,
      spec.arm.length / 2,
    )
      .setDensity(spec.arm.mass / armVolume)
      .setTranslation(0, 0, -spec.arm.length / 2)
      .setFriction(0.6);
    world.createCollider(armCollider, this.armBody);

    const jointData = RAPIER.JointData.revolute(
      armPivotLocal,
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    );
    this.armJoint = world.createImpulseJoint(
      jointData,
      this.chassisBody,
      this.armBody,
      true,
    ) as RAPIER.RevoluteImpulseJoint;
    this.armJoint.setLimits(spec.arm.minAngle, spec.arm.maxAngle);
    this.armJoint.configureMotorModel(RAPIER.MotorModel.ForceBased);
    this.armJoint.configureMotorPosition(0, spec.arm.holdStiffness, spec.arm.holdStiffness * 0.2);

    // --- 見た目 ---
    this.visual = createRobotVisual(spec);
    this.group = this.visual.group;
    scene.add(this.group);
  }

  setControl(input: ControlInput) {
    this.control = input;
  }

  // 足回りの物理パラメータを spec.wheel から再適用する。
  // デバッグGUIでconfig値を書き換えた後に呼び出すためのフック。
  applyWheelTuning() {
    const { wheel } = this.spec;
    for (let i = 0; i < this.vehicle.numWheels(); i++) {
      this.vehicle.setWheelSuspensionStiffness(i, wheel.suspensionStiffness);
      this.vehicle.setWheelSuspensionCompression(i, wheel.suspensionCompression);
      this.vehicle.setWheelSuspensionRelaxation(i, wheel.suspensionRelaxation);
      this.vehicle.setWheelMaxSuspensionForce(i, wheel.maxSuspensionForce);
      this.vehicle.setWheelMaxSuspensionTravel(i, wheel.maxSuspensionTravel);
      this.vehicle.setWheelFrictionSlip(i, wheel.frictionSlip);
      this.vehicle.setWheelSideFrictionStiffness(i, wheel.sideFrictionStiffness);
    }
  }

  update(dt: number) {
    const { drive, arm } = this.spec;

    const leftForce = this.control.left * drive.maxEngineForce * FORWARD_SIGN;
    const rightForce = this.control.right * drive.maxEngineForce * FORWARD_SIGN;
    // 0=FL,1=FR,2=RL,3=RR
    this.vehicle.setWheelEngineForce(0, leftForce);
    this.vehicle.setWheelEngineForce(1, rightForce);
    this.vehicle.setWheelEngineForce(2, leftForce);
    this.vehicle.setWheelEngineForce(3, rightForce);
    this.vehicle.updateVehicle(dt);

    if (Math.abs(this.control.arm) > 0.02) {
      this.armHoldAngle = null;
      // control.arm=+1(振り下ろし)はジョイント角を減少させる方向(maxAngleの振り上げ位置→minAngleの振り下ろし位置)
      this.armJoint.configureMotorVelocity(-this.control.arm * arm.motorSpeed, arm.maxMotorTorque);
    } else {
      // 入力が0になった瞬間の角度で固定する(旧版はここが弱くて起き上がれなかった反省点)。
      // 毎フレーム現在角度を目標にし直すと追従誤差が常に0になり実質保持力が働かないため、凍結する。
      if (this.armHoldAngle === null) this.armHoldAngle = this.getArmAngle();
      this.armJoint.configureMotorPosition(this.armHoldAngle, arm.holdStiffness, arm.holdStiffness * 0.2);
    }

    this.syncVisual();
    this.updateFallenTimer(dt);
  }

  private getArmAngle(): number {
    const qc = this.chassisBody.rotation();
    const qa = this.armBody.rotation();
    const chassisQ = new THREE.Quaternion(qc.x, qc.y, qc.z, qc.w);
    const armQ = new THREE.Quaternion(qa.x, qa.y, qa.z, qa.w);
    const rel = chassisQ.invert().multiply(armQ);
    // ジョイント軸(ローカルX)まわりの回転角のみを取り出す
    return 2 * Math.atan2(rel.x, rel.w);
  }

  private syncVisual() {
    const t = this.chassisBody.translation();
    const r = this.chassisBody.rotation();
    this.group.position.set(t.x, t.y, t.z);
    this.group.quaternion.set(r.x, r.y, r.z, r.w);

    const angle = this.getArmAngle();
    this.visual.armPivot.rotation.set(0, 0, 0);
    this.visual.armPivot.rotation.x = -angle;
  }

  private updateFallenTimer(dt: number) {
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.group.quaternion);
    const cos = up.dot(new THREE.Vector3(0, 1, 0));
    if (cos < MATCH.fallenAngleCos) {
      this.fallenTimer += dt;
    } else {
      this.fallenTimer = 0;
    }
  }

  isFallen(): boolean {
    return this.fallenTimer >= MATCH.fallenSeconds;
  }

  isOutOfBounds(ringTopY: number): boolean {
    return this.chassisBody.translation().y < ringTopY + MATCH.outOfBoundsDropY;
  }

  getPosition(): THREE.Vector3 {
    const t = this.chassisBody.translation();
    return new THREE.Vector3(t.x, t.y, t.z);
  }

  getForward(): THREE.Vector3 {
    return new THREE.Vector3(0, 0, -1).applyQuaternion(this.group.quaternion);
  }

  reset(pos = this.spawnPos, yaw = this.spawnYaw) {
    const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    this.chassisBody.setTranslation({ x: pos.x, y: pos.y, z: pos.z }, true);
    this.chassisBody.setRotation({ x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w }, true);
    this.chassisBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.chassisBody.setAngvel({ x: 0, y: 0, z: 0 }, true);

    const armPivotLocal = new THREE.Vector3(0, this.spec.chassis.height * 0.3, -this.spec.chassis.depth / 2)
      .applyQuaternion(rotation)
      .add(pos);
    this.armBody.setTranslation({ x: armPivotLocal.x, y: armPivotLocal.y, z: armPivotLocal.z }, true);
    this.armBody.setRotation({ x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w }, true);
    this.armBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.armBody.setAngvel({ x: 0, y: 0, z: 0 }, true);

    this.fallenTimer = 0;
    this.armHoldAngle = null;
  }

  dispose(scene: THREE.Scene) {
    scene.remove(this.group);
    this.world.removeImpulseJoint(this.armJoint, true);
    this.world.removeRigidBody(this.armBody);
    this.world.removeRigidBody(this.chassisBody);
  }
}
