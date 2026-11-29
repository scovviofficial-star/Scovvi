# YouTube Autopilot

Daily, fully automatic YouTube Shorts: Claude researches the news, writes the script, voices it,
animates it, and posts it. One engine, any number of channels.

```
Scheduled Claude run (cloud, daily)                 GitHub (this repo)                 YouTube
 research → episode.json → voice → render  ──►  release ep-<channel>-<date>  ──►  Action uploads Short
 (PLAYBOOK.md)                                   short.mp4 + metadata.json         (uploader/, workflow)
```

## Layout
| Path | What it is |
|---|---|
| `channels/<id>/channel.json` | One file per channel: name, niche, research brief, voice language, colours, YouTube settings |
| `channels/<id>/episodes/<date>/episode.json` | That day's script (written by Claude) |
| `engine/tts.py` | Voice: AI4Bharat Indic-TTS (Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Odia, Assamese…) |
| `engine/template.html`, `engine/render.py` | 1080×1920 animated scenes (seat charts, state maps, counters, ship, trophy, stats), captions, original music bed |
| `scripts/` | `setup.sh`, `validate_episode.py`, `make_episode.sh`, `publish.sh` |
| `uploader/`, `.github/workflows/upload.yml` | Uploads each new release to the right YouTube channel |
| `PLAYBOOK.md` | The exact daily procedure the scheduled Claude run follows |
| `SETUP.md` | One-time Google + GitHub setup (for you) |

## Add a new channel
1. Copy `channels/telugu-top5` to `channels/<new-id>` and delete its `episodes/` folder contents except one example.
2. Edit `channel.json`: `display_name`, `logo_text`, `niche`, `research_brief`, `voice.lang` (te, hi, ta, kn, ml, bn, mr, gu, or, as…),
   `categories` (labels + colours), `youtube.refresh_token_secret` → `YT_REFRESH_TOKEN_<NEW_ID>`, `default_audio_language`.
3. Create the YouTube channel, get its refresh token (SETUP.md part C) and add the secret.
4. Ask Claude to create the daily scheduled task for the new channel.

Notes
- Niches about health, finance or legal advice: YouTube does not monetise AI personas presenting sensitive topics; keep those channels factual/news-style.
- Map shapes: @svg-maps/india (CC BY 4.0). Fonts: Inter, Inter Tight, Noto Sans Telugu, Anek Telugu (SIL OFL). Voices: AI4Bharat Indic-TTS (MIT licence).
