# Technical Report (`TECHNICAL_REPORT.md`)

## 1. System Overview

ErgoVision is a client-side React 19 + TypeScript application paired with a Python TensorFlow/Keras training pipeline. It uses **zero backend APIs, zero LLM/cloud AI keys, zero cookies, and zero tracking analytics**.

## 2. Frontend Architecture

| Path | Responsibility |
|---|---|
| `src/App.tsx` | URL path routing across views (with 404 fallback) and localStorage session state |
| `src/components/Navbar.tsx` | Swiss single-row top bar (`Overview`, `Live`, `Dashboard`, `AI Lab`, `SDGs`, `About`, `Start Session`) |
| `src/components/Footer.tsx` | Team credits, Army Public School Bhopal info, SDGs, and Privacy Policy links |
| `src/components/PostureSvgDiagram.tsx` | Vector diagram of the 7 upper-body landmarks and tilt geometry |
| `src/components/ScriptBot.tsx` | Interactive Guide panel covering AI, posture fixes, team, privacy, SDGs, and FAQs |
| `src/pages/LandingPage.tsx` | Editorial hero, real metrics strip, 4-stage pipeline, research summary |
| `src/pages/LiveAssessmentPage.tsx` | Lazy webcam activation, GPU→CPU MediaPipe fallback, skeleton overlay, live Good/Bad verdict + fixes |
| `src/pages/DashboardPage.tsx` | Multi-session analytics from real `localStorage` records |
| `src/pages/ReportPage.tsx` | Printable A4 report with JSON, CSV, and `window.print()` PDF export |
| `src/pages/AiLabPage.tsx` | Interactive inspection of real `training_metrics.json` & `dataset_stats.json` |
| `src/pages/SdgsPage.tsx` | UN SDG 3, SDG 8, and supporting goals (9, 12) |
| `src/pages/PrivacyPage.tsx` | Explicit Privacy Policy matrix (camera, forms, analytics, cookies, localStorage, CDNs) |
| `src/pages/AboutPage.tsx` | Team (`Prasidhi Pandey`, `Bharti Kumari`, `Vishwajith S`), Guide (`Mr Deepak Hardikar`), APS Bhopal, stack, acknowledgements |
| `src/pages/NotFoundPage.tsx` | Custom 404 fallback route (`404, not found, sit straight and Viz Says hi!!`) |

## 3. Computer Vision & Inference Pipeline

1. **Lazy Initialization**: Camera permission and MediaPipe PoseLandmarker load strictly on user click. Includes `loadedmetadata` readiness wait and automatic `GPU -> CPU` delegate fallback for wider device compatibility.
2. **Reliability Gate (`src/utils/features.ts`)**: Distinguishes `no_person`, `partial`, `low_visibility`, and `valid`. Skips classification when landmarks are unreliable.
3. **34-Feature Parity**: `extractFeatures()` (TS) mirrors `extract_from_joints()` (Python) identically (21 hip-centered torso-scaled coordinates + 13 biomechanical angles/ratios).
4. **Pure-TS Forward Pass (`src/utils/model.ts`)**: Loads `/models/ergovision_upper.json`, standardizes inputs using training `StandardScaler`, runs `96 → 48 → 24 → 5 softmax` in <1 ms.
5. **Temporal Smoothing (`src/utils/smoother.ts`)**: EMA (`α = 0.24`) + 6-frame hysteresis prevents jitter.
6. **Verdict & Fixes (`src/utils/ergonomics.ts`)**: `assessPostureVerdict()` combines smoothed class with live trunk/head/shoulder angles to return a clear **Good posture** or **Needs adjustment** verdict plus actionable fixes.

## 4. Verification

- `npm run lint` (`tsc --noEmit`): 0 errors.
- `npm run build`: clean production bundle.
- `python ml/evaluate.py`: exact parity across Keras, TFLite/LiteRT, and browser JSON (`max abs diff = 3.64e-6`).
- Headless browser audit (`playwright-cli`): 0 console errors.
