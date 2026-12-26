import { CLASS_LABELS } from './features';
import {
  CalibrationOffset,
  ErgonomicIndicator,
  PostureClass,
  PostureMeasurements,
  SessionRecord,
} from './types';

function applyOffset(m: PostureMeasurements, cal?: CalibrationOffset | null) {
  if (!cal) {
    return {
      sag: m.trunkSagittalDeg,
      lat: m.trunkLateralDeg,
      roll: m.shoulderRollDeg,
      headFwd: m.headForwardRatio,
    };
  }
  return {
    sag: m.trunkSagittalDeg - cal.trunkSagittalDeg,
    lat: m.trunkLateralDeg - cal.trunkLateralDeg,
    roll: m.shoulderRollDeg - cal.shoulderRollDeg,
    headFwd: m.headForwardRatio - cal.headForwardRatio,
  };
}

export interface PostureVerdict {
  quality: 'good' | 'bad';
  headline: string;
  summary: string;
  fixes: string[];
}

/**
 * Combines the AI classifier's smoothed class with live geometric angles
 * to produce an understandable Good / Needs adjustment verdict and concrete fixes.
 */
export function assessPostureVerdict(
  cls: PostureClass,
  m: PostureMeasurements,
  cal?: CalibrationOffset | null
): PostureVerdict {
  const v = applyOffset(m, cal);
  const absRoll = Math.abs(v.roll);
  const headDelta = cal ? v.headFwd : v.headFwd + 0.63;
  const headForward = headDelta < -0.14;
  const tiltedShoulders = absRoll > 12;

  if (cls === 'TUP' && !headForward && !tiltedShoulders) {
    return {
      quality: 'good',
      headline: 'Good posture',
      summary:
        'Your upper body is close to upright with balanced shoulder alignment and no strong forward head shift detected.',
      fixes: [
        'Keep your shoulders relaxed rather than lifted toward your ears.',
        'Rest your feet flat on the floor with knees near a 90° angle.',
        'Shift position or stand briefly every 20–30 minutes—even good posture gets tiring if held rigidly.',
      ],
    };
  }

  const fixes: string[] = [];
  let headline = 'Needs adjustment';
  let summary = '';

  if (cls === 'TLF') {
    headline = 'Bad posture pattern — Forward lean';
    summary = `Your torso is leaning forward (~${Math.abs(v.sag).toFixed(0)}°), which often increases upper-back and neck effort during long desk sessions.`;
    fixes.push('Sit back so your lower back makes comfortable contact with the chair backrest.');
    fixes.push('Raise or move your screen closer so the top third sits near eye level.');
    fixes.push('Bring your keyboard closer so your elbows stay near your sides instead of reaching forward.');
  } else if (cls === 'TLB') {
    headline = 'Bad posture pattern — Backward lean';
    summary = `Your upper body is reclined (~${Math.abs(v.sag).toFixed(0)}°), which can cause the neck to crane forward when looking at a desk monitor.`;
    fixes.push('Bring the backrest slightly more upright or tighten the recline tension.');
    fixes.push('Slide your chair a few inches closer to the desk so you can type comfortably.');
    fixes.push('If relaxing intentionally, take a short stretch break rather than typing while slumped.');
  } else if (cls === 'TLL' || cls === 'TLR') {
    const dir = cls === 'TLL' ? 'left' : 'right';
    headline = `Bad posture pattern — Leaning ${dir}`;
    summary = `Your torso is tilted toward your ${dir} (~${Math.abs(v.lat).toFixed(0)}°), creating uneven load across the shoulders and torso.`;
    fixes.push('Center your monitor and chair directly in front of each other.');
    fixes.push('Unstack elbows off a single armrest—set both armrests to matching height.');
    fixes.push('Keep frequently used items (notebook, mouse, phone) within easy reach on both sides.');
  } else if (headForward) {
    headline = 'Adjust head position — Forward shift';
    summary =
      'Your torso is upright, but your head appears shifted forward relative to your shoulders.';
    fixes.push('Gently draw your chin slightly back so your ears line up closer above your shoulders.');
    fixes.push('Increase text zoom on your screen instead of leaning your head in to read.');
  } else if (tiltedShoulders) {
    headline = 'Adjust shoulder balance — Visible tilt';
    summary = `One shoulder appears lower than the other (${v.roll.toFixed(1)}°). First verify your webcam itself is level.`;
    fixes.push('Relax both shoulders evenly away from your ears.');
    fixes.push('Check whether you are leaning on one elbow or reaching too far for your mouse.');
  }

  return { quality: 'bad', headline, summary, fixes };
}

