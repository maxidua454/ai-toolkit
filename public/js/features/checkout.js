// Buy credits: pick a pack, pay by bank transfer (Sri Lanka) or UPI / bank (India), then send a screenshot
// of the payment. The owner checks it in admin → Payments and adds the credits. Other countries: WhatsApp.
import { C, $, esc, fmtN, toast } from "../core/format.js";
import { sendJSON } from "../core/api.js";
import { state } from "../core/state.js";

const I = (d, w = 16) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICO = {
  close: I('<path d="M6 6l12 12M18 6 6 18"/>'),
  copy: I('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>', 14),
  check: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 14),
  up: I('<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>', 22),
  wa: I('<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c.3 2 2.5 4.2 4.5 4.5l1.3-1.2 1.9.9c-.2 1.3-1.2 2-2.5 1.9C11 15.3 8.7 13 8.4 9.8 8.3 8.5 9 7.5 10.3 7.3l.9 1.9z"/>', 18),
  clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 14),
};
const STATUS = { pending: ["wait", "Waiting for review"], approved: ["ok", "Approved"], rejected: ["bad", "Not accepted"] };
const GLOBE = I('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>', 13);
const COUNTRY = { lk: ["LK", "Sri Lanka", "Bank transfer"], in: ["IN", "India", "UPI or bank"], other: [GLOBE, "Other countries", "PayPal & more via WhatsApp"] };
const CUR = { lk: ["LKR", "Rs "], in: ["INR", "₹"] };
const amountText = (m, v) => `${CUR[m][1]}${Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

const sheet = document.createElement("div");
sheet.className = "hist side-sheet pay-sheet"; sheet.hidden = true;
sheet.innerHTML = `<div class="hist-backdrop" data-pclose></div>
  <aside class="hist-panel" role="dialog" aria-modal="true" aria-labelledby="payTitle">
    <header class="hist-head"><div><h2 id="payTitle">Buy credits</h2><p>Pay, then send us a screenshot. We add your credits after checking it.</p></div>
      <button class="hist-x" type="button" data-pclose aria-label="Close">${ICO.close}</button></header>
    <div class="hist-list pay-body" id="payBody"></div>
  </aside>`;
document.body.appendChild(sheet);

let info = null, pick = { plan: null, method: null, proof: null, proofName: "", coupon: null }; // coupon: the server's answer for this pack
function close() { sheet.classList.remove("is-open"); document.body.classList.remove("hist-open"); setTimeout(() => { sheet.hidden = true; }, 220); }
sheet.addEventListener("click", (e) => { if (e.target.closest("[data-pclose]")) close(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.hidden && !e.defaultPrevented) close(); });

async function openCheckout(planName) {
  sheet.hidden = false; document.body.classList.add("hist-open"); requestAnimationFrame(() => sheet.classList.add("is-open"));
  $("#payBody").innerHTML = `<div class="hist-empty">Loading…</div>`;
  try { info = await sendJSON("GET", "/pay/info"); }
  catch { $("#payBody").innerHTML = `<div class="hist-empty">Couldn't load the payment options. Please try again.</div>`; return; }
  const names = info.plans.map((p) => p.name);
  pick.plan = names.includes(planName) ? planName : names.includes(pick.plan) ? pick.plan : (info.plans.find((p) => /popular/i.test(p.badge)) || info.plans[0])?.name || null;
  const ms = Object.keys(info.methods);
  if (!ms.includes(pick.method)) pick.method = ms[0] || null;
  pick.proof = null; pick.proofName = "";
  render();
  if (pick.coupon) applyCoupon(pick.coupon.code, true); // check it again on this pack
}

