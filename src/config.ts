// 物理・寸法パラメータ集約ファイル。
// 【仮】の付いた値はプレースホルダ。実測値が判明したら差し替える。

export const PHYSICS = {
  gravity: -9.81, // m/s^2
  fixedTimeStep: 1 / 60,
  maxSubSteps: 5, // タブ非アクティブ復帰時などの巻き戻り防止
};

export const RING = {
  // 【仮】平面リング一辺2.5m、台の高さ0.5m
  size: 2.5,
  height: 0.5,
  wallColor: 0x8a6d3b,
  floorColor: 0xc9a86a,
  outOfBoundsY: -0.2, // リング上面よりこの分下がったら場外（robot.chassisHeight込みで判定側が調整）
};

export const ROBOT = {
  // 寸法規定: 幅250 x 奥行350 x 高さ700mm 以内【要確認】。シャーシのみの箱型近似。
  chassis: {
    width: 0.25,
    depth: 0.35,
    height: 0.12,
    mass: 3.2, // kg。旧版の単位ミス(320kg誤入力)を繰り返さない
    centerOfMassOffsetY: -0.02, // 重心をやや低めに
  },
  wheel: {
    radius: 0.05,
    xOffset: 0.14, // シャーシ中心から左右への距離
    zOffset: 0.12, // シャーシ中心から前後への距離（2輪ずつをまとめて1本のレイキャストホイールとして扱う）
    suspensionRestLength: 0.04,
    suspensionStiffness: 24,
    suspensionCompression: 0.83,
    suspensionRelaxation: 0.88,
    maxSuspensionForce: 100000,
    maxSuspensionTravel: 0.03,
    frictionSlip: 2.5, // 前後方向の駆動グリップ
    sideFrictionStiffness: 1.6, // 横滑り対策。旧版の反省点
  },
  drive: {
    maxEngineForce: 6.0, // N。1輪あたりの最大駆動力
    maxSpeed: 1.0, // m/s 【仮】
  },
  arm: {
    length: 0.3,
    thickness: 0.03,
    mass: 0.4,
    // 水平前方 = 0rad として、振り下ろし(下)がマイナス、振り上げ(上)がプラス
    minAngle: -0.35, // 約-20deg
    maxAngle: 2.09, // 約120deg
    maxMotorTorque: 8.0, // Nm。転倒時に自重で起き上がれる強さを優先(実機より強め)
    motorSpeed: 3.0, // rad/s
    holdStiffness: 60, // 入力0のときの位置保持用スティフネス
  },
  angularDamping: 0.6,
  linearDamping: 0.15,
};

export const MATCH = {
  fallenAngleCos: 0.5, // 機体upベクトルとワールドupの内積がこれ未満で「傾いている」
  fallenSeconds: 2.0, // この秒数継続したら転倒とみなす
  outOfBoundsDropY: -0.3, // リング上面からこの高さ以上落ちたら場外
  resultDisplaySeconds: 2.0,
  respawnDelaySeconds: 1.0,
};

export const CAMERA = {
  followDistance: 1.2,
  followHeight: 0.6,
  cornerPosition: [1.8, 1.4, 1.8] as [number, number, number],
};

export const COLORS = {
  player: 0x2b6cb0, // 青系
  dummy: 0xc53030, // 赤系
};
