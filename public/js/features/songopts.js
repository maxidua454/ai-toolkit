// "More options" for music models (lyrics, instrumental, vocal gender, duration, weirdness…).
// The server sends each model's list (labels and limits only) and checks every choice again.
import { esc } from "../core/format.js";
import { M, state, els } from "../core/state.js";
import { updateHint } from "./generate.js";

const vals = () => (state.opts[M.id] ||= {});
const isSet = (v) => v != null && v !== "" && v !== false;
const shownOpts = () => (M.options || []).filter((o) => !(o.vocalsOnly && vals().instrumental));
// what a "Custom" number starts at
const START = { length: 60, bpm: 120 };

// The choices for the model picked now, ready to send (null when nothing is set).
function optionValues() {
  if (!M.options?.length) return null;
  const v = vals(), out = {};
  for (const o of shownOpts()) {
    let x = v[o.id];
    if (typeof x === "string") x = x.trim();
    if (isSet(x)) out[o.id] = x;
  }
  return Object.keys(out).length ? out : null;
}
const usesCustom = (o) => !!(o && (o.lyrics || (M.options || []).some((x) => x.custom && isSet(o[x.id]))));
// Problems to show before Generate (the server checks the same).
function optionIssue() {
  if (!M.options?.length) return null;
  const o = optionValues() || {};
  for (const x of shownOpts()) {
    if (x.type === "url" && isSet(o[x.id]) && !/^https:\/\/\S+$/i.test(o[x.id])) return `${x.label}: use a full https:// link.`;
    if (x.type === "number" && isSet(o[x.id]) && !(Number.isInteger(o[x.id]) && o[x.id] >= x.min && o[x.id] <= x.max))
      return `${x.label} must be ${x.min.toLocaleString()} to ${x.max.toLocaleString()}${x.unit ? " " + (x.unit === "s" ? "seconds" : x.unit) : ""}.`;
  }
  if (M.options.some((x) => x.custom) && usesCustom(o)) {
    if (!o.lyrics && !o.instrumental) return "Add lyrics, or turn on Instrumental, to use the song options you picked (More options).";
    if (els.prompt.value.trim().length > 1000) return "With lyrics or song options, the song description can be up to 1,000 characters.";
  }
  return null;
}
function renderOpts() {
  const has = !!M.options?.length;
  els.optsGroup.hidden = !has;
  if (!has) { els.optsPop.hidden = true; return; }
  updateLabel();
  if (!els.optsPop.hidden) drawOpts();
}
function updateLabel() {
  const n = Object.keys(optionValues() || {}).length;
  els.optsLabel.textContent = n ? `Options · ${n}` : "More options";
  els.optsBtn.classList.toggle("is-on", n > 0);
}
// Load saved choices (Reuse prompt)
function setOptions(modelId, o) {
  state.opts[modelId] = { ...(o || {}) };
  if (modelId === M.id) renderOpts();
}

