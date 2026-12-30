// Money customers paid us, in any currency (INR, LKR or USD), one record per payment, so a
// customer who buys again simply gets another record. The owner adds, changes and deletes them in
// admin → Money; payments approved on the Payments page and amounts typed when giving credits are
// recorded here too. Dollars are worked out with the owner's fixed rates (1 USD = 100 INR by default).
const store = require("../storage");
const { httpErr } = require("../lib/http");
const { now, uid } = require("../lib/util");

const CURRENCIES = ["INR", "LKR", "USD"];
const DEFAULT_FX = { INR: 100, LKR: 360 }; // how many of each = 1 USD
const KEY = "money"; // hash muse:money  id → JSON

const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };
const round2 = (n) => Math.round(n * 100) / 100;

async function fx() { return { ...DEFAULT_FX, ...((await store.getJSON("fx")) || {}), USD: 1 }; }
async function saveFx(b) {
  const cur = await fx(), next = {};
  for (const c of ["INR", "LKR"]) {
    const v = b?.[c] == null || b[c] === "" ? cur[c] : Number(b[c]);
    if (!(v > 0 && v <= 1e6)) throw httpErr(400, `Enter how many ${c} make 1 USD`);
    next[c] = v;
  }
  await store.setJSON("fx", next);
  return { before: cur, after: { ...next, USD: 1 } };
}

// Amounts typed before this page existed were dollars only (the "Amount paid (USD)" box):
// they are copied here once, as USD payments, and can then be corrected like any other.
let migrated = false;
async function migrate() {
  if (migrated) return;
  if (!(await store.getJSON("moneyMigrated"))) {
    const sales = await store.sales(), c = [];
    for (const s of sales) if (Number(s.usd) > 0) c.push(["HSET", store.P + KEY, "m_" + s.id, JSON.stringify({ id: "m_" + s.id, at: s.at, userId: s.userId, currency: "USD", paid: Number(s.usd), discount: 0, credits: s.credits || 0, note: s.note || "", source: "grant" })]);
    if (c.length) await store.pipe(c);
    await store.setJSON("moneyMigrated", { at: now(), copied: c.length });
  }
  migrated = true;
}

async function allPayments() {
  await migrate();
  const flat = (await store.cmd("HGETALL", store.P + KEY)) || [], out = [];
  for (let i = 0; i < flat.length; i += 2) { const p = parse(flat[i + 1]); if (p) out.push(p); }
  return out.sort((a, b) => a.at - b.at);
}
async function getPayment(id) { await migrate(); return parse(await store.cmd("HGET", store.P + KEY, id)); }
async function savePayment(p) { await migrate(); await store.cmd("HSET", store.P + KEY, p.id, JSON.stringify(p)); return p; }
async function deletePayment(id) { await migrate(); return store.cmd("HDEL", store.P + KEY, id); }

// Checks a payment typed in the admin panel. `cur` = the record being changed (empty for a new one).
function readPayment(b, cur = {}) {
  const pick = (k) => (b?.[k] === undefined ? cur[k] : b[k]);
  const currency = String(pick("currency") || "INR").toUpperCase();
  if (!CURRENCIES.includes(currency)) throw httpErr(400, "Choose INR, LKR or USD");
  const paid = Number(pick("paid") ?? 0), discount = Number(pick("discount") || 0), credits = Number(pick("credits") || 0);
  // the dollar value on record (the pack's $ price, e.g. $4.99 for ₹500); empty = worked out with the rate
  const usdRaw = pick("usd"), usd = currency === "USD" || usdRaw == null || usdRaw === "" ? null : Number(usdRaw);
  if (usd != null && !(usd >= 0 && usd <= 1e7)) throw httpErr(400, "Enter the dollar value (or leave it empty)");
  if (!(paid >= 0 && paid <= 1e9)) throw httpErr(400, "Enter the amount paid (0 is fine)");
  if (!(discount >= 0 && discount <= 1e9)) throw httpErr(400, "Enter the discount (0 if none)");
  if (!(Number.isInteger(credits) && credits >= 0 && credits <= 1e6)) throw httpErr(400, "Enter the credits as a whole number (0 is fine)");
  let at = pick("at") == null || pick("at") === "" ? cur.at ?? now() : Number(pick("at"));
  if (!Number.isFinite(at) || at < Date.UTC(2024, 0, 1)) throw httpErr(400, "Choose a valid date");
  if (at > now() + 60000) throw httpErr(400, "The date can't be in the future");
  return { currency, paid: round2(paid), discount: round2(discount), usd: usd == null ? null : round2(usd), credits, at, note: String(pick("note") ?? "").trim().slice(0, 140) };
}

// Dollars actually received (the amount paid at the fixed rate). p.usd is only the pack's list price, kept for reference.
const usdOf = (p, fx) => (Number(p.paid) || 0) / (fx[p.currency] || 1);
// One payment in a customer's history. Nothing is recorded when nothing was paid and nothing was taken off.
async function record(userId, x, source, id = uid("m")) {
  if (!(x.paid > 0 || x.discount > 0)) return null;
  return savePayment({ id, at: x.at ?? now(), userId, currency: x.currency || "USD", paid: round2(x.paid), discount: round2(x.discount || 0), usd: x.usd == null ? null : round2(x.usd), credits: x.credits || 0, note: x.note || "", source });
}

// "₹4,500 (₹500 off)" for the activity log
const SIGN = { INR: "₹", LKR: "Rs ", USD: "$" };
const amountText = (p) => `${SIGN[p.currency]}${Number(p.paid).toLocaleString("en-US", { maximumFractionDigits: 2 })}${p.usd != null && p.currency !== "USD" ? `, list $${Number(p.usd).toFixed(2)}` : ""}${p.discount ? ` (${SIGN[p.currency]}${Number(p.discount).toLocaleString("en-US", { maximumFractionDigits: 2 })} off)` : ""}`;

module.exports = { usdOf, CURRENCIES, DEFAULT_FX, fx, saveFx, allPayments, getPayment, savePayment, deletePayment, readPayment, record, amountText };
