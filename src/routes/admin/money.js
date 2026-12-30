// Admin → Money: every payment customers made (add, change, delete), the exchange rates, and the
// BeatAPI account token that brings in top-ups by itself.
const router = require("express").Router();
const store = require("../../storage");
const { wrap, httpErr } = require("../../lib/http");
const { uid } = require("../../lib/util");
const { audit } = require("../../services/audit");
const { snapshot } = require("../../services/overview");
const { giveCredits } = require("../../services/credits");
const { recheckTopup } = require("../../services/topup");
const { isEnded } = require("../../../public/shared/duration");
const money = require("../../services/money");
const beat = require("../../services/beatAccount");

const nameOf = async (id) => (await store.getUser(id))?.name || "Removed customer";

// A new payment. With addCredits, its credits go to the customer now: added to the credits they
// have (nothing lost), or as new credits with no time limit if they have none running.
router.post("/money", wrap(async (req, res) => {
  const u = await store.getUser(String(req.body?.userId || "")); if (!u) throw httpErr(400, "Choose the customer");
  const x = money.readPayment(req.body);
  if (!(x.paid > 0 || x.discount > 0)) throw httpErr(400, "Enter the amount paid");
  if (!(await store.claim("money:" + u.id, 10))) throw httpErr(409, "Already being saved");
  try {
    if (req.body?.addCredits && x.credits > 0) {
      const p = await store.getPeriod(u.id);
      if (p && !isEnded(p.endsAt, Date.now())) {
        const [{ used }] = await store.usage([p.id]), left = Math.max(0, p.credits - used);
        await store.holdCredits(p.id, uid("adj"), -x.credits);
        await audit("allowance", "Credits added", u.name, `${left} → ${left + x.credits} credits · paid ${money.amountText(x)}`);
      } else await giveCredits(u, { credits: x.credits, span: { never: true }, note: x.note }); // the payment is saved just below
      recheckTopup();
    }
    await money.record(u.id, x, "manual");
    await audit("payments", "Payment added", u.name, `${money.amountText(x)}${x.credits ? ` · ${x.credits.toLocaleString("en-US")} credits${req.body?.addCredits ? " added" : ""}` : ""}${x.note ? ` · “${x.note}”` : ""}`);
  } finally { await store.unclaim("money:" + u.id).catch(() => {}); }
  res.json(await snapshot());
}));

// Correct a payment (amount, currency, discount, date, note, credits on record). Customer credits don't change.
router.put("/money/:id", wrap(async (req, res) => {
  const cur = await money.getPayment(String(req.params.id)); if (!cur) throw httpErr(404, "Payment not found");
  const x = money.readPayment(req.body, cur);
  if (!(x.paid > 0 || x.discount > 0)) throw httpErr(400, "Enter the amount paid, or delete this payment");
  await money.savePayment({ ...cur, ...x, editedAt: Date.now() });
  await audit("payments", "Payment changed", await nameOf(cur.userId), `${money.amountText(cur)} → ${money.amountText(x)}`);
  res.json(await snapshot());
}));

// Delete a payment that was wrong (free credits typed as paid, say). Customer credits don't change.
router.delete("/money/:id", wrap(async (req, res) => {
  const cur = await money.getPayment(String(req.params.id)); if (!cur) throw httpErr(404, "Payment not found");
  await money.deletePayment(cur.id);
  await audit("payments", "Payment deleted", await nameOf(cur.userId), money.amountText(cur));
  res.json(await snapshot());
}));

// 1 USD = ? INR / LKR (fixed by the owner)
router.post("/money/fx", wrap(async (req, res) => {
  const { before, after } = await money.saveFx(req.body);
  await audit("settings", "Exchange rates changed", "Money", `1 USD = ${before.INR} → ${after.INR} INR · ${before.LKR} → ${after.LKR} LKR`);
  res.json(await snapshot());
}));

// The BeatAPI personal access token (read-only): connect, check now, remove
router.post("/beat-token", wrap(async (req, res) => {
  await beat.setToken(String(req.body?.token || "").trim());
  const added = await beat.syncTopups().catch(() => 0); await beat.checkUsage();
  await audit("settings", "BeatAPI account connected", "BeatAPI", `Top-ups are read automatically${added ? ` · ${added} found` : ""}`);
  res.json(await snapshot());
}));
router.post("/beat-token/sync", wrap(async (req, res) => {
  try { await beat.syncTopups(); await beat.checkUsage(); } catch { throw httpErr(502, (await beat.status()).error || "Couldn't reach BeatAPI"); }
  res.json(await snapshot());
}));
router.delete("/beat-token", wrap(async (req, res) => {
  await beat.removeToken(); await beat.checkUsage();
  await audit("settings", "BeatAPI account disconnected", "BeatAPI", "Top-ups are no longer read automatically");
  res.json(await snapshot());
}));

module.exports = router;
