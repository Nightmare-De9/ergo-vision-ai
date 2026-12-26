import { buildRecommendations } from './ergonomics';
import { CLASS_LABELS } from './features';
import { SessionRecord } from './types';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSessionJSON(session: SessionRecord) {
  // never includes webcam frames or biometric imagery
  const payload = {
    application: 'ErgoVision',
    exportType: 'session_ergonomic_report',
    privacyNotice: 'Contains numeric posture observations only. No webcam frames or images are stored or exported.',
    disclaimer: 'Educational ergonomic awareness output; not a medical or clinical diagnosis.',
    session,
    classLabels: CLASS_LABELS,
    recommendations: buildRecommendations(session),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const stamp = session.startedAt.slice(0, 10);
  triggerDownload(blob, `ergovision-report-${stamp}-${session.id.slice(0, 6)}.json`);
}

export function exportSessionCSV(session: SessionRecord) {
  const header = ['elapsed_sec', 'posture_class', 'label', 'confidence', 'trunk_sag_deg', 'trunk_lat_deg', 'shoulder_roll_deg'];
  const rows = session.timeline.map((p) => [
    p.tSec.toFixed(1),
    p.cls,
    CLASS_LABELS[p.cls],
    p.confidence.toFixed(4),
    p.sagDeg.toFixed(2),
    p.latDeg.toFixed(2),
    p.shRollDeg.toFixed(2),
  ]);
  const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const stamp = session.startedAt.slice(0, 10);
  triggerDownload(blob, `ergovision-timeline-${stamp}-${session.id.slice(0, 6)}.csv`);
}

export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}
