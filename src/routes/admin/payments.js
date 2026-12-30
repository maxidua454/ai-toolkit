// Admin → Payments: look at a payment screenshot, mark an order checked (approved) or rejected,
// and set the UPI QR code picture. Credits are added by hand on the Users page.
const router = require("express").Router();
const { wrap, httpErr } = require("../../lib/http");
const { now } = require("../../lib/util");
const { audit } = require("../../services/audit");
const { settings, saveSettings } = require("../../services/settings");
const { snapshot } = require("../../services/overview");
const pay = require("../../services/payments");
const money = require("../../services/money");

router.get("/orders/:id/proof", wrap(async (req, res) => {
  const p = await pay.getProof(String(req.params.id));
  if (!p) throw httpErr(404, "No screenshot");
  res.set("Cache-Control", "private, max-age=3600").type(p.mime).send(Buffer.from(p.data, "base64"));
}));

const WORD = { approved: "approved", rejected: "rejected", pending: "set back to waiting" };
router.post("/orders/:id/review", wrap(async (req, res) => {
  const o = await pay.getOrder(String(req.params.id));
  if (!o) throw httpErr(404, "Order not found");
  const status = String(req.body?.status || ""), note = String(req.body?.note ?? "").trim().slice(0, 500);
  if (!WORD[status]) throw httpErr(400, "Unknown status");
  if (status === "rejected" && !note) throw httpErr(400, "Write a short reason: the customer sees it");
  o.status = status; o.note = status === "pending" ? "" : note; o.reviewedAt = status === "pending" ? null : now();
  await pay.saveOrder(o);
  // An approved order is a payment in the customer's history (one per order, whatever is clicked)
  if (status === "approved") await money.record(o.userId, { at: o.at, currency: o.amount.currency, paid: Number(o.amount.value) || 0, discount: Math.max(0, (Number(o.amount.list) || 0) - (Number(o.amount.value) || 0)), credits: Number(o.plan.credits) || 0, usd: Number(String(o.plan.price || "").replace(/[^\d.]/g, "")) || null, note: `${o.plan.name} pack${o.coupon ? ` · coupon ${o.coupon.code}` : ""}` }, "order", "m_" + o.id);
  else await money.deletePayment("m_" + o.id);
  await audit("payments", `Payment ${WORD[status]}`, o.name, `${o.plan.name} · ${o.amount.currency} ${Number(o.amount.value).toLocaleString("en-US")}${note ? ` · “${note}”` : ""}`);
  res.json(await snapshot());
}));

// The UPI QR code: raw image body (PNG, JPG or WebP, up to 3 MB); DELETE removes it
router.post("/payments/qr", wrap(async (req, res) => {
  const mime = String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
  if (!pay.QR_TYPES.includes(mime)) throw httpErr(415, "Use a PNG, JPG or WebP picture");
  const chunks = []; let size = 0;
  await new Promise((resolve, reject) => {
    req.on("data", (c) => { size += c.length; if (size > 3_000_000) { reject(httpErr(413, "The picture is too large (3 MB max)")); req.destroy(); } else chunks.push(c); });
    req.on("end", resolve); req.on("error", reject);
  });
  if (!size) throw httpErr(400, "No picture");
  await pay.saveQr(mime, Buffer.concat(chunks));
  const s = await settings(true), p = pay.full(s.payments); p.in.qrAt = now();
  await saveSettings({ ...s, payments: p });
  await audit("payments", "UPI QR code changed", "Payments", "");
  res.json(await snapshot());
}));
router.delete("/payments/qr", wrap(async (req, res) => {
  await pay.removeQr();
  const s = await settings(true), p = pay.full(s.payments); p.in.qrAt = null;
  await saveSettings({ ...s, payments: p });
  await audit("payments", "UPI QR code removed", "Payments", "");
  res.json(await snapshot());
}));
router.get("/payments/qr", wrap(async (req, res) => {
  const q = await pay.getQr();
  if (!q) throw httpErr(404, "No QR code");
  res.set("Cache-Control", "no-cache").type(q.mime).send(Buffer.from(q.data, "base64"));
}));

module.exports = router;
