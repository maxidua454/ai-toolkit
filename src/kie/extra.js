// The extra BeatAPI models (video, image and audio) on top of the site's own ones.
// Loaded once at start: they join MODELS, so pricing, checks and history work as for the others.
// A model reaches customers only when the owner has priced it AND switched it on (admin → Models).
const LIST = require("./extra-models");
const live = require("./livePrices");
const songOptions = require("./songOptions");
const { MODELS, addModels, ratios } = require("../../public/shared/models");

const BY_ID = Object.fromEntries(LIST.map((e) => [e.id, e]));
const IMAGE = ["image/jpeg", "image/png", "image/webp"];
const USD_PER_UNIT = 0.005; // one API credit, the unit costs are kept in
const isExtra = (id) => Object.hasOwn(BY_ID, String(id));

const prefer = (q, order) => (order.map((id) => q.find((x) => x.id === id)).find(Boolean) || q[0]).id;
// What the page may know of a model: its id, the owner's name and prices, and what it accepts. No real name, no cost.
function def(e) {
  const D = e.dur;
  const shapes = e.ratios.length ? ratios(...e.ratios) : ratios("auto");
  return {
    id: e.id, extra: true, name: e.name, kind: e.kind, about: e.about, score: e.score, unit: e.unit,
    qualities: e.q.map((q) => ({ id: q.id, rate: null, flat: !!e.flat })),
    defaultQuality: prefer(e.q, e.kind === "image" ? ["1K", "2K", "Standard"] : ["720p", "Fast 720p", "1080p", "768p"]),
    promptMin: 1, promptMax: e.promptMax,
    ratios: shapes, defaultRatio: [e.kind === "image" ? "1:1" : "16:9", "16:9", "1:1", "auto"].find((r) => shapes.some((x) => x.value === r)) || shapes[0].value,
    duration: D ? { min: D.min, max: D.max, default: D.default, presets: D.fixed ? [D.max] : D.presets, fixed: !!D.fixed, ...(D.longFrom ? { longFrom: D.longFrom, longTimes: D.longTimes } : {}) } : null,
    limits: { images: e.img?.max || 0, videos: 0, audios: 0, imageBytes: 30_000_000, videoBytes: 0, audioBytes: 0, audioTotalBytes: 0 },
    types: { image: e.img?.max ? IMAGE : [], video: [], audio: [] },
    perImage: e.perInputImage ? null : 0, hasImagePrice: !!e.perInputImage, billInputVideo: false, canContinue: false,
    needsImage: !!e.img?.need, frames: !!e.img?.frames, sound: !!e.audio,
    fractional: !!e.fractional, // its price may have decimals (e.g. 0.75 credits a second)
    options: songOptions.forPage(e.api), // music: "More options" (labels and limits only)
  };
}
const DEFS = LIST.map(def);
addModels(DEFS);

// Today's cost of one unit (a second, a video, an image, a song or 1,000 characters), in API credits.
function unitCost(e, q) {
  const usd = live.usd(e.api, q.tier) ?? q.usd;
  const perUnit = e.unit === "1k" && live.usd(e.api, q.tier) != null ? usd / 1000 : usd / q.per; // live TTS price is per 1M characters
  return Math.round((perUnit / USD_PER_UNIT) * 10000) / 10000;
}
// Today's cost of one uploaded reference image, in API credits (0 when the model doesn't charge for them).
function refCost(e, q) {
  const usd = live.refUsd(e.api, q.tier) ?? e.refUsd ?? 0;
  return Math.round((usd / USD_PER_UNIT) * 10000) / 10000;
}
const maxRefCost = (e) => Math.max(0, ...e.q.map((q) => refCost(e, q)));
function unitCosts(id) {
  const e = BY_ID[id];
  const out = Object.fromEntries(e.q.map((q) => [q.id, unitCost(e, q)]));
  if (e.perInputImage) out.image = maxRefCost(e); // BeatAPI's own price per reference image
  return out;
}
// What one generation should cost us, in API credits.
function expected({ model, quality, duration = 0, images = 0, chars = 0 }) {
  const e = BY_ID[model], q = e.q.find((x) => x.id === quality), unit = unitCost(e, q);
  if (e.kind === "image") return unit + images * refCost(e, q);
  if (e.unit === "1k") return unit * Math.max(1, Math.ceil(chars / 1000));
  if (e.unit === "song" || e.flat) return unit;
  const long = e.dur?.longFrom && duration >= e.dur.longFrom ? e.dur.longTimes : 1;
  return unit * long * duration;
}

