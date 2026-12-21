// ─────────────────────────────────────────────────────────────
//  The home page: every text, sample and price card on it, with the starting texts.
//  Shared by the server (which saves and checks), the home page (which shows it)
//  and the admin panel (which builds its form from SECTIONS), so all three agree.
//  Everything here is free text the owner can change in admin → Home page.
// ─────────────────────────────────────────────────────────────
(function (root, make) { if (typeof module === "object") module.exports = make(); else root.StudioHome = make(); })(this, () => {
  const DEFAULT_HOME = {
    badge: "New · Faster, sharper videos",
    title: "Create stunning AI videos",
    titleColor: "and images in seconds",
    subtitle: "Describe a scene, add your own images, video or audio, and get a finished video with sound. Pay only for what you make. Failed generations are always free.",
    ctaPrimary: "Start creating",
    ctaSecondary: "See pricing",
    ctaLink: "",
    stats: [
      { value: "1080p", label: "Up to full HD" },
      { value: "Sound", label: "Included in videos" },
      { value: "Free", label: "If a generation fails" },
    ],
    showcaseTitle: "Made with our studio",
    showcaseText: "A few things you can make. Every one started as a sentence.",
    showcase: [
      { url: "", caption: "Golden hour drone shot over a misty mountain lake" },
      { url: "", caption: "A street chef flips noodles in a busy night market" },
      { url: "", caption: "Product shot: a perfume bottle on black marble" },
      { url: "", caption: "A woman in a red dress walks through a rainy neon street" },
      { url: "", caption: "Portrait photo with soft studio light" },
      { url: "", caption: "A paper boat floats down a stream in a sunny park" },
    ],
    stepsTitle: "How it works",
    steps: [
      { title: "Describe it", text: "Write what you want to see. Add images, video or audio as references if you like." },
      { title: "Choose quality", text: "Pick quality and length. You see the exact price before you start." },
      { title: "Download", text: "Your video or image is ready in minutes. Download it and use it anywhere." },
    ],
    featuresTitle: "Everything you need",
    features: [
      { title: "Sound included", text: "Videos come with matching sound, music and spoken dialogue." },
      { title: "Use your own references", text: "Bring images, clips or audio and mention them in your prompt." },
      { title: "Any shape", text: "Landscape for YouTube, portrait for Reels and TikTok, or square." },
      { title: "Failed ones are free", text: "If a generation fails, your credits come straight back." },
      { title: "Clear prices", text: "One credit balance for everything. The cost is shown before you click." },
      { title: "Fast results", text: "Most videos are ready in a few minutes; images in seconds." },
    ],
    pricingTitle: "Simple credit packs",
    pricingText: "Buy credits once and use them on videos and images.",
    plans: [
      { name: "Starter", price: "$10", credits: "400 credits", note: "Try it out", badge: "" },
      { name: "Creator", price: "$28", credits: "1,200 credits", note: "For regular creators", badge: "Most popular" },
      { name: "Pro", price: "$60", credits: "2,800 credits", note: "Best price per credit", badge: "" },
    ],
    pricingNote: "Credits are used per second of video or per image. Failed generations cost nothing.",
    faqTitle: "Questions",
    faq: [
      { q: "What are credits?", a: "Credits are what you spend to make videos and images. The price in credits is shown before you generate." },
      { q: "What if a generation fails?", a: "You get every credit back automatically. You only pay for results." },
      { q: "Can I use the videos commercially?", a: "Yes, what you make is yours to use in your projects, ads and social media." },
      { q: "How do I buy credits?", a: "Contact us and we will add credits to your account right away." },
      { q: "Do videos have sound?", a: "Yes, videos are generated with matching sound. Dialogue written in your prompt is spoken." },
    ],
    ctaTitle: "Ready to create?",
    ctaText: "Turn your next idea into a video in minutes.",
    footer: "",
  };

  // What admin → Home page shows, section by section. [key, label, options]
  // list = repeated cards; count = how many boxes the form offers (empty ones are hidden on the page).
  const SECTIONS = [
    { title: "Top of the page", text: "The first thing visitors see", fields: [
      ["badge", "Small badge above the title", { help: "Empty = hidden" }], ["title", "Title"], ["titleColor", "Title, coloured part"],
      ["subtitle", "Text under the title", { long: true }], ["ctaPrimary", "Main button"], ["ctaSecondary", "Second button", { help: "Scrolls to the prices. Empty = hidden" }],
      ["ctaLink", "Where the main button goes", { help: "Empty = the sign-in page. Or a WhatsApp / https:// / mailto: link", wide: true }],
    ], list: { key: "stats", count: 3, label: "Number", fields: [["value", "Big text"], ["label", "Small text"]] } },
    { title: "Showcase", text: "Sample videos and images. Paste an https:// link to an .mp4 video or an image; empty = a coloured placeholder", fields: [["showcaseTitle", "Title"], ["showcaseText", "Text", { long: true }]],
      list: { key: "showcase", count: 9, label: "Sample", fields: [["url", "Video or image link"], ["caption", "Caption"]] } },
    { title: "How it works", text: "", fields: [["stepsTitle", "Title"]], list: { key: "steps", count: 4, label: "Step", fields: [["title", "Title"], ["text", "Text", { long: true }]] } },
    { title: "Features", text: "", fields: [["featuresTitle", "Title"]], list: { key: "features", count: 9, label: "Feature", fields: [["title", "Title"], ["text", "Text", { long: true }]] } },
    { title: "Pricing", text: "Your credit packs", fields: [["pricingTitle", "Title"], ["pricingText", "Text", { long: true }], ["pricingNote", "Small print under the packs", { long: true, wide: true }]],
      list: { key: "plans", count: 4, label: "Pack", fields: [["name", "Name"], ["price", "Price"], ["credits", "Credits"], ["note", "Short note"], ["badge", "Badge", { help: "e.g. Most popular. Empty = none" }]] } },
    { title: "Questions (FAQ)", text: "", fields: [["faqTitle", "Title"]], list: { key: "faq", count: 8, label: "Question", fields: [["q", "Question"], ["a", "Answer", { long: true }]] } },
    { title: "Bottom of the page", text: "", fields: [["ctaTitle", "Title"], ["ctaText", "Text", { long: true }], ["footer", "Footer text", { help: "Empty = © year and your site name" }]] },
  ];

  const MAX = 2000;
  const text = (x) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, MAX);
  // Links on the page must be real web links, never "javascript:" (that would let a pasted link run code).
  const safeUrl = (x) => { const u = text(x); return /^(https?:\/\/|mailto:|tel:|\/)/i.test(u) || u === "" ? u : "https://" + u.replace(/^[a-z]+:/i, ""); };
  const LINKS = new Set(["ctaLink", "url"]);
  const clean1 = (k, v) => (LINKS.has(k) ? safeUrl(v) : text(v));

  // Saved values on top of the starting texts, so a new box always has something in it.
  function fullHome(saved) {
    const h = { ...structuredClone(DEFAULT_HOME), ...(saved || {}) };
    for (const s of SECTIONS) if (s.list && !Array.isArray(h[s.list.key])) h[s.list.key] = structuredClone(DEFAULT_HOME[s.list.key]);
    return h;
  }
  // What the admin sent → what is saved: known boxes only, trimmed, links made safe.
  function cleanHome(b, cur) {
    const next = fullHome(cur);
    if (!b || typeof b !== "object") return next;
    for (const s of SECTIONS) {
      for (const [k] of s.fields) if (b[k] != null) next[k] = clean1(k, b[k]);
      if (s.list && Array.isArray(b[s.list.key])) {
        next[s.list.key] = b[s.list.key].slice(0, s.list.count)
          .map((it) => Object.fromEntries(s.list.fields.map(([k]) => [k, clean1(k, it?.[k])])))
          .filter((it) => Object.values(it).some(Boolean));
      }
    }
    return next;
  }
  return { DEFAULT_HOME, SECTIONS, fullHome, cleanHome, safeUrl };
});
