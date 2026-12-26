import { CLASSES } from './features';
import { PostureClass } from './types';

/**
 * Exponential moving average smoother over model probabilities.
 * Stops brief head turns or single noisy frames from flickering predictions.
 */
export class TemporalSmoother {
  private probs: Record<PostureClass, number> | null = null;
  private alpha: number;
  private activeClass: PostureClass | null = null;
  private candidateClass: PostureClass | null = null;
  private candidateCount = 0;
  private minHoldFrames: number;

  constructor(alpha = 0.24, minHoldFrames = 6) {
    this.alpha = alpha;
    this.minHoldFrames = minHoldFrames;
  }

  reset() {
    this.probs = null;
    this.activeClass = null;
    this.candidateClass = null;
    this.candidateCount = 0;
  }

  update(rawProbs: Record<PostureClass, number>): {
    smoothProbs: Record<PostureClass, number>;
    smoothClass: PostureClass;
    confidence: number;
  } {
    // smooth out noisy preds
    if (!this.probs) {
      this.probs = { ...rawProbs };
    } else {
      for (const c of CLASSES) {
        this.probs[c] = this.alpha * rawProbs[c] + (1 - this.alpha) * this.probs[c];
      }
    }

    let best: PostureClass = CLASSES[0];
    let bestP = -1;
    for (const c of CLASSES) {
      if (this.probs[c] > bestP) {
        bestP = this.probs[c];
        best = c;
      }
    }

    if (!this.activeClass) {
      this.activeClass = best;
    } else if (best !== this.activeClass) {
      if (this.candidateClass === best) {
        this.candidateCount += 1;
      } else {
        this.candidateClass = best;
        this.candidateCount = 1;
      }
      if (this.candidateCount >= this.minHoldFrames) {
        this.activeClass = best;
        this.candidateClass = null;
        this.candidateCount = 0;
      }
    } else {
      this.candidateClass = null;
      this.candidateCount = 0;
    }

    return {
      smoothProbs: { ...this.probs },
      smoothClass: this.activeClass,
      confidence: this.probs[this.activeClass],
    };
  }
}
