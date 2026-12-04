/* Generates the free calculator pages (SEO link-magnets) + a hub at
   /calculators. Each is a self-contained interactive tool with SEO copy.
   Run: node tools/gen-calculators.cjs  (from repo root). */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const PUB = path.join(ROOT, "public");
const OUT = path.join(PUB, "calculators");
const ORIGIN = "https://simraven.com";

function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function ld(o) { return JSON.stringify(o).replace(/</g, "\\u003c"); }

// instrument symbols for the "what would $X be worth" datalist
const app = fs.readFileSync(path.join(PUB, "app", "index.html"), "utf8");
const um = app.match(/UNI_RAW\s*=\s*`([\s\S]*?)`/);
const SYMS = um[1].trim().split("\n").filter(function (l) { return l.indexOf("|") > -1; })
  .map(function (l) { const p = l.split("|"); return { sym: p[0], name: p[1] }; });
const datalist = '<datalist id="syms">' + SYMS.map(function (x) { return '<option value="' + esc(x.sym) + '">' + esc(x.name) + '</option>'; }).join("") + '</datalist>';

const STYLE = `
:root{color-scheme:dark;--bg:#090B0F;--bg-2:#101318;--card:#16181E;--ink:#F5F5F7;--ink-2:#A5A8B0;--ink-3:#787c86;
--line:#292C32;--line-2:#363a42;--gold:#F5B942;--gold-2:#FFD36A;--gold-ink:#0f0c02;--up:#20C997;--down:#EF5350;
--head:"Space Grotesk",-apple-system,system-ui,sans-serif;--sans:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--sans);font-size:16px;line-height:1.65;-webkit-font-smoothing:antialiased}
a{color:var(--gold);text-decoration:none}a:hover{color:var(--gold-2)}
.wrap{max-width:820px;margin:0 auto;padding:0 22px}
header.site{border-bottom:1px solid var(--line);padding:16px 0}
header.site .wrap{display:flex;align-items:center;justify-content:space-between}
header.site img{height:28px;display:block}
header.site .back{font-family:var(--head);font-size:14px;font-weight:600;color:var(--ink-2)}
header.site .back:hover{color:var(--ink)}
.crumb{font-size:12.5px;color:var(--ink-3);font-family:var(--head);font-weight:500;padding:20px 0 0}
.crumb a{color:var(--ink-3)}.crumb a:hover{color:var(--ink-2)}
.ch{padding:14px 0 4px}
.kick{font-family:var(--head);font-weight:600;font-size:12.5px;letter-spacing:.06em;color:var(--gold);text-transform:uppercase;margin-bottom:12px}
h1{font-family:var(--head);font-weight:700;letter-spacing:-.03em;font-size:clamp(27px,4.4vw,38px);line-height:1.07;margin:0}
.lead{margin-top:11px;color:var(--ink-2);font-size:15.5px;max-width:60ch}
.calc{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px;margin:22px 0 0}
.field{margin-bottom:14px}
.field>label{display:block;font-family:var(--head);font-size:13px;font-weight:600;color:var(--ink-2);margin-bottom:6px}
.in{display:flex;align-items:center;gap:8px;background:var(--bg-2);border:1px solid var(--line-2);border-radius:10px;padding:0 13px}
.in:focus-within{border-color:var(--gold)}
.in .pre{color:var(--ink-3);font-size:15px;flex:none}
.in input,.in select{flex:1;min-width:0;background:none;border:none;outline:none;color:var(--ink);font-size:16px;font-family:var(--sans);padding:12px 0}
.in select{cursor:pointer}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.out{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:6px}
.stat{background:var(--bg-2);border:1px solid var(--line);border-radius:11px;padding:14px}
.stat .k{font-size:11.5px;color:var(--ink-3);font-family:var(--head);font-weight:600;text-transform:uppercase;letter-spacing:.04em}
.stat .v{font-family:var(--head);font-weight:700;font-size:23px;letter-spacing:-.02em;margin-top:4px}
.v.up{color:var(--up)}.v.down{color:var(--down)}.v.gold{color:var(--gold)}
.hero-out{background:linear-gradient(180deg,rgba(245,185,66,.08),rgba(245,185,66,0));border:1px solid var(--line-2);border-radius:12px;padding:18px;margin-top:6px;text-align:center}
.hero-out .k{font-size:12px;color:var(--ink-3);font-family:var(--head);font-weight:600;text-transform:uppercase;letter-spacing:.05em}
.hero-out .v{font-family:var(--head);font-weight:700;font-size:clamp(30px,6vw,44px);letter-spacing:-.03em;margin-top:4px}
.hero-out .s{font-size:13.5px;color:var(--ink-2);margin-top:6px}
.bar{display:flex;height:26px;border-radius:7px;overflow:hidden;margin:4px 0 2px;background:var(--bg-2)}
.bar i{display:block;height:100%}
.barlab{display:flex;justify-content:space-between;font-size:12px;color:var(--ink-3);font-family:var(--head);font-weight:600}
.chart{margin-top:8px}.chart svg{width:100%;height:150px;display:block}
.btn{display:inline-flex;align-items:center;gap:9px;font-family:var(--head);font-weight:600;font-size:15px;padding:12px 20px;border-radius:11px;border:1px solid transparent;cursor:pointer}
.btn.gold{background:var(--gold);color:var(--gold-ink)}.btn.gold:hover{background:var(--gold-2)}
.btn.ghost{background:transparent;color:var(--ink);border-color:var(--line-2)}.btn.ghost:hover{border-color:var(--gold);color:var(--gold)}
.cta{display:flex;gap:12px;flex-wrap:wrap;margin:22px 0 8px}
.rows .r{display:grid;grid-template-columns:1fr 130px 40px;gap:8px;margin-bottom:8px}
.rows .r .x{background:var(--bg-2);border:1px solid var(--line-2);border-radius:9px;color:var(--ink-3);cursor:pointer;font-size:18px;line-height:1}
.rows .r .x:hover{color:var(--down);border-color:var(--down)}
.addrow{background:none;border:1px dashed var(--line-2);color:var(--ink-2);border-radius:9px;padding:9px;width:100%;cursor:pointer;font-family:var(--head);font-weight:600;font-size:13.5px}
.addrow:hover{border-color:var(--gold);color:var(--gold)}
section{padding:24px 0;border-top:1px solid var(--line)}
h2{font-family:var(--head);font-weight:600;font-size:20px;letter-spacing:-.01em;margin:0 0 11px}
p{margin:0 0 11px;color:var(--ink-2)}p:last-child{margin-bottom:0}
.rel{display:flex;flex-wrap:wrap;gap:9px}
.rel a{font-size:13.5px;font-weight:600;color:var(--ink-2);background:var(--card);border:1px solid var(--line);border-radius:9px;padding:8px 12px;font-family:var(--head)}
.rel a:hover{border-color:var(--gold);color:var(--ink)}
.note{font-size:12.5px;color:var(--ink-3);margin-top:10px}
footer.site{border-top:1px solid var(--line);padding:28px 0 48px;margin-top:14px}
footer.site .flinks{display:flex;gap:18px;flex-wrap:wrap;font-family:var(--head);font-size:14px;font-weight:500;margin-bottom:14px}
footer.site .flinks a{color:var(--ink-2)}footer.site .flinks a:hover{color:var(--ink)}
footer.site .disc{color:var(--ink-3);font-size:12px;line-height:1.55}
.hub-hero{padding:46px 0 24px;border-bottom:1px solid var(--line)}
.cgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;padding:26px 0 0}
.ccard{display:block;background:var(--card);border:1px solid var(--line);border-radius:13px;padding:18px}
.ccard:hover{border-color:var(--gold)}
.ccard .nm{font-family:var(--head);font-weight:700;color:var(--ink);font-size:16px}
.ccard .d{color:var(--ink-3);font-size:13px;margin-top:6px}
@media(max-width:560px){.grid2,.out{grid-template-columns:1fr}.rows .r{grid-template-columns:1fr 100px 38px}}
`;

