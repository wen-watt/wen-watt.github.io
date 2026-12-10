# WEN_PROTOCOL — the working protocol of the Wen Almanac (English, public)

> **What this is.** The public, English protocol of the Wen Almanac and the Wen Open Lab: the rules we keep, the facts that do not change, the systems we run, what is done, what is open, and how we work.
> **Language rule.** Everything in this repository is English (plus the published translations it/zh/ko and the gateway languages). The detailed day-by-day working log is kept privately in Russian as the maintainers' working memory; section numbers (§N) below point to it. Nothing in this file depends on reading that log.
> **Last updated:** December 10, 2026 (log §0–§210).

---

## 0 · Facts that do not change (read live from the chain)

| Fact | Value | Log |
|---|---|---|
| Mint | `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk` — the only real WEN | §9, §62 |
| Program | the classic **SPL Token** program (`Tokenkeg…`), **not** Token-2022 | §62 |
| Mint authority | **none** — supply can never grow | §169, §170 |
| Freeze authority | **none** — no account can be frozen | §169, §170 |
| Hooks / transfer fee / permanent delegate | **impossible** on the classic program (these are Token-2022 extensions). An ordinary delegate can be set by a holder on their own account and revoked by them | §150, §162 |
| Decimals / account size | 5 / 82 bytes | §168 |
| Supply | 72,755,214,305,841,326 base units (≈727.55 billion WEN) at slot 477,533,685; only ever decreases | §170, §171 |
| Burn | more than 271 billion WEN (over 27% of supply, about 39% of the airdrop pool) on January 29, 2024 | §25, §103 |
| Origin | poll on Jan 5, 2024 → WNS 0.0 on Jan 25 → the poem NFT on WNS (Token-2022) → 1 trillion WEN on SPL Token on Jan 26 → first LFG Launchpad token on Jupiter, a public rehearsal before the JUP airdrop | §62, §64, §200 |
| WNS | Wen New Standard (not "Name Service"), a coalition started by Ovols and Jupiter, supported by the Wen Foundation | §28, §64 |
| Fees | WEN takes no fee; the network charges 5,000 lamports per signature (half burned) | §56, §57 |

## 1 · The law (permanent rules)

1. Never ask for, accept, store or type a seed phrase or private key — public addresses only.
2. The till and the plugin are receive-only; chain access is read-only (`getSignaturesForAddress`, `getTransaction`, `getAccountInfo`).
3. Devnet first; mainnet only after a devnet test and the owner's explicit yes.
4. No prices, forecasts or trading advice; no "scam" labels without proof; no exchange promotion (Jupiter links allowed, always next to the WEN address).
5. No personal names or photos; the author is "Wen", the publisher is the Wen Almanac; readers are thanked by name only with consent.
6. External links inside posts and Lab pages go through `sources.html` only.
7. `wen-media/` belongs to the owner and is not touched; Claude's graphics go to `wen-media-f/` or `assets/media/` in the same PR.
8. The IndexNow key file `eb3892c4f3d77297493bd02f6a4a5ed2.txt` in the root is never removed or changed.
9. **Language:** everything in git is English; a non-English user-facing file found in git is translated to English.
10. Another AI's analysis is raw material: keep the structure, check every fact, drop what cannot be confirmed.
11. A picture's caption must match what the picture shows; no third-party characters or franchises.
12. Licences: code Apache-2.0 + NOTICE; texts CC BY 4.0 (credit is the only condition); `wen-media` is not covered.
13. A test proves exactly what its line says; bytes are never typed by hand; check that a PR is still open before pushing to it; keep `qws-claims` green on every PR.
14. Honesty over hype: "no key" means no authority, not a lost wallet; "a lens, not a law"; no personal financial data in any file.

## 2 · Systems

| System | Where | State |
|---|---|---|
| Almanac | `wen-watt/wen-watt.github.io`, branch `main` | 78 posts · quiz 270 · ≥577 sources · 303 image stories |
| Gateway | `wen-watt/wen-crypto` → wen-crypto.com | English + 26 languages + Meow + Wen Loop |
| Skill | `wen-watt/skills` (mirror, daily sync) | `wen-counter-shop` on skills.sh, SkillHub, agentskill.sh |
| Wen Open Lab | `lab/`, translations `/it-wen/ /cn-wen/ /ko-wen/` | models 1–6, 41 checks; walkthroughs; reader findings q1–q3 |
| Wen Counter | `lab/counter/`, protocol WCP-1 | 57 checks, receive-only |
| WooCommerce plugin | `integrations/woocommerce/wen-counter-pay` | 0.2.0, 59 checks, release `wen-counter-pay-v0.2.0` |
| Compare WEN | `compare-wen.html` | e2e 34/34, public RPC fallback list |
| Quantum Wen Save | `lab/qws.html` (+ it/zh/ko) · `lab/code/qws/`, `lab/code/qws-rs/` | JS 25/25 + PQ 3/3 · Rust 43/43 · LiteSVM 30/30 · claims 14/14 · program 37,648 bytes · run fingerprint `e3727821…` |
| AI map | `llms.txt`, `llms-full.txt`, `ai-access-map.html`, `robots.txt` | rebuilt with every content change |
| Contribution rules | `DOC_ZERO.md` (the law) + `CONTRIBUTING.md` (the process) | page test on every PR |

