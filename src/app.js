// Puts the website together: pages first, then the API.
const express = require("express");
require("./kie/extra"); // the extra BeatAPI models join the list before anything uses it
const { PUBLIC } = require("./config");
const { homePage, landingPage, SITE_URL } = require("./services/page");
const { cookie } = require("./lib/http");
const { readToken } = require("./lib/security");
const analytics = require("./services/analytics");

const send = (page, status) => (req, res, next) => page(req).then((html) => res.status(status).set("Cache-Control", "no-cache").type("html").send(html)).catch(next);
// A signed-in customer opening the home page goes straight to their studio ("/?home" shows it anyway).
const signedIn = (req) => readToken(cookie(req, "studio_user"))?.r === "user";
const studio = (status) => send((req) => homePage(signedIn(req)), status), home = (status) => send(landingPage, status);
// For search engines: index the home page, not the studio, the admin or the API.
const robots = `User-agent: *\nAllow: /$\nDisallow: /app\nDisallow: /admin\nDisallow: /api\nSitemap: ${SITE_URL}/sitemap.xml\n`;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE_URL}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url></urlset>\n`;

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");

// a payment order carries a screenshot of the payment: a larger limit for that one request
app.use("/api/pay/orders", express.json({ limit: "4mb" }));
app.use(express.json({ limit: "200kb" }));
app.use((req, res, next) => { res.set("X-Content-Type-Options", "nosniff"); res.set("Referrer-Policy", "same-origin"); next(); });
app.get("/", (req, res, next) => {
  if (signedIn(req) && !("home" in req.query)) return res.redirect(302, "/app");
  analytics.pageView(req, res, "home"); home(200)(req, res, next);
});
app.get("/app", (req, res, next) => { analytics.pageView(req, res, signedIn(req) ? "studio" : "signin"); studio(200)(req, res, next); });
// Small signals from the home page for the admin's Analytics page (e.g. "saw the prices")
app.post("/api/t", (req, res) => { analytics.event(req, res, String(req.query.e || "")); res.status(204).end(); });
app.get(["/app/", "/index.html"], (req, res) => res.redirect(301, "/app"));
app.get("/home.html", (req, res) => res.redirect(301, "/"));
app.get("/robots.txt", (req, res) => res.type("text/plain").send(robots));
// API documentation for customers who connect their own platform (src/routes/api.js)
app.get("/docs", (req, res) => res.set("Cache-Control", "no-cache").sendFile(require("path").join(PUBLIC, "docs.html")));
app.get("/sitemap.xml", (req, res) => res.type("application/xml").send(sitemap));
app.use(express.static(PUBLIC, {
  index: "index.html", // for /admin/ ("/" is the home page above)
  setHeaders: (res, file) => { if (/\.(html|js|css)$/.test(file)) res.set("Cache-Control", "no-cache"); },
}));

// The public "Models & prices" table on /docs: the same models, names and credit prices customers see (no key needed)
app.get("/api/docs/models", (req, res, next) => require("./routes/api").liveModels().then((models) => res.set("Cache-Control", "no-store").json({ models })).catch(next));
app.use("/api/v1", require("./routes/api")); // the public API (API key, not the sign-in cookie)
app.use("/api", require("./routes/health"));
app.use("/api", require("./routes/account"));
app.use("/api", require("./routes/uploads"));
app.use("/api", require("./routes/videos"));
app.use("/api", require("./routes/payments"));
app.use("/api/admin", require("./routes/admin"));

app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
app.get("/admin", (req, res) => res.redirect("/admin/"));
app.use(home(404));
// A request body that isn't valid JSON: say so in JSON (API users read this), not as a web page
app.use((err, req, res, next) => {
  if (!req.path.startsWith("/api/")) return next(err);
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "The request body isn't valid JSON" });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "The request is too large" });
  console.error("[api]", req.method, req.path, err.message);
  res.status(500).json({ error: "Server error" });
});

module.exports = app;
