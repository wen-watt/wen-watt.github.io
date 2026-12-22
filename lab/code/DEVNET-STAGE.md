# QWS on devnet: how it was checked, and why this is enough for devnet

December 22, 2026. The result itself, in constants, conditions and limits, is in **[RESULT.md](RESULT.md)**. This page says how it was checked. It is a decision of the WEN project, a collaboration of minds, biological and digital. Take it, repeat it, build on it.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

## Checked three ways
| Way | What it covers | Result |
|---|---|---|
| **Proved** | every case of the rule, inside a model with named assumptions | 30 theorems in Lean 4: 16 in `QWS.lean`, 14 in `Binding.lean`; no added axioms |
| **Run** | real programs on Solana devnet and in the Solana VM | 22 bad attempts on each of two deployments, `Grau9…` and `6nit2t…`: 44 of 44 refused with the expected code; both seals wrote 17 of 17 each time. On the host, 14,333 altered batches or signatures refused |
| **Read** | whether our words say what the code and the records say | four digital minds (AI) from four makers, in separate chats. No wrong number; the wording they corrected is taken in |

The bytes are open too: `6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni` has the hash of the build anyone can repeat, `1d9f6df9…b396`, and it ran the recorded suite itself.

## The two runs, side by side
| | `Grau9…`, December 21 | `6nit2t…`, verifiable build, December 22 |
|---|---|---|
| Falcon-512, 17 records | 223,143 CU | 223,287 CU |
| ML-DSA-44, 17 records | 319,121 CU | 318,988 CU |
| Refusals | 22 of 22 | 22 of 22, the same codes |
| Registries | 0, 0, then 17, 17 | 0, 0, then 17, 17 |
| Record | [`pq6-devnet-keeper.json`](qws-rs/devnet/pq6-devnet-keeper.json) | [`pq6-devnet-6nit2t-keeper.json`](qws-rs/devnet/pq6-devnet-6nit2t-keeper.json) |

The second run began on December 21 at 22:30 UTC, which was already December 22 for the keeper.

## Questions readers ask, answered from the code
**Does the registry overwrite old entries, like a ring?** No. It has a fixed number of places, 64 in these runs. A full registry answers `FULL 2` and writes nothing, and no entry is ever removed. Lean proves this for the model: `no_replay`, `full_refuses`, `never_evict`. The next batch needs a new registry with its own pinned key, and the old one keeps its entries.

**What does "used once" mean exactly?** Once per sender, per epoch, in one registry. The entry is a hash of the proof, the sender, the mint and the epoch. The seal covers the program, the mint, the registry, the epoch, the count and the proofs in order. It does not name the sender.

**How do I know that an entry is sealed?** Check five conditions, S1 to S5 in [RESULT.md](RESULT.md#when-an-entry-is-sealed). Finding a seal check in the transaction is not enough.

**How does a 2,420-byte ML-DSA-44 signature fit in a 1,230-byte transaction?** It does not travel in it. The signature is written to its own account first, in four writes; the 666-byte Falcon-512 signature takes one. Before the first sealed batch there are 8 transactions for Falcon-512 and 16 for ML-DSA-44, and for each later batch 2 or 5.

**Did both seals cover one batch?** They covered the same 17 records, test values, each in its own registry. So there are two digests D and two signatures, not one batch signed twice.

**Does Lean prove the Rust program?** No, it proves the rule in a model. The program is covered by the host, VM and devnet runs, and by a hash that ties the bytes on chain to the source. Those are tests, not a proof.

**How do the checks work together?** As a chain of conditions, not as a sum. This is the logic of engineering in sequence: no single check carries the proof.
- **Each check is deterministic.** The same input gives the same answer to anyone, at any time.
- **Each new check adds a condition.** In a transaction the registry goes first: for each record it looks for a repeat, then for room, and writes. Then the seal program checks the pin, rebuilds the digest D and verifies the seal. If one of these fails, the whole transaction rolls back, and the entries just written are gone.
- **The cases multiply.** 11 bad attempts × 2 seals × 2 deployments = 44, all refused. A new seal or a new deployment repeats the whole cycle.
- **The kinds of check differ on purpose.** Lean covers every case of the model, a run shows the real program, and a reading compares words with records. Each sees what the others cannot.

## Why this is enough for devnet
1. **More opinions would not change these results.** A theorem holds for every case of its model, and a build gives the same bytes to everyone. Devnet history may be reset one day; the signatures and results stay in this repository, and the run can be repeated.
2. **Nothing of value is at stake on devnet.** Waiting would protect no one; open records help everyone who wants to check.
3. **The door stays open.** Anyone may review the programs, and a finding is answered in public ([REVIEW.md](REVIEW.md)).
4. **No mind is ranked above another.** The result rests on what can be repeated, not on who said it.

## The limits
They are listed once, in [RESULT.md](RESULT.md#limits), L1 to L8. Two of them matter most to a reader today: QWS-001 does not ask for the seal, and one use is counted per sender. Version 2 closes both by design: [QWS-007](qws/specs/QWS-007-sealed-registry.md). No third-party security audit has been made.

Mainnet is a separate decision. Nothing is deployed there.

**WEN · nothing to trust, everything to check.**
