# Wen Almanac — the open, fact-checked record of the Wen cat on Solana

[![The record of WEN, every day](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-record.yml/badge.svg)](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-record.yml) [![Check WEN mint](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-mint.yml/badge.svg)](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-mint.yml) [![Check links](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-links.yml/badge.svg)](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-links.yml)

**Site:** https://wen-watt.github.io/ · **QWS, live:** https://wen-watt.github.io/qws/ · **Rights, one document:** [RIGHTS.md](RIGHTS.md), [as a page](https://wen-watt.github.io/qws/protocol/) · **Gateway:** https://wen-crypto.com/

<!-- status:start -->
> **Where QWS stands.** Version 2 is complete and locked on Solana devnet: program `Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3`, no upgrade key, 42 of 42 bad attempts refused. Protocol 1.2 is adopted, and outside witnesses hold its date. The proof is the expert opinion on the rule: 47 theorems in Lean 4 that the kernel checks on your own machine. They need no title, no signature and no trust in us. The program around them is tested, not proved, no third-party security audit has been made, and nothing runs on mainnet. Whoever adopts QWS decides that, has it certified where that is required, and answers for it.
<!-- status:end -->

Wen began as a poem. On December 23, 2023 @weremeow (Meow), co-founder of Jupiter, published "A Love Letter to Wen Bros"; it was minted as an NFT with WNS on Token-2022 and split into one trillion tokens on the original SPL Token program, airdropped to more than a million Solana wallets in January 2024, and grew into the **Wen New Standard (WNS)** — an open way to build NFTs on Token-2022. This repository is a community almanac of that story, kept as history and usefulness: no prices, no forecasts, no exchange links.

The one real WEN is the Solana mint `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`. Names and tickers can be copied; the address cannot.

## Rights: one document

**Open to everyone, for commercial work too. One duty: say which decisions of QWS you use, and that the ground is WEN.** You decide about your own use, and you carry the responsibility.

