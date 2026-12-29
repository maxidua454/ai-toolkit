// The gallery: cards, progress, filters and what each card can do.
import { KINDS, MODELS, quote, $, $$, esc, now, isActive, fmtElapsed, fmtCredits, modelOf, noun, Noun, toast, ratioCss, qualityOf } from "../core/format.js";
import { M, state, subs, els } from "../core/state.js";
import { syncPrompt } from "./prompt.js";
import { setModel, setRatio, setDuration, setContinue } from "./options.js";
import { modalId, openModal, closeModal, renderModal } from "./details.js";
import { refreshMe } from "./account.js";
import { loadRefs, addSavedImage } from "./references.js";
import { setOptions } from "./songopts.js";

// ═════════ Gallery ═════════
function counts() {
  const c = { all: state.videos.length, video: 0, image: 0, audio: 0, active: 0, completed: 0, failed: 0 };
  for (const v of state.videos) {
    if (v.kind === "image") c.image++; else if (v.kind === "audio") c.audio++; else c.video++;
    if (isActive(v)) c.active++; else if (v.status === "completed") c.completed++; else if (v.status === "failed") c.failed++;
  }
  return c;
}
function visibleVideos() {
  const q = state.search.trim().toLowerCase();
  return state.videos.filter((v) => {
    if (["video", "image", "audio"].includes(state.filter) && (v.kind || "video") !== state.filter) return false;
    if (state.filter === "active" && !isActive(v)) return false;
    if (state.filter === "completed" && v.status !== "completed") return false;
    if (state.filter === "failed" && v.status !== "failed") return false;
    return !q || v.prompt.toLowerCase().includes(q);
  });
}
function stageText(v) {
  if (v.attempt > 1 && v.status !== "generating") return `Trying again (${v.attempt} of ${v.maxAttempts})`;
  return { queued: "Sending…", waiting: "Waiting in line", queuing: "Starting soon", generating: "Generating" }[v.status] || "";
}
function progressOf(v) {
  if (v.status === "completed") return 100;
  if (v.status === "queued") return 1;
  if (v.status === "waiting") return 3;
  if (v.status === "queuing") return 6;
  if (v.status === "generating") {
    const start = v.timestamps.startedAt || v.timestamps.submittedAt || v.timestamps.requestedAt;
    const typical = (v.typicalSeconds || 120) ;
    return Math.min(95, Math.round(8 + ((now() - start) / 1000 / typical) * 87));
  }
  return 0;
}

const ICON = {
  trash: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>`,
  download: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 4v11m0 0-4-4m4 4 4-4"/><path d="M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/></svg>`,
  cont: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h12m0 0-5-5m5 5-5 5"/><path d="M20 5v14"/></svg>`,
  reuse: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4v6h6"/><path d="M20 20v-6h-6"/><path d="M5.5 15a7 7 0 0 0 12.4 2M18.5 9A7 7 0 0 0 6.1 7"/></svg>`,
  image: `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>`,
  video: `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-3v10l-6-3"/></svg>`,
  audio: `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>`,
  upscale: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>`,
  layers: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>`,
};

function refChips(v) {
  const r = v.references || {};
  return KINDS.map((k) => {
    const n = (r[k + "s"] || []).length;
    return n ? `<span class="chip">${ICON[k]}${n}</span>` : "";
  }).join("");
}
function durText(v) {
  if (v.actualDuration) return `${v.actualDuration}s`;
  return v.duration > 0 ? `${v.duration}s` : "Auto";
}

