// Activity log shown in the admin panel (newest 2,000 changes).
// Every change to customer credits, payments and BeatAPI top-ups is ALSO written to a permanent
// record (muse:moneylog) that is never trimmed and has no way to delete anything from it.
const store = require("../storage");
const { now, uid } = require("../lib/util");

const KEEP = ["allowance", "payments", "credits"]; // customer credits · payments · BeatAPI top-ups
const LOG = "moneylog";

async function audit(type, action, target, detail, by = "Admin") {
  const e = { id: uid("a"), at: now(), type, action, target, detail, by };
  await store.addAudit(e);
  if (KEEP.includes(type)) await store.cmd("RPUSH", store.P + LOG, JSON.stringify(e));
}

// The permanent record, oldest first. The first time, entries already in the activity log are copied in.
let copied = false;
async function moneyLog() {
  if (!copied) {
    if (!(await store.getJSON("moneylogStarted"))) {
      const have = new Set(((await store.cmd("LRANGE", store.P + LOG, 0, -1)) || []).map((s) => { try { return JSON.parse(s).id; } catch { return null; } }));
      const old = (await store.audit(2000)).filter((a) => KEEP.includes(a.type) && !have.has(a.id)).sort((a, b) => a.at - b.at);
      // older ones go before anything written since this version started
      if (old.length) await store.cmd("LPUSH", store.P + LOG, ...old.reverse().map((a) => JSON.stringify(a)));
      await store.setJSON("moneylogStarted", { at: now(), copied: old.length });
    }
    copied = true;
  }
  const seen = new Set(); // two servers copying at once (during a deploy) can't show a line twice
  return ((await store.cmd("LRANGE", store.P + LOG, 0, -1)) || []).map((s) => { try { return JSON.parse(s); } catch { return null; } }).filter((e) => e && !seen.has(e.id) && seen.add(e.id));
}

module.exports = { audit, moneyLog };
