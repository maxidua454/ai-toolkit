// The pages, with the owner's name, colour and texts already in them (so nothing flickers):
//   /     home page for visitors (admin → Home page)
//   /app  the customer studio (sign-in, generating, gallery)
const fs = require("fs"), path = require("path");
const { PUBLIC } = require("../config");
const { settings } = require("./settings");
const { DEFAULT_SITE, DEFAULT_CATALOG, forPage } = require("./catalog");
const { getRates, MODELS } = require("../../public/shared/models");
const { fullHome } = require("../../public/shared/home");

const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");
const landing = fs.readFileSync(path.join(PUBLIC, "home.html"), "utf8");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
// The site's public address, for search engines and link previews (WhatsApp, Facebook, X…)
const SITE_URL = (process.env.SITE_URL || "https://graphicoailabs.com").replace(/\/+$/, "");

// signedIn decides what shows first: the sign-in box or the studio, so neither flashes and a signed-out
// page never asks for videos it may not see. The server still checks every request on its own.
async function homePage(signedIn = false) {
  const s = await settings().catch(() => ({ site: DEFAULT_SITE, catalog: DEFAULT_CATALOG, defaultModel: "studio", modelsOff: [], extraOn: [] })), { site } = s;
  // the packs from the home page, so a pack picked there is still shown at sign-up
  const home = fullHome(s.home);
  const plans = (home.plans || []).filter((x) => x.name).map(({ name, price, credits }) => ({ name, price, credits }));
  const slides = (home.signSlides || []).filter((x) => x.title || x.text); // the sign-in page messages (admin → Home page)
  const m = forPage(s, getRates()); // only the models customers can use right now
  const data = JSON.stringify({ site, catalog: m.catalog, extras: m.extras, defaultModel: m.defaultModel, plans, slides, signedIn }).replace(/</g, "\\u003c");
  const page = signedIn ? html : html.replace('<div class="auth" id="auth" hidden>', '<div class="auth" id="auth">');
  return page
    .replace('<html lang="en">', () => `<html lang="en" data-theme="${esc(site.theme)}" data-auth="${signedIn ? "in" : "out"}">`)
    .replace(/<title>.*?<\/title>/, () => `<title>${esc([site.name, site.tagline].filter(Boolean).join(" · "))}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + esc(site.intro))
    .replace(/(<span class="brand-name">)[^<]*/, (_, a) => a + esc(site.name))
    .replace('<script src="js/config.js">', () => `<script>window.STUDIO_START = ${data};</script>\n<script src="js/config.js">`);
}

// The models customers can use right now, for the list under the packs: display name and type only.
// Seedance 2.5 always first, then the best rated. No prices, costs or provider names.
function modelNames(s) {
  const m = forPage(s, {}), score = (id) => Number(m.catalog[id]?.score) || 0;
  return m.models.filter((id) => m.catalog[id]?.name)
    .sort((a, b) => (b === "studio") - (a === "studio") || score(b) - score(a))
    .map((id) => ({ name: m.catalog[id].name, kind: MODELS[id]?.kind || "video" }));
}
// The home page gets its own texts and the names of the models on offer: no prices per model, costs or provider names.
async function landingPage() {
  const s = await settings().catch(() => ({ site: DEFAULT_SITE })), { site } = s, home = fullHome(s.home);
  let models = []; try { if (s.catalog) models = modelNames(s); } catch { /* the list is only a bonus */ }
  const data = JSON.stringify({ site: { name: site.name, notice: site.notice, contact: site.contact }, home, models }).replace(/</g, "\\u003c");
  const title = [site.name, site.tagline].filter(Boolean).join(" · "), desc = home.subtitle || site.intro || "";
  const seo = [
    `<link rel="canonical" href="${SITE_URL}/">`,
    `<meta property="og:type" content="website">`, `<meta property="og:site_name" content="${esc(site.name)}">`,
    `<meta property="og:url" content="${SITE_URL}/">`, `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`, `<meta property="og:image" content="${SITE_URL}/og.png">`,
    `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`, `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(desc)}">`, `<meta name="twitter:image" content="${SITE_URL}/og.png">`,
  ].join("\n");
  return landing
    .replace('<html lang="en">', () => `<html lang="en" data-theme="${esc(site.theme)}">`)
    .replace(/<title>.*?<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + esc(desc))
    .replace("</head>", () => seo + "\n</head>")
    .replace(/(<span class="brand-name">)[^<]*/, (_, a) => a + esc(site.name))
    .replace('<script src="/shared/home.js">', () => `<script>window.HOME_START = ${data};</script>\n<script src="/shared/home.js">`);
}

module.exports = { homePage, landingPage, SITE_URL };
