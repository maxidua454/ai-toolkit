// Page: Settings. Generation, package, alerts, password and key.
import { D, esc } from "../core/format.js";
import { state } from "../core/state.js";
import { charts } from "../ui/charts.js";

function renderSettings() {
  charts.length = 0;
  const st = state.data.settings, fx = state.data.fx || { INR: 100, LKR: 360 };
  return `
    <section class="panel">
      <div class="panel-head"><div><h3>Making videos &amp; images</h3><p>For all customers</p></div></div>
      <div class="setting"><div class="setting-text"><b>Pause all generation</b><small>Blocks new generations. Existing results stay available.</small></div>
        <label class="toggle"><input type="checkbox" id="setPaused" ${st.paused ? "checked" : ""}><span class="switch"></span></label></div>
      <div class="setting"><div class="setting-text"><b>Automatic retries</b><small>Retries for failed, uncharged generations (0–5).</small></div><input class="field" id="setRetries" type="number" min="0" max="5" value="${st.autoRetries ?? 2}"></div>
      <div class="setting"><div class="setting-text"><b>Keep finished videos for (minutes)</b><small>Customer access after completion. Admin access: 3 days (BeatAPI keeps files 72 hours).</small></div><input class="field" id="setKeep" type="number" min="5" max="20160" value="${st.keepMinutes ?? 60}"></div>
    </section>
    <section class="panel">
      <div class="panel-head"><div><h3>Default pack</h3><p>Filled in for you when you give a customer credits</p></div></div>
      <div class="setting"><div class="setting-text"><b>Credits</b></div><input class="field" id="setPkgCredits" type="number" min="1" value="${st.packageCredits}"></div>
      <div class="setting"><div class="setting-text"><b>Credits last for</b><small>"no time limit" (default): credits never end by time. Or a length counted from the moment you press Start</small></div><div class="dur-row"><input class="field" id="setPkgAmount" type="number" min="1" step="1" value="${st.packageAmount}" aria-label="How long"><select class="select" id="setPkgUnit" aria-label="Unit">${[D.NEVER, ...Object.keys(D.UNITS)].map((k) => `<option value="${k}" ${st.packageUnit === k ? "selected" : ""}>${k === D.NEVER ? "no time limit" : k}</option>`).join("")}</select></div></div>
      <div class="setting"><div class="setting-text"><b>Price (USD)</b></div><input class="field" id="setPkgUsd" type="number" min="0" step="0.01" value="${st.packageUsd}"></div>
    </section>
    <section class="panel">
      <div class="panel-head"><div><h3>BeatAPI wallet alerts</h3><p>When to warn you that the BeatAPI wallet is getting low</p></div></div>
      <div class="setting"><div class="setting-text"><b>Low-balance alert</b><small>Warn on Home when the wallet has fewer BeatAPI credits than this ($0.005 each).</small></div><input class="field" id="setLow" type="number" min="0" step="100" value="${st.lowBalanceAlert}"></div>
      <div class="setting"><div class="setting-text"><b>Top-up lead time (days)</b><small>How many days before the money runs out you want to be told.</small></div><input class="field" id="setLead" type="number" min="0" max="30" value="${st.leadDays ?? 3}"></div>
    </section>
    <div class="save-bar"><span class="unsaved">Unsaved changes</span><button class="btn primary" id="saveSettings">Save changes</button></div>
    <section class="panel">
      <div class="panel-head"><div><h3>Passwords &amp; keys</h3></div></div>
      <div class="setting"><div class="setting-text"><b>Admin password</b><small>Changing it signs out all other sessions.</small></div><button class="btn" id="changeAdminPw">Change password</button></div>
      <div class="setting"><div class="setting-text"><b>BeatAPI API key</b><small>${{ configured: "Connected", mock: "Test mode", missing: "Missing" }[state.data.server?.kie] || "Unknown"}${state.data.server?.kieKeyEnd ? `, ends with ${esc(state.data.server.kieKeyEnd)}` : ""}. Stored encrypted.</small></div><button class="btn" id="changeKieKey">Change key</button></div>
    </section>
    <section class="panel">
      <div class="panel-head"><div><h3>Exchange rates</h3><p>Turns rupee payments into dollars on Money &amp; profit. Changing them recalculates every payment.</p></div></div>
      <div class="form-grid">
        <div class="form-row"><label for="fxInr">1 USD = how many INR</label><input class="field" id="fxInr" type="number" min="0.01" step="any" value="${fx.INR}"></div>
        <div class="form-row"><label for="fxLkr">1 USD = how many LKR</label><input class="field" id="fxLkr" type="number" min="0.01" step="any" value="${fx.LKR}"></div>
      </div>
      <div class="order-actions"><button class="btn" id="saveFx">Save rates</button></div>
    </section>`;
}

export { renderSettings };
