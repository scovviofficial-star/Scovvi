#!/usr/bin/env python3
"""Runs inside GitHub Actions. Uploads each pending episode release to YouTube.

A daily Claude run publishes a GitHub release tagged  ep-<channel>-<date>
with two assets (short.mp4, metadata.json) and the body "STATUS: pending".
This script uploads the video with the YouTube Data API v3, then rewrites
the release body to "STATUS: uploaded https://youtube.com/shorts/<id>".

Secrets (repo Settings > Secrets and variables > Actions):
  YT_CLIENT_ID, YT_CLIENT_SECRET     the Google OAuth client (shared by all channels)
  YT_REFRESH_TOKEN_<CHANNEL>         one per YouTube channel; name set in channel.json
Stdlib only, so the runner needs nothing installed.
"""
import json, os, subprocess, sys, tempfile, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

KEEP_DAYS = int(os.environ.get("KEEP_RELEASE_DAYS", "14"))


def gh(*args, capture=True):
    r = subprocess.run(["gh", *args], capture_output=capture, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"gh {' '.join(args)} failed: {r.stderr.strip()}")
    return r.stdout


def http(method, url, data=None, headers=None):
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


def access_token(refresh_token):
    body = urllib.parse.urlencode({
        "client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"],
        "refresh_token": refresh_token, "grant_type": "refresh_token"}).encode()
    st, _, out = http("POST", "https://oauth2.googleapis.com/token", body, {"Content-Type": "application/x-www-form-urlencoded"})
    if st != 200:
        raise RuntimeError(f"token refresh failed ({st}): {out[:300]!r}")
    return json.loads(out)["access_token"]


def upload(meta, video_path, token):
    snippet = {"title": meta["title"], "description": meta["description"], "tags": meta.get("tags", []),
               "categoryId": str(meta.get("category_id", "25")),
               "defaultLanguage": meta.get("default_language", "en"),
               "defaultAudioLanguage": meta.get("default_audio_language", "en")}
    status = {"privacyStatus": meta.get("privacy_status", "public"),
              "selfDeclaredMadeForKids": bool(meta.get("made_for_kids", False)),
              "containsSyntheticMedia": bool(meta.get("contains_synthetic_media", True))}
    size = os.path.getsize(video_path)
    for attempt in range(2):
        body = json.dumps({"snippet": snippet, "status": status}).encode()
        st, hd, out = http("POST", "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", body, {
            "Authorization": f"Bearer {token}", "Content-Type": "application/json; charset=UTF-8",
            "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)})
        if st == 400 and b"containsSyntheticMedia" in out and "containsSyntheticMedia" in status:
            status.pop("containsSyntheticMedia")  # older API surface: retry without the flag
            continue
        break
    if st != 200:
        raise RuntimeError(f"upload init failed ({st}): {out[:500]!r}")
    loc = hd.get("Location") or hd.get("location")
    with open(video_path, "rb") as fh:
        data = fh.read()
    for i in range(4):
        st, _, out = http("PUT", loc, data, {"Authorization": f"Bearer {token}", "Content-Type": "video/mp4"})
        if st in (200, 201):
            return json.loads(out)["id"]
        if st in (500, 502, 503, 504):
            time.sleep(10 * (i + 1))
            continue
        raise RuntimeError(f"upload failed ({st}): {out[:500]!r}")
    raise RuntimeError("upload failed after retries")


def process(tag, secrets):
    info = json.loads(gh("release", "view", tag, "--json", "body,tagName"))
    if "STATUS: pending" not in (info.get("body") or ""):
        print(f"{tag}: not pending, skipping")
        return
    d = tempfile.mkdtemp()
    gh("release", "download", tag, "-p", "short.mp4", "-p", "metadata.json", "-D", d)
    meta = json.load(open(os.path.join(d, "metadata.json"), encoding="utf-8"))
    name = meta.get("refresh_token_secret") or ""
    rt = secrets.get(name)
    if not rt:
        raise RuntimeError(f"{tag}: secret {name!r} is missing. Add it under Settings > Secrets and variables > Actions.")
    vid = upload(meta, os.path.join(d, "short.mp4"), access_token(rt))
    url = f"https://youtube.com/shorts/{vid}"
    gh("release", "edit", tag, "--notes", f"STATUS: uploaded {url}\nUploaded {datetime.now(timezone.utc):%Y-%m-%d %H:%M} UTC as {meta.get('privacy_status')}")
    print(f"{tag}: uploaded {url}")


def cleanup():
    """Delete uploaded episode releases older than KEEP_DAYS so storage stays small."""
    rels = json.loads(gh("release", "list", "--limit", "200", "--json", "tagName,createdAt"))
    cutoff = datetime.now(timezone.utc) - timedelta(days=KEEP_DAYS)
    for r in rels:
        if not r["tagName"].startswith("ep-"):
            continue
        if datetime.fromisoformat(r["createdAt"].replace("Z", "+00:00")) < cutoff:
            body = json.loads(gh("release", "view", r["tagName"], "--json", "body"))["body"] or ""
            if "STATUS: uploaded" in body:
                gh("release", "delete", r["tagName"], "--yes", "--cleanup-tag")
                print(f"deleted old release {r['tagName']}")


def main():
    secrets = json.loads(os.environ.get("ALL_SECRETS") or "{}")
    tag = (os.environ.get("TAG") or "").strip()
    tags = [tag] if tag else [r["tagName"] for r in json.loads(gh("release", "list", "--limit", "50", "--json", "tagName"))
                              if r["tagName"].startswith("ep-")]
    failed = []
    for t in tags:
        try:
            process(t, secrets)
        except Exception as e:  # keep going for other channels
            print(f"ERROR {t}: {e}", file=sys.stderr)
            failed.append(t)
    try:
        cleanup()
    except Exception as e:
        print(f"cleanup skipped: {e}", file=sys.stderr)
    if failed:
        sys.exit(f"failed: {', '.join(failed)}")


if __name__ == "__main__":
    main()
