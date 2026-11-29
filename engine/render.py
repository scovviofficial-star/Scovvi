#!/usr/bin/env python3
"""Render one episode to a 1080x1920 MP4 (YouTube Short) + metadata.json.

Needs: CHANNEL_DIR/channel.json, EPISODE_DIR/episode.json and timings.json (from tts.py).
Usage:
  python3 engine/render.py CHANNEL_DIR EPISODE_DIR                  # -> EPISODE_DIR/short.mp4
  python3 engine/render.py CHANNEL_DIR EPISODE_DIR --stills 1:3.5,2:4  # review frames as JPEGs
"""
import argparse, json, math, os, shutil, subprocess, sys, time, wave
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
CHROME = os.environ.get("CHROME_PATH") or shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")

LEAD = {"intro": 0.9, "story": 0.6, "outro": 0.5}
GAP = 0.28
TAIL = {"intro": 0.55, "story": 0.55, "outro": 1.2}
MIN_DUR = {"intro": 3.6, "story": 4.0, "outro": 4.0}


def load(p):
    return json.load(open(p, encoding="utf-8"))


FPS = 30


def plan(ep, tm, ch):
    fps = FPS
    cats = ch["categories"]
    color_of = lambda c: cats.get(c, cats["default"])["color"]
    story_colors = [color_of(s["category"]) for s in ep["stories"]]
    seq = []
    for sc in tm["scenes"]:
        name = sc["name"]
        kind = "intro" if name == "intro" else "outro" if name == "outro" else "story"
        idx = int(name[5:]) - 1 if kind == "story" else None
        t = LEAD[kind]
        sents = []
        for s in sc["sentences"]:
            sents.append({"start": round(t, 3), "dur": s["dur"], "caption": s.get("caption", ""), "file": s["file"]})
            t += s["dur"] + GAP
        dur = max(t - GAP + TAIL[kind], MIN_DUR[kind])
        nframes = int(round(dur * fps))
        dur = nframes / fps
        color = ch.get("accent", "#E8202A") if kind != "story" else story_colors[idx]
        if kind == "intro":
            color = story_colors[0]
        item = {"kind": kind, "idx": idx, "dur": dur, "nframes": nframes, "sentences": sents, "color": color}
        if kind == "story":
            nf = len(ep["stories"][idx]["facts"])
            speech_end = sents[-1]["start"] + sents[-1]["dur"]
            span = speech_end - 1.4
            item["factTimes"] = [round(1.4 + span * k / max(1, nf), 2) for k in range(nf)]
        seq.append(item)
    g = 0.0
    for i, it in enumerate(seq):
        it["globalStart"] = g
        g += it["dur"]
        it["segIndex"] = i
        it["segCount"] = len(seq)
        it["hasWipeIn"] = it["kind"] == "story" or it["kind"] == "outro"
        it["hasWipeOut"] = i + 1 < len(seq)
        it["nextColor"] = seq[i + 1]["color"] if i + 1 < len(seq) else it["color"]
    # the intro wipes out in story 1's colour, story N wipes into the outro colour
    return seq, story_colors, g


def read_wav(path):
    with wave.open(path) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        if w.getnchannels() == 2:
            x = x.reshape(-1, 2).mean(1)
    return x, sr