function row(label, value, copy = true) {
  if (!value) return "";
  return `<div class="pay-row"><span>${esc(label)}</span><b>${esc(value)}</b>${copy ? `<button type="button" class="pay-copy" data-copy="${esc(value)}" aria-label="Copy ${esc(label)}">${ICO.copy}</button>` : ""}</div>`;
}
function howToPay(plan) {
  const m = pick.method, d = info.methods[m];
  if (m === "other") {
    const cp = pick.coupon, msg = cp ? `Hi! I'd like to buy the ${plan.name} pack with coupon ${cp.code} (${cp.offer}): ${fmtN(cp.credits)} credits for ${cp.usd || plan.price}. My account email: ${info.email}` : `Hi! I'd like to buy the ${plan.name} pack (${fmtN(plan.credits)} credits, ${plan.price}). My account email: ${info.email}`;
    const wa = `https://wa.me/${String(d.whatsapp).replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
    return `<div class="pay-step"><div class="pay-num">3</div><div class="pay-step-in"><h3>Message us on WhatsApp</h3>
      <p class="set-note">${esc(d.note || "We'll send you a PayPal or other payment link and add your credits once it's paid.")}</p>
      <a class="pay-wa" href="${esc(wa)}" target="_blank" rel="noopener">${ICO.wa}<span>Chat on WhatsApp</span></a>
      <p class="set-note">Your message already says the pack${pick.coupon ? ", your coupon" : ""} and your account email.</p></div></div>`;
  }
  const listValue = m === "lk" ? plan.lkr : plan.inr, cpv = pick.coupon ? pick.coupon[m === "lk" ? "lkr" : "inr"] : null;
  const value = cpv !== null && cpv !== undefined && cpv !== "" ? cpv : listValue;
  if (!listValue) return `<div class="pay-step"><div class="pay-num">3</div><div class="pay-step-in"><h3>Pay</h3><p class="set-note">This pack has no ${CUR[m][0]} price yet. Please pick another pack or contact us.</p></div></div>`;
  const amount = amountText(m, value);
  let body = `<div class="pay-amount"><span>Send exactly</span><b>${amount}</b>${value !== listValue ? `<s class="pay-was">${amountText(m, listValue)}</s>` : ""}<button type="button" class="pay-copy" data-copy="${esc(String(value))}" aria-label="Copy the amount">${ICO.copy}</button></div>`;
  if (m === "in") {
    const upi = d.upiId ? `upi://pay?pa=${encodeURIComponent(d.upiId)}${d.payeeName ? `&pn=${encodeURIComponent(d.payeeName)}` : ""}&am=${encodeURIComponent(value)}&cu=INR&tn=${encodeURIComponent(plan.name + " pack")}` : "";
    if (d.qr || d.upiId) body += `<div class="pay-upi">${d.qr ? `<img src="${C.apiBase}/pay/qr?v=${d.qrAt || ""}" alt="UPI QR code" class="pay-qr">` : ""}
        <div class="pay-upi-side"><h4>Pay with any UPI app</h4><p class="set-note">${d.qr ? "Scan the QR code with GPay, PhonePe or Paytm" : "Use GPay, PhonePe or Paytm"}, enter <b>${amount}</b> and pay.</p>
        ${row("UPI ID", d.upiId)}${row("Name", d.payeeName, false)}
        ${upi ? `<a class="pay-upi-btn" href="${esc(upi)}">Open UPI app</a>` : ""}</div></div>`;
    if (d.accountNumber) body += `<details class="pay-bank"><summary>Or pay by bank transfer (IMPS / NEFT)</summary>${row("Bank", d.bank, false)}${row("Account name", d.accountName)}${row("Account number", d.accountNumber)}${row("IFSC", d.ifsc)}</details>`;
  } else {
    body += `<div class="pay-bankbox">${row("Bank", d.bank, false)}${row("Account name", d.accountName)}${row("Account number", d.accountNumber)}${row("Branch", d.branch, false)}</div>`;
  }
  if (d.note) body += `<p class="set-note pay-owner-note">${esc(d.note)}</p>`;
  return `<div class="pay-step"><div class="pay-num">3</div><div class="pay-step-in"><h3>Pay</h3>${body}</div></div>
    <form class="pay-step" id="payForm" novalidate><div class="pay-num">4</div><div class="pay-step-in"><h3>Send us your payment proof</h3>
      <label class="pay-drop${pick.proof ? " has" : ""}" id="payDrop">
        <input type="file" id="payFile" accept="image/png,image/jpeg,image/webp" hidden>
        ${pick.proof ? `<img src="${pick.proof}" alt="Your screenshot"><span class="pay-drop-name">${esc(pick.proofName)} · <u>change</u></span>` : `${ICO.up}<b>Add the screenshot of your payment</b><small>Click or drop a picture here (JPG or PNG)</small>`}
      </label>
      <label class="set-f"><span>Your WhatsApp number <em>*</em></span><input id="payWa" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="${m === "lk" ? "+94 77 123 4567" : "+91 98765 43210"}" value="${esc(info.whatsapp)}"></label>
      <label class="set-f"><span>Email</span><input value="${esc(info.email)}" disabled></label>
      <label class="set-f"><span>Transaction / reference number <small>(optional)</small></span><input id="payRef" maxlength="80" placeholder="${m === "in" ? "UPI reference (UTR)" : "Reference from your bank"}"></label>
      <p class="set-note">We'll contact you on WhatsApp if anything is unclear. Credits are usually added within a few hours.</p>
      <div class="set-row"><span class="set-msg" id="payMsg" role="status"></span><button class="set-btn pay-send" type="submit">Send for review</button></div>
    </div></form>`;
}
function render() {
  const body = $("#payBody");
  if (!info.plans.length) { body.innerHTML = `<div class="hist-empty">No packs to buy right now.</div>`; return; }
  const ms = Object.keys(info.methods);
  if (!ms.length) { body.innerHTML = `<div class="hist-empty">Payments open soon. Please contact us to buy credits.</div>`; return; }
  const plan = info.plans.find((p) => p.name === pick.plan) || info.plans[0];
  const localPrice = (p) => pick.method === "lk" ? (p.lkr ? amountText("lk", p.lkr) : "") : pick.method === "in" ? (p.inr ? amountText("in", p.inr) : "") : p.price;
  body.innerHTML = `
    <div class="pay-step"><div class="pay-num">1</div><div class="pay-step-in"><h3>Choose a pack</h3>
      <div class="pay-plans">${info.plans.map((p) => `<button type="button" class="pay-plan${p.name === plan.name ? " on" : ""}" data-plan="${esc(p.name)}" aria-pressed="${p.name === plan.name}">
        <b>${esc(p.name)}</b><span>${fmtN(p.credits)} credits</span>${localPrice(p) ? `<em>${esc(localPrice(p))}</em>` : `<em class="na">Not available</em>`}${p.badge ? `<i>${esc(p.badge)}</i>` : ""}</button>`).join("")}</div>
      ${couponBox(plan)}</div></div>
    <div class="pay-step"><div class="pay-num">2</div><div class="pay-step-in"><h3>Where are you paying from?</h3>
      <div class="pay-countries">${ms.map((k) => `<button type="button" class="pay-country${k === pick.method ? " on" : ""}" data-method="${k}" aria-pressed="${k === pick.method}"><span class="flag fl-${k}">${COUNTRY[k][0]}</span><b>${COUNTRY[k][1]}</b><small>${COUNTRY[k][2]}</small></button>`).join("")}</div></div></div>
    ${howToPay(plan)}
    <div class="pay-mine" id="payMine"></div>`;
  loadMine();
}