// "@Image1" as typed on the site → the way each model names its pictures
const MENTION = {
  spaced: (p) => p.replace(/@(Image)(\d+)/g, "$1 $2"),
  plain: (p) => p.replace(/@Image(\d+)/g, "image $1"),
  kling: (p) => p.replace(/@Image(\d+)/g, "@image_$1"),
  keep: (p) => p, // the model reads "@Image1" as it is
};
function buildTask({ model, quality, prompt, ratio, duration, images = [], options = null }) {
  const e = BY_ID[model], q = e.q.find((x) => x.id === quality) || e.q[0];
  const input = { model: e.api, prompt: (MENTION[e.img?.mention] || MENTION.plain)(prompt), ...(q.send || {}), ...(e.fixed || {}) };
  if (e.kind === "audio") return { path: "/v1/capabilities/run", body: { reference: "model:" + e.api, input: songOptions.apply(e.api, input, options) } };
  if (e.ratios.length && ratio && e.ratios.includes(ratio) && !(e.noRatioWithImages && images.length)) input.aspect_ratio = ratio;
  if (e.dur && !e.dur.fixed && duration > 0) input.duration = duration;
  if (images.length && e.img?.max) {
    input[e.img.field] = images.slice(0, e.img.max);
    if (e.taskTypeReference && e.img.field === "reference_images") input.task_type = "reference";
  }
  return { path: e.kind === "video" ? "/v1/videos/tasks" : "/v1/images/tasks", body: songOptions.apply(e.api, input, options) };
}

// Priced = every quality the owner left on has a price (and the uploaded-image price, where there is one).
function priced(id) {
  const m = MODELS[id]; if (!m) return false;
  return m.qualities.some((q) => !q.off) && m.qualities.every((q) => q.off || q.rate != null) && (!m.hasImagePrice || m.perImage != null);
}
// Whether customers can see and use a model right now.
const visible = (s, id) => !!MODELS[id] && !(s.modelsOff || []).includes(id) && (!isExtra(id) || ((s.extraOn || []).includes(id) && priced(id)));
const visibleIds = (s) => Object.keys(MODELS).filter((id) => visible(s, id));
// The extra models customers may see, ready for the page.
const visibleDefs = (s) => DEFS.filter((d) => visible(s, d.id));

// For admin only: real names, kind, unit, today's cost and when it was read.
function adminInfo() {
  return Object.fromEntries(LIST.map((e) => [e.id, {
    api: e.api, kind: e.kind, unit: e.unit, estimate: !!e.estimate, flat: !!e.flat, sound: !!e.audio,
    costs: unitCosts(e.id), refCost: maxRefCost(e), checkedAt: live.checkedAt(e.api),
  }]));
}
const refreshPrices = () => live.refresh(LIST.map((e) => e.api));
const realNames = () => Object.fromEntries(LIST.map((e) => [e.id, e.api]));
const defaultCatalog = () => Object.fromEntries(LIST.map((e) => [e.id, { name: e.name, about: e.about, score: e.score, ...(e.dur && !e.dur.fixed ? { maxSeconds: e.dur.max, defaultSeconds: e.dur.default } : {}), off: [], labels: {} }]));

module.exports = { cleanOptions: (model, raw, prompt) => (isExtra(model) ? songOptions.clean(BY_ID[model].api, raw, prompt) : null), LIST, DEFS, isExtra, buildTask, expected, unitCosts, priced, visible, visibleIds, visibleDefs, adminInfo, refreshPrices, realNames, defaultCatalog, lastRefresh: live.lastRefresh };
