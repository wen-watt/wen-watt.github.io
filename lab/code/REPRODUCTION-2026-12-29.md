# Reproduction journal, December 29, 2026

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

This journal belongs to [TECHNICAL-REVIEW.md](TECHNICAL-REVIEW.md). Each row says whether it was **run** here or **read** from a record. The checks were run by the maintainers with a digital mind (AI). This is not an independent review, and no third-party security audit has been made.

## Where it ran

| | |
|---|---|
| Revision | `5200ebca1c98409397cd974bd60f47d249a1fc14` of wen-watt/qws, `git status --short` empty |
| Time (UTC) | 2026-12-29, from 08:25:12 |
| Machine | Linux x86_64, a cloud workspace |
| Lean | 4.36.0 (commit 611c117bfaf7b7ae1cfcf246ce6fba31e8f509e9), `lean-toolchain` = leanprover/lean4:v4.36.0 |
| Rust | rustc 1.97.0 (2d8144b78 2026-07-07), cargo 1.97.0 |
| Node | v22.23.5 |
| Network | none. Devnet was not called from here; the devnet rows are read from the records in git |

## Results

| # | Command | Kind | Expected | Observed |
|---|---|---|---|---|
| 1 | `bash qws-lean/check.sh` | run | builds; only standard axioms; no `sorry`, `native_decide`, new axiom, `implemented_by` or `extern` | exit 0, "OK: built, standard axioms only…"; 54 axiom lines, each a subset of `propext`, `Classical.choice`, `Quot.sound` |
| 2 | `(cd qws-rs/qws-sealed && cargo test --release)` | run | all host tests pass | exit 0: 20 passed, 0 failed, 2 ignored (`vm_fixture`, `devnet_fixture` need the VM build and the network) |
| 3 | `node qws-rs/devnet/sealed-check.mjs` | run, offline | the record agrees with the rules | exit 0: "113 transactions, 134 signatures, 42 refusals with their codes, 128 records in two registries, 8 seals verified, program locked: all as the rules say" |
| 4 | `npm test` (repository root) | run | no failure | 145 tests: 141 pass, 0 fail, 4 skipped |
| 5 | the two-sender case on devnet, December 22, 2026 | read | `0x5A` for a recorded proof under a fresh seal of the other sender; `0x50` for the other sender with the first sender's seal; the fresh batch of the second sender accepted | as expected under both seals; the signatures are in [TECHNICAL-REVIEW.md](TECHNICAL-REVIEW.md) and in `qws-rs/devnet/sealed-devnet-keeper.json` |
| 6 | the program on devnet | read | program `Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3`, programData `9zurb4jGCYu7djhbwFEkHq59MXGdgUDMPapyBV4MiuCf`, Authority none since slot 535,900,660, SHA-256 of the bytes `64facbc8395e5dc03595bcd9fca00d559b9744aaa649ce3b3b1b1afe484956e2` | as in `qws-rs/devnet/sealed-on-chain.json` (read from devnet by CI on 2026-12-22T15:29:00Z, without a key) |

## File hashes (SHA-256)

```
764f11dde51860cb3b8c71f413afe2895925b1a544b3925a7ef011f19056c214  qws-lean/Sealed.lean
a0b8282e88f712c1811a5ef2176728244e1bca7741f9c92211bd832788274ad0  qws-lean/Sorted.lean
fffecedeba0b6b9f1dd085aef204cc2859a3ff4d25824449b79602cd2927584d  qws-rs/qws-sealed/src/lib.rs
2df0f4a3d2a12ccd84aed494e1e00f6da08a280ad9101156f90da910dbc70def  qws-rs/qws-sealed/tests/host.rs
44ce22a44738c994f49dd06ca2994ea723c65cb977788e4e89d8ddac2112ad8f  qws-rs/devnet/sealed.ts
c9b13110bcb622772f855a2f6283545a5fe3553168cef173899578b3ea16ed6e  qws-rs/devnet/sealed-devnet-keeper.json
afc527269e0f9d364b405466e76c367f39437c68de3081c05b9c24ebaa3223bc  qws-rs/devnet/sealed-on-chain.json
ae710e6b4fb8de3ffb6439cf5771bdd4a17bef7bb544cbaa4db00cf636ab7524  qws/specs/QWS-007-sealed-registry.md
```

These are the hashes at the revision above. This journal does not hash itself, and it does not hash the commit that adds it.

WEN · nothing to trust, everything to check.