// ── coupon code: checked by the server on the chosen pack; the price and credits below follow it
function couponBox(plan) {
  const c = pick.coupon;
  if (c) return `<div class="pay-coupon on"><span class="pc-tag">${esc(c.code)}</span><div><b>${esc(c.offer)}${c.name ? ` · ${esc(c.name)}` : ""}</b><small>${esc(plan.name)}: ${fmtN(c.credits)} credits${c.credits !== plan.credits ? ` <s>${fmtN(plan.credits)}</s>` : ""}</small></div><button type="button" class="pc-x" data-coupon-off>Remove</button></div>`;
  return `<form class="pay-coupon" id="payCoupon" novalidate><input id="payCode" maxlength="30" placeholder="Have a coupon code?" autocomplete="off" autocapitalize="characters" spellcheck="false"><button type="submit" class="pc-apply">Apply</button><span class="set-msg" id="payCodeMsg" role="status"></span></form>`;
}
async function applyCoupon(code, quiet = false) {
  code = String(code || "").trim(); if (!code) return;
  const msg = $("#payCodeMsg"), btn = sheet.querySelector(".pc-apply");
  if (btn) btn.disabled = true;
  try { pick.coupon = await sendJSON("POST", "/pay/coupon", { code, plan: pick.plan }); keepAndRender(); if (!quiet) toast("Coupon applied", "ok"); }
  catch (err) {
    const was = pick.coupon; pick.coupon = null;
    if (was) { keepAndRender(); toast(`Coupon ${was.code} removed: ${err.message}`, "err"); }
    else if (msg) { msg.textContent = err.message || "This coupon code isn't valid"; msg.className = "set-msg err"; if (btn) btn.disabled = false; }
  }
}
sheet.addEventListener("submit", (e) => { if (e.target.id !== "payCoupon") return; e.preventDefault(); applyCoupon($("#payCode").value); });

