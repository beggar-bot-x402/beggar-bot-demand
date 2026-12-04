// Dormant outbound webhooks. Do nothing until the destination URL env/secret is set.
// Settlement: Coinbase CDP facilitator successes only, excluding known self/sweeper payers.
// Bucket: hourly balance check; POST once per new $100 multiple.
import { pad32 } from "./lib.js";

export const GREG_PAYER = "0xbfef75003a9381498d54b25272173ad1f823968c";
export const PAYAI_SWEEPER = "0x171d8021b98c53dcbb3c9c30cbbbeb1b01850fca";
export const SKIP_SETTLEMENT_PAYERS = new Set([GREG_PAYER, PAYAI_SWEEPER]);
export const BUCKET_ADDRESS = "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7";
export const USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"; // official Circle USDC on Base (6dp)
export const MILESTONE_USDC = 100;
export const MILESTONE_KEY = "last_milestone_usdc";
const BALANCE_OF = "0x70a08231";

export function webhookAuthHeaders(env, kind) {
  const secret = env[kind + "_WEBHOOK_SECRET"];
  if (!secret) return {};
  const header = env[kind + "_WEBHOOK_HEADER"] || "Authorization";
  const scheme = env[kind + "_WEBHOOK_SCHEME"];
  const value = scheme === undefined ? "Bearer " + secret : (scheme === "" ? secret : scheme + " " + secret);
  return { [header]: value };
}

function webhookUrl(raw) {
  if (!raw || typeof raw !== "string") return null;
  const u = raw.trim();
  if (!u) return null;
  try { const parsed = new URL(u); if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null; return parsed.toString(); } catch { return null; }
}

async function postWebhook(url, headers, body) {
  const ac = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined;
  await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: ac });
}

export function background(ctx, p) {
  const quiet = Promise.resolve(p).catch(() => {});
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(quiet);
  return quiet;
}

export async function notifyCdpSettlement(env, ev) {
  const url = webhookUrl(env.SETTLEMENT_WEBHOOK_URL);
  if (!url) return { skipped: "no_url" };
  const payer = String(ev.payer || "").toLowerCase();
  if (SKIP_SETTLEMENT_PAYERS.has(payer)) return { skipped: "known_payer" };
  const body = {
    event: "cdp_settlement",
    route: ev.route,
    amount_usdc: ev.amount_usdc,
    payer,
    tx_hash: ev.tx_hash || "",
    network: ev.network,
    settled_at_iso: ev.settled_at_iso || new Date().toISOString(),
  };
  await postWebhook(url, webhookAuthHeaders(env, "SETTLEMENT"), body);
  return { ok: true, body };
}

export function enqueueCdpSettlement(ctx, env, ev) {
  return background(ctx, notifyCdpSettlement(env, ev));
}

export function milestoneFloor(balanceUsdc) {
  const n = Number(balanceUsdc);
  if (!Number.isFinite(n) || n < MILESTONE_USDC) return 0;
  return Math.floor(n / MILESTONE_USDC) * MILESTONE_USDC;
}

export async function readUsdcBalance(env) {
  const rpc = env.RPC_URL_MAINNET || "https://base-rpc.publicnode.com";
  const bucket = env.BUCKET_ADDRESS || BUCKET_ADDRESS;
  const usdc = env.BUCKET_USDC_ADDRESS || USDC_BASE;
  const r = await fetch(rpc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: usdc, data: BALANCE_OF + pad32(bucket).slice(2) }, "latest"] }) });
  const j = await r.json();
  if (!j || typeof j.result !== "string" || !j.result.startsWith("0x")) throw new Error("bad_rpc_balance");
  const raw = BigInt(j.result);
  return Number(raw) / 1e6;
}

async function ensureMilestoneTable(db) {
  await db.prepare("CREATE TABLE IF NOT EXISTS bucket_milestones (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
}

export async function getLastMilestone(db) {
  if (!db) return 0;
  await ensureMilestoneTable(db);
  const row = await db.prepare("SELECT v FROM bucket_milestones WHERE k = ?").bind(MILESTONE_KEY).first();
  const n = row && row.v != null ? Number(row.v) : 0;
  return Number.isFinite(n) ? n : 0;
}

export async function setLastMilestone(db, milestone, atIso) {
  await ensureMilestoneTable(db);
  await db.prepare("INSERT INTO bucket_milestones (k, v, updated_at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at").bind(MILESTONE_KEY, String(milestone), atIso).run();
}

export async function checkBucketMilestone(env, now = new Date()) {
  const url = webhookUrl(env.BUCKET_WEBHOOK_URL);
  if (!url) return { skipped: "no_url" };
  if (!env.DB) return { skipped: "no_db" };
  const balance_usdc = await readUsdcBalance(env);
  const last = await getLastMilestone(env.DB);
  const top = milestoneFloor(balance_usdc);
  if (top <= last) return { skipped: "no_new_milestone", balance_usdc, last };
  const checked_at_iso = now.toISOString();
  const headers = webhookAuthHeaders(env, "BUCKET");
  const fired = [];
  for (let m = last + MILESTONE_USDC; m <= top; m += MILESTONE_USDC) {
    const body = { event: "bucket_milestone", balance_usdc, milestone_usdc: m, checked_at_iso };
    await postWebhook(url, headers, body);
    fired.push(m);
    await setLastMilestone(env.DB, m, checked_at_iso);
  }
  return { ok: true, balance_usdc, fired };
}
