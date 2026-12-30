// Page: Payments. Orders customers sent with a screenshot of their payment (check, approve or reject),
// and the payment details customers see: Sri Lanka bank, India UPI (QR) + bank, others via WhatsApp,
// with a local price (LKR / INR) for every pack. Credits are added by hand on the Users page.
import { $, $$, esc, fmtDT, ago, C, toast } from "../core/format.js";
import { state } from "../core/state.js";

const pf = { tab: "orders", status: "pending", q: "" }; // filters, kept while the page refreshes
const ST = { pending: ["warn", "Waiting"], approved: ["ok", "Approved"], rejected: ["bad", "Rejected"] };
const METHOD = { lk: "Sri Lanka · bank transfer", in: "India · UPI / bank" };
const amt = (o) => `${o.amount.currency === "LKR" ? "Rs " : "₹"}${Number(o.amount.value).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const waLink = (n, o) => `https://wa.me/${String(n).replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${o.name.split(" ")[0]}, about your ${o.plan.name} pack payment (${amt(o)}) on ${state.data.settings.site.name}: `)}`;
const pendingCount = () => (state.data.orders || []).filter((o) => o.status === "pending").length;

function ordersTab() {
  const all = state.data.orders || [], q = pf.q.trim().toLowerCase();
  const list = all.filter((o) => (pf.status === "all" || o.status === pf.status) && (!q || `${o.name} ${o.email} ${o.whatsapp} ${o.plan.name} ${o.reference} ${o.id}`.toLowerCase().includes(q)));
  const n = (s) => all.filter((o) => s === "all" || o.status === s).length;
  const cards = list.map((o) => {
    const [cls, word] = ST[o.status] || ST.pending, u = state.data.users.find((x) => x.id === o.userId);
    return `<article class="order-card st-${o.status}" data-order="${o.id}">
      <a class="order-proof" href="${C.apiBase}/admin/orders/${o.id}/proof" target="_blank" rel="noopener" title="Open the screenshot full size"><img src="${C.apiBase}/admin/orders/${o.id}/proof" alt="Payment screenshot" loading="lazy"><span>View full size</span></a>
      <div class="order-main">
        <div class="order-top"><span class="pill ${cls}">${word}</span><b class="order-amt">${amt(o)}</b><span class="order-plan">${esc(o.plan.name)} · ${Number(o.plan.credits).toLocaleString()} credits <span class="dim">(${esc(o.plan.price)})</span></span></div>
        <dl class="order-facts">
          <dt>Customer</dt><dd><b>${esc(o.name)}</b> · ${esc(o.email)}${u ? ` · <button type="button" class="linkish" data-open-user="${o.userId}">open customer</button>` : ""}</dd>
          <dt>WhatsApp</dt><dd><a href="${esc(waLink(o.whatsapp, o))}" target="_blank" rel="noopener">${esc(o.whatsapp)}</a></dd>
          ${o.coupon ? `<dt>Coupon</dt><dd><span class="pill ok">${esc(o.coupon.code)}</span> ${esc(o.coupon.offer)}${o.amount.list != null && o.amount.list !== o.amount.value ? ` · <span class="dim">price was ${amt({ amount: { ...o.amount, value: o.amount.list } })}</span>` : ""}${o.plan.listCredits ? ` · <span class="dim">pack has ${Number(o.plan.listCredits).toLocaleString()} credits</span>` : ""}</dd>` : ""}
          <dt>Paid by</dt><dd>${METHOD[o.method] || esc(o.method)}${o.reference ? ` · ref <span class="mono">${esc(o.reference)}</span>` : ""}</dd>
          <dt>Sent</dt><dd>${fmtDT(o.at)} <span class="dim">(${ago(o.at)})</span></dd>
          ${o.reviewedAt ? `<dt>${o.status === "approved" ? "Approved" : "Rejected"}</dt><dd>${fmtDT(o.reviewedAt)}${o.note ? ` · “${esc(o.note)}”` : ""}</dd>` : ""}
          <dt>Order</dt><dd class="mono dim">${o.id}</dd>
        </dl>
        <div class="order-actions">
          ${o.status !== "approved" ? `<button type="button" class="btn sm primary" data-review="approved">Approve</button>` : ""}
          ${o.status !== "rejected" ? `<button type="button" class="btn sm danger-ghost" data-review="rejected">Reject…</button>` : ""}
          ${o.status !== "pending" ? `<button type="button" class="btn sm ghost" data-review="pending">Back to waiting</button>` : ""}
          ${o.status === "approved" ? `<span class="order-hint">Recorded under Money. Add ${Number(o.plan.credits).toLocaleString()} credits on the customer's page if you haven't yet (leave the amount paid empty)</span>` : `<span class="order-hint">Check the money arrived in your bank app before approving</span>`}
        </div>
      </div></article>`;
  }).join("");
  return `<div class="pay-tools">
      <div class="seg" data-pstatus>${[["pending", "Waiting"], ["approved", "Approved"], ["rejected", "Rejected"], ["all", "All"]].map(([k, l]) => `<button class="${pf.status === k ? "is-on" : ""}" data-v="${k}">${l} <small>${n(k)}</small></button>`).join("")}</div>
      <input class="field" id="paySearch" type="search" placeholder="Search name, email, WhatsApp, reference" value="${esc(pf.q)}" aria-label="Search orders">
    </div>
    ${list.length ? `<div class="order-list">${cards}</div>` : `<div class="panel empty-panel">${all.length ? "No order matches." : "No payments yet. When a customer sends a payment screenshot, it shows here with the date and time."}</div>`}`;
}

