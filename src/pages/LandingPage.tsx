import { ArrowRight } from 'lucide-react';
import PostureSvgDiagram from '../components/PostureSvgDiagram';
import trainingMetrics from '../data/training_metrics.json';
import datasetStats from '../data/dataset_stats.json';
import { PageId } from '../utils/types';

interface LandingPageProps {
  onNavigate: (page: PageId) => void;
}

const PIPELINE = [
  {
    num: '01',
    title: 'Landmark Extraction',
    body: 'MediaPipe Pose estimates 33 body landmarks directly in the browser from your live webcam stream. Nothing leaves your device.',
    detail: '33 detected points · 7 upper-body inputs',
  },
  {
    num: '02',
    title: 'Feature Geometry',
    body: 'Coordinates are hip-centered and normalized by torso length, then paired with 13 interpretable inclination, neck-pitch, roll, yaw, and alignment measurements.',
    detail: '21 normalized coords + 13 angles & ratios',
  },
  {
    num: '03',
    title: 'Neural Classification',
    body: 'Our regularized TensorFlow/Keras MLP evaluates each valid frame across five upper-body sitting classes, trained with mirror and noise augmentation.',
    detail: 'Dense(96) · Dense(48) · Dense(24) · Softmax(5)',
  },
  {
    num: '04',
    title: 'Temporal Smoothing',
    body: 'Exponential probability smoothing with hysteresis suppresses single-frame jitter so brief movements never turn into noisy alerts.',
    detail: 'EMA filter · sustained-pattern tracking',
  },
];

