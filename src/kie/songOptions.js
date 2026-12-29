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
// Voice (text to speech): BeatAPI's preset voices, languages and delivery settings (docs/audio-api/seed-tts-3).
// Billed per character of the text read aloud; the delivery note is not read aloud and not billed.
const TTS = require("./tts-voices.json");
const LANG_NAMES = new Intl.DisplayNames(["en"], { type: "language" });
const DIALECT = (c) => (c.match(/^zh-CN-x-(\w+)$/) || [])[1];
function langName(code) {
  const d = DIALECT(code); if (d) return `Chinese (${d[0].toUpperCase() + d.slice(1)} dialect)`;
  let n; try { n = LANG_NAMES.of(code); } catch { n = null; }
  return n && n !== code ? n : { fuv: "Nigerian Fulfulde" }[code] || code;
}
// "michael_kevin_en" → name "Michael Kevin", language "en"; "migu_es_mx" → "Migu", "es-MX"
function voiceParts(id) {
  const m = id.match(/^(.*?)_(es_mx|pt_br|es_ar|[a-z]{2,3})$/) || [null, id, "en"];
  const lang = m[2].replace(/_([a-z]{2})$/, (x, r) => "-" + r.toUpperCase());
  return { name: m[1].split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" "), lang };
}
function voiceGroups() {
  const by = new Map();
  for (const id of TTS.voices) { const { name, lang } = voiceParts(id); if (!by.has(lang)) by.set(lang, []); by.get(lang).push([id, name]); }
  return [...by.entries()].map(([lang, list]) => [langName(lang), list.sort((a, b) => a[1].localeCompare(b[1]))])
    .sort((a, b) => (a[0] === "English" ? -1 : b[0] === "English" ? 1 : a[0].localeCompare(b[0])));
}
const VOICE = [
  { id: "voice", type: "select", label: "Voice", autoLabel: `Default (${voiceParts(TTS.defaultVoice).name})`, groups: voiceGroups() },
  { id: "acting", type: "long", label: "Acting / delivery", max: 1000, placeholder: "e.g. warm and slow, excited, whispering, angry", hint: "How to say it: tone, emotion, pace. This is not read aloud." },
  { id: "speed", type: "range", label: "Speed", min: 0.5, max: 2, step: 0.05, start: 1, unit: "×" },
  { id: "pitch", type: "range", label: "Pitch", min: -12, max: 12, step: 1, start: 0, unit: "st", hint: "Higher or lower voice, in semitones" },
  { id: "volume", type: "range", label: "Volume", min: 0.5, max: 2, step: 0.05, start: 1, unit: "×" },
  { id: "language", type: "select", label: "Language / accent", autoLabel: "Detect from the text", groups: [["", [...TTS.languages].map((c) => [c, langName(c)]).sort((a, b) => a[1].localeCompare(b[1]))]], hint: "Picks the pronunciation. A dialect also sets the accent." },
  { id: "quality", type: "select", label: "Audio quality", autoLabel: "Standard (24 kHz)", groups: [["", TTS.sampleRates.filter((r) => r !== 24000).map((r) => [String(r), `${r >= 44100 ? "Studio" : r >= 32000 ? "High" : "Low"} (${String(r / 1000).replace(".05", "")} kHz)`])]] },
];

// Nano Banana 3 (and its Fixed copy): background, file type, a video to watch; and two tools started from a
// finished image (upscale, layers), sent as a hidden "mode". BeatAPI prices each one as one image at its size.
const NB3 = [
  { id: "background", type: "choice", label: "Background", choices: [["opaque", "Solid"], ["transparent", "Transparent"]], hint: "Transparent saves a PNG with only the subject" },
  { id: "format", type: "choice", label: "File type", choices: [["png", "PNG"], ["jpeg", "JPEG"]], hint: "Default PNG. JPEG files are smaller." },
  { id: "videoLink", type: "url", label: "Video or YouTube link", max: 500, placeholder: "https://…", hint: "A public MP4 link or a YouTube video. The model watches it along with your prompt." },
  { id: "mode", type: "choice", choices: [["upscale", "Upscale"], ["layers", "Layers"]], hidden: true },
];

const SPEC = {
  "suno-v6": { kind: "suno", opts: suno(true) },
  "suno-v6-wild": { kind: "suno", opts: suno(true) },
  "suno-v6-mini": { kind: "suno", opts: suno(false) }, // BeatAPI: duration has no effect on Mini
  "lyria-4": { kind: "lyria", opts: lyria(false) }, // BeatAPI: Lyria 4 decides its own length
  "lyria-3.5": { kind: "lyria", opts: lyria(true) },
  "lyria-3-pro": { kind: "lyria", opts: lyria(true) },
  "seed-tts-3.0": { kind: "tts", opts: VOICE },
  "nano-banana-3": { kind: "nb3", opts: NB3.filter((o) => o.id !== "videoLink") }, // billed per token: a video would cost more than the price shown
  "nano-banana-3-beta": { kind: "nb3", opts: NB3 },
};

const forPage = (api) => (SPEC[api] ? SPEC[api].opts.filter((o) => !o.hidden).map(({ id, type, label, hint, max, min, step, start, unit, choices, groups, autoLabel, placeholder, custom, vocalsOnly }) => ({ id, type, label, hint, max, min, step, start, unit, choices, groups, autoLabel, placeholder, custom, vocalsOnly })) : null);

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
    if (o.type === "url") {
      v = String(v).trim(); if (!v) continue;
      if (v.length > o.max || !/^https:\/\/[^\s]+$/i.test(v)) fail(`${o.label}: use a full https:// link`);
    } else if (o.type === "long" || o.type === "text") {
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
    } else if (o.type === "select") {
      v = String(v);
      if (!o.groups.some(([, list]) => list.some(([c]) => c === v))) fail(`${o.label}: that choice isn't available`);
    } else if (o.type === "range") {
      v = Number(v);
      if (!Number.isFinite(v) || v < o.min || v > o.max) fail(`${o.label} must be ${o.min} to ${o.max}`);
      v = Math.round(v / o.step) * o.step; v = Math.round(v * 100) / 100;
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
  if (sp.kind === "nb3") {
    if (o.mode === "upscale") { delete input.prompt; delete input.aspect_ratio; input.upscale = true; return input; } // enlarges, no redrawing
    if (o.mode === "layers") { input.layers = true; delete input.aspect_ratio; input.output_format = "png"; return input; }
    if (o.background) input.background = o.background;
    if (o.format && o.background !== "transparent") input.output_format = o.format;
    if (o.videoLink) input.videos = [o.videoLink];
    return input;
  }
  if (sp.kind === "tts") {
    if (o.voice) input.voice = o.voice;
    if (o.acting) input.voice_instruction = o.acting;
    if (o.speed != null) input.speed = o.speed;
    if (o.pitch != null) input.pitch = o.pitch;
    if (o.volume != null) input.volume = o.volume;
    if (o.language) input.language = o.language;
    if (o.quality) input.sample_rate = Number(o.quality);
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