def write_wav(path, x, sr, stereo=False):
    x = np.clip(x, -1, 1)
    data = (x * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2 if stereo else 1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(data.tobytes())


def build_narration(ep_dir, seq, total, sr=22050):
    out = np.zeros(int(math.ceil(total * sr)) + sr, dtype=np.float32)
    for it in seq:
        for s in it["sentences"]:
            x, xsr = read_wav(os.path.join(ep_dir, s["file"]))
            assert xsr == sr, xsr
            a = int((it["globalStart"] + s["start"]) * sr)
            out[a:a + len(x)] += x * 0.92
    out = out[: int(total * sr)]
    path = os.path.join(ep_dir, "narration.wav")
    write_wav(path, out, sr)
    return path


def build_music(ep_dir, seq, total, sr=44100, seed=0):
    """Original, generated news bed (no third-party music): pad + soft pulse + whooshes."""
    n = int(math.ceil(total * sr))
    t = np.arange(n) / sr
    rs = np.random.RandomState(seed)
    bpm = 100
    beat = 60 / bpm
    bar = beat * 4
    # Am  F  C  G (two bars each) as MIDI notes
    prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
    f = lambda m: 440 * 2 ** ((m - 69) / 12)
    L = np.zeros(n, np.float32)
    R = np.zeros(n, np.float32)
    seg = bar * 2
    for k in range(int(total / seg) + 2):
        a0 = k * seg
        chord = prog[k % 4]
        i0, i1 = int(a0 * sr), min(n, int((a0 + seg + 0.6) * sr))
        if i0 >= n:
            break
        tt = t[i0:i1] - a0
        env = np.minimum(1, tt / 0.9) * np.exp(-np.maximum(0, tt - seg) / 0.25)
        for j, m in enumerate(chord):
            fr = f(m)
            w = sum(np.sin(2 * np.pi * fr * h * tt + j) / h ** 1.6 for h in (1, 2, 3, 4))
            det = np.sin(2 * np.pi * fr * 1.004 * tt)
            L[i0:i1] += (0.05 * w + 0.025 * det) * env
            R[i0:i1] += (0.05 * w - 0.02 * det) * env
        # bass on each beat
        root = f(chord[0] - 24)
        for b in range(8):
            s0 = a0 + b * beat
            j0, j1 = int(s0 * sr), min(n, int((s0 + beat * 0.9) * sr))
            if j0 >= n:
                break
            u = t[j0:j1] - s0
            v = 0.10 * np.sin(2 * np.pi * root * u) * np.exp(-u / 0.35) * np.minimum(1, u / 0.01)
            L[j0:j1] += v
            R[j0:j1] += v
    # soft kick on 1 and 3, closed hat on 8ths
    for k in range(int(total / beat) + 1):
        s0 = k * beat
        j0 = int(s0 * sr)
        if j0 >= n:
            break
        if k % 2 == 0:
            j1 = min(n, j0 + int(0.25 * sr))
            u = t[j0:j1] - s0
            kick = 0.22 * np.sin(2 * np.pi * (48 + 70 * np.exp(-u / 0.03)) * u) * np.exp(-u / 0.12)
            L[j0:j1] += kick
            R[j0:j1] += kick
        for half in (0, 0.5):
            h0 = int((s0 + half * beat) * sr)
            h1 = min(n, h0 + int(0.05 * sr))
            if h0 >= n:
                continue
            noise = rs.randn(h1 - h0).astype(np.float32)
            noise = np.diff(np.concatenate([[0], noise]))
            e = np.exp(-np.arange(h1 - h0) / sr / 0.012)
            amp = 0.025 if half == 0 else 0.018
            L[h0:h1] += amp * noise * e
            R[h0:h1] += amp * noise * e * 0.8

    def whoosh(at, dur=0.7, amp=0.32):
        j0 = max(0, int((at - dur * 0.7) * sr))
        j1 = min(n, j0 + int(dur * sr))
        m = j1 - j0
        if m <= 0:
            return
        noise = rs.randn(m).astype(np.float32)
        # sweeping one-pole low-pass
        out = np.zeros(m, np.float32)
        y = 0.0
        for i in range(m):
            p = i / m
            c = 0.02 + 0.35 * math.sin(math.pi * p) ** 2
            y += c * (noise[i] - y)
            out[i] = y
        env = np.sin(np.pi * np.arange(m) / m) ** 2
        pan = np.linspace(-0.6, 0.6, m)
        L[j0:j1] += amp * out * env * (1 - pan) / 1.3
        R[j0:j1] += amp * out * env * (1 + pan) / 1.3

    for it in seq[1:]:
        whoosh(it["globalStart"])
    # intro sting: whoosh + low boom
    whoosh(0.55, 0.8, 0.35)
    b0 = int(0.55 * sr)
    u = np.arange(int(1.4 * sr)) / sr
    boom = 0.45 * np.sin(2 * np.pi * (42 + 30 * np.exp(-u / 0.08)) * u) * np.exp(-u / 0.5)
    L[b0:b0 + len(u)] += boom[: n - b0]
    R[b0:b0 + len(u)] += boom[: n - b0]
    # fade out at the end
    fo = int(1.5 * sr)
    ramp = np.linspace(1, 0, fo)
    L[-fo:] *= ramp
    R[-fo:] *= ramp
    st = np.stack([L, R], 1).reshape(-1)
    st = st / max(1e-6, np.abs(st).max()) * 0.9
    path = os.path.join(ep_dir, "music.wav")
    write_wav(path, st, sr, stereo=True)
    return path


def open_page(pw, data):
    browser = pw.chromium.launch(executable_path=CHROME, args=["--disable-gpu", "--hide-scrollbars", "--force-color-profile=srgb", "--font-render-hinting=none"])
    page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
    page.add_init_script("window.__DATA__ = " + json.dumps(data, ensure_ascii=False) + ";")
    page.goto("file://" + os.path.join(ROOT, "template.html"))
    page.wait_for_function("window.renderAt !== undefined")
    page.evaluate("window.__ready")
    page.evaluate("document.fonts.ready")
    return browser, page


def scene_data(ep, ch, states, colors, it):
    return {"ep": ep, "channel": ch, "states": states, "colors": colors, "scene": it}


def render_scene(args):
    """Render one scene to its own MP4 (run in a worker process)."""
    i, it, data, work = args
    from playwright.sync_api import sync_playwright
    final = os.path.join(work, f"scene{i:02d}.mp4")
    tmp = os.path.join(work, f"scene{i:02d}.part.mp4")
    with sync_playwright() as pw:
        browser, page = open_page(pw, data)
        ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
                               "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-r", str(FPS), "-g", "60", tmp],
                              stdin=subprocess.PIPE)
        for f in range(it["nframes"]):
            page.evaluate("t => renderAt(t)", f / FPS)
            ff.stdin.write(page.screenshot(type="jpeg", quality=92))
        ff.stdin.close()
        rc = ff.wait()
        browser.close()
    if rc != 0:
        raise RuntimeError(f"ffmpeg failed on scene {i}")
    os.replace(tmp, final)
    return i, it["nframes"]


