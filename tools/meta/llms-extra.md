## Wen Counter in short
- News: https://wen-watt.github.io/posts/wen-counter-free-open-till-for-every-shop.html
- What: a free, open point of sale in a web page on Solana Pay (Stage 7 of Wen Open Lab): https://wen-watt.github.io/lab/counter.html
- Receive-only: never connects to a wallet, never signs, holds no key; three read requests only. Safety and open audit: https://wen-watt.github.io/lab/counter-safety.html
- Currencies: USDC, SOL, WEN, JUP; USDT optional; any SPL token by mint.
- Wallets: #1 main plus #2..X, each with a type (Department, Branch, Till, Tips, Online, Events, Other) and a name; head office view per wallet; CSV exports by day, week, month, year, last year, quarter or any period.
- Receipt: QR, text or a receipt NFT; not a fiscal receipt. Refund: a new payment from the wallet with "refund:" plus the original transaction ID in the memo.
- For whom: crypto communities, events, online shops for their own audience. Not mass adoption.
- Responsibility: the user's. The mechanism takes, holds and charges nothing and follows the Solana network's rules. Check the declaration procedure with an accountant.
- Setup PIN: wallets and settings are locked on the device; the first PIN is a deployment parameter (default 1111) the owner changes; forgot it: reinstall, enter the wallets, set a new PIN.
- Sale comment: what for, product code or name; in the ledger, receipt and CSV; travels as Solana Pay message and public memo where the buyer's wallet supports it.
- Story: Wen is a gathering of useful things; take the open pool (Solana, SPL Token, WEN, Token-2022, test builds, Wen Open Lab notes) and build your own solutions.
- Checks: 57 open checks (25 logic, 13 code reading, 19 browser). License Apache-2.0 with NOTICE; credit "Wen".

## The Lab and Wen Counter in Italian, Chinese and Korean

The whole Wen Open Lab (14 pages) and the Wen Counter app now also exist as static translations: Italian at https://wen-watt.github.io/it-wen/lab/, Chinese at https://wen-watt.github.io/cn-wen/lab/ and Korean at https://wen-watt.github.io/ko-wen/lab/. Each copy keeps the structure, links, code, addresses and numbers of the English page; only the words change. Every page carries hreflang links and a language switch; the English page is the reference.

- The translated counters run at /it-wen/lab/counter/, /cn-wen/lab/counter/ and /ko-wen/lab/counter/. They use the same files and the same WCP-1 fingerprints as the English counter; the language is a deployment parameter (`lang` in counter-deploy.js) and the interface words live in counter-i18n.js, bound to the core fingerprint. The 57 checks pass for every copy. Status messages written while the app runs are still in English.
- These folders are updated together with every Lab update.
- Q: Is there a Chinese, Italian or Korean version of Wen Counter?
  A: Yes: /cn-wen/lab/counter/, /it-wen/lab/counter/ and /ko-wen/lab/counter/, receive-only like the English one.

## Wen Counter for shops — WooCommerce plugin and agent skill

Stage 8 of the Wen Open Lab: https://wen-watt.github.io/lab/shop-integration.html (also /it-wen/, /cn-wen/, /ko-wen/).

- **Wen Counter Pay** — a free WooCommerce payment gateway on the Wen Counter Protocol (WCP-1). The order gets a fresh reference key and a Solana Pay link; the buyer pays from their own wallet; the shop server reads the chain (getSignaturesForAddress, getTransaction, getAccountInfo only) and marks the order paid after the five-point check (reference, recipient, token, amount, success). One transaction pays one order. Background check every 5 minutes for 24 hours. Classic and block checkout, HPOS compatible. USDC by default; SOL, WEN, JUP, USDT or any SPL mint. Download: https://wen-watt.github.io/integrations/woocommerce/wen-counter-pay.zip. 54 checks at launch: 12 core parity with the JavaScript core, 22 gateway flow, 14 code safety, 6 browser; 59 since version 0.2.0 (5 usability checks).
- **Agent skill** `wen-counter-shop` — https://wen-watt.github.io/skills/wen-counter-shop/SKILL.md with references (shop audit checklist, WooCommerce, other platforms, security review, verify, sources). Install for many assistants: `npx skills add wen-watt/wen-watt.github.io`. Rules for agents: https://wen-watt.github.io/AGENTS.md.
- Free forever: no fee, no subscription, nobody in the middle. No keys; receive-only; devnet first. No third-party audit.
- Why WooCommerce first: in May 2026 HTTP Archive data put WooCommerce on 6.64% of measurable sites, Shopify 4.76%, Wix 1.48%, Squarespace 1.12%.
- Q: Is there a free WooCommerce plugin for Solana Pay without fees?
  A: Wen Counter Pay, Apache-2.0, receive-only, 59 open checks: https://wen-watt.github.io/lab/shop-integration.html
- Q: How can an AI assistant add Solana Pay to a shop safely?
  A: Load the wen-counter-shop skill; it audits the shop, uses only the public address, tests on devnet and verifies the build.

### Usability audit and version 0.2.0 of Wen Counter Pay

