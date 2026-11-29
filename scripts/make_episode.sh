#!/usr/bin/env bash
# Voice + render one episode.  Usage: scripts/make_episode.sh CHANNEL_ID YYYY-MM-DD
# Output: channels/<id>/episodes/<date>/short.mp4 and metadata.json (+ stills/ for review)
set -euo pipefail
cd "$(dirname "$0")/.."
CH="${1:?channel id}"; DATE="${2:?date}"
C="channels/$CH"; E="$C/episodes/$DATE"
export MODELS_DIR="${MODELS_DIR:-$HOME/models}"
python3 scripts/validate_episode.py "$C" "$E"
python3 engine/tts.py "$C" "$E" 2>&1 | grep -v -i -E "warn|deprecat" || true
test -f "$E/timings.json" || { echo "voice step failed"; exit 1; }
# review frames: the busiest moment of every scene
N=$(python3 -c "import json;print(len(json.load(open('$E/timings.json'))['scenes']))")
SPEC=$(python3 -c "print(','.join(f'{i}:{3.2 if i in (0,$N-1) else 6}' for i in range($N)))")
python3 engine/render.py "$C" "$E" --stills "$SPEC"
python3 engine/render.py "$C" "$E"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$E/short.mp4"
