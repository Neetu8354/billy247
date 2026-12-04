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
  "SaveInsta.App-3051763386955512012.mp4": "celebrity-video-1.mp4",
  "SaveInsta.App-3051763386955512012-poster.webp": "celebrity-video-1-poster.webp",
  "SaveInsta.App-3043701227851815888_56999894882.mp4": "celebrity-video-2.mp4",
  "SaveInsta.App-3043701227851815888_56999894882-poster.webp": "celebrity-video-2-poster.webp",
  "SaveInsta.App-3055391803638651109_56999894882.mp4": "celebrity-video-3.mp4",
  "SaveInsta.App-3055391803638651109_56999894882-poster.webp": "celebrity-video-3-poster.webp",
};

// filenames as they appear in the saved .htm -> shipped filename
const htmlRenameMap = {
  "Untitled-design4.gif": "billy247-logo.webp",
  "image-1.png": "billyexch9-logo.webp",
  "logo-2-1.png": "billy777-logo.webp",
  "download.png": "skyexch-logo.webp",
  "300kb.gif": "whatsapp-cta.webp",
  "Screenshot-2023-08-16-180705.png": "money-guarantee.webp",
  "SaveInsta.App-3051763386955512012.mp4": "celebrity-video-1.mp4",
  "SaveInsta.App-3051763386955512012-poster.webp": "celebrity-video-1-poster.webp",
  "SaveInsta.App-3043701227851815888_56999894882.mp4": "celebrity-video-2.mp4",
  "SaveInsta.App-3043701227851815888_56999894882-poster.webp": "celebrity-video-2-poster.webp",
  "SaveInsta.App-3055391803638651109_56999894882.mp4": "celebrity-video-3.mp4",
  "SaveInsta.App-3055391803638651109_56999894882-poster.webp": "celebrity-video-3-poster.webp",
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
  css = css.replace(/url\((['"]?)https?:\/\/[^)"']*\/([^/)'"]+)\1\)/g, (m, q, base) => {
    const v = webpVariant(base);
    return localFiles.has(v) ? `url(${q}./${v}${q})` : m;
  });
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

// diamondexch tile links still use http:// - force https
html = html.split('href="http://diamondexch.com/"').join('href="https://diamondexch.com/"');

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
  '$1 target="_blank" rel="nofollow sponsored noopener">');

// Drop the entrance-animation hidden state so nothing stays invisible without JS
html = html.replace(/\belementor-invisible\b/g, "");

// FAQ accordions: EAEL toggles .active via JS. Convert each item to a native
// <details>/<summary> - keyboard accessible, crawlable, and works with zero
// scripts. Walk each .eael-accordion-list div with balanced-tag matching so
// the element's own </div> becomes </details> (stray </div>s would otherwise
// close ancestor containers and leak every item up the tree).
let faqN = 0;
html = (() => {
  const marker = '<div class="eael-accordion-list">';
  let i = html.indexOf(marker);
  while (i !== -1) {
    const end = tagEnd(html, i, "div");
    let item = html.slice(i, end);
    item = item.replace(
      /^<div class="eael-accordion-list">\s*<div\b([^>]*\beael-accordion-header[^>]*)>([\s\S]*?)<\/div>/,
      (m, attrs, inner) => {
        faqN++;
        attrs = attrs.replace(/\s+tabindex="[^"]*"/, "");
        return `<details class="eael-accordion-list"><summary${attrs}>${inner}</summary>`;
      }
    );
    item = item.replace(/<\/div>\s*$/, "</details>");
    html = html.slice(0, i) + item + html.slice(end);
    i = html.indexOf(marker, i + item.length);
  }
  return html;
})();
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
// Feature blurbs next to the 3% bonus sit between the H1 and the first H2 -
// demote them to text (they are not section headings)
for (const t of [
  "Instant Withdrawals &amp; Deposits",
  "24/7 Customer Service",
  "247 Points Referral Bonus",
  "Live Stream Of Events",
]) {
  html = html.replace(
    `<h3 class="elementor-image-box-title">${t}</h3>`,
    `<p class="elementor-image-box-title">${t}</p>`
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

// ---------- Duplicate markup: Elementor sticky __spacer clones ----------
// Elementor's sticky JS clones each sticky section as a visibility:hidden
// spacer. With no JS they are pure DOM duplication (the header renders 4x,
// the ticker 3x). Remove them; #content gets padding equal to the header
// height (71px desktop / 62px mobile, measured) via static-overrides.
html = (() => {
  let i = html.indexOf("elementor-sticky__spacer");
  while (i !== -1) {
    const start = html.lastIndexOf("<section", i);
    html = html.slice(0, start) + html.slice(tagEnd(html, start, "section"));
    i = html.indexOf("elementor-sticky__spacer");
  }
  return html;
})();

// Ticker: keep one copy of each message - the CSS animation loops it
// (empty <li></li> placeholders and the 5x-repeated text removed).
// One ticker per visible header: desktop (898ed34) + mobile (f910d33).
html = html.replace(
  /(<div class="ticker">\s*<ul>)[\s\S]*?(<\/ul>\s*<\/div>)/g,
  '$1<li>Get 3% Bonus on every deposit*</li><li>100% Money guarantee</li>$2'
);

// ---------- "Why Choose" sections merge ----------
// "Why Choose Us?" (76f1393) and "Why Choose Billy247..." (dd16685) overlap;
// merge into one section: the full question stays as the single H2 and the
// icon-list widget moves into the surviving section.
const ddSection = extractTag(
  html,
  '<section class="elementor-section elementor-top-section elementor-element elementor-element-dd16685',
  "section"
);
if (ddSection) {
  const inner = (ddSection.match(/elementor-widget-wrap[^"]*">([\s\S]*)<\/div>\s*<\/div>\s*<\/div>\s*<\/section>\s*$/) || [])[1] || "";
  const iconList = (inner.match(/<div class="elementor-element elementor-element-a70935e[\s\S]*/) || [])[0] || "";
  html = html.replace(ddSection, "");
  const sec76 = extractTag(
    html,
    '<section class="elementor-section elementor-top-section elementor-element elementor-element-76f1393',
    "section"
  );
  if (sec76 && iconList) {
    const merged = sec76
      .replace(
        "<h2 class=\"elementor-heading-title elementor-size-default\">Why Choose Us?</h2>",
        "<h2 class=\"elementor-heading-title elementor-size-default\">Why Choose Billy247 Best Online Cricket &amp; Casino ID Provider?</h2>"
      )
      .replace(/(<\/div>\s*<\/div>\s*<\/div>\s*<\/section>)\s*$/, iconList + "$1");
    html = html.replace(sec76, merged);
  }
}

// ---------- Text/link fixes ----------
// The h2 "Every DEPOSIT" was merged into the line above at build time - its
// widget wrapper is now an empty heading widget, remove it.
html = html.replace(
  /<div class="elementor-element elementor-element-557ddfc[^>]*>\s*<div class="elementor-widget-container">\s*<\/div>\s*<\/div>/,
  ""
);
// Typos / CTA labels
html = html.split("get Id On Whatsapp").join("Get ID on WhatsApp");
html = html.split("Sign Up On Wallet").join("Register on Billy247 Wallet");
html = html.split("one- stop shop").join("one-stop shop");
// FAQ answer link text says .com but points at .shop
html = html.split('>billy247.com</a>').join(">billy247.shop</a>");

// Exchange tiles: logo links to the exchange but the name links to WhatsApp -
// one destination per tile (the exchange, matching the mobile tiles).
const TILE_DEST = {
  "TaJ 777": "https://taj777.com/",
  Billyexch9: "https://billyexch9.com/login",
  Billy777: "https://billy777.com/",
  D247: "https://d247.com/",
  DiamondExch: "https://diamondexch.com/",
  "Lords Exch": "https://lordsexch.com/login",
  "Ten Exch": "https://tenexch.com/",
  SKYEXCH: "https://www.skyexch.art/",
  "World 7": "https://world7.com/",
};
for (const [brand, url] of Object.entries(TILE_DEST)) {
  html = html.replace(
    `<a href="https://walink.me/billy247" target="_blank" rel="nofollow sponsored noopener">${brand}</a>`,
    `<a href="${url}" target="_blank" rel="nofollow sponsored noopener">${brand}</a>`
  );
}
// Inert <a> (href stripped by the link classifier) around the Lords Exch logos
html = html.replace(/<a\s*>(\s*<img[^>]*lord-Exch[^>]*>)\s*<\/a>/g, "$1");

// ---------- Social icon links ----------
// Empty-text icon links get aria-labels; real profile URLs can be dropped
// into SOCIAL once provided (WhatsApp stays the support CTA).
const SOCIAL = {
  whatsapp: "https://walink.me/billy247",
  facebook: "https://walink.me/billy247", // TODO: real Facebook URL
  instagram: "https://walink.me/billy247", // TODO: real Instagram URL
  telegram: "https://walink.me/billy247", // TODO: real Telegram URL
};
const NET_NAME = { whatsapp: "WhatsApp", facebook: "Facebook", instagram: "Instagram", telegram: "Telegram" };
html = html.replace(/<a\b[^>]*>[\s\S]*?<\/a>/g, (a) => {
  const net = (a.match(/fa-(whatsapp|facebook-f|facebook|instagram|telegram-plane)\b/) || [])[1];
  if (!net) return a;
  const key = { "facebook-f": "facebook", "telegram-plane": "telegram" }[net] || net;
  let out = a.replace(/href="[^"]*"/, `href="${SOCIAL[key]}"`);
  const hasText = /<span class="elementor-(?:button|icon-list)-text">[^<]*\S[^<]*<\/span>/.test(out) || /<img\b/.test(out);
  if (!hasText && !/aria-label=/.test(out))
    out = out.replace(/<a\b/, `<a aria-label="Billy247 on ${NET_NAME[key]}"`);
  return out;
});

// No real FB/IG/Telegram profiles yet - remove those icon links entirely
// (they were placeholders pointing at the WhatsApp link). WhatsApp stays.
// If real profile URLs arrive, drop this block and fill in SOCIAL.
html = html.replace(
  /<li class="elementor-icon-list-item[^"]*">(?:(?!<\/li>)[\s\S])*?\bfa-(?:facebook|instagram|telegram)[\s\S]*?<\/li>/g, ""
);
html = html.replace(
  /<span class="elementor-grid-item">\s*<a\b(?:(?!<\/a>)[\s\S])*?elementor-social-icon-(?:facebook|instagram|telegram)[\s\S]*?<\/a>\s*<\/span>/g, ""
);
html = html.replace(
  /<a\b[^>]*>(?:(?!<\/a>)[\s\S])*?<i[^>]*class="[^"]*\bfa-(?:facebook-f|facebook|instagram|telegram-plane|telegram)\b[\s\S]*?<\/a>/g, ""
);
console.log("fb/ig/telegram anchors left:", (html.match(/\bfa-(?:facebook-f|facebook|instagram|telegram-plane|telegram)\b/g) || []).length);

// ---------- Footer payment icons ----------
// The footer icon-list carries 6 inline SVGs that all reuse the same ids
// (clip0_2_2 / pattern0 / image0_2_2) - invalid HTML, and one embeds a ~30KB
// base64 PNG. Externalize each to its own assets/payment-*.svg and swap the
// inline markup for a lazy <img>.
const PAY_FILES = [
  ["payment-phonepe.svg", "PhonePe"],
  ["payment-upi.svg", "UPI"],
  ["payment-bhim.svg", "BHIM"],
  ["payment-airtel.svg", "Airtel Payments Bank"],
  ["payment-paytm.svg", "Paytm"],
  ["payment-card.svg", "card payments"],
];
let payN = 0;
html = html.replace(
  /<li class="elementor-icon-list-item elementor-inline-item">(?:(?!<\/li>)[\s\S])*?<svg\b[\s\S]*?<\/svg>[\s\S]*?<\/li>/g,
  (m) => {
    const svg = (m.match(/<svg\b[\s\S]*?<\/svg>/) || [""])[0];
    const [file, alt] = PAY_FILES[payN++] || [`payment-${payN}.svg`, "payment method"];
    fs.writeFileSync(
      path.join(ASSET_DST, file),
      svg.split("<clippath").join("<clipPath").split("</clippath>").join("</clipPath>"),
      "utf8"
    );
    return `<li class="elementor-icon-list-item elementor-inline-item"><span class="elementor-icon-list-icon"><img src="/assets/${file}" alt="${alt}" width="60" height="60" loading="lazy"></span><span class="elementor-icon-list-text"></span></li>`;
  }
);
console.log("payment icons externalized:", payN);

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

// Remote url()/src on billy247.com -> local assets/<basename> when the file was
// downloaded (also via htmlRenameMap, since assets/ holds the renamed file)
html = html.replace(/(src=|url\(\s*)["']?https?:\/\/[^"')\s]*\/([^/"')\s]+)["']?/gi, (m, prefix, base) => {
  if (localFiles.has(base)) return `${prefix}"assets/${base}"`;
  const renamed = htmlRenameMap[base];
  return renamed && localFiles.has(renamed) ? `${prefix}"assets/${renamed}"` : m;
});
// Remote refs rewritten above may still carry old raster extensions
html = html.replace(/(assets\/[^"')\s>]+)\.(png|jpe?g|gif)(?=["')\s>?])/gi, (m, base) =>
  localFiles.has(`${path.basename(base)}.webp`) ? `${base}.webp` : m
);

// Hero: real responsive srcset (768w/1366w variants generated at build time)
html = html.replace(
  /(<img\b[^>]*src="\.?\/?assets\/casino-background-67ppr1q6d49pwpaz\.webp"[^>]*?)\s*sizes="[^"]*"/,
  '$1 srcset="./assets/casino-background-67ppr1q6d49pwpaz-768w.webp 768w, ./assets/casino-background-67ppr1q6d49pwpaz-1366w.webp 1366w, ./assets/casino-background-67ppr1q6d49pwpaz.webp 1920w" sizes="100vw"'
);

// Videos: no autoplay preload on page load - poster + lazy via preload="none",
// an accessible label, and a visible caption describing each clip
let vidN = 0;
html = html.replace(/(<video\b[^>]*>)([\s\S]*?<\/video>)/g, (m, open, rest) => {
  vidN++;
  const src = (open.match(/src="assets\/([^"]+\.mp4)"/) || [])[1];
  let v = open.replace(/\s*autoplay(?:="")?/i, "");
  if (src) {
    const poster = src.replace(/\.mp4$/, "-poster.webp");
    if (localFiles.has(poster)) {
      v = v.replace("<video", `<video preload="none" poster="assets/${poster}"`);
    } else {
      console.warn("missing video poster:", poster);
    }
  }
  v = v.replace("<video", `<video aria-label="Billy247 celebrity testimonial video ${vidN}"`);
  return v + rest + `<p class="video-caption">Billy247 celebrity testimonial video ${vidN}</p>`;
});
console.log("videos processed:", vidN);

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
// Analytics snippets go here once the IDs are provided (GA4/GTM/Clarity).
// the string is injected into <head> on the homepage AND every inner page.
const ANALYTICS = "";
const overrides = `
<meta name="google-site-verification" content="nYK3pl-lI61C0PloGsKs59HowB8OR6PFG01hEnw3E6I" />
<meta name="description" content="Get your Billy247 ID on WhatsApp. Cricket, live casino, instant deposits and fast withdrawals. 24/7 support. 18+ only.">
<link rel="icon" type="image/png" sizes="16x16" href="assets/favicon-16.png">
<link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png">
<link rel="icon" type="image/png" sizes="48x48" href="assets/favicon-48.png">
<link rel="icon" type="image/png" sizes="192x192" href="assets/favicon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="assets/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Billy247">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="Billy247 – Online Cricket & Casino ID Provider in India">
<meta property="og:description" content="Get your Billy247 ID on WhatsApp. Cricket, live casino, instant deposits and fast withdrawals. 24/7 support. 18+ only.">
<meta property="og:url" content="https://www.billy247.shop/">
<meta property="og:image" content="https://www.billy247.shop/assets/og-billy247.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Billy247 – Online Cricket & Casino ID Provider in India">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Billy247 – Online Cricket & Casino ID Provider in India">
<meta name="twitter:description" content="Get your Billy247 ID on WhatsApp. Cricket, live casino, instant deposits and fast withdrawals. 24/7 support. 18+ only.">
<meta name="twitter:image" content="https://www.billy247.shop/assets/og-billy247.jpg">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"https://www.billy247.shop/#organization","name":"Billy247","url":"https://www.billy247.shop/","logo":{"@type":"ImageObject","@id":"https://www.billy247.shop/#logo","url":"https://www.billy247.shop/assets/logo-512.png","width":512,"height":512},"sameAs":["${SOCIAL.whatsapp}"${SOCIAL.facebook !== SOCIAL.whatsapp ? `,"${SOCIAL.facebook}"` : ""}${SOCIAL.instagram !== SOCIAL.whatsapp ? `,"${SOCIAL.instagram}"` : ""}${SOCIAL.telegram !== SOCIAL.whatsapp ? `,"${SOCIAL.telegram}"` : ""}],"contactPoint":{"@type":"ContactPoint","contactType":"customer support","url":"https://walink.me/billy247","availableLanguage":["en","hi"]}},{"@type":"WebSite","@id":"https://www.billy247.shop/#website","name":"Billy247","alternateName":"Billy247 - Online Cricket & Casino ID Provider","url":"https://www.billy247.shop/","publisher":{"@id":"https://www.billy247.shop/#organization"}}]}</script>
<style id="static-overrides">
/* Ensure everything is visible with zero JS */
.elementor-invisible,[data-elementor-invisible]{visibility:visible!important;opacity:1!important;transform:none!important;animation:none!important}
.animated{animation:none!important}
/* Motion-effects transforms are scroll-driven JS; without JS they strand elements off-canvas - pin them at rest position */
.elementor-motion-effects-element{transform:none!important;transition:none!important}
/* FAQ accordion - native <details>/<summary> (replaces EAEL .active JS) */
.eael-adv-accordion .eael-accordion-list .eael-accordion-header{cursor:pointer;-webkit-user-select:none;user-select:none}
.eael-adv-accordion summary::-webkit-details-marker{display:none}
.eael-adv-accordion summary{list-style:none}
.eael-adv-accordion details[open]>.eael-accordion-header{background-color:transparent!important;background-image:linear-gradient(135deg,#9E2309 0%,#EB2800 100%)!important;color:#fff!important}
.eael-adv-accordion details[open]>.eael-accordion-header .eael-accordion-tab-title,
.eael-adv-accordion details[open]>.eael-accordion-header .fa-accordion-icon,
.eael-adv-accordion details[open]>.eael-accordion-header .fa-toggle{color:#fff!important;fill:#fff!important}
.eael-adv-accordion details[open]>.eael-accordion-header .eael-advanced-accordion-icon-closed{display:none!important}
.eael-adv-accordion details[open]>.eael-accordion-header .eael-advanced-accordion-icon-opened{display:block!important}
.eael-adv-accordion details[open]>.eael-accordion-header .fa-toggle{-webkit-transform:rotate(90deg);transform:rotate(90deg)}
.eael-adv-accordion details:not([open])>.eael-accordion-header~.eael-accordion-content{display:none!important}
.eael-adv-accordion .eael-accordion-header~.eael-accordion-content{display:block}
/* News ticker - single copy of each message, CSS crawl (was 5x duplicated for a JS marquee) */
.ticker{overflow:hidden}
.ticker ul{display:inline-flex;flex-wrap:nowrap;align-items:center;margin:0;padding-left:100%;list-style:none;width:max-content;animation:b247-ticker 22s linear infinite}
.ticker ul li{flex:none;white-space:nowrap;padding:0 32px}
@keyframes b247-ticker{to{transform:translateX(-100%)}}
/* The sticky headers are position:fixed; the removed __spacer clones used to
   reserve this space (71px desktop >=768px, 62px mobile) */
body.home #content{padding-top:71px}
/* Video captions */
.video-caption{margin:8px 0 0;font-size:14px;opacity:.85}
/* Responsiveness safety net */
img,video,iframe{max-width:100%;height:auto}
html,body{overflow-x:hidden}
/* Floating WhatsApp CTA is position:fixed with a wide transparent container -
   let clicks pass through the empty area, keep the image/link clickable */
.elementor-element-060b8b8{pointer-events:none}
.elementor-element-060b8b8 a,.elementor-element-060b8b8 img{pointer-events:auto}
@media (max-width:767px){
  body.home #content{padding-top:62px}
  .elementor-section{min-height:0!important}
  .elementor-column{min-width:0}
  h1,h2,h3{word-break:break-word}
}
</style>
${ANALYTICS}
</head>`;
html = html.replace(/<\/head>/i, overrides);

// Root-relative asset paths - ./assets/ and assets/ resolve relative to the
// page URL otherwise and break under /contact-us/ etc.
html = html.replace(/(["'(])\.?\/?assets\//g, "$1/assets/");

fs.writeFileSync(OUT, html, "utf8");

// ---------- 5. Inner pages: Contact Us / FAQs / Privacy Policy ----------
// These URLs used to fall back to the homepage - same title, H1 and canonical
// on every path. Emit real lightweight pages that reuse the transformed head,
// header and footer so styling matches the homepage.
const headBlock = html.match(/<head>[\s\S]*?<\/head>/)[0];
const headerBlock = html
  .slice(html.indexOf("<body"), html.indexOf('<div id="content" class="site-content">'))
  .replace(/<svg style="display:none"[^>]*>[\s\S]*?<\/svg>/, "") // wcu-check symbol - homepage only
  .replace('class="home ', 'class="'); // no `home` body class - #content pad is homepage-only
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

// Index just past the matching close of the <tag> that starts at `start`.
function tagEnd(src, start, tag) {
  const re = new RegExp(`<${tag}\\b|<\\/${tag}>`, "gi");
  re.lastIndex = start;
  let depth = 0;
  let m;
  while ((m = re.exec(src))) {
    depth += m[0][1] === "/" ? -1 : 1;
    if (depth === 0) return re.lastIndex;
  }
  return start;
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
  '<div class="entry-content clear"><div class="elementor elementor-237">';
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