function head(title, desc, canon, extra) {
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
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/calculators/style.css">
${extra || ""}
</head>`;
}
const siteHeader = `<header class="site"><div class="wrap">
<a href="/" aria-label="SimRaven home"><img src="/images/brand/simraven-logo.webp" alt="SimRaven"></a>
<a class="back" href="/calculators">All calculators</a>
</div></header>`;
const siteFooter = `<footer class="site"><div class="wrap">
<div class="flinks"><a href="/">Home</a><a href="/calculators">Calculators</a><a href="/patterns">Chart patterns</a><a href="/practice">Practice by ticker</a><a href="/about">About</a></div>
<p class="disc"><strong>Educational tools only.</strong> These calculators are for learning and illustration, not financial advice or a recommendation. Figures are estimates and assume simplified inputs. SimRaven is a simulator - practice with virtual money, never real capital, on a calculator's output alone.</p>
</div></footer>`;

const CALCS = [
  {
    slug: "position-size",
    title: "Position Size Calculator - Risk-Based Share Sizing | SimRaven",
    desc: "Free position size calculator. Enter your account size, risk per trade, entry and stop - get the exact number of shares to trade so one loss never costs more than you planned.",
    h1: "Position size calculator",
    lead: "Work out how many shares to buy so a single losing trade only ever costs the amount you decided to risk. The core of real risk management.",
    widget: `<div class="grid2">
<div class="field"><label for="acct">Account size</label><div class="in"><span class="pre">$</span><input id="acct" type="number" value="10000" min="0" inputmode="decimal"></div></div>
<div class="field"><label for="risk">Risk per trade</label><div class="in"><input id="risk" type="number" value="1" min="0" step="0.1" inputmode="decimal"><span class="pre">%</span></div></div>
<div class="field"><label for="entry">Entry price</label><div class="in"><span class="pre">$</span><input id="entry" type="number" value="100" min="0" step="any" inputmode="decimal"></div></div>
<div class="field"><label for="stop">Stop-loss price</label><div class="in"><span class="pre">$</span><input id="stop" type="number" value="95" min="0" step="any" inputmode="decimal"></div></div>
</div>
<div class="out">
<div class="stat"><div class="k">Position size</div><div class="v gold" id="o-shares">—</div></div>
<div class="stat"><div class="k">Position value</div><div class="v" id="o-val">—</div></div>
<div class="stat"><div class="k">Amount at risk</div><div class="v down" id="o-risk">—</div></div>
<div class="stat"><div class="k">Risk per share</div><div class="v" id="o-rps">—</div></div>
</div>`,
    js: `function money(v,d){d=d==null?2:d;return "$"+(isFinite(v)?v:0).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});}
