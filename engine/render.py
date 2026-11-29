#!/usr/bin/env python3
"""Render one episode as a visual-storytelling YouTube Short (1080x1920) + metadata.json.

Every narration sentence carries a `visual` (one scene from engine/scenes.js) or `visuals`
(a list that splits the sentence's time). Scenes cross-fade; English captions run underneath.

Usage:
  python3 engine/render.py CHANNEL_DIR EPISODE_DIR                     # -> EPISODE_DIR/short.mp4
  python3 engine/render.py CHANNEL_DIR EPISODE_DIR --stills auto       # review frames, one per beat
  python3 engine/render.py CHANNEL_DIR EPISODE_DIR --audio-only        # re-mix sound only
"""
import argparse, json, math, os, shutil, subprocess, sys, time, wave
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
CHROME = os.environ.get("CHROME_PATH") or shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
FPS = 30
LEAD, GAP, TAIL = 0.5, 0.3, 0.5
INTRO_LEAD, INTRO_TAIL, OUTRO_TAIL = 0.8, 0.6, 1.4


def load(p):
    return json.load(open(p, encoding="utf-8"))


def chunk_caption(text, start, dur, limit=30):
    ws, ch, cur = str(text or "").split(), [], []
    for w in ws:
        cur.append(w)
        if len(" ".join(cur)) > limit:
            ch.append(" ".join(cur)); cur = []
    if cur:
        if ch and len(" ".join(cur)) < 10:
            ch[-1] += " " + " ".join(cur)
        else:
            ch.append(" ".join(cur))
    tot = sum(len(c) for c in ch) or 1
    out, t = [], start
    for c in ch:
        d = dur * len(c) / tot
        out.append([round(t, 3), round(t + d, 3), c]); t += d
    return out


def plan(ep, tm, ch):
    """Timeline: beats (scenes), caption chunks, story spans, narration placements."""
    cats = ch["categories"]
    cat = lambda c: cats.get(c, cats["default"])
    scenes = {s["name"]: s["sentences"] for s in tm["scenes"]}
    beats, caps, stories, voice = [], [], [], []
    t = 0.0

    # intro
    s0 = scenes["intro"]; st = t + INTRO_LEAD
    for s, item in zip(s0, ep["intro"]["narration"]):
        voice.append((st, s["file"])); caps += chunk_caption(item.get("caption"), st, s["dur"]); st += s["dur"] + GAP
    dur = max(st - GAP + INTRO_TAIL, 3.4)
    beats.append({"scene": "title_intro", "start": 0.0, "dur": dur, "color": ch.get("accent", "#E8202A"), "logo": ch.get("logo_text", ""),
                  "title": ch.get("intro_title", "Today's Top 5"), "date": ep.get("date_label", ""),
                  "colors": [cat(s["category"])["color"] for s in ep["stories"]]})
    t = dur

    for i, story in enumerate(ep["stories"]):
        col = cat(story["category"])["color"]
        rows = scenes[f"story{i+1}"]
        s_start = t; st = t + LEAD; sb = []
        for j, (s, item) in enumerate(zip(rows, story["narration"])):
            voice.append((st, s["file"])); caps += chunk_caption(item.get("caption"), st, s["dur"])
            vis = item.get("visuals") or [item.get("visual") or {"scene": "stat", "text": "", "label": story.get("headline", "")}]
            for k, v in enumerate(vis):
                b0 = st + s["dur"] * k / len(vis) - (0.15 if (j or k) else 0)
                sb.append(dict(v, start=round(b0, 3), color=col, story=i))
            st += s["dur"] + GAP
        s_end = st - GAP + TAIL
        sb[0]["start"] = s_start
        for k, b in enumerate(sb):
            b["dur"] = round((sb[k + 1]["start"] if k + 1 < len(sb) else s_end) - b["start"], 3)
            if k == 0 and not b.get("kick"):
                words, kk = story.get("headline", "").split(), ""
                for w in words:
                    if len(kk + " " + w) > 32: break
                    kk = (kk + " " + w).strip()
                b["kick"] = kk.upper()
            elif b.get("kick"):
                b["kick"] = str(b["kick"]).upper()
        beats += sb
        stories.append({"start": round(s_start, 3), "end": round(s_end, 3), "label": cat(story["category"])["label"], "color": col})
        t = s_end

    so = scenes["outro"]; st = t + 0.4
    for s, item in zip(so, ep["outro"]["narration"]):
        voice.append((st, s["file"])); caps += chunk_caption(item.get("caption"), st, s["dur"]); st += s["dur"] + GAP
    dur = max(st - GAP + OUTRO_TAIL - t, 4.0)
    beats.append({"scene": "outro_subscribe", "start": round(t, 3), "dur": dur, "color": ch.get("accent", "#E8202A"), "title": ch.get("outro_title", "")})
    total = t + dur
    total = round(total * FPS) / FPS
    return {"beats": beats, "caps": caps, "stories": stories, "voice": voice, "total": total}