const seg = (o, items, cur) => `<div class="opt-seg">${items.map(([v, l]) => `<button type="button" data-o="${o.id}" data-v="${esc(v)}" class="${String(cur ?? "") === v ? "is-on" : ""}">${esc(l)}</button>`).join("")}</div>`;
// "1.25×", "+3 st", "50%"
const fmt = (o, x) => o.type === "slider" ? x + "%" : o.unit === "st" ? `${x > 0 ? "+" : ""}${x} st` : `${Number(x).toFixed(o.step < 0.1 ? 2 : 1).replace(/0$/, "")}${o.unit || ""}`;
function control(o, v) {
  const cur = v[o.id];
  if (o.type === "long") return `<textarea data-o="${o.id}" rows="4" maxlength="${o.max}" placeholder="${esc(o.placeholder || "[Verse]\n…")}">${esc(cur || "")}</textarea><small class="opt-count" data-count="${o.id}">${(cur || "").length.toLocaleString()} / ${o.max.toLocaleString()}</small>`;
  if (o.type === "text" || o.type === "url") return `<input type="${o.type === "url" ? "url" : "text"}" data-o="${o.id}" maxlength="${o.max}" placeholder="${esc(o.placeholder || "")}" value="${esc(cur || "")}">`;
  if (o.type === "toggle") return seg(o, [["", "Off"], ["1", "On"]], cur ? "1" : "");
  if (o.type === "choice") return seg(o, [["", "Auto"], ...o.choices], cur);
  if (o.type === "slider" || o.type === "range") {
    const [min, max, step, start] = o.type === "slider" ? [0, 100, 1, 50] : [o.min, o.max, o.step, o.start];
    return `<div class="opt-slider ${isSet(cur) ? "" : "is-auto"}"><input type="range" min="${min}" max="${max}" step="${step}" data-o="${o.id}" value="${isSet(cur) ? cur : start}"><b data-val="${o.id}">${isSet(cur) ? fmt(o, cur) : "Auto"}</b>${isSet(cur) ? `<button type="button" class="opt-clear" data-clear="${o.id}" title="Back to Auto">×</button>` : ""}</div>`;
  }
  if (o.type === "select") {
    const opts = (list) => list.map(([c, l]) => `<option value="${esc(c)}"${String(cur ?? "") === c ? " selected" : ""}>${esc(l)}</option>`).join("");
    return `<select data-o="${o.id}"><option value="">${esc(o.autoLabel || "Auto")}</option>${o.groups.map(([g, list]) => (g ? `<optgroup label="${esc(g)}">${opts(list)}</optgroup>` : opts(list))).join("")}</select>`;
  }
  if (o.type === "number") return `<div class="opt-num">${seg(o, [["", "Auto"], ["custom", "Custom"]], isSet(cur) ? "custom" : "")}${isSet(cur) ? `<input type="number" data-num="${o.id}" min="${o.min}" max="${o.max}" step="1" value="${cur}">${o.unit ? `<span>${esc(o.unit)}</span>` : ""}` : ""}</div>`;
  return "";
}
function drawOpts() {
  const v = vals(), list = shownOpts();
  const note = M.options.some((x) => x.custom) ? `<p class="opts-note">Options marked <i>✦</i> need lyrics, or Instrumental on. Same price whatever you choose.</p>` : `<p class="opts-note">Same price whatever you choose.</p>`;
  els.optsPop.innerHTML = `<div class="opts-head"><b>More options</b><button type="button" data-opts-reset>Reset</button></div>${note}
    <div class="opts-list">${list.map((o) => `<div class="opt opt-t-${o.type}">
      <div class="opt-l"><span>${esc(o.label)}${o.custom ? ' <i title="Needs lyrics, or Instrumental on">✦</i>' : ""}</span></div>
      <div class="opt-c">${control(o, v)}</div>
      ${o.hint ? `<small class="opt-hint">${esc(o.hint)}</small>` : ""}
    </div>`).join("")}</div>`;
}
function changed(redraw) { updateLabel(); updateHint(); if (redraw) drawOpts(); }

els.optsPop.addEventListener("click", (e) => {
  e.stopPropagation();
  const v = vals();
  if (e.target.closest("[data-opts-reset]")) { state.opts[M.id] = {}; return changed(true); }
  const clear = e.target.closest("[data-clear]");
  if (clear) { delete v[clear.dataset.clear]; return changed(true); }
  const b = e.target.closest("button[data-o]"); if (!b) return;
  const o = M.options.find((x) => x.id === b.dataset.o); if (!o) return;
  const val = b.dataset.v;
  if (o.type === "toggle") v[o.id] = val === "1";
  else if (o.type === "number") { if (val === "custom") v[o.id] = START[o.id] && START[o.id] >= o.min && START[o.id] <= o.max ? START[o.id] : o.id === "seed" ? Math.floor(Math.random() * 1e6) : o.min; else delete v[o.id]; }
  else if (val === "") delete v[o.id]; else v[o.id] = val;
  changed(true);
});
els.optsPop.addEventListener("input", (e) => {
  const t = e.target, v = vals();
  if (t.dataset.num) { v[t.dataset.num] = t.value === "" ? "" : Number(t.value); return changed(false); }
  const id = t.dataset.o; if (!id) return;
  if (t.type === "range") {
    v[id] = Number(t.value);
    t.closest(".opt-slider").classList.remove("is-auto"); // the × to go back to Auto appears when it is let go
    const o = M.options.find((x) => x.id === id);
    els.optsPop.querySelector(`[data-val="${id}"]`).textContent = fmt(o, Number(t.value));
    return changed(false);
  }
  if (t.tagName === "SELECT") { if (t.value) v[id] = t.value; else delete v[id]; return changed(false); }
  v[id] = t.value;
  const c = els.optsPop.querySelector(`[data-count="${id}"]`);
  if (c) c.textContent = `${t.value.length.toLocaleString()} / ${Number(t.maxLength).toLocaleString()}`;
  changed(false);
});
// keep the slider redraw from stealing the drag: draw again only when it is let go
els.optsPop.addEventListener("change", (e) => { if (e.target.type === "range") drawOpts(); });

export { renderOpts, drawOpts, optionValues, optionIssue, setOptions };
