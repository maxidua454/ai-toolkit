// ─────────────────────────────────────────────────────────────
//  The home page: every text, sample and price pack on it, with the starting texts.
//  Shared by the server (which saves and checks), the home page (which shows it)
//  and the admin panel (which builds its form from SECTIONS), so all three agree.
//  Everything here is free text the owner can change in admin → Home page.
// ─────────────────────────────────────────────────────────────
(function (root, make) { if (typeof module === "object") module.exports = make(); else root.StudioHome = make(); })(this, () => {
  // Bump when the starting texts change a lot: older saved pages then start from the new texts.
  const VERSION = 5;
  const DEFAULT_HOME = {
    v: VERSION,
    badge: "Seedance 2.5 is here: cinematic video with sound",
    title: "Create cinematic AI videos",
    titleColor: "from a single sentence",
    subtitle: "Describe a scene and get a finished video with sound, or a stunning image in seconds. One credit balance for everything. Failed generations are always refunded.",
    ctaPrimary: "Start creating",
    ctaSecondary: "See pricing",
    ctaLink: "",
    stats: [
      { value: "30s", label: "Videos up to 30 seconds" },
      { value: "Sound", label: "Included in videos" },
      { value: "100%", label: "Refund if a generation fails" },
    ],
    statement: "Cameras, crews, editing, music and voice-overs. One video used to need all of that. Now it needs one sentence.",
    showcaseTitle: "Made with Graphico AI Labs",
    showcaseText: "Made on Graphico AI Labs with Seedance 2.5, HappyWan, Seedream 5.5, GPT Image 2 and Nano Banana Pro. Every one started as a sentence.",
    showcase: [
      { url: "https://media.graphicoailabs.com/showcase/01-fur-jacket.mp4", poster: "https://media.graphicoailabs.com/showcase/01-fur-jacket.jpg", caption: "Faux fur jacket try-on", madeWith: "Seedance 2.5" },
      { url: "https://media.graphicoailabs.com/showcase/02-leopard-dress.mp4", poster: "https://media.graphicoailabs.com/showcase/02-leopard-dress.jpg", caption: "Leopard slip dress reveal", madeWith: "Seedance 2.5" },
      { url: "https://media.graphicoailabs.com/showcase/04-floral-dress.mp4?v=2", poster: "https://media.graphicoailabs.com/showcase/04-floral-dress.jpg", caption: "Floral mini dress lookbook", madeWith: "HappyWan" },
      { url: "https://media.graphicoailabs.com/showcase/05-green-dress.mp4", poster: "https://media.graphicoailabs.com/showcase/05-green-dress.jpg", caption: "Green floral dress, studio shoot", madeWith: "Seedance 2.5" },
      { url: "https://media.graphicoailabs.com/showcase/06-green-dress-spin.mp4", poster: "https://media.graphicoailabs.com/showcase/06-green-dress-spin.jpg", caption: "Green dress, playful spin", madeWith: "HappyWan" },
      { url: "https://media.graphicoailabs.com/showcase/07-claw-machine-ad.mp4?v=2", poster: "https://media.graphicoailabs.com/showcase/07-claw-machine-ad.jpg", caption: "Claw-machine fashion ad", madeWith: "Seedance 2.5" },
      { url: "https://media.graphicoailabs.com/showcase/08-carousel-ad.mp4", poster: "https://media.graphicoailabs.com/showcase/08-carousel-ad.jpg", caption: "Dreamy carousel dress ad", madeWith: "HappyWan" },
      { url: "https://media.graphicoailabs.com/showcase/09-garden-dress.mp4", poster: "https://media.graphicoailabs.com/showcase/09-garden-dress.jpg", caption: "Garden-to-closet dress ad", madeWith: "Seedance 2.5" },
      { url: "https://media.graphicoailabs.com/showcase/img-01.jpg", poster: "", caption: "Doll and mirror dress ad", madeWith: "Nano Banana Pro" },
      { url: "https://media.graphicoailabs.com/showcase/img-02.jpg", poster: "", caption: "Monsters applaud the dress", madeWith: "GPT Image 2" },
      { url: "https://media.graphicoailabs.com/showcase/img-03.jpg", poster: "", caption: "Mirror heart dress ad", madeWith: "Seedream 5.5" },
      { url: "https://media.graphicoailabs.com/showcase/img-04.jpg", poster: "", caption: "Doll in a red dress ad", madeWith: "Nano Banana Pro" },
      { url: "https://media.graphicoailabs.com/showcase/img-05.jpg", poster: "", caption: "Dinner party ad in Spanish", madeWith: "GPT Image 2" },
      { url: "https://media.graphicoailabs.com/showcase/img-06.jpg", poster: "", caption: "The dress that hugs you", madeWith: "Seedream 5.5" },
      { url: "https://media.graphicoailabs.com/showcase/img-07.jpg", poster: "", caption: "Puppet and dating app ad", madeWith: "GPT Image 2" },
    ],
    stepsTitle: "Idea to video. Three steps.",
    steps: [
      { title: "Describe it", text: "Write what you want to see. Add images, video or audio as references if you like." },
      { title: "Choose quality", text: "Pick quality and length. You see the exact price in credits before you start." },
      { title: "Download", text: "Your video or image is ready in minutes. Download it and use it anywhere." },
    ],
    featuresTitle: "One place for everything you make.",
    features: [
      { title: "Sound included", text: "Videos come with matching sound, music and spoken dialogue." },
      { title: "Use your own references", text: "Bring images, clips or audio and mention them in your prompt." },
      { title: "Any shape", text: "Landscape for YouTube, portrait for Reels and TikTok, or square." },
      { title: "Failed ones are free", text: "If a generation fails, your credits come straight back." },
      { title: "Clear prices", text: "One credit balance for videos and images. The cost is shown before you click." },
      { title: "Fast results", text: "Most videos are ready in a few minutes; images in seconds." },
    ],
    pricingTitle: "Simple packs. More videos.",
    pricingText: "Every pack shows exactly how many videos you can make. Credits work for all your videos and images.",
    videoName: "Seedance 2.5",
    videoRate: "1",
    plans: [
      { name: "Starter", price: "$4.99", credits: "270", note: "Try it out", badge: "" },
      { name: "Basic", price: "$9.99", credits: "600", note: "For your first projects", badge: "" },
      { name: "Creator", price: "$19.99", credits: "1200", note: "For regular creators", badge: "Most popular" },
      { name: "Plus", price: "$29.99", credits: "1800", note: "More room to experiment", badge: "" },
      { name: "Pro", price: "$49.99", credits: "3000", note: "For weekly content", badge: "" },
      { name: "Studio", price: "$99.99", credits: "6000", note: "For teams and agencies", badge: "Best value" },
      { name: "Agency", price: "$299.99", credits: "18000", note: "For high-volume production", badge: "" },
    ],
    pricingNote: "All packs are valid for 30 days. Credits work across everything you create. Failed generations are refunded automatically.",
    videoLengths: "10, 20, 30",
    packButton: "Get {name}",
    packPerks: [{ text: "Valid for 30 days" }, { text: "Videos and images" }, { text: "Failed ones refunded" }],
    demoPrompts: [
      { text: "Golden hour drone shot over a misty mountain lake" },
      { text: "A woman spins in a green floral dress, soft studio light" },
      { text: "Product shot: a perfume bottle on black marble, slow push in" },
    ],
    signSlides: [
      { word: "CREATE", title: "AI videos, images & ads", text: "Describe a scene and get a finished video with sound, or a stunning image in seconds." },
      { word: "ANIMATE", title: "Cinematic video with sound", text: "Camera moves, music and spoken lines, all from your prompt. Up to 30 seconds." },
      { word: "DESIGN", title: "Product shots & lookbooks", text: "Bring your own photos as references and turn them into ads that stop the scroll." },
      { word: "SAVE", title: "Pay only for results", text: "One credit balance for everything. If a generation fails, your credits come straight back." },
    ],
    faqTitle: "Questions, answered.",
    faq: [
      { q: "What are credits?", a: "Credits are what you spend to make videos and images. The price in credits is shown before you generate, so there are no surprises." },
      { q: "How many videos do I get?", a: "Every pack lists how many Seedance 2.5 videos of 10, 20 or 30 seconds its credits make. You can mix lengths, and use the same credits for images. Other video and image options use a different number of credits." },
      { q: "How long do my credits last?", a: "Every pack is valid for 30 days from the moment you buy it." },
      { q: "What if a generation fails?", a: "You get every credit back automatically. You only pay for results." },
      { q: "Can I use the videos commercially?", a: "Yes, what you make is yours to use in your projects, ads and social media." },
      { q: "How do I buy credits?", a: "Secure checkout is coming soon. Until then, contact us and we will add credits to your account." },
    ],
    contactTitle: "Talk to us",
    contactText: "Questions about packs, bigger volumes or your account? We are here to help.",
    contactEmail: "",
    contactWhatsapp: "",
    ctaTitle: "Your next idea. Ready in minutes.",
    ctaText: "Sign up in seconds and pick a pack when you are ready.",
    footer: "",
    footerTagline: "AI videos and images from a single sentence.",
  };

  // What admin → Home page shows, section by section. [key, label, options]
  // list = repeated cards; count = how many boxes the form offers (empty ones are hidden on the page).
  const SECTIONS = [
    { title: "Top of the page", text: "The first thing visitors see", fields: [
      ["statement", "Big sentence under the preview (lights up word by word)", { long: true, wide: true }],
      ["badge", "Small badge above the title", { help: "Empty = hidden" }], ["title", "Title"], ["titleColor", "Title, coloured part"],
      ["subtitle", "Text under the title", { long: true }], ["ctaPrimary", "Main button"], ["ctaSecondary", "Second button", { help: "Scrolls to the prices. Empty = hidden" }],
      ["ctaLink", "Where the main button goes", { help: "Empty = the sign-in page. Or a WhatsApp / https:// / mailto: link", wide: true }],
    ], list: { key: "stats", count: 3, label: "Number", fields: [["value", "Big text"], ["label", "Small text"]] } },
    { title: "Showcase", text: "Sample videos and images. Paste an https:// link to an .mp4 video or an image. Videos slide in the first row, images in the second", fields: [["showcaseTitle", "Title"], ["showcaseText", "Text", { long: true }]],
      list: { key: "showcase", count: 24, label: "Sample", fields: [["url", "Video or image link"], ["poster", "Cover image for a video", { help: "Optional: shown while the video loads" }], ["caption", "Caption"], ["madeWith", "Made with", { help: "e.g. Seedance 2.5, HappyWan, Seedream 5.5, GPT Image 2, Nano Banana Pro. Empty = no tag" }]] } },
    { title: "How it works", text: "", fields: [["stepsTitle", "Title"]], list: { key: "steps", count: 4, label: "Step", fields: [["title", "Title"], ["text", "Text", { long: true }]] } },
    { title: "Features", text: "", fields: [["featuresTitle", "Title"]], list: { key: "features", count: 9, label: "Feature", fields: [["title", "Title"], ["text", "Text", { long: true }]] } },
    { title: "Pricing", text: "Your credit packs. Each pack shows how many videos its credits make (credits ÷ credits per second ÷ length)", fields: [
      ["pricingTitle", "Title"], ["pricingText", "Text", { long: true }],
      ["videoName", "Video model counted on the packs", { help: "e.g. Seedance 2.5" }], ["videoRate", "Its credits per second", { help: "e.g. 1" }],
      ["videoLengths", "Video lengths counted on each pack (seconds)", { help: "e.g. 10, 20, 30" }], ["packButton", "Pack button text", { help: "{name} becomes the pack name, e.g. Get {name}" }],
      ["pricingNote", "Small print under the packs", { long: true, wide: true }]],
      list: { key: "plans", count: 8, label: "Pack", fields: [["name", "Name"], ["price", "Price"], ["credits", "Credits", { help: "A number, e.g. 1200" }], ["note", "Short note"], ["badge", "Badge", { help: "e.g. Most popular. Empty = none" }]] } },
    { title: "Lines on every pack card", text: "Shown with a tick under the video counts, on all packs", fields: [], list: { key: "packPerks", count: 6, label: "Line", fields: [["text", "Text"]] } },
    { title: "Live demo prompts", text: "The prompts that type themselves in the studio preview at the top", fields: [], list: { key: "demoPrompts", count: 6, label: "Prompt", fields: [["text", "Prompt", { wide: true }]] } },
    { title: "Sign-in page messages", text: "The messages that rotate on the left of the sign-in and sign-up page", fields: [], list: { key: "signSlides", count: 6, label: "Message", fields: [["word", "Big faded word", { help: "e.g. CREATE" }], ["title", "Title"], ["text", "Text", { long: true }]] } },
    { title: "Questions (FAQ)", text: "", fields: [["faqTitle", "Title"]], list: { key: "faq", count: 8, label: "Question", fields: [["q", "Question"], ["a", "Answer", { long: true }]] } },
    { title: "Contact", text: "Empty boxes show “Coming soon”", fields: [["contactTitle", "Title"], ["contactText", "Text", { long: true }],
      ["contactEmail", "Email", { help: "e.g. support@yourdomain.com" }], ["contactWhatsapp", "WhatsApp number or link", { help: "e.g. +1 555 123 4567 or https://wa.me/…" }]] },
    { title: "Bottom of the page", text: "", fields: [["ctaTitle", "Title"], ["ctaText", "Text", { long: true }], ["footer", "Footer text", { help: "Empty = © year and your site name" }], ["footerTagline", "Footer line under the logo"]] },
  ];

  const MAX = 2000;
  const text = (x) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, MAX);
  // Links on the page must be real web links, never "javascript:" (that would let a pasted link run code).
  const safeUrl = (x) => { const u = text(x); return /^(https?:\/\/|mailto:|tel:|\/)/i.test(u) || u === "" ? u : "https://" + u.replace(/^[a-z]+:/i, ""); };
  const LINKS = new Set(["ctaLink", "url", "poster"]);
  const clean1 = (k, v) => (LINKS.has(k) ? safeUrl(v) : text(v));
  // "1,200 credits" → 1200
  const num = (x) => { const n = Number(String(x ?? "").replace(/[^\d.]/g, "")); return Number.isFinite(n) ? n : 0; };

  // Saved values on top of the starting texts, so a new box always has something in it.
  function fullHome(saved) {
    const own = saved && saved.v === VERSION ? saved : {};
    const h = { ...structuredClone(DEFAULT_HOME), ...own, v: VERSION };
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
  return { DEFAULT_HOME, SECTIONS, VERSION, fullHome, cleanHome, safeUrl, num };
});
