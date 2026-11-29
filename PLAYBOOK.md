# Daily episode playbook (for the scheduled Claude run)

Follow this exactly, once per channel per day. Work in the repository root.
Today's date = the current date in Asia/Kolkata (IST). `CH` = the channel id you were given.

## 0. Setup (fresh workspace every run)
```
scripts/setup.sh CH
```
Read `channels/CH/channel.json`: niche, research_brief, voice language, categories, stories_per_episode.
If the Buffer channel already has a post for today's episode, stop: today is done.

## 1. Research (about 10–15 searches)
- Use WebSearch in **extended** mode with dated queries ("India news <Month D, YYYY>", "<state> news <date>", "India sports <date>",
  "Sensex Nifty <date>", "ISRO / tech India <date>"...). Then WebFetch 4–8 of the best result pages to read details.
- Only stories from the last 24–36 hours. Every fact you use (numbers, names, outcomes) must appear in a page you fetched today.
  Prefer two independent outlets; government sources (PIB, newsonair.gov.in, ministry sites) count as strong.
- Follow the channel's research_brief. Skip: crime details, deaths/accident victims, graphic or distressing events, rumours,
  unverified social-media claims, anything about minors. On contested politics give each side one neutral line; no opinions.
- Never write that something "will" happen if the source says "proposed" or "expected" — keep the source's certainty.

## 2. Write `channels/CH/episodes/<today>/episode.json`
Copy the structure of the most recent episode in `channels/CH/episodes/`. Rules:
- `date_label`: e.g. `MON · 30 NOV 2026` (English, caps).
- Per story: `category` (a key of channel.json categories), `headline` (English, ≤ 60 chars, punchy, no clickbait),
  `facts` (2–3 English lines, ≤ 48 chars each), `visual`, `narration`, `sources` (name + url of pages you fetched).
- `narration`: 1–3 sentences per story, each `{ "say": <voice language>, "caption": <English translation of that sentence> }`.
  Total spoken time target 60–80 s (≈ 230–300 Telugu words overall).
  **`say` must use only the voice language's script**: spell every number in words (850 → ఎనిమిది వందల యాభై,
  2029 → రెండు వేల ఇరవై తొమ్మిది, 75% → డెబ్బై ఐదు శాతం), transliterate English terms (IPL → ఐపీఎల్, ISRO → ఇస్రో,
  GDP → జీడీపీ). Only these punctuation marks: `. , ? ! ' : ;`. No digits, Latin letters, ₹, %, hyphens, quotes or ZWNJ.
  Keep sentences short and in plain news Telugu (as a TV newsreader would say them).
- `visual` — pick what shows the story's key number or idea:
  - `{"type":"seats","from":A,"to":B,"label":"...","badge":"+50%"}` — seat counts / parliament (≤ 1200)
  - `{"type":"map","state":"ap","from":A,"to":B,"label":"..."}` — a state + a number (small counts render as seat squares);
    money: add `"prefix":"₹"`, optional `"icon":"drop"`. States: an ap ar as br ch ct dd dl dn ga gj hp hr jh jk ka kl ld mh ml mn mp mz nl or pb py rj sk tg tn tr up ut wb.
    Never draw the whole map of India.
  - `{"type":"stat","from":0,"to":N,"prefix":"₹","suffix":" cr","label":"...","icon":"rupee","bars":[3,5,4,8]}` —
    any number; icons: rupee up down gavel rain rocket chip globe film ball health plane bolt. `"text":"7.3%"` shows fixed text instead of counting.
  - `{"type":"ship","big":"7/7","label":"..."}` — navy/defence; `{"type":"trophy","big":"4th","stars":4,"label":"..."}` — wins/titles.
- `youtube.title` (English, ≤ 95 chars, ends with `#Shorts`), `youtube.description` (English numbered summary of the 5 stories),
  `youtube.tags` (8–12 English tags for today's topics). Sources and the AI-voice note are added automatically.
- Then: `python3 scripts/validate_episode.py channels/CH channels/CH/episodes/<today>` and fix anything it reports.

## 3. Make the video
```
scripts/make_episode.sh CH <today>
```
(≈ 12–15 min). Then **look at every JPEG in `episodes/<today>/stills/`** with the Read tool. Fix and re-run if text overflows,
overlaps, is cut off, or a visual is empty. Check the final duration is 50–120 s.

## 4. Fact check (before publishing)
Re-read each `caption` and `fact` against the fetched pages. Remove or fix anything not supported. If you changed text, re-run step 3.

## 5. Publish (Buffer)
```
git add channels/CH/episodes/<today>/episode.json && git commit -m "CH <today>" && git push origin HEAD:youtube-autopilot
scripts/publish.sh CH <today>        # prints the public video URL (must say HTTP 200)
```
Then post with the **Buffer** connector tools (load them with ToolSearch "buffer" if they are deferred):
1. List Buffer channels and pick the one(s) named in `channel.json → posting.buffer_channels` (the YouTube channel; plus any in `also_post_to`).
2. Create a post that is **shared now** (not queued) with: the video URL from `video_url.txt`;
   YouTube title = `metadata.json → title`; text/description = `metadata.json → description`. If the tool has a tags field, pass `metadata.json → tags`.
3. Read the post back and confirm its status is sent/published (or scheduled within minutes). If Buffer rejects the video URL, wait 2 minutes and retry once.
Never commit mp4/wav files (they are git-ignored). Never post anything except the episode you just made and checked.

## 6. Report
Send the user one short message (SendUserMessage): the 5 headlines, video length, and the YouTube/Buffer post link.
If anything failed, say what and where, and include the public video URL so they can post it by hand.
