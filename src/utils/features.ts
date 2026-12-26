import { LandmarkPoint, PostureClass, PostureMeasurements } from './types';

// Exact match to ml/src/features.py
export const CLASSES: PostureClass[] = ['TUP', 'TLF', 'TLB', 'TLL', 'TLR'];

export const CLASS_LABELS: Record<PostureClass, string> = {
  TUP: 'Upright',
  TLF: 'Forward lean',
  TLB: 'Backward lean',
  TLL: 'Left lean',
  TLR: 'Right lean',
};

export const CLASS_DESCRIPTIONS: Record<PostureClass, string> = {
  TUP: 'Torso close to vertical above the hip line.',
  TLF: 'Upper body inclined toward the screen.',
  TLB: 'Upper body reclined behind the hip line.',
  TLL: 'Upper body tilted toward the anatomical left.',
  TLR: 'Upper body tilted toward the anatomical right.',
};

// MediaPipe Pose 33-landmark indices used by our model
export const UPPER_JOINT_INDICES = [0, 7, 8, 11, 12, 23, 24] as const;

export const JOINT_LABELS: Record<number, string> = {
  0: 'Nose',
  7: 'Left ear',
  8: 'Right ear',
  11: 'Left shoulder',
  12: 'Right shoulder',
  23: 'Left hip',
  24: 'Right hip',
};

// Upper-body skeleton connections drawn on the live webcam overlay
export const SKELETON_EDGES: Array<[number, number]> = [
  [7, 0],
  [8, 0],
  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
];

const RAD2DEG = 180 / Math.PI;

export function assessVisibility(landmarks2d: LandmarkPoint[]): {
  status: 'valid' | 'partial' | 'low_visibility';
  avgVisibility: number;
  missingCount: number;
} {
  // Check core head/shoulder joints strongly (hips may be lower confidence in desk framing)
  const core = [0, 7, 8, 11, 12];
  const all = UPPER_JOINT_INDICES;

  let visSum = 0;
  let coreMissing = 0;
  let anyMissing = 0;

  for (const idx of all) {
    const lm = landmarks2d[idx];
    const vis = lm?.visibility ?? 0;
    visSum += vis;
    if (!lm || vis < 0.35) {
      anyMissing += 1;
      if (core.includes(idx)) coreMissing += 1;
    }
  }

  const avgVisibility = visSum / all.length;

  // also verify shoulders stay inside normalized frame bounds
  const ls = landmarks2d[11];
  const rs = landmarks2d[12];
  const outOfFrame =
    !ls ||
    !rs ||
    ls.x < 0.02 ||
    ls.x > 0.98 ||
    rs.x < 0.02 ||
    rs.x > 0.98 ||
    ls.y < 0.02 ||
    ls.y > 0.98 ||
    rs.y < 0.02 ||
    rs.y > 0.98;

  if (coreMissing >= 2 || outOfFrame) {
    return { status: 'partial', avgVisibility, missingCount: anyMissing };
  }
  if (avgVisibility < 0.5 || coreMissing === 1) {
    return { status: 'low_visibility', avgVisibility, missingCount: anyMissing };
  }
  return { status: 'valid', avgVisibility, missingCount: anyMissing };
}

/**
 * Extracts the exact 29-dim feature vector used by ml/src/features.py
 * plus human-readable ergonomic measurements.
 */
