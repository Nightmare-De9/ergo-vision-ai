"""Train and export ErgoVision v2 posture classifier (34 features, mirror + jitter aug)."""

import hashlib
import json
import os
import sys
import warnings

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
warnings.filterwarnings("ignore")

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import tensorflow as tf
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import GroupKFold
from sklearn.preprocessing import StandardScaler, label_binarize
from sklearn.utils.class_weight import compute_class_weight

sys.path.insert(0, os.path.dirname(__file__))
from src.features import (
    CLASSES,
    CLASS_LABELS,
    FEATURE_NAMES,
    GEO_FEATURE_NAMES,
    JOINT_INDICES,
    JOINT_NAMES,
    NUM_FEATURES,
    add_pose_jitter,
    build_feature_matrix,
    df_to_joints,
    mirror_joints_and_labels,
)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA_CSV = os.path.join(ROOT, "ml", "data", "data.csv")
MODEL_DIR = os.path.join(ROOT, "ml", "models")
PUBLIC_MODEL_DIR = os.path.join(ROOT, "public", "models")
REPORTS_DIR = os.path.join(ROOT, "reports")

# strict subject-independent split (zero person overlap between sets)
TRAIN_SUBJ = [1, 2, 3, 4, 5, 6, 8, 9, 11]
VAL_SUBJ = [7, 10]
TEST_SUBJ = [12, 13]
SEED = 42


def set_seeds(seed=SEED):
    np.random.seed(seed)
    tf.random.set_seed(seed)


def md5_file(path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def build_v2_mlp(in_dim, num_classes=len(CLASSES), lr=1.2e-3, label_smoothing=0.03):
    reg = tf.keras.regularizers.l2(1e-4)
    model = tf.keras.Sequential(
        [
            tf.keras.layers.Input(shape=(in_dim,), name="pose_features"),
            tf.keras.layers.Dense(96, activation="relu", kernel_regularizer=reg, name="dense_1"),
            tf.keras.layers.Dropout(0.25, name="drop_1"),
            tf.keras.layers.Dense(48, activation="relu", kernel_regularizer=reg, name="dense_2"),
            tf.keras.layers.Dropout(0.20, name="drop_2"),
            tf.keras.layers.Dense(24, activation="relu", kernel_regularizer=reg, name="dense_3"),
            tf.keras.layers.Dense(num_classes, activation="softmax", name="posture_probs"),
        ],
        name="ergovision_upper_mlp_v2",
    )
    loss_fn = tf.keras.losses.CategoricalCrossentropy(label_smoothing=label_smoothing)
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=lr),
        loss=loss_fn,
        metrics=["accuracy"],
    )
    return model


def build_v1_mlp(in_dim, num_classes=len(CLASSES), lr=1.5e-3):
    model = tf.keras.Sequential(
        [
            tf.keras.layers.Input(shape=(in_dim,), name="pose_features"),
            tf.keras.layers.Dense(64, activation="relu", name="dense_1"),
            tf.keras.layers.Dropout(0.25, name="drop_1"),
            tf.keras.layers.Dense(32, activation="relu", name="dense_2"),
            tf.keras.layers.Dropout(0.15, name="drop_2"),
            tf.keras.layers.Dense(num_classes, activation="softmax", name="posture_probs"),
        ],
        name="ergovision_upper_mlp_v1",
    )
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=lr),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    return model


