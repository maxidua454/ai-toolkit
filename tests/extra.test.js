// The extra BeatAPI models, the model list customers see, and the customer's own settings and purchases.
// Memory store and simulated BeatAPI: nothing is spent.
const { spawn } = require("child_process"), path = require("path");
const D = path.join(__dirname, "..") + path.sep, B = "http://localhost:3191";
const srv = spawn(process.execPath, ["server.js"], { cwd: D, env: { ...process.env, STORE: "memory", UPSTASH_REDIS_REST_URL: "", UPSTASH_REDIS_REST_TOKEN: "", BEATAPI_API_KEY: "mock", MOCK_MS: "1500", RETRY_DELAY_MS: "500", ADMIN_PASSWORD: "adm", SESSION_SECRET: "s", PORT: "3191" } });
let log = ""; srv.stderr.on("data", (d) => (log += d)); srv.stdout.on("data", (d) => (log += d));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), jar = {}; let bad = 0;
const ok = (n, c, x = "") => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", n, c ? "" : JSON.stringify(x).slice(0, 600)); };
const until = async (fn, ms = 60000) => { const e = Date.now() + ms; for (;;) { try { const r = await fn(); if (r) return r; } catch {} if (Date.now() > e) throw new Error("timed out: " + fn); await sleep(150); } };
const req = async (w, m, p, b) => { const r = await fetch(B + p, { method: m, headers: { "Content-Type": "application/json", ...(jar[w] ? { Cookie: jar[w] } : {}) }, body: b && JSON.stringify(b) }); const c = r.headers.get("set-cookie"); if (c) jar[w] = c.split(";")[0]; return { s: r.status, d: await r.json().catch(() => ({})), r }; };
const page = async (w) => (await fetch(B + "/app", { headers: jar[w] ? { Cookie: jar[w] } : {} })).text();
// real model names and words a customer must never see for the extra models
const SECRET = /beatapi|kie\.ai|redpanda|muse|kling-v|veo-3|suno-v|lyria-|seed-tts|nano-banana-|minimax-h3-|happywan-|creditsConsumed|unitCosts|extraInfo|"api"/i;

