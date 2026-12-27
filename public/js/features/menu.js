// The side menu (signed in): create, my generations, credit history, purchases, settings, buy credits, sign out.
// Settings and purchases open in the same side panel style as the credit history.
import { C, $, esc, fmtN, toast } from "../core/format.js";
import { creditsLeft } from "../core/credits.js";
import { sendJSON } from "../core/api.js";
import { state, els } from "../core/state.js";
import { site } from "../core/site.js";
import { openHistory } from "./history.js";
import { setFilter } from "./gallery.js";
import { ordersHTML } from "./checkout.js";

const I = (d, w = 18) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const WA_PATH = "M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.41";
const waIcon = (w = 18) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="#25D366" aria-hidden="true"><path d="${WA_PATH}"/></svg>`;
// WhatsApp support link (number from admin → Home page → Contact), with a ready first message
const waHref = () => { const n = String(state.me?.supportWhatsapp || ""); if (/^https?:\/\//i.test(n)) return n; const d = n.replace(/\D/g, ""); return d ? `https://wa.me/${d}?text=${encodeURIComponent(`Hi, I need help with my account (${state.me?.email || ""})`)}` : ""; };
const ICO = {
  create: I('<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>'),
  gallery: I('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  history: I('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>'),
  receipt: I('<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>'),
  settings: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  coins: I('<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'),
  out: I('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
  close: I('<path d="M6 6l12 12M18 6 6 18"/>', 16),
  menu: I('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  api: I('<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>'),
};

// ── the menu itself ──
const nav = document.createElement("div");
nav.className = "side-nav"; nav.hidden = true;
nav.innerHTML = `<div class="side-backdrop" data-nav-close></div>
  <aside class="side-panel" role="dialog" aria-modal="true" aria-label="Menu">
    <div class="side-user"><span class="side-avatar" id="navInitial">U</span><div><b id="navName"></b><small id="navEmail"></small></div>
      <button class="side-x" type="button" data-nav-close aria-label="Close menu">${ICO.close}</button></div>
    <div class="side-credits"><span>Credits left</span><b id="navCredits">—</b><a class="side-buy" href="/?home#pricing">${ICO.coins}<span>Buy credits</span></a></div>
    <nav class="side-links">
      <button type="button" data-go="create">${ICO.create}<span>Create</span></button>
      <button type="button" data-go="gallery">${ICO.gallery}<span>My generations</span></button>
      <button type="button" data-go="history">${ICO.history}<span>Credit history</span></button>
      <button type="button" data-go="purchases">${ICO.receipt}<span>Purchases</span></button>
      <button type="button" data-go="api" data-api-only hidden>${ICO.api}<span>API usage</span></button>
      <button type="button" data-go="settings">${ICO.settings}<span>Settings</span></button>
      <a class="side-wa" data-wa-only hidden target="_blank" rel="noopener">${waIcon()}<span>WhatsApp support</span></a>
    </nav>
    <div class="side-foot">
      <a class="side-plans" href="/?home#pricing">${ICO.coins}<span>See plans &amp; packs</span></a>
      <button type="button" class="side-out" data-go="signout">${ICO.out}<span>Sign out</span></button>
    </div>
  </aside>`;
document.body.appendChild(nav);

// the menu button, left of the logo
const btn = document.createElement("button");
btn.className = "menu-btn"; btn.type = "button"; btn.id = "menuBtn"; btn.setAttribute("aria-label", "Open menu"); btn.innerHTML = ICO.menu;
$(".topbar").insertBefore(btn, $(".topbar .brand"));

function fillNav() {
  const me = state.me || {};
  $("#navInitial").textContent = (me.name || "U").trim().charAt(0).toUpperCase();
  $("#navName").textContent = me.name || "";
  $("#navEmail").textContent = me.email || "";
  $("#navCredits").textContent = state.me ? fmtN(creditsLeft()) : "—";
  syncApi();
}
// "API usage" shows only for a customer with an API key
function syncApi() {
  document.querySelectorAll("[data-api-only]").forEach((el) => { el.hidden = !state.me?.hasApiKey; });
  const wa = waHref(); document.querySelectorAll("[data-wa-only]").forEach((el) => { el.hidden = !wa; if (wa) el.href = wa; });
}
document.addEventListener("click", syncApi, true); // before the account menu opens
function openNav() { fillNav(); nav.hidden = false; document.body.classList.add("hist-open"); requestAnimationFrame(() => nav.classList.add("is-open")); setTimeout(() => nav.querySelector(".side-links button")?.focus({ preventScroll: true }), 80); }
function closeNav() { nav.classList.remove("is-open"); document.body.classList.remove("hist-open"); setTimeout(() => { nav.hidden = true; }, 200); }
btn.addEventListener("click", openNav);
nav.addEventListener("click", (e) => {
  if (e.target.closest("[data-nav-close]")) return closeNav();
  const go = e.target.closest("[data-go]")?.dataset.go; if (!go) return;
  closeNav();
  if (go === "create") { window.scrollTo({ top: 0, behavior: "smooth" }); els.prompt.focus({ preventScroll: true }); }
  else if (go === "gallery") { setFilter("all"); window.scrollTo({ top: 0, behavior: "smooth" }); }
  else if (go === "history") openHistory();
  else if (go === "purchases") openPanel("purchases");
  else if (go === "settings") openPanel("settings");
  else if (go === "api") openPanel("api");
  else if (go === "signout") fetch(`${C.apiBase}/logout`, { method: "POST", credentials: "include" }).catch(() => {}).finally(() => location.reload());
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (!nav.hidden) closeNav(); if (!panel.hidden) closePanel(); } });

// the same choices in the account menu (the round button at the top right)
$("#signOut").insertAdjacentHTML("beforebegin", `<button class="account-item" type="button" data-acc="settings">${ICO.settings.replace(/18/g, "15")}Settings</button>
  <button class="account-item" type="button" data-acc="purchases">${ICO.receipt.replace(/18/g, "15")}Purchases</button>
  <button class="account-item" type="button" data-acc="api" data-api-only hidden>${ICO.api.replace(/18/g, "15")}API usage</button>
  <a class="account-item" href="/?home#pricing">${ICO.coins.replace(/18/g, "15")}Buy credits</a>
  <a class="account-item" data-wa-only hidden target="_blank" rel="noopener">${waIcon(15)}WhatsApp support</a>`);
$("#accountMenu").addEventListener("click", (e) => { const b = e.target.closest("[data-acc]"); if (!b) return; $("#accountMenu").hidden = true; openPanel(b.dataset.acc); });

// ── side panel: Settings / Purchases ──
const panel = document.createElement("div");
panel.className = "hist side-sheet"; panel.hidden = true;
panel.innerHTML = `<div class="hist-backdrop" data-close></div>
  <aside class="hist-panel" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">
    <header class="hist-head"><div><h2 id="sheetTitle"></h2><p id="sheetSub"></p></div>
      <button class="hist-x" type="button" data-close aria-label="Close">${ICO.close}</button></header>
    <div class="hist-list" id="sheetBody"></div>
  </aside>`;
document.body.appendChild(panel);
panel.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closePanel(); });
function openPanel(which) {
  panel.hidden = false; document.body.classList.add("hist-open"); requestAnimationFrame(() => panel.classList.add("is-open"));
  if (which === "settings") showSettings(); else if (which === "api") showApi(); else showPurchases();
}
function closePanel() { panel.classList.remove("is-open"); document.body.classList.remove("hist-open"); setTimeout(() => { panel.hidden = true; }, 220); }

