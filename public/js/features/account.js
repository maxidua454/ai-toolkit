// Sign in, sign out and the credits shown at the top.
import { C, applyRates, applyCatalog, $, esc, fmtN, fmtCredits } from "../core/format.js";
import { creditsLeft } from "../core/credits.js";
import { applySite, site } from "../core/site.js";
import { sendJSON } from "../core/api.js";
import { M, state, els } from "../core/state.js";
import { setModel } from "./options.js";
import { updateEstimate } from "./generate.js";
import { loadAll } from "../main.js";

// ═════════ Account ═════════
async function refreshMe() {
  try {
    state.me = await state.api.me();
    applyPlan();
    $("#avatarInitial").textContent = (state.me.name || "U").trim().charAt(0).toUpperCase();
    $("#accName").textContent = state.me.name || "";
    $("#accEmail").textContent = state.me.email || "";
    renderNoCredit();
  } catch (err) {
    els.balance.textContent = "—"; $("#noCredit").hidden = true;
    if (err.status === 401) showAuth();
  }
  updateEstimate();
}

function applyPlan() {
  const me = state.me;
  els.balance.textContent = fmtCredits(creditsLeft());
  $("#balance").title = `${fmtN(creditsLeft())} credits left`;
  applyRates(me.rates); applyCatalog(me.catalog); applySite(me.site);
  // Redraw the controls only if the models or prices changed
  const models = me.models || ["studio"], key = models.join() + JSON.stringify([me.rates, me.catalog, me.site]);
  if (key === state.planKey) return;
  state.planKey = key;
  const [id, q] = state.savedModel || [M.id, state.quality]; state.savedModel = null;
  setModel(models.includes(id) ? id : models[0] || "studio", q);
}

// ═════════ Sign in / create account ═════════
// A pack picked on the home page (?pack=Creator) is remembered for this visit and shown here and in the studio.
const plans = window.STUDIO_START.plans || [];
const query = new URLSearchParams(location.search);
if (query.get("pack")) sessionStorage.setItem("pack", query.get("pack"));
const pickedPack = () => plans.find((p) => p.name === sessionStorage.getItem("pack")) || null;
const credits = (p) => Number(String(p.credits).replace(/[^\d]/g, "")).toLocaleString("en-US");

// Password rules shown while creating an account (the server checks the same ones)
const RULES = { len: (p) => p.length >= 8, up: (p) => /[A-Z]/.test(p), low: (p) => /[a-z]/.test(p), num: (p) => /\d/.test(p) };
const passOk = (p) => Object.values(RULES).every((f) => f(p));
function showRules() {
  const p = $("#authPass").value;
  $("#pwRules").querySelectorAll("[data-rule]").forEach((li) => li.classList.toggle("ok", RULES[li.dataset.rule](p)));
}
$("#authPass").addEventListener("input", showRules);

let mode = "in";
function setMode(m) {
  mode = m;
  const up = m === "up", f = $("#authForm");
  f.dataset.mode = m;
  $("#siteSignTitle").textContent = up ? "Create your account" : site.signTitle || "Welcome back";
  $("#siteSignText").textContent = up ? "Free to join. Pick a pack when you're ready." : site.signText || `Sign in to your ${site.name} account.`;
  $("#siteSignButton").textContent = up ? "Create account" : site.signButton || "Sign in";
  $("#authSwitchText").textContent = up ? "Already have an account?" : `New to ${site.name}?`;
  $("#authSwitch").textContent = up ? "Sign in" : "Create an account";
  $("#authName").required = up;
  $("#authPass").autocomplete = up ? "new-password" : "current-password";
  $("#authPass").placeholder = up ? "At least 8 characters" : "Your password";
  $("#authErr").textContent = "";
  showRules();
}
function showAuth(m) {
  const p = pickedPack();
  $("#authPack").hidden = !p;
  if (p) $("#authPack").innerHTML = `<span class="ap-tag">Your pack</span><b>${esc(p.name)}</b><span class="ap-meta">${esc(p.price)} · ${credits(p)} credits</span><a href="/?home#pricing">Change</a>`;
  document.querySelectorAll("#auth .brand-name").forEach((b) => { b.textContent = site.name; });
  $("#authYear").textContent = new Date().getFullYear();
  setMode(m || (query.has("signup") || p ? "up" : "in"));
  $("#auth").hidden = false;
  startArt();
  setTimeout(() => (mode === "up" ? $("#authName") : $("#authEmail")).focus({ preventScroll: true }), 60);
}
$("#authSwitch").addEventListener("click", () => { setMode(mode === "up" ? "in" : "up"); (mode === "up" ? $("#authName") : $("#authEmail")).focus(); });
// The eye shows or hides the password
$("#pwEye").addEventListener("click", () => {
  const show = $("#authPass").type === "password";
  $("#authPass").type = show ? "text" : "password";
  $("#pwEye").setAttribute("aria-pressed", String(show));
  $("#pwEye").setAttribute("aria-label", show ? "Hide password" : "Show password");
  $("#authPass").focus();
});
$("#authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("#authErr"), up = mode === "up";
  const name = [$("#authName").value, $("#authLast").value].map((x) => x.trim()).filter(Boolean).join(" ");
  const email = $("#authEmail").value.trim(), password = $("#authPass").value;
  const bad = (msg, el) => { err.textContent = msg; el.focus(); el.closest(".af")?.classList.add("shake"); setTimeout(() => el.closest(".af")?.classList.remove("shake"), 500); };
  err.textContent = "";
  if (up && !$("#authName").value.trim()) return bad("Enter your first name", $("#authName"));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return bad("Enter a valid email", $("#authEmail"));
  if (!password) return bad("Enter your password", $("#authPass"));
  if (up && !passOk(password)) return bad("Your password needs 8+ characters with an uppercase letter, a lowercase letter and a number", $("#authPass"));
  const btn = $(".auth-btn"); btn.disabled = true; btn.classList.add("busy");
  try {
    await sendJSON("POST", up ? "/signup" : "/login", up ? { name, email, password } : { email, password });
    document.documentElement.dataset.auth = "in";
    $("#auth").classList.add("leaving");
    await new Promise((r) => setTimeout(r, 350));
    $("#auth").hidden = true; $("#auth").classList.remove("leaving"); stopArt();
    $("#authPass").value = ""; $("#authPass").type = "password";
    history.replaceState(null, "", location.pathname); // drop ?signup&pack from the address
    await loadAll();
  } catch (e2) {
    err.textContent = !up && e2.status === 401 ? "Wrong email or password" : e2.message || (up ? "Couldn't create your account" : "Couldn't sign in");
  } finally { btn.disabled = false; btn.classList.remove("busy"); }
});