def read_wav(path):
    with wave.open(path) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        if w.getnchannels() == 2:
            x = x.reshape(-1, 2).mean(1)
    return x, sr


def write_wav(path, x, sr, stereo=False):
    data = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2 if stereo else 1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(data.tobytes())


def build_music(out_dir, starts, total, sr=44100, seed=0):
    """Original generated news bed (no third-party music): pad, bass, soft beat, whooshes at `starts`."""
    n = int(math.ceil(total * sr)); t = np.arange(n) / sr; rs = np.random.RandomState(seed)
    beat = 60 / 100; seg = beat * 8
    prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
    f = lambda m: 440 * 2 ** ((m - 69) / 12)
    L = np.zeros(n, np.float32); R = np.zeros(n, np.float32)
    for k in range(int(total / seg) + 2):
        a0 = k * seg; chord = prog[k % 4]; i0, i1 = int(a0 * sr), min(n, int((a0 + seg + .6) * sr))
        if i0 >= n: break
        tt = t[i0:i1] - a0; env = np.minimum(1, tt / .9) * np.exp(-np.maximum(0, tt - seg) / .25)
        for j, m in enumerate(chord):
            fr = f(m); w = sum(np.sin(2 * np.pi * fr * h * tt + j) / h ** 1.6 for h in (1, 2, 3, 4)); det = np.sin(2 * np.pi * fr * 1.004 * tt)
            L[i0:i1] += (.05 * w + .025 * det) * env; R[i0:i1] += (.05 * w - .02 * det) * env
        root = f(chord[0] - 24)
        for bb in range(8):
            s0 = a0 + bb * beat; j0, j1 = int(s0 * sr), min(n, int((s0 + beat * .9) * sr))
            if j0 >= n: break
            u = t[j0:j1] - s0; v = .1 * np.sin(2 * np.pi * root * u) * np.exp(-u / .35) * np.minimum(1, u / .01); L[j0:j1] += v; R[j0:j1] += v
    for k in range(int(total / beat) + 1):
        s0 = k * beat; j0 = int(s0 * sr)
        if j0 >= n: break
        if k % 2 == 0:
            j1 = min(n, j0 + int(.25 * sr)); u = t[j0:j1] - s0; kick = .22 * np.sin(2 * np.pi * (48 + 70 * np.exp(-u / .03)) * u) * np.exp(-u / .12); L[j0:j1] += kick; R[j0:j1] += kick
        for half in (0, .5):
            h0 = int((s0 + half * beat) * sr); h1 = min(n, h0 + int(.05 * sr))
            if h0 >= n: continue
            nz = np.diff(np.concatenate([[0], rs.randn(h1 - h0).astype(np.float32)])); e = np.exp(-np.arange(h1 - h0) / sr / .012)
            L[h0:h1] += (.025 if half == 0 else .018) * nz * e; R[h0:h1] += (.02 if half == 0 else .014) * nz * e

    def whoosh(at, dur=.7, amp=.32):
        j0 = max(0, int((at - dur * .7) * sr)); j1 = min(n, j0 + int(dur * sr)); m = j1 - j0
        if m <= 0: return
        nz = rs.randn(m).astype(np.float32); out = np.zeros(m, np.float32); y = 0.
        for i in range(m):
            c = .02 + .35 * math.sin(math.pi * i / m) ** 2; y += c * (nz[i] - y); out[i] = y
        env = np.sin(np.pi * np.arange(m) / m) ** 2; pan = np.linspace(-.6, .6, m)
        L[j0:j1] += amp * out * env * (1 - pan) / 1.3; R[j0:j1] += amp * out * env * (1 + pan) / 1.3
    for s in starts:
        whoosh(s)
    whoosh(.55, .8, .35); b0 = int(.55 * sr); u = np.arange(int(1.4 * sr)) / sr
    boom = .45 * np.sin(2 * np.pi * (42 + 30 * np.exp(-u / .08)) * u) * np.exp(-u / .5); L[b0:b0 + len(u)] += boom[:n - b0]; R[b0:b0 + len(u)] += boom[:n - b0]
    fo = int(1.5 * sr); ramp = np.linspace(1, 0, fo); L[-fo:] *= ramp; R[-fo:] *= ramp
    st = np.stack([L, R], 1).reshape(-1); st = st / max(1e-6, np.abs(st).max()) * .9
    path = os.path.join(out_dir, "music.wav"); write_wav(path, st, sr, stereo=True); return path


