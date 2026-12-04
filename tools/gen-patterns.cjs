/* Generates the chart-pattern library: one interactive page per pattern plus
   a hub. Each page draws an idealised chart of the pattern and a "reveal the
   setup" overlay (entry / stop / target / breakout), with SEO copy.
   Run: node tools/gen-patterns.cjs  (from repo root). */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const PUB = path.join(ROOT, "public");
const OUT = path.join(PUB, "patterns");
const ORIGIN = "https://simraven.com";

function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function ld(o) { return JSON.stringify(o).replace(/</g, "\\u003c"); }

// ---- shape helpers: control points -> smooth sampled series ----
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function series(cp, seed) {
  const N = 120, out = [], rnd = mulberry32(seed || 1);
  for (let i = 0; i < N; i++) {
    const x = i / (N - 1);
    let k = 0; while (k < cp.length - 2 && cp[k + 1][0] < x) k++;
    const a = cp[k], b = cp[k + 1];
    let t = (x - a[0]) / ((b[0] - a[0]) || 1); t = Math.max(0, Math.min(1, t));
    const e = t * t * (3 - 2 * t);
    let y = a[1] + (b[1] - a[1]) * e;
    y += (rnd() - 0.5) * 0.022;              // light price-like jitter
    out.push(Math.max(0.03, Math.min(0.97, y)));
  }
  return out;
}
function pathFrom(s, W, H, pt, pb) {
  const n = s.length, top = pt, bot = H - pb; let d = "";
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * W, y = top + (1 - s[i]) * (bot - top); d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); }
  return d;
}