const f = (path, label, value, ph = "", wide = false) => `<div class="form-row${wide ? " wide" : ""}"><label>${label}</label><input class="field" data-pay="${path}" maxlength="200" value="${esc(value || "")}" placeholder="${esc(ph)}"></div>`;
const area = (path, label, value, ph = "") => `<div class="form-row wide"><label>${label}</label><textarea class="field" data-pay="${path}" maxlength="1000" rows="2" placeholder="${esc(ph)}">${esc(value || "")}</textarea></div>`;
const onSw = (path, on) => `<label class="toggle"><span>Show to customers</span><input type="checkbox" data-pay-on="${path}" ${on ? "checked" : ""}><span class="switch"></span></label>`;
function detailsTab() {
  const p = state.data.settings.payments, plans = (state.data.settings.home?.plans || []).filter((x) => x.name);
  return `<section class="panel"><div class="model-head"><h3><span class="cc lk">LK</span>Sri Lanka · bank transfer</h3>${onSw("lk", p.lk.on)}</div>
      <div class="form-grid">${f("lk.bank", "Bank", p.lk.bank, "e.g. Commercial Bank")}${f("lk.accountName", "Account name", p.lk.accountName)}${f("lk.accountNumber", "Account number", p.lk.accountNumber)}${f("lk.branch", "Branch", p.lk.branch)}
      ${area("lk.note", "Note for customers (optional)", p.lk.note, "e.g. Write your email in the transfer remarks")}</div></section>
    <section class="panel"><div class="model-head"><h3><span class="cc in">IN</span>India · UPI and bank transfer</h3>${onSw("in", p.in.on)}</div>
      <div class="qr-row">
        <div class="qr-box">${p.in.qrAt ? `<img src="${C.apiBase}/admin/payments/qr?v=${p.in.qrAt}" alt="Your UPI QR code">` : `<span class="dim">No QR code yet</span>`}</div>
        <div class="qr-side"><b>UPI QR code</b><small>A screenshot of the QR from your bank or UPI app (PNG or JPG). Customers scan it to pay you.</small>
          <div class="qr-btns"><label class="btn sm">${p.in.qrAt ? "Change picture" : "Upload QR picture"}<input type="file" id="qrFile" accept="image/png,image/jpeg,image/webp" hidden></label>${p.in.qrAt ? `<button type="button" class="btn sm ghost" id="qrRemove">Remove</button>` : ""}</div></div>
      </div>
      <div class="form-grid">${f("in.upiId", "UPI ID", p.in.upiId, "e.g. yourname@kotak")}${f("in.payeeName", "Name shown in UPI apps", p.in.payeeName)}
      ${f("in.bank", "Bank (for IMPS/NEFT)", p.in.bank, "e.g. Kotak Mahindra Bank")}${f("in.accountName", "Account name", p.in.accountName)}${f("in.accountNumber", "Account number", p.in.accountNumber)}${f("in.ifsc", "IFSC", p.in.ifsc)}
      ${area("in.note", "Note for customers (optional)", p.in.note)}</div></section>
    <section class="panel"><div class="model-head"><h3><span class="cc ww">WW</span>Other countries · WhatsApp</h3>${onSw("other", p.other.on)}</div>
      <p class="dim small-p">Customers get a WhatsApp button with the pack and their email already written; you send them a PayPal or other link there.</p>
      <div class="form-grid">${f("other.whatsapp", "Your WhatsApp number", p.other.whatsapp, "+91 98765 43210")}${area("other.note", "Message shown above the button (optional)", p.other.note, "e.g. We'll send you a PayPal link")}</div></section>
    <section class="panel"><div class="panel-head"><div><h3>Local prices</h3><p>What customers send for each pack. A pack with no price in a currency can't be paid in it. Packs come from Home page → Pricing.</p></div></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Pack</th><th>Credits</th><th>USD (home page)</th><th class="num">Sri Lanka (LKR)</th><th class="num">India (INR)</th></tr></thead><tbody>
      ${plans.map((x) => `<tr><td><b>${esc(x.name)}</b></td><td>${esc(x.credits)}</td><td>${esc(x.price)}</td>
        <td class="num"><input class="field num-in" type="number" min="0" step="1" data-price="${esc(x.name)}|lkr" value="${p.prices[x.name]?.lkr ?? ""}" placeholder="not set" aria-label="${esc(x.name)} price in LKR"></td>
        <td class="num"><input class="field num-in" type="number" min="0" step="1" data-price="${esc(x.name)}|inr" value="${p.prices[x.name]?.inr ?? ""}" placeholder="not set" aria-label="${esc(x.name)} price in INR"></td></tr>`).join("")}
      </tbody></table></div></section>
    <div class="save-bar"><span class="unsaved">Unsaved changes</span><button class="btn primary" id="savePayments">Save changes</button></div>`;
}