$("#authForm").dataset.ready = "1"; // the form works from here on (before this, pressing Enter does nothing)

// The left panel: a few messages that rotate, with progress dashes and a pause button
const SLIDES = [
  { word: "CREATE", title: "AI videos,<br>images &amp; ads", text: "Describe a scene and get a finished video with sound, or a stunning image in seconds." },
  { word: "ANIMATE", title: "Cinematic video<br>with sound", text: "Camera moves, music and spoken lines, all from your prompt. Up to 30 seconds." },
  { word: "DESIGN", title: "Product shots<br>&amp; lookbooks", text: "Bring your own photos as references and turn them into ads that stop the scroll." },
  { word: "SAVE", title: "Pay only<br>for results", text: "One credit balance for everything. If a generation fails, your credits come straight back." },
];
let slide = 0, artOn = false, paused = false;
$("#artDots").innerHTML = SLIDES.map((_, i) => `<button type="button" data-slide="${i}" aria-label="Show message ${i + 1}"><i></i></button>`).join("");
function showSlide(i) {
  slide = (i + SLIDES.length) % SLIDES.length;
  const s = SLIDES[slide], art = $(".auth-art");
  art.classList.remove("swap"); void art.offsetWidth; art.classList.add("swap");
  art.dataset.slide = slide;
  $("#artWord").textContent = s.word; $("#artTitle").innerHTML = s.title; $("#artText").textContent = s.text;
  $("#artDots").querySelectorAll("button").forEach((b, n) => { b.classList.toggle("on", n === slide); b.classList.toggle("done", n < slide); });
}
// the next message comes when the current dash has filled (pausing freezes the dash, so it waits too)
function startArt() { if (artOn) return; artOn = true; showSlide(slide); }
function stopArt() { artOn = false; }
$("#artDots").addEventListener("animationend", (e) => { if (artOn && e.target.parentElement?.classList.contains("on")) showSlide(slide + 1); });
$("#artDots").addEventListener("click", (e) => { const b = e.target.closest("[data-slide]"); if (!b) return; showSlide(Number(b.dataset.slide)); });
$("#artPause").addEventListener("click", () => {
  paused = !paused;
  $(".auth-art").classList.toggle("paused", paused);
  $("#artPause").setAttribute("aria-label", paused ? "Play" : "Pause");
});

// No credits yet (or none left): say so clearly, with the pack they picked and a way to get credits
function renderNoCredit() {
  const el = $("#noCredit"), me = state.me;
  if (!me || creditsLeft() > 0) { el.hidden = true; return; }
  const p = pickedPack(), none = me.creditsState === "none";
  el.innerHTML = `<div class="nc-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg></div>
    <div class="nc-text"><b>${none ? "You're in! Add credits to start creating" : "You've used all your credits"}</b>
    <span>${p ? `You picked <b>${esc(p.name)} · ${esc(p.price)}</b> (${credits(p)} credits). ` : ""}Online checkout is coming soon.${state.me.site?.contact ? " Contact us to get your credits now." : ""}</span></div>
    <a class="nc-btn" href="/?home#pricing">${p ? "Change pack" : "See packs"}</a>`;
  el.hidden = false;
}
$("#avatar").addEventListener("click", (e) => {
  e.stopPropagation();
  $("#accountMenu").hidden = !$("#accountMenu").hidden;
});
document.addEventListener("click", (e) => { if (!e.target.closest("#accountMenu")) $("#accountMenu").hidden = true; });
$("#signOut").addEventListener("click", async () => {
  await fetch(`${C.apiBase}/logout`, { method: "POST", credentials: "include" }).catch(() => {});
  location.reload();
});

export { refreshMe, showAuth };