export function analyzeLiveErgonomics(
  m: PostureMeasurements,
  consistencyPct: number | null,
  stabilityStdDeg: number | null,
  cal?: CalibrationOffset | null
): ErgonomicIndicator[] {
  const v = applyOffset(m, cal);
  const absSag = Math.abs(v.sag);
  const absLat = Math.abs(v.lat);
  const absRoll = Math.abs(v.roll);

  const trunkTone: 'ok' | 'warn' = absSag > 16 || absLat > 14 ? 'warn' : 'ok';
  const trunkLabel =
    absSag > 16
      ? v.sag > 0
        ? 'Forward incline'
        : 'Reclined'
      : absLat > 14
      ? v.lat > 0
        ? 'Tilted left'
        : 'Tilted right'
      : 'Near vertical';

  const rollTone: 'ok' | 'warn' = absRoll > 12 ? 'warn' : 'ok';
  const rollLabel = absRoll > 12 ? 'Visible tilt' : 'Balanced';

  const headDelta = cal ? v.headFwd : v.headFwd + 0.63;
  const headTone: 'ok' | 'warn' = headDelta < -0.14 ? 'warn' : 'ok';
  const headLabel = headDelta < -0.14 ? 'Forward shift' : 'Typical range';

  const visPct = Math.round(m.avgVisibility * 100);
  const visTone: 'ok' | 'warn' = visPct >= 75 ? 'ok' : 'warn';

  return [
    {
      id: 'trunk',
      label: 'Trunk alignment',
      valueText: `${v.sag >= 0 ? '+' : ''}${v.sag.toFixed(1)}° / ${v.lat >= 0 ? '+' : ''}${v.lat.toFixed(1)}°`,
      detail: 'Sagittal / lateral estimate from hip-to-shoulder vector.',
      tone: trunkTone,
      statusLabel: trunkLabel,
    },
    {
      id: 'shoulder',
      label: 'Shoulder alignment',
      valueText: `${v.roll >= 0 ? '+' : ''}${v.roll.toFixed(1)}°`,
      detail: cal
        ? 'Relative to your calibrated neutral pose.'
        : 'Raw camera angle. Level webcam for accurate tilt.',
      tone: rollTone,
      statusLabel: rollLabel,
    },
    {
      id: 'head',
      label: 'Head position',
      valueText: `${v.headFwd.toFixed(2)} TL`,
      detail: 'Nose-to-shoulder Z offset in torso-length (TL) units.',
      tone: headTone,
      statusLabel: headLabel,
    },
    {
      id: 'stability',
      label: 'Torso stability',
      valueText: stabilityStdDeg !== null ? `±${stabilityStdDeg.toFixed(1)}°` : '—',
      detail: 'Rolling variation of trunk tilt over recent valid frames.',
      tone: stabilityStdDeg !== null ? (stabilityStdDeg < 9 ? 'ok' : 'warn') : 'muted',
      statusLabel:
        stabilityStdDeg === null
          ? 'Collecting'
          : stabilityStdDeg < 9
          ? 'Steady'
          : 'Shifting',
    },
    {
      id: 'consistency',
      label: 'Posture consistency',
      valueText: consistencyPct !== null ? `${Math.round(consistencyPct)}%` : '—',
      detail: 'Share of valid session observations classified Upright.',
      tone: consistencyPct !== null ? (consistencyPct >= 65 ? 'ok' : 'warn') : 'muted',
      statusLabel:
        consistencyPct === null
          ? 'Collecting'
          : consistencyPct >= 65
          ? 'Mostly upright'
          : 'Mixed posture',
    },
    {
      id: 'visibility',
      label: 'Detection quality',
      valueText: `${visPct}%`,
      detail: 'Mean MediaPipe visibility across the 7 input landmarks.',
      tone: visTone,
      statusLabel: visPct >= 75 ? 'Reliable' : 'Fair',
    },
  ];
}

