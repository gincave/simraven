# SimRaven

Practice investing with virtual money. Single-file app plus two Cloudflare Pages
Functions that proxy live prices.

## Structure
- `index.html` — the entire app. No build step.
- `functions/api/quote.js` — live quotes proxy (Yahoo Finance; no CORS, so it runs server-side).
- `functions/api/history.js` — daily closes proxy.

## Deploy (Cloudflare Pages, Git integration)
Framework preset: **None** · Build command: **empty** · Build output directory: **/**

Cloudflare picks up `/functions` automatically. The badge in the app reads
"Live prices" once the functions are reachable.
