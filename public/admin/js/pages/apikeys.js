// Page: API keys. Keys for customers who connect their own platform to ours (docs: /docs).
// A key belongs to one customer account and uses that account's credits and prices, like the studio.
import { $, esc, n0, fmtDT, ago } from "../core/format.js";
import { state } from "../core/state.js";

const userOf = (id) => state.data.users.find((u) => u.id === id);
const SITE = () => (/onrender\.com$/.test(location.hostname) ? "https://graphicoailabs.com" : location.origin); // the address customers get
let justMade = null; // { key, id }: the full key, shown once right after creating it

function renderApiKeys() {
  const keys = state.data.apiKeys || [], users = state.data.users.filter((u) => u.status !== "removed");
  const gens = (id) => state.data.videos.filter((v) => v.apiKeyId === id);
  const made = justMade && keys.some((k) => k.id === justMade.id) ? `<section class="panel key-new">
      <h3>Copy this key now</h3>
      <p class="dim">It is shown only this once. Send it to the customer privately (for example on WhatsApp). If it's lost, delete it and make a new one.</p>
      <div class="key-box"><code id="newKey">${esc(justMade.key)}</code><button type="button" class="btn sm primary" data-copy="${esc(justMade.key)}">Copy</button></div>
      <p class="dim">Also send the docs link: <a href="${esc(SITE())}/docs" target="_blank" rel="noopener">${esc(SITE())}/docs</a></p>
      <button type="button" class="btn sm ghost" id="keyDone">I've copied it</button></section>` : "";
  const rows = keys.map((k) => {
    const u = userOf(k.userId), list = gens(k.id), credits = list.filter((v) => v.status === "completed").reduce((s, v) => s + (v.credits || 0), 0);
    return `<tr data-key="${k.id}">
      <td><b>${esc(k.name)}</b><small class="mono dim">${esc(k.shown)}</small></td>
      <td>${u ? `<button type="button" class="linkish" data-open-user="${u.id}">${esc(u.name)}</button><small class="dim">${esc(u.email)}${u.credits ? ` · ${n0(u.credits.left)} credits left` : " · no credits"}</small>` : `<span class="dim">Removed customer</span>`}</td>
      <td><span class="pill ${k.status === "active" ? "ok" : "warn"}">${k.status === "active" ? "Working" : "Paused"}</span></td>
      <td>${fmtDT(k.createdAt)}</td>
      <td>${k.lastUsedAt ? `${ago(k.lastUsedAt)}` : `<span class="dim">Never</span>`}</td>
      <td class="num">${n0(k.calls)}</td>
      <td class="num">${n0(list.length)}<small class="dim">${n0(credits)} credits</small></td>
      <td class="key-acts">
        <button type="button" class="btn sm ghost" data-key-status="${k.status === "active" ? "paused" : "active"}">${k.status === "active" ? "Pause" : "Resume"}</button>
        <button type="button" class="btn sm danger-ghost" data-key-delete>Delete</button>
      </td></tr>`;
  }).join("");
  return `${made}
    <section class="panel">
      <h3>Make a new API key</h3>
      <p class="dim">The key works like that customer signing in: every generation uses their credits, at the same prices and with the same models customers see. Add credits on the customer's page as usual.</p>
      <div class="key-form">
        <select class="select" id="keyUser" aria-label="Customer"><option value="">Pick a customer…</option>${users.map((u) => `<option value="${u.id}">${esc(u.name)} · ${esc(u.email)}</option>`).join("")}</select>
        <input class="field" id="keyName" maxlength="80" placeholder="Name, e.g. their platform's name" aria-label="Key name">
        <button type="button" class="btn primary" id="keyCreate">Make key</button>
      </div>
      <p class="dim">No account yet? Add the customer on the Users page first. Docs for developers: <a href="${esc(SITE())}/docs" target="_blank" rel="noopener">${esc(SITE())}/docs</a></p>
    </section>
    ${keys.length ? `<div class="table-wrap"><table class="tbl key-tbl"><thead><tr><th>Key</th><th>Customer</th><th>Status</th><th>Made</th><th>Last used</th><th class="num">Requests</th><th class="num">Generations</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
      : `<div class="panel empty-panel">No API keys yet.</div>`}`;
}

// Clicks on this page (wired in actions.js)
async function apiKeyClick(e, { toast, rerender }) {
  const id = e.target.closest("button")?.id;
  if (id === "keyDone") { justMade = null; rerender(); return true; }
  if (id === "keyCreate") {
    const userId = $("#keyUser").value, name = $("#keyName").value.trim();
    if (!userId) { toast("Pick a customer", "warn"); return true; }
    e.target.closest("button").disabled = true;
    try { const r = await state.api.call("POST", "/apikeys", { userId, name }); state.data = r.snapshot; justMade = { key: r.key, id: r.id }; toast("Key made. Copy it now", "ok"); rerender(); }
    catch (err) { toast(err.message, "err"); e.target.closest("button").disabled = false; }
    return true;
  }
  const row = e.target.closest("tr[data-key]");
  if (!row) return false;
  const k = (state.data.apiKeys || []).find((x) => x.id === row.dataset.key), u = userOf(k.userId);
  const st = e.target.closest("[data-key-status]");
  if (st) {
    const next = st.dataset.keyStatus;
    if (next === "paused" && !confirm(`Pause "${k.name}"? ${u ? u.name + "'s" : "Its"} platform stops working until you resume it.`)) return true;
    try { state.data = await state.api.call("POST", `/apikeys/${k.id}`, { status: next }); toast(next === "paused" ? "Key paused" : "Key working again", "ok"); rerender(); } catch (err) { toast(err.message, "err"); }
    return true;
  }
  if (e.target.closest("[data-key-delete]")) {
    if (!confirm(`Delete "${k.name}"? It stops working for good. You can make a new key any time.`)) return true;
    try { state.data = await state.api.call("DELETE", `/apikeys/${k.id}`); toast("Key deleted", "ok"); rerender(); } catch (err) { toast(err.message, "err"); }
    return true;
  }
  return false;
}

export { renderApiKeys, apiKeyClick };