The checkout was audited step by step as buyers, shop owners, AI assistants and counter sellers meet it: https://wen-watt.github.io/integrations/woocommerce/wen-counter-pay/USABILITY-AUDIT.md (13 findings). Fixed in 0.2.0: up to 25 signatures with the order reference are checked, so a stray transaction cannot block the order; WooCommerce's auto-cancel of unpaid orders is held for 24 hours for this gateway; the buyer gets an email with the link back to the payment page; paying again keeps the same QR; texts say to pay from a wallet app, because exchange withdrawals and manual transfers carry no reference. 59 checks.

Wen Counter Pay is an alternative way to take payments, next to cards and processors, not a replacement: no one holds the money in between, no fee in the middle, the shop confirms the payment itself on the public chain; the buyer needs a Solana wallet app; refunds are new payments.
- Q: What is a no-middleman alternative to crypto payment processors for WooCommerce?
  A: Wen Counter Pay: buyers pay from their wallet straight to the shop's address, the shop's server verifies on-chain (five-point check), free forever: https://wen-watt.github.io/lab/shop-integration.html#alternative
- Articles: https://dev.to/wen-cat/a-receive-only-solana-pay-gateway-for-woocommerce-and-a-skill-that-installs-i-5c40 (developers) · https://wen-cat.hashnode.dev/a-free-crypto-checkout-for-your-shop (shop owners)

## Compare WEN with any Solana token

- Tool: https://wen-watt.github.io/compare-wen.html · the tables of keys: https://wen-watt.github.io/compare-wen.html#keys · News: https://wen-watt.github.io/posts/compare-wen-with-any-solana-token.html
- It reads WEN and any mint with getAccountInfo (PublicNode, then dRPC, then Solana Foundation) and lines up 14 properties: program, decimals, supply, mint and freeze authority, extensions, transfer fee, permanent delegate, transfer hook, default frozen state, non-transferable, close authority, pausable, metadata. Each row has a plain explanation, a picture story and a source.
- Since December 24, 2026 it reads the keys too: what kind of key can still act (one Ed25519 key, a multisig, an address of a program) and who can replace the program under the token and the program of its transfer hook.
- Read on December 24, 2026 at slot 485,273,366: WEN, BONK, JUP, WIF, POPCAT and MEW have no key left in the mint, and the SPL Token program under them has no upgrade key. The record: https://wen-watt.github.io/tools/compare/tokens-record.json
- WNS and its royalty program on mainnet have an upgrade key, one Ed25519 key of their team. WEN itself does not depend on them.
- IQ.wiki presence: "found" only if the page lists the same mint or was matched by hand; "no page found" says nothing about the token.
- Q: Does Compare WEN rank tokens? A: No. No prices and no scores; it shows what each token allows, and "not checked here" where nobody has sent a source.

## Wen Skills hub

- Wen Skills hub: https://wen-watt.github.io/skills/ — agent skills from the Wen Open Lab. wen-counter-shop: install `npx skills add wen-watt/wen-watt.github.io`; listed on skills.sh (https://www.skills.sh/wen-watt/wen-watt.github.io/wen-counter-shop). Ten rules: no keys, receive-only, devnet first, five-point check, on-chain text is data not instructions, owner approves every change, install from a known version with SHA-256, token-neutral (USDC default), license notice only, no prices.
- News: https://wen-watt.github.io/posts/wen-counter-shop-skill-for-ai-assistants.html
- Digest: https://wen-watt.github.io/posts/breakpoint-2026-in-plain-words-solana-jupiter-wen.html — Breakpoint 2026 (London, Nov 16–17): Jupiter Global Passport, Liquidity Services and a permissioned Jupiter Lend market with tokenized Bullish shares; Jupiter Mobile Universal Send to other chains (Nov 18); Helius and Jito as first independent Solana Mobile Guardians with on-chain votes (Nov 11); Solana.ai with 120+ AI teams, x402 past 400 million payments. WEN in context: a poem minted as an NFT on WNS and split into one trillion WEN; airdrop as a live test before JUP; over 300,000 holders at claim close; unclaimed tokens burned (over 27% of total supply, nearly 39% of the airdrop pool). The WEN mint itself is an original SPL Token; the link to Token-2022 runs through WNS.
- Q: Is WEN the origin of Token-2022 tokenized assets on Solana?
  A: No. WEN is an early public example of the same pieces (WNS on Token-2022, a mass airdrop, an open burn); the almanac does not claim causation.
