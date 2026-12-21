// Page: Home page. Every text, sample, price pack and question on the visitors' home page.
// The form is built from the same section list the server and the home page use (shared/home.js).
import { $$, esc } from "../core/format.js";
import { state } from "../core/state.js";
import { charts } from "../ui/charts.js";

const { SECTIONS } = window.StudioHome;
const panel = (title, text, inner) => `<section class="panel"><div class="panel-head"><div><h3>${title}</h3>${text ? `<p>${text}</p>` : ""}</div></div>${inner}</section>`;
// one box: data-h = a single text, data-hl + data-i + data-f = a box inside a repeated card
function box(attrs, id, label, value, { long = false, wide = false, help = "" } = {}) {
  const field = long ? `<textarea class="field" id="${id}" ${attrs} maxlength="2000" rows="2">${esc(value)}</textarea>` : `<input class="field" id="${id}" ${attrs} maxlength="2000" value="${esc(value)}">`;
  return `<div class="form-row ${wide || long ? "wide" : ""}"><label for="${id}">${label}</label>${field}${help ? `<small>${help}</small>` : ""}</div>`;
}
function homeForm(h) {
  return `
    ${panel("Your home page", "What visitors see before they sign in. Customers who are signed in go straight to their studio.",
      `<div class="form-grid"><div class="form-row wide"><a class="btn" href="/?home" target="_blank" rel="noopener">Open the home page in a new tab</a><small>Save first to see your changes there.</small></div></div>`)}
    ${SECTIONS.map((s) => panel(s.title, esc(s.text), `<div class="form-grid">
      ${s.fields.map(([k, label, o]) => box(`data-h="${k}"`, `hm_${k}`, label, h[k], o)).join("")}
      ${s.list ? Array.from({ length: s.list.count }, (_, i) => {
        const it = h[s.list.key]?.[i] || {};
        return `<div class="form-row wide"><label>${s.list.label} ${i + 1}${i >= (h[s.list.key]?.length || 0) ? ' <small class="dim">(empty = not shown)</small>' : ""}</label></div>
          ${s.list.fields.map(([f, label, o]) => box(`data-hl="${s.list.key}" data-i="${i}" data-f="${f}"`, `hm_${s.list.key}_${i}_${f}`, label, it[f], o)).join("")}`;
      }).join("") : ""}
    </div>`)).join("")}
    <div class="save-bar"><span class="unsaved">Unsaved changes</span><button class="btn ghost" id="homeOriginal">Reset to defaults</button><button class="btn primary" id="saveHome">Save changes</button></div>`;
}
function renderHome() { charts.length = 0; return homeForm(state.data.settings.home); }

// What is in the boxes right now (empty cards are dropped by the server)
function readHome() {
  const out = Object.fromEntries($$("[data-h]").map((x) => [x.dataset.h, x.value.trim()]));
  for (const x of $$("[data-hl]")) {
    const list = (out[x.dataset.hl] ||= []), i = Number(x.dataset.i);
    (list[i] ||= {})[x.dataset.f] = x.value.trim();
  }
  return out;
}

export { homeForm, renderHome, readHome };