// Settings: name, email (shown, not changed here), password
const RULES = { len: (p) => p.length >= 8, up: (p) => /[A-Z]/.test(p), low: (p) => /[a-z]/.test(p), num: (p) => /\d/.test(p) };
function showSettings() {
  const me = state.me || {};
  $("#sheetTitle").textContent = "Settings"; $("#sheetSub").textContent = "Your account";
  $("#sheetBody").innerHTML = `
    <form class="set-card" id="setName" novalidate>
      <h3>Profile</h3>
      <label class="set-f"><span>Name</span><input id="setNameIn" maxlength="80" autocomplete="name" value="${esc(me.name || "")}"></label>
      <label class="set-f"><span>Email</span><input value="${esc(me.email || "")}" disabled></label>
      <p class="set-note">To change your email${site.contact ? `, contact us: ${esc(site.contact)}` : ", contact us"}.</p>
      <label class="set-f"><span>WhatsApp number</span><input id="setWa" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="+94 77 123 4567" value="${esc(me.whatsapp || "")}"></label>
      <div class="set-row"><span class="set-msg" id="setNameMsg" role="status"></span><button class="set-btn" type="submit">Save</button></div>
    </form>
    <form class="set-card" id="setPass" novalidate>
      <h3>Password</h3>
      <label class="set-f"><span>Current password</span><input type="password" id="setCur" autocomplete="current-password"></label>
      <label class="set-f"><span>New password</span><input type="password" id="setNew" autocomplete="new-password"></label>
      <ul class="pw-rules" id="setRules"><li data-rule="len">8+ characters</li><li data-rule="up">Uppercase</li><li data-rule="low">Lowercase</li><li data-rule="num">Number</li></ul>
      <p class="set-note">Changing it signs you out on your other devices.</p>
      <div class="set-row"><span class="set-msg" id="setPassMsg" role="status"></span><button class="set-btn" type="submit">Change password</button></div>
    </form>
    <div class="set-card">
      <h3>Credits</h3>
      <p class="set-note">You have <b>${fmtN(creditsLeft())}</b> credits. Failed generations are always free.</p>
      <div class="set-row"><a class="set-btn ghost" href="/?home#pricing">Buy credits</a></div>
    </div>`;
  const newIn = $("#setNew");
  newIn.addEventListener("input", () => $("#setRules").querySelectorAll("[data-rule]").forEach((li) => li.classList.toggle("ok", RULES[li.dataset.rule](newIn.value))));
  $("#setName").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("#setNameIn").value.trim(), msg = $("#setNameMsg");
    if (!name) { msg.textContent = "Enter your name"; msg.className = "set-msg err"; return; }
    try {
      await sendJSON("PUT", "/me", { name });
      const wa = $("#setWa").value.trim();
      if (wa !== (me.whatsapp || "")) { const r = await sendJSON("PUT", "/me/whatsapp", { whatsapp: wa }); state.me.whatsapp = r.whatsapp; }
      state.me.name = name; $("#accName").textContent = name; $("#avatarInitial").textContent = name.charAt(0).toUpperCase();
      msg.textContent = "Saved"; msg.className = "set-msg ok";
    } catch (err) { msg.textContent = err.message || "Couldn't save"; msg.className = "set-msg err"; }
  });
  $("#setPass").addEventListener("submit", async (e) => {
    e.preventDefault();
    const cur = $("#setCur").value, pw = newIn.value, msg = $("#setPassMsg");
    if (!cur) { msg.textContent = "Enter your current password"; msg.className = "set-msg err"; return; }
    if (!Object.values(RULES).every((f) => f(pw))) { msg.textContent = "The new password needs 8+ characters with an uppercase letter, a lowercase letter and a number"; msg.className = "set-msg err"; return; }
    try {
      await sendJSON("POST", "/me/password", { current: cur, password: pw });
      $("#setCur").value = ""; newIn.value = ""; msg.textContent = "Password changed"; msg.className = "set-msg ok";
      toast("Password changed", "ok");
    } catch (err) { msg.textContent = err.message || "Couldn't change it"; msg.className = "set-msg err"; }
  });
}