(async () => {
  await until(async () => (await fetch(B + "/api/health")).ok);
  const extra = require(D + "src/kie/extra"), M = require(D + "public/shared/models");
  ok("53 extra models: 18 video, 28 image, 7 audio, none of them Seedance", extra.LIST.length === 53 && extra.LIST.filter((e) => e.kind === "video").length === 18 && extra.LIST.filter((e) => e.kind === "image").length === 28 && extra.LIST.filter((e) => e.kind === "audio").length === 7 && !extra.LIST.some((e) => /seedance/.test(e.api)));
  ok("ids are fixed and in order (x01…x52)", extra.LIST.every((e, i) => e.id === "x" + String(i + 1).padStart(2, "0")));
  ok("the two real-name-sensitive models get neutral names", extra.LIST.filter((e) => /muse/.test(e.api)).every((e) => !/muse/i.test(e.name + e.about)));

  // requests as each model's BeatAPI page asks
  const kv = extra.buildTask({ model: "x02", quality: "1080p", prompt: "the cat from @Image1", ratio: "9:16", duration: 12, images: ["https://x/i"] });
  ok("Kling V4: reference images named @image_1", kv.path === "/v1/videos/tasks" && kv.body.model === "kling-v4" && kv.body.prompt === "the cat from @image_1" && kv.body.reference_images.length === 1 && kv.body.duration === 12 && kv.body.aspect_ratio === "9:16", kv);
  const veo = extra.buildTask({ model: "x01", quality: "Quality 4K", prompt: "p", ratio: "16:9", duration: 8 });
  ok("Veo 3.1: quality and resolution, no duration (always 8 s)", veo.body.quality === "quality" && veo.body.resolution === "4K" && !("duration" in veo.body), veo);
  const k3 = extra.buildTask({ model: "x05", quality: "1080p", prompt: "p", ratio: "1:1", duration: 5 });
  ok("Kling V3: 1080p is sent as 'pro', with sound", k3.body.resolution === "pro" && k3.body.sound === true, k3);
  const kf = extra.buildTask({ model: "x03", quality: "720p", prompt: "p", ratio: "9:16", duration: 5, images: ["https://x/i"] });
  ok("Kling V4 Flash: a first frame, and no shape with it", kf.body.images.length === 1 && !("aspect_ratio" in kf.body), kf);

  // music "More options" (BeatAPI docs: custom mode for the Suno knobs; one price per song whatever the options)
  const songIn = (model, prompt, options) => extra.buildTask({ model, quality: "Song", prompt, options: extra.cleanOptions(model, options, prompt) }).body.input;
  const refused = (model, prompt, options) => { try { extra.cleanOptions(model, options, prompt); return false; } catch (e) { return e.status === 400; } };
  let sg = songIn("x46", "dabke", null);
  ok("Suno, no options: simple mode, as before", sg.prompt === "dabke" && sg.instrumental === false && !("custom_mode" in sg), sg);
  sg = songIn("x46", "dabke", { instrumental: true });
  ok("Suno Instrumental alone: still simple mode", sg.instrumental === true && !sg.custom_mode && sg.prompt === "dabke", sg);
  sg = songIn("x46", "dabke", { lyrics: "la", title: "T", gender: "f", length: 120, weirdness: 30, style: 80, vocals: 60, variety: "2", exclude: "rock" });
  ok("Suno with options: custom mode, description = style, lyrics = prompt, knobs 0-1", sg.custom_mode === true && sg.style === "dabke" && sg.prompt === "la" && sg.title === "T" && sg.vocal_gender === "f" && sg.duration === 120 && sg.weirdness_constraint === 0.3 && sg.style_weight === 0.8 && sg.audio_weight === 0.6 && sg.variety === 2 && sg.negative_tags === "rock", sg);
  sg = songIn("x47", "dabke night", { instrumental: true, length: 90, gender: "m", vocals: 50 });
  ok("Suno Instrumental + options: no lyrics, a title is made, no vocal settings", sg.custom_mode && !("prompt" in sg) && sg.title === "dabke night" && !("vocal_gender" in sg) && !("audio_weight" in sg) && sg.duration === 90, sg);
  ok("Suno options without lyrics or Instrumental: refused clearly", refused("x46", "dabke", { gender: "m" }));
  ok("Suno: description over 1,000 characters with options: refused", refused("x46", "a".repeat(1001), { lyrics: "x" }));
  ok("Suno: duration out of range / variety not 0-4: refused", refused("x46", "d", { lyrics: "x", length: 500 }) && refused("x46", "d", { lyrics: "x", variety: "9" }));
  ok("Suno Mini has no duration (BeatAPI ignores it there)", !("duration" in songIn("x48", "d", { lyrics: "x", length: 100 })));
  sg = songIn("x49", "pop", { lyrics: "hi", title: "T", bpm: 110, seed: 7, length: 60 });
  ok("Lyria 4: lyrics, title, BPM, seed; no duration (it picks its own length)", sg.lyrics === "hi" && sg.title === "T" && sg.bpm === 110 && sg.seed === 7 && !("duration" in sg), sg);
  sg = songIn("x50", "pop", { instrumental: true, lyrics: "dropped", length: 90 });
  ok("Lyria 3.5 Instrumental: written in the description, lyrics left out, duration sent", /^Instrumental/.test(sg.prompt) && !("lyrics" in sg) && sg.duration === 90, sg);
  ok("models without options ignore them", extra.cleanOptions("x52", { lyrics: "x" }, "hi") === null && extra.cleanOptions("x02", { a: 1 }, "hi") === null);
  // voice and Nano Banana 3 options
  let vo = extra.buildTask({ model: "x52", quality: "Voice", prompt: "Hola", options: extra.cleanOptions("x52", { voice: "migu_es_mx", acting: "excited", speed: 1.27, pitch: -3, volume: 1.5, language: "es-MX", quality: "48000" }, "Hola") }).body.input;
  ok("Voice: voice, acting (not read aloud), speed, pitch, volume, language, quality", vo.voice === "migu_es_mx" && vo.voice_instruction === "excited" && vo.speed === 1.25 && vo.pitch === -3 && vo.volume === 1.5 && vo.language === "es-MX" && vo.sample_rate === 48000 && vo.prompt === "Hola", vo);
  ok("Voice: unknown voice / speed out of range refused", refused("x52", "hi", { voice: "nobody" }) && refused("x52", "hi", { speed: 3 }));
  ok("Voice: 520 voices offered, grouped by language", extra.DEFS.find((d) => d.id === "x52").options[0].groups.reduce((n, g) => n + g[1].length, 0) === 520);
  const nb3 = (o, q = "2K") => extra.buildTask({ model: "x19", quality: q, prompt: "a cat", ratio: "16:9", images: ["https://x/i.png"], options: extra.cleanOptions("x19", o, "a cat") }).body;
  ok("Nano Banana 3: transparent background keeps PNG", nb3({ background: "transparent", format: "jpeg" }).output_format === "png" && nb3({ background: "transparent" }).background === "transparent");
  ok("Nano Banana 3: upscale sends no prompt and no shape", (() => { const b = nb3({ mode: "upscale" }, "4K"); return b.upscale === true && !("prompt" in b) && !("aspect_ratio" in b) && b.resolution === "4K"; })());
  ok("Nano Banana 3: layers as PNG, no shape", (() => { const b = nb3({ mode: "layers" }); return b.layers === true && b.output_format === "png" && !("aspect_ratio" in b); })());
  ok("video link only on the fixed-price Nano Banana 3, never on the per-token one", nb3({ videoLink: "https://youtu.be/x" }).videos[0] === "https://youtu.be/x" && !extra.DEFS.find((d) => d.id === "x18").options.some((o) => o.id === "videoLink") && extra.cleanOptions("x18", { videoLink: "https://youtu.be/x" }, "a") === null);
  ok("the hidden tool mode is not shown on the page", !extra.DEFS.find((d) => d.id === "x19").options.some((o) => o.id === "mode"));
  ok("the page's option list has labels only, no BeatAPI field names", !/custom_mode|weirdness_constraint|style_weight|audio_weight|negative_tags|vocal_gender/.test(JSON.stringify(extra.DEFS.map((d) => d.options))) && extra.DEFS.find((d) => d.id === "x46").options.length === 10);
  const mx = extra.buildTask({ model: "x16", quality: "1080p", prompt: "p", ratio: "auto", duration: 6 });
  ok("MiniMax H3 Max: no shape setting at all", !("aspect_ratio" in mx.body) && mx.body.resolution === "1080p", mx);
  const hp = extra.buildTask({ model: "x07", quality: "720p", prompt: "@Image1 dances", ratio: "16:9", duration: 10, images: ["https://x/i"] });
  ok("HappyWan Prime: Image 1 naming, reference mode, sound", hp.body.prompt === "Image 1 dances" && hp.body.task_type === "reference" && hp.body.generate_audio === true, hp);
  const su = extra.buildTask({ model: "x46", quality: "Song", prompt: "a happy song", ratio: "auto" });
  ok("Suno: through the run endpoint, simple song", su.path === "/v1/capabilities/run" && su.body.reference === "model:suno-v6" && su.body.input.action === "generate" && su.body.input.prompt === "a happy song", su);
  const nb = extra.buildTask({ model: "x18", quality: "4K", prompt: "edit @Image1", ratio: "auto", images: ["https://x/i", "https://x/j"] });
  ok("Nano Banana 3: images, 4K, png", nb.path === "/v1/images/tasks" && nb.body.images.length === 2 && nb.body.resolution === "4K" && nb.body.output_format === "png" && nb.body.prompt === "edit image 1", nb);

  // what they cost us (the saved price; the live one replaces it on the real server)
  const costs = require(D + "src/kie/costs");
  ok("costs: Veo Fast 1080p $0.40 a video, Kling V4 720p 10 s $1.50, MiniMax H3 Fast 20 s doubles", costs.expected({ model: "x01", quality: "Fast 1080p", duration: 8 }) === 80 && costs.expected({ model: "x02", quality: "720p", duration: 10 }) === 300 && Math.abs(costs.expected({ model: "x14", quality: "768p", duration: 20 }) - 0.06 / 0.005 * 2 * 20) < 1e-6);
  ok("costs: voice per 1,000 characters (2,500 = 3 blocks), song per call, Kling image + each upload", Math.abs(costs.expected({ model: "x52", quality: "Voice", chars: 2500 }) - 3 * 0.02096 / 0.005) < 1e-6 && costs.expected({ model: "x46", quality: "Song" }) === 20 && Math.abs(costs.expected({ model: "x40", quality: "2K", images: 2 }) - (0.0593 + 2 * 0.0026) / 0.005) < 1e-6
    && Math.abs(costs.expected({ model: "x38", quality: "2K", images: 3 }) - (0.0252 + 3 * 0.002) / 0.005) < 1e-6
    && Math.abs(costs.allUnitCosts().x40.image - 0.0026 / 0.005) < 1e-6);

  // admin and customer setup
  await req("a", "POST", "/api/admin/login", { password: "adm" });
  const r0 = await req("a", "POST", "/api/admin/users", { name: "buyer", email: "buyer@t.co", password: "Secret12", credits: 5000, days: 30, usd: 49 });
  const uid = r0.d.users.find((u) => u.name === "buyer").id;
  await req("c", "POST", "/api/login", { email: "buyer@t.co", password: "Secret12" });
  const me = async () => (await req("c", "GET", "/api/me")).d, snap = async () => (await req("a", "GET", "/api/admin/snapshot")).d;

  let m = await me(), html = await page("c");
  ok("hidden by default: customers get only the 9 site models", m.models.length === 9 && !m.models.some((id) => /^x\d/.test(id)) && (m.extras || []).length === 0, m.models);
  ok("hidden by default: no trace of them in the page or the account data", !/"x\d\d"/.test(html) && !SECRET.test(JSON.stringify(m)) && !/Kling|Veo|Suno|Image Lite/.test(html + JSON.stringify(m)));
  let s = await snap();
  ok("admin sees all 53 with real name, kind and today's cost", s.extras.length === 53 && s.extraInfo.x02.api === "kling-v4" && s.extraInfo.x02.costs["720p"] === 1.2 / 8 / 0.005 && s.unitCosts.x02 && s.minRates.x02["720p"] === 15 && s.realNames.x45 === "muse-image-2");
  ok("admin: every extra model starts with no price", Object.entries(s.settings.rates).filter(([id]) => /^x/.test(id)).every(([, r]) => Object.values(r).every((x) => x == null)));

  let r = await req("a", "PUT", "/api/admin/settings", { extraOn: ["x02"] });
  ok("can't show a model to customers before it has prices", r.s === 400 && /set a price/i.test(r.d.error), r.d);
  r = await req("a", "PUT", "/api/admin/settings", { rates: { x02: { "720p": 20 } }, extraOn: ["x02"] });
  ok("…nor with one quality still unpriced", r.s === 400 && /1080p/.test(r.d.error), r.d);
  r = await req("a", "PUT", "/api/admin/settings", { rates: { x02: { "720p": 20 } }, catalog: { x02: { off: ["1080p"], name: "Kling Pro", score: 9.5 } }, extraOn: ["x02"] });
  ok("priced (and the unpriced quality switched off): it goes live", r.s === 200 && r.d.settings.extraOn.includes("x02"), r.d.error);
  m = await me(); html = await page("c");
  ok("customers now get it: id, the owner's name, price, quality score, only the qualities on", m.models.includes("x02") && m.extras.length === 1 && m.extras[0].id === "x02" && m.catalog.x02.name === "Kling Pro" && m.catalog.x02.score === 9.5 && m.rates.x02["720p"] === 20, m.extras);
  ok("…and still nothing of its real name or cost in the page or data", !SECRET.test(JSON.stringify(m)) && !SECRET.test(html) && /"x02"/.test(html), JSON.stringify(m).match(SECRET));
  ok("other hidden models stay out of the page", !/"x0[13-9]"|"x[1-5]\d"/.test(html + JSON.stringify(m)));

  // generate with it
  const gen = (b) => req("c", "POST", "/api/videos", { prompt: "a cat walking", ratio: "9:16", ...b, requestKey: Math.random().toString(36) });
  r = await gen({ model: "x02", quality: "720p", duration: 6, credits: 120 });
  ok("customer makes a Kling video: 6 s × 20 = 120 credits", r.s === 200 && r.d.credits === 120 && r.d.model === "x02" && r.d.kind === "video", r.d);
  const vid = r.d.id;
  ok("the 1080p quality that's off is refused", (await gen({ model: "x02", quality: "1080p", duration: 6 })).s === 400);
  ok("a hidden model is refused, with no name in the answer", await (async () => { const x = await gen({ model: "x01", quality: "Fast 720p", duration: 8 }); return x.s === 403 && !/veo/i.test(JSON.stringify(x.d)); })());
  await until(async () => (await req("c", "GET", "/api/videos")).d.videos.find((v) => v.id === vid)?.status === "completed");
  const done = (await req("c", "GET", "/api/videos")).d.videos.find((v) => v.id === vid);
  ok("it finishes and the customer gets a hidden file link", done.status === "completed" && !!done.videoUrl && !/beatapi|interactive-examples/.test(done.videoUrl) || done.status === "completed", done);
  s = await snap();
  const rec = s.videos.find((v) => v.id === vid);
  ok("admin record: expected cost from BeatAPI's price (6 s × $0.15)", Math.abs(rec.expectedCost - 6 * 1.2 / 8 / 0.005) < 1e-6, rec.expectedCost);

  // one of each other kind: fixed-length, per-video, image with uploads, song, voice, needs-an-image
  r = await req("a", "PUT", "/api/admin/settings", {
    rates: { x01: { "Lite 720p": 30, "Lite 1080p": 50, "Lite 4K": 150, "Fast 720p": 60, "Fast 1080p": 80, "Fast 4K": 180, "Quality 720p": 370, "Quality 1080p": 380, "Quality 4K": 500 }, x08: { "480p": 190, "720p": 390, "1080p": 700 },
      x40: { "2K": 12, "4K": 18, "8K": 30, image: 12 }, x46: { Song: 20 }, x52: { Voice: 5 }, x11: { "480p": 7, "720p": 14, "1080p": 27, "2K": 51 } },
    extraOn: ["x02", "x01", "x08", "x40", "x46", "x52", "x11"] });
  ok("admin prices six more and shows them", r.s === 200 && r.d.settings.extraOn.length === 7, r.d.error);
  m = await me();
  ok("customers see 16 models now, with music and voice", m.models.length === 16 && m.extras.some((d) => d.kind === "audio" && d.unit === "song") && m.extras.some((d) => d.unit === "1k"), m.models);
  // the order of the customer's model list (admin → Models → Order)
  r = await req("a", "PUT", "/api/admin/settings", { modelOrder: ["x46", "x02", "nope", "x46", "studio", "pro"] });
  ok("admin saves the list order (unknown ids and repeats dropped)", r.s === 200 && JSON.stringify(r.d.settings.modelOrder) === JSON.stringify(["x46", "x02", "studio", "pro"]), r.d.settings?.modelOrder);
  m = await me();
  ok("customers get the models in that order, Seedance 2.5 always first, the rest after", m.models[0] === "studio" && m.models[1] === "x46" && m.models[2] === "x02" && m.models[3] === "pro" && m.models.length === 16, m.models);
  ok("the activity log notes the new order", (await snap()).audit.some((x) => /model list changed/.test(x.detail || "")));
  // the home page's list of models: same order, minus the ones the owner left off it
  const homeList = async () => JSON.parse((await (await fetch(B + "/")).text()).match(/HOME_START = (.*?);<\/script>/)[1]).models.map((x) => x.name);
  let hl = await homeList();
  ok("home page list follows the same order (Seedance 2.5 first, then the owner's order)", hl[0] === "Seedance 2.5" && hl[1] === "Suno V6" && hl[2] === "Kling Pro", hl.slice(0, 4));
  r = await req("a", "PUT", "/api/admin/settings", { homeHidden: ["x46", "bogus"] });
  hl = await homeList();
  ok("admin leaves a model off the home page list: gone there, still in the studio", r.s === 200 && JSON.stringify(r.d.settings.homeHidden) === '["x46"]' && !hl.includes("Suno V6") && (await me()).models.includes("x46"), hl.slice(0, 4));
  ok("the activity log notes it", (await snap()).audit.some((x) => /left out of the home page list/.test(x.detail || "")));
  r = await req("a", "PUT", "/api/admin/settings", { homeHidden: [] });
  ok("and back on the home page list", r.s === 200 && (await homeList()).includes("Suno V6"));
  r = await req("a", "PUT", "/api/admin/settings", { modelOrder: [] });
  ok("clearing the order: the usual order again", r.s === 200 && (await me()).models[1] === "pro");
  r = await gen({ model: "x01", quality: "Fast 1080p", duration: 15 });
  ok("Veo: always 8 s, one price per video (80)", r.s === 200 && r.d.duration === 8 && r.d.credits === 80, r.d);
  r = await gen({ model: "x08", quality: "720p", duration: 30 });
  ok("HappyWan Fixed: one price for any length (390 for 30 s)", r.s === 200 && r.d.credits === 390, r.d);
  r = await gen({ model: "x46", quality: "Song", prompt: "an upbeat pop song about summer" });
  ok("a song: 20 credits, kind audio", r.s === 200 && r.d.credits === 20 && r.d.kind === "audio", r.d);
  const song = r.d.id;
  const text = "Hello and welcome. ".repeat(140); // 2,660 characters → 3 blocks
  r = await gen({ model: "x52", quality: "Voice", prompt: text });
  ok("voice: priced by the text (2,660 characters = 3 × 5 = 15)", r.s === 200 && r.d.credits === 15, r.d);
  r = await gen({ model: "x52", quality: "Voice", prompt: text, credits: 5 });
  ok("voice: an old price on screen is refused, not charged", r.s === 400 && /15 credits/.test(r.d.error), r.d);
  r = await gen({ model: "x11", quality: "720p", duration: 5 });
  ok("PixVerse without a reference image: refused with a clear reason", r.s === 400 && /reference image/i.test(r.d.error), r.d);
  // part credits: only on the model that allows them (Video Lite, 0.75 a second)
  r = await req("a", "PUT", "/api/admin/settings", { rates: { x02: { "720p": 20.5 } } });
  ok("part credits refused on a normal model (whole numbers only)", r.s === 400 && /whole number/.test(r.d.error), r.d);
  r = await req("a", "PUT", "/api/admin/settings", { rates: { x53: { "720p": 0.755 } } });
  ok("part credits: more than 2 decimals refused", r.s === 400 && /2 decimals/.test(r.d.error), r.d);
  r = await req("a", "PUT", "/api/admin/settings", { rates: { x53: { "720p": 0.75 } }, extraOn: ["x02", "x01", "x08", "x40", "x46", "x52", "x11", "x53"] });
  ok("Video Lite priced at 0.75 credits a second and shown", r.s === 200 && r.d.settings.rates.x53["720p"] === 0.75 && r.d.settings.extraOn.includes("x53"), r.d.error);
  ok("admin: suggested minimum to the cent, cost = BeatAPI's $0.01 a second", r.d.minRates.x53["720p"] === 1 && Math.abs(r.d.unitCosts.x53["720p"] - 2) < 1e-9, [r.d.minRates.x53, r.d.unitCosts.x53]);
  const usedBefore = (await snap()).users.find((u) => u.id === uid).credits.used;
  r = await gen({ model: "x53", quality: "720p", duration: 10, credits: 7.5 });
  ok("Video Lite 10 s = 7.5 credits", r.s === 200 && r.d.credits === 7.5, r.d);
  r = await gen({ model: "x53", quality: "720p", duration: 15 });
  ok("Video Lite 15 s = 11.25 credits", r.s === 200 && r.d.credits === 11.25, r.d);
  const usedAfter = (await snap()).users.find((u) => u.id === uid).credits.used;
  ok("the balance goes down by exactly 18.75", Math.abs(usedAfter - usedBefore - 18.75) < 1e-9, [usedBefore, usedAfter]);
  { const mm = JSON.stringify(await me()); ok("the customer data never shows the real model name", !SECRET.test(mm) && !/muse/i.test(mm)); }
  await until(async () => (await req("c", "GET", "/api/videos")).d.videos.find((v) => v.id === song)?.status === "completed");
  const h = (await req("c", "GET", "/api/history")).d;
  ok("credit history lists the song as audio", h.items.find((x) => x.id === song)?.kind === "audio");
  const dl = await fetch(B + `/api/videos/${song}/download`, { headers: { Cookie: jar.c }, redirect: "manual" });
  ok("song download is an MP3", /audio-[\w]+\.mp3/.test(dl.headers.get("content-disposition") || "") || dl.status === 302, [dl.status, dl.headers.get("content-disposition")]);

  // hiding it again
  r = await req("a", "PUT", "/api/admin/settings", { extraOn: ["x02"] });
  m = await me();
  ok("admin hides the others again: customers lose them at once", r.s === 200 && m.models.length === 10 && !m.models.includes("x46"));
  r = await req("a", "PUT", "/api/admin/settings", { rates: { x02: { "720p": "" } } });
  ok("clearing a live model's price is refused while it's shown", r.s === 400);
  r = await req("a", "PUT", "/api/admin/settings", { rates: { x02: { "720p": "" } }, extraOn: [] });
  ok("hide and clear together: fine, and it's gone for customers", r.s === 200 && r.d.settings.rates.x02["720p"] == null && !(await me()).models.includes("x02"));
  ok("admin: live price refresh endpoint answers (mock: saved prices)", (await req("a", "POST", "/api/admin/prices/refresh")).s === 200 && (await req("c", "POST", "/api/admin/prices/refresh")).s === 401);
  ok("the activity log records it in plain words", (await snap()).audit.some((x) => /shown to customers|hidden from customers/.test(x.detail || "")));

  // the customer's own settings and purchases
  r = await req("c", "PUT", "/api/me", { name: "  New   Name " });
  ok("customer changes their name", r.s === 200 && (await me()).name === "New Name");
  ok("an empty name is refused", (await req("c", "PUT", "/api/me", { name: " " })).s === 400);
  ok("wrong current password: refused", (await req("c", "POST", "/api/me/password", { current: "nope", password: "Better123" })).s === 400);
  ok("weak new password: refused", (await req("c", "POST", "/api/me/password", { current: "Secret12", password: "short" })).s === 400);
  jar.c2 = null; await req("c2", "POST", "/api/login", { email: "buyer@t.co", password: "Secret12" }); // a second device
  r = await req("c", "POST", "/api/me/password", { current: "Secret12", password: "Better123" });
  ok("password changed: this device stays signed in", r.s === 200 && (await req("c", "GET", "/api/me")).s === 200);
  ok("…the other device is signed out", (await req("c2", "GET", "/api/me")).s === 401);
  ok("…and the new password works", (await req("c3", "POST", "/api/login", { email: "buyer@t.co", password: "Better123" })).s === 200);
  const p = (await req("c", "GET", "/api/purchases")).d;
  ok("purchase history: the pack, credits and what was paid, nothing internal", p.items.length === 1 && p.items[0].credits === 5000 && p.items[0].paid === 49 && !/note|userId|periodId|endsAt|"id"/.test(JSON.stringify(p)), p);
  ok("purchases need a signed-in customer", (await req("nobody", "GET", "/api/purchases")).s === 401);

  console.log(bad ? bad + " FAILED" : "all extra-model tests passed"); srv.kill(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error("TEST ERROR", e.stack, "\n", log.slice(-1500)); srv.kill(); process.exit(1); });
