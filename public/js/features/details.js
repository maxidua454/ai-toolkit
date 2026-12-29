// The window with one video's or image's details.
import { $, esc, now, isActive, fmtDateTime, fmtDur, fmtElapsed, fmtN, modelOf, noun, Noun, toast, qualityOf } from "../core/format.js";
import { state, els } from "../core/state.js";
import { stageText, progressOf, ICON, cardKey, isExpired, keepText, doAction, visibleVideos, toolModel, toolCredits } from "./gallery.js";
import { closePops } from "./options.js";

// ═════════ Detail modal ═════════
let modalId = null;
function openModal(id) {
  const v = state.videos.find((x) => x.id === id); if (!v) return;
  modalId = id;
  els.modal.hidden = false;
  document.body.style.overflow = "hidden";
  renderModal(v);
}
function closeModal() {
  if (!modalId) return;
  modalId = null;
  els.modal.hidden = true;
  document.body.style.overflow = "";
  const media = $("#modalMedia");
  media.innerHTML = "";
  media.dataset.key = ""; media.dataset.id = ""; // so reopening rebuilds the player/progress
}
els.modal.addEventListener("click", (e) => {
  if (e.target.closest("[data-close]")) return closeModal();
  const btn = e.target.closest("[data-act]"), act = btn?.dataset.act;
  const v = state.videos.find((x) => x.id === modalId);
  if (act === "upscale" && v) { const row = $("#upscaleRow"); if (row) row.hidden = !row.hidden; return; }
  if (act && v) doAction(act, v, btn);
  if (e.target.closest("[data-copy]")) {
    navigator.clipboard?.writeText(e.target.closest("[data-copy]").dataset.copy).then(() => toast("Copied"));
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeModal(); closePops(); }
  // ← → move between results (not while typing, and not on the video, where they seek)
  if (modalId && (e.key === "ArrowLeft" || e.key === "ArrowRight") && !e.target.closest?.("input, textarea, select, video, audio")) { e.preventDefault(); step(e.key === "ArrowLeft" ? -1 : 1); }
});

// ═════════ Next / previous result (in the order the gallery shows them) ═════════
function neighbours() {
  const list = visibleVideos(), i = list.findIndex((x) => x.id === modalId);
  return { list, i, prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
}
function step(dir) {
  const n = neighbours(), to = dir < 0 ? n.prev : n.next;
  if (!to) return;
  const media = $("#modalMedia"); media.innerHTML = ""; media.dataset.key = ""; media.dataset.id = ""; // stop the old video
  modalId = to.id; renderModal(to);
}
function navHTML() {
  return `<button class="modal-nav prev" data-nav="-1" aria-label="Previous"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m15 18-6-6 6-6"/></svg></button>
    <button class="modal-nav next" data-nav="1" aria-label="Next"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m9 18 6-6-6-6"/></svg></button>
    <span class="modal-count" data-count></span>`;
}
function syncNav() {
  const media = $("#modalMedia"); if (!media.querySelector(".modal-nav")) media.insertAdjacentHTML("beforeend", navHTML());
  const n = neighbours();
  media.querySelector(".prev").hidden = !n.prev; media.querySelector(".next").hidden = !n.next;
  media.querySelector("[data-count]").textContent = n.list.length > 1 && n.i >= 0 ? `${n.i + 1} / ${n.list.length}` : "";
}
$("#modalMedia").addEventListener("click", (e) => { const b = e.target.closest("[data-nav]"); if (b) { e.stopPropagation(); step(Number(b.dataset.nav)); } });
// phones: swipe left / right on the picture or video (not on the video's control bar at the bottom)
let touch = null;
$("#modalMedia").addEventListener("touchstart", (e) => {
  const t = e.touches[0], box = e.currentTarget.getBoundingClientRect();
  touch = e.touches.length === 1 && t.clientY < box.bottom - 56 ? { x: t.clientX, y: t.clientY, at: Date.now() } : null;
}, { passive: true });
$("#modalMedia").addEventListener("touchend", (e) => {
  if (!touch) return;
  const t = e.changedTouches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - touch.at < 800) step(dx > 0 ? -1 : 1);
  touch = null;
}, { passive: true });

