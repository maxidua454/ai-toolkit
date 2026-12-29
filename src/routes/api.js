// The public API (/api/v1) for customers who connect their own platform. Docs: /docs (public/docs.html).
// Every request carries an API key the owner made in admin → API keys. A key belongs to one customer
// account: generations made with it use that account's credits, prices and models, exactly as in the
// studio (the same createGeneration). Never sent: provider names, provider links, our costs.
const router = require("express").Router();
const store = require("../storage");
const { wrap, httpErr, rateLimit } = require("../lib/http");
const { isActive, modelOf, now } = require("../lib/util");
const { settings } = require("../services/settings");
const { creditState } = require("../services/credits");
const { userView } = require("../services/views");
const { forPage } = require("../services/catalog");
const { findKey } = require("../services/apiKeys");
const { hide, mediaOn } = require("../lib/mediaLinks");
const { receiveUpload } = require("./uploads");
const { createGeneration, readyFile } = require("./videos");
const { MODELS, quote, getRates } = require("../../public/shared/models");

// API answers are never cached and can be called from any server
router.use((req, res, next) => { res.set("Cache-Control", "no-store"); next(); });

// ── The key: "Authorization: Bearer gai_live_…" (or "X-API-Key: gai_live_…")
const perMinute = new Map();
router.use((req, res, next) => checkKey(req, res).then(next, (err) => res.status(err.status || 500).json({ error: err.status ? err.message : "Server error" })));
async function checkKey(req, res) {
  const h = String(req.headers.authorization || ""), sent = (h.match(/^Bearer\s+(\S+)$/i) || [])[1] || String(req.headers["x-api-key"] || "").trim();
  if (!sent) throw httpErr(401, "Missing API key. Send it as: Authorization: Bearer YOUR_KEY");
  const k = await findKey(sent);
  if (!k) { rateLimit("apibad:" + (req.ip || ""), 30); throw httpErr(401, "Invalid API key"); }
  if (k.status !== "active") throw httpErr(403, "This API key is paused. Please contact us");
  const u = await store.getUser(k.userId);
  if (!u || u.status === "removed") throw httpErr(403, "This API key's account no longer exists");
  // 120 requests a minute per key: enough for any platform, stops a runaway loop
  const t = now(), list = (perMinute.get(k.id) || []).filter((x) => t - x < 60000);
  if (list.length >= (Number(process.env.API_PER_MINUTE) || 120)) { res.set("Retry-After", "30"); throw httpErr(429, "Too many requests. Please slow down and try again in a minute"); }
  list.push(t); perMinute.set(k.id, list);
  req.user = u; req.apiKey = k;
}

// ── Qualities by the name customers see in the studio (the owner's label, e.g. "1080p"), never our
// internal id. If two qualities of a model had the same label, the internal id keeps them apart.
function shownQ(M, id) {
  const q = M?.qualities.find((x) => x.id === id); if (!q) return id;
  const label = q.label || q.id;
  return M.qualities.filter((x) => (x.label || x.id) === label).length > 1 ? q.id : label;
}
const realQ = (M, name) => M?.qualities.find((q) => shownQ(M, q.id) === String(name))?.id;

