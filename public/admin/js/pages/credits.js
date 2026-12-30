// Page: BeatAPI wallet. Everything about the money in the BeatAPI account, in one place:
// do you need to add money, the balance, top-ups, the check against BeatAPI's own records,
// how fast it is used and which customers' credits it has to cover.
import { DAY, API_PER_CREDIT, esc, now, n0, money, fmtDT, fmtDate, fmtTime, startOfDay, ICONS } from "../core/format.js";
import { state, stats, creditsPerDay, removedName } from "../core/state.js";
import { lineChart, chartPanel, charts } from "../ui/charts.js";
import { userCell, tile, getPlan, planText } from "../ui/parts.js";

const usd = (credits) => money(Math.round(credits * 0.5) / 100); // BeatAPI credits → dollars, to the cent
// a top-up typed by hand that BeatAPI also lists (same amount, within 2 days)
const twin = (t, all) => all.some((x) => x.source === "beatapi" && Math.abs(x.usd - t.usd) < 0.01 && Math.abs(x.at - t.at) < 2 * DAY);

// Connected BeatAPI account: top-ups come in by themselves (checked every 10 minutes)
function beatBox(b) {
  if (!b?.connected) return `<div class="alert warn" style="margin-bottom:12px">${ICONS.warn}<div><b>Top-ups are typed by hand.</b> Connect your BeatAPI account and every top-up comes in by itself, with the exact amount paid.<div style="margin-top:8px"><button class="btn sm primary" id="beatConnect">Connect BeatAPI account</button></div></div></div>`;
  return `<div class="alert ${b.error ? "bad" : "ok"}" style="margin-bottom:12px">${b.error ? ICONS.warn : ICONS.ok}<div><b>${b.error ? "BeatAPI account: last check failed" : "Connected to your BeatAPI account"}</b> · token …${esc(b.end || "")}<br>
    ${b.error ? esc(b.error) : "New top-ups appear here by themselves (checked every 10 minutes)."}${b.lastSync ? ` Last check ${esc(fmtDT(b.lastSync))}.` : ""}
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="beatSync">${ICONS.refresh}Check now</button><button class="btn sm ghost" id="beatConnect">Change token</button><button class="btn sm danger-ghost" id="beatRemove">Disconnect</button></div></div></div>`;
}

