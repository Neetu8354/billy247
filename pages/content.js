// Content for generated inner pages (audit §3.2/§3.4): topic pages, trust
// pages and the /exchanges/ hub + one page per exchange. Each page reuses the
// homepage shell; only the entry-content body is swapped in.
// Copy is intentionally generic - real license/company details must come from
// the client before publishing claims.

const WA = "https://walink.me/billy247";

const CTA = `<p><a class="elementor-button elementor-size-sm" href="${WA}">Get Your ID on WhatsApp</a></p>`;
const RELATED = `<p class="pg-related">Related: <a href="https://billy247.com/">Home</a> · <a href="https://billy247.com/faqs/">FAQs</a> · <a href="https://billy247.com/contact-us/">Contact Us</a></p>`;

const body = (title, inner) => `<div class="ipage">
<nav class="crumbs" aria-label="Breadcrumb"><a href="https://billy247.com/">Home</a> / <span>${title}</span></nav>
<h1>${title}</h1>
${inner}
${CTA}
${RELATED}
</div>`;

const EXCHANGES = [
  ["taj777", "TAJ777", "a popular exchange for cricket and live casino markets"],
  ["billyexch9", "BillyExch9", "a fast exchange with cricket, tennis and casino coverage"],
  ["billy777", "Billy777", "a casino-focused exchange with live dealer games"],
  ["d247", "D247", "a round-the-clock exchange for sports and casino play"],
  ["diamondexch", "DiamondExch", "a premium exchange with high-limit tables"],
  ["lordsexch", "Lords Exch", "an established exchange for cricket and card games"],
  ["tenexch", "Ten Exch", "a growing exchange for sports and live casino"],
  ["skyexch", "SkyExch", "a well-known exchange with cricket and fancy markets"],
  ["world7", "World7", "an international exchange covering major sports"],
];

const steps = (what) => `<h2>How to get your ${what}</h2>
<ol>
<li>Message us on WhatsApp with your name and preferred exchange or game.</li>
<li>Share your deposit amount - the minimum is low and UPI, bank transfer and popular wallets are supported.</li>
<li>Receive your ID and password within minutes and start playing.</li>
</ol>`;

const FEATURES = `<h2>Why play through Billy247</h2>
<ul>
<li>Instant deposits and withdrawals to your bank or wallet.</li>
<li>24/7 customer support on WhatsApp.</li>
<li>3% bonus on every deposit.</li>
<li>One WhatsApp contact for every exchange and game.</li>
</ul>`;

const exchangeBody = (slug, name, tagline) => body(`${name} Betting ID`, `
<p>${name} is ${tagline}. Through Billy247 you can get a verified ${name} ID
directly on WhatsApp - no long sign-up forms, no waiting.</p>
${steps(`${name} ID`)}
<h2>What you can play on ${name}</h2>
<p>Cricket betting (pre-match and in-play), football, tennis, live casino
tables, Teen Patti, Andar Bahar, roulette, slots and crash games like Aviator.</p>
${FEATURES}
<p class="pg-related">Browse <a href="https://billy247.com/exchanges/">all supported exchanges</a>.</p>`);

