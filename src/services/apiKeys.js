// API keys for customers who connect their own platform (admin → API keys; docs at /docs).
// A key belongs to one customer account and spends that account's credits, exactly like the studio.
// Only a hash of each key is stored: the full key is shown once, when the owner creates it.
//   hash muse:apikeys        id → JSON { id, userId, name, last4, hash, status, createdAt, lastUsedAt }
//   key  muse:apikeyhash:<h> → id     (finding a key by what the customer sends)
//   hash muse:apicalls       id → number of requests
const crypto = require("crypto");
const store = require("../storage");
const { cmd, pipe, P } = store;
const { now, uid } = require("../lib/util");

const parse = (s) => { try { return s == null ? null : JSON.parse(s); } catch { return null; } };
const sha = (k) => crypto.createHash("sha256").update(k).digest("hex");
const PREFIX = "gai_live_";

async function allKeys() {
  const [flat, calls] = await Promise.all([cmd("HGETALL", P + "apikeys"), cmd("HGETALL", P + "apicalls")]);
  const n = {};
  for (let i = 0; i < (calls || []).length; i += 2) n[calls[i]] = Number(calls[i + 1]) || 0;
  const out = [];
  for (let i = 0; i < (flat || []).length; i += 2) { const k = parse(flat[i + 1]); if (k) out.push({ ...k, calls: n[k.id] || 0 }); }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}
// What the admin page sees (never the hash)
const adminView = (k) => ({ id: k.id, userId: k.userId, name: k.name, shown: `${PREFIX}…${k.last4}`, status: k.status, createdAt: k.createdAt, lastUsedAt: k.lastUsedAt || null, calls: k.calls || 0 });

async function createKey(userId, name) {
  const key = PREFIX + crypto.randomBytes(24).toString("base64url"); // 32 random characters
  const k = { id: uid("key"), userId, name, last4: key.slice(-4), hash: sha(key), status: "active", createdAt: now(), lastUsedAt: null };
  await pipe([["HSET", P + "apikeys", k.id, JSON.stringify(k)], ["SET", P + "apikeyhash:" + k.hash, k.id]]);
  return { key, record: k };
}
async function getKey(id) { return parse(await cmd("HGET", P + "apikeys", id)); }
async function saveKey(k) { return cmd("HSET", P + "apikeys", k.id, JSON.stringify(k)); }
async function deleteKey(k) { return pipe([["HDEL", P + "apikeys", k.id], ["DEL", P + "apikeyhash:" + k.hash], ["HDEL", P + "apicalls", k.id]]); }

// The key record for what a customer sent, or null. Counts the request; "last used" is saved at most once a minute.
const lastSaved = new Map();
async function findKey(sent) {
  if (typeof sent !== "string" || !sent.startsWith(PREFIX) || sent.length > 100) return null;
  const id = await cmd("GET", P + "apikeyhash:" + sha(sent));
  const k = id ? await getKey(id) : null;
  if (!k || k.hash !== sha(sent)) return null;
  cmd("HINCRBY", P + "apicalls", k.id, 1).catch(() => {});
  const t = now();
  if (t - (lastSaved.get(k.id) || 0) > 60000) {
    lastSaved.set(k.id, t);
    k.lastUsedAt = t;
    getKey(k.id).then((fresh) => fresh && saveKey({ ...fresh, lastUsedAt: t })).catch(() => {});
  }
  return k;
}

module.exports = { allKeys, adminView, createKey, getKey, saveKey, deleteKey, findKey, PREFIX };
