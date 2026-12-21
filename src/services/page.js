// The pages, with the owner's name, colour and texts already in them (so nothing flickers):
//   /     home page for visitors (admin → Home page)
//   /app  the customer studio (sign-in, generating, gallery)
const fs = require("fs"), path = require("path");
const { PUBLIC } = require("../config");
const { settings } = require("./settings");
const { DEFAULT_SITE, DEFAULT_CATALOG } = require("./catalog");
const { fullHome } = require("../../public/shared/home");

const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");
const landing = fs.readFileSync(path.join(PUBLIC, "home.html"), "utf8");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
async function homePage() {
  const s = await settings().catch(() => ({ site: DEFAULT_SITE, catalog: DEFAULT_CATALOG, defaultModel: "studio" })), { site } = s;
  const data = JSON.stringify({ site, catalog: s.catalog, defaultModel: s.defaultModel }).replace(/</g, "\\u003c");
  return html
    .replace('<html lang="en">', () => `<html lang="en" data-theme="${esc(site.theme)}">`)
    .replace(/<title>.*?<\/title>/, () => `<title>${esc([site.name, site.tagline].filter(Boolean).join(" · "))}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + esc(site.intro))
    .replace(/(<span class="brand-name">)[^<]*/, (_, a) => a + esc(site.name))
    .replace('<script src="js/config.js">', () => `<script>window.STUDIO_START = ${data};</script>\n<script src="js/config.js">`);
}

// The home page gets only its own texts: no model names, prices per model, costs or provider names.
async function landingPage() {
  const s = await settings().catch(() => ({ site: DEFAULT_SITE })), { site } = s, home = fullHome(s.home);
  const data = JSON.stringify({ site: { name: site.name, notice: site.notice, contact: site.contact }, home }).replace(/</g, "\\u003c");
  return landing
    .replace('<html lang="en">', () => `<html lang="en" data-theme="${esc(site.theme)}">`)
    .replace(/<title>.*?<\/title>/, () => `<title>${esc([site.name, site.tagline].filter(Boolean).join(" · "))}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + esc(home.subtitle))
    .replace(/(<span class="brand-name">)[^<]*/, (_, a) => a + esc(site.name))
    .replace('<script src="/shared/home.js">', () => `<script>window.HOME_START = ${data};</script>\n<script src="/shared/home.js">`);
}

module.exports = { homePage, landingPage };
