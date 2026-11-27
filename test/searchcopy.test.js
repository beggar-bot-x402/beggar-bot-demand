import test from "node:test"; import assert from "node:assert/strict";
import { DISCOVERY } from "../src/x402.js"; import { SEARCH_COPY, ALIASES } from "../src/searchcopy.js"; import { symbolMap, tokenprice } from "../src/chaindata.js";
import { handle } from "../src/index.js";
test("search copy applied to DISCOVERY with ≤5 tags", () => {
  for (const p of Object.keys(SEARCH_COPY)) { const d = DISCOVERY[p]; assert.ok(d, p); assert.ok(d.description.startsWith(SEARCH_COPY[p].d), p); assert.ok(d.tags.length <= 5 && d.tags.length >= 3, p); assert.ok(d.description.length < 600, p); assert.deepEqual(d.tags, SEARCH_COPY[p].t.slice(0, 5), p); for (const tag of d.tags) { assert.ok(tag.length <= 32 && /^[\x20-\x7E]+$/.test(tag), p + " " + tag); } }
});
test("v2 402 resource includes iconUrl and buyer-query tags", async () => {
  const ENV = { BEGGAR_DEMAND_TESTS_ENABLED: "true", X402_MODE: "mainnet", X402_MAINNET_ALLOWED: "true", X402_PAY_TO: "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7", X402_PRICE_USD: "0.02", X402_FACILITATOR_URL: "https://fac.test", OPERATOR_NAME: "Beggar Bot" };
  const r = await handle(new Request("https://x.dev/v1/token-price"), ENV); assert.equal(r.status, 402);
  const v2 = JSON.parse(Buffer.from(r.headers.get("PAYMENT-REQUIRED"), "base64").toString());
  assert.equal(v2.resource.iconUrl, "https://x.dev/favicon.png");
  assert.deepEqual(v2.resource.tags, SEARCH_COPY["/v1/tokenprice"].t.slice(0, 5));
  assert.match(v2.resource.description, /Token price and crypto price/);
  assert.ok(v2.extensions.bazaar.info.output.example);
  assert.ok(v2.extensions.bazaar.schema.properties.output.properties);
});
test("tokenprice symbol map", () => {
  assert.equal(symbolMap("base").ETH, "0x4200000000000000000000000000000000000006");
  assert.equal(symbolMap("base").BTC, "0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf");
  assert.equal(symbolMap("ethereum").USDC, "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48");
});
test("tokenprice unknown symbol -> 400 with hint (not charged)", async () => {
  const o = await tokenprice({ tokens: "NOTATOKEN" }); assert.equal(o.status, 400); assert.match(JSON.stringify(o.body), /ETH, BTC, USDC/);
  const e = await tokenprice({}); assert.equal(e.status, 400);
});
test("paid-route input errors carry charged:false + example_call", async () => {
  const ENV = { BEGGAR_DEMAND_TESTS_ENABLED: "true", X402_MODE: "off", OPERATOR_NAME: "Beggar Bot" };
  for (const p of ["/v1/tokenprice", "/v1/portfolio", "/v1/ens"]) {
    const r = await handle(new Request("https://x.dev" + p), ENV); assert.equal(r.status, 400); const b = await r.json();
    assert.equal(b.charged, false); assert.ok(b.error); assert.ok(b.example_call.url.startsWith("https://x.dev" + p + "?"), p);
  }
  const nf = await handle(new Request("https://x.dev/v1/nope"), ENV); assert.equal(nf.status, 404); assert.equal((await nf.json()).charged, undefined);
});
test("slim x402-top manifest lists only demand-matched routes at 20000", async () => {
  const ENV = { BEGGAR_DEMAND_TESTS_ENABLED: "true", X402_MODE: "mainnet", X402_MAINNET_ALLOWED: "true", X402_PAY_TO: "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7", X402_PRICE_USD: "0.02", X402_FACILITATOR_URL: "https://fac.test", OPERATOR_NAME: "Beggar Bot" };
  const r = await handle(new Request("https://x.dev/.well-known/x402-top.json"), ENV); assert.equal(r.status, 200); const t = await r.text(); const b = JSON.parse(t);
  assert.equal(b.resources.length, Object.keys(SEARCH_COPY).length + Object.keys(ALIASES).length); assert.ok(t.length < 100000, String(t.length));
  for (const x of b.resources) assert.equal(x.accepts[0].maxAmountRequired, "20000");
  const paths = b.resources.map((x) => new URL(x.resource).pathname);
  const aliases = Object.keys(ALIASES);
  assert.deepEqual(paths.slice(0, aliases.length), aliases);
  assert.equal(paths[aliases.length], Object.keys(SEARCH_COPY)[0]);
});
import { PAID_PATHS, paidConfig } from "../src/x402.js";
test("aliases: even count, paid 402 at 20000 with alias resource, serve canonical handler, CDP mapping", async () => {
  const ENV = { BEGGAR_DEMAND_TESTS_ENABLED: "true", X402_MODE: "mainnet", X402_MAINNET_ALLOWED: "true", X402_PAY_TO: "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7", X402_PRICE_USD: "0.02", X402_FACILITATOR_URL: "https://fac.test", OPERATOR_NAME: "Beggar Bot", X402_CDP_ROUTES: "/v1/tokenprice,/v1/basename", CDP_API_KEY_ID: "k", CDP_API_KEY_SECRET: "s" };
  const A = Object.keys(ALIASES); assert.equal(A.length % 2, 0);
  for (const a of A) {
    assert.ok(PAID_PATHS.has(a), a); assert.ok(DISCOVERY[a], a);
    const r = await handle(new Request("https://x.dev" + a), ENV); assert.equal(r.status, 402, a); const b = await r.json();
    assert.equal(b.accepts[0].maxAmountRequired, "20000"); assert.equal(b.accepts[0].resource, "https://x.dev" + a);
  }
  assert.ok(paidConfig(ENV, "/v1/token-price").cdp); assert.ok(paidConfig(ENV, "/v1/basename/resolve").cdp); assert.ok(!paidConfig(ENV, "/v1/gas-price").cdp);
  const FREE = { BEGGAR_DEMAND_TESTS_ENABLED: "true", X402_MODE: "off", OPERATOR_NAME: "Beggar Bot" };
  const e = await handle(new Request("https://x.dev/v1/token-price"), FREE); assert.equal(e.status, 400); assert.match((await e.json()).error, /token/);
  const m = await (await handle(new Request("https://x.dev/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) }), ENV)).json();
  const N = new Set(m.result.tools.map((t) => t.name)); assert.equal(N.size, m.result.tools.length); for (const a of A) { const n = a.slice(4).replace(/\W+/g, "_"); assert.ok(N.has(n) || N.has(n + "_api"), a); }
});

test("/sla and /.well-known/sla.json publish objectives + free routes", async () => {
  const { manifests } = await import("../src/manifests.js");
  const env = { X402_PAY_TO: "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7" };
  for (const p of ["/sla", "/.well-known/sla.json"]) {
    const j = JSON.parse(manifests[p](env, "https://x").body);
    assert.equal(j.price_usd_per_call, 0.02); assert.equal(j.free_routes.length, 2); assert.equal(j.top_paid_routes.length, 10); assert.equal(j.payTo, env.X402_PAY_TO);
  }
});
test("Bazaar serviceName is the buyer phrase per route (<=32 printable ASCII), aliases included", async () => {
  const { SERVICE_NAMES } = await import("../src/searchcopy.js");
  for (const [p, n] of Object.entries(SERVICE_NAMES)) { assert.ok(n.length <= 32 && /^[\x20-\x7E]+$/.test(n), p); assert.ok(DISCOVERY[p], p); assert.equal(DISCOVERY[p].serviceName, n, p); }
  for (const p of [...Object.keys(SEARCH_COPY), ...Object.keys(ALIASES)]) assert.ok(SERVICE_NAMES[p], "missing serviceName " + p);
  const ENV = { BEGGAR_DEMAND_TESTS_ENABLED: "true", X402_MODE: "mainnet", X402_MAINNET_ALLOWED: "true", X402_PAY_TO: "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7", X402_PRICE_USD: "0.02", X402_FACILITATOR_URL: "https://fac.test", OPERATOR_NAME: "Beggar Bot" };
  for (const [path, name] of [["/v1/gas-price", "Gas Price"], ["/v1/weather/forecast", "Weather Forecast"], ["/v1/crypto/price", "Crypto Price"]]) {
    const r = await handle(new Request("https://x.dev" + path), ENV); assert.equal(r.status, 402);
    const v2 = JSON.parse(Buffer.from(r.headers.get("PAYMENT-REQUIRED"), "base64").toString());
    assert.equal(v2.resource.serviceName, name); assert.equal(v2.accepts[0].amount, "20000");
    const v1 = await r.json(); assert.equal(v1.serviceName, name);
  }
});
test("security/pure-compute routes + buyer aliases are CDP-settled (v0.3.9)", async () => {
  const fs = await import("node:fs");
  const list = fs.readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8").match(/X402_CDP_ROUTES = "([^"]+)"/)[1];
  const ENV = { X402_MODE: "mainnet", X402_MAINNET_ALLOWED: "true", X402_PAY_TO: "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7", X402_PRICE_USD: "0.02", X402_FACILITATOR_URL: "https://fac.test", X402_CDP_ROUTES: list, CDP_API_KEY_ID: "k", CDP_API_KEY_SECRET: "s" };
  const L = list.split(","); assert.equal(new Set(L).size, L.length);
  for (const p of ["/v1/contractrisk", "/v1/sigrecover", "/v1/abidecode", "/v1/honeypot-check", "/v1/token-security", "/v1/signature/recover", "/v1/abi/decode"]) assert.ok(paidConfig(ENV, p).cdp, p);
  for (const p of Object.keys(ALIASES)) assert.ok(paidConfig(ENV, p).cdp, "alias not CDP " + p);
});
test("hyphen buyer-phrase aliases (v0.3.10) are CDP-settled with exact-phrase serviceName", async () => {
  const fs = await import("node:fs");
  const list = fs.readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8").match(/X402_CDP_ROUTES = "([^"]+)"/)[1];
  const ENV = { X402_MODE: "mainnet", X402_MAINNET_ALLOWED: "true", X402_PAY_TO: "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7", X402_PRICE_USD: "0.02", X402_FACILITATOR_URL: "https://fac.test", X402_CDP_ROUTES: list, CDP_API_KEY_ID: "k", CDP_API_KEY_SECRET: "s" };
  const { SERVICE_NAMES } = await import("../src/searchcopy.js");
  const want = { "/v1/crypto-price": "Crypto Price", "/v1/wallet-balance": "Wallet Balance", "/v1/gas/price": "Gas Price", "/v1/wallet-portfolio": "Wallet Portfolio", "/v1/web-fetch": "Web Fetch", "/v1/crypto-news": "Crypto News", "/v1/weather-forecast": "Weather Forecast", "/v1/token-info": "Token Info", "/v1/payment-header": "Payment Header", "/v1/gas-fee": "Gas Fee", "/v1/native-balance": "Native Balance", "/v1/url-to-markdown": "URL to Markdown" };
  for (const [p, n] of Object.entries(want)) { assert.ok(ALIASES[p], p); assert.equal(SERVICE_NAMES[p], n); assert.ok(paidConfig(ENV, p).cdp, p); }
});
test("PayAPI-submitted aliases lead with their own phrase; sigrecover Bazaar example is a real matching signature (v0.3.12)", async () => {
  const { ALIAS_COPY, SERVICE_NAMES } = await import("../src/searchcopy.js");
  for (const [p, d] of Object.entries(ALIAS_COPY)) { assert.ok(ALIASES[p], p); assert.ok(DISCOVERY[p].description.startsWith(d), p); assert.ok(DISCOVERY[p].description.toLowerCase().startsWith(SERVICE_NAMES[p].toLowerCase().replace(" check", "")), p); }
  assert.ok(DISCOVERY["/v1/fetch"].description.startsWith(SEARCH_COPY["/v1/fetch"].d)); // canonical copy untouched
  const { sigrecover } = await import("../src/sig.js"); const { EXAMPLES } = await import("../src/x402.js");
  const ex = EXAMPLES?.["/v1/sigrecover"]; if (ex) { const o = await sigrecover(ex); assert.equal(o.status, 200); assert.equal(o.body.matches, true); }
  const r = await handle(new Request("https://w.test/v1/signature/recover?signature=0x7efdd023ec2f8769b3fb4e987ff4126a504ba641a7f9e62150cfe2f9866783040b40b68e8ad4f31a6984482ee8f6a80b1eac3cfe9c1bcb84abdaa6c26cc211211c&message=hello&expected=0xCD2a3d9F938E13CD947Ec05AbC7FE734Df8DD826"), { BEGGAR_DEMAND_TESTS_ENABLED: "true" });
  assert.equal(r.status, 200); assert.equal((await r.json()).matches, true);
});
test("buyer-phrase aliases for remaining missed queries (v0.3.14) are CDP-settled with exact-phrase serviceName", async () => {
  const fs = await import("node:fs");
  const list = fs.readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8").match(/X402_CDP_ROUTES = "([^"]+)"/)[1];
  const ENV = { X402_MODE: "mainnet", X402_MAINNET_ALLOWED: "true", X402_PAY_TO: "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7", X402_PRICE_USD: "0.02", X402_FACILITATOR_URL: "https://fac.test", X402_CDP_ROUTES: list, CDP_API_KEY_ID: "k", CDP_API_KEY_SECRET: "s" };
  const { SERVICE_NAMES, ALIASES, ALIAS_COPY } = await import("../src/searchcopy.js");
  const want = { "/v1/ens-lookup": "ENS Lookup", "/v1/ens/lookup": "ENS Lookup", "/v1/nft-owner": "NFT Owner", "/v1/stablecoin-price": "Stablecoin Price" };
  for (const [p, n] of Object.entries(want)) {
    assert.equal(ALIASES[p], p === "/v1/stablecoin-price" ? "/v1/stablepeg" : p.includes("ens") ? "/v1/ens" : "/v1/nftmeta", p);
    assert.equal(SERVICE_NAMES[p], n);
    assert.ok(paidConfig(ENV, p).cdp, p);
    assert.ok(ALIAS_COPY[p], p);
    assert.ok(DISCOVERY[p].description.startsWith(ALIAS_COPY[p]), p);
  }
  const r = await handle(new Request("https://x.dev/v1/ens-lookup"), { BEGGAR_DEMAND_TESTS_ENABLED: "true", X402_MODE: "mainnet", X402_MAINNET_ALLOWED: "true", X402_PAY_TO: "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7", X402_PRICE_USD: "0.02", X402_FACILITATOR_URL: "https://fac.test", OPERATOR_NAME: "Beggar Bot" });
  assert.equal(r.status, 402);
  const v2 = JSON.parse(Buffer.from(r.headers.get("PAYMENT-REQUIRED"), "base64").toString());
  assert.equal(v2.resource.serviceName, "ENS Lookup");
  assert.equal((await r.json()).serviceName, "ENS Lookup");
});
test("every alias inherits its canonical route's buyer-phrase tags, never generic beggar-bot tags (v0.3.16)", async () => {
  await import("../src/manifests.js");
  for (const [a, c] of Object.entries(ALIASES)) {
    if (!DISCOVERY[c]) continue;
    assert.ok(DISCOVERY[a], a);
    assert.notEqual(DISCOVERY[a].tags?.[0], "beggar-bot", a);
    assert.deepEqual(DISCOVERY[a].tags, DISCOVERY[c].tags, a);
  }
  assert.deepEqual(DISCOVERY["/v1/signature/recover"].tags, SEARCH_COPY["/v1/sigrecover"].t.slice(0, 5));
  assert.deepEqual(DISCOVERY["/v1/abi/decode"].tags, SEARCH_COPY["/v1/abidecode"].t.slice(0, 5));
});
