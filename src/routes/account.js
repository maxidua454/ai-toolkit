// Customer sign in, sign out and "who am I".
const router = require("express").Router();
const store = require("../storage");
const { wrap, httpErr, setCookie, rateLimit } = require("../lib/http");
const { makeToken, checkPassword, hashPassword } = require("../lib/security");
const { now, uid } = require("../lib/util");
const { audit } = require("../services/audit");
const analytics = require("../services/analytics");
const { requireUser } = require("../middleware/auth");
const { settings } = require("../services/settings");
const { addPage } = require("../services/live");
const { creditState } = require("../services/credits");
const { changeUser } = require("../services/users");
const { getRates } = require("../../public/shared/models");
const extra = require("../kie/extra");
const { forPage } = require("../services/catalog");

router.post("/login", wrap(async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase(), pw = String(req.body?.password || "");
  rateLimit("login:" + (req.ip || "") + ":" + email);
  const u = (await store.allUsers()).find((x) => x.email.toLowerCase() === email);
  if (!u || !checkPassword(pw, u.passwordHash)) throw httpErr(401, "Wrong email or password");
  if (u.status === "blocked") throw httpErr(403, "This account is blocked");
  setCookie(res, req, "studio_user", makeToken({ r: "user", u: u.id, v: u.sessionVersion || 0 }, 30), 30);
  analytics.signIn(req, u.id, "Signed in");
  res.json({ ok: true });
}));
// New customers make their own account (no credits yet; they buy a pack next).
router.post("/signup", wrap(async (req, res) => {
  const name = String(req.body?.name || "").trim().replace(/\s+/g, " ").slice(0, 80);
  const email = String(req.body?.email || "").trim().toLowerCase().slice(0, 120), pw = String(req.body?.password || "");
  rateLimit("signup:" + (req.ip || ""), 5, 60 * 60000); // a few accounts per hour from one place, so bots can't flood it
  if (!name) throw httpErr(400, "Enter your name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw httpErr(400, "Enter a valid email");
  if (pw.length < 8 || !/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/\d/.test(pw)) throw httpErr(400, "Your password needs 8+ characters with an uppercase letter, a lowercase letter and a number");
  if (pw.length > 200) throw httpErr(400, "That password is too long");
  if (!(await store.claim("signup:" + email, 30))) throw httpErr(409, "This account is already being created");
  let u;
  try {
    if ((await store.allUsers()).some((x) => x.email.toLowerCase() === email)) throw httpErr(409, "An account with this email already exists. Sign in instead");
    u = { id: uid("u"), name, email, passwordHash: hashPassword(pw), videosMade: 0, status: "active", createdAt: now(), sessionVersion: 1, signedUp: true };
    await store.saveUser(u);
    await audit("users", "Customer signed up", name, email);
  } finally { await store.unclaim("signup:" + email).catch(() => {}); }
  setCookie(res, req, "studio_user", makeToken({ r: "user", u: u.id, v: u.sessionVersion }, 30), 30);
  analytics.signIn(req, u.id, "Signed up");
  res.json({ ok: true });
}));
router.post("/logout",(req, res) => { setCookie(res, req, "studio_user", "", 0); res.json({ ok: true }); });

router.get("/me", requireUser, wrap(async (req, res) => {
  const [s, c] = await Promise.all([settings(), creditState(req.user.id)]);
  res.json({
    name: req.user.name, email: req.user.email, whatsapp: req.user.whatsapp || "", paused: s.paused, keepMinutes: s.keepMinutes,
    creditsLeft: c?.left || 0, creditsState: !c ? "none" : c.expired ? "ended" : "active", // no end time: customers don't see one
    ...forPage(s, getRates()), site: s.site,
  });
}));

// Settings: the customer changes their own name or password.
router.put("/me", requireUser, wrap(async (req, res) => {
  const name = String(req.body?.name ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  if (!name) throw httpErr(400, "Enter your name");
  await changeUser(req.user.id, (u) => { u.name = name; });
  if (name !== req.user.name) await audit("users", "Customer changed their name", name, `was ${req.user.name}`);
  res.json({ ok: true, name });
}));
router.post("/me/password", requireUser, wrap(async (req, res) => {
  const cur = String(req.body?.current || ""), pw = String(req.body?.password || "");
  rateLimit("password:" + req.user.id, 6);
  if (!checkPassword(cur, req.user.passwordHash)) throw httpErr(400, "Your current password isn't right");
  if (pw.length < 8 || !/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/\d/.test(pw)) throw httpErr(400, "Your new password needs 8+ characters with an uppercase letter, a lowercase letter and a number");
  if (pw.length > 200) throw httpErr(400, "That password is too long");
  // a new session version signs out every other device; this one gets a fresh cookie
  const u = await changeUser(req.user.id, (x) => { x.passwordHash = hashPassword(pw); x.sessionVersion = (x.sessionVersion || 0) + 1; });
  setCookie(res, req, "studio_user", makeToken({ r: "user", u: req.user.id, v: u.sessionVersion }, 30), 30);
  await audit("users", "Customer changed their password", req.user.name, req.user.email);
  res.json({ ok: true });
}));
// Purchase history: the credits they bought or were given, newest first. Never sent: notes, end dates, internal ids.
router.get("/purchases", requireUser, wrap(async (req, res) => {
  const mine = (await store.sales()).filter((x) => x.userId === req.user.id).sort((a, b) => b.at - a.at);
  res.json({ items: mine.map((x) => ({ at: x.at, credits: x.credits || 0, paid: x.usd > 0 ? Math.round(x.usd * 100) / 100 : 0 })) });
}));

// Stays open; says "changed" the moment the admin saves something.
router.get("/live", requireUser, (req, res) => addPage(req, res));

module.exports = router;
