// Everything the admin panel shows, in one answer.
const store = require("../storage");
const kie = require("../kie");
const costs = require("../kie/costs");
const extra = require("../kie/extra");
const { now, modelOf } = require("../lib/util");
const { settings } = require("./settings");
const { DEFAULT_SITE, DEFAULT_CATALOG, REAL_NAMES } = require("./catalog");
const { DEFAULT_HOME } = require("../../public/shared/home");
const { publicUser } = require("./users");
const { getRates } = require("../../public/shared/models");

async function snapshot() {
  const [users, videos, topups, auditList, s, k, sales, periods] = await Promise.all([
    store.allUsers(), store.recentVideos(500), store.topups(), store.audit(500), settings(true), store.getJSON("kie"), store.sales(), store.allPeriods(),
  ]);
  const orders = await require("./payments").recentOrders(300); // payments sent for review (no screenshots here)
  const coupons = await require("./coupons").allCoupons(); // admin → Payments → Coupons (uses are counted from orders in the page)
  const money = require("./money"), [payments, fx, beat] = await Promise.all([money.allPayments(), money.fx(), require("./beatAccount").status()]); // admin → Money
  const apiKeys = (await require("./apiKeys").allKeys()).map(require("./apiKeys").adminView); // admin → API keys (never the keys themselves)
  const withCredits = Object.keys(periods), usage = await store.usage(withCredits.map((id) => periods[id].id)), t = now();
  const creditsOf = Object.fromEntries(withCredits.map((id, i) => {
    const p = periods[id], { used, cost } = usage[i], expired = p.endsAt != null && t >= p.endsAt;
    return [id, { ...p, used, cost, expired, left: expired ? 0 : Math.max(0, p.credits - used) }];
  }));
  return {
    users: users.filter((u) => u.status !== "removed").map((u) => ({ ...publicUser(u), credits: creditsOf[u.id] || null })),
    removed: Object.fromEntries(users.filter((u) => u.status === "removed").map((u) => [u.id, u.name])),
    defaults: { site: DEFAULT_SITE, catalog: DEFAULT_CATALOG, home: DEFAULT_HOME }, realNames: REAL_NAMES,
    videos: videos.map((v) => ({ ...v, model: modelOf(v), kie: { ...v.kie, raw: undefined } })),
    topups, sales, payments, fx, beat, orders, coupons, apiKeys, audit: auditList, settings: { ...s, rates: getRates() }, minRates: costs.allMinRates(), unitCosts: costs.allUnitCosts(),
    // the extra models: what each accepts (for the admin page) and, admin only, real name and today's BeatAPI price
    extras: extra.DEFS, extraInfo: extra.adminInfo(), pricesAt: extra.lastRefresh(),
    // no key yet: no balance (an older saved number would belong to another account)
    kie: kie.configured() ? k || { balance: 0, checkedAt: null } : { balance: 0, checkedAt: null, noKey: true },
    server: { store: store.kind, kie: kie.configured() ? (kie.isMock() ? "mock" : "configured") : "missing", kieKeyEnd: kie.keyEnd() },
    serverNow: now(), // the admin panel uses this, not the admin computer's own clock
  };
}

module.exports = { snapshot };