def eval_preds(y_true, probs):
    y_pred = np.argmax(probs, axis=1)
    y_bin = label_binarize(y_true, classes=list(range(len(CLASSES))))
    try:
        roc_macro = float(roc_auc_score(y_bin, probs, average="macro", multi_class="ovr"))
        roc_per_class = {
            CLASSES[i]: round(float(roc_auc_score(y_bin[:, i], probs[:, i])), 4)
            for i in range(len(CLASSES))
        }
    except ValueError:
        roc_macro = None
        roc_per_class = {}

    report = classification_report(
        y_true, y_pred, target_names=CLASSES, output_dict=True, zero_division=0
    )
    cm = confusion_matrix(y_true, y_pred, labels=list(range(len(CLASSES))))

    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision_macro": round(float(precision_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "recall_macro": round(float(recall_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "f1_macro": round(float(f1_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "f1_weighted": round(float(f1_score(y_true, y_pred, average="weighted", zero_division=0)), 4),
        "roc_auc_macro_ovr": round(roc_macro, 4) if roc_macro is not None else None,
        "roc_auc_per_class": roc_per_class,
        "per_class": {
            c: {
                "precision": round(float(report[c]["precision"]), 4),
                "recall": round(float(report[c]["recall"]), 4),
                "f1": round(float(report[c]["f1-score"]), 4),
                "support": int(report[c]["support"]),
            }
            for c in CLASSES
        },
        "confusion_matrix": cm.tolist(),
    }


def export_browser_json(model, scaler, out_path, meta):
    """Dump exact Dense weights + scaler params for sub-ms pure-TS inference."""
    layers = []
    for layer in model.layers:
        if isinstance(layer, tf.keras.layers.Dense):
            w, b = layer.get_weights()
            layers.append(
                {
                    "name": layer.name,
                    "activation": layer.activation.__name__,
                    "units": int(b.shape[0]),
                    "weights": np.round(w, 6).tolist(),
                    "bias": np.round(b, 6).tolist(),
                }
            )
    payload = {
        "format": "ergovision-mlp-v2",
        "modelName": "ergovision_upper_mlp_v2",
        "classes": CLASSES,
        "classLabels": CLASS_LABELS,
        "jointNames": JOINT_NAMES,
        "jointIndices": JOINT_INDICES,
        "featureNames": FEATURE_NAMES,
        "geoFeatureNames": GEO_FEATURE_NAMES,
        "numFeatures": NUM_FEATURES,
        "scaler": {
            "mean": np.round(scaler.mean_, 6).tolist(),
            "scale": np.round(scaler.scale_, 6).tolist(),
        },
        "layers": layers,
        "meta": meta,
    }
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(payload, f)
    return os.path.getsize(out_path)


def plot_confusion_matrix(cm, out_path, title):
    fig, ax = plt.subplots(figsize=(6.2, 5.2), dpi=160)
    fig.patch.set_facecolor("#F6F4EF")
    ax.set_facecolor("#F6F4EF")

    cm_arr = np.array(cm, dtype=float)
    row_sums = cm_arr.sum(axis=1, keepdims=True)
    cm_norm = np.divide(cm_arr, row_sums, out=np.zeros_like(cm_arr), where=row_sums != 0)

    im = ax.imshow(cm_norm, cmap="Greys", vmin=0.0, vmax=1.0)
    ax.set_xticks(range(len(CLASSES)))
    ax.set_yticks(range(len(CLASSES)))
    ax.set_xticklabels(CLASSES, fontsize=10, fontweight="bold", color="#111111")
    ax.set_yticklabels(CLASSES, fontsize=10, fontweight="bold", color="#111111")
    ax.set_xlabel("Predicted Posture Class", fontsize=10, labelpad=10, color="#111111")
    ax.set_ylabel("True Posture Class", fontsize=10, labelpad=10, color="#111111")
    ax.set_title(title, fontsize=12, fontweight="bold", pad=14, color="#111111")

    for i in range(len(CLASSES)):
        for j in range(len(CLASSES)):
            cnt = int(cm_arr[i, j])
            pct = cm_norm[i, j] * 100
            color = "#F6F4EF" if cm_norm[i, j] > 0.55 else "#111111"
            ax.text(j, i, f"{cnt}\n({pct:.0f}%)", ha="center", va="center", color=color, fontsize=8.5)

    for spine in ax.spines.values():
        spine.set_color("#111111")
        spine.set_linewidth(0.8)

    cbar = fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    cbar.set_label("Row-normalized recall", fontsize=8.5, color="#333333")
    fig.tight_layout()
    fig.savefig(out_path, facecolor=fig.get_facecolor())
    plt.close(fig)


