# Wen Almanac — the open, fact-checked record of the Wen cat on Solana

[![Check WEN mint](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-mint.yml/badge.svg)](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-mint.yml) [![Check links](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-links.yml/badge.svg)](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-links.yml)

**Site:** https://wen-watt.github.io/ · **Gateway:** https://wen-crypto.com/

Wen began as a poem. Meow, co-founder of Jupiter, wrote "A Love Letter to Wen Bros"; it was minted as an NFT with WNS on Token-2022 and split into one trillion tokens on the original SPL Token program, airdropped to more than a million Solana wallets in January 2024, and grew into the **Wen New Standard (WNS)** — an open way to build NFTs on Token-2022. This repository is a community almanac of that story, kept as history and usefulness: no prices, no forecasts, no exchange links.

The one real WEN is the Solana mint `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`. Names and tickers can be copied; the address cannot.

## Verified provenance, rerunnable

Every Monday an open, read-only job ([`tools/check-wen-mint.mjs`](tools/check-wen-mint.mjs)) reads the WEN mint straight from Solana mainnet and posts the result with the slot it was read at. The first read (finalized slot 468049071, November 11, 2026): owner program **SPL Token** (`Tokenkeg…`, no extensions possible), **no transfer fee**, **mint and freeze authorities revoked**. The badge above shows the latest run; open it to see the summary, or run the job yourself from the Actions tab.

