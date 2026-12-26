"""Generate ErgoVision's complete A-Z DEVELOPERS_GUIDE.pdf (saved in project root, not shown on live site)."""

import json
import os
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    Image,
    KeepTogether,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_PDF = os.path.join(ROOT, "DEVELOPERS_GUIDE.pdf")

INK = colors.HexColor("#111111")
MUTED = colors.HexColor("#5F5C55")
PAPER = colors.HexColor("#F6F4EF")
CARD = colors.HexColor("#FAF9F6")
RULE = colors.HexColor("#D8D4CC")
ACCENT = colors.HexColor("#E84B1B")
OK = colors.HexColor("#1B6B46")


def on_page(canvas, doc):
    canvas.saveState()
    w, h = A4
    if doc.page > 1:
        canvas.setStrokeColor(RULE)
        canvas.setLineWidth(0.5)
        canvas.line(18 * mm, h - 14 * mm, w - 18 * mm, h - 14 * mm)
        canvas.setFont("Helvetica-Bold", 7.5)
        canvas.setFillColor(INK)
        canvas.drawString(18 * mm, h - 11.5 * mm, "ERGOVISION — COMPLETE DEVELOPER'S GUIDE (A–Z)")
        canvas.setFont("Helvetica", 7.5)
        canvas.setFillColor(MUTED)
        canvas.drawRightString(w - 18 * mm, h - 11.5 * mm, "Class XII AI (417) · 2026–27")

        canvas.line(18 * mm, 13 * mm, w - 18 * mm, 13 * mm)
        canvas.drawString(18 * mm, 9 * mm, "Army Public School Bhopal · Internal Project Reference (not published on live site)")
        canvas.drawRightString(w - 18 * mm, 9 * mm, f"Page {doc.page}")
    canvas.restoreState()


def make_table(data, col_widths, header_bg=INK, header_fg=colors.white, font_size=8):
    t = Table(data, colWidths=col_widths, repeatRows=1)
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), header_bg),
                ("TEXTCOLOR", (0, 0), (-1, 0), header_fg),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, 0), font_size),
                ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 1), (-1, -1), font_size - 0.3),
                ("TEXTCOLOR", (0, 1), (-1, -1), INK),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, CARD]),
                ("LINEBELOW", (0, 0), (-1, -1), 0.4, RULE),
                ("LINEABOVE", (0, 0), (-1, 0), 0.8, INK),
            ]
        )
    )
    return t


