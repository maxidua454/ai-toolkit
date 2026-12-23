// Home page: fills every section from what the owner wrote in admin → Home page,
// then adds the motion (scroll reveals, live demo, counters, parallax, spotlight).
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

  // Main buttons: the owner's link (WhatsApp, email…) or the sign-in page
  const link = H.ctaLink || "/app", external = /^(https?:|mailto:|tel:)/i.test(link) && !link.startsWith(location.origin);
  const target = external ? ' target="_blank" rel="noopener"' : "";
  $$("[data-cta]").forEach((a) => { a.href = link; if (external) { a.target = "_blank"; a.rel = "noopener"; } a.textContent = H.ctaPrimary || "Start creating"; });
  $$(".brand-name").forEach((b) => { b.textContent = site.name; });

  // ── hero
  put("#hBadge", H.badge); put("#hTitle", H.title); put("#hTitleColor", H.titleColor); put("#hSubtitle", H.subtitle);
  put("#hSecondary", H.ctaSecondary);
  $("#hStats").innerHTML = (H.stats || []).filter(has).map((s) => `<div class="stat"><b data-count="${esc(s.value)}">${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join("");
  if (site.notice) { $("#announce").textContent = site.notice; $("#announce").hidden = false; }

  // ── prompt marquee (the showcase captions, or a few starters)
  const ideas = (H.showcase || []).map((s) => s.caption).filter(Boolean);
  const chips = (ideas.length ? ideas : ["Drone shot over a misty lake", "Neon street in the rain", "Perfume bottle on black marble"])
    .map((t) => `<span class="chip"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/></svg>${esc(t)}</span>`).join("");
  $("#marquee").innerHTML = chips + chips;

  // ── showcase: .mp4/.webm/.mov links play as silent loops, other links are pictures, empty = animated placeholder
  put("#sTitle", H.showcaseTitle); put("#sText", H.showcaseText);
  const isVideo = (u) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u);
  const media = (u) => !u ? `<div class="ph"></div>` : isVideo(u) ? `<video src="${esc(u)}" muted loop playsinline preload="metadata"></video><span class="play" aria-hidden="true"><svg viewBox="0 0 24 24" width="12" height="12"><path d="M6 4v16l14-8z" fill="#fff"/></svg></span>` : `<img src="${esc(u)}" alt="" loading="lazy">`;
  const shots = (H.showcase || []).filter(has);
  $("#sGrid").innerHTML = shots.map((s, i) => `<figure class="tile reveal glow" style="--d:${(i % 3) * 0.08}s">${media(s.url)}${s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : ""}</figure>`).join("");
  $("#showcase").hidden = !shots.length;

  // ── how it works
  put("#stTitle", H.stepsTitle);
  const steps = (H.steps || []).filter(has);
  $("#stGrid").insertAdjacentHTML("beforeend", steps.map((s, i) => `<div class="step reveal" style="--d:${i * 0.12}s"><span class="step-n">${i + 1}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join(""));
  $("#stGrid").style.setProperty("--n", steps.length);
  $("#how").hidden = !steps.length;

  // ── features (bento: the first card is wide)
  const ICONS = [
    '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    '<rect x="2" y="6" width="13" height="12" rx="2"/><rect x="17" y="4" width="5" height="16" rx="1.5"/>',
    '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 9.5c0-1 1.3-2 3-2s3 .8 3 2-1.3 1.8-3 2.2-3 1-3 2.3 1.3 2 3 2 3-1 3-2"/>',
    '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  ];
  put("#fTitle", H.featuresTitle);
  const feats = (H.features || []).filter(has);
  $("#fGrid").innerHTML = feats.map((f, i) => `<article class="card reveal glow" style="--d:${(i % 3) * 0.07}s"><span class="icon"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[i % ICONS.length]}</svg></span><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></article>`).join("");
  $("#fGrid").classList.toggle("bento6", feats.length === 6);
  $("#features").hidden = !feats.length;

  // ── pricing: every pack shows how many videos of the chosen length its credits make
  put("#pTitle", H.pricingTitle); put("#pText", H.pricingText); put("#pNote", H.pricingNote);
  const plans = (H.plans || []).filter(has);
  const rate = num(H.videoRate), vname = H.videoName || "";
  const LENGTHS = [10, 15, 30];
  let len = 10;
  const count = (p, s) => (rate > 0 ? Math.floor(num(p.credits) / (rate * s)) : 0);
  const perVideo = (p, s) => { const c = count(p, s), price = num(p.price); return c && price ? `$${(price / c).toFixed(2)} per video` : ""; };
  const showCounts = !!(vname && rate > 0);
  $("#lenBox").hidden = !showCounts || !plans.length;
  $("#lenLabel").textContent = `${vname} video length`;
  $("#lenSeg").insertAdjacentHTML("beforeend", LENGTHS.map((s) => `<button type="button" role="radio" data-len="${s}" aria-checked="${s === len}">${s} sec</button>`).join(""));
  $("#pGrid").innerHTML = plans.map((p, i) => `<article class="plan reveal glow ${p.badge ? "hot" : ""}" style="--d:${(i % 4) * 0.07}s" data-i="${i}">
      ${p.badge ? `<span class="tag">${esc(p.badge)}</span>` : ""}
      <h3>${esc(p.name)}</h3>
      <div class="price">${esc(p.price)}</div>
      <div class="credits"><b>${fmt(num(p.credits))}</b> credits</div>
      ${showCounts ? `<div class="videos"><div class="vid-n"><b class="roll" data-n="${count(p, len)}">${fmt(count(p, len))}</b><span>videos</span></div>
        <div class="vid-sub"><span class="vlen">${len}-second</span> ${esc(vname)} videos</div>
        <div class="vid-alt">${LENGTHS.map((s) => `<span data-alt="${s}">${fmt(count(p, s))} × ${s}s</span>`).join("")}</div>
        <div class="vid-each">${perVideo(p, len)}</div></div>` : ""}
      <p>${esc(p.note)}</p>
      <a class="btn ${p.badge ? "primary" : "ghost"}" href="${esc(link)}"${target}>${esc(H.ctaPrimary || "Start creating")}</a></article>`).join("");
  $("#pricing").hidden = !plans.length;
  if (!plans.length) $("#hSecondary").hidden = true;

  // the sliding pill behind the chosen length, and the numbers rolling to their new value
  const pill = $("#segPill");
  const movePill = () => { const b = $(`#lenSeg [data-len="${len}"]`); if (b) { pill.style.width = b.offsetWidth + "px"; pill.style.transform = `translateX(${b.offsetLeft}px)`; } };
  const roll = (el, to) => {
    const from = Number(el.dataset.n) || 0; el.dataset.n = to;
    if (calm || from === to) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 650;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const setLen = (s) => {
    len = s;
    $$("#lenSeg [data-len]").forEach((b) => b.setAttribute("aria-checked", String(Number(b.dataset.len) === s)));
    movePill();
    $$("#pGrid .plan").forEach((el) => {
      const p = plans[el.dataset.i];
      const n = el.querySelector(".roll"); if (!n) return;
      roll(n, count(p, s));
      el.querySelector(".vlen").textContent = `${s}-second`;
      el.querySelector(".vid-each").textContent = perVideo(p, s);
      el.querySelectorAll("[data-alt]").forEach((x) => x.classList.toggle("on", Number(x.dataset.alt) === s));
    });
  };
  $("#lenSeg").addEventListener("click", (e) => { const b = e.target.closest("[data-len]"); if (b) setLen(Number(b.dataset.len)); });
  $("#lenSeg").addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const i = LENGTHS.indexOf(len) + (e.key === "ArrowRight" ? 1 : -1), s = LENGTHS[(i + LENGTHS.length) % LENGTHS.length];
    setLen(s); $(`#lenSeg [data-len="${s}"]`).focus(); e.preventDefault();
  });
  addEventListener("resize", movePill);
  if (showCounts) { setLen(len); document.fonts?.ready.then(movePill); }

  // ── faq (one open at a time, smooth height)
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
    return c.href ? `<a class="card reveal glow contact-card" style="--d:${i * 0.08}s" href="${esc(c.href)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="card reveal glow contact-card" style="--d:${i * 0.08}s">${inner}</div>`;
  }).join("");
  $("#contact").hidden = !H.contactTitle && !H.contactText;

  // ── bottom
  put("#cTitle", H.ctaTitle); put("#cText", H.ctaText);
  $("#footText").textContent = H.footer || `© ${new Date().getFullYear()} ${site.name}. All rights reserved.`;

  // ═════════ motion ═════════
  const nav = $("#nav"), bar = $("#progress");
  const orbs = $$(".orb"), lineEl = $("#stLine"), stepsBox = $("#stGrid");
  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      nav.classList.toggle("scrolled", y > 10);
      bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      if (!calm) orbs.forEach((o) => { o.style.setProperty("--py", `${y * Number(o.dataset.depth) * 0.35}px`); });
      // the line between the steps fills as you scroll past them
      if (lineEl) { const r = stepsBox.getBoundingClientRect(), k = Math.min(1, Math.max(0, (innerHeight * 0.8 - r.top) / (r.height + innerHeight * 0.3))); lineEl.style.transform = `scaleX(${k})`; lineEl.parentElement.style.setProperty("--k", k); }
    });
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // phone menu
  const menuBtn = $("#menuBtn"), links = $("#navLinks");
  const closeMenu = () => { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); };
  menuBtn.addEventListener("click", () => { const open = !nav.classList.contains("open"); nav.classList.toggle("open", open); menuBtn.setAttribute("aria-expanded", String(open)); });
  links.addEventListener("click", (e) => { if (e.target.closest("a")) closeMenu(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

  // count-up for the numbers in the hero ("30s" → 0…30 + "s")
  const countUp = (el) => {
    const m = /^(\D*)(\d[\d,]*)(.*)$/.exec(el.dataset.count || ""); if (!m || calm) return;
    const to = Number(m[2].replace(/,/g, "")), t0 = performance.now(), dur = 1400;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4); el.textContent = m[1] + fmt(to * e) + m[3]; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in"); io.unobserve(e.target);
      if (e.target.id === "hStats" || e.target.classList.contains("stats")) e.target.querySelectorAll("[data-count]").forEach(countUp);
    }), { threshold: 0.12, rootMargin: "0px 0px -40px" });
    $$(".reveal").forEach((el) => io.observe(el));
    const vo = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }), { threshold: 0.3 });
    $$(".tile video").forEach((v) => vo.observe(v));
  } else $$(".reveal").forEach((el) => el.classList.add("in"));

  // cursor spotlight on cards, page glow following the mouse, gentle tilt on the demo, magnetic buttons
  if (fine && !calm) {
    const spot = $("#spot");
    addEventListener("pointermove", (e) => {
      spot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      const g = e.target.closest?.(".glow");
      if (g) { const r = g.getBoundingClientRect(); g.style.setProperty("--mx", `${e.clientX - r.left}px`); g.style.setProperty("--my", `${e.clientY - r.top}px`); }
    }, { passive: true });
    const tilt = $(".tilt"), demo = $("#demo");
    demo.addEventListener("pointermove", (e) => { const r = demo.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; tilt.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`; });
    demo.addEventListener("pointerleave", () => { tilt.style.transform = ""; });
    $$(".magnetic").forEach((b) => {
      b.addEventListener("pointermove", (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.25}px)`; });
      b.addEventListener("pointerleave", () => { b.style.transform = ""; });
    });
  }

  // ── the hero demo: type a prompt → render with a progress ring → play → next prompt
  const PROMPTS = ideas.length ? ideas : ["Golden hour drone shot over a misty mountain lake"];
  const tEl = $("#demoText"), stEl = $("#demoState"), pctEl = $("#demoPct"), render = $("#demoRender"), demoBox = $("#demo");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let k = 0;
  async function demoLoop() {
    if (calm) { tEl.textContent = PROMPTS[0]; stEl.textContent = "Ready"; demoBox.classList.add("done"); return; }
    for (;;) {
      const p = PROMPTS[k++ % PROMPTS.length];
      demoBox.classList.remove("done", "rendering"); demoBox.dataset.scene = k % 3;
      stEl.textContent = "Writing prompt…"; tEl.textContent = "";
      for (let i = 1; i <= p.length; i++) { tEl.textContent = p.slice(0, i); await wait(28 + Math.random() * 40); }
      await wait(500);
      demoBox.classList.add("rendering"); stEl.textContent = "Generating…";
      for (let n = 0; n <= 100; n += 2) { pctEl.textContent = n + "%"; render.style.setProperty("--p", n); await wait(34); }
      demoBox.classList.remove("rendering"); demoBox.classList.add("done"); stEl.textContent = "Ready · 10s video";
      await wait(3600);
    }
  }
  demoLoop();
})();
