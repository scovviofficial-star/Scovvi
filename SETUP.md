# One-time setup: automatic posting to YouTube

About 20 minutes, once. After this, Claude makes and posts a Short every day by itself.
You need: the Google account that owns the YouTube channel, and your GitHub account (scovviofficial-star).

## A. YouTube channel
1. Open youtube.com → profile picture → **Create a channel** (or Settings → *Add or manage your channels* → **Create a channel** for a separate brand channel). Name it (e.g. *Telugu Top 5*).
2. Verify the channel with your phone at youtube.com/verify (needed for videos longer than 15 min and custom thumbnails; good to do anyway).

## B. Google Cloud project (one for all your channels)
1. Go to console.cloud.google.com → top bar project menu → **New project** → name `youtube-autopilot` → Create.
2. **APIs & Services → Library** → search *YouTube Data API v3* → **Enable**.
3. **APIs & Services → OAuth consent screen** (also called *Google Auth Platform*):
   - User type **External** → app name `YouTube Autopilot`, your email as support + developer contact → Save.
   - **Data access / Scopes** → Add `https://www.googleapis.com/auth/youtube.upload` → Save.
   - **Audience** → click **Publish app** → status becomes **In production**.
     (Important: in *Testing* status Google expires the login after 7 days and uploads would stop.)
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**
   - Application type **Web application**, name `autopilot`.
   - Authorized redirect URIs → add `https://developers.google.com/oauthplayground`
   - Create → copy the **Client ID** and **Client secret**.

## C. Get the channel's refresh token (repeat for each channel)
1. Open developers.google.com/oauthplayground
2. Gear icon (top right) → tick **Use your own OAuth credentials** → paste Client ID and Client secret → Close.
3. Left side, "Input your own scopes": `https://www.googleapis.com/auth/youtube.upload` → **Authorize APIs**.
4. Sign in → **choose the YouTube channel** (e.g. Telugu Top 5, not your personal channel) →
   you'll see "Google hasn't verified this app" → **Advanced → Go to YouTube Autopilot (unsafe)** → Allow. (It's your own app.)
5. Click **Exchange authorization code for tokens** → copy the **Refresh token**.

## D. GitHub repository
1. github.com → **New repository** → name `youtube-autopilot` → **Private** → Create (empty, no README).
   Tell Claude the name; Claude pushes the code into it.
2. In the repo: **Settings → Secrets and variables → Actions → New repository secret**, add three secrets:
   - `YT_CLIENT_ID` = Client ID from B4
   - `YT_CLIENT_SECRET` = Client secret from B4
   - `YT_REFRESH_TOKEN_TELUGU_TOP5` = refresh token from C5
   (Each new channel adds one more: `YT_REFRESH_TOKEN_<CHANNEL_ID>`.)
3. **Settings → Actions → General → Workflow permissions** → **Read and write permissions** → Save.

## E. Remove the "private only" lock (YouTube API audit)
Videos uploaded through a new, unaudited API project are locked to **private** by YouTube.
Fill in the free *YouTube API Services – Audit and Quota Extension Form* (support.google.com/youtube/contact/yt_api_form):
use case "uploading my own channel's videos", project number from the Cloud console dashboard, link to this workflow.
Until it's approved, every upload still happens daily but stays private; you can make them public from YouTube Studio.

## Limits to know
- Default API quota is 10,000 units/day and one upload costs 1,600 → about **6 uploads per day across all channels** in one Google project.
  More channels → a second Cloud project, or ask for more quota in the same audit form.
- Never share the client secret or refresh tokens in chat or commit them to the repo. Only paste them into GitHub Secrets.
