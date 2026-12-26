"""Shared 34-feature upper-body extractor (matches src/utils/features.ts line-for-line)."""

import math
import numpy as np

# 7 upper-body landmarks visible/estimated reliably from a desktop webcam
UPPER_JOINTS = [
    ("nose", 0),
    ("left_ear", 7),
    ("right_ear", 8),
    ("left_shoulder", 11),
    ("right_shoulder", 12),
    ("left_hip", 23),
    ("right_hip", 24),
]

JOINT_NAMES = [name for name, _ in UPPER_JOINTS]
JOINT_INDICES = [idx for _, idx in UPPER_JOINTS]

CLASSES = ["TUP", "TLF", "TLB", "TLL", "TLR"]
CLASS_LABELS = {
    "TUP": "Upright",
    "TLF": "Forward lean",
    "TLB": "Backward lean",
    "TLL": "Left lean",
    "TLR": "Right lean",
}

GEO_FEATURE_NAMES = [
    "trunk_sagittal_norm",
    "trunk_lateral_norm",
    "trunk_total_tilt_norm",
    "head_forward_ratio",
    "head_lateral_ratio",
    "head_vertical_ratio",
    "shoulder_roll_norm",
    "ear_shoulder_ratio",
    # v2 biomechanical geometry features
    "head_pitch_norm",
    "head_roll_norm",
    "shoulder_yaw_norm",
    "shoulder_width_ratio",
    "neck_torso_align_cos",
]

FEATURE_NAMES = [f"{j}_{ax}" for j in JOINT_NAMES for ax in ("x", "y", "z")] + GEO_FEATURE_NAMES
NUM_FEATURES = len(FEATURE_NAMES)  # 21 + 13 = 34

# pairs to swap when mirroring left <-> right
MIRROR_JOINT_PAIRS = [(1, 2), (3, 4), (5, 6)]


def extract_from_joints(pts):
    """
    pts: np.ndarray shape (7, 3) for UPPER_JOINTS in MediaPipe world coords.
    Returns 34-dim float32 feature vector.
    """
    pts = np.asarray(pts, dtype=np.float32).copy()
    nose, le, re, ls, rs, lh, rh = pts

    # center on hip midpoint (matches MediaPipe worldLandmarks origin)
    hip_mid = (lh + rh) * 0.5
    pts -= hip_mid
    nose, le, re, ls, rs, lh, rh = pts

    sh_mid = (ls + rs) * 0.5
    ear_mid = (le + re) * 0.5
    spine = sh_mid  # hip_mid is (0, 0, 0)

    torso_len = float(np.linalg.norm(spine))
    if torso_len < 1e-4:
        torso_len = float(np.linalg.norm(ls - rs)) * 1.4
    if torso_len < 1e-4:
        torso_len = 1.0

    pts_norm = pts / torso_len

    # v1 geometric features (MediaPipe: -y is up, -z is toward camera)
    sag_deg = math.degrees(math.atan2(-float(spine[2]), -float(spine[1]) + 1e-6))
    lat_deg = math.degrees(math.atan2(float(spine[0]), -float(spine[1]) + 1e-6))
    cos_t = max(-1.0, min(1.0, -float(spine[1]) / torso_len))
    total_tilt_deg = math.degrees(math.acos(cos_t))

    head_fwd = float(nose[2] - sh_mid[2]) / torso_len
    head_lat = float(nose[0] - sh_mid[0]) / torso_len
    head_vert = -float(nose[1] - sh_mid[1]) / torso_len
    sh_roll_deg = math.degrees(math.atan2(float(ls[1] - rs[1]), float(ls[0] - rs[0]) + 1e-6))
    ear_sh = -float(ear_mid[1] - sh_mid[1]) / torso_len

    # v2 biomechanical features
    neck_vec = nose - sh_mid
    neck_len = float(np.linalg.norm(neck_vec))
    if neck_len < 1e-4:
        neck_len = 1.0

    head_pitch_deg = math.degrees(math.atan2(-float(neck_vec[2]), -float(neck_vec[1]) + 1e-6))
    head_roll_deg = math.degrees(math.atan2(float(le[1] - re[1]), float(le[0] - re[0]) + 1e-6))
    sh_yaw_deg = math.degrees(math.atan2(float(ls[2] - rs[2]), float(ls[0] - rs[0]) + 1e-6))
    sh_width_ratio = float(np.linalg.norm(ls - rs)) / torso_len
    neck_torso_cos = float(np.dot(spine / torso_len, neck_vec / neck_len))

    geo = np.array(
        [
            sag_deg / 90.0,
            lat_deg / 90.0,
            total_tilt_deg / 90.0,
            head_fwd,
            head_lat,
            head_vert,
            sh_roll_deg / 90.0,
            ear_sh,
            head_pitch_deg / 90.0,
            head_roll_deg / 90.0,
            sh_yaw_deg / 90.0,
            sh_width_ratio,
            neck_torso_cos,
        ],
        dtype=np.float32,
    )
    return np.concatenate([pts_norm.reshape(-1), geo]).astype(np.float32)


def df_to_joints(df):
    """Extract shape (N, 7, 3) array from MultiPosture DataFrame."""
    cols = [f"{j}_{ax}" for j in JOINT_NAMES for ax in ("x", "y", "z")]
    arr = df[cols].to_numpy(dtype=np.float32)
    return arr.reshape(len(df), len(JOINT_NAMES), 3)


def build_feature_matrix(joints):
    """Build (N, 34) matrix from (N, 7, 3) joint arrays."""
    return np.stack([extract_from_joints(p) for p in joints], axis=0)


def mirror_joints_and_labels(joints, labels):
    """Flip horizontally across x=0 and swap left/right joints + TLL<->TLR."""
    mir = joints.copy()
    mir[:, :, 0] *= -1.0
    for a, b in MIRROR_JOINT_PAIRS:
        tmp = mir[:, a, :].copy()
        mir[:, a, :] = mir[:, b, :]
        mir[:, b, :] = tmp

    y_mir = np.array(labels, copy=True)
    idx_l = CLASSES.index("TLL")
    idx_r = CLASSES.index("TLR")
    mask_l = y_mir == idx_l
    mask_r = y_mir == idx_r
    y_mir[mask_l] = idx_r
    y_mir[mask_r] = idx_l
    return mir, y_mir


def add_pose_jitter(joints, labels, sigma=0.008, copies=1, seed=42):
    """Add small Gaussian 3D noise to simulate MediaPipe Lite landmark jitter (train only)."""
    rng = np.random.default_rng(seed)
    j_list = [joints]
    y_list = [labels]
    for _ in range(copies):
        noise = rng.normal(0.0, sigma, size=joints.shape).astype(np.float32)
        j_list.append(joints + noise)
        y_list.append(labels.copy())
    return np.concatenate(j_list, axis=0), np.concatenate(y_list, axis=0)