module.exports = {
  EXCHANGES,

  GENERATED_PAGES: [
    {
      slug: "about-us",
      title: "About Us – Billy247",
      desc: "Who is behind Billy247 - an online cricket and casino ID provider serving players across India on WhatsApp.",
      body: body("About Billy247", `
<p>Billy247 is an online ID provider for cricket betting and live casino
platforms. Instead of registering on each exchange yourself, you get one point
of contact: message us on WhatsApp and we set up your ID on the platform of
your choice in minutes.</p>
<h2>What we offer</h2>
<ul>
<li>IDs for 9+ popular betting exchanges and casino platforms.</li>
<li>Instant deposits and fast withdrawals to Indian banks and wallets.</li>
<li>3% bonus on every deposit.</li>
<li>24/7 human support on WhatsApp.</li>
</ul>
<h2>How we work</h2>
<p>Everything runs through our WhatsApp line. You tell us which platform you
want, we create the ID, you deposit, you play. Withdrawals go back to the same
account you paid from. For questions, see our <a href="https://billy247.com/faqs/">FAQs</a>
or <a href="https://billy247.com/contact-us/">contact us</a> any time.</p>
<p><em>Billy247 is for players aged 18 and over. Please play responsibly.</em></p>`),
    },
    {
      slug: "terms-and-conditions",
      title: "Terms and Conditions – Billy247",
      desc: "Terms of use for Billy247 - eligibility, deposits, withdrawals, bonuses and account rules.",
      body: body("Terms and Conditions", `
<p>By using Billy247 you agree to these terms. If you do not agree, do not use
the service.</p>
<h2>Eligibility</h2>
<ul>
<li>You must be 18 years or older.</li>
<li>You must be legally allowed to play online games in your state or country.</li>
<li>One person, one ID. Duplicate or shared accounts may be closed.</li>
</ul>
<h2>Deposits and withdrawals</h2>
<ul>
<li>Deposits are credited after payment confirmation on WhatsApp.</li>
<li>Withdrawals are processed to the same account used for deposit, typically
within 15 minutes during support hours.</li>
<li>We may ask for verification before large withdrawals.</li>
</ul>
<h2>Bonuses</h2>
<p>Bonus amounts (such as the deposit bonus) carry wagering requirements that
are stated when the bonus is granted. Bonus abuse leads to bonus removal.</p>
<h2>Money-back guarantee</h2>
<p>Where a "100% money guarantee" promotion is running, it applies to the first
deposit on a new ID only. Claims must be raised with support within 24 hours of
the deposit, before any bets are placed, and are refunded to the original
payment method. Gameplay losses are not covered.</p>
<h2>Acceptable use</h2>
<p>You may not use the service for money laundering, fraud or any unlawful
purpose. We may suspend or close IDs involved in suspicious activity.</p>
<h2>Liability</h2>
<p>Games are provided by third-party exchanges. Billy247 provides IDs and
payment support; we are not responsible for game outcomes, exchange downtime
or losses incurred while playing.</p>
<h2>Changes</h2>
<p>We may update these terms at any time. Continued use means you accept the
updated terms.</p>`),
    },
    {
      slug: "responsible-gaming",
      title: "Responsible Gaming – Billy247",
      desc: "Play responsibly - limits, self-exclusion and support for problem gambling at Billy247.",
      body: body("Responsible Gaming", `
<p>Betting should be entertainment, not a way to make money. Never bet more
than you can afford to lose.</p>
<h2>Set your limits</h2>
<ul>
<li>Decide a deposit limit before you start and stick to it.</li>
<li>Take regular breaks; do not chase losses.</li>
<li>Never borrow money or use funds meant for essentials to play.</li>
</ul>
<h2>Warning signs</h2>
<ul>
<li>Playing longer or spending more than you planned.</li>
<li>Hiding your play from family or friends.</li>
<li>Borrowing or selling things to keep playing.</li>
<li>Feeling anxious or irritable when not playing.</li>
</ul>
<h2>Self-exclusion</h2>
<p>If you want a break, message us on WhatsApp and we will freeze or close your
ID - permanently if you ask. No questions, no pressure.</p>
<h2>Help</h2>
<p>If gambling stops being fun, talk to someone. Contact a local counselling
service or a gambling-support helpline in your state. You must be 18+ to use
Billy247 - we verify age and close underage accounts.</p>`),
    },
    {
      slug: "kyc-aml-policy",
      title: "KYC / AML Policy – Billy247",
      desc: "How Billy247 verifies identity and prevents money laundering - KYC documents, monitoring and refusal rights.",
      body: body("KYC / AML Policy", `
<p>To keep the platform safe and meet anti-money-laundering (AML) obligations,
Billy247 verifies the identity of its users (Know Your Customer, KYC).</p>
<h2>Verification</h2>
<ul>
<li>We may ask for a government photo ID (Aadhaar, PAN, passport or driving
licence) before issuing or paying out on an ID.</li>
<li>Withdrawals go only to the account or wallet used for the deposit.</li>
<li>Large or unusual transactions may require proof of source of funds.</li>
</ul>
<h2>Monitoring</h2>
<ul>
<li>Transactions are monitored for unusual patterns (rapid in/out, structuring,
third-party payments).</li>
<li>Suspicious activity may lead to account review, frozen funds or closure.</li>
</ul>
<h2>Refusal</h2>
<p>We can refuse service, delay payouts or close an ID where documents are not
provided or where activity appears unlawful.</p>`),
    },
    {
      slug: "cricket-betting-id",
      title: "Online Cricket Betting ID – Billy247",
      desc: "Get a cricket betting ID on WhatsApp in minutes - IPL, international and domestic cricket on 9+ exchanges.",
      body: body("Online Cricket Betting ID", `
<p>Want to bet on cricket? Billy247 gets you a verified betting ID on the
exchange of your choice - IPL, internationals, domestic T20 leagues and more -
all through WhatsApp.</p>
${steps("cricket betting ID")}
<h2>Cricket markets covered</h2>
<ul>
<li>Match winner, session/fancy markets, toss, top batsman and bowler.</li>
<li>IPL, World Cup, bilateral series, Ranji, Big Bash, PSL, CPL and more.</li>
<li>Live in-play odds on every supported exchange.</li>
</ul>
${FEATURES}
<p class="pg-related">See the <a href="https://billy247.com/exchanges/">exchanges we support</a> or try
<a href="https://billy247.com/live-casino-id/">live casino</a>.</p>`),
    },
    {
      slug: "live-casino-id",
      title: "Live Casino ID – Billy247",
      desc: "Get a live casino ID on WhatsApp - real dealer tables, Teen Patti, Andar Bahar, roulette and more.",
      body: body("Live Casino ID", `
<p>Play real-dealer casino games online: Teen Patti, Andar Bahar, roulette,
blackjack, baccarat, Dragon Tiger and hundreds of slots. One WhatsApp message
gets you a casino ID on a trusted platform.</p>
${steps("live casino ID")}
<h2>Popular live games</h2>
<ul>
<li>Teen Patti and Andar Bahar with live dealers.</li>
<li>Roulette, blackjack, baccarat and poker tables.</li>
<li>Crash games, slots and game shows.</li>
</ul>
${FEATURES}`),
    },
    {
      slug: "aviator-game",
      title: "Aviator Game – Billy247",
      desc: "Play the Aviator crash game online - get your game ID on WhatsApp and cash out before the plane flies away.",
      body: body("Aviator Game Online", `
<p>Aviator is the crash game where a multiplier climbs until the plane flies
away - cash out before it does. It is fast, simple and available on the
platforms we support.</p>
${steps("Aviator game ID")}
<h2>How it works</h2>
<ul>
<li>Place your bet before the round starts.</li>
<li>The multiplier rises from 1x upward.</li>
<li>Cash out any time - if the plane flies away first, the bet is lost.</li>
</ul>
<p><em>Crash games are high variance - set a limit and stick to it. See our
<a href="https://billy247.com/responsible-gaming/">responsible gaming</a> page.</em></p>
${FEATURES}`),
    },
    {
      slug: "billy247-app",
      title: "Billy247 App – Mobile Betting",
      desc: "Use Billy247 on your phone - WhatsApp support and mobile-friendly platforms for cricket and casino IDs.",
      body: body("Billy247 on Mobile", `
<p>You do not need to install anything: Billy247 works through WhatsApp and
mobile-friendly websites. Your ID, deposits, games and withdrawals all run
from your phone browser.</p>
<h2>How to start on mobile</h2>
<ol>
<li>Open WhatsApp and message us.</li>
<li>Tell us the platform you want - we send back your ID and the link.</li>
<li>Save the link to your home screen for one-tap access.</li>
</ol>
${FEATURES}`),
    },
    {
      slug: "exchanges",
      title: "Supported Exchanges – Billy247",
      desc: "All betting exchanges and casino platforms supported by Billy247 - get an ID on any of them via WhatsApp.",
      body: body("Supported Exchanges", `
<p>Billy247 provides IDs for the platforms below. Pick one - or ask us on
WhatsApp and we will recommend based on what you want to play.</p>
<div class="xgrid">
${EXCHANGES.map(([s, n, t]) => `<div class="xcard"><a href="https://billy247.com/exchanges/${s}/">${n}</a><p>${t}</p></div>`).join("\n")}
</div>`),
      noCta: false,
    },
    ...EXCHANGES.map(([slug, name, tagline]) => ({
      slug: `exchanges/${slug}`,
      title: `${name} ID – Billy247`,
      desc: `Get a verified ${name} ID on WhatsApp through Billy247 - instant deposits, fast withdrawals, 24/7 support.`,
      body: exchangeBody(slug, name, tagline),
    })),
  ],

  PAGE_CSS: `
.ipage{max-width:880px;margin:0 auto;padding:34px 20px 56px;color:#333;font-size:16px;line-height:1.7}
.ipage h1{font-size:34px;margin:0 0 18px;color:#111}
.ipage h2{font-size:22px;margin:30px 0 10px;color:#c2230b}
.ipage p,.ipage ul,.ipage ol{margin:0 0 14px}
.ipage ul,.ipage ol{padding-left:24px}
.ipage li{margin-bottom:6px}
.ipage a{color:#c2230b}
.crumbs{font-size:13px;color:#888;margin-bottom:18px}
.crumbs a{color:#888;text-decoration:none}
.pg-related{font-size:14px;color:#666;border-top:1px solid #eee;padding-top:14px;margin-top:28px}
.xgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;margin:18px 0 24px}
.xcard{border:1px solid #e5e5e5;border-radius:8px;padding:16px}
.xcard a{color:#c2230b;font-weight:700;text-decoration:none;font-size:18px}
.xcard p{margin:8px 0 0;font-size:14px;color:#666}
.ipage a.elementor-button{display:inline-block;background:#EB2800;color:#fff!important;text-decoration:none;padding:14px 28px;border-radius:6px;font-weight:600}
`,
};
