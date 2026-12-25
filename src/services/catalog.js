// What the owner can change in admin → Website and admin → Models & pricing, with the original values.
const extra = require("../kie/extra"); // first: adds the extra models to BASE
const { BASE } = require("../../public/shared/models");
const { httpErr } = require("../lib/http");

const THEMES = ["violet", "blue", "green", "orange", "red", "pink"];
const DEFAULT_SITE = {
  name: "Graphico AI Labs", tagline: "AI Video & Images", theme: "violet",
  headline: "Turn ideas into", headlineColor: "cinematic video",
  intro: "Describe a scene, add reference images, video or audio, and get a finished video with sound.",
  signTitle: "Welcome back", signText: "Sign in to start creating.",
  notice: "", contact: "",
  pausedText: "Generation is paused right now. Please try again later.",
  noCreditsText: "No credits left. Pick a pack to keep creating.",
  generateLabel: "Generate", referenceLabel: "Reference", soundLabel: "Sound", signButton: "Sign in",
  modelsNote: "Prices in credits. Failed generations are free.",
  promptVideo: "Describe your video: scene, action, camera, dialogue… Type @ to use a reference",
  promptImage: "Describe your image, or add one and say what to change…",
  ideas: [
    "Golden hour drone shot over a misty mountain lake, slow push in, birds crossing the frame",
    "A street chef flips noodles in a busy night market, sizzling sounds, handheld close-up",
    "A woman in a red dress walks through a rainy neon street and says: \"I told you I'd come back.\"",
    "Product shot: a glass perfume bottle rotating on black marble, soft studio light, slow motion splash",
  ],
};
// Longest text for each box. Not a business rule — just high enough that an accidental giant
// paste can't bloat the database or break the page; every box is otherwise free text.
const MAXLEN = 2000;
const SITE_RULES = { name: [MAXLEN], tagline: [MAXLEN], headline: [MAXLEN], headlineColor: [MAXLEN], intro: [MAXLEN], signTitle: [MAXLEN], signText: [MAXLEN], notice: [MAXLEN], contact: [MAXLEN], pausedText: [MAXLEN], noCreditsText: [MAXLEN],
  generateLabel: [MAXLEN], referenceLabel: [MAXLEN], soundLabel: [MAXLEN], signButton: [MAXLEN], modelsNote: [MAXLEN], promptVideo: [MAXLEN], promptImage: [MAXLEN] };

// score = quality out of 10, used by the customers' "Best quality" and "Best value" sorting.
const DEFAULT_CATALOG = {
  studio: { name: "Seedance 2.5", about: "Best value, with sound", score: 6, maxSeconds: 30, defaultSeconds: 10, off: [], labels: {} },
  pro: { name: "HappyWan", about: "With sound", score: 8, maxSeconds: 45, defaultSeconds: 10, off: [], labels: {} },
  picture: { name: "Seedream 5.5", about: "Images and image editing", score: 8, off: [], labels: {} },
  canvas: { name: "GPT Image 2", about: "Images and image editing", score: 8, off: [], labels: {} },
  flare: { name: "GPT Image 2.5 Flare", about: "Images and image editing, up to 4K", score: 8, off: [], labels: {} },
  sunburst: { name: "GPT Image 2.5 Sunburst", about: "Images and image editing, up to 4K", score: 8, off: [], labels: {} },
  prism: { name: "Nano Banana Pro", about: "Images with reference photos", score: 9, off: [], labels: {} },
  minimax: { name: "MiniMax H3", about: "Videos over 15 seconds cost double per second", score: 7, maxSeconds: 30, defaultSeconds: 10, off: [], labels: {} },
  grok: { name: "Grok Imagine Video 1.5", about: "Up to 15 seconds", score: 6, maxSeconds: 15, defaultSeconds: 8, off: [], labels: {} },
  ...extra.defaultCatalog(), // the extra models: hidden until priced and switched on
};
// Only the admin sees these.
const REAL_NAMES = { studio: "Muse 2", pro: "HappyWan", picture: "Seedream 5.5", canvas: "GPT Image 2", prism: "Nano Banana Pro", flare: "GPT Image 2.5 Flare", sunburst: "GPT Image 2.5 Sunburst", minimax: "MiniMax H3", grok: "Grok Imagine Video 1.5", ...extra.realNames() };

