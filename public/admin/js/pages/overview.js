// Page: Home. Only the few things the owner needs every day: what to do now, money, the BeatAPI
// wallet, what was made today, and the latest work. Details live on their own pages.
import { esc, n0, money, hasCredits, fmtDate, fmtTime, fmtDur, ICONS } from "../core/format.js";
import { state, stats, videosPerDay, removedName } from "../core/state.js";
import { stackedColumns, chartPanel, charts } from "../ui/charts.js";
import { alertsHTML, getPlan, statusBadge, userCell, settingsText, endAt } from "../ui/parts.js";
import { usdOf } from "./money.js";
import { pendingCount } from "./payments.js";

// the latest few, with only what matters: when, who, what, done or not, how long
function latest(list) {
  if (!list.length) return `<div class="table-wrap"><table class="tbl"><tbody><tr class="empty-row"><td>Nothing made yet.</td></tr></tbody></table></div>`;
  return `<div class="table-wrap"><table class="tbl"><thead><tr><th>When</th><th>Customer</th><th>What</th><th>Status</th><th class="num">Took</th></tr></thead><tbody>${list.map((v) => {
    const u = state.data.users.find((x) => x.id === v.userId) || { id: v.userId, name: removedName(v.userId), email: "" }, e = endAt(v);
    return `<tr class="clickable" data-video="${esc(v.id)}"><td class="when">${esc(fmtDate(v.timestamps.requestedAt))}<small>${esc(fmtTime(v.timestamps.requestedAt))}</small></td><td>${userCell(u)}</td><td class="mono">${esc(settingsText(v))}</td><td>${statusBadge(v)}</td><td class="num">${e ? fmtDur(e - v.timestamps.requestedAt) : "…"}</td></tr>`;
  }).join("")}</tbody></table></div>`;
}

// one big number with a link to the page that explains it
const card = (href, label, value, foot, cls = "") => `<a class="tile home-card ${cls}" href="${href}"><div class="tile-label">${label}</div><div class="tile-value">${value}</div><div class="tile-foot">${foot}</div><span class="home-go" aria-hidden="true">→</span></a>`;

function renderOverview() {
  const d = state.data, s = stats(), p = getPlan(d), pays = d.payments || [];
  charts.length = 0;
  charts.push({ id: "chVideos", draw: (el) => stackedColumns(el, videosPerDay(14), [{ key: "completed", label: "Done", color: "var(--c-done)" }, { key: "failed", label: "Failed", color: "var(--c-fail)" }]), rows: () => videosPerDay(14), cols: [{ key: "completed", label: "Done" }, { key: "failed", label: "Failed" }] });
  const received = pays.reduce((t, x) => t + usdOf(x), 0);
  const cost = d.videos.reduce((t, v) => t + (v.kie?.creditsConsumed || 0), 0) * 0.005, profit = received - cost;
  const wallet = d.kie.balance * 0.005, owed = p.needed * 0.005, enough = wallet >= owed;
  const paying = new Set(pays.filter((x) => Number(x.paid) > 0).map((x) => x.userId)).size, withCredits = d.users.filter((u) => hasCredits(u) && u.credits.left > 0).length;
  const pend = pendingCount();
  const todo = pend ? `<div class="alert warn">${ICONS.warn}<div><b>${n0(pend)} payment${pend === 1 ? "" : "s"} to check.</b> A customer sent a payment screenshot. <a class="link-btn" href="#/payments">Check now</a></div></div>` : "";
  return `
    <section class="home-block"><h2 class="block-title">Needs your attention</h2>${todo}${todo && /All good/.test(alertsHTML(s)) ? "" : alertsHTML(s)}</section>
    <div class="grid g-4">
      ${card("#/money", "Money received", money(received), `${n0(pays.length)} payment${pays.length === 1 ? "" : "s"}, all time`, "hero-tile")}
      ${card("#/money", "Profit so far", `<span class="${profit < 0 ? "neg" : "pos"}">${money(profit)}</span>`, `money received − ${money(cost)} BeatAPI cost`)}
      ${card("#/credits", "BeatAPI wallet", money(wallet), enough ? `<span class="up">enough for every credit sold</span>` : `<span class="down">add ${money(owed - wallet)} to cover every credit sold</span>`)}
      ${card("#/videos", "Made today", n0(s.today.ok), `${s.today.failed} failed · ${s.inProgress} making now`)}
    </div>
    <div class="grid g-21">
      ${chartPanel("chVideos", "Made per day", "Last 14 days", [{ label: "Done", color: "var(--c-done)" }, { label: "Failed", color: "var(--c-fail)" }])}
      <section class="panel">
        <div class="panel-head"><div><h3>Your customers</h3><p>Who can sign in and who has credits</p></div></div>
        <dl class="kv">
          <dt>Customers</dt><dd>${n0(d.users.length)}</dd>
          <dt>Paid you at least once</dt><dd>${n0(paying)}</dd>
          <dt>Have credits now</dt><dd>${n0(withCredits)}</dd>
          <dt>Credits they can still use</dt><dd>${n0(s.customerCredits)}</dd>
        </dl>
        <div style="margin-top:16px"><a class="btn sm" href="#/users">Open customers</a></div>
      </section>
    </div>
    <section class="panel">
      <div class="panel-head"><div><h3>Latest videos &amp; images</h3><p>Click a line to see everything about it</p></div><span class="spacer"></span><a class="link-btn" href="#/videos">See all →</a></div>
      ${latest(d.videos.slice(0, 6))}
    </section>`;
}

export { renderOverview };
