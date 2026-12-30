// Page: Users.
import { D, fmtWhen, serverNow, hasCredits, esc, n0, money, fmtDT, ago, ICONS } from "../core/format.js";
import { state, stats, userStats } from "../core/state.js";
import { charts } from "../ui/charts.js";
import { userCell, tile } from "../ui/parts.js";

// Paid = at least one sale with money (free/test credits at $0 don't count).
const paidIds = () => new Set((state.data.payments || []).filter((x) => Number(x.paid) > 0).map((x) => x.userId));
// "Has credits" = more than 0 credits left right now (a used-up pack doesn't count)
const withLeft = (u) => hasCredits(u) && u.credits.left > 0;
function filteredUsers() {
  const q = state.uf.q.trim().toLowerCase(), kind = state.uf.kind || "all", paid = kind === "paid" ? paidIds() : null;
  return state.data.users.filter((u) => (state.uf.status === "all" || u.status === state.uf.status)
    && (kind === "all" || (kind === "paid" ? paid.has(u.id) : withLeft(u)))
    && (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)));
}
function usersTable(list) {
  if (!list.length) return `<div class="table-wrap"><table class="tbl"><tbody><tr class="empty-row"><td>No users match.</td></tr></tbody></table></div>`;
  return `<div class="table-wrap"><table class="tbl"><thead><tr><th>Customer</th><th class="num">Credits left</th><th class="num">Made</th><th class="num">Failed</th><th class="num">In progress</th><th class="num">BeatAPI cost</th><th>Last used</th><th>Status</th><th></th></tr></thead>
    <tbody>${list.map((u) => {
      const us = userStats(u.id);
      return `<tr class="clickable" data-user="${esc(u.id)}">
        <td>${userCell(u)}</td>
        <td class="num"><span class="big-num">${n0(u.credits?.left)}</span><br><small class="dim">${u.credits ? (u.credits.endsAt == null ? "no time limit" : u.credits.expired ? `ended ${esc(fmtWhen(u.credits.endsAt))}` : `<span data-left="${u.credits.endsAt}">${esc(D.timeLeft(u.credits.endsAt - serverNow()))} left</span>`) : "no credits yet"}</small></td>
        <td class="num">${n0(us.ok)}</td>
        <td class="num">${us.failed ? n0(us.failed) : `<span class="dim">0</span>`}</td>
        <td class="num">${us.active ? n0(us.active) : `<span class="dim">0</span>`}</td>
        <td class="num">${money(us.credits * 0.005)}</td>
        <td class="dim" title="${esc(fmtDT(us.lastAt))}">${esc(ago(us.lastAt))}</td>
        <td>${u.status === "blocked" ? `<span class="st blocked"><i></i>Blocked</span>` : `<span class="st completed"><i></i>Active</span>`}</td>
        <td><div class="row-actions">${hasCredits(u) ? `<button class="btn sm" data-adjust="${esc(u.id)}">Change credits</button>` : `<button class="btn sm primary" data-week="${esc(u.id)}">${u.credits ? "Renew" : "Give credits"}</button>`}</div></td>
      </tr>`;
    }).join("")}</tbody></table></div>`;
}
function renderUsers() {
  charts.length = 0;
  const s = stats(), d = state.data;
  return `
    <div class="grid g-4">
      ${tile("Customers", n0(d.users.length), `${n0(d.users.filter((u) => u.status === "active").length)} active · ${n0(d.users.filter((u) => u.status === "blocked").length)} blocked`, "hero-tile")}
      ${tile("Paid you", n0(paidIds().size), "at least one payment")}
      ${tile("Credits they can still use", n0(s.customerCredits), `${n0(d.users.filter(withLeft).length)} customer${d.users.filter(withLeft).length === 1 ? "" : "s"} with credits`)}
      ${tile("Made, 30 days", n0(s.m30.ok), `${n0(s.m30.failed)} failed (credits given back)`)}
    </div>
    <div class="toolbar">
      <label class="search-field">${ICONS.search}<input class="field" id="uSearch" placeholder="Search name or email" value="${esc(state.uf.q)}"></label>
      <div class="seg" data-seg="ukind">${[["all", "Everyone"], ["paid", `Paid (${paidIds().size})`], ["credits", `Has credits (${d.users.filter(withLeft).length})`]].map(([k, l]) => `<button data-v="${k}" class="${(state.uf.kind || "all") === k ? "is-on" : ""}">${l}</button>`).join("")}</div>
      <div class="seg" data-seg="ustatus">${[["all", "All"], ["active", "Active"], ["blocked", "Blocked"]].map(([k, l]) => `<button data-v="${k}" class="${state.uf.status === k ? "is-on" : ""}">${l}</button>`).join("")}</div>
    </div>
    <div id="uTable">${usersTable(filteredUsers())}</div>`;
}

export { filteredUsers, usersTable, renderUsers };
