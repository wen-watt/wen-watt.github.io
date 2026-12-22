# Wen Almanac — the open, fact-checked record of the Wen cat on Solana

[![Check WEN mint](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-mint.yml/badge.svg)](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-mint.yml) [![Check links](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-links.yml/badge.svg)](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-links.yml)

**Site:** https://wen-watt.github.io/ · **Gateway:** https://wen-crypto.com/

Wen began as a poem. Meow, co-founder of Jupiter, wrote "A Love Letter to Wen Bros"; it was minted as an NFT with WNS on Token-2022 and split into one trillion tokens on the original SPL Token program, airdropped to more than a million Solana wallets in January 2024, and grew into the **Wen New Standard (WNS)** — an open way to build NFTs on Token-2022. This repository is a community almanac of that story, kept as history and usefulness: no prices, no forecasts, no exchange links.

The one real WEN is the Solana mint `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`. Names and tickers can be copied; the address cannot.

> [!NOTE]
> **December 22, 2026: the QWS devnet stage is closed.** The same 22 bad attempts ran on the program from the verifiable build, `6nit2t…`: 22 of 22 refused, both seals wrote 17 of 17. Proved in Lean, run on chain, read by an outside digital mind (AI). [How it was checked, why, and the limits](lab/code/DEVNET-STAGE.md) · [record](lab/code/qws-rs/devnet/pq6-devnet-6nit2t-keeper.json).

