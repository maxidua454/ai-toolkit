// Customers paying for a pack: the payment details, the UPI QR code, sending an order with a
// screenshot of the payment, and their own orders. The owner checks each one in admin → Payments.
const router = require("express").Router();
const crypto = require("crypto");
const { wrap, httpErr, rateLimit } = require("../lib/http");
const { now } = require("../lib/util");
const { requireUser } = require("../middleware/auth");
const { settings } = require("../services/settings");
const { changeUser } = require("../services/users");
const { audit } = require("../services/audit");
const pay = require("../services/payments");
const coupons = require("../services/coupons");

const PROOF_TYPES = ["image/jpeg", "image/png", "image/webp"], PROOF_MAX = 2_500_000; // bytes, after the page shrinks the picture
const MAX_PENDING = 5;
// A WhatsApp number: digits with an optional + in front, 8 to 15 digits
const phone = (x) => { const s = String(x ?? "").trim().replace(/[\s()-]/g, ""); return /^\+?\d{8,15}$/.test(s) ? s : null; };

router.get("/pay/info", requireUser, wrap(async (req, res) => res.json(pay.payInfo(await settings(), req.user))));

router.get("/pay/qr", requireUser, wrap(async (req, res) => {
  const s = await settings(), q = pay.full(s.payments).in.on ? await pay.getQr() : null;
  if (!q) throw httpErr(404, "No QR code");
  res.set("Cache-Control", "private, max-age=300").type(q.mime).send(Buffer.from(q.data, "base64"));
}));

router.get("/pay/orders", requireUser, wrap(async (req, res) => {
  res.json({ items: (await pay.userOrders(req.user.id)).map(pay.customerView) });
}));

// Check a coupon code on a pack: what it gives, before paying
router.post("/pay/coupon", requireUser, wrap(async (req, res) => {
  rateLimit("paycoupon:" + req.user.id, 30); // guesses
  const b = req.body || {}, info = pay.payInfo(await settings(), req.user);
  const plan = info.plans.find((p) => p.name === String(b.plan || ""));
  if (!plan) throw httpErr(400, "Pick a pack");
  const c = await coupons.check(b.code, { userId: req.user.id, planName: plan.name });
  const usdNum = Number(String(plan.price || "").replace(/[^\d.]/g, "")) || null;
  const usd = usdNum == null ? null : coupons.apply(c, plan, usdNum, true).value;
  res.json({
    code: c.code, name: c.name, offer: coupons.offerText(c), type: c.type,
    credits: coupons.apply(c, plan, null).credits,
    lkr: plan.lkr ? coupons.apply(c, plan, plan.lkr).value : "", inr: plan.inr ? coupons.apply(c, plan, plan.inr).value : "",
    usd: usd == null ? "" : "$" + usd.toFixed(2).replace(/\.00$/, ""),
  });
}));

// A new order: the pack, how they paid, their WhatsApp number and the screenshot (a data: URL)
router.post("/pay/orders", requireUser, wrap(async (req, res) => {
  rateLimit("paytry:" + req.user.id, 40); // tries, mistakes included
  const b = req.body || {}, s = await settings(), info = pay.payInfo(s, req.user);
  const plan = info.plans.find((p) => p.name === String(b.plan || ""));
  if (!plan) throw httpErr(400, "Pick a pack");
  const method = String(b.method || "");
  if (!["lk", "in"].includes(method) || !info.methods[method]) throw httpErr(400, "Pick how you paid");
  const currency = method === "lk" ? "LKR" : "INR", listValue = method === "lk" ? plan.lkr : plan.inr;
  if (!listValue) throw httpErr(400, `This pack has no ${currency} price yet. Please contact us`);
  // a coupon: checked again here (never trusted from the page), then applied to the price / credits
  const c = String(b.coupon || "").trim() ? await coupons.check(b.coupon, { userId: req.user.id, planName: plan.name }) : null;
  const got = c ? coupons.apply(c, plan, listValue) : { credits: plan.credits, value: listValue };
  const value = got.value;
  const whatsapp = phone(b.whatsapp);
  if (!whatsapp) throw httpErr(400, "Enter your WhatsApp number with the country code, e.g. +94 77 123 4567");
  const m = String(b.proof || "").match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m || !PROOF_TYPES.includes(m[1])) throw httpErr(400, "Add a screenshot of your payment (JPG, PNG or WebP)");
  const buf = Buffer.from(m[2], "base64");
  if (!buf.length || buf.length > PROOF_MAX) throw httpErr(413, "The screenshot is too large. Please send a smaller picture");
  const mine = await pay.userOrders(req.user.id);
  if (mine.filter((o) => o.status === "pending").length >= MAX_PENDING) throw httpErr(429, "You already have several payments waiting for review. We'll check them soon");

  rateLimit("payorder:" + req.user.id, 10); // payments actually sent, per 10 minutes
  const o = {
    id: "ord_" + crypto.randomBytes(6).toString("hex"), at: now(), userId: req.user.id, name: req.user.name, email: req.user.email, whatsapp,
    plan: { name: plan.name, price: plan.price, credits: got.credits, ...(c ? { listCredits: plan.credits } : {}) }, method, amount: { currency, value, ...(c ? { list: listValue } : {}) },
    ...(c ? { coupon: { code: c.code, name: c.name, type: c.type, value: c.value, offer: coupons.offerText(c) } } : {}),
    reference: String(b.reference || "").trim().slice(0, 80), customerNote: String(b.note || "").trim().slice(0, 500),
    status: "pending", reviewedAt: null, note: "",
  };
  await pay.saveOrder(o, { mime: m[1], data: m[2], size: buf.length });
  if (whatsapp !== req.user.whatsapp) await changeUser(req.user.id, (u) => { u.whatsapp = whatsapp; });
  await audit("payments", "Payment sent for review", req.user.name, `${plan.name} · ${currency} ${value.toLocaleString("en-US")} · ${method === "lk" ? "Sri Lanka bank" : "India UPI/bank"}${c ? ` · coupon ${c.code}` : ""}${o.reference ? ` · ref ${o.reference}` : ""}`);
  res.json({ ok: true, order: pay.customerView(o) });
}));

// Their WhatsApp number (Settings)
router.put("/me/whatsapp", requireUser, wrap(async (req, res) => {
  const w = String(req.body?.whatsapp ?? "").trim() === "" ? "" : phone(req.body?.whatsapp);
  if (w == null) throw httpErr(400, "Enter your WhatsApp number with the country code, e.g. +94 77 123 4567");
  await changeUser(req.user.id, (u) => { u.whatsapp = w; });
  res.json({ ok: true, whatsapp: w });
}));

module.exports = router;
