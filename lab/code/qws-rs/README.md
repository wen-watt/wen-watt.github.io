# Quantum Wen Save (QWS): Rust

`qws-core` — the rules, `no_std`, no `unsafe`:
nullifier set (QWS-001), threshold update with a challenge window (QWS-002),
WEN custody of facts (no mint authority, no freeze authority, one address, supply only down, SPL Token),
exposure window of a key, lamport fees.

`qws-program` — a Solana program that maps accounts and instruction bytes onto those rules,
plus `CheckWen`, which fails on any breach of WEN's fixed facts.

```bash
cargo test                 # 43 checks: 24 rules + 6 program runs + 7 vs spl-token and the live WEN mint + 6 fuzz
cargo clippy --all-targets -- -D warnings
# with Solana platform tools installed:
cargo build-sbf && (cd .. && npx tsx qws-rs/tests-svm/qws.litesvm.ts)
# or everything in order, with logs:
./scripts/run_litesvm_checks.sh   # 6 steps; step 6 checks every number on lab/qws.html against its source file
# self-audit only (no network): cd .. && npm run test:claims
# refresh the WEN mint snapshot, read-only, never overwrites history (--pin to replace the pinned one):
# cd .. && npm run snapshot:refresh -- --pin
```

Not audited. Devnet only. Code Apache-2.0. Page: https://wen-watt.github.io/lab/qws.html