// ── What a model accepts and costs, in our credits
function modelView(M) {
  const qualities = M.qualities.filter((q) => !q.off && q.rate != null).map((q) => ({ id: shownQ(M, q.id), credits: q.rate, ...(q.flat ? { per: "generation" } : {}) }));
  // video: per second, or one price per video when every quality is flat (e.g. a fixed-length model)
  const per = M.kind === "image" ? "image" : M.kind === "audio" ? (M.unit === "1k" ? "1000_characters" : "generation") : qualities.length && qualities.every((q) => q.per === "generation") ? "generation" : "second";
  const L = M.limits || {};
  return {
    id: M.id, name: M.name, type: M.kind, description: M.about || "",
    pricing: {
      unit: per, qualities,
      ...(M.kind === "image" && M.perImage ? { per_reference_image: M.perImage } : {}),
      ...(M.billInputVideo ? { reference_video_seconds_billed: true } : {}),
      ...(M.duration?.longFrom ? { long_video: { from_seconds: M.duration.longFrom, times: M.duration.longTimes } } : {}),
    },
    default_quality: shownQ(M, M.defaultQuality),
    ratios: (M.ratios || []).map((r) => r.value), default_ratio: M.defaultRatio || null,
    duration: M.duration ? (M.duration.fixed ? { fixed: M.duration.max } : { min: M.duration.min, max: M.duration.max, default: M.duration.default }) : null,
    prompt: { min: M.promptMin, max: M.promptMax },
    references: {
      images: L.images || 0, videos: L.videos || 0, audios: L.audios || 0, ...(L.total ? { total: L.total } : {}),
      ...(M.needsImage ? { image_required: true } : {}),
      ...(L.videoTotalSeconds && L.videos ? { video_total_seconds: L.videoTotalSeconds } : {}),
    },
    ...(M.transparent ? { transparent_background: true } : {}),
    ...(M.canContinue ? { can_continue: true } : {}),
    ...(M.options ? { options: M.options.map((o) => ({ id: o.id, type: o.type, label: o.label, ...(o.choices ? { choices: o.choices.map((c) => c[0]) } : {}), ...(o.type === "slider" ? { min: 0, max: 100 } : {}), ...(o.min != null ? { min: o.min } : {}), ...(o.max != null ? { max: o.max } : {}), ...(o.hint ? { hint: o.hint } : {}) })) } : {}),
  };
}
async function liveModels() {
  const s = await settings(), page = forPage(s, getRates());
  return page.models.filter((id) => MODELS[id]).map((id) => modelView(MODELS[id]));
}

// ── One generation as the API shows it
function apiView(v, s, req) {
  const u = userView(v, s), status = isActive(v) ? (v.status === "generating" ? "processing" : "queued") : v.status;
  const file = u.videoUrl ? (mediaOn() ? u.videoUrl : `${req.protocol}://${req.get("host")}/api/v1/generations/${v.id}/file`) : null;
  return {
    id: v.id, status, model: modelOf(v), type: u.kind, prompt: v.prompt,
    quality: shownQ(MODELS[modelOf(v)], u.quality), ratio: v.ratio || null, duration: v.duration > 0 ? v.duration : null,
    credits: v.credits ?? 0, refunded: status === "failed",
    output_url: file, expires_at: u.expiresAt, expired: u.expired,
    error: u.error, created_at: v.timestamps.requestedAt, completed_at: v.timestamps.completedAt || v.timestamps.failedAt || null,
    estimated_seconds: v.typicalSeconds || null,
  };
}
// The API's names → the studio's
function toStudio(b) {
  const r = b.references || {}, M = Object.hasOwn(MODELS, String(b.model)) ? MODELS[b.model] : null;
  return {
    // quality by the name customers see; "-" = not one of its qualities (refused)
    model: b.model, prompt: b.prompt, quality: b.quality == null ? undefined : realQ(M, b.quality) ?? "-", ratio: b.ratio, duration: b.duration, background: b.background,
    references: { images: r.images, videos: r.videos, audios: r.audios },
    requestKey: b.request_key, previousVideoId: b.previous_generation_id, credits: b.expected_credits, options: b.options,
  };
}

router.get("/models", wrap(async (req, res) => { res.json({ models: await liveModels() }); }));

router.get("/balance", wrap(async (req, res) => {
  const period = await store.getPeriod(req.user.id), c = period ? await creditState(req.user.id, period) : null;
  res.json({ credits_left: c ? c.left : 0, credits_total: c ? c.credits : 0, credits_used: c ? c.used : 0, expires_at: c && period.endsAt ? period.endsAt : null });
}));

