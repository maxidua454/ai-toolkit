// "More options" for the music models: what the page shows, how each choice is checked, and how it
// becomes BeatAPI's fields. From BeatAPI's own pages (docs/audio-api/suno-v6 and lyria, checked 2026-12-29).
// None of these change BeatAPI's price (one price per song), so none change ours.
// SERVER ONLY for the field names; the page gets the list from `forPage` (labels and limits only).

const slider = (id, label, hint) => ({ id, type: "slider", label, hint, custom: true });
const LYRICS = (hint) => ({ id: "lyrics", type: "long", label: "Lyrics", max: 5000, hint });
const INSTRUMENTAL = { id: "instrumental", type: "toggle", label: "Instrumental", hint: "No vocals, music only" };
const TITLE = { id: "title", type: "text", label: "Song title", max: 80, placeholder: "Optional" };

// Suno: everything past the description and Instrumental works only in "custom mode", which needs
// lyrics (or Instrumental on). The description then becomes the style, at most 1,000 characters.
function suno(withLength) {
  return [
    LYRICS("Your own lyrics. Needed for the options below, unless Instrumental is on."),
    INSTRUMENTAL,
    { ...TITLE, custom: true },
    { id: "gender", type: "choice", label: "Vocal gender", choices: [["m", "Male"], ["f", "Female"]], custom: true, vocalsOnly: true },
    ...(withLength ? [{ id: "length", type: "number", label: "Duration", unit: "s", min: 10, max: 360, hint: "Target length. Works best at 60 seconds or more.", custom: true }] : []),
    slider("weirdness", "Weirdness", "Higher = more unusual and surprising"),
    slider("style", "Style influence", "How closely it follows your description"),
    { ...slider("vocals", "Vocal strength", "How strong the vocals are in the mix"), vocalsOnly: true },
    { id: "variety", type: "choice", label: "Variety", choices: [["0", "0"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]], custom: true },
    { id: "exclude", type: "text", label: "Exclude styles", max: 200, placeholder: "e.g. heavy metal, screaming", custom: true },
  ];
}
function lyria(withLength) {
  return [
    LYRICS("Your own lyrics. Leave empty and the song is written for you."),
    INSTRUMENTAL,
    TITLE,
    ...(withLength ? [{ id: "length", type: "number", label: "Duration", unit: "s", min: 1, max: 240, hint: "Target length. The model may make it a little longer." }] : []),
    { id: "bpm", type: "number", label: "Tempo (BPM)", min: 1, max: 300, hint: "Beats per minute, as a guide" },
    { id: "seed", type: "number", label: "Seed", min: 0, max: 2147483647, hint: "The same seed and prompt give a similar song" },
  ];
}
const SPEC = {
  "suno-v6": { kind: "suno", opts: suno(true) },
  "suno-v6-wild": { kind: "suno", opts: suno(true) },
  "suno-v6-mini": { kind: "suno", opts: suno(false) }, // BeatAPI: duration has no effect on Mini
  "lyria-4": { kind: "lyria", opts: lyria(false) }, // BeatAPI: Lyria 4 decides its own length
  "lyria-3.5": { kind: "lyria", opts: lyria(true) },
  "lyria-3-pro": { kind: "lyria", opts: lyria(true) },
};

const forPage = (api) => (SPEC[api] ? SPEC[api].opts.map(({ id, type, label, hint, max, min, unit, choices, placeholder, custom, vocalsOnly }) => ({ id, type, label, hint, max, min, unit, choices, placeholder, custom, vocalsOnly })) : null);

class OptionError extends Error { constructor(m) { super(m); this.status = 400; } }
const fail = (m) => { throw new OptionError(m); };

