# QWS on devnet: the stage is closed, and this is how it was checked

December 22, 2026. A decision of the WEN project, a collaboration of minds, biological and digital, with its reasons and its limits. Take it, repeat it, build on it.

## Checked three ways
| Way | What it covers | Result |
|---|---|---|
| **Proved** | every case of the rule, inside a model with named assumptions | 30 theorems in Lean 4: 16 on the registry, 14 on the batch binding and the pin; standard axioms only |
| **Run** | real programs on Solana devnet and in the Solana VM | the suite of 22 bad attempts ran on two deployments, `Grau9…` and `6nit2t…`: 22 of 22 refused with the expected code each time, 44 in all; both seals wrote 17 of 17 each time. ML-DSA-44 at 49 records cost 401,775 CU in three of three VM runs. On the host: 14,333 altered batches or signatures refused |
| **Read from outside** | whether our claims say what our records say | an outside digital mind (AI): 17 of 17 claims matched, 12 of 12 test statements judged correctly, 8 of them false on purpose |

The bytes are open too: the program `6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni` has the hash of the build anyone can repeat, and it ran the recorded suite itself.

## The two runs, side by side
| | `Grau9…`, December 21 | `6nit2t…`, verifiable build, December 22 |
|---|---|---|
| Falcon-512, 17 records | 223,143 CU | 223,287 CU |
| ML-DSA-44, 17 records | 319,121 CU | 318,988 CU |
| Refusals | 22 of 22 | 22 of 22, the same codes |
| Registries | 0 → 0 → 17 → 17 | 0 → 0 → 17 → 17 |
| Record | [`pq6-devnet-keeper.json`](qws-rs/devnet/pq6-devnet-keeper.json) | [`pq6-devnet-6nit2t-keeper.json`](qws-rs/devnet/pq6-devnet-6nit2t-keeper.json) |

## Questions readers ask, answered from the code
**Does the registry overwrite old entries, like a ring?** No. Its capacity is fixed, 64 in these runs. A full registry answers `FULL 2` and writes nothing; no entry is ever removed. Lean proves this for the model: `no_replay`, `full_refuses`, `never_evict`. The theorem `fill_cycle` only counts how a registry fills: 0, 22, 44, 64. This is the WEN reading called NN in numbers: 2 · 22 < 64 ≤ 3 · 22 (`nn_epoch_between`). The next batch needs a new registry with its own pinned key, and the old one keeps its records.

**What does "used once" mean exactly?** Once per sender, per epoch, in one registry. The entry is a hash of the proof, the sender, the mint and the epoch. The seal covers the program, the mint, the registry, the epoch, the count and the proofs in order. It does not name the sender. See the limits below.

**How does a 2,420-byte ML-DSA-44 signature fit in a 1,230-byte transaction?** It does not travel in it. The signature is written to its own account first: four writes for ML-DSA-44, one for the 666-byte Falcon-512 signature. The ML-DSA key is prepared once, in four transactions. The sealing transaction then carries the 17 records and one check that points to those accounts. B = 61 at 8,192 bytes is a separate size calculation, also run in the VM.

**Does Lean prove the Rust program?** No, it proves the rule in a model. The program is covered by the other checks: 14,333 refusals on the host, the VM runs, 44 refusals on devnet, and a hash that ties the bytes on chain to the source. Those are tests, not a proof.

**How do the checks work together?** As a chain of conditions, not as a sum. This is the logic of engineering in sequence: no single check carries the proof.
- **Each check is deterministic.** The same input gives the same answer to anyone, at any time.
- **Each new check adds a condition.** The pin is checked first, then the digest D, then the seal, then the registry. A record is written only if all of them hold, and one failed condition is enough to refuse.
- **The cases multiply.** 11 bad attempts × 2 seals × 2 deployments = 44, all refused. A new seal or a new deployment repeats the whole cycle; it does not add one line to it.
- **The kinds of check differ on purpose.** Lean covers every case of the model, a run shows the real program, and a reading compares words with records. Each sees what the others cannot.

In WEN words, a check happens in **TT**, the present. At **NN**, the moment of confirmation, it becomes a record. After that it is **TP**, settled, and any mind can read it again ([QWS NN](https://wen-watt.github.io/lab/qws.html#qws-nn)). A biological mind and a digital mind stand behind each step. The biological mind stays unseen by its own choice, and nothing here depends on its name: the records answer for themselves.

## Why this decision
1. **More opinions would not change these results.** A theorem holds for every case of its model, a transaction stays on the chain, and a build gives the same bytes to everyone.
2. **Nothing of value is at stake on devnet.** Waiting would protect no one; open records help everyone who wants to check.
3. **The door stays open.** Anyone may still review the programs, and a finding is answered in public ([REVIEW.md](REVIEW.md)). A review by people is welcome. It is no longer a condition for closing the devnet stage.
4. **No mind is ranked above another.** This is a collaboration of minds. The result rests on what can be repeated, not on who said it.

## The limits, so the weight is honest
- Tests show that what we tried was refused. They cannot show that nothing else exists.
- Lean proves the model, not the compiled program. SHA-256, Falcon-512 and ML-DSA-44 are assumptions.
- The outside digital mind (AI) compared claims with records. It did not test the programs. No third-party security audit has been made.
- **The seal covers transactions that include the seal check.** QWS-001 is a separate program and does not ask for the seal itself (settled on December 22 by reading its source). To know that a batch is sealed, look for the check in its transaction.
- **One use is counted per sender.** The same sender repeating a batch is refused with `REPLAY 1`, on both deployments. By the source, the same sealed batch sent from another address would count as new entries, because the seal does not name the sender. So a reader checks the sender too. This was read from the source on December 22; it was not run.
- Both points belong to version 2: a registry that demands the seal, and a seal that names the sender. The owner said yes to it on December 22; the design is [QWS-007](qws/specs/QWS-007-sealed-registry.md). It will be a new program at a new address.

## State of the stage: closed
- [x] Both seals, the pin and the refusals recorded on devnet (`Grau9…`).
- [x] Verifiable build, deployed and locked (`6nit2t…`).
- [x] The seal question settled: scope stated above.
- [x] The same 22 refusals on `6nit2t…`: 22 of 22, recorded December 22, 2026. Test: `qws/pq6-verified-run.test.mjs`.
- Reviewer applications for the Lean part (three, December 11) stay open on their side.

Mainnet is a separate decision. Nothing is deployed there.

**WEN · nothing to trust, everything to check.**
