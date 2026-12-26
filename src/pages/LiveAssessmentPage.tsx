import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { Camera, CameraOff, Pause, Play, RotateCcw, Square } from 'lucide-react';
import {
  CLASSES,
  CLASS_DESCRIPTIONS,
  CLASS_LABELS,
  SKELETON_EDGES,
  UPPER_JOINT_INDICES,
  assessVisibility,
  extractFeatures,
} from '../utils/features';
import { analyzeLiveErgonomics, assessPostureVerdict } from '../utils/ergonomics';
import { formatDuration } from '../utils/export';
import { loadPostureModel, predictPosture } from '../utils/model';
import { TemporalSmoother } from '../utils/smoother';
import {
  CalibrationOffset,
  DetectionStatus,
  LandmarkPoint,
  ModelSpec,
  PostureClass,
  PostureMeasurements,
  SessionRecord,
} from '../utils/types';

interface LiveAssessmentPageProps {
  onSessionSaved: (record: SessionRecord) => void;
}

interface HistoryRow {
  id: number;
  tSec: number;
  cls: PostureClass;
  confidence: number;
  sagDeg: number;
  aboveThreshold: boolean;
}

const STATUS_META: Record<
  DetectionStatus,
  { label: string; tone: 'neutral' | 'ok' | 'warn' | 'bad'; help: string }
> = {
  idle: {
    label: 'Camera off',
    tone: 'neutral',
    help: 'Click Start Session to enable local webcam pose detection.',
  },
  starting: {
    label: 'Starting camera',
    tone: 'neutral',
    help: 'Loading MediaPipe Pose and our trained posture model locally.',
  },
  no_person: {
    label: 'No person detected',
    tone: 'warn',
    help: 'Step into the camera view with your head and shoulders visible.',
  },
  partial: {
    label: 'Partially visible',
    tone: 'warn',
    help: 'Move slightly back so both shoulders remain inside the frame.',
  },
  low_visibility: {
    label: 'Low visibility',
    tone: 'warn',
    help: 'Improve front lighting and face the camera more directly.',
  },
  valid: {
    label: 'Valid pose detected',
    tone: 'ok',
    help: 'Running neural classification and temporal smoothing on live frames.',
  },
  paused: {
    label: 'Paused',
    tone: 'neutral',
    help: 'Resume to continue recording observations for this session.',
  },
  error: {
    label: 'Camera unavailable',
    tone: 'bad',
    help: 'Check browser camera permissions or device availability.',
  },
};

const EMPTY_COUNTS: Record<PostureClass, number> = {
  TUP: 0,
  TLF: 0,
  TLB: 0,
  TLL: 0,
  TLR: 0,
};

function makeEmptyProbs(): Record<PostureClass, number> {
  return { TUP: 0, TLF: 0, TLB: 0, TLL: 0, TLR: 0 };
}