// Do our records match BeatAPI? With the account connected, BeatAPI's own list of charges is the
// truth: top-ups − every charge = balance, and every charge is either a generation here or listed.
function reconPanel(d, s) {
  const u = d.beat?.usage, bought = s.totalTopupCredits, row = (k, v, cls = "") => `<dt>${k}</dt><dd${cls ? ` style="color:${cls}"` : ""}>${v}</dd>`;
  const head = `<div class="panel-head"><div><h3>Does it match BeatAPI?</h3><p>${u?.spent != null ? `Checked against BeatAPI's own list of ${n0(u.charges)} charges, ${esc(fmtDT(u.at))}` : "Our records compared with the BeatAPI balance"}</p></div></div>`;
  if (!u || u.spent == null) {
    const diff = d.kie.balance - s.expectedBalance;
    return `<section class="panel">${head}
      <dl class="kv">${row("Top-ups", usd(bought))}${row("Used here", "− " + usd(s.allUsed))}${row("Should be left", usd(s.expectedBalance))}${row("BeatAPI says", usd(d.kie.balance))}${row("Difference", (diff > 0 ? "+" : "") + usd(diff), Math.abs(diff) < 1 ? "#53c556" : "var(--warn)")}</dl>
      <div style="margin-top:14px"><div class="alert warn">${ICONS.warn}<div>${u?.error ? `<b>${esc(u.error)}.</b> ` : ""}Connect your BeatAPI account (Top-ups, on the left) for an exact check.</div></div></div></section>`;
  }
  const spent = u.spent / 0.005, expected = bought - spent, diff = d.kie.balance - expected, outside = u.outside || [], outUsd = outside.reduce((t, x) => t + x.usd, 0);
  return `<section class="panel">${head}
    <dl class="kv">${row("Top-ups", usd(bought))}${row("BeatAPI charged", "− " + money(u.spent))}${row("Should be left", usd(expected))}${row("BeatAPI says", usd(d.kie.balance))}${row("Difference", (diff > 0 ? "+" : "") + usd(diff), Math.abs(diff) < 1 ? "#53c556" : "var(--warn)")}</dl>
    <dl class="kv" style="margin-top:10px">${row("Made on this site", `${money(u.ours.usd)} · ${n0(u.ours.n)}`)}${row("Not made on this site", `${money(outUsd)} · ${n0(outside.length)}`, outside.length ? "var(--warn)" : "")}</dl>
    <div style="margin-top:14px">${Math.abs(diff) < 1
      ? `<div class="alert ok">${ICONS.ok}<div><b>Yes, it matches.</b> Top-ups − charges = the balance.${outside.length ? ` ${n0(outside.length)} charge${outside.length === 1 ? " was" : "s were"} made with this BeatAPI account outside this site (another site using the same key, or tests): listed below.` : " Every charge was made on this site."}</div></div>`
      : `<div class="alert warn">${ICONS.warn}<div><b>Off by ${usd(Math.abs(diff))}.</b> A charge or top-up may still be on its way; it is checked again every 10 minutes.</div></div>`}</div>
    ${outside.length ? `<details style="margin-top:10px"><summary class="tile-foot" style="cursor:pointer">Charges not made on this site (${n0(outside.length)})</summary><div class="table-wrap" style="margin-top:8px"><table class="tbl"><tbody>${outside.map((x) => `<tr><td class="when">${esc(fmtDate(x.at))}<small>${esc(fmtTime(x.at))}</small></td><td class="mono">${esc(x.model)}</td><td class="num">${money(x.usd)}</td></tr>`).join("")}</tbody></table></div></details>` : ""}
  </section>`;
}

