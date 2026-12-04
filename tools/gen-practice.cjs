/* Generates programmatic "Practice trading <TICKER>" pages from the app's
   instrument universe. One static page per instrument + a hub + sitemap.
   Run: node tools/gen-practice.cjs  (from repo root). Idempotent. */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const PUB = path.join(ROOT, "public");
const OUT = path.join(PUB, "practice");
const ORIGIN = "https://simraven.com";
const TODAY = new Date().toISOString().slice(0, 10);

// ---- load the instrument universe straight from the app ----
const app = fs.readFileSync(path.join(PUB, "app", "index.html"), "utf8");
const m = app.match(/UNI_RAW\s*=\s*`([\s\S]*?)`/);
if (!m) { console.error("UNI_RAW not found in app"); process.exit(1); }
const rows = m[1].trim().split("\n").filter(function (l) { return l.indexOf("|") > -1; }).map(function (l) {
  const p = l.split("|");
  return { sym: p[0], name: p[1], base: +p[2], vol: +p[3], cls: p[4], sector: p[5], slug: p[0].toLowerCase() };
});

const CLS = { stock: "Stock", etf: "ETF", fund: "Mutual fund", bond: "Bond ETF", crypto: "Cryptocurrency" };
const CLS_PLURAL = { stock: "Stocks", etf: "ETFs", fund: "Mutual funds", bond: "Bond ETFs", crypto: "Crypto" };
const CLS_ONE = { stock: "stock", etf: "ETF", fund: "mutual fund", bond: "bond ETF", crypto: "cryptocurrency" };
const CLS_ORDER = ["stock", "etf", "fund", "bond", "crypto"];

const SECTOR = {
  broad: "Broad market", tech: "Technology", intl: "International", dividend: "Dividend",
  reit: "Real estate", commodity: "Commodities", financials: "Financials", energy: "Energy",
  healthcare: "Healthcare", consumer: "Consumer", industrials: "Industrials", utilities: "Utilities",
  materials: "Materials", staples: "Consumer staples", discretionary: "Consumer discretionary",
  communication: "Communication", semis: "Semiconductors", ai: "AI & semiconductors",
  auto: "Automotive", smallcap: "Small cap", index: "Index", govt: "Government bonds",
  treasury: "Treasuries", corp: "Corporate bonds", tips: "Inflation-protected", aggregate: "Aggregate bonds",
  muni: "Municipal bonds", hy: "High yield", crypto: "Crypto", l1: "Layer 1", defi: "DeFi",
  meme: "Meme coin", payments: "Payments"
};
function sectorLabel(s) { return SECTOR[s] || (s ? s.charAt(0).toUpperCase() + s.slice(1) : ""); }

function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function ld(obj) { return JSON.stringify(obj).replace(/</g, "\\u003c"); }

// class-specific explainer copy (varies the page beyond just the ticker)
function whatIs(r) {
  const n = esc(r.name), s = esc(r.sym), sec = sectorLabel(r.sector);
  switch (r.cls) {
    case "stock": return `${n} (${s}) is an individual company stock${sec ? `, in the ${sec.toLowerCase()} space` : ""}. Owning a single company means the full upside if it does well and the full risk of a permanent loss if it does not - there is no basket to cushion a bad quarter. That makes it one of the clearest ways to feel how concentration and company-specific news move a portfolio.`;
    case "etf": return `${n} (${s}) is an exchange-traded fund - a basket of many holdings you can trade like a single stock${sec ? `, with a ${sec.toLowerCase()} focus` : ""}. Because it spreads risk across everything inside it, no single company can sink it, though it still rises and falls with its market.`;
    case "fund": return `${n} (${s}) is a mutual fund. It is priced once a day at its net asset value (NAV) rather than tick by tick, so there is no intraday price to trade against - a useful contrast to stocks and ETFs when you are learning how different instruments actually trade.`;
    case "bond": return `${n} (${s}) is a bond ETF${sec ? ` (${sec.toLowerCase()})` : ""}. It pays interest, tends to move inversely to interest rates, and usually falls far less than equities in a sell-off - which is exactly why people use bonds to balance risk.`;
    case "crypto": return `${n} (${s}) is a cryptocurrency. It trades every day of the week with no closing bell and no underlying earnings, and it can move further in a day than most stocks move in a month. That makes it a vivid way to practice sizing a volatile position.`;
    default: return `${n} (${s}).`;
  }
}
function whyPractice(r) {
  const s = esc(r.sym);
  switch (r.cls) {
    case "stock": return `Practising with ${s} first lets you see how a single-company bet behaves - how earnings, sentiment and one bad headline can swing it - without a cent of real money on the line.`;
    case "etf": return `Practising with ${s} is a low-drama way to learn position sizing and how a diversified basket behaves across a cycle, before you ever risk real capital.`;
    case "fund": return `Practising with ${s} shows you how a once-a-day NAV instrument fits a portfolio, and why it trades differently from a stock or ETF - all with virtual money.`;
    case "bond": return `Practising with ${s} teaches how bonds cushion a portfolio and react to rates, so you understand the trade-off between safety and return before using real money.`;
    case "crypto": return `Practising with ${s} lets you feel real crypto volatility and learn to size a position you can actually stomach - with virtual money, so a bad swing costs you nothing.`;
    default: return `Practise with ${s} using virtual money and real prices.`;
  }
}