export default function LandingPage({ onNavigate }: LandingPageProps) {
  const testAcc = (trainingMetrics.metrics.test.accuracy * 100).toFixed(1);
  const cvMean = (trainingMetrics.group_kfold_cv.accuracy_mean * 100).toFixed(1);
  const cvStd = (trainingMetrics.group_kfold_cv.accuracy_std * 100).toFixed(1);
  const testF1 = trainingMetrics.metrics.test.f1_macro.toFixed(3);

  return (
    <div className="bg-paper text-ink">
      {/* Hero section */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-10 pt-10 pb-14 md:pt-16 md:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <p className="text-xs font-mono text-ink-muted">
                Ergonomic awareness · Real-time computer vision · Local inference
              </p>
              <h1 className="font-display font-bold tracking-tight text-ink leading-[1.03] text-[clamp(2.6rem,5.2vw,4.5rem)]">
                Posture, with perspective.
              </h1>
              <p className="text-base md:text-lg text-ink-muted leading-relaxed max-w-[46ch]">
                ErgoVision observes sitting alignment through your webcam, classifies upper-body
                patterns with an original neural network, and turns noisy frames into calm,
                readable feedback.
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  onClick={() => onNavigate('live')}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-medium bg-ink text-paper hover:bg-accent transition-colors cursor-pointer whitespace-nowrap"
                >
                  Start live assessment
                  <ArrowRight size={16} />
                </button>
                <button
                  onClick={() => onNavigate('lab')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium border border-rule text-ink hover:border-ink transition-colors cursor-pointer whitespace-nowrap"
                >
                  Explore AI Lab
                </button>
              </div>
              <p className="text-xs text-ink-muted max-w-md leading-relaxed">
                Army Public School Bhopal · Class XII AI (417) · Your camera turns on only after
                you click Start. Zero frames are uploaded, stored, or tracked.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <figure className="h-full flex flex-col">
              <div className="flex-1 overflow-hidden border border-rule bg-paper-soft min-h-[300px]">
                <img
                  src="/src/assets/images/hero_ergo_study_1798273149940.jpg"
                  alt="Person seated upright in side three-quarter profile at a pale oak desk in natural daylight"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="flex items-center justify-between text-xs font-mono text-ink-muted pt-2.5">
                <span>Plate 01 — Neutral seated profile</span>
                <span>Daylight studio study</span>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Full-width verified metrics strip */}
        <div className="mt-14 pt-8 border-t border-rule grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="font-mono text-3xl md:text-4xl font-semibold tabular-nums text-ink">
              {testAcc}%
            </div>
            <div className="mt-1.5 text-xs text-ink-muted">
              Unseen-subject test accuracy (n=540)
            </div>
          </div>
          <div>
            <div className="font-mono text-3xl md:text-4xl font-semibold tabular-nums text-ink">
              {datasetStats.usable_rows.toLocaleString()}
            </div>
            <div className="mt-1.5 text-xs text-ink-muted">
              Labeled training frames · 13 subjects
            </div>
          </div>
          <div>
            <div className="font-mono text-3xl md:text-4xl font-semibold tabular-nums text-ink">
              {trainingMetrics.architecture.total_params.toLocaleString()}
            </div>
            <div className="mt-1.5 text-xs text-ink-muted">
              Trainable parameters in our Keras MLP
            </div>
          </div>
          <div>
            <div className="font-mono text-3xl md:text-4xl font-semibold tabular-nums text-ink">
              {testF1}
            </div>
            <div className="mt-1.5 text-xs text-ink-muted">
              Macro F1 across 5 posture classes
            </div>
          </div>
        </div>
      </section>

      {/* Pipeline */}
      <section className="border-t border-rule bg-paper-card">
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-16 md:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-rule">
            <div className="lg:col-span-5">
              <p className="text-xs font-mono text-accent mb-3">01. System architecture</p>
              <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight leading-tight">
                From webcam pixels to interpretable observations.
              </h2>
            </div>
            <div className="lg:col-span-6 lg:col-start-7 flex items-end">
              <p className="text-ink-muted leading-relaxed">
                Instead of treating a single noisy video frame as a diagnosis, ErgoVision separates
                landmark detection, geometric measurement, neural classification, and temporal
                smoothing so you can always see where a conclusion came from.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-rule border-b border-rule">
            {PIPELINE.map((step) => (
              <div key={step.num} className="py-8 md:px-6 first:md:pl-0 last:md:pr-0 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="font-mono text-xs text-ink-muted">{step.num}.</div>
                  <h3 className="font-display text-xl font-semibold text-ink">{step.title}</h3>
                  <p className="text-sm text-ink-muted leading-relaxed">{step.body}</p>
                </div>
                <div className="text-xs font-mono text-ink pt-4 border-t border-rule/70">
                  {step.detail}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12">
            <PostureSvgDiagram />
          </div>
        </div>
      </section>

      {/* Research & honesty */}
      <section className="border-t border-rule">
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6">
            <figure className="h-full flex flex-col">
              <div className="flex-1 overflow-hidden border border-rule bg-paper-soft min-h-[280px]">
                <img
                  src="/src/assets/images/desk_ergonomics_still_1798273149945.jpg"
                  alt="Minimalist matte-black ergonomic chair next to a birch desk in daylight"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="flex items-center justify-between text-xs font-mono text-ink-muted pt-2.5">
                <span>Plate 02 — Desk geometry & seating context</span>
                <span>Ergonomic study</span>
              </figcaption>
            </figure>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between gap-10">
            <div className="space-y-5">
              <p className="text-xs font-mono text-accent">02. Research integrity</p>
              <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight leading-tight">
                Trained honestly on real human data—biases included.
              </h2>
              <p className="text-ink-muted leading-relaxed">
                Every model metric shown in ErgoVision comes from training our own TensorFlow/Keras
                network on real sitting posture keypoints. Subjects are strictly separated across
                train, validation, and test splits to prevent leakage.
              </p>
              <p className="text-ink-muted leading-relaxed">
                During exploratory analysis we also uncovered a systematic +9.6° shoulder roll
                offset in upright recordings. Rather than hiding it, we document it in{' '}
                <span className="font-mono text-xs text-ink">DATAREPORT.md</span> and apply
                mirror augmentation during training to improve left-right fairness.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 pt-6 border-t border-rule">
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums">
                  {cvMean}% ± {cvStd}%
                </div>
                <div className="text-xs text-ink-muted mt-1">5-fold GroupKFold CV accuracy</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums">0%</div>
                <div className="text-xs text-ink-muted mt-1">Frames transmitted to any server</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities index */}
      <section className="border-t border-rule bg-paper-card">
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-16 md:py-20">
          <p className="text-xs font-mono text-accent mb-3">03. What you can do</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pt-6 border-t border-rule">
            <div className="space-y-3">
              <h3 className="font-display text-lg font-semibold">Live Assessment</h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                Real-time MediaPipe skeleton overlay, live geometric readouts, smoothed 5-class
                probabilities, threshold slider, and optional neutral calibration.
              </p>
              <button
                onClick={() => onNavigate('live')}
                className="text-xs font-medium text-ink underline underline-offset-4 hover:text-accent cursor-pointer pt-1"
              >
                Open Live Assessment
              </button>
            </div>
            <div className="space-y-3">
              <h3 className="font-display text-lg font-semibold">Dashboard & Reports</h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                Review saved local sessions, class distributions, lean timelines, contextual
                recommendations, and export clean JSON, CSV, or printable PDF reports.
              </p>
              <button
                onClick={() => onNavigate('dashboard')}
                className="text-xs font-medium text-ink underline underline-offset-4 hover:text-accent cursor-pointer pt-1"
              >
                Open Dashboard
              </button>
            </div>
            <div className="space-y-3">
              <h3 className="font-display text-lg font-semibold">AI Laboratory</h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                Inspect our exact network layers, confusion matrix, ROC-AUC scores, baseline
                comparisons, dataset statistics, and known limitations.
              </p>
              <button
                onClick={() => onNavigate('lab')}
                className="text-xs font-medium text-ink underline underline-offset-4 hover:text-accent cursor-pointer pt-1"
              >
                Open AI Lab
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="border-t border-rule bg-ink text-paper">
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-16 md:py-20 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <p className="text-xs font-mono text-paper/65">Private by design</p>
            <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight leading-tight">
              Ready to run a local posture session?
            </h2>
            <p className="text-sm text-paper/75 leading-relaxed">
              Sit comfortably about an arm’s length from your camera with both shoulders visible and
              soft lighting in front of you.
            </p>
          </div>
          <button
            onClick={() => onNavigate('live')}
            className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-medium bg-accent text-paper hover:bg-accent-dark transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Start Session
            <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </div>
  );
}
