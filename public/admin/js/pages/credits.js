// Page: API credits.
import { DAY, esc, now, n0, money, fmtDT, fmtDate, fmtTime, ICONS } from "../core/format.js";
import { state, stats, creditsPerDay } from "../core/state.js";
import { lineChart, chartPanel, charts } from "../ui/charts.js";
import { userCell, tile } from "../ui/parts.js";

// Connected BeatAPI account: top-ups come in by themselves (checked every 10 minutes)
// a top-up typed by hand that BeatAPI also lists (same amount, within 2 days)
const twin = (t, all) => all.some((x) => x.source === "beatapi" && Math.abs(x.usd - t.usd) < 0.01 && Math.abs(x.at - t.at) < 2 * DAY);
function beatBox(b) {
  if (!b?.connected) return `<div class="alert warn" style="margin-bottom:12px">${ICONS.warn}<div><b>Top-ups are typed by hand.</b> Connect your BeatAPI account and every top-up comes in by itself, with the exact amount paid.<div style="margin-top:8px"><button class="btn sm primary" id="beatConnect">Connect BeatAPI account</button></div></div></div>`;
  return `<div class="alert ${b.error ? "bad" : "ok"}" style="margin-bottom:12px">${b.error ? ICONS.warn : ICONS.ok}<div><b>${b.error ? "BeatAPI account: last check failed" : "BeatAPI account connected"}</b> · token …${esc(b.end || "")}<br>
    ${b.error ? esc(b.error) : "Top-ups come in by themselves, checked every 10 minutes."}${b.lastSync ? ` Last check ${esc(fmtDT(b.lastSync))}.` : ""} Delete any top-up you also typed by hand, so it isn't counted twice.
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="beatSync">${ICONS.refresh}Check now</button><button class="btn sm ghost" id="beatConnect">Change token</button><button class="btn sm danger-ghost" id="beatRemove">Disconnect</button></div></div></div>`;
}
function renderCredits() {
  const d = state.data, s = stats();
  const diff = d.kie.balance - s.expectedBalance;
  charts.length = 0;
  charts.push({ id: "chCredits30", draw: (el) => lineChart(el, creditsPerDay(30), "credits", "var(--c-credit)", "API credits used"), rows: () => creditsPerDay(30), cols: [{ key: "credits", label: "Credits used" }] });
  const byUser = d.users.map((u) => {
    const list = d.videos.filter((v) => v.userId === u.id && v.timestamps.requestedAt >= now() - 30 * DAY);
    const c = list.reduce((t, v) => t + (v.kie?.creditsConsumed || 0), 0);
    return { u, c, n: list.filter((v) => v.status === "completed").length };
  }).filter((x) => x.c > 0).sort((a, b) => b.c - a.c);
  return `
    ${d.kie.balance < d.settings.lowBalanceAlert ? `<div class="alert bad">${ICONS.warn}<div><b>Low balance.</b> Top up on BeatAPI, then record the top-up here so costs stay accurate.</div></div>` : ""}
    <div class="grid g-4">
      <div class="tile hero-tile">
        <div class="tile-label">BeatAPI balance</div>
        <div class="tile-value">${n0(d.kie.balance)}<small>credits</small></div>
        <div class="tile-foot">worth ${money(d.kie.balance * s.costPerCredit)}</div>
      </div>
      ${tile("Used today", n0(s.creditsToday), `${money(s.creditsToday * s.costPerCredit)}`)}
      ${tile("Used, 7 days", n0(s.credits7), `${n0(s.perDay7)} per day · ${money(s.credits7 * s.costPerCredit)}`)}
      ${tile("Runway", s.daysLeft == null ? "—" : `${Math.floor(s.daysLeft)}<small>days</small>`, "at the last 7 days' pace")}
    </div>
    <div class="grid g-21">
      ${chartPanel("chCredits30", "Credits used per day", "Last 30 days, by completion date")}
      <section class="panel">
        <div class="panel-head"><div><h3>Reconciliation</h3><p>Do our records match BeatAPI?</p></div></div>
        <dl class="kv">
          <dt>Credits bought (top-ups)</dt><dd>${n0(s.totalTopupCredits)}</dd>
          <dt>Used by tracked videos</dt><dd>− ${n0(s.allUsed)}</dd>
          <dt>Expected balance</dt><dd>${n0(s.expectedBalance)}</dd>
          <dt>BeatAPI reports</dt><dd>${n0(d.kie.balance)}</dd>
          <dt>Difference</dt><dd style="color:${diff === 0 ? "#53c556" : "var(--warn)"}">${diff > 0 ? "+" : ""}${n0(diff)}</dd>
        </dl>
        <div style="margin-top:14px">${diff === 0
          ? `<div class="alert ok">${ICONS.ok}<div><b>Matches.</b> Every credit BeatAPI charged is linked to a tracked video.</div></div>`
          : `<div class="alert warn">${ICONS.warn}<div><b>Doesn't match by ${n0(Math.abs(diff))} credits.</b> ${diff < 0 ? "BeatAPI charged more than our videos account for: check for untracked usage of the API key or missing top-ups." : "A top-up may not be recorded here yet."}</div></div>`}</div>
        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn sm" id="refreshBal">${ICONS.refresh}Refresh from BeatAPI</button>
          <span class="tile-foot" style="align-self:center">Checked ${esc(fmtDT(d.kie.checkedAt))}</span>
        </div>
      </section>
    </div>
    <div class="grid g-2">
      <section class="panel">
        <div class="panel-head"><div><h3>Top-ups</h3><p>Credits you bought on BeatAPI, and what you paid</p></div><span class="spacer"></span><button class="btn sm${d.beat?.connected ? "" : " primary"}" id="addTopup">${ICONS.plus}Record by hand</button></div>
        ${beatBox(d.beat)}
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Date</th><th class="num">Credits</th><th class="num">Paid</th><th class="num">Per credit</th><th>From</th><th>Note</th><th></th></tr></thead>
        <tbody>${d.topups.length ? [...d.topups].sort((a, b) => b.at - a.at).map((t) => `<tr><td class="when">${esc(fmtDate(t.at))}<small>${esc(fmtTime(t.at))}</small></td><td class="num">${n0(t.credits)}</td><td class="num">${money(t.usd)}</td><td class="num">${money(t.usd / t.credits)}</td><td>${t.source === "beatapi" ? '<span class="pill ok">BeatAPI</span>' : twin(t, d.topups) ? '<span class="pill warn" title="BeatAPI has a top-up of the same amount within 2 days: delete this one if it is the same">by hand · same as BeatAPI?</span>' : '<span class="dim">by hand</span>'}</td><td class="dim">${esc(t.note || "")}</td><td><button class="btn sm danger-ghost" data-topup-del="${esc(t.id)}">Delete</button></td></tr>`).join("") : `<tr class="empty-row"><td colspan="7">No top-ups yet.</td></tr>`}</tbody></table></div>
      </section>
      <section class="panel">
        <div class="panel-head"><div><h3>Usage by user</h3><p>Last 30 days</p></div></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>User</th><th class="num">Made</th><th class="num">API credits</th><th class="num">Cost</th></tr></thead>
        <tbody>${byUser.length ? byUser.map((x) => `<tr class="clickable" data-user="${esc(x.u.id)}"><td>${userCell(x.u)}</td><td class="num">${n0(x.n)}</td><td class="num">${n0(x.c)}</td><td class="num">${money(x.c * s.costPerCredit)}</td></tr>`).join("") : `<tr class="empty-row"><td colspan="4">No usage yet.</td></tr>`}</tbody></table></div>
      </section>
    </div>`;
}

export { renderCredits };
