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
};

// filenames as they appear in the saved .htm -> shipped filename
const htmlRenameMap = {
  "Untitled-design4.gif": "billy247-logo.webp",
  "image-1.png": "billyexch9-logo.webp",
  "logo-2-1.png": "billy777-logo.webp",
  "download.png": "skyexch-logo.webp",
  "300kb.gif": "whatsapp-cta.webp",
  "Screenshot-2023-08-16-180705.png": "money-guarantee.webp",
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
  return localFiles.has(w) ? w : base;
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

// ---------- Link policy ----------
// 1. Strip every target/rel attr first - we re-add precisely per link class.
html = html.replace(/(<a\b[^>]*?)\s+(?:target|rel)=["'][^"']*["']/gi, "$1");

// 2. Classify by ORIGINAL href:
//    walink.me            -> live CTA (WhatsApp)  -> _blank + nofollow sponsored noopener
//    billy247.com         -> live, same tab (logo, footer pages, menu, in-text)
//    exchange domains     -> live tile URLs       -> _blank + noopener
//    billy247.com/#content -> local #content skip link
//    anything else        -> href removed (inert anchor, keeps styling)
const EXCH = "(?:www\\.)?(?:taj777|billyexch9|billy777|d247|diamondexch|lordsexch|tenexch|skyexch|world7)\\.";
html = html.replace(/<a\b([^>]*?)\bhref=["']([^"']*)["']/gi, (m, attrs, url) => {
  if (/^https:\/\/walink\.me\//.test(url)) return `<a${attrs}href="${url}"`;
  if (url === "https://billy247.com/#content") return `<a${attrs}href="#content"`;
  if (/^https:\/\/billy247\.com\//.test(url)) return `<a${attrs}href="${url}"`;
  if (new RegExp("^https?://" + EXCH).test(url)) return `<a${attrs}href="${url}"`;
  if (url.startsWith("#")) return `<a${attrs}href="${url}"`;
  return `<a${attrs}`;
});

// 3. Re-attach target/rel per class.
html = html.replace(/(<a\b(?=[^>]*href="https:\/\/walink\.me\/)[^>]*?)>/g,
  '$1 target="_blank" rel="nofollow sponsored noopener">');
html = html.replace(new RegExp("(<a\\b(?=[^>]*href=\"https?://" + EXCH + ")[^>]*?)>", "g"),
  '$1 target="_blank" rel="noopener">');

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
// Empty <p></p> inside FAQ accordion content
html = html.split("<p></p>").join("");
// Same markup for every FAQ title: <span>, not mixed <p>/<span>
html = html.replace(/<p class="eael-accordion-tab-title">([\s\S]*?)<\/p>/g,
  '<span class="eael-accordion-tab-title">$1</span>');

// ---------- Asset renames (generic filenames -> descriptive) ----------
for (const [oldN, newN] of Object.entries(htmlRenameMap)) {
  html = html.split(`./assets/${oldN}`).join(`./assets/${newN}`);
  html = html.split(`"assets/${oldN}`).join(`"assets/${newN}`);
}

// Raster refs (.png/.jpg/.jpeg/.gif) -> the converted .webp that now ships in assets/
html = html.replace(/(assets\/[^"')\s>]+)\.(png|jpe?g|gif)(?=["')\s>?])/gi, (m, base, ext) =>
  localFiles.has(`${path.basename(base)}.webp`) ? `${base}.webp` : m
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
  "776fd9cbfc017d83b409fc2781bebb15-removebg-preview.webp": "Bohemia - Billy247 brand ambassador",
  "Object-06-1021x1024.webp": "Billy247 casino games",
  "money-guarantee.webp": "100% Money Guarantee badge",
  "1676192983_bronk-club-p-pozdravlenie-s-viigrishem-pinterest-12_prev_ui-removebg-preview-1.webp": "Billy247 weekly winner",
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
html = html.replace(/<video\b[^>]*>/g, (m) => {
  const src = (m.match(/src="assets\/([^"]+\.mp4)"/) || [])[1];
  let v = m.replace(/\s*autoplay(?:="")?/i, "");
  if (src) {
    const poster = src.replace(/\.mp4$/, "-poster.webp");
    if (localFiles.has(poster)) {
      v = v.replace("<video", `<video preload="none" poster="assets/${poster}"`);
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
<meta name="google-site-verification" content="nYK3pl-lI61C0PloGsKs59HowB8OR6PFG01hEnw3E6I" />
<meta name="description" content="Get your Billy247 ID on WhatsApp. Cricket, live casino, instant deposits and fast withdrawals. 24/7 support. 18+ only.">
<link rel="icon" type="image/png" sizes="16x16" href="assets/favicon-16.png">
<link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png">
<link rel="icon" type="image/png" sizes="48x48" href="assets/favicon-48.png">
<link rel="icon" type="image/png" sizes="192x192" href="assets/favicon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="assets/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:title" content="Billy247 – Online Cricket & Casino ID Provider in India">
<meta property="og:description" content="Get your Billy247 ID on WhatsApp. Cricket, live casino, instant deposits and fast withdrawals. 24/7 support. 18+ only.">
<meta property="og:url" content="https://billy247.com/">
<meta property="og:image" content="https://billy247.com/assets/banner-1.webp">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Billy247 – Online Cricket & Casino ID Provider in India">
<meta name="twitter:description" content="Get your Billy247 ID on WhatsApp. Cricket, live casino, instant deposits and fast withdrawals. 24/7 support. 18+ only.">
<meta name="twitter:image" content="https://billy247.com/assets/banner-1.webp">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Billy247","url":"https://billy247.com/","logo":"https://billy247.com/assets/billy247-logo.webp","contactPoint":{"@type":"ContactPoint","contactType":"customer support","url":"https://walink.me/billy247","availableLanguage":["en","hi"]}}</script>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Billy247","alternateName":"Billy247 - Online Cricket & Casino ID Provider","url":"https://billy247.com/"}</script>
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
</style>
</head>`;
html = html.replace(/<\/head>/i, overrides);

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
const PAGES_DIR = path.join(ROOT, "pages");
const PAGES = [
  { slug: "contact-us", file: "contact-us.html", css: ["post-119.css"],
    title: "Contact Us \u2013 Billy247",
    desc: "Have a question or need assistance? Contact Billy247 on WhatsApp, phone or email. 24/7 support." },
  { slug: "faqs", file: "faqs.html", css: [],
    title: "FAQs \u2013 Billy247",
    desc: "Answers to common questions about Billy247 IDs, deposits, withdrawals and support." },
  { slug: "privacy-policy", file: "privacy-policy.html", css: [],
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

  // Same link policy as the homepage
  c = c.replace(/(<a\b[^>]*?)\s+(?:target|rel)=["'][^"']*["']/gi, "$1");
  c = c.replace(/<a\b([^>]*?)\bhref=["']([^"']*)["']/gi, (m, attrs, url) => {
    if (/^https:\/\/walink\.me\//.test(url)) return `<a${attrs}href="${url}"`;
    if (/^https:\/\/billy247\.com\//.test(url)) return `<a${attrs}href="${url}"`;
    if (new RegExp("^https?://" + EXCH).test(url)) return `<a${attrs}href="${url}"`;
    if (url.startsWith("#")) return `<a${attrs}href="${url}"`;
    return `<a${attrs}`;
  });
  c = c.replace(/(<a\b(?=[^>]*href="https:\/\/walink\.me\/)[^>]*?)>/g,
    '$1 target="_blank" rel="nofollow sponsored noopener">');
  c = c.replace(new RegExp("(<a\\b(?=[^>]*href=\"https?://" + EXCH + ")[^>]*?)>", "g"),
    '$1 target="_blank" rel="noopener">');

  // Swap into the homepage shell + per-page head values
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
  for (const css of p.css) {
    page = page.replace('<link rel="stylesheet" href="/assets/site.min.css">',
      `<link rel="stylesheet" href="/assets/site.min.css">\n<link rel="stylesheet" href="/assets/${css}">`);
  }

  const dir = path.join(ROOT, p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), page, "utf8");
  console.log(`${p.slug}/index.html written (${(page.length / 1024).toFixed(0)}KB${pageFaqN ? `, ${pageFaqN} faq items` : ""})`);
}

// ---------- 6. Report ----------
const leftoverScripts = (html.match(/<script/gi) || []).length;
const remoteRefs = (html.match(/(?:src|href)=["']https?:\/\/[^"']*["']/gi) || []);
console.log("index.html written:", (html.length / 1024).toFixed(1) + "KB");
console.log("remaining <script> tags:", leftoverScripts);
console.log("remaining remote src/href:", remoteRefs.length);
remoteRefs.slice(0, 20).forEach((r) => console.log("  -", r.slice(0, 110)));