def write_metadata(ch, ep, ep_dir, total):
    yt, cy = ep.get("youtube", {}), ch.get("youtube", {})
    lines = [yt.get("description", "").strip(), ""]
    lines.append("Sources:")
    seen = set()
    for st in ep["stories"]:
        for src in st.get("sources", []):
            if src["url"] in seen:
                continue
            seen.add(src["url"])
            lines.append(f"- {src['name']}: {src['url']}")
    lines += ["", "Narration is an AI-generated voice. Script researched and written with AI from the sources above; "
              "visuals are illustrative graphics, not footage.", "", "#Shorts"]
    desc = "\n".join(lines)[:4900]
    tags, n = [], 0
    for tg in list(yt.get("tags", [])) + list(cy.get("base_tags", [])):
        tg = tg.replace("<", "").replace(">", "").strip()
        if tg and tg.lower() not in {x.lower() for x in tags} and n + len(tg) + 3 <= 480:
            tags.append(tg)
            n += len(tg) + 3
    meta = {
        "channel": ch["id"], "date": ep["date"], "file": "short.mp4", "duration_s": round(total, 2),
        "title": yt.get("title", "")[:100], "description": desc, "tags": tags,
        "category_id": cy.get("category_id", "25"), "privacy_status": cy.get("privacy_status", "public"),
        "default_language": cy.get("default_language", "en"), "default_audio_language": cy.get("default_audio_language", "en"),
        "made_for_kids": cy.get("made_for_kids", False), "contains_synthetic_media": cy.get("contains_synthetic_media", True),
        "refresh_token_secret": cy.get("refresh_token_secret", ""),
    }
    json.dump(meta, open(os.path.join(ep_dir, "metadata.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return meta


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("channel_dir")
    ap.add_argument("episode_dir")
    ap.add_argument("--stills", default="")
    ap.add_argument("--workers", type=int, default=int(os.environ.get("RENDER_WORKERS", "2")))
    ap.add_argument("--audio-only", action="store_true", help="re-mix sound onto the already rendered scenes")
    a = ap.parse_args()
    ch = load(os.path.join(a.channel_dir, "channel.json"))
    ep_dir = os.path.abspath(a.episode_dir)
    ep = load(os.path.join(ep_dir, "episode.json"))
    tm = load(os.path.join(ep_dir, "timings.json"))
    states = load(os.path.join(ROOT, "assets", "states.json"))
    seq, colors, total = plan(ep, tm, ch)
    print(f"{len(seq)} scenes, {total:.1f}s")

    if a.stills:
        from playwright.sync_api import sync_playwright
        out = os.path.join(ep_dir, "stills")
        os.makedirs(out, exist_ok=True)
        with sync_playwright() as pw:
            for spec in a.stills.split(","):
                si, tt = spec.split(":")
                browser, page = open_page(pw, scene_data(ep, ch, states, colors, seq[int(si)]))
                page.evaluate("t => renderAt(t)", float(tt))
                p = os.path.join(out, f"s{si}_{tt}.jpg")
                page.screenshot(path=p, type="jpeg", quality=90)
                print(p)
                browser.close()
        return

    work = os.path.join(ep_dir, "scenes")
    os.makedirs(work, exist_ok=True)
    t0 = time.time()
    jobs = [(i, it, scene_data(ep, ch, states, colors, it), work) for i, it in enumerate(seq)]
    jobs.sort(key=lambda j: -j[1]["nframes"])  # longest first balances the workers
    if not a.audio_only:
        from concurrent.futures import ProcessPoolExecutor
        with ProcessPoolExecutor(max_workers=max(1, a.workers)) as ex:
            for i, nf in ex.map(render_scene, jobs):
                print(f"scene {i}: {nf} frames, {time.time()-t0:.0f}s elapsed", flush=True)

    narr = build_narration(ep_dir, seq, total)
    music = build_music(ep_dir, seq, total)
    lst = os.path.join(work, "list.txt")
    with open(lst, "w") as fh:
        for i in range(len(seq)):
            fh.write(f"file 'scene{i:02d}.mp4'\n")
    silent = os.path.join(work, "video.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", silent], check=True)
    vol = ch.get("music_volume_db", -21)
    fc = ("[1:a]aresample=44100,highpass=f=70,equalizer=f=160:t=q:w=1.2:g=3,equalizer=f=3200:t=q:w=1.5:g=2,"
          "acompressor=threshold=-20dB:ratio=3:attack=5:release=90,pan=stereo|c0=c0|c1=c0,asplit=2[v1][v2];"
          f"[2:a]volume={vol}dB[m];[m][v2]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=450[md];"
          "[v1][md]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")
    out = os.path.join(ep_dir, "short.part.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", narr, "-i", music, "-filter_complex", fc,
                    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], check=True)
    os.replace(out, os.path.join(ep_dir, "short.mp4"))
    write_metadata(ch, ep, ep_dir, total)
    print(f"done: {os.path.join(ep_dir, 'short.mp4')} ({time.time()-t0:.0f}s)")


if __name__ == "__main__":
    main()