function g(id){return parseFloat(document.getElementById(id).value)||0;}
function calc(){var a=g("acct"),r=g("risk"),e=g("entry"),s=g("stop");
var ra=a*r/100,rps=Math.abs(e-s),sh=rps>0?Math.floor(ra/rps):0,val=sh*e;
document.getElementById("o-shares").textContent=sh.toLocaleString("en-US")+(sh===1?" share":" shares");
document.getElementById("o-val").textContent=money(val);
document.getElementById("o-risk").textContent=money(ra);
document.getElementById("o-rps").textContent=money(rps,rps&&rps<1?4:2);}
document.querySelectorAll(".calc input").forEach(function(i){i.addEventListener("input",calc);});calc();`,
    sections: [
      { h2: "How it works", html: `<p>The rule behind position sizing is simple: decide the most you are willing to lose on a trade <em>before</em> you take it, then size the trade so hitting your stop costs exactly that. Amount at risk is your account multiplied by your risk percentage. Divide that by the distance between your entry and your stop (the risk per share), and you get the number of shares.</p>` },
      { h2: "Why 1-2% per trade", html: `<p>Risking a small slice per trade is what keeps a losing streak survivable. At 1% per trade, ten losses in a row costs about 10% of the account; at 10% per trade, the same streak nearly wipes it out. The position size here is the bridge between a risk rule and an actual order.</p>` },
      { h2: "A worked example", html: `<p>A $10,000 account risking 1% ($100), buying at $100 with a stop at $95, has $5 of risk per share. $100 ÷ $5 = 20 shares, a $2,000 position. If the stop hits, the loss is about $100 - exactly the plan.</p>` }
    ]
  },
  {
    slug: "risk-reward",
    title: "Risk/Reward Ratio Calculator - R Multiple & Breakeven Win Rate | SimRaven",
    desc: "Free risk/reward calculator. Enter entry, stop and target to get the R:R ratio, risk and reward per share, and the win rate you'd need just to break even.",
    h1: "Risk/reward ratio calculator",
    lead: "See the reward you're playing for against the risk you're taking - and the win rate that ratio demands just to break even.",
    widget: `<div class="grid2">
