# YouTube Autopilot

Daily, fully automatic YouTube Shorts: Claude researches the news, writes the script, voices it,
animates it, and posts it. One engine, any number of channels.

```
Scheduled Claude run (cloud, daily)                      GitHub release              Buffer        YouTube
 research → episode.json → voice → render → check  ──►  public video link  ──►  post now  ──►  Short
 (PLAYBOOK.md)
```

## Layout
| Path | What it is |
|---|---|
| `channels/<id>/channel.json` | One file per channel: name, niche, research brief, voice language, colours, YouTube settings |
| `channels/<id>/episodes/<date>/episode.json` | That day's script (written by Claude) |
| `engine/tts.py` | Voice: AI4Bharat Indic-TTS (Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Odia, Assamese…) |
| `engine/scenes.js`, `engine/story.html`, `engine/render.py` | Visual storytelling: 26 animated illustrated scenes (maps, parliament, speaker, debate, money, weather, sports, markets, transport, …), English captions, original music bed |
| `SCENES.md` | Scene catalogue: which scene to use for what, and its parameters |
| `scripts/` | `setup.sh`, `validate_episode.py`, `make_episode.sh`, `publish.sh` (public video link for Buffer) |
| `PLAYBOOK.md` | The exact daily procedure the scheduled Claude run follows |
| `SETUP.md` | One-time setup (3 clicks) |

## Channels
| id | language | schedule |
|---|---|---|
| `telugu-top5` | StorySphere Telugu — Telugu voice, English text | daily ~6:21 AM IST |
| `kannada-top5` | StorySphere Kannada — Kannada voice, English text | daily ~6:33 AM IST |

## Add a new channel
1. Copy `channels/telugu-top5` to `channels/<new-id>` and delete its `episodes/` folder contents except one example.
2. Edit `channel.json`: `display_name`, `logo_text`, `niche`, `research_brief`, `voice.lang` (te, hi, ta, kn, ml, bn, mr, gu, or, as…),
   `categories` (labels + colours), `posting.buffer_channels` (the new channel's name in Buffer).
3. Create the YouTube channel and add it in Buffer (Add channel → YouTube).
4. Ask Claude to create the daily scheduled task for the new channel.

Notes
- Niches about health, finance or legal advice: YouTube does not monetise AI personas presenting sensitive topics; keep those channels factual/news-style.
- Map shapes: @svg-maps/india (CC BY 4.0). Fonts: Inter, Inter Tight, Noto Sans Telugu, Anek Telugu (SIL OFL). Voices: AI4Bharat Indic-TTS (MIT licence).
