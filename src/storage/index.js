// ─────────────────────────────────────────────────────────────
//  Storage: Upstash Redis (REST) when UPSTASH_REDIS_REST_URL/TOKEN are set,
//  otherwise an in-memory store (local testing only — wiped on restart).
//  All keys are prefixed "muse:" so they never touch the old app's data.
// ─────────────────────────────────────────────────────────────
const crypto = require("crypto");
const { cmd, pipe, P, useUpstash } = require("./redis");

const parse = (s) => { try { return s == null ? null : JSON.parse(s); } catch { return null; } };

module.exports = {
  kind: useUpstash ? "upstash" : "memory",
  cmd, pipe, P,
  async getJSON(key) { return parse(await cmd("GET", P + key)); },
  async setJSON(key, v) { return cmd("SET", P + key, JSON.stringify(v)); },
  async ping() { return cmd("PING"); },

  // True for exactly one caller per key, even across two servers (Render runs old + new
  // together for a moment during a deploy). The token check makes a repeated SET safe.
  async claim(key, ttlSeconds) {
    const token = crypto.randomUUID();
    if (await cmd("SET", P + "claim:" + key, token, "NX", "EX", ttlSeconds) === "OK") return true;
    return (await cmd("GET", P + "claim:" + key)) === token;
  },
  async unclaim(key) { return cmd("DEL", P + "claim:" + key); },

  // users: hash muse:users  id → JSON
  async getUser(id) { return parse(await cmd("HGET", P + "users", id)); },
  async saveUser(u) { return cmd("HSET", P + "users", u.id, JSON.stringify(u)); },
  async allUsers() {
    const flat = await cmd("HGETALL", P + "users") || [];
    const out = [];
    for (let i = 0; i < flat.length; i += 2) { const u = parse(flat[i + 1]); if (u) out.push(u); }
    return out.sort((a, b) => a.createdAt - b.createdAt);
  },

  // videos: muse:video:<id> JSON · zset muse:videos · zset muse:uvideos:<uid> · set muse:active
  async getVideo(id) { return parse(await cmd("GET", P + "video:" + id)); },
  async saveVideo(v, { isNew = false } = {}) {
    const c = [["SET", P + "video:" + v.id, JSON.stringify(v)]];
    if (isNew) {
      c.push(["ZADD", P + "videos", v.timestamps.requestedAt, v.id]);
      c.push(["ZADD", P + "uvideos:" + v.userId, v.timestamps.requestedAt, v.id]);
    }
    const active = ["queued", "waiting", "queuing", "generating"].includes(v.status);
    c.push(active ? ["SADD", P + "active", v.id] : ["SREM", P + "active", v.id]);
    return pipe(c);
  },
  async videosByIds(ids) {
    if (!ids.length) return [];
    const raw = await cmd("MGET", ...ids.map((id) => P + "video:" + id));
    return raw.map(parse).filter(Boolean);
  },
  async recentVideos(limit = 500) { return this.videosByIds(await cmd("ZREVRANGE", P + "videos", 0, limit - 1) || []); },
  async userVideos(uid, limit = 200) { return this.videosByIds(await cmd("ZREVRANGE", P + "uvideos:" + uid, 0, limit - 1) || []); },
  async activeIds() { return (await cmd("SMEMBERS", P + "active")) || []; },

  async deleteVideo(v) {
    return pipe([["DEL", P + "video:" + v.id], ["ZREM", P + "videos", v.id], ["ZREM", P + "uvideos:" + v.userId, v.id], ["SREM", P + "active", v.id]]);
  },

  // ── Customer credits ──
  // A customer's current credit week: hash muse:periods  userId → JSON {id, credits, startsAt, endsAt…}
  // What was used in it: hash muse:ledger:<periodId>  generation id → credits.
  // Credits left = granted − sum of the ledger. Every write sets or removes one named row, so
  // repeating it changes nothing: a generation can't be charged twice or refunded twice.
  async getPeriod(uid) { return parse(await cmd("HGET", P + "periods", uid)); },
  async savePeriod(uid, p) { return cmd("HSET", P + "periods", uid, JSON.stringify(p)); },
  async endPeriod(uid) { return cmd("HDEL", P + "periods", uid); },
  async allPeriods() {
    const flat = await cmd("HGETALL", P + "periods") || [], out = {};
    for (let i = 0; i < flat.length; i += 2) { const p = parse(flat[i + 1]); if (p) out[flat[i]] = p; }
    return out;
  },
  async holdCredits(periodId, ref, credits) { return cmd("HSET", P + "ledger:" + periodId, ref, credits); },
  async releaseCredits(periodId, ref) { return cmd("HDEL", P + "ledger:" + periodId, ref); },
  async recordCost(periodId, ref, kieCredits) { return cmd("HSET", P + "cost:" + periodId, ref, kieCredits); },
  // [{used, cost, spent, changed}] for several periods in one request.
  // used = everything in the ledger (credits left = granted − used). The admin's add/remove rows
  // ("adj_…") are in it too: changed = their total (negative = credits added), spent = the rest
  // (what generations took). So a period's real total is granted − changed, and used by generations = spent.
  async usage(periodIds) {
    const r = await pipe(periodIds.flatMap((id) => [["HGETALL", P + "ledger:" + id], ["HVALS", P + "cost:" + id]]));
    const sum = (a) => (a || []).reduce((s, x) => s + (Number(x) || 0), 0), r2 = (n) => Math.round(n * 100) / 100;
    return periodIds.map((_, i) => {
      const flat = r[i * 2] || []; let added = 0, removed = 0, spent = 0;
      for (let j = 0; j < flat.length; j += 2) { const n = Number(flat[j + 1]) || 0; if (!String(flat[j]).startsWith("adj_")) spent += n; else if (n < 0) added -= n; else removed += n; }
      return { used: r2(removed - added + spent), cost: r2(sum(r[i * 2 + 1])), spent: r2(spent), changed: r2(removed - added), added: r2(added), removed: r2(removed) };
    });
  },
  // Files a customer uploaded (kie.ai deletes them after 24 h)
  async saveUpload(url, info) { return cmd("SET", P + "upload:" + crypto.createHash("sha256").update(url).digest("hex"), JSON.stringify(info), "EX", 86400); },
  async getUploads(urls) {
    if (!urls.length) return [];
    return (await cmd("MGET", ...urls.map((u) => P + "upload:" + crypto.createHash("sha256").update(u).digest("hex")))).map(parse);
  },

  // audit log (newest first, max 2000) and top-ups
  async addAudit(entry) { return pipe([["LPUSH", P + "audit", JSON.stringify(entry)], ["LTRIM", P + "audit", 0, 1999]]); },
  async audit(limit = 500) { return ((await cmd("LRANGE", P + "audit", 0, limit - 1)) || []).map(parse).filter(Boolean); },
  async addTopup(t) { return cmd("RPUSH", P + "topups", JSON.stringify(t)); },
  async addSale(s) { return cmd("RPUSH", P + "sales", JSON.stringify(s)); },
  async sales() { return ((await cmd("LRANGE", P + "sales", 0, -1)) || []).map(parse).filter(Boolean); },
  async topups() { return ((await cmd("LRANGE", P + "topups", 0, -1)) || []).map(parse).filter(Boolean); },
  async removeTopup(id) {
    const keep = (await this.topups()).filter((t) => t.id !== id);
    return pipe([["DEL", P + "topups"], ...(keep.length ? [["RPUSH", P + "topups", ...keep.map((t) => JSON.stringify(t))]] : [])]);
  },
};
