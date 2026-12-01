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
# REST only (gh release view/list/create use GraphQL, which Claude cloud sessions cannot reach)
RID=$(gh api "repos/$REPO/releases/tags/$TAG" --jq .id 2>/dev/null) || RID=""
if [ -z "$RID" ]; then
  RID=$(gh api "repos/$REPO/releases" -H "Content-Type: application/json" -f tag_name="$TAG" -f target_commitish="$BRANCH" -f make_latest=false \
    -f name="YouTube Short: $CH $DATE" -f body="Auto-generated video for YouTube (posted via Buffer). Safe to delete after $KEEP days." --jq .id)
fi
if ! gh api "repos/$REPO/releases/$RID/assets" --jq '.[].name' | grep -qx "$ASSET"; then
  gh api -X POST "https://uploads.github.com/repos/$REPO/releases/$RID/assets?name=$ASSET" \
    -H "Content-Type: video/mp4" --input "/tmp/$ASSET" --jq .browser_download_url
fi
URL="https://github.com/$REPO/releases/download/$TAG/$ASSET"
# Buffer must be able to fetch it without logging in
code=$(curl -s -o /dev/null -L -r 0-1023 -w "%{http_code}" "$URL" || true)
echo "public video URL: $URL (HTTP $code)"
# tidy up: delete this channel's releases older than KEEP days
gh api "repos/$REPO/releases?per_page=100" --jq '.[] | "\(.tag_name) \(.created_at) \(.id)"' | while read -r t c id; do
  case "$t" in ytauto-$CH-*) ;; *) continue ;; esac
  if [ "$(python3 -c "from datetime import datetime,timezone,timedelta;print(int(datetime.fromisoformat('$c'.replace('Z','+00:00'))<datetime.now(timezone.utc)-timedelta(days=$KEEP)))")" = 1 ]; then
    gh api -X DELETE "repos/$REPO/releases/$id" && gh api -X DELETE "repos/$REPO/git/refs/tags/$t" && echo "deleted old release $t"
  fi
done
echo "$URL" > "$E/video_url.txt"