> [!IMPORTANT]
> **December 21, 2026: we just completed.** One locked rule on Solana devnet took two post-quantum seals, Falcon-512 and ML-DSA-44, over the same 17 records. Each key was pinned to its registry, 22 of 22 forgeries were refused, the binding is proved in Lean, and no key stands behind the rules. Squads' result is on mainnet and protects who acts; ours is on devnet and protects what is written. [We Just Completed](https://wen-watt.github.io/posts/we-just-completed-two-post-quantum-seals-one-rule-22-of-22-refused.html) · [Part 1 · ten technologies](https://wen-watt.github.io/posts/the-weight-of-every-line-ten-technologies-that-seal-what-is-written.html) · [Part 2 · ten proofs](https://wen-watt.github.io/posts/ten-proofs-anyone-can-check-the-weight-given-openly.html) · all code and records in one repository: [wen-watt/qws](https://github.com/wen-watt/qws) · **[QWS live, for everyone](https://wen-watt.github.io/qws/)**: read devnet from your browser, no wallet
>
> **Same day: deployed from the verifiable build.** The seal program `6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni` on devnet has the on-chain hash `1d9f6df9…b396`, equal to the build anyone can repeat; locked. [The record](https://wen-watt.github.io/lab/qws.html#qws-verified).

> [!IMPORTANT]
> **December 21, 2026: one seal, two lattices.** The same locked QWS-001 rule on Solana devnet took a second post-quantum seal: ML-DSA-44 failed the naive way (all 1,400,000 CU) and passed with a prepared key, 17 proofs at 306,660 CU (Falcon-512 on Dec 14: 657,980). Every forgery: Custom 4, nothing written; the new program is locked (Authority: none). The binding is now a Lean theorem ([`Binding.lean`](lab/code/qws-lean/Binding.lean), 14 theorems), and the S1 stress test refused 9,180 forged inputs. **PQ-6** closes the rest in one program ([QWS-006](lab/code/qws/specs/QWS-006-pq-seal.md)): a prepared Falcon-512 (Blueshift solana-falcon512), the key pinned to its registry, every refusal on chain, codes in their own range (A2), and B = 61 at 8,192 bytes, bound by the 64-instruction limit. On devnet the same day: prepared Falcon-512 sealed 17 proofs in **223,143 CU**, prepared ML-DSA-44 in **319,121 CU**, and the S1 suite returned **22 of 22** refusals with their expected codes. Credit: Blueshift solana-ml-dsa (MIT), Squads. [Read the post](https://wen-watt.github.io/posts/one-seal-two-lattices-falcon-512-and-ml-dsa-44-over-the-same-batch.html) · record [`pq5-devnet-keeper.json`](lab/code/qws-rs/devnet/pq5-devnet-keeper.json) · devnet, [checked three ways](lab/code/DEVNET-STAGE.md).

> [!NOTE]
> **December 20, 2026: checked from outside.** Asked to check, not to trust, Grok found the published records and the live-page code consistent with both claims: the page refuses anything short of 64/64, and the devnet program returned Custom 4 on a changed proof with Authority: none. [first answer](https://wen-watt.github.io/sources.html#ext-grok-check-1) · [second answer](https://wen-watt.github.io/sources.html#ext-grok-check-3) · [saved copy](https://wen-watt.github.io/sources.html#ext-grok-check-2) · devnet, [checked three ways](lab/code/DEVNET-STAGE.md).

> [!IMPORTANT]
> **December 19, 2026: the proof runs in your browser, and Solana checks it.** The [live proof](https://wen-watt.github.io/lab/live/qws-proof-live.html) recomputes the batch digest D digit by digit: 64 of 64 identical is the only way in; one changed bit gives 3 of 64 and code 4, nothing written. The same rule ran on Solana devnet in public: the program rebuilds D, verifies the Falcon-512 seal and returns Custom 4 on any mismatch ([records](https://wen-watt.github.io/sources.html#sa-pq3-changed)). No PIN, no login, no wallet. [Read the post](https://wen-watt.github.io/posts/nothing-to-trust-everything-to-check-the-proof-in-your-browser.html) · [proof cards](https://wen-watt.github.io/lab/qws.html#qws-proof-cards) · devnet, [checked three ways](lab/code/DEVNET-STAGE.md).

> [!IMPORTANT]
> **December 14, 2026: zero keys on Solana devnet.** One transaction recorded 17 one-time proofs and checked a post-quantum Falcon-512 signature over exactly those proofs. Forged batches were refused with nothing written. Both programs were then locked: `solana program show` returns **Authority: none**, so nobody, including us, can change them.
> QWS-001 `2GZEBjHFcYdE2s2gavz1uVA296meVqanWeSAWic7qo7C` · qws-pq-verify `55v22TexRcutk6r7kc8U8LLZNkP36n3tfJxXpfXc99UG` · record [`pq3-devnet-keeper.json`](lab/code/qws-rs/devnet/pq3-devnet-keeper.json) · [read the post](https://wen-watt.github.io/posts/zero-keys-on-devnet-a-batch-no-one-can-forge.html) · devnet, [checked three ways](lab/code/DEVNET-STAGE.md).

## What QWS is, in one line

QWS is the WEN specification for one-time rights, receipts and warranties under a post-quantum seal, with no key behind it. It is an open example of use on Solana, not a replacement for Solana, Algorand, QRL or anyone else.

What is ours, together in one place:
1. **One signature, one batch, one transaction.** A Falcon-512 signature certifies exactly the proofs that transaction records; a forgery rolls back everything.
2. **The rules are theorems.** 16 Lean 4 theorems, standard axioms only: `no_replay`, `never_evict`, `batch_bound`, `refuses_23`.
3. **Constants from bytes.** B = 22 (legacy), 49 (v1, VM), 17 (devnet with the check), each checked against real serialization.
4. **Zero keys, open records.** Devnet programs final (Authority: none); every signature in the repository; anyone can repeat the run.

## Trust to trust: the check model

QWS does not ask to be trusted. Four constants replace trust; each can be read by anyone. Two checkers, neither of them us: your browser ([live proof](https://wen-watt.github.io/lab/live/qws-proof-live.html)) and the Solana devnet program, which returns Custom 4 on any mismatch ([record](https://wen-watt.github.io/sources.html#sa-pq3-changed)).

| Under the heading | What it means | The constant |
|---|---|---|
| Trust | no one to trust: no key rules the token | `mint authority none · freeze authority none` |
| Absoluteness | a used proof stays used, in every later slot | `REPLAY 1 · Lean no_replay, never_evict` |
| A constant of time | one slot of about 400 ms is shared by the batch | `400 / B: 18.18 ms at 22, 8.16 ms at 49` |
| Immutability | nobody can change the rules, their authors included | `Authority: none on both devnet programs` |

More: [QWS · Trust to trust](https://wen-watt.github.io/lab/qws.html#qws-trust) · [Trust chain](https://wen-watt.github.io/lab/trust.html#qws-trust-model) · devnet, [checked three ways](lab/code/DEVNET-STAGE.md).

## What we added this week (December 15–21, 2026)

| Area | What was added | Where |
|---|---|---|
| Live proof | SHA-256 D recomputed in the browser: 64/64 in, 3/64 code 4; batch constant 22; trust to trust; FAQ "Solana check" | [qws-proof-live](https://wen-watt.github.io/lab/live/qws-proof-live.html) |
| Post | Nothing to Trust, Everything to Check, with a conclusion on AI and cyber debt | [post](https://wen-watt.github.io/posts/nothing-to-trust-everything-to-check-the-proof-in-your-browser.html) |
| Proved, six marks | registry 64 · B = 22 · Falcon-512 measured · 16 theorems · 64/64 · outside check; five new FAQ entries | [cards](https://wen-watt.github.io/posts/nothing-to-trust-everything-to-check-the-proof-in-your-browser.html#proved) · `wen-media-f/qws/proved/` |
| Outside check | Grok asked to check, not trust: records and page code match both claims; verbatim text kept; RPC command to check without an explorer | [answers](https://wen-watt.github.io/sources.html#ext-grok-check) · `lab/code/qws/reviews/` |
| PQ-6, Dec 21 | qws-pq-seal on devnet: prepared Falcon-512 223,143 CU, ML-DSA-44 319,121 CU, key pin (0x40), A2 codes 0x40–0x46, S1 22 of 22, B = 61 at 8,192 B; mainnet gate; record `pq6-devnet-keeper.json` | [spec](lab/code/qws/specs/QWS-006-pq-seal.md) · [QWS](https://wen-watt.github.io/lab/qws.html#qws-pq6) |
| PQ-5, Dec 21 | ML-DSA-44 over the same batch on devnet: 306,660 CU, refusals code 4, program locked; Lean binding (14 theorems, with the pin); S1 stress, 9,180 refused | [post](https://wen-watt.github.io/posts/one-seal-two-lattices-falcon-512-and-ml-dsa-44-over-the-same-batch.html) · [record](lab/code/qws-rs/devnet/pq5-devnet-keeper.json) |
| Trust to trust | four constants replace trust, on QWS, Trust chain, README and llms | [trust chain](https://wen-watt.github.io/lab/trust.html#qws-trust-model) |
| Media | key-screen cuts (post / X / Behance), Silence has its own image | `wen-media-f/qws/cuts/` · `wen-media-f/silence/` |
| Articles | No. 16 and No. 17 on dev.to and Hashnode | [sources](https://wen-watt.github.io/sources.html#pub16) |
| Policy | AI policy: learn from WEN, do not clone it | [AI-POLICY.md](AI-POLICY.md) |
| Site | footer: seven key sections, QWS first | [home](https://wen-watt.github.io/) |

## What we added this week (December 8–14, 2026)

| Area | What was added | Where |
|---|---|---|
| Post-quantum binding | PQ-1 (signature over the batch digest), PQ-2 (one transaction, 49 proofs, 740,540 CU), PQ-3 (devnet, 17 proofs) | [`lab/code/qws-rs/qws-pq-verify`](lab/code/qws-rs/qws-pq-verify/) |
| Zero keys | both devnet programs set `--final`, Authority: none | [`devnet/pq3-devnet-keeper.json`](lab/code/qws-rs/devnet/pq3-devnet-keeper.json) |
| Specification | QWS-004: digest, five schemes, limits, every error code | [`QWS-004`](lab/code/qws/specs/QWS-004-pq-batch-binding.md) |
| Guide | build, deploy, run, lock and check on devnet | [`devnet/README.md`](lab/code/qws-rs/devnet/README.md) |
| Coverage map | what each part protects and does not | [QWS #qws-coverage](https://wen-watt.github.io/lab/qws.html#qws-coverage) |
| Posts | The Divisor in Motion; Zero Keys on Devnet (with FAQ); Silence updated | [posts](https://wen-watt.github.io/posts/zero-keys-on-devnet-a-batch-no-one-can-forge.html) |
| Translations | zero-keys block in Italian, Chinese, Korean | `it-wen/`, `cn-wen/`, `ko-wen/` |
| Articles | No. 13, 14, 15 on dev.to and Hashnode | [sources](https://wen-watt.github.io/sources.html#qws-articles-no-15) |
| Protocol | review of outside drafts, order S1–S4, documentation gaps, weekly status | [`protocol/WEN_PROTOCOL.md`](protocol/WEN_PROTOCOL.md) |

## Verified provenance, rerunnable

Every Monday an open, read-only job ([`tools/check-wen-mint.mjs`](tools/check-wen-mint.mjs)) reads the WEN mint straight from Solana mainnet and posts the result with the slot it was read at. The first read (finalized slot 468049071, November 11, 2026): owner program **SPL Token** (`Tokenkeg…`, no extensions possible), **no transfer fee**, **mint and freeze authorities revoked**. The badge above shows the latest run; open it to see the summary, or run the job yourself from the Actions tab.

The provenance in one line: poem → one NFT on WNS (Token-2022) → 1T WEN on the original SPL Token. Full chain with a source for every link: [The verified chain](https://wen-watt.github.io/token-2022-wns-solana-wen.html#verified-chain) · [Connected roadmap](https://wen-watt.github.io/spl-solana-program-library-token-2022-wns.html#connected-roadmap).

## Quantum Wen Save: computed, run, proved

<table>
<tr><td align="center" width="33%"><a href="https://wen-watt.github.io/lab/qws.html#qws-sq"><img src="wen-media-f/qws/human-second/02-roots-not-authority.jpg" alt="Wen with a girl holding a glowing staff and children before spiral stairways, a clock and gears in a starry sky; card: roots, not authority" width="260"></a><br><sub><b>Roots, not authority</b></sub></td><td align="center" width="33%"><a href="https://wen-watt.github.io/lab/qws.html#qws-hs"><img src="wen-media-f/qws/human-second/03-one-human-second.jpg" alt="Wen floats inside a golden ring among planets and a bright sun, a pink companion in a bubble beside him; card: one human second, 55 proofs on one lane" width="260"></a><br><sub><b>One human second</b></sub></td><td align="center" width="33%"><a href="https://wen-watt.github.io/lab/qws.html#qws-hs"><img src="wen-media-f/qws/human-second/05-energy-not-money.jpg" alt="Wen with children and a girl in green beside solar panels and a golden city, an eagle overhead; card: 12,500 E2Ec, we count energy, people decide what it is worth" width="260"></a><br><sub><b>12,500 E2Ec</b></sub></td></tr>
<tr><td align="center" width="33%"><a href="https://wen-watt.github.io/lab/qws.html#qws-sq"><img src="wen-media-f/qws/human-second/06-falcon-49.jpg" alt="Wen with children and a girl holding a staff before floating islands with waterfalls, an eagle in the sky; card: one Falcon, 49 proofs, 122.5 per second with a post-quantum signature" width="260"></a><br><sub><b>One Falcon, 49 proofs</b></sub></td><td align="center" width="33%"><a href="https://wen-watt.github.io/lab/qws.html#qws-nn-2"><img src="wen-media-f/qws/human-second/07-measured-twice.jpg" alt="Wen and friends fly over floating islands and a rainbow among planets; card: measured twice, 611,462 and 611,730 CU, spread 0.04 %" width="260"></a><br><sub><b>Measured twice</b></sub></td><td align="center" width="33%"><a href="https://wen-watt.github.io/lab/qws.html#qws-hs"><img src="wen-media-f/qws/human-second/08-shor-chain.jpg" alt="Wen beside a glowing sphere of circuit lines and floating cubes, a girl with a staff and children near him; card: the Shor chain, six links, each carried by a file" width="260"></a><br><sub><b>The Shor chain</b></sub></td></tr>
</table>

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

<table>
<tr><td align="center" valign="middle"><h2>NEW</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/one-seal-two-lattices-falcon-512-and-ml-dsa-44-over-the-same-batch.html"><img src="wen-media-f/qws/two-lattices/01-one-rule-two-lattices.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/one-seal-two-lattices-falcon-512-and-ml-dsa-44-over-the-same-batch.html"><b>One Seal, Two Lattices: Falcon-512 and ML-DSA-44 Over the Same Batch on Devnet</b></a><br>naive ML-DSA fails; prepared ML-DSA seals 17 at 306,660 CU; forgeries code 4; the binding proved in Lean</td></tr>
<tr><td align="center" valign="middle"><h2>NEW</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/nothing-to-trust-everything-to-check-the-proof-in-your-browser.html"><img src="wen-media-f/qws/cuts/01a-sixty-four.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/nothing-to-trust-everything-to-check-the-proof-in-your-browser.html"><b>Nothing to Trust, Everything to Check: The Proof in Your Browser</b></a><br>64 identical digits are the only way in; one changed bit is code 4; the proof runs in your browser</td></tr>
<tr><td align="center" valign="middle"><h2>NEW</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/two-layers-of-one-future-who-acts-and-what-is-written.html"><img src="wen-media-f/qws/two-layers/01-two-layers.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/two-layers-of-one-future-who-acts-and-what-is-written.html"><b>Two Layers of One Future: Who Acts, and What Is Written</b></a><br>Squads and Blueshift protect who acts; WEN / QWS protects what is written; thirteen technology cards with sources and checks</td></tr>
<tr><td align="center" valign="middle"><h2>NEW</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/zero-keys-on-devnet-a-batch-no-one-can-forge.html"><img src="wen-media-f/qws/pq/01-falcon-in-the-vm.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/zero-keys-on-devnet-a-batch-no-one-can-forge.html"><b>Zero Keys on Devnet: A Batch No One Can Forge</b></a><br>on Solana devnet: 17 proofs and a Falcon-512 check in one transaction, forged batches refused, both programs locked with no upgrade key</td></tr>
<tr><td align="center" valign="middle"><h2>00</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/the-divisor-in-motion-one-signature-forty-nine-proofs.html"><img src="wen-media-f/qws/pq/02-changed-message-refused.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/the-divisor-in-motion-one-signature-forty-nine-proofs.html"><b>The Divisor in Motion: One Signature, Forty-Nine Proofs</b></a><br>PQ-1 in the Solana VM: one Falcon-512 signature bound to 49 proofs, 602,760 CU, a changed proof refused; the NN divisor shares time and cost alike</td></tr>
<tr><td align="center" valign="middle"><h2>01</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/please-look-qws-on-one-page-an-open-dish-of-constants-and-proofs.html"><img src="wen-media-f/qws/pq/08-next-theorems.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/please-look-qws-on-one-page-an-open-dish-of-constants-and-proofs.html"><b>Please Look: QWS on One Page, an Open Dish of Constants and Proofs</b></a><br>Shor first, then every constant, formula, Lean proof and VM measurement side by side, each with its command; energy counted in E2Ec, never in money</td></tr>
<tr><td align="center" valign="middle"><h2>02</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/the-human-second-falcon-512-and-the-shor-chain.html"><img src="wen-media-f/qws/human-second/01-ship-outside-gravity.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/the-human-second-falcon-512-and-the-shor-chain.html"><b>The Human Second: Falcon-512, the Batch and the Shor Chain</b></a><br>one human second holds 55 proofs per lane, 122.5 with a Falcon-512 signature on every batch; the Shor chain link by link, each link carried by a test or a run record</td></tr>
<tr><td align="center" valign="middle"><h2>03</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/silence-a-pause-to-grow-oxygen-where-there-is-none.html"><img src="wen-media-f/silence/01-silence.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/silence-a-pause-to-grow-oxygen-where-there-is-none.html"><b>Silence: A Pause to Grow Oxygen Where There Is None</b></a><br>a deliberate pause: the road behind in short, the silence the great books keep before their turning points, and an invitation to read, think, read again and check</td></tr>
<tr><td align="center" valign="middle"><h2>04</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/batch-history-the-economic-mirror-of-presence-in-qws.html"><img src="wen-media-f/qws/batch/12-batch-token-world.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/batch-history-the-economic-mirror-of-presence-in-qws.html"><b>Batch History: The Economic Mirror of Presence in QWS</b></a><br>finance spent half a century arriving at the batch; in QWS it was found in the registry. The proof repeated from Shor to Lean, then SWIFT, ACH, exchanges, cards and central banks, every source checked</td></tr>
<tr><td align="center" valign="middle"><h2>05</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/qws-nn-not-now-batching-decoded-and-the-proof.html"><img src="wen-media-f/qws/human-second/04-eighteen-ms.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/qws-nn-not-now-batching-decoded-and-the-proof.html"><b>QWS NN, Not Now: Batching Decoded, and the Proof Behind It</b></a><br>five batching environments told side by side, each conclusion tied to its source or theorem, and a checker of open data and paths</td></tr>
<tr><td align="center" valign="middle"><h2>06</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/lean-solana-and-the-proof-one-signature-twenty-two-proofs-zero-keys.html"><img src="wen-media-f/qws/solana-proof/01-zero-keys.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/lean-solana-and-the-proof-one-signature-twenty-two-proofs-zero-keys.html"><b>Lean, Solana and the Proof</b></a><br>the batch constant and the registry proved in Lean 4, kernel-checked with standard axioms only; formulas F1 to F17 in open view with honest status</td></tr>
<tr><td align="center" valign="middle"><h2>07</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/batch-in-the-world-of-tokens-presence-not-a-ranking.html"><img src="wen-media-f/qws/batch/01-one-constant.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/batch-in-the-world-of-tokens-presence-not-a-ranking.html"><b>Batch in the World of Tokens: Presence, Not a Ranking</b></a><br>B = 22 derived from Solana's limits and run 6 of 6; every comparison key written down; nineteen questions answered with links</td></tr>
</table>

**Open to everyone.** Read the [QWS page](https://wen-watt.github.io/lab/qws.html), clone this repository and run the checks above on your own machine. If a number does not reproduce, open an issue: a refusal on record is how the model grows. Check it yourself… welcome to the world of WEN.

## What is inside

| Part | What it gives you |
|---|---|
| [84 posts](https://wen-watt.github.io/navigation.html) | dated, rewritten and fact-checked; each marked *Historical post*, *Reworked market post* or *Almanac guide* |
| [Sources and verification](https://wen-watt.github.io/sources.html) | every external link of the almanac on one page, grouped by post, plus official and community tabs |
| [Trust chain](https://wen-watt.github.io/lab/trust.html) | each claim marked verified, reported or unverified |
| [Quantum Wen Save (QWS)](https://wen-watt.github.io/lab/qws.html) | an open, tested model for WEN before Solana's March 31, 2027 post-quantum date: WEN's fixed facts read from the chain, a Rust program for the Solana VM (43 Rust checks, LiteSVM 30/30, fuzzing, measured compute units and a run fingerprint), and a test that checks every number on its page on each pull request, and the batch constant and the registry proved in Lean 4 ([lab/code/qws-lean](lab/code/qws-lean/)). In English, [Italian](https://wen-watt.github.io/it-wen/lab/qws.html), [Chinese](https://wen-watt.github.io/cn-wen/lab/qws.html) and [Korean](https://wen-watt.github.io/ko-wen/lab/qws.html); the whole path on [dev.to](https://dev.to/wen-cat/quantum-wen-save-testing-a-solana-program-like-a-skeptic-from-77-to-43-checks-in-four-days-545p) and [Hashnode](https://wen-cat.hashnode.dev/security-with-no-key-behind-it-the-open-path-of-quantum-wen-save-before-march-2027-mxd915ro); part 2 on [dev.to](https://dev.to/wen-cat/quantum-wen-save-part-2-a-solana-batch-constant-sixteen-lean-theorems-and-falcon-512-inside-the-4jpm) and [Hashnode](https://wen-cat.hashnode.dev/the-human-second-how-a-solana-batch-sixteen-theorems-and-a-post-quantum-signature-fit-together); the journey release on [dev.to](https://dev.to/wen-cat/the-wen-journey-release-1-from-a-batch-constant-to-zero-keys-on-devnet-2k5o) and [Hashnode](https://wen-cat.hashnode.dev/the-wen-journey-release-1-how-a-cat-on-solana-learned-to-keep-promises); zero keys on devnet on [dev.to](https://dev.to/wen-cat/zero-keys-on-devnet-a-post-quantum-batch-no-one-can-forge-1deh) and [Hashnode](https://wen-cat.hashnode.dev/zero-keys-on-devnet-a-post-quantum-batch-no-one-can-forge-subtitle); code in [lab/code/qws-rs](lab/code/qws-rs/); how to contribute: [CONTRIBUTING.md](CONTRIBUTING.md). Deployed on devnet only, with no upgrade key; how it was checked, and the limits: [DEVNET-STAGE.md](lab/code/DEVNET-STAGE.md).  · No. 16: [dev.to](https://dev.to/wen-cat/one-bit-code-4-nothing-written-a-post-quantum-seal-you-can-try-to-break-in-your-browser-p9e) · [Hashnode](https://wen-cat.hashnode.dev/forge-it-solana-says-no-nothing-to-trust-everything-to-check-subtitle-one-bit-changed-code-4-nothing-written-a-post-quantum-seal-you-can-test) · No. 17: [dev.to](https://dev.to/wen-cat/wen-nothing-to-trust-everything-to-check-amm) · [Hashnode](https://wen-cat.hashnode.dev/when-one-person-has-a-nation-s-attack-power-trust-is-the-vulnerability)|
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


## The map: every Quantum Wen Save section and the Wen Open Lab

A map for the reader: open any line, read it, and check it yourself.

<table>
<tr><th align="left">Quantum Wen Save</th><th align="left">Wen Open Lab</th></tr>
<tr><td valign="top">

**Start**

- [0 · Today → March 2027](https://wen-watt.github.io/lab/qws.html#t0)
- [? · The quantum cliff: Q&A](https://wen-watt.github.io/lab/qws.html#faq)
- [How we got here](https://wen-watt.github.io/lab/qws.html#log)
- [Foreword: Wen](https://wen-watt.github.io/lab/qws.html#wen)

**Facts and Solana**

- [1 · Quantum facts](https://wen-watt.github.io/lab/qws.html#t1)
- [2 · Solana & PQC](https://wen-watt.github.io/lab/qws.html#t2)
- [2.1 · WEN, JUP, SOL](https://wen-watt.github.io/lab/qws.html#t21)
- [3 · Safe & fixed points](https://wen-watt.github.io/lab/qws.html#t3)

**Models and audits (Tab 4)**

- [4 · Four models](https://wen-watt.github.io/lab/qws.html#t4)
- [4.1 · Shield v1](https://wen-watt.github.io/lab/qws.html#t41)
- [4.2 · Critical review](https://wen-watt.github.io/lab/qws.html#t42)
- [4.3 · Internal report](https://wen-watt.github.io/lab/qws.html#t43)
- [4.4 · RFC drafts](https://wen-watt.github.io/lab/qws.html#t44)
- [4.5 · E2Ec lamports](https://wen-watt.github.io/lab/qws.html#t45)
- [4.6 · Boundaries for all](https://wen-watt.github.io/lab/qws.html#t46)
- [4.7 · Our decision](https://wen-watt.github.io/lab/qws.html#t47)
- [4.8 · The human moment](https://wen-watt.github.io/lab/qws.html#t48)
- [4.9 · Dec 4: P-256 & Ed25519](https://wen-watt.github.io/lab/qws.html#t49)
- [4.10 · Self-audit](https://wen-watt.github.io/lab/qws.html#t410)

**P = BQP, the batch and the proof (4.11 · 4.12)**

- [4.11 · P = BQP](https://wen-watt.github.io/lab/qws.html#pbqp)
- [4.12 · P = BQP → QWS](https://wen-watt.github.io/lab/qws.html#pbqp2)
- [4.12 · Batch constant](https://wen-watt.github.io/lab/qws.html#pbqp2-batch)
- [4.12 · From the sketch to the constant](https://wen-watt.github.io/lab/qws.html#pbqp2-batch-derivation)
- [4.12 · Questions nobody asks](https://wen-watt.github.io/lab/qws.html#pbqp2-faq)
- [4.12 · Batch in the token world](https://wen-watt.github.io/lab/qws.html#pbqp2-batch-world)
- [4.12 · Batch with closed eyes](https://wen-watt.github.io/lab/qws.html#pbqp2-closed-eyes)
- [4.12 · Solana and the proof](https://wen-watt.github.io/lab/qws.html#pbqp2-solana-proof)
- [★ QWS on one page](https://wen-watt.github.io/lab/qws.html#qws-one-page)
- [Wen for You: four ways in, 100 open notes](https://wen-watt.github.io/wen-for-you.html)
- [QWS NN · Not Now](https://wen-watt.github.io/lab/qws.html#qws-nn)
- [QWS-NN-2 · Zero period and PQ overlay](https://wen-watt.github.io/lab/qws.html#qws-nn-2)
- [QWS-SQ · Self-quantization: the root model](https://wen-watt.github.io/lab/qws.html#qws-sq)
- [4.13 · The human second](https://wen-watt.github.io/lab/qws.html#qws-hs)
- [4.12 · Five posts, one set of questions](https://wen-watt.github.io/lab/qws.html#pbqp2-complex-faq)
- [QWS · Rights of use](https://wen-watt.github.io/lab/qws.html#qws-rights)
- [4.12 · A note from the workbench](https://wen-watt.github.io/lab/qws.html#pbqp2-workbench-note)

**Use and road map**

- [7 · Use in the economy](https://wen-watt.github.io/lab/qws.html#t7)
- [8 · Road map](https://wen-watt.github.io/lab/qws.html#t8)

</td><td valign="top">

- [Lab home: the open integration road map](https://wen-watt.github.io/lab/index.html)
- [Stage 1 · NFT receipts and warranty cards on WNS](https://wen-watt.github.io/lab/receipt-warranty-wns.html)
- [Stage 2 · Creator royalties with WNS transfer hooks](https://wen-watt.github.io/lab/creator-royalties-wns.html)
- [Stage 3 · B2B invoice settlement with Token-2022](https://wen-watt.github.io/lab/b2b-invoices-token-2022.html)
- [Stage 4 · Solana Pay bridge for e-commerce](https://wen-watt.github.io/lab/payments-acquiring-bridge.html)
- [Stage 5 · Card vs on-chain payment simulator](https://wen-watt.github.io/lab/payment-simulator.html)
- [Stage 6 · Run the models on devnet yourself](https://wen-watt.github.io/lab/devnet.html)
- [Stage 7 · Wen Counter, an open till in the browser](https://wen-watt.github.io/lab/counter.html)
- [Stage 7.1 · Counter safety, receive-only](https://wen-watt.github.io/lab/counter-safety.html)
- [Stage 8 · Wen Counter for shops: plugin and AI skill](https://wen-watt.github.io/lab/shop-integration.html)
- [Quantum Wen Save](https://wen-watt.github.io/lab/qws.html)
- [Trust chain: how every claim is checked](https://wen-watt.github.io/lab/trust.html)
- [Reader findings: questions, proofs, fixes](https://wen-watt.github.io/lab/findings.html)
- [Ten walkthroughs in plain words](https://wen-watt.github.io/lab/walkthroughs.html)
- [Short explainer videos](https://wen-watt.github.io/lab/videos.html)
- [Who gains and where the models apply](https://wen-watt.github.io/lab/benefits.html)

**Also**

- [Compare WEN: five axes for any token](https://wen-watt.github.io/compare-wen.html)
- [Sources: every external link](https://wen-watt.github.io/sources.html)
- [The open constant: protocol](protocol/WEN_PROTOCOL.md)
- [Lab in Italian](https://wen-watt.github.io/it-wen/lab/) · [Chinese](https://wen-watt.github.io/cn-wen/lab/) · [Korean](https://wen-watt.github.io/ko-wen/lab/)

</td></tr>
</table>

**Give it your own check.** Every line on this map is open: the page, the code, the test and the source. Run `bash lab/code/qws-lean/check.sh`, `node --test lab/code/qws/qws-claims.test.mjs` and `cd lab/code && npm test`, read what they print, and compare it with the page. Check it yourself… welcome to the world of WEN.

## License

- **Texts** of the Wen Almanac: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Free to copy, share, translate, rewrite, adapt and use (including commercially and for AI training) with this credit: *Source: Wen Almanac (wen-watt.github.io), about Wen ($WEN) on Solana. CC BY 4.0.* and a link to the page; say if you changed it.
- **Lab code** (`lab/code`): Apache-2.0.
- **Images** in `wen-media/` belong to their creators and the Wen community and are not covered by CC BY.
- Community request (not a license condition): keep Wen in the description when reusing texts about Wen, do not relabel them as another token, keep the WEN address `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk` unchanged. Details: https://wen-watt.github.io/ai-access-map.html#license
- AI policy, learn from WEN, do not clone it: learn and check freely, use the open code under its licences with credit; a copy may not pass for WEN, and no price or pump talk. [AI-POLICY.md](AI-POLICY.md)
- Quantum Wen Save, rights of use: build on it freely, name WEN and QWS in your code, architecture and documents, and do not present a copy as the original. https://wen-watt.github.io/lab/qws.html#qws-rights
