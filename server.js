// ─────────────────────────────────────────────────────────────
//  Studio server — AI video and images (BeatAPI) paid with customer credits,
//  with full tracking and an admin API. Serves ONLY the ./public folder.
//
//  Env vars:
//    BEATAPI_API_KEY          BeatAPI key ("mock" = simulated, for local tests)
//    ADMIN_PASSWORD           admin panel password
//    SESSION_SECRET           long random string (signs login cookies)
//    UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN   storage (else memory)
//    PORT                     set by Render
// ─────────────────────────────────────────────────────────────
try { require("dotenv").config(); } catch {}
const app = require("./src/app");
const store = require("./src/storage");
const kie = require("./src/kie");
const { PORT } = require("./src/config");
const { refreshBalance, startBalanceChecks } = require("./src/services/balance");
const { startTracker } = require("./src/services/tracker");
const { scheduleExpiry } = require("./src/services/expiry");
const { loadKieKey } = require("./src/services/kieKey");

loadKieKey().catch((e) => console.error("[kie key]", e.message)).then(() => app.listen(PORT, () => {
  console.log(`Studio running on http://localhost:${PORT} · store: ${store.kind} · api: ${kie.configured() ? (kie.isMock() ? "MOCK" : "configured") : "MISSING"}`);
  if (!process.env.ADMIN_PASSWORD) console.warn("⚠ ADMIN_PASSWORD not set — the admin panel is locked");
  refreshBalance().catch((e) => console.error("[balance]", e.message));
  startBalanceChecks();
  require("./src/services/beatAccount").startTopupSync(); // BeatAPI top-ups, if the account token is saved
  startTracker();
  scheduleExpiry().catch((e) => console.error("[expiry]", e.message));
  setInterval(() => loadKieKey().catch(() => {}), 60000).unref(); // only does something if the first try failed
  // BeatAPI's prices for the extra models: read now and every 30 minutes (free, no key needed)
  const extra = require("./src/kie/extra");
  extra.refreshPrices().catch(() => {});
  setInterval(() => extra.refreshPrices().catch(() => {}), 30 * 60000).unref();
}));
