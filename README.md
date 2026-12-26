<div align="center">

# 🪑 ErgoVision
### **Posture, with perspective.**

*A student-built AI project exploring real-time sitting posture awareness using MediaPipe Pose and a custom-trained neural network.*

[![Live Demo](https://img.shields.io/badge/Live_Demo-ErgoVision-E84B1B?style=for-the-badge)](https://ergovision-ai-alnj.onrender.com/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-Pose-111111?style=for-the-badge)](https://developers.google.com/mediapipe)
[![TensorFlow Lite](https://img.shields.io/badge/TensorFlow_Lite-On--device_AI-FF6F00?style=for-the-badge)](https://www.tensorflow.org/lite)
[![CBSE AI](https://img.shields.io/badge/CBSE-AI_417-1B6B46?style=for-the-badge)](#-academic-project)

---

### 👀 See posture differently

ErgoVision uses 3D upper-body pose landmarks and an original, locally trained neural network (`ergovision_upper_mlp_v2`) to classify sitting posture into five patterns—**Upright (`TUP`)**, **Forward lean (`TLF`)**, **Backward lean (`TLB`)**, **Left lean (`TLL`)**, and **Right lean (`TLR`)**—and pairs each detection with a clear **Good / Needs adjustment** verdict and practical fixes.

> **Academic prototype · Computer vision · Human-centred AI · Local privacy**

</div>

---

## 🧭 Table of Contents

- [✨ Project at a Glance](#-project-at-a-glance)
- [🎯 The Problem We Explore](#-the-problem-we-explore)
- [🧠 How the AI Works](#-how-the-ai-works)
- [🧬 Model Details](#-model-details)
- [🗂️ Dataset](#️-dataset)
- [🖥️ The Web App](#️-the-web-app)
- [🌍 UN SDGs Alignment](#-un-sdgs-alignment)
- [🚀 Live Demo](#-live-demo)
- [💻 Run Locally](#-run-locally)
- [🔐 Privacy and Responsible Use](#-privacy-and-responsible-use)
- [⚠️ Limitations](#️-limitations)
- [👥 Our Team](#-our-team)
- [🏫 Academic Project](#-academic-project)
- [🙏 Acknowledgements](#-acknowledgements)

---

## ✨ Project at a Glance

<table>
  <tr>
    <td width="50%">
      <h3>🎥 Real-time pose estimation</h3>
      MediaPipe Pose detects 33 body landmarks locally in the browser. ErgoVision tracks 7 core upper-body joints so desk occlusion under the table does not distort readings.
    </td>
    <td width="50%">
      <h3>⚡ Custom neural network</h3>
      An original TensorFlow/Keras MLP (34 normalized + biomechanical features) exported to Keras, LiteRT/TFLite, and browser-native JSON runs in under 1 ms per frame.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>🧩 Actionable feedback</h3>
      Smoothed predictions combine with live trunk, head, and shoulder angles to give a clear <strong>Good posture</strong> or <strong>Needs adjustment</strong> verdict with concrete fixes.
    </td>
    <td width="50%">
      <h3>🔒 Privacy-first architecture</h3>
      No API keys, no LLM calls, no cookies, no analytics, and no uploaded video. Everything stays in browser RAM unless you save numeric summaries to localStorage.
    </td>
  </tr>
</table>

## 🎯 The Problem We Explore

Students and desk workers spend hours sitting in front of laptops and monitors, often losing awareness of forward leaning, slouching, or tilting to one side. ErgoVision explores how **computer vision** and **machine learning** can transform an ordinary webcam into a calm, transparent posture-awareness tool.

It demonstrates a complete AI workflow—dataset curation, bias discovery, feature engineering, subject-independent training, noise robustness testing, temporal smoothing, and human-centred UI—in an accessible Class XII research project. It is an educational awareness tool, not a medical diagnostic device.

## 🧠 How the AI Works

```mermaid
flowchart TD
    A[Camera frame] --> B[MediaPipe PoseLandmarker]
    B --> C[33 body landmarks]
    C --> D[Visibility and framing gate]
    D --> E[7 upper-body joints]
    E --> F[34-feature vector: 21 normalized coords + 13 angles/ratios]
    F --> G[ErgoVision MLP v2: 96 -> 48 -> 24 -> 5 Softmax]
    G --> H[EMA temporal smoother + 6-frame hysteresis]
    H --> I[Good / Bad posture verdict + actionable fixes]
```

## 🧬 Model Details

- **Architecture (`ergovision_upper_mlp_v2`)**: `Input(34) → Dense(96, ReLU, L2) → Dropout(0.25) → Dense(48, ReLU, L2) → Dropout(0.20) → Dense(24, ReLU, L2) → Dense(5, Softmax)`
- **Training regularization**: Balanced class weights, label smoothing (`0.03`), horizontal mirror augmentation (swapping L/R joints & `TLL ↔ TLR`), and Gaussian 3D pose jitter (`σ = 0.008`) on the training split only.
- **Strict leakage prevention**: Subjects are completely separated—Train: `[1,2,3,4,5,6,8,9,11]` (`3,684` raw → `14,736` augmented), Validation: `[7,10]` (`570`), Test: `[12,13]` (`540`).

### Verified Held-Out Results (Subjects 12 & 13, `n = 540`)

| Model | Clean Test Acc | Macro F1 | Noisy 2 cm Jitter Acc |
|---|---:|---:|---:|
| Logistic Regression | 98.15% | 0.9798 | 91.48% |
| Random Forest (250 trees) | 98.70% | 0.9829 | 94.07% |
| MLP v1 (29 features, mirror only) | 98.89% | 0.9905 | 92.04% |
| **ErgoVision MLP v2 (34 features, mirror + jitter)** | **98.33%** | **0.9823** | **94.63%** |

- **Validation Accuracy (Subjects 7 & 10)**: **97.89%**
- **5-Fold GroupKFold CV (all 13 subjects)**: **97.78% ± 0.50%** accuracy (`0.9724 ± 0.0089` macro F1)
- **Cross-format parity**: Keras (`.keras`, 147 KB), LiteRT/TFLite (`.tflite`, 40 KB, max diff `2.68e-7`), Browser JSON (`.json`, 206 KB, max diff `3.64e-6`).

## 🗂️ Dataset

- **Dataset**: MultiPosture (`10.5281/zenodo.14230872`, license: **CC-BY-4.0**)
- **Size**: **4,794** usable rows (`data.csv`, MD5 `7efbc94d653acf32eefecec3ff26d6c6`) across **13 subjects**, zero NaN/Inf values, zero duplicate vectors.
- **Upper-body distribution**: `TLF` (1,897), `TUP` (1,615), `TLB` (442), `TLL` (420), `TLR` (420).
- **Verified dataset bias**: Across all 13 subjects in upright (`TUP`) frames, shoulder roll averages **`+9.59° ± 2.78°`** while hip roll averages **`+2.07° ± 5.24°`**. Documented transparently in `DATAREPORT.md`.

### How the data relates to the AI

Raw pixel images are never used during training. MultiPosture supplies hip-centered 3D MediaPipe coordinates, which we normalize by torso length and enrich with 13 interpretable biomechanical angles (sagittal/lateral lean, head pitch, shoulder roll/yaw, ear-to-shoulder height, and neck-to-torso cosine alignment). The live browser runs the exact same TypeScript math (`src/utils/features.ts` ≡ `ml/src/features.py`).

## 🖥️ The Web App

| Page / Feature | What it does |
|---|---|
| **Overview** | Editorial introduction, system pipeline, verified model metrics, landmark diagram |
| **Live Assessment** | User-initiated webcam feed, skeleton overlay, GPU→CPU fallback, live **Good / Bad posture verdict + fixes**, probability bars, threshold slider, neutral calibration, pause/resume/stop |
| **Ergonomic Dashboard** | Genuine `localStorage` session history, class distribution, lean timeline, delete/clear controls |
| **Session Report** | Printable A4 summary with tailored fixes, JSON export, CSV export, print-to-PDF (zero images) |
| **AI Laboratory** | Live charts fed directly from `reports/training_metrics.json` & `dataset_stats.json` |
| **UN SDGs** | How ErgoVision connects to **SDG 3** (Health & Well-Being) and **SDG 8** (Decent Work), plus SDGs 9 and 12 |
| **Privacy Policy** | Full breakdown of camera, forms, analytics, cookies, localStorage, and CDN assets |
| **Guide** | Interactive guide explaining the AI, posture fixes, team, privacy, SDGs, and FAQs |
| **404 Page** | Custom not-found route fallback (`404, not found, sit straight and Viz Says hi!!`) |

## 🌍 UN SDGs Alignment

- **SDG 3 — Good Health and Well-Being**: Encourages preventive posture awareness and short movement breaks during long study or desk sessions.
- **SDG 8 — Decent Work and Economic Growth**: Helps create safer, more comfortable desk workspaces while respecting user privacy (no workplace surveillance).
- **Supporting**: **SDG 9** (Lightweight Innovation) and **SDG 12** (Low-energy local inference).

## 🚀 Live Demo

**Reference URL:** https://ergovision-ai-alnj.onrender.com/

## 💻 Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

### Retrain & verify the ML pipeline

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r ml/requirements.txt

python ml/scripts/download_dataset.py   # Fetch & MD5-verify MultiPosture CSV
python ml/train.py                      # Train v2 MLP, baselines, CV, export models
python ml/evaluate.py                   # Verify Keras == TFLite == JSON parity
```

### Documentation

- `DATAREPORT.md` — Dataset provenance, class distribution, MD5, and bias audit
- `MODEL_REPORT.md` — v2 architecture, hyperparameters, metrics, jitter benchmark, CV, and error analysis
- `TECHNICAL_REPORT.md` — Frontend architecture, CV pipeline, parity, and exports
- `PRIVACY.md` — Detailed privacy policy covering camera, forms, analytics, cookies, and storage
- `DEVELOPERS_GUIDE.pdf` — Complete A–Z offline developer guide saved inside the project root (not linked on the live site)

## 🔐 Privacy and Responsible Use

- **Camera permission is user-initiated.** The camera stays off until you click **Start Session**.
- **Frame processing stays in your browser RAM.** Zero frames are recorded, uploaded, or exported.
- **Zero cookies, zero forms, zero analytics, zero LLM APIs.**
- **Local storage only.** Numeric session summaries live under `localStorage["ergovision_sessions_v1"]` and can be cleared from the Dashboard or Privacy page.
- **Static CDN files.** MediaPipe WASM/model files load read-only from public CDNs when starting a live session.

## ⚠️ Limitations

- Trained on 13 home-environment participants; real-world accuracy varies with lighting, camera height, clothing, and seating style.
- Single-camera depth (Z) estimates are approximate and cannot assess spinal curvature, lumbar load, or lower-body posture under a desk.
- Educational ergonomic-awareness prototype—not a medically validated diagnostic system.

## 👥 Our Team

<div align="center">

| Team member | Role | Responsibilities |
|---|---|---|
| **Prasidhi Pandey** | Group Leader & Media Lead | Coordinates timelines, leads video production, edits footage, and maintains the logbook records. |
| **Bharti Kumari** | Research & Testing Lead | Conducts literature research, coordinates user testing sessions, handles communications, and collects feedback. |
| **Vishwajith S** | AI & Data Specialist | Sources datasets, trains pose estimation ML models, designs prototype interface, and writes core logic. |

</div>

*We are students of Army Public School Bhopal presenting ErgoVision as part of our Class XII Artificial Intelligence project.*

## 🏫 Academic Project

<div align="center">

| | Details |
|---|---|
| **Institution** | Army Public School Bhopal |
| **Class** | XII |
| **Subject** | Artificial Intelligence (417) |
| **Academic session** | 2026–27 |
| **Project guide** | Mr Deepak Hardikar |
| **Project language** | English |

</div>

## 🙏 Acknowledgements

- **MultiPosture Dataset**: David Carneros Prado, Luis Cabañero Gómez, Jesús Fontecha, Ramón Hervás, Iván González Díaz, and Esperanza Johnson (MAmI Research Lab, Universidad de Castilla-La Mancha), *IEEE Access* vol. 12, pp. 180198–180209, 2024, DOI: `10.5281/zenodo.14230872` (CC-BY-4.0).
- **Frameworks**: MediaPipe Tasks Vision, TensorFlow/Keras, LiteRT/TFLite, Scikit-learn, React, Vite, Tailwind CSS, and Recharts.
- **Guidance**: Mr Deepak Hardikar and Army Public School Bhopal.

---

<div align="center">

### **ErgoVision**
*Understand the pose. Explore the prediction. Keep the human in the loop.*

**Class XII · Artificial Intelligence (417) · 2026–27**  
Army Public School Bhopal

</div>
