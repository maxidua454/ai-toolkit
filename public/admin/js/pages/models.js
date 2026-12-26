// Page: Models & pricing. The site's own models first, then every extra BeatAPI model:
// those stay hidden from customers until you give them a price AND switch them on.
import { MODELS, BASE, $, $$, esc, money, ago } from "../core/format.js";
import { state, stats } from "../core/state.js";
import { charts } from "../ui/charts.js";

// What one credit earns at the cheapest pack (price ÷ credits, from admin → Home page), so every margin shown is the worst case.
const num = (x) => Number(String(x ?? "").replace(/[^\d.]/g, "")) || 0;
function perCredit() {
  const st = state.data.settings, packs = (st.home?.plans || []).map((p) => num(p.price) / num(p.credits)).filter((x) => x > 0 && Number.isFinite(x));
  return packs.length ? Math.min(...packs) : st.packageUsd / st.packageCredits;
}
// Cost, revenue and margin of one unit (a second, a video, an image, a song or 1,000 characters).
function marginCells(id, key, price) {
  const c = state.data.unitCosts[id]?.[key] ?? 0, cost = c * stats().costPerCredit, has = price !== "" && price != null;
  const revenue = has ? Number(price) * perCredit() : 0, m = revenue > 0 ? (revenue - cost) / revenue : null;
  return `<td class="num">${money(cost)}</td><td class="num">${has ? money(revenue) : "—"}</td><td class="num ${m == null || m < 0 ? "neg" : "pos"}">${m == null ? "—" : Math.round(m * 100) + "%"}</td>`;
}
const toggle = (attr, on, label) => `<label class="toggle"><input type="checkbox" ${attr} ${on ? "checked" : ""} aria-label="${esc(label)}"><span class="switch"></span></label>`;
const UNIT = { second: "s", video: "video", image: "image", song: "song", "1k": "1,000 chars" };
const unitOf = (m) => (m.kind === "image" ? "image" : UNIT[m.unit] || (m.qualities[0]?.flat ? "video" : "s"));
const KIND = { video: "Video", image: "Image", audio: "Audio" };

function durationFields(m, c) {
  const D = BASE[m.id].duration;
  if (!D) return "";
  if (D.fixed) return `<div class="form-row"><label>Length</label><input class="field" value="${D.max} seconds (fixed by the model)" disabled></div><div></div>`;
  return `<div class="form-row"><label>Max duration (s)</label><input class="field" type="number" step="1" min="${D.min + 1}" max="${D.max}" data-cat="maxSeconds" value="${c.maxSeconds ?? D.max}"><small>BeatAPI's real range for this model: ${D.min + 1}–${D.max}s</small></div>
    <div class="form-row"><label>Default duration (s)</label><input class="field" type="number" step="1" min="${D.min}" max="${D.max}" data-cat="defaultSeconds" value="${c.defaultSeconds ?? D.default}"></div>`;
}
function ratesTable(m, c, extra) {
  const st = state.data.settings, rates = st.rates[m.id] || {}, mins = state.data.minRates[m.id] || {};
  return `<div class="table-wrap rates"><table class="tbl"><thead><tr><th>Output</th><th>Label</th>${extra ? `<th class="num">Suggested min</th>` : ""}<th class="num">Price (credits / ${unitOf(m)})</th><th class="num">Cost now</th><th class="num">Revenue</th><th class="num">Margin</th><th>Enabled</th></tr></thead><tbody>
    ${Object.entries(rates).map(([k, r]) => { const ref = k === "image"; return `<tr><td class="mono">${ref ? "Reference image" : esc(k)}</td>
      <td>${ref ? `<span class="dim">added per upload</span>` : `<input class="field" data-label="${esc(k)}" maxlength="2000" placeholder="${esc(k)}" value="${esc(c.labels?.[k] || k)}" aria-label="Label for ${esc(k)}">`}</td>
      ${extra ? `<td class="num dim" title="Lowest whole price that covers BeatAPI's cost at 1 credit = $0.01">${mins[k] ?? "—"}</td>` : ""}
      <td class="num"><input class="field" type="number" step="${m.fractional ? "0.01" : "1"}" min="0" max="1000000" data-rate="${m.id}|${esc(k)}" value="${r ?? ""}" ${extra ? `placeholder="not set"` : ""} aria-label="Price for ${esc(k)}"></td>
      ${marginCells(m.id, k, r)}<td>${ref || m.qualities.length < 2 ? "" : toggle(`data-quality-on="${esc(k)}"`, !c.off?.includes(k), k)}</td></tr>`; }).join("")}
  </tbody></table></div>`;
}

