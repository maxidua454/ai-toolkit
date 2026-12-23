// Visitor, sign-up and studio numbers for the admin Analytics page.
// Everything is counted per hour (UTC), so the admin sees days in their own time zone.
// Unique visitors use Redis HyperLogLog: a few KB per hour, however many people visit.
// Bots, link previews and the admin's own visits are not counted.
const crypto = require("crypto");
const store = require("../storage");
const { now } = require("../lib/util");
const { cookie } = require("../lib/http");
const { readToken } = require("../lib/security");

const { cmd, pipe, P } = store;
const HOUR = 3600000, DAY = 86400000, KEEP_S = 400 * 86400;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|curl|wget|python|node-fetch|axios|go-http|headless|lighthouse|pingdom|uptime|monitor|^Render|^node$/i;
const EVENTS = ["pricing", "start"]; // saw the prices · pressed "Get started" or a pack
const hourId = (ms) => new Date(ms).toISOString().slice(0, 13); // "2026-12-23T14"
const clean = (s, n = 40) => String(s || "").replace(/[^\w .+-]/g, "").trim().slice(0, n);

const skip = (req) => {
  const ua = String(req.headers["user-agent"] || "");
  return !ua || BOT.test(ua) || readToken(cookie(req, "studio_admin"))?.r === "admin";
};
// One random id per browser (first-party cookie, 1 year). Nothing personal is in it.
function visitor(req, res) {
  let id = cookie(req, "gv");
  if (!/^[\w-]{16,32}$/.test(id || "")) {
    id = crypto.randomBytes(12).toString("base64url");
    res.append("Set-Cookie", `gv=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${365 * 86400}${req.secure ? "; Secure" : ""}`);
  }
  return id;
}
// Commands that add 1 to some counters in this hour's row
function bump(metrics, t = now()) {
  const h = hourId(t), key = P + "an:d:" + h.slice(0, 10), hh = h.slice(11);
  return [...metrics.map((m) => ["HINCRBY", key, `${hh}|${m}`, 1]), ["EXPIRE", key, KEEP_S]];
}
const seenBy = (set, id, t = now()) => { const k = P + `an:${set}:` + hourId(t); return [["PFADD", k, id], ["EXPIRE", k, KEEP_S]]; };
const quiet = (p) => p.catch((e) => console.error("[analytics]", e.message)); // never slows or breaks a page

// A page was opened: "home", "signin" or "studio"
function pageView(req, res, page) {
  if (req.method !== "GET" || skip(req)) return;
  const id = visitor(req, res), c = [...seenBy("u", id), ...bump(["pv", "pv." + page])];
  if (page !== "studio" && "signup" in req.query) {
    c.push(...seenBy("e:start", id));
    const pack = clean(req.query.pack, 30);
    if (pack) c.push(...bump(["pack." + pack]));
  }
  quiet(pipe(c));
}
// Small signals from the home page (e.g. the prices came into view)
function event(req, res, name) {
  if (!EVENTS.includes(name) || skip(req)) return;
  quiet(pipe([...seenBy("e:" + name, visitor(req, res)), ...bump(["ev." + name])]));
}
// Studio use, counted once each: a generation started, or failed (credits returned)
const generation = (model, failed = false) => quiet(pipe(bump([(failed ? "fail." : "gen.") + clean(model)])));

// Customers: when they were last active and how they signed in
const lastWrite = new Map();
function seen(uid) {
  const t = now();
  if (t - (lastWrite.get(uid) || 0) < 5 * 60000) return;
  lastWrite.set(uid, t);
  quiet(cmd("HSET", P + "an:seen", uid, t));
}
function device(ua = "") {
  const os = /Windows/.test(ua) ? "Windows" : /iPhone|iPad|iPod/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Mac OS/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "Other";
  const br = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Other";
  return { device: `${br} on ${os}`, phone: /Mobi|iPhone|Android.*Mobile/.test(ua) };
}
function signIn(req, uid, how) {
  seen(uid);
  const k = P + "an:logins:" + uid, row = JSON.stringify({ at: now(), how, ...device(String(req.headers["user-agent"] || "")) });
  quiet(pipe([["LPUSH", k, row], ["LTRIM", k, 0, 49]]));
}
async function customer(uid) {
  const [logins, last] = await pipe([["LRANGE", P + "an:logins:" + uid, 0, 49], ["HGET", P + "an:seen", uid]]);
  return { logins: (logins || []).map((s) => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean), lastSeen: Number(last) || null };
}

