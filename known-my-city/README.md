# Known My City
Your City. Your Stories. A local news, video, business, events and jobs app. First city: Ballari.

| Folder | What it is |
|---|---|
| `api/` | Node, Express and TypeScript API on PostgreSQL with PostGIS |
| `web/` | React app for phones and desktop (`index.html`) and the admin dashboard (`admin.html`) |

## Just look at it
Needs only Node 22: `cd web && npm install && npm run dev:demo`, then open localhost:5173. The dashboard is at `localhost:5173/#admin`.

## Run it
Needs Node 22 and Docker.

    docker compose up -d
    cd api && npm install && cp .env.example .env     # set JWT_SECRET, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
    npm run seed:local            # real starter content for Ballari; --empty for none
    npm run start:local           # http://localhost:4000

    cd ../web && npm install && npm run dev           # app: localhost:5173   admin: localhost:5173/admin.html

`npm run build:demo` in `web/` makes the preview that runs without a server. Set `VITE_API_URL` when building for production, and `VITE_GOOGLE_MAPS_KEY` for a real map.

Tests need an empty database seeded with `--demo`: `DATABASE_URL=... JWT_SECRET=... NODE_ENV=test npm test`.

## Starter content
`api/src/seed-data.ts` holds real Ballari records, checked on 28 December 2026: 87 places, 15 stories (one waiting for an editor), 5 job notices and 1 event, each with a link to its source. Listings carry no ratings or prices, and hours only where the business publishes them. Phone numbers and addresses come from public pages, so confirm them with the owners. `api/src/fixtures.ts` holds invented records used only by the tests (`--demo`).

## Add hundreds more places from OpenStreetMap
    cd api && npm run import:places

This asks OpenStreetMap for shops, restaurants, clinics, hotels and more within 7 km of the city centre. New places wait in the dashboard for a Business Manager; add `--approve` to put them live at once. Running it again adds only what is new. The licence allows storing the data if you credit "© OpenStreetMap contributors", which each listing does. First run on 28 December 2026: 222 places found, 207 new. If the main server cannot be reached the import tries a mirror; `OVERPASS_URL` picks a server of your own. Behind a proxy, set `NODE_USE_ENV_PROXY=1`.

## Add places from Overture Maps
```
cd api && npm run import:overture                # places Overture is at least 70% sure of
npm run import:overture -- --min 0.5             # the less certain ones too
```
Reads the file saved in `api/data`, so it needs no internet or key. New places wait in the dashboard; places already listed are skipped. For fresh data or another city, run `api/scripts/overture.py` (instructions at its top).

## Add places from a spreadsheet
Dashboard, Listings, Upload spreadsheet. Save the sheet as CSV with these columns: `name, category, address, phone, whatsapp, lat, lng, opens, closes, closed_on, description`. Only the first three are required. Rows with a problem are listed with the reason, and the rest wait for approval.

## Google and Justdial
- **Google:** set `GOOGLE_PLACES_KEY` (Places API New, billing on) and Explore shows live Google results with ratings, phone numbers and open or closed. Google's terms forbid saving them, so they stay on screen only. `GOOGLE_PLACES_DAILY` caps the searches in a day. Without a key the same button opens Google Maps.
- **Justdial:** no import. Copying its listings needs a written licence. If you get one, load them like any other listing with `source: 'partner'`.

## How the news desk works
1. Add a source in the dashboard. It cannot be switched on until its permission is recorded.
2. Every 20 minutes the API reads the enabled feeds, works out the city from the headline and text, and skips stories that are not local.
3. The same link is dropped. The same story from another publisher is kept but linked to the first.
4. Every story waits for an editor. It cannot be approved without a summary in our own words, and a summary too close to the publisher's text is refused.
5. Readers see the headline, our summary, the publisher, the date and a link to the original.

## Pictures
Stories show a real, credited file photo (`web/src/photos.ts`, from Wikimedia Commons) until they have their own. To show a publisher's photo, tick "Images are licensed too" on that news source once you have written permission; new stories from its feed then carry their picture. Editors can also paste a licensed image link on any story. Keep the credits: the licences require them.

## Adding a city
Dashboard, Cities, Add: code, names, position and the spellings news sites use. No code change. Turn on "Open" when its desk is ready. Every content row carries a `city_id`, and staff other than Super Admins see only their own city.

## Not built yet
- **Flutter app.** Same API; it needs a machine that can reach pub.dev.
- **Push notifications.** Alerts show inside the app. Phone push needs a Firebase project.
- **Payments.** Subscriptions and ads are recorded by staff. Online payment needs a gateway account.
- **Video conversion.** Files play as uploaded. Before launch, convert to adaptive streaming (Cloudflare Stream or an ffmpeg worker).
- **Password reset and phone sign-in.** Both need an email or SMS provider.

Written but not tried against the live service: Cloudflare R2 or S3 uploads, Google Places search, Google Maps.

## Before launch
- Written permission from each publisher. Ask Belagayithu first: it is local to Ballari.
- Native speakers read `web/src/i18n.ts` in Kannada, Telugu and Hindi.
- A lawyer reviews the draft privacy policy, and your duties as a news aggregator and video host under the IT Rules.
- Confirm each starter listing with its owner, and check that Naukri and the listing sites are happy to be linked.
- Social links: fill in `SOCIAL` in `web/src/account.tsx`.

## Add YouTube Shorts
Dashboard, Shorts, Add from YouTube. Paste one or more links; the title and creator are filled in and the videos wait for approval. To search YouTube from the same place, create a YouTube Data API v3 key in Google Cloud and put it in `api/.env` as `YOUTUBE_KEY`. Videos always play in YouTube's own player.