// ── Coupons: codes customers type at checkout for a lower price or extra credits
const TYPE = { percent: "% off the price", bonus: "% extra credits", credits: "extra credits" };
const offer = (c) => c.type === "percent" ? `${c.value}% off` : c.type === "bonus" ? `+${c.value}% extra credits` : `+${Number(c.value).toLocaleString()} extra credits`;
let editing = null; // code being changed, or null for a new one
function couponsTab() {
  const list = state.data.coupons || [], plans = (state.data.settings.home?.plans || []).filter((x) => x.name), orders = state.data.orders || [];
  const used = (code) => orders.filter((o) => o.coupon?.code === code && o.status !== "rejected").length;
  const e = list.find((c) => c.code === editing) || { type: "percent", packs: [], on: true };
  const day = (ms) => (ms ? new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 10) : "");
  const rows = list.map((c) => {
    const n = used(c.code), ended = c.endsAt && Date.now() > c.endsAt, full = c.maxUses && n >= c.maxUses;
    const st = !c.on ? ["bad", "Off"] : ended ? ["warn", "Expired"] : full ? ["warn", "Used up"] : ["ok", "Working"];
    return `<tr data-coupon="${esc(c.code)}">
      <td><b class="mono">${esc(c.code)}</b>${c.name ? `<br><small class="dim">${esc(c.name)}</small>` : ""}</td>
      <td>${esc(offer(c))}</td>
      <td>${c.packs.length ? esc(c.packs.join(", ")) : '<span class="dim">All packs</span>'}</td>
      <td class="num">${n}${c.maxUses ? ` / ${c.maxUses}` : ""}${c.oncePerCustomer ? '<br><small class="dim">once per customer</small>' : ""}</td>
      <td>${c.endsAt ? esc(fmtDT(c.endsAt)) : '<span class="dim">No end</span>'}</td>
      <td><span class="pill ${st[0]}">${st[1]}</span></td>
      <td><div class="row-actions"><button class="btn sm" data-cp-on="${c.on ? 0 : 1}">${c.on ? "Switch off" : "Switch on"}</button><button class="btn sm ghost" data-cp-edit>Change</button><button class="btn sm danger-ghost" data-cp-del>Delete</button></div></td></tr>`;
  }).join("");
  return `<section class="panel"><div class="panel-head"><div><h3>${editing ? `Change coupon ${esc(editing)}` : "Make a coupon"}</h3><p>Customers type the code at checkout. The price or credits change before they pay, and the order shows the coupon so you know how many credits to add.</p></div></div>
      <div class="form-grid">
        <div class="form-row"><label>Code</label><input class="field mono" id="cpCode" maxlength="30" placeholder="e.g. NEWYEAR20" value="${esc(e.code || "")}"></div>
        <div class="form-row"><label>Name customers see (optional)</label><input class="field" id="cpName" maxlength="80" placeholder="e.g. New Year offer" value="${esc(e.name || "")}"></div>
        <div class="form-row"><label>What it gives</label><select class="field" id="cpType">${Object.entries(TYPE).map(([k, l]) => `<option value="${k}"${e.type === k ? " selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="form-row"><label>How much</label><input class="field" id="cpValue" type="number" min="0" step="any" placeholder="e.g. 20" value="${e.value ?? ""}"></div>
        <div class="form-row"><label>Total uses <small class="dim">(empty = no limit)</small></label><input class="field" id="cpMax" type="number" min="1" step="1" placeholder="no limit" value="${e.maxUses ?? ""}"></div>
        <div class="form-row"><label>Last day <small class="dim">(empty = no end)</small></label><input class="field" id="cpEnds" type="date" value="${day(e.endsAt)}"></div>
        <div class="form-row wide"><label>Packs <small class="dim">(none ticked = every pack)</small></label><div class="cp-packs">${plans.map((p) => `<label class="cp-pack"><input type="checkbox" data-cp-pack="${esc(p.name)}"${e.packs.includes(p.name) ? " checked" : ""}> ${esc(p.name)} <small class="dim">${esc(p.credits)} cr · ${esc(p.price)}</small></label>`).join("")}</div></div>
        <div class="form-row wide"><label class="cp-pack"><input type="checkbox" id="cpOnce"${e.oncePerCustomer ? " checked" : ""}> Each customer can use it only once</label></div>
      </div>
      <div class="order-actions"><button class="btn primary" id="cpSave">${editing ? "Save changes" : "Make coupon"}</button>${editing ? '<button class="btn ghost" id="cpCancel">Cancel</button>' : ""}</div></section>
    <section class="panel"><div class="panel-head"><div><h3>Your coupons</h3><p>"Used" counts orders sent with the code (rejected ones don't count).</p></div></div>
      ${list.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Code</th><th>Offer</th><th>Packs</th><th class="num">Used</th><th>Ends</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<div class="empty-panel dim">No coupons yet.</div>'}</section>`;
}
function readCoupon() {
  const d = $("#cpEnds").value; // the end of that day, local time
  return { editing, code: $("#cpCode").value, name: $("#cpName").value, type: $("#cpType").value, value: $("#cpValue").value, maxUses: $("#cpMax").value,
    endsAt: d ? new Date(d + "T23:59:59").getTime() : "", oncePerCustomer: $("#cpOnce").checked,
    packs: $$("[data-cp-pack]").filter((x) => x.checked).map((x) => x.dataset.cpPack),
    on: editing ? (state.data.coupons || []).find((c) => c.code === editing)?.on : true };
}
document.addEventListener("click", async (ev) => {
  if (pf.tab !== "coupons" || !ev.target.closest("#page")) return;
  const t = ev.target.closest("button"); if (!t) return;
  const run = async (fn, ok) => { t.disabled = true; try { state.data = await fn(); toast(ok, "ok"); redraw(); } catch (err) { toast(err.message, "err"); t.disabled = false; } };
  if (t.id === "cpSave") return run(() => state.api.call("POST", "/coupons", readCoupon()), editing ? "Coupon saved" : "Coupon made").then(() => { if (!t.disabled) return; });
  if (t.id === "cpCancel") { editing = null; return redraw(); }
  const row = t.closest("tr[data-coupon]"); if (!row) return;
  const code = row.dataset.coupon;
  if (t.matches("[data-cp-edit]")) { editing = code; redraw(); return window.scrollTo({ top: 0, behavior: "smooth" }); }
  if (t.matches("[data-cp-on]")) return run(() => state.api.call("POST", `/coupons/${encodeURIComponent(code)}/on`, { on: t.dataset.cpOn === "1" }), t.dataset.cpOn === "1" ? "Coupon on" : "Coupon off");
  if (t.matches("[data-cp-del]")) { if (!confirm(`Delete coupon ${code}? Orders that used it keep their record.`)) return; if (editing === code) editing = null; return run(() => state.api.call("DELETE", `/coupons/${encodeURIComponent(code)}`), "Coupon deleted"); }
});

function renderPayments() {
  const n = pendingCount();
  return `<div class="pay-tabs seg" data-ptab><button class="${pf.tab === "orders" ? "is-on" : ""}" data-v="orders">Orders${n ? ` <span class="nav-count">${n}</span>` : ""}</button><button class="${pf.tab === "details" ? "is-on" : ""}" data-v="details">Payment details & prices</button><button class="${pf.tab === "coupons" ? "is-on" : ""}" data-v="coupons">Coupons${(state.data.coupons || []).length ? ` <small>${state.data.coupons.length}</small>` : ""}</button></div>
    ${pf.tab === "orders" ? ordersTab() : pf.tab === "coupons" ? couponsTab() : detailsTab()}`;
}
function readPayments() {
  const out = { lk: {}, in: {}, other: {}, prices: {} };
  $$("[data-pay]").forEach((x) => { const [k, fld] = x.dataset.pay.split("."); out[k][fld] = x.value.trim(); });
  $$("[data-pay-on]").forEach((x) => { out[x.dataset.payOn].on = x.checked; });
  $$("[data-price]").forEach((x) => { const [name, cur] = x.dataset.price.split("|"); (out.prices[name] ||= {})[cur] = x.value; });
  return { payments: out };
}

// filters and tabs (no reload needed)
const redraw = () => { $("#page").innerHTML = renderPayments(); };
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ptab] button, [data-pstatus] button"); if (!b) return;
  if (b.parentElement.matches("[data-ptab]")) { if ($(".save-bar.is-dirty") && pf.tab === "details" && !confirm("Leave without saving your changes?")) return; pf.tab = b.dataset.v; }
  else pf.status = b.dataset.v;
  redraw();
});
document.addEventListener("input", (e) => {
  if (e.target.id !== "paySearch") return;
  pf.q = e.target.value; const pos = e.target.selectionStart; redraw(); const s = $("#paySearch"); s.focus(); s.setSelectionRange(pos, pos);
});

// for the menu search: read every tab, and open the tab a result is on
const payTabs = { list: ["orders", "details", "coupons"], get: () => pf.tab, set: (t) => { pf.tab = t; } };

export { renderPayments, readPayments, pendingCount, payTabs };
