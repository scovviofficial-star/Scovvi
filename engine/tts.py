#!/usr/bin/env python3
"""Narration for one episode, in the channel's voice language.

Engine "indic-tts": AI4Bharat Indic-TTS (FastPitch + HiFiGAN), open models for
13 Indian languages: as bn brx gu hi kn ml mni mr or raj ta te (and en).
The model for a language is downloaded once by scripts/setup.sh into
$MODELS_DIR/<lang>/<lang>.

Writes EPISODE_DIR/voice/*.wav and EPISODE_DIR/timings.json.
Usage: python3 engine/tts.py CHANNEL_DIR EPISODE_DIR
"""
import json, os, sys, time, unicodedata, warnings

warnings.filterwarnings("ignore")
MODELS_DIR = os.environ.get("MODELS_DIR", os.path.expanduser("~/models"))


def trim(wav, sr, thresh=0.02, keep_head=0.06, keep_tail=0.12):
    """Cut the model's long leading/trailing silence so the read sounds brisk."""
    import numpy as np
    x = np.asarray(wav, dtype=np.float32)
    loud = np.where(np.abs(x) > thresh * max(1e-6, np.abs(x).max()))[0]
    if len(loud) == 0:
        return x
    return x[max(0, loud[0] - int(keep_head * sr)): min(len(x), loud[-1] + int(keep_tail * sr))]


def scenes_of(ep):
    out = [("intro", ep["intro"]["narration"])]
    out += [(f"story{i+1}", s["narration"]) for i, s in enumerate(ep["stories"])]
    out.append(("outro", ep["outro"]["narration"]))
    return out


def main():
    ch_dir, ep_dir = sys.argv[1], sys.argv[2]
    ch = json.load(open(os.path.join(ch_dir, "channel.json"), encoding="utf-8"))
    ep = json.load(open(os.path.join(ep_dir, "episode.json"), encoding="utf-8"))
    v = ch["voice"]
    if v["engine"] != "indic-tts":
        sys.exit(f"voice engine {v['engine']} not supported yet")
    M = os.path.join(MODELS_DIR, v["lang"], v["lang"])
    cfg = json.load(open(f"{M}/fastpitch/config.json", encoding="utf-8"))
    allowed = set(cfg["characters"]["characters"]) | set(cfg["characters"]["punctuations"]) | {" "}

    problems = []
    for name, items in scenes_of(ep):
        for it in items:
            bad = sorted({c for c in unicodedata.normalize("NFC", it["say"]) if c not in allowed})
            if bad:
                problems.append(f"{name}: {it['say']!r} -> unsupported {bad}")
    if problems:
        print("Narration has characters this voice cannot read. Spell numbers, symbols and English words "
              "in the channel's script (e.g. 'ఎనిమిది వందల యాభై', 'ఐపీఎల్'):", file=sys.stderr)
        print("\n".join(problems), file=sys.stderr)
        sys.exit(2)

    cfg["model_args"]["speakers_file"] = f"{M}/fastpitch/speakers.pth"
    cfg["speakers_file"] = f"{M}/fastpitch/speakers.pth"
    tmp_cfg = os.path.join(ep_dir, ".fp_config.json")
    json.dump(cfg, open(tmp_cfg, "w", encoding="utf-8"), ensure_ascii=False)

    from TTS.utils.synthesizer import Synthesizer
    t0 = time.time()
    syn = Synthesizer(tts_checkpoint=f"{M}/fastpitch/best_model.pth", tts_config_path=tmp_cfg,
                      tts_speakers_file=f"{M}/fastpitch/speakers.pth",
                      vocoder_checkpoint=f"{M}/hifigan/best_model.pth",
                      vocoder_config=f"{M}/hifigan/config.json", use_cuda=False)
    if hasattr(syn.tts_model, "length_scale"):
        syn.tts_model.length_scale = float(v.get("pace", 0.9))
    sr = syn.output_sample_rate
    out_dir = os.path.join(ep_dir, "voice")
    os.makedirs(out_dir, exist_ok=True)
    timings = {"sample_rate": sr, "scenes": []}
    for name, items in scenes_of(ep):
        rows = []
        for j, it in enumerate(items):
            wav = trim(syn.tts(unicodedata.normalize("NFC", it["say"]), speaker_name=v.get("speaker", "male")), sr)
            path = os.path.join(out_dir, f"{name}_{j}.wav")
            syn.save_wav(wav, path)
            rows.append({"file": os.path.relpath(path, ep_dir), "say": it["say"], "caption": it.get("caption", ""),
                         "dur": round(len(wav) / sr, 3)})
            print(f"  {name}[{j}] {rows[-1]['dur']:.2f}s", flush=True)
        timings["scenes"].append({"name": name, "sentences": rows})
    json.dump(timings, open(os.path.join(ep_dir, "timings.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.remove(tmp_cfg)
    print(f"voice done in {time.time()-t0:.1f}s")


if __name__ == "__main__":
    main()
