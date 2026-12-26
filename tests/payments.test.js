// Paying by bank transfer / UPI with a screenshot, and admin → Payments. Memory store: nothing real.
const { spawn } = require("child_process"), path = require("path"), fs = require("fs");
const D = path.join(__dirname, "..") + path.sep, B = "http://localhost:3193";
const srv = spawn(process.execPath, ["server.js"], { cwd: D, env: { ...process.env, STORE: "memory", UPSTASH_REDIS_REST_URL: "", UPSTASH_REDIS_REST_TOKEN: "", BEATAPI_API_KEY: "mock", ADMIN_PASSWORD: "adm", SESSION_SECRET: "s", PORT: "3193" } });
let log = ""; srv.stderr.on("data", (d) => (log += d)); srv.stdout.on("data", (d) => (log += d));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), jar = {}; let bad = 0;
const ok = (n, c, x = "") => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", n, c ? "" : JSON.stringify(x).slice(0, 600)); };
const until = async (fn, ms = 60000) => { const e = Date.now() + ms; for (;;) { try { const r = await fn(); if (r) return r; } catch {} if (Date.now() > e) throw new Error("timed out: " + fn); await sleep(150); } };
const req = async (w, m, p, b) => { const r = await fetch(B + p, { method: m, headers: { "Content-Type": "application/json", ...(jar[w] ? { Cookie: jar[w] } : {}) }, body: b && JSON.stringify(b) }); const c = r.headers.get("set-cookie"); if (c) jar[w] = c.split(";")[0]; return { s: r.status, d: await r.json().catch(() => ({})), r }; };
const PNG = fs.readFileSync(D + "public/og.png"), proof = "data:image/png;base64," + PNG.toString("base64");