function cardInner(v) {
  let media;
  if (isActive(v)) {
    const pct = progressOf(v);
    media = `<div class="gen">
      <div class="gen-pct" data-pct>${pct}%</div>
      <div class="gen-bar"><span data-bar style="width:${pct}%"></span></div>
      <div class="gen-stage" data-stage>${esc(stageText(v))}</div>
      <div class="gen-time" data-elapsed>${fmtElapsed(now() - v.timestamps.requestedAt)}</div></div>`;
  } else if (v.status === "failed") {
    media = `<div class="fail"><span class="fail-icon">${ICON.alert}</span><b>This ${noun(v)} couldn't be made</b>
      <span>${v.credits ? "Your credits were returned." : "You weren't charged."}</span></div>`;
  } else if (isExpired(v)) {
    media = `<div class="expired"><b>Expired</b><span>${Noun(v)}s stay available for ${keepText()} after they're ready. Download them right away next time.</span></div>`;
  } else if (v.videoUrl && noun(v) === "image") {
    media = `<img src="${esc(v.videoUrl)}" alt="" loading="lazy" data-result>`;
  } else if (v.videoUrl && noun(v) === "audio") {
    media = `<div class="audio-card"><span class="audio-art">${ICON.audio.replace('width="11" height="11"', 'width="34" height="34"')}</span><audio src="${esc(v.videoUrl)}" controls preload="none"></audio></div>`;
  } else if (v.videoUrl) {
    media = `<video src="${esc(v.videoUrl)}" muted loop playsinline preload="metadata"></video>`;
  } else media = "";
  const statusClass = isActive(v) ? "s-active" : `s-${v.status}`;
  const statusText = isActive(v) ? stageText(v) : v.status === "completed" ? (isExpired(v) ? "Expired" : "Ready") : "Failed";
  const expChip = v.status === "completed" && !isExpired(v) && v.expiresAt ? `<span class="chip expiring" data-expires="${v.expiresAt}">${esc(expiresText(v))}</span>` : "";
  const actions = v.status === "completed" && !isExpired(v) ? `
    <div class="card-actions">
      <button class="card-action" data-act="download" title="Download">${ICON.download}</button>
      ${modelOf(v).canContinue ? `<button class="card-action" data-act="continue" title="Continue this video">${ICON.cont}</button>` : ""}
      <button class="card-action del" data-act="delete" title="Delete">${ICON.trash}</button>
    </div>` : v.status === "failed" ? `
    <div class="card-actions"><button class="card-action" data-act="reuse" title="Try again with this prompt">${ICON.reuse}</button><button class="card-action del" data-act="delete" title="Delete">${ICON.trash}</button></div>` : "";
  return `
    <div class="card-media" style="aspect-ratio:${noun(v) === "audio" ? "4 / 3" : ratioCss(v)}">${media}</div>
    <div class="card-overlay">
      <div class="card-top">
        <span class="status-pill ${statusClass}"><i></i>${esc(statusText)}</span>
        <span class="card-meta">${expChip}${v.moreUrls?.length ? `<span class="chip">${ICON.layers}${v.moreUrls.length + 1}</span>` : ""}<span class="chip">${esc(noun(v) === "video" ? durText(v) : qualityOf(v))}</span></span>
      </div>
      <div class="card-bottom">
        <div class="card-prompt">${esc(v.prompt)}</div>
        <div class="card-meta" style="justify-content:space-between">
          <span class="card-meta">${noun(v) === "audio" ? `<span class="chip">${esc(modelOf(v).name)}</span>` : `<span class="chip">${esc(v.ratio === "auto" ? "Auto" : v.ratio)}</span>`}${refChips(v)}</span>
          ${actions}
        </div>
      </div>
    </div>`;
}

const cardKey = (v) => `${v.status}|${v.attempt || 1}|${v.videoUrl || ""}|${v.width || ""}|${isExpired(v) ? "x" : ""}`;

