import test from "node:test"; import assert from "node:assert/strict";
import { handle, scheduled } from "../src/index.js";
import { PAID_PATHS } from "../src/x402.js";
import { notifyCdpSettlement, checkBucketMilestone, webhookAuthHeaders, SKIP_SETTLEMENT_PAYERS, GREG_PAYER, PAYAI_SWEEPER, milestoneFloor, MILESTONE_KEY } from "../src/webhooks.js";

const PAY = "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7";
const BUYER = "0x" + "a".repeat(40);
const enc = (o) => btoa(JSON.stringify(o));
const mkCtx = () => { const pending = []; return { pending, waitUntil(p) { pending.push(p); } }; };

class MemDB {
  constructor() { this.rows = new Map(); this.calls = []; this.payments = []; }
  prepare(sql) {
    const db = this; let args = [];
    return {
      bind(...a) { args = a; return this; },
      async run() {
        if (sql.includes("INTO calls")) db.calls.push(args);
        else if (sql.includes("INTO payments")) db.payments.push(args);
        else if (sql.startsWith("CREATE TABLE")) return { success: true, meta: { changes: 0 } };
        else if (sql.includes("bucket_milestones") && sql.includes("INSERT")) { db.rows.set(args[0], { v: args[1], updated_at: args[2] }); return { success: true, meta: { changes: 1 } }; }
        else if (sql.startsWith("DELETE FROM calls")) return { success: true, meta: { changes: 0 } };
        return { success: true, meta: { changes: 0 } };
      },
      async first() {
        if (sql.includes("bucket_milestones") && sql.includes("SELECT")) { const r = db.rows.get(args[0]); return r ? { v: r.v } : null; }
        return null;
      },
    };
  }
}

async function cdpSecret() {
  const kp = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const pk = new Uint8Array(await crypto.subtle.exportKey("pkcs8", kp.privateKey)).slice(16);
  const pub = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
  return btoa(String.fromCharCode(...pk, ...pub));
}

function mockFetch(handler) {
  const calls = []; const orig = globalThis.fetch;
  globalThis.fetch = async (u, init) => { const rec = { u: String(u), method: init?.method || "GET", headers: init?.headers || {}, body: init?.body }; calls.push(rec); return handler(rec, calls); };
  return { calls, restore: () => { globalThis.fetch = orig; } };
}

const facHandler = (u) => {
  if (u.includes("/verify")) return new Response(JSON.stringify({ isValid: true }));
  if (u.includes("/settle")) return new Response(JSON.stringify({ success: true, transaction: "0xabc123", network: "base", payer: BUYER }));
  return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x0" }));
};

test("webhookAuthHeaders default Authorization Bearer; header/scheme configurable", () => {
  assert.deepEqual(webhookAuthHeaders({}, "SETTLEMENT"), {});
  assert.deepEqual(webhookAuthHeaders({ SETTLEMENT_WEBHOOK_SECRET: "s" }, "SETTLEMENT"), { Authorization: "Bearer s" });
  assert.deepEqual(webhookAuthHeaders({ SETTLEMENT_WEBHOOK_SECRET: "s", SETTLEMENT_WEBHOOK_HEADER: "X-Webhook-Key" }, "SETTLEMENT"), { "X-Webhook-Key": "Bearer s" });
  assert.deepEqual(webhookAuthHeaders({ BUCKET_WEBHOOK_SECRET: "k", BUCKET_WEBHOOK_HEADER: "X-Api-Key", BUCKET_WEBHOOK_SCHEME: "" }, "BUCKET"), { "X-Api-Key": "k" });
  assert.deepEqual(webhookAuthHeaders({ BUCKET_WEBHOOK_SECRET: "k", BUCKET_WEBHOOK_SCHEME: "Token" }, "BUCKET"), { Authorization: "Token k" });
});