def plot_training_curves(hist, out_path):
    epochs = range(1, len(hist["loss"]) + 1)
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(9.6, 3.8), dpi=160)
    fig.patch.set_facecolor("#F6F4EF")

    for ax in (ax1, ax2):
        ax.set_facecolor("#F6F4EF")
        ax.grid(True, linestyle="-", linewidth=0.4, color="#CFCBC2")
        ax.spines["top"].set_visible(False)
        ax.spines["right"].set_visible(False)
        ax.spines["left"].set_color("#111111")
        ax.spines["bottom"].set_color("#111111")

    ax1.plot(epochs, hist["loss"], label="Train loss", color="#111111", linewidth=1.8)
    ax1.plot(epochs, hist["val_loss"], label="Val loss", color="#E84B1B", linewidth=1.8, linestyle="--")
    ax1.set_title("Label-Smoothed Cross-Entropy Loss", fontsize=11, fontweight="bold", color="#111111")
    ax1.set_xlabel("Epoch", fontsize=9)
    ax1.set_ylabel("Loss", fontsize=9)
    ax1.legend(frameon=False, fontsize=8.5)

    ax2.plot(epochs, hist["accuracy"], label="Train acc", color="#111111", linewidth=1.8)
    ax2.plot(epochs, hist["val_accuracy"], label="Val acc", color="#E84B1B", linewidth=1.8, linestyle="--")
    ax2.set_title("Classification Accuracy", fontsize=11, fontweight="bold", color="#111111")
    ax2.set_xlabel("Epoch", fontsize=9)
    ax2.set_ylabel("Accuracy", fontsize=9)
    ax2.set_ylim(0.5, 1.02)
    ax2.legend(frameon=False, fontsize=8.5)

    fig.tight_layout()
    fig.savefig(out_path, facecolor=fig.get_facecolor())
    plt.close(fig)


def compute_dataset_stats(df, joints):
    ub_counts = {c: int((df["upperbody_label"] == c).sum()) for c in CLASSES}
    lb_counts = {str(k): int(v) for k, v in df["lowerbody_label"].value_counts().to_dict().items()}

    per_subject = []
    for s, g in df.groupby("subject"):
        row = {"subject": int(s), "total": int(len(g))}
        for c in CLASSES:
            row[c] = int((g["upperbody_label"] == c).sum())
        row["split"] = (
            "train" if int(s) in TRAIN_SUBJ else ("val" if int(s) in VAL_SUBJ else "test")
        )
        per_subject.append(row)

    tup = df[df["upperbody_label"] == "TUP"]
    ls = tup[["left_shoulder_x", "left_shoulder_y", "left_shoulder_z"]].values
    rs = tup[["right_shoulder_x", "right_shoulder_y", "right_shoulder_z"]].values
    lh = tup[["left_hip_x", "left_hip_y", "left_hip_z"]].values
    rh = tup[["right_hip_x", "right_hip_y", "right_hip_z"]].values
    sh_roll = np.degrees(np.arctan2(ls[:, 1] - rs[:, 1], ls[:, 0] - rs[:, 0]))
    hip_roll = np.degrees(np.arctan2(lh[:, 1] - rh[:, 1], lh[:, 0] - rh[:, 0]))

    feats = build_feature_matrix(joints)
    feat_df = pd.DataFrame(feats, columns=FEATURE_NAMES)
    feat_df["label"] = df["upperbody_label"].values
    geo_means = {}
    for c in CLASSES:
        sub = feat_df[feat_df["label"] == c]
        geo_means[c] = {
            "trunk_sagittal_deg": round(float(sub["trunk_sagittal_norm"].mean() * 90.0), 2),
            "trunk_lateral_deg": round(float(sub["trunk_lateral_norm"].mean() * 90.0), 2),
            "trunk_total_tilt_deg": round(float(sub["trunk_total_tilt_norm"].mean() * 90.0), 2),
            "head_forward_ratio": round(float(sub["head_forward_ratio"].mean()), 3),
            "head_pitch_deg": round(float(sub["head_pitch_norm"].mean() * 90.0), 2),
            "shoulder_roll_deg": round(float(sub["shoulder_roll_norm"].mean() * 90.0), 2),
            "ear_shoulder_ratio": round(float(sub["ear_shoulder_ratio"].mean()), 3),
            "neck_torso_align_cos": round(float(sub["neck_torso_align_cos"].mean()), 3),
        }

    return {
        "dataset": "MultiPosture (Zenodo 14230872)",
        "doi": "10.5281/zenodo.14230872",
        "license": "CC-BY-4.0",
        "csv_md5": md5_file(DATA_CSV),
        "total_rows": int(len(df)),
        "usable_rows": int(len(df)),
        "total_columns": int(df.shape[1]),
        "missing_values": int(df.isna().sum().sum()),
        "exact_duplicates": int(len(df) - df.iloc[:, 3:].drop_duplicates().shape[0]),
        "num_subjects": int(df["subject"].nunique()),
        "num_upper_classes": len(CLASSES),
        "num_lower_classes": len(lb_counts),
        "upper_class_distribution": ub_counts,
        "lower_class_distribution": lb_counts,
        "split_counts": {
            "train": int(df["subject"].isin(TRAIN_SUBJ).sum()),
            "val": int(df["subject"].isin(VAL_SUBJ).sum()),
            "test": int(df["subject"].isin(TEST_SUBJ).sum()),
        },
        "split_subjects": {
            "train": TRAIN_SUBJ,
            "val": VAL_SUBJ,
            "test": TEST_SUBJ,
        },
        "per_subject": per_subject,
        "observed_biases": {
            "upright_shoulder_roll_mean_deg": round(float(sh_roll.mean()), 2),
            "upright_shoulder_roll_std_deg": round(float(sh_roll.std()), 2),
            "upright_hip_roll_mean_deg": round(float(hip_roll.mean()), 2),
            "upright_hip_roll_std_deg": round(float(hip_roll.std()), 2),
        },
        "class_geometry_means": geo_means,
    }