function renderCredits() {
  const d = state.data, s = stats(), p = getPlan(d), [cls, head, why] = planText(p);
  const byId = (id) => d.users.find((u) => u.id === id) || { id, name: removedName(id), email: "" };
  charts.length = 0;
  // when money runs out (only if it will), otherwise how much is used per day
  if (p.perDay > 0 && p.missing) {
    const len = Math.min(60, Math.max(7, Math.ceil(p.daysLeft) + 3)), t0 = startOfDay(now());
    const rows = () => Array.from({ length: len }, (_, i) => ({ day: t0 + i * DAY, left: Math.max(0, p.balance - p.perDay * i) }));
    charts.push({ id: "chWallet", draw: (el) => lineChart(el, rows(), "left", "var(--c-credit)", "Estimated credits left"), rows, cols: [{ key: "left", label: "Estimated credits left" }] });
  } else charts.push({ id: "chWallet", draw: (el) => lineChart(el, creditsPerDay(30), "credits", "var(--c-credit)", "API credits used"), rows: () => creditsPerDay(30), cols: [{ key: "credits", label: "Credits used" }] });
  const chartTitle = p.perDay > 0 && p.missing ? ["When the money runs out", `If nothing is added: about ${usd(p.perDay)} a day`] : ["Used per day", "Last 30 days, in BeatAPI credits ($0.005 each)"];
  const custs = p.customers.filter((c) => c.left > 0).sort((a, b) => b.needed - a.needed);
  const tops = [...d.topups].sort((a, b) => b.at - a.at);
  return `
    <section class="panel status-card status-${cls}">
      <div class="status-icon">${cls === "ok" ? ICONS.ok : ICONS.warn}</div>
      <div class="status-text"><b>${esc(head)}</b><span>${esc(why)}</span></div>
      ${p.missing ? `<a class="btn primary" href="https://beatapi.io/dashboard/billing" target="_blank" rel="noopener">Add money on BeatAPI</a>` : ""}
    </section>
    <div class="grid g-4">
      ${tile("Money in the wallet", money(d.kie.balance * 0.005), `${n0(d.kie.balance)} BeatAPI credits`, "hero-tile")}
      ${tile("Needed for credits sold", usd(p.needed), p.needed ? "the most customers' credits can cost" : "no customer has credits")}
      ${tile(p.missing ? "Missing" : "Spare", `<span class="${p.missing ? "neg" : "pos"}">${usd(p.missing || Math.max(0, p.balance - p.needed))}</span>`, p.missing ? "add this to cover every credit sold" : "after every credit sold is used")}
      ${tile("Used per day", p.perDay ? usd(p.perDay) : "—", p.perDay ? (s.daysLeft != null ? `money lasts about ${n0(Math.floor(s.daysLeft))} days` : "") : "nothing made in the last 7 days")}
    </div>
    <div class="grid g-21">
      <section class="panel">
        <div class="panel-head"><div><h3>Top-ups</h3><p>Money you added to BeatAPI</p></div><span class="spacer"></span><button class="btn sm${d.beat?.connected ? " ghost" : " primary"}" id="addTopup">${ICONS.plus}Record by hand</button></div>
        ${beatBox(d.beat)}
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Date</th><th class="num">Paid</th><th class="num">Credits</th><th>From</th><th>Note</th><th></th></tr></thead>
        <tbody>${tops.length ? tops.map((t) => `<tr><td class="when">${esc(fmtDate(t.at))}<small>${esc(fmtTime(t.at))}</small></td><td class="num"><b>${money(t.usd)}</b></td><td class="num">${n0(t.credits)}</td><td>${t.source === "beatapi" ? '<span class="pill ok">BeatAPI</span>' : twin(t, d.topups) ? '<span class="pill warn" style="white-space:nowrap" title="BeatAPI has a top-up of the same amount within 2 days: delete this one if it is the same">duplicate?</span>' : '<span class="dim">by hand</span>'}</td><td class="dim">${esc(t.note || "")}</td><td>${t.source === "beatapi" ? "" : `<button class="btn sm danger-ghost" data-topup-del="${esc(t.id)}">Delete</button>`}</td></tr>`).join("") : `<tr class="empty-row"><td colspan="6">No top-ups yet.</td></tr>`}</tbody>
        ${tops.length ? `<tfoot><tr><td>Total</td><td class="num"><b>${money(tops.reduce((t, x) => t + (Number(x.usd) || 0), 0))}</b></td><td class="num">${n0(tops.reduce((t, x) => t + x.credits, 0))}</td><td colspan="3"></td></tr></tfoot>` : ""}</table></div>
      </section>
      ${reconPanel(d, s)}
    </div>
    ${chartPanel("chWallet", chartTitle[0], chartTitle[1])}
    <section class="panel">
      <div class="panel-head"><div><h3>Customers' credits the wallet has to cover</h3><p>Worst case: 1 customer credit costs at most ${API_PER_CREDIT} BeatAPI credits ($${(API_PER_CREDIT * 0.005).toFixed(2)})</p></div></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Customer</th><th class="num">Credits left</th><th class="num">Can cost at most</th><th class="num">Ends</th></tr></thead>
      <tbody>${custs.length ? custs.map((u) => `<tr class="clickable" data-user="${esc(u.id)}"><td>${userCell(byId(u.id))}</td><td class="num">${n0(u.left)}</td><td class="num">${usd(u.needed)}</td><td class="num">${u.endsAt == null ? "No time limit" : esc(fmtDT(u.endsAt, false))}</td></tr>`).join("") : `<tr class="empty-row"><td colspan="4">No customer has credits.</td></tr>`}</tbody></table></div>
    </section>`;
}

export { renderCredits };
