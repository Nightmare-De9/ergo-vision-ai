import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import { buildRecommendations } from '../utils/ergonomics';
import { exportSessionCSV, exportSessionJSON, formatDuration } from '../utils/export';
import { CLASSES, CLASS_LABELS } from '../utils/features';
import { PageId, PostureClass, SessionRecord } from '../utils/types';

interface ReportPageProps {
  session: SessionRecord | null;
  onNavigate: (page: PageId) => void;
}

const COLORS: Record<PostureClass, string> = {
  TUP: '#1B6B46',
  TLF: '#E84B1B',
  TLB: '#111111',
  TLL: '#5F5C55',
  TLR: '#8F8B82',
};

export default function ReportPage({ session, onNavigate }: ReportPageProps) {
  if (!session) {
    return (
      <div className="max-w-[960px] mx-auto px-5 md:px-10 py-20">
        <p className="text-ink-muted">No session selected for reporting.</p>
        <button
          onClick={() => onNavigate('dashboard')}
          className="mt-4 px-5 py-2.5 text-sm bg-ink text-paper cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const recs = buildRecommendations(session);
  const distData = CLASSES.map((cls) => ({
    cls,
    label: CLASS_LABELS[cls],
    count: session.classCounts[cls],
    pct: Number(((session.classCounts[cls] / Math.max(1, session.validSamples)) * 100).toFixed(1)),
  }));
  const timeline = session.timeline.filter((_, idx, arr) => {
    const step = Math.max(1, Math.floor(arr.length / 120));
    return idx % step === 0;
  });

  return (
    <div className="max-w-[960px] mx-auto px-5 md:px-10 py-10 md:py-14 space-y-10">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-rule">
        <button
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink cursor-pointer"
        >
          <ArrowLeft size={15} />
          Back to Dashboard
        </button>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => exportSessionJSON(session)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-ink text-ink hover:bg-ink hover:text-paper transition-colors cursor-pointer"
          >
            <Download size={13} />
            Export JSON
          </button>
          <button
            onClick={() => exportSessionCSV(session)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-rule text-ink hover:border-ink transition-colors cursor-pointer"
          >
            <Download size={13} />
            Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-ink text-paper hover:bg-accent transition-colors cursor-pointer"
          >
            <Printer size={13} />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Printable Report Header */}
      <header className="space-y-3 border-b-2 border-ink pb-6">
        <div className="flex items-center justify-between text-xs font-mono text-ink-muted">
          <span>ErgoVision · Session Ergonomic Report</span>
          <span>ID {session.id.slice(0, 8)}</span>
        </div>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
          Posture Observation Summary
        </h1>
        <p className="text-sm text-ink-muted font-mono">
          {new Date(session.startedAt).toLocaleString()} — {new Date(session.endedAt).toLocaleTimeString()}
          {' · '}
          {session.calibrated ? 'Neutral-calibrated deltas' : 'Raw camera geometry'}
        </p>
      </header>

      {/* Summary metrics */}
      <section className="print-card grid grid-cols-2 md:grid-cols-4 gap-6 pb-8 border-b border-rule">
        <div>
          <div className="text-xs text-ink-muted">Duration</div>
          <div className="font-mono text-2xl font-semibold tabular-nums mt-1">
            {formatDuration(session.durationSec)}
          </div>
        </div>
        <div>
          <div className="text-xs text-ink-muted">Valid observations</div>
          <div className="font-mono text-2xl font-semibold tabular-nums mt-1">
            {session.validSamples}
          </div>
        </div>
        <div>
          <div className="text-xs text-ink-muted">Dominant pattern</div>
          <div className="font-display text-2xl font-semibold mt-1">
            {CLASS_LABELS[session.dominantClass]}
          </div>
        </div>
        <div>
          <div className="text-xs text-ink-muted">Upright share</div>
          <div className="font-mono text-2xl font-semibold tabular-nums mt-1">
            {session.consistencyPct}%
          </div>
        </div>
      </section>

      {/* Distribution table + chart */}
      <section className="print-card space-y-5">
        <h2 className="font-display text-xl font-semibold">01. Class distribution</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="h-56 w-full border border-rule bg-paper-card p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E0DCD3" vertical={false} />
                <XAxis dataKey="cls" tick={{ fontSize: 11, fill: '#5F5C55' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5F5C55' }} unit="%" />
                <Tooltip formatter={(val: unknown) => [`${val}%`, 'Share']} />
                <Bar dataKey="pct">
                  {distData.map((d) => (
                    <Cell key={d.cls} fill={COLORS[d.cls]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-ink text-xs font-mono text-ink-muted text-left">
                <th className="py-2 font-medium">Class</th>
                <th className="py-2 font-medium text-right">Count</th>
                <th className="py-2 font-medium text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule font-mono tabular-nums">
              {distData.map((row) => (
                <tr key={row.cls}>
                  <td className="py-2 font-sans text-ink">
                    {row.label} <span className="font-mono text-xs text-ink-muted">({row.cls})</span>
                  </td>
                  <td className="py-2 text-right">{row.count}</td>
                  <td className="py-2 text-right">{row.pct.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Timeline */}
      <section className="print-card space-y-3 border-t border-rule pt-8">
        <h2 className="font-display text-xl font-semibold">02. Session inclination timeline</h2>
        <div className="h-56 w-full border border-rule bg-paper-card p-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeline} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E0DCD3" vertical={false} />
              <XAxis dataKey="tSec" tickFormatter={(v) => `${Math.round(Number(v))}s`} tick={{ fontSize: 11 }} />
              <YAxis unit="°" tick={{ fontSize: 11 }} />
              <Tooltip labelFormatter={(v) => `t = ${Number(v).toFixed(1)}s`} />
              <Line type="monotone" dataKey="sagDeg" name="Sagittal lean (°)" stroke="#E84B1B" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="latDeg" name="Lateral tilt (°)" stroke="#111111" strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Feature analysis summary */}
      <section className="print-card space-y-4 border-t border-rule pt-8">
        <h2 className="font-display text-xl font-semibold">03. Feature analysis summary</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-sm">
          <div className="border-b border-rule pb-3">
            <div className="text-xs text-ink-muted">Mean sagittal lean</div>
            <div className="font-mono font-semibold tabular-nums mt-1">
              {session.meanMeasurements.trunkSagittalDeg.toFixed(1)}°
            </div>
          </div>
          <div className="border-b border-rule pb-3">
            <div className="text-xs text-ink-muted">Mean lateral tilt</div>
            <div className="font-mono font-semibold tabular-nums mt-1">
              {session.meanMeasurements.trunkLateralDeg.toFixed(1)}°
            </div>
          </div>
          <div className="border-b border-rule pb-3">
            <div className="text-xs text-ink-muted">Mean shoulder angle</div>
            <div className="font-mono font-semibold tabular-nums mt-1">
              {session.meanMeasurements.shoulderRollDeg.toFixed(1)}°
            </div>
          </div>
          <div className="border-b border-rule pb-3">
            <div className="text-xs text-ink-muted">Head-forward offset</div>
            <div className="font-mono font-semibold tabular-nums mt-1">
              {session.meanMeasurements.headForwardRatio.toFixed(2)} TL
            </div>
          </div>
          <div className="border-b border-rule pb-3">
            <div className="text-xs text-ink-muted">Torso stability (SD)</div>
            <div className="font-mono font-semibold tabular-nums mt-1">
              ±{session.stabilityDegStd.toFixed(1)}°
            </div>
          </div>
          <div className="border-b border-rule pb-3">
            <div className="text-xs text-ink-muted">Mean landmark visibility</div>
            <div className="font-mono font-semibold tabular-nums mt-1">
              {Math.round(session.avgVisibility * 100)}%
            </div>
          </div>
        </div>
        {session.sustainedAlerts.length > 0 && (
          <div className="pt-2">
            <div className="text-xs font-mono text-ink-muted mb-2">
              Sustained non-upright stretches (≥12s)
            </div>
            <ul className="space-y-1 text-sm font-mono tabular-nums">
              {session.sustainedAlerts.map((a, idx) => (
                <li key={idx}>
                  {formatDuration(a.startSec)} — {CLASS_LABELS[a.cls]} ({a.durationSec}s)
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Recommendations */}
      <section className="print-card space-y-4 border-t border-rule pt-8">
        <h2 className="font-display text-xl font-semibold">04. Contextual recommendations</h2>
        <div className="divide-y divide-rule">
          {recs.map((r) => (
            <div key={r.title} className="py-4 first:pt-0 space-y-1.5">
              <h3 className="font-display text-base font-semibold text-ink">{r.title}</h3>
              <p className="text-sm text-ink-muted leading-relaxed">{r.body}</p>
              <p className="text-xs font-mono text-ink-muted">{r.context}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Limitations */}
      <section className="print-card space-y-2 border-t border-rule pt-8 text-xs text-ink-muted leading-relaxed">
        <h2 className="font-display text-sm font-semibold text-ink">
          05. Limitations, confidence interpretation &amp; privacy
        </h2>
        <p>
          Model confidence ({(session.avgConfidence * 100).toFixed(1)}% mean at threshold{' '}
          {Math.round(session.threshold * 100)}%) reflects how closely your detected upper-body
          geometry matches the five classes in the training dataset—not clinical accuracy or
          injury risk. Single-camera depth (Z) estimates are approximate and affected by lens
          perspective, camera height, clothing, and lighting. Lower-body posture, lumbar pressure,
          and musculoskeletal strain cannot be measured through a desk webcam.
        </p>
        <p>
          Privacy guarantee: zero webcam frames, video streams, or biometric images are saved in
          browser storage or included in JSON/CSV/PDF exports. ErgoVision is an educational
          awareness prototype and not a medical device.
        </p>
      </section>
    </div>
  );
}