// Every piece of text below is entirely the owner's choice, including a model's name,
// description and quality labels — nothing here checks the wording against reality.
// What IS enforced is physical: a duration range outside what the real pipeline (BeatAPI)
// can generate would simply fail every time, so that range alone is kept to what works.
const text = (x, max) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, max);

function cleanSite(b, cur) {
  const next = { ...cur };
  for (const [k, [max]] of Object.entries(SITE_RULES)) {
    if (b?.[k] == null) continue;
    next[k] = text(b[k], max);
  }
  if (b?.theme != null) { if (!THEMES.includes(b.theme)) throw httpErr(400, "Unknown colour"); next.theme = b.theme; }
  if (Array.isArray(b?.ideas)) next.ideas = b.ideas.map((x) => text(x, 300)).slice(0, 4);
  return next;
}
function cleanCatalog(b, cur) {
  const next = structuredClone(cur);
  for (const id of Object.keys(next)) {
    const x = b?.[id], m = next[id], D = BASE[id].duration; if (!x) continue;
    if (x.name != null) m.name = text(x.name, MAXLEN);
    if (x.about != null) m.about = text(x.about, MAXLEN);
    if (x.score != null && x.score !== "") { const n = Number(x.score); if (!Number.isFinite(n) || n < 0 || n > 10) throw httpErr(400, `${m.name || id}: quality score must be 0 to 10`); m.score = Math.round(n * 10) / 10; }
    const all = BASE[id].qualities.map((q) => q.id);
    if (x.labels) m.labels = Object.fromEntries(all.map((q) => [q, text(x.labels[q] ?? m.labels?.[q], MAXLEN)]).filter(([q, l]) => l && l !== q));
    if (Array.isArray(x.off)) m.off = BASE[id].qualities.map((q) => q.id).filter((q) => x.off.includes(q));
    if (!D || D.fixed) continue;
    // These two numbers pick which real request goes to BeatAPI, so they're kept inside what
    // that model can actually render (its min/max seconds) — the only non-cosmetic limit here.
    const max = Number(x.maxSeconds ?? m.maxSeconds), first = Number(x.defaultSeconds ?? m.defaultSeconds);
    if (!Number.isInteger(max) || max <= D.min || max > D.max) throw httpErr(400, `${m.name || id}: the AI can generate ${D.min + 1} to ${D.max} seconds on this model, so max duration must be in that range`);
    if (!Number.isInteger(first) || first < D.min || first > max) throw httpErr(400, `${m.name || id}: default duration must be ${D.min} to ${max} seconds (the AI's own range for this model)`);
    m.maxSeconds = max; m.defaultSeconds = first;
  }
  return next;
}
// Saved values on top of the originals, so new boxes always have something in them.
const fullSite = (s) => ({ ...DEFAULT_SITE, ...(s || {}) });
const fullCatalog = (c) => Object.fromEntries(Object.entries(DEFAULT_CATALOG).map(([id, d]) => [id, { ...d, ...(c?.[id] || {}) }]));

// What a customer page may know: only the models they can use right now, with their names and prices.
// Hidden extra models are left out entirely (not even their ids), so nothing about them shows in the page.
// The models in the order the owner set (admin → Models → Order); any not placed yet keep their usual place after those.
// Seedance 2.5 (studio) is always first.
function ordered(s, ids) {
  const pos = new Map((s.modelOrder || []).map((id, i) => [id, i])), at = (id) => (id === "studio" ? -1 : pos.has(id) ? pos.get(id) : 1e6);
  return ids.map((id, i) => [id, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(([id]) => id);
}
function forPage(s, rates) {
  const ids = ordered(s, extra.visibleIds(s)), keep = (o) => Object.fromEntries(ids.filter((id) => o?.[id]).map((id) => [id, o[id]]));
  return { models: ids, extras: extra.visibleDefs(s), rates: keep(rates), catalog: keep(s.catalog), defaultModel: ids.includes(s.defaultModel) ? s.defaultModel : ids[0] || "studio" };
}
module.exports = { forPage, DEFAULT_SITE, DEFAULT_CATALOG, REAL_NAMES, cleanSite, cleanCatalog, fullSite, fullCatalog };
