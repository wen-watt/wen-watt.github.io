# Technical review: can a second sender record the same proof twice?

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

**The question.** In QWS version 2 ([QWS-007](qws/specs/QWS-007-sealed-registry.md)), several senders share one registry. The seal names the sender, but the entry does not: `e2 = SHA-256(L‖"QWS-007/entry/v0" ‖ L‖proof ‖ L‖mint ‖ L‖epoch)`. So a proof that sender A has recorded must be refused when sender B sends it again, even with a fresh, valid seal that names B. A fresh proof from B must still enter.

**Where it stands.** This case is not only proposed. It is proved in the model, tested on the host and was run on Solana devnet on December 22, 2026 under both seals, Falcon-512 and ML-DSA-44. What is **not** proved is that the Rust program does what the Lean model says: the program is tested, not proved. That bridge is where a reviewer helps most. A reproducible difference is a useful result.

## The case, step by step

Program `Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3` on devnet, locked (Authority none, slot 535,900,660). Sender A `J8eAgRnrBEb5ZuhHiZxKZRTFR8ewJt3CkcpGjkZUj76a`, sender B `5u867kwTrPEyyLDkHKaLDsNugd9VNb6bqXcJbxMkS6kX`. Registries of 64 places: Falcon-512 `SG3mXPBuryV6bx9Tus8zBufZGX1y3tL7A9FVtufK8sS`, ML-DSA-44 `BdbeXv8mU6vi2rLZATfq8Ua1V1SWwGRAWpLoGQHuCJw5`. The steps are given in the order of the run.

| Step | What is sent | Expected | Model (Lean) | Host test (Rust) | Devnet transaction, Falcon-512 · ML-DSA-44 |
|---|---|---|---|---|---|
| 1 | B sends A's batch with A's seal, not sealed again | `0x50` BAD_DIGEST, nothing written | `binding_many` (under the hypothesis `hUnforge`) | `nothing_enters_without_a_seal_over_exactly_this_batch` ("another sender") | `XXfTycLQ2MkLKVF6KzMoXEaTSFCpmHSYe92CkN9u7KtPHjXCGtNLNajmtACGoAZDJrQJb87AJpQgHsduQMptw6Z` (188,623 CU) · `5bgMfxwuVXRfWQHAULM7VwgpnnakEKfKbkaSYhkuHCbABs864EiCEuvoDMKD9qVMH9pXU1Sk1TegjUzCGKWTUD76` (284,474 CU) |
| 2 | A records 28 proofs under a seal that names A | accepted, 28 entries | `two_batches_accepted` (small run) | `both_seals_two_batches_exact_bytes` | `47yPiUY2Het8MfVUdfwtALSRUtR3mFjMoJJz1dfx21GAppVKnXMxLg3PfrVnhpmSDiT6tYa3ds5To66KWTgs3dEv` (191,484 CU) · `RCMVPUemu8DbUc26reD7XtyxjaErm1Z4EaEs6FCg5z9yjAri5BpFeRUKi2n1c5TPW9GfSqPJTxY76Yi4n6xiNQX` (287,280 CU) |
| 3 | B sends one of A's recorded proofs with a fresh valid seal that names B | `0x5A` REPLAY, nothing written | `once_for_all` (no cryptography assumed), `replay_refused`, `third_sender_refused`; for the sorted store `sorted_once_for_all`, `sorted_replay` | `both_seals_two_batches_exact_bytes` (loop "the same proof again: another sender") | `2g6kf2qq55LBcFxZ1Q9pqyxXHtuKPX6vWvkEBDtqmGDZGL8yU3eyQ2UWp6xi8d1KPR3U6uiDHNooH4Q1dGENxg8o` (2,522 CU) · `4qcua6TaQn5Yu7FVeiF1v7ru7cn3kTzpdaAJYknwctigAqs1MqpdQxBUL9uGFthyzS8rpmFGhbx9Cfe8of3TpqRe` (12,318 CU) |
| 4 | Control: B records 25 fresh proofs under its own seal; another account pays the fee | accepted, 25 more entries | `two_batches_accepted` | `both_seals_two_batches_exact_bytes` (5 fresh proofs of the second sender) | `4FoxmihjMj7ABypZneYCp8AVUWZoFdVM7DLyNmrW6LagYa8ogsGbNoTv5RTepcdbf4bT7PrASqvdEqUyTdNDyWBM` (194,588 CU) · `5TRV9XNpQpn16HzB9LZCEd1q6Pc4zPxXMr1sNEn6XW6xD4SBzTyGPENHsYtaCExagkBtXHhrSXqkne6dahP84tMn` (290,614 CU) |
| 5 | End of the run | the registry holds exactly the bytes that the rules give for the accepted batches | `exact_content` | exact bytes compared in `both_seals_two_batches_exact_bytes` | `bytesAsTheRulesGive: true`; registry SHA-256 `f9fc6cf38dfe64a4dd4b2aa8eeb3bb1d6dd422ab648e9e576038f13ea0cf9599` · `eef7c032ccbef102508f7b287084afa2123550165e1e8cde3ce0f798db88b0af` |

**Read step 3 with the order of the checks.** `record` checks in nine steps, 0 to 8 ([the table](qws-rs/qws-sealed/README.md)). The repeat is refused at step 6, before the seal is checked at step 8: cheap checks come first, by design. The compute shows it: 2,522 CU against about 190,000 for a verified Falcon-512 seal. So step 3 tests the rule "one proof, once, for everyone". It does not test the seal. Step 1 tests the binding of the seal to its sender.

The same run also refused "accepted, then a later instruction of the transaction fails" and "the same batch again". It refused 42 bad attempts in all, each with the expected code ([K14](RESULT.md)).

