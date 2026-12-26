# Dataset Report (`DATAREPORT.md`)

## 1. Summary Table

| Field | Verified Value |
|---|---|
| Dataset name | MultiPosture: A Dataset of body joints keypoints extracted using MediaPipe for multi-task sitting posture recognition with upper and lower body labels |
| Original source URL | https://zenodo.org/records/14230872 |
| API metadata endpoint | https://zenodo.org/api/records/14230872 |
| DOI | `10.5281/zenodo.14230872` |
| Creators / Publisher | Carneros Prado, D.; Cabañero Gómez, L.; Fontecha, J.; Hervas, R.; González Díaz, I.; Johnson, E. (MAmI Research Lab / Universidad de Castilla-La Mancha) |
| Publication date | 2024-11-27 |
| License | Creative Commons Attribution 4.0 International (`CC-BY-4.0`) |
| Download date | 2026-12-26 |
| Raw file | `data.csv` (9,327,935 bytes) |
| Verified MD5 checksum | `7efbc94d653acf32eefecec3ff26d6c6` (exact match to Zenodo metadata) |
| Rows actually acquired | **4,794** *(Note: Zenodo abstract approximates "4,800 frames"; actual CSV contains 4,794 data rows plus 1 header row.)* |
| Usable rows | **4,794** (0 NaN, 0 Inf, 0 exact duplicate feature rows) |
| Columns | **102** (`subject`, `upperbody_label`, `lowerbody_label`, plus 33 MediaPipe Pose landmarks × 3 coords) |
| Subjects | **13** (`subject` IDs `1` through `13`) |
| Upper-body classes | **5** (`TUP`, `TLF`, `TLB`, `TLL`, `TLR`) |
| Lower-body classes (unused in desktop app) | **7** (`LAP`, `LWA`, `LCS`, `LCL`, `LCR`, `LLR`, `LLL`) |

*Raw `data.csv` is omitted from the repository to keep the project compact. Run `python ml/scripts/download_dataset.py` to fetch and MD5-verify it directly from Zenodo.*

## 2. Upper-Body Class Distribution

| Class Code | Meaning | Count | Share |
|---|---|---:|---:|
| `TLF` | Trunk leaning forward | 1,897 | 39.57% |
| `TUP` | Upright trunk position | 1,615 | 33.69% |
| `TLB` | Trunk leaning backward | 442 | 9.22% |
| `TLL` | Trunk leaning left | 420 | 8.76% |
| `TLR` | Trunk leaning right | 420 | 8.76% |
| **Total** | | **4,794** | **100.00%** |

### Lower-Body Class Distribution (inspected, not modeled for desk webcams)

| Class Code | Count |
|---|---:|
| `LAP` | 1,153 |
| `LWA` | 1,030 |
| `LCS` | 631 |
| `LCL` | 609 |
| `LCR` | 571 |
| `LLR` | 419 |
| `LLL` | 381 |

## 3. Per-Subject Upper-Body Counts & Split Assignment

| Subject | TUP | TLF | TLB | TLL | TLR | Total | Split |
|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | 203 | 163 | 54 | 60 | 60 | 540 | Train |
| 2 | 236 | 142 | 12 | 30 | 30 | 450 | Train |
| 3 | 169 | 240 | 11 | 30 | 30 | 480 | Train |
| 4 | 168 | 205 | 47 | 30 | 30 | 480 | Train |
| 5 | 141 | 243 | 0 | 30 | 30 | 444 | Train |
| 6 | 131 | 279 | 10 | 30 | 30 | 480 | Train |
| 7 | 50 | 144 | 46 | 30 | 30 | 300 | Validation |
| 8 | 61 | 148 | 1 | 30 | 30 | 270 | Train |
| 9 | 107 | 62 | 41 | 30 | 30 | 270 | Train |
| 10 | 95 | 38 | 77 | 30 | 30 | 270 | Validation |
| 11 | 108 | 94 | 8 | 30 | 30 | 270 | Train |
| 12 | 91 | 60 | 59 | 30 | 30 | 270 | Test |
| 13 | 55 | 79 | 76 | 30 | 30 | 270 | Test |

- **Train (9 subjects)**: 3,684 raw frames (7,368 after horizontal mirror augmentation applied only to training).
- **Validation (2 subjects: 7, 10)**: 570 frames.
- **Test (2 subjects: 12, 13)**: 540 frames.
- **Leakage check**: Verified programmatically in `ml/train.py` (`assert` zero subject overlap across all three splits).

## 4. Data Format & Coordinate Verification

