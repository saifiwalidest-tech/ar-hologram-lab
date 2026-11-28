/**
 * gestures.js
 * Geometric Gesture Classifier & State Machine for MediaPipe 21-point HandLandmarker.
 * Coordinates from MediaPipe are normalized [0..1] in image space.
 * Since the webcam feed is mirrored horizontally, x is flipped via (1 - x) for screen/world mapping.
 */

const WRIST = 0;
const THUMB_CMC = 1;
const THUMB_MCP = 2;
const THUMB_IP = 3;
const THUMB_TIP = 4;
const INDEX_MCP = 5;
const INDEX_PIP = 6;
const INDEX_TIP = 8;
const MIDDLE_MCP = 9;
const MIDDLE_PIP = 10;
const MIDDLE_TIP = 12;
const RING_MCP = 13;
const RING_PIP = 14;
const RING_TIP = 16;
const PINKY_MCP = 17;
const PINKY_PIP = 18;
const PINKY_TIP = 20;

function dist3D(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z || 0) - (b.z || 0);
  return Math.hypot(dx, dy, dz);
}

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Compute palm center (mirrored X) and palm scale (wrist to middle MCP).
 */
function analyzeSingleHand(landmarks) {
  const wrist = landmarks[WRIST];
  const middleMcp = landmarks[MIDDLE_MCP];
  const palmSize = Math.max(dist2D(wrist, middleMcp), 0.04);

  // Palm center in raw normalized coordinates
  const cx =
    (wrist.x +
      landmarks[INDEX_MCP].x +
      middleMcp.x +
      landmarks[RING_MCP].x +
      landmarks[PINKY_MCP].x) /
    5;
  const cy =
    (wrist.y +
      landmarks[INDEX_MCP].y +
      middleMcp.y +
      landmarks[RING_MCP].y +
      landmarks[PINKY_MCP].y) /
    5;
  const cz =
    ((wrist.z || 0) +
      (landmarks[INDEX_MCP].z || 0) +
      (middleMcp.z || 0) +
      (landmarks[RING_MCP].z || 0) +
      (landmarks[PINKY_MCP].z || 0)) /
    5;

  // Finger extension checks (tip further from wrist than PIP joint)
  const isFingerExtended = (tipIdx, pipIdx) =>
    dist2D(wrist, landmarks[tipIdx]) > dist2D(wrist, landmarks[pipIdx]) * 1.12;

  const indexExt = isFingerExtended(INDEX_TIP, INDEX_PIP);
  const middleExt = isFingerExtended(MIDDLE_TIP, MIDDLE_PIP);
  const ringExt = isFingerExtended(RING_TIP, RING_PIP);
  const pinkyExt = isFingerExtended(PINKY_TIP, PINKY_PIP);

  // Thumb extension: tip further from pinky MCP than thumb IP/MCP
  const thumbExt =
    dist2D(landmarks[THUMB_TIP], landmarks[PINKY_MCP]) >
    dist2D(landmarks[THUMB_MCP], landmarks[PINKY_MCP]) * 1.18;

  const extendedCount =
    (thumbExt ? 1 : 0) +
    (indexExt ? 1 : 0) +
    (middleExt ? 1 : 0) +
    (ringExt ? 1 : 0) +
    (pinkyExt ? 1 : 0);

  // Pinch ratio: thumb tip to index tip normalized by palm size
  const pinchRatio = dist3D(landmarks[THUMB_TIP], landmarks[INDEX_TIP]) / palmSize;
  const isPinching = pinchRatio < 0.36;

  // Open palm: all 5 fingers extended (or 4 main + thumb)
  const isOpenPalm = indexExt && middleExt && ringExt && pinkyExt && thumbExt;

  // Closed fist: none of the 4 main fingers extended
  const isFist = !indexExt && !middleExt && !ringExt && !pinkyExt && !isPinching;

  // Hand orientation (Euler-like angles from palm vectors)
  const v1 = {
    x: -(landmarks[INDEX_MCP].x - wrist.x), // mirrored X
    y: -(landmarks[INDEX_MCP].y - wrist.y),
    z: -(landmarks[INDEX_MCP].z || 0) + (wrist.z || 0),
  };
  const v2 = {
    x: -(landmarks[PINKY_MCP].x - wrist.x),
    y: -(landmarks[PINKY_MCP].y - wrist.y),
    z: -(landmarks[PINKY_MCP].z || 0) + (wrist.z || 0),
  };

  // Cross product for palm normal
  const nx = v1.y * v2.z - v1.z * v2.y;
  const ny = v1.z * v2.x - v1.x * v2.z;
  const nz = v1.x * v2.y - v1.y * v2.x;

  const roll = Math.atan2(
    landmarks[PINKY_MCP].y - landmarks[INDEX_MCP].y,
    -(landmarks[PINKY_MCP].x - landmarks[INDEX_MCP].x)
  );
  const pitch = Math.atan2(ny, Math.hypot(nx, nz) + 1e-5);
  const yaw = Math.atan2(nx, nz + 1e-5);

  return {
    palmCenter: { x: 1 - cx, y: cy, z: cz }, // Mirrored X for screen/world
    indexTip: { x: 1 - landmarks[INDEX_TIP].x, y: landmarks[INDEX_TIP].y },
    palmSize,
    extendedCount,
    isPinching,
    isOpenPalm,
    isFist,
    rotation: { x: pitch * 1.4, y: yaw * 1.6, z: roll * 0.9 },
  };
}