def page_for(pw, data):
    browser = pw.chromium.launch(executable_path=CHROME, args=["--disable-gpu", "--hide-scrollbars", "--force-color-profile=srgb"])
    page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
    errs = []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.add_init_script("window.__PLAN__ = " + json.dumps(data, ensure_ascii=False) + ";")
    page.goto("file://" + os.path.join(ROOT, "story.html"))
    page.wait_for_function("window.renderAt !== undefined", timeout=60000)
    page.evaluate("window.__ready")
    return browser, page, errs


def render_part(args):
    i, f0, f1, data, work = args
    from playwright.sync_api import sync_playwright
    tmp, final = os.path.join(work, f"part{i:02d}.part.mp4"), os.path.join(work, f"part{i:02d}.mp4")
    with sync_playwright() as pw:
        browser, page, errs = page_for(pw, data)
        ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
                               "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-r", str(FPS), "-g", "60", tmp], stdin=subprocess.PIPE)
        for f in range(f0, f1):
            page.evaluate("t => renderAt(t)", f / FPS)
            ff.stdin.write(page.screenshot(type="jpeg", quality=92))
        ff.stdin.close(); rc = ff.wait(); browser.close()
    if rc != 0:
        raise RuntimeError(f"ffmpeg failed on part {i}")
    os.replace(tmp, final)
    return i, f1 - f0, errs[:5]


