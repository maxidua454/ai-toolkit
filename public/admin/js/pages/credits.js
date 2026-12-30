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
    ${b.error ? esc(b.error) : "Top-ups come in by themselves, checked every 10 minutes."}${b.lastSync ? ` Last check ${esc(fmtDT(b.lastSync))}.` : ""} If you also typed one by hand, delete that one so it isn't counted twice.
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="beatSync">${ICONS.refresh}Check now</button><button class="btn sm ghost" id="beatConnect">Change token</button><button class="btn sm danger-ghost" id="beatRemove">Disconnect</button></div></div></div>`;
}
// Do our records match BeatAPI? With the account connected, BeatAPI's own list of charges is the
// truth: top-ups − every charge = balance, and every charge is either a Graphico generation or listed.
function reconPanel(d, s) {
  const u = d.beat?.usage, bought = s.totalTopupCredits, row = (k, v, cls = "") => `<dt>${k}</dt><dd${cls ? ` style="color:${cls}"` : ""}>${v}</dd>`;
  const foot = `<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="refreshBal">${ICONS.refresh}Refresh from BeatAPI</button><span class="tile-foot" style="align-self:center">Checked ${esc(fmtDT(d.kie.checkedAt))}</span></div>`;
  if (!u || u.spent == null) {
    const diff = d.kie.balance - s.expectedBalance;
    return `<section class="panel"><div class="panel-head"><div><h3>Reconciliation</h3><p>Do our records match BeatAPI?</p></div></div>
      <dl class="kv">${row("Credits bought (top-ups)", n0(bought))}${row("Used by tracked generations", "− " + n0(s.allUsed))}${row("Expected balance", n0(s.expectedBalance))}${row("BeatAPI reports", n0(d.kie.balance))}${row("Difference", (diff > 0 ? "+" : "") + n0(diff), Math.abs(diff) < 1 ? "#53c556" : "var(--warn)")}</dl>
      <div style="margin-top:14px"><div class="alert warn">${ICONS.warn}<div>${u?.error ? `<b>${esc(u.error)}.</b> ` : ""}Connect your BeatAPI account (below) for an exact check: BeatAPI's own list of charges is then compared with every generation.</div></div></div>${foot}</section>`;
  }
  const spent = u.spent / 0.005, expected = bought - spent, diff = d.kie.balance - expected, outside = u.outside || [], outUsd = outside.reduce((t, x) => t + x.usd, 0);
  return `<section class="panel"><div class="panel-head"><div><h3>Reconciliation</h3><p>Checked against BeatAPI's own list of charges (${n0(u.charges)}), ${esc(fmtDT(u.at))}</p></div></div>
    <dl class="kv">${row("Credits bought (top-ups)", n0(bought))}${row("Charged by BeatAPI", "− " + n0(spent) + ` <small class="dim">${money(u.spent)}</small>`)}${row("Expected balance", n0(expected))}${row("BeatAPI reports", n0(d.kie.balance))}${row("Difference", (diff > 0 ? "+" : "") + n0(diff), Math.abs(diff) < 1 ? "#53c556" : "var(--warn)")}</dl>
    <dl class="kv" style="margin-top:10px">${row("Graphico generations", `${money(u.ours.usd)} · ${n0(u.ours.n)}`)}${row("Not made on this site", `${money(outUsd)} · ${n0(outside.length)}`, outside.length ? "var(--warn)" : "")}</dl>
    <div style="margin-top:14px">${Math.abs(diff) < 1
      ? `<div class="alert ok">${ICONS.ok}<div><b>Matches BeatAPI.</b> Top-ups − charges = the balance.${outside.length ? ` ${n0(outside.length)} charge${outside.length === 1 ? " was" : "s were"} made with this BeatAPI account outside this site (another site using the same key, or tests): listed below.` : " Every charge is a Graphico generation."}</div></div>`
      : `<div class="alert warn">${ICONS.warn}<div><b>Doesn't match by ${n0(Math.abs(diff))} credits.</b> A charge or top-up may still be on its way; it is checked again every 10 minutes.</div></div>`}</div>
    ${outside.length ? `<details style="margin-top:10px"><summary class="tile-foot" style="cursor:pointer">Charges not made on this site (${n0(outside.length)})</summary><div class="table-wrap" style="margin-top:8px"><table class="tbl"><tbody>${outside.map((x) => `<tr><td class="when">${esc(fmtDate(x.at))}<small>${esc(fmtTime(x.at))}</small></td><td class="mono">${esc(x.model)}</td><td class="num">${money(x.usd)}</td></tr>`).join("")}</tbody></table></div></details>` : ""}
    ${foot}</section>`;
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
      ${reconPanel(d, s)}
    </div>
    <div class="grid g-2">
      <section class="panel">
        <div class="panel-head"><div><h3>Top-ups</h3><p>Credits you bought on BeatAPI, and what you paid</p></div><span class="spacer"></span><button class="btn sm${d.beat?.connected ? "" : " primary"}" id="addTopup">${ICONS.plus}Record by hand</button></div>
        ${beatBox(d.beat)}
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Date</th><th class="num">Credits</th><th class="num">Paid</th><th class="num">Per credit</th><th>From</th><th>Note</th><th></th></tr></thead>
        <tbody>${d.topups.length ? [...d.topups].sort((a, b) => b.at - a.at).map((t) => `<tr><td class="when">${esc(fmtDate(t.at))}<small>${esc(fmtTime(t.at))}</small></td><td class="num">${n0(t.credits)}</td><td class="num">${money(t.usd)}</td><td class="num">${money(t.usd / t.credits)}</td><td>${t.source === "beatapi" ? '<span class="pill ok">BeatAPI</span>' : twin(t, d.topups) ? '<span class="pill warn" style="white-space:nowrap" title="BeatAPI has a top-up of the same amount within 2 days: delete this one if it is the same">duplicate?</span>' : '<span class="dim">by hand</span>'}</td><td class="dim">${esc(t.note || "")}</td><td>${t.source === "beatapi" ? "" : `<button class="btn sm danger-ghost" data-topup-del="${esc(t.id)}">Delete</button>`}</td></tr>`).join("") : `<tr class="empty-row"><td colspan="7">No top-ups yet.</td></tr>`}</tbody></table></div>
      </section>
      <section class="panel">
        <div class="panel-head"><div><h3>Usage by user</h3><p>Last 30 days</p></div></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>User</th><th class="num">Made</th><th class="num">API credits</th><th class="num">Cost</th></tr></thead>
        <tbody>${byUser.length ? byUser.map((x) => `<tr class="clickable" data-user="${esc(x.u.id)}"><td>${userCell(x.u)}</td><td class="num">${n0(x.n)}</td><td class="num">${n0(x.c)}</td><td class="num">${money(x.c * s.costPerCredit)}</td></tr>`).join("") : `<tr class="empty-row"><td colspan="4">No usage yet.</td></tr>`}</tbody></table></div>
      </section>
    </div>`;
}

export { renderCredits };