// related instruments: same sector first, then same class, capped
function related(r, all) {
  const sameSector = all.filter(function (x) { return x.sym !== r.sym && x.sector === r.sector; });
  const sameClass = all.filter(function (x) { return x.sym !== r.sym && x.sector !== r.sector && x.cls === r.cls; });
  return sameSector.concat(sameClass).slice(0, 8);
}

// ---------- shared assets ----------
const STYLE = `
:root{color-scheme:dark;--bg:#090B0F;--bg-2:#101318;--card:#16181E;--ink:#F5F5F7;--ink-2:#A5A8B0;--ink-3:#787c86;
--line:#292C32;--line-2:#363a42;--gold:#F5B942;--gold-2:#FFD36A;--gold-ink:#0f0c02;--up:#20C997;--down:#EF5350;
--head:"Space Grotesk",-apple-system,system-ui,sans-serif;--sans:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--sans);font-size:16px;line-height:1.65;-webkit-font-smoothing:antialiased}
a{color:var(--gold);text-decoration:none}a:hover{color:var(--gold-2)}
.wrap{max-width:860px;margin:0 auto;padding:0 22px}
header.site{border-bottom:1px solid var(--line);padding:16px 0}
header.site .wrap{display:flex;align-items:center;justify-content:space-between}
header.site img{height:28px;display:block}
header.site .back{font-family:var(--head);font-size:14px;font-weight:600;color:var(--ink-2)}
header.site .back:hover{color:var(--ink)}
.crumb{font-size:12.5px;color:var(--ink-3);font-family:var(--head);font-weight:500;padding:20px 0 0}
.crumb a{color:var(--ink-3)}.crumb a:hover{color:var(--ink-2)}
.pc-head{padding:14px 0 6px}
.badge{display:inline-flex;align-items:center;gap:7px;font-family:var(--head);font-size:12px;font-weight:600;color:var(--gold);
border:1px solid var(--line-2);background:rgba(245,185,66,.05);padding:5px 11px;border-radius:999px;margin-bottom:16px}
.cdot{width:7px;height:7px;border-radius:50%;background:var(--gold);display:inline-block}
h1{font-family:var(--head);font-weight:700;letter-spacing:-.03em;font-size:clamp(28px,4.6vw,40px);line-height:1.06;margin:0}
.sub{margin-top:10px;color:var(--ink-2);font-size:15px}
.live{display:flex;align-items:center;gap:18px;flex-wrap:wrap;margin:22px 0 0;padding:18px 20px;background:var(--card);border:1px solid var(--line);border-radius:14px}
.live .px{font-family:var(--head);font-size:30px;font-weight:700;letter-spacing:-.02em}
.pc-chg{font-family:var(--head);font-weight:600;font-size:15px}
.pc-chg.up{color:var(--up)}.pc-chg.down{color:var(--down)}
#pc-spark{flex:1 1 220px;min-width:180px;height:60px}
#pc-spark svg{width:100%;height:60px;display:block}
.pc-note{width:100%;font-size:12px;color:var(--ink-3);margin-top:2px}
.cta{display:flex;gap:12px;flex-wrap:wrap;margin:26px 0 8px}
.btn{display:inline-flex;align-items:center;gap:9px;font-family:var(--head);font-weight:600;font-size:15px;padding:13px 22px;border-radius:11px;border:1px solid transparent}
.btn.gold{background:var(--gold);color:var(--gold-ink)}.btn.gold:hover{background:var(--gold-2)}
.btn.ghost{background:transparent;color:var(--ink);border-color:var(--line-2)}.btn.ghost:hover{border-color:var(--gold);color:var(--gold)}
section{padding:26px 0;border-top:1px solid var(--line)}
h2{font-family:var(--head);font-weight:600;font-size:20px;letter-spacing:-.01em;margin:0 0 12px}
p{margin:0 0 12px;color:var(--ink-2)}p:last-child{margin-bottom:0}
.rel{display:flex;flex-wrap:wrap;gap:9px}
.rel a{display:inline-flex;align-items:center;gap:7px;font-size:13.5px;font-weight:500;color:var(--ink-2);
background:var(--card);border:1px solid var(--line);border-radius:9px;padding:8px 12px}
.rel a:hover{border-color:var(--gold);color:var(--ink)}
.rel .t{font-family:var(--head);font-weight:600;color:var(--gold);font-size:12px}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.step{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px}
.step .n{font-family:var(--head);font-weight:600;font-size:12px;color:var(--gold);margin-bottom:8px}
.step p{font-size:13.5px;margin:0}
footer.site{border-top:1px solid var(--line);padding:28px 0 48px;margin-top:14px}
footer.site .flinks{display:flex;gap:18px;flex-wrap:wrap;font-family:var(--head);font-size:14px;font-weight:500;margin-bottom:14px}
footer.site .flinks a{color:var(--ink-2)}footer.site .flinks a:hover{color:var(--ink)}
footer.site .disc{color:var(--ink-3);font-size:12px;line-height:1.55}
/* hub */
.hub-hero{padding:46px 0 24px;border-bottom:1px solid var(--line)}
.search{display:flex;align-items:center;gap:9px;background:var(--card);border:1px solid var(--line-2);border-radius:11px;padding:11px 14px;margin:22px 0 0}
.search input{flex:1;background:none;border:none;outline:none;color:var(--ink);font-size:15px;font-family:var(--sans)}
.grp{padding:26px 0 0}
.grp h2{display:flex;align-items:baseline;gap:10px}.grp h2 span{font-size:13px;color:var(--ink-3);font-weight:500;font-family:var(--sans)}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;margin-top:12px}
.tile{display:block;background:var(--card);border:1px solid var(--line);border-radius:11px;padding:13px 14px}
.tile:hover{border-color:var(--gold)}
.tile .sym{font-family:var(--head);font-weight:700;color:var(--ink);font-size:15px}
.tile .nm{color:var(--ink-3);font-size:12.5px;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media(max-width:560px){.steps{grid-template-columns:1fr}}
`;

