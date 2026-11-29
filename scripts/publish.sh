#!/usr/bin/env bash
# Hand a finished episode to the GitHub Action that uploads it to YouTube.
# Usage: scripts/publish.sh CHANNEL_ID YYYY-MM-DD
set -euo pipefail
cd "$(dirname "$0")/.."
CH="${1:?channel id}"; DATE="${2:?date}"
E="channels/$CH/episodes/$DATE"
test -s "$E/short.mp4" && test -s "$E/metadata.json" || { echo "render first"; exit 1; }
TAG="ep-$CH-$DATE"
if gh release view "$TAG" >/dev/null 2>&1; then
  echo "release $TAG already exists"; exit 0
fi
gh release create "$TAG" "$E/short.mp4" "$E/metadata.json" \
  --title "$CH $DATE" --notes "STATUS: pending" --latest=false
echo "published $TAG (the Upload workflow posts it to YouTube within minutes)"
