// Coupons (admin → Payments → Coupons). A customer types a code at checkout and gets a lower price
// or extra credits on a pack. Stored on their own key ("coupons"), not inside settings, so saving
// settings never touches them. Uses are counted from the orders that carry the code (rejected ones
// don't count), so there is no separate counter to drift.
const store = require("../storage");
const { httpErr } = require("../lib/http");
const { now } = require("../lib/util");

const TYPES = {
  percent: "% off the price",
  bonus: "% extra credits",
  credits: "extra credits",
};
const norm = (c) => String(c ?? "").trim().toUpperCase().replace(/\s+/g, "");
const txt = (x, max) => String(x ?? "").trim().slice(0, max);

async function allCoupons() { return (await store.getJSON("coupons")) || []; }
async function saveCoupons(list) { await store.setJSON("coupons", list); }

// What the owner may save. No business rules beyond what makes a coupon readable:
// any code, any value the type can mean (a price can't go below 0).
function cleanCoupon(b, list, editing) {
  const code = norm(b?.code);
  if (!/^[A-Z0-9_-]{2,30}$/.test(code)) throw httpErr(400, "Code: 2 to 30 letters, numbers, - or _ (no spaces)");
  if (list.some((c) => c.code === code && c.code !== editing)) throw httpErr(400, `There is already a coupon ${code}`);
  const type = String(b?.type || "");
  if (!TYPES[type]) throw httpErr(400, "Pick what the coupon gives");
  const value = Number(b?.value);
  if (!Number.isFinite(value) || value <= 0) throw httpErr(400, "Enter how much the coupon gives (more than 0)");
  if (type === "percent" && value > 100) throw httpErr(400, "A discount can't be more than 100%");
  if (type === "credits" && !Number.isInteger(value)) throw httpErr(400, "Extra credits must be a whole number");
  const maxUses = b?.maxUses === "" || b?.maxUses == null ? null : Number(b.maxUses);
  if (maxUses != null && !(Number.isInteger(maxUses) && maxUses >= 1)) throw httpErr(400, "Total uses: a whole number, or empty for no limit");
  const endsAt = b?.endsAt === "" || b?.endsAt == null ? null : Number(b.endsAt);
  if (endsAt != null && !Number.isFinite(endsAt)) throw httpErr(400, "Pick a valid last day");
  return {
    code, name: txt(b?.name, 80), type, value: Math.round(value * 100) / 100,
    packs: Array.isArray(b?.packs) ? [...new Set(b.packs.map((p) => txt(p, 200)).filter(Boolean))] : [], // empty = every pack
    maxUses, oncePerCustomer: !!b?.oncePerCustomer, endsAt, on: b?.on == null ? true : !!b.on,
  };
}

// How many orders used each code (waiting or approved)
function usesFrom(orders) {
  const n = {};
  for (const o of orders) if (o.coupon?.code && o.status !== "rejected") n[o.coupon.code] = (n[o.coupon.code] || 0) + 1;
  return n;
}

// The short line customers see, e.g. "20% off" / "+25% extra credits" / "+500 extra credits"
const offerText = (c) => c.type === "percent" ? `${c.value}% off` : c.type === "bonus" ? `+${c.value}% extra credits` : `+${c.value.toLocaleString("en-US")} extra credits`;

// The pack with the coupon applied: price per currency and credits.
// Local prices (LKR / INR) round to whole rupees; cents = true keeps 2 decimals (USD).
function apply(c, plan, value, cents = false) {
  const credits = c.type === "bonus" ? Math.round(plan.credits * (1 + c.value / 100)) : c.type === "credits" ? plan.credits + c.value : plan.credits;
  const pay = value == null || value === "" ? value : c.type === "percent" ? Math.max(0, cents ? Math.round(Number(value) * (100 - c.value)) / 100 : Math.round(Number(value) * (100 - c.value) / 100)) : Number(value);
  return { credits, value: pay };
}

// Can this customer use this code on this pack? Returns the coupon, or throws a message for the customer.
async function check(code, { userId, planName }) {
  const c = (await allCoupons()).find((x) => x.code === norm(code));
  if (!c || !c.on) throw httpErr(400, "This coupon code isn't valid");
  if (c.endsAt != null && now() > c.endsAt) throw httpErr(400, "This coupon has expired");
  if (c.packs.length && !c.packs.includes(planName)) throw httpErr(400, `This coupon works only on: ${c.packs.join(", ")}`);
  const orders = await require("./payments").recentOrders(5000);
  if (c.maxUses != null && (usesFrom(orders)[c.code] || 0) >= c.maxUses) throw httpErr(400, "This coupon has been fully used");
  if (c.oncePerCustomer && orders.some((o) => o.userId === userId && o.coupon?.code === c.code && o.status !== "rejected")) throw httpErr(400, "You've already used this coupon");
  return c;
}

module.exports = { TYPES, norm, allCoupons, saveCoupons, cleanCoupon, usesFrom, offerText, apply, check };
