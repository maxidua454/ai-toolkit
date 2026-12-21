// Puts the website together: pages first, then the API.
const express = require("express");
const { PUBLIC } = require("./config");
const { homePage, landingPage } = require("./services/page");
const { cookie } = require("./lib/http");
const { readToken } = require("./lib/security");

const send = (page, status) => (req, res, next) => page().then((html) => res.status(status).set("Cache-Control", "no-cache").type("html").send(html)).catch(next);
const studio = (status) => send(homePage, status), home = (status) => send(landingPage, status);
// A signed-in customer opening the home page goes straight to their studio ("/?home" shows it anyway).
const signedIn = (req) => readToken(cookie(req, "studio_user"))?.r === "user";

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(express.json({ limit: "200kb" }));
app.use((req, res, next) => { res.set("X-Content-Type-Options", "nosniff"); res.set("Referrer-Policy", "same-origin"); next(); });
app.get("/", (req, res, next) => (signedIn(req) && !("home" in req.query) ? res.redirect(302, "/app") : home(200)(req, res, next)));
app.get("/app", studio(200));
app.get(["/app/", "/index.html"], (req, res) => res.redirect(301, "/app"));
app.get("/home.html", (req, res) => res.redirect(301, "/"));
app.use(express.static(PUBLIC, {
  index: "index.html", // for /admin/ ("/" is the home page above)
  setHeaders: (res, file) => { if (/\.(html|js|css)$/.test(file)) res.set("Cache-Control", "no-cache"); },
}));

app.use("/api", require("./routes/health"));
app.use("/api", require("./routes/account"));
app.use("/api", require("./routes/uploads"));
app.use("/api", require("./routes/videos"));
app.use("/api/admin", require("./routes/admin"));

app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
app.get("/admin", (req, res) => res.redirect("/admin/"));
app.use(home(404));

module.exports = app;