function ownCard(m, catalog) {
  const c = catalog[m.id], off = state.data.settings.modelsOff || [], D = BASE[m.id].duration;
  return `<section class="panel" data-model-card="${m.id}">
    <div class="model-head"><h3>${esc(c.name)}</h3><span class="tag">${esc(state.data.realNames[m.id])}</span>
      <label class="toggle"><span>Enabled</span><input type="checkbox" data-model-on="${m.id}" ${off.includes(m.id) ? "" : "checked"}><span class="switch"></span></label></div>
    <div class="form-grid ${D ? "g5" : "g3"}">
      <div class="form-row"><label>Display name</label><input class="field" data-cat="name" maxlength="2000" value="${esc(c.name)}"></div>
      <div class="form-row"><label>Description</label><input class="field" data-cat="about" maxlength="2000" value="${esc(c.about)}"></div>
      <div class="form-row"><label>Quality (0–10)</label><input class="field" type="number" step="0.5" min="0" max="10" data-cat="score" value="${c.score ?? ""}"><small>For "Best quality" and "Best value"</small></div>
      ${durationFields(m, c)}
    </div>
    ${ratesTable(m, c, false)}
  </section>`;
}

// The state of an extra model, in words
function extraState(id) {
  const st = state.data.settings, on = (st.extraOn || []).includes(id), off = (st.modelsOff || []).includes(id);
  const rates = st.rates[id] || {}, cat = st.catalog[id] || {}, priced = Object.entries(rates).every(([k, r]) => (cat.off || []).includes(k) || r != null);
  if (on && off) return ["warn", "Switched off automatically", "auto"];
  if (on && priced) return ["ok", "Shown to customers", "shown"];
  if (priced) return ["mid", "Priced, hidden", "priced"];
  return ["dim", "Not priced", "unpriced"];
}
function extraCard(m, catalog) {
  const c = catalog[m.id], info = state.data.extraInfo[m.id], D = BASE[m.id].duration;
  const [cls, text, key] = extraState(m.id), st = state.data.settings;
  const shown = (st.extraOn || []).includes(m.id) && !(st.modelsOff || []).includes(m.id);
  const cheapest = Math.min(...Object.entries(info.costs).filter(([k]) => k !== "image").map(([, v]) => v)) * stats().costPerCredit;
  const facts = [KIND[m.kind], info.flat ? "one price per video" : null, info.sound && m.kind === "video" ? "with sound" : m.kind === "video" ? "silent" : null,
    m.limits.images ? `${m.limits.images} reference image${m.limits.images > 1 ? "s" : ""}${m.frames ? " (first/last frame)" : ""}` : m.kind !== "audio" ? "text only" : null,
    m.needsImage ? "needs an image" : null,
    info.refCost > 0 && !m.hasImagePrice ? `BeatAPI adds ${money(info.refCost * stats().costPerCredit)} per reference image (counted in real cost)` : null].filter(Boolean).join(" · ");
  return `<details class="panel xmodel" data-model-card="${m.id}" data-extra="${m.id}" data-kind="${m.kind}" data-state="${key}" data-find="${esc(`${c.name} ${info.api} ${m.kind}`.toLowerCase())}" ${key === "shown" || key === "auto" ? "open" : ""}>
    <summary class="xmodel-sum"><span class="xk xk-${m.kind}">${KIND[m.kind]}</span><b>${esc(c.name)}</b><span class="tag">${esc(info.api)}</span>
      <span class="xstate s-${cls}">${text}</span><span class="xfrom">from ${money(cheapest)} / ${unitOf(m)}</span></summary>
    <div class="xmodel-body">
      <div class="model-head"><p>${esc(facts)}${info.estimate ? ` · <span class="warn-text">billed per token by BeatAPI: the cost shown is BeatAPI's estimate</span>` : ""}</p>
        <label class="toggle"><span>Show to customers</span><input type="checkbox" data-extra-on="${m.id}" ${shown ? "checked" : ""}><span class="switch"></span></label></div>
      ${key === "auto" ? `<p class="xnote">Switched off by itself: BeatAPI charged more than this price covers. Check the price, then save with "Show to customers" on.</p>` : ""}
      <div class="form-grid ${D && !D.fixed ? "g5" : D ? "g5" : "g3"}">
        <div class="form-row"><label>Display name</label><input class="field" data-cat="name" maxlength="2000" value="${esc(c.name)}"></div>
        <div class="form-row"><label>Description</label><input class="field" data-cat="about" maxlength="2000" value="${esc(c.about)}"></div>
        <div class="form-row"><label>Quality (0–10)</label><input class="field" type="number" step="0.5" min="0" max="10" data-cat="score" value="${c.score ?? ""}"></div>
        ${durationFields(m, c)}
      </div>
      ${ratesTable(m, c, true)}
    </div>
  </details>`;
}

// ── Order of the customer's model list: the models customers can see, by type (the picker shows them by type too)
const ORDER_ICON = { video: "▶", image: "▣", audio: "♪" };
function orderedVisible() {
  const st = state.data.settings, off = st.modelsOff || [], on = st.extraOn || [];
  const ids = Object.values(MODELS).filter((m) => !off.includes(m.id) && (!m.extra || on.includes(m.id))).map((m) => m.id);
  const pos = new Map((st.modelOrder || []).map((id, i) => [id, i])), at = (id) => (id === "studio" ? -1 : pos.has(id) ? pos.get(id) : 1e6);
  return ids.map((id, i) => [id, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(([id]) => id);
}
function orderPanel(catalog) {
  const ids = orderedVisible(), hid = state.data.settings.homeHidden || [];
  const nm = (id) => esc(catalog[id]?.name || id);
  // the house button: is this model on the home page's list of models (the "See all" popup on the packs)?
  const home = (id) => { const on = !hid.includes(id); return `<button type="button" class="ord-home${on ? "" : " off"}" data-home-toggle aria-pressed="${on}" title="${on ? "On the home page list: click to leave it out" : "Not on the home page list: click to add it"}" aria-label="${nm(id)} on the home page list"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path class="slash" d="M3 3l18 18"/></svg></button>`; };
  const row = (id, n) => id === "studio"
    ? `<li class="ord-row pinned${hid.includes(id) ? " is-hid" : ""}" data-order-id="studio"><span class="ord-n">${n}</span><span class="ord-name">${nm(id)}</span><span class="ord-lock">always first</span>${home(id)}</li>`
    : `<li class="ord-row${hid.includes(id) ? " is-hid" : ""}" data-order-id="${id}"><span class="ord-n">${n}</span><span class="ord-name">${nm(id)}</span><span class="ord-btns">
        <button type="button" data-move="top" title="Move to the top" aria-label="Move ${nm(id)} to the top">⤒</button><button type="button" data-move="up" title="Move up" aria-label="Move up">▲</button><button type="button" data-move="down" title="Move down" aria-label="Move down">▼</button><button type="button" data-move="bottom" title="Move to the bottom" aria-label="Move to the bottom">⤓</button></span>${home(id)}</li>`;
  const cols = ["video", "image", "audio"].map((k) => [k, ids.filter((id) => (MODELS[id]?.kind || "video") === k)]).filter(([, l]) => l.length);
  return `<section class="panel" id="orderPanel"><div class="panel-head"><div><h3>Order of the model lists</h3>
      <p>Move models up or down: customers see them in this order, in the model picker (under "Recommended") and in the home page's "See all models" list on the packs. The house button decides if a model is on that home page list (it still works in the studio either way). Only models customers can see are listed; one you switch on joins the end after you save. Press "Save changes" to apply.</p></div></div>
    <div class="ord-cols">${cols.map(([k, list]) => `<div class="ord-col"><h4><span>${ORDER_ICON[k]}</span>${KIND[k]} <small>${list.length}</small></h4><ol data-order-list="${k}">${list.map((id, i) => row(id, i + 1)).join("")}</ol></div>`).join("")}</div>
  </section>`;
}
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-home-toggle]"); if (!t) return;
  const on = t.classList.toggle("off") === false;
  t.setAttribute("aria-pressed", String(on)); t.closest("li").classList.toggle("is-hid", !on);
  t.title = on ? "On the home page list: click to leave it out" : "Not on the home page list: click to add it";
  $(".save-bar")?.classList.add("is-dirty");
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-move]"); if (!b) return;
  const li = b.closest("li"), ol = li.parentElement, pinned = ol.querySelector(".pinned");
  const first = pinned ? pinned.nextElementSibling : ol.firstElementChild;
  const mv = b.dataset.move;
  if (mv === "up" && li.previousElementSibling && !li.previousElementSibling.classList.contains("pinned")) ol.insertBefore(li, li.previousElementSibling);
  else if (mv === "down" && li.nextElementSibling) ol.insertBefore(li.nextElementSibling, li);
  else if (mv === "top" && li !== first) ol.insertBefore(li, first);
  else if (mv === "bottom") ol.appendChild(li);
  else return;
  [...ol.children].forEach((x, i) => { x.querySelector(".ord-n").textContent = i + 1; });
  li.classList.remove("moved"); void li.offsetWidth; li.classList.add("moved");
  b.focus();
  $(".save-bar")?.classList.add("is-dirty");
});

function modelsForm(catalog) {
  const st = state.data.settings, pc = perCredit(), all = Object.values(MODELS);
  const own = all.filter((m) => !m.extra), extras = all.filter((m) => m.extra);
  const count = (k) => extras.filter((m) => extraState(m.id)[2] === k).length;
  const kinds = ["video", "image", "audio"].map((k) => [k, extras.filter((m) => m.kind === k).length]);
  const visible = all.filter((m) => !m.extra || ((st.extraOn || []).includes(m.id)));
  return `<section class="panel"><div class="panel-head"><div><h3>How costs and margins are worked out</h3><p>Cost = what BeatAPI charges you, read live from BeatAPI. Revenue = credits × ${pc.toFixed(4)}, what one credit earns at your cheapest pack (admin → Home page), so every margin shown is the lowest you can make. Rule: 1 credit covers at most $0.01 of BeatAPI cost.</p></div>
      <div class="xprices"><span>BeatAPI prices checked ${state.data.pricesAt ? ago(state.data.pricesAt) : "not yet"}</span><button class="btn sm" id="refreshPrices" type="button">Refresh prices</button></div></div></section>
    ${orderPanel(catalog)}
    <div class="xhead"><h2>Your models</h2><p>Live on the site now.</p></div>
    ${own.map((m) => ownCard(m, catalog)).join("")}
    <div class="xhead"><h2>More models from BeatAPI <span class="tag">${extras.length}</span></h2>
      <p>Hidden from customers until you set a price for each quality you keep on, switch on "Show to customers" and save. ${count("shown")} shown · ${count("priced")} priced but hidden · ${count("unpriced")} not priced.</p></div>
    <div class="xtools">
      <div class="seg" data-xkind><button class="is-on" data-v="all">All</button>${kinds.map(([k, n]) => `<button data-v="${k}">${KIND[k]} <small>${n}</small></button>`).join("")}</div>
      <div class="seg" data-xstate><button class="is-on" data-v="all">Any</button><button data-v="shown">Shown</button><button data-v="priced">Priced</button><button data-v="unpriced">Not priced</button></div>
      <input class="field" id="xSearch" type="search" placeholder="Search models" aria-label="Search models">
      <button class="btn sm" type="button" id="xExpand">Open all</button>
    </div>
    <div id="xList">${extras.map((m) => extraCard(m, catalog)).join("")}</div>
    <div class="xnone" id="xNone" hidden>No model matches.</div>
    <section class="panel"><div class="setting"><div class="setting-text"><b>Default model</b><small>Preselected for new customers (only models customers can see)</small></div>
      <select class="select" id="setDefaultModel" aria-label="Default model">${visible.map((m) => `<option value="${m.id}" ${st.defaultModel === m.id ? "selected" : ""}>${esc(catalog[m.id].name)}</option>`).join("")}</select></div></section>
    <div class="save-bar"><span class="unsaved">Unsaved changes</span><button class="btn ghost" id="modelsOriginal">Reset to defaults</button><button class="btn primary" id="saveModels">Save changes</button></div>`;
}
function renderModels() { charts.length = 0; xf.kind = "all"; xf.state = "all"; xf.q = ""; return modelsForm(state.data.settings.catalog); }

// Filters for the extra models: only hide cards, so nothing typed is lost
const xf = { kind: "all", state: "all", q: "" };
function filterExtras() {
  let n = 0;
  for (const card of $$("[data-extra]")) {
    const ok = (xf.kind === "all" || card.dataset.kind === xf.kind) && (xf.state === "all" || card.dataset.state === xf.state || (xf.state === "shown" && card.dataset.state === "auto")) && (!xf.q || card.dataset.find.includes(xf.q));
    card.hidden = !ok; if (ok) n++;
  }
  const none = $("#xNone"); if (none) none.hidden = n > 0;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-xkind] button, [data-xstate] button");
  if (b) {
    const seg = b.parentElement; $$("button", seg).forEach((x) => x.classList.toggle("is-on", x === b));
    if (seg.matches("[data-xkind]")) xf.kind = b.dataset.v; else xf.state = b.dataset.v;
    filterExtras(); return;
  }
  if (e.target.id === "xExpand") {
    const open = e.target.textContent === "Open all";
    $$("[data-extra]").forEach((d) => { if (!d.hidden) d.open = open; });
    e.target.textContent = open ? "Close all" : "Open all";
  }
});
document.addEventListener("input", (e) => { if (e.target.id === "xSearch") { xf.q = e.target.value.trim().toLowerCase(); filterExtras(); } });

// While typing a price: new revenue and margin in that row
function updateMargin(input) {
  const [id, key] = input.dataset.rate.split("|"), row = input.closest("tr"), box = document.createElement("tbody");
  box.innerHTML = `<tr>${marginCells(id, key, input.value)}</tr>`;
  const first = [...row.children].findIndex((td) => td.contains(input)) + 1;
  [...box.querySelectorAll("td")].forEach((td, i) => row.children[first + i].replaceWith(td));
}
function readModels() {
  const catalog = {}, rates = {};
  for (const card of $$("[data-model-card]")) {
    const c = (catalog[card.dataset.modelCard] = { labels: {} });
    $$("[data-cat]", card).forEach((x) => { c[x.dataset.cat] = x.type === "number" ? (x.value === "" ? "" : Number(x.value)) : x.value.trim(); });
    $$("[data-label]", card).forEach((x) => { c.labels[x.dataset.label] = x.value.trim(); });
    c.off = $$("[data-quality-on]", card).filter((x) => !x.checked).map((x) => x.dataset.qualityOn);
  }
  // an empty price box on an extra model = no price (it stays hidden); on your own models it keeps the old price
  $$("[data-rate]").forEach((x) => { const [m, k] = x.dataset.rate.split("|"); if (x.value === "" && !MODELS[m]?.extra) return; (rates[m] ||= {})[k] = x.value === "" ? "" : Number(x.value); });
  return {
    catalog, rates,
    modelsOff: $$("[data-model-on]").filter((x) => !x.checked).map((x) => x.dataset.modelOn),
    extraOn: $$("[data-extra-on]").filter((x) => x.checked).map((x) => x.dataset.extraOn),
    defaultModel: $("#setDefaultModel").value,
    // models left off the home page list (house button off); ones not listed here keep their old setting
    homeHidden: (() => { const rows = $$("[data-order-id]"), listed = rows.map((x) => x.dataset.orderId); return [...rows.filter((x) => x.querySelector(".ord-home.off")).map((x) => x.dataset.orderId), ...(state.data.settings.homeHidden || []).filter((id) => !listed.includes(id))]; })(),
    // the list order as arranged, then any model not in the list keeps its old place after those
    modelOrder: (() => { const now = $$("[data-order-id]").map((x) => x.dataset.orderId); return [...now, ...(state.data.settings.modelOrder || []).filter((id) => !now.includes(id))]; })(),
  };
}

export { modelsForm, renderModels, readModels, updateMargin };
