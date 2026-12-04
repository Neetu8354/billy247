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
    localFiles.has(base) ? `url(${q}./${webpVariant(base)}${q})` : m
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

// Site domain: the deploy target is billy247.shop - rewrite every billy247.com URL
html = html.replace(/https?:\/\/(?:www\.)?billy247\.com/g, "https://www.billy247.shop");

// Inner pages are served at the no-slash URL (the host 301s /x/ -> /x) -
// point the footer menu at the final URL directly.
html = html.replace(
  /https:\/\/www\.billy247\.shop\/(contact-us|faqs|privacy-policy)\//g,
  "https://www.billy247.shop/$1"
);

// ---------- Link policy ----------
// 1. Strip every target/rel attr first - we re-add precisely per link class.
html = html.replace(/(<a\b[^>]*?)\s+(?:target|rel)=["'][^"']*["']/gi, "$1");

// 2. Classify by ORIGINAL href:
//    walink.me              -> live CTA (WhatsApp)  -> _blank + nofollow sponsored noopener
//    www.billy247.shop      -> live, same tab (logo, footer pages, menu, in-text)
//    exchange domains       -> live tile URLs       -> _blank + noopener
//    www.billy247.shop/#content -> local #content skip link
//    anything else          -> href removed (inert anchor, keeps styling)
const EXCH = "(?:www\\.)?(?:taj777|billyexch9|billy777|d247|diamondexch|lordsexch|tenexch|skyexch|world7)\\.";
html = html.replace(/<a\b([^>]*?)\bhref=["']([^"']*)["']/gi, (m, attrs, url) => {
  if (/^https:\/\/walink\.me\//.test(url)) return `<a${attrs}href="${url}"`;
  if (url === "https://www.billy247.shop/#content") return `<a${attrs}href="#content"`;
  if (/^https:\/\/www\.billy247\.shop\//.test(url)) return `<a${attrs}href="${url}"`;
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

// ---------- Fixed-pixel layout leftovers ----------
// Elementor's sticky/stretch JS measured the 1911px capture viewport and baked
// it into inline styles - with no JS this overflows laptops/tablets.
html = html.replace(/ style="width: 1911px; left: 0px;"/g, "");
html = html.split("width: 1911px").join("width: 100%");

// Leftover scroll-driven motion-FX state frozen at save time
// (e.g. --translateY:-256px on a background layer) - remove it.
html = html.replace(/ style="([^"]*)"/g, (m, decls) => {
  if (!/--translate|--e-transform/.test(decls)) return m;
  const kept = decls
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s && !/^--translate/.test(s) && !/^--e-transform/.test(s) && !/^transform\s*:/.test(s));
  return kept.length ? ` style="${kept.join("; ")}"` : "";
});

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
  localFiles.has(base) ? `${prefix}"assets/${base}"` : m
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
<meta property="og:url" content="https://www.billy247.shop/">
<meta property="og:image" content="https://www.billy247.shop/assets/banner-1.webp">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Billy247 – Online Cricket & Casino ID Provider in India">
<meta name="twitter:description" content="Get your Billy247 ID on WhatsApp. Cricket, live casino, instant deposits and fast withdrawals. 24/7 support. 18+ only.">
<meta name="twitter:image" content="https://www.billy247.shop/assets/banner-1.webp">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Billy247","url":"https://www.billy247.shop/","logo":"https://www.billy247.shop/assets/billy247-logo.webp","contactPoint":{"@type":"ContactPoint","contactType":"customer support","url":"https://walink.me/billy247","availableLanguage":["en","hi"]}}</script>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Billy247","alternateName":"Billy247 - Online Cricket & Casino ID Provider","url":"https://www.billy247.shop/"}</script>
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

fs.writeFileSync(OUT, html, "utf8");

// ---------- 5. Inner pages: Contact Us / FAQs / Privacy Policy ----------
// These URLs used to fall back to the homepage - same title, H1 and canonical
// on every path. Emit real lightweight pages that reuse the transformed head,
// header and footer so styling matches the homepage.
const headBlock = html.match(/<head>[\s\S]*?<\/head>/)[0];
const headerBlock = html
  .slice(html.indexOf("<body"), html.indexOf('<div id="content" class="site-content">'))
  .replace(/<svg style="display:none"[^>]*>[\s\S]*?<\/svg>/, ""); // wcu-check symbol - homepage only
const footerBlock = html.slice(html.indexOf("<footer itemtype"));

// Return the markup of the first <tag> starting at `marker`, balanced for nesting.
function extractTag(src, marker, tag) {
  const start = src.indexOf(marker);
  if (start === -1) return "";
  const re = new RegExp(`<${tag}\\b|<\\/${tag}>`, "gi");
  re.lastIndex = start;
  let depth = 0;
  let m;
  while ((m = re.exec(src))) {
    depth += m[0][1] === "/" ? -1 : 1;
    if (depth === 0) return src.slice(start, re.lastIndex);
  }
  return "";
}

