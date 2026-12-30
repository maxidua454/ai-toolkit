// Admin API. Everything except signing in needs the admin cookie.
const router = require("express").Router();
const { wrap, httpErr, setCookie, rateLimit } = require("../../lib/http");
const { makeToken } = require("../../lib/security");
const { requireAdmin } = require("../../middleware/auth");
const { adminVersion, checkAdminPassword } = require("../../services/access");
const { tellPages } = require("../../services/live");
const { scheduleExpiry } = require("../../services/expiry");
const { snapshot } = require("../../services/overview");

router.post("/login", wrap(async (req, res) => {
  rateLimit("admin:" + (req.ip || ""), 8);
  if (!process.env.ADMIN_PASSWORD) throw httpErr(503, "ADMIN_PASSWORD is not set on the server");
  if (!(await checkAdminPassword(String(req.body?.password || "")))) throw httpErr(401, "Wrong password");
  setCookie(res, req, "studio_admin", makeToken({ r: "admin", v: await adminVersion() }, 7), 7);
  res.json({ ok: true });
}));
router.post("/logout", (req, res) => { setCookie(res, req, "studio_admin", "", 0); res.json({ ok: true }); });

router.use(requireAdmin);
router.use((req, res, next) => { // every saved change reaches open customer pages at once
  if (req.method !== "GET") res.on("finish", () => { if (res.statusCode < 400) { tellPages(); scheduleExpiry().catch((e) => console.error("[expiry]", e.message)); } });
  next();
});
router.get("/snapshot", wrap(async (req, res) => {
  const extra = require("../../kie/extra");
  if (Date.now() - extra.lastRefresh() > 10 * 60000) extra.refreshPrices().catch(() => {}); // keep BeatAPI's prices fresh while the admin is looking
  res.json(await snapshot());
}));
// Read BeatAPI's prices again right now (admin → Models → Refresh prices)
router.post("/prices/refresh", wrap(async (req, res) => { await require("../../kie/extra").refreshPrices(); res.json(await snapshot()); }));
router.use(require("./users"));
router.use(require("./credits"));
router.use(require("./videos"));
router.use(require("./settings"));
router.use(require("./access"));
router.use(require("./analytics"));
router.use(require("./payments"));
router.use(require("./apikeys"));
router.use(require("./coupons"));
router.use(require("./money"));

module.exports = router;
