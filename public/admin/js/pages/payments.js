// Page: Payments. Orders customers sent with a screenshot of their payment (check, approve or reject),
// and the payment details customers see: Sri Lanka bank, India UPI (QR) + bank, others via WhatsApp,
// with a local price (LKR / INR) for every pack. Credits are added by hand on the Users page.
import { $, $$, esc, fmtDT, ago, C } from "../core/format.js";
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
          <dt>Paid by</dt><dd>${METHOD[o.method] || esc(o.method)}${o.reference ? ` · ref <span class="mono">${esc(o.reference)}</span>` : ""}</dd>
          <dt>Sent</dt><dd>${fmtDT(o.at)} <span class="dim">(${ago(o.at)})</span></dd>
          ${o.reviewedAt ? `<dt>${o.status === "approved" ? "Approved" : "Rejected"}</dt><dd>${fmtDT(o.reviewedAt)}${o.note ? ` · “${esc(o.note)}”` : ""}</dd>` : ""}
          <dt>Order</dt><dd class="mono dim">${o.id}</dd>
        </dl>
        <div class="order-actions">
          ${o.status !== "approved" ? `<button type="button" class="btn sm primary" data-review="approved">Approve</button>` : ""}
          ${o.status !== "rejected" ? `<button type="button" class="btn sm danger-ghost" data-review="rejected">Reject…</button>` : ""}
          ${o.status !== "pending" ? `<button type="button" class="btn sm ghost" data-review="pending">Back to waiting</button>` : ""}
          ${o.status === "approved" ? `<span class="order-hint">Add ${Number(o.plan.credits).toLocaleString()} credits on the customer's page if you haven't yet</span>` : `<span class="order-hint">Check the money arrived in your bank app before approving</span>`}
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

function renderPayments() {
  const n = pendingCount();
  return `<div class="pay-tabs seg" data-ptab><button class="${pf.tab === "orders" ? "is-on" : ""}" data-v="orders">Orders${n ? ` <span class="nav-count">${n}</span>` : ""}</button><button class="${pf.tab === "details" ? "is-on" : ""}" data-v="details">Payment details & prices</button></div>
    ${pf.tab === "orders" ? ordersTab() : detailsTab()}`;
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

export { renderPayments, readPayments, pendingCount };
