// Admin → API keys: make a key for a customer (shown once), pause, resume or delete it.
const router = require("express").Router();
const store = require("../../storage");
const { wrap, httpErr } = require("../../lib/http");
const { audit } = require("../../services/audit");
const { snapshot } = require("../../services/overview");
const keys = require("../../services/apiKeys");

router.post("/apikeys", wrap(async (req, res) => {
  const u = await store.getUser(String(req.body?.userId || ""));
  if (!u || u.status === "removed") throw httpErr(400, "Pick a customer");
  const name = String(req.body?.name || "").replace(/\s+/g, " ").trim().slice(0, 80) || "API key";
  const { key, record } = await keys.createKey(u.id, name);
  await audit("api", "API key created", u.name, `${name} · ${keys.adminView(record).shown}`);
  res.json({ key, id: record.id, snapshot: await snapshot() }); // the only time the full key is sent
}));

router.post("/apikeys/:id", wrap(async (req, res) => {
  const k = await keys.getKey(String(req.params.id));
  if (!k) throw httpErr(404, "Key not found");
  const status = req.body?.status;
  if (!["active", "paused"].includes(status)) throw httpErr(400, "Unknown status");
  k.status = status;
  await keys.saveKey(k);
  const u = await store.getUser(k.userId);
  await audit("api", status === "paused" ? "API key paused" : "API key resumed", u?.name || k.userId, `${k.name} · ${keys.adminView(k).shown}`);
  res.json(await snapshot());
}));

router.delete("/apikeys/:id", wrap(async (req, res) => {
  const k = await keys.getKey(String(req.params.id));
  if (!k) throw httpErr(404, "Key not found");
  await keys.deleteKey(k);
  const u = await store.getUser(k.userId);
  await audit("api", "API key deleted", u?.name || k.userId, `${k.name} · ${keys.adminView(k).shown}`);
  res.json(await snapshot());
}));

module.exports = router;
