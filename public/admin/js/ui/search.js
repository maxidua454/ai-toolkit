// Search box at the top of the menu: finds any page, section or setting in the admin panel.
// The list is read from the pages themselves (their section titles, setting names and box labels),
// so anything new on a page can be found without changing this file. Ctrl+K or "/" jumps to it.
import { $, esc } from "../core/format.js";
import { state } from "../core/state.js";
import { charts } from "./charts.js";
import { PAGES } from "../router.js";
import { payTabs } from "../pages/payments.js";

const TABS = { payments: payTabs }; // pages with tabs: every tab is read

// The Visitors page loads its numbers when it opens, so its sections are listed here instead.
const FIXED = [
  ["analytics", "Page views", "How many pages were opened"], ["analytics", "Unique visitors", "Different people"],
  ["analytics", "New sign-ups", "People who made an account"], ["analytics", "Sign-up funnel", "From first visit to first creation"],
];
const WORDS = { payments: "upi bank qr screenshot approve", credits: "beatapi balance top up topup wallet recharge reconciliation", money: "revenue income sales profit discount rupees inr lkr", settings: "password key pause exchange rate", users: "users customers credits give renew block", models: "price pricing rates margin", site: "brand name colour color theme texts labels", home: "landing packs faq" };

let index = null, built = null, hits = [], pick = 0;
const clean = (t) => String(t || "").replace(/\s+/g, " ").trim();

function build() {
  if (index && built === state.data) return index;
  const saved = [...charts], out = [], seen = new Set();
  let tab = null;
  const add = (page, label, hint, find) => {
    label = clean(label); if (!label || label.length > 70) return;
    const key = page + "|" + label.toLowerCase(); if (seen.has(key)) return; seen.add(key);
    out.push({ page, label, hint: clean(hint).slice(0, 90), find, tab: find ? tab : null });
  };
  for (const [page, p] of Object.entries(PAGES)) {
    add(page, p.title, "Page", null);
    if (page === "analytics") continue;
    const T = TABS[page], was = T?.get();
    for (tab of T ? T.list : [null]) {
    if (T) T.set(tab);
    let html = ""; try { html = p.render(); } catch { continue; }
    const t = document.createElement("template"); t.innerHTML = html;
    t.content.querySelectorAll(".panel-head h3").forEach((h) => add(page, h.textContent, h.parentElement.querySelector("p")?.textContent || p.title, "h3"));
    t.content.querySelectorAll(".setting-text b").forEach((b) => add(page, b.textContent, b.parentElement.querySelector("small")?.textContent || p.title, "b"));
    t.content.querySelectorAll(".form-row > label").forEach((l) => add(page, l.childNodes[0]?.textContent || l.textContent, l.closest(".panel")?.querySelector("h3")?.textContent || p.title, "label"));
    }
    if (T) T.set(was); tab = null;
  }
  for (const [page, label, hint] of FIXED) add(page, label, hint, "label");
  charts.length = 0; charts.push(...saved); // reading the pages must not change the charts on screen
  built = state.data; index = out; return out;
}

function search(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return build().map((x) => {
    const where = PAGES[x.page].title, hay = `${x.label} ${x.hint} ${where} ${x.find ? "" : WORDS[x.page] || ""}`.toLowerCase(), l = x.label.toLowerCase();
    const starts = hay.split(/[^a-z0-9₹$]+/);
    if (!words.every((w) => starts.some((s) => s.startsWith(w)) || (w.length > 3 && hay.includes(w)))) return null;
    const score = (l.startsWith(words[0]) ? 0 : l.includes(words[0]) ? 1 : 2) + (x.find ? 0.5 : 0);
    return { ...x, where, score };
  }).filter(Boolean).sort((a, b) => a.score - b.score).slice(0, 12);
}

function show() {
  const box = $("#navResults"), q = $("#navSearch").value.trim();
  hits = search(q); pick = 0;
  box.hidden = !q;
  box.innerHTML = hits.length ? hits.map((h, i) => `<button type="button" class="sr-item${i === pick ? " is-on" : ""}" data-sr="${i}"><b>${esc(h.label)}</b><small>${esc(h.find ? h.where + " · " + h.hint : "Open page")}</small></button>`).join("")
    : `<div class="sr-empty">Nothing found for “${esc(q)}”</div>`;
}
function mark() { document.querySelectorAll("#navResults .sr-item").forEach((b, i) => b.classList.toggle("is-on", i === pick)); document.querySelector("#navResults .is-on")?.scrollIntoView({ block: "nearest" }); }

// open the page, then scroll to the section or setting and light it up for a moment
function go(h) {
  if (!h) return;
  $("#navSearch").value = ""; $("#navResults").hidden = true; $("#navSearch").blur();
  if (h.tab && TABS[h.page] && TABS[h.page].get() !== h.tab) { TABS[h.page].set(h.tab); if (state.page === h.page) $("#page").innerHTML = PAGES[h.page].render(); }
  if (state.page !== h.page) location.hash = "#/" + h.page;
  if (!h.find) return;
  let tries = 0;
  const find = () => {
    const sel = { h3: ".panel-head h3", b: ".setting-text b", label: ".form-row > label, .tile-label, .panel-head h3" }[h.find];
    const el = [...document.querySelectorAll("#page " + sel)].find((e) => clean(e.childNodes[0]?.textContent || e.textContent) === h.label || clean(e.textContent) === h.label);
    if (!el) { if (++tries < 20) setTimeout(find, 100); return; }
    const box = el.closest(".setting, .form-row, .tile") || el.closest(".panel") || el;
    box.scrollIntoView({ behavior: "smooth", block: "center" });
    box.classList.remove("search-hit"); void box.offsetWidth; box.classList.add("search-hit");
    setTimeout(() => box.classList.remove("search-hit"), 2400);
    const field = box.querySelector("input:not([type=checkbox]), select, textarea"); if (field && h.find !== "h3") setTimeout(() => field.focus({ preventScroll: true }), 400);
  };
  setTimeout(find, 60);
}

document.addEventListener("input", (e) => { if (e.target.id === "navSearch") show(); });
document.addEventListener("keydown", (e) => {
  const inBox = e.target.id === "navSearch";
  if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !e.target.closest("input, textarea, select, [contenteditable]"))) {
    e.preventDefault(); $("#side").classList.add("open"); $("#navSearch").focus(); $("#navSearch").select(); return;
  }
  if (!inBox) return;
  if (e.key === "ArrowDown" && hits.length) { e.preventDefault(); pick = (pick + 1) % hits.length; mark(); }
  else if (e.key === "ArrowUp" && hits.length) { e.preventDefault(); pick = (pick - 1 + hits.length) % hits.length; mark(); }
  else if (e.key === "Enter") { e.preventDefault(); go(hits[pick]); }
  else if (e.key === "Escape") { e.target.value = ""; $("#navResults").hidden = true; e.target.blur(); }
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-sr]"); if (b) return go(hits[Number(b.dataset.sr)]);
  if (!e.target.closest(".side-search")) $("#navResults").hidden = true;
});
document.addEventListener("focusin", (e) => { if (e.target.id === "navSearch" && e.target.value.trim()) show(); });
