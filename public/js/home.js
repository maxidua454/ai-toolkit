// Home page: fills every section from what the owner wrote in admin → Home page,
// It never names the models or says how many there are (owner's rule).
(() => {
  const { site, home: H } = window.HOME_START;
  document.documentElement.classList.add("js");

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const put = (sel, text) => { const el = $(sel); if (!el) return; el.textContent = text || ""; el.hidden = !text; };
  const has = (o) => Object.values(o || {}).some(Boolean);

  // Main buttons: the owner's link (WhatsApp, email…) or the sign-in page
  const link = H.ctaLink || "/app", external = /^(https?:|mailto:|tel:)/i.test(link) && !link.startsWith(location.origin);
  document.querySelectorAll("[data-cta]").forEach((a) => { a.href = link; if (external) { a.target = "_blank"; a.rel = "noopener"; } a.textContent = H.ctaPrimary || "Start creating"; });

  // hero
  put("#hBadge", H.badge); put("#hTitle", H.title); put("#hTitleColor", H.titleColor); put("#hSubtitle", H.subtitle);
  put("#hSecondary", H.ctaSecondary);
  $("#hStats").innerHTML = (H.stats || []).filter(has).map((s) => `<div class="stat"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join("");
  if (site.notice) { $("#announce").textContent = site.notice; $("#announce").hidden = false; }

  // showcase: .mp4/.webm/.mov links play as silent loops, other links are pictures, empty = coloured placeholder
  put("#sTitle", H.showcaseTitle); put("#sText", H.showcaseText);
  const isVideo = (u) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u);
  const media = (u) => !u ? `<div class="ph"></div>` : isVideo(u) ? `<video src="${esc(u)}" muted loop playsinline preload="metadata"></video><span class="play" aria-hidden="true"><svg viewBox="0 0 24 24" width="12" height="12"><path d="M6 4v16l14-8z" fill="#fff"/></svg></span>` : `<img src="${esc(u)}" alt="${esc("")}" loading="lazy">`;
  const shots = (H.showcase || []).filter(has);
  $("#sGrid").innerHTML = shots.map((s, i) => `<figure class="tile reveal" style="--d:${(i % 3) * 0.08}s">${media(s.url)}${s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : ""}</figure>`).join("");
  $("#showcase").hidden = !shots.length;

  // how it works
  put("#stTitle", H.stepsTitle);
  const steps = (H.steps || []).filter(has);
  $("#stGrid").innerHTML = steps.map((s, i) => `<div class="step reveal" style="--d:${i * 0.08}s"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join("");
  $("#how").hidden = !steps.length;

  // features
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
  $("#fGrid").innerHTML = feats.map((f, i) => `<article class="card reveal" style="--d:${(i % 3) * 0.07}s"><span class="icon"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[i % ICONS.length]}</svg></span><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></article>`).join("");
  $("#features").hidden = !feats.length;

  // pricing
  put("#pTitle", H.pricingTitle); put("#pText", H.pricingText); put("#pNote", H.pricingNote);
  const plans = (H.plans || []).filter(has);
  $("#pGrid").innerHTML = plans.map((p, i) => `<article class="plan reveal ${p.badge ? "hot" : ""}" style="--d:${i * 0.08}s">${p.badge ? `<span class="tag">${esc(p.badge)}</span>` : ""}
    <h3>${esc(p.name)}</h3><div class="price">${esc(p.price)}</div><div class="credits">${esc(p.credits)}</div><p>${esc(p.note)}</p>
    <a class="btn ${p.badge ? "primary" : "ghost"}" href="${esc(link)}"${external ? ' target="_blank" rel="noopener"' : ""}>${esc(H.ctaPrimary || "Start creating")}</a></article>`).join("");
  $("#pricing").hidden = !plans.length;
  if (!plans.length) $("#hSecondary").hidden = true;

  // faq
  put("#qTitle", H.faqTitle);
  const faq = (H.faq || []).filter((x) => x.q);
  $("#qList").innerHTML = faq.map((f, i) => `<details class="reveal" style="--d:${i * 0.05}s"${i === 0 ? " open" : ""}><summary>${esc(f.q)}</summary><div class="ans">${esc(f.a)}</div></details>`).join("");
  $("#faq").hidden = !faq.length;

  // bottom
  put("#cTitle", H.ctaTitle); put("#cText", H.ctaText);
  $("#footText").textContent = H.footer || `© ${new Date().getFullYear()} ${site.name}`;
  const c = site.contact || "";
  $("#footContact").innerHTML = !c ? "" : /^https?:\/\//i.test(c) ? `<a href="${esc(c)}" target="_blank" rel="noopener">Contact us</a>` : /@/.test(c) ? `<a href="mailto:${esc(c)}">${esc(c)}</a>` : esc(c);

  // smooth extras: top bar turns solid when scrolling, sections fade in, sample videos play only when visible
  const nav = $("#nav"), onScroll = () => nav.classList.toggle("scrolled", scrollY > 10);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: "0px 0px -40px" });
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
    const vo = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }), { threshold: 0.3 });
    document.querySelectorAll(".tile video").forEach((v) => vo.observe(v));
  } else document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
})();