export function extractFeatures(
  worldLandmarks: LandmarkPoint[],
  avgVisibility = 1
): { features: number[]; measurements: PostureMeasurements } {
  const pts = UPPER_JOINT_INDICES.map((i) => {
    const lm = worldLandmarks[i];
    return [lm.x, lm.y, lm.z];
  });

  // hip midpoint origin (matches training preprocessing)
  const lh = pts[5];
  const rh = pts[6];
  const hx = (lh[0] + rh[0]) * 0.5;
  const hy = (lh[1] + rh[1]) * 0.5;
  const hz = (lh[2] + rh[2]) * 0.5;

  const centered = pts.map(([x, y, z]) => [x - hx, y - hy, z - hz]);
  const [nose, le, re, ls, rs] = centered;

  const shMid = [
    (ls[0] + rs[0]) * 0.5,
    (ls[1] + rs[1]) * 0.5,
    (ls[2] + rs[2]) * 0.5,
  ];
  const earMid = [
    (le[0] + re[0]) * 0.5,
    (le[1] + re[1]) * 0.5,
    (le[2] + re[2]) * 0.5,
  ];

  let torsoLen = Math.hypot(shMid[0], shMid[1], shMid[2]);
  if (torsoLen < 1e-4) {
    torsoLen = Math.hypot(ls[0] - rs[0], ls[1] - rs[1], ls[2] - rs[2]) * 1.4;
  }
  if (torsoLen < 1e-4) {
    torsoLen = 1.0;
  }

  const features: number[] = [];
  for (const [x, y, z] of centered) {
    features.push(x / torsoLen, y / torsoLen, z / torsoLen);
  }

  const sagDeg = Math.atan2(-shMid[2], -shMid[1] + 1e-6) * RAD2DEG;
  const latDeg = Math.atan2(shMid[0], -shMid[1] + 1e-6) * RAD2DEG;
  const cosT = Math.max(-1, Math.min(1, -shMid[1] / torsoLen));
  const totalTiltDeg = Math.acos(cosT) * RAD2DEG;

  const headForwardRatio = (nose[2] - shMid[2]) / torsoLen;
  const headLateralRatio = (nose[0] - shMid[0]) / torsoLen;
  const headVerticalRatio = -(nose[1] - shMid[1]) / torsoLen;
  const shRollDeg = Math.atan2(ls[1] - rs[1], ls[0] - rs[0] + 1e-6) * RAD2DEG;
  const earShoulderRatio = -(earMid[1] - shMid[1]) / torsoLen;

  // v2 biomechanical geometry features
  const neckVec = [nose[0] - shMid[0], nose[1] - shMid[1], nose[2] - shMid[2]];
  let neckLen = Math.hypot(neckVec[0], neckVec[1], neckVec[2]);
  if (neckLen < 1e-4) neckLen = 1.0;

  const headPitchDeg = Math.atan2(-neckVec[2], -neckVec[1] + 1e-6) * RAD2DEG;
  const headRollDeg = Math.atan2(le[1] - re[1], le[0] - re[0] + 1e-6) * RAD2DEG;
  const shYawDeg = Math.atan2(ls[2] - rs[2], ls[0] - rs[0] + 1e-6) * RAD2DEG;
  const shWidthRatio = Math.hypot(ls[0] - rs[0], ls[1] - rs[1], ls[2] - rs[2]) / torsoLen;
  const neckTorsoAlignCos =
    (shMid[0] / torsoLen) * (neckVec[0] / neckLen) +
    (shMid[1] / torsoLen) * (neckVec[1] / neckLen) +
    (shMid[2] / torsoLen) * (neckVec[2] / neckLen);

  features.push(
    sagDeg / 90.0,
    latDeg / 90.0,
    totalTiltDeg / 90.0,
    headForwardRatio,
    headLateralRatio,
    headVerticalRatio,
    shRollDeg / 90.0,
    earShoulderRatio,
    headPitchDeg / 90.0,
    headRollDeg / 90.0,
    shYawDeg / 90.0,
    shWidthRatio,
    neckTorsoAlignCos
  );

  return {
    features,
    measurements: {
      trunkSagittalDeg: sagDeg,
      trunkLateralDeg: latDeg,
      trunkTotalTiltDeg: totalTiltDeg,
      headForwardRatio,
      headLateralRatio,
      headVerticalRatio,
      shoulderRollDeg: shRollDeg,
      earShoulderRatio,
      torsoLength: torsoLen,
      avgVisibility,
    },
  };
}
