#!/usr/bin/env bash
# Put a finished episode's video at a public link (GitHub release in the storage repo)
# so Buffer can fetch it, then print that link. Also removes this channel's old releases.
# Usage: scripts/publish.sh CHANNEL_ID YYYY-MM-DD
set -euo pipefail
cd "$(dirname "$0")/.."
CH="${1:?channel id}"; DATE="${2:?date}"
E="channels/$CH/episodes/$DATE"
test -s "$E/short.mp4" || { echo "render first"; exit 1; }
read -r REPO BRANCH KEEP < <(python3 -c "import json;p=json.load(open('channels/$CH/channel.json'))['posting'];print(p['storage_repo'],p['storage_branch'],p.get('keep_days',7))")
TAG="ytauto-$CH-$DATE"
ASSET="$CH-$DATE.mp4"
cp "$E/short.mp4" "/tmp/$ASSET"
if ! gh release view "$TAG" -R "$REPO" >/dev/null 2>&1; then
  gh release create "$TAG" "/tmp/$ASSET" -R "$REPO" --target "$BRANCH" --latest=false \
    --title "YouTube Short: $CH $DATE" --notes "Auto-generated video for YouTube (posted via Buffer). Safe to delete after $KEEP days."
fi
URL="https://github.com/$REPO/releases/download/$TAG/$ASSET"
# Buffer must be able to fetch it without logging in
code=$(curl -s -o /dev/null -L -r 0-1023 -w "%{http_code}" "$URL" || true)
echo "public video URL: $URL (HTTP $code)"
# tidy up: delete this channel's releases older than KEEP days
gh release list -R "$REPO" --limit 100 --json tagName,createdAt -q '.[] | "\(.tagName) \(.createdAt)"' | while read -r t c; do
  case "$t" in ytauto-$CH-*) ;; *) continue ;; esac
  if [ "$(python3 -c "from datetime import datetime,timezone,timedelta;print(int(datetime.fromisoformat('$c'.replace('Z','+00:00'))<datetime.now(timezone.utc)-timedelta(days=$KEEP)))")" = 1 ]; then
    gh release delete "$t" -R "$REPO" --yes --cleanup-tag && echo "deleted old release $t"
  fi
done
echo "$URL" > "$E/video_url.txt"