// Purchases: every pack bought (or credits given), newest first
async function showPurchases() {
  $("#sheetTitle").textContent = "Purchases"; $("#sheetSub").textContent = "Credits you bought, newest first";
  $("#sheetBody").innerHTML = `<div class="hist-empty">Loading…</div>`;
  try {
    const [{ items }, pays] = await Promise.all([sendJSON("GET", "/purchases"), sendJSON("GET", "/pay/orders").catch(() => ({ items: [] }))]);
    const day = (ms) => new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    // payments sent for review first, then the credits added
    $("#sheetBody").innerHTML = (pays.items.length ? `<div class="pay-mine"><h4>Payments sent for review</h4>${ordersHTML(pays.items)}</div><h4 class="buy-h">Credits added</h4>` : "") + (items.length ? items.map((x) => `<div class="hist-row buy-row">
        <span class="hist-ico">${ICO.coins.replace(/18/g, "16")}</span>
        <div class="hist-main"><div class="hist-top"><b>${fmtN(x.credits)} credits</b><span class="hist-amt plus">${x.paid ? "$" + x.paid.toFixed(2) : "Free"}</span></div>
        <div class="hist-time">${esc(day(x.at))}</div></div></div>`).join("")
      : `<div class="hist-empty">No purchases yet. When you buy a pack, it shows here.</div>`)
      + `<div class="set-row" style="margin-top:14px"><a class="set-btn" href="/?home#pricing">Buy credits</a></div>`;
  } catch { $("#sheetBody").innerHTML = `<div class="hist-empty">Couldn't load your purchases. Please try again.</div>`; }
}