export function buildRecommendations(session: SessionRecord): Array<{
  title: string;
  body: string;
  context: string;
}> {
  const recs: Array<{ title: string; body: string; context: string }> = [];
  const total = Math.max(1, session.validSamples);
  const pct = (c: PostureClass) => (session.classCounts[c] / total) * 100;

  if (pct('TLF') >= 25) {
    recs.push({
      title: 'Fix forward lean: raise screen and use backrest support',
      body: 'Forward lean appeared frequently during this session. Pull your screen closer or raise the top third near eye level, bring your keyboard closer, and let your lower back rest against the chair.',
      context: `${Math.round(pct('TLF'))}% of valid observations were classified as ${CLASS_LABELS.TLF}.`,
    });
  }

  if (pct('TLB') >= 25) {
    recs.push({
      title: 'Fix backward lean: adjust backrest angle and seat depth',
      body: 'Extended backward lean often happens when a chair reclines too loosely. Tighten the recline, sit slightly closer to your desk, and avoid typing while heavily slumped.',
      context: `${Math.round(pct('TLB'))}% of valid observations were classified as ${CLASS_LABELS.TLB}.`,
    });
  }

  if (pct('TLL') + pct('TLR') >= 20) {
    recs.push({
      title: 'Fix side leaning: center your display and balance armrests',
      body: 'Lateral leaning was observed regularly. Place your monitor directly ahead of your chair, level both armrests, and avoid resting all your weight on one elbow.',
      context: `${Math.round(pct('TLL') + pct('TLR'))}% combined ${CLASS_LABELS.TLL} / ${CLASS_LABELS.TLR}.`,
    });
  }

  if (Math.abs(session.meanMeasurements.shoulderRollDeg) >= 12) {
    recs.push({
      title: 'Check shoulder symmetry and webcam level',
      body: 'A persistent shoulder tilt angle was measured. First confirm your camera is level; if it is, notice whether you habitually lift one shoulder or reach far for a mouse.',
      context: `Mean shoulder angle: ${session.meanMeasurements.shoulderRollDeg.toFixed(1)}°.`,
    });
  }

  if (session.durationSec >= 1200) {
    recs.push({
      title: 'Take a short movement break',
      body: 'Staying in any single posture—even an upright one—gets tiring over time. Standing up, walking briefly, or rolling your shoulders for 1–2 minutes helps refresh focus.',
      context: `Session length: ${Math.round(session.durationSec / 60)} minutes.`,
    });
  }

  if (recs.length === 0) {
    recs.push({
      title: 'Keep up steady posture and natural variation',
      body: 'Your observations stayed largely upright and steady during this session. Continue shifting gently when you feel stiff rather than holding a rigid position.',
      context: `${Math.round(pct('TUP'))}% of valid observations were classified as Upright.`,
    });
  }

  if (session.avgVisibility < 0.7) {
    recs.push({
      title: 'Improve lighting or framing for clearer tracking',
      body: 'Landmark visibility averaged below 70%. Facing a soft light source and placing your camera slightly farther back yields steadier readings.',
      context: `Mean landmark visibility: ${Math.round(session.avgVisibility * 100)}%.`,
    });
  }

  return recs;
}
