# Provenance: what was decided here, when, and how to build on it

> **Key note. Name the base, then build on it.** QWS is a model put together here, decision by decision. Each decision below has a date, a file, its bytes, its fingerprint and, where it ran, a slot on Solana. Take it, learn from it, extend it. Whoever takes the model says whose it is: **Quantum Wen Save (QWS), on the ground of WEN**.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

We ask for no credit to a person. The credit goes to WEN: a token that has had no mint key and no freeze key since launch, and that gave this model its first rule. The people and the digital minds who worked on it stay in the background, and the work is open to everyone.

## The record
<!-- table -->
| Code | The decision | Merged by GitHub | First version | SHA-256 | Solana devnet |
|---|---|---|---|---|---|
| <a id="p1"></a>**P1** | One proof, one record: a used proof is not taken again, and a full registry removes nothing | 2026-12-04 12:50 UTC, [#57](https://github.com/wen-watt/wen-watt.github.io/pull/57) | [QWS-001-nullifier.md](https://github.com/wen-watt/wen-watt.github.io/blob/ae785e9a7185a201e77544357568f6b924541185/lab/code/qws/specs/QWS-001-nullifier.md), 917 bytes (0.9 KB) | `a1781c42dc5e4819…` | slot 532,754,108 |
| <a id="p2"></a>**P2** | The ground is WEN: fixed facts with no key behind them, checked by code | 2026-12-04 13:12 UTC, [#59](https://github.com/wen-watt/wen-watt.github.io/pull/59) | [wen_custody.rs](https://github.com/wen-watt/wen-watt.github.io/blob/15eb59b33ff5bcbfa53749b3770fef88d2ab8a24/lab/code/qws-rs/qws-core/src/wen_custody.rs), 7,833 bytes (7.6 KB) | `5b1f01059a5221c5…` |  |
| <a id="p3"></a>**P3** | The batch constant: how many proofs one signature carries, computed from real bytes | 2026-12-10 20:35 UTC, [#119](https://github.com/wen-watt/wen-watt.github.io/pull/119) | [batch-constant.mjs](https://github.com/wen-watt/wen-watt.github.io/blob/6a5a688e6be98501efdfccaa2fe242c80f7f8c35/lab/code/qws/batch-constant.mjs), 5,444 bytes (5.3 KB) | `8ba3003e7abadd4e…` |  |
| <a id="p4"></a>**P4** | The rule as theorems about a model: no repeat, nothing evicted, one success is one new entry | 2026-12-11 00:16 UTC, [#131](https://github.com/wen-watt/wen-watt.github.io/pull/131) | [QWS.lean](https://github.com/wen-watt/wen-watt.github.io/blob/11924d6b18dbdbea1a0409d4e8ef0de0b2b5b606/lab/code/qws-lean/QWS.lean), 3,192 bytes (3.1 KB) | `1e5c72cfe782c22b…` |  |
| <a id="p5"></a>**P5** | From TT to NN: a proof is used in one moment, and that moment becomes the past once | 2026-12-11 08:47 UTC, [#141](https://github.com/wen-watt/wen-watt.github.io/pull/141) | [qws.html](https://github.com/wen-watt/wen-watt.github.io/blob/d989019c2e53a2e082665fe73f6f5376b11735b3/lab/qws.html), 381,917 bytes (373 KB) | `8fa1a5d22169266f…` |  |
| <a id="p6"></a>**P6** | One post-quantum seal over the whole batch: the digest names the program, the registry and every proof | 2026-12-13 22:36 UTC, [#186](https://github.com/wen-watt/wen-watt.github.io/pull/186) | [QWS-004-pq-batch-binding.md](https://github.com/wen-watt/wen-watt.github.io/blob/7d46fdb4783380e1872b4239473edd7a17cb893e/lab/code/qws/specs/QWS-004-pq-batch-binding.md), 4,109 bytes (4 KB) | `4b59479a73653ba0…` | slot 532,754,362 |
| <a id="p7"></a>**P7** | Two layers: who acts, and what is written | 2026-12-15 22:27 UTC, [#194](https://github.com/wen-watt/wen-watt.github.io/pull/194) | [two-layers-of-one-future-who-acts-and-what-is-written.html](https://github.com/wen-watt/wen-watt.github.io/blob/64c91f07a045a112e02701e0d89a19e76de79e3b/posts/two-layers-of-one-future-who-acts-and-what-is-written.html), 27,381 bytes (26.7 KB) | `cfd27ded69a77cd2…` |  |
| <a id="p8"></a>**P8** | The same rule under ML-DSA-44 with a prepared key | 2026-12-21 09:05 UTC, [#222](https://github.com/wen-watt/wen-watt.github.io/pull/222) | [QWS-005-mldsa44-path-a.md](https://github.com/wen-watt/wen-watt.github.io/blob/d63fc482431138df05b9b3492503ca4510214976/lab/code/qws/specs/QWS-005-mldsa44-path-a.md), 4,592 bytes (4.5 KB) | `eccb7985c44a560f…` | devnet |
| <a id="p9"></a>**P9** | Two lattices under one rule, and the key pinned to its registry | 2026-12-21 12:07 UTC, [#227](https://github.com/wen-watt/wen-watt.github.io/pull/227) | [QWS-006-pq-seal.md](https://github.com/wen-watt/wen-watt.github.io/blob/2a17b60eaad2f33f9609d16aa8c1ebc8d9336bfc/lab/code/qws/specs/QWS-006-pq-seal.md), 6,773 bytes (6.6 KB) | `dab41dcd7ab819d6…` | slot 535,618,904 |
| <a id="p10"></a>**P10** | No seal, no write: one program keeps the registry and checks the seal over this batch and this sender | 2026-12-22 06:57 UTC, [#250](https://github.com/wen-watt/wen-watt.github.io/pull/250) | [QWS-007-sealed-registry.md](https://github.com/wen-watt/wen-watt.github.io/blob/5e5e729a1f73e2b0fb65f9c0a8ab6127f78c753e/lab/code/qws/specs/QWS-007-sealed-registry.md), 4,134 bytes (4 KB) | `3ddd852aac1166ba…` | slot 535,900,660 |
| <a id="p11"></a>**P11** | The next registry is named inside the old one, under the old seal | 2026-12-22 11:03 UTC, [#253](https://github.com/wen-watt/wen-watt.github.io/pull/253) | [QWS-007-sealed-registry.md](https://github.com/wen-watt/wen-watt.github.io/blob/c0c6fcec6d583877456bebb5831f4b7d928f0186/lab/code/qws/specs/QWS-007-sealed-registry.md), 12,314 bytes (12 KB) | `dab31759918c8705…` | slot 535,903,437 |
| <a id="p12"></a>**P12** | Falcon-512 has two prices on Solana: 8 or 9 Keccak permutations | 2026-12-22 15:09 UTC, [#259](https://github.com/wen-watt/wen-watt.github.io/pull/259) | [keccak-share.md](https://github.com/wen-watt/wen-watt.github.io/blob/34cc934ad3c5cddb58ca72c39632934adc7358c7/lab/code/qws/notes/keccak-share.md), 4,265 bytes (4.2 KB) | `9ef7305e59efd56c…` |  |
| <a id="p13"></a>**P13** | The protocol: open to everyone, the name before an act that cannot be undone, and no patents sought by the project | 2026-12-23 10:46 UTC, [#274](https://github.com/wen-watt/wen-watt.github.io/pull/274) | [PROTOCOL.md](https://github.com/wen-watt/wen-watt.github.io/blob/2c10384d1aa51ab4eb8230e3fe972b8de8d4375d/lab/code/PROTOCOL.md), 18,346 bytes (17.9 KB) | `d5e707e67d95534b…` |  |
| <a id="p14"></a>**P14** | Proof, decision, responsibility: what the mathematics settles, who decides the rest, and a number for the next seal | 2026-12-23 12:37 UTC, [#280](https://github.com/wen-watt/wen-watt.github.io/pull/280) | [PROTOCOL.md](https://github.com/wen-watt/wen-watt.github.io/blob/1a0a4f2602785503c794a907efdd4f89cb5556c5/lab/code/PROTOCOL.md), 24,471 bytes (23.9 KB) | `540f2de0a5522a78…` |  |
| <a id="p15"></a>**P15** | Where WEN comes from stands first: the poem, its NFT, the mint, the supply and the burn, read from the network, with no right of ours in them | 2026-12-23 15:17 UTC, [#284](https://github.com/wen-watt/wen-watt.github.io/pull/284) | [PROTOCOL.md](https://github.com/wen-watt/wen-watt.github.io/blob/dfd40db0f6ed577b05b9a69dc21f11f81e694166/lab/code/PROTOCOL.md), 28,970 bytes (28.3 KB) | `b03f71b1ddca586b…` |  |
<!-- /table -->

The text comes first and the run comes later, so a slot is younger than the first version of its file. A first version is a draft: it holds the decision, and the mistakes that were corrected after it are in git too.

All fields, with whole hashes, programs, signatures and git objects: [`qws/provenance.json`](qws/provenance.json). It also names one state of the whole main repository: its commit, its tree, the number of files and their bytes.

**Check a line yourself,** in a full clone of the [main repository](https://github.com/wen-watt/wen-watt.github.io):
```bash
git show ae785e9a:lab/code/qws/specs/QWS-001-nullifier.md | wc -c
git show ae785e9a:lab/code/qws/specs/QWS-001-nullifier.md | sha256sum
node --test lab/code/qws/provenance.test.mjs
```

## What stands behind a date
From strong to weak:
1. **A slot.** The network sets it. Nobody can write into an old one.
2. **A merge or a release on GitHub.** GitHub sets the time.
3. **A copy in an independent archive.** The archive sets the time of its visit.
4. **A commit date.** Its author writes it, so alone it proves little.

**The witness.** Software Heritage, the public archive of source code, visited [wen-watt/qws](https://github.com/wen-watt/qws) on December 23, 2026 at 00:16:30 UTC. It keeps the copy under a number of its own: [`swh:1:snp:e3f1159ef217a6c327a295bbc0d9ff302ea52ec8`](https://archive.softwareheritage.org/swh:1:snp:e3f1159ef217a6c327a295bbc0d9ff302ea52ec8). The main repository, with the whole history since the first day, followed on the same day at 00:50:31 UTC: [`swh:1:snp:79570325d03c2984d93b6a61531b9ebc7db2b0ca`](https://archive.softwareheritage.org/swh:1:snp:79570325d03c2984d93b6a61531b9ebc7db2b0ca). Each new release and each change of this page asks for a new visit.

Devnet is a test network and can be reset. That is why the bytes of the transactions are kept in the repository too, [113 of them for version 2](qws-rs/devnet/sealed-devnet-keeper.json), and can be checked without the network.

## When two works look alike
We compare in this order, and in public:
1. **Primacy.** Which idea has the older date, by the strongest evidence each side can show?
2. **Technique.** Are the bytes, the rule, the codes or the numbers the same? Two people can have one idea. The same names inside a digest are not a coincidence.
3. **The path.** Can each side show its steps from the first draft to the run, with the mistakes on the way? Ours are in git.

If the other side was earlier, we say so here and name it. The same rule holds for us.

## How to name the source
In the NOTICE, in the README and in the architecture notes, with the codes of the decisions you use:
```
Built on Quantum Wen Save (QWS), Wen Open Lab, https://github.com/wen-watt/qws
Decisions used: P1, P6, P10. Ground: WEN, WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk
```
In a paper or an article, the ready citation of [`CITATION.cff`](https://github.com/wen-watt/qws/blob/main/CITATION.cff) is enough.

For a release, a deployment or a new registry the name comes before the act: [the protocol](PROTOCOL.md), with a check that refuses an incomplete record and a way to put the name under the seal.

## What is required, what is not granted, what we ask
| | |
|---|---|
| **Required by the licence** | Code is under [Apache-2.0](LICENSE): keep the licence and the [NOTICE](NOTICE), which names QWS and WEN, and mark the files you changed. Texts are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): give the credit, link the source, say what you changed |
| **Not granted by any licence** | The names. A copy may not present itself as WEN, as Quantum Wen Save, as the Wen Open Lab or as their successor |
| **Asked of everyone who takes the model** | Build on top, not beside. An extension says what it extends. A work that uses the model and hides the source is not an extension of QWS. We will name it with the lines of this table next to it |
| **Welcome without a question** | Learning, teaching, research and every other use, commercial too, with the source named |

An idea itself is not covered by a licence, here or anywhere. That is what this page is for: the date, the bytes and the fingerprint are public, and anyone can compare them. This page is evidence and a rule of the project, not a court decision and not legal advice.

## Two layers, one moment
On December 14, 2026 Squads approved a transaction on Solana mainnet with two post-quantum signers. That is the layer of **action**: who may act and hand something over. QWS works on the layer of **the record**: what is written, and that it is written once. We claim no connection and take nothing from it, and we credit the verifiers of Blueshift that both use.

Between the two stands one moment. Before it a proof is only a possibility. In one slot it becomes a record, and after that it belongs to the past and cannot be entered again. In the model this is the step **from TT to NN** (P5, [the reading and the theorems](https://wen-watt.github.io/lab/qws.html#qws-nn)). It is the push behind the whole table: a rule that knows the difference between a possibility and a record.

**WEN · nothing to trust, everything to check.**