const CHARTJS = `(function(){
var b=document.body,sym=b.getAttribute("data-sym");if(!sym)return;
var P=document.getElementById("pc-price"),C=document.getElementById("pc-chg"),S=document.getElementById("pc-spark"),N=document.getElementById("pc-note");
function money(v){var dp=v<1?4:v<10?3:2;return "$"+v.toLocaleString("en-US",{minimumFractionDigits:dp,maximumFractionDigits:dp});}
fetch("/api/quote?symbols="+encodeURIComponent(sym)).then(function(r){return r.ok?r.json():null;}).then(function(j){
var q=j&&j[sym];if(!q){if(N)N.textContent="Live price unavailable right now - prices load inside the app.";return;}
var ch=q.prev?(q.price/q.prev-1)*100:0;
if(P)P.textContent=money(q.price);
if(C){C.textContent=(ch>=0?"+":"")+ch.toFixed(2)+"%";C.className="pc-chg "+(ch>=0?"up":"down");}
if(N)N.textContent=q.kind==="crypto"?"Live, 24/7 via Coinbase. For practice only.":"Real market data, delayed ~15 min. For practice only.";
}).catch(function(){});
fetch("/api/history?symbol="+encodeURIComponent(sym)+"&range=1y").then(function(r){return r.ok?r.json():null;}).then(function(j){
if(!j||!j.c||j.c.length<2||!S)return;var c=j.c,n=c.length,lo=Infinity,hi=-Infinity;
for(var i=0;i<n;i++){if(c[i]<lo)lo=c[i];if(c[i]>hi)hi=c[i];}
var W=600,H=120,d="";for(i=0;i<n;i++){var x=i/(n-1)*W,y=H-(c[i]-lo)/((hi-lo)||1)*H;d+=(i?"L":"M")+x.toFixed(1)+" "+y.toFixed(1);}
var up=c[n-1]>=c[0],col=up?"#20C997":"#EF5350";
S.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
}).catch(function(){});
})();`;