// The numbers for one period. days: 1 (today, by hour), 7, 30 or 90. tz: the admin's offset from UTC in minutes.
async function report({ days = 7, tz = 0 } = {}) {
  days = [1, 7, 30, 90].includes(days) ? days : 7;
  tz = Math.max(-840, Math.min(840, Math.round(tz) || 0)) * 60000;
  const t = now(), todayStart = Math.floor((t + tz) / DAY) * DAY - tz, from = todayStart - (days - 1) * DAY;
  const step = days === 1 ? HOUR : DAY, count = days === 1 ? 24 : days;
  const rows = Array.from({ length: count }, (_, i) => ({ t: from + i * step, views: 0, visitors: 0, home: 0, signin: 0, studio: 0, signups: 0, gens: 0, fails: 0 }));
  const hours = []; for (let h = Math.floor(from / HOUR) * HOUR; h <= t; h += HOUR) hours.push(h);
  const ids = (list, set) => list.map((h) => P + `an:${set}:` + hourId(h));
  const dates = [...new Set(hours.map((h) => hourId(h).slice(0, 10)))];
  const rowHours = rows.map((r) => hours.filter((h) => h >= r.t && h < r.t + step));
  const pf = (keys) => (keys.length ? ["PFCOUNT", ...keys] : ["PING"]);
  const res = await pipe([
    ...dates.map((d) => ["HGETALL", P + "an:d:" + d]),
    ...rowHours.map((hs) => pf(ids(hs, "u"))),
    pf(ids(hours, "u")), ...EVENTS.map((e) => pf(ids(hours, "e:" + e))),
  ]);
  const num = (x) => (typeof x === "number" ? x : 0);
  rowHours.forEach((_, i) => { rows[i].visitors = num(res[dates.length + i]); });
  const [visitors, pricing, start] = res.slice(dates.length + rows.length).map(num);

  const tools = {}, packs = {}, pages = { home: 0, signin: 0, studio: 0 }, byHour = Array.from({ length: 24 }, () => ({ views: 0, gens: 0 }));
  dates.forEach((d, di) => {
    const flat = res[di] || [];
    for (let i = 0; i < flat.length; i += 2) {
      const [hh, metric] = flat[i].split("|"), at = Date.parse(`${d}T${hh}:00:00Z`), n = Number(flat[i + 1]) || 0;
      if (at < from || at > t) continue;
      const r = rows[Math.floor((at - from) / step)], localHour = new Date(at + tz).getUTCHours();
      const [kind, name] = [metric.split(".")[0], metric.slice(metric.indexOf(".") + 1)];
      if (metric === "pv") { r.views += n; byHour[localHour].views += n; }
      else if (kind === "pv" && name in pages) { pages[name] += n; r[name] += n; }
      else if (kind === "gen") { r.gens += n; byHour[localHour].gens += n; (tools[name] ||= { gens: 0, fails: 0 }).gens += n; }
      else if (kind === "fail") { r.fails += n; (tools[name] ||= { gens: 0, fails: 0 }).fails += n; }
      else if (kind === "pack") packs[name] = (packs[name] || 0) + n;
    }
  });

  // Sign-ups come from the accounts themselves: who joined in this period, then bought, then made something
  const [users, sales] = await Promise.all([store.allUsers(), store.sales()]);
  const joined = users.filter((u) => u.signedUp && u.createdAt >= from && u.createdAt <= t);
  joined.forEach((u) => { rows[Math.floor((u.createdAt - from) / step)].signups++; });
  const paid = new Set(sales.filter((s) => s.usd > 0).map((s) => s.userId)), gotCredits = new Set(sales.map((s) => s.userId));
  const funnel = [
    { key: "visitors", label: "Visited the website", n: visitors },
    { key: "pricing", label: "Saw the prices", n: pricing },
    { key: "start", label: "Pressed Get started or a pack", n: start },
    { key: "signups", label: "Created an account", n: joined.length },
    { key: "credits", label: "Got credits", n: joined.filter((u) => gotCredits.has(u.id)).length },
    { key: "made", label: "Made their first video or image", n: joined.filter((u) => u.videosMade > 0 || u.lastVideoAt).length },
  ];
  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  return {
    days, from, to: t, hourly: days === 1, rows, funnel, pages, packs, byHour,
    tools: Object.entries(tools).map(([model, x]) => ({ model, ...x })).sort((a, b) => b.gens - a.gens),
    totals: { views: sum("views"), visitors, signups: joined.length, gens: sum("gens"), fails: sum("fails"), paidSignups: joined.filter((u) => paid.has(u.id)).length },
  };
}

module.exports = { pageView, event, generation, seen, signIn, customer, report, device };
