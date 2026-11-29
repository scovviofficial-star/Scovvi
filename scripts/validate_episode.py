#!/usr/bin/env python3
"""Check an episode.json before spending time on voice and rendering.
Usage: python3 scripts/validate_episode.py CHANNEL_DIR EPISODE_DIR
"""
import json, os, re, sys

VISUALS = {"seats", "map", "ship", "trophy", "stat"}
ICONS = {"rupee", "up", "down", "gavel", "rain", "rocket", "chip", "globe", "film", "ball", "health", "plane", "bolt"}


def main():
    ch_dir, ep_dir = sys.argv[1], sys.argv[2]
    ch = json.load(open(os.path.join(ch_dir, "channel.json"), encoding="utf-8"))
    ep = json.load(open(os.path.join(ep_dir, "episode.json"), encoding="utf-8"))
    states = json.load(open(os.path.join(os.path.dirname(__file__), "..", "engine", "assets", "states.json")))
    err = []
    lat = re.compile(r"[A-Za-z0-9]")
    screen_en = ch.get("screen_language", "en") == "en"

    def check_narr(where, items):
        if not items:
            err.append(f"{where}: no narration")
        for it in items:
            if not it.get("say"):
                err.append(f"{where}: empty 'say'")
            if ch["voice"]["lang"] != "en" and lat.search(it.get("say", "")):
                err.append(f"{where}: 'say' has Latin letters or digits (spell them in the voice language): {it['say'][:60]}")
            if screen_en and not it.get("caption"):
                err.append(f"{where}: missing English 'caption'")

    for k in ("date", "date_label", "intro", "stories", "outro", "youtube"):
        if k not in ep:
            err.append(f"missing '{k}'")
    if err:
        sys.exit("\n".join(err))
    n = ch.get("stories_per_episode", 5)
    if len(ep["stories"]) != n:
        err.append(f"expected {n} stories, found {len(ep['stories'])}")
    check_narr("intro", ep["intro"].get("narration", []))
    check_narr("outro", ep["outro"].get("narration", []))
    for i, s in enumerate(ep["stories"], 1):
        w = f"story {i}"
        if s.get("category") not in ch["categories"]:
            err.append(f"{w}: category '{s.get('category')}' not in channel.json categories")
        if len(s.get("headline", "")) > 70:
            err.append(f"{w}: headline over 70 characters")
        if not 1 <= len(s.get("facts", [])) <= 3:
            err.append(f"{w}: needs 1-3 facts")
        for f in s.get("facts", []):
            if len(f) > 52:
                err.append(f"{w}: fact over 52 characters: {f}")
        v = s.get("visual", {})
        if v.get("type") not in VISUALS:
            err.append(f"{w}: visual.type must be one of {sorted(VISUALS)}")
        if v.get("type") == "map" and v.get("state") not in states:
            err.append(f"{w}: map state must be one of {sorted(states)}")
        if v.get("type") == "stat" and v.get("icon") and v["icon"] not in ICONS:
            err.append(f"{w}: stat icon must be one of {sorted(ICONS)}")
        if v.get("type") in {"seats", "map"} and not (isinstance(v.get("to"), (int, float)) and isinstance(v.get("from"), (int, float))):
            err.append(f"{w}: {v.get('type')} needs numeric 'from' and 'to'")
        if v.get("type") == "seats" and v.get("to", 0) > 1200:
            err.append(f"{w}: seats visual supports up to 1200 dots")
        if not s.get("sources"):
            err.append(f"{w}: no sources")
        check_narr(w, s.get("narration", []))
    yt = ep["youtube"]
    if not yt.get("title") or len(yt["title"]) > 100:
        err.append("youtube.title missing or over 100 characters")
    if "<" in yt.get("title", "") + yt.get("description", ""):
        err.append("youtube title/description cannot contain '<' or '>'")
    if err:
        sys.exit("Episode problems:\n- " + "\n- ".join(err))
    print("episode ok")


if __name__ == "__main__":
    main()
