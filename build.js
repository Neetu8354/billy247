// Build a fully static, self-contained index.html from the saved page.
// - Strips every <script> so no JS can run or crash
// - Neutralizes every <a href> so clicks do nothing
// - Points assets at the local ./assets/ folder
// - Un-hides Elementor entrance-animation elements (elementor-invisible)
// Usage: node build.js

const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const SRC = path.join(ROOT, "Billy247.htm");
const OUT = path.join(ROOT, "index.html");
const ASSET_SRC = path.join(ROOT, "Billy247_files");
const ASSET_DST = path.join(ROOT, "assets");

// ---------- 1. Prepare assets/ ----------
if (!fs.existsSync(ASSET_DST)) {
  fs.mkdirSync(ASSET_DST, { recursive: true });
}

// source filename (in Billy247_files) -> shipped filename in assets/
const renameMap = {
  "frontend-lite(1).min.css": "elementor-pro-frontend-lite.min.css",
  "Untitled-design4.webp": "billy247-logo.webp",
  "image-1.webp": "billyexch9-logo.webp",
  "logo-2-1.webp": "billy777-logo.webp",
  "download.webp": "skyexch-logo.webp",
  "300kb.webp": "whatsapp-cta.webp",
  "Screenshot-2023-08-16-180705.webp": "money-guarantee.webp",
  // audit §3.8: meaningful hyphenated names for hashed/scraped files
  "BVDZ.webp": "casino-neon-sign.webp",
  "469a3ef1c70cf5c86e3abbaf4e23c7021b86537c307a29-n6z9b9_fw658.webp": "slot-machine-777.webp",
  "776fd9cbfc017d83b409fc2781bebb15-removebg-preview.webp": "bohemia-ambassador.webp",
  "1676192983_bronk-club-p-pozdravlenie-s-viigrishem-pinterest-12_prev_ui-removebg-preview-1.webp": "weekly-winner.webp",
  "Cricket-Ball-PNG-HD2.webp": "cricket-ball.webp",
  // audit §3.9: videos get descriptive names too
  "SaveInsta.App-3043701227851815888_56999894882.mp4": "celebrity-video-1.mp4",
  "SaveInsta.App-3043701227851815888_56999894882-poster.webp": "celebrity-video-1-poster.webp",
  "SaveInsta.App-3051763386955512012.mp4": "celebrity-video-2.mp4",
  "SaveInsta.App-3051763386955512012-poster.webp": "celebrity-video-2-poster.webp",
  "SaveInsta.App-3055391803638651109_56999894882.mp4": "celebrity-video-3.mp4",
  "SaveInsta.App-3055391803638651109_56999894882-poster.webp": "celebrity-video-3-poster.webp",
  // audit r4 #11: generic names -> descriptive
  "Tajj.webp": "taj777-logo.webp",
  "World.webp": "world7-logo.webp",
  "Object-06-1021x1024.webp": "floating-chips.webp",
};

// filenames as they appear in the saved .htm -> shipped filename
const htmlRenameMap = {
  "Untitled-design4.gif": "billy247-logo.webp",
  "Untitled-design4.webp": "billy247-logo.webp",
  "image-1.png": "billyexch9-logo.webp",
  "logo-2-1.png": "billy777-logo.webp",
  "download.png": "skyexch-logo.webp",
  "300kb.gif": "whatsapp-cta.webp",
  "Screenshot-2023-08-16-180705.png": "money-guarantee.webp",
  "BVDZ.webp": "casino-neon-sign.webp",
  "BVDZ.gif": "casino-neon-sign.webp",
  "469a3ef1c70cf5c86e3abbaf4e23c7021b86537c307a29-n6z9b9_fw658.webp": "slot-machine-777.webp",
  "469a3ef1c70cf5c86e3abbaf4e23c7021b86537c307a29-n6z9b9_fw658.gif": "slot-machine-777.webp",
  "776fd9cbfc017d83b409fc2781bebb15-removebg-preview.webp": "bohemia-ambassador.webp",
  "1676192983_bronk-club-p-pozdravlenie-s-viigrishem-pinterest-12_prev_ui-removebg-preview-1.webp": "weekly-winner.webp",
  "Cricket-Ball-PNG-HD2.webp": "cricket-ball.webp",
  "Cricket-Ball-PNG-HD2.png": "cricket-ball.webp",
  "SaveInsta.App-3043701227851815888_56999894882.mp4": "celebrity-video-1.mp4",
  "SaveInsta.App-3051763386955512012.mp4": "celebrity-video-2.mp4",
  "SaveInsta.App-3055391803638651109_56999894882.mp4": "celebrity-video-3.mp4",
  "Tajj.png": "taj777-logo.webp",
  "Tajj.webp": "taj777-logo.webp",
  "World.png": "world7-logo.webp",
  "World.webp": "world7-logo.webp",
  "Object-06-1021x1024.png": "floating-chips.webp",
  "Object-06-1021x1024.webp": "floating-chips.webp",
};

// Unused/bloat files skipped when populating assets/
const skipFiles = new Set([
  "css", // saved Google Fonts response - replaced by self-hosted fonts.css
  "animations.min.css", // animate.css - motion reduced, .animated neutralised
  "brands.min.css", "fontawesome.min.css", "regular.min.css", "solid.min.css",
  "v4-shims.min.css",   // all.min.css already covers solid+regular+brands; no FA4 names used
  "elementor-icons.min.css", // no eicon-* classes used
  "swiper.min.css",     // no swiper markup
  "all.min.css",        // Font Awesome - replaced by inline SVGs
]);

// Stylesheets actually used - concatenated (in document order) into assets/site.min.css
// (all.min.css = Font Awesome - dropped, icons are inline SVG now)
const cssKeep = new Set([
  "fonts.css", "eael-237.css", "elementor-pro-frontend-lite.min.css",
  "frontend-lite.min.css", "frontend.css", "general.min.css", "global.css",
  "header-footer-elementor.css", "main.min.css", "post-164.css", "post-237.css",
  "post-6.css", "post-7.css", "widget-icon-list.min.css",
]);

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f);
    if (fs.statSync(s).isDirectory()) {
      if (f === "webfonts") continue; // FA fonts unused - icons are inline SVG
      copyDir(s, path.join(dst, f));
      continue;
    }
    if (f.endsWith(".download")) continue; // JS payloads - not needed, all scripts removed
    if (skipFiles.has(f)) continue;
    fs.copyFileSync(s, path.join(dst, renameMap[f] || f));
  }
}
if (fs.existsSync(ASSET_DST)) fs.rmSync(ASSET_DST, { recursive: true, force: true });
copyDir(ASSET_SRC, ASSET_DST);

// Font Awesome css references ../webfonts - keep fonts inside assets/webfonts instead
const faCss = path.join(ASSET_DST, "all.min.css");
if (fs.existsSync(faCss)) {
  fs.writeFileSync(faCss, fs.readFileSync(faCss, "utf8").split("../webfonts/").join("./webfonts/"));
}