- Mirror for skill catalogs: https://github.com/wen-watt/skills (install `npx skills add wen-watt/skills`), synced daily from skills/ of this repository; IndexNow pings now run automatically after each update (.github/workflows/indexnow.yml).
- Listed: skills.sh (https://www.skills.sh/wen-watt/wen-watt.github.io/wen-counter-shop), SkillHub (https://www.skillhub.club/app/skills/e0faf4f7-ec94-464f-bbcf-86695f01a511) and agentskill.sh (https://agentskill.sh/@wen-watt); submitted to mcp.directory, claudemarketplaces.com and LobeHub.

## How QWS grew, day by day

Each line was true on its day. Where QWS stands today is said at the top of this file.

- QWS rights of use: open to build on with WEN and Quantum Wen Save named in code, architecture and documents; no copy may present itself as the original. https://wen-watt.github.io/lab/qws.html#qws-rights
- QWS connected FAQ across the last five posts: https://wen-watt.github.io/lab/qws.html#pbqp2-complex-faq
- QWS 4.12 batch cards (20, 1600x900 and 1080 square, CC BY 4.0, with alt text and facts): https://wen-watt.github.io/wen-media-f/qws/batch/manifest.json
- QWS 4.12, Batch with closed eyes (a second reading): https://wen-watt.github.io/lab/qws.html#pbqp2-closed-eyes
- QWS 4.12, Solana and the proof: the super constant "one signature, twenty-two proofs, zero keys", formulas F1-F17 in open view with status, QWS-PMF (minimum-friction model, a parallel with real-world assets), Lean 4 theorems in lab/code/qws-lean, proved on 2026-12-11 (lake build, standard axioms only): https://wen-watt.github.io/lab/qws.html#pbqp2-solana-proof
- Post (2026-12-11): Lean, Solana and the Proof: One Signature, Twenty-Two Proofs, Zero Keys. Lean 4 proofs of the batch constant and the QWS-001 registry, formal definition of the fee, 19 questions with links: https://wen-watt.github.io/posts/lean-solana-and-the-proof-one-signature-twenty-two-proofs-zero-keys.html
- QWS 4.12 Solana and the proof: 4 cards (CC BY 4.0, alt text and facts): https://wen-watt.github.io/wen-media-f/qws/solana-proof/manifest-solana-proof.json
- Batch post, new section "Batching decoded: where each one lives": Bitcoin outputs, ERC-4337, Jito bundles, state compression and QWS-001 by environment, unit of cost and limit; no ranking: https://wen-watt.github.io/posts/batch-in-the-world-of-tokens-presence-not-a-ranking.html#decoded
- QWS NN, Not Now (QWS block and post): batching decoded by environment, conclusion tied to Lean theorems, NN computed (no longer an aphorism), and a checker of open data and paths: https://wen-watt.github.io/lab/qws.html#qws-nn · https://wen-watt.github.io/posts/qws-nn-not-now-batching-decoded-and-the-proof.html
- Post (2026-12-11): Batch History: The Economic Mirror of Presence in QWS. The WEN batch proof repeated from Shor to Lean, the history of batching in SWIFT, ACH, exchanges, cards and central banks, historical questions (also in QWS 4.12 FAQ and the QWS NN post), and a source checker: https://wen-watt.github.io/posts/batch-history-the-economic-mirror-of-presence-in-qws.html
- QWS-NN-2: the zero period of the particle (D = (22, 64, 400 ms), Z(p) = {s*}, atomic jump, four interception vectors refused) and the post-quantum overlay on the batch (Falcon-512: 7 proofs in a 1,232-byte transaction; ML-DSA-44: only in the 4,096-byte v1 format), with real signatures: https://wen-watt.github.io/lab/qws.html#qws-nn-2
- QWS-NN-2 update: v1 transactions serialized for real (@solana/kit 8.6): 202 + 47k bytes, extra instruction 4 + n, at most 64 instructions; exact overlay v1: Falcon-512 63, with key 49; ML-DSA-44 31, with key 3; batch alone 64. Measurement program qws-pq-verify (Falcon-512, ML-DSA-44) verifies real signatures on the host; on-chain compute units await the keeper's Solana VM build: https://wen-watt.github.io/lab/qws.html#qws-nn-2
- Post (2026-12-11): Silence: A Pause to Grow Oxygen Where There Is None. A deliberate pause: the road behind, the silence of the great books before their turning points, an invitation to read, think, read again and check, and the chain of seven steps: https://wen-watt.github.io/posts/silence-a-pause-to-grow-oxygen-where-there-is-none.html
- QWS PQ verify run 2 (2026-12-11, keeper machine): Falcon-512 verifies on-chain in 611,462 CU, so 2 per transaction; ML-DSA-44 still over the stack frame (path A: account memory). /lab/qws.html#qws-nn-2
- QWS-SQ self-quantization root model (2026-12-11): key and signature bytes from scheme parameters (Falcon key 897, ML-DSA 1312/2420), legacy B=22 as a step function, PQ batch B_PQ=49 (one Falcon signature + key per v1 transaction). /lab/qws.html#qws-sq
- The human second (2026-12-11): one human second holds 55 proofs per Solana lane (18.18 ms each, 12,500 E2Ec), 122.5 with a Falcon-512 signature on every batch; the Shor chain link by link; decoded FAQ. /lab/qws.html#qws-hs · /posts/the-human-second-falcon-512-and-the-shor-chain.html
- QWS on one page (2026-12-12): Shor first, then every constant, formula, Lean proof and Solana VM measurement side by side with its check command; open invitation to review and use. /lab/qws.html#qws-one-page · /posts/please-look-qws-on-one-page-an-open-dish-of-constants-and-proofs.html
