// The public API (/api/v1) and admin → API keys. Memory store, simulated provider: nothing real.
const { spawn } = require("child_process"), path = require("path"), fs = require("fs");
const D = path.join(__dirname, "..") + path.sep, B = "http://localhost:3197";
const srv = spawn(process.execPath, ["server.js"], { cwd: D, env: { ...process.env, STORE: "memory", UPSTASH_REDIS_REST_URL: "", UPSTASH_REDIS_REST_TOKEN: "", BEATAPI_API_KEY: "mock", ADMIN_PASSWORD: "adm", SESSION_SECRET: "s", PORT: "3197", API_PER_MINUTE: "1000", MOCK_MS: "2500", MEDIA_BASE: "", MEDIA_KEY: "" } });
let log = ""; srv.stderr.on("data", (d) => (log += d)); srv.stdout.on("data", (d) => (log += d));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), jar = {}; let bad = 0;
const ok = (n, c, x = "") => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", n, c ? "" : JSON.stringify(x).slice(0, 600)); };
const until = async (fn, ms = 60000) => { const e = Date.now() + ms; for (;;) { try { const r = await fn(); if (r) return r; } catch {} if (Date.now() > e) throw new Error("timed out: " + fn); await sleep(200); } };
const req = async (w, m, p, b) => { const r = await fetch(B + p, { method: m, headers: { "Content-Type": "application/json", ...(jar[w] ? { Cookie: jar[w] } : {}) }, body: b && JSON.stringify(b) }); const c = r.headers.get("set-cookie"); if (c) jar[w] = c.split(";")[0]; return { s: r.status, d: await r.json().catch(() => ({})), r }; };
const api = async (key, m, p, b, extra = {}) => { const r = await fetch(B + "/api/v1" + p, { method: m, headers: { ...(key ? { Authorization: "Bearer " + key } : {}), ...(b !== undefined && typeof b !== "string" && !Buffer.isBuffer(b) ? { "Content-Type": "application/json" } : {}), ...extra }, body: b === undefined ? undefined : typeof b === "string" || Buffer.isBuffer(b) ? b : JSON.stringify(b) }); return { s: r.status, d: await r.json().catch(() => ({})), r }; };
// provider names, and any field holding our cost (the word "cost" in a customer-facing description is fine)
const LEAK = /beatapi|kie\.ai|kie_|muse|redpanda|creditsConsumed|taskId|apiKeyId|hash|"[a-z_]*(cost|usd)[a-z_]*"\s*:/i;

