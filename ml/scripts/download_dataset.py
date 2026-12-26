"""Download and verify the MultiPosture dataset from Zenodo (record 14230872)."""

import hashlib
import json
import os
import urllib.request

RECORD_ID = "14230872"
META_URL = f"https://zenodo.org/api/records/{RECORD_ID}"
EXPECTED_MD5 = "7efbc94d653acf32eefecec3ff26d6c6"
DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "data")


def md5_file(path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    os.makedirs(DATA_DIR, exist_ok=True)
    meta_path = os.path.join(DATA_DIR, "zenodo_meta.json")
    csv_path = os.path.join(DATA_DIR, "data.csv")

    print(f"Fetching metadata from {META_URL} ...")
    with urllib.request.urlopen(META_URL, timeout=30) as resp:
        meta = json.loads(resp.read().decode("utf-8"))

    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    file_info = next(x for x in meta["files"] if x["key"] == "data.csv")
    csv_url = file_info["links"]["self"]

    if os.path.exists(csv_path) and md5_file(csv_path) == EXPECTED_MD5:
        print(f"Verified existing {csv_path} (md5={EXPECTED_MD5}).")
        return

    print(f"Downloading {csv_url} ({file_info['size']} bytes) ...")
    urllib.request.urlretrieve(csv_url, csv_path)

    got = md5_file(csv_path)
    if got != EXPECTED_MD5:
        raise RuntimeError(f"MD5 mismatch: expected {EXPECTED_MD5}, got {got}")
    print(f"Saved {csv_path} and verified md5={got}.")


if __name__ == "__main__":
    main()
