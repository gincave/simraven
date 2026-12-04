# SimRaven

Multi-asset virtual trading simulator. One Cloudflare Worker serves the marketing
site and the app, and proxies live prices.

## Structure
- `public/index.html`     marketing landing (simraven.com)
- `public/app/index.html` the trading app (simraven.com/app)
- `public/hero.webp`      hero image
- `public/og.png`         social share image
- `public/robots.txt`, `public/sitemap.xml`
- `worker.js`             serves the static site and handles /api/quote and /api/history
- `wrangler.jsonc`        Worker + static-assets config

## Deploy (Cloudflare Workers, Git integration)
Build command: empty. Deploy command: `npx wrangler deploy`.
Badge in the app reads "Live prices" once the Worker is reachable.