function renderModal(v, liveOnly = false) {
  const media = $("#modalMedia");
  const key = cardKey(v);
  if (media.dataset.key !== key || media.dataset.id !== v.id) {
    media.dataset.key = key; media.dataset.id = v.id;
    if (isActive(v)) media.innerHTML = `<div class="gen"><div class="gen-pct" data-pct></div><div class="gen-bar"><span data-bar></span></div><div class="gen-stage" data-stage></div><div class="gen-time" data-elapsed></div></div>`;
    else if (v.status === "failed") media.innerHTML = `<div class="fail"><span class="fail-icon">${ICON.alert}</span><b>This ${noun(v)} couldn't be made</b><span>${esc(v.error || "Please try again.")}</span></div>`;
    else if (isExpired(v)) media.innerHTML = `<div class="expired"><b>This ${noun(v)} has expired</b><span>${Noun(v)}s stay available for ${keepText()} after they're ready.</span></div>`;
    else if (v.videoUrl && noun(v) === "image") media.innerHTML = `<img src="${esc(v.videoUrl)}" alt="">`;
    else if (v.videoUrl && noun(v) === "audio") media.innerHTML = `<div class="audio-big"><span class="audio-art">${ICON.audio.replace('width="11" height="11"', 'width="56" height="56"')}</span><audio src="${esc(v.videoUrl)}" controls autoplay></audio></div>`;
    else if (v.videoUrl) media.innerHTML = `<video src="${esc(v.videoUrl)}" controls autoplay playsinline></video>`;
    else media.innerHTML = "";
  }
  syncNav();
  if (isActive(v)) {
    const pct = progressOf(v);
    const set = (sel, fn) => { const el = $(sel, media); if (el) fn(el); };
    set("[data-pct]", (el) => (el.textContent = pct + "%"));
    set("[data-bar]", (el) => (el.style.width = pct + "%"));
    set("[data-stage]", (el) => (el.textContent = stageText(v)));
    set("[data-elapsed]", (el) => (el.textContent = fmtElapsed(now() - v.timestamps.requestedAt)));
  }

  const statusClass = isActive(v) ? "s-active" : `s-${v.status}`;
  const statusText = isActive(v) ? stageText(v) : v.status === "completed" ? "Ready" : "Failed";
  $("#modalStatus").innerHTML = `<span class="status-pill ${statusClass}"><i></i>${esc(statusText)}</span><span>${esc(fmtDateTime(v.timestamps.requestedAt))}</span>`;
  $("#modalTimeline").innerHTML = timelineHTML(v);
  $("#modalFacts").innerHTML = factsHTML(v);
  if (liveOnly) return;

  $("#modalPrompt").innerHTML = esc(v.prompt).replace(/@(Image|Video|Audio)\d+/g, (m) => `<span class="m">${m}</span>`);
  const tags = [
    ...(noun(v) === "audio" ? [] : [v.ratio === "auto" ? "Auto ratio" : v.ratio]),
    ...(noun(v) === "video" ? [v.duration > 0 ? `${v.duration}s requested` : "Auto length"] : []),
    `${modelOf(v).name} · ${qualityOf(v)}`,
  ];
  if (v.previousVideoId) tags.push("Continuation");
  $("#modalTags").innerHTML = tags.map((t) => `<span class="chip">${esc(t)}</span>`).join("");
  const previews = v.refPreviews || [];
  $("#modalRefs").innerHTML = previews.map((r) => `<div class="mref" title="${esc(r.name)}">${r.kind === "image" ? `<img src="${esc(r.url)}" alt="">` : r.kind === "video" ? `<video src="${esc(r.url)}" muted preload="metadata"></video>` : ICON.audio.replace('width="11" height="11"', 'width="18" height="18"')}<span>@${esc(r.label)}</span></div>`).join("");

  const done = v.status === "completed" && !isExpired(v);
  $("#modalActions").innerHTML = done
    ? `<button class="btn primary" data-act="download">${ICON.download}Download ${{ image: "image", audio: "audio" }[noun(v)] || "MP4"}</button>
       ${noun(v) === "video" ? `<button class="btn" data-act="download-mov" title="The same video as a QuickTime .mov file">${ICON.download}MOV</button>` : ""}
       ${modelOf(v).canContinue ? `<button class="btn" data-act="continue">${ICON.cont}Continue</button>` : ""}
       <button class="btn full" data-act="reuse">${ICON.reuse}Reuse prompt & settings</button>`
    : v.status === "failed"
    ? `<button class="btn primary full" data-act="reuse">${ICON.reuse}Try again with this prompt</button>`
    : `<button class="btn full" data-act="reuse">${ICON.reuse}Reuse prompt & settings</button>`;
  if (done && noun(v) === "image") $("#modalActions").insertAdjacentHTML("beforeend", imageTools());
  if (!isActive(v)) $("#modalActions").insertAdjacentHTML("beforeend", `<button class="btn danger full" data-act="delete" data-label="Delete">${ICON.trash}<span>Delete</span></button>`);
  // the other files of this result (image layers), each one downloadable
  const layers = done && v.moreUrls?.length ? [v.videoUrl, ...v.moreUrls] : [];
  $("#modalLayers").hidden = !layers.length;
  $("#modalLayers").innerHTML = layers.length ? `<div class="section-label">Layers <span>${layers.length} files · tap one to download</span></div>
    <div class="layer-list">${layers.map((u, i) => `<button type="button" class="layer" data-act="download-part" data-part="${i}" title="Download layer ${i + 1}"><img src="${esc(u)}" alt="" loading="lazy"><span>${i === 0 ? "Background" : "Layer " + (i + 1)}</span></button>`).join("")}</div>` : "";
}