<div class="field"><label for="entry">Entry price</label><div class="in"><span class="pre">$</span><input id="entry" type="number" value="100" min="0" step="any" inputmode="decimal"></div></div>
<div class="field"><label for="stop">Stop-loss price</label><div class="in"><span class="pre">$</span><input id="stop" type="number" value="95" min="0" step="any" inputmode="decimal"></div></div>
</div>
<div class="field"><label for="target">Target price</label><div class="in"><span class="pre">$</span><input id="target" type="number" value="115" min="0" step="any" inputmode="decimal"></div></div>
<div class="barlab"><span style="color:var(--down)">Risk</span><span style="color:var(--up)">Reward</span></div>
<div class="bar"><i id="b-risk" style="background:var(--down)"></i><i id="b-reward" style="background:var(--up)"></i></div>
<div class="out">
<div class="stat"><div class="k">Risk / reward</div><div class="v gold" id="o-rr">—</div></div>
<div class="stat"><div class="k">Breakeven win rate</div><div class="v" id="o-be">—</div></div>
<div class="stat"><div class="k">Risk per share</div><div class="v down" id="o-risk">—</div></div>
<div class="stat"><div class="k">Reward per share</div><div class="v up" id="o-reward">—</div></div>
</div>`,
    js: `function money(v,d){d=d==null?2:d;return "$"+(isFinite(v)?v:0).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});}
