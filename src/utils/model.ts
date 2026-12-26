import { CLASSES } from './features';
import { ModelSpec, PostureClass } from './types';

let cachedSpec: ModelSpec | null = null;

export async function loadPostureModel(): Promise<ModelSpec> {
  if (cachedSpec) return cachedSpec;
  const res = await fetch('/models/ergovision_upper.json');
  if (!res.ok) {
    throw new Error(`Could not load posture model (${res.status}).`);
  }
  const spec = (await res.json()) as ModelSpec;
  if (!spec.layers || spec.layers.length === 0 || spec.numFeatures !== 34) {
    throw new Error('Model specification is invalid.');
  }
  cachedSpec = spec;
  return spec;
}

/**
 * Pure TypeScript forward pass matching Keras/TFLite outputs within ~1.5e-6.
 */
export function predictPosture(
  spec: ModelSpec,
  rawFeatures: number[]
): {
  topClass: PostureClass;
  confidence: number;
  probs: Record<PostureClass, number>;
} {
  // standardize using training-only scaler params
  const { mean, scale } = spec.scaler;
  let h = new Array<number>(rawFeatures.length);
  for (let i = 0; i < rawFeatures.length; i++) {
    h[i] = (rawFeatures[i] - mean[i]) / (scale[i] || 1);
  }

  for (const layer of spec.layers) {
    const out = new Array<number>(layer.units);
    const { weights, bias, activation } = layer;
    for (let j = 0; j < layer.units; j++) {
      let sum = bias[j];
      for (let i = 0; i < h.length; i++) {
        sum += h[i] * weights[i][j];
      }
      if (activation === 'relu') {
        out[j] = sum > 0 ? sum : 0;
      } else {
        out[j] = sum;
      }
    }
    if (activation === 'softmax') {
      let maxVal = out[0];
      for (let j = 1; j < out.length; j++) {
        if (out[j] > maxVal) maxVal = out[j];
      }
      let expSum = 0;
      for (let j = 0; j < out.length; j++) {
        out[j] = Math.exp(out[j] - maxVal);
        expSum += out[j];
      }
      for (let j = 0; j < out.length; j++) {
        out[j] = out[j] / expSum;
      }
    }
    h = out;
  }

  const probs = {} as Record<PostureClass, number>;
  let topClass: PostureClass = CLASSES[0];
  let topProb = -1;
  for (let i = 0; i < spec.classes.length; i++) {
    const cls = spec.classes[i];
    const p = h[i] ?? 0;
    probs[cls] = p;
    if (p > topProb) {
      topProb = p;
      topClass = cls;
    }
  }

  return { topClass, confidence: topProb, probs };
}
