"""Verify saved Keras, TFLite, and browser JSON models produce identical outputs."""

import json
import os
import sys
import numpy as np
import pandas as pd
import tensorflow as tf

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
sys.path.insert(0, os.path.dirname(__file__))
from src.features import CLASSES, build_feature_matrix, df_to_joints

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA_CSV = os.path.join(ROOT, "ml", "data", "data.csv")
KERAS_PATH = os.path.join(ROOT, "ml", "models", "ergovision_upper.keras")
TFLITE_PATH = os.path.join(ROOT, "ml", "models", "ergovision_upper.tflite")
JSON_PATH = os.path.join(ROOT, "public", "models", "ergovision_upper.json")


def json_forward(x_raw, spec):
    mean = np.array(spec["scaler"]["mean"], dtype=np.float32)
    scale = np.array(spec["scaler"]["scale"], dtype=np.float32)
    h = (x_raw - mean) / scale
    for layer in spec["layers"]:
        w = np.array(layer["weights"], dtype=np.float32)
        b = np.array(layer["bias"], dtype=np.float32)
        h = h @ w + b
        act = layer["activation"]
        if act == "relu":
            h = np.maximum(0.0, h)
        elif act == "softmax":
            h = h - np.max(h, axis=1, keepdims=True)
            e = np.exp(h)
            h = e / np.sum(e, axis=1, keepdims=True)
    return h


def main():
    df = pd.read_csv(DATA_CSV)
    test_df = df[df["subject"].isin([12, 13])].reset_index(drop=True)
    X_te = build_feature_matrix(df_to_joints(test_df))
    y_te = test_df["upperbody_label"].map({c: i for i, c in enumerate(CLASSES)}).to_numpy()

    with open(JSON_PATH, "r", encoding="utf-8") as f:
        spec = json.load(f)

    # browser JSON forward
    probs_json = json_forward(X_te, spec)

    # Keras forward
    mean = np.array(spec["scaler"]["mean"], dtype=np.float32)
    scale = np.array(spec["scaler"]["scale"], dtype=np.float32)
    X_te_s = ((X_te - mean) / scale).astype(np.float32)
    keras_model = tf.keras.models.load_model(KERAS_PATH)
    probs_keras = keras_model.predict(X_te_s, verbose=0)

    # TFLite forward
    interp = tf.lite.Interpreter(model_path=TFLITE_PATH)
    interp.allocate_tensors()
    in_det = interp.get_input_details()[0]
    out_det = interp.get_output_details()[0]
    probs_tflite = []
    for i in range(len(X_te_s)):
        interp.set_tensor(in_det["index"], X_te_s[i : i + 1])
        interp.invoke()
        probs_tflite.append(interp.get_tensor(out_det["index"])[0])
    probs_tflite = np.stack(probs_tflite, axis=0)

    diff_kt = float(np.max(np.abs(probs_keras - probs_tflite)))
    diff_kj = float(np.max(np.abs(probs_keras - probs_json)))
    acc_k = float((np.argmax(probs_keras, axis=1) == y_te).mean())
    acc_t = float((np.argmax(probs_tflite, axis=1) == y_te).mean())
    acc_j = float((np.argmax(probs_json, axis=1) == y_te).mean())

    print(f"Input shape:  {in_det['shape']} -> Output shape: {out_det['shape']}")
    print(f"Test samples: {len(y_te)} (subjects 12 & 13)")
    print(f"Keras acc:    {acc_k:.4f}")
    print(f"TFLite acc:   {acc_t:.4f} (max abs diff vs Keras: {diff_kt:.2e})")
    print(f"JSON acc:     {acc_j:.4f} (max abs diff vs Keras: {diff_kj:.2e})")

    assert diff_kt < 1e-4, f"Keras vs TFLite mismatch: {diff_kt}"
    assert diff_kj < 1e-4, f"Keras vs JSON mismatch: {diff_kj}"
    print("Verification PASSED.")


if __name__ == "__main__":
    main()
