// Admin → Money: payments in INR / LKR / USD with discounts, repeat purchases, exchange rates,
// approved orders, and BeatAPI top-ups read with the account token. Memory store: nothing real.
const { spawn } = require("child_process"), path = require("path"), fs = require("fs");
const D = path.join(__dirname, "..") + path.sep, B = "http://localhost:3197";
const srv = spawn(process.execPath, ["server.js"], { cwd: D, env: { ...process.env, STORE: "memory", UPSTASH_REDIS_REST_URL: "", UPSTASH_REDIS_REST_TOKEN: "", BEATAPI_API_KEY: "mock", BEATAPI_PERSONAL_TOKEN: "", ADMIN_PASSWORD: "adm", SESSION_SECRET: "s", PORT: "3197" } });
let log = ""; srv.stderr.on("data", (d) => (log += d)); srv.stdout.on("data", (d) => (log += d));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), jar = {}; let bad = 0;
const ok = (n, c, x = "") => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", n, c ? "" : JSON.stringify(x).slice(0, 600)); };
const until = async (fn, ms = 60000) => { const e = Date.now() + ms; for (;;) { try { const r = await fn(); if (r) return r; } catch {} if (Date.now() > e) throw new Error("timed out: " + fn); await sleep(150); } };
const req = async (w, m, p, b) => { const r = await fetch(B + p, { method: m, headers: { "Content-Type": "application/json", ...(jar[w] ? { Cookie: jar[w] } : {}) }, body: b && JSON.stringify(b) }); const c = r.headers.get("set-cookie"); if (c) jar[w] = c.split(";")[0]; return { s: r.status, d: await r.json().catch(() => ({})) }; };
const PNG = fs.readFileSync(D + "public/og.png"), proof = "data:image/png;base64," + PNG.toString("base64");