// The customer's choices → a clean object (only options this model has, each checked). Throws a clear 400.
function clean(api, raw, prompt) {
  const sp = SPEC[api];
  if (!sp || raw == null) return null;
  if (typeof raw !== "object" || Array.isArray(raw)) fail("options must be an object");
  const out = {};
  for (const o of sp.opts) {
    let v = raw[o.id];
    if (v == null || v === "" || v === false || v === "auto") continue;
    if (o.type === "long" || o.type === "text") {
      v = String(v).trim(); if (!v) continue;
      if (v.length > o.max) fail(`${o.label} can be up to ${o.max.toLocaleString("en-US")} characters`);
    } else if (o.type === "toggle") {
      if (v !== true && v !== "true" && v !== 1) continue;
      v = true;
    } else if (o.type === "choice") {
      v = String(v);
      if (!o.choices.some(([c]) => c === v)) fail(`${o.label}: choose one of ${o.choices.map((c) => c[1]).join(", ")}`);
    } else if (o.type === "slider") {
      v = Number(v);
      if (!Number.isFinite(v) || v < 0 || v > 100) fail(`${o.label} must be 0 to 100`);
      v = Math.round(v);
    } else if (o.type === "number") {
      v = Number(v);
      if (!Number.isInteger(v) || v < o.min || v > o.max) fail(`${o.label} must be a whole number from ${o.min} to ${o.max.toLocaleString("en-US")}`);
    }
    out[o.id] = v;
  }
  if (out.instrumental) { for (const o of sp.opts) if (o.vocalsOnly) delete out[o.id]; if (sp.kind === "lyria") delete out.lyrics; }
  if (sp.kind === "suno" && customMode(out)) {
    if (!out.lyrics && !out.instrumental) fail("Add lyrics, or turn on Instrumental, to use these song options");
    if (String(prompt || "").length > 1000) fail("With lyrics or these song options, the song description can be up to 1,000 characters");
  }
  if (sp.kind === "lyria" && out.instrumental && String(prompt || "").length > 4980) fail("The description is too long. Please shorten it a little");
  return Object.keys(out).length ? out : null;
}
const customMode = (o) => !!(o.lyrics || SPEC["suno-v6"].opts.some((x) => x.custom && o[x.id] != null));

// Clean choices → BeatAPI's fields, on top of the input already made (model, prompt, action…).
function apply(api, input, o) {
  const sp = SPEC[api];
  if (!sp || !o) return input;
  if (sp.kind === "suno") {
    input.instrumental = !!o.instrumental;
    if (!customMode(o)) return input; // simple mode: the description and Instrumental only
    const description = input.prompt;
    input.custom_mode = true;
    input.style = description;
    input.title = o.title || autoTitle(description);
    if (o.instrumental) delete input.prompt; else input.prompt = o.lyrics;
    if (o.gender) input.vocal_gender = o.gender;
    if (o.length != null) input.duration = o.length;
    if (o.weirdness != null) input.weirdness_constraint = o.weirdness / 100;
    if (o.style != null) input.style_weight = o.style / 100;
    if (o.vocals != null && !o.instrumental) input.audio_weight = o.vocals / 100;
    if (o.variety != null) input.variety = Number(o.variety);
    if (o.exclude) input.negative_tags = o.exclude;
    return input;
  }
  // Lyria: no switch for Instrumental, the docs say to write it in the description
  if (o.instrumental) input.prompt = "Instrumental, no vocals. " + input.prompt;
  if (o.lyrics) input.lyrics = o.lyrics;
  if (o.title) input.title = o.title;
  if (o.length != null) input.duration = o.length;
  if (o.bpm != null) input.bpm = o.bpm;
  if (o.seed != null) input.seed = o.seed;
  return input;
}
// A title from the first words of the description (custom mode needs one)
function autoTitle(text) {
  const words = String(text || "").replace(/\s+/g, " ").trim().split(" ").slice(0, 6).join(" ");
  return (words || "My song").slice(0, 80).replace(/[,.;:!?-]+$/, "");
}

module.exports = { forPage, clean, apply, OptionError };