test("notifyCdpSettlement is dormant without URL and skips known payers", async () => {
  const f = mockFetch(() => new Response("ok"));
  try {
    assert.equal((await notifyCdpSettlement({}, { route: "/v1/ens", payer: BUYER, tx_hash: "0x1", amount_usdc: 0.02, network: "base" })).skipped, "no_url");
    assert.equal((await notifyCdpSettlement({ SETTLEMENT_WEBHOOK_URL: "   " }, { route: "/v1/ens", payer: BUYER })).skipped, "no_url");
    assert.equal((await notifyCdpSettlement({ SETTLEMENT_WEBHOOK_URL: "https://hooks.test/s" }, { route: "/v1/ens", payer: GREG_PAYER, amount_usdc: 0.02, network: "base", tx_hash: "0x1" })).skipped, "known_payer");
    assert.equal((await notifyCdpSettlement({ SETTLEMENT_WEBHOOK_URL: "https://hooks.test/s" }, { route: "/v1/ens", payer: "0x171d8021b98c53dcbb3c9c30cbbbeb1b01850fca", amount_usdc: 0.02, network: "base", tx_hash: "0x1" })).skipped, "known_payer");
    assert.equal((await notifyCdpSettlement({ SETTLEMENT_WEBHOOK_URL: "https://hooks.test/s" }, { route: "/v1/ens", payer: "0xBFeF75003A9381498D54b25272173ad1f823968C", amount_usdc: 0.02, network: "base", tx_hash: "0x1" })).skipped, "known_payer");
    assert.equal(f.calls.length, 0);
    assert.ok(SKIP_SETTLEMENT_PAYERS.has(PAYAI_SWEEPER));
  } finally { f.restore(); }
});

test("notifyCdpSettlement POSTs JSON and default Bearer auth", async () => {
  const f = mockFetch(() => new Response("ok", { status: 200 }));
  try {
    const ev = { route: "/v1/usdcamount", amount_usdc: 0.02, payer: BUYER, tx_hash: "0xabc123", network: "base", settled_at_iso: "2026-11-28T07:00:00.000Z" };
    const r = await notifyCdpSettlement({ SETTLEMENT_WEBHOOK_URL: "https://hooks.test/s", SETTLEMENT_WEBHOOK_SECRET: "tok" }, ev);
    assert.equal(r.ok, true);
    assert.equal(f.calls.length, 1);
    assert.equal(f.calls[0].u, "https://hooks.test/s");
    assert.equal(f.calls[0].method, "POST");
    assert.equal(f.calls[0].headers.Authorization, "Bearer tok");
    assert.equal(f.calls[0].headers["content-type"], "application/json");
    assert.deepEqual(JSON.parse(f.calls[0].body), { event: "cdp_settlement", route: "/v1/usdcamount", amount_usdc: 0.02, payer: BUYER, tx_hash: "0xabc123", network: "base", settled_at_iso: "2026-11-28T07:00:00.000Z" });
  } finally { f.restore(); }
});

const paidEnv = async (over = {}) => ({
  BEGGAR_DEMAND_TESTS_ENABLED: "true",
  X402_MODE: "mainnet", X402_MAINNET_ALLOWED: "true", X402_PAY_TO: PAY, X402_PRICE_USD: "0.02",
  X402_FACILITATOR_URL: "https://fac.test", X402_CDP_ROUTES: "/v1/usdcamount",
  CDP_API_KEY_ID: "kid", CDP_API_KEY_SECRET: await cdpSecret(),
  OPERATOR_NAME: "Beggar Bot", DB: new MemDB(), ...over,
});

test("CDP settlement enqueues webhook via waitUntil and does not delay the 200", async () => {
  let release; const gate = new Promise((r) => { release = r; });
  const f = mockFetch(async (rec) => {
    if (rec.u === "https://hooks.test/s") { await gate; return new Response("ok"); }
    return facHandler(rec.u);
  });
  try {
    const env = await paidEnv({ SETTLEMENT_WEBHOOK_URL: "https://hooks.test/s", SETTLEMENT_WEBHOOK_SECRET: "tok" });
    const ctx = mkCtx();
    const t0 = Date.now();
    const r = await handle(new Request("https://x.dev/v1/usdcamount?amount=0.02", { headers: { "X-PAYMENT": enc({ x402Version: 1, payload: { authorization: { from: BUYER } } }) } }), env, ctx);
    const ms = Date.now() - t0;
    assert.equal(r.status, 200);
    assert.ok(ms < 200, "paid response waited on webhook: " + ms + "ms");
    assert.equal(ctx.pending.length, 1);
    release();
    await Promise.all(ctx.pending);
    const posts = f.calls.filter((c) => c.u === "https://hooks.test/s");
    assert.equal(posts.length, 1);
    const body = JSON.parse(posts[0].body);
    assert.equal(body.event, "cdp_settlement");
    assert.equal(body.route, "/v1/usdcamount");
    assert.equal(body.amount_usdc, 0.02);
    assert.equal(body.payer, BUYER);
    assert.equal(body.tx_hash, "0xabc123");
    assert.equal(body.network, "base");
    assert.ok(typeof body.settled_at_iso === "string" && body.settled_at_iso.endsWith("Z"));
    assert.equal(posts[0].headers.Authorization, "Bearer tok");
  } finally { f.restore(); }
});

