// The BeatAPI account itself (not the generation key): a read-only personal access token (nap_…)
// lets the site read every top-up the owner paid on BeatAPI, so admin → API credits and Money
// show them without typing. The token is saved sealed in the database (never in GitHub);
// BEATAPI_PERSONAL_TOKEN on Render works too. "mock" = simulated, for local tests.
const store = require("../storage");
const { httpErr } = require("../lib/http");
const { now } = require("../lib/util");
const { seal, unseal } = require("../lib/security");
const { call, toUnits, ApiError } = require("../kie/client");

let saved; // undefined = not read yet
async function token() {
  if (saved === undefined) { const s = await store.getJSON("beatToken"); saved = (s && unseal(s.sealed)) || null; }
  return saved || (process.env.BEATAPI_PERSONAL_TOKEN || "").trim() || null;
}
// only while the whole site runs simulated (BEATAPI_API_KEY=mock), and only for test tokens
const isMock = (t) => (process.env.BEATAPI_API_KEY || "").trim() === "mock" && /^(mock|nap_mock)/.test(t || "");

// What a simulated account answers (tests and local screenshots)
const MOCK_PAYMENTS = [
  { id: "9001", order_no: "ORD-MOCK-1", status: "paid", amount_paid: 10, currency: "USD", credits: 10, payment_method: "stripe", created_at: 1798300000, paid_at: 1798300030 },
  { id: "9002", order_no: "ORD-MOCK-2", status: "paid", amount_paid: 30, currency: "USD", credits: 30, payment_method: "stripe", created_at: 1798629000, paid_at: 1798629040 },
];

// Every paid top-up, newest first (BeatAPI pages of 100; 10 pages is far more than enough)
async function payments(t) {
  if (isMock(t)) return MOCK_PAYMENTS;
  const out = []; let cursor = null;
  for (let page = 0; page < 10; page++) {
    const q = new URLSearchParams({ status: "paid", limit: "100", ...(cursor ? { cursor } : {}) });
    const d = await call("GET", "/v1/account/payments?" + q, undefined, t);
    out.push(...(d?.data || []));
    if (!d?.has_more || !d.next_cursor) break;
    cursor = d.next_cursor;
  }
  return out;
}

// Adds top-ups BeatAPI knows about and we don't (same id → never twice). Returns how many were new.
let state = { at: null, error: null, added: 0 };
async function syncTopups() {
  const t = await token();
  if (!t) return 0;
  try {
    const list = await payments(t), have = new Set((await store.topups()).map((x) => x.id)), fresh = [];
    for (const p of list) {
      if (p.status !== "paid" || have.has("bp_" + p.id)) continue;
      fresh.push({ id: "bp_" + p.id, at: (Number(p.paid_at || p.created_at) || 0) * 1000, credits: toUnits(p.credits), usd: Number(p.amount_paid) || 0, currency: p.currency || "USD",
        note: [p.payment_method, p.order_no].filter(Boolean).join(" · "), source: "beatapi" });
    }
    fresh.sort((a, b) => a.at - b.at);
    for (const x of fresh) await store.addTopup(x);
    state = { at: now(), error: null, added: fresh.length };
    return fresh.length;
  } catch (e) {
    state = { at: now(), error: e instanceof ApiError && [401, 403].includes(e.httpStatus) ? "BeatAPI refused the token (removed, expired, or missing the wallet:read permission)" : "Couldn't reach BeatAPI", added: 0 };
    throw e;
  }
}

async function setToken(t) {
  if (!/^nap_[\w-]{10,200}$/.test(t)) throw httpErr(400, "That doesn't look like a personal access token. It starts with nap_");
  try { await payments(t); }
  catch (e) { throw httpErr(400, e instanceof ApiError && [401, 403].includes(e.httpStatus) ? "BeatAPI doesn't accept this token. Make sure it has the wallet:read permission" : "Couldn't check the token with BeatAPI. Nothing was changed; try again"); }
  await store.setJSON("beatToken", { sealed: seal(t) });
  saved = t;
}
async function removeToken() { await store.setJSON("beatToken", null); saved = null; }

// For the admin panel: is it connected, and how did the last check go (never the token)
async function status() { const t = await token(); return { connected: !!t, end: t ? t.slice(-4) : null, lastSync: state.at, error: state.error, added: state.added }; }

const startTopupSync = () => {
  syncTopups().catch((e) => console.error("[topups]", e.message));
  setInterval(() => syncTopups().catch((e) => console.error("[topups]", e.message)), 10 * 60000).unref();
};

module.exports = { syncTopups, setToken, removeToken, status, startTopupSync };
