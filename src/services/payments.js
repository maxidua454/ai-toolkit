// Paying by bank transfer or UPI: the owner's payment details (admin → Payments), local prices per pack,
// and the orders customers send with a screenshot of their payment. The owner checks each order and
// adds the credits by hand. Payment details live only in the database, never in the code.
const store = require("../storage");
const { cmd, pipe, P } = store;

const parse = (s) => { try { return s == null ? null : JSON.parse(s); } catch { return null; } };
const txt = (x, max = 300) => String(x ?? "").trim().slice(0, max);

const DEFAULT_PAYMENTS = {
  lk: { on: false, bank: "", accountName: "", accountNumber: "", branch: "", note: "" },
  in: { on: false, upiId: "", payeeName: "", bank: "", accountName: "", accountNumber: "", ifsc: "", note: "", qrAt: null },
  other: { on: false, whatsapp: "", note: "" },
  prices: {}, // pack name → { lkr, inr } (empty = not set)
};
const FIELDS = { lk: ["bank", "accountName", "accountNumber", "branch", "note"], in: ["upiId", "payeeName", "bank", "accountName", "accountNumber", "ifsc", "note"], other: ["whatsapp", "note"] };

const full = (p) => ({
  lk: { ...DEFAULT_PAYMENTS.lk, ...(p?.lk || {}) }, in: { ...DEFAULT_PAYMENTS.in, ...(p?.in || {}) },
  other: { ...DEFAULT_PAYMENTS.other, ...(p?.other || {}) }, prices: { ...(p?.prices || {}) },
});
const money = (x) => { if (x === "" || x == null) return ""; const n = Number(String(x).replace(/[^\d.]/g, "")); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : ""; };
// What the owner may save: texts trimmed, switches true/false, prices positive numbers or empty.
function cleanPayments(b, cur) {
  const out = full(cur);
  if (!b || typeof b !== "object") return out;
  for (const k of ["lk", "in", "other"]) {
    if (!b[k]) continue;
    if (b[k].on != null) out[k].on = !!b[k].on;
    for (const f of FIELDS[k]) if (b[k][f] != null) out[k][f] = txt(b[k][f], f === "note" ? 1000 : 200);
  }
  if (b.prices && typeof b.prices === "object") {
    out.prices = {};
    for (const [name, p] of Object.entries(b.prices).slice(0, 50)) out.prices[txt(name, 200)] = { lkr: money(p?.lkr), inr: money(p?.inr) };
  }
  return out;
}

// ── QR code image for UPI (one picture, set in admin)
const QR_TYPES = ["image/png", "image/jpeg", "image/webp"];
async function saveQr(mime, buf) { await cmd("SET", P + "payqr", JSON.stringify({ mime, data: buf.toString("base64") })); }
async function getQr() { return parse(await cmd("GET", P + "payqr")); }
async function removeQr() { await cmd("DEL", P + "payqr"); }

// ── Orders: muse:order:<id> JSON · zset muse:orders · zset muse:uorders:<uid> · muse:orderproof:<id> the screenshot
async function saveOrder(o, proof) {
  const c = [["SET", P + "order:" + o.id, JSON.stringify(o)]];
  if (proof) c.push(["SET", P + "orderproof:" + o.id, JSON.stringify(proof)], ["ZADD", P + "orders", o.at, o.id], ["ZADD", P + "uorders:" + o.userId, o.at, o.id]);
  return pipe(c);
}
async function getOrder(id) { return parse(await cmd("GET", P + "order:" + id)); }
async function getProof(id) { return parse(await cmd("GET", P + "orderproof:" + id)); }
async function byIds(ids) { if (!ids.length) return []; return ((await cmd("MGET", ...ids.map((id) => P + "order:" + id))) || []).map(parse).filter(Boolean); }
async function recentOrders(n = 500) { return byIds((await cmd("ZREVRANGE", P + "orders", 0, n - 1)) || []); }
async function userOrders(uid, n = 50) { return byIds((await cmd("ZREVRANGE", P + "uorders:" + uid, 0, n - 1)) || []); }

// What a customer sees of their own order (no internal notes beyond the reason given to them)
const customerView = (o) => ({ id: o.id, at: o.at, plan: o.plan.name, credits: o.plan.credits, amount: o.amount, method: o.method, reference: o.reference, status: o.status, reviewedAt: o.reviewedAt, reason: o.status === "rejected" ? o.note : "", coupon: o.coupon ? { code: o.coupon.code, offer: o.coupon.offer } : null });

// The payment page for a signed-in customer: packs with their local prices, and only the methods switched on.
function payInfo(s, user) {
  const p = full(s.payments), plans = (s.home?.plans || []).filter((x) => x.name);
  const num = (x) => Number(String(x ?? "").replace(/[^\d]/g, "")) || 0;
  const m = {};
  if (p.lk.on) m.lk = Object.fromEntries(FIELDS.lk.map((f) => [f, p.lk[f]]));
  if (p.in.on) m.in = { ...Object.fromEntries(FIELDS.in.map((f) => [f, p.in[f]])), qr: !!p.in.qrAt, qrAt: p.in.qrAt };
  if (p.other.on && p.other.whatsapp) m.other = { whatsapp: p.other.whatsapp, note: p.other.note };
  return {
    plans: plans.map((x) => ({ name: x.name, price: x.price, credits: num(x.credits), badge: x.badge || "", lkr: p.prices[x.name]?.lkr || "", inr: p.prices[x.name]?.inr || "" })),
    methods: m, email: user.email, whatsapp: user.whatsapp || "", siteName: s.site?.name || "",
  };
}

module.exports = { DEFAULT_PAYMENTS, cleanPayments, full, QR_TYPES, saveQr, getQr, removeQr, saveOrder, getOrder, getProof, recentOrders, userOrders, customerView, payInfo };
