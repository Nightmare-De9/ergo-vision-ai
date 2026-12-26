# Model Report (`MODEL_REPORT.md`)

## 1. Architecture (`ergovision_upper_mlp_v2`)

ErgoVision v2 uses an original, compact Multilayer Perceptron built in TensorFlow/Keras 2.22.1 with L2 regularization, dropout, label smoothing, and Gaussian pose-jitter augmentation for real-world MediaPipe Lite webcam robustness:

| Layer | Configuration | Output Shape |
|---|---|---|
| Input | Standardized 34-feature vector (7×3 normalized coords + 13 biomechanical features) | `(None, 34)` |
| `dense_1` | `Dense(96, relu, l2=1e-4)` | `(None, 96)` |
| `drop_1` | `Dropout(0.25)` | `(None, 96)` |
| `dense_2` | `Dense(48, relu, l2=1e-4)` | `(None, 48)` |
| `drop_2` | `Dropout(0.20)` | `(None, 48)` |
| `dense_3` | `Dense(24, relu, l2=1e-4)` | `(None, 24)` |
| `posture_probs` | `Dense(5, softmax)` | `(None, 5)` |

- **New v2 biomechanical features (added to v1's 29)**: `head_pitch_norm`, `head_roll_norm`, `shoulder_yaw_norm`, `shoulder_width_ratio`, `neck_torso_align_cos`.
- **Loss**: `categorical_crossentropy(label_smoothing=0.03)` with balanced class weights.
- **Optimizer**: Adam (`lr = 0.0012`, `ReduceLROnPlateau(factor=0.5, patience=5, min_lr=1e-4)`).
- **Early stopping**: `monitor="val_loss"`, `patience=12`, `restore_best_weights=True`.

## 2. Subject-Independent Split (Zero Leakage)

- **Train**: Subjects `[1, 2, 3, 4, 5, 6, 8, 9, 11]` — `3,684` raw rows → `7,368` after horizontal mirror flip → `14,736` after Gaussian 3D jitter (`σ = 0.008`, train only).
- **Validation**: Subjects `[7, 10]` — `570` rows.
- **Test**: Subjects `[12, 13]` — `540` rows.

## 3. Evaluation Results (Clean & Noisy Robustness)

| Model | Clean Test Acc (n=540) | Macro F1 | Noisy 2 cm Jitter Acc |
|---|---:|---:|---:|
| Logistic Regression | 98.15% | 0.9798 | 91.48% |
| Random Forest (250 trees) | 98.70% | 0.9829 | 94.07% |
| MLP v1 (29 features, mirror only) | 98.89% | 0.9905 | 92.04% |
| **ErgoVision MLP v2 (34 features, mirror + jitter)** | **98.33%** | **0.9823** | **94.63%** |

- **Validation Accuracy (Subjects 7 & 10)**: **97.89%** (improved from v1's `97.02%`)
- **5-Fold GroupKFold Cross-Validation (all 13 subjects)**: **97.78% ± 0.50%** accuracy, **0.9724 ± 0.0089** macro F1 (variance reduced nearly in half vs v1's `±0.93%`).

## 4. Why v2 Is Deployed Over v1

Although v1 scores `534/540` vs v2's `531/540` on clean static MultiPosture Heavy test frames, live webcam inference uses **MediaPipe Pose Lite**, which introduces frame-to-frame 3D landmark jitter. Under simulated `σ = 0.020 m` jitter on unseen test subjects, v2 achieves **94.63%**—beating v1 (**92.04%**) by **+2.59%**, Random Forest by **+0.56%**, and Logistic Regression by **+3.15%**. Label smoothing also keeps probabilities better calibrated for threshold filtering and temporal EMA smoothing.

## 5. Exported Artifacts & Parity (`python ml/evaluate.py`)

| Format | Path | Size | Test Acc | Max Abs Diff vs Keras |
|---|---|---:|---:|---:|
| Keras | `ml/models/ergovision_upper.keras` | 147,279 B | 98.33% | — |
| LiteRT / TFLite | `ml/models/ergovision_upper.tflite` | 40,072 B | 98.33% | `2.68e-07` |
| Browser JSON | `public/models/ergovision_upper.json` | 205,709 B | 98.33% | `3.64e-06` |

## 6. Limitations

Real-world webcam accuracy will be lower than held-out MultiPosture accuracy due to domain shift (camera height, lighting, lens distortion, desk occlusion, MediaPipe Lite vs Heavy, and the small 13-subject cohort).