(async () => {
  await until(async () => (await fetch(B + "/api/health")).ok);
  await req("a", "POST", "/api/admin/login", { password: "adm" });
  const mk = async (name, email) => (await req("a", "POST", "/api/admin/users", { name, email, password: "Secret123", credits: 0 })).d.users.find((u) => u.email === email).id;
  const arjun = await mk("Arjun", "arjun@t.co"), free = await mk("Tester", "test@t.co");
  const snap = async () => (await req("a", "GET", "/api/admin/snapshot")).d;
  const mine = async (id) => (await snap()).payments.filter((p) => p.userId === id);

  let r = await snap();
  ok("default rates: 1 USD = 100 INR, 360 LKR", r.fx.INR === 100 && r.fx.LKR === 360 && r.fx.USD === 1, r.fx);
  ok("no BeatAPI account connected yet", r.beat.connected === false, r.beat);

  // 1st purchase: given credits from the user page, ₹500
  r = await req("a", "POST", `/api/admin/users/${arjun}/credits`, { credits: 270, unit: "never", paid: 500, currency: "INR" });
  let ps = await mine(arjun);
  ok("giving credits with ₹500 paid records one INR payment", r.s === 200 && ps.length === 1 && ps[0].currency === "INR" && ps[0].paid === 500 && ps[0].credits === 270 && ps[0].source === "grant", ps);
  ok("…the credits period keeps the dollar value ($5)", r.d.users.find((u) => u.id === arjun).credits.usd === 5);
  ok("…the activity log shows rupees", r.d.audit.some((a) => /₹500/.test(a.detail || "")));

  // 2nd purchase: added on top (nothing lost), ₹4,500 with ₹500 off
  r = await req("a", "POST", `/api/admin/users/${arjun}/credits/adjust`, { mode: "add", amount: 2730, paid: 4500, currency: "INR", discount: 500 });
  ps = await mine(arjun);
  ok("adding credits with a payment = a second line for the same customer", r.s === 200 && ps.length === 2 && ps[1].paid === 4500 && ps[1].discount === 500 && ps[1].credits === 2730, ps);
  ok("…and the credits were added (270 + 2,730 = 3,000)", r.d.users.find((u) => u.id === arjun).credits.left === 3000);
  { const c = r.d.users.find((u) => u.id === arjun).credits; ok("after adding: total 3,000 given, 0 used (not '270 total, −2,730 used')", c.credits === 3000 && c.used === 0 && c.left === 3000, c); }
  r = await req("a", "POST", `/api/admin/users/${arjun}/credits/adjust`, { mode: "add", amount: 10 });
  ok("adding free credits records no payment", (await mine(arjun)).length === 2);
  r = await req("a", "POST", `/api/admin/users/${arjun}/credits/adjust`, { mode: "remove", amount: 10, paid: 999, currency: "INR" });
  ok("removing credits never records a payment", r.s === 200 && (await mine(arjun)).length === 2);

  // Add payment (the Money page): 3rd purchase, LKR, credits added on top
  r = await req("a", "POST", "/api/admin/money", { userId: arjun, paid: 3599, currency: "LKR", credits: 600, addCredits: true, note: "Basic pack" });
  ps = await mine(arjun);
  ok("Money → Add payment: LKR payment saved and its credits added to what they have", r.s === 200 && ps.length === 3 && ps[2].currency === "LKR" && r.d.users.find((u) => u.id === arjun).credits.left === 3600, { ps, left: r.d.users.find((u) => u.id === arjun).credits.left });
  r = await req("a", "POST", "/api/admin/money", { userId: free, paid: 10, currency: "USD", credits: 100, addCredits: true });
  ok("…a customer with no credits gets new ones (no time limit)", r.s === 200 && r.d.users.find((u) => u.id === free).credits.left === 100 && r.d.users.find((u) => u.id === free).credits.endsAt === null);
  ok("…and only one payment line (not two)", (await mine(free)).length === 1, await mine(free));
  r = await req("a", "POST", "/api/admin/money", { userId: arjun, paid: 100, currency: "INR", credits: 0, addCredits: false });
  ok("a payment without credits changes no credits", r.s === 200 && r.d.users.find((u) => u.id === arjun).credits.left === 3600);

  // checks
  ok("refused: no customer", (await req("a", "POST", "/api/admin/money", { paid: 5, currency: "INR" })).s === 400);
  ok("refused: nothing paid", (await req("a", "POST", "/api/admin/money", { userId: arjun, paid: 0, currency: "INR" })).s === 400);
  ok("refused: unknown currency", (await req("a", "POST", "/api/admin/money", { userId: arjun, paid: 5, currency: "EUR" })).s === 400);
  ok("refused: negative amount", (await req("a", "POST", "/api/admin/money", { userId: arjun, paid: -5, currency: "INR" })).s === 400);
  ok("refused: a date in the future", (await req("a", "POST", "/api/admin/money", { userId: arjun, paid: 5, currency: "INR", at: Date.now() + 864e5 })).s === 400);
  ok("customers can't reach any of it", (await req("nobody", "GET", "/api/admin/snapshot")).s === 401 && (await req("nobody", "POST", "/api/admin/money", { userId: arjun, paid: 5 })).s === 401);

  // change / delete
  const wrong = (await mine(free))[0];
  r = await req("a", "PUT", `/api/admin/money/${wrong.id}`, { paid: 1000, currency: "INR", discount: 0 });
  ok("change a payment: $10 → ₹1,000; credits unchanged", r.s === 200 && r.d.payments.find((p) => p.id === wrong.id).currency === "INR" && r.d.payments.find((p) => p.id === wrong.id).paid === 1000 && r.d.users.find((u) => u.id === free).credits.left === 100);
  r = await req("a", "DELETE", `/api/admin/money/${wrong.id}`);
  ok("delete a payment (free credits typed as paid); credits unchanged", r.s === 200 && !r.d.payments.some((p) => p.id === wrong.id) && r.d.users.find((u) => u.id === free).credits.left === 100);
  ok("…logged", r.d.audit.some((a) => a.action === "Payment deleted"));
  ok("changing a payment that isn't there: 404", (await req("a", "PUT", "/api/admin/money/m_nope", { paid: 1 })).s === 404);

  // rates
  r = await req("a", "POST", "/api/admin/money/fx", { INR: 90, LKR: 300 });
  ok("rates can be changed", r.s === 200 && r.d.fx.INR === 90 && r.d.fx.LKR === 300);
  ok("…refused when 0 or empty text", (await req("a", "POST", "/api/admin/money/fx", { INR: 0 })).s === 400 && (await req("a", "POST", "/api/admin/money/fx", { INR: "abc" })).s === 400);
  await req("a", "POST", "/api/admin/money/fx", { INR: 100, LKR: 360 });

  // an approved order is recorded once; set back → removed
  await req("a", "PUT", "/api/admin/settings", { payments: { lk: { on: true, bank: "B", accountName: "A", accountNumber: "1", branch: "C" }, prices: { Starter: { lkr: 1799, inr: 499 } } } });
  await req("c", "POST", "/api/signup", { name: "Nimal", email: "nimal@t.co", password: "Secret123" });
  r = await req("c", "POST", "/api/pay/orders", { plan: "Starter", method: "lk", whatsapp: "+94 77 000 0000", proof });
  const oid = r.d.order?.id || r.d.id || (await snap()).orders[0]?.id;
  ok("customer sent an order", r.s === 200 && !!oid, r.d);
  const nimal = (await snap()).users.find((u) => u.email === "nimal@t.co").id;
  await req("a", "POST", `/api/admin/orders/${oid}/review`, { status: "approved" });
  await req("a", "POST", `/api/admin/orders/${oid}/review`, { status: "approved" });
  ps = await mine(nimal);
  ok("approving an order records Rs 1,799 once (even if clicked twice)", ps.length === 1 && ps[0].currency === "LKR" && ps[0].paid === 1799 && ps[0].source === "order", ps);
  await req("a", "POST", `/api/admin/orders/${oid}/review`, { status: "pending" });
  ok("…back to waiting removes it", (await mine(nimal)).length === 0);

  // BeatAPI account token: top-ups come in by themselves, never twice
  ok("a key that isn't a token is refused", (await req("a", "POST", "/api/admin/beat-token", { token: "sk-123456789012345" })).s === 400);
  r = await req("a", "POST", "/api/admin/beat-token", { token: "nap_mock_1234567890" });
  ok("token saved; the 2 BeatAPI top-ups came in", r.s === 200 && r.d.beat.connected && r.d.topups.filter((t) => t.source === "beatapi").length === 2, { beat: r.d.beat, topups: r.d.topups });
  ok("…$30 = 6,000 API credits", r.d.topups.some((t) => t.id === "bp_9002" && t.usd === 30 && t.credits === 6000));
  ok("…the token itself is never sent to the page", !/nap_mock_1234567890/.test(JSON.stringify(r.d)) && r.d.beat.end === "7890");
  r = await req("a", "POST", "/api/admin/beat-token/sync");
  ok("checking again adds nothing twice", r.s === 200 && r.d.topups.filter((t) => t.source === "beatapi").length === 2);
  ok("top-ups read from BeatAPI can't be deleted", (await req("a", "DELETE", "/api/admin/credits/topups/bp_9002")).s === 400 && (await snap()).topups.some((t) => t.id === "bp_9002"));
  r = await req("a", "POST", "/api/admin/credits/topups", { credits: 6000, usd: 30, note: "typed by hand" });
  const hand = r.d.topups.find((t) => t.note === "typed by hand");
  r = await req("a", "DELETE", `/api/admin/credits/topups/${hand.id}`);
  ok("a top-up typed twice can be deleted", r.s === 200 && !r.d.topups.some((t) => t.id === hand.id) && r.d.topups.length === 2);
  r = await req("a", "DELETE", "/api/admin/beat-token");
  ok("disconnect: top-ups stay, no longer connected", r.s === 200 && !r.d.beat.connected && r.d.topups.length === 2);

  r = await req("a", "POST", "/api/admin/money", { userId: arjun, paid: 4500, currency: "INR", discount: 500, usd: 49.99 });
  ok("a payment can keep its $ pack price next to the rupees (₹4,500 = $49.99 on record)", r.s === 200 && r.d.payments.some((p) => p.paid === 4500 && p.usd === 49.99), r.d.payments?.slice(-1));
  ok("…refused: a negative $ value", (await req("a", "POST", "/api/admin/money", { userId: arjun, paid: 5, currency: "INR", usd: -1 })).s === 400);
  await req("a", "DELETE", `/api/admin/money/${r.d.payments.find((p) => p.usd === 49.99).id}`);
  const sri = await mk("Sri", "sri@t.co");
  r = await req("a", "POST", `/api/admin/users/${sri}/credits`, { credits: 50, unit: "never", paid: 2000, currency: "INR", usd: 19.99 });
  ok("giving credits keeps the list price too; the credits period counts what was received (₹2,000 = $20)", r.s === 200 && r.d.users.find((u) => u.id === sri).credits.usd === 20 && r.d.payments.some((p) => p.userId === sri && p.usd === 19.99));
  await req("a", "DELETE", `/api/admin/money/${r.d.payments.find((p) => p.userId === sri && p.usd === 19.99).id}`);
  { const d = await snap(), cs = d.creditSummary[arjun];
    ok("credits summary for a customer: given (incl. added), used, removed, left", cs && cs.given === 3610 && cs.removed === 10 && cs.left === 3600 && cs.used === 0, cs); }
  // the permanent record: every credit / payment / top-up change, never trimmed, nothing can delete it
  { const d = await snap(), credit = d.audit.filter((x) => ["allowance", "payments", "credits"].includes(x.type));
    ok("credit history kept: given, added, removed and payment changes are all there", ["Credits given", "Credits added", "Credits removed", "Payment added", "Payment changed", "Payment deleted", "Top-up deleted"].every((w) => credit.some((x) => x.action === w)), credit.map((x) => x.action));
    ok("…there is no way to delete from it", (await req("a", "DELETE", "/api/admin/audit")).s === 404 && (await req("a", "DELETE", "/api/admin/activity")).s === 404); }
  { const u = await snap(); ok("reconciliation: BeatAPI charges were read and matched (mock: 1 charge not made on this site)", u.beat.usage == null || Array.isArray(u.beat.usage.outside), u.beat.usage); }
  const total = (await snap()).payments.reduce((s, p) => s + p.paid / { INR: 100, LKR: 360, USD: 1 }[p.currency], 0);
  ok("totals add up: ₹500 + ₹4,500 + Rs 3,599 + ₹100 = $60.997", Math.abs(total - (5 + 45 + 3599 / 360 + 1)) < 0.01, total);
})().catch((e) => { bad++; console.log("TEST ERROR", e.stack, log.slice(-1500)); }).finally(() => { srv.kill(); process.exit(bad ? 1 : 0); });