test("settlement webhook stays silent for PayAI (non-CDP) settles, known payers, and unset URL", async () => {
  const f = mockFetch((rec) => facHandler(rec.u));
  try {
    const secret = await cdpSecret();
    const ctx = mkCtx();
    // no URL
    let env = await paidEnv({ CDP_API_KEY_SECRET: secret });
    let r = await handle(new Request("https://x.dev/v1/usdcamount?amount=0.02", { headers: { "X-PAYMENT": enc({ x402Version: 1, payload: { authorization: { from: BUYER } } }) } }), env, ctx);
    assert.equal(r.status, 200);
    // PayAI path: CDP keys absent so route is not CDP-settled
    env = await paidEnv({ SETTLEMENT_WEBHOOK_URL: "https://hooks.test/s", CDP_API_KEY_ID: undefined, CDP_API_KEY_SECRET: undefined, SETTLEMENT_WEBHOOK_SECRET: "tok" });
    delete env.CDP_API_KEY_ID; delete env.CDP_API_KEY_SECRET;
    r = await handle(new Request("https://x.dev/v1/usdcamount?amount=0.02", { headers: { "X-PAYMENT": enc({ x402Version: 1, payload: { authorization: { from: BUYER } } }) } }), env, ctx);
    assert.equal(r.status, 200);
    // known payer
    env = await paidEnv({ SETTLEMENT_WEBHOOK_URL: "https://hooks.test/s", SETTLEMENT_WEBHOOK_SECRET: "tok", CDP_API_KEY_SECRET: secret });
    r = await handle(new Request("https://x.dev/v1/usdcamount?amount=0.02", { headers: { "X-PAYMENT": enc({ x402Version: 1, payload: { authorization: { from: "0xBFeF75003A9381498D54b25272173ad1f823968C" } } }) } }), env, ctx);
    assert.equal(r.status, 200);
    await Promise.all(ctx.pending);
    assert.equal(f.calls.filter((c) => c.u === "https://hooks.test/s").length, 0);
  } finally { f.restore(); }
});

test("failed settlement webhook does not change the paid 200", async () => {
  const f = mockFetch((rec) => { if (rec.u === "https://hooks.test/s") throw new Error("down"); return facHandler(rec.u); });
  try {
    const env = await paidEnv({ SETTLEMENT_WEBHOOK_URL: "https://hooks.test/s" });
    const ctx = mkCtx();
    const r = await handle(new Request("https://x.dev/v1/usdcamount?amount=0.02", { headers: { "X-PAYMENT": enc({ x402Version: 1, payload: { authorization: { from: BUYER } } }) } }), env, ctx);
    assert.equal(r.status, 200);
    await Promise.all(ctx.pending);
  } finally { f.restore(); }
});

function hexBalance(usdc) {
  const raw = BigInt(Math.round(Number(usdc) * 1e6));
  return "0x" + raw.toString(16);
}

test("milestoneFloor and dormant bucket check (no URL / no DB)", async () => {
  assert.equal(milestoneFloor(0), 0);
  assert.equal(milestoneFloor(3.86), 0);
  assert.equal(milestoneFloor(99.99), 0);
  assert.equal(milestoneFloor(100), 100);
  assert.equal(milestoneFloor(199.99), 100);
  assert.equal(milestoneFloor(250), 200);
  const f = mockFetch(() => new Response("nope"));
  try {
    assert.equal((await checkBucketMilestone({})).skipped, "no_url");
    assert.equal((await checkBucketMilestone({ BUCKET_WEBHOOK_URL: "https://hooks.test/b" })).skipped, "no_db");
    assert.equal(f.calls.length, 0);
  } finally { f.restore(); }
});