| Where | What you find |
|---|---|
| [**Where WEN comes from**](RIGHTS.md#where-wen-comes-from) | first of all: the poem of @weremeow, and its NFT, the mint and the burn as the network shows them |
| [**RIGHTS.md**](RIGHTS.md) | all rights on one page: what holds for you, the line to copy, every document that belongs to it, and which one comes first if two differ |
| [**The same on the web**](https://wen-watt.github.io/qws/protocol/) | with the whole protocol, version 1.2, the path of proof and the questions |
| [PROTOCOL.md](lab/code/PROTOCOL.md) | the rules, and [section 11](lab/code/PROTOCOL.md#11-proof-decision-responsibility): what the proof settles, who decides, who is responsible |
| [PROVENANCE.md](lab/code/PROVENANCE.md) · [what it is built from](lab/code/qws/RIGHTS.md) · [the time of the decisions](lab/code/qws/adoption/README.md) | the evidence: fifteen decisions, P1 to P15, inputs and patents, two clocks |
| [LICENSE.md](LICENSE.md) · [NOTICE](lab/code/NOTICE) · [AI-POLICY.md](AI-POLICY.md) | the licences, the names that travel with the code, learn and do not clone |

The path: [wen-watt.github.io](https://wen-watt.github.io/) → [QWS, live](https://wen-watt.github.io/qws/) → [rights](https://wen-watt.github.io/qws/protocol/) → [start today](https://wen-watt.github.io/qws/start/).

## Quantum Wen Save (QWS): the result

**One-time records on Solana under a post-quantum seal, with no key behind the rules.** QWS is the WEN specification for one-time rights, receipts and warranties. It is an open example of use on Solana devnet, not a replacement for Solana, Algorand, QRL or anyone else.

> In one QWS-001 registry, a proof enters once per sender and epoch. The entry is 32 bytes: a hash of the proof, the sender, the mint and the epoch. An entry is sealed when conditions S1 to S5 hold. If any instruction of its transaction fails, none of its entries stay.

[**You are invited: start today**](https://wen-watt.github.io/qws/start/) · [**The key and the message for engineers**](https://wen-watt.github.io/qws/key/) · [the protocol: open rights, one duty](https://wen-watt.github.io/qws/protocol/) · [graphs to copy](https://wen-watt.github.io/lab/graphs.html) · [everything by topic](https://wen-watt.github.io/topics.html) · [Falcon-512 and ML-DSA-44, the facts](https://wen-watt.github.io/qws/falcon-512-ml-dsa-44/) · [the result in one file](lab/code/RESULT.md) · [read devnet live](https://wen-watt.github.io/qws/) · [how it was checked](lab/code/DEVNET-STAGE.md)

| Code | Constant | In plain words |
|---|---|---|
| [K1](https://wen-watt.github.io/qws/key/#K1) | Entry | One registry entry is SHA-256 of five fields: the domain QWS-001/nullifier/v0, the proof, the sender, the mint and the epoch. Before each field goes its length as u32 big-endian; the epoch itself is u64 little-endian. The entry holds the hash only. |
| [K2](https://wen-watt.github.io/qws/key/#K2) | Batch | The digest D is SHA-256 of the domain QWS-PQ1/batch/v0, the QWS-001 program, the mint, the registry, the epoch (u64 LE), the count (u16 LE) and the proofs in order, joined without lengths. The sender, the seal program, the algorithm, the network and an expiry are not in D. |
| [K3](https://wen-watt.github.io/qws/key/#K3) | Order | In the recorded transactions two budget commands come first, then k UseProof commands of QWS-001, then one check. Each UseProof looks for a repeat, then for room, then writes. The check looks at owners, the pin, the registry header, D and the seal, in this order. One failure rolls everything back. |
| [K4](https://wen-watt.github.io/qws/key/#K4) | Records per transaction | 22 records without a seal take 1,210 bytes. 17 with a seal take 1,230 of 1,232. In a v1 transaction 61 with a seal take 3,322 bytes, and the limit of 64 instructions binds, not the bytes. |
| [K5](https://wen-watt.github.io/qws/key/#K5) | Work on devnet | Version 1: 17 records with a seal, both keys prepared and pinned, on two deployments: Falcon-512 used 223,143 and 223,287 compute units, ML-DSA-44 319,121 and 318,988. The two seals covered the same 17 records, each in its own registry. |
| [K6](https://wen-watt.github.io/qws/key/#K6) | Work in the Solana VM | Three runs in CI. ML-DSA-44 used 401,775 compute units at 49 records and 433,195 at 61, the same each time. Falcon-512 used 296,113 to 306,150 at 49 and 327,283 to 337,318 at 61. |
| [K7](https://wen-watt.github.io/qws/key/#K7) | Transactions before the first seal | The sealing transaction is the last step. Registry, key, pin and signature need 8 transactions before it for Falcon-512 and 16 for ML-DSA-44. Each later batch needs 2 or 5 for its new signature. The ML-DSA-44 key is prepared once. |
| [K8](https://wen-watt.github.io/qws/key/#K8) | Refusals | Version 1: 11 bad attempts, 2 seals, 2 deployments: 44 of 44 refused with the expected code. 4 is another batch or a seal that does not verify, 0x40 another key, 0x44 a second pin, 0x45 a pin without the registry's signature, 1 a repeat. The registries read 0, 0, 17, 17. Version 2 refused 42 of 42, K14. |
| [K9](https://wen-watt.github.io/qws/key/#K9) | Room | A registry in these runs has 64 places in 2,092 bytes. A repeat is refused with REPLAY 1, a new entry without room with FULL 2, and no entry is ever removed. Two full batches of 22 fit and leave 20 places; three sealed batches of 17 fit and leave 13. |
| [K10](https://wen-watt.github.io/qws/key/#K10) | Accounts apart | QWS-001 has one more kind of account, and its commands write only to an account of exactly 376 bytes. A registry takes 44 + 32c bytes. No whole c gives 376, so no other command of the program can write over a registry. |
| [K11](https://wen-watt.github.io/qws/key/#K11) | Same bytes | The seal program 6nit2t… on devnet has the hash of the build that CI repeats from this source with solana-verify and --arch v3. This holds for 6nit2t… only. The earlier Grau9… was built on the keeper's machine, and QWS-001 has no such record yet. |
| [K12](https://wen-watt.github.io/qws/key/#K12) | No upgrade key | All five programs of version 1 on devnet show Authority: none, and so does version 2. Nobody can change them. A fix is a new program at a new address. |
| [K13](https://wen-watt.github.io/qws/key/#K13) | Proved in a model | Version 1: 30 Lean 4 theorems, 16 in QWS.lean and 14 in Binding.lean, checked by the kernel without added axioms. They speak about a model. Three things are assumed by name: D has no collision, the key hash has no collision, and the seal accepts one digest, the signed one. A key that signs many batches is covered in the model of version 2, K14: 77 theorems in all, 47 for version 2. |
| [K14](https://wen-watt.github.io/qws/key/#K14) | Version 2, on devnet, locked | Version 2 is one program for the registry and the seal. Nothing is written without a seal, the seal names the sender, and a proof enters a registry once for everyone. 28 records fit in one legacy transaction of 1,221 bytes. In the Solana VM, with 1,008 entries already there, they took 202,225 CU with Falcon-512 and 298,036 CU with ML-DSA-44. The program is tested on the host and in the VM, and its model is proved in 47 theorems. It runs on Solana devnet since December 22, 2026 at Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3, with no upgrade key: 42 of 42 bad attempts were refused with the expected code. |

**When an entry is sealed.** S1: The check was made by qws-pq-seal (6nit2t… or Grau9…), the program that knows the pin. S2: The fourth account of the check is this registry. S3: The transaction succeeded. S4: Every UseProof of this registry in that transaction is a top-level instruction. The check does not see one made inside another program's call. S5: The sender is the one you expect. All five together; finding a seal check in the transaction is not enough.

**The limits**, in the same breath: L1: QWS-001 does not ask for the seal. An entry without S1 to S5 is an entry, not a sealed one. L2: A version 1 registry is open: any signer may enter any 32 bytes, so its places are shared. L3: The seal does not name the sender. The same sealed batch sent from another address counts as new entries. L4: The entry keeps no trace of the seal. The proof of sealing is the transaction, and devnet history may be reset; the records in this repository stay. L5: The epoch is a number in the instruction. It is not compared with the clock. L6: What a proof stands for is decided by the application. The program sees 32 bytes. The runs used test values and a test mint. L7: The chain does not say which registry is the official one, or which comes next. The issuer says it. L8: SHA-256, Falcon-512 and ML-DSA-44 are taken as published. Runs are tests, Lean proves a model. L2, L3 and S4 were read from the source, not run. No third-party security audit has been made.

**Where to look.** What a reader of a few files cannot see, from the digests D to the axioms of every theorem, has its place listed as [W1 to W13](https://wen-watt.github.io/qws/key/#where).

Mainnet is a separate decision, and nothing is deployed there. The code and the records are mirrored in [wen-watt/qws](https://github.com/wen-watt/qws).

### Trust to trust: the check model

QWS does not ask to be trusted. Four constants replace trust; each can be read by anyone. Two checkers, neither of them us: your browser ([live proof](https://wen-watt.github.io/lab/live/qws-proof-live.html)) and the Solana devnet program, which returns Custom 4 on a changed batch ([record](https://wen-watt.github.io/sources.html#sa-pq3-changed)).

| Under the heading | What it means | The constant |
|---|---|---|
| Trust | no one to trust: no key rules the token | `mint authority none · freeze authority none` |
| Absoluteness | a proof used by a sender stays used, in every later slot | `REPLAY 1 · Lean no_replay, never_evict` |
| A constant of time | one slot of about 400 ms is shared by the batch | `400 / B: 18.18 ms at 22, 8.16 ms at 49` |
| Immutability | nobody can change the rules, their authors included | `Authority: none on all five devnet programs` |

More: [QWS · Trust to trust](https://wen-watt.github.io/lab/qws.html#qws-trust) · [Trust chain](https://wen-watt.github.io/lab/trust.html#qws-trust-model).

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
<tr><td align="center" valign="middle"><h2>NEW</h2></td><td width="190"><a href="https://wen-watt.github.io/posts/one-seal-two-lattices-falcon-512-and-ml-dsa-44-over-the-same-batch.html"><img src="wen-media-f/qws/two-lattices/01-one-rule-two-lattices.jpg" alt="" width="180"></a></td><td><a href="https://wen-watt.github.io/posts/one-seal-two-lattices-falcon-512-and-ml-dsa-44-over-the-same-batch.html"><b>One Seal, Two Lattices: Falcon-512 and ML-DSA-44 Over the Same 17 Records on Devnet</b></a><br>naive ML-DSA fails; prepared ML-DSA seals 17 at 306,660 CU; forgeries code 4; the binding proved in Lean</td></tr>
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
| [Quantum Wen Save (QWS)](https://wen-watt.github.io/lab/qws.html) | an open, tested model for WEN before Solana's post-quantum date, February 2027: WEN's fixed facts read from the chain, a Rust program for the Solana VM (43 Rust checks, LiteSVM 30/30, fuzzing, measured compute units and a run fingerprint), and a test that checks every number on its page on each pull request, and the batch constant and the registry proved in Lean 4 ([lab/code/qws-lean](lab/code/qws-lean/)). In English, [Italian](https://wen-watt.github.io/it-wen/lab/qws.html), [Chinese](https://wen-watt.github.io/cn-wen/lab/qws.html) and [Korean](https://wen-watt.github.io/ko-wen/lab/qws.html); the whole path on [dev.to](https://dev.to/wen-cat/quantum-wen-save-testing-a-solana-program-like-a-skeptic-from-77-to-43-checks-in-four-days-545p) and [Hashnode](https://wen-cat.hashnode.dev/security-with-no-key-behind-it-the-open-path-of-quantum-wen-save-before-march-2027-mxd915ro); part 2 on [dev.to](https://dev.to/wen-cat/quantum-wen-save-part-2-a-solana-batch-constant-sixteen-lean-theorems-and-falcon-512-inside-the-4jpm) and [Hashnode](https://wen-cat.hashnode.dev/the-human-second-how-a-solana-batch-sixteen-theorems-and-a-post-quantum-signature-fit-together); the journey release on [dev.to](https://dev.to/wen-cat/the-wen-journey-release-1-from-a-batch-constant-to-zero-keys-on-devnet-2k5o) and [Hashnode](https://wen-cat.hashnode.dev/the-wen-journey-release-1-how-a-cat-on-solana-learned-to-keep-promises); zero keys on devnet on [dev.to](https://dev.to/wen-cat/zero-keys-on-devnet-a-post-quantum-batch-no-one-can-forge-1deh) and [Hashnode](https://wen-cat.hashnode.dev/zero-keys-on-devnet-a-post-quantum-batch-no-one-can-forge-subtitle); code in [lab/code/qws-rs](lab/code/qws-rs/); how to contribute: [CONTRIBUTING.md](CONTRIBUTING.md). Deployed on devnet only, with no upgrade key; how it was checked, and the limits: [DEVNET-STAGE.md](lab/code/DEVNET-STAGE.md).  · No. 16: [dev.to](https://dev.to/wen-cat/one-bit-code-4-nothing-written-a-post-quantum-seal-you-can-try-to-break-in-your-browser-p9e) · [Hashnode](https://wen-cat.hashnode.dev/forge-it-solana-says-no-nothing-to-trust-everything-to-check-subtitle-one-bit-changed-code-4-nothing-written-a-post-quantum-seal-you-can-test) · No. 17: [dev.to](https://dev.to/wen-cat/wen-nothing-to-trust-everything-to-check-amm) · [Hashnode](https://wen-cat.hashnode.dev/when-one-person-has-a-nation-s-attack-power-trust-is-the-vulnerability)|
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
- [The result, in constants](https://wen-watt.github.io/lab/qws.html#qws-completed)
- [The key and the message](https://wen-watt.github.io/qws/key/) · [its nine cards](https://wen-watt.github.io/wen-media.html#qws-message) · [read in public](https://wen-watt.github.io/sources.html#ext-message-check) · [where to begin](https://wen-watt.github.io/qws/key/#start) · [Keccak in a sealed batch](lab/code/qws/notes/keccak-share.md) · [notes for integrators](lab/code/qws-rs/qws-sealed/README.md) · [what is theirs, what is ours](lab/code/qws/notes/ours-and-theirs.md)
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
- [QWS · Rights, one document](https://wen-watt.github.io/qws/protocol/) · [the block in the model](https://wen-watt.github.io/lab/qws.html#qws-rights)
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
- **Lab code** (`lab/code`): Apache-2.0 ([LICENSE](lab/code/LICENSE), [NOTICE](lab/code/NOTICE)). **Name the base, then build on it:** [the record of decisions](lab/code/PROVENANCE.md). All terms in one place: [LICENSE.md](LICENSE.md) · how to cite: [CITATION.cff](CITATION.cff).
- **Images** in `wen-media/` belong to their creators and the Wen community and are not covered by CC BY.
- Community request (not a license condition): keep Wen in the description when reusing texts about Wen, do not relabel them as another token, keep the WEN address `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk` unchanged. Details: https://wen-watt.github.io/ai-access-map.html#license
- AI policy, learn from WEN, do not clone it: learn and check freely, use the open code under its licences with credit; a copy may not pass for WEN, and no price or pump talk. [AI-POLICY.md](AI-POLICY.md)
- Quantum Wen Save, rights of use: build on it freely, name WEN and QWS in your code, architecture and documents, and do not present a copy as the original: [RIGHTS.md](RIGHTS.md)