function g(id){return parseFloat(document.getElementById(id).value)||0;}
function calc(){var e=g("entry"),s=g("stop"),t=g("target");
var risk=Math.abs(e-s),reward=Math.abs(t-e),rr=risk>0?reward/risk:0;
var be=(risk+reward)>0?risk/(risk+reward)*100:0;
document.getElementById("o-rr").textContent=rr>0?rr.toFixed(2)+" : 1":"—";
document.getElementById("o-be").textContent=be>0?be.toFixed(1)+"%":"—";
document.getElementById("o-risk").textContent=money(risk,risk&&risk<1?4:2);
document.getElementById("o-reward").textContent=money(reward,reward&&reward<1?4:2);
var tot=risk+reward||1;document.getElementById("b-risk").style.width=(risk/tot*100)+"%";document.getElementById("b-reward").style.width=(reward/tot*100)+"%";}
document.querySelectorAll(".calc input").forEach(function(i){i.addEventListener("input",calc);});calc();`,
    sections: [
      { h2: "How it works", html: `<p>Risk per share is the distance from your entry to your stop; reward per share is the distance from your entry to your target. The risk/reward ratio is reward divided by risk - a 3:1 setup risks $1 to make $3.</p>` },
      { h2: "The breakeven win rate", html: `<p>A ratio alone doesn't tell you if a strategy is profitable - your win rate does the other half. The breakeven win rate is the share of trades you must win just to come out even: risk ÷ (risk + reward). At 3:1 you only need to win 25% of the time; at 1:1 you need 50%. That is why traders chase asymmetric setups.</p>` },
      { h2: "A worked example", html: `<p>Enter at $100, stop at $95 (risk $5), target $115 (reward $15). That is a 3:1 ratio, with a breakeven win rate of 25%. Win just one in four of those trades and you don't lose money.</p>` }
    ]
  },
  {
    slug: "compound-interest",
    title: "Compound Interest Calculator - With Monthly Contributions | SimRaven",
    desc: "Free compound interest calculator with monthly contributions. See how an initial amount plus regular investing grows over time, split into contributions and growth.",
    h1: "Compound interest calculator",
    lead: "See how a starting amount plus steady monthly investing compounds over the years - and how much of the result is growth rather than your own money.",
    widget: `<div class="grid2">
<div class="field"><label for="init">Initial amount</label><div class="in"><span class="pre">$</span><input id="init" type="number" value="1000" min="0" inputmode="decimal"></div></div>
<div class="field"><label for="mon">Monthly contribution</label><div class="in"><span class="pre">$</span><input id="mon" type="number" value="200" min="0" inputmode="decimal"></div></div>
<div class="field"><label for="rate">Annual return</label><div class="in"><input id="rate" type="number" value="7" step="0.1" inputmode="decimal"><span class="pre">%</span></div></div>
<div class="field"><label for="years">Years</label><div class="in"><input id="years" type="number" value="20" min="1" max="60" inputmode="numeric"></div></div>
</div>
<div class="hero-out"><div class="k">Future value</div><div class="v gold" id="o-fv">—</div><div class="s" id="o-sub"></div></div>
<div class="out" style="margin-top:12px">
<div class="stat"><div class="k">You put in</div><div class="v" id="o-contrib">—</div></div>
<div class="stat"><div class="k">Growth earned</div><div class="v up" id="o-growth">—</div></div>
</div>
<div class="chart" id="chart"></div>`,
    js: `function money(v){return "$"+Math.round(isFinite(v)?v:0).toLocaleString("en-US");}
function g(id){return parseFloat(document.getElementById(id).value)||0;}
function calc(){var P=g("init"),m=g("mon"),r=g("rate")/100/12,Y=Math.max(1,Math.min(60,g("years")||1)),N=Math.round(Y*12);
var bal=P,series=[P],contrib=P;
for(var i=1;i<=N;i++){bal=bal*(1+r)+m;contrib+=m;series.push(bal);}
var growth=bal-contrib;
document.getElementById("o-fv").textContent=money(bal);
document.getElementById("o-sub").textContent="after "+Y+" year"+(Y>1?"s":"")+" at "+g("rate")+"% a year";
document.getElementById("o-contrib").textContent=money(contrib);
document.getElementById("o-growth").textContent=money(growth);
// chart
var n=series.length,lo=Math.min.apply(null,series),hi=Math.max.apply(null,series),W=600,H=150,P2=8;
var d="";for(var k=0;k<n;k++){var x=k/(n-1)*W,y=H-P2-(series[k]-lo)/((hi-lo)||1)*(H-2*P2);d+=(k?"L":"M")+x.toFixed(1)+" "+y.toFixed(1);}
document.getElementById("chart").innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5B942" stop-opacity=".18"/><stop offset="1" stop-color="#F5B942" stop-opacity="0"/></linearGradient></defs><path d="'+d+'L'+W+' '+H+'L0 '+H+'Z" fill="url(#cg)"/><path d="'+d+'" fill="none" stroke="#F5B942" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';}
document.querySelectorAll(".calc input").forEach(function(i){i.addEventListener("input",calc);});calc();`,
    sections: [
      { h2: "How it works", html: `<p>Each month your balance earns a slice of the annual return, then your contribution is added, then the whole larger balance earns again next month. That loop - earning returns on your returns - is compounding, and it does most of its work in the final years.</p>` },
      { h2: "Why time beats timing", html: `<p>Notice how the "growth earned" figure overtakes "you put in" the longer you leave it. The single biggest lever is years, not the size of any one contribution. Starting earlier with less usually beats starting later with more.</p>` },
      { h2: "A note on the return", html: `<p>The annual return is an assumption, applied evenly. Real markets don't move in a straight line - they rise and fall, sometimes for years. Use the calculator for intuition, then practice riding the ups and downs in the simulator.</p>` }
    ]
  },
  {
    slug: "investment-return",
    title: "Investment Return Calculator - What Would $X Be Worth Today? | SimRaven",
    desc: "See what an investment in any stock, ETF or crypto would be worth today using real historical prices. Enter an amount and a ticker to get the value, total return and annual growth.",
    h1: "What would it be worth today?",
    lead: "Enter an amount and a ticker to see what that investment would be worth now, using real historical prices. Total return and annual growth included.",
    widget: `<div class="grid2">
<div class="field"><label for="amt">Amount invested</label><div class="in"><span class="pre">$</span><input id="amt" type="number" value="10000" min="0" inputmode="decimal"></div></div>
<div class="field"><label for="sym">Ticker</label><div class="in"><input id="sym" list="syms" value="AAPL" autocomplete="off" spellcheck="false" placeholder="e.g. AAPL"></div></div>
</div>
<div class="field"><label for="range">How long ago</label><div class="in"><select id="range"><option value="1y">1 year ago</option><option value="3y" selected>3 years ago</option><option value="5y">5 years ago</option><option value="max">As far back as we have</option></select></div></div>
<button class="btn gold" id="go" style="width:100%">Calculate</button>
<div class="hero-out" style="margin-top:14px"><div class="k">Worth today</div><div class="v gold" id="o-now">—</div><div class="s" id="o-sub">Pick a ticker and press Calculate.</div></div>
<div class="out" style="margin-top:12px">
<div class="stat"><div class="k">Total return</div><div class="v" id="o-ret">—</div></div>
<div class="stat"><div class="k">Per year (CAGR)</div><div class="v" id="o-cagr">—</div></div>
</div>
<div class="chart" id="chart"></div>
<p class="note" id="note">Uses real historical closing prices from the SimRaven data feed. Past performance is not a prediction. Dividends are not included.</p>
${datalist}`,
    js: `function money(v){return "$"+Math.round(isFinite(v)?v:0).toLocaleString("en-US");}
var VALID={};[${SYMS.map(function (x) { return '"' + x.sym + '"'; }).join(",")}].forEach(function(s){VALID[s]=1;});
function draw(c){var n=c.length,lo=Math.min.apply(null,c),hi=Math.max.apply(null,c),W=600,H=150,P=8,up=c[n-1]>=c[0];
var d="";for(var k=0;k<n;k++){var x=k/(n-1)*W,y=H-P-(c[k]-lo)/((hi-lo)||1)*(H-2*P);d+=(k?"L":"M")+x.toFixed(1)+" "+y.toFixed(1);}
var col=up?"#20C997":"#EF5350";
document.getElementById("chart").innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';}
function run(){var amt=parseFloat(document.getElementById("amt").value)||0;
var sym=(document.getElementById("sym").value||"").toUpperCase().trim();var range=document.getElementById("range").value;
var sub=document.getElementById("o-sub");
if(!VALID[sym]){sub.textContent="Unknown ticker - pick one from the list.";return;}
sub.textContent="Loading real prices for "+sym+"…";
fetch("/api/history?symbol="+encodeURIComponent(sym)+"&range="+range).then(function(r){return r.ok?r.json():null;}).then(function(j){
if(!j||!j.c||j.c.length<2){sub.textContent="No price history available for "+sym+" over that period.";return;}
var c=j.c,t=j.t,start=c[0],end=c[c.length-1],val=amt*end/start,ret=(end/start-1)*100;
var yrs=(t[t.length-1]-t[0])/(365.25*86400),cagr=yrs>0?(Math.pow(end/start,1/yrs)-1)*100:0;
document.getElementById("o-now").textContent=money(val);
sub.textContent=money(amt)+" in "+sym+", "+(range==="max"?"from "+new Date(t[0]*1000).getFullYear():range.replace("y"," year")+(range[0]!=="1"?"s":"")+" ago")+", "+(ret>=0?"grew to":"fell to")+" "+money(val)+".";
var re=document.getElementById("o-ret");re.textContent=(ret>=0?"+":"")+ret.toFixed(1)+"%";re.className="v "+(ret>=0?"up":"down");
var ce=document.getElementById("o-cagr");ce.textContent=(cagr>=0?"+":"")+cagr.toFixed(1)+"%";ce.className="v "+(cagr>=0?"up":"down");
draw(c);}).catch(function(){sub.textContent="Could not load prices right now - try again.";});}
document.getElementById("go").addEventListener("click",run);
document.getElementById("sym").addEventListener("keydown",function(e){if(e.key==="Enter")run();});
run();`,
    sections: [
      { h2: "How it works", html: `<p>The calculator pulls the real historical closing price for your ticker from the SimRaven data feed, compares the price then with the price now, and applies that same ratio to your amount. Total return is the raw percentage change; CAGR is the smoothed annual growth rate that would get you there.</p>` },
      { h2: "What it leaves out", html: `<p>This is a single lump sum with no dividends, fees or taxes, and it assumes you bought at one moment and never touched it. Real returns are messier. The lesson it teaches well is how much the entry date and the holding period matter - the same stock can look brilliant or brutal depending on when you started.</p>` },
      { h2: "Past performance is not a prediction", html: `<p>A big historical number says nothing about the future. Use this to build intuition, not expectations - then practice buying and holding (and selling) in the simulator, where you can feel the drawdowns a single end-to-end number hides.</p>` }
    ]
  },
  {
    slug: "portfolio-diversification",
    title: "Portfolio Diversification Calculator - Concentration & Weights | SimRaven",
    desc: "Free portfolio diversification calculator. Add your holdings to see each position's weight, your largest position, and a concentration score that flags over-exposure.",
    h1: "Portfolio diversification calculator",
    lead: "Add your holdings to see how your money is really split - each position's weight, your biggest bet, and whether you're more concentrated than you think.",
    widget: `<div class="rows" id="rows">
<div class="r"><div class="in"><input class="nm" placeholder="Holding (e.g. AAPL)" value="AAPL"></div><div class="in"><span class="pre">$</span><input class="am" type="number" value="4000" min="0" inputmode="decimal"></div><button class="x" aria-label="remove">×</button></div>
<div class="r"><div class="in"><input class="nm" placeholder="Holding" value="VOO"></div><div class="in"><span class="pre">$</span><input class="am" type="number" value="3000" min="0" inputmode="decimal"></div><button class="x" aria-label="remove">×</button></div>
<div class="r"><div class="in"><input class="nm" placeholder="Holding" value="BTC-USD"></div><div class="in"><span class="pre">$</span><input class="am" type="number" value="3000" min="0" inputmode="decimal"></div><button class="x" aria-label="remove">×</button></div>
</div>
<button class="addrow" id="add">+ Add holding</button>
<div class="barlab" style="margin-top:16px"><span>Allocation</span><span id="o-total"></span></div>
<div class="bar" id="bar"></div>
<div class="out" style="margin-top:12px">
<div class="stat"><div class="k">Largest position</div><div class="v gold" id="o-top">—</div></div>
<div class="stat"><div class="k">Diversification</div><div class="v" id="o-div">—</div></div>
</div>`,
    js: `var COLORS=["#F5B942","#20C997","#5B9BF5","#C99BF5","#EF5350","#FF9F43","#54D6C4","#9BA3B4","#E06C9A","#7DD36A"];
function money(v){return "$"+Math.round(isFinite(v)?v:0).toLocaleString("en-US");}
function rowsData(){return [].map.call(document.querySelectorAll("#rows .r"),function(r){return {nm:(r.querySelector(".nm").value||"?").toUpperCase(),am:parseFloat(r.querySelector(".am").value)||0};});}
function calc(){var d=rowsData().filter(function(x){return x.am>0;});var total=d.reduce(function(a,x){return a+x.am;},0);
document.getElementById("o-total").textContent=money(total);
var bar=document.getElementById("bar");
if(!total){bar.innerHTML="";document.getElementById("o-top").textContent="—";document.getElementById("o-div").textContent="—";return;}
d.sort(function(a,b){return b.am-a.am;});
bar.innerHTML=d.map(function(x,i){return '<i title="'+x.nm+'" style="width:'+(x.am/total*100)+'%;background:'+COLORS[i%COLORS.length]+'"></i>';}).join("");
var top=d[0];document.getElementById("o-top").textContent=top.nm+" "+(top.am/total*100).toFixed(0)+"%";
var hhi=d.reduce(function(a,x){var w=x.am/total;return a+w*w;},0);
var label=hhi<0.18?"Well spread":hhi<0.30?"Moderately concentrated":"Highly concentrated";
var el=document.getElementById("o-div");el.textContent=label;el.className="v "+(hhi<0.18?"up":hhi<0.30?"gold":"down");}
function wire(){document.querySelectorAll("#rows input").forEach(function(i){i.oninput=calc;});
document.querySelectorAll("#rows .x").forEach(function(b){b.onclick=function(){if(document.querySelectorAll("#rows .r").length>1){b.closest(".r").remove();calc();}};});}
document.getElementById("add").onclick=function(){var r=document.createElement("div");r.className="r";
r.innerHTML='<div class="in"><input class="nm" placeholder="Holding"></div><div class="in"><span class="pre">$</span><input class="am" type="number" min="0" inputmode="decimal"></div><button class="x" aria-label="remove">×</button>';
document.getElementById("rows").appendChild(r);wire();r.querySelector(".nm").focus();};
wire();calc();`,
    sections: [
      { h2: "How it works", html: `<p>The calculator turns your dollar amounts into weights - each holding as a share of the total. The concentration score behind the "diversification" label is a Herfindahl index: the sum of each weight squared. One holding at 100% scores 1.0; ten equal holdings score 0.1. The lower the score, the more evenly your risk is spread.</p>` },
      { h2: "Why concentration matters", html: `<p>Diversification is the one thing in investing that genuinely lowers risk without necessarily lowering return. A portfolio that is 60% one stock rises and falls on that single company. Seeing your largest position as a percentage - rather than a dollar figure - is often a surprise.</p>` },
      { h2: "A caveat on overlap", html: `<p>True diversification is about independent bets, not just row count. Five tech stocks, or an S&P 500 fund plus its biggest holdings, move together and aren't as spread as they look. This tool measures weights; judging real overlap is the next layer.</p>` }
    ]
  }
];