// Finished videos stay available for a set time (admin setting), then expire.
const isExpired = (v) => v.status === "completed" && (v.expired || (v.expiresAt && now() > v.expiresAt));
const keepText = () => { const m = state.me?.keepMinutes || 60; return m % 60 ? `${m} minutes` : m === 60 ? "1 hour" : m % 1440 === 0 ? (m === 1440 ? "1 day" : `${m / 1440} days`) : `${m / 60} hours`; };
function expiresText(v) {
  const ms = v.expiresAt - now();
  if (ms <= 0) return "Expired";
  const m = Math.ceil(ms / 60000);
  if (m >= 2880) return `Expires in ${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`;
  return m >= 60 ? `Expires in ${Math.floor(m / 60)}h ${m % 60}m` : `Expires in ${m}m`;
}
function renderGallery() {
  const c = counts();
  for (const k of Object.keys(c)) { const el = $(`[data-count="${k}"]`); if (el) el.textContent = c[k]; }
  // the Audio tab only when there is music or voice to show, or a model that makes it
  const audioTab = $('[data-filter="audio"]');
  if (audioTab) audioTab.hidden = !c.audio && !(state.me?.models || []).some((id) => MODELS[id]?.kind === "audio");

  const list = visibleVideos();
  els.empty.hidden = state.videos.length > 0;
  $("#viewBar").hidden = state.videos.length === 0;
  els.noResults.hidden = !(state.videos.length > 0 && list.length === 0);

  const existing = new Map($$(".card", els.gallery).map((el) => [el.dataset.id, el]));
  let prev = null;
  for (const v of list) {
    let el = existing.get(v.id);
    if (!el) {
      el = document.createElement("article");
      el.className = "card";
      el.dataset.id = v.id;
      el.tabIndex = 0;
      el.setAttribute("aria-label", v.prompt.slice(0, 80));
    }
    existing.delete(v.id);
    const key = cardKey(v);
    if (el.dataset.key !== key) {
      el.dataset.key = key;
      el.innerHTML = cardInner(v);
      el.classList.toggle("is-active", isActive(v));
      el.classList.toggle("is-failed", v.status === "failed");
      // Landscape videos take two columns so they aren't tiny next to portrait ones.
      const landscape = v.width && v.height ? v.width / v.height > 1.2 : ["16:9", "21:9", "4:3", "3:2"].includes(v.ratio) || (v.ratio === "auto" && noun(v) === "video");
      el.classList.toggle("wide", landscape);
    }
    const want = prev ? prev.nextSibling : els.gallery.firstChild;
    if (el !== want) els.gallery.insertBefore(el, want);
    prev = el;
  }
  existing.forEach((el) => el.remove());
}

// live counters without re-rendering videos
setInterval(() => {
  for (const v of state.videos) {
    if (!isActive(v)) continue;
    const el = els.gallery.querySelector(`.card[data-id="${CSS.escape(v.id)}"]`);
    if (el) {
      const pct = progressOf(v);
      const p = el.querySelector("[data-pct]"), b = el.querySelector("[data-bar]"), t = el.querySelector("[data-elapsed]");
      if (p) p.textContent = pct + "%";
      if (b) b.style.width = pct + "%";
      if (t) t.textContent = fmtElapsed(now() - v.timestamps.requestedAt);
    }
  }
  if (modalId) { const v = state.videos.find((x) => x.id === modalId); if (v && isActive(v)) renderModal(v, true); }
}, 1000);

// Images don't report their size: take it from the picture itself, so it isn't cropped.
els.gallery.addEventListener("load", (e) => {
  if (!e.target.matches?.("img[data-result]")) return;
  const v = state.videos.find((x) => x.id === e.target.closest(".card").dataset.id);
  if (!v || v.width) return;
  v.width = e.target.naturalWidth; v.height = e.target.naturalHeight;
  e.target.closest(".card-media").style.aspectRatio = ratioCss(v);
}, true);

// hover-to-play
els.gallery.addEventListener("mouseover", (e) => {
  const vid = e.target.closest(".card")?.querySelector("video");
  if (vid && vid.paused) vid.play().catch(() => {});
});
els.gallery.addEventListener("mouseout", (e) => {
  const card = e.target.closest(".card");
  if (card && !card.contains(e.relatedTarget)) { const vid = card.querySelector("video"); if (vid) { vid.pause(); } }
});
els.gallery.addEventListener("click", (e) => {
  const card = e.target.closest(".card"); if (!card || e.target.closest("audio")) return; // the audio player works on its own
  const v = state.videos.find((x) => x.id === card.dataset.id); if (!v) return;
  const btn = e.target.closest("[data-act]"), act = btn?.dataset.act;
  if (act) { e.stopPropagation(); return doAction(act, v, btn); }
  openModal(v.id);
});
els.gallery.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.classList.contains("card")) openModal(e.target.dataset.id);
});