export default function LiveAssessmentPage({ onSessionSaved }: LiveAssessmentPageProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const modelRef = useRef<ModelSpec | null>(null);
  const smootherRef = useRef<TemporalSmoother>(new TemporalSmoother(0.24, 6));

  // live session refs so animation loop always reads fresh counters
  const runningRef = useRef(false);
  const pausedRef = useRef(false);
  const thresholdRef = useRef(0.6);
  const lastVideoTimeRef = useRef(-1);
  const lastUiUpdateRef = useRef(0);
  const lastLogRef = useRef(0);
  const sessionStartRef = useRef(0);
  const elapsedBeforePauseRef = useRef(0);
  const lastActiveTickRef = useRef(0);
  const totalFramesRef = useRef(0);
  const validSamplesRef = useRef(0);
  const classCountsRef = useRef<Record<PostureClass, number>>({ ...EMPTY_COUNTS });
  const confSumRef = useRef(0);
  const visSumRef = useRef(0);
  const measSumsRef = useRef({
    sag: 0,
    lat: 0,
    total: 0,
    roll: 0,
    headFwd: 0,
    earSh: 0,
  });
  const recentTiltsRef = useRef<number[]>([]);
  const timelineRef = useRef<SessionRecord['timeline']>([]);
  const streakRef = useRef<{ cls: PostureClass | null; startSec: number }>({
    cls: null,
    startSec: 0,
  });
  const alertsRef = useRef<SessionRecord['sustainedAlerts']>([]);
  const histIdRef = useRef(0);
  const latestMeasRef = useRef<PostureMeasurements | null>(null);

  const [status, setStatus] = useState<DetectionStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelSpec | null>(null);
  const [threshold, setThreshold] = useState(0.6);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activeClass, setActiveClass] = useState<PostureClass | null>(null);
  const [activeConf, setActiveConf] = useState(0);
  const [smoothProbs, setSmoothProbs] = useState<Record<PostureClass, number>>(makeEmptyProbs());
  const [rawClass, setRawClass] = useState<PostureClass | null>(null);
  const [measurements, setMeasurements] = useState<PostureMeasurements | null>(null);
  const [validSamples, setValidSamples] = useState(0);
  const [consistencyPct, setConsistencyPct] = useState<number | null>(null);
  const [stabilityStd, setStabilityStd] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [calibration, setCalibration] = useState<CalibrationOffset | null>(null);
  const [sustainedNotice, setSustainedNotice] = useState<string | null>(null);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const showSkeletonRef = useRef(true);

  useEffect(() => {
    thresholdRef.current = threshold;
  }, [threshold]);

  useEffect(() => {
    showSkeletonRef.current = showSkeleton;
  }, [showSkeleton]);

  // preload model metadata quietly (no camera activated)
  useEffect(() => {
    loadPostureModel()
      .then((spec) => {
        modelRef.current = spec;
        setModelInfo(spec);
      })
      .catch((err: Error) => {
        setErrorMsg(err.message);
      });
  }, []);

  const drawOverlay = useCallback(
    (landmarks2d: LandmarkPoint[] | null, poseOk: boolean, curCls: PostureClass | null) => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas || !video) return;
      const w = video.videoWidth || 640;
      const h = video.videoHeight || 480;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);

      if (!showSkeletonRef.current || !landmarks2d) return;

      // subtle center plumb line
      ctx.save();
      ctx.strokeStyle = 'rgba(246, 244, 239, 0.25)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();
      ctx.restore();

      const accentColor =
        !poseOk ? '#D97706' : curCls === 'TUP' ? '#22C55E' : '#E84B1B';

      // draw mirrored coordinates to match mirrored video CSS
      const px = (lm: LandmarkPoint) => (1 - lm.x) * w;
      const py = (lm: LandmarkPoint) => lm.y * h;

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = accentColor;
      for (const [a, b] of SKELETON_EDGES) {
        const la = landmarks2d[a];
        const lb = landmarks2d[b];
        if (!la || !lb) continue;
        if ((la.visibility ?? 0) < 0.25 || (lb.visibility ?? 0) < 0.25) continue;
        ctx.beginPath();
        ctx.moveTo(px(la), py(la));
        ctx.lineTo(px(lb), py(lb));
        ctx.stroke();
      }

      // highlight shoulder midpoint to hip midpoint spine axis
      const ls = landmarks2d[11];
      const rs = landmarks2d[12];
      const lh = landmarks2d[23];
      const rh = landmarks2d[24];
      if (ls && rs && lh && rh) {
        const smx = (px(ls) + px(rs)) / 2;
        const smy = (py(ls) + py(rs)) / 2;
        const hmx = (px(lh) + px(rh)) / 2;
        const hmy = (py(lh) + py(rh)) / 2;
        ctx.save();
        ctx.strokeStyle = '#F6F4EF';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(hmx, hmy);
        ctx.lineTo(smx, smy);
        ctx.stroke();
        ctx.restore();
      }

      // emphasize the 7 model input landmarks
      for (const idx of UPPER_JOINT_INDICES) {
        const lm = landmarks2d[idx];
        if (!lm) continue;
        const x = px(lm);
        const y = py(lm);
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = (lm.visibility ?? 0) >= 0.45 ? accentColor : '#A65F00';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#F6F4EF';
        ctx.stroke();
      }
    },
    []
  );

  const stopTracksOnly = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  }, []);

  useEffect(() => {
    return () => {
      runningRef.current = false;
      stopTracksOnly();
      if (landmarkerRef.current) {
        try {
          landmarkerRef.current.close();
        } catch {
          // ignore close errors during unmount
        }
        landmarkerRef.current = null;
      }
    };
  }, [stopTracksOnly]);

  const flushStreak = useCallback((nowSec: number) => {
    const st = streakRef.current;
    if (st.cls && st.cls !== 'TUP') {
      const dur = nowSec - st.startSec;
      if (dur >= 12) {
        alertsRef.current.push({
          cls: st.cls,
          durationSec: Math.round(dur),
          startSec: Math.round(st.startSec),
        });
      }
    }
    streakRef.current = { cls: null, startSec: nowSec };
  }, []);

  const runLoop = useCallback(() => {
    if (!runningRef.current) return;
    rafRef.current = requestAnimationFrame(runLoop);

    const video = videoRef.current;
    const landmarker = landmarkerRef.current;
    const model = modelRef.current;
    if (!video || !landmarker || !model || pausedRef.current) return;
    if (video.readyState < 2 || video.currentTime === lastVideoTimeRef.current) return;

    const nowMs = performance.now();
    lastVideoTimeRef.current = video.currentTime;
    const sessionSec = elapsedBeforePauseRef.current + (nowMs - lastActiveTickRef.current) / 1000;

    let result;
    try {
      result = landmarker.detectForVideo(video, nowMs);
    } catch {
      return;
    }

    totalFramesRef.current += 1;

    const lm2d = result.landmarks?.[0] as LandmarkPoint[] | undefined;
    const lmWorld = result.worldLandmarks?.[0] as LandmarkPoint[] | undefined;

    if (!lm2d || !lmWorld || lm2d.length < 25 || lmWorld.length < 25) {
      drawOverlay(null, false, null);
      if (nowMs - lastUiUpdateRef.current > 180) {
        lastUiUpdateRef.current = nowMs;
        setStatus('no_person');
        setElapsedSec(sessionSec);
        setSustainedNotice(null);
      }
      return;
    }

    const vis = assessVisibility(lm2d);
    if (vis.status !== 'valid') {
      drawOverlay(lm2d, false, null);
      if (nowMs - lastUiUpdateRef.current > 180) {
        lastUiUpdateRef.current = nowMs;
        setStatus(vis.status);
        setElapsedSec(sessionSec);
        setSustainedNotice(null);
      }
      return;
    }

    const { features, measurements: meas } = extractFeatures(lmWorld, vis.avgVisibility);
    latestMeasRef.current = meas;

    const pred = predictPosture(model, features);
    const smoothed = smootherRef.current.update(pred.probs);
    const above = smoothed.confidence >= thresholdRef.current;

    drawOverlay(lm2d, true, above ? smoothed.smoothClass : null);

    // track sustained posture patterns (avoid reacting to brief shifts)
    if (above) {
      if (streakRef.current.cls !== smoothed.smoothClass) {
        flushStreak(sessionSec);
        streakRef.current = { cls: smoothed.smoothClass, startSec: sessionSec };
      }
    }

    // record structured observations ~every 500ms (never stores images!)
    if (nowMs - lastLogRef.current >= 500) {
      lastLogRef.current = nowMs;
      if (above) {
        validSamplesRef.current += 1;
        classCountsRef.current[smoothed.smoothClass] += 1;
        confSumRef.current += smoothed.confidence;
        visSumRef.current += vis.avgVisibility;
        measSumsRef.current.sag += meas.trunkSagittalDeg;
        measSumsRef.current.lat += meas.trunkLateralDeg;
        measSumsRef.current.total += meas.trunkTotalTiltDeg;
        measSumsRef.current.roll += meas.shoulderRollDeg;
        measSumsRef.current.headFwd += meas.headForwardRatio;
        measSumsRef.current.earSh += meas.earShoulderRatio;

        recentTiltsRef.current.push(meas.trunkTotalTiltDeg);
        if (recentTiltsRef.current.length > 30) recentTiltsRef.current.shift();

        timelineRef.current.push({
          tSec: Number(sessionSec.toFixed(1)),
          cls: smoothed.smoothClass,
          confidence: Number(smoothed.confidence.toFixed(4)),
          sagDeg: Number(meas.trunkSagittalDeg.toFixed(2)),
          latDeg: Number(meas.trunkLateralDeg.toFixed(2)),
          shRollDeg: Number(meas.shoulderRollDeg.toFixed(2)),
        });
        if (timelineRef.current.length > 2400) {
          timelineRef.current.shift();
        }
      }

      histIdRef.current += 1;
      const row: HistoryRow = {
        id: histIdRef.current,
        tSec: sessionSec,
        cls: smoothed.smoothClass,
        confidence: smoothed.confidence,
        sagDeg: meas.trunkSagittalDeg,
        aboveThreshold: above,
      };
      setHistory((prev) => [row, ...prev].slice(0, 14));
    }

    if (nowMs - lastUiUpdateRef.current >= 140) {
      lastUiUpdateRef.current = nowMs;
      setStatus('valid');
      setElapsedSec(sessionSec);
      setRawClass(pred.topClass);
      setActiveClass(smoothed.smoothClass);
      setActiveConf(smoothed.confidence);
      setSmoothProbs(smoothed.smoothProbs);
      setMeasurements(meas);

      const n = validSamplesRef.current;
      setValidSamples(n);
      if (n > 0) {
        setConsistencyPct((classCountsRef.current.TUP / n) * 100);
      }
      const tilts = recentTiltsRef.current;
      if (tilts.length >= 4) {
        const mean = tilts.reduce((a, b) => a + b, 0) / tilts.length;
        const variance = tilts.reduce((a, b) => a + (b - mean) ** 2, 0) / tilts.length;
        setStabilityStd(Math.sqrt(variance));
      }

      const st = streakRef.current;
      if (st.cls && st.cls !== 'TUP' && sessionSec - st.startSec >= 12) {
        setSustainedNotice(
          `${CLASS_LABELS[st.cls]} sustained for ${Math.round(sessionSec - st.startSec)}s — consider shifting position if uncomfortable.`
        );
      } else {
        setSustainedNotice(null);
      }
    }
  }, [drawOverlay, flushStreak]);

  const startSession = async () => {
    setErrorMsg(null);
    setStatus('starting');

    // reset session state
    smootherRef.current.reset();
    totalFramesRef.current = 0;
    validSamplesRef.current = 0;
    classCountsRef.current = { ...EMPTY_COUNTS };
    confSumRef.current = 0;
    visSumRef.current = 0;
    measSumsRef.current = { sag: 0, lat: 0, total: 0, roll: 0, headFwd: 0, earSh: 0 };
    recentTiltsRef.current = [];
    timelineRef.current = [];
    alertsRef.current = [];
    streakRef.current = { cls: null, startSec: 0 };
    elapsedBeforePauseRef.current = 0;
    lastVideoTimeRef.current = -1;
    setElapsedSec(0);
    setValidSamples(0);
    setConsistencyPct(null);
    setStabilityStd(null);
    setHistory([]);
    setSustainedNotice(null);
    setActiveClass(null);
    setSmoothProbs(makeEmptyProbs());

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Your browser does not support webcam access.');
      }

      if (!modelRef.current) {
        modelRef.current = await loadPostureModel();
        setModelInfo(modelRef.current);
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await new Promise<void>((resolve) => {
          if (video.readyState >= 1) {
            resolve();
            return;
          }
          const onMeta = () => {
            video.removeEventListener('loadedmetadata', onMeta);
            resolve();
          };
          video.addEventListener('loadedmetadata', onMeta);
        });
        await video.play();
      }

      if (!landmarkerRef.current) {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm'
        );
        const modelAssetPath =
          'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
        try {
          landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numPoses: 1,
            minPoseDetectionConfidence: 0.5,
            minPosePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });
        } catch {
          // fallback to CPU delegate when WebGL2 GPU isn't available
          landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath, delegate: 'CPU' },
            runningMode: 'VIDEO',
            numPoses: 1,
            minPoseDetectionConfidence: 0.5,
            minPosePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });
        }
      }

      sessionStartRef.current = Date.now();
      lastActiveTickRef.current = performance.now();
      runningRef.current = true;
      pausedRef.current = false;
      setStatus('no_person');
      rafRef.current = requestAnimationFrame(runLoop);
    } catch (err) {
      stopTracksOnly();
      runningRef.current = false;
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access in your browser settings and try again.'
          : err instanceof DOMException && err.name === 'NotFoundError'
          ? 'No camera device was detected on this system.'
          : err instanceof Error
          ? err.message
          : 'Could not start the camera session.';
      setErrorMsg(msg);
      setStatus('error');
    }
  };

  const pauseSession = () => {
    if (!runningRef.current || pausedRef.current) return;
    const now = performance.now();
    elapsedBeforePauseRef.current += (now - lastActiveTickRef.current) / 1000;
    pausedRef.current = true;
    setElapsedSec(elapsedBeforePauseRef.current);
    setStatus('paused');
    setSustainedNotice(null);
  };

  const resumeSession = () => {
    if (!runningRef.current || !pausedRef.current) return;
    lastActiveTickRef.current = performance.now();
    pausedRef.current = false;
    setStatus('no_person');
  };

  const stopAndSave = () => {
    const finalSec = pausedRef.current
      ? elapsedBeforePauseRef.current
      : elapsedBeforePauseRef.current + (performance.now() - lastActiveTickRef.current) / 1000;

    runningRef.current = false;
    pausedRef.current = false;
    stopTracksOnly();
    flushStreak(finalSec);

    const n = validSamplesRef.current;
    if (n === 0) {
      setStatus('idle');
      setSustainedNotice(null);
      setErrorMsg(
        'Session ended before any valid posture observations above the confidence threshold were recorded.'
      );
      return;
    }

    const counts = { ...classCountsRef.current };
    let dominant: PostureClass = 'TUP';
    let maxCount = -1;
    for (const c of CLASSES) {
      if (counts[c] > maxCount) {
        maxCount = counts[c];
        dominant = c;
      }
    }

    const tilts = recentTiltsRef.current;
    let std = 0;
    if (tilts.length >= 2) {
      const m = tilts.reduce((a, b) => a + b, 0) / tilts.length;
      std = Math.sqrt(tilts.reduce((a, b) => a + (b - m) ** 2, 0) / tilts.length);
    }

    const record: SessionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      startedAt: new Date(sessionStartRef.current || Date.now() - finalSec * 1000).toISOString(),
      endedAt: new Date().toISOString(),
      durationSec: Math.max(1, Math.round(finalSec)),
      validSamples: n,
      totalFramesChecked: totalFramesRef.current,
      threshold,
      classCounts: counts,
      dominantClass: dominant,
      consistencyPct: Number(((counts.TUP / n) * 100).toFixed(1)),
      avgConfidence: Number((confSumRef.current / n).toFixed(4)),
      avgVisibility: Number((visSumRef.current / n).toFixed(4)),
      meanMeasurements: {
        trunkSagittalDeg: Number((measSumsRef.current.sag / n).toFixed(2)),
        trunkLateralDeg: Number((measSumsRef.current.lat / n).toFixed(2)),
        trunkTotalTiltDeg: Number((measSumsRef.current.total / n).toFixed(2)),
        shoulderRollDeg: Number((measSumsRef.current.roll / n).toFixed(2)),
        headForwardRatio: Number((measSumsRef.current.headFwd / n).toFixed(3)),
        earShoulderRatio: Number((measSumsRef.current.earSh / n).toFixed(3)),
      },
      stabilityDegStd: Number(std.toFixed(2)),
      sustainedAlerts: [...alertsRef.current],
      timeline: [...timelineRef.current],
      calibrated: calibration !== null,
    };

    setStatus('idle');
    setSustainedNotice(null);
    onSessionSaved(record);
  };

  const captureCalibration = () => {
    const m = latestMeasRef.current;
    if (!m) return;
    setCalibration({
      trunkSagittalDeg: m.trunkSagittalDeg,
      trunkLateralDeg: m.trunkLateralDeg,
      shoulderRollDeg: m.shoulderRollDeg,
      headForwardRatio: m.headForwardRatio,
    });
  };

  const indicators = useMemo(() => {
    if (!measurements) return [];
    return analyzeLiveErgonomics(measurements, consistencyPct, stabilityStd, calibration);
  }, [measurements, consistencyPct, stabilityStd, calibration]);

  const verdict = useMemo(() => {
    if (status !== 'valid' || !activeClass || !measurements || activeConf < threshold) return null;
    return assessPostureVerdict(activeClass, measurements, calibration);
  }, [status, activeClass, measurements, activeConf, threshold, calibration]);

  const isLive = status !== 'idle' && status !== 'error' && status !== 'starting';
  const meta = STATUS_META[status];
  const toneClass =
    meta.tone === 'ok'
      ? 'text-ok'
      : meta.tone === 'warn'
      ? 'text-warn'
      : meta.tone === 'bad'
      ? 'text-bad'
      : 'text-ink-muted';

  const belowThreshold = status === 'valid' && activeClass && activeConf < threshold;

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10 md:py-12">
      {/* Page header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-rule">
        <div>
          <p className="text-xs font-mono text-accent mb-2">Live assessment</p>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
            Real-time posture workspace
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-xs font-mono tabular-nums text-ink-muted">
          <div>
            Elapsed <span className="text-ink font-semibold ml-1.5">{formatDuration(elapsedSec)}</span>
          </div>
          <div>
            Observations <span className="text-ink font-semibold ml-1.5">{validSamples}</span>
          </div>
          <div className={`font-medium ${toneClass}`}>{meta.label}</div>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-6 border border-bad/40 bg-paper-card p-4 text-sm text-bad flex items-start justify-between gap-4">
          <span>{errorMsg}</span>
          <button
            onClick={() => setErrorMsg(null)}
            className="text-xs underline underline-offset-4 shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main split console */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Webcam viewport + controls */}
        <div className="lg:col-span-7 space-y-5">
          <div className="relative aspect-[4/3] w-full bg-[#161614] border border-rule overflow-hidden">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1]"
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />

            {!isLive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#161614]/92 text-paper">
                {status === 'starting' ? (
                  <>
                    <div className="w-8 h-8 border-2 border-paper/30 border-t-accent rounded-full animate-spin mb-4" />
                    <p className="font-display text-lg font-semibold">Starting camera and pose model</p>
                    <p className="text-xs text-paper/70 mt-2 max-w-sm">
                      Please approve the browser camera prompt when asked.
                    </p>
                  </>
                ) : (
                  <>
                    <Camera size={28} className="text-paper/60 mb-4" strokeWidth={1.5} />
                    <p className="font-display text-xl font-semibold">Camera stays off until you start</p>
                    <p className="text-sm text-paper/70 mt-2 max-w-md leading-relaxed">
                      All pose detection runs locally inside this browser tab. Frame data is never
                      uploaded or saved.
                    </p>
                    <button
                      onClick={startSession}
                      className="mt-6 inline-flex items-center gap-2 px-6 py-3 bg-accent text-paper text-sm font-medium hover:bg-accent-dark transition-colors cursor-pointer"
                    >
                      <Camera size={16} />
                      Start Session
                    </button>
                  </>
                )}
              </div>
            )}

            {isLive && (
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 text-xs font-mono pointer-events-none">
                <span className="bg-ink/80 text-paper px-2.5 py-1">
                  {meta.label}
                </span>
                {status === 'valid' && measurements && (
                  <span className="bg-ink/80 text-paper px-2.5 py-1 tabular-nums">
                    Vis {Math.round(measurements.avgVisibility * 100)}%
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Primary session controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              {!isLive && status !== 'starting' && (
                <button
                  onClick={startSession}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-ink text-paper hover:bg-accent transition-colors cursor-pointer"
                >
                  <Play size={15} />
                  Start Session
                </button>
              )}
              {isLive && status !== 'paused' && (
                <button
                  onClick={pauseSession}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-ink text-ink hover:bg-ink hover:text-paper transition-colors cursor-pointer"
                >
                  <Pause size={15} />
                  Pause
                </button>
              )}
              {status === 'paused' && (
                <button
                  onClick={resumeSession}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-ink text-paper hover:bg-accent transition-colors cursor-pointer"
                >
                  <Play size={15} />
                  Resume
                </button>
              )}
              {isLive && (
                <button
                  onClick={stopAndSave}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-accent text-paper hover:bg-accent-dark transition-colors cursor-pointer"
                >
                  <Square size={14} />
                  Stop &amp; Save Report
                </button>
              )}
            </div>

            <div className="flex items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer text-ink-muted hover:text-ink">
                <input
                  type="checkbox"
                  checked={showSkeleton}
                  onChange={(e) => setShowSkeleton(e.target.checked)}
                  className="accent-accent"
                />
                Skeleton overlay
              </label>
              {status === 'valid' && (
                <button
                  onClick={captureCalibration}
                  className="inline-flex items-center gap-1.5 text-ink underline underline-offset-4 hover:text-accent cursor-pointer"
                >
                  Set neutral ref
                </button>
              )}
              {calibration && (
                <button
                  onClick={() => setCalibration(null)}
                  className="inline-flex items-center gap-1 text-ink-muted hover:text-ink cursor-pointer"
                  title="Clear neutral calibration"
                >
                  <RotateCcw size={13} />
                  Reset ref
                </button>
              )}
            </div>
          </div>

          <p className="text-xs text-ink-muted leading-relaxed">
            {meta.help}{' '}
            {calibration &&
              'Neutral reference active: ergonomic angle deltas are shown relative to your captured pose while neural model inputs stay unshifted.'}
          </p>

          {sustainedNotice && (
            <div className="border border-warn/50 bg-paper-card p-3.5 text-sm text-warn">
              {sustainedNotice}
            </div>
          )}

          {/* Threshold & model strip */}
          <div className="border-t border-rule pt-5 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-ink">Classification threshold</span>
                <span className="font-mono tabular-nums text-ink">{Math.round(threshold * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={0.9}
                step={0.05}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full accent-accent cursor-pointer"
              />
              <p className="text-xs text-ink-muted mt-1">
                Observations below this smoothed probability are ignored in session totals.
              </p>
            </div>
            <div className="text-xs space-y-1">
              <div className="font-medium text-ink">Active model</div>
              <div className="font-mono text-ink-muted">
                {modelInfo ? `${modelInfo.modelName} (${modelInfo.meta.totalParams.toLocaleString()} params)` : 'Loading model spec...'}
              </div>
              <div className="text-ink-muted">
                Smoothed EMA (α=0.24) · 6-frame hysteresis · 34 features
              </div>
            </div>
          </div>
        </div>

        {/* Right: Structured 3-layer separation */}
        <div className="lg:col-span-5 space-y-8">
          {/* Layer 1: Model Prediction */}
          <section className="border-t-2 border-ink pt-4 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-ink-muted">
              <span>01. Model prediction</span>
              <span>Smoothed softmax probability</span>
            </div>

            {status === 'valid' && activeClass ? (
              <div>
                <div className="flex items-baseline justify-between gap-4">
                  <div className="font-display text-3xl font-bold tracking-tight text-ink">
                    {belowThreshold ? 'Uncertain' : CLASS_LABELS[activeClass]}
                  </div>
                  <div className="font-mono text-xl font-semibold tabular-nums text-ink">
                    {(activeConf * 100).toFixed(1)}%
                  </div>
                </div>
                <p className="text-xs text-ink-muted mt-1">
                  {belowThreshold
                    ? `Below ${Math.round(threshold * 100)}% threshold (top candidate: ${CLASS_LABELS[activeClass]}).`
                    : `${activeClass} — ${CLASS_DESCRIPTIONS[activeClass]}`}
                  {rawClass && rawClass !== activeClass && ` (raw frame: ${rawClass})`}
                </p>

                {verdict && (
                  <div
                    className={`mt-5 border p-4 space-y-2.5 ${
                      verdict.quality === 'good'
                        ? 'border-ok/50 bg-ok/5'
                        : 'border-accent/50 bg-accent/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          verdict.quality === 'good' ? 'text-ok' : 'text-accent'
                        }`}
                      >
                        {verdict.headline}
                      </span>
                      <span className="text-[11px] font-mono text-ink-muted">
                        AI + geometry
                      </span>
                    </div>
                    <p className="text-xs text-ink leading-relaxed">{verdict.summary}</p>
                    <ul className="space-y-1 text-xs text-ink-muted list-disc pl-4">
                      {verdict.fixes.map((fix) => (
                        <li key={fix}>{fix}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-5 space-y-2.5">
                  {CLASSES.map((cls) => {
                    const p = smoothProbs[cls] ?? 0;
                    const isTop = cls === activeClass && !belowThreshold;
                    return (
                      <div key={cls} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className={isTop ? 'font-semibold text-ink' : 'text-ink-muted'}>
                            {CLASS_LABELS[cls]} <span className="font-mono text-[11px]">({cls})</span>
                          </span>
                          <span className="font-mono tabular-nums text-ink">
                            {(p * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-1.5 bg-paper-soft overflow-hidden">
                          <div
                            className={`h-full transition-all duration-150 ${
                              isTop
                                ? cls === 'TUP'
                                  ? 'bg-ok'
                                  : 'bg-accent'
                                : 'bg-ink/30'
                            }`}
                            style={{ width: `${Math.min(100, p * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="py-6 text-sm text-ink-muted">
                {status === 'idle' || status === 'error'
                  ? 'Start a camera session to see live class probabilities.'
                  : status === 'paused'
                  ? 'Predictions paused.'
                  : 'Waiting for a reliable upper-body pose before predicting.'}
              </div>
            )}
          </section>

          {/* Layer 2: Live Ergonomic Indicators */}
          <section className="border-t border-rule pt-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-ink-muted">
              <span>02. Detected measurements &amp; context</span>
              <span>Non-clinical</span>
            </div>

            {indicators.length > 0 ? (
              <div className="divide-y divide-rule">
                {indicators.map((ind) => (
                  <div key={ind.id} className="py-2.5 flex items-start justify-between gap-4">
                    <div>
                      <div className="text-sm font-medium text-ink">{ind.label}</div>
                      <div className="text-xs text-ink-muted mt-0.5">{ind.detail}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-semibold tabular-nums text-ink">
                        {ind.valueText}
                      </div>
                      <div
                        className={`text-[11px] font-medium ${
                          ind.tone === 'ok'
                            ? 'text-ok'
                            : ind.tone === 'warn'
                            ? 'text-warn'
                            : 'text-ink-muted'
                        }`}
                      >
                        {ind.statusLabel}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-4 text-sm text-ink-muted flex items-center gap-2.5">
                <CameraOff size={15} className="shrink-0" />
                <span>Measurements appear when all core upper-body landmarks are visible.</span>
              </div>
            )}
          </section>

          {/* Layer 3: Recent history */}
          <section className="border-t border-rule pt-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-ink-muted">
              <span>03. Recent observations</span>
              <span>Every 0.5s</span>
            </div>

            {history.length > 0 ? (
              <div className="max-h-56 overflow-y-auto divide-y divide-rule/70">
                {history.map((row) => (
                  <div
                    key={row.id}
                    className="py-1.5 flex items-center justify-between text-xs font-mono tabular-nums"
                  >
                    <span className="text-ink-muted">{formatDuration(row.tSec)}</span>
                    <span className={row.aboveThreshold ? 'text-ink font-medium' : 'text-ink-muted'}>
                      {row.aboveThreshold ? CLASS_LABELS[row.cls] : `Ignored (${row.cls})`}
                    </span>
                    <span className="text-ink-muted">
                      {row.sagDeg >= 0 ? '+' : ''}
                      {row.sagDeg.toFixed(0)}°
                    </span>
                    <span className="text-ink">{Math.round(row.confidence * 100)}%</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-muted py-2">
                No observations logged yet in this session.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
