// GET /api/history?symbol=AAPL&range=3y
// Returns { t:[unix seconds], c:[closes] } - daily closes, nulls dropped.

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
           "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const RANGES = new Set(["1mo", "3mo", "6mo", "1y", "2y", "3y", "5y", "10y", "max"]);

export async function onRequestGet({ request }) {
  const u = new URL(request.url);
  const symbol = (u.searchParams.get("symbol") || "").toUpperCase().trim();
  const range = u.searchParams.get("range") || "3y";

  if (!/^[A-Z0-9.\-^=]{1,12}$/.test(symbol)) return json({ error: "bad symbol" }, 400, 0);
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

  // 6 hours at the edge: daily closes do not change intraday
  return json({ symbol, t, c }, 200, 21600);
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