(async () => {
  await until(async () => (await fetch(B + "/api/health")).ok);
  await req("a", "POST", "/api/admin/login", { password: "adm" });
  await req("c", "POST", "/api/signup", { name: "Nimal Perera", email: "nimal@t.co", password: "Secret123" });

  let r = await req("c", "GET", "/api/pay/info");
  ok("nothing switched on yet: no payment methods, packs listed without local prices", r.s === 200 && Object.keys(r.d.methods).length === 0 && r.d.plans.length > 0 && r.d.plans.every((p) => !p.lkr && !p.inr), r.d);
  ok("payment page needs a signed-in customer", (await req("nobody", "GET", "/api/pay/info")).s === 401);

  r = await req("a", "PUT", "/api/admin/settings", { payments: {
    lk: { on: true, bank: "Commercial Bank", accountName: "A B", accountNumber: "1234567890", branch: "Colombo" },
    in: { on: true, upiId: "x@kotak", payeeName: "X", accountNumber: "999", ifsc: "KKBK0000001" },
    other: { on: true, whatsapp: "+91 90000 00000" },
    prices: { Starter: { lkr: "1,500", inr: 420 }, Creator: { lkr: 6000, inr: "" }, "<b>": { lkr: -5 } } } });
  ok("admin saves payment details and local prices (cleaned: '1,500' → 1500, empty stays empty)", r.s === 200 && r.d.settings.payments.prices.Starter.lkr === 1500 && r.d.settings.payments.prices.Creator.inr === "" && r.d.settings.payments.lk.accountNumber === "1234567890", r.d.settings?.payments);
  ok("the activity log notes it", r.d.audit.some((x) => /Payment details/.test(x.detail || "")));
  r = await req("c", "GET", "/api/pay/info");
  ok("customer sees the three methods, the prices, and nothing else from the settings", Object.keys(r.d.methods).join() === "lk,in,other" && r.d.plans.find((p) => p.name === "Starter").lkr === 1500 && !/rates|catalog|extraOn|modelOrder|packageUsd/.test(JSON.stringify(r.d)), r.d);
  ok("customer pages and the home page never carry the bank details", !/1234567890/.test(await (await fetch(B + "/")).text()) && !/1234567890/.test(JSON.stringify((await req("c", "GET", "/api/me")).d)));

  // the UPI QR picture
  r = await fetch(B + "/api/admin/payments/qr", { method: "POST", headers: { "Content-Type": "image/png", Cookie: jar.a }, body: PNG });
  ok("admin uploads the UPI QR picture", r.status === 200);
  ok("…a text file is refused", (await fetch(B + "/api/admin/payments/qr", { method: "POST", headers: { "Content-Type": "text/plain", Cookie: jar.a }, body: "hi" })).status === 415);
  r = await fetch(B + "/api/pay/qr", { headers: { Cookie: jar.c } });
  ok("a signed-in customer gets the QR picture; nobody else does", r.status === 200 && r.headers.get("content-type") === "image/png" && (await fetch(B + "/api/pay/qr")).status === 401);
  ok("pay info says there is a QR", (await req("c", "GET", "/api/pay/info")).d.methods.in.qr === true);

  // sending a payment
  const order = (b) => req("c", "POST", "/api/pay/orders", { plan: "Starter", method: "lk", whatsapp: "+94 77 123 4567", proof, ...b });
  ok("no screenshot: refused", (await order({ proof: "" })).s === 400);
  ok("not a picture: refused", (await order({ proof: "data:text/html;base64,PGI+" })).s === 400);
  ok("no WhatsApp number: refused", /WhatsApp/.test((await order({ whatsapp: "12" })).d.error || ""));
  ok("unknown pack: refused", (await order({ plan: "Nope" })).s === 400);
  ok("a pack with no price in that currency: refused", /INR price/.test((await order({ plan: "Creator", method: "in" })).d.error || ""));
  ok("WhatsApp-only (other) is not an order: refused", (await order({ method: "other" })).s === 400);
  r = await order({ reference: "TXN-1" });
  ok("a good payment is sent: pack, LKR amount, waiting", r.s === 200 && r.d.order.status === "pending" && r.d.order.amount.currency === "LKR" && r.d.order.amount.value === 1500 && r.d.order.credits === 270, r.d);
  const id = r.d.order.id;
  ok("their WhatsApp number is saved to their account", (await req("c", "GET", "/api/me")).d.whatsapp === "+94771234567");
  r = await req("c", "GET", "/api/pay/orders");
  ok("customer sees their payment, without the screenshot or internal fields", r.d.items.length === 1 && r.d.items[0].id === id && !/data:|userId|whatsapp|email/.test(JSON.stringify(r.d)), r.d);

  // admin
  let s = (await req("a", "GET", "/api/admin/snapshot")).d;
  const o = s.orders.find((x) => x.id === id);
  ok("admin sees the order with name, email, WhatsApp, pack, amount, reference and time", o && o.name === "Nimal Perera" && o.email === "nimal@t.co" && o.whatsapp === "+94771234567" && o.plan.name === "Starter" && o.reference === "TXN-1" && o.at > 0 && !("proof" in o), o);
  r = await fetch(B + `/api/admin/orders/${id}/proof`, { headers: { Cookie: jar.a } });
  ok("admin opens the screenshot", r.status === 200 && r.headers.get("content-type") === "image/png" && (await r.arrayBuffer()).byteLength === PNG.length);
  ok("customers can't open screenshots through admin", (await fetch(B + `/api/admin/orders/${id}/proof`, { headers: { Cookie: jar.c } })).status === 401);
  ok("rejecting needs a reason", (await req("a", "POST", `/api/admin/orders/${id}/review`, { status: "rejected", note: "" })).s === 400);
  r = await req("a", "POST", `/api/admin/orders/${id}/review`, { status: "rejected", note: "Payment not found" });
  ok("admin rejects with a reason; the customer sees it", r.s === 200 && (await req("c", "GET", "/api/pay/orders")).d.items[0].reason === "Payment not found");
  r = await req("a", "POST", `/api/admin/orders/${id}/review`, { status: "approved" });
  const after = r.d.orders.find((x) => x.id === id);
  ok("admin approves: marked approved with the time, credits NOT added by themselves", after.status === "approved" && after.reviewedAt > 0 && !r.d.users.find((u) => u.email === "nimal@t.co").credits, after);
  ok("the activity log notes the approval", r.d.audit.some((x) => /Payment approved/.test(x.action || x.title || x.what || JSON.stringify(x))));
  ok("customer sees it approved", (await req("c", "GET", "/api/pay/orders")).d.items[0].status === "approved");

  // limits
  for (let i = 0; i < 5; i++) await order({}); // 5 waiting (the first one was approved)
  ok("at most 5 payments waiting at once per customer", (await order({})).s === 429);
  ok("customer sets their WhatsApp number in Settings (and a bad one is refused)", (await req("c", "PUT", "/api/me/whatsapp", { whatsapp: "+91 98765 43210" })).d.whatsapp === "+919876543210" && (await req("c", "PUT", "/api/me/whatsapp", { whatsapp: "abc" })).s === 400);
  r = await fetch(B + "/api/admin/payments/qr", { method: "DELETE", headers: { Cookie: jar.a } });
  ok("admin removes the QR picture", r.status === 200 && (await fetch(B + "/api/pay/qr", { headers: { Cookie: jar.c } })).status === 404);

  console.log(bad ? bad + " FAILED" : "all payment tests passed"); srv.kill(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error("TEST ERROR", e.stack, "\n", log.slice(-1500)); srv.kill(); process.exit(1); });