function pageHead(title, desc, slug) {
  let h = headBlock;
  h = h.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
  h = h
    .split(
      'content="Get your Billy247 ID on WhatsApp. Cricket, live casino, instant deposits and fast withdrawals. 24/7 support. 18+ only."'
    )
    .join(`content="${desc}"`);
  h = h
    .split('content="Billy247 – Online Cricket & Casino ID Provider in India"')
    .join(`content="${title}"`);
  h = h.replace(
    '<link rel="canonical" href="https://www.billy247.shop/">',
    `<link rel="canonical" href="https://www.billy247.shop/${slug}">`
  );
  h = h.replace(
    '<meta property="og:url" content="https://www.billy247.shop/">',
    `<meta property="og:url" content="https://www.billy247.shop/${slug}">`
  );
  return h.replace("</head>", `${PAGE_CSS}</head>`);
}

// Pushes page content clear of the fixed header; keeps text readable.
const PAGE_CSS = `<style id="static-page-css">
.static-page{padding:140px 0 60px}
.static-page h1.elementor-heading-title{margin:0 0 24px}
.static-page h2,.static-page h3{margin:28px 0 10px}
.static-page p{margin:0 0 14px;line-height:1.7}
.static-page ul{margin:0 0 14px 22px}
.static-page a{text-decoration:underline}
.static-page .elementor-button{display:inline-block;background:linear-gradient(135deg,#9E2309 0%,#EB2800 100%);color:#fff;padding:14px 30px;border-radius:6px;font-weight:600;text-decoration:none;margin:6px 0 10px}
.static-page .elementor-button:hover{color:#fff;opacity:.92}
@media (max-width:767px){.static-page{padding:110px 0 40px}}
</style>`;

const SHELL_OPEN =
  '<div id="content" class="site-content"><div class="ast-container"><div id="primary" class="content-area primary">' +
  '<main id="main" class="site-main"><article class="page type-page status-publish ast-article-single">' +
  '<div class="entry-content clear"><div class="elementor">';
const SHELL_CLOSE = "</div></div></article></main></div></div></div>";
const pageSection = (inner) =>
  `<section class="elementor-section elementor-top-section elementor-section-boxed elementor-section-height-default static-page">` +
  `<div class="elementor-container elementor-column-gap-default"><div class="elementor-column elementor-col-100">` +
  `<div class="elementor-widget-wrap elementor-element-populated">${inner}</div></div></div></section>`;

