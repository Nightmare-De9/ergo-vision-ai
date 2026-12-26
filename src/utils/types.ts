export type PostureClass = 'TUP' | 'TLF' | 'TLB' | 'TLL' | 'TLR';

export type DetectionStatus =
  | 'idle'
  | 'starting'
  | 'no_person'
  | 'partial'
  | 'low_visibility'
  | 'valid'
  | 'paused'
  | 'error';

export type PageId =
  | 'landing'
  | 'live'
  | 'dashboard'
  | 'report'
  | 'lab'
  | 'sdgs'
  | 'privacy'
  | 'about'
  | 'notfound';

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface PostureMeasurements {
  trunkSagittalDeg: number; // + forward lean, - backward lean
  trunkLateralDeg: number;  // + left lean (subject), - right lean
  trunkTotalTiltDeg: number;
  headForwardRatio: number; // nose.z - shoulder_mid.z normalized by torso length
  headLateralRatio: number;
  headVerticalRatio: number;
  shoulderRollDeg: number;  // left shoulder vs right shoulder vertical tilt
  earShoulderRatio: number;
  torsoLength: number;
  avgVisibility: number;
}

export interface CalibrationOffset {
  trunkSagittalDeg: number;
  trunkLateralDeg: number;
  shoulderRollDeg: number;
  headForwardRatio: number;
}

export interface PredictionSample {
  t: number; // elapsed session ms
  rawClass: PostureClass;
  rawProbs: Record<PostureClass, number>;
  smoothClass: PostureClass;
  smoothProbs: Record<PostureClass, number>;
  confidence: number;
  aboveThreshold: boolean;
  measurements: PostureMeasurements;
  visibility: number;
}

export interface ErgonomicIndicator {
  id: string;
  label: string;
  valueText: string;
  detail: string;
  tone: 'ok' | 'warn' | 'muted';
  statusLabel: string;
}

export interface SessionRecord {
  id: string;
  startedAt: string;
  endedAt: string;
  durationSec: number;
  validSamples: number;
  totalFramesChecked: number;
  threshold: number;
  classCounts: Record<PostureClass, number>;
  dominantClass: PostureClass;
  consistencyPct: number;
  avgConfidence: number;
  avgVisibility: number;
  meanMeasurements: {
    trunkSagittalDeg: number;
    trunkLateralDeg: number;
    trunkTotalTiltDeg: number;
    shoulderRollDeg: number;
    headForwardRatio: number;
    earShoulderRatio: number;
  };
  stabilityDegStd: number;
  sustainedAlerts: Array<{
    cls: PostureClass;
    durationSec: number;
    startSec: number;
  }>;
  timeline: Array<{
    tSec: number;
    cls: PostureClass;
    confidence: number;
    sagDeg: number;
    latDeg: number;
    shRollDeg: number;
  }>;
  calibrated: boolean;
  note?: string;
}

export interface ModelLayer {
  name: string;
  activation: 'relu' | 'softmax' | 'linear';
  units: number;
  weights: number[][];
  bias: number[];
}

export interface ModelSpec {
  format: string;
  modelName: string;
  classes: PostureClass[];
  classLabels: Record<PostureClass, string>;
  jointNames: string[];
  jointIndices: number[];
  featureNames: string[];
  geoFeatureNames: string[];
  numFeatures: number;
  scaler: {
    mean: number[];
    scale: number[];
  };
  layers: ModelLayer[];
  meta: {
    architecture: string;
    totalParams: number;
    framework: string;
    dataset: string;
    split: {
      trainSubjects: number[];
      valSubjects: number[];
      testSubjects: number[];
    };
    augmentation: string;
    epochsTrained: number;
    testAccuracy: number;
    testF1Macro: number;
    testRocAuc: number;
    cvAccuracyMean: number;
    cvAccuracyStd: number;
  };
}