test("bucket webhook fires once per new $100 multiple and remembers in D1", async () => {
  const f = mockFetch((rec) => {
    if (rec.u === "https://rpc.test") {
      const n = hexBalance(f._bal);
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: n }));
    }
    return new Response("ok");
  });
  try {
    const env = { BUCKET_WEBHOOK_URL: "https://hooks.test/b", BUCKET_WEBHOOK_SECRET: "bsec", RPC_URL_MAINNET: "https://rpc.test", DB: new MemDB() };
    f._bal = 3.86;
    let r = await checkBucketMilestone(env, new Date("2026-11-28T07:00:00.000Z"));
    assert.equal(r.skipped, "no_new_milestone");
    assert.equal(f.calls.filter((c) => c.u === "https://hooks.test/b").length, 0);

    f._bal = 100;
    r = await checkBucketMilestone(env, new Date("2026-11-28T08:00:00.000Z"));
    assert.deepEqual(r.fired, [100]);
    let posts = f.calls.filter((c) => c.u === "https://hooks.test/b");
    assert.equal(posts.length, 1);
    assert.equal(posts[0].headers.Authorization, "Bearer bsec");
    assert.deepEqual(JSON.parse(posts[0].body), { event: "bucket_milestone", balance_usdc: 100, milestone_usdc: 100, checked_at_iso: "2026-11-28T08:00:00.000Z" });
    assert.equal(env.DB.rows.get(MILESTONE_KEY).v, "100");

    f.calls.length = 0;
    r = await checkBucketMilestone(env, new Date("2026-11-28T09:00:00.000Z"));
    assert.equal(r.skipped, "no_new_milestone");
    assert.equal(f.calls.filter((c) => c.u === "https://hooks.test/b").length, 0);

    f._bal = 250.5;
    r = await checkBucketMilestone(env, new Date("2026-11-28T10:00:00.000Z"));
    assert.deepEqual(r.fired, [200]);
    posts = f.calls.filter((c) => c.u === "https://hooks.test/b");
    assert.equal(posts.length, 1);
    assert.deepEqual(JSON.parse(posts[0].body), { event: "bucket_milestone", balance_usdc: 250.5, milestone_usdc: 200, checked_at_iso: "2026-11-28T10:00:00.000Z" });
    assert.equal(env.DB.rows.get(MILESTONE_KEY).v, "200");
  } finally { f.restore(); }
});

test("first observation already past two multiples fires each once, then scheduled is dormant without URL", async () => {
  const f = mockFetch((rec) => {
    if (rec.u === "https://rpc.test") return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: hexBalance(250) }));
    return new Response("ok");
  });
  try {
    const env = { BUCKET_WEBHOOK_URL: "https://hooks.test/b", BUCKET_WEBHOOK_HEADER: "X-Hook", BUCKET_WEBHOOK_SCHEME: "", BUCKET_WEBHOOK_SECRET: "raw", RPC_URL_MAINNET: "https://rpc.test", DB: new MemDB() };
    const r = await checkBucketMilestone(env, new Date("2026-11-28T11:00:00.000Z"));
    assert.deepEqual(r.fired, [100, 200]);
    const posts = f.calls.filter((c) => c.u === "https://hooks.test/b");
    assert.equal(posts.length, 2);
    assert.equal(posts[0].headers["X-Hook"], "raw");
    assert.equal(JSON.parse(posts[0].body).milestone_usdc, 100);
    assert.equal(JSON.parse(posts[1].body).milestone_usdc, 200);
    assert.equal(env.DB.rows.get(MILESTONE_KEY).v, "200");

    f.calls.length = 0;
    const ctx = mkCtx();
    await scheduled({ cron: "17 * * * *" }, { DB: new MemDB() }, ctx); // no BUCKET_WEBHOOK_URL
    await Promise.all(ctx.pending);
    assert.equal(f.calls.length, 0);
  } finally { f.restore(); }
});

test("all 646 paid routes still return 402 unpaid; health is 0.3.22", async () => {
  const env = { BEGGAR_DEMAND_TESTS_ENABLED: "true", X402_MODE: "mainnet", X402_MAINNET_ALLOWED: "true", X402_PAY_TO: PAY, X402_PRICE_USD: "0.02", X402_FACILITATOR_URL: "https://fac.test", OPERATOR_NAME: "Beggar Bot" };
  assert.equal(PAID_PATHS.size, 646);
  const failed = [];
  for (const p of PAID_PATHS) {
    const r = await handle(new Request("https://x.dev" + p), env);
    if (r.status !== 402) failed.push([p, r.status]);
  }
  assert.deepEqual(failed, []);
  const h = await (await handle(new Request("https://x.dev/health"), env)).json();
  assert.equal(h.version, "0.3.22");
  assert.equal(h.paid_routes, 646);
  const v = await handle(new Request("https://x.dev/v1/receipt/verify", { method: "POST", body: "{}" }), env);
  assert.notEqual(v.status, 402);
});