// Rewrite remote billy247.com url() inside copied css files -> ./<basename> when the file exists locally
const localFiles = new Set(fs.readdirSync(ASSET_DST));
const webpVariant = (base) => {
  const w = base.replace(/\.(png|jpe?g|gif)$/i, ".webp");
  const pick = localFiles.has(w) ? w : base;
  return renameMap[pick] || pick;
};
for (const f of fs.readdirSync(ASSET_DST)) {
  if (!f.endsWith(".css")) continue;
  const p = path.join(ASSET_DST, f);
  let css = fs.readFileSync(p, "utf8");
  css = css.replace(/url\((['"]?)https?:\/\/[^)"']*\/([^/)'"]+)\1\)/g, (m, q, base) =>
    localFiles.has(webpVariant(base)) ? `url(${q}./${webpVariant(base)}${q})` : m
  );
  // local url() that still names the old raster file -> webp
  css = css.replace(/url\((['"]?)\.\/([^/)'"]+\.(?:png|jpe?g|gif))\1\)/g, (m, q, base) =>
    `url(${q}./${webpVariant(base)}${q})`
  );
  fs.writeFileSync(p, css);
}

console.log("assets/ populated");

// ---------- 2. Transform HTML ----------
let html = fs.readFileSync(SRC, "utf8");

// Concatenate kept stylesheets into one bundle, preserving the document's
// <link> order so the cascade is unchanged. fonts.css goes first.
const linkRe = /<link\b[^>]*href=["'](?:\.\/)?Billy247_files\/([^"']+)["'][^>]*>/gi;
const docOrder = [...html.matchAll(linkRe)]
  .map((m) => renameMap[decodeURIComponent(m[1])] || decodeURIComponent(m[1]))
  .map((f) => (f === "css" ? "fonts.css" : f));
const bundleFiles = docOrder.filter((f) => cssKeep.has(f));
if (!bundleFiles.includes("fonts.css")) bundleFiles.unshift("fonts.css");
const minifyCss = (c) =>
  c.replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,>+~])\s*/g, "$1")
    .replace(/;}/g, "}")
    .replace(/@media([^{]+)\{/g, "@media$1{")
    .trim();
// Fingerprinted filename -> long-lived immutable cache headers (audit #10)
const crypto = require("crypto");
const bundleCss = bundleFiles
  .map((f) => minifyCss(fs.readFileSync(path.join(ASSET_DST, f), "utf8")))
  .join("\n");
const CSS_BUNDLE = `site.${crypto.createHash("md5").update(bundleCss).digest("hex").slice(0, 8)}.min.css`;
fs.writeFileSync(path.join(ASSET_DST, CSS_BUNDLE), bundleCss);
for (const f of bundleFiles) fs.rmSync(path.join(ASSET_DST, f), { force: true });
console.log(`${CSS_BUNDLE}: ${bundleFiles.length} stylesheets combined -> ${(bundleCss.length / 1024).toFixed(0)}K`);

// Drop the "saved from url" comment and editor-only remote background-image rules
html = html.replace(/<!--\s*saved from url=[^>]*-->/i, "");
html = html.replace(/url\(https?:\/\/[^)]*templately[^)]*\)/gi, "none");

// Remove every <script> block (external + inline + json blobs)
html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "");
html = html.replace(/<script\b[^>]*\/>/gi, "");

// Remove <link> tags pointing at missing local files (styles.css) or WP meta endpoints
html = html.replace(/<link\b[^>]*href=["'][^"']*styles\.css["'][^>]*>/gi, "");
html = html.replace(/<link\b[^>]*rel=["'](?:alternate|shortlink|EditURI|wlwmanifest|https:\/\/api\.w\.org\/)["'][^>]*>/gi, "");
html = html.replace(/<link\b[^>]*rel=["'](?:dns-prefetch|preconnect|preload|prefetch|pingback)["'][^>]*>/gi, "");
html = html.replace(/<meta\b[^>]*name=["']generator["'][^>]*>/gi, "");
html = html.replace(/<meta\b[^>]*name=["']robots["'][^>]*>/gi, "");
// Remote favicon / tile-image tags -> drop (page already has a data: favicon).
// Canonical is kept - it points at the original site.
html = html.replace(/<link\b[^>]*rel=["'](?:icon|apple-touch-icon|mask-icon|shortcut icon)["'][^>]*href=["']https?:\/\/[^"']*["'][^>]*>/gi, "");
html = html.replace(/<meta\b[^>]*name=["']msapplication-TileImage["'][^>]*>/gi, "");

// lang -> en-IN; charset must be the VERY FIRST tag in <head> (audit #1)
html = html.split('lang="en-US"').join('lang="en-IN"');
html = html.replace(/<meta\b[^>]*http-equiv=["']Content-Type["'][^>]*>/gi, "");
html = html.replace(/<meta\b[^>]*charset=[^>]*>/gi, "");
html = html.replace(/<head([^>]*)>/i, '<head$1>\n<meta charset="utf-8">');

// Point local refs at ./assets/ and fix the renamed parenthesised file
html = html.split("Billy247_files/").join("assets/");
html = html.split("frontend-lite(1).min.css").join("elementor-pro-frontend-lite.min.css");
html = html.split("frontend-lite%281%29.min.css").join("elementor-pro-frontend-lite.min.css");

// All stylesheets are now a single bundle - swap the first <link> for it, drop the rest
let bundlePlaced = false;
html = html.replace(/<link\b[^>]*href=["'](?:\.\/)?assets\/[^"']+["'][^>]*>/gi, (m) =>
  /stylesheet/i.test(m)
    ? bundlePlaced ? "" : ((bundlePlaced = true), `<link rel="stylesheet" href="./assets/${CSS_BUNDLE}">`)
    : m
);
console.log("bundle link placed:", bundlePlaced);

// ---------- Duplicate / stale markup cleanup ----------
// Elementor's sticky JS emits a hidden `elementor-sticky__spacer` clone of each
// sticky section to preserve layout space. The clones duplicate the whole
// header DOM (same data-ids, same links) - remove them and switch the real
// headers to position:sticky so no spacer is needed.
function sectionSpans(doc, className) {
  const starts = [];
  const re = new RegExp(`<section\\b[^>]*class="[^"]*${className}`, "g");
  let m;
  while ((m = re.exec(doc))) starts.push(m.index);
  const spans = [];
  for (const s of starts) {
    const tag = /<section\b[^>]*>|<\/section\s*>/g;
    tag.lastIndex = s;
    let depth = 0, t;
    while ((t = tag.exec(doc))) {
      depth += t[0].startsWith("</") ? -1 : 1;
      if (depth === 0) { spans.push([s, tag.lastIndex]); break; }
    }
  }
  return spans;
}
for (const [a, b] of sectionSpans(html, "elementor-sticky__spacer").reverse())
  html = html.slice(0, a) + html.slice(b);

// Sticky headers were position:fixed by JS - sticky keeps them in-flow
html = html.replace(
  /(<section\b[^>]*elementor-sticky--active[^>]*?)style="position: fixed;[^"]*"/g,
  '$1style="position: sticky; top: 0; z-index: 9999"'
);

// Audit #12: viewport-variant duplicates -> one responsive version.
// Desktop+tablet sticky header (898ed34) becomes the single header; the
// mobile-only clone (f910d33) is removed. Elementor stacks top-level columns
// at the mobile breakpoint, so the desktop header reflows on small screens.
html = html.replace(
  /(<section\b[^>]*elementor-element-898ed34[^>]*elementor-hidden-mobile)/,
  (m) => m.replace(" elementor-hidden-mobile", "")
);
for (const [a, b] of sectionSpans(html, "elementor-element-f910d33").reverse())
  html = html.slice(0, a) + html.slice(b);
// Premium-sites: desktop grid (39b17e3) serves all viewports; the mobile-only
// clone sections (61ee092, 5971ecb) are removed.
html = html.replace(
  /(<section\b[^>]*elementor-element-39b17e3[^>]*?)elementor-hidden-tablet elementor-hidden-mobile/,
  "$1"
);
for (const id of ["61ee092", "5971ecb"])
  for (const [a, b] of sectionSpans(html, `elementor-element-${id}`).reverse())
    html = html.slice(0, a) + html.slice(b);
// Capture-viewport width baked into stretched sections
html = html.split("width: 1911px").join("width: 100%");

// ---------- Ticker CSS (audit #8) ----------
// One animation only: b247-ticker on .ticker ul (22s). The old tickerAnimation
// on .ticker and its @keyframes are removed. + hover pause + reduced motion.
html = html.replace(/animation:\s*tickerAnimation\s+50s\s+linear\s+infinite;/, "");
html = html.replace(
  /@keyframes\s+tickerAnimation\s*\{(?:[^{}]*\{[^{}]*\})*\s*\}/,
  "@keyframes b247-ticker{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}"
);
html = html.replace(
  /\.ticker ul \{[^}]*\}/,
  `.ticker ul {
    list-style-type: none;
    padding: 0;
    margin: 0;
    display: inline-block;
    animation: b247-ticker 22s linear infinite;
}
.ticker-container:hover .ticker ul{animation-play-state:paused}
@media (prefers-reduced-motion: reduce){.ticker ul{animation:none}}`
);

// Ticker <ul>: same items repeated ~6x + empty <li> spacers -> 1 copy + a
// single aria-hidden clone for the seamless loop (audit §3.7)
html = html.replace(/<div class="ticker">\s*<ul>([\s\S]*?)<\/ul>/g, (m, inner) => {
  const items = [...inner.matchAll(/<li>([\s\S]*?)<\/li>/g)]
    .map((x) => x[1].trim()).filter(Boolean);
  const uniq = [...new Set(items)];
  return `<div class="ticker"><ul>${uniq.map((t) => `<li>${t}</li>`).join("")}${uniq.map((t) => `<li aria-hidden="true">${t}</li>`).join("")}</ul>`;
});

// overflow-x:hidden on html breaks position:sticky -> body only (audit #10)
html = html.replace(
  /body,html\{\s*max-width:100%!important;\s*overflow-x:hidden!important;\s*\}/,
  "body{max-width:100%!important;overflow-x:hidden!important;}"
);
// Ticker's "3% Bonus" item -> h2 on the visible copy only (audit #5)
html = html.replace(
  /<li>(Get 3% Bonus on every deposit\*)<\/li>/,
  '<li><h2 style="display:inline">$1</h2></li>'
);

// "licensed" claim is unverifiable (audit) - soften to "trusted"
html = html.split("licensed platform").join("trusted platform");

// Audit §3.6/§3.17: remove betting-system advice + soften absolute claims
const CLAIM_FIXES = [
  ["To win in Aviator, you must double your bet after each loss until you eventually win. This method works best when playing with even money bets. Fibonacci System: The Fibonacci betting system is great for Aviator because it is based on the famous Fibonacci sequence.",
   "Aviator is a game of chance, and no betting system can guarantee a win. Set a deposit limit before you play, never chase losses, and only play with money you can afford to lose. 18+ only."],
  ["Billy247 is totally real.", "Billy247 is a working betting ID provider."],
  ["we guarantee the highest standards of security and privacy", "we follow strict security and privacy practices"],
  ["We guarantee the highest standards of security and privacy", "We follow strict security and privacy practices"],
  ["You can withdraw money in 15 minutes.", "Withdrawals are usually processed within 15 minutes."],
  ["withdraw money straight in your bank account within 15 minutes", "withdraw money straight to your bank account"],
];
for (const [a, b] of CLAIM_FIXES) html = html.split(a).join(b);

// ---------- Internal navigation (audit: crawlable architecture) ----------
// Header menu requested by the audit: Cricket, Live Casino, Bonuses,
// How to Get ID, FAQs (+ Exchanges/Contact kept for the crawlable structure).
const NAV_LINKS = [
  ["cricket-betting-id", "Cricket"],
  ["live-casino-id", "Live Casino"],
  ["#bonuses", "Bonuses"],
  ["contact-us", "How to Get ID"],
  ["exchanges", "Exchanges"],
  ["faqs", "FAQs"],
  ["contact-us", "Contact"],
];
html = html.replace(
  /(<div class="entry-content[^>]*>)/,
  `$1<nav class="pgnav" aria-label="Main">${NAV_LINKS.map(([s, t]) => `<a href="${s.startsWith("#") ? "https://billy247.com/" + s : "https://billy247.com/" + s + "/"}">${t}</a>`).join("")}</nav>`
);
html = html.replace(
  /(<ul id="menu-1-85c6271"[^>]*>[\s\S]*?)<\/ul>/,
  (m, inner) => inner +
    [["about-us", "About Us"], ["terms-and-conditions", "Terms & Conditions"],
     ["responsible-gaming", "Responsible Gaming"], ["kyc-aml-policy", "KYC/AML Policy"],
     ["exchanges", "Exchanges"]]
      .map(([s, t]) => `<li class="menu-item menu-item-type-post_type menu-item-object-page parent hfe-creative-menu"><a href="https://billy247.com/${s}/" class="hfe-menu-item">${t}</a></li>`)
      .join("") + "</ul>"
);

// ---------- Link policy ----------
// Audit #3: first-party-free WhatsApp target - walink.me resolves to
// wa.me/447723147794, so link wa.me directly.
const WA_URL = "https://wa.me/447723147794?text=Hello%0AI%20want%20to%20play%20on%20www.Billy247.com";
html = html.split("https://walink.me/billy247").join(WA_URL);

// 1. Strip every target/rel attr first - we re-add precisely per link class.
html = html.replace(/(<a\b[^>]*?)\s+(?:target|rel)=["'][^"']*["']/gi, "$1");

// Social icons pointed at walink.me - use the real profiles where known
// (Facebook/Instagram URLs come from the site's own Yoast schema markup)
html = html.replace(/(<a\b[^>]*elementor-social-icon-facebook-f[^>]*?href=")[^"]*"/gi,
  '$1https://www.facebook.com/people/billy247wallet/100089475896293/"');
html = html.replace(/(<a\b[^>]*elementor-social-icon-instagram[^>]*?href=")[^"]*"/gi,
  '$1https://www.instagram.com/billy247.wallet/"');

// 2. Classify by ORIGINAL href:
//    wa.me (was walink.me)  -> live CTA (WhatsApp)   -> _blank + nofollow sponsored noopener
//    facebook/instagram     -> real social profiles  -> _blank + noopener
//    billy247.com           -> live, same tab (logo, footer pages, menu, in-text)
//    exchange domains       -> internal /exchanges/<name>/ pages (audit: no direct
//                              outbound affiliate links; image+text links agree)
//    billy247.com/#content  -> local #content skip link
//    anything else          -> href removed (inert anchor, keeps styling)
const EXCH_SLUG = {
  "taj777.com": "taj777", "www.taj777.com": "taj777",
  "billyexch9.com": "billyexch9", "www.billyexch9.com": "billyexch9",
  "billy777.com": "billy777", "www.billy777.com": "billy777",
  "d247.com": "d247", "www.d247.com": "d247",
  "diamondexch.com": "diamondexch", "www.diamondexch.com": "diamondexch",
  "lordsexch.com": "lordsexch", "www.lordsexch.com": "lordsexch",
  "tenexch.com": "tenexch", "www.tenexch.com": "tenexch",
  "skyexch.art": "skyexch", "www.skyexch.art": "skyexch",
  "skyexch.com": "skyexch", "www.skyexch.com": "skyexch",
  "world7.com": "world7", "www.world7.com": "world7",
};
function classifyLink(url) {
  if (/^https:\/\/wa\.me\//.test(url)) return url;
  if (/^https:\/\/walink\.me\//.test(url)) return WA_URL;
  if (/^https:\/\/(?:www\.)?(?:facebook\.com|instagram\.com)\//.test(url)) return url;
  if (url === "https://billy247.com/#content") return "#content";
  if (/^https:\/\/billy247\.com\//.test(url)) return url;
  const m = url.match(/^https?:\/\/([^/"]+)/i);
  if (m && EXCH_SLUG[m[1].toLowerCase()]) return `/exchanges/${EXCH_SLUG[m[1].toLowerCase()]}/`;
  if (url.startsWith("#")) return url;
  if (url.startsWith("/")) return url; // internal paths (/exchanges/, /faqs/, ...)
  return null;
}
html = html.replace(/<a\b([^>]*?)\bhref=["']([^"']*)["']/gi, (m, attrs, url) => {
  const out = classifyLink(url);
  return out == null ? `<a${attrs}` : `<a${attrs}href="${out}"`;
});

// 3. Re-attach target/rel per class.
html = html.replace(/(<a\b(?=[^>]*href="https:\/\/wa\.me\/)[^>]*?)>/g,
  '$1 target="_blank" rel="nofollow sponsored noopener">');
html = html.replace(/(<a\b(?=[^>]*href="https:\/\/(?:www\.)?(?:facebook\.com|instagram\.com)\/)[^>]*?)>/g,
  '$1 target="_blank" rel="noopener">');

// Log in / Sign up have no real auth URLs on a static site -> label them what
// they actually do (audit #2). Text sits inside .elementor-button-text spans.
html = html.replace(/>Log in</g, ">Get ID on WhatsApp<");
html = html.replace(/>Sign [Uu]p</g, ">Get ID on WhatsApp<");

// Exchange-tile images whose <a> lost its href in classification -> link the
// internal exchange page like the rest (audit #3: mobile Lords Exch tile)
const LOGO_SLUG = {
  "taj777-logo.webp": "taj777", "billyexch9-logo.webp": "billyexch9",
  "billy777-logo.webp": "billy777", "D247.webp": "d247",
  "DiamondExch.webp": "diamondexch", "lord-Exch.webp": "lordsexch",
  "TenExch.webp": "tenexch", "skyexch-logo.webp": "skyexch", "world7-logo.webp": "world7",
};
html = html.replace(
  /<a(?![^>]*\bhref=)([^>]*)>(\s*<img[^>]*src="[^"]*\/([A-Za-z0-9._-]+\.webp))/g,
  (m, attrs, img, base) =>
    LOGO_SLUG[base] ? `<a href="/exchanges/${LOGO_SLUG[base]}/">${img}` : `<a${attrs}>${img}`
);

// Premium-site tile captions still point at walink while their logo image links
// to /exchanges/<slug>/ (audit §3.3: image and text links must agree)
const TILE_SLUG = {
  "taj 777": "taj777", "taj777": "taj777", "billyexch9": "billyexch9",
  "billy777": "billy777", "d247": "d247", "diamondexch": "diamondexch",
  "lords exch": "lordsexch", "ten exch": "tenexch", "skyexch": "skyexch",
  "world 7": "world7", "world7": "world7",
};
html = html.replace(
  /<a\b[^>]*href="https:\/\/wa\.me\/[^"]*"[^>]*>([^<]{2,20})<\/a>/g,
  (m, label) => {
    const s = TILE_SLUG[label.trim().toLowerCase()];
    return s ? `<a href="/exchanges/${s}/">${label}</a>` : m;
  }
);

// Drop the entrance-animation hidden state so nothing stays invisible without JS
html = html.replace(/\belementor-invisible\b/g, "");

// FAQ accordions: EAEL toggles .active via JS. Convert each item to a
// radio-input + <label> so expand/collapse works with zero scripts.
const accGroups = [];
const accRe = /<div class="eael-adv-accordion"[^>]*id="eael-adv-accordion-([a-z0-9]+)"/gi;
let am;
while ((am = accRe.exec(html))) accGroups.push({ id: am[1], pos: am.index });

let faqN = 0;
html = html.replace(
  /(<div class="eael-accordion-list">)\s*(<div\b(?=[^>]*elementor-tab-title)(?=[^>]*eael-accordion-header)[^>]*>)/g,
  (match, listOpen, headerOpen, offset) => {
    const gid = (accGroups.filter((g) => g.pos < offset).pop() || {}).id || "x";
    faqN++;
    const fid = `faq-${gid}-${faqN}`;
    // Two stacked hit-areas inside the header: the "open" one shows when closed,
    // the "close" one (which checks a dummy radio in the same group) shows when open.
    return `${listOpen}<input type="radio" class="faq-radio faq-on" name="faq-${gid}" id="${fid}"><input type="radio" class="faq-radio faq-off" name="faq-${gid}" id="${fid}-off">${headerOpen}<label class="faq-hit" for="${fid}"></label><label class="faq-hit faq-hit-close" for="${fid}-off"></label>`;
  }
);
console.log("faq items converted:", faqN);

// ---------- Heading structure ----------
// Merge "3% Bonus ON YOUR" + "Every DEPOSIT" into one H2 (audit #5), anchored
// for the "Bonuses" nav link.
html = html.replace(
  /<h2 class="elementor-heading-title elementor-size-default">3% Bonus ON YOUR<\/h2>/,
  '<h2 id="bonuses" class="elementor-heading-title elementor-size-default">3% Bonus ON YOUR <span style="color:#EB2800">Every DEPOSIT</span></h2>'
);
html = html.replace(
  /<h2 class="elementor-heading-title elementor-size-default">Every DEPOSIT<\/h2>/,
  ""
);
// The 4 benefit image-boxes were H3 straight after H1 - give them an H2 parent
html = html.replace(
  "Every DEPOSIT</span></h2>",
  'Every DEPOSIT</span></h2><h2 class="elementor-heading-title elementor-size-default" style="text-align:center;margin-top:10px">Benefits of Billy247</h2>'
);
// Premium-site tile names, winner names, section taglines -> normal text, not H2
html = html.replace(
  /<h2 class="elementor-heading-title elementor-size-default">(<a [^>]*>[^<]*<\/a>)<\/h2>/g,
  '<p class="elementor-heading-title elementor-size-default">$1</p>'
);
html = html.replace(
  /<h2 class="elementor-heading-title elementor-size-default">(\d(?:st|nd|rd|th)\. [^<]*)<\/h2>/g,
  '<p class="elementor-heading-title elementor-size-default">$1</p>'
);
for (const t of [
  "We help with your concerns and we offer guidance.",
  "100% Money Guarantee",
  "Protected connection and encrypted data",
]) {
  html = html.replace(
    `<h2 class="elementor-heading-title elementor-size-default">${t}</h2>`,
    `<p class="elementor-heading-title elementor-size-default">${t}</p>`
  );
}
// ("Trusted by 20+ Celebrities" / "24/7 customer support" stay as source <h2>
// per audit #5 - the first is hidden pending proof, see below)

// ---------- Un-hide the "Why Choose Billy247" section ----------
// Remove device-hide classes ONLY from elements hidden on all three viewports.
html = html.replace(/class="([^"]*)"/g, (m, cls) =>
  /elementor-hidden-desktop/.test(cls) &&
  /elementor-hidden-tablet/.test(cls) &&
  /elementor-hidden-mobile/.test(cls)
    ? `class="${cls
        .replace(/\belementor-hidden-desktop\b/g, "")
        .replace(/\belementor-hidden-tablet\b/g, "")
        .replace(/\belementor-hidden-mobile\b/g, "")
        .replace(/\s{2,}/g, " ")}"`
    : m
);

// ---------- Audit #6: hide unverifiable blocks + remove Aviator FAQ ----------
// Add a hiding class to the elementor-element div containing `marker`.
function hideBlock(doc, marker, cls = "b247-pending") {
  const i = doc.indexOf(marker);
  if (i < 0) return doc;
  const div = doc.lastIndexOf('<div class="elementor-element', i);
  if (div < 0) return doc;
  const tagEnd = doc.indexOf(">", div);
  const clsEnd = doc.indexOf('"', div + 12); // end of the class value
  if (clsEnd < tagEnd) return doc.slice(0, clsEnd) + ` ${cls}` + doc.slice(clsEnd);
  return doc.slice(0, tagEnd) + ` class="${cls}"` + doc.slice(tagEnd);
}
// Marker may be a data-id string ("id:xxxx" -> append class inside that tag's
// class attr) or literal text inside a widget div
for (const m of [
  "id:5fe38f0", "id:3ff4105",           // Bohemia ambassador images (desktop+mobile)
  "id:3f4e12d",                          // Weekly Winners section
  "id:59c9f35",                          // "Trusted by 20+ Celebrities" section
  "id:10511ac",                          // "Bohemia Official Brand Ambassador" section
]) {
  const id = m.slice(3);
  html = html.replace(
    new RegExp(`class="([^"]*elementor-element-${id}[^"]*)"`),
    `class="$1 b247-pending"`
  );
}

// Remove the "How to win as an aviator?" FAQ item entirely (misleading
// gambling advice - also drops it from the FAQPage JSON-LD generated later)
(function removeFaqItem() {
  const marker = "how-to-win-as-an-aviator";
  const i = html.indexOf(marker);
  if (i < 0) return;
  const start = html.lastIndexOf('<div class="eael-accordion-list">', i);
  const re = /<div\b[^>]*>|<\/div\s*>/g;
  re.lastIndex = start;
  let depth = 0, t;
  while ((t = re.exec(html))) {
    depth += t[0].startsWith("</") ? -1 : 1;
    if (depth === 0) { html = html.slice(0, start) + html.slice(re.lastIndex); return; }
  }
})();

// ---------- Invalid HTML cleanup ----------
// <title>Custom Ticker</title> inside body (from ticker widgets)
html = html.split("<title>Custom Ticker</title>").join("");

// Audit #10: unused WP inline CSS (Gutenberg blocks, theme.json globals,
// emoji detection styles, elementor icon font - none used by this page)
for (const sid of [
  "wp-emoji-styles-inline-css", "wp-block-library-inline-css",
  "global-styles-inline-css", "elementor-icons-inline-css",
]) {
  html = html.replace(
    new RegExp(`<style id="${sid}"[^>]*>[\\s\\S]*?<\\/style>`, "i"), ""
  );
}
// Elementor dumps its per-widget CSS as anonymous <style> blocks inside the
// body (7 copies). Merge them into ONE block at the first position.
{
  const anon = /<style>([\s\S]*?)<\/style>/g;
  const seen = new Set();
  const merged = [];
  let firstPos = -1;
  html = html.replace(/<style>([\s\S]*?)<\/style>/g, (m, css, offset) => {
    if (firstPos < 0) firstPos = offset;
    if (!seen.has(css.trim())) { seen.add(css.trim()); merged.push(css.trim()); }
    return "";
  });
  if (merged.length && firstPos >= 0) {
    html = html.slice(0, firstPos) + `<style>${merged.join("\n")}</style>` + html.slice(firstPos);
  }
}
// Body microdata - JSON-LD in <head> is the single source (audit #7)
html = html.replace(/\sitemscope(?:="itemscope")?/gi, "");
html = html.replace(/\sitemtype="[^"]*"/gi, "");
html = html.replace(/\sitemprop="[^"]*"/gi, "");
// Skip link is already an <a> - role="link" is redundant (audit #12)
html = html.replace(/(<a\b[^>]*skip-link[^>]*?)\srole="link"/, "$1");
// #EB2800 text on near-black is below AA contrast - lift the red slightly for
// inline-styled TEXT color only (background-color: uses a different property)
html = html.replace(/(?<![-a-zA-Z])color:\s*#EB2800/gi, "color:#FF5A33");
// Typos + footer year
html = html.split("gurantee").join("guarantee");
html = html.split("© 2023").join("© 2026");
// 18+ notice + risk statement required for a gambling site (audit §3.17)
html = html.replace(
  "<p>Only for 18+ Billy247 © 2026. &nbsp;</p>",
  "<p>Only for 18+. Gambling involves financial risk. Play responsibly. Billy247 © 2026. &nbsp;</p>"
);
// Empty <p></p> inside FAQ accordion content
html = html.split("<p></p>").join("");
// Same markup for every FAQ title: <h3>, not mixed <p>/<span> (audit: FAQ
// questions must be headings, not plain text)
html = html.replace(/<p class="eael-accordion-tab-title">([\s\S]*?)<\/p>/g,
  '<span class="eael-accordion-tab-title">$1</span>');
html = html.replace(/<span class="eael-accordion-tab-title">([\s\S]*?)<\/span>/g,
  '<h3 class="eael-accordion-tab-title" style="margin:0">$1</h3>');

// ---------- Asset renames (generic filenames -> descriptive) ----------
for (const [oldN, newN] of Object.entries(htmlRenameMap)) {
  html = html.split(`./assets/${oldN}`).join(`./assets/${newN}`);
  html = html.split(`"assets/${oldN}`).join(`"assets/${newN}`);
}

// Raster refs (.png/.jpg/.jpeg/.gif) -> the converted .webp that now ships in assets/
// (renameMap covers files shipped under a different name)
html = html.replace(/(assets\/[^"')\s>]+)\.(png|jpe?g|gif)(?=["')\s>?])/gi, (m, base, ext) =>
  localFiles.has(`${path.basename(base)}.webp`) ? `${base}.webp`
  : localFiles.has(renameMap[`${path.basename(base)}.webp`]) ? `assets/${renameMap[`${path.basename(base)}.webp`]}`
  : m
);

// ---------- Image alt text ----------
const ALTS = {
  "billy247-logo.webp": "Billy247 logo",
  "taj777-logo.webp": "TAJ777 exchange logo",
  "billyexch9-logo.webp": "Billyexch9 exchange logo",
  "billy777-logo.webp": "Billy777 exchange logo",
  "D247.webp": "D247 exchange logo",
  "DiamondExch.webp": "DiamondExch exchange logo",
  "lord-Exch.webp": "Lords Exch exchange logo",
  "TenExch.webp": "Ten Exch exchange logo",
  "skyexch-logo.webp": "SkyExch exchange logo",
  "world7-logo.webp": "World7 exchange logo",
  "whatsapp-cta.webp": "Get an ID instantly on WhatsApp",
  "bohemia-ambassador.webp": "Bohemia - Billy247 brand ambassador",
  "floating-chips.webp": "Billy247 casino chips",
  "money-guarantee.webp": "100% Money Guarantee badge",
  "weekly-winner.webp": "Billy247 weekly winner",
  "bonus.webp": "3% deposit bonus icon",
  "24-hours.webp": "24/7 customer service icon",
  "collaboration.webp": "referral bonus icon",
  "live.webp": "live stream icon",
  "online-game.webp": "live games icon",
  "database.webp": "enhanced design icon",
  "shield-1.webp": "safe and secure icon",
  "badge.webp": "easy payment icon",
  "live-1.webp": "live streaming icon",
  "customer-service-1.webp": "customer support icon",
  "casino-background-67ppr1q6d49pwpaz.webp": "Billy247 online casino games",
  "banner-1.webp": "Billy247 cricket and casino promotional banner",
  "casino-neon-sign.webp": "CASINO neon sign - Billy247 live casino games",
  "slot-machine-777.webp": "Billy247 live casino slot machine showing triple sevens",
};
for (const [file, alt] of Object.entries(ALTS)) {
  const re = new RegExp(`(<img\\b[^>]*src="\\.?\\/?assets/${file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*?\\balt=")[^"]*"`, "g");
  html = html.replace(re, `$1${alt}"`);
}
// Decorative repeats (marquee strip, carousel cells): only the first image of
// each set carries alt text - the duplicates are alt="" (audit #9)
for (const file of ["casino-neon-sign.webp", "slot-machine-777.webp"]) {
  let seen = 0;
  html = html.replace(
    new RegExp(`(<img\\b[^>]*src="\\.?\\/?assets/${file}"[^>]*?\\balt=")[^"]*"`, "g"),
    (m, pre) => (seen++ === 0 ? `${pre}${ALTS[file]}"` : `${pre}"`)
  );
}

// srcset variants were never downloaded - drop them so the local src= is always used
html = html.replace(/\s(?:data-)?srcset=["'][^"']*["']/gi, "");

// Remote url()/src on billy247.com -> local assets/<basename> when the file was downloaded
html = html.replace(/(src=|url\(\s*)["']?https?:\/\/[^"')\s]*\/([^/"')\s]+)["']?/gi, (m, prefix, base) =>
  localFiles.has(webpVariant(base)) ? `${prefix}"assets/${webpVariant(base)}"` : m
);
// Remote refs rewritten above may still carry old raster extensions
html = html.replace(/(assets\/[^"')\s>]+)\.(png|jpe?g|gif)(?=["')\s>?])/gi, (m, base) =>
  localFiles.has(`${path.basename(base)}.webp`) ? `${base}.webp` : m
);

// Responsive srcset for the large images (audit #9). Root-relative /assets/
// paths only; 480/768/1200 + full-size variants ship in assets/.
const SRCSETS = {
  "casino-background-67ppr1q6d49pwpaz.webp":
    "casino-background-67ppr1q6d49pwpaz-480w.webp 480w, casino-background-67ppr1q6d49pwpaz-768w.webp 768w, casino-background-67ppr1q6d49pwpaz-1200w.webp 1200w, casino-background-67ppr1q6d49pwpaz.webp 1920w|100vw",
  "banner-1.webp":
    "banner-1-480w.webp 480w, banner-1-768w.webp 768w, banner-1-1200w.webp 1200w, banner-1.webp 1600w|100vw",
  "bohemia-ambassador.webp":
    "bohemia-ambassador-320w.webp 320w, bohemia-ambassador.webp 447w|(max-width: 447px) 100vw, 447px",
};
for (const [img, spec] of Object.entries(SRCSETS)) {
  const [srcs, sizes] = spec.split("|");
  const srcset = srcs.split(", ").map((s) => `/assets/${s}`).join(", ");
  html = html.replace(
    new RegExp(`(<img\\b[^>]*src="\\.?\\/?assets\\/${img.replace(/\./g, "\\.")}"[^>]*?)(\\s*(?:data-)?srcset="[^"]*")?\\s*sizes="[^"]*"`, "g"),
    `$1 srcset="${srcset}" sizes="${sizes}"`
  );
}

// Videos: no autoplay preload on page load - poster + lazy via preload="none"
// (audit §3.9). playsinline + explicit dims keep layout stable (§3.11).
const VIDEO_DIMS = {
  "celebrity-video-1.mp4": [640, 1138],
  "celebrity-video-2.mp4": [480, 854],
  "celebrity-video-3.mp4": [480, 854],
};
html = html.replace(/<video\b[^>]*>/g, (m) => {
  const src = (m.match(/src="assets\/([^"]+\.mp4)"/) || [])[1];
  let v = m.replace(/\s*autoplay(?:="")?/i, "");
  if (!/playsinline/i.test(v)) v = v.replace("<video", "<video playsinline");
  if (src) {
    const poster = src.replace(/\.mp4$/, "-poster.webp");
    if (localFiles.has(poster)) {
      v = v.replace("<video", `<video preload="none" poster="assets/${poster}"`);
    }
    const d = VIDEO_DIMS[src];
    if (d && !/\bwidth=/.test(v)) {
      v = v.replace("<video", `<video width="${d[0]}" height="${d[1]}"`);
    }
  }
  return v;
});

// "Why Choose" bullets: 5 copies of a ~800px inline SVG -> one tiny checkmark
// <symbol> + <use> (audit #11)
const wcuRe = /<svg[^>]*id="_x36_"[^>]*>[\s\S]*?<\/svg>/g;
if (wcuRe.test(html)) {
  const sym = '<svg style="display:none" aria-hidden="true"><symbol id="wcu-check" viewBox="0 0 448 512"><path d="M438.6 105.4c12.5 12.5 12.5 32.8 0 45.3l-256 256c-12.5 12.5-32.8 12.5-45.3 0l-128-128c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L160 338.7 393.4 105.4c12.5-12.5 32.8-12.5 45.3 0z"/></symbol></svg>';
  html = html.replace(/(<body\b[^>]*>)/i, `$1${sym}`);
  html = html.replace(wcuRe,
    '<svg class="b247-ic" viewBox="0 0 448 512" aria-hidden="true" fill="currentColor"><use href="#wcu-check"/></svg>');
}

// Font Awesome is loaded for a handful of glyphs - swap each <i class="fa-*">
// for an inline SVG and drop all.min.css + webfonts (audit #11)
const FA_SVG = {
  "fa-plus": [448, "M256 80c0-17.7-14.3-32-32-32s-32 14.3-32 32V224H48c-17.7 0-32 14.3-32 32s14.3 32 32 32H192V432c0 17.7 14.3 32 32 32s32-14.3 32-32V288H400c17.7 0 32-14.3 32-32s-14.3-32-32-32H256V80z"],
  "fa-minus": [448, "M432 256c0 17.7-14.3 32-32 32L48 288c-17.7 0-32-14.3-32-32s14.3-32 32-32l352 0c17.7 0 32 14.3 32 32z"],
  "fa-angle-right": [320, "M278.6 233.4c12.5 12.5 12.5 32.8 0 45.3l-160 160c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L210.7 256 73.4 118.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l160 160z"],
  "fa-whatsapp": [448, "M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"],
  "fa-telegram-plane": [448, "M446.7 98.6l-67.6 318.8c-5.1 22.5-18.4 28.1-37.3 17.5l-103-75.9-49.7 47.8c-5.5 5.5-10.1 10.1-20.7 10.1l7.4-104.9 190.9-172.5c8.3-7.4-1.8-11.5-12.9-4.1L117.8 284 16.2 252.2c-22.1-6.9-22.5-22.1 4.6-32.7L418.2 66.4c18.4-6.9 34.5 4.1 28.5 32.2z"],
  "fa-instagram": [448, "M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z"],
  "fa-facebook-f": [320, "M279.14 288l14.22-92.66h-88.91v-60.13c0-25.35 12.42-50.06 52.24-50.06h40.42V6.26S260.43 0 225.36 0c-73.22 0-121.08 44.38-121.08 124.72v70.62H22.89V288h81.39v224h100.17V288z"],
  "fa-facebook": [320, "M279.14 288l14.22-92.66h-88.91v-60.13c0-25.35 12.42-50.06 52.24-50.06h40.42V6.26S260.43 0 225.36 0c-73.22 0-121.08 44.38-121.08 124.72v70.62H22.89V288h81.39v224h100.17V288z"],
  "fa-arrow-alt-circle-up": [512, "M256 504c137 0 248-111 248-248S393 8 256 8 8 119 8 256s111 248 248 248zm0-448c110.5 0 200 89.5 200 200s-89.5 200-200 200S56 366.5 56 256 145.5 56 256 56zm20 328h-40c-6.6 0-12-5.4-12-12V256h-67c-10.7 0-16-12.9-8.5-20.5l99-99c4.7-4.7 12.3-4.7 17 0l99 99c7.5 7.6 2.2 20.5-8.5 20.5h-67v116c0 6.6-5.4 12-12 12z"],
  "fa-phone": [512, "M493.4 24.6l-104-24c-11.3-2.6-22.9 3.3-27.5 13.9l-48 112c-4.2 9.8-1.4 21.3 6.9 28l60.6 49.6c-36 76.7-98.9 140.5-177.2 177.2l-49.6-60.6c-6.8-8.3-18.2-11.1-28-6.9l-112 48C3.9 366.5-2 378.1.6 389.4l24 104C27.1 504.2 36.7 512 48 512c256.1 0 464-207.5 464-464 0-11.2-7.7-20.9-18.6-23.4z"],
  "fa-envelope": [512, "M502.3 190.8c3.9-3.1 9.7-.2 9.7 4.7V400c0 26.5-21.5 48-48 48H48c-26.5 0-48-21.5-48-48V195.6c0-5 5.7-7.8 9.7-4.7 22.4 17.4 52.1 39.5 154.1 113.6 21.1 15.4 56.7 47.8 92.2 47.6 35.7.3 72-32.8 92.3-47.6 102-74.1 131.6-96.3 154-113.7zM256 320c23.2.4 56.6-29.2 73.4-41.4 132.7-96.3 142.8-104.7 173.4-128.7 5.8-4.5 9.2-11.5 9.2-18.9v-19c0-26.5-21.5-48-48-48H48C21.5 64 0 85.5 0 112v19c0 7.4 3.4 14.3 9.2 18.9 30.6 23.9 40.7 32.4 173.4 128.7 16.8 12.2 50.2 41.8 73.4 41.4z"],
  "fa-globe": [496, "M336.5 160C322 70.7 287.8 8 248 8s-74 62.7-88.5 152h177zM152 256c0 22.2 1.2 43.5 3.3 64h185.3c2.1-20.5 3.3-41.8 3.3-64s-1.2-43.5-3.3-64H155.3c-2.1 20.5-3.3 41.8-3.3 64zm324.7-96c-28.6-67.9-86.5-120.4-158-141.6 24.4 33.8 41.2 84.7 50 141.6h108zM177.2 18.4C105.8 39.6 47.8 92.1 19.3 160h108c8.7-56.9 25.5-107.8 50-141.6zM19.3 344c28.6 67.9 86.5 120.4 158 141.6-24.4-33.8-41.2-84.7-50-141.6h-108zm217.2 141.6c71.5-21.2 129.4-73.7 158-141.6h-108c-8.8 56.9-25.6 107.8-50 141.6z"],
};
function faToSvg(doc) {
  return doc.replace(/<i\b[^>]*class="([^"]*)"[^>]*>\s*<\/i>/g, (m, cls) => {
    const icon = cls.split(/\s+/).find((c) => FA_SVG[c]);
    if (!icon) return m;
    const d = FA_SVG[icon];
    const aria = /aria-hidden="true"/.test(m) ? ' aria-hidden="true"' : "";
    return `<svg class="b247-ic"${aria} viewBox="0 0 ${d[0]} 512" fill="currentColor"><path d="${d[1]}"/></svg>`;
  });
}
html = faToSvg(html);

// ---------- Audit r4 ----------
// Obsolete XFN profile link
html = html.replace(/<link rel="profile"[^>]*>\s*/i, "");

// #6: pixel-traced payment SVGs (4-33KB each) -> pre-generated WebP icons.
// Order matches document order: PhonePe, UPI, BHIM, Airtel, Paytm, card.
{
  const PAY = [
    ["phonepe-logo.webp", "PhonePe"], ["upi-logo.webp", "UPI"],
    ["bhim-logo.webp", "BHIM UPI"], ["airtel-logo.webp", "Airtel"],
    ["paytm-logo.webp", "Paytm"], ["card-payment-icon.webp", "Card payment"],
  ];
  let pi = 0;
  html = html.replace(
    /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[^>]*viewBox="0 0 50 50"[\s\S]*?<\/svg>/g,
    () => {
      const [f, alt] = PAY[pi++] || ["card-payment-icon.webp", "Payment method"];
      return `<img loading="lazy" decoding="async" width="60" height="60" src="/assets/${f}" alt="${alt}">`;
    }
  );
}

// #4: deco images repeated 4x each - keep the first <img>, render the rest as
// a CSS background on a span (one file, fewer image elements)
for (const file of ["casino-neon-sign.webp", "slot-machine-777.webp"]) {
  let seen = 0;
  html = html.replace(
    new RegExp(`<img([^>]*?)src="\\.?\\/?assets/${file}"([^>]*)>`, "g"),
    (m, a, b) => {
      if (seen++ === 0) return m;
      const w = (a + b).match(/width="(\d+)"/)?.[1] || "480";
      const ht = (a + b).match(/height="(\d+)"/)?.[1] || "194";
      const alt = ((a + b).match(/alt="([^"]*)"/)?.[1]) || "";
      return `<span class="b247-deco" role="img" aria-label="${alt}" style="display:block;width:100%;aspect-ratio:${w}/${ht};background:url('/assets/${file}') center/contain no-repeat"></span>`;
    }
  );
}

// #4: Bohemia ambassador images lacked loading="lazy" (block hidden anyway)
html = html.replace(
  /(<img)([^>]*src="[^"]*bohemia-ambassador[^"]*")([^>]*)>/g,
  (m, a, mid, b) => /loading=/.test(m) ? m : `${a} loading="lazy"${mid}${b}>`
);

// #6: wcu-check sprite + <use> copies -> plain inline check marks
{
  const sym = html.match(/<symbol id="wcu-check"[^>]*>([\s\S]*?)<\/symbol>/);
  if (sym) {
    const vb = (sym[0].match(/viewBox="([^"]*)"/) || [])[1] || "0 0 448 512";
    html = html.replace(/<svg style="display:none" aria-hidden="true"><symbol id="wcu-check"[\s\S]*?<\/symbol><\/svg>/, "");
    html = html.replace(
      /<svg[^>]*>\s*<use[^>]*#wcu-check[^>]*\/?>(\s*<\/use>)?\s*<\/svg>/g,
      `<svg class="b247-ic" aria-hidden="true" viewBox="${vb}" fill="currentColor">${sym[1]}</svg>`
    );
  }
}

// #7: every inline b247 icon is decorative -> aria-hidden
html = html.replace(/<svg class="b247-ic"(?! aria-hidden)/g, '<svg class="b247-ic" aria-hidden="true"');

// #7: icon-only social/CTA anchors get aria-labels (inner may be icon spans +
// a screen-reader-only label like "Telegram-plane")
html = html.replace(
  /<a\b([^>]*?)>([\s\S]{0,1500}?)<\/a>/g,
  (m, attrs, inner) => {
    if (/aria-label/.test(attrs) || !inner.includes("<svg")) return m;
    const href = (attrs.match(/href="([^"]*)"/) || [])[1] || "";
    const label = href.includes("wa.me") || href.includes("whatsapp") ? "WhatsApp"
      : href.includes("facebook") ? "Facebook"
      : href.includes("instagram") ? "Instagram"
      : href.includes("t.me") ? "Telegram"
      : inner
        .replace(/<svg[\s\S]*?<\/svg>/g, "")
        .replace(/<[^>]*>/g, "").trim().slice(0, 30);
    if (label.length < 2) return m;
    return `<a${attrs} aria-label="${label}">${inner}</a>`;
  }
);

// #7: radio-hack FAQ accordion -> native <details>/<summary> (keyboard + SR OK)
function eaelToDetails(doc) {
  doc = doc.replace(/<input type="radio" class="faq-radio[^"]*"[^>]*>/g, "");
  return doc.replace(
    /<div id="([\w-]+)" class="elementor-tab-title eael-accordion-header"[^>]*>([\s\S]*?)<\/div>(\s*<div id="elementor-tab-content-\d+"[^>]*>[\s\S]*?<\/div>)/g,
    (m, id, inner, content) => {
      inner = inner.replace(/<label class="faq-hit[^"]*"[^>]*><\/label>/g, "");
      content = content.replace(/ aria-labelledby="[^"]*"/, "");
      return `<details class="b247-faq-item"><summary id="${id}" class="elementor-tab-title eael-accordion-header">${inner}</summary>${content}</details>`;
    }
  );
}
html = eaelToDetails(html);

// ---------- 3. SEO ----------
html = html.replace(
  /<title>[^<]*<\/title>/,
  "<title>Billy247 | Cricket Betting ID &amp; Online Casino ID in India</title>"
);
// First visible heading becomes the single H1; the ambassador line stays as
// styled normal text (H2 is reserved for main sections; "BOhemia" typo fixed)
html = html.replace(
  '<h2 class="elementor-heading-title elementor-size-default">BOhemia Official brand ambassador</h2>',
  '<h1 class="elementor-heading-title elementor-size-default">Billy247 \u2013 Online Cricket &amp; Casino ID Provider in India</h1>\n\t\t\t\t\t<p class="elementor-heading-title elementor-size-default" style="font-size:20px;line-height:1.3">Bohemia Official Brand Ambassador</p>'
);

// ---------- 4. Static + responsive overrides ----------
const overrides = `
<!-- billy247.com -->
<meta name="google-site-verification" content="NFFplJbbKcF2DqMxka6uDH5w2YhpMlr4wNpMk8QMyo0" />
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
<meta name="description" content="Get your Billy247 cricket & casino ID on WhatsApp. Live casino, cricket markets, UPI deposits and fast withdrawals. 24/7 support. 18+ only.">
<link rel="icon" type="image/png" sizes="16x16" href="assets/favicon-16.png">
<link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png">
<link rel="icon" type="image/png" sizes="48x48" href="assets/favicon-48.png">
<link rel="icon" type="image/png" sizes="192x192" href="assets/favicon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="assets/apple-touch-icon.png">
<link rel="preload" as="image" href="/assets/casino-background-67ppr1q6d49pwpaz.webp" imagesrcset="/assets/casino-background-67ppr1q6d49pwpaz-480w.webp 480w, /assets/casino-background-67ppr1q6d49pwpaz-768w.webp 768w, /assets/casino-background-67ppr1q6d49pwpaz-1200w.webp 1200w, /assets/casino-background-67ppr1q6d49pwpaz.webp 1920w" imagesizes="100vw" fetchpriority="high">
<link rel="preload" as="font" type="font/woff2" href="/assets/fonts/92zUtBhPNqw73oHt4D4h.woff2" crossorigin>
<meta property="og:type" content="website">
<meta property="og:title" content="Billy247 | Cricket Betting ID & Online Casino ID in India">
<meta property="og:description" content="Get your Billy247 cricket & casino ID on WhatsApp. Live casino, cricket markets, UPI deposits and fast withdrawals. 24/7 support. 18+ only.">
<meta property="og:url" content="https://billy247.com/">
<meta property="og:image" content="https://billy247.com/assets/og-billy247-1200x630.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Billy247 cricket and casino ID provider">
<meta property="og:site_name" content="Billy247">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Billy247 | Cricket Betting ID & Online Casino ID in India">
<meta name="twitter:description" content="Get your Billy247 cricket & casino ID on WhatsApp. Live casino, cricket markets, UPI deposits and fast withdrawals. 24/7 support. 18+ only.">
<meta name="twitter:image" content="https://billy247.com/assets/og-billy247-1200x630.jpg">
<link rel="alternate" hreflang="en-IN" href="https://billy247.com/">
<link rel="alternate" hreflang="x-default" href="https://billy247.com/">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"https://billy247.com/#org","name":"Billy247","url":"https://billy247.com/","logo":"https://billy247.com/assets/billy247-logo.webp","sameAs":["https://www.facebook.com/people/billy247wallet/100089475896293/","https://www.instagram.com/billy247.wallet/"],"contactPoint":{"@type":"ContactPoint","contactType":"customer support","telephone":"+91-77700-00056","email":"info@billy247.com","availableLanguage":["en"]}},{"@type":"WebSite","@id":"https://billy247.com/#website","url":"https://billy247.com/","name":"Billy247","publisher":{"@id":"https://billy247.com/#org"},"inLanguage":"en-IN"},{"@type":"WebPage","@id":"https://billy247.com/#webpage","url":"https://billy247.com/","name":"Billy247 | Cricket Betting ID & Online Casino ID in India","isPartOf":{"@id":"https://billy247.com/#website"},"about":{"@id":"https://billy247.com/#org"},"inLanguage":"en-IN"}]}</script>
<style id="static-overrides">
/* Ensure everything is visible with zero JS */
.elementor-invisible,[data-elementor-invisible]{visibility:visible!important;opacity:1!important;transform:none!important;animation:none!important}
.animated{animation:none!important}
/* Motion-effects transforms are scroll-driven JS; without JS they strand elements off-canvas - pin them at rest position */
.elementor-motion-effects-element{transform:none!important;transition:none!important}
/* FAQ accordion - pure CSS toggle via hidden radios + stacked labels (replaces EAEL .active JS) */
.faq-radio{position:absolute;opacity:0;pointer-events:none;width:1px;height:1px}
.eael-adv-accordion .eael-accordion-list .eael-accordion-header{position:relative;cursor:pointer;-webkit-user-select:none;user-select:none}
.faq-hit{position:absolute;inset:0;z-index:5;cursor:pointer}
.faq-hit-close{display:none}
.faq-on:checked~.eael-accordion-header .faq-hit{display:none}
.faq-on:checked~.eael-accordion-header .faq-hit-close{display:block}
.faq-on:checked~.eael-accordion-header{background-color:transparent!important;background-image:linear-gradient(135deg,#9E2309 0%,#EB2800 100%)!important;color:#fff!important}
.faq-on:checked~.eael-accordion-header .eael-accordion-tab-title,
.faq-on:checked~.eael-accordion-header .fa-accordion-icon,
.faq-on:checked~.eael-accordion-header .fa-toggle{color:#fff!important;fill:#fff!important}
.faq-on:checked~.eael-accordion-header .eael-advanced-accordion-icon-closed{display:none!important}
.faq-on:checked~.eael-accordion-header .eael-advanced-accordion-icon-opened{display:block!important}
.faq-on:checked~.eael-accordion-header .fa-toggle{-webkit-transform:rotate(90deg);transform:rotate(90deg)}
.faq-on:checked~.eael-accordion-content{display:block!important}
/* Responsiveness safety net */
img,video,iframe{max-width:100%;height:auto}
body{overflow-x:hidden}
/* Floating WhatsApp CTA is position:fixed with a wide transparent container -
   let clicks pass through the empty area, keep the image/link clickable */
.elementor-element-060b8b8{pointer-events:none}
.elementor-element-060b8b8 a,.elementor-element-060b8b8 img{pointer-events:auto}
/* Blocks hidden pending client proof (audit #6) */
.b247-pending{display:none!important}
/* Inline SVG icons replacing Font Awesome */
.b247-ic{display:inline-block;width:1em;height:1em;vertical-align:-0.125em;fill:currentColor}
.eael-accordion-header .b247-ic{transition:transform .3s}
@media (max-width:767px){
  .elementor-section{min-height:0!important}
  .elementor-column{min-width:0}
  h1,h2,h3{word-break:break-word}
}
/* Internal nav bar injected on every page */
.pgnav{display:flex;flex-wrap:wrap;gap:6px 20px;justify-content:center;background:#111;padding:10px 14px}
.pgnav a{color:#fff;text-decoration:none;font-size:15px;font-weight:600}
.pgnav a:hover{color:#EB2800}
.eael-accordion-tab-title{margin:0}
/* FAQ as native <details>/<summary> */
.b247-faq-item{margin-bottom:10px}
.b247-faq-item>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;padding:15px;background:#f1f1f1;position:relative}
.b247-faq-item>summary::-webkit-details-marker{display:none}
.b247-faq-item>summary .eael-accordion-tab-title{flex:1}
.b247-faq-item>.eael-accordion-content{padding:15px;background:#fff;border:1px solid #eee}
.b247-faq-item[open]>summary{background-image:linear-gradient(135deg,#9E2309 0%,#EB2800 100%)!important;color:#fff!important}
.b247-faq-item[open]>summary .eael-accordion-tab-title,.b247-faq-item[open]>summary .b247-ic{color:#fff!important;fill:#fff!important}
.b247-faq-item[open]>summary .eael-advanced-accordion-icon-closed{display:none!important}
.b247-faq-item[open]>summary .eael-advanced-accordion-icon-opened{display:block!important}
.b247-faq-item[open]>summary>.b247-ic:last-child{transform:rotate(90deg)}
.b247-faq-item[open]>.eael-accordion-content{display:block!important}
</style>
</head>`;
html = html.replace(/<\/head>/i, overrides);

// FAQPage structured data from the converted accordion items (audit §3.13)
function faqJsonLd(doc) {
  const pairs = [];
  const re = /eael-accordion-tab-title"[^>]*>([\s\S]*?)<\/h3>[\s\S]*?eael-accordion-content[^>]*>([\s\S]*?)<\/div>/g;
  let m;
  while ((m = re.exec(doc))) {
    const q = m[1].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    const a = m[2].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    if (q && a) pairs.push({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } });
  }
  return pairs.length
    ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: pairs })}</script>`
    : "";
}
function breadcrumbJsonLd(slug, title) {
  const items = [{ "@type": "ListItem", position: 1, name: "Home", item: "https://billy247.com/" }];
  if (slug.includes("/")) {
    const top = slug.split("/")[0];
    items.push({ "@type": "ListItem", position: 2, name: top === "exchanges" ? "Exchanges" : top, item: `https://billy247.com/${top}/` });
    items.push({ "@type": "ListItem", position: 3, name: title, item: `https://billy247.com/${slug}/` });
  } else {
    items.push({ "@type": "ListItem", position: 2, name: title, item: `https://billy247.com/${slug}/` });
  }
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items })}</script>`;
}
html = html.replace("</head>", faqJsonLd(html) + "</head>");

// Audit r4 #6: title/meta/canonical/OG must precede inline CSS in <head>.
// Move every <style> in <head> to just before </head>.
{
  const hi = html.indexOf("</head>");
  const head = html.slice(0, hi);
  const styles = [...head.matchAll(/<style\b[\s\S]*?<\/style>/g)].map((m) => m[0]);
  const rest = head.replace(/<style\b[\s\S]*?<\/style>/g, "");
  html = rest + styles.join("\n") + html.slice(hi);
}

// Asset URLs must resolve from the site root - pages served at subpaths
// (/faqs/, /contact-us/) would otherwise look for /faqs/assets/*
html = html.replace(/(["'(= ])\.?\/?assets\//g, "$1/assets/");

fs.writeFileSync(OUT, html, "utf8");

// ---------- 5. Inner pages (/contact-us/, /faqs/, /privacy-policy/) ----------
// The static build only has the homepage; these URLs fell through to it via the
// SPA fallback. Rebuild them from the Wayback originals in pages/<slug>.html:
// reuse the finished homepage shell (head, header, footer, nav) and swap in
// each page's <div data-elementor-type="wp-page"> subtree.
// Some per-page post CSS/icons were never archived - page CSS that did survive
// ships in assets/ (post-119.css); missing contact icons become Font Awesome
// glyphs; the dead Elementor POST form becomes the WhatsApp CTA.
const PAGE_CONTENT = require(path.join(ROOT, "pages", "content.js"));
const PAGE_CSS = PAGE_CONTENT.PAGE_CSS;
const PAGES_DIR = path.join(ROOT, "pages");
const PAGES = [
  { slug: "contact-us", file: "contact-us.html", css: ["post-119.css"], crumb: "Contact Us",
    title: "Contact Us \u2013 Billy247",
    desc: "Have a question or need assistance? Contact Billy247 on WhatsApp, phone or email. 24/7 support." },
  { slug: "faqs", file: "faqs.html", css: [], crumb: "FAQs",
    title: "FAQs \u2013 Billy247",
    desc: "Answers to common questions about Billy247 IDs, deposits, withdrawals and support." },
  { slug: "privacy-policy", file: "privacy-policy.html", css: [], crumb: "Privacy Policy",
    title: "Privacy Policy \u2013 Billy247",
    desc: "How Billy247 collects, uses and protects your information." },
];

// Balanced-<div> extraction: returns the full subtree of the first
// <div data-elementor-type="wp-page"> in the document.
function extractElementorPage(doc) {
  const start = doc.search(/<div data-elementor-type="wp-page"/);
  if (start < 0) return "";
  const re = /<div\b[^>]*>|<\/div\s*>/g;
  re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(doc))) {
    depth += m[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return doc.slice(start, re.lastIndex);
  }
  return "";
}

const homePageDiv = extractElementorPage(html);
const homeDivStart = html.indexOf(homePageDiv);

// Archived upload filename -> shipped asset name (WP "-1" dupes of known files)
const PAGE_IMG = {
  "Untitled-design4-1.gif": "billy247-logo.webp",
  "Untitled-design4.gif": "billy247-logo.webp",
  "300kb-1.gif": "whatsapp-cta.webp",
  "300kb.gif": "whatsapp-cta.webp",
  "Screenshot-2023-08-16-180705.png": "money-guarantee.webp",
};
// Never archived anywhere -> Font Awesome equivalents (all.min.css is bundled)
const ICON_IMG = {
  "telephone-2-1.png": "fa-phone",
  "telegram-1.png": "fa-envelope",
  "globe-1.png": "fa-globe",
};

for (const p of PAGES) {
  let c = extractElementorPage(fs.readFileSync(path.join(PAGES_DIR, p.file), "utf8"));
  if (!c) { console.log(`skip ${p.slug}: no wp-page div`); continue; }

  c = c.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "");
  c = c.replace(/<script\b[^>]*\/>/gi, "");
  c = c.replace(/\s(?:data-)?srcset=["'][^"']*["']/gi, "");
  c = c.replace(/\belementor-invisible\b/g, "");

  // Missing contact icons -> FA glyphs (before the generic remote-src pass)
  c = c.replace(/<img\b[^>]*src="https?:\/\/[^"']*\/([^/"']+)"[^>]*>/gi, (m, base) =>
    ICON_IMG[base] ? `<i class="fas ${ICON_IMG[base]}" aria-hidden="true" style="font-size:96px;color:#EB2800"></i>` : m
  );

  // Remote upload src/url() -> /assets/<file> (webp variant wins; PAGE_IMG maps dupes)
  c = c.replace(/(src=|url\(\s*)["']?https?:\/\/[^"')\s]*\/([^/"')\s]+)["']?/gi, (m, prefix, base) => {
    const local = PAGE_IMG[base] || (localFiles.has(webpVariant(base)) ? webpVariant(base) : null);
    return local ? `${prefix}"/assets/${local}"` : m;
  });

  // Elementor form posts via WP admin-ajax - dead on static hosting. The page
  // already lists phone/email; swap the form for the WhatsApp CTA.
  c = c.replace(/<form\b[\s\S]*?<\/form\s*>/gi,
    `<p style="text-align:center"><a class="elementor-button elementor-size-sm" href="${WA_URL}">Chat on WhatsApp</a></p>`);

  // FAQ accordions -> native <details>/<summary> (same as homepage)
  c = eaelToDetails(c);
  const pageFaqN = (c.match(/<details class="b247-faq-item">/g) || []).length;

  c = c.split("gurantee").join("guarantee").split("© 2023").join("© 2026").split("<p></p>").join("");
  for (const [a, b] of CLAIM_FIXES) c = c.split(a).join(b);

  // FAQ titles -> h3 (same as homepage)
  c = c.replace(/<p class="eael-accordion-tab-title">([\s\S]*?)<\/p>/g,
    '<span class="eael-accordion-tab-title">$1</span>');
  c = c.replace(/<span class="eael-accordion-tab-title">([\s\S]*?)<\/span>/g,
    '<h3 class="eael-accordion-tab-title" style="margin:0">$1</h3>');

  // Font Awesome <i> icons -> inline SVG (same as homepage)
  c = faToSvg(c);

  // Same link policy as the homepage
  c = c.replace(/(<a\b[^>]*?)\s+(?:target|rel)=["'][^"']*["']/gi, "$1");
  c = c.replace(/<a\b([^>]*?)\bhref=["']([^"']*)["']/gi, (m, attrs, url) => {
    const out = classifyLink(url);
    return out == null ? `<a${attrs}` : `<a${attrs}href="${out}"`;
  });
  c = c.replace(/(<a\b(?=[^>]*href="https:\/\/wa\.me\/)[^>]*?)>/g,
    '$1 target="_blank" rel="nofollow sponsored noopener">');
  c = c.replace(/(<a\b(?=[^>]*href="https:\/\/(?:www\.)?(?:facebook\.com|instagram\.com)\/)[^>]*?)>/g,
    '$1 target="_blank" rel="noopener">');

  writeInnerPage(c, p, pageFaqN ? `${pageFaqN} faq items` : "");
}

// Composes an inner page: homepage shell + swapped content div + per-page head
function writeInnerPage(c, p, extraNote = "") {
  const idMatch = c.match(/data-elementor-id="(\d+)"/);
  let page = html.slice(0, homeDivStart) + c + html.slice(homeDivStart + homePageDiv.length);
  if (idMatch) {
    page = page.replace(/page-id-\d+/, `page-id-${idMatch[1]}`)
               .replace(/elementor-page-\d+/, `elementor-page-${idMatch[1]}`);
  }
  page = page.replace(/<title>[^<]*<\/title>/, `<title>${p.title}</title>`);
  page = page.replace(/(<link rel="canonical" href=")https:\/\/billy247\.com\//,
    `$1https://billy247.com/${p.slug}/`);
  page = page.replace(/(<meta property="og:url" content=")https:\/\/billy247\.com\//,
    `$1https://billy247.com/${p.slug}/`);
  page = page.split("Get your Billy247 ID on WhatsApp. Cricket, live casino, instant deposits and fast withdrawals. 24/7 support. 18+ only.").join(p.desc);
  for (const css of (p.css || [])) {
    page = page.replace(`<link rel="stylesheet" href="/assets/${CSS_BUNDLE}">`,
      `<link rel="stylesheet" href="/assets/${CSS_BUNDLE}">\n<link rel="stylesheet" href="/assets/${css}">`);
  }
  // Visible breadcrumb inside the swapped content
  if (!/<nav class="crumbs"/.test(c)) {
    page = page.replace(/(<div data-elementor-type="wp-page"[^>]*>)/,
      `$1<nav class="crumbs" aria-label="Breadcrumb"><a href="https://billy247.com/">Home</a> / <span>${p.crumb || p.title}</span></nav>`);
  }
  // Inner pages inherit the homepage's FAQPage schema via `html` - strip it;
  // each page gets only its own FAQ schema (or none)
  page = page.replace(
    /<script type="application\/ld\+json">\{"@context":"https:\/\/schema\.org","@type":"FAQPage"[\s\S]*?<\/script>/,
    ""
  );
  page = page.replace("</head>",
    `<style>${PAGE_CSS}</style>${breadcrumbJsonLd(p.slug, p.crumb || p.title)}${faqJsonLd(c)}</head>`);

  const dir = path.join(ROOT, p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), page, "utf8");
  console.log(`${p.slug}/index.html written (${(page.length / 1024).toFixed(0)}KB${extraNote ? `, ${extraNote}` : ""})`);
}

// ---------- 5b. Generated pages (audit: topic + trust + exchanges) ----------
for (const p of PAGE_CONTENT.GENERATED_PAGES) writeInnerPage(p.body, p);

// ---------- 5c. sitemap.xml ----------
const SITEMAP_URLS = [["", "1.0"]]
  .concat(PAGES.map((p) => [p.slug, p.slug === "privacy-policy" ? "0.5" : "0.7"]))
  .concat(PAGE_CONTENT.GENERATED_PAGES.map((p) => [
    p.slug, p.slug === "exchanges" ? "0.7" : p.slug.includes("/") ? "0.6" : "0.7",
  ]));
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(ROOT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  SITEMAP_URLS.map(([slug, pri]) =>
    `  <url>\n    <loc>https://billy247.com/${slug ? slug + "/" : ""}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${pri}</priority>\n  </url>`
  ).join("\n") + "\n</urlset>\n");
console.log(`sitemap.xml: ${SITEMAP_URLS.length} urls`);

// ---------- 6. Report ----------
const leftoverScripts = (html.match(/<script/gi) || []).length;
const remoteRefs = (html.match(/(?:src|href)=["']https?:\/\/[^"']*["']/gi) || []);
console.log("index.html written:", (html.length / 1024).toFixed(1) + "KB");
console.log("remaining <script> tags:", leftoverScripts);
console.log("remaining remote src/href:", remoteRefs.length);
remoteRefs.slice(0, 20).forEach((r) => console.log("  -", r.slice(0, 110)));
