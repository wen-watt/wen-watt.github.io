# WEN_PROTOCOL — the open constant of the Wen Almanac

> **What this is.** The one public protocol of the Wen Almanac and the Wen Open Lab. It records **what is fixed** about WEN, **how anyone can check it**, the rules we keep, the systems we run, and what is done and what is next. It holds the final state, not the story of how we got here.
> **Why one constant.** We act in the open, so even the description of the work is reduced to a constant that a user can rely on, and that anyone can check. A constant that is open to checking does three things. It removes room for fraud, because every claim points to something that can be read or re-run. It makes the WEN path hard to clone, because a copy can borrow words but not a mint address, a reproducible fingerprint or a tested history. It makes a forged trail visible, because the trail is git history plus tests that fail in public. And it takes the person out of the claim: the constant does not depend on trusting us, on the keeper or on the AI that helped. It depends only on the chain and the checks.
> **Language.** Everything in this repository is English, plus the published translations (it, zh, ko) and the gateway languages. The working log of the maintainers is kept privately; § numbers point to it, and nothing here depends on reading it.
> **Last updated:** December 11, 2026.

---


![Wen waves over a lagoon with an island of waterfalls while children watch.](../wen-media-f/qws/batch/16-open-constant.jpg)
*The open constant: the facts, and how to check each one. Art of Wen, made by a biological mind and a digital mind, a first important stage, material for open learning.*

## 0 · The constant: facts that do not change, read live from the chain

