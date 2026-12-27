// Admin → Payments → Coupons: make, change, switch on/off and delete coupon codes.
const router = require("express").Router();
const { wrap, httpErr } = require("../../lib/http");
const { audit } = require("../../services/audit");
const { snapshot } = require("../../services/overview");
const C = require("../../services/coupons");

const describe = (c) => `${C.offerText(c)}${c.packs.length ? ` · packs: ${c.packs.join(", ")}` : ""}${c.maxUses ? ` · max ${c.maxUses} uses` : ""}${c.oncePerCustomer ? " · once per customer" : ""}${c.endsAt ? ` · until ${new Date(c.endsAt).toISOString().slice(0, 10)}` : ""}`;

// New coupon, or change one (body.editing = its current code)
router.post("/coupons", wrap(async (req, res) => {
  const list = await C.allCoupons(), editing = req.body?.editing ? C.norm(req.body.editing) : null;
  if (editing && !list.some((c) => c.code === editing)) throw httpErr(404, "Coupon not found");
  const c = C.cleanCoupon(req.body, list, editing);
  const next = editing ? list.map((x) => (x.code === editing ? { ...c, createdAt: x.createdAt } : x)) : [...list, { ...c, createdAt: Date.now() }];
  await C.saveCoupons(next);
  await audit("payments", editing ? "Coupon changed" : "Coupon made", c.code, describe(c));
  res.json(await snapshot());
}));

router.post("/coupons/:code/on", wrap(async (req, res) => {
  const list = await C.allCoupons(), code = C.norm(req.params.code), c = list.find((x) => x.code === code);
  if (!c) throw httpErr(404, "Coupon not found");
  c.on = !!req.body?.on;
  await C.saveCoupons(list);
  await audit("payments", c.on ? "Coupon switched on" : "Coupon switched off", c.code, "");
  res.json(await snapshot());
}));

router.delete("/coupons/:code", wrap(async (req, res) => {
  const list = await C.allCoupons(), code = C.norm(req.params.code);
  if (!list.some((x) => x.code === code)) throw httpErr(404, "Coupon not found");
  await C.saveCoupons(list.filter((x) => x.code !== code));
  await audit("payments", "Coupon deleted", code, "Orders that used it keep their record");
  res.json(await snapshot());
}));

module.exports = router;
