#!/usr/bin/env bash
set -e

echo "Installing frontend dependencies..."
npm install

echo "Setting up Python virtual environment for ML pipeline..."
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r ml/requirements.txt

echo "Downloading and verifying MultiPosture dataset..."
python ml/scripts/download_dataset.py

echo "Setup complete. Run 'npm run dev' for the app or 'python ml/train.py' to retrain."
