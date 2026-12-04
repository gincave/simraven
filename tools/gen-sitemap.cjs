/* Scans public/ for every .html page and writes sitemap.xml + robots.txt.
   Single source of truth - run after the page generators.
   Run: node tools/gen-sitemap.cjs  (from repo root). */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const PUB = path.join(ROOT, "public");
const ORIGIN = "https://simraven.com";
const TODAY = new Date().toISOString().slice(0, 10);

function walk(dir, base, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    const full = path.join(dir, e.name);
    const rel = base ? base + "/" + e.name : e.name;
    if (e.isDirectory()) { walk(full, rel, out); return; }
    if (!e.name.endsWith(".html")) return;
    if (e.name === "404.html") return;
    // relative path -> clean URL
    let url = "/" + rel.replace(/\\/g, "/");
    url = url.replace(/index\.html$/, "").replace(/\.html$/, "");
    if (url.length > 1) url = url.replace(/\/$/, "");
    out.push(url || "/");
  });
}

const urls = [];
walk(PUB, "", urls);
// de-dupe + stable sort (home first, then shallow paths)
const uniq = Array.from(new Set(urls)).sort(function (a, b) {
  if (a === "/") return -1; if (b === "/") return 1;
  const da = a.split("/").length, db = b.split("/").length;
  return da - db || (a < b ? -1 : 1);
});

function priority(u) {
  if (u === "/") return "1.0";
  if (/^\/(practice|patterns)\/[^/]+$/.test(u)) return "0.6";
  if (u === "/practice" || u === "/patterns") return "0.8";
  if (u === "/app") return "0.7";
  return "0.8";
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${uniq.map(function (u) {
  return `  <url><loc>${ORIGIN}${u}</loc><lastmod>${TODAY}</lastmod><priority>${priority(u)}</priority></url>`;
}).join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(PUB, "sitemap.xml"), sitemap);
fs.writeFileSync(path.join(PUB, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
console.log("Wrote sitemap.xml with " + uniq.length + " urls + robots.txt");