## Reading protocol

**Four words, never mixed.**
- *proved*: a theorem about a model, checked by the Lean kernel;
- *measured*: a run with its record;
- *dated*: fixed by outside witnesses;
- *assumed*: taken as published (SHA-256, Falcon-512, ML-DSA-44) or named as a hypothesis (`hUnforge`).

Mark every line you report as **run** or **read**.

| # | Read | What it settles | What it does not settle |
|---|---|---|---|
| 1 | [RESULT.md](RESULT.md), K14 | the rule of version 2 and its numbers, each with a source file | anything about version 1: K5, K8, K13 are version 1 |
| 2 | [QWS-007](qws/specs/QWS-007-sealed-registry.md) | D2 names the sender; the entry names only proof, mint and epoch | how the code does it |
| 3 | [Sealed.lean](qws-lean/Sealed.lean), [Sorted.lean](qws-lean/Sorted.lean) | in a model of the program, no proof is recorded twice in one registry, whoever sends it (`once_for_all`, with no cryptography assumed); a batch with a recorded proof is refused whatever the seal (`replay_refused`) | that the Rust program is this model; the 7 theorems with `hUnforge` assume the seal |
| 4 | [lib.rs](qws-rs/qws-sealed/src/lib.rs), `record` | the order of the nine checks and their codes | anything beyond this program; the upstream verifiers belong to Blueshift (MIT) |
| 5 | [tests/host.rs](qws-rs/qws-sealed/tests/host.rs) | the case on the host, with both seals and exact registry bytes | behaviour in the Solana VM |
| 6 | [sealed.ts](qws-rs/devnet/sealed.ts), [sealed-devnet-keeper.json](qws-rs/devnet/sealed-devnet-keeper.json), [sealed-on-chain.json](qws-rs/devnet/sealed-on-chain.json) | every step of the devnet run: signature, code, compute, the registry before the run and after it; what devnet itself said, read by CI without a key | the registry after each single step; later state, because devnet history may be reset (the records in git stay) |
| 7 | [RESULT.md#limits](RESULT.md#limits), [MAINNET-SCOPE.md](MAINNET-SCOPE.md) | what is open | — |

## Run it yourself

From a clean checkout of [wen-watt/qws](https://github.com/wen-watt/qws):

```sh
git rev-parse HEAD
git status --short
bash qws-lean/check.sh
(cd qws-rs/qws-sealed && cargo test --release)
node qws-rs/devnet/sealed-check.mjs
```

What we got on December 29, 2026, at revision `5200ebca1c98409397cd974bd60f47d249a1fc14`, with a clean tree:
- **Lean 4.36.0.** `check.sh` exit 0: "built, standard axioms only, no sorry, native_decide, new axiom, implemented_by or extern". `once_for_all`, `replay_refused`, `third_sender_refused`, `binding_many`, `sorted_once_for_all` and `sorted_replay` depend only on `propext`, `Classical.choice` and `Quot.sound`.
- **rustc and cargo 1.97.0.** `cargo test --release` exit 0: 20 passed, 0 failed. Two tests are ignored, `vm_fixture` and `devnet_fixture`: they need the Solana VM build and the network.
- **Offline record check.** `sealed-check.mjs` exit 0: "113 transactions, 134 signatures, 42 refusals with their codes, 128 records in two registries, 8 seals verified, program locked: all as the rules say".

The journal with the file hashes: [REPRODUCTION-2026-12-29.md](REPRODUCTION-2026-12-29.md).

## Where a difference could hide

These are the first places we would look ourselves.

1. **Model and program.** No refinement proof exists. Compare `step` for `.record` in Sealed.lean with `record` in lib.rs, one check at a time.
2. **Bytes after each step.** The devnet record keeps the registry before the run and after it. It does not keep the registry after each step. A refused transaction writes nothing on Solana, and the end bytes equal exactly the accepted batches. A run in LiteSVM can record the bytes after each step.
3. **The host test.** For the other sender it asserts `REPLAY`. It does not compare the registry bytes again after the refusal.
4. **The sender.** In the model the sender is a number. On chain it is an Ed25519 signer, checked at step 2 (`0x5D` SIGNER). What a quantum computer would change there is stated by the theorem `quantum_sender`.
5. **The seal.** Seven theorems carry the hypothesis `hUnforge`. Falcon-512 and ML-DSA-44 are used as published, unchanged.

## How to report

Report through the issue form [A line does not match its source](https://github.com/wen-watt/qws/issues/new/choose). For a security matter, use [private reporting](https://github.com/wen-watt/qws/security/advisories/new). This is the one door of the project ([rule R7 of the protocol](PROTOCOL.md#2-the-rules)). GitHub tells the maintainers by its own mail, and they answer there, in the open. The project gives no personal name and no private address. Give:
- the full commit;
- the environment;
- the command or the test name;
- the expected state and the observed state;
- the smallest example that reproduces the difference;
- for each line, whether it was run or read.

Never put a secret, a private key or a seed phrase into a report. Every confirmed finding is credited, with the reporter's consent.

## Limits

Lean checks a model. A theorem about model states is not a proof about the deployed program, and the binding of a seal rests on named hypotheses. The program runs on Solana devnet only. Nothing runs on mainnet. **No third-party security audit has been made.** The version 1 series in K5 and K8 is another program: version 1 sealed 17 records per batch, and 44 of 44 bad attempts were refused there (11 cases, 2 seals, 2 deployments). Keep it apart from this case.

Rights and the line to copy: [RIGHTS.md](../../RIGHTS.md), [the protocol](https://wen-watt.github.io/qws/protocol/). Call for review: [REVIEW.md](REVIEW.md).

WEN · nothing to trust, everything to check.
