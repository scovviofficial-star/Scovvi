#!/usr/bin/env bash
# One-time setup of a fresh Claude workspace (each daily run starts fresh).
# Usage: scripts/setup.sh CHANNEL_ID      (~4-6 minutes, mostly downloads)
set -euo pipefail
cd "$(dirname "$0")/.."
CH="${1:?channel id}"
export MODELS_DIR="${MODELS_DIR:-$HOME/models}"
LANG_CODE=$(python3 -c "import json;print(json.load(open('channels/$CH/channel.json'))['voice']['lang'])")

echo "== python packages"
python3 -c "import TTS, torch, torchcodec" 2>/dev/null || \
  pip install --break-system-packages -q "coqui-tts[codec]" torch torchaudio 2>&1 | grep -v -i warning || true
python3 -c "import playwright" 2>/dev/null || pip install --break-system-packages -q playwright

echo "== voice model ($LANG_CODE)"
if [ ! -f "$MODELS_DIR/$LANG_CODE/$LANG_CODE/fastpitch/config.json" ]; then
  mkdir -p "$MODELS_DIR/$LANG_CODE"
  curl -sSL --retry 3 -o "/tmp/$LANG_CODE.zip" \
    "https://github.com/AI4Bharat/Indic-TTS/releases/download/v1-checkpoints-release/$LANG_CODE.zip"
  unzip -q -o "/tmp/$LANG_CODE.zip" -d "$MODELS_DIR/$LANG_CODE"
  rm -f "/tmp/$LANG_CODE.zip"
fi

echo "== tools"
command -v ffmpeg >/dev/null || { echo "ffmpeg missing"; exit 1; }
command -v google-chrome >/dev/null || command -v chromium >/dev/null || { echo "Chrome missing"; exit 1; }
echo "setup ok"
