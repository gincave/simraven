// GET /api/quote?symbols=AAPL,MSFT
// Returns { AAPL: {price, prev, name, currency}, ... }
// Cloudflare Pages Function. Yahoo sends no CORS headers, so the browser
// cannot call it directly - this is the proxy that makes the client work.

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
           "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const clean = (s) => /^[A-Z0-9.\-^=]{1,12}$/.test(s) ? s : null;

async function one(symbol) {
  const url = "https://query1.finance.yahoo.com/v8/finance/chart/" +
              encodeURIComponent(symbol) + "?range=5d&interval=1d";
  const r = await fetch(url, {
    headers: { "user-agent": UA, accept: "application/json" },
    cf: { cacheTtl: 60, cacheEverything: true }
  });
  if (!r.ok) return null;
  const j = await r.json();
  const res = j && j.chart && j.chart.result && j.chart.result[0];
  const m = res && res.meta;
  if (!m || typeof m.regularMarketPrice !== "number") return null;

  // previousClose is the prior session's close; chartPreviousClose is a safe fallback
  let prev = m.previousClose;
  if (typeof prev !== "number") prev = m.chartPreviousClose;
  if (typeof prev !== "number") {
    const c = res.indicators && res.indicators.quote && res.indicators.quote[0].close;
    if (Array.isArray(c)) {
      const vals = c.filter((v) => typeof v === "number");
      prev = vals.length > 1 ? vals[vals.length - 2] : m.regularMarketPrice;
    }
  }
  return {
    price: m.regularMarketPrice,
    prev: typeof prev === "number" ? prev : m.regularMarketPrice,
    name: m.longName || m.shortName || symbol,
    currency: m.currency || "USD",
    state: m.marketState || null
  };
}

export async function onRequestGet({ request }) {
  const u = new URL(request.url);
  const list = (u.searchParams.get("symbols") || "")
    .toUpperCase().split(",").map((s) => clean(s.trim())).filter(Boolean).slice(0, 25);

  if (!list.length) {
    return json({ error: "no symbols" }, 400, 0);
  }

  const settled = await Promise.all(list.map(async (s) => {
    try { return [s, await one(s)]; } catch (e) { return [s, null]; }
  }));

  const out = {};
  for (const [s, v] of settled) if (v) out[s] = v;

  if (!Object.keys(out).length) return json({ error: "upstream unavailable" }, 502, 0);
  return json(out, 200, 45);
}

function json(body, status, ttl) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": ttl ? `public, max-age=${ttl}, s-maxage=${ttl}` : "no-store",
      "access-control-allow-origin": "*"
    }
  });
}
