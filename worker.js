// SimRaven - single Cloudflare Worker.
// Serves the static app (public/) and proxies live prices at /api/*.
// Yahoo sends no CORS headers, so these calls must run server-side.

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
           "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const okSym = (s) => /^[A-Z0-9.\-^=]{1,12}$/.test(s);
const RANGES = new Set(["1mo", "3mo", "6mo", "1y", "2y", "3y", "5y", "10y", "max"]);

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

// Crypto trades 24/7; Yahoo's "previousClose" is the prior UTC day, not a
// rolling 24h window, so its daily % is wrong. Coinbase Exchange gives a true
// rolling-24h open. Symbols ending -USD (BTC-USD, ETH-USD, ...) map straight to
// Coinbase product ids.
async function coinbaseStats(symbol) {
  const url = "https://api.exchange.coinbase.com/products/" +
              encodeURIComponent(symbol) + "/stats";
  const r = await fetch(url, {
    headers: { "user-agent": UA, accept: "application/json" },
    cf: { cacheTtl: 45, cacheEverything: true }
  });
  if (!r.ok) return null;
  const j = await r.json();
  const last = parseFloat(j && j.last);
  const open = parseFloat(j && j.open);
  if (!isFinite(last) || last <= 0) return null;
  return {
    price: last,
    prev: isFinite(open) && open > 0 ? open : last,
    name: symbol.replace(/-USD$/, ""),
    currency: "USD",
    state: "CRYPTO",
    t: Math.floor(Date.now() / 1000),
    kind: "crypto"
  };
}

async function oneQuote(symbol) {
  if (/-USD$/.test(symbol)) {
    const cb = await coinbaseStats(symbol);
    if (cb) return cb;
    // Coinbase unreachable -> fall through to Yahoo (daily-close prev).
  }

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
    state: m.marketState || null,
    // Quote freshness: for funds this is the NAV valuation time (daily),
    // for stocks/ETFs the last regular-market trade time. Client labels it.
    t: typeof m.regularMarketTime === "number" ? m.regularMarketTime : null
  };
}

async function handleQuote(u) {
  const list = (u.searchParams.get("symbols") || "")
    .toUpperCase().split(",").map((s) => s.trim()).filter(okSym).slice(0, 25);
  if (!list.length) return json({ error: "no symbols" }, 400, 0);

  const settled = await Promise.all(list.map(async (s) => {
    try { return [s, await oneQuote(s)]; } catch (e) { return [s, null]; }
  }));
  const out = {};
  for (const [s, v] of settled) if (v) out[s] = v;
  if (!Object.keys(out).length) return json({ error: "upstream unavailable" }, 502, 0);
  return json(out, 200, 45);
}

async function handleHistory(u) {
  const symbol = (u.searchParams.get("symbol") || "").toUpperCase().trim();
  const range = u.searchParams.get("range") || "3y";
  if (!okSym(symbol)) return json({ error: "bad symbol" }, 400, 0);
  if (!RANGES.has(range)) return json({ error: "bad range" }, 400, 0);

  const url = "https://query1.finance.yahoo.com/v8/finance/chart/" +
              encodeURIComponent(symbol) + "?range=" + range + "&interval=1d";
  let j;
  try {
    const r = await fetch(url, {
      headers: { "user-agent": UA, accept: "application/json" },
      cf: { cacheTtl: 3600, cacheEverything: true }
    });
    if (!r.ok) return json({ error: "upstream " + r.status }, 502, 0);
    j = await r.json();
  } catch (e) {
    return json({ error: "upstream unavailable" }, 502, 0);
  }

  const res = j && j.chart && j.chart.result && j.chart.result[0];
  const ts = res && res.timestamp;
  const closes = res && res.indicators && res.indicators.quote && res.indicators.quote[0].close;
  if (!Array.isArray(ts) || !Array.isArray(closes)) return json({ error: "no data" }, 502, 0);

  const t = [], c = [];
  for (let i = 0; i < ts.length; i++) {
    if (typeof closes[i] === "number" && isFinite(closes[i])) {
      t.push(ts[i]);
      c.push(Math.round(closes[i] * 1e4) / 1e4);
    }
  }
  if (!t.length) return json({ error: "no data" }, 502, 0);
  return json({ symbol, t, c }, 200, 21600);
}

export default {
  async fetch(request, env) {
    const u = new URL(request.url);
    if (u.pathname === "/api/quote")   return handleQuote(u);
    if (u.pathname === "/api/history") return handleHistory(u);
    // everything else is served from the static assets (public/)
    return env.ASSETS.fetch(request);
  }
};