Verified programmatically on `data.csv`:
- All 33 MediaPipe Pose landmarks are stored as `x, y, z` world coordinates centered near the hip midpoint (origin distance `0.0014`–`0.0041` m on first 500 rows).
- Mean 3D shoulder width is `0.3214` m (`0.2795`–`0.3530` m).
- Negative `y` points upward (mean upright nose `y` is well above hip origin).
- Negative `z` points toward the camera.

Mean observed geometry per upper-body class:

| Class | Sagittal Lean (°) | Lateral Tilt (°) | Head-Forward (TL) | Shoulder Roll (°) | Ear–Shoulder Ratio |
|---|---:|---:|---:|---:|---:|
| `TUP` | +0.67° | +3.11° | -0.653 | +9.59° | 0.226 |
| `TLF` | +28.09° | +3.74° | -0.684 | +8.00° | 0.144 |
| `TLB` | -17.11° | +2.25° | -0.581 | +10.05° | 0.229 |
| `TLL` | +5.44° | +36.72° | -0.570 | +29.20° | 0.173 |
| `TLR` | +7.02° | -31.24° | -0.571 | -8.75° | 0.149 |

## 5. Preprocessing & Feature Extraction Methodology

1. Select 7 upper-body landmarks reliably observable/estimated from a desktop webcam: `nose (0)`, `left_ear (7)`, `right_ear (8)`, `left_shoulder (11)`, `right_shoulder (12)`, `left_hip (23)`, `right_hip (24)`.
2. Subtract `hip_mid = (left_hip + right_hip) / 2` so origin is `(0, 0, 0)`.
3. Divide all coordinates by `torso_len = ||shoulder_mid - hip_mid||_3D` (with degenerate fallback to `1.4 * shoulder_width`).
4. Append 13 interpretable geometric features: `trunk_sagittal_norm`, `trunk_lateral_norm`, `trunk_total_tilt_norm`, `head_forward_ratio`, `head_lateral_ratio`, `head_vertical_ratio`, `shoulder_roll_norm`, `ear_shoulder_ratio`, `head_pitch_norm`, `head_roll_norm`, `shoulder_yaw_norm`, `shoulder_width_ratio`, and `neck_torso_align_cos`.
5. Total vector length: **34 features** (`float32`).
6. Training-only augmentation: horizontal mirror flip (swapping L/R joints and `TLL <-> TLR`) followed by Gaussian 3D pose jitter (`sigma = 0.008 m`) to simulate MediaPipe Pose Lite webcam noise.
7. Standardize features with `StandardScaler` fit **strictly on the training split**.
8. Balance training loss with scikit-learn `compute_class_weight("balanced")` and label smoothing (`0.03`).

## 6. Known Biases (Verified)

- **Systematic upright shoulder roll**: Across all 13 subjects in `TUP` frames, `shoulder_roll` averages **+9.59° ± 2.78°** (range per subject: `+6.22°` to `+12.10°`), whereas `hip_roll` averages **+2.07° ± 5.24°**. This indicates a consistent camera/perspective asymmetry in the original recording setup.
- **Class imbalance**: `TLF` (1,897) and `TUP` (1,615) dominate `TLB` (442), `TLL` (420), and `TLR` (420). Subject 5 has 0 `TLB` frames and Subject 8 has 1 `TLB` frame.
- **Left/right coordinate orientation**: In unmirrored MediaPipe coordinates, anatomical left lean (`TLL`) corresponds to `+x` and anatomical right lean (`TLR`) corresponds to `-x`.

## 7. Limitations

- Small participant pool (13 individuals) recorded in home environments.
- Keypoints were extracted with MediaPipe Pose Heavy, whereas real-time browser inference uses MediaPipe Pose Lite for speed (minor landmark variance may occur).
- No raw video is included, so original RGB lighting, occlusion, chair design, and demographic distribution cannot be independently verified.
- Lower-body posture labels exist in the CSV but are not modeled for desktop webcam use because legs under a desk are typically occluded.

## 8. Ethical Considerations

- The dataset excludes raw images and videos to protect participant privacy.
- Because the cohort is small and lacks demographic metadata (age, body habitus, disability/mobility considerations), predictions should be treated as general educational posture cues rather than universal biomechanical standards.

## 9. Attribution

> D. Carneros-Prado, L. Cabañero-Gómez, E. Johnson, I. González, J. Fontecha and R. Hervás, *"A Comparison Between Multilayer Perceptrons and Kolmogorov-Arnold Networks for Multi-Task Classification in Sitting Posture Recognition,"* in **IEEE Access**, vol. 12, pp. 180198–180209, 2024, doi: `10.1109/ACCESS.2024.3510034`. Dataset: `https://doi.org/10.5281/zenodo.14230872` (CC-BY-4.0).
