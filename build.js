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
};

// Unused/bloat files skipped when populating assets/
const skipFiles = new Set([
  "css", // saved Google Fonts response - replaced by self-hosted fonts.css
  "animations.min.css", // animate.css - motion reduced, .animated neutralised
  "brands.min.css", "fontawesome.min.css", "regular.min.css", "solid.min.css",
  "v4-shims.min.css",   // all.min.css already covers solid+regular+brands; no FA4 names used
  "elementor-icons.min.css", // no eicon-* classes used
  "swiper.min.css",     // no swiper markup
]);

// Stylesheets actually used - concatenated (in document order) into assets/site.min.css
const cssKeep = new Set([
  "fonts.css", "all.min.css", "eael-237.css", "elementor-pro-frontend-lite.min.css",
  "frontend-lite.min.css", "frontend.css", "general.min.css", "global.css",
  "header-footer-elementor.css", "main.min.css", "post-164.css", "post-237.css",
  "post-6.css", "post-7.css", "widget-icon-list.min.css",
]);

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f);
    if (fs.statSync(s).isDirectory()) {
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
fs.writeFileSync(faCss, fs.readFileSync(faCss, "utf8").split("../webfonts/").join("./webfonts/"));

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
fs.writeFileSync(
  path.join(ASSET_DST, "site.min.css"),
  bundleFiles.map((f) => minifyCss(fs.readFileSync(path.join(ASSET_DST, f), "utf8"))).join("\n")
);
for (const f of bundleFiles) fs.rmSync(path.join(ASSET_DST, f), { force: true });
console.log(`site.min.css: ${bundleFiles.length} stylesheets combined -> ${(fs.statSync(path.join(ASSET_DST, "site.min.css")).size / 1024).toFixed(0)}K`);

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

// lang -> en-IN; modern charset meta
html = html.split('lang="en-US"').join('lang="en-IN"');
html = html.replace(/<meta\b[^>]*http-equiv=["']Content-Type["'][^>]*>/gi, '<meta charset="UTF-8">');

// Point local refs at ./assets/ and fix the renamed parenthesised file
html = html.split("Billy247_files/").join("assets/");
html = html.split("frontend-lite(1).min.css").join("elementor-pro-frontend-lite.min.css");
html = html.split("frontend-lite%281%29.min.css").join("elementor-pro-frontend-lite.min.css");

// All stylesheets are now a single bundle - swap the first <link> for it, drop the rest
let bundlePlaced = false;
html = html.replace(/<link\b[^>]*href=["'](?:\.\/)?assets\/[^"']+["'][^>]*>/gi, (m) =>
  /stylesheet/i.test(m)
    ? bundlePlaced ? "" : ((bundlePlaced = true), '<link rel="stylesheet" href="./assets/site.min.css">')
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
// Capture-viewport width baked into stretched sections
html = html.split("width: 1911px").join("width: 100%");

// Ticker <ul>: same items repeated ~6x + empty <li> spacers -> 1 copy + a
// single aria-hidden clone for the seamless loop (audit §3.7)
html = html.replace(/<div class="ticker">\s*<ul>([\s\S]*?)<\/ul>/g, (m, inner) => {
  const items = [...inner.matchAll(/<li>([\s\S]*?)<\/li>/g)]
    .map((x) => x[1].trim()).filter(Boolean);
  const uniq = [...new Set(items)];
  return `<div class="ticker"><ul>${uniq.map((t) => `<li>${t}</li>`).join("")}${uniq.map((t) => `<li aria-hidden="true">${t}</li>`).join("")}</ul>`;
});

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
// A small nav bar at the top of the content area on every page, plus the
// legal/topic pages appended to the footer menu.
const NAV_LINKS = [
  ["cricket-betting-id", "Cricket Betting ID"],
  ["live-casino-id", "Live Casino ID"],
  ["aviator-game", "Aviator Game"],
  ["billy247-app", "Mobile App"],
  ["exchanges", "Exchanges"],
  ["faqs", "FAQs"],
  ["contact-us", "Contact"],
];
html = html.replace(
  /(<div class="entry-content[^>]*>)/,
  `$1<nav class="pgnav" aria-label="Main">${NAV_LINKS.map(([s, t]) => `<a href="https://billy247.com/${s}/">${t}</a>`).join("")}</nav>`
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
// 1. Strip every target/rel attr first - we re-add precisely per link class.
html = html.replace(/(<a\b[^>]*?)\s+(?:target|rel)=["'][^"']*["']/gi, "$1");

// Social icons pointed at walink.me - use the real profiles where known
// (Facebook/Instagram URLs come from the site's own Yoast schema markup)
html = html.replace(/(<a\b[^>]*elementor-social-icon-facebook-f[^>]*?href=")[^"]*"/gi,
  '$1https://www.facebook.com/people/billy247wallet/100089475896293/"');
html = html.replace(/(<a\b[^>]*elementor-social-icon-instagram[^>]*?href=")[^"]*"/gi,
  '$1https://www.instagram.com/billy247.wallet/"');

// 2. Classify by ORIGINAL href:
//    walink.me              -> live CTA (WhatsApp)   -> _blank + nofollow sponsored noopener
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
  if (/^https:\/\/walink\.me\//.test(url)) return url;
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
html = html.replace(/(<a\b(?=[^>]*href="https:\/\/walink\.me\/)[^>]*?)>/g,
  '$1 target="_blank" rel="nofollow sponsored noopener">');
html = html.replace(/(<a\b(?=[^>]*href="https:\/\/(?:www\.)?(?:facebook\.com|instagram\.com)\/)[^>]*?)>/g,
  '$1 target="_blank" rel="noopener">');

// Premium-site tile captions still point at walink while their logo image links
// to /exchanges/<slug>/ (audit §3.3: image and text links must agree)
const TILE_SLUG = {
  "taj 777": "taj777", "taj777": "taj777", "billyexch9": "billyexch9",
  "billy777": "billy777", "d247": "d247", "diamondexch": "diamondexch",
  "lords exch": "lordsexch", "ten exch": "tenexch", "skyexch": "skyexch",
  "world 7": "world7", "world7": "world7",
};
html = html.replace(
  /<a\b[^>]*href="https:\/\/walink\.me\/billy247"[^>]*>([^<]{2,20})<\/a>/g,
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
// Merge "3% Bonus ON YOUR" + "Every DEPOSIT" into one normal-text line (not a heading)
html = html.replace(
  /<h2 class="elementor-heading-title elementor-size-default">3% Bonus ON YOUR<\/h2>/,
  '<p class="elementor-heading-title elementor-size-default">3% Bonus ON YOUR <span style="color:#EB2800">Every DEPOSIT</span></p>'
);
html = html.replace(
  /<h2 class="elementor-heading-title elementor-size-default">Every DEPOSIT<\/h2>/,
  ""
);
// The 4 benefit image-boxes were H3 straight after H1 - give them an H2 parent
html = html.replace(
  "Every DEPOSIT</span></p>",
  'Every DEPOSIT</span></p><h2 class="elementor-heading-title elementor-size-default" style="text-align:center;margin-top:10px">Benefits of Billy247</h2>'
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
  "Trusted by 20+ Celebrities",
  "24/7 customer support",
  "We help with your concerns and we offer guidance.",
  "100% Money Guarantee",
  "Protected connection and encrypted data",
]) {
  html = html.replace(
    `<h2 class="elementor-heading-title elementor-size-default">${t}</h2>`,
    `<p class="elementor-heading-title elementor-size-default">${t}</p>`
  );
}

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

// ---------- Invalid HTML cleanup ----------
// <title>Custom Ticker</title> inside body (from ticker widgets)
html = html.split("<title>Custom Ticker</title>").join("");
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
  "Tajj.webp": "TAJ777 exchange logo",
  "billyexch9-logo.webp": "Billyexch9 exchange logo",
  "billy777-logo.webp": "Billy777 exchange logo",
  "D247.webp": "D247 exchange logo",
  "DiamondExch.webp": "DiamondExch exchange logo",
  "lord-Exch.webp": "Lords Exch exchange logo",
  "TenExch.webp": "Ten Exch exchange logo",
  "skyexch-logo.webp": "SkyExch exchange logo",
  "World.webp": "World7 exchange logo",
  "whatsapp-cta.webp": "Get an ID instantly on WhatsApp",
  "bohemia-ambassador.webp": "Bohemia - Billy247 brand ambassador",
  "Object-06-1021x1024.webp": "Billy247 casino games",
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
  const re = new RegExp(`(<img\\b[^>]*src="\\./assets/${file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*?\\balt=")[^"]*"`, "g");
  html = html.replace(re, `$1${alt}"`);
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

// Hero: real responsive srcset (768w/1366w variants generated at build time)
html = html.replace(
  /(<img\b[^>]*src="\.?\/?assets\/casino-background-67ppr1q6d49pwpaz\.webp"[^>]*?)\s*sizes="[^"]*"/,
  '$1 srcset="./assets/casino-background-67ppr1q6d49pwpaz-768w.webp 768w, ./assets/casino-background-67ppr1q6d49pwpaz-1366w.webp 1366w, ./assets/casino-background-67ppr1q6d49pwpaz.webp 1920w" sizes="100vw"'
);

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

// "Why Choose" bullets: 5 copies of the same ~800px inline SVG -> one <symbol> + <use>
const wcuRe = /<svg[^>]*id="_x36_"[^>]*>([\s\S]*?)<\/svg>/g;
const wcuFirst = wcuRe.exec(html);
if (wcuFirst) {
  const sym = `<svg style="display:none" aria-hidden="true"><symbol id="wcu-check" viewBox="0 0 512 512">${wcuFirst[1]}</symbol></svg>`;
  html = html.replace(/(<body\b[^>]*>)/i, `$1${sym}`);
  html = html.replace(wcuRe,
    '<svg viewBox="0 0 512 512" width="800px" height="800px" fill="#000000"><use href="#wcu-check"/></svg>');
}

// ---------- 3. SEO ----------
html = html.replace(
  "<title>Billy247</title>",
  "<title>Billy247 \u2013 Online Cricket &amp; Casino ID Provider in India</title>"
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
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="description" content="Get your Billy247 ID on WhatsApp. Cricket, live casino, instant deposits and fast withdrawals. 24/7 support. 18+ only.">
<link rel="icon" type="image/png" sizes="16x16" href="assets/favicon-16.png">
<link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png">
<link rel="icon" type="image/png" sizes="48x48" href="assets/favicon-48.png">
<link rel="icon" type="image/png" sizes="192x192" href="assets/favicon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="assets/apple-touch-icon.png">
<link rel="preload" as="image" href="/assets/casino-background-67ppr1q6d49pwpaz.webp" fetchpriority="high">
<link rel="preload" as="font" type="font/woff2" href="/assets/fonts/92zUtBhPNqw73oHt4D4h.woff2" crossorigin>
<meta property="og:type" content="website">
<meta property="og:title" content="Billy247 – Online Cricket & Casino ID Provider in India">
<meta property="og:description" content="Get your Billy247 ID on WhatsApp. Cricket, live casino, instant deposits and fast withdrawals. 24/7 support. 18+ only.">
<meta property="og:url" content="https://billy247.com/">
<meta property="og:image" content="https://billy247.com/assets/og-billy247-1200x630.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Billy247 cricket and casino ID provider">
<meta property="og:site_name" content="Billy247">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Billy247 – Online Cricket & Casino ID Provider in India">
<meta name="twitter:description" content="Get your Billy247 ID on WhatsApp. Cricket, live casino, instant deposits and fast withdrawals. 24/7 support. 18+ only.">
<meta name="twitter:image" content="https://billy247.com/assets/og-billy247-1200x630.jpg">
<link rel="alternate" hreflang="en-IN" href="https://billy247.com/">
<link rel="alternate" hreflang="x-default" href="https://billy247.com/">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"https://billy247.com/#org","name":"Billy247","url":"https://billy247.com/","logo":"https://billy247.com/assets/billy247-logo.webp","sameAs":["https://www.facebook.com/people/billy247wallet/100089475896293/","https://www.instagram.com/billy247.wallet/"],"contactPoint":{"@type":"ContactPoint","contactType":"customer support","url":"https://walink.me/billy247","availableLanguage":["en","hi"]}},{"@type":"WebSite","@id":"https://billy247.com/#website","url":"https://billy247.com/","name":"Billy247","publisher":{"@id":"https://billy247.com/#org"},"inLanguage":"en-IN"}]}</script>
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
html,body{overflow-x:hidden}
/* Floating WhatsApp CTA is position:fixed with a wide transparent container -
   let clicks pass through the empty area, keep the image/link clickable */
.elementor-element-060b8b8{pointer-events:none}
.elementor-element-060b8b8 a,.elementor-element-060b8b8 img{pointer-events:auto}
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
    '<p style="text-align:center"><a class="elementor-button elementor-size-sm" href="https://walink.me/billy247">Chat on WhatsApp</a></p>');

  // FAQ accordions -> radio+label (same transform as the homepage)
  const pageAcc = [];
  const pageAccRe = /<div class="eael-adv-accordion"[^>]*id="eael-adv-accordion-([a-z0-9]+)"/gi;
  let pam;
  while ((pam = pageAccRe.exec(c))) pageAcc.push({ id: pam[1], pos: pam.index });
  let pageFaqN = 0;
  c = c.replace(
    /(<div class="eael-accordion-list">)\s*(<div\b(?=[^>]*elementor-tab-title)(?=[^>]*eael-accordion-header)[^>]*>)/g,
    (match, listOpen, headerOpen, offset) => {
      const gid = (pageAcc.filter((g) => g.pos < offset).pop() || {}).id || "x";
      pageFaqN++;
      const fid = `pfq-${gid}-${pageFaqN}`;
      return `${listOpen}<input type="radio" class="faq-radio faq-on" name="faq-${gid}" id="${fid}"><input type="radio" class="faq-radio faq-off" name="faq-${gid}" id="${fid}-off">${headerOpen}<label class="faq-hit" for="${fid}"></label><label class="faq-hit faq-hit-close" for="${fid}-off"></label>`;
    }
  );

  c = c.split("gurantee").join("guarantee").split("© 2023").join("© 2026").split("<p></p>").join("");
  for (const [a, b] of CLAIM_FIXES) c = c.split(a).join(b);

  // FAQ titles -> h3 (same as homepage)
  c = c.replace(/<p class="eael-accordion-tab-title">([\s\S]*?)<\/p>/g,
    '<span class="eael-accordion-tab-title">$1</span>');
  c = c.replace(/<span class="eael-accordion-tab-title">([\s\S]*?)<\/span>/g,
    '<h3 class="eael-accordion-tab-title" style="margin:0">$1</h3>');

  // Same link policy as the homepage
  c = c.replace(/(<a\b[^>]*?)\s+(?:target|rel)=["'][^"']*["']/gi, "$1");
  c = c.replace(/<a\b([^>]*?)\bhref=["']([^"']*)["']/gi, (m, attrs, url) => {
    const out = classifyLink(url);
    return out == null ? `<a${attrs}` : `<a${attrs}href="${out}"`;
  });
  c = c.replace(/(<a\b(?=[^>]*href="https:\/\/walink\.me\/)[^>]*?)>/g,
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
    page = page.replace('<link rel="stylesheet" href="/assets/site.min.css">',
      `<link rel="stylesheet" href="/assets/site.min.css">\n<link rel="stylesheet" href="/assets/${css}">`);
  }
  // Visible breadcrumb inside the swapped content
  if (!/<nav class="crumbs"/.test(c)) {
    page = page.replace(/(<div data-elementor-type="wp-page"[^>]*>)/,
      `$1<nav class="crumbs" aria-label="Breadcrumb"><a href="https://billy247.com/">Home</a> / <span>${p.crumb || p.title}</span></nav>`);
  }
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
