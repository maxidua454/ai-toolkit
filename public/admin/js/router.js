// Shows the right page and refreshes it.
import { applyRates, applyCatalog, addModels, $, $$, now, n0, money, fmtTime, ago, ICONS } from "./core/format.js";
import { state, stats } from "./core/state.js";
import { tipHide, drawCharts } from "./ui/charts.js";
import { getPlan } from "./ui/parts.js";
import { renderOverview } from "./pages/overview.js";
import { renderVideos } from "./pages/videos.js";
import { renderUsers } from "./pages/users.js";
import { renderCredits } from "./pages/credits.js";
import { renderActivity } from "./pages/activity.js";
import { renderSite } from "./pages/site.js";
import { renderHome } from "./pages/home.js";
import { renderModels } from "./pages/models.js";
import { renderSettings } from "./pages/settings.js";
import { renderAnalytics } from "./pages/analytics.js";
import { renderPayments, pendingCount } from "./pages/payments.js";
import { renderApiKeys } from "./pages/apikeys.js";
import { renderMoney } from "./pages/money.js";
import { closeDrawer, drawerFor, showVideo, showUser } from "./ui/drawer.js";

const PAGES = {
  overview: { title: "Home", sub: () => "Everything important, at a glance", render: renderOverview },
  users: { title: "Customers", sub: () => "Everyone who can sign in, and the credits they have", render: renderUsers },
  payments: { title: "Payments to check", sub: () => "Customers who sent a payment screenshot, and the bank details they see", render: renderPayments },
  videos: { title: "Videos & images", sub: () => "Everything customers made: when, how long it took, and what it cost", render: renderVideos },
  apikeys: { title: "API customers", sub: () => "Customers who connect their own website or app to yours", render: renderApiKeys },
  money: { title: "Money & profit", sub: () => "What customers paid you, what BeatAPI cost, and what is left for you", render: renderMoney },
  credits: { title: "BeatAPI wallet", sub: () => `The money in your BeatAPI account, and when to add more · checked ${ago(state.data.kie.checkedAt)}`, render: renderCredits },
  home: { title: "Home page", sub: () => "What visitors see before they sign in", render: renderHome },
  site: { title: "Look & texts", sub: () => "Your site name, colour and the words customers see", render: renderSite },
  models: { title: "Models & prices", sub: () => "Which models customers can use, and how many credits each one costs", render: renderModels },
  analytics: { title: "Visitors", sub: () => "How many people visit, sign up and use the studio", render: renderAnalytics },
  activity: { title: "History", sub: () => "Every change made in this admin panel, newest first", render: renderActivity },
  settings: { title: "Settings", sub: () => "Generation, default pack, alerts, exchange rates and passwords", render: renderSettings },
};
const OLD = { plan: "credits" }; // old addresses still open the right page


// ═════════ Router & global handlers ═════════
function setActions() {
  const a = $("#pageActions");
  if (state.page === "videos") a.innerHTML = `<button class="btn sm" id="exportCsv">${ICONS.dl}<span>Export CSV</span></button>`;
  else if (state.page === "users") a.innerHTML = `<button class="btn sm primary" id="addUser">${ICONS.plus}<span>Add customer</span></button>`;
  else if (state.page === "analytics") a.innerHTML = `<button class="btn sm" id="anRefresh">${ICONS.refresh}<span>Refresh</span></button>`;
  else if (state.page === "money") a.innerHTML = `<button class="btn sm primary" id="addPayment2">${ICONS.plus}<span>Add payment</span></button>`;
  else if (state.page === "credits") a.innerHTML = `<button class="btn sm" id="refreshBal2">${ICONS.refresh}<span>Refresh from BeatAPI</span></button>`;
  else if (state.page === "overview") a.innerHTML = `<button class="btn sm" id="addUser">${ICONS.plus}<span>Add customer</span></button><button class="btn sm primary" id="addPayment2">${ICONS.plus}<span>Add payment</span></button>`;
  else a.innerHTML = "";
}
function sidebarStatus() {
  const d = state.data, s = stats();
  $("#navActive").textContent = s.inProgress ? s.inProgress : "";
  const pend = pendingCount(); $("#navPay").textContent = pend || "";
  $("#navCreditAlert").hidden = !(d.kie.balance < d.settings.lowBalanceAlert) && getPlan(d).status === "ok";
  $("#sideStatus").innerHTML = `<b>BeatAPI wallet</b> · ${money(d.kie.balance * 0.005)}<br>${d.settings.paused ? `<span style="color:var(--warn)">Generation paused</span>` : "Generation on"}`;
}
function rerender() {
  addModels(state.data.extras || []); applyRates(state.data.settings.rates); applyCatalog(state.data.settings.catalog);
  $(".brand-name").textContent = state.data.settings.site.name;
  tipHide();
  const p = PAGES[state.page] || PAGES.overview;
  $("#pageTitle").textContent = p.title;
  $("#pageSub").textContent = p.sub();
  $$("#sideNav a").forEach((a) => a.classList.toggle("is-on", a.dataset.page === state.page));
  setActions();
  $("#page").innerHTML = p.render();
  sidebarStatus();
  requestAnimationFrame(drawCharts);
  if (drawerFor) (drawerFor.type === "video" ? showVideo : showUser)(drawerFor.id);
}
function route() {
  let page = (location.hash.match(/^#\/(\w+)/) || [])[1] || "overview";
  if (OLD[page]) { page = OLD[page]; history.replaceState(null, "", "#/" + page); }
  state.page = PAGES[page] ? page : "overview";
  closeDrawer();
  $("#side").classList.remove("open");
  rerender();
  window.scrollTo(0, 0);
}
addEventListener("hashchange", route);
addEventListener("scroll", tipHide, { passive: true });
$("#menuBtn").addEventListener("click", () => $("#side").classList.toggle("open"));

export { sidebarStatus, rerender, route, PAGES };
