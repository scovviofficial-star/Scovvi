# Known My City: notes for Claude Code
Hyperlocal city app, "Your City. Your Stories." First city: Ballari, Karnataka. Built in a claude.ai chat; this file carries over what that chat knew. Setup commands are in README.md.

## Layout
- `api/`: Express 4, TypeScript, PostgreSQL + PostGIS. Routes in `src/app.ts`, reads and search in `src/content.ts`, news feeds in `src/ingest.ts`, place imports in `src/osm.ts` and `src/import.ts`, schema in `db/`.
- `web/`: React 18 + Vite. Screens in `src/screens.tsx`, `shorts.tsx`, `account.tsx`; dashboard in `admin.tsx`; words in `i18n.ts` (en|kn|te|hi).
- Shared by both: `api/src/roles.ts`, `intent.ts`, `hours.ts`, `seed-data.ts`, `places.ts` (Overture type mapping, duplicate check, spreadsheet reader).
- Preview mode (`npm run dev:demo`) has no server: `web/src/demo.ts` answers the same routes from `seed-data.ts` in the browser. When you add or change an API route, change `demo.ts` too, and raise its storage key (`kmc-real-N`) when the seed data changes.

## Check your work
- `npx tsc --noEmit -p .` in `api/` and `npx tsc --noEmit` in `web/`.
- 18 API tests need an empty database seeded with `--demo` (invented records in `src/fixtures.ts`, for tests only).
- Never edit `001_init.sql` once a live database exists; add the next number, such as `003_*.sql`.

## Rules the owner set, or the law sets
- Real data only. Never invent businesses, news, reviews, ratings, view counts, jobs or events. Leave a section empty instead. Each record keeps its `source_url`.
- No AI-made pictures. Real photos with their credit (`web/src/photos.ts`), or a category icon.
- News: our own headline and short summary, publisher name, date and link. No copied text or photos without written permission. Serious stories wait for an editor.
- Do not scrape Justdial or Google. Google results come from the Places API, shown live with "Google Maps" credit and never saved, except the place id. Never draw them on a non-Google map.
- OpenStreetMap data may be saved; keep the "(c) OpenStreetMap contributors" credit.
- Overture Maps data may be saved; keep the "Overture Maps Foundation" credit and the licence line in `api/data/overture-*.json`.
- Imported and uploaded places go in as pending. Bulk approval skips anything a person sent in.
- Sponsored items are always labelled. No buttons that do nothing.
- Every content row has a `city_id`. A new city needs no code change.
- Look: simple, premium glass (owner's request, 30 December 2026). Colours changed the same day from orange and purple at the owner's request: midnight blue #0A1118 with a fixed blue and teal glow, see-through cards, real blur only on things that float (bars, sheets, photo captions). One accent, aqua #5CE1D0, for the main button, add button and active states; white and soft blue-grey for the rest. To try another accent, change `--accent`, `--on` (text on it) and `--link`, then the logo in `ui.tsx` and the icons in `web/public`. Tokens are at the top of `web/src/app.css`. Write `-webkit-backdrop-filter` before `backdrop-filter`, or the build drops the standard one.
- Keep keys in `api/.env`. Never commit them or put them in chat.

## State on 28 December 2026
Works and tested: onboarding, home, news, Shorts, directory, search, events, jobs, accounts, claims, reviews, dashboard with roles, four languages.
Content: 87 places, 15 stories (1 pending), 5 jobs, 1 event, 2 photo Shorts of the fort. Gyms and salons are empty.
Nine food and hotel listings came from yappe.in, which may copy Google. Confirm them with the owners or replace them.

OpenStreetMap import: run live once in a throwaway database (222 found, 207 new, all pending). The places are not in the repo; run it again on the real database.
Overture Maps import: `api/data/overture-ballari.json` holds 1,279 places that Overture is at least 50% sure of (release 2026-12-16.0). Run in a throwaway database on 30 December 2026: 547 new at the default 70%, 372 more at 50%, all pending. Some have the wrong category, some are closed or repeated, so look before approving. Few electricians, plumbers or tailors are in any public source: collect those with the spreadsheet upload.
Written, never run against the live service: Google Places, Google Maps, R2/S3 uploads.

## Next
1. Once the real database exists, run `npm run import:places` and `npm run import:overture` in `api/`, then approve places in the dashboard.
2. Add `GOOGLE_PLACES_KEY` and test live Google results.
3. Add the owner's own clients as complete listings (address, hours, photos, video).
4. Flutter app on the same API (the original brief asked for Flutter; the chat could not reach pub.dev). Then push notifications, payments, password reset, video conversion.
5. Hosting: API and database, web files, storage bucket.
6. Before launch: publisher permissions, native check of Kannada, Telugu and Hindi, legal review.
Open question for the owner: is the name "Known My City" or "Know My City"?