function page(c, all) {
  const canon = `${ORIGIN}/calculators/${c.slug}`;
  const rel = all.filter(function (x) { return x.slug !== c.slug; }).map(function (x) {
    return `<a href="/calculators/${x.slug}">${esc(x.h1)}</a>`;
  }).join("");
  const jsonld = `<script type="application/ld+json">${ld({
    "@context": "https://schema.org", "@type": "WebApplication", "name": c.h1,
    "applicationCategory": "FinanceApplication", "operatingSystem": "Web", "url": canon,
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
  })}</script>
<script type="application/ld+json">${ld({
    "@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": ORIGIN + "/" },
      { "@type": "ListItem", "position": 2, "name": "Calculators", "item": ORIGIN + "/calculators" },
      { "@type": "ListItem", "position": 3, "name": c.h1, "item": canon }
    ]
  })}</script>`;
  return head(c.title, c.desc, canon, jsonld) + `
<body>
${siteHeader}
<div class="wrap">
  <div class="crumb"><a href="/">Home</a> › <a href="/calculators">Calculators</a> › ${esc(c.h1)}</div>
  <div class="ch">
    <div class="kick">Free calculator</div>
    <h1>${esc(c.h1)}</h1>
    <p class="lead">${esc(c.lead)}</p>
  </div>
  <div class="calc">${c.widget}</div>
  <div class="cta">
    <a class="btn gold" href="/app">Practice in the simulator →</a>
    <a class="btn ghost" href="/calculators">More calculators</a>
  </div>
</div>
<div class="wrap">
  ${c.sections.map(function (s) { return `<section><h2>${esc(s.h2)}</h2>${s.html}</section>`; }).join("\n  ")}
  <section><h2>More calculators</h2><div class="rel">${rel}</div></section>
</div>
${siteFooter}
<script>${c.js}</script>
</body>
</html>`;
}

