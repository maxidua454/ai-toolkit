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

// credits left in a period right now
const creditsOfRaw = (p, u, t) => { const expired = p.endsAt != null && t >= p.endsAt; return { left: expired ? 0 : Math.max(0, p.credits - u.used) }; };

async function snapshot() {
  const [users, videos, topups, auditList, s, k, sales, periods] = await Promise.all([
    store.allUsers(), store.recentVideos(500), store.topups(), store.audit(500), settings(true), store.getJSON("kie"), store.sales(), store.allPeriods(),
  ]);
  const orders = await require("./payments").recentOrders(300); // payments sent for review (no screenshots here)
  const coupons = await require("./coupons").allCoupons(); // admin → Payments → Coupons (uses are counted from orders in the page)
  const money = require("./money"), [payments, fx, beat, log] = await Promise.all([money.allPayments(), money.fx(), require("./beatAccount").status(), require("./audit").moneyLog()]); // admin → Money
  // Credits summary (admin → Money): every credit ever given, per customer, from every period
  // (each grant is a sale with its period): given (incl. added later), used, removed by the admin,
  // ended unused (renewed over, ended or run out of time) and still left now.
  const allPids = [...new Set(sales.filter((x) => x.periodId).map((x) => x.periodId))], pu = allPids.length ? await store.usage(allPids) : [];
  const curPid = Object.fromEntries(Object.entries(periods).map(([uid, p]) => [p.id, uid])), creditSummary = {};
  allPids.forEach((pid, i) => {
    const sale = sales.find((x) => x.periodId === pid), uid = sale.userId, u = pu[i], cur = curPid[pid] ? creditsOfRaw(periods[curPid[pid]], u, now()) : null;
    const given = (cur ? periods[curPid[pid]].credits : sale.credits) + u.added, left = cur ? cur.left : 0;
    const cs = (creditSummary[uid] ||= { given: 0, used: 0, removed: 0, ended: 0, left: 0 });
    cs.given += given; cs.used += u.spent; cs.removed += u.removed; cs.left += left; cs.ended += Math.max(0, given - u.spent - u.removed - left);
  });
  // activity: the newest 500 changes, plus EVERY credit / payment / top-up change ever (kept forever)
  const ids = new Set(auditList.map((a) => a.id)), fullAudit = [...auditList, ...log.filter((a) => !ids.has(a.id))].sort((a, b) => b.at - a.at);
  const apiKeys = (await require("./apiKeys").allKeys()).map(require("./apiKeys").adminView); // admin → API keys (never the keys themselves)
  const withCredits = Object.keys(periods), usage = await store.usage(withCredits.map((id) => periods[id].id)), t = now();
  const creditsOf = Object.fromEntries(withCredits.map((id, i) => {
    const p = periods[id], { used, cost, spent, changed } = usage[i], expired = p.endsAt != null && t >= p.endsAt;
    // credits = everything given in this period (incl. credits added later), used = what generations took
    return [id, { ...p, granted: p.credits, credits: Math.max(0, p.credits - changed), used: spent, cost, expired, left: expired ? 0 : Math.max(0, p.credits - used) }];
  }));
  return {
    users: users.filter((u) => u.status !== "removed").map((u) => ({ ...publicUser(u), credits: creditsOf[u.id] || null })),
    removed: Object.fromEntries(users.filter((u) => u.status === "removed").map((u) => [u.id, u.name])),
    defaults: { site: DEFAULT_SITE, catalog: DEFAULT_CATALOG, home: DEFAULT_HOME }, realNames: REAL_NAMES,
    videos: videos.map((v) => ({ ...v, model: modelOf(v), kie: { ...v.kie, raw: undefined } })),
    topups, sales, payments, creditSummary, fx, beat, orders, coupons, apiKeys, audit: fullAudit, settings: { ...s, rates: getRates() }, minRates: costs.allMinRates(), unitCosts: costs.allUnitCosts(),
    // the extra models: what each accepts (for the admin page) and, admin only, real name and today's BeatAPI price
    extras: extra.DEFS, extraInfo: extra.adminInfo(), pricesAt: extra.lastRefresh(),
    // no key yet: no balance (an older saved number would belong to another account)
    kie: kie.configured() ? k || { balance: 0, checkedAt: null } : { balance: 0, checkedAt: null, noKey: true },
    server: { store: store.kind, kie: kie.configured() ? (kie.isMock() ? "mock" : "configured") : "missing", kieKeyEnd: kie.keyEnd() },
    serverNow: now(), // the admin panel uses this, not the admin computer's own clock
  };
}

module.exports = { snapshot };
