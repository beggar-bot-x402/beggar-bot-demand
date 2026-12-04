// Search-friendly copy for the routes that match proven x402 buyer demand (see docs SPARE_COMPUTE_2026-11-16 and PROMINENCE_2026-11-22).
// Lead with the exact phrases buyer agents type into CDP Bazaar ("token price", "wallet balance", "gas price", "web fetch"...).
// Overrides description + replaces tags in DISCOVERY (402 + Bazaar), the catalog (openapi / llms.txt / .well-known) and MCP tool descriptions.
// Behaviour and price are unchanged. Tags are the 5 buyer-query phrases only (Bazaar cap is 5; printable ASCII, <=32 chars).
const PAYNOTE = " Payment settles only after a successful (2xx) response; input errors are never charged.";
export const SEARCH_COPY = {
  "/v1/tokenprice": { d: "Token price and crypto price API: live USD token price for ETH, BTC, USDC, AERO, DEGEN, cbBTC, VIRTUAL or a contract address on Base or Ethereum. Pass tokens=ETH or symbol=ETH (up to 4). Read from on-chain DEX pools (Uniswap v3, Aerodrome) with pool liquidity, cross-pool spread and a confidence flag. No API key.", t: ["token price", "crypto price", "token price usd", "eth price", "price api"] },
  "/v1/portfolio": { d: "Wallet portfolio and wallet balance API: give a Base wallet address, get native ETH plus token balances of 24 top Base tokens (USDC, USDT, DAI, WETH, cbBTC, AERO, VIRTUAL) and any extra tokens you list, each priced in USD on-chain, with total portfolio value (total_value_usd), the top holdings sorted by value, and account type. Base default (not a multi-chain scan).", t: ["wallet balance", "wallet portfolio", "token balances", "holdings", "net worth"] },
  "/v1/erc20balances": { d: "ERC-20 balance and wallet token balances API: give up to 25 wallet addresses and up to 25 ERC-20 token contracts, get every token balance (USDC, USDT or any token) plus native balance, with symbol, decimals, formatted amounts (balance) and per-token totals in one call. Multi-chain EVM, keyless.", t: ["erc20 balance", "wallet balance", "token balance", "usdc balance", "wallet token balances"] },
  "/v1/nativebalances": { d: "Wallet balance and native balance API (ETH balance / gas balance check): give up to 10 wallet addresses, get ETH/POL balance, USD value, tx count and active chains across Ethereum, Base, Optimism, Arbitrum and Polygon in one call. Check gas before sending. Current balance lookup.", t: ["wallet balance", "native balance", "eth balance", "gas balance", "current balance"] },
  "/v1/fetch": { d: "Web fetch and fetch url API: give any public URL, get the web page as clean LLM-ready markdown with title, word count, links and publish date (URL to markdown / web page fetch). Read articles, docs and web pages without a browser. SSRF-safe, honours robots.txt, 1 MB / 8 s caps.", t: ["web fetch", "fetch url", "url to markdown", "web page fetch", "read webpage"] },
  "/v1/gasfee": { d: "Gas price and gas fee API for Base, Ethereum, Optimism, Arbitrum and Polygon: current gas price in gwei, next base fee, slow/standard/fast EIP-1559 maxFeePerGas + priority fee, congestion and trend, and the USD cost of a native transfer, USDC payment, swap or approve before you send. Pass chain=base or network=base.", t: ["gas price", "gas fee", "gwei", "transaction cost", "eip-1559"] },
  "/v1/perpfunding": { d: "Perp funding rate API (Hyperliquid perpetual futures): hourly and APR funding rates, open interest, premium, 24h volume and change, long/short bias for BTC, ETH, SOL and every listed perp; filter by coins, sort by OI, funding, negative funding or volume.", t: ["funding rate", "perp funding rate", "perpetual futures", "open interest", "hyperliquid"] },
  "/v1/txsummary": { d: "Decode transaction API: give a tx hash on Base, Ethereum, Optimism, Arbitrum or Polygon, get transaction status, decoded method, fee, every ERC-20/NFT transfer and approval, net token flows per address and a one-line plain-English headline. Transaction explainer / tx lookup / decode tx.", t: ["decode transaction", "decode tx", "transaction explainer", "tx lookup", "token transfers"] },
  "/v1/txstatus": { d: "Transaction status API: did my transaction or payment land? Give a tx hash on Base, Ethereum, Optimism, Arbitrum or Polygon, get success / reverted / pending / replaced / not found, confirmations, fee paid and whether it is final; or give an address to detect a stuck transaction. Tx status check.", t: ["transaction status", "tx status", "confirmations", "payment landed", "stuck transaction"] },
  "/v1/tokeninfo": { d: "Token info and token metadata API: give up to 20 ERC-20 contract addresses (tokens= or token=), get name, symbol, decimals, total supply, explorer URL, optional holder balance and spam / impersonation / clone flags with an ok|review|suspicious verdict. ERC-20 info / contract lookup. Base default; other EVM chains.", t: ["token info", "token metadata", "erc20 info", "token safety", "contract lookup"] },
  "/v1/ens": { d: "ENS resolve and ENS lookup API: resolve a .eth name (vitalik.eth) to its address, or an address to its verified primary ENS name (reverse ENS / name to address), with owner, resolver, url and contenthash records plus homoglyph / zero-width spoofing flags.", t: ["ens resolve", "ens lookup", "reverse ens", "name to address", "eth name"] },
  "/v1/basename": { d: "Basename resolve API (Base names, *.base.eth): resolve a Basename to its address, or an address to its verified primary Basename (reverse lookup / name resolve), with owner, resolver, avatar, url and twitter records.", t: ["basename resolve", "basename", "base name", "name resolve", "reverse lookup"] },
  "/v1/stablepeg": { d: "Stablecoin peg monitor and stablecoin price API: live price and $1 peg deviation for USDT, USDC, DAI, USDe and other USD stablecoins, with depeg flag, mechanism, circulating supply and 1d/7d supply change; filter by symbols.", t: ["stablecoin peg", "stablecoin price", "depeg", "usdt", "usdc"] },
  "/v1/cryptonews": { d: "Crypto news today: the latest crypto headlines and bitcoin news from nine outlets (CoinDesk, Cointelegraph, Decrypt, The Block, CryptoSlate, The Defiant, CryptoPotato, NewsBTC, Bitcoinist), merged and deduped, each with title, source, link and publish time; filter by keyword or ticker (BTC, ETH, SOL) and time window, newest first. Crypto market news API.", t: ["crypto news", "bitcoin news", "headlines", "market news", "news"] },
  "/v1/weather": { d: "Weather forecast API: current weather and up to 16-day forecast for any city or lat/lon - temperature, feels-like, humidity, wind, rain chance, UV, sunrise/sunset; metric or imperial. Open-Meteo data. City weather.", t: ["weather forecast", "current weather", "weather", "temperature", "city weather"] },
  "/v1/addrprofile": { d: "Address check API before you pay or send: is this wallet address a wallet (EOA), smart contract, proxy, Safe or EIP-7702 account; nonce, ETH and USDC balance, known labels and a 0-100 risk score with reasons. Wallet screening / address risk. Base default; Ethereum, Optimism, Arbitrum, Polygon.", t: ["address check", "wallet screening", "is contract", "address risk", "before you pay"] },
  "/v1/usdcamount": { d: "USDC amount converter for x402 payments: dollars <-> atomic units (6 decimals) with precision guard, x402 amount strings, the native USDC contract address, EIP-55 checksum and EIP-712 domain per chain (Base, Base Sepolia, Ethereum, Arbitrum, Optimism, Polygon, Avalanche, Solana).", t: ["usdc amount", "usdc", "x402", "amount converter", "atomic units"] },
  "/v1/paymentheader": { d: "Payment header decoder and x402 payment header debugger: paste an X-PAYMENT (v1) or PAYMENT-SIGNATURE (v2) header, get the decoded payload, recovered EIP-3009 signer, time-window check and a field-by-field match against the 402 requirements - find out why a payment was rejected. Pure compute.", t: ["payment header", "x402", "decode", "debug payment", "eip-3009"] },
  "/v1/nftmeta": { d: "NFT metadata API: NFT metadata for one ERC-721 or ERC-1155 token id on Base, Ethereum, Optimism, Arbitrum or Polygon - the token URI (tokenURI) and the JSON it points to (name, description, image, attributes), fetched from ipfs://, ar://, https or data: URIs, plus the NFT owner, royalty and spam / missing-metadata flags.", t: ["nft metadata", "nft owner", "nft", "token uri", "erc721"] },
  "/v1/abidecode": { d: "Decode transaction and contract ABI / calldata decoder API: paste transaction input data, get the decoded function name and arguments - auto-detects common ERC-20, NFT, Uniswap, permit, USDC EIP-3009 and Multicall selectors, or uses your ABI / signature; flags unlimited approvals. Pure compute. ABI decode / function selector.", t: ["decode transaction", "decode calldata", "abi decode", "function selector", "contract abi"] },
  "/v1/sigrecover": { d: "Verify signature and signature recovery API: recover the signer address of an Ethereum signature - personal_sign / EIP-191 messages, EIP-712 typed data (Permit, Permit2, orders) or a raw hash - and check it matches the expected address. Pure compute. ecrecover.", t: ["verify signature", "signature recover", "signature recovery", "eip-712", "ecrecover"] },
  "/v1/contractrisk": { d: "Honeypot check and token security API before you buy or approve: rug-pull / contract risk scan - owner mint, blacklist, pause, changeable fees, max-tx, proxy upgradeability, renounced ownership - with a risk score and token safety verdict. Base, Ethereum, Optimism, Arbitrum, Polygon.", t: ["honeypot check", "token security", "rug check", "contract risk", "token safety"] },
  "/v1/verify": { d: "USDC payment verification API: did a USDC payment from payer to payee for an exact amount land on Base (or Base Sepolia)? Returns the matching on-chain transfer for your invoice. Verify payment.", t: ["payment verification", "usdc", "verify payment", "invoice", "base"] },
};
// Bazaar serviceName per route (highest-weight search field, <=32 printable ASCII). Was "Beggar Bot" on every route,
// which matches no buyer query. Lead with the exact phrase agents type; aliases get their own wording. Behaviour/price unchanged.
export const SERVICE_NAMES = {
  "/v1/tokenprice": "Token Price", "/v1/token-price": "Token Price", "/v1/crypto/price": "Crypto Price", "/v1/price/token": "Token Price USD",
  "/v1/portfolio": "Wallet Portfolio", "/v1/wallet/portfolio": "Wallet Portfolio", "/v1/current-balance": "Current Wallet Balance",
  "/v1/erc20balances": "ERC20 Token Balance", "/v1/wallet/token-balances": "Wallet Token Balances", "/v1/erc20-balance": "ERC20 Balance",
  "/v1/nativebalances": "Wallet Balance", "/v1/wallet/balance": "Wallet Balance",
  "/v1/fetch": "Fetch URL", "/v1/web/fetch": "Web Fetch",
  "/v1/gasfee": "Gas Fee", "/v1/gas-price": "Gas Price",
  "/v1/perpfunding": "Perp Funding Rate", "/v1/perp/funding-rate": "Funding Rate",
  "/v1/txsummary": "Decode Transaction", "/v1/tx/decode": "Decode Transaction", "/v1/decode/tx": "Decode Tx",
  "/v1/txstatus": "Transaction Status", "/v1/tx/status": "Transaction Status", "/v1/tx-status": "Tx Status Check",
  "/v1/tokeninfo": "Token Info", "/v1/token/info": "Token Info",
  "/v1/ens": "ENS Resolve", "/v1/ens/resolve": "ENS Resolve",
  "/v1/basename": "Basename Resolve", "/v1/basename/resolve": "Basename Resolve",
  "/v1/stablepeg": "Stablecoin Peg", "/v1/stablecoin/peg": "Stablecoin Peg",
  "/v1/cryptonews": "Crypto News", "/v1/crypto/news": "Crypto News",
  "/v1/weather": "Weather Forecast", "/v1/weather/forecast": "Weather Forecast", "/v1/weather/current": "Current Weather",
  "/v1/addrprofile": "Address Check", "/v1/address/check": "Address Check",
  "/v1/usdcamount": "USDC Amount Converter", "/v1/paymentheader": "x402 Payment Header Decoder", "/v1/nftmeta": "NFT Metadata", "/v1/nft-metadata": "NFT Metadata",
  "/v1/abidecode": "ABI Decode Calldata", "/v1/sigrecover": "Signature Recover", "/v1/contractrisk": "Honeypot Check", "/v1/verify": "USDC Payment Verification",
  "/v1/honeypot-check": "Honeypot Check", "/v1/token-security": "Token Security Check", "/v1/signature/recover": "Signature Recover", "/v1/abi/decode": "ABI Decode",
  // 23 Nov 22:10 run: exact-phrase names for the standard queries we still miss (old rows stuck on "Beggar Bot").
  "/v1/crypto-price": "Crypto Price", "/v1/wallet-balance": "Wallet Balance", "/v1/gas/price": "Gas Price", "/v1/wallet-portfolio": "Wallet Portfolio",
  "/v1/web-fetch": "Web Fetch", "/v1/crypto-news": "Crypto News", "/v1/weather-forecast": "Weather Forecast", "/v1/token-info": "Token Info",
  "/v1/payment-header": "Payment Header", "/v1/gas-fee": "Gas Fee", "/v1/native-balance": "Native Balance", "/v1/url-to-markdown": "URL to Markdown",
  // 26 Nov: exact-phrase names for the remaining standard/wider misses (ens lookup, nft owner, stablecoin price) plus /v1/wallet/portfolio already named.
  "/v1/ens-lookup": "ENS Lookup", "/v1/ens/lookup": "ENS Lookup", "/v1/nft-owner": "NFT Owner", "/v1/stablecoin-price": "Stablecoin Price",
};
// Alias-specific description lead (24 Nov 22:10 run): the 16 PayAPI-submitted aliases get listed on Bazaar by PayAPI's canary payment, which snapshots
// this description. Where the alias phrase was not the lead of the shared canonical copy, lead with it (description = 2x search weight). Same handler/price.
export const ALIAS_COPY = {
  "/v1/url-to-markdown": "URL to markdown API: give any public URL, get the web page as clean LLM-ready markdown with title, word count, links and publish date (web fetch / fetch url / web page fetch). Read articles, docs and web pages without a browser. SSRF-safe, honours robots.txt, 1 MB / 8 s caps.",
  "/v1/native-balance": "Native balance API (ETH balance / wallet balance / gas balance check): give up to 10 wallet addresses, get ETH/POL balance, USD value, tx count and active chains across Ethereum, Base, Optimism, Arbitrum and Polygon in one call. Check gas before sending.",
  "/v1/token-security": "Token security check and honeypot check API before you buy or approve: rug-pull / contract risk scan - owner mint, blacklist, pause, changeable fees, max-tx, proxy upgradeability, renounced ownership - with a risk score and token safety verdict. Base, Ethereum, Optimism, Arbitrum, Polygon.",
  "/v1/signature/recover": "Signature recover and verify signature API: recover the signer address of an Ethereum signature - personal_sign / EIP-191 messages, EIP-712 typed data (Permit, Permit2, orders) or a raw hash - and check it matches the expected address. Pure compute. ecrecover / signature recovery.",
  "/v1/abi/decode": "ABI decode and calldata decoder API: paste transaction input data, get the decoded function name and arguments - auto-detects common ERC-20, NFT, Uniswap, permit, USDC EIP-3009 and Multicall selectors, or uses your ABI / signature; flags unlimited approvals. Pure compute. Decode transaction input / function selector.",
  "/v1/crypto-price": "Crypto price and token price API: live USD crypto price for ETH, BTC, USDC, AERO, DEGEN, cbBTC, VIRTUAL or a contract address on Base or Ethereum. Pass tokens=ETH or symbol=ETH (up to 4). Read from on-chain DEX pools (Uniswap v3, Aerodrome) with pool liquidity, cross-pool spread and a confidence flag. No API key.",
  "/v1/gas-fee": "Gas fee and gas price API for Base, Ethereum, Optimism, Arbitrum and Polygon: current gas fee and gas price in gwei, next base fee, slow/standard/fast EIP-1559 maxFeePerGas + priority fee, congestion and trend, and the USD cost of a native transfer, USDC payment, swap or approve before you send. Pass chain=base or network=base.",
  "/v1/wallet/portfolio": "Wallet portfolio and wallet balance API: give a Base wallet address, get native ETH plus token balances of 24 top Base tokens (USDC, USDT, DAI, WETH, cbBTC, AERO, VIRTUAL) and any extra tokens you list, each priced in USD on-chain, with total portfolio value (total_value_usd), the top holdings sorted by value, and account type. Base default (not a multi-chain scan).",
  "/v1/ens-lookup": "ENS lookup and ENS resolve API: resolve a .eth name (vitalik.eth) to its address, or an address to its verified primary ENS name (reverse ENS / name to address), with owner, resolver, url and contenthash records plus homoglyph / zero-width spoofing flags.",
  "/v1/ens/lookup": "ENS lookup and ENS resolve API: resolve a .eth name (vitalik.eth) to its address, or an address to its verified primary ENS name (reverse ENS / name to address), with owner, resolver, url and contenthash records plus homoglyph / zero-width spoofing flags.",
  "/v1/nft-metadata": "NFT metadata API: get NFT metadata for one ERC-721 or ERC-1155 token id on Base, Ethereum, Optimism, Arbitrum or Polygon - the token URI (tokenURI) and the JSON it points to (name, description, image, attributes), fetched from ipfs://, ar://, https or data: URIs, plus the current NFT owner, royalty and spam / missing-metadata flags. NFT metadata lookup / token metadata.",
  "/v1/nft-owner": "NFT owner API: who owns this NFT? Give an NFT contract and token id on Base, Ethereum or other EVM chains, get the wallet that holds it right now (ERC-721 ownerOf; ERC-1155 detected) plus NFT metadata - name, image, attributes, tokenURI (IPFS/Arweave resolved), royalty and spam / missing-metadata flags. NFT owner lookup / owner of an NFT.",
  "/v1/stablecoin-price": "Stablecoin price and stablecoin peg API: live price and $1 peg deviation for USDT, USDC, DAI, USDe and other USD stablecoins, with depeg flag, mechanism, circulating supply and 1d/7d supply change; filter by symbols. Depeg monitor.",
};
export function applyAliasCopy(table) { for (const [p, d] of Object.entries(ALIAS_COPY)) if (table[p]) table[p] = { ...table[p], description: d + PAYNOTE }; return table; }
export function applyServiceNames(table) { for (const [p, n] of Object.entries(SERVICE_NAMES)) if (table[p]) table[p].serviceName = n; return applyAliasCopy(table); }
export function searchDescription(path) { const c = SEARCH_COPY[path]; return c ? c.d + PAYNOTE : null; }
export function applySearchCopy(table, { tags = true } = {}) {
  for (const [p, c] of Object.entries(SEARCH_COPY)) {
    const e = table[p]; if (!e) continue;
    e.description = c.d + PAYNOTE;
    if (tags && Array.isArray(e.tags)) e.tags = [...new Set(c.t)].slice(0, 5);
    else if (tags) e.tags = [...new Set(c.t)].slice(0, 5);
  }
  return table;
}
export const HEADLINE = "Pay-per-call data APIs for AI agents, $0.02 USDC per call via x402 on Base (no API key, no signup): crypto token prices, wallet balances & portfolios, gas prices, transaction decode & status, ENS / Basenames resolve, token info & address checks, web page fetch to markdown, crypto news, weather, perp funding rates, stablecoin pegs, x402 payment tools — 600+ endpoints.";