// Edit this image, Upscale (2K / 4K / 8K) and Layers: each says what it costs before you press it
function imageTools() {
  const tm = toolModel(), cr = (t, q) => { const c = toolCredits(t, q); return c == null ? "" : ` · ${c} credit${c === 1 ? "" : "s"}`; };
  return `<button class="btn" data-act="edit-image" title="Use this image as a reference and change it">${ICON.edit}Edit this image</button>`
    + (tm ? `<button class="btn" data-act="upscale" title="Make it bigger without redrawing it">${ICON.upscale}Upscale</button>
      <div class="tool-row full" id="upscaleRow" hidden>${["2K", "4K", "8K"].map((q) => `<button class="btn" data-act="upscale-go" data-q="${q}">${q}${cr("upscale", q)}</button>`).join("")}<small>8K needs a big image (2K or more). Same picture, more pixels.</small></div>
      <button class="btn full" data-act="layers" title="Background and see-through layers, as PNG files">${ICON.layers}Split into layers${cr("layers")}</button>` : "");
}

function timelineHTML(v) {
  const t = v.timestamps;
  const failed = v.status === "failed";
  const steps = [
    { name: "Requested", at: t.requestedAt },
    { name: "Accepted by the studio", at: t.submittedAt },
    { name: "Generating", at: t.startedAt },
    failed ? { name: "Failed", at: t.failedAt, fail: true } : { name: "Ready", at: t.completedAt },
  ];
  let prevAt = null;
  const items = steps.map((s, i) => {
    let cls = "tl-wait";
    if (s.at) cls = s.fail ? "tl-fail" : "tl-done";
    else if (!failed && isActive(v) && (i === 0 || steps[i - 1].at)) cls = "tl-now";
    if (failed && !s.at && !s.fail) cls = "tl-wait";
    const delta = s.at && prevAt ? `+${fmtDur(s.at - prevAt)}` : "";
    if (s.at) prevAt = s.at;
    return `<li class="${cls}"><span class="tl-dot"></span>
      <span><span class="tl-name">${esc(s.name)}</span><span class="tl-time">${s.at ? esc(fmtDateTime(s.at)) : cls === "tl-now" ? "in progress…" : "—"}</span></span>
      <span class="tl-delta">${delta}</span></li>`;
  }).join("");
  return `<div class="section-label">Timeline</div><ol>${items}</ol>`;
}
function factsHTML(v) {
  const t = v.timestamps;
  const end = t.completedAt || t.failedAt;
  const rows = [
    ["Total time", end ? fmtDur(end - t.requestedAt) : isActive(v) ? fmtDur(now() - t.requestedAt) + "…" : "—"],
    ["Render time", t.startedAt && end ? fmtDur(end - t.startedAt) : "—"],
    noun(v) === "video" && ["Length", v.actualDuration ? `${v.actualDuration}s` : v.duration > 0 ? `${v.duration}s (requested)` : "Auto"],
    noun(v) !== "audio" && ["Size", v.width && v.height ? `${v.width}×${v.height}` : "—"],
    v.credits && ["Credits", v.status === "completed" ? fmtN(v.credits) : v.status === "failed" ? `0 (${fmtN(v.credits)} returned)` : `${fmtN(v.credits)} reserved`],
    ["ID", `<span data-copy="${esc(v.id)}" title="Copy" style="cursor:copy">${esc(v.id)}</span>`],
  ];
  return `<div class="section-label" style="grid-column:1/-1;margin:0">Details</div>` +
    rows.filter(Boolean).map(([k, val]) => `<dt>${esc(k)}</dt><dd>${val.startsWith("<span") ? val : esc(val)}</dd>`).join("");
}

export { modalId, openModal, closeModal, renderModal };
