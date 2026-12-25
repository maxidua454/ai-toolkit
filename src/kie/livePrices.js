// BeatAPI's prices as they are right now, read from its public model pages (no key needed, nothing spent).
// Used for the extra models: what they cost us (admin → Models) and what a generation is expected to cost.
// If BeatAPI can't be reached, the price saved in extra-models.js is used instead.
const { isMock } = require("./client");

const API = "https://api.beatapi.io/v1/capabilities/inspect";
const prices = new Map(); // model name at BeatAPI → { tiers: { tierId: usd }, at }
let lastRun = 0, running = null;

async function readOne(api) {
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "studio-server/1.0" }, body: JSON.stringify({ reference: "model:" + api }), signal: AbortSignal.timeout(20000) });
  const d = (await r.json())?.data;
  const tiers = d?.pricing?.tiers;
  if (!Array.isArray(tiers)) throw new Error("no prices for " + api);
  // Some models also charge a little for each reference image the customer uploads ("surcharges").
  const ref = (t) => Number((t.surcharges || []).find((s) => s.unit === "reference_image")?.price_usd);
  prices.set(api, { tiers: Object.fromEntries(tiers.map((t) => [t.id, Number(t.price_usd)])), refs: Object.fromEntries(tiers.map((t) => [t.id, ref(t)])), at: Date.now() });
}

// Reads every model again, a few at a time. Several callers at once share one run.
function refresh(apis) {
  if (isMock() || !apis.length) return Promise.resolve();
  if (running) return running;
  running = (async () => {
    for (let i = 0; i < apis.length; i += 6) {
      await Promise.all(apis.slice(i, i + 6).map((a) => readOne(a).catch((e) => console.warn("[prices]", a, e.message))));
    }
    lastRun = Date.now();
  })().finally(() => { running = null; });
  return running;
}

// Today's price of one tier in dollars, or null when it hasn't been read (then the saved one is used).
const usd = (api, tier) => { const p = prices.get(api)?.tiers?.[tier]; return Number.isFinite(p) ? p : null; };
// Today's price of one reference image at that tier, or null when BeatAPI lists none / it hasn't been read.
const refUsd = (api, tier) => { const p = prices.get(api)?.refs?.[tier]; return Number.isFinite(p) ? p : null; };
const checkedAt = (api) => prices.get(api)?.at || null;
const lastRefresh = () => lastRun;

module.exports = { refresh, usd, refUsd, checkedAt, lastRefresh };