function head(title, desc, canon, extraLd) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
<meta name="robots" content="index,follow">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${ORIGIN}/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#090B0F">
<link rel="icon" type="image/x-icon" href="/favicon.ico">
<link rel="manifest" href="/site.webmanifest">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/practice/style.css">
${extraLd || ""}
</head>`;
}

const siteHeader = `<header class="site"><div class="wrap">
<a href="/" aria-label="SimRaven home"><img src="/images/brand/simraven-logo.webp" alt="SimRaven"></a>
<a class="back" href="/practice">All instruments</a>
</div></header>`;

const siteFooter = `<footer class="site"><div class="wrap">
<div class="flinks"><a href="/">Home</a><a href="/practice">Practice by ticker</a><a href="/about">About</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a></div>
<p class="disc"><strong>Risk disclaimer.</strong> SimRaven is a simulation for learning and entertainment. It does not execute real transactions, hold funds, or provide financial advice. Balances are virtual, prices may be delayed, and simulated results do not predict real markets. Trading real assets carries risk, including loss of capital.</p>
</div></footer>`;

// ---------- per-instrument page ----------
function instrumentPage(r, all) {
  const title = `Practice Trading ${r.name} (${r.sym}) With Virtual Money | SimRaven`;
  const desc = `Practice trading ${r.name} (${r.sym}) risk-free with virtual money and real prices. Learn how ${r.sym} moves, test strategies and build your skills on SimRaven, a free trading simulator.`;
  const canon = `${ORIGIN}/practice/${r.slug}`;
  const sec = sectorLabel(r.sector);
  const rel = related(r, all);

  const jsonld = `<script type="application/ld+json">${ld({
    "@context": "https://schema.org", "@type": "SoftwareApplication",
    "name": "SimRaven", "applicationCategory": "FinanceApplication", "operatingSystem": "Web",
    "description": `Practice trading ${r.name} (${r.sym}) and other instruments with virtual money.`,
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }, "url": canon
  })}</script>
<script type="application/ld+json">${ld({
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": ORIGIN + "/" },
      { "@type": "ListItem", "position": 2, "name": "Practice", "item": ORIGIN + "/practice" },
      { "@type": "ListItem", "position": 3, "name": r.sym, "item": canon }
    ]
  })}</script>
<script type="application/ld+json">${ld({
    "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
      { "@type": "Question", "name": `Can I practice trading ${r.sym} with virtual money?`, "acceptedAnswer": { "@type": "Answer", "text": `Yes. SimRaven lets you practice trading ${r.name} (${r.sym}) with a virtual balance and real market prices, so you can learn and test ideas without risking real money.` } },
      { "@type": "Question", "name": `Is SimRaven real trading?`, "acceptedAnswer": { "@type": "Answer", "text": `No. SimRaven is a simulator for learning and entertainment. It uses no real money, executes no real trades, and nothing in it is financial advice.` } }
    ]
  })}</script>`;

  const relHtml = rel.map(function (x) {
    return `<a href="/practice/${x.slug}"><span class="t">${esc(x.sym)}</span> ${esc(x.name)}</a>`;
  }).join("");

  return head(title, desc, canon, jsonld) + `
<body data-sym="${esc(r.sym)}" data-cls="${r.cls}">
${siteHeader}
<div class="wrap">
  <div class="crumb"><a href="/">Home</a> › <a href="/practice">Practice</a> › ${esc(r.sym)}</div>
  <div class="pc-head">
    <span class="badge"><span class="cdot"></span>${esc(CLS[r.cls])}${sec ? " · " + esc(sec) : ""}</span>
    <h1>Practice trading ${esc(r.name)} with virtual money</h1>
    <p class="sub"><b>${esc(r.sym)}</b> · ${esc(CLS[r.cls])}${sec ? " · " + esc(sec) : ""} · real prices, zero real-money risk</p>
  </div>

  <div class="live">
    <div class="px" id="pc-price">—</div>
    <div class="pc-chg" id="pc-chg"></div>
    <div id="pc-spark"></div>
    <div class="pc-note" id="pc-note">Loading live price…</div>
  </div>

  <div class="cta">
    <a class="btn gold" href="/app?sym=${encodeURIComponent(r.sym)}">Practice trading ${esc(r.sym)} →</a>
    <a class="btn ghost" href="/practice">Browse all instruments</a>
  </div>
</div>

