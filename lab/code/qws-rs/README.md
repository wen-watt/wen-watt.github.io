# Quantum Wen Save (QWS): Rust

`qws-core` — the rules, `no_std`, no `unsafe`:
nullifier set (QWS-001), threshold update with a challenge window (QWS-002),
WEN custody of facts (no mint authority, no freeze authority, one address, supply only down, SPL Token),
exposure window of a key, lamport fees.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

`qws-program` — a Solana program that maps accounts and instruction bytes onto those rules,
plus `CheckWen`, which fails on any breach of WEN's fixed facts.

```bash
cargo test                 # 43 checks: 24 rules + 6 program runs + 7 vs spl-token and the live WEN mint + 6 fuzz
cargo clippy --all-targets -- -D warnings
# with Solana platform tools installed:
cargo build-sbf && (cd .. && npx tsx qws-rs/tests-svm/qws.litesvm.ts)
# or everything in order, with logs:
cd .. && npx tsx qws-rs/tests-svm/qws.batch.litesvm.ts   # the batch constant: one signature, 22 proofs, in LiteSVM
cd .. && npx tsx qws-rs/scripts/read-mints.ts             # read-only: program, mint and freeze authority of WEN, BONK, POPCAT, WIF
./scripts/run_litesvm_checks.sh   # 6 steps; step 6 checks every number on lab/qws.html against its source file
# self-audit only (no network): cd .. && npm run test:claims
# refresh the WEN mint snapshot, read-only, never overwrites history (--pin to replace the pinned one):
# cd .. && npm run snapshot:refresh -- --pin
```

`qws-sealed` — version 2, one program for the registry and the seal ([QWS-007](../qws/specs/QWS-007-sealed-registry.md)). A workspace of its own. On devnet at `Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3`, locked. [Notes for integrators](qws-sealed/README.md): what an entry costs, which transaction to build, what a key is.

```bash
cd qws-sealed && cargo test --release          # 20 host tests
node ../scripts/sealed-checks.mjs               # takes one check out at a time; a test must fail: 47 of 47
# in the Solana VM, from the folder that holds qws/ and qws-rs/:
node qws-rs/tests-svm/qws.sealed-vm.env.mjs                                              # the digests to sign
(cd qws-rs/qws-sealed && cargo test --release --test host vm_fixture -- --ignored)       # one-time test keys sign them
(cd qws-rs/qws-sealed && cargo build-sbf) && npx tsx qws-rs/tests-svm/qws.sealed-vm.cu.ts
```

## Build warning: link-time optimisation (LTO), explained

`cargo build-sbf` may say that link-time optimisation is not applied because `qws-program`
is built as both `cdylib` and `lib`. This is expected, and we keep it on purpose.

- **Why both.** `crate-type = ["cdylib", "lib"]`. The `cdylib` is `target/deploy/qws_program.so`,
  the file LiteSVM loads. The `lib` is what the 19 program checks in `qws-program/tests/`
  import (`host.rs` 6, `fuzz.rs` 6, `spl_layout.rs` 7). Checked on December 10, 2026: with
  `crate-type = ["cdylib"]` alone, `cargo test` stops with `unresolved import qws_program`.
- **Why no LTO.** Cargo cannot run LTO on a crate that is also built as a Rust library, so it
  builds the program without it. Host cargo 1.97 does the same without a message: with
  `CARGO_PROFILE_RELEASE_LTO=fat`, rustc gets `-C opt-level=3` and no `-C lto` for this crate.
- **What it changes.** Nothing in what is checked. Every check runs on the binary that is
  measured, so the program size, the compute units and the run fingerprint on the page all come
  from this build without LTO. LTO could make the program smaller and perhaps a few compute units
  cheaper. That is not measured here, and the page does not claim it.
- **How it could go.** Split the crate into a library and a thin `cdylib` wrapper, or build the
  wrapper alone. Either way the binary changes, so the change needs a fresh `cargo build-sbf`,
  LiteSVM 30/30 and a new compute-unit report with its fingerprint on a real machine before the
  page changes. Until then the page test would refuse the new program size.

Not audited. Devnet only. Code Apache-2.0. Page: https://wen-watt.github.io/lab/qws.html