**Every change:** content → sources → audit → AI map → `?v=` bump if `nav.js`/`style.css` changed → PR → IndexNow (automatic).

## 3 · Done, by cluster (details in the log by §)

- **C1 · Almanac posts (Sep–Oct 2026)** — §1–§28: every post rewritten, post types (Historical / Reworked market post / Almanac guide), notes and cat tales, one sources page, no exchanges.
- **C2 · Site and search** — §13–§22, §29, §45, §74, §113, §140–§141: metadata, image stories, image sitemap, static gallery, scrolling menu, WCAG 2.1 AA clean.
- **C3 · wen-crypto.com** — §30–§32, §105, §107–§112: moved from WordPress to GitHub Pages; languages; Wen Loop and Meow; own robots/llms/sitemap.
- **C4 · Lab models 1–6 and articles** — §9–§10, §35, §42, §46–§51: LiteSVM 25 → 41 checks; reader findings; dev.to/Hashnode articles 1–16.
- **C5 · Wen Counter** — §73–§93: browser till, receive-only, PIN, multi-wallet, receipts, refunds, CSV, fingerprints, translations.
- **C6 · Business integration** — §98–§106: platform audit, WooCommerce plugin, skill and safety rules 6–10, catalogs, automatic IndexNow.
- **C7 · Compare WEN** — §116–§146: 14 properties, live program checks, 20 almanac facts, IQ.wiki by mint address, reader finding no. 3 fixed and confirmed.
- **C8 · Graphics and social** — §128–§139, §154–§161, §187, §193: Wen says, Wandering Wen, QWS series, videos with synthesized sound.
- **C9 · Quantum Wen Save** — §147–§210: Rust program; LiteSVM 7 → 18 → 28 → 30 with the live mint; −91.8% compute units via the SHA-256 syscall; fuzzing; real PQ signature sizes; self-audit; page test; translations; P = BQP tab 4.11 and graph/glossary tab 4.12; DOC_ZERO. December 10, 2026: Tab 0 diagrams in plain HTML (flow of usefulness, road map); E2 (the model's path, no cost) and E2Ec ("E2, economy", the lamport fee model); tabs 4.11–4.12 with the glossary in all four languages; the formulas behind each 4.12 view; **the batch constant B = 22**: one signature carries up to 22 QWS-001 proofs, bound by the 1,232-byte transaction (198 + 46k bytes), computed by `lab/code/qws/batch-constant.mjs` and checked against real serialization by its own test; QWS chips in every translated stage bar; the LTO build note explained (`qws-rs/README.md`); page test 26 checks, including every internal link of the Lab in four languages. Also December 10: **batch in the token world** (Tab 4.12 and the post "Batch in the World of Tokens: Presence, Not a Ranking"): every comparison key written down, a presence map that marks only where open evidence exists (no scores, no forecasts), how Bitcoin, Ethereum and Solana already batch, a plain disclaimer, and an eight-step formula cycle with mirrors produced by `formulaCycle()`; the left site menu has its own ⚛ Q · Quantum Wen Save item with the QWS sections. December 11: the comparison in plain words (five axes: post-quantum, architectural, institutional, social, economic; no single number), each axis explained, the honest limits (a long open path; three tenses as values of presence), March 31, 2027 for WEN and for other tokens alike, sources with Shor and the QWS tabs; **Compare WEN shows the same five axes for any token**, axis 1 and axis 5 read live (e2e 41/41).

## 4 · Open (as of December 10, 2026)

- **QWS:** devnet gate A1–C4 from a new empty wallet, the owner's wallet and the owner's explicit yes; mainnet strictly after (not run yet); one transaction with 22 UseProof instructions in LiteSVM (`qws-rs/tests-svm/qws.batch.litesvm.ts`), then on devnet; a read-only reading of the WEN, BONK, POPCAT and WIF mints (`qws-rs/scripts/read-mints.ts`) for the presence map; the batch-in-the-token-world section in it/zh/ko; same fingerprint on a second machine; an LTO build only with a fresh measured build; old heading-order notes on 7 menu pages; holder guide only after Anza's migration guidance.
- **Lab / till / plugin:** devnet runs of Wen Counter and the plugin (owner); then WordPress.org; mainnet RPC fallback list for the till; dynamic strings in dictionaries; Rew (Rule energy wen) awaits the owner's draft.
- **Media:** 348 images without a story; Lab video batch 2.
- **Publishing (owner):** IQ.wiki edits; smithery and other catalogs; awesome lists after ≥20 stars.
- **Decided:** git history is not rewritten (Dec 10, 2026). E2 is the base term of the model (the path, a lens, no cost); E2Ec carries the fees (Dec 10). Compute units stay in the engineering tabs 4.4 and 4.5 (Dec 10). Pull requests are merged as soon as all checks pass (Dec 10). No prices and no sums of money in the model's sections: efficiency is stated in signatures, bytes and compute.

## 5 · How we work (token-careful)

1. **Start:** read only this file's sections 0–4.
2. **By task:** question → sections 0–4 are enough · past detail → raise §N from the log · code → attach the repo · QWS → §162 + latest § on the topic + claims test · gateway → attach `wen-watt/wen-crypto`.
3. **Work:** branch → PR → check the merge → tests green.
4. **Close:** append the new § to the working log; update sections 0–4 here only where something changed; commit this file in English.
5. **Monthly:** export the protocol; check wen-crypto.com DNS; domain renewal on Sep 3, 2027.