def write_metadata(ch, ep, ep_dir, total):
    yt, cy = ep.get("youtube", {}), ch.get("youtube", {})
    lines = [yt.get("description", "").strip(), "", "Sources:"]
    seen = set()
    for st in ep["stories"]:
        for src in st.get("sources", []):
            if src["url"] not in seen:
                seen.add(src["url"]); lines.append(f"- {src['name']}: {src['url']}")
    lines += ["", "Narration is an AI-generated voice. Script researched and written with AI from the sources above; visuals are illustrative animations, not footage."]
    desc = "\n".join(lines)[:4900]
    tags, n = [], 0
    for tg in list(yt.get("tags", [])) + list(cy.get("base_tags", [])):
        tg = tg.replace("<", "").replace(">", "").strip()
        if tg and tg.lower() not in {x.lower() for x in tags} and n + len(tg) + 3 <= 480:
            tags.append(tg); n += len(tg) + 3
    meta = {"channel": ch["id"], "date": ep["date"], "file": "short.mp4", "duration_s": round(total, 2),
            "title": yt.get("title", "")[:100], "description": desc, "tags": tags}
    json.dump(meta, open(os.path.join(ep_dir, "metadata.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return meta


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("channel_dir"); ap.add_argument("episode_dir")
    ap.add_argument("--stills", default="", help="'auto' (one frame per beat) or comma list of seconds")
    ap.add_argument("--workers", type=int, default=int(os.environ.get("RENDER_WORKERS", "2")))
    ap.add_argument("--audio-only", action="store_true")
    a = ap.parse_args()
    ch = load(os.path.join(a.channel_dir, "channel.json")); ep_dir = os.path.abspath(a.episode_dir)
    ep = load(os.path.join(ep_dir, "episode.json")); tm = load(os.path.join(ep_dir, "timings.json"))
    states = {k: v["path"] for k, v in load(os.path.join(ROOT, "assets", "states.json")).items()}
    pl = plan(ep, tm, ch); total = pl["total"]
    data = {"channel": {"logo": ch.get("logo_text", ""), "brand": ch.get("display_name", "")}, "beats": pl["beats"], "caps": pl["caps"], "stories": pl["stories"], "states": states}
    print(f"{len(pl['beats'])} beats, {total:.1f}s")

    if a.stills:
        from playwright.sync_api import sync_playwright
        out = os.path.join(ep_dir, "stills"); os.makedirs(out, exist_ok=True)
        times = [b["start"] + min(b["dur"] * .7, b["dur"] - .2) for b in pl["beats"]] if a.stills == "auto" else [float(x) for x in a.stills.split(",")]
        with sync_playwright() as pw:
            browser, page, errs = page_for(pw, data)
            for k, tt in enumerate(times):
                page.evaluate("t => renderAt(t)", tt)
                page.screenshot(path=os.path.join(out, f"beat{k:02d}_{tt:.1f}s.jpg"), type="jpeg", quality=85)
            browser.close()
        print(f"{len(times)} stills in {out}")
        if errs:
            print("PAGE ERRORS:", errs[:5])
        return

    work = os.path.join(ep_dir, "scenes"); os.makedirs(work, exist_ok=True); t0 = time.time()
    if not a.audio_only:
        n = int(round(total * FPS)); k = max(1, a.workers)
        cuts = [0]
        for q in range(1, k):  # split at the beat boundary nearest each 1/k point
            target = n * q / k
            cuts.append(min((round(b["start"] * FPS) for b in pl["beats"]), key=lambda f: abs(f - target)))
        cuts = sorted(set(cuts)) + [n]
        jobs = [(i, cuts[i], cuts[i + 1], data, work) for i in range(len(cuts) - 1)]
        from concurrent.futures import ProcessPoolExecutor
        with ProcessPoolExecutor(max_workers=len(jobs)) as ex:
            for i, nf, errs in ex.map(render_part, jobs):
                print(f"part {i}: {nf} frames, {time.time()-t0:.0f}s", flush=True)
                if errs:
                    print("PAGE ERRORS:", errs)
        with open(os.path.join(work, "list.txt"), "w") as fh:
            for i in range(len(jobs)):
                fh.write(f"file 'part{i:02d}.mp4'\n")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", os.path.join(work, "list.txt"), "-c", "copy", os.path.join(work, "video.mp4")], check=True)

    sr = tm.get("sample_rate", 22050)
    nar = np.zeros(int(math.ceil(total * sr)) + sr, np.float32)
    for st, f in pl["voice"]:
        x, xsr = read_wav(os.path.join(ep_dir, f)); a0 = int(st * sr); nar[a0:a0 + len(x)] += x * .92
    narr = os.path.join(ep_dir, "narration.wav"); write_wav(narr, nar[:int(total * sr)], sr)
    music = build_music(ep_dir, [s["start"] for s in pl["stories"]] + [pl["beats"][-1]["start"]], total)
    vol = ch.get("music_volume_db", -21)
    fc = ("[1:a]aresample=44100,highpass=f=70,equalizer=f=160:t=q:w=1.2:g=3,equalizer=f=3200:t=q:w=1.5:g=2,"
          "acompressor=threshold=-20dB:ratio=3:attack=5:release=90,pan=stereo|c0=c0|c1=c0,asplit=2[v1][v2];"
          f"[2:a]volume={vol}dB[m];[m][v2]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=450[md];"
          "[v1][md]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")
    out = os.path.join(ep_dir, "short.part.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(work, "video.mp4"), "-i", narr, "-i", music, "-filter_complex", fc,
                    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], check=True)
    os.replace(out, os.path.join(ep_dir, "short.mp4"))
    write_metadata(ch, ep, ep_dir, total)
    print(f"done: {os.path.join(ep_dir, 'short.mp4')} ({time.time()-t0:.0f}s)")


if __name__ == "__main__":
    main()
