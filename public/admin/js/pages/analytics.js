// Page: Analytics — visitors, page views, the sign-up funnel and studio use.
import { $, esc, n0, MODELS } from "../core/format.js";
import { state, userName } from "../core/state.js";
import { stackedColumns, lineChart, chartPanel, charts, drawCharts } from "../ui/charts.js";
import { tile } from "../ui/parts.js";

const RANGES = [[1, "Today"], [7, "7 days"], [30, "30 days"], [90, "90 days"]];
const PAGES = [{ key: "home", label: "Home page", color: "#338ced" }, { key: "signin", label: "Sign-in page", color: "#2fb39a" }, { key: "studio", label: "Studio", color: "#c98f2a" }];
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "—");
const toolName = (id) => MODELS[id]?.name || id;
let loading = 0;

async function load() {
  const days = state.an.days, my = ++loading;
  try {
    const d = await state.api.analytics(days, -new Date().getTimezoneOffset());
    if (my !== loading) return;
    state.an.data = d; state.an.error = null;
  } catch (err) { if (my === loading) state.an.error = err.message; }
  if (state.page === "analytics") { $("#page").innerHTML = renderAnalytics(); requestAnimationFrame(drawCharts); }
}
const reloadAnalytics = () => { state.an.data = null; load(); };

// Rows for the charts: each has a label for the axis and a title for the tooltip
function chartRows(d) {
  return d.rows.map((r) => {
    const t = new Date(r.t);
    return d.hourly
      ? { ...r, day: r.t, label: t.toLocaleTimeString(undefined, { hour: "numeric" }), title: `${t.toLocaleTimeString(undefined, { hour: "numeric" })} – ${new Date(r.t + 3600000).toLocaleTimeString(undefined, { hour: "numeric" })}` }
      : { ...r, day: r.t };
  });
}
function funnelHTML(f) {
  const top = Math.max(1, f[0].n);
  return `<div class="funnel">${f.map((s, i) => `
    <div class="fn-row">
      <div class="fn-top"><span class="fn-label">${i + 1}. ${esc(s.label)}</span><span class="fn-n">${n0(s.n)}</span></div>
      <div class="fn-bar"><span style="width:${Math.max(s.n ? 1.5 : 0, (s.n / top) * 100)}%"></span></div>
      ${i ? `<div class="fn-sub">${pct(s.n, f[i - 1].n)} of the step before${i > 1 ? ` · ${pct(s.n, f[0].n)} of visitors` : ""}</div>` : `<div class="fn-sub">unique people</div>`}
    </div>`).join("")}</div>`;
}
function toolsHTML(d) {
  if (!d.tools.length) return `<div class="tile-foot">Nothing made in this period yet.</div>`;
  const max = Math.max(...d.tools.map((t) => t.gens));
  return `<div class="table-wrap"><table class="tbl"><thead><tr><th>Tool</th><th>Kind</th><th class="num">Made</th><th class="num">Failed</th><th style="width:34%"></th></tr></thead><tbody>${d.tools.map((t) => `
    <tr><td>${esc(toolName(t.model))}</td><td class="dim">${MODELS[t.model]?.kind === "image" ? "Image" : "Video"}</td><td class="num">${n0(t.gens)}</td>
    <td class="num">${t.fails ? `${n0(t.fails)} <small class="dim">(${pct(t.fails, t.gens)})</small>` : `<span class="dim">0</span>`}</td>
    <td><div class="hbar"><span style="width:${(t.gens / max) * 100}%"></span></div></td></tr>`).join("")}</tbody></table></div>`;
}
// Most active customers in this period (from the latest 500 generations)
function topCustomers(d) {
  const by = new Map();
  for (const v of state.data.videos) {
    if (v.timestamps.requestedAt < d.from) continue;
    const x = by.get(v.userId) || { id: v.userId, n: 0, credits: 0, last: 0 };
    x.n++; x.credits += v.status === "failed" ? 0 : v.credits || 0; x.last = Math.max(x.last, v.timestamps.requestedAt);
    by.set(v.userId, x);
  }
  const list = [...by.values()].sort((a, b) => b.n - a.n).slice(0, 8);
  if (!list.length) return `<div class="tile-foot">No customer activity in this period.</div>`;
  return `<div class="table-wrap"><table class="tbl"><thead><tr><th>Customer</th><th class="num">Made</th><th class="num">Credits spent</th></tr></thead><tbody>${list.map((x) => `
    <tr class="clickable" data-user="${esc(x.id)}"><td>${esc(userName(x.id))}</td><td class="num">${n0(x.n)}</td><td class="num">${n0(x.credits)}</td></tr>`).join("")}</tbody></table></div>`;
}

