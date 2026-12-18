# Daily episode playbook (for the scheduled Claude run)

Follow this exactly, once per channel per day. Work in the repository root.
Today's date = the current date in Asia/Kolkata (IST). `CH` = the channel id you were given.

## 0. Setup (fresh workspace every run)
```
scripts/setup.sh CH
```
Read `channels/CH/channel.json`: niche, research_brief, voice language, categories, stories_per_episode.
If the Buffer channel already has a post created today (list posts for that channel, created since 00:00 IST), stop: today is done.

**Branding.** The channels are **StorySphere Telugu** and **StorySphere Kannada** (logo "SS"). They are story channels, not
news brands: never call the channel or the video "news" (no "News" in titles, descriptions, tags, intro or outro). The stories
themselves are today's events from India, told as short visual stories.

## 1. Research (about 10–15 searches)
- Use WebSearch in **extended** mode with dated queries ("India news <Month D, YYYY>", "<state> news <date>", "India sports <date>",
  "Sensex Nifty <date>", "ISRO / tech India <date>"...). Then WebFetch 4–8 of the best result pages to read details.
- Only stories from the last 24–36 hours. Every fact you use (numbers, names, outcomes) must appear in a page you fetched today.
  Prefer two independent outlets; government sources (PIB, newsonair.gov.in, ministry sites) count as strong.
- Follow the channel's research_brief. Skip: crime details, deaths/accident victims, graphic or distressing events, rumours,
  unverified social-media claims, anything about minors. On contested politics give each side one neutral line; no opinions.
- Never write that something "will" happen if the source says "proposed" or "expected" — keep the source's certainty.

## 2. Write `channels/CH/episodes/<today>/episode.json`
The video is **visual storytelling**: every sentence is acted out by an animated scene. Copy the structure of the most
recent episode in `channels/CH/episodes/` (it shows every field). Rules:
- `date_label`: e.g. `MON · 30 NOV 2026` (English, caps).
- `intro` / `outro`: copy them from the most recent episode of this channel (they carry the StorySphere welcome and
  "Subscribe to StorySphere for stories like this every day."). Don't change their wording.
- Per story: `category` (a key of channel.json categories), `headline` (English, ≤ 60 chars; used in the description),
  `narration`, `sources` (name + url of pages you fetched today).
- `narration`: 2–3 sentences per story. Each item:
  `{ "say": <voice language>, "caption": <English>, "visual": {...} }` (or `"visuals": [{...}, {...}]` to show two scenes
  across one long sentence, in the order the sentence mentions them).
  - **`caption` follows the word order of `say`** (so the English on screen matches the picture and the voice).
  - Total spoken time target 60–80 s (≈ 230–300 Telugu words overall).
  - **`say` uses only the voice language's script**: spell every number in words (850 → ఎనిమిది వందల యాభై,
    2029 → రెండు వేల ఇరవై తొమ్మిది, 75% → డెబ్బై ఐదు శాతం), transliterate English terms (IPL → ఐపీఎల్, ISRO → ఇస్రో).
    Only `. , ? ! ' : ;` punctuation. No digits, Latin letters, ₹, %, hyphens or quotes. Short, plain newsreader sentences.
    Kannada examples: 850 → ಎಂಟು ನೂರ ಐವತ್ತು, 2029 → ಎರಡು ಸಾವಿರದ ಇಪ್ಪತ್ತೊಂಬತ್ತು, 33% → ಶೇಕಡಾ ಮೂವತ್ತಮೂರು, ₹2,000 → ಎರಡು ಸಾವಿರ ರೂಪಾಯಿ,
    3–2 → ಮೂರಕ್ಕೆ ಎರಡು, IT → ಐಟಿ, Sensex → ಸೆನ್ಸೆಕ್ಸ್. Kannada reads slower: aim for ≈ 200–240 words in total.
- `visual`: choose from **SCENES.md** the scene that *shows* what the sentence says (where → `map_zoom`, who said → `speaker`,
  two sides → `debate`, money → `money`, a number → `stat`, a match → `sport`, a win → `trophy`, …). Vary scenes; avoid the
  same scene twice in a row. Give the **first scene of every story a `kick`** (≤ 30 chars, caps, the story in a few words).
  Never put a real person's likeness in a scene — figures are generic; names appear only as text (`who`, labels).
- `youtube.title` (English, ≤ 95 chars): `StorySphere Telugu | 1 Dec 2026 | <hook>, <hook> #Shorts` (use the channel's own name).
  `youtube.description`: first line `Today's top 5 stories from India, told in <Language>.`, then a numbered summary of the 5 stories.
  `youtube.tags`: 8–12 English tags for today's topics. Sources and the AI-voice note are added automatically.
- If a story is about something scheduled for later today (a vote, a match), say it is scheduled; if it has already
  happened when you write, report the result.
- Then: `python3 scripts/validate_episode.py channels/CH channels/CH/episodes/<today>` and fix anything it reports.

## 3. Make the video
```
scripts/make_episode.sh CH <today>
```
(≈ 12–15 min). Then **look at every JPEG in `episodes/<today>/stills/`** (one per scene) with the Read tool — combine them into
one contact sheet with PIL to save steps. Fix and re-run if text overflows, overlaps, is cut off, a scene is empty, or a scene
doesn't match its sentence. Check the final duration is 50–120 s.

## 4. Fact check (before publishing)
Re-read each `caption` and `fact` against the fetched pages. Remove or fix anything not supported. If you changed text, re-run step 3.

## 5. Publish (Buffer)
```
git add channels/CH/episodes/<today>/episode.json && git commit -m "CH <today>" && git push origin HEAD:youtube-autopilot
scripts/publish.sh CH <today>        # pushes the video to branch media/CH and prints its public URL (must say HTTP 200 or 206)
```
(GitHub releases can't be created from Claude cloud sessions; publish.sh uses a media branch instead. If the push fails,
say so in the report.) Then post with the **Buffer** connector tools (load them with ToolSearch "buffer" if deferred):
1. `get_account` → organization; `list_channels` → the YouTube channel whose name matches `channel.json → posting.buffer_channels`.
2. `create_post` with: `channelId`, `schedulingType: "automatic"`, `mode: "shareNow"`, `text` = `metadata.json → description`,
   `assets: [{"video": {"url": <video_url.txt>}}]`, and
   `metadata.youtube = {type: "short", title: metadata.json → title, categoryId: channel.json → youtube.category_id,
   privacy: "public", madeForKids: false, isAiGenerated: true, notifySubscribers: true}`.
3. Wait about 2 minutes, then `get_post` and confirm `status` is `sent` with no `error`; the YouTube link is `externalLink`.
   If Buffer rejects the video URL, wait 2 minutes and retry once.
   If the post errors with "The daily posting limit for this channel has been reached", Buffer allows one post per
   rolling 24 h: wait until 24 h + 2 min after the channel's previous post `sentAt`, then `edit_post` that same post with
   `mode: "shareNow"` (don't create a second post). (`upload_asset` is not permitted on this connection; the URL asset works.)
Never commit mp4/wav files (they are git-ignored). Never post anything except the episode you just made and checked.

## 6. Report
Send the user one short message (SendUserMessage): the 5 headlines, video length, and the YouTube/Buffer post link.
If anything failed, say what and where, and include the public video URL so they can post it by hand.