// copy buttons
sheet.addEventListener("click", async (e) => {
  const c = e.target.closest("[data-copy]");
  if (c) { try { await navigator.clipboard.writeText(c.dataset.copy); c.innerHTML = ICO.check; c.classList.add("done"); setTimeout(() => { c.innerHTML = ICO.copy; c.classList.remove("done"); }, 1400); } catch { toast("Couldn't copy", "err"); } return; }
  if (e.target.closest("[data-coupon-off]")) { pick.coupon = null; return keepAndRender(); }
  const p = e.target.closest("[data-plan]"); if (p) { pick.plan = p.dataset.plan; keepAndRender(); if (pick.coupon) applyCoupon(pick.coupon.code, true); return; }
  const m = e.target.closest("[data-method]"); if (m) { pick.method = m.dataset.method; return keepAndRender(); }
});
// re-render without losing what was typed
function keepAndRender() {
  const wa = $("#payWa")?.value; if (wa != null) info.whatsapp = wa;
  const ref = $("#payRef")?.value || "";
  render();
  if ($("#payRef")) $("#payRef").value = ref;
}

// the screenshot: shrunk in the page (long side 1600 px, JPEG) so it uploads fast on any connection
function shrink(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let w = img.naturalWidth, h = img.naturalHeight; const k = Math.min(1, 1600 / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
      let q = 0.85, out = cv.toDataURL("image/jpeg", q);
      while (out.length > 2_400_000 && q > 0.4) { q -= 0.15; out = cv.toDataURL("image/jpeg", q); }
      resolve(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That file isn't a picture we can read")); };
    img.src = url;
  });
}
async function takeFile(file) {
  if (!file) return;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return toast("Use a JPG, PNG or WebP picture", "err");
  try { pick.proof = await shrink(file); pick.proofName = file.name; keepAndRender(); }
  catch (err) { toast(err.message, "err"); }
}
sheet.addEventListener("change", (e) => { if (e.target.id === "payFile") takeFile(e.target.files[0]); });
sheet.addEventListener("dragover", (e) => { const d = e.target.closest("#payDrop"); if (d) { e.preventDefault(); d.classList.add("over"); } });
sheet.addEventListener("dragleave", (e) => { e.target.closest("#payDrop")?.classList.remove("over"); });
sheet.addEventListener("drop", (e) => { const d = e.target.closest("#payDrop"); if (!d) return; e.preventDefault(); d.classList.remove("over"); takeFile(e.dataTransfer.files[0]); });