def main():
    set_seeds(SEED)
    os.makedirs(MODEL_DIR, exist_ok=True)
    os.makedirs(PUBLIC_MODEL_DIR, exist_ok=True)
    os.makedirs(REPORTS_DIR, exist_ok=True)

    # load the cleaned data
    df = pd.read_csv(DATA_CSV)
    label_to_id = {c: i for i, c in enumerate(CLASSES)}
    y_all = df["upperbody_label"].map(label_to_id).to_numpy(dtype=np.int32)
    subjects = df["subject"].to_numpy(dtype=np.int32)
    joints_all = df_to_joints(df)

    # strict zero-subject-overlap leakage assertions
    assert len(set(TRAIN_SUBJ) & set(VAL_SUBJ)) == 0
    assert len(set(TRAIN_SUBJ) & set(TEST_SUBJ)) == 0
    assert len(set(VAL_SUBJ) & set(TEST_SUBJ)) == 0
    assert set(TRAIN_SUBJ) | set(VAL_SUBJ) | set(TEST_SUBJ) == set(range(1, 14))

    tr_mask = np.isin(subjects, TRAIN_SUBJ)
    va_mask = np.isin(subjects, VAL_SUBJ)
    te_mask = np.isin(subjects, TEST_SUBJ)

    joints_tr, y_tr = joints_all[tr_mask], y_all[tr_mask]
    joints_va, y_va = joints_all[va_mask], y_all[va_mask]
    joints_te, y_te = joints_all[te_mask], y_all[te_mask]

    # augment ONLY training set: mirror flip + gentle Gaussian noise (MediaPipe Lite robustness)
    j_mir, y_mir = mirror_joints_and_labels(joints_tr, y_tr)
    j_tr_mir = np.concatenate([joints_tr, j_mir], axis=0)
    y_tr_mir = np.concatenate([y_tr, y_mir], axis=0)
    j_tr_aug, y_tr_aug = add_pose_jitter(j_tr_mir, y_tr_mir, sigma=0.008, copies=1, seed=SEED)

    X_tr_raw = build_feature_matrix(joints_tr)
    X_tr_mir = build_feature_matrix(j_tr_mir)
    X_tr_aug = build_feature_matrix(j_tr_aug)
    X_va = build_feature_matrix(joints_va)
    X_te = build_feature_matrix(joints_te)

    # create a noisy test copy to benchmark real-world landmark jitter robustness
    rng = np.random.default_rng(SEED + 99)
    X_te_noisy = build_feature_matrix(joints_te + rng.normal(0.0, 0.020, size=joints_te.shape).astype(np.float32))

    # fit scaler ONLY on augmented training set
    scaler = StandardScaler()
    X_tr_aug_s = scaler.fit_transform(X_tr_aug).astype(np.float32)
    X_tr_raw_s = scaler.transform(X_tr_raw).astype(np.float32)
    X_va_s = scaler.transform(X_va).astype(np.float32)
    X_te_s = scaler.transform(X_te).astype(np.float32)
    X_te_noisy_s = scaler.transform(X_te_noisy).astype(np.float32)

    cw_vals = compute_class_weight("balanced", classes=np.arange(len(CLASSES)), y=y_tr_aug)
    class_weight = {i: float(w) for i, w in enumerate(cw_vals)}

    print(f"Split rows -> train: {len(y_tr)} (mirror: {len(y_tr_mir)}, mirror+jitter: {len(y_tr_aug)}), val: {len(y_va)}, test: {len(y_te)}")

    # 1. Classical ML baselines (fit on mirror-augmented train)
    sc_base = StandardScaler()
    X_tr_mir_s = sc_base.fit_transform(X_tr_mir).astype(np.float32)
    X_te_mir_s = sc_base.transform(X_te).astype(np.float32)
    X_te_noisy_mir_s = sc_base.transform(X_te_noisy).astype(np.float32)

    lr_clf = LogisticRegression(max_iter=1200, class_weight="balanced", random_state=SEED)
    lr_clf.fit(X_tr_mir_s, y_tr_mir)
    lr_test = eval_preds(y_te, lr_clf.predict_proba(X_te_mir_s))
    lr_noisy_acc = float(accuracy_score(y_te, np.argmax(lr_clf.predict_proba(X_te_noisy_mir_s), axis=1)))

    rf_clf = RandomForestClassifier(
        n_estimators=250, max_depth=14, class_weight="balanced", random_state=SEED, n_jobs=-1
    )
    rf_clf.fit(X_tr_mir, y_tr_mir)
    rf_test = eval_preds(y_te, rf_clf.predict_proba(X_te))
    rf_noisy_acc = float(accuracy_score(y_te, np.argmax(rf_clf.predict_proba(X_te_noisy), axis=1)))

    # 2. v1 baseline MLP (64->32, mirror-only, no jitter, no L2)
    set_seeds(SEED)
    X_va_mir_s = sc_base.transform(X_va).astype(np.float32)
    cw_mir = compute_class_weight("balanced", classes=np.arange(len(CLASSES)), y=y_tr_mir)
    model_v1 = build_v1_mlp(NUM_FEATURES)
    model_v1.fit(
        X_tr_mir_s, y_tr_mir,
        validation_data=(X_va_mir_s, y_va),
        epochs=60, batch_size=64,
        class_weight={i: float(w) for i, w in enumerate(cw_mir)},
        callbacks=[tf.keras.callbacks.EarlyStopping(patience=10, restore_best_weights=True, monitor="val_loss")],
        verbose=0,
    )
    v1_test = eval_preds(y_te, model_v1.predict(X_te_mir_s, verbose=0))
    v1_noisy_acc = float(accuracy_score(y_te, np.argmax(model_v1.predict(X_te_noisy_mir_s, verbose=0), axis=1)))

    # 3. Primary ErgoVision v2 MLP (96->48->24, L2, Dropout, mirror+jitter, label smoothing)
    y_tr_aug_oh = tf.keras.utils.to_categorical(y_tr_aug, num_classes=len(CLASSES))
    y_va_oh = tf.keras.utils.to_categorical(y_va, num_classes=len(CLASSES))

    set_seeds(SEED)
    model = build_v2_mlp(NUM_FEATURES)
    early_stop = tf.keras.callbacks.EarlyStopping(
        monitor="val_loss", patience=12, restore_best_weights=True
    )
    reduce_lr = tf.keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss", factor=0.5, patience=5, min_lr=1e-4
    )
    hist_obj = model.fit(
        X_tr_aug_s,
        y_tr_aug_oh,
        validation_data=(X_va_s, y_va_oh),
        epochs=90,
        batch_size=64,
        class_weight=class_weight,
        callbacks=[early_stop, reduce_lr],
        verbose=0,
    )

    hist = {k: [round(float(x), 5) for x in v] for k, v in hist_obj.history.items()}
    train_probs = model.predict(X_tr_raw_s, verbose=0)
    val_probs = model.predict(X_va_s, verbose=0)
    test_probs = model.predict(X_te_s, verbose=0)
    noisy_probs = model.predict(X_te_noisy_s, verbose=0)

    train_metrics = eval_preds(y_tr, train_probs)
    val_metrics = eval_preds(y_va, val_probs)
    test_metrics = eval_preds(y_te, test_probs)
    v2_noisy_acc = float(accuracy_score(y_te, np.argmax(noisy_probs, axis=1)))

    print(f"v2 MLP    -> val={val_metrics['accuracy']:.4f}, test={test_metrics['accuracy']:.4f}, f1={test_metrics['f1_macro']:.4f}, noisy_test={v2_noisy_acc:.4f}")
    print(f"v1 MLP    -> test={v1_test['accuracy']:.4f}, f1={v1_test['f1_macro']:.4f}, noisy_test={v1_noisy_acc:.4f}")
    print(f"RF        -> test={rf_test['accuracy']:.4f}, f1={rf_test['f1_macro']:.4f}, noisy_test={rf_noisy_acc:.4f}")
    print(f"LogReg    -> test={lr_test['accuracy']:.4f}, f1={lr_test['f1_macro']:.4f}, noisy_test={lr_noisy_acc:.4f}")

    # 4. 5-fold GroupKFold CV (grouped by subject)
    X_all = build_feature_matrix(joints_all)
    gkf = GroupKFold(n_splits=5)
    cv_folds = []
    for fold, (tr_idx, te_idx) in enumerate(gkf.split(X_all, y_all, groups=subjects), start=1):
        jf_tr, yf_tr = joints_all[tr_idx], y_all[tr_idx]
        jf_m, yf_m = mirror_joints_and_labels(jf_tr, yf_tr)
        jf_comb = np.concatenate([jf_tr, jf_m], axis=0)
        yf_comb = np.concatenate([yf_tr, yf_m], axis=0)
        jf_aug, yf_aug = add_pose_jitter(jf_comb, yf_comb, sigma=0.008, copies=1, seed=SEED + fold)

        Xf_tr = build_feature_matrix(jf_aug)
        Xf_te = X_all[te_idx]
        yf_te = y_all[te_idx]

        sc = StandardScaler()
        Xf_tr_s = sc.fit_transform(Xf_tr).astype(np.float32)
        Xf_te_s = sc.transform(Xf_te).astype(np.float32)
        cw = compute_class_weight("balanced", classes=np.arange(len(CLASSES)), y=yf_aug)
        yf_oh = tf.keras.utils.to_categorical(yf_aug, num_classes=len(CLASSES))

        set_seeds(SEED + fold)
        m = build_v2_mlp(NUM_FEATURES)
        m.fit(
            Xf_tr_s, yf_oh,
            epochs=30, batch_size=64,
            class_weight={i: float(w) for i, w in enumerate(cw)},
            verbose=0,
        )
        p = m.predict(Xf_te_s, verbose=0)
        yp = np.argmax(p, axis=1)
        acc = float(accuracy_score(yf_te, yp))
        f1m = float(f1_score(yf_te, yp, average="macro", zero_division=0))
        te_subjs = sorted(int(s) for s in np.unique(subjects[te_idx]))
        cv_folds.append(
            {
                "fold": fold,
                "test_subjects": te_subjs,
                "samples": int(len(yf_te)),
                "accuracy": round(acc, 4),
                "f1_macro": round(f1m, 4),
            }
        )
        print(f"  CV fold {fold} (subjs {te_subjs}): acc={acc:.4f}, f1={f1m:.4f}")

    cv_acc_mean = float(np.mean([f["accuracy"] for f in cv_folds]))
    cv_acc_std = float(np.std([f["accuracy"] for f in cv_folds]))
    cv_f1_mean = float(np.mean([f["f1_macro"] for f in cv_folds]))
    cv_f1_std = float(np.std([f["f1_macro"] for f in cv_folds]))
    print(f"5-fold GroupKFold CV -> acc={cv_acc_mean:.4f} ± {cv_acc_std:.4f}, f1={cv_f1_mean:.4f} ± {cv_f1_std:.4f}")

    # 5. Export Keras, TFLite (LiteRT), and browser JSON
    keras_path = os.path.join(MODEL_DIR, "ergovision_upper.keras")
    tflite_path = os.path.join(MODEL_DIR, "ergovision_upper.tflite")
    json_path = os.path.join(PUBLIC_MODEL_DIR, "ergovision_upper.json")
    model_json_copy = os.path.join(MODEL_DIR, "ergovision_upper.json")

    model.save(keras_path)
    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    tflite_bytes = converter.convert()
    with open(tflite_path, "wb") as f:
        f.write(tflite_bytes)

    num_params = int(model.count_params())
    meta = {
        "architecture": "Dense(96, relu, L2) -> Dropout(0.25) -> Dense(48, relu, L2) -> Dropout(0.20) -> Dense(24, relu) -> Dense(5, softmax)",
        "totalParams": num_params,
        "framework": f"TensorFlow {tf.__version__}",
        "dataset": "MultiPosture (Zenodo 14230872, CC-BY-4.0)",
        "split": {"trainSubjects": TRAIN_SUBJ, "valSubjects": VAL_SUBJ, "testSubjects": TEST_SUBJ},
        "augmentation": "horizontal mirror flip + Gaussian 3D jitter (sigma=0.008) on train only",
        "labelSmoothing": 0.03,
        "epochsTrained": len(hist["loss"]),
        "testAccuracy": test_metrics["accuracy"],
        "testF1Macro": test_metrics["f1_macro"],
        "testRocAuc": test_metrics["roc_auc_macro_ovr"],
        "noisyTestAccuracy": round(v2_noisy_acc, 4),
        "cvAccuracyMean": round(cv_acc_mean, 4),
        "cvAccuracyStd": round(cv_acc_std, 4),
    }
    json_size = export_browser_json(model, scaler, json_path, meta)
    export_browser_json(model, scaler, model_json_copy, meta)

    ds_stats = compute_dataset_stats(df, joints_all)
    with open(os.path.join(REPORTS_DIR, "dataset_stats.json"), "w", encoding="utf-8") as f:
        json.dump(ds_stats, f, indent=2)

    training_report = {
        "model_name": "ergovision_upper_mlp_v2",
        "architecture": {
            "layers": [
                {"type": "Input", "shape": [NUM_FEATURES]},
                {"type": "Dense", "units": 96, "activation": "relu", "l2": 1e-4},
                {"type": "Dropout", "rate": 0.25},
                {"type": "Dense", "units": 48, "activation": "relu", "l2": 1e-4},
                {"type": "Dropout", "rate": 0.20},
                {"type": "Dense", "units": 24, "activation": "relu", "l2": 1e-4},
                {"type": "Dense", "units": len(CLASSES), "activation": "softmax"},
            ],
            "total_params": num_params,
            "optimizer": "Adam (initial lr=0.0012, ReduceLROnPlateau)",
            "loss": "categorical_crossentropy (label_smoothing=0.03)",
            "augmentation": "horizontal mirror + Gaussian 3D jitter (sigma=0.008)",
            "batch_size": 64,
            "epochs_trained": len(hist["loss"]),
            "early_stopping_patience": 12,
            "seed": SEED,
        },
        "artifacts": {
            "keras_bytes": os.path.getsize(keras_path),
            "tflite_bytes": len(tflite_bytes),
            "browser_json_bytes": json_size,
        },
        "classes": CLASSES,
        "class_labels": CLASS_LABELS,
        "feature_names": FEATURE_NAMES,
        "geo_feature_names": GEO_FEATURE_NAMES,
        "split": {
            "strategy": "subject-independent group split (zero person overlap)",
            "train_subjects": TRAIN_SUBJ,
            "val_subjects": VAL_SUBJ,
            "test_subjects": TEST_SUBJ,
            "train_samples_raw": int(len(y_tr)),
            "train_samples_augmented": int(len(y_tr_aug)),
            "val_samples": int(len(y_va)),
            "test_samples": int(len(y_te)),
            "leakage_check_passed": True,
        },
        "metrics": {
            "train_raw": train_metrics,
            "val": val_metrics,
            "test": test_metrics,
        },
        "robustness_noisy_test": {
            "noise_sigma_meters": 0.02,
            "logistic_regression": round(lr_noisy_acc, 4),
            "random_forest": round(rf_noisy_acc, 4),
            "mlp_v1_mirror_only": round(v1_noisy_acc, 4),
            "ergovision_mlp_v2": round(v2_noisy_acc, 4),
        },
        "baselines_test": {
            "logistic_regression": {
                "accuracy": lr_test["accuracy"],
                "precision_macro": lr_test["precision_macro"],
                "recall_macro": lr_test["recall_macro"],
                "f1_macro": lr_test["f1_macro"],
                "roc_auc_macro_ovr": lr_test["roc_auc_macro_ovr"],
            },
            "random_forest": {
                "accuracy": rf_test["accuracy"],
                "precision_macro": rf_test["precision_macro"],
                "recall_macro": rf_test["recall_macro"],
                "f1_macro": rf_test["f1_macro"],
                "roc_auc_macro_ovr": rf_test["roc_auc_macro_ovr"],
            },
            "mlp_v1_baseline": {
                "accuracy": v1_test["accuracy"],
                "precision_macro": v1_test["precision_macro"],
                "recall_macro": v1_test["recall_macro"],
                "f1_macro": v1_test["f1_macro"],
                "roc_auc_macro_ovr": v1_test["roc_auc_macro_ovr"],
            },
            "ergovision_mlp_v2": {
                "accuracy": test_metrics["accuracy"],
                "precision_macro": test_metrics["precision_macro"],
                "recall_macro": test_metrics["recall_macro"],
                "f1_macro": test_metrics["f1_macro"],
                "roc_auc_macro_ovr": test_metrics["roc_auc_macro_ovr"],
            },
        },
        "group_kfold_cv": {
            "n_splits": 5,
            "folds": cv_folds,
            "accuracy_mean": round(cv_acc_mean, 4),
            "accuracy_std": round(cv_acc_std, 4),
            "f1_macro_mean": round(cv_f1_mean, 4),
            "f1_macro_std": round(cv_f1_std, 4),
        },
        "training_history": hist,
    }
    with open(os.path.join(REPORTS_DIR, "training_metrics.json"), "w", encoding="utf-8") as f:
        json.dump(training_report, f, indent=2)

    plot_confusion_matrix(
        test_metrics["confusion_matrix"],
        os.path.join(REPORTS_DIR, "confusion_matrix.png"),
        "v2 Test Confusion Matrix (Subjects 12 & 13, n=540)",
    )
    plot_training_curves(hist, os.path.join(REPORTS_DIR, "training_curves.png"))
    print(f"Saved v2 artifacts -> keras: {os.path.getsize(keras_path)}B, tflite: {len(tflite_bytes)}B, json: {json_size}B")


if __name__ == "__main__":
    main()
