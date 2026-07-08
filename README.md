# Social Count Checker (MVP)

Paste public TikTok, Instagram, or Facebook links and get back current views,
likes, comments, and follower counts. Built with Next.js (App Router) and
[Apify](https://apify.com) actors, ready to deploy on Vercel.

## What it does

| Platform  | Video / post link                  | Account / page link      |
|-----------|-------------------------------------|---------------------------|
| TikTok    | views, likes, comments              | follower count             |
| Instagram | views, likes, comments (post/reel)  | follower count             |
| Facebook  | likes, comments                     | follower count + page likes |

Paste one or more links (one per line) and the app auto-detects the platform
and link type from the URL, kicks off the right Apify actor, and polls until
results are ready.

## Actors used

Configured in [lib/actors.ts](lib/actors.ts) — swap any of these for
alternatives from the [Apify Store](https://apify.com/store) if you prefer a
different provider:

- `clockworks/tiktok-scraper` — TikTok videos & profiles
- `apify/instagram-post-scraper` — Instagram posts/reels
- `apify/instagram-followers-count-scraper` — Instagram follower counts
- `apify/facebook-posts-scraper` — Facebook posts/videos
- `apify/facebook-pages-scraper` — Facebook pages

Each lookup runs one Apify actor call and spends Apify platform credits per
their pricing — there is no caching or database, this MVP is meant for live
spot-checks and client demos, not high-volume polling.

## How it works

1. `POST /api/apify/start` detects the platform/type from the URL and starts
   the matching Apify actor run asynchronously (fire-and-forget), returning a
   `runId`.
2. The browser polls `GET /api/apify/status` every 3 seconds until the run
   finishes, then the dataset item is normalized into a common shape
   (followers/views/likes/comments) in [lib/normalize.ts](lib/normalize.ts).

This async start-then-poll pattern is deliberate: some scrapes take longer
than typical serverless function timeouts, and every request in this flow
returns quickly regardless of how long the underlying Apify run takes — so it
works on Vercel's Hobby plan with no special configuration.

## Local setup

Requires Node 18+.

```bash
npm install
cp .env.example .env.local
# edit .env.local and set APIFY_TOKEN
npm run dev
```

Open http://localhost:3000.

Get your token from the [Apify Console](https://console.apify.com/) under
**Settings → Integrations**.

## Deploying to Vercel

1. Push this repo to GitHub.
2. In Vercel, "Add New... → Project" and import the repo (framework preset
   auto-detects as Next.js, no config needed).
3. Under Project Settings → Environment Variables, add:
   - `APIFY_TOKEN` — your Apify API token (required)
   - `APP_PASSWORD` — optional, see below
4. Deploy.

### Protecting the deployed link (recommended)

Every lookup on this app spends real Apify credits, and a bare Vercel URL is
guessable/crawlable. Set `APP_PASSWORD` in Vercel's environment variables to
require a simple shared password before the app (and its API routes) can be
used — leave it unset locally. This is a lightweight gate for demo/testing
purposes, not meant to protect sensitive data.

## Known MVP limitations

- One item per link (no batch pagination inside a single actor run).
- No persistence — results only live in the browser tab for that session.
- Field extraction for follower counts uses a few candidate field names per
  actor (see `pickNumber` calls in `lib/normalize.ts`) since some Apify actor
  output schemas aren't fully pinned down in public docs. If a count ever
  shows as "—" unexpectedly, check the actor's latest output schema on Apify
  and add the new field name to the relevant candidate list.
- Private accounts, deleted content, and typo'd URLs will surface as an
  "Error" row rather than partial data.