// ---- the patterns ----
const P = [
  { slug: "bull-flag", name: "Bull Flag", type: "Continuation", bias: "Bullish",
    cp: [[0,.28],[.08,.30],[.28,.72],[.34,.70],[.46,.62],[.56,.66],[.60,.60],[.66,.70],[.82,.86],[1,.94]],
    entry:.68, stop:.57, target:.92, breakoutX:.63,
    what: "A bull flag is a short pause after a sharp rally. The strong move up is the 'pole'; the tight, slightly downward-drifting consolidation that follows is the 'flag'. It is one of the most common continuation shapes.",
    signals: "It suggests buyers are catching their breath, not leaving. A break out of the top of the flag is read as the uptrend resuming.",
    howto: "Traders typically watch for a breakout above the flag's upper edge, place a stop below the flag's low, and project a target roughly the height of the pole added to the breakout.",
    caveat: "Flags fail when the 'flag' turns into a full trend reversal. A deep, sloppy pullback that erases most of the pole is a warning, not a flag." },
  { slug: "bear-flag", name: "Bear Flag", type: "Continuation", bias: "Bearish",
    cp: [[0,.72],[.08,.70],[.28,.28],[.34,.30],[.46,.38],[.56,.34],[.60,.40],[.66,.30],[.82,.14],[1,.07]],
    entry:.33, stop:.44, target:.09, breakoutX:.63,
    what: "A bear flag is the mirror of a bull flag: a sharp drop (the pole), then a tight consolidation that drifts slightly upward (the flag) before the decline continues.",
    signals: "It suggests sellers are pausing, not done. A break below the flag's lower edge is read as the downtrend resuming.",
    howto: "Traders watch for a breakdown below the flag's lower edge, a stop above the flag's high, and a target around the pole's height projected down from the breakdown.",
    caveat: "If the upward drift becomes a strong rally that reclaims the pole, it is no longer a bear flag - it may be a reversal." },
  { slug: "head-and-shoulders", name: "Head and Shoulders", type: "Reversal", bias: "Bearish",
    cp: [[0,.40],[.12,.64],[.22,.50],[.34,.80],[.46,.50],[.58,.63],[.66,.50],[.74,.40],[1,.30]],
    entry:.49, stop:.66, target:.20, breakoutX:.70, neckline:.50,
    what: "Head and shoulders is a classic topping pattern: a peak (left shoulder), a higher peak (head), then a lower peak (right shoulder), all sitting on a shared support line called the neckline.",
    signals: "The lower right shoulder shows buyers failing to make a new high. A break below the neckline is read as a trend reversal from up to down.",
    howto: "Traders watch for a close below the neckline, a stop above the right shoulder, and a target of the neckline minus the height from head to neckline.",
    caveat: "A break that quickly snaps back above the neckline is a failed pattern. Volume that does not confirm the breakdown is a reason for caution." },
  { slug: "inverse-head-and-shoulders", name: "Inverse Head and Shoulders", type: "Reversal", bias: "Bullish",
    cp: [[0,.60],[.12,.36],[.22,.50],[.34,.20],[.46,.50],[.58,.37],[.66,.50],[.74,.60],[1,.70]],
    entry:.51, stop:.34, target:.80, breakoutX:.70, neckline:.50,
    what: "The inverse head and shoulders is a bottoming pattern: a low (left shoulder), a lower low (head), then a higher low (right shoulder), under a shared resistance line (the neckline).",
    signals: "The higher right shoulder shows sellers losing control. A break above the neckline is read as a reversal from down to up.",
    howto: "Traders watch for a close above the neckline, a stop below the right shoulder, and a target of the neckline plus the height from head to neckline.",
    caveat: "A break that fails back below the neckline is a trap. Weak participation on the breakout is a reason to wait." },
  { slug: "double-top", name: "Double Top", type: "Reversal", bias: "Bearish",
    cp: [[0,.42],[.14,.74],[.30,.55],[.46,.73],[.62,.55],[.70,.45],[1,.36]],
    entry:.54, stop:.76, target:.37, breakoutX:.66, neckline:.55,
    what: "A double top is two peaks at roughly the same level with a trough between them, shaped like an 'M'. The level of the middle trough is the neckline.",
    signals: "Price tried the same high twice and failed, showing exhausted buyers. A break below the middle trough is read as a reversal lower.",
    howto: "Traders watch for a break below the trough, a stop above the peaks, and a target of the trough minus the height of the pattern.",
    caveat: "Two peaks alone are not the signal - the confirmation is the break of the neckline. Without it, it is just range-bound chop." },
  { slug: "double-bottom", name: "Double Bottom", type: "Reversal", bias: "Bullish",
    cp: [[0,.58],[.14,.26],[.30,.45],[.46,.27],[.62,.45],[.70,.55],[1,.64]],
    entry:.46, stop:.24, target:.63, breakoutX:.66, neckline:.45,
    what: "A double bottom is two lows at roughly the same level with a peak between them, shaped like a 'W'. The middle peak is the neckline.",
    signals: "Price tested the same low twice and held, showing sellers losing steam. A break above the middle peak is read as a reversal higher.",
    howto: "Traders watch for a break above the peak, a stop below the lows, and a target of the peak plus the height of the pattern.",
    caveat: "The move only confirms on the neckline break. A second bottom that breaks lower instead means the downtrend is still intact." },
  { slug: "ascending-triangle", name: "Ascending Triangle", type: "Continuation", bias: "Bullish",
    cp: [[0,.50],[.10,.72],[.20,.52],[.34,.72],[.44,.58],[.58,.72],[.66,.63],[.74,.78],[1,.88]],
    entry:.74, stop:.60, target:.90, breakoutX:.72, neckline:.72,
    what: "An ascending triangle has a flat resistance line on top and a rising support line underneath, as higher lows push price into the ceiling.",
    signals: "Buyers keep stepping in earlier while sellers defend one price. The pressure usually resolves with a breakout above the flat top.",
    howto: "Traders watch for a break above the flat resistance, a stop below the last higher low, and a target of the triangle's height added to the breakout.",
    caveat: "Triangles can break either way. A clean break below the rising support instead flips the read to bearish." },
  { slug: "descending-triangle", name: "Descending Triangle", type: "Continuation", bias: "Bearish",
    cp: [[0,.60],[.10,.40],[.22,.62],[.34,.40],[.46,.54],[.58,.40],[.70,.46],[.76,.30],[1,.18]],
    entry:.38, stop:.52, target:.16, breakoutX:.74, neckline:.40,
    what: "A descending triangle has a flat support line on the bottom and a falling resistance line on top, as lower highs press price into the floor.",
    signals: "Sellers keep hitting earlier while buyers defend one price. It usually resolves with a breakdown below the flat bottom.",
    howto: "Traders watch for a break below the flat support, a stop above the last lower high, and a target of the triangle's height projected down.",
    caveat: "It is not guaranteed to break down. A break above the falling highs instead is a bullish surprise." },
  { slug: "symmetrical-triangle", name: "Symmetrical Triangle", type: "Continuation", bias: "Neutral",
    cp: [[0,.45],[.10,.70],[.22,.42],[.34,.66],[.46,.47],[.58,.62],[.68,.52],[.74,.68],[1,.82]],
    entry:.63, stop:.50, target:.86, breakoutX:.72,
    what: "A symmetrical triangle forms as lower highs and higher lows converge toward a point - a market coiling as the range tightens.",
    signals: "It shows indecision winding up. The pattern itself is neutral; the direction of the eventual breakout is what matters.",
    howto: "Traders wait for the breakout (either side), place a stop on the opposite side of the triangle, and project the triangle's widest height from the breakout.",
    caveat: "Pre-guessing the direction is the common mistake. Breakouts can be false, snapping back into the triangle before the real move." },
  { slug: "cup-and-handle", name: "Cup and Handle", type: "Continuation", bias: "Bullish",
    cp: [[0,.70],[.10,.60],[.22,.42],[.34,.38],[.46,.42],[.58,.60],[.66,.70],[.74,.62],[.82,.70],[.88,.78],[1,.86]],
    entry:.72, stop:.60, target:.92, breakoutX:.86, neckline:.70,
    what: "A cup and handle is a rounded 'U' recovery back to a prior high (the cup), followed by a small pullback (the handle) before a breakout.",
    signals: "The smooth cup shows a basing process; the shallow handle shakes out late sellers. A break above the rim is read as the uptrend resuming.",
    howto: "Traders watch for a break above the cup's rim, a stop below the handle, and a target of the cup's depth added to the breakout.",
    caveat: "A deep, V-shaped or jagged handle weakens the pattern. If the handle gives back most of the cup, the setup is broken." },
  { slug: "falling-wedge", name: "Falling Wedge", type: "Reversal", bias: "Bullish",
    cp: [[0,.72],[.10,.52],[.20,.64],[.32,.46],[.44,.56],[.56,.42],[.66,.50],[.72,.60],[1,.74]],
    entry:.54, stop:.42, target:.78, breakoutX:.70,
    what: "A falling wedge slopes down with two converging lines, making lower highs and lower lows that tighten - selling that is losing momentum.",
    signals: "The narrowing range as price falls shows sellers running out of force. A break above the upper line is read as a bullish reversal.",
    howto: "Traders watch for a break above the upper trendline, a stop below the last low, and a target around the height of the wedge's wide end.",
    caveat: "In a strong downtrend a falling wedge can still break down. Confirmation on the upside break matters more than the shape alone." },
  { slug: "rising-wedge", name: "Rising Wedge", type: "Reversal", bias: "Bearish",
    cp: [[0,.28],[.10,.48],[.20,.36],[.32,.54],[.44,.44],[.56,.58],[.66,.50],[.72,.40],[1,.26]],
    entry:.46, stop:.58, target:.22, breakoutX:.70,
    what: "A rising wedge slopes up with two converging lines, making higher highs and higher lows that tighten - buying that is losing momentum.",
    signals: "The narrowing range as price rises shows buyers straining. A break below the lower line is read as a bearish reversal.",
    howto: "Traders watch for a break below the lower trendline, a stop above the last high, and a target around the height of the wedge's wide end.",
    caveat: "A rising wedge inside a strong uptrend can still resolve upward. Treat the pattern as a warning, not a certainty." },
  { slug: "triple-top", name: "Triple Top", type: "Reversal", bias: "Bearish",
    cp: [[0,.45],[.12,.72],[.24,.56],[.36,.72],[.48,.56],[.60,.72],[.70,.56],[.76,.46],[1,.36]],
    entry:.55, stop:.74, target:.40, breakoutX:.74, neckline:.56,
    what: "A triple top is three peaks at roughly the same level, separated by two troughs - a stronger, more tested version of the double top.",
    signals: "Three failed attempts at the same high show buyers who cannot break through. A break below the support shared by the troughs signals a reversal.",
    howto: "Traders watch for a break below the trough support, a stop above the peaks, and a target of the pattern's height projected down.",
    caveat: "The more times a level is tested, the weaker it tends to get - but the signal is still the break, not the third touch itself." },
  { slug: "bullish-pennant", name: "Bullish Pennant", type: "Continuation", bias: "Bullish",
    cp: [[0,.30],[.26,.72],[.34,.62],[.44,.70],[.52,.63],[.60,.68],[.66,.64],[.72,.74],[1,.92]],
    entry:.70, stop:.60, target:.94, breakoutX:.70,
    what: "A bullish pennant is a sharp rally (the pole) followed by a small symmetrical triangle of converging highs and lows, before the move continues.",
    signals: "Like a flag, it is a brief consolidation inside a strong trend. A break above the pennant is read as the rally resuming.",
    howto: "Traders watch for a breakout above the pennant, a stop below it, and a target of the pole's height added to the breakout.",
    caveat: "Pennants should be brief and tight. A long, wide consolidation is a different pattern and a weaker continuation signal." }
];