function writePage(slug, title, desc, innerHtml) {
  const doc = [
    "<!DOCTYPE html>",
    '<html lang="en-IN">',
    pageHead(title, desc, slug),
    headerBlock,
    SHELL_OPEN + innerHtml + SHELL_CLOSE,
    footerBlock,
  ]
    .join("\n")
    // Asset refs must resolve from the web root on both /x and /x/ URL forms
    .replace(/(["'(])\.?\/?assets\//g, "$1/assets/");
  fs.mkdirSync(path.join(ROOT, slug), { recursive: true });
  fs.writeFileSync(path.join(ROOT, slug, "index.html"), doc, "utf8");
  console.log(`${slug}/index.html written`);
}

// FAQs: reuse the homepage's real accordion (already converted to CSS-only radios)
const faqSection = extractTag(
  html,
  '<section class="elementor-section elementor-top-section elementor-element elementor-element-e34e955',
  "section"
).replace(
  '<h2 class="elementor-heading-title elementor-size-default">FAQs</h2>',
  '<h1 class="elementor-heading-title elementor-size-default">Frequently Asked Questions</h1>'
);

writePage(
  "contact-us",
  "Contact Us – Billy247",
  "Contact the Billy247 support team 24/7 on WhatsApp. Get help with your online cricket and casino ID, deposits and withdrawals.",
  pageSection(`<h1 class="elementor-heading-title elementor-size-default">Contact Us</h1>
<div class="elementor-widget-text-editor">
<p>Have a question about your Billy247 ID? Our support team is available 24 hours a day, 7 days a week. The fastest way to reach us is on WhatsApp – we usually reply within minutes.</p>
<p><a class="elementor-button" href="https://walink.me/billy247" target="_blank" rel="nofollow sponsored noopener">Chat with us on WhatsApp</a></p>
<h2>How we can help</h2>
<ul>
<li>New ID registration for cricket, casino and live games</li>
<li>Deposit and withdrawal assistance – most withdrawals complete within 15 minutes</li>
<li>Bonus queries, including the 3% deposit bonus and referral rewards</li>
<li>Account, login and technical support</li>
</ul>
<p><strong>Note:</strong> Billy247 is strictly for users aged 18 and over.</p>
</div>`)
);

writePage(
  "faqs",
  "Frequently Asked Questions – Billy247",
  "Answers to common questions about Billy247 – safety, withdrawals, bonuses and how to get your online cricket and casino ID.",
  `<div class="static-page">${faqSection}</div>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[
{"@type":"Question","name":"Is billy247 safe?","acceptedAnswer":{"@type":"Answer","text":"At Billy247, we offer the best online betting ID to keep your gambling secure and safe. We guarantee the highest standards of security and privacy, so you can enjoy the thrill of betting with confidence."}},
{"@type":"Question","name":"How to win as an aviator?","acceptedAnswer":{"@type":"Answer","text":"To win in Aviator, you must double your bet after each loss until you eventually win. This method works best when playing with even money bets. Fibonacci System: The Fibonacci betting system is great for Aviator because it is based on the famous Fibonacci sequence."}},
{"@type":"Question","name":"Is billy247 real or fake?","acceptedAnswer":{"@type":"Answer","text":"Billy247 is totally real. For all your online gaming requirements, there is a one-stop shop with the Billy247 app for Android. A range of athletic events, slot machines, tables, and even esports may all be bet on."}},
{"@type":"Question","name":"What are the benefits of billy247?","acceptedAnswer":{"@type":"Answer","text":"Slot machines, traditional table games, virtual sports, and other forms of gambling are all available. Gambling may be easily accessed through mobile devices, with exciting extras and live broadcasts of sports and e-sports competitions."}},
{"@type":"Question","name":"What is billy247 about?","acceptedAnswer":{"@type":"Answer","text":"Billy247 is an online sports betting and gambling platform. It offers a wide range of betting options, including sports betting, casino games, fantasy games and more."}},
{"@type":"Question","name":"How to withdraw my billy247 bonus?","acceptedAnswer":{"@type":"Answer","text":"Bonus withdrawal from the app/website is a simple process. Users may need to comply with limitations, such as wagering a certain amount or meeting other requirements, before bonus funds may be withdrawn."}},
{"@type":"Question","name":"How long does billy247 take to withdraw?","acceptedAnswer":{"@type":"Answer","text":"You can withdraw money in 15 minutes."}},
{"@type":"Question","name":"Can I play casinos online?","acceptedAnswer":{"@type":"Answer","text":"Yes, you can play casino on a licensed platform like billy247 and withdraw money straight in your bank account within 15 minutes."}}
]}</script>`
);

writePage(
  "privacy-policy",
  "Privacy Policy – Billy247",
  "Read the Billy247 privacy policy – how we collect, use and protect your information when you use our online cricket and casino ID service.",
  pageSection(`<h1 class="elementor-heading-title elementor-size-default">Privacy Policy</h1>
<div class="elementor-widget-text-editor">
<p><em>Last updated: December 2026</em></p>
<p>Billy247 ("we", "us", "our") respects your privacy. This policy explains what information we collect when you use https://www.billy247.shop, and how we use and protect it.</p>
<h2>Information we collect</h2>
<ul>
<li>Contact details you share with us, such as your WhatsApp number when you request an ID or contact support</li>
<li>Account and transaction information needed to manage deposits, bonuses and withdrawals</li>
<li>Basic technical data such as device type, browser and pages visited, used to keep the site working and improve it</li>
</ul>
<h2>How we use your information</h2>
<ul>
<li>To create and manage your Billy247 ID and process deposits and withdrawals</li>
<li>To provide 24/7 customer support, including over WhatsApp</li>
<li>To tell you about bonuses, offers and service updates (you can opt out at any time)</li>
<li>To keep the site secure, prevent fraud and meet legal obligations</li>
</ul>
<h2>Sharing your information</h2>
<p>We do not sell your personal information. We only share it with the gaming and payment partners needed to operate your ID, and with authorities where the law requires it.</p>
<h2>Cookies</h2>
<p>The site may use cookies and similar technologies to remember your preferences and understand how the site is used. You can disable cookies in your browser, though some parts of the site may then work less well.</p>
<h2>Security</h2>
<p>We use encrypted connections and access controls to protect your data. No online service can be guaranteed 100% secure, but we work to industry standards to keep your information safe.</p>
<h2>Your choices</h2>
<p>You can ask us at any time to access, correct or delete the personal information we hold about you by contacting support on WhatsApp.</p>
<h2>Age restriction</h2>
<p>Billy247 is strictly for users aged 18 and over. We do not knowingly collect information from minors.</p>
<h2>Changes to this policy</h2>
<p>We may update this policy from time to time. The latest version is always published on this page.</p>
<h2>Contact</h2>
<p>Questions about this policy? Message us any time on <a href="https://walink.me/billy247" target="_blank" rel="nofollow sponsored noopener">WhatsApp</a>.</p>
</div>`)
);

// ---------- 6. Report ----------
const leftoverScripts = (html.match(/<script/gi) || []).length;
const remoteRefs = (html.match(/(?:src|href)=["']https?:\/\/[^"']*["']/gi) || []);
console.log("index.html written:", (html.length / 1024).toFixed(1) + "KB");
console.log("remaining <script> tags:", leftoverScripts);
console.log("remaining remote src/href:", remoteRefs.length);
remoteRefs.slice(0, 20).forEach((r) => console.log("  -", r.slice(0, 110)));
