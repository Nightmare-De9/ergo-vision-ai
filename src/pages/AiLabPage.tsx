import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import trainingMetrics from '../data/training_metrics.json';
import datasetStats from '../data/dataset_stats.json';
import PostureSvgDiagram from '../components/PostureSvgDiagram';

type SplitKey = 'test' | 'val' | 'train_raw';

const CLASSES = trainingMetrics.classes;

export default function AiLabPage() {
  const [split, setSplit] = useState<SplitKey>('test');

  const activeMetrics = trainingMetrics.metrics[split];
  const cm = activeMetrics.confusion_matrix;

  const historyData = trainingMetrics.training_history.loss.map((loss, i) => ({
    epoch: i + 1,
    trainLoss: loss,
    valLoss: trainingMetrics.training_history.val_loss[i],
    trainAcc: Number((trainingMetrics.training_history.accuracy[i] * 100).toFixed(2)),
    valAcc: Number((trainingMetrics.training_history.val_accuracy[i] * 100).toFixed(2)),
  }));

  const baselineData = [
    {
      name: 'Logistic Reg.',
      acc: Number((trainingMetrics.baselines_test.logistic_regression.accuracy * 100).toFixed(2)),
      noisy: Number((trainingMetrics.robustness_noisy_test.logistic_regression * 100).toFixed(2)),
    },
    {
      name: 'Random Forest',
      acc: Number((trainingMetrics.baselines_test.random_forest.accuracy * 100).toFixed(2)),
      noisy: Number((trainingMetrics.robustness_noisy_test.random_forest * 100).toFixed(2)),
    },
    {
      name: 'MLP v1 (29f)',
      acc: Number((trainingMetrics.baselines_test.mlp_v1_baseline.accuracy * 100).toFixed(2)),
      noisy: Number((trainingMetrics.robustness_noisy_test.mlp_v1_mirror_only * 100).toFixed(2)),
    },
    {
      name: 'MLP v2 (34f)',
      acc: Number((trainingMetrics.baselines_test.ergovision_mlp_v2.accuracy * 100).toFixed(2)),
      noisy: Number((trainingMetrics.robustness_noisy_test.ergovision_mlp_v2 * 100).toFixed(2)),
    },
  ];

  const distData = CLASSES.map((c) => ({
    cls: c,
    count: datasetStats.upper_class_distribution[c as keyof typeof datasetStats.upper_class_distribution],
  }));

  const splitLabels: Record<SplitKey, string> = {
    test: 'Test (Subj 12, 13 · n=540)',
    val: 'Validation (Subj 7, 10 · n=570)',
    train_raw: 'Train raw (9 subjs · n=3,684)',
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10 md:py-14 space-y-16">
      {/* Header */}
      <header className="space-y-4 pb-8 border-b border-rule">
        <p className="text-xs font-mono text-accent">AI Laboratory · Actual training artifacts</p>
        <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight max-w-3xl leading-[1.06]">
          How ErgoVision reads sitting posture.
        </h1>
        <p className="text-base text-ink-muted max-w-2xl leading-relaxed">
          Every figure below is loaded directly from{' '}
          <span className="font-mono text-xs text-ink">reports/training_metrics.json</span> and{' '}
          <span className="font-mono text-xs text-ink">reports/dataset_stats.json</span>, generated
          by training our TensorFlow/Keras MLP on real labeled posture data with strict
          subject-independent splitting.
        </p>
      </header>

      {/* Architecture & Artifacts */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-ink-muted mb-2">01. Model architecture</p>
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
              Compact neural network built for real-time browser inference
            </h2>
          </div>
          <span className="font-mono text-xs text-ink-muted">
            {trainingMetrics.architecture.total_params.toLocaleString()} trainable parameters
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-7 border border-rule bg-paper-card divide-y md:divide-y-0 md:divide-x divide-rule">
          {[
            { name: 'Input', spec: '34 features', sub: '7×3 coords + 13 geo' },
            { name: 'Dense 1', spec: '96 units', sub: 'ReLU + L2' },
            { name: 'Dropout', spec: 'p = 0.25', sub: 'Training only' },
            { name: 'Dense 2', spec: '48 units', sub: 'ReLU + L2' },
            { name: 'Dropout', spec: 'p = 0.20', sub: 'Training only' },
            { name: 'Dense 3', spec: '24 units', sub: 'ReLU + L2' },
            { name: 'Output', spec: '5 classes', sub: 'Softmax probs' },
          ].map((l, idx) => (
            <div key={`${l.name}-${idx}`} className="p-4 space-y-1">
              <div className="text-xs font-mono text-ink-muted">{l.name}</div>
              <div className="font-display text-lg font-semibold">{l.spec}</div>
              <div className="text-xs text-ink-muted">{l.sub}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-mono border-t border-rule pt-4 text-ink-muted">
          <div>
            Keras artifact:{' '}
            <span className="text-ink">
              {(trainingMetrics.artifacts.keras_bytes / 1024).toFixed(1)} KB (.keras)
            </span>
          </div>
          <div>
            LiteRT / TFLite:{' '}
            <span className="text-ink">
              {(trainingMetrics.artifacts.tflite_bytes / 1024).toFixed(1)} KB (.tflite)
            </span>
          </div>
          <div>
            Browser JSON:{' '}
            <span className="text-ink">
              {(trainingMetrics.artifacts.browser_json_bytes / 1024).toFixed(1)} KB (max Δ vs Keras:
              3.64e-6)
            </span>
          </div>
        </div>

        <PostureSvgDiagram />
      </section>

      {/* Evaluation Metrics + Interactive Confusion Matrix */}
      <section className="space-y-6 border-t border-rule pt-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-ink-muted mb-2">02. Evaluation metrics</p>
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
              Subject-independent performance
            </h2>
          </div>

          <div className="flex flex-wrap gap-1 p-1 bg-paper-soft border border-rule">
            {(['test', 'val', 'train_raw'] as SplitKey[]).map((key) => (
              <button
                key={key}
                onClick={() => setSplit(key)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  split === key
                    ? 'bg-ink text-paper'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {key === 'test' ? 'Test' : key === 'val' ? 'Validation' : 'Train'}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs font-mono text-ink-muted">{splitLabels[split]} · Zero subject overlap verified</p>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 pb-6 border-b border-rule">
          <div>
            <div className="text-xs text-ink-muted">Accuracy</div>
            <div className="font-mono text-2xl font-semibold tabular-nums mt-1">
              {(activeMetrics.accuracy * 100).toFixed(2)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Macro precision</div>
            <div className="font-mono text-2xl font-semibold tabular-nums mt-1">
              {activeMetrics.precision_macro.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Macro recall</div>
            <div className="font-mono text-2xl font-semibold tabular-nums mt-1">
              {activeMetrics.recall_macro.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Macro F1</div>
            <div className="font-mono text-2xl font-semibold tabular-nums mt-1">
              {activeMetrics.f1_macro.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">ROC-AUC (OvR)</div>
            <div className="font-mono text-2xl font-semibold tabular-nums mt-1">
              {activeMetrics.roc_auc_macro_ovr.toFixed(4)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Confusion Matrix Heatmap */}
          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-display text-lg font-semibold">Confusion matrix</h3>
            <div className="border border-rule bg-paper-card p-5 overflow-x-auto">
              <table className="w-full border-collapse font-mono text-xs tabular-nums">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-ink-muted font-normal">True \ Pred</th>
                    {CLASSES.map((c) => (
                      <th key={c} className="p-2 text-center font-semibold text-ink">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cm.map((row, i) => {
                    const rowSum = row.reduce((a, b) => a + b, 0) || 1;
                    return (
                      <tr key={CLASSES[i]}>
                        <th className="p-2 text-left font-semibold text-ink">{CLASSES[i]}</th>
                        {row.map((val, j) => {
                          const frac = val / rowSum;
                          const bg =
                            val === 0
                              ? '#FAF9F6'
                              : i === j
                              ? `rgba(17, 17, 17, ${0.14 + frac * 0.86})`
                              : `rgba(232, 75, 27, ${0.18 + frac * 0.72})`;
                          const txt = frac > 0.52 ? '#F6F4EF' : '#111111';
                          return (
                            <td
                              key={j}
                              className="p-2.5 text-center border border-rule"
                              style={{ backgroundColor: bg, color: txt }}
                              title={`True ${CLASSES[i]}, Pred ${CLASSES[j]}: ${val} (${(frac * 100).toFixed(1)}%)`}
                            >
                              <div className="font-semibold">{val}</div>
                              <div className="text-[10px] opacity-80">
                                {(frac * 100).toFixed(0)}%
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {split === 'test' && (
              <p className="text-xs text-ink-muted leading-relaxed">
                On Subjects 12 &amp; 13, the mirror- and jitter-augmented v2 MLP classifies 531/540
                frames correctly (98.33%, macro F1 0.9823) while maintaining the highest accuracy
                under 2 cm simulated MediaPipe Lite pose jitter (94.63% vs 92.04% for v1).
              </p>
            )}
          </div>

          {/* Per-class table */}
          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-display text-lg font-semibold">Per-class metrics</h3>
            <div className="border border-rule bg-paper-card overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-ink text-xs font-mono text-ink-muted text-left">
                    <th className="p-3 font-medium">Class</th>
                    <th className="p-3 font-medium text-right">Prec.</th>
                    <th className="p-3 font-medium text-right">Recall</th>
                    <th className="p-3 font-medium text-right">F1</th>
                    <th className="p-3 font-medium text-right">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule font-mono text-xs tabular-nums">
                  {CLASSES.map((c) => {
                    const row = activeMetrics.per_class[c as keyof typeof activeMetrics.per_class];
                    return (
                      <tr key={c}>
                        <td className="p-3 font-sans text-sm text-ink">
                          {trainingMetrics.class_labels[c as keyof typeof trainingMetrics.class_labels]}{' '}
                          <span className="font-mono text-xs text-ink-muted">({c})</span>
                        </td>
                        <td className="p-3 text-right">{row.precision.toFixed(4)}</td>
                        <td className="p-3 text-right">{row.recall.toFixed(4)}</td>
                        <td className="p-3 text-right font-semibold">{row.f1.toFixed(4)}</td>
                        <td className="p-3 text-right text-ink-muted">{row.support}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Training curves */}
      <section className="space-y-6 border-t border-rule pt-12">
        <div>
          <p className="text-xs font-mono text-ink-muted mb-2">03. Training dynamics</p>
          <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            {trainingMetrics.architecture.epochs_trained} epochs with early stopping &amp; LR decay
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="border border-rule bg-paper-card p-5 space-y-3">
            <h3 className="text-sm font-medium">Cross-entropy loss</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historyData} margin={{ top: 6, right: 12, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E0DCD3" vertical={false} />
                  <XAxis dataKey="epoch" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="trainLoss" name="Train loss" stroke="#111111" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="valLoss" name="Val loss" stroke="#E84B1B" strokeWidth={2} strokeDasharray="5 3" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-rule bg-paper-card p-5 space-y-3">
            <h3 className="text-sm font-medium">Accuracy (%)</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historyData} margin={{ top: 6, right: 12, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E0DCD3" vertical={false} />
                  <XAxis dataKey="epoch" tick={{ fontSize: 11 }} />
                  <YAxis domain={[60, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="trainAcc" name="Train acc" stroke="#111111" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="valAcc" name="Val acc" stroke="#E84B1B" strokeWidth={2} strokeDasharray="5 3" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Baselines & Cross-validation */}
      <section className="space-y-6 border-t border-rule pt-12">
        <div>
          <p className="text-xs font-mono text-ink-muted mb-2">04. Baselines &amp; cross-validation</p>
          <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            Comparing against classical ML and 5-fold GroupKFold
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 border border-rule bg-paper-card p-5 space-y-3">
            <h3 className="text-sm font-medium">Clean vs. noisy landmark test (σ = 2 cm jitter)</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={baselineData} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E0DCD3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[88, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="acc" name="Clean test (%)" fill="#111111" />
                  <Bar dataKey="noisy" name="Noisy 2cm jitter (%)" fill="#E84B1B" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              MLP v2 trades 0.56% on clean frames against v1 to gain +0.87% validation accuracy,
              nearly half the cross-fold CV variance (±0.50% vs ±0.93%), and the strongest accuracy
              under simulated webcam jitter (+2.59% over v1).
            </p>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <h3 className="text-sm font-medium">5-fold GroupKFold cross-validation</h3>
            <div className="border border-rule bg-paper-card overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-ink text-xs font-mono text-ink-muted text-left">
                    <th className="p-3 font-medium">Fold</th>
                    <th className="p-3 font-medium">Held-out subjects</th>
                    <th className="p-3 font-medium text-right">Samples</th>
                    <th className="p-3 font-medium text-right">Acc</th>
                    <th className="p-3 font-medium text-right">F1</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule font-mono text-xs tabular-nums">
                  {trainingMetrics.group_kfold_cv.folds.map((f) => (
                    <tr key={f.fold}>
                      <td className="p-3">Fold {f.fold}</td>
                      <td className="p-3">{f.test_subjects.join(', ')}</td>
                      <td className="p-3 text-right">{f.samples}</td>
                      <td className="p-3 text-right">{(f.accuracy * 100).toFixed(2)}%</td>
                      <td className="p-3 text-right">{f.f1_macro.toFixed(4)}</td>
                    </tr>
                  ))}
                  <tr className="bg-paper-soft font-semibold">
                    <td className="p-3" colSpan={3}>Mean ± SD</td>
                    <td className="p-3 text-right">
                      {(trainingMetrics.group_kfold_cv.accuracy_mean * 100).toFixed(2)}% ±{' '}
                      {(trainingMetrics.group_kfold_cv.accuracy_std * 100).toFixed(2)}%
                    </td>
                    <td className="p-3 text-right">
                      {trainingMetrics.group_kfold_cv.f1_macro_mean.toFixed(4)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Dataset info & limitations */}
      <section className="space-y-6 border-t border-rule pt-12">
        <div>
          <p className="text-xs font-mono text-ink-muted mb-2">05. Dataset &amp; honest limitations</p>
          <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            Class distribution &amp; discovered bias
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 border border-rule bg-paper-card p-5 space-y-3">
            <h3 className="text-sm font-medium">Upper-body class counts (n = 4,794)</h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distData} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E0DCD3" vertical={false} />
                  <XAxis dataKey="cls" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count">
                    {distData.map((d) => (
                      <Cell key={d.cls} fill={d.cls === 'TUP' ? '#1B6B46' : d.cls === 'TLF' ? '#E84B1B' : '#111111'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-ink-muted">
              Note class imbalance: TLF (1,897) and TUP (1,615) outnumber TLB (442), TLL (420), and
              TLR (420) by roughly 4:1, addressed with balanced class weights during training.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-4 text-sm text-ink-muted leading-relaxed">
            <div className="border-b border-rule pb-4">
              <div className="font-medium text-ink mb-1">Systematic upright shoulder roll</div>
              <p>
                Across all 13 subjects in Upright (TUP) frames, shoulder roll averages{' '}
                <span className="font-mono text-ink">
                  +{datasetStats.observed_biases.upright_shoulder_roll_mean_deg}° ±{' '}
                  {datasetStats.observed_biases.upright_shoulder_roll_std_deg}°
                </span>{' '}
                while hip roll stays near{' '}
                <span className="font-mono text-ink">
                  +{datasetStats.observed_biases.upright_hip_roll_mean_deg}°
                </span>
                .
              </p>
            </div>
            <div className="border-b border-rule pb-4">
              <div className="font-medium text-ink mb-1">Small subject cohort</div>
              <p>
                Thirteen home-environment participants do not represent all body types, camera
                heights, seating styles, mobility aids, or lighting setups.
              </p>
            </div>
            <div>
              <div className="font-medium text-ink mb-1">Upper-body desktop framing</div>
              <p>
                The dataset includes lower-body leg labels, which ErgoVision intentionally omits
                from live desktop webcam inference because legs beneath a desk cannot be observed
                reliably.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
