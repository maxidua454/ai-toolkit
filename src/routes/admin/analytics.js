// Admin: the Analytics page and one customer's full profile.
const router = require("express").Router();
const store = require("../../storage");
const { wrap, httpErr } = require("../../lib/http");
const { modelOf } = require("../../lib/util");
const { report, customer } = require("../../services/analytics");

router.get("/analytics", wrap(async (req, res) => res.json(await report({ days: Number(req.query.days), tz: Number(req.query.tz) }))));

// Everything about one customer: every generation with its prompt, sign-ins, purchases
router.get("/users/:id/profile", wrap(async (req, res) => {
  const u = await store.getUser(req.params.id);
  if (!u || u.status === "removed") throw httpErr(404, "Unknown user");
  const [videos, sales, extra] = await Promise.all([store.userVideos(u.id, 1000), store.sales(), customer(u.id)]);
  res.json({
    ...extra,
    sales: sales.filter((s) => s.userId === u.id),
    videos: videos.map((v) => ({ id: v.id, model: modelOf(v), status: v.status, prompt: v.prompt, credits: v.credits || 0, quality: v.quality, duration: v.duration, ratio: v.ratio, requestedAt: v.timestamps.requestedAt, apiCredits: v.kie?.creditsConsumed || 0, givenBack: !!v.givenBack })),
  });
}));

module.exports = router;