The provenance in one line: poem → one NFT on WNS (Token-2022) → 1T WEN on the original SPL Token. Full chain with a source for every link: [The verified chain](https://wen-watt.github.io/token-2022-wns-solana-wen.html#verified-chain) · [Connected roadmap](https://wen-watt.github.io/spl-solana-program-library-token-2022-wns.html#connected-roadmap).

## Quantum Wen Save: computed, run, proved

**One signature, twenty-two proofs, zero keys.** Each part of that line has its own open check.

| What | How it is shown | Check it yourself |
|---|---|---|
| **Zero keys.** WEN's mint and freeze authority are none | read from the chain on December 11, 2026 for WEN, BONK, POPCAT and WIF: all on the original SPL Token program, no keys | [`read-mints.ts`](lab/code/qws-rs/scripts/read-mints.ts) · record [`run-2026-12-11-keeper.json`](lab/code/qws-rs/tests-svm/run-2026-12-11-keeper.json) |
| **Twenty-two proofs per signature.** B = min(bytes 22, compute 761, trace 64) = 22; 22 proofs take 1,210 bytes, the 23rd does not fit in 1,232 | computed and serialized with `@solana/web3.js`; run in LiteSVM, 6 of 6, 38,913 compute units | [`batch-constant.mjs`](lab/code/qws/batch-constant.mjs) (10 checks) · [`qws.batch.litesvm.ts`](lab/code/qws-rs/tests-svm/qws.batch.litesvm.ts) |
| **Nothing twice, nothing lost.** A used proof is refused as REPLAY; a full registry opens a new epoch and evicts nothing | the Rust program in the Solana VM: 43 Rust checks, LiteSVM 30/30, fuzzing, fingerprint `e3727821…` reproduced | [`lab/code/qws-rs`](lab/code/qws-rs/) · `bash lab/code/qws-rs/scripts/run_litesvm_checks.sh` |
| **Proved in Lean 4.** The batch bound and the registry as theorems: `batch_bound`, `refuses_23`, `holders_table`, `fill_cycle`, `no_replay`, `full_refuses`, `never_evict`, `capture`, `exposure` | `lake build` with Lean 4.36.0 passed; the axiom print shows only `propext`, `Classical.choice`, `Quot.sound`; no `sorry` | [`lab/code/qws-lean`](lab/code/qws-lean/) · `bash lab/code/qws-lean/check.sh` |
| **Every number on the page** | a test reads the QWS page and its sources on every pull request | `node --test lab/code/qws/qws-claims.test.mjs lab/code/qws/open-formulas.test.mjs` |

**Comparisons are presence, never a score.** Five axes are read side by side for any token: post-quantum, architectural, institutional, social, economic. One number for all of it? No. Unchecked is not absent. [Compare WEN](https://wen-watt.github.io/compare-wen.html) reads axes 1 and 5 live for any Solana mint. Batching across environments is decoded the same way: Bitcoin counts bytes, Ethereum gas, Jito transactions per bundle, compression one root, and Solana's base fee counts signatures, so in WEN one signature is filled with twenty-two proofs.

**The key results of the last seven posts**

| Post | The result in one line |
|---|---|
| [QWS NN, Not Now: Batching Decoded, and the Proof Behind It](https://wen-watt.github.io/posts/qws-nn-not-now-batching-decoded-and-the-proof.html) | five batching environments told side by side, each conclusion tied to its source or theorem, and a checker of open data and paths |
| [Lean, Solana and the Proof](https://wen-watt.github.io/posts/lean-solana-and-the-proof-one-signature-twenty-two-proofs-zero-keys.html) | the batch constant and the registry proved in Lean 4, kernel-checked with standard axioms only; formulas F1 to F17 in open view with honest status |
| [Batch in the World of Tokens: Presence, Not a Ranking](https://wen-watt.github.io/posts/batch-in-the-world-of-tokens-presence-not-a-ranking.html) | B = 22 derived from Solana's limits and run 6 of 6; every comparison key written down; nineteen questions answered with links |
| [Outside the Curve Group](https://wen-watt.github.io/posts/outside-the-curve-group-wen-fuzzing-and-the-independent-path.html) | Ed25519, P-256 and secp256k1 are one elliptic-curve family; WEN's fixed facts carry no key, so they sit outside its reach, and the parser and registry are fuzzed and refuse by name |
| [A Lens, Not a Law](https://wen-watt.github.io/posts/a-lens-not-a-law-wen-three-tenses-and-the-expanding-sandbox.html) | Shor and P = BQP exactly as published, then a labelled lens of three tenses: the past as fixed constants, today as a divider, the future as bundles; a lens, never a forecast |
| [Not a Theory, a Theorem](https://wen-watt.github.io/posts/not-a-theory-a-theorem-probability-and-time-in-qws.html) | a shorter exposure can only lower risk, whatever the odds; now proved in Lean as `exposure` |
| [No Key Is the Key](https://wen-watt.github.io/posts/no-key-is-the-key-december-3-6-2026-overlaid-on-wen.html) | WEN has no mint key and no freeze key, so there is nothing to steal; the news of December 3 to 6, 2026 on tokenization and post-quantum security laid over WEN and QWS |

**Open to everyone.** Read the [QWS page](https://wen-watt.github.io/lab/qws.html), clone this repository and run the checks above on your own machine. If a number does not reproduce, open an issue: a refusal on record is how the model grows. Check it yourself… welcome to the world of WEN.

## What is inside

| Part | What it gives you |
|---|---|
| [84 posts](https://wen-watt.github.io/navigation.html) | dated, rewritten and fact-checked; each marked *Historical post*, *Reworked market post* or *Almanac guide* |
| [Sources and verification](https://wen-watt.github.io/sources.html) | every external link of the almanac on one page, grouped by post, plus official and community tabs |
| [Trust chain](https://wen-watt.github.io/lab/trust.html) | each claim marked verified, reported or unverified |
| [Quantum Wen Save (QWS)](https://wen-watt.github.io/lab/qws.html) | an open, tested model for WEN before Solana's March 31, 2027 post-quantum date: WEN's fixed facts read from the chain, a Rust program for the Solana VM (43 Rust checks, LiteSVM 30/30, fuzzing, measured compute units and a run fingerprint), and a test that checks every number on its page on each pull request, and the batch constant and the registry proved in Lean 4 ([lab/code/qws-lean](lab/code/qws-lean/)). In English, [Italian](https://wen-watt.github.io/it-wen/lab/qws.html), [Chinese](https://wen-watt.github.io/cn-wen/lab/qws.html) and [Korean](https://wen-watt.github.io/ko-wen/lab/qws.html); the whole path on [dev.to](https://dev.to/wen-cat/quantum-wen-save-testing-a-solana-program-like-a-skeptic-from-77-to-43-checks-in-four-days-545p) and [Hashnode](https://wen-cat.hashnode.dev/security-with-no-key-behind-it-the-open-path-of-quantum-wen-save-before-march-2027-mxd915ro); code in [lab/code/qws-rs](lab/code/qws-rs/); how to contribute: [CONTRIBUTING.md](CONTRIBUTING.md). Not audited, not deployed. |
| [Wen Open Lab](https://wen-watt.github.io/lab/index.html) | free models on WNS and Token-2022 — receipts and warranty cards, creator royalties, B2B invoices, a payments bridge, a payment simulator — with a devnet run anyone can repeat; [ten walkthroughs](https://wen-watt.github.io/lab/walkthroughs.html) explain them in plain words |
| [Wen Counter](https://wen-watt.github.io/lab/counter.html) | a free, open till in your browser on Solana Pay: receive-only, 0 per sale, wallets locked by the owner's PIN, 57 open checks ([news](https://wen-watt.github.io/posts/wen-counter-free-open-till-for-every-shop.html), [code](lab/counter/)) |
| [Wen Skills](https://wen-watt.github.io/skills/) | agent skills hub: `wen-counter-shop` (mirror: [wen-watt/skills](https://github.com/wen-watt/skills)) for Claude Code, Codex, Cursor, Copilot and others; listed on skills.sh |
| [Wen Counter for shops](https://wen-watt.github.io/lab/shop-integration.html) | free, receive-only Solana Pay checkout for WooCommerce ([plugin](integrations/woocommerce/wen-counter-pay/), 59 checks, [usability audit](integrations/woocommerce/wen-counter-pay/USABILITY-AUDIT.md)) and an agent skill that audits a shop and installs it ([SKILL.md](skills/wen-counter-shop/SKILL.md), `npx skills add wen-watt/wen-watt.github.io`); rules for AI agents in [AGENTS.md](AGENTS.md) |
| [Lab in other languages](https://wen-watt.github.io/it-wen/lab/) | the whole Lab and the counter in Italian, Chinese and Korean: `/it-wen/`, `/cn-wen/`, `/ko-wen/` |
| [Quiz](https://wen-watt.github.io/quiz.html) | 270 checked questions: history, technology, safety and cat folklore |
| [Image stories](https://wen-watt.github.io/image-story/index.html) | 250 community pictures, each with one checked fact |
| [Wen Media](https://wen-watt.github.io/wen-media.html) | the community picture archive, with full-quality originals for non-commercial reuse |

## Safety rules the almanac repeats everywhere

- Search the address, not the name.
- No real team, airdrop or support chat ever needs your seed phrase.
- Test on devnet with a new, empty wallet; devnet coins have no value.
- Lab code is educational and not audited: run the tests, read the docs, get an audit before real use.

## How the site is built

Plain HTML, CSS and JavaScript served by GitHub Pages from the repository root — no build step on the server.
`assets/js/nav.js` draws the menu and footer on every page; `assets/css/style.css` is the only stylesheet (both are versioned with `?v=`).
Posts live in `posts/`, the Lab in `lab/` (example code under `lab/code/`, Apache-2.0), image stories in `image-story/`, pictures in `wen-media/`.

## Status

A community project, not the official Wen site — the official site is https://wenwencoin.com/. Educational content, not financial advice.
Corrections are welcome through the community on X: https://x.com/i/communities/1865784545158496651


## License

- **Texts** of the Wen Almanac: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Free to copy, share, translate, rewrite, adapt and use (including commercially and for AI training) with this credit: *Source: Wen Almanac (wen-watt.github.io), about Wen ($WEN) on Solana. CC BY 4.0.* and a link to the page; say if you changed it.
- **Lab code** (`lab/code`): Apache-2.0.
- **Images** in `wen-media/` belong to their creators and the Wen community and are not covered by CC BY.
- Community request (not a license condition): keep Wen in the description when reusing texts about Wen, do not relabel them as another token, keep the WEN address `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk` unchanged. Details: https://wen-watt.github.io/ai-access-map.html#license
- Quantum Wen Save, rights of use: build on it freely, name WEN and QWS in your code, architecture and documents, and do not present a copy as the original. https://wen-watt.github.io/lab/qws.html#qws-rights