function renderAnalytics() {
  charts.length = 0;
  const a = state.an, d = a.data;
  const head = `<div class="toolbar">
      <div class="seg" data-seg="anrange">${RANGES.map(([k, l]) => `<button data-v="${k}" class="${a.days === k ? "is-on" : ""}">${l}</button>`).join("")}</div>
      <span class="an-note">Bots and your own visits (signed in to admin) aren't counted.</span>
    </div>`;
  if (!d || d.days !== a.days) {
    if (!a.error) load();
    return head + (a.error ? `<div class="alert bad"><div><b>Couldn't load analytics.</b> ${esc(a.error)}</div></div>` : `<div class="panel"><div class="tile-foot">Loading…</div></div>`);
  }
  const rows = chartRows(d), t = d.totals, per = d.hourly ? "hour" : "day";
  const hours = d.byHour.map((h, i) => ({ ...h, day: i, label: String(i).padStart(2, "0"), title: `${String(i).padStart(2, "0")}:00 – ${String((i + 1) % 24).padStart(2, "0")}:00` }));
  charts.push(
    { id: "anViews", draw: (el) => stackedColumns(el, rows, PAGES), rows: () => rows, cols: PAGES.map((p) => ({ key: p.key, label: p.label })), first: d.hourly ? "Hour" : "Day" },
    { id: "anVisitors", draw: (el) => lineChart(el, rows, "visitors", "#338ced", "Unique visitors"), rows: () => rows, cols: [{ key: "visitors", label: "Unique visitors" }], first: d.hourly ? "Hour" : "Day" },
    { id: "anGens", draw: (el) => stackedColumns(el, rows.map((r) => ({ ...r, ok: Math.max(0, r.gens - r.fails) })), [{ key: "ok", label: "Made", color: "var(--c-done)" }, { key: "fails", label: "Failed (credits returned)", color: "var(--c-fail)" }]), rows: () => rows, cols: [{ key: "gens", label: "Started" }, { key: "fails", label: "Failed" }], first: d.hourly ? "Hour" : "Day" },
    { id: "anSignups", draw: (el) => stackedColumns(el, rows, [{ key: "signups", label: "Sign-ups", color: "#2fb39a" }]), rows: () => rows, cols: [{ key: "signups", label: "Sign-ups" }], first: d.hourly ? "Hour" : "Day" },
    { id: "anHours", draw: (el) => stackedColumns(el, hours, [{ key: "gens", label: "Generations", color: "var(--c-credit)" }]), rows: () => hours, cols: [{ key: "views", label: "Page views" }, { key: "gens", label: "Generations" }], first: "Hour" },
  );
  const videos = d.tools.filter((x) => MODELS[x.model]?.kind !== "image").reduce((s, x) => s + x.gens, 0), images = t.gens - videos;
  const packs = Object.entries(d.packs).sort((x, y) => y[1] - x[1]);
  return head + `
    <div class="grid g-4">
      ${tile("Unique visitors", n0(t.visitors), `${n0(t.views)} page views · ${t.visitors ? (t.views / t.visitors).toFixed(1) : "0"} per visitor`)}
      ${tile("Page views", n0(t.views), PAGES.map((p) => `${p.label.replace(" page", "")} ${n0(d.pages[p.key])}`).join(" · "))}
      ${tile("New sign-ups", n0(t.signups), `${pct(t.signups, t.visitors)} of visitors · ${n0(d.funnel[4].n)} got credits`)}
      ${tile("Generations", n0(t.gens), `${n0(videos)} videos · ${n0(images)} images · ${n0(t.fails)} failed`)}
    </div>
    <div class="grid g-2">
      ${chartPanel("anViews", "Page views", `Per ${per}, by page`, PAGES)}
      ${chartPanel("anVisitors", "Unique visitors", `Different people per ${per}`)}
    </div>
    <div class="grid g-21">
      <section class="panel">
        <div class="panel-head"><div><h3>Sign-up funnel</h3><p>From first visit to first creation · steps 4–6 are the people who signed up in this period</p></div></div>
        ${funnelHTML(d.funnel)}
      </section>
      <section class="panel">
        <div class="panel-head"><div><h3>Pages</h3><p>Views in this period</p></div></div>
        <dl class="kv">${PAGES.map((p) => `<dt><i class="kv-dot" style="background:${p.color}"></i>${esc(p.label)}</dt><dd>${n0(d.pages[p.key])}</dd>`).join("")}
          <dt>Saw the prices</dt><dd>${n0(d.funnel[1].n)} people</dd></dl>
        <div class="section-label" style="margin-top:18px">Packs clicked</div>
        ${packs.length ? `<dl class="kv">${packs.map(([n, c]) => `<dt>${esc(n)}</dt><dd>${n0(c)}</dd>`).join("")}</dl>` : `<div class="tile-foot">No pack clicked yet.</div>`}
      </section>
    </div>
    <div class="grid g-2">
      ${chartPanel("anGens", "Generations", `Started per ${per}`, [{ label: "Made", color: "var(--c-done)" }, { label: "Failed (credits returned)", color: "var(--c-fail)" }])}
      ${chartPanel("anSignups", "Sign-ups", `New accounts per ${per}`)}
    </div>
    <div class="grid g-21">
      <section class="panel"><div class="panel-head"><div><h3>Tools used</h3><p>Most used first · failures get their credits back</p></div></div>${toolsHTML(d)}</section>
      <section class="panel"><div class="panel-head"><div><h3>Top customers</h3><p>Most generations in this period · click for their profile</p></div></div>${topCustomers(d)}</section>
    </div>
    ${chartPanel("anHours", "Busiest hours", "Generations by hour of the day, your time")}`;
}

export { renderAnalytics, reloadAnalytics };
