import { useMemo, useState } from 'react';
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
import { FileText, Trash2 } from 'lucide-react';
import { CLASSES, CLASS_LABELS } from '../utils/features';
import { formatDuration } from '../utils/export';
import { PageId, PostureClass, SessionRecord } from '../utils/types';

interface DashboardPageProps {
  sessions: SessionRecord[];
  onSelectReport: (session: SessionRecord) => void;
  onDeleteSession: (id: string) => void;
  onClearAll: () => void;
  onNavigate: (page: PageId) => void;
}

const BAR_COLORS: Record<PostureClass, string> = {
  TUP: '#1B6B46',
  TLF: '#E84B1B',
  TLB: '#111111',
  TLL: '#5F5C55',
  TLR: '#8F8B82',
};

export default function DashboardPage({
  sessions,
  onSelectReport,
  onDeleteSession,
  onClearAll,
  onNavigate,
}: DashboardPageProps) {
  const [selectedId, setSelectedId] = useState<string>(sessions[0]?.id ?? '');
  const [confirmClear, setConfirmClear] = useState(false);

  const activeSession = useMemo(() => {
    return sessions.find((s) => s.id === selectedId) ?? sessions[0] ?? null;
  }, [sessions, selectedId]);

  const totals = useMemo(() => {
    const duration = sessions.reduce((acc, s) => acc + s.durationSec, 0);
    const samples = sessions.reduce((acc, s) => acc + s.validSamples, 0);
    const upright = sessions.reduce((acc, s) => acc + s.classCounts.TUP, 0);
    const visAvg =
      sessions.length > 0
        ? sessions.reduce((acc, s) => acc + s.avgVisibility, 0) / sessions.length
        : 0;
    return {
      duration,
      samples,
      consistency: samples > 0 ? (upright / samples) * 100 : 0,
      visPct: visAvg * 100,
    };
  }, [sessions]);

  if (sessions.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-16 md:py-24">
        <p className="text-xs font-mono text-accent mb-3">Ergonomic dashboard</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight max-w-xl">
          No recorded sessions yet.
        </h1>
        <p className="mt-4 text-ink-muted max-w-lg leading-relaxed">
          This dashboard only displays real posture observations captured during your own webcam
          sessions—no synthetic demo charts. Start a short live session to populate your local
          ergonomic analytics.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <button
            onClick={() => onNavigate('live')}
            className="px-6 py-3 text-sm font-medium bg-ink text-paper hover:bg-accent transition-colors cursor-pointer"
          >
            Start first session
          </button>
          <button
            onClick={() => onNavigate('lab')}
            className="px-5 py-3 text-sm font-medium border border-rule text-ink hover:border-ink transition-colors cursor-pointer"
          >
            Inspect training data in AI Lab
          </button>
        </div>
      </div>
    );
  }

  const distData = activeSession
    ? CLASSES.map((cls) => ({
        cls,
        label: CLASS_LABELS[cls],
        count: activeSession.classCounts[cls],
        pct: Number(
          ((activeSession.classCounts[cls] / Math.max(1, activeSession.validSamples)) * 100).toFixed(1)
        ),
      }))
    : [];

  // downsample timeline slightly if very long
  const timelineData = activeSession
    ? activeSession.timeline.filter((_, idx, arr) => {
        const step = Math.max(1, Math.floor(arr.length / 120));
        return idx % step === 0;
      })
    : [];

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10 md:py-14 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-rule">
        <div>
          <p className="text-xs font-mono text-accent mb-2">Ergonomic dashboard</p>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
            Your local session analytics
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {!confirmClear ? (
            <button
              onClick={() => setConfirmClear(true)}
              className="text-xs text-ink-muted hover:text-bad underline underline-offset-4 cursor-pointer"
            >
              Clear local history
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-bad">Delete all {sessions.length} sessions?</span>
              <button
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="px-2.5 py-1 bg-bad text-paper cursor-pointer"
              >
                Confirm
              </button>
              <button
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-1 border border-rule cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Aggregate KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-rule">
        <div>
          <div className="font-mono text-3xl font-semibold tabular-nums">
            {formatDuration(totals.duration)}
          </div>
          <div className="text-xs text-ink-muted mt-1">
            Total tracked time · {sessions.length} session{sessions.length > 1 ? 's' : ''}
          </div>
        </div>
        <div>
          <div className="font-mono text-3xl font-semibold tabular-nums">
            {totals.samples.toLocaleString()}
          </div>
          <div className="text-xs text-ink-muted mt-1">Total valid observations</div>
        </div>
        <div>
          <div className="font-mono text-3xl font-semibold tabular-nums">
            {totals.consistency.toFixed(1)}%
          </div>
          <div className="text-xs text-ink-muted mt-1">Upright posture consistency</div>
        </div>
        <div>
          <div className="font-mono text-3xl font-semibold tabular-nums">
            {totals.visPct.toFixed(0)}%
          </div>
          <div className="text-xs text-ink-muted mt-1">Mean detection reliability</div>
        </div>
      </div>

      {/* Session selector + charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4 space-y-3">
          <div className="text-xs font-mono text-ink-muted pb-2 border-b border-rule">
            Saved local sessions (no video stored)
          </div>
          <div className="divide-y divide-rule">
            {sessions.map((s) => {
              const selected = activeSession?.id === s.id;
              return (
                <div
                  key={s.id}
                  className={`py-3 px-2 -mx-2 transition-colors ${
                    selected ? 'bg-paper-card' : 'hover:bg-paper-soft/60'
                  }`}
                >
                  <button
                    onClick={() => setSelectedId(s.id)}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className={selected ? 'text-accent font-semibold' : 'text-ink-muted'}>
                        {new Date(s.startedAt).toLocaleDateString()} ·{' '}
                        {new Date(s.startedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span className="text-ink">{formatDuration(s.durationSec)}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-ink">
                        {CLASS_LABELS[s.dominantClass]} dominant
                      </span>
                      <span className="font-mono text-xs tabular-nums text-ink-muted">
                        {s.consistencyPct}% upright
                      </span>
                    </div>
                  </button>
                  <div className="mt-2 flex items-center gap-4 text-xs">
                    <button
                      onClick={() => onSelectReport(s)}
                      className="inline-flex items-center gap-1 text-ink underline underline-offset-4 hover:text-accent cursor-pointer"
                    >
                      <FileText size={12} />
                      Open report
                    </button>
                    <button
                      onClick={() => onDeleteSession(s.id)}
                      className="inline-flex items-center gap-1 text-ink-muted hover:text-bad cursor-pointer"
                    >
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {activeSession && (
          <div className="lg:col-span-8 space-y-10">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-rule pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold">
                  Session of {new Date(activeSession.startedAt).toLocaleString()}
                </h2>
                <p className="text-xs font-mono text-ink-muted mt-1">
                  {activeSession.validSamples} valid samples · Threshold{' '}
                  {Math.round(activeSession.threshold * 100)}% · Avg confidence{' '}
                  {(activeSession.avgConfidence * 100).toFixed(1)}%
                </p>
              </div>
              <button
                onClick={() => onSelectReport(activeSession)}
                className="px-4 py-2 text-xs font-medium bg-ink text-paper hover:bg-accent transition-colors cursor-pointer"
              >
                Full Session Report
              </button>
            </div>

            {/* Class distribution */}
            <div className="space-y-3">
              <h3 className="font-display text-lg font-semibold">Prediction distribution</h3>
              <div className="h-64 w-full border border-rule bg-paper-card p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={distData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E0DCD3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5F5C55' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#5F5C55' }} unit="%" />
                    <Tooltip
                      formatter={(val: unknown) => [`${val}%`, 'Share']}
                      contentStyle={{
                        backgroundColor: '#FAF9F6',
                        borderColor: '#D8D4CC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="pct">
                      {distData.map((entry) => (
                        <Cell key={entry.cls} fill={BAR_COLORS[entry.cls]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Timeline */}
            <div className="space-y-3">
              <h3 className="font-display text-lg font-semibold">
                Trunk inclination timeline (degrees)
              </h3>
              <div className="h-64 w-full border border-rule bg-paper-card p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={timelineData}
                    margin={{ top: 8, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E0DCD3" vertical={false} />
                    <XAxis
                      dataKey="tSec"
                      tick={{ fontSize: 11, fill: '#5F5C55' }}
                      tickFormatter={(v) => `${Math.round(Number(v))}s`}
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#5F5C55' }} unit="°" />
                    <Tooltip
                      labelFormatter={(v) => `t = ${Number(v).toFixed(1)}s`}
                      contentStyle={{
                        backgroundColor: '#FAF9F6',
                        borderColor: '#D8D4CC',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="sagDeg"
                      name="Sagittal lean"
                      stroke="#E84B1B"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="latDeg"
                      name="Lateral tilt"
                      stroke="#111111"
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Mean feature table */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-4 border-t border-rule">
              <div>
                <div className="text-xs text-ink-muted">Mean sagittal lean</div>
                <div className="font-mono text-xl font-semibold tabular-nums mt-1">
                  {activeSession.meanMeasurements.trunkSagittalDeg >= 0 ? '+' : ''}
                  {activeSession.meanMeasurements.trunkSagittalDeg.toFixed(1)}°
                </div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Mean lateral tilt</div>
                <div className="font-mono text-xl font-semibold tabular-nums mt-1">
                  {activeSession.meanMeasurements.trunkLateralDeg >= 0 ? '+' : ''}
                  {activeSession.meanMeasurements.trunkLateralDeg.toFixed(1)}°
                </div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Mean shoulder angle</div>
                <div className="font-mono text-xl font-semibold tabular-nums mt-1">
                  {activeSession.meanMeasurements.shoulderRollDeg >= 0 ? '+' : ''}
                  {activeSession.meanMeasurements.shoulderRollDeg.toFixed(1)}°
                </div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Torso stability (SD)</div>
                <div className="font-mono text-xl font-semibold tabular-nums mt-1">
                  ±{activeSession.stabilityDegStd.toFixed(1)}°
                </div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Head-forward ratio</div>
                <div className="font-mono text-xl font-semibold tabular-nums mt-1">
                  {activeSession.meanMeasurements.headForwardRatio.toFixed(2)} TL
                </div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Mean visibility</div>
                <div className="font-mono text-xl font-semibold tabular-nums mt-1">
                  {Math.round(activeSession.avgVisibility * 100)}%
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