function hubPage(all) {
  const title = "Free Trading & Investing Calculators | SimRaven";
  const desc = "Free calculators for traders and investors: position size, risk/reward, compound interest, historical investment return and portfolio diversification. No sign-up.";
  const canon = ORIGIN + "/calculators";
  const cards = all.map(function (c) {
    return `<a class="ccard" href="/calculators/${c.slug}"><div class="nm">${esc(c.h1)}</div><div class="d">${esc(c.lead)}</div></a>`;
  }).join("");
  return head(title, desc, canon, "") + `
<body>
${siteHeader}
<div class="hub-hero"><div class="wrap">
  <h1>Trading &amp; investing calculators</h1>
  <p class="lead">Free, instant, no sign-up. Size a position, weigh risk against reward, project compounding, or see what an investment would be worth today.</p>
</div></div>
<div class="wrap"><div class="cgrid">${cards}</div></div>
${siteFooter}
</body>
</html>`;
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "style.css"), STYLE.trim() + "\n");
fs.writeFileSync(path.join(OUT, "index.html"), hubPage(CALCS));
CALCS.forEach(function (c) { fs.writeFileSync(path.join(OUT, c.slug + ".html"), page(c, CALCS)); });
console.log("Generated " + CALCS.length + " calculator pages + hub.");
