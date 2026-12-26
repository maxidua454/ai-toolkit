// Admin: prices, package defaults, models on/off and other settings.
const router = require("express").Router();
const costs = require("../../kie/costs");
const extra = require("../../kie/extra");
const { wrap, httpErr } = require("../../lib/http");
const { audit } = require("../../services/audit");
const { settings, saveSettings } = require("../../services/settings");
const { cleanSite, cleanCatalog } = require("../../services/catalog");
const { cleanHome } = require("../../../public/shared/home");
const { snapshot } = require("../../services/overview");
const { MODELS, getRates } = require("../../../public/shared/models");
const { UNITS, NEVER } = require("../../../public/shared/duration");

router.put("/settings", wrap(async (req, res) => {
  const cur = await settings(true), b = req.body || {};
  // Prices: any whole number >= 0. Below cost is allowed (it's your money); the admin page
  // still shows your margin so a loss-making price is visible, never hidden.
  const was = getRates(), rates = structuredClone(was);
  for (const m of Object.keys(was)) for (const k of Object.keys(was[m])) {
    const x = b.rates?.[m]?.[k]; if (x == null) continue;
    if (x === "" && extra.isExtra(m)) { rates[m][k] = null; continue; } // an extra model's price can be cleared again
    // whole numbers, except on a model that allows part credits (up to 2 decimals, e.g. 0.75)
    const n = Number(x), part = !!MODELS[m].fractional, okNum = part ? Number.isFinite(n) && Math.abs(n * 100 - Math.round(n * 100)) < 1e-6 : Number.isInteger(n);
    if (!okNum || n < 0 || n > 1000000) throw httpErr(400, `${MODELS[m].name} ${k === "image" ? "uploaded image" : k}: ${part ? "enter a number with up to 2 decimals (e.g. 0.75), 0 or more" : "enter a whole number, 0 or more"}`);
    rates[m][k] = part ? Math.round(n * 100) / 100 : n;
  }
  const next = {
    rates,
    site: cleanSite(b.site, cur.site),
    catalog: cleanCatalog(b.catalog, cur.catalog),
    home: cleanHome(b.home, cur.home),
    defaultModel: Object.hasOwn(MODELS, String(b.defaultModel)) ? b.defaultModel : cur.defaultModel,
    packageCredits: Math.max(1, parseInt(b.packageCredits ?? cur.packageCredits, 10) || cur.packageCredits),
    packageAmount: Math.max(1, parseInt(b.packageAmount ?? cur.packageAmount, 10) || cur.packageAmount),
    packageUnit: Object.hasOwn(UNITS, String(b.packageUnit)) || b.packageUnit === NEVER ? String(b.packageUnit) : cur.packageUnit,
    packageUsd: Math.max(0, Number(b.packageUsd ?? cur.packageUsd) || 0),
    modelsOff: Array.isArray(b.modelsOff) ? Object.keys(MODELS).filter((m) => b.modelsOff.includes(m)) : cur.modelsOff,
    // extra models the owner has switched on for customers (each needs its prices first, checked below)
    extraOn: Array.isArray(b.extraOn) ? extra.LIST.map((e) => e.id).filter((id) => b.extraOn.includes(id)) : (cur.extraOn || []),
    // the order of the customer's model list: known ids, each once
    modelOrder: Array.isArray(b.modelOrder) ? [...new Set(b.modelOrder.map(String))].filter((id) => Object.hasOwn(MODELS, id)) : (cur.modelOrder || []),
    // models left out of the home page's list of models (still usable in the studio)
    homeHidden: Array.isArray(b.homeHidden) ? [...new Set(b.homeHidden.map(String))].filter((id) => Object.hasOwn(MODELS, id)) : (cur.homeHidden || []),
    // payment details and local prices per pack (admin → Payments)
    payments: require("../../services/payments").cleanPayments(b.payments, cur.payments),
    paused: !!(b.paused ?? cur.paused),
    lowBalanceAlert: Math.max(0, parseInt(b.lowBalanceAlert ?? cur.lowBalanceAlert, 10) || 0),
    leadDays: Math.min(30, Math.max(0, parseInt(b.leadDays ?? cur.leadDays, 10) || 0)),
    autoRetries: Math.min(5, Math.max(0, Number.isInteger(Number(b.autoRetries ?? cur.autoRetries)) ? Number(b.autoRetries ?? cur.autoRetries) : cur.autoRetries)),
    keepMinutes: Math.min(14 * 24 * 60, Math.max(5, parseInt(b.keepMinutes ?? cur.keepMinutes, 10) || cur.keepMinutes)),
  };
  for (const id of next.extraOn) {
    const off = next.catalog[id]?.off || [], m = MODELS[id], r = rates[id];
    const missing = m.qualities.filter((q) => !off.includes(q.id) && r[q.id] == null).map((q) => q.id);
    if (m.hasImagePrice && r.image == null) missing.push("reference image");
    if (!m.qualities.some((q) => !off.includes(q.id))) throw httpErr(400, `${next.catalog[id].name}: switch on at least one quality first`);
    if (missing.length) throw httpErr(400, `${next.catalog[id].name}: set a price for ${missing.join(", ")} first (or switch that quality off), then show it to customers`);
  }
  const changes = Object.keys(next).filter((k) => !["rates", "site", "catalog", "home", "extraOn", "modelOrder", "homeHidden", "payments"].includes(k) && String(cur[k]) !== String(next[k])).map((k) => `${k}: ${cur[k]} → ${next[k]}`);
  const p = (x) => (x == null ? "not set" : x);
  for (const m of Object.keys(was)) for (const k of Object.keys(was[m])) if (was[m][k] !== rates[m][k]) changes.push(`${MODELS[m].name} ${k === "image" ? "uploaded image" : k} price: ${p(was[m][k])} → ${p(rates[m][k])}`);
  const name = (id) => next.catalog[id]?.name || id, wasOn = cur.extraOn || [];
  for (const id of next.extraOn) if (!wasOn.includes(id)) changes.push(`${name(id)} shown to customers`);
  for (const id of wasOn) if (!next.extraOn.includes(id)) changes.push(`${name(id)} hidden from customers`);
  const show = (x) => (Array.isArray(x) ? x.join(", ") : x && typeof x === "object" ? Object.entries(x).map(([q, l]) => `${q} = ${l}`).join(", ") : String(x ?? "")).slice(0, 80) || "(empty)";
  for (const k of Object.keys(next.site)) if (String(cur.site[k]) !== String(next.site[k])) changes.push(k === "ideas" ? "Example ideas changed" : `Website ${k}: ${show(cur.site[k])} → ${show(next.site[k])}`);
  for (const m of Object.keys(next.catalog)) for (const k of Object.keys(next.catalog[m])) if (show(cur.catalog[m][k]) !== show(next.catalog[m][k])) changes.push(`${cur.catalog[m].name} ${k === "off" ? "qualities off" : k}: ${show(cur.catalog[m][k])} → ${show(next.catalog[m][k])}`);
  if (JSON.stringify(cur.home) !== JSON.stringify(next.home)) changes.push("Home page changed");
  if (JSON.stringify(cur.modelOrder || []) !== JSON.stringify(next.modelOrder)) changes.push("Order of the customer's model list changed");
  if (JSON.stringify(cur.payments) !== JSON.stringify(next.payments)) changes.push("Payment details or local prices changed");
  const wasHid = cur.homeHidden || [];
  for (const id of next.homeHidden) if (!wasHid.includes(id)) changes.push(`${name(id)} left out of the home page list`);
  for (const id of wasHid) if (!next.homeHidden.includes(id)) changes.push(`${name(id)} back on the home page list`);
  await saveSettings(next);
  if (changes.length) await audit("settings", "Settings changed", "Settings", changes.join(" · "));
  res.json(await snapshot());
}));

module.exports = router;