// API usage: for a customer whose platform is connected with an API key (keys are made by us, in admin)
const docsUrl = () => (/onrender\.com$/.test(location.hostname) ? "https://graphicoailabs.com" : location.origin) + "/docs";
async function showApi() {
  $("#sheetTitle").textContent = "API usage"; $("#sheetSub").textContent = "What your platform made through the API";
  $("#sheetBody").innerHTML = `<div class="hist-empty">Loading…</div>`;
  try {
    const d = await sendJSON("GET", "/me/api");
    const when = (ms) => new Date(ms).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    const ST = { completed: ["ok", "Done"], failed: ["bad", "Failed · free"], processing: ["wait", "Making"] };
    const box = (label, x) => `<div class="api-stat"><span>${label}</span><b>${fmtN(x.credits)}</b><small>credits · ${fmtN(x.generations)} made${x.failed ? ` · ${fmtN(x.failed)} failed` : ""}</small></div>`;
    $("#sheetBody").innerHTML = `
      <div class="api-left"><span>Credits left</span><b>${fmtN(d.creditsLeft)}</b><a class="set-btn ghost" href="/?home#pricing">Buy credits</a></div>
      <div class="api-stats">${box("Today", d.today)}${box("Last 7 days", d.week)}${box("Last 30 days", d.month)}${box("All time", d.all)}</div>
      <h4 class="buy-h">Your API keys</h4>
      ${d.keys.map((k) => `<div class="hist-row api-key"><div class="hist-main"><div class="hist-top"><b>${esc(k.name)}</b><span class="api-pill ${k.status === "active" ? "ok" : "wait"}">${k.status === "active" ? "Working" : "Paused"}</span></div>
        <div class="hist-time"><code>${esc(k.shown)}</code> · ${fmtN(k.requests)} requests · ${k.lastUsedAt ? "last used " + esc(when(k.lastUsedAt)) : "not used yet"}</div></div></div>`).join("")}
      <p class="set-note">For your safety we show only the end of each key. Lost a key or need a new one? Contact us${site.contact ? `: ${esc(site.contact)}` : ""}.</p>
      <h4 class="buy-h">Latest generations</h4>
      ${d.recent.length ? d.recent.map((v) => { const [c, w] = ST[v.status] || ST.processing; return `<div class="hist-row"><div class="hist-main"><div class="hist-top"><b>${esc(v.model)}${v.duration ? ` · ${v.duration}s` : ""}</b><span class="hist-amt ${v.credits ? "minus" : "zero"}">${v.credits ? "−" + fmtN(v.credits) : "0"}</span></div>
        <div class="hist-time">${esc(when(v.at))} · <span class="api-pill ${c}">${w}</span>${v.keyName && d.keys.length > 1 ? ` · ${esc(v.keyName)}` : ""} · <span class="api-id">${esc(v.id)}</span></div></div></div>`; }).join("")
        : `<div class="hist-empty">Nothing made through the API yet.</div>`}
      <div class="set-row" style="margin-top:14px"><a class="set-btn" href="${docsUrl()}" target="_blank" rel="noopener">API documentation</a></div>`;
  } catch { $("#sheetBody").innerHTML = `<div class="hist-empty">Couldn't load your API usage. Please try again.</div>`; }
}

export { fillNav };