(async () => {
  await until(async () => (await fetch(B + "/api/health")).ok);
  await req("a", "POST", "/api/admin/login", { password: "adm" });
  await req("c", "POST", "/api/signup", { name: "Dev Partner", email: "dev@t.co", password: "Secret123" });
  await req("o", "POST", "/api/signup", { name: "Other One", email: "other@t.co", password: "Secret123" });
  let s = (await req("a", "GET", "/api/admin/snapshot")).d;
  const cid = s.users.find((u) => u.email === "dev@t.co").id, oid = s.users.find((u) => u.email === "other@t.co").id;

  // ── admin makes keys
  ok("making a key needs the admin", (await req("c", "POST", "/api/admin/apikeys", { userId: cid })).s === 401);
  ok("making a key needs a customer", (await req("a", "POST", "/api/admin/apikeys", { userId: "nope" })).s === 400);
  let r = await req("a", "POST", "/api/admin/apikeys", { userId: cid, name: "Partner platform" });
  const key = r.d.key, kid = r.d.id;
  ok("admin makes a key: shown once, gai_live_ + 32 characters", r.s === 200 && /^gai_live_[A-Za-z0-9_-]{32}$/.test(key) && kid, r.d);
  const row = r.d.snapshot.apiKeys.find((k) => k.id === kid);
  ok("the admin list shows name, customer and the last 4 characters, never the key or its hash", row && row.name === "Partner platform" && row.userId === cid && row.shown.endsWith(key.slice(-4)) && !JSON.stringify(r.d.snapshot.apiKeys).includes(key) && !/hash/.test(JSON.stringify(r.d.snapshot.apiKeys)), row);
  ok("the activity log notes it (without the key)", r.d.snapshot.audit.some((a) => a.action === "API key created" && !JSON.stringify(a).includes(key)));
  const okey = (await req("a", "POST", "/api/admin/apikeys", { userId: oid, name: "Other" })).d.key;

  // ── keys
  ok("no key: 401 with how to send it", (await api(null, "GET", "/models")).s === 401 && /Bearer/.test((await api(null, "GET", "/models")).d.error));
  ok("wrong key: 401", (await api("gai_live_" + "x".repeat(32), "GET", "/models")).s === 401);
  ok("the sign-in cookie alone doesn't open the API", (await fetch(B + "/api/v1/models", { headers: { Cookie: jar.c } })).status === 401);
  ok("X-API-Key header works too", (await api(null, "GET", "/models", undefined, { "X-API-Key": key })).s === 200);

  // ── models: same list, names and prices as the customer's studio
  r = await api(key, "GET", "/models");
  const me = (await req("c", "GET", "/api/me")).d;
  ok("models: the same ids, in the same order, as the customer's studio", r.s === 200 && r.d.models.map((m) => m.id).join() === me.models.join(), { api: r.d.models.map((m) => m.id), studio: me.models });
  const studio = r.d.models[0];
  ok("Seedance 2.5 first, 1 credit a second, video, 4-30 s", studio.id === "studio" && studio.name === "Seedance 2.5" && studio.type === "video" && studio.pricing.unit === "second" && studio.pricing.qualities[0].credits === 1 && studio.duration.min === 4 && studio.duration.max === 30, studio);
  ok("no provider names, real names or costs in the model list", !LEAK.test(JSON.stringify(r.d)), JSON.stringify(r.d).match(LEAK));
  // the owner renames a model and changes a price: the API follows at once
  await req("a", "PUT", "/api/admin/settings", { catalog: { pro: { name: "Wan Pro" } }, rates: { pro: { "720p": 9 } } });
  r = await api(key, "GET", "/models");
  ok("admin renames and reprices: the API shows the new name and price", r.d.models.find((m) => m.id === "pro")?.name === "Wan Pro" && r.d.models.find((m) => m.id === "pro").pricing.qualities[0].credits === 9, r.d.models.find((m) => m.id === "pro"));

  // ── qualities by the name customers see (the owner labels Seedance's quality "1080p"): never the internal id
  await req("a", "PUT", "/api/admin/settings", { catalog: { studio: { labels: { "720p": "1080p" } } } });
  r = await api(key, "GET", "/models");
  { const st = r.d.models.find((m) => m.id === "studio");
    ok("models: Seedance's quality is shown as '1080p', as customers see it; '720p' appears nowhere", st.pricing.qualities.map((q) => q.id).join() === "1080p" && st.default_quality === "1080p" && !JSON.stringify(st).includes("720p") && !("label" in st.pricing.qualities[0]), st.pricing); }
  ok("price check takes '1080p' and answers '1080p'; '720p' is refused", (await api(key, "POST", "/quote", { model: "studio", quality: "1080p", duration: 10 })).d.quality === "1080p" && (await api(key, "POST", "/quote", { model: "studio", quality: "720p", duration: 10 })).s === 400);

  // ── credits
  r = await api(key, "GET", "/balance");
  ok("balance before any credits: 0", r.s === 200 && r.d.credits_left === 0, r.d);
  ok("creating with no credits: 402", (await api(key, "POST", "/generations", { model: "studio", prompt: "a fox", duration: 5 })).s === 402);
  await req("a", "POST", `/api/admin/users/${cid}/credits`, { credits: 100, days: 7, usd: 0 });
  r = await api(key, "GET", "/balance");
  ok("admin adds 100 credits: the API sees them", r.d.credits_left === 100 && r.d.credits_total === 100, r.d);

  // ── price check
  r = await api(key, "POST", "/quote", { model: "studio", duration: 15 });
  ok("price check: 15 s Seedance = 15 credits, nothing used", r.s === 200 && r.d.credits === 15 && (await api(key, "GET", "/balance")).d.credits_left === 100, r.d);
  ok("price check: unknown model refused", (await api(key, "POST", "/quote", { model: "nope" })).s === 400);

  // ── create
  ok("bad JSON: 400 in JSON", (await api(key, "POST", "/generations", "{bad", { "Content-Type": "application/json" })).s === 400);
  ok("no model: 400", (await api(key, "POST", "/generations", { prompt: "x" })).s === 400);
  ok("unknown model: 400", (await api(key, "POST", "/generations", { model: "zzz", prompt: "x" })).s === 400);
  ok("wrong expected_credits: refused, nothing started", (await api(key, "POST", "/generations", { model: "studio", prompt: "a fox", duration: 10, expected_credits: 3 })).s === 400);
  { const t = await api(key, "POST", "/generations", { model: "pro", prompt: "a fox", duration: 30 }); ok("too many credits: 402 with the price", /needs 270/.test(t.d.error || ""), { s: t.s, d: t.d }); }
  r = await api(key, "POST", "/generations", { model: "studio", prompt: "A red fox in snow", duration: 10, ratio: "9:16", request_key: "order-1" });
  const g = r.d;
  ok("the generation shows the quality as customers see it ('1080p')", g.quality === "1080p", g.quality);
  ok("creating with the internal name '720p' is refused", (await api(key, "POST", "/generations", { model: "studio", prompt: "x", duration: 5, quality: "720p" })).s === 400);
  ok("create: 201, queued, 10 credits, our id", r.s === 201 && g.id?.startsWith("vid_") && ["queued", "processing"].includes(g.status) && g.credits === 10 && g.ratio === "9:16" && g.type === "video", r.d);
  ok("no provider details in the answer", !LEAK.test(JSON.stringify(g)), JSON.stringify(g).match(LEAK));
  r = await api(key, "POST", "/generations", { model: "studio", prompt: "A red fox in snow", duration: 10, ratio: "9:16", request_key: "order-1" });
  ok("same request_key again: the same generation (200), paid once", r.s === 200 && r.d.id === g.id && (await api(key, "GET", "/balance")).d.credits_left === 90, r.d);

  // ── status
  const done = await until(async () => { const x = (await api(key, "GET", "/generations/" + g.id)).d; return x.status === "completed" || x.status === "failed" ? x : null; }, 90000);
  ok("it finishes: completed with an output link on OUR site", done.status === "completed" && done.output_url === `${B}/api/v1/generations/${g.id}/file` && done.expires_at > Date.now(), done);
  ok("another customer's key can't see it", (await api(okey, "GET", "/generations/" + g.id)).s === 404);
  r = await api(key, "GET", "/generations");
  ok("list: the key's generations", r.d.generations.length === 1 && r.d.generations[0].id === g.id, r.d);

  // ── admin sees it as an API generation, on the customer, with the key's use
  s = (await req("a", "GET", "/api/admin/snapshot")).d;
  const v = s.videos.find((x) => x.id === g.id), k2 = s.apiKeys.find((k) => k.id === kid);
  ok("admin: the generation is marked as made through the API, under the customer", v && v.via === "api" && v.apiKeyId === kid && v.userId === cid, v);
  ok("admin: the key shows requests and when it was last used", k2.calls > 5 && k2.lastUsedAt > 0, k2);
  ok("the customer sees it in their studio too", (await req("c", "GET", "/api/videos")).d.videos.some((x) => x.id === g.id));

  // ── the customer's own API usage page (signed in to the site with the same account)
  ok("the customer's account says they have API access; others don't", (await req("c", "GET", "/api/me")).d.hasApiKey === true && (await req("nobody2", "GET", "/api/me")).s === 401);
  r = await req("c", "GET", "/api/me/api");
  ok("API usage: their key (end only), requests, the generation and credits used", r.s === 200 && r.d.keys.length === 1 && r.d.keys[0].shown.endsWith(key.slice(-4)) && r.d.keys[0].requests > 5 && r.d.all.generations === 1 && r.d.all.credits === 10 && r.d.recent[0].id === g.id && r.d.recent[0].model === "Seedance 2.5" && r.d.creditsLeft === 90, r.d);
  ok("API usage never carries the full key, costs or provider details", !JSON.stringify(r.d).includes(key) && !LEAK.test(JSON.stringify(r.d)), JSON.stringify(r.d).match(LEAK));
  ok("another customer sees only their own key, with nothing made", (await req("o", "GET", "/api/me/api")).d.all.generations === 0 && (await req("o", "GET", "/api/me/api")).d.keys.length === 1);
  ok("API usage needs a signed-in customer", (await req("nobody2", "GET", "/api/me/api")).s === 401);

  // ── uploads through the API
  const PNG = fs.readFileSync(D + "public/og.png");
  r = await api(key, "POST", "/uploads?kind=image&name=a.png", PNG, { "Content-Type": "image/png" });
  ok("upload a reference image", r.s === 200 && r.d.url && r.d.kind === "image", r.d);
  ok("a text file is refused", (await api(key, "POST", "/uploads?kind=image", "hello", { "Content-Type": "text/plain" })).s === 415);
  const ref = r.d.url;
  ok("another customer can't use that upload", (await api(okey, "POST", "/generations", { model: "picture", prompt: "make it blue", references: { images: [ref] } })).s !== 201);

  // ── pause, resume, delete
  r = await req("a", "POST", `/api/admin/apikeys/${kid}`, { status: "paused" });
  ok("admin pauses the key: it stops at once (403)", r.s === 200 && (await api(key, "GET", "/models")).s === 403);
  await req("a", "POST", `/api/admin/apikeys/${kid}`, { status: "active" });
  ok("admin resumes it: works again", (await api(key, "GET", "/balance")).s === 200);
  await req("a", "PATCH", `/api/admin/users/${cid}`, { status: "blocked" });
  ok("a blocked customer's key can't create (403)", (await api(key, "POST", "/generations", { model: "studio", prompt: "x", duration: 5 })).s === 403);
  await req("a", "PATCH", `/api/admin/users/${cid}`, { status: "active" });
  r = await req("a", "DELETE", `/api/admin/apikeys/${kid}`);
  ok("admin deletes it: gone from the list and refused (401)", r.s === 200 && !r.d.apiKeys.some((k) => k.id === kid) && (await api(key, "GET", "/models")).s === 401);
  ok("the activity log notes pause, resume and delete", ["API key paused", "API key resumed", "API key deleted"].every((a) => r.d.audit.some((x) => x.action === a)));

  // ── docs
  r = await fetch(B + "/docs");
  const html = await r.text();
  ok("the docs page is public and names no provider", r.status === 200 && /Build with Graphico AI Labs/.test(html) && !/beatapi|kie\.ai|muse|redpanda/i.test(html));
  const pres = [...html.matchAll(/<pre[^>]*><code>([\s\S]*?)<\/code><\/pre>/g)].map((m) => m[1]);
  ok("docs: no copy block mixes a command with its answer", pres.length > 10 && !pres.some((c) => /curl /.test(c) && /^\{/m.test(c)));
  ok("docs: every create example sends a request_key (helpers add it; cURL shows it)", /request_key: requestKey/.test(html) && /"request_key": request_key/.test(html) && !pres.some((c) => /curl -X POST[^]*\/generations/.test(c) && !/request_key/.test(c)));
  ok("docs: success is never judged by the error field (Python)", !/"error" in gen/.test(html));
  ok("docs: video, image, music and voice examples", ["ex-video", "ex-image", "ex-music", "ex-voice"].every((id) => html.includes(`id="${id}"`)));
  { const { modelView } = require("../src/routes/api");
    const flat = modelView({ id: "t", name: "T", kind: "video", qualities: [{ id: "720p", rate: 30, flat: true }], ratios: [], duration: { min: 8, max: 8, fixed: true }, limits: {} });
    const sec = modelView({ id: "t", name: "T", kind: "video", qualities: [{ id: "720p", rate: 3 }], ratios: [], duration: { min: 4, max: 30, default: 10 }, limits: {} });
    ok("models: one-price-per-video models say unit 'generation', others 'second'", flat.pricing.unit === "generation" && flat.pricing.qualities[0].per === "generation" && sec.pricing.unit === "second", { flat: flat.pricing, sec: sec.pricing }); }
  { const pub = await (await fetch(B + "/api/docs/models")).json(), mine = (await api(okey, "GET", "/models")).d;
    ok("docs price list: public (no key), the same models and prices as the API", JSON.stringify(pub.models) === JSON.stringify(mine.models) && pub.models.length > 5, { pub: pub.models?.length, api: mine.models?.length });
    ok("docs price list: no provider names, real names or costs", !LEAK.test(JSON.stringify(pub)), JSON.stringify(pub).match(LEAK)); }
  ok("docs: has the Models & prices section", html.includes('id="prices"') && html.includes("/api/docs/models"));
  ok("unknown API path: JSON 404", (await api(okey, "GET", "/nothing")).s === 404);

  console.log(bad ? bad + " FAILED" : "all API tests passed"); srv.kill(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error("TEST ERROR", e.stack, "\n", log.slice(-1500)); srv.kill(); process.exit(1); });