def build():
    metrics = json.load(open(os.path.join(ROOT, "reports", "training_metrics.json")))
    ds = json.load(open(os.path.join(ROOT, "reports", "dataset_stats.json")))

    doc = SimpleDocTemplate(
        OUT_PDF,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=20 * mm,
        bottomMargin=18 * mm,
        title="ErgoVision — Complete Developer's Guide (A-Z)",
        author="Prasidhi Pandey, Bharti Kumari, Vishwajith S (APS Bhopal)",
    )

    styles = getSampleStyleSheet()
    kicker = ParagraphStyle("Kicker", fontName="Helvetica-Bold", fontSize=8.5, textColor=ACCENT, spaceAfter=6)
    cover_title = ParagraphStyle("CoverTitle", fontName="Helvetica-Bold", fontSize=34, leading=38, textColor=INK, spaceAfter=10)
    cover_sub = ParagraphStyle("CoverSub", fontName="Helvetica", fontSize=14, leading=19, textColor=MUTED, spaceAfter=18)
    h1 = ParagraphStyle("H1", fontName="Helvetica-Bold", fontSize=16, leading=20, textColor=INK, spaceBefore=14, spaceAfter=6)
    h2 = ParagraphStyle("H2", fontName="Helvetica-Bold", fontSize=11, leading=14, textColor=INK, spaceBefore=10, spaceAfter=4)
    body = ParagraphStyle("Body", fontName="Helvetica", fontSize=9.2, leading=13.5, textColor=INK, spaceAfter=6)
    muted = ParagraphStyle("Muted", fontName="Helvetica", fontSize=8.3, leading=11.5, textColor=MUTED, spaceAfter=5)
    code_st = ParagraphStyle(
        "Code",
        fontName="Courier",
        fontSize=7.8,
        leading=10.5,
        textColor=INK,
        backColor=PAPER,
        borderColor=RULE,
        borderWidth=0.5,
        borderPadding=6,
        spaceBefore=4,
        spaceAfter=8,
    )
    cell = ParagraphStyle("Cell", fontName="Helvetica", fontSize=7.8, leading=10.5, textColor=INK)
    cell_b = ParagraphStyle("CellB", fontName="Helvetica-Bold", fontSize=7.8, leading=10.5, textColor=INK)
    cell_mono = ParagraphStyle("CellMono", fontName="Courier", fontSize=7.2, leading=9.5, textColor=INK)

    story = []
    W = A4[0] - 36 * mm

    # ---------------- COVER PAGE ----------------
    story.append(Spacer(1, 24 * mm))
    story.append(Paragraph("COMPLETE DEVELOPER'S GUIDE · A–Z REFERENCE", kicker))
    story.append(Paragraph("ErgoVision", cover_title))
    story.append(Paragraph("Posture, with perspective.", cover_sub))
    story.append(HRFlowable(width="100%", thickness=1.5, color=INK, spaceAfter=14))
    story.append(
        Paragraph(
            "An end-to-end engineering handbook explaining every single file, every algorithm, "
            "the MultiPosture dataset, feature mathematics, neural network training, noise robustness, "
            "ergonomic verdict logic, privacy architecture, UN SDG alignment, design philosophy, "
            "and a complete A–Z glossary of technical terms.",
            body,
        )
    )
    story.append(Spacer(1, 14 * mm))

    meta_rows = [
        ["Field", "Project Details"],
        ["Project Name", "ErgoVision (v2.0 — 34-feature upper-body posture classifier)"],
        ["Institution", "Army Public School Bhopal"],
        ["Class / Subject", "Class XII · Artificial Intelligence (417) · CBSE"],
        ["Academic Session", "2026–27"],
        ["Student Team", "Prasidhi Pandey (Group Leader & Media Lead) · Bharti Kumari (Research & Testing Lead) · Vishwajith S (AI & Data Specialist)"],
        ["Project Guide", "Mr Deepak Hardikar"],
        ["Primary Dataset", "MultiPosture (Zenodo DOI: 10.5281/zenodo.14230872, CC-BY-4.0)"],
        ["Runtime Stack", "React 19, TypeScript, Vite, Tailwind CSS v4, MediaPipe Pose, Recharts"],
        ["ML Stack", "Python 3.11, TensorFlow/Keras 2.22.1, TFLite/LiteRT, Scikit-learn, NumPy, Pandas"],
        ["External AI APIs", "None — zero LLM calls, zero API keys, zero server uploads"],
    ]
    story.append(make_table(meta_rows, [45 * mm, W - 45 * mm], font_size=8.8))

    story.append(Spacer(1, 18 * mm))
    story.append(
        Paragraph(
            "Distribution Note: This PDF is saved inside the project root directory as "
            "DEVELOPERS_GUIDE.pdf for developers, teachers, and viva examiners. It is intentionally "
            "NOT linked or displayed anywhere on the live web application.",
            muted,
        )
    )
    story.append(PageBreak())

    # ---------------- SECTION 1: OVERVIEW & ARCHITECTURE ----------------
    story.append(Paragraph("01 · PROJECT PURPOSE & SYSTEM ARCHITECTURE", kicker))
    story.append(Paragraph("Why ErgoVision Exists", h1))
    story.append(
        Paragraph(
            "Long hours seated at laptops and desks lead students and office workers to lean forward, "
            "recline awkwardly, or tilt sideways without noticing. ErgoVision demonstrates how a real "
            "computer-vision and machine-learning pipeline can turn an ordinary webcam into a calm, "
            "privacy-respecting posture awareness tool—while keeping 100% of video processing on the "
            "user's own device.",
            body,
        )
    )
    story.append(
        Paragraph(
            "Unlike mock demos or wrappers around pretrained posture classifiers, ErgoVision was "
            "engineered from raw keypoint data: acquiring a licensed academic dataset, auditing its "
            "biases, designing 34 scale-invariant biomechanical features, training and exporting our "
            "own neural network, smoothing temporal predictions, and surfacing plain-language Good/Bad "
            "verdicts with concrete ergonomic fixes.",
            body,
        )
    )

    story.append(Paragraph("End-to-End Runtime Pipeline", h2))
    pipe_rows = [
        ["Step", "Stage", "Where It Runs", "Output"],
        ["1", "User clicks Start Session", "LiveAssessmentPage.tsx", "Browser requests video-only webcam stream (audio: false)"],
        ["2", "Pose Landmark Extraction", "MediaPipe PoseLandmarker", "33 2D landmarks (with visibility) + 33 3D world landmarks"],
        ["3", "Visibility & Framing Gate", "src/utils/features.ts", "Status: no_person / partial / low_visibility / valid"],
        ["4", "Feature Engineering", "src/utils/features.ts", "34-element vector (21 coords + 13 biomechanical features)"],
        ["5", "Standardization", "src/utils/model.ts", "z = (x - mean) / scale using training-only StandardScaler"],
        ["6", "Neural Forward Pass", "src/utils/model.ts", "5 softmax probabilities: TUP, TLF, TLB, TLL, TLR"],
        ["7", "Temporal Smoothing", "src/utils/smoother.ts", "EMA probabilities (α=0.24) + 6-frame hysteresis gate"],
        ["8", "Verdict & Fixes Engine", "src/utils/ergonomics.ts", "Good / Needs adjustment headline + tailored fixes"],
        ["9", "Session Logging", "src/utils/storage.ts", "Numeric timeline saved locally in localStorage (no frames)"],
    ]
    story.append(make_table(pipe_rows, [11 * mm, 41 * mm, 40 * mm, W - 92 * mm], font_size=7.6))

    story.append(Paragraph("Why We Replaced the Old 132-Feature Binary Prototype", h2))
    story.append(
        Paragraph(
            "An earlier reference prototype flattened all 33 landmarks (132 values) into a binary "
            "correct/incorrect classifier. At a real desk, knees, ankles, heels, feet, and wrists are "
            "frequently hidden underneath the table—causing noisy predictions. By focusing strictly on "
            "7 core upper-body joints (nose, left/right ear, left/right shoulder, left/right hip) and "
            "adding 13 explicit biomechanical angles/ratios, ErgoVision v2 distinguishes five useful "
            "sitting classes and stays far more stable on real webcams.",
            body,
        )
    )

    # ---------------- SECTION 2: COMPLETE FILE MAP ----------------
    story.append(PageBreak())
    story.append(Paragraph("02 · COMPLETE FILE-BY-FILE REFERENCE", kicker))
    story.append(Paragraph("Every File in the Repository Explained", h1))
    story.append(
        Paragraph(
            "Below is the exact purpose of every source, ML, configuration, asset, and documentation "
            "file in ErgoVision. Generated caches (node_modules, dist, .venv, __pycache__) and the "
            "9.3 MB raw data.csv are excluded from the repository and regenerated on demand.",
            body,
        )
    )

    file_rows = [
        [Paragraph("File Path", cell_b), Paragraph("Role & Key Contents", cell_b)],
        [Paragraph("index.html", cell_mono), Paragraph("HTML entry point. Loads Plus Jakarta Sans, IBM Plex Sans, and IBM Plex Mono fonts and syncs page title/OpenGraph metadata.", cell)],
        [Paragraph("package.json", cell_mono), Paragraph("Node.js dependencies and scripts (dev, build, preview, lint). Cleaned of all unused backend and LLM SDK packages.", cell)],
        [Paragraph("vite.config.ts", cell_mono), Paragraph("Vite 8 + React + Tailwind v4 configuration. Includes copy-unbundled-src-assets plugin so /src/assets/images/* resolves in dist/.", cell)],
        [Paragraph("tsconfig.json", cell_mono), Paragraph("TypeScript compiler configuration used by tsc --noEmit (strict bundler mode, React JSX).", cell)],
        [Paragraph("metadata.json", cell_mono), Paragraph("Project metadata declaring camera permission only and empty majorCapabilities (zero server AI APIs).", cell)],
        [Paragraph(".env.example", cell_mono), Paragraph("Explicit note confirming ErgoVision requires zero API keys or environment secrets.", cell)],
        [Paragraph(".gitignore", cell_mono), Paragraph("Ignores node_modules, dist, .venv, caches, and raw data.csv.", cell)],
        [Paragraph("LICENSE", cell_mono), Paragraph("MIT License for ErgoVision source code, plus note that MultiPosture dataset is licensed CC-BY-4.0.", cell)],
        [Paragraph("requirements.txt", cell_mono), Paragraph("Root Python dependency list (mirrors ml/requirements.txt): tensorflow-cpu, numpy, pandas, scikit-learn, matplotlib.", cell)],
        [Paragraph("scripts/setup.sh", cell_mono), Paragraph("One-command local setup script for npm install, Python venv, pip install, and dataset download.", cell)],
        [Paragraph("src/main.tsx", cell_mono), Paragraph("React 19 root renderer mounting <App /> and global Tailwind styles.", cell)],
        [Paragraph("src/index.css", cell_mono), Paragraph("Swiss International Typographic Style theme tokens (paper #F6F4EF, ink #111111, vermilion #E84B1B), print CSS (@media print), reduced-motion rules.", cell)],
        [Paragraph("src/App.tsx", cell_mono), Paragraph("URL path router switching across all views (with 404 fallback), manages localStorage sessions, and mounts ScriptBot.", cell)],
        [Paragraph("src/components/Navbar.tsx", cell_mono), Paragraph("Responsive single-row 3-zone Swiss top bar: ErgoVision wordmark, 6 nav links (Overview, Live, Dashboard, AI Lab, SDGs, About), Start Session button.", cell)],
        [Paragraph("src/components/Footer.tsx", cell_mono), Paragraph("Minimal hairline footer with team credits, Mr Deepak Hardikar, APS Bhopal details, and SDGs & Privacy links.", cell)],
        [Paragraph("src/components/PostureSvgDiagram.tsx", cell_mono), Paragraph("Inline vector diagram showing frontal & sagittal planes, the 7 upper-body landmarks, torso-length unit scale, and lean angle definitions.", cell)],
        [Paragraph("src/components/ScriptBot.tsx", cell_mono), Paragraph("Interactive Guide panel covering AI, posture fixes, team, privacy, SDGs, and FAQs.", cell)],
        [Paragraph("src/pages/LandingPage.tsx", cell_mono), Paragraph("Editorial hero, studio photography, live metrics loaded from training_metrics.json, 4-stage pipeline, research integrity summary, and CTA.", cell)],
        [Paragraph("src/pages/LiveAssessmentPage.tsx", cell_mono), Paragraph("Core screen: lazy camera activation, loadedmetadata wait, GPU→CPU MediaPipe fallback, mirrored skeleton overlay, 3-layer separation (Prediction + Good/Bad verdict & fixes, Detected indicators, History), threshold slider, neutral calibration, pause/resume/stop.", cell)],
        [Paragraph("src/pages/DashboardPage.tsx", cell_mono), Paragraph("Genuine localStorage analytics: session list, class distribution bar chart, inclination line timeline, mean metrics, delete/clear controls, honest empty state.", cell)],
        [Paragraph("src/pages/ReportPage.tsx", cell_mono), Paragraph("Printable A4 editorial session report with tailored fixes, JSON export, CSV export, and print-to-PDF layout (zero images).", cell)],
        [Paragraph("src/pages/AiLabPage.tsx", cell_mono), Paragraph("Interactive AI education page powered strictly by real JSON outputs: 7-layer diagram, confusion matrix heatmap, training curves, clean vs noisy 2cm jitter chart, 5-fold CV table, dataset bias.", cell)],
        [Paragraph("src/pages/SdgsPage.tsx", cell_mono), Paragraph("UN Sustainable Development Goals page detailing primary alignment (SDG 3 & SDG 8) and supporting goals (SDG 9 & SDG 12).", cell)],
        [Paragraph("src/pages/PrivacyPage.tsx", cell_mono), Paragraph("Explicit Privacy Policy table covering webcam RAM processing, zero forms, zero analytics, zero cookies, localStorage, CDN assets, and instant data deletion.", cell)],
        [Paragraph("src/pages/AboutPage.tsx", cell_mono), Paragraph("Team (Prasidhi Pandey, Bharti Kumari, Vishwajith S) with roles & bios, Guide (Mr Deepak Hardikar), APS Bhopal details, tech stack, and links to SDGs & Privacy.", cell)],
        [Paragraph("src/pages/NotFoundPage.tsx", cell_mono), Paragraph("Custom 404 fallback page displaying '404, not found, sit straight and Viz Says hi!!' with navigation back to Overview and Live Assessment.", cell)],
        [Paragraph("src/utils/types.ts", cell_mono), Paragraph("TypeScript interfaces: PostureClass, DetectionStatus, PageId, LandmarkPoint, PostureMeasurements, CalibrationOffset, SessionRecord, ModelSpec.", cell)],
        [Paragraph("src/utils/features.ts", cell_mono), Paragraph("Exact TypeScript mirror of ml/src/features.py. Visibility/framing gate (assessVisibility) + 34-feature extractor (extractFeatures).", cell)],
        [Paragraph("src/utils/model.ts", cell_mono), Paragraph("Loads /models/ergovision_upper.json and executes pure-TS standardized Dense+ReLU+Softmax forward pass in <1 ms.", cell)],
        [Paragraph("src/utils/smoother.ts", cell_mono), Paragraph("TemporalSmoother class implementing EMA probability smoothing (α=0.24) and 6-frame hysteresis gate.", cell)],
        [Paragraph("src/utils/ergonomics.ts", cell_mono), Paragraph("assessPostureVerdict() for Good/Bad verdict + fixes, analyzeLiveErgonomics() for 6 live indicators, buildRecommendations() for reports.", cell)],
        [Paragraph("src/utils/storage.ts", cell_mono), Paragraph("localStorage CRUD under ergovision_sessions_v1 (max 40 numeric records, zero images).", cell)],
        [Paragraph("src/utils/export.ts", cell_mono), Paragraph("Blob download helpers for JSON reports and CSV timelines + formatDuration() utility.", cell)],
        [Paragraph("ml/scripts/download_dataset.py", cell_mono), Paragraph("Reproducibly fetches MultiPosture metadata and data.csv from Zenodo API and verifies MD5 checksum.", cell)],
        [Paragraph("ml/src/features.py", cell_mono), Paragraph("Single source of truth for 34-feature extraction, horizontal mirror augmentation, and Gaussian 3D pose-jitter augmentation.", cell)],
        [Paragraph("ml/train.py", cell_mono), Paragraph("Full training pipeline: leakage assertions, augmentations, LogReg/RF/v1/v2 benchmarks, 2cm jitter robustness test, 5-fold GroupKFold CV, model exports, matplotlib plots.", cell)],
        [Paragraph("ml/evaluate.py", cell_mono), Paragraph("Reloads saved .keras, .tflite, and .json models and asserts numerical parity (<1e-4 max abs diff) across all 540 held-out test rows.", cell)],
        [Paragraph("ml/models/* & public/models/*", cell_mono), Paragraph("Saved trained artifacts: ergovision_upper.keras (147 KB), ergovision_upper.tflite (40 KB), ergovision_upper.json (206 KB).", cell)],
        [Paragraph("reports/* & src/data/*", cell_mono), Paragraph("Generated training_metrics.json, dataset_stats.json, confusion_matrix.png, and training_curves.png.", cell)],
    ]
    story.append(make_table(file_rows, [49 * mm, W - 49 * mm], font_size=7.4))

    # ---------------- SECTION 3: DATASET DEEP-DIVE ----------------
    story.append(PageBreak())
    story.append(Paragraph("03 · DATASET ENGINEERING & BIAS AUDIT", kicker))
    story.append(Paragraph("MultiPosture Dataset (Zenodo 14230872)", h1))
    story.append(
        Paragraph(
            f"ErgoVision trains exclusively on the open-access MultiPosture dataset (CC-BY-4.0), "
            f"published by the MAmI Research Lab (Universidad de Castilla-La Mancha) in IEEE Access "
            f"(2024). The raw CSV contains {ds['total_rows']:,} usable frames (note: Zenodo's abstract "
            f"rounds to '4,800 frames') across {ds['num_subjects']} participants, 102 columns, "
            f"{ds['missing_values']} missing values, and {ds['exact_duplicates']} exact duplicate rows. "
            f"MD5 verified: {ds['csv_md5']}.",
            body,
        )
    )

    cls_rows = [["Code", "Meaning", "Count", "Share", "Mean Sag. (°)", "Mean Lat. (°)", "Mean Sh. Roll (°)"]]
    for c in ["TUP", "TLF", "TLB", "TLL", "TLR"]:
        cnt = ds["upper_class_distribution"][c]
        gm = ds["class_geometry_means"][c]
        meanings = {
            "TUP": "Upright trunk",
            "TLF": "Trunk leaning forward",
            "TLB": "Trunk leaning backward",
            "TLL": "Trunk leaning left",
            "TLR": "Trunk leaning right",
        }
        cls_rows.append(
            [
                c,
                meanings[c],
                str(cnt),
                f"{cnt / ds['total_rows'] * 100:.1f}%",
                f"{gm['trunk_sagittal_deg']:+.1f}",
                f"{gm['trunk_lateral_deg']:+.1f}",
                f"{gm['shoulder_roll_deg']:+.1f}",
            ]
        )
    story.append(make_table(cls_rows, [14 * mm, 41 * mm, 16 * mm, 16 * mm, 28 * mm, 28 * mm, W - 143 * mm], font_size=7.8))

    story.append(Paragraph("Key Bias Discovered During EDA", h2))
    story.append(
        Paragraph(
            f"Every single participant (Subjects 1–13) exhibits a systematic upright shoulder roll "
            f"offset averaging +{ds['observed_biases']['upright_shoulder_roll_mean_deg']}° ± "
            f"{ds['observed_biases']['upright_shoulder_roll_std_deg']}°, whereas hip roll stays near "
            f"+{ds['observed_biases']['upright_hip_roll_mean_deg']}° ± "
            f"{ds['observed_biases']['upright_hip_roll_std_deg']}°. Rather than concealing this camera/"
            f"perspective asymmetry, we document it transparently in DATAREPORT.md and apply "
            f"horizontal mirror augmentation during training to enforce symmetric left-right boundaries "
            f"for level real-world webcams.",
            body,
        )
    )

    story.append(Paragraph("How the 34 Input Features Are Computed", h2))
    feat_rows = [
        ["#", "Feature Group", "Formula / Description", "Why It Matters"],
        ["1–21", "7 normalized 3D joints", "(joint - hip_mid) / torso_len for nose, L/R ear, L/R shoulder, L/R hip", "Scale & position invariant across people and camera distances"],
        ["22", "trunk_sagittal_norm", "atan2(-spine.z, -spine.y) / 90°", "Directly measures forward (+)/backward (−) trunk lean"],
        ["23", "trunk_lateral_norm", "atan2(spine.x, -spine.y) / 90°", "Directly measures sideways left (+)/right (−) lean"],
        ["24", "trunk_total_tilt_norm", "acos(-spine.y / torso_len) / 90°", "Combined magnitude of lean away from vertical"],
        ["25", "head_forward_ratio", "(nose.z - sh_mid.z) / torso_len", "Detects forward head shift toward screen"],
        ["26", "head_lateral_ratio", "(nose.x - sh_mid.x) / torso_len", "Detects head drifting sideways over one shoulder"],
        ["27", "head_vertical_ratio", "-(nose.y - sh_mid.y) / torso_len", "Captures chin drop or extended neck"],
        ["28", "shoulder_roll_norm", "atan2(ls.y - rs.y, ls.x - rs.x) / 90°", "Measures shoulder height asymmetry / tilt"],
        ["29", "ear_shoulder_ratio", "-(ear_mid.y - sh_mid.y) / torso_len", "Highlights slumped or shrugged neck height"],
        ["30", "head_pitch_norm (v2)", "atan2(-neck.z, -neck.y) / 90°", "Separates 'tech neck' from upright torso"],
        ["31", "head_roll_norm (v2)", "atan2(le.y - re.y, le.x - re.x) / 90°", "Captures cocked or tilted head angle"],
        ["32", "shoulder_yaw_norm (v2)", "atan2(ls.z - rs.z, ls.x - rs.x) / 90°", "Distinguishes twisted torso from lateral lean"],
        ["33", "shoulder_width_ratio (v2)", "||ls - rs|| / torso_len", "Proxy for rounded/hunched shoulders"],
        ["34", "neck_torso_align_cos (v2)", "cos(angle(spine, neck_vec))", "1.0 when head aligns cleanly along spine"],
    ]
    story.append(make_table(feat_rows, [12 * mm, 41 * mm, 59 * mm, W - 112 * mm], font_size=7.4))

    # ---------------- SECTION 4: MODEL & RESULTS ----------------
    story.append(PageBreak())
    story.append(Paragraph("04 · NEURAL NETWORK TRAINING, ROBUSTNESS & RESULTS", kicker))
    story.append(Paragraph("ErgoVision MLP v2 Architecture & Hyperparameters", h1))
    story.append(
        Paragraph(
            f"Model name: {metrics['model_name']} · Total trainable parameters: "
            f"{metrics['architecture']['total_params']:,} · Optimizer: "
            f"{metrics['architecture']['optimizer']} · Loss: {metrics['architecture']['loss']} · "
            f"Augmentation: {metrics['architecture']['augmentation']} · Epochs trained: "
            f"{metrics['architecture']['epochs_trained']} (EarlyStopping patience=12).",
            body,
        )
    )
    story.append(
        Paragraph(
            "Input(34)  ->  Dense(96, ReLU, L2=1e-4)  ->  Dropout(0.25)  ->  "
            "Dense(48, ReLU, L2=1e-4)  ->  Dropout(0.20)  ->  Dense(24, ReLU, L2=1e-4)  ->  Dense(5, Softmax)",
            code_st,
        )
    )

    comp_rows = [["Model", "Clean Test Acc (n=540)", "Macro F1", "Noisy Test Acc (σ=2cm)"]]
    b = metrics["baselines_test"]
    r = metrics["robustness_noisy_test"]
    for label, bk, rk in [
        ("Logistic Regression", "logistic_regression", "logistic_regression"),
        ("Random Forest (250 trees)", "random_forest", "random_forest"),
        ("MLP v1 (29 features, mirror only)", "mlp_v1_baseline", "mlp_v1_mirror_only"),
        ("ErgoVision MLP v2 (34f, deployed)", "ergovision_mlp_v2", "ergovision_mlp_v2"),
    ]:
        comp_rows.append(
            [
                label,
                f"{b[bk]['accuracy'] * 100:.2f}%",
                f"{b[bk]['f1_macro']:.4f}",
                f"{r[rk] * 100:.2f}%",
            ]
        )
    story.append(make_table(comp_rows, [62 * mm, 36 * mm, 30 * mm, W - 128 * mm], font_size=8.2))

    story.append(
        Paragraph(
            f"Why v2 was chosen for deployment: Validation accuracy rose from 97.02% (v1) to "
            f"{metrics['metrics']['val']['accuracy'] * 100:.2f}% (v2). Cross-subject 5-fold GroupKFold "
            f"variance tightened nearly in half ({metrics['group_kfold_cv']['accuracy_mean'] * 100:.2f}% ± "
            f"{metrics['group_kfold_cv']['accuracy_std'] * 100:.2f}%). Most importantly, under 2 cm "
            f"Gaussian landmark noise simulating live MediaPipe Pose Lite jitter, v2 leads all models at "
            f"{r['ergovision_mlp_v2'] * 100:.2f}% (+2.59% higher than v1's 92.04%).",
            body,
        )
    )

    cm_path = os.path.join(ROOT, "reports", "confusion_matrix.png")
    tc_path = os.path.join(ROOT, "reports", "training_curves.png")
    if os.path.exists(cm_path) and os.path.exists(tc_path):
        story.append(Spacer(1, 4 * mm))
        story.append(Paragraph("Actual Generated Evaluation Plots", h2))
        img_cm = Image(cm_path, width=78 * mm, height=65 * mm)
        img_tc = Image(tc_path, width=92 * mm, height=37 * mm)
        plot_tbl = Table([[img_cm, img_tc]], colWidths=[80 * mm, 94 * mm])
        plot_tbl.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
        story.append(plot_tbl)
        story.append(Paragraph("Left: Test set confusion matrix (Subjects 12 & 13, n=540). Right: Label-smoothed cross-entropy loss & accuracy curves.", muted))

    story.append(Spacer(1, 4 * mm))
    cv_rows = [["Fold", "Held-out Subjects", "Samples", "Accuracy", "Macro F1"]]
    for f in metrics["group_kfold_cv"]["folds"]:
        cv_rows.append([f"Fold {f['fold']}", ", ".join(map(str, f["test_subjects"])), str(f["samples"]), f"{f['accuracy'] * 100:.2f}%", f"{f['f1_macro']:.4f}"])
    cv_rows.append(["Mean ± SD", "All 13 subjects", "4,794", f"{metrics['group_kfold_cv']['accuracy_mean'] * 100:.2f}% ± {metrics['group_kfold_cv']['accuracy_std'] * 100:.2f}%", f"{metrics['group_kfold_cv']['f1_macro_mean']:.4f}"])
    story.append(make_table(cv_rows, [22 * mm, 42 * mm, 24 * mm, 42 * mm, W - 130 * mm], font_size=8.0))

    # ---------------- SECTION 5: DESIGN, SDGS, PRIVACY ----------------
    story.append(PageBreak())
    story.append(Paragraph("05 · DESIGN SYSTEM, SDGS, PRIVACY & GUIDE", kicker))
    story.append(Paragraph("Swiss International Typographic Style", h1))
    story.append(
        Paragraph(
            "Instead of a generic purple-gradient dashboard, ErgoVision uses Swiss International "
            "Typographic Style inspired by Zurich research publications: warm paper background (#F6F4EF), "
            "deep ink typography (#111111), muted stone grey (#5F5C55), hairline rules (#D8D4CC), and a "
            "single restrained vermilion accent (#E84B1B). Status green (#1B6B46) and amber (#A65F00) "
            "are always paired with plain text labels for color-blind accessibility.",
            body,
        )
    )
    story.append(
        Paragraph(
            "Typography follows a disciplined 2+1 pairing: Plus Jakarta Sans for expressive geometric "
            "headings, IBM Plex Sans for readable prose, and IBM Plex Mono (tabular numerals) for "
            "live angles, confusion matrices, timers, and probabilities so values never jitter.",
            body,
        )
    )

    story.append(Paragraph("Good / Bad Posture Verdict & Actionable Fixes Logic", h2))
    story.append(
        Paragraph(
            "In src/utils/ergonomics.ts, assessPostureVerdict() combines the smoothed AI class with "
            "live geometric checks (headForward delta < -0.14 TL or |shoulderRoll| > 12°). A frame is "
            "labeled 'Good posture' only when classified Upright (TUP) without strong head-forward shift "
            "or shoulder tilt. Every suboptimal pattern surfaces 2–3 immediate, plain-language ergonomic "
            "fixes (chair backrest, screen height, keyboard reach, centered display, armrest balance, "
            "or chin tuck).",
            body,
        )
    )

    story.append(Paragraph("UN Sustainable Development Goals (SDGs)", h2))
    story.append(
        Paragraph(
            "Primary goals: SDG 3 (Good Health and Well-Being — preventive musculoskeletal awareness "
            "and movement-break nudges) and SDG 8 (Decent Work and Economic Growth — safer, more "
            "comfortable, non-surveillance desk environments). Supporting goals: SDG 9 (lightweight "
            "on-device innovation) and SDG 12 (low-energy zero-server inference).",
            body,
        )
    )

    story.append(Paragraph("Privacy Policy & Interactive Guide", h2))
    story.append(
        Paragraph(
            "ErgoVision collects zero camera recordings, zero forms, zero analytics telemetry, zero "
            "cookies, and uses zero external LLM APIs. Only anonymous numeric session summaries are "
            "saved locally in localStorage['ergovision_sessions_v1'] when the user explicitly clicks "
            "Stop & Save Report. The floating Guide button (ScriptBot.tsx) provides quick answers "
            "about the model, posture fixes, team, privacy, SDGs, and FAQs.",
            body,
        )
    )

    story.append(Paragraph("Team & Project Guide", h2))
    team_rows = [
        ["Name", "Role", "Responsibilities"],
        ["Prasidhi Pandey", "Group Leader & Media Lead", "Coordinates timelines, leads video production, edits footage, and maintains the logbook records."],
        ["Bharti Kumari", "Research & Testing Lead", "Conducts literature research, coordinates user testing sessions, handles communications, and collects feedback."],
        ["Vishwajith S", "AI & Data Specialist", "Sources datasets, trains pose estimation ML models, designs prototype interface, and writes core logic."],
        ["Mr Deepak Hardikar", "Project Guide", "Faculty mentor, Class XII Artificial Intelligence (417), Army Public School Bhopal."],
    ]
    story.append(make_table(team_rows, [34 * mm, 44 * mm, W - 78 * mm], font_size=7.6))

    # ---------------- SECTION 6: A-Z GLOSSARY ----------------
    story.append(PageBreak())
    story.append(Paragraph("06 · COMPLETE A–Z TECHNICAL GLOSSARY", kicker))
    story.append(Paragraph("Every Term Used in ErgoVision Explained Clearly", h1))

    glossary = [
        ("A", "Accuracy", "Fraction of total predictions that matched the true label: (correct predictions) / (total samples)."),
        ("A", "Adam Optimizer", "Adaptive gradient-descent algorithm combining momentum and RMS scaling to update neural network weights efficiently."),
        ("B", "Bias (Dataset)", "Systematic skew in training data—like MultiPosture's +9.59° upright shoulder roll offset across all 13 subjects."),
        ("C", "CC-BY-4.0", "Creative Commons Attribution 4.0 license permitting reuse and modification as long as original authors are credited."),
        ("C", "Class Weights", "Loss multipliers inversely proportional to class frequency so rare classes (TLB, TLL, TLR) matter as much as common ones (TLF, TUP)."),
        ("C", "Confusion Matrix", "Grid plotting True labels (rows) vs Predicted labels (columns). Diagonal cells are correct; off-diagonal cells show exact error pairs."),
        ("D", "Data Leakage", "Bug where information from validation/test samples leaks into training (e.g., putting frames of the same person in both train and test)."),
        ("D", "Dense Layer", "Fully connected neural layer computing output = activation(W · x + b) where W are weights and b are biases."),
        ("D", "Dropout", "Regularization layer randomly zeroing a fraction (20–25%) of neurons during training so the network cannot memorize single features."),
        ("E", "EMA Smoothing", "Exponential Moving Average: smooth = α·new + (1−α)·old. Dampens single-frame prediction jitter (we use α = 0.24)."),
        ("E", "Early Stopping", "Training callback that stops when validation loss stops improving and restores the best weights, preventing overfitting."),
        ("F", "F1-Score", "Harmonic mean of Precision and Recall. Macro F1 averages equally across all 5 posture classes regardless of class size."),
        ("G", "Gaussian Jitter", "Small random 3D noise (σ = 0.008 m) added to training joints to teach the model tolerance against real webcam tracking jitter."),
        ("G", "GroupKFold CV", "Cross-validation where all frames from one person stay together in either train or test—measuring true unseen-person generalization."),
        ("H", "Hysteresis", "Holding requirement (6 consecutive frames) before switching the displayed posture class, preventing flickering on boundary poses."),
        ("I", "Inference", "Running a trained model forward on new live data (no training or weight updates occur during inference)."),
        ("J", "JSON Model Export", "Saving exact Dense layer weights, biases, and StandardScaler arrays as JSON for fast zero-dependency TypeScript inference."),
        ("K", "Keras (.keras)", "Standard TensorFlow high-level file format storing full model architecture, weights, and optimizer config."),
        ("L", "L2 Regularization", "Penalty (1e-4 × Σw²) added to loss to discourage overly large weights and improve generalization."),
        ("L", "Label Smoothing", "Softening hard one-hot targets [0,1,0,0,0] slightly (0.03) so probabilities remain well-calibrated instead of blindly 99.99%."),
        ("L", "LiteRT / TFLite", "Lightweight mobile/edge runtime format (.tflite, 40 KB here) converted from Keras for fast on-device inference."),
        ("L", "localStorage", "Browser-built-in key-value storage keeping numeric session summaries locally on the user's device without a server."),
        ("M", "MediaPipe Pose", "Real-time computer vision library predicting 33 body landmarks (2D screen + 3D hip-centered world coords) from video frames."),
        ("M", "Mirror Augmentation", "Flipping training coordinates across x=0, swapping L/R joints, and swapping TLL ↔ TLR labels to double symmetry."),
        ("M", "MLP", "Multilayer Perceptron: feedforward neural network stacking Dense layers with nonlinear activations (ReLU) and Softmax output."),
        ("N", "Normalization", "Centering landmarks at hip midpoint and dividing by torso length so body height and camera distance do not distort features."),
        ("O", "Overfitting", "When a model memorizes training examples (high train accuracy) but performs poorly on unseen people."),
        ("P", "Precision / Recall", "Precision: of frames predicted as class X, how many were truly X. Recall: of true class X frames, how many did the model catch."),
        ("R", "ReLU", "Rectified Linear Unit activation: max(0, x). Fast, simple nonlinearity enabling neural networks to learn curved boundaries."),
        ("R", "ROC-AUC (OvR)", "Area Under the Receiver Operating Characteristic Curve (One-vs-Rest), measuring ranking separation between classes (1.0 = perfect)."),
        ("S", "Sagittal / Lateral", "Sagittal = forward/backward plane (leaning toward/away from screen). Lateral = left/right sideways plane."),
        ("S", "Softmax", "Output activation converting raw layer scores (logits) into probabilities summing to exactly 1.0 (100%)."),
        ("S", "StandardScaler", "Preprocessing transform subtracting each feature's training mean and dividing by its training standard deviation."),
        ("T", "Torso Length (TL)", "3D Euclidean distance from hip midpoint to shoulder midpoint—used as ErgoVision's scale-invariant unit of measurement."),
        ("V", "Visibility Score", "MediaPipe's 0–1 estimate of how likely a body landmark is unoccluded and visible inside the camera image."),
    ]
    g_rows = [[Paragraph("Letter", cell_b), Paragraph("Term", cell_b), Paragraph("Definition & Role in ErgoVision", cell_b)]]
    for let, term, desc in glossary:
        g_rows.append([Paragraph(let, cell_b), Paragraph(term, cell_b), Paragraph(desc, cell)])
    story.append(make_table(g_rows, [11 * mm, 36 * mm, W - 47 * mm], font_size=7.3))

    # ---------------- SECTION 7: SETUP, EXTENSION & TROUBLESHOOTING ----------------
    story.append(PageBreak())
    story.append(Paragraph("07 · LOCAL SETUP, RETRAINING & TROUBLESHOOTING", kicker))
    story.append(Paragraph("Running ErgoVision Locally", h1))
    story.append(
        Paragraph(
            "1. Frontend (requires Node.js 18+):\n"
            "   npm install\n"
            "   npm run dev        # starts dev server on http://localhost:3000\n"
            "   npm run lint       # runs tsc --noEmit\n"
            "   npm run build      # outputs production bundle into dist/\n\n"
            "2. Python ML Pipeline (requires Python 3.10+):\n"
            "   python3 -m venv .venv && source .venv/bin/activate\n"
            "   pip install -r ml/requirements.txt\n"
            "   python ml/scripts/download_dataset.py\n"
            "   python ml/train.py\n"
            "   python ml/evaluate.py\n\n"
            "3. Regenerate this Developer's Guide PDF:\n"
            "   python scripts/build_developers_guide_pdf.py",
            code_st,
        )
    )

    story.append(Paragraph("Common Troubleshooting Checklist", h2))
    ts_rows = [
        ["Symptom", "Likely Cause", "Fix"],
        ["Camera permission denied", "Browser blocked webcam access", "Click the lock/camera icon in address bar → Allow → Start Session."],
        ["Black / frozen video", "Another app holds the webcam", "Close Zoom/Meet/Camera apps, refresh page, retry."],
        ["Stuck on 'Partial visibility'", "Shoulders cut off or too close", "Sit back ~arm's length so head + both shoulders fit comfortably."],
        ["Frequent 'Low visibility'", "Strong backlight or dim room", "Face a soft window/lamp in front of you rather than behind you."],
        ["MediaPipe fails on older GPU", "WebGL2 context error", "Handled automatically—LiveAssessmentPage falls back from GPU to CPU delegate."],
        ["Model JSON mismatch error", "Feature count out of sync", "Keep ml/src/features.py and src/utils/features.ts strictly identical (34 features) and re-run ml/train.py."],
    ]
    story.append(make_table(ts_rows, [45 * mm, 45 * mm, W - 90 * mm], font_size=7.8))

    story.append(Paragraph("Ideas for Future Research Extensions", h2))
    story.append(
        Paragraph(
            "• Collect a larger, consented multi-camera dataset covering diverse heights, chairs, and "
            "laptop angles to reduce domain shift.\n"
            "• Add a lightweight temporal sequence model (1D-CNN or tiny GRU over 15 frames) once "
            "continuous time-series posture datasets are available.\n"
            "• Bundle MediaPipe WASM files locally for fully air-gapped offline school labs.",
            body,
        )
    )

    story.append(Spacer(1, 10 * mm))
    story.append(HRFlowable(width="100%", thickness=0.8, color=INK, spaceAfter=8))
    story.append(
        Paragraph(
            "ErgoVision · Class XII Artificial Intelligence (417) · 2026–27 · Army Public School Bhopal. "
            "Prasidhi Pandey · Bharti Kumari · Vishwajith S — Project Guide: Mr Deepak Hardikar.",
            muted,
        )
    )

    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)
    print(f"Generated {OUT_PDF} ({os.path.getsize(OUT_PDF) / 1024:.1f} KB)")


if __name__ == "__main__":
    build()