sheet.addEventListener("submit", async (e) => {
  if (e.target.id !== "payForm") return;
  e.preventDefault();
  const msg = $("#payMsg"), btn = sheet.querySelector(".pay-send"), wa = $("#payWa").value.trim();
  const bad = (t) => { msg.textContent = t; msg.className = "set-msg err"; };
  if (!pick.proof) return bad("Add the screenshot of your payment");
  if (!/^\+?[\d\s()-]{8,20}$/.test(wa)) return bad("Enter your WhatsApp number with the country code");
  btn.disabled = true; btn.textContent = "Sending…"; msg.textContent = ""; msg.className = "set-msg";
  try {
    const r = await sendJSON("POST", "/pay/orders", { plan: pick.plan, method: pick.method, whatsapp: wa, reference: $("#payRef").value.trim(), proof: pick.proof, coupon: pick.coupon?.code || "" });
    info.whatsapp = wa; pick.proof = null; pick.coupon = null;
    $("#payBody").innerHTML = `<div class="pay-done"><div class="pay-done-ico">${ICO.check.replace(/14/g, "30")}</div>
      <h3>Thanks! We got your payment proof</h3>
      <p>${esc(r.order.plan)} pack · ${fmtN(r.order.credits)} credits · ${amountText(r.order.method, r.order.amount.value)}${r.order.coupon ? ` · coupon ${esc(r.order.coupon.code)}` : ""}</p>
      <p class="set-note">We'll check it and add your credits, usually within a few hours. You can see its status below and under Purchases.</p>
      <button type="button" class="set-btn ghost" data-pclose>Back to creating</button></div><div class="pay-mine" id="payMine"></div>`;
    loadMine();
  } catch (err) { bad(err.message || "Couldn't send it. Please try again"); btn.disabled = false; btn.textContent = "Send for review"; }
});

// their payments, newest first (also used by Purchases)
function ordersHTML(items) {
  const day = (ms) => new Date(ms).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return items.map((o) => { const [cls, word] = STATUS[o.status] || STATUS.pending; return `<div class="pay-order">
    <div class="po-top"><b>${esc(o.plan)} · ${fmtN(o.credits)} credits</b><span class="po-st ${cls}">${word}</span></div>
    <div class="po-sub">${CUR[o.method] ? amountText(o.method, o.amount.value) : ""} · sent ${esc(day(o.at))}${o.coupon ? ` · coupon ${esc(o.coupon.code)}` : ""}${o.reference ? ` · ref ${esc(o.reference)}` : ""}</div>
    ${o.status === "rejected" && o.reason ? `<div class="po-reason">${esc(o.reason)}</div>` : ""}</div>`; }).join("");
}
async function loadMine() {
  const box = $("#payMine"); if (!box) return;
  try {
    const { items } = await sendJSON("GET", "/pay/orders");
    box.innerHTML = items.length ? `<h4>Your payments</h4>${ordersHTML(items.slice(0, 10))}` : "";
  } catch { box.innerHTML = ""; }
}

// every "Buy credits" in the studio opens this (the "See plans & packs" link still shows the home page)
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href="/?home#pricing"]');
  if (!a || a.classList.contains("side-plans") || !state.me) return;
  e.preventDefault(); openCheckout();
});
// a pack picked on the home page while signed in (/app?pack=Creator) opens the checkout with it
const fromLink = new URLSearchParams(location.search).get("pack");
if (fromLink) sessionStorage.setItem("payOpen", fromLink);
function openPicked() {
  const p = sessionStorage.getItem("payOpen"); if (!p || !state.me) return;
  sessionStorage.removeItem("payOpen"); history.replaceState(null, "", location.pathname);
  openCheckout(p);
}

export { openCheckout, openPicked, ordersHTML };