// The price before making it (same rules as a generation, nothing is started)
router.post("/quote", wrap(async (req, res) => {
  await settings();
  const b = req.body || {}, M = MODELS[b.model];
  if (!M || !(await liveModels()).some((m) => m.id === b.model)) throw httpErr(400, "Unknown model. See GET /api/v1/models");
  const quality = b.quality == null ? M.defaultQuality : realQ(M, b.quality);
  if (!M.qualities.some((q) => q.id === quality && !q.off)) throw httpErr(400, "This quality isn't available");
  let duration = 0;
  if (M.duration) duration = M.duration.fixed ? M.duration.max : Math.min(M.duration.max, Math.max(M.duration.min, Math.round(Number(b.duration ?? M.duration.default)) || M.duration.default));
  const imgs = Array.isArray(b.references?.images) ? b.references.images.length : Number(b.reference_images) || 0;
  const secs = Array.isArray(b.reference_video_seconds) ? b.reference_video_seconds.map(Number).filter((x) => x > 0) : [];
  let p;
  try { p = quote({ model: M.id, quality, duration, images: imgs, videoSeconds: secs, chars: String(b.prompt || "").length }); } catch (e) { throw httpErr(400, e.message); }
  res.json({ model: M.id, quality: shownQ(M, quality), duration: M.duration ? duration : null, credits: p.credits });
}));

// A reference file (image, video or audio): raw bytes, Content-Type = the file's type, ?kind=image|video|audio
router.post("/uploads", wrap(async (req, res) => {
  const { url, kind, seconds } = await receiveUpload(req, req.user.id);
  res.json({ url: hide(url), kind, seconds, expires_in_hours: 24 });
}));

router.post("/generations", wrap(async (req, res) => {
  const b = req.body;
  if (!b || typeof b !== "object" || Array.isArray(b)) throw httpErr(400, "Send a JSON body. See /docs");
  if (!b.model) throw httpErr(400, "model is required. See GET /api/v1/models");
  const { v, s, fresh } = await createGeneration(req.user, toStudio(b), { apiKeyId: req.apiKey.id });
  if (fresh && v.status === "failed") return res.status(v.kie.failCode === "402" ? 503 : 502).json({ error: v.kie.failCode === "402" ? "The service is busy right now. No credits were used" : "Couldn't start it. No credits were used", generation: apiView(v, s, req) });
  res.status(fresh ? 201 : 200).json(apiView(v, s, req));
}));

router.get("/generations", wrap(async (req, res) => {
  const s = await settings(), limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const list = (await store.userVideos(req.user.id, 300)).filter((v) => !v.deletedByUser && (req.query.all === "1" || v.apiKeyId === req.apiKey.id));
  res.json({ generations: list.slice(0, limit).map((v) => apiView(v, s, req)) });
}));

router.get("/generations/:id", wrap(async (req, res) => {
  const v = await store.getVideo(String(req.params.id));
  if (!v || v.userId !== req.user.id || v.deletedByUser) throw httpErr(404, "Not found");
  res.json(apiView(v, await settings(), req));
}));

// The finished file, sent by this server (used when output_url points here)
router.get("/generations/:id/file", wrap(async (req, res) => {
  const v = await readyFile(req);
  let up;
  try { up = await fetch(v.videoUrl, { headers: req.headers.range ? { range: req.headers.range } : {}, signal: AbortSignal.timeout(30000) }); } catch { up = null; }
  if (!up?.ok || !up.body) throw httpErr(502, "Not available right now. Please try again");
  res.status(up.status);
  for (const k of ["content-type", "content-length", "content-range", "accept-ranges"]) { const x = up.headers.get(k); if (x) res.set(k, x); }
  require("stream").Readable.fromWeb(up.body).on("error", () => res.destroy()).pipe(res);
}));

router.use((req, res) => res.status(404).json({ error: "Not found. See /docs" }));

module.exports = router;
module.exports.modelView = modelView; // for checks
module.exports.liveModels = liveModels; // the public price list on /docs (src/app.js)