function upsertVideo(v) {
  const i = state.videos.findIndex((x) => x.id === v.id);
  const before = i >= 0 ? state.videos[i] : null;
  if (i >= 0) state.videos[i] = { ...before, ...v, width: v.width || before.width, height: v.height || before.height }; else state.videos.unshift(v);
  const cur = state.videos.find((x) => x.id === v.id);
  if (before && isActive(before) && !isActive(cur)) {
    if (cur.status === "completed") toast(`Your ${noun(cur)} is ready`, "ok");
    else toast(cur.credits ? `${Noun(cur)} couldn't be made. ${fmtCredits(cur.credits)} returned` : "A video couldn't be made. You weren't charged", "err");
    refreshMe();
    if (subs.has(cur.id)) { subs.get(cur.id)(); subs.delete(cur.id); }
  }
  renderGallery();
  if (modalId === cur.id) renderModal(cur);
}
function track(v) {
  if (!isActive(v) || subs.has(v.id)) return;
  subs.set(v.id, state.api.subscribe(v.id, (u) => upsertVideo({ ...u, id: v.id })));
}

// Delete asks twice (the button turns red first), so one stray click never removes anything.
function removeVideo(v, btn) {
  if (btn && !btn.classList.contains("is-armed")) {
    btn.classList.add("is-armed");
    if (btn.dataset.label) btn.querySelector("span").textContent = "Click again to delete";
    else toast("Click delete again to remove it", "warn");
    setTimeout(() => { btn.classList.remove("is-armed"); if (btn.dataset.label) btn.querySelector("span").textContent = btn.dataset.label; }, 3500);
    return;
  }
  state.api.remove(v.id).then(() => {
    state.videos = state.videos.filter((x) => x.id !== v.id);
    if (modalId === v.id) closeModal();
    renderGallery();
    toast(`${Noun(v)} deleted`, "ok");
  }).catch((e) => toast(e.message || "Couldn't delete it", "err"));
}
function doAction(act, v, btn) {
  if (act === "delete") return removeVideo(v, btn);
  if ((act === "download" || act === "download-mov" || act === "continue") && isExpired(v)) return toast(`This ${noun(v)} has expired`, "warn");
  if (act === "download" || act === "download-mov") {
    const href = state.api.downloadHref(v) + (act === "download-mov" ? "?format=mov" : "");
    const a = document.createElement("a"); a.href = href; a.download = ""; document.body.appendChild(a); a.click(); a.remove();
  } else if (act === "continue") {
    setContinue(v); closeModal(); els.prompt.focus();
  } else if (act === "reuse") {
    reuse(v); closeModal();
  } else if (act === "download-part") {
    const n = Number(btn.dataset.part);
    const a = document.createElement("a"); a.href = state.api.downloadHref(v) + (n ? `?part=${n}` : ""); a.download = ""; document.body.appendChild(a); a.click(); a.remove();
  } else if (act === "edit-image") {
    editImage(v, btn);
  } else if (act === "upscale-go" || act === "layers") {
    runTool(v, act === "layers" ? "layers" : "upscale", btn.dataset.q || "2K", btn);
  }
}
// The model that does Upscale and Layers (null when neither Nano Banana 3 is on)
const toolModel = () => ["x19", "x18"].find((id) => state.me?.models?.includes(id) && MODELS[id]) || null;
function toolCredits(tool, q) {
  const id = toolModel(); if (!id) return null;
  try { return quote({ model: id, quality: tool === "layers" ? "2K" : q, images: 1 }).credits; } catch { return null; }
}
// "Edit this image": the image goes back in as a reference, with a model that takes reference images
async function editImage(v, btn) {
  if (btn) btn.disabled = true;
  try {
    const ref = await state.api.asReference(v.id);
    const takes = (id) => state.me?.models?.includes(id) && MODELS[id]?.kind === "image" && MODELS[id].limits.images > 0;
    // keep the model picked now if it can use it; otherwise the image's own model, then Nano Banana 3
    const pick = [M.id, modelOf(v).id, toolModel(), ...(state.me?.models || [])].find((id) => id && takes(id));
    if (!pick) throw new Error("No image model that takes references is available right now");
    if (pick !== M.id) setModel(pick);
    const n = addSavedImage(ref);
    closeModal(); els.prompt.focus();
    toast(`Image added as @Image${n}. Describe what to change, then Generate`, "ok");
  } catch (e) { toast(e.data?.error || e.message || "Couldn't use this image", "err"); }
  finally { if (btn) btn.disabled = false; }
}
async function runTool(v, tool, q, btn) {
  const credits = toolCredits(tool, q);
  if (credits == null) return toast("This isn't available right now", "warn");
  if (btn) btn.disabled = true;
  try {
    const made = await state.api.tool(v.id, { tool, quality: tool === "layers" ? "2K" : q, credits });
    upsertVideo(made); track(made); refreshMe(); closeModal();
    toast(tool === "layers" ? `Splitting into layers (${credits} credits)` : `Upscaling to ${q} (${credits} credits)`, "ok");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (e) { toast(e.data?.error || "Couldn't start it. Please try again", "err"); refreshMe(); }
  finally { if (btn) btn.disabled = false; }
}
function reuse(v) {
  els.prompt.value = v.prompt;
  if (modelOf(v).options) setOptions(modelOf(v).id, v.options); // music: the same "More options"
  if (state.me?.models?.includes(modelOf(v).id)) setModel(modelOf(v).id, v.quality);
  setRatio(v.ratio);
  setDuration(v.duration > 0 ? v.duration : state.duration);
  syncPrompt(); els.prompt.focus();
  const r = v.references || {}, had = ["images", "videos", "audios"].reduce((n, k) => n + (r[k]?.length || 0), 0);
  if (!had) { loadRefs({}); return toast("Prompt and settings loaded"); }
  toast("Loading your references…");
  state.api.references(v.id).then((d) => {
    if (d.expired) { loadRefs({}); return toast(`Prompt and settings loaded. The reference files expired (they're kept for 24 hours), so please add them again`, "warn"); }
    loadRefs(d);
    toast(`Prompt, settings and ${had} reference${had > 1 ? "s" : ""} loaded`, "ok");
  }).catch(() => { loadRefs({}); toast("Prompt and settings loaded, but we couldn't load the references. Please add them again", "warn"); });
}


// ═════════ Layout: squares, full shape or list, and how big (remembered on this device) ═════════
const view = { mode: "full", zoom: 2 };
try { Object.assign(view, JSON.parse(localStorage.getItem("studio-view") || "{}")); } catch {}
const ZOOM = { grid: [150, 190, 240, 320, 440], list: [96, 128, 160, 220, 300] };
function applyView() {
  if (!["squares", "full", "list"].includes(view.mode)) view.mode = "full";
  view.zoom = Math.max(0, Math.min(4, Number(view.zoom) || 0));
  els.gallery.dataset.view = view.mode; els.gallery.dataset.zoom = view.zoom;
  els.gallery.style.setProperty("--card-min", ZOOM.grid[view.zoom] + "px");
  els.gallery.style.setProperty("--thumb", ZOOM.list[view.zoom] + "px");
  $$("#viewBar [data-view]").forEach((b) => { b.classList.toggle("is-on", b.dataset.view === view.mode); b.setAttribute("aria-pressed", String(b.dataset.view === view.mode)); });
  $('#viewBar [data-zoom="-1"]').disabled = view.zoom === 0; $('#viewBar [data-zoom="1"]').disabled = view.zoom === 4;
  try { localStorage.setItem("studio-view", JSON.stringify(view)); } catch {}
}
$("#viewBar").addEventListener("click", (e) => {
  const m = e.target.closest("[data-view]"), z = e.target.closest("[data-zoom]");
  if (m) view.mode = m.dataset.view; else if (z) view.zoom += Number(z.dataset.zoom); else return;
  applyView();
});
applyView();

// ═════════ Filters & search ═════════
function setFilter(f) {
  state.filter = f;
  $$("#filterTabs .tab").forEach((b) => b.classList.toggle("is-active", b.dataset.filter === f));
  renderGallery();
}
$("#filterTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-filter]"); if (b) setFilter(b.dataset.filter); });
els.search.addEventListener("input", () => { state.search = els.search.value; renderGallery(); });

export { toolModel, toolCredits, visibleVideos, stageText, progressOf, ICON, cardKey, isExpired, keepText, expiresText, renderGallery, upsertVideo, track, doAction, setFilter };