// Plain-word URL aliases (Greg t213u): same handler, price, metadata; separate resource URL so search/routers match the path.
export const ALIASES = {
  "/v1/token-price": "/v1/tokenprice", "/v1/gas-price": "/v1/gasfee", "/v1/wallet/token-balances": "/v1/erc20balances", "/v1/web/fetch": "/v1/fetch",
  "/v1/wallet/portfolio": "/v1/portfolio", "/v1/wallet/balance": "/v1/nativebalances", "/v1/tx/decode": "/v1/txsummary", "/v1/tx/status": "/v1/txstatus",
  "/v1/token/info": "/v1/tokeninfo", "/v1/ens/resolve": "/v1/ens", "/v1/basename/resolve": "/v1/basename", "/v1/perp/funding-rate": "/v1/perpfunding",
  "/v1/stablecoin/peg": "/v1/stablepeg", "/v1/crypto/news": "/v1/cryptonews", "/v1/weather/forecast": "/v1/weather", "/v1/address/check": "/v1/addrprofile",
  // Extra path aliases matching how high-demand Bazaar routes are written (Greg t221u). Same handler/price/metadata; CDP-settled when the canonical route is.
  "/v1/crypto/price": "/v1/tokenprice", "/v1/price/token": "/v1/tokenprice", "/v1/weather/current": "/v1/weather", "/v1/tx-status": "/v1/txstatus",
  "/v1/decode/tx": "/v1/txsummary", "/v1/erc20-balance": "/v1/erc20balances", "/v1/current-balance": "/v1/portfolio", "/v1/nft-metadata": "/v1/nftmeta",
  // Buyer-phrase aliases for security/pure-compute routes now CDP-settled (22-23 Nov Bazaar runs).
  "/v1/honeypot-check": "/v1/contractrisk", "/v1/token-security": "/v1/contractrisk", "/v1/signature/recover": "/v1/sigrecover", "/v1/abi/decode": "/v1/abidecode",
  // Hyphen-style buyer-phrase aliases (23 Nov 22:10 run): buyer-phrase serviceName rows rank #1-#6 vs stale "Beggar Bot" rows. Same handler/price.
  "/v1/crypto-price": "/v1/tokenprice", "/v1/wallet-balance": "/v1/nativebalances", "/v1/gas/price": "/v1/gasfee", "/v1/wallet-portfolio": "/v1/portfolio",
  "/v1/web-fetch": "/v1/fetch", "/v1/crypto-news": "/v1/cryptonews", "/v1/weather-forecast": "/v1/weather", "/v1/token-info": "/v1/tokeninfo",
  "/v1/payment-header": "/v1/paymentheader", "/v1/gas-fee": "/v1/gasfee", "/v1/native-balance": "/v1/nativebalances", "/v1/url-to-markdown": "/v1/fetch",
  // 26 Nov: buyer-phrase aliases for the remaining missed queries (same handler/price; CDP-settled with the canonical).
  "/v1/ens-lookup": "/v1/ens", "/v1/ens/lookup": "/v1/ens", "/v1/nft-owner": "/v1/nftmeta", "/v1/stablecoin-price": "/v1/stablepeg",
};
export const canonical = (p) => ALIASES[p] || p;
export function addAliases(table, clone = (v) => ({ ...v })) { for (const [a, c] of Object.entries(ALIASES)) if (table[c] && !table[a]) table[a] = clone(table[c]); return table; }
