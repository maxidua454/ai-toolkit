// Home page: fills every section from what the owner wrote in admin → Home page,
// then adds the motion (reveals, tilting preview, word-by-word sentence, live demo).
// The only model it names is the one the owner picked for the video counts on the packs.
(() => {
  const { site, home: H } = window.HOME_START;
  const { num } = window.StudioHome;
  document.documentElement.classList.add("js");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const put = (sel, text) => { const el = $(sel); if (!el) return; el.textContent = text || ""; el.hidden = !text; };
  const has = (o) => Object.values(o || {}).some(Boolean);
  const fmt = (n) => Math.floor(n).toLocaleString("en-US");
  const CHECK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  // Main buttons: the owner's link (WhatsApp, email…) or the sign-in page
  // no owner link: the main buttons open "create account", each pack button also remembers its pack
  const link = H.ctaLink || "/app?signup=1", external = /^(https?:|mailto:|tel:)/i.test(link) && !link.startsWith(location.origin);
  const target = external ? ' target="_blank" rel="noopener"' : "";
  $$("[data-cta]").forEach((a) => { a.href = link; if (external) { a.target = "_blank"; a.rel = "noopener"; } a.textContent = H.ctaPrimary || "Start creating"; });
  $$("[data-cta-plain]").forEach((a) => { a.href = link; });
  $$(".brand-name").forEach((b) => { b.textContent = site.name; });

  // ── hero
  put("#hBadge", H.badge); $("#hBadgeBox").hidden = !H.badge;
  put("#hTitle", H.title); put("#hTitleColor", H.titleColor); put("#hSubtitle", H.subtitle);
  put("#hSecondary", H.ctaSecondary); $("#hSecondary").parentElement.hidden = !H.ctaSecondary;
  $("#hStats").innerHTML = (H.stats || []).filter(has).map((s) => `<div class="stat">${CHECK}<b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join("");
  if (site.notice) { $("#announce").textContent = site.notice; $("#announce").hidden = false; }

  // ── the big sentence: one span per word, lit up as you scroll past
  const words = String(H.statement || "").split(/\s+/).filter(Boolean);
  $("#statement").innerHTML = words.map((w) => `<span>${esc(w)} </span>`).join("");
  $(".statement-sec").hidden = !words.length;
  const wordEls = $$("#statement span");

  // ── showcase: two rows that drift in opposite directions (copies are only for the loop)
  put("#sTitle", H.showcaseTitle); put("#sText", H.showcaseText);
  const isVideo = (u) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u);
  const media = (s) => !s.url ? `<div class="ph"></div>` : isVideo(s.url) ? `<video src="${esc(s.url)}"${s.poster ? ` poster="${esc(s.poster)}"` : ""} muted loop playsinline preload="none"></video>` : `<img src="${esc(s.url)}" alt="${esc(s.caption || "")}" loading="lazy">`;
  const shots = (H.showcase || []).filter(has);
  const tile = (s, i, clone) => `<figure class="tile${clone ? " clone" : ""}" style="--h:${((i * 37) % 80) - 40}deg"${clone ? ' aria-hidden="true"' : ""}>${media(s)}${s.madeWith ? `<span class="made"><i aria-hidden="true"></i>${esc(s.madeWith)}</span>` : ""}${s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : ""}</figure>`;
  // videos slide in the first row, pictures in the second (one row if there is only one kind)
  const vids = shots.filter((s) => !s.url || isVideo(s.url)), pics = shots.filter((s) => s.url && !isVideo(s.url));
  const [rowA, rowB] = vids.length && pics.length ? [vids, pics] : [shots, []], half = rowA.length;
  const row = (list, off, dir) => !list.length ? "" : `<div class="row ${dir}"><div class="row-track">${list.map((s, i) => tile(s, i + off)).join("")}${[1, 2].map(() => list.map((s, i) => tile(s, i + off, true)).join("")).join("")}</div></div>`;
  $("#sGrid").innerHTML = row(rowA, 0, "left") + row(rowB, half, "right");
  $("#showcase").hidden = !shots.length;

  // ── how it works
  put("#stTitle", H.stepsTitle);
  const steps = (H.steps || []).filter(has);
  $("#stGrid").innerHTML = steps.map((s, i) => `<div class="step reveal" style="--d:${i * 0.1}s"><span class="step-n">0${i + 1}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join("");
  $("#how").hidden = !steps.length;

  // ── features (bento)
  const ICONS = [
    '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    '<rect x="2" y="6" width="13" height="12" rx="2"/><rect x="17" y="4" width="5" height="16" rx="1.5"/>',
    '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 9.5c0-1 1.3-2 3-2s3 .8 3 2-1.3 1.8-3 2.2-3 1-3 2.3 1.3 2 3 2 3-1 3-2"/>',
    '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  ];
  // A small live picture inside each feature card (by position; the texts stay the owner's)
  const SHOT = "https://media.graphicoailabs.com/showcase/";
  const bars = Array.from({ length: 34 }, (_, i) => `<i style="--i:${i};--h:${(30 + ((i * 37) % 70))}%"></i>`).join("");
  const FX = [
    `<div class="fx fx-sound"><div class="fx-thumb"><img src="${SHOT}01-fur-jacket.jpg" alt="" loading="lazy"><span class="fx-badge"><svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M11 5 6 9H2v6h4l5 4V5z"/></svg>Sound on</span></div><div class="fx-wave">${bars}</div><div class="fx-tags"><span>Music</span><span>Voice</span><span>Effects</span></div></div>`,
    `<div class="fx fx-refs"><figure style="--r:-12deg;--x:-58px"><img src="${SHOT}img-01.jpg" alt="" loading="lazy"><b>@Image1</b></figure><figure style="--r:0deg;--x:0px"><img src="${SHOT}05-green-dress.jpg" alt="" loading="lazy"><b>@Image2</b></figure><figure style="--r:12deg;--x:58px"><img src="${SHOT}img-06.jpg" alt="" loading="lazy"><b>@Image3</b></figure></div>`,
    `<div class="fx fx-shape"><div class="fx-frame"><span class="l1">16:9</span><span class="l2">9:16</span><span class="l3">1:1</span></div></div>`,
    `<div class="fx fx-refund"><div class="fx-receipt"><div class="r1"><span class="dot bad">✕</span>Generation failed<em>−30</em></div><div class="r2"><span class="dot ok">✓</span>Credits returned<em>+30</em></div><div class="r3">Balance <b><span class="b1">1,170</span><span class="b2">1,200</span></b> credits</div></div></div>`,
    `<div class="fx fx-price"><div class="fx-bar"><span class="pill">16:9</span><span class="pill">720p</span><span class="pill fx-len"><span class="s1">10s</span><span class="s2">20s</span><span class="s3">30s</span></span><span class="fx-cost">Costs <b><span class="s1">10</span><span class="s2">20</span><span class="s3">30</span></b> credits</span><span class="fx-go">Generate</span></div></div>`,
    `<div class="fx fx-fast"><div class="fx-ring"><span><b class="t1">Generating</b><b class="t2">Ready ✓</b></span></div></div>`,
  ];
  put("#fTitle", H.featuresTitle);
  const feats = (H.features || []).filter(has);
  $("#fGrid").innerHTML = feats.map((f, i) => `<article class="card reveal${FX[i] ? " has-fx" : ""}" style="--d:${(i % 3) * 0.07}s">${FX[i] || ""}<span class="icon"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[i % ICONS.length]}</svg></span><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></article>`).join("");
  $("#fGrid").classList.toggle("six", feats.length === 6);
  $("#features").hidden = !feats.length;

  // ── the models on offer (names only): a button on every pack opens the full list
  const MODELS = window.HOME_START.models || [];
  const KINDS = [["video", "Video"], ["image", "Image"], ["audio", "Music & voice"]];
  const KICON = {
    video: '<path d="M7 5v14l11-7z" fill="currentColor"/>',
    image: '<rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9.5" cy="9.5" r="1.8" fill="currentColor"/><path d="m20 15-4.5-4.5L6 20" fill="none" stroke="currentColor" stroke-width="2"/>',
    audio: '<path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7" cy="18" r="2.5" fill="currentColor"/><circle cx="17" cy="16" r="2.5" fill="currentColor"/>',
  };
  const icon = (k, s = 12) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}">${KICON[k] || KICON.video}</svg>`;
  const chip = (m) => `<li class="mchip mk-${esc(m.kind)}"><span class="mi" aria-hidden="true">${icon(m.kind)}</span>${esc(m.name)}</li>`;
  const kindsHere = KINDS.filter(([k]) => MODELS.some((m) => m.kind === k));
  const modelsBtn = MODELS.length ? `<button class="plan-models" type="button" data-models aria-haspopup="dialog">
      <span class="pm-icons" aria-hidden="true">${kindsHere.map(([k]) => `<i class="mk-${k}">${icon(k, 11)}</i>`).join("")}</span>
      <span class="pm-text"><b>${MODELS.length} AI models</b> included</span>
      <span class="pm-see">See all<svg viewBox="0 0 24 24" width="12" height="12"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>` : "";

  // ── pricing: every pack lists how many videos of 10, 20 and 30 seconds its credits make
  put("#pTitle", H.pricingTitle); put("#pText", H.pricingText); put("#pNote", H.pricingNote);
  const plans = (H.plans || []).filter(has);
  const rate = num(H.videoRate), vname = H.videoName || "";
  // the lengths counted on each pack, the lines under them and the button text all come from admin → Home page
  const LENGTHS = String(H.videoLengths || "10, 20, 30").split(/[^\d]+/).map(Number).filter((n) => n > 0).slice(0, 5);
  const count = (p, s) => (rate > 0 ? Math.floor(num(p.credits) / (rate * s)) : 0);
  const showCounts = !!(vname && rate > 0 && LENGTHS.length);
  const perks = (H.packPerks || []).filter((x) => x.text).map((x) => `<li>${CHECK}${esc(x.text)}</li>`).join("");
  const button = (p) => String(H.packButton || "Get {name}").replace(/\{name\}/g, p.name);
  const popular = plans.findIndex((p) => /popular/i.test(p.badge)), hot = popular >= 0 ? popular : plans.findIndex((p) => p.badge);
  $("#pGrid").innerHTML = plans.map((p, i) => `<article class="plan reveal${i === hot ? " hot" : ""}" style="--d:${(i % 4) * 0.07}s">
      <div class="plan-top"><h3>${esc(p.name)}</h3>${p.badge ? `<span class="tag">${esc(p.badge)}</span>` : ""}</div>
      ${p.note ? `<p class="plan-note">${esc(p.note)}</p>` : ""}
      <div class="price">${esc(p.price)}</div>
      <div class="credits">${fmt(num(p.credits))} credits</div>
      ${showCounts ? `<div class="vids">
        <div class="vids-head"><span class="vm"><svg viewBox="0 0 24 24" width="11" height="11"><path d="M7 5v14l11-7z" fill="currentColor"/></svg></span>${esc(vname)} videos</div>
        <ul>${LENGTHS.map((s) => `<li>${CHECK}<b>${fmt(count(p, s))}</b> videos of ${s} seconds</li>`).join("")}</ul>
      </div>` : ""}
      ${modelsBtn}
      ${perks ? `<ul class="perks">${perks}</ul>` : `<div class="perks"></div>`}
      <a class="btn ${i === hot ? "dark" : "light"}" href="${esc(H.ctaLink ? link : `/app?signup=1&pack=${encodeURIComponent(p.name)}`)}"${target}>${esc(button(p))}</a></article>`).join("");
  $("#pricing").hidden = !plans.length;

  // the popup with every model, grouped by type (Esc, the ✕ or a click outside closes it)
  if (MODELS.length) {
    $("#mAll").innerHTML = kindsHere.map(([k, label]) => { const list = MODELS.filter((m) => m.kind === k); return `<div class="mgroup"><h4><span class="mi mk-${k}">${icon(k)}</span>${label} <small>${list.length}</small></h4><ul>${list.map(chip).join("")}</ul></div>`; }).join("");
    $("#mTitle").textContent = `All ${MODELS.length} models`;
    const modal = $("#mModal"); let opener = null;
    const close = () => { if (modal.hidden) return; modal.classList.remove("open"); document.documentElement.classList.remove("no-scroll"); setTimeout(() => { modal.hidden = true; }, calm ? 0 : 200); opener?.focus(); };
    $("#pGrid").addEventListener("click", (e) => {
      const b = e.target.closest("[data-models]"); if (!b) return;
      opener = b; modal.hidden = false; document.documentElement.classList.add("no-scroll");
      requestAnimationFrame(() => modal.classList.add("open")); $("#mClose").focus();
    });
    $("#mClose").addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
    addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }

  // ── faq (one open at a time)
  put("#qTitle", H.faqTitle);
  const faq = (H.faq || []).filter((x) => x.q);
  $("#qList").innerHTML = faq.map((f, i) => `<details class="reveal" style="--d:${i * 0.05}s"${i === 0 ? " open" : ""}><summary>${esc(f.q)}</summary><div class="ans"><div>${esc(f.a)}</div></div></details>`).join("");
  $("#faq").hidden = !faq.length;
  $$("#qList details").forEach((d) => d.addEventListener("toggle", () => { if (d.open) $$("#qList details").forEach((o) => { if (o !== d) o.open = false; }); }));

  // ── contact (empty = coming soon)
  put("#ctTitle", H.contactTitle); put("#ctText", H.contactText);
  const wa = String(H.contactWhatsapp || ""), waLink = /^https?:\/\//i.test(wa) ? wa : wa.replace(/\D/g, "") ? `https://wa.me/${wa.replace(/\D/g, "")}` : "";
  const mail = String(H.contactEmail || ""), siteC = String(site.contact || "");
  const CONTACT = [
    { icon: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 6.5 8.5 6 8.5-6"/>', title: "Email", value: mail, href: mail ? `mailto:${mail}` : "" },
    { icon: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c.3 2 2.5 4.2 4.5 4.5l1.3-1.2 1.9.9c-.2 1.3-1.2 2-2.5 1.9C11 15.3 8.7 13 8.4 9.8 8.3 8.5 9 7.5 10.3 7.3l.9 1.9z"/>', title: "WhatsApp", value: wa, href: waLink },
    { icon: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>', title: "Support", value: siteC, href: /^https?:\/\//i.test(siteC) ? siteC : /@/.test(siteC) ? `mailto:${siteC}` : "" },
  ];
  $("#ctGrid").innerHTML = CONTACT.map((c, i) => {
    const inner = `<span class="icon"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${c.icon}</svg></span><h3>${c.title}</h3><p>${c.value ? esc(c.value) : '<span class="soon">Coming soon</span>'}</p>`;
    return c.href ? `<a class="card reveal contact-card" style="--d:${i * 0.08}s" href="${esc(c.href)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="card reveal contact-card" style="--d:${i * 0.08}s">${inner}</div>`;
  }).join("");
  $("#contact").hidden = !H.contactTitle && !H.contactText;

  // ── floating WhatsApp button (only when a WhatsApp number is set in admin → Home page → Contact)
  if (waLink) {
    const fab = document.createElement("a");
    fab.className = "wa-fab"; fab.target = "_blank"; fab.rel = "noopener"; fab.setAttribute("aria-label", "Chat with us on WhatsApp");
    fab.href = /^https?:\/\//i.test(wa) ? waLink : waLink + "?text=" + encodeURIComponent("Hi, I have a question about " + (site.name || "your website"));
    fab.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" fill="#fff" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.41"/></svg><span>Chat with us</span>';
    document.body.appendChild(fab);
  }

  // ── bottom
  put("#cTitle", H.ctaTitle); put("#cText", H.ctaText);
  put("#footTag", H.footerTagline);
  $("#footText").textContent = H.footer || `© ${new Date().getFullYear()} ${site.name}`;

  // ═════════ motion ═════════
  const nav = $("#nav"), bar = $("#progress"), frame = $("#frame"), frameWrap = $("#frameWrap"), stmt = $("#statement");
  let ticking = false;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = scrollY, vh = innerHeight, max = document.documentElement.scrollHeight - vh;
      nav.classList.toggle("scrolled", y > 10);
      bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      if (!calm) {
        // the preview lies tilted back and stands up flat as it comes into view
        const r = frameWrap.getBoundingClientRect(), k = clamp((vh - r.top) / (vh * 0.75));
        frame.style.transform = `perspective(1600px) rotateX(${(1 - k) * 22}deg) scale(${0.9 + k * 0.1}) translateY(${(1 - k) * 30}px)`;
      }
      // the sentence lights up word by word
      if (wordEls.length) {
        const r = stmt.getBoundingClientRect(), k = calm ? 1 : clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
        const lit = Math.round(k * wordEls.length);
        wordEls.forEach((w, i) => w.classList.toggle("lit", i < lit));
      }
    });
  };
  addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll); onScroll();

  // phone menu
  const menuBtn = $("#menuBtn"), links = $("#navLinks");
  const closeMenu = () => { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); };
  menuBtn.addEventListener("click", () => { const open = !nav.classList.contains("open"); nav.classList.toggle("open", open); menuBtn.setAttribute("aria-expanded", String(open)); });
  links.addEventListener("click", (e) => { if (e.target.closest("a")) closeMenu(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: "0px 0px -40px" });
    $$(".reveal").forEach((el) => io.observe(el));
    const vo = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }), { threshold: 0.2 });
    $$(".tile video").forEach((v) => vo.observe(v));
    // tells the owner's Analytics page that the prices were seen (once per page)
    const po = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { po.disconnect(); navigator.sendBeacon?.("/api/t?e=pricing"); } }, { threshold: 0.3 });
    if ($("#pricing") && !$("#pricing").hidden) po.observe($("#pricing"));
  } else $$(".reveal").forEach((el) => el.classList.add("in"));

  // a soft light that follows the mouse over cards and packs
  if (fine && !calm) addEventListener("pointermove", (e) => {
    const g = e.target.closest?.(".card, .plan"); if (!g) return;
    const r = g.getBoundingClientRect(); g.style.setProperty("--mx", `${e.clientX - r.left}px`); g.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true });

  // ── the preview demo: type a prompt → Generate → render → the video lands, credits go down
  const PROMPTS = (H.demoPrompts || []).map((x) => x.text).filter(Boolean);
  if (!PROMPTS.length) PROMPTS.push("Golden hour drone shot over a misty mountain lake");
  const tEl = $("#demoText"), stEl = $("#demoState"), pctEl = $("#demoPct"), demo = $("#demo"), go = $("#demoGo"), cr = $("#demoCredits"), meter = $("#demoMeter");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let k = 0, credits = 1200;
  async function demoLoop() {
    if (calm) { tEl.textContent = PROMPTS[0]; stEl.textContent = "Ready"; demo.classList.add("done"); return; }
    for (;;) {
      const p = PROMPTS[k++ % PROMPTS.length];
      demo.classList.remove("done", "rendering"); demo.dataset.scene = k % 3; go.classList.remove("press");
      stEl.textContent = "Waiting"; tEl.textContent = "";
      for (let i = 1; i <= p.length; i++) { tEl.textContent = p.slice(0, i); await wait(24 + Math.random() * 36); }
      await wait(450); go.classList.add("press"); await wait(250);
      credits = credits <= 300 ? 1200 : credits - 10; cr.textContent = fmt(credits); meter.style.transform = `scaleX(${credits / 1200})`;
      demo.classList.add("rendering"); stEl.textContent = "Generating";
      for (let n = 0; n <= 100; n += 2) { pctEl.textContent = n + "%"; demo.style.setProperty("--p", n); await wait(32); }
      demo.classList.remove("rendering"); demo.classList.add("done"); stEl.textContent = "Ready · 10s";
      await wait(3400);
    }
  }
  demoLoop();
})();
