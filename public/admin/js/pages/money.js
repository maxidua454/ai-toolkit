// Page: Money. What customers paid (any currency, with discounts), what BeatAPI cost, and the profit,
// for today, 7 days, 30 days, this month or all time. Payments are added, changed and deleted here.
import { DAY, API_PER_CREDIT, esc, now, n0, money, fmtDate, fmtTime, startOfDay, ICONS } from "../core/format.js";
import { state, stats, removedName } from "../core/state.js";
import { tile, userCell, getPlan } from "../ui/parts.js";

const mf = { range: "30d" }; // kept while the page refreshes
const RANGES = [["today", "Today"], ["7d", "7 days"], ["30d", "30 days"], ["month", "This month"], ["all", "All time"]];
const SIGN = { INR: "₹", LKR: "Rs ", USD: "$" };
const SOURCE = { manual: "Added here", grant: "Given credits", added: "Added credits", order: "Payment page" };

const fxOf = () => state.data.fx || { INR: 100, LKR: 360, USD: 1 };
// dollars actually received: the amount paid at the owner's fixed rate (₹100 = $1). Used for every total and the profit.
const usdOf = (p, key = "paid") => (Number(p[key]) || 0) / (fxOf()[p.currency] || 1);
// the pack's list price in dollars, when typed (e.g. $49.99 for the Pro pack); shown for reference only
const listOf = (p) => p.usd != null ? Number(p.usd) : usdOf(p) + usdOf(p, "discount");
const local = (cur, n) => `${SIGN[cur] || ""}${Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const payments = () => state.data.payments || [];
const paymentsOf = (uid) => payments().filter((p) => p.userId === uid);
const paidUsd = (uid) => paymentsOf(uid).reduce((s, p) => s + usdOf(p), 0);
const userOf = (id) => state.data.users.find((u) => u.id === id) || { id, name: removedName(id), email: "" };

function since() {
  const t = now();
  if (mf.range === "today") return startOfDay(t);
  if (mf.range === "7d") return t - 7 * DAY;
  if (mf.range === "30d") return t - 30 * DAY;
  if (mf.range === "month") { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }
  return 0;
}

function renderMoney() {
  const d = state.data, s = stats(), from = since(), cpc = s.costPerCredit, fx = fxOf();
  const list = payments().filter((p) => p.at >= from).sort((a, b) => b.at - a.at);
  const received = list.reduce((t, p) => t + usdOf(p), 0), listValue = list.reduce((t, p) => t + listOf(p), 0), discounts = list.reduce((t, p) => t + usdOf(p, "discount"), 0);
  const byCur = ["INR", "LKR", "USD"].map((c) => [c, list.filter((p) => p.currency === c).reduce((t, p) => t + p.paid, 0)]).filter(([, v]) => v > 0);
  const done = d.videos.filter((v) => (v.timestamps.completedAt || 0) >= from), cost = done.reduce((t, v) => t + (v.kie?.creditsConsumed || 0), 0) * cpc;
  const tops = d.topups.filter((x) => x.at >= from), topUsd = tops.reduce((t, x) => t + (Number(x.usd) || 0), 0);
  const r2 = (n) => Math.round(n * 100) / 100, profit = r2(received - cost), plan = getPlan(d), owed = plan.needed * cpc, after = r2(d.kie.balance * 0.005 - owed);
  const label = RANGES.find(([k]) => k === mf.range)[1].toLowerCase();

  // per customer, all time: paid, discount, what their generations cost us
  const ids = new Set([...payments().map((p) => p.userId), ...d.videos.filter((v) => v.kie?.creditsConsumed > 0).map((v) => v.userId)]);
  const rows = [...ids].map((id) => {
    const ps = paymentsOf(id), c = d.videos.filter((v) => v.userId === id).reduce((t, v) => t + (v.kie?.creditsConsumed || 0), 0) * cpc;
    const paid = ps.reduce((t, p) => t + usdOf(p), 0), u = userOf(id);
    return { u, n: ps.length, paid, disc: ps.reduce((t, p) => t + usdOf(p, "discount"), 0), credits: ps.reduce((t, p) => t + (p.credits || 0), 0), cost: c, left: u.credits && !u.credits.expired ? u.credits.left : 0 };
  }).sort((a, b) => b.paid - a.paid || b.cost - a.cost);

  return `
    <div class="pay-tools"><div class="seg" data-mrange>${RANGES.map(([k, l]) => `<button class="${mf.range === k ? "is-on" : ""}" data-v="${k}">${l}</button>`).join("")}</div>
      <span class="spacer"></span><span class="tile-foot">1 USD = ${n0(fx.INR)} INR · ${n0(fx.LKR)} LKR</span></div>
    <div class="grid g-4">
      <div class="tile hero-tile"><div class="tile-label">Money received</div><div class="tile-value">${money(received)}</div>
        <div class="tile-foot">${byCur.length ? byCur.map(([c, v]) => local(c, v)).join(" · ") : "nothing yet"} · ${n0(list.length)} payment${list.length === 1 ? "" : "s"}${list.length ? ` · list price ${money(listValue)}` : ""}</div></div>
      ${tile("BeatAPI cost", money(cost), `what ${n0(done.length)} finished generation${done.length === 1 ? "" : "s"} cost`)}
      ${tile("Profit", `<span style="color:${profit < 0 ? "var(--danger)" : "#53c556"}">${money(profit)}</span>`, "money received − BeatAPI cost")}
      ${tile("Discounts given", money(discounts), `${n0(list.filter((p) => p.discount > 0).length)} payment${list.filter((p) => p.discount > 0).length === 1 ? "" : "s"} with a discount`)}
    </div>
    <div class="grid g-4">
      ${tile("BeatAPI balance", money(d.kie.balance * 0.005), `${n0(d.kie.balance)} API credits`)}
      ${tile("Top-ups paid", money(topUsd), `${n0(tops.length)} top-up${tops.length === 1 ? "" : "s"}, ${label}${d.beat?.connected ? " · read from BeatAPI" : ""}`)}
      ${tile("Credits customers still have", n0(plan.customers.reduce((t, c) => t + c.left, 0)), `making them costs up to ${money(owed)}`)}
      ${tile("Balance after that", `<span style="color:${after < 0 ? "var(--danger)" : "inherit"}">${money(after)}</span>`, after < 0 ? "top up BeatAPI: not enough for every credit sold" : "enough for every credit sold")}
    </div>
    ${d.beat?.connected ? "" : `<div class="alert warn">${ICONS.warn}<div><b>BeatAPI top-ups are typed by hand.</b> Connect your BeatAPI account (API credits page) and every top-up comes in by itself, with the exact amount you paid.</div></div>`}
    <section class="panel">
      <div class="panel-head"><div><h3>Payments</h3><p>${label[0].toUpperCase() + label.slice(1)}. One line per payment: a customer who buys again gets a new line. Changing or deleting a line doesn't change their credits.</p></div></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Customer</th><th class="num">Paid</th><th class="num">Discount</th><th class="num">Received (USD)</th><th class="num">List price</th><th class="num">Credits</th><th>Note</th><th>From</th><th></th></tr></thead>
      <tbody>${list.length ? list.map((p) => `<tr data-pay-id="${esc(p.id)}"><td class="when">${esc(fmtDate(p.at))}<small>${esc(fmtTime(p.at))}</small></td>
        <td>${userCell(userOf(p.userId))}</td><td class="num"><b>${esc(local(p.currency, p.paid))}</b></td>
        <td class="num">${p.discount ? esc(local(p.currency, p.discount)) : '<span class="dim">—</span>'}</td><td class="num">${money(usdOf(p))}</td><td class="num dim">${p.usd != null ? money(p.usd) : "—"}</td>
        <td class="num">${p.credits ? n0(p.credits) : '<span class="dim">—</span>'}</td><td class="dim">${esc(p.note || "")}</td><td class="dim">${esc(SOURCE[p.source] || p.source || "")}</td>
        <td><div class="row-actions"><button class="btn sm ghost" data-pay-edit>Change</button><button class="btn sm danger-ghost" data-pay-del>Delete</button></div></td></tr>`).join("")
        : `<tr class="empty-row"><td colspan="10">No payments ${mf.range === "all" ? "yet" : label}. Use “Add payment” when a customer pays you.</td></tr>`}</tbody></table></div>
    </section>
    <section class="panel">
      <div class="panel-head"><div><h3>By customer</h3><p>All time. Cost = what BeatAPI charged for everything they made, free credits included.</p></div></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Customer</th><th class="num">Payments</th><th class="num">Paid</th><th class="num">Discount</th><th class="num">Credits bought</th><th class="num">Credits left</th><th class="num">BeatAPI cost</th><th class="num">Profit</th></tr></thead>
      <tbody>${rows.length ? rows.map((r) => `<tr class="clickable" data-user="${esc(r.u.id)}"><td>${userCell(r.u)}</td><td class="num">${r.n ? n0(r.n) : '<span class="dim">free</span>'}</td><td class="num">${money(r.paid)}</td><td class="num">${r.disc ? money(r.disc) : '<span class="dim">—</span>'}</td><td class="num">${n0(r.credits)}</td><td class="num">${n0(r.left)}</td><td class="num">${money(r.cost)}</td><td class="num ${r.paid - r.cost < 0 ? "neg" : "pos"}">${money(r2(r.paid - r.cost))}</td></tr>`).join("")
        : `<tr class="empty-row"><td colspan="8">Nothing yet.</td></tr>`}</tbody></table></div>
    </section>
    ${picturePanel()}
    ${creditsPanel()}
    <section class="panel">
      <div class="panel-head"><div><h3>Exchange rates</h3><p>Fixed rates used to turn rupees into dollars on this page. Changing them recalculates every payment.</p></div></div>
      <div class="form-grid">
        <div class="form-row"><label for="fxInr">1 USD = how many INR</label><input class="field" id="fxInr" type="number" min="0.01" step="any" value="${fx.INR}"></div>
        <div class="form-row"><label for="fxLkr">1 USD = how many LKR</label><input class="field" id="fxLkr" type="number" min="0.01" step="any" value="${fx.LKR}"></div>
      </div>
      <div class="order-actions"><button class="btn" id="saveFx">Save rates</button></div>
    </section>`;
}

// All time, the whole picture: money in, what paying customers cost (so far + the most their
// credits left can cost), free credits (same), BeatAPI spending not made on this site, and the
// lowest profit possible if every credit left is used at its highest price.
function picturePanel() {
  const d = state.data, paidIds = new Set(payments().map((p) => p.userId)), cs = d.creditSummary || {}, per = API_PER_CREDIT * 0.005;
  const received = payments().reduce((t, p) => t + usdOf(p), 0);
  const cost = (f) => d.videos.filter((v) => f(v.userId)).reduce((t, v) => t + (v.kie?.creditsConsumed || 0), 0) * 0.005;
  const left = (f) => Object.entries(cs).filter(([id]) => f(id)).reduce((t, [, x]) => t + x.left, 0) * per;
  const P = (id) => paidIds.has(id), F = (id) => !paidIds.has(id);
  const paidNow = cost(P), paidMax = paidNow + left(P), freeNow = cost(F), freeMax = freeNow + left(F);
  const other = (d.beat?.usage?.outside || []).reduce((t, x) => t + x.usd, 0), gross = received - paidMax, min = gross - freeMax - other;
  const pct = (n) => received ? ` <small class="dim">${(n / received * 100).toFixed(1)}%</small>` : "";
  const row = (k, v, strong) => `<tr><td>${strong ? `<b>${k}</b>` : k}</td><td class="num">${strong ? `<b>${v}</b>` : v}</td></tr>`;
  return `<section class="panel">
      <div class="panel-head"><div><h3>Full picture</h3><p>All time. "Most" = if every credit left is used at its highest BeatAPI price ($${per.toFixed(2)} a credit). Before payment fees, hosting and ads.</p></div></div>
      <div class="table-wrap"><table class="tbl"><tbody>
        ${row("Money received", money(received))}
        ${row(`Paying customers: used ${money(paidNow)} + most their credits left cost ${money(paidMax - paidNow)}`, "− " + money(paidMax))}
        ${row("Gross profit on paying customers", money(gross) + pct(gross), true)}
        ${row(`Free / test credits: used ${money(freeNow)} + most the ones left cost ${money(freeMax - freeNow)}`, "− " + money(freeMax))}
        ${row(d.beat?.usage ? "BeatAPI spending not made on this site (another site using the key, tests): API credits → Reconciliation" : "BeatAPI spending not made on this site: connect your BeatAPI account to see it", "− " + money(other))}
        ${row("Lowest profit possible", `<span style="color:${min < 0 ? "var(--danger)" : "#53c556"}">${money(min)}</span>` + pct(min), true)}
      </tbody></table></div>
    </section>`;
}

// Every credit ever given, split into paying customers and free / test credits: given, used,
// removed, ended unused, still left, and the most the ones left can cost on BeatAPI.
function creditsPanel() {
  const d = state.data, cs = d.creditSummary || {}, paidIds = new Set(payments().map((p) => p.userId));
  const rows = Object.entries(cs).map(([id, x]) => ({ u: userOf(id), paid: paidIds.has(id), ...x })).sort((a, b) => b.paid - a.paid || b.given - a.given);
  const sum = (f, k) => rows.filter(f).reduce((t, r) => t + r[k], 0), maxCost = (n) => n * API_PER_CREDIT * 0.005;
  const P = (r) => r.paid, F = (r) => !r.paid, A = () => true;
  const line = (label, k, cost) => `<tr><td>${label}</td>${[P, F, A].map((f) => `<td class="num">${cost ? money(maxCost(sum(f, k))) : n0(sum(f, k))}</td>`).join("")}</tr>`;
  return `<section class="panel">
      <div class="panel-head"><div><h3>Credits summary</h3><p>Every credit ever given. "Paying" = customers with at least one payment. The most credits left can cost = each credit at its highest BeatAPI price (${API_PER_CREDIT} API credits = $0.01).</p></div></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th></th><th class="num">Paying customers</th><th class="num">Free / test</th><th class="num">Total</th></tr></thead><tbody>
        ${line("Credits given", "given")}${line("Used", "used")}${line("Removed by you", "removed")}${line("Ended unused (renewed, ended or time ran out)", "ended")}${line("<b>Still to use</b>", "left")}${line("<b>Most they can cost on BeatAPI</b>", "left", true)}
      </tbody></table></div>
      <details style="margin-top:12px"><summary class="tile-foot" style="cursor:pointer">Per customer (${n0(rows.length)})</summary>
      <div class="table-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>Customer</th><th></th><th class="num">Given</th><th class="num">Used</th><th class="num">Removed</th><th class="num">Ended unused</th><th class="num">Left</th><th class="num">Most it can cost</th></tr></thead><tbody>
        ${rows.map((r) => `<tr class="clickable" data-user="${esc(r.u.id)}"><td>${userCell(r.u)}</td><td>${r.paid ? '<span class="pill ok">paying</span>' : '<span class="dim">free</span>'}</td><td class="num">${n0(r.given)}</td><td class="num">${n0(r.used)}</td><td class="num">${n0(r.removed)}</td><td class="num">${n0(r.ended)}</td><td class="num">${n0(r.left)}</td><td class="num">${money(maxCost(r.left))}</td></tr>`).join("")}
      </tbody></table></div></details>
    </section>`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-mrange] button"); if (!b) return;
  mf.range = b.dataset.v; document.querySelector("#page").innerHTML = renderMoney();
});

export { renderMoney, listOf, usdOf, local, paymentsOf, paidUsd, SIGN, SOURCE };
