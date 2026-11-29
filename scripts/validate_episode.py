#!/usr/bin/env python3
"""Check an episode.json before spending time on voice and rendering.
Usage: python3 scripts/validate_episode.py CHANNEL_DIR EPISODE_DIR
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.join(HERE, "..", "engine")
SCENES = set(re.findall(r"^  (\w+)\(g, b\) \{", open(os.path.join(ENGINE, "scenes.js"), encoding="utf-8").read(), re.M))
NUM = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)
REQ = {"map_zoom": [("state", str)], "parliament": [("to", NUM)], "money": [("amount", NUM)], "market": [("direction", ("up", "down"))],
       "speaker": [("quote", str)], "debate": [("left_quote", str), ("right_quote", str)], "calendar": [("month", str)],
       "sport": [("sport", ("cricket", "hockey", "football", "badminton", "chess", "kabaddi"))],
       "transport": [("mode", ("train", "plane", "road", "metro"))], "weather": [("kind", ("rain", "cyclone", "cold", "flood", "heat"))]}


def main():
    ch_dir, ep_dir = sys.argv[1], sys.argv[2]
    ch = json.load(open(os.path.join(ch_dir, "channel.json"), encoding="utf-8"))
    ep = json.load(open(os.path.join(ep_dir, "episode.json"), encoding="utf-8"))
    states = json.load(open(os.path.join(ENGINE, "assets", "states.json")))
    err = []
    lat = re.compile(r"[A-Za-z0-9]")

    def check_narr(where, items, need_visual):
        if not items:
            err.append(f"{where}: no narration")
        for j, it in enumerate(items):
            w = f"{where} sentence {j+1}"
            if not it.get("say"):
                err.append(f"{w}: empty 'say'")
            if ch["voice"]["lang"] != "en" and lat.search(it.get("say", "")):
                err.append(f"{w}: 'say' has Latin letters or digits (spell them in the voice language): {it['say'][:60]}")
            if ch.get("screen_language", "en") == "en" and not it.get("caption"):
                err.append(f"{w}: missing English 'caption'")
            if not need_visual:
                continue
            vis = it.get("visuals") or ([it["visual"]] if it.get("visual") else [])
            if not vis:
                err.append(f"{w}: needs a 'visual' (see SCENES.md)")
            for v in vis:
                sc = v.get("scene")
                if sc not in SCENES or sc in ("title_intro", "outro_subscribe"):
                    err.append(f"{w}: unknown scene '{sc}'. Use one of: {', '.join(sorted(SCENES - {'title_intro', 'outro_subscribe'}))}")
                    continue
                for key, kind in REQ.get(sc, []):
                    val = v.get(key)
                    if isinstance(kind, tuple):
                        ok = val in kind
                    elif kind is str:
                        ok = isinstance(val, str) and bool(val.strip())
                    else:
                        ok = kind(val)
                    if not ok:
                        err.append(f"{w}: scene '{sc}' needs '{key}' ({kind if isinstance(kind, tuple) else 'number' if kind is NUM else 'text'})")
                if sc == "map_zoom" and v.get("state") not in states:
                    err.append(f"{w}: map state must be one of {' '.join(sorted(states))}")
                if sc == "parliament" and NUM(v.get("to")) and v["to"] > 1200:
                    err.append(f"{w}: parliament 'to' must be ≤ 1200")
                if len(str(v.get("kick", ""))) > 34:
                    err.append(f"{w}: kick over 34 characters")
                for key in ("quote", "verdict", "left_quote", "right_quote"):
                    if len(str(v.get(key, ""))) > 64:
                        err.append(f"{w}: {key} over 64 characters")

    for k in ("date", "date_label", "intro", "stories", "outro", "youtube"):
        if k not in ep:
            err.append(f"missing '{k}'")
    if err:
        sys.exit("\n".join(err))
    n = ch.get("stories_per_episode", 5)
    if len(ep["stories"]) != n:
        err.append(f"expected {n} stories, found {len(ep['stories'])}")
    check_narr("intro", ep["intro"].get("narration", []), False)
    check_narr("outro", ep["outro"].get("narration", []), False)
    for i, s in enumerate(ep["stories"], 1):
        w = f"story {i}"
        if s.get("category") not in ch["categories"]:
            err.append(f"{w}: category '{s.get('category')}' not in channel.json categories")
        if not s.get("headline") or len(s["headline"]) > 70:
            err.append(f"{w}: headline missing or over 70 characters")
        if not s.get("sources"):
            err.append(f"{w}: no sources")
        check_narr(w, s.get("narration", []), True)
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