// ---- shared assets ----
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
.ph{padding:14px 0 4px}
.tags{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.tag{font-family:var(--head);font-size:12px;font-weight:600;padding:5px 11px;border-radius:999px;border:1px solid var(--line-2)}
.tag.cont{color:var(--gold);background:rgba(245,185,66,.05)}
.tag.rev{color:#c99bf5;background:rgba(201,155,245,.06);border-color:#3a3550}
.tag.bull{color:var(--up);background:rgba(32,201,151,.06);border-color:#1f4a3f}
.tag.bear{color:var(--down);background:rgba(239,83,80,.06);border-color:#4a2626}
.tag.neut{color:var(--ink-2)}
h1{font-family:var(--head);font-weight:700;letter-spacing:-.03em;font-size:clamp(28px,4.6vw,40px);line-height:1.06;margin:0}
.sub{margin-top:10px;color:var(--ink-2);font-size:15px}
.chartcard{margin:22px 0 0;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 16px 14px}
.chartcard svg{width:100%;height:auto;display:block}
.cbar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px}
.rbtn{font-family:var(--head);font-weight:600;font-size:14px;padding:10px 16px;border-radius:10px;background:var(--gold);color:var(--gold-ink);border:none;cursor:pointer}
.rbtn:hover{background:var(--gold-2)}
.rbtn.off{background:transparent;color:var(--ink);border:1px solid var(--line-2)}
.legend{font-size:12.5px;color:var(--ink-3)}.legend b{color:var(--ink-2);font-weight:600}
.cta{display:flex;gap:12px;flex-wrap:wrap;margin:22px 0 8px}
.btn{display:inline-flex;align-items:center;gap:9px;font-family:var(--head);font-weight:600;font-size:15px;padding:13px 22px;border-radius:11px;border:1px solid transparent}
.btn.gold{background:var(--gold);color:var(--gold-ink)}.btn.gold:hover{background:var(--gold-2)}
.btn.ghost{background:transparent;color:var(--ink);border-color:var(--line-2)}.btn.ghost:hover{border-color:var(--gold);color:var(--gold)}
section{padding:24px 0;border-top:1px solid var(--line)}
h2{font-family:var(--head);font-weight:600;font-size:20px;letter-spacing:-.01em;margin:0 0 11px}
p{margin:0 0 11px;color:var(--ink-2)}p:last-child{margin-bottom:0}
.rel{display:flex;flex-wrap:wrap;gap:9px}
.rel a{font-size:13.5px;font-weight:600;color:var(--ink-2);background:var(--card);border:1px solid var(--line);border-radius:9px;padding:8px 12px;font-family:var(--head)}
.rel a:hover{border-color:var(--gold);color:var(--ink)}
footer.site{border-top:1px solid var(--line);padding:28px 0 48px;margin-top:14px}
footer.site .flinks{display:flex;gap:18px;flex-wrap:wrap;font-family:var(--head);font-size:14px;font-weight:500;margin-bottom:14px}
footer.site .flinks a{color:var(--ink-2)}footer.site .flinks a:hover{color:var(--ink)}
footer.site .disc{color:var(--ink-3);font-size:12px;line-height:1.55}
.hub-hero{padding:46px 0 24px;border-bottom:1px solid var(--line)}
.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px;padding:26px 0 0}
.pcard{display:block;background:var(--card);border:1px solid var(--line);border-radius:13px;padding:14px;overflow:hidden}
.pcard:hover{border-color:var(--gold)}
.pcard svg{width:100%;height:76px;display:block;margin-bottom:10px}
.pcard .nm{font-family:var(--head);font-weight:700;color:var(--ink);font-size:15px}
.pcard .mt{font-size:12px;color:var(--ink-3);margin-top:3px}
`;

const CHARTJS = `(function(){
var el=document.getElementById("pchart");if(!el)return;
var D=JSON.parse(document.getElementById("pdata").textContent);
var W=1000,H=380,PT=26,PB=26,n=D.series.length;
function X(i){return i/(n-1)*W;}
function Y(v){return PT+(1-v)*(H-PT-PB);}
var d="";for(var i=0;i<n;i++){d+=(i?"L":"M")+X(i).toFixed(1)+" "+Y(D.series[i]).toFixed(1);}
var col=D.bias==="Bearish"?"#EF5350":D.bias==="Bullish"?"#20C997":"#F5B942";
function hline(y,c,label){return '<line x1="0" y1="'+y+'" x2="'+W+'" y2="'+y+'" stroke="'+c+'" stroke-width="1.5" stroke-dasharray="5 5" opacity=".85"/>'+
 '<rect x="'+(W-128)+'" y="'+(y-16)+'" width="120" height="20" rx="5" fill="'+c+'"/>'+
 '<text x="'+(W-68)+'" y="'+(y-2)+'" fill="#0f0c02" font-size="12.5" font-weight="700" font-family="var(--head)" text-anchor="middle">'+label+'</text>';}
var over="";
if(D.target!=null&&D.entry!=null){var yt=Y(D.target),ye=Y(D.entry);over+='<rect x="0" y="'+Math.min(yt,ye)+'" width="'+W+'" height="'+Math.abs(ye-yt)+'" fill="'+ (D.bias==="Bearish"?"#EF5350":"#20C997") +'" opacity=".07"/>';}
if(D.breakoutX!=null){var bx=D.breakoutX*W;over+='<line x1="'+bx+'" y1="0" x2="'+bx+'" y2="'+H+'" stroke="#A5A8B0" stroke-width="1.3" stroke-dasharray="3 4" opacity=".6"/>'+
 '<text x="'+(bx+6)+'" y="18" fill="#A5A8B0" font-size="12" font-family="var(--head)">Breakout</text>';}
if(D.entry!=null)over+=hline(Y(D.entry),"#F5B942","Entry");
if(D.stop!=null)over+=hline(Y(D.stop),"#EF5350","Stop");
if(D.target!=null)over+=hline(Y(D.target),"#20C997","Target");
el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Idealised chart of the pattern">'+
 '<defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+col+'" stop-opacity=".16"/><stop offset="1" stop-color="'+col+'" stop-opacity="0"/></linearGradient></defs>'+
 '<path d="'+d+'L'+W+' '+H+'L0 '+H+'Z" fill="url(#pg)"/>'+
 '<g id="pover" style="opacity:0;transition:opacity .25s">'+over+'</g>'+
 '<path id="pline" d="'+d+'" fill="none" stroke="'+col+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
var line=document.getElementById("pline");
if(line&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){try{var L=line.getTotalLength();line.style.strokeDasharray=L;line.style.strokeDashoffset=L;line.getBoundingClientRect();line.style.transition="stroke-dashoffset 1.1s ease";line.style.strokeDashoffset=0;}catch(e){}}
var btn=document.getElementById("reveal"),ov=document.getElementById("pover"),on=false;
if(btn)btn.addEventListener("click",function(){on=!on;ov.style.opacity=on?1:0;btn.textContent=on?"Hide the setup":"Reveal the setup";btn.classList.toggle("off",on);document.getElementById("legend").style.display=on?"":"none";});
})();`;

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
<meta property="og:type" content="article">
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
<link rel="stylesheet" href="/patterns/style.css">
${extra || ""}
</head>`;
}
const siteHeader = `<header class="site"><div class="wrap">
<a href="/" aria-label="SimRaven home"><img src="/images/brand/simraven-logo.webp" alt="SimRaven"></a>
<a class="back" href="/patterns">All patterns</a>
</div></header>`;
const siteFooter = `<footer class="site"><div class="wrap">
<div class="flinks"><a href="/">Home</a><a href="/patterns">Chart patterns</a><a href="/practice">Practice by ticker</a><a href="/about">About</a><a href="/terms">Terms</a></div>
<p class="disc"><strong>Not financial advice.</strong> Chart patterns are educational tools, not predictions or trade signals. They fail often. SimRaven is a simulator for learning and entertainment - practice with virtual money, never real capital, on the strength of a pattern alone.</p>
</div></footer>`;

const typeClass = function (t) { return t === "Reversal" ? "rev" : "cont"; };
const biasClass = function (b) { return b === "Bullish" ? "bull" : b === "Bearish" ? "bear" : "neut"; };

function patternPage(p, all) {
  const title = `${p.name} Pattern - What It Is and How to Trade It | SimRaven`;
  const desc = `The ${p.name.toLowerCase()} is a ${p.bias.toLowerCase()} ${p.type.toLowerCase()} chart pattern. See an interactive example, learn the entry, stop and target, and practice it with virtual money.`;
  const canon = `${ORIGIN}/patterns/${p.slug}`;
  const data = { series: series(p.cp, p.slug.length * 7 + 3).map(function (v) { return +v.toFixed(4); }), entry: p.entry, stop: p.stop, target: p.target, breakoutX: p.breakoutX, bias: p.bias };
  const rel = all.filter(function (x) { return x.slug !== p.slug && (x.type === p.type || x.bias === p.bias); }).slice(0, 6);
  const jsonld = `<script type="application/ld+json">${ld({
    "@context": "https://schema.org", "@type": "Article", "headline": `${p.name} chart pattern`,
    "description": desc, "url": canon, "about": p.name + " pattern",
    "publisher": { "@type": "Organization", "name": "SimRaven", "url": ORIGIN }
  })}</script>
<script type="application/ld+json">${ld({
    "@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": ORIGIN + "/" },
      { "@type": "ListItem", "position": 2, "name": "Chart patterns", "item": ORIGIN + "/patterns" },
      { "@type": "ListItem", "position": 3, "name": p.name, "item": canon }
    ]
  })}</script>`;
  return head(title, desc, canon, jsonld) + `
<body>
${siteHeader}
<div class="wrap">
  <div class="crumb"><a href="/">Home</a> › <a href="/patterns">Chart patterns</a> › ${esc(p.name)}</div>
  <div class="ph">
    <div class="tags">
      <span class="tag ${typeClass(p.type)}">${esc(p.type)}</span>
      <span class="tag ${biasClass(p.bias)}">${esc(p.bias)}</span>
    </div>
    <h1>${esc(p.name)} pattern</h1>
    <p class="sub">A ${esc(p.bias.toLowerCase())} ${esc(p.type.toLowerCase())} pattern. Hit <b>Reveal the setup</b> to see where traders look for the entry, stop and target.</p>
  </div>

  <div class="chartcard">
    <div id="pchart"></div>
    <div class="cbar">
      <button class="rbtn" id="reveal">Reveal the setup</button>
      <span class="legend" id="legend" style="display:none"><b style="color:var(--gold)">Entry</b> on breakout · <b style="color:var(--down)">Stop</b> protects the idea · <b style="color:var(--up)">Target</b> projects the move</span>
    </div>
  </div>

  <div class="cta">
    <a class="btn gold" href="/app">Practice this in the simulator →</a>
    <a class="btn ghost" href="/patterns">See all patterns</a>
  </div>
</div>

<div class="wrap">
  <section><h2>What it is</h2><p>${esc(p.what)}</p></section>
  <section><h2>What it signals</h2><p>${esc(p.signals)}</p></section>
  <section><h2>How traders trade it</h2><p>${esc(p.howto)}</p></section>
  <section><h2>When it fails</h2><p>${esc(p.caveat)}</p></section>
  <section>
    <h2>Practice ${esc(p.name.toLowerCase())}s risk-free</h2>
    <p>Reading about a pattern is not the same as trading one. In SimRaven you can hunt for setups like this across real price history and trade them with virtual money - so you learn what a ${esc(p.name.toLowerCase())} actually feels like, including the times it fails, without risking a cent.</p>
    <div class="cta"><a class="btn gold" href="/app">Open the simulator →</a></div>
  </section>
  ${rel.length ? `<section><h2>Related patterns</h2><div class="rel">${rel.map(function (x) { return `<a href="/patterns/${x.slug}">${esc(x.name)}</a>`; }).join("")}</div></section>` : ""}
</div>
${siteFooter}
<script type="application/json" id="pdata">${ld(data)}</script>
<script src="/patterns/chart.js" defer></script>
</body>
</html>`;
}

function miniSvg(p) {
  const s = series(p.cp, p.slug.length * 7 + 3);
  const col = p.bias === "Bearish" ? "#EF5350" : p.bias === "Bullish" ? "#20C997" : "#F5B942";
  return `<svg viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true"><path d="${pathFrom(s, 300, 90, 8, 8)}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}

function hubPage(all) {
  const title = "Chart Patterns - Interactive Library With Entries and Targets | SimRaven";
  const desc = "Learn " + all.length + " chart patterns - flags, head and shoulders, triangles, wedges and more. Each has an interactive example and entry, stop and target, free to practice.";
  const canon = ORIGIN + "/patterns";
  const cards = all.map(function (p) {
    return `<a class="pcard" href="/patterns/${p.slug}">${miniSvg(p)}<div class="nm">${esc(p.name)}</div><div class="mt">${esc(p.type)} · ${esc(p.bias)}</div></a>`;
  }).join("");
  const jsonld = `<script type="application/ld+json">${ld({
    "@context": "https://schema.org", "@type": "ItemList", "name": "Chart pattern library",
    "itemListElement": all.map(function (p, i) { return { "@type": "ListItem", "position": i + 1, "name": p.name + " pattern", "url": ORIGIN + "/patterns/" + p.slug }; })
  })}</script>`;
  return head(title, desc, canon, jsonld) + `
<body>
${siteHeader}
<div class="hub-hero"><div class="wrap">
  <h1>Chart pattern library</h1>
  <p class="sub">${all.length} patterns, each with an interactive example and the entry, stop and target traders watch - then practice them with virtual money.</p>
</div></div>
<div class="wrap"><div class="pgrid">${cards}</div></div>
${siteFooter}
</body>
</html>`;
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "style.css"), STYLE.trim() + "\n");
fs.writeFileSync(path.join(OUT, "chart.js"), CHARTJS + "\n");
fs.writeFileSync(path.join(OUT, "index.html"), hubPage(P));
P.forEach(function (p) { fs.writeFileSync(path.join(OUT, p.slug + ".html"), patternPage(p, P)); });
console.log("Generated " + P.length + " pattern pages + hub.");
