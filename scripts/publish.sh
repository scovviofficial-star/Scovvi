#!/usr/bin/env bash
# Put a finished episode's video at a public link so Buffer can fetch it, then print that link.
# The video goes on its own branch in the storage repo (media/<channel>), as a single commit that
# holds only the latest video. Each run replaces that commit, so old videos never pile up.
# (GitHub releases can't be created from Claude cloud sessions, so they aren't used.)
# Usage: scripts/publish.sh CHANNEL_ID YYYY-MM-DD
set -euo pipefail
cd "$(dirname "$0")/.."
CH="${1:?channel id}"; DATE="${2:?date}"
E="channels/$CH/episodes/$DATE"
test -s "$E/short.mp4" || { echo "render first"; exit 1; }
REPO=$(python3 -c "import json;print(json.load(open('channels/$CH/channel.json'))['posting']['storage_repo'])")
MB="media/$CH"
FILE="$CH-$DATE.mp4"
# the git remote that points at the storage repo (origin in scheduled runs)
REMOTE=$(git remote -v | awk -v r="$REPO" 'tolower($2) ~ tolower(r) && $3=="(push)" {print $1; exit}')
REMOTE=${REMOTE:-origin}
# build a one-file commit without touching the working tree or the current branch
IDX=$(mktemp); rm -f "$IDX"
BLOB=$(git hash-object -w "$E/short.mp4")
GIT_INDEX_FILE="$IDX" git update-index --add --cacheinfo "100644,$BLOB,$FILE"
TREE=$(GIT_INDEX_FILE="$IDX" git write-tree); rm -f "$IDX"
COMMIT=$(git -c user.name="StorySphere autopilot" -c user.email="autopilot@users.noreply.github.com" \
  commit-tree "$TREE" -m "Latest $CH video ($DATE) for Buffer")
git push -f "$REMOTE" "$COMMIT:refs/heads/$MB"
URL="https://raw.githubusercontent.com/$REPO/$MB/$FILE"
# Buffer must be able to fetch it without logging in (the raw CDN can lag a few seconds)
for i in 1 2 3 4 5 6; do
  code=$(curl -s -o /dev/null -r 0-1023 -w "%{http_code}" "$URL" || true)
  case "$code" in 200|206) break ;; esac; sleep 10
done
echo "public video URL: $URL (HTTP $code)"
echo "$URL" > "$E/video_url.txt"