export class GestureEngine {
  constructor() {
    this.pinchCooldownMs = 650;
    this.lastPinchTime = 0;
    this.wasPinching = false;

    this.fistHoldFrames = 0;
    this.palmHoldFrames = 0;
    this.twoHandHoldFrames = 0;
  }

  /**
   * Process MediaPipe HandLandmarker result for current frame.
   * Returns a structured gesture state object.
   */
  process(landmarksList, nowMs = performance.now()) {
    if (!landmarksList || landmarksList.length === 0) {
      this.fistHoldFrames = 0;
      this.palmHoldFrames = 0;
      this.twoHandHoldFrames = 0;
      this.wasPinching = false;
      return {
        handsCount: 0,
        pose: 'NONE',
        midpoint: null,
        handDistance: 0,
        scaleFactor: 1,
        rotation: null,
        pointer: null,
        pinchTriggered: false,
        isPinching: false,
        isOpenPalm: false,
        isFist: false,
      };
    }

    const hands = landmarksList.map(analyzeSingleHand);
    const primary = hands[0];

    // Pointer for air-tap HUD interaction (index tip of primary hand)
    const pointer = primary.indexTip;

    // Pinch edge trigger with debounce
    const anyPinching = hands.some((h) => h.isPinching);
    let pinchTriggered = false;
    if (anyPinching && !this.wasPinching && nowMs - this.lastPinchTime > this.pinchCooldownMs) {
      pinchTriggered = true;
      this.lastPinchTime = nowMs;
    }
    this.wasPinching = anyPinching;

    // Open palm & fist hysteresis (require 3 consecutive frames to avoid flicker)
    const anyOpenPalm = hands.some((h) => h.isOpenPalm);
    const allFists = hands.every((h) => h.isFist);

    this.palmHoldFrames = anyOpenPalm ? Math.min(this.palmHoldFrames + 1, 10) : 0;
    this.fistHoldFrames = allFists ? Math.min(this.fistHoldFrames + 1, 10) : 0;

    const isOpenPalm = this.palmHoldFrames >= 3;
    const isFist = this.fistHoldFrames >= 4;

    // Two-handed Energy Sphere / Creation & Scale
    if (hands.length >= 2) {
      const h1 = hands[0];
      const h2 = hands[1];
      const midpoint = {
        x: (h1.palmCenter.x + h2.palmCenter.x) / 2,
        y: (h1.palmCenter.y + h2.palmCenter.y) / 2,
        z: (h1.palmCenter.z + h2.palmCenter.z) / 2,
      };
      const handDistance = Math.hypot(
        h1.palmCenter.x - h2.palmCenter.x,
        h1.palmCenter.y - h2.palmCenter.y
      );

      // Map distance [0.12 .. 0.72] -> scale [0.55 .. 2.35]
      const clamped = Math.max(0.12, Math.min(0.75, handDistance));
      const scaleFactor = 0.55 + ((clamped - 0.12) / (0.75 - 0.12)) * 1.8;

      this.twoHandHoldFrames = Math.min(this.twoHandHoldFrames + 1, 10);

      let pose = 'TWO_HAND_CONTROL';
      if (isFist) pose = 'FIST_DISMISS';
      else if (pinchTriggered) pose = 'PINCH_MORPH';
      else if (isOpenPalm) pose = 'OPEN_PALM_BREAKDOWN';
      else if (handDistance < 0.34) pose = 'ENERGY_SPHERE_CREATE';

      return {
        handsCount: hands.length,
        pose,
        midpoint,
        handDistance,
        scaleFactor,
        rotation: primary.rotation,
        pointer,
        pinchTriggered,
        isPinching: anyPinching,
        isOpenPalm,
        isFist,
      };
    }

    // Single-hand control
    this.twoHandHoldFrames = 0;
    let pose = 'SINGLE_HAND';
    if (isFist) pose = 'FIST_DISMISS';
    else if (pinchTriggered) pose = 'PINCH_MORPH';
    else if (isOpenPalm) pose = 'OPEN_PALM_BREAKDOWN';

    return {
      handsCount: 1,
      pose,
      midpoint: primary.palmCenter,
      handDistance: 0.28,
      scaleFactor: 1.0,
      rotation: primary.rotation,
      pointer,
      pinchTriggered,
      isPinching: anyPinching,
      isOpenPalm,
      isFist,
    };
  }
}
