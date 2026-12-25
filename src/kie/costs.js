// What BeatAPI charges us, in API credits (1 = $0.005, the old kie.ai credit, so old records still add up).
// Prices from BeatAPI's own model pages, checked 2026-12-22. Server only: never sent to customers.
// If a price changes on BeatAPI, change it here.
const { MODELS } = require("../../public/shared/models");
const extra = require("./extra"); // the extra models: their costs are read live from BeatAPI

// One customer credit may cover at most this many API credits (1 API credit = $0.005).
// Retail rule: 1 credit = at most $0.01 of BeatAPI cost. Packs sell credits at $0.0167 to $0.0185, so 40%+ gross margin.
const API_PER_CREDIT = 2; // retail: 1 customer credit = at most $0.01 of BeatAPI cost (2 x $0.005)
const usd = (x) => Math.round((x / 0.005) * 10000) / 10000; // dollars → API credits
// studio = Muse 2, pro = HappyWan, minimax = MiniMax H3, grok = Grok Imagine Video 1.5,
// picture = Seedream 5.5, canvas = GPT Image 2, prism = Nano Banana Pro
const RATES = {
  studio: { "720p": usd(0.01) },                                        // per second
  pro: { "720p": usd(0.0706) },                                         // per second, uploaded reference videos included
  minimax: { "768p": usd(0.03), "1080p": usd(0.047) }, // per second (x2 for 16-30 s), reference videos included
  grok: { "720p": usd(0.05), "1080p": usd(0.09) },  // per second
  picture: { "1K": usd(0.0149), "1.5K": usd(0.0149), "2K": usd(0.0264) },  // per image
  canvas: { "1K": usd(0.013), "2K": usd(0.02), "4K": usd(0.03) },       // per image
  flare: { "1K": usd(0.013), "2K": usd(0.018), "4K": usd(0.03) },       // per image, GPT Image 2.5 Flare
  sunburst: { "1K": usd(0.013), "2K": usd(0.018), "4K": usd(0.03) },    // per image, GPT Image 2.5 Sunburst
  prism: { "1K": usd(0.039), "2K": usd(0.039) },                        // per image
};
const PER_IMAGE = { picture: usd(0.0057) };   // per uploaded image

function expected({ model, quality, duration = 0, images = 0, inputSeconds = 0, chars = 0 }) {
  if (extra.isExtra(model)) return extra.expected({ model, quality, duration, images, chars });
  const rate = RATES[model][quality], m = MODELS[model];
  if (m.kind === "image") return rate + images * (PER_IMAGE[model] || 0);
  const long = m.duration?.longFrom && duration >= m.duration.longFrom ? m.duration.longTimes : 1;
  return rate * long * (duration + inputSeconds);
}

// Lowest whole-credit price that still covers our cost, in the same shape as the prices in admin.
const minRates = Object.fromEntries(Object.values(MODELS).filter((m) => !m.extra).map((m) => [m.id, {
  ...Object.fromEntries(m.qualities.map((q) => [q.id, Math.ceil(RATES[m.id][q.id] / API_PER_CREDIT)])),
  ...(m.hasImagePrice ? { image: Math.ceil(PER_IMAGE[m.id] / API_PER_CREDIT) } : {}),
}]));
// The same shape with the exact cost, for the margins in admin.
const unitCosts = Object.fromEntries(Object.keys(RATES).map((id) => [id, { ...RATES[id], ...(PER_IMAGE[id] ? { image: PER_IMAGE[id] } : {}) }]));
// Every model, the extra ones at today's BeatAPI price (for admin → Models).
const map = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
const allUnitCosts = () => ({ ...unitCosts, ...Object.fromEntries(extra.LIST.map((e) => [e.id, extra.unitCosts(e.id)])) });
// suggested minimum: a whole number, or to the cent (0.01) on a model that allows part credits
const allMinRates = () => ({ ...minRates, ...Object.fromEntries(extra.LIST.map((e) => [e.id, map(extra.unitCosts(e.id), (c) => e.fractional ? Math.ceil((c / API_PER_CREDIT) * 100 - 1e-9) / 100 : Math.ceil(c / API_PER_CREDIT))])) });
module.exports = { API_PER_CREDIT, expected, minRates, unitCosts, allUnitCosts, allMinRates };
