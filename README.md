# SimRaven

Practice investing with virtual money. One Cloudflare Worker serves the static
app and proxies live prices.

## Structure
- `public/index.html` — the entire app. No build step.
- `worker.js` — serves the app and handles `/api/quote` and `/api/history`
  (Yahoo Finance has no CORS, so these run server-side). Falls back to the
  static assets for every other path.
- `wrangler.jsonc` — Worker + static-assets config.

## Deploy (Cloudflare Workers, Git integration)
Build command: **empty** · Deploy command: **`npx wrangler deploy`**

The badge in the app reads "Live prices" once the Worker is reachable.
Local run: `npx wrangler dev`.