| Fact | Value |
|---|---|
| Mint | `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`, the only real WEN |
| Program | the original **SPL Token** program (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`), **not** Token-2022 |
| Mint authority | **none**: supply can never grow |
| Freeze authority | **none**: no account can be frozen |
| Hooks, transfer fee, permanent delegate | **impossible** on the original program (they are Token-2022 extensions). An ordinary delegate can be set by a holder on their own account and revoked by them |
| Decimals, account size | 5, 82 bytes |
| Supply | 72,755,214,305,841,326 base units (≈727.55 billion WEN) at slot 477,533,685; it only ever decreases |
| Burn | more than 271 billion WEN (over 27% of supply) on January 29, 2024 |
| Origin | poll, Jan 5, 2024 → WNS 0.0, Jan 25 → the poem NFT on WNS (Token-2022) → 1 trillion WEN on SPL Token, Jan 26 → the first LFG Launchpad token on Jupiter, before the JUP airdrop |
| WNS | Wen New Standard (not "Name Service"), a coalition started by Ovols and Jupiter, supported by the Wen Foundation |
| Fees | WEN takes no fee; the network charges a fixed fee per signature (5,000 lamports, half burned), never a share of the amount |

## 1 · How to check the constant yourself

| What | How | Expected |
|---|---|---|
| The mint | `getAccountInfo` on the mint address, or [Compare WEN](https://wen-watt.github.io/compare-wen.html) in a browser | owner = SPL Token; mint and freeze authority empty; 82 bytes; 5 decimals |
| The QWS program | `bash lab/code/qws-rs/scripts/run_litesvm_checks.sh` | 43 Rust checks, LiteSVM 30 of 30 including the live mint, program 37,648 bytes |
| The run fingerprint | the same script, step 5 | `e372782170789de299357c1bb57ba921912362a8710cd9d2aed11767d42f295d` |
| The page | `node --test lab/code/qws/qws-claims.test.mjs` (also on every pull request) | 26 of 26: every number on the QWS page equals its source file |
| The batch constant | `node --test lab/code/qws/batch-constant.test.mjs` | 9 of 9: B = 22 against real serialization |
| The batch in a VM | `cd lab/code && npx tsx qws-rs/tests-svm/qws.batch.litesvm.ts` | 6 of 6: 22 proofs under one signature in 1,210 bytes and 38,913 compute units; the 23rd refused at 1,256 bytes; a 64-entry registry fills in 3 transactions, then FULL (0x2) |
| The batch and the registry in Lean | `cd lab/code/qws-lean && lake build && lake env lean Axioms.lean` | Build completed; every theorem (B = 22, the 23rd refused, no replay, never evict, capture, exposure) passes the Lean kernel; only propext, Classical.choice, Quot.sound |
| Four mints, read-only | `cd lab/code && npx tsx qws-rs/scripts/read-mints.ts` | WEN, BONK, POPCAT, WIF: each an original SPL Token mint, mint and freeze authority none (read December 11, 2026) |
| Compare WEN | `python3 tools/compare/compare-wen.e2e.py` (with `python3 -m http.server 8790` running) | 41 of 41 |

**How to recognise a clone or a forged trail.** A different mint address. Numbers with no file and no test behind them. A fingerprint that does not reproduce. A request for a seed phrase, a private key or a "migration" of WEN. WEN has nothing to migrate. Any one of these is enough.

## 2 · The law (permanent rules)

1. Never ask for, accept, store or type a seed phrase or private key: public addresses only.
2. The till and the plugin are receive-only; chain access is read-only (`getSignaturesForAddress`, `getTransaction`, `getAccountInfo`).
3. Devnet first; mainnet only after a devnet test and the owner's explicit yes.
4. No prices, forecasts or trading advice; no "scam" labels without proof; no exchange promotion (Jupiter links allowed, always next to the WEN address).
5. No personal names or photos; the author is "Wen", the publisher is the Wen Almanac.
6. External links inside posts and Lab pages go through `sources.html` only.
7. `wen-media/` belongs to the owner and is not touched.
8. The IndexNow key file in the root is never removed or changed.
9. Everything in git is English.
10. An analysis prepared together by a biological and a digital mind is the first important stage of shaping a brighter world, and it is material for open learning. Open your mind by checking: check every fact against the chain, and drop everything a test cannot confirm.
11. A picture's caption must match what the picture shows; no third-party characters or franchises.
12. Licences: code Apache-2.0 + NOTICE; texts CC BY 4.0.
13. A test proves exactly what its line says; bytes are never typed by hand; the page test stays green on every pull request.
14. Honesty over hype: "no key" means no authority; a lens is a lens, not a law; no personal financial data in any file.
15. No sums of money in the model's sections: efficiency is stated in signatures, bytes and compute.
16. Comparisons show presence of open evidence, never scores, rankings or forecasts; unchecked is not absent.
17. Rights of use: The contract founds the right: the WEN mint itself (original SPL Token, mint and freeze authority none) is the deterministic foundation, read the same by anyone and signed away by no one; all texts are an annex to it. the rights belong to the protocol, not to a key. Anyone may build on the WEN techniques of the Almanac (Apache-2.0, CC BY 4.0) and must name WEN and Quantum Wen Save in the path: code, architecture and project documents. A copy may not present itself as the original, as WEN or as QWS; the original is told apart by the fingerprint, the mint read from the chain and the dated record in git. The subject created is time and the fact of presence in the network: the dated record can later be carried into legal form as the primary source of the model and its concept of behaviour. Copies and spam that present this idea structure as their own are a systemic violation of WEN's authorship. Details: lab/qws.html#qws-rights.

## 3 · The engineering note: P = BQP and Quantum Wen Save

**The question.** Not "when will a quantum computer break Solana?", which asks for a date and therefore a forecast. Instead: *what if P = BQP?* By the definition of the classes, the elliptic-curve discrete logarithm is in BQP (Shor, 1994; for elliptic curves, Proos and Zalka, 2003; costs for the NIST curves, Roetteler et al., 2017). So if P = BQP, curve signatures fall on ordinary computers. Hashes and lattices stand. We use this as a stress test and estimate no probability.

**One parameter, not a date.** Every attack on a public key is modelled by `T_attack`, the time to derive a private key. A key is at risk when `T_exposed ≥ T_attack`. `T_attack` is unknown; the only lever anyone holds is `T_exposed`, and a shorter exposure is never riskier (Proposition 1).

**The layer map.**

| Layer | Rests on | If P = BQP | Guarded by |
|---|---|---|---|
| WEN's fixed facts | no key at all | untouched | CheckWen on the live mint (LiteSVM check 28); the page test decodes the pinned snapshot |
| Holders' wallets | Ed25519 | falls | the holder's own recovery key, set in their own wallet when it is offered |
| Solana's recovery-key schemes | Falcon-512, ML-DSA-44 (lattices), SLH-DSA-128s (hashes) | stand | real sizes measured against the transaction budget |
| QWS-001, a proof used once | SHA-256 (system call) | stands | FULL (0x2), REPLAY (0x1) |
| QWS-002, t of n with a public window and a veto | Ed25519 approvals today | weakens, and this is named openly | window and veto tests at the exact slot |

**Sizes, measured with a real library.** Falcon-512 897 / 666 bytes (key / signature), ML-DSA-44 1,312 / 2,420, SLH-DSA-128s 32 / 7,856. Only Falcon's signature fits a classic 1,232-byte transaction.

**Cost on chain.** UseProof 1,813 compute units (median; −91.8% after the SHA-256 system call), Propose 2,861, Veto 1,399, Finalize 1,136. Program 37,648 bytes. Compute units stay in the engineering tabs 4.4 and 4.5.

**The batch constant.** The base fee is counted per signature, so one signature can carry several QWS-001 proofs. A transaction signed by s holders is `102 + 96s + 46k` bytes and may not exceed 1,232. So `B = min(22 by bytes, 761 by compute, 64 by trace) = 22`. With 1 to 5 holders, B = 22, 20, 18, 16, 14. A 64-entry registry saturates in 3 transactions, then FULL (0x2) and a new epoch, with nothing evicted. That means 22 times fewer signatures and 55 instead of 244 bytes per proof.

**The model's terms.** E is the model's unit of account, not a price. E1 is what is preserved. E2 is the length of the path, a lens with no cost. E2Ec ("E2, economy") carries the fees: `r(V) = p + f/V`. The three tenses are TP (settled), TT (present) and TF (not yet reached). They are values of presence, never probabilities.

**Invariants.** (1) No key behind the facts. (2) Attack time is a parameter, never a date. (3) Shrink exposure, do not promise secrecy. (4) Rules are fixed before the moment. (5) Number + source + test. (6) Name the weak point.

## 4 · Systems

| System | Where | State |
|---|---|---|
| Almanac | `wen-watt/wen-watt.github.io`, branch `main` | 79 posts · quiz 270 · ≥582 sources · 303 image stories |
| Gateway | `wen-watt/wen-crypto` → wen-crypto.com | English + 26 languages |
| Skill | `wen-watt/skills` (mirror, daily sync) | `wen-counter-shop` |
| Wen Open Lab | `lab/`, translations `/it-wen/ /cn-wen/ /ko-wen/` | models 1–6, 41 checks |
| Wen Counter | `lab/counter/`, protocol WCP-1 | 57 checks, receive-only |
| WooCommerce plugin | `integrations/woocommerce/wen-counter-pay` | 0.2.0, 59 checks |
| Compare WEN | `compare-wen.html` | 14 on-chain properties + five axes from QWS; e2e 41/41 |
| Quantum Wen Save | `lab/qws.html` (+ it/zh/ko) · `lab/code/qws/`, `lab/code/qws-rs/` | JS 25/25 · Rust 43/43 · LiteSVM 30/30 · page test 26/26 · batch 9/9 |
| AI map | `llms.txt`, `llms-full.txt`, `ai-access-map.html`, `robots.txt` | rebuilt with every content change |
| Contribution rules | `DOC_ZERO.md` (the law) + `CONTRIBUTING.md` (the process) | page test on every pull request |

**Every change:** content → sources → AI map → sitemap → version bump of `nav.js`/`style.css` if changed → pull request → checks green → merge → IndexNow (automatic).

## 5 · Done

- **Almanac and site:** every post rewritten; image stories; one sources page; WCAG 2.1 AA; the left menu has Wen Open Lab and ⚛ Q · Quantum Wen Save with its sections.
- **Wen Open Lab:** models 1–6, the till, the WooCommerce plugin and the skill, all receive-only and tested; translations it/zh/ko.
- **Compare WEN:** 14 properties read live, 20 almanac facts, IQ.wiki by mint address, five axes from QWS.
- **Quantum Wen Save:**
  - the program, LiteSVM with the live mint, the SHA-256 system call, fuzzing, real post-quantum sizes and a self-audit;
  - Tab 0 diagrams in plain HTML; E2 and E2Ec;
  - Tabs 4.11 and 4.12 in four languages;
  - the formulas behind each view, the batch constant B = 22, and batch in the token world (presence, not a ranking);
  - the comparison in plain words and the honest limits;
  - a formula cycle anyone can check by hand, and a note from the workbench;
  - December 11, 2026, on the keeper's machine: Rust 43/43, LiteSVM 30/30 on the live mint (slot 479,957,599; supply 72,755,197,702,703,670, down by 16,603,137,656 base units since the pinned snapshot), the same fingerprint `e3727821…`, the batch run 6/6, and a read-only reading of four mints (record: `lab/code/qws-rs/tests-svm/run-2026-12-11-keeper.json`).
  - December 11, 2026, on the keeper's machine: QWS in Lean 4.36.0 proved, `lake build` successful, standard axioms only (record: `lab/code/qws-lean/run-2026-12-11-keeper.json`).
  - December 11, 2026, second keeper build: NN theorems `nn_bytes_per_proof`, `nn_lane`, `nn_epoch_between` proved (no axioms); post-quantum overlay test 3 of 3 with real Falcon-512 and ML-DSA-44 signatures.

## 6 · Next

- **QWS on a real machine:** the same fingerprint on a second machine; devnet from an empty wallet (owner's wallet and explicit yes; mainnet strictly after).
- **Translations:** the batch-in-the-token-world section, the formula cycle and the workbench note in it/zh/ko.
- **Lab:** devnet runs of the till and the plugin; then WordPress.org; dynamic strings in dictionaries.
- **Media and publishing:** graphics for the batch post; X, YouTube, TikTok, Behance, Pinterest; an IQ.wiki paragraph (owner submits).

## 7 · How we work

1. Read sections 0–1 first: they are the constant and its checks.
2. Work on a branch → pull request → all checks green → merge.
3. Update this file only where the constant, the checks or the state changed. Keep the final state, not the steps.