<div class="wrap">
  <section>
    <h2>What is ${esc(r.sym)}?</h2>
    <p>${whatIs(r)}</p>
  </section>

  <section>
    <h2>Why practice ${esc(r.sym)} first?</h2>
    <p>${whyPractice(r)}</p>
    <p>In SimRaven you trade ${esc(r.sym)} with a virtual balance and the same prices you would see in the real market. You can buy, sell, size a position and watch how it behaves - and when it goes wrong, the only thing you lose is a lesson.</p>
  </section>

  <section>
    <h2>How it works</h2>
    <div class="steps">
      <div class="step"><div class="n">01</div><p>Open the free simulator - no sign-up needed to start.</p></div>
      <div class="step"><div class="n">02</div><p>Buy ${esc(r.sym)} with virtual money at real market prices.</p></div>
      <div class="step"><div class="n">03</div><p>Review how you did with the built-in coach and P&amp;L report.</p></div>
    </div>
    <div class="cta"><a class="btn gold" href="/app?sym=${encodeURIComponent(r.sym)}">Start practising ${esc(r.sym)} →</a></div>
  </section>

  ${rel.length ? `<section>
    <h2>Related instruments</h2>
    <div class="rel">${relHtml}</div>
  </section>` : ""}
</div>
${siteFooter}
<script src="/practice/chart.js" defer></script>
</body>
</html>`;
}

// ---------- hub ----------
function hubPage(all) {
  const title = "Practice Trading by Ticker - Stocks, ETFs, Funds & Crypto | SimRaven";
  const desc = "Pick any of " + all.length + " instruments and practice trading it with virtual money and real prices. Stocks, ETFs, mutual funds, bond ETFs and crypto - free on SimRaven.";
  const canon = ORIGIN + "/practice";
  let groups = "";
  CLS_ORDER.forEach(function (c) {
    const list = all.filter(function (x) { return x.cls === c; });
    if (!list.length) return;
    const tiles = list.map(function (x) {
      return `<a class="tile" href="/practice/${x.slug}" data-s="${esc(x.sym)} ${esc(x.name)}"><div class="sym">${esc(x.sym)}</div><div class="nm">${esc(x.name)}</div></a>`;
    }).join("");
    groups += `<div class="grp" data-cls="${c}"><h2>${esc(CLS_PLURAL[c])} <span>${list.length}</span></h2><div class="tiles">${tiles}</div></div>`;
  });
  const jsonld = `<script type="application/ld+json">${ld({
    "@context": "https://schema.org", "@type": "CollectionPage", "name": "Practice trading by ticker",
    "description": desc, "url": canon
  })}</script>`;
  return head(title, desc, canon, jsonld) + `
<body>
${siteHeader}
<div class="hub-hero"><div class="wrap">
  <h1>Practice trading any ticker</h1>
  <p class="sub">Pick an instrument and practice it with virtual money and real prices. ${all.length} to choose from, across five markets.</p>
  <div class="search"><input id="q" type="search" placeholder="Search a ticker or name…" autocomplete="off" aria-label="Search instruments"></div>
</div></div>
<div class="wrap" id="groups">
${groups}
</div>
${siteFooter}
<script>
(function(){var q=document.getElementById("q");q.addEventListener("input",function(){
var v=q.value.trim().toLowerCase();
document.querySelectorAll(".tile").forEach(function(t){t.style.display=(!v||t.getAttribute("data-s").toLowerCase().indexOf(v)>-1)?"":"none";});
document.querySelectorAll(".grp").forEach(function(g){var any=[].some.call(g.querySelectorAll(".tile"),function(t){return t.style.display!=="none";});g.style.display=any?"":"none";});
});})();
</script>
</body>
</html>`;
}

// ---------- write everything ----------
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "style.css"), STYLE.trim() + "\n");
fs.writeFileSync(path.join(OUT, "chart.js"), CHARTJS + "\n");
fs.writeFileSync(path.join(OUT, "index.html"), hubPage(rows));
rows.forEach(function (r) { fs.writeFileSync(path.join(OUT, r.slug + ".html"), instrumentPage(r, rows)); });

// sitemap + robots
const staticUrls = ["/", "/about", "/terms", "/privacy", "/practice"];
const urls = staticUrls.concat(rows.map(function (r) { return "/practice/" + r.slug; }));
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(function (u) {
  const pr = u === "/" ? "1.0" : u.indexOf("/practice/") === 0 ? "0.6" : "0.8";
  return `  <url><loc>${ORIGIN}${u}</loc><lastmod>${TODAY}</lastmod><priority>${pr}</priority></url>`;
}).join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(PUB, "sitemap.xml"), sitemap);
fs.writeFileSync(path.join(PUB, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);

console.log("Generated " + rows.length + " instrument pages + hub + sitemap (" + urls.length + " urls).");
