# Quantum Wen Save (QWS): Rust

`qws-core` — the rules, `no_std`, no `unsafe`:
nullifier set (QWS-001), threshold update with a challenge window (QWS-002),
WEN custody of facts (no mint authority, no freeze authority, one address, supply only down, SPL Token),
exposure window of a key, lamport fees.

`qws-program` — a Solana program that maps accounts and instruction bytes onto those rules,
plus `CheckWen`, which fails on any breach of WEN's fixed facts.

```bash
cargo test                 # 36 checks: 24 rules + 5 program runs + 7 vs spl-token and the live WEN mint snapshot
cargo clippy --all-targets -- -D warnings
# with Solana platform tools installed:
cargo build-sbf && (cd .. && npx tsx qws-rs/tests-svm/qws.litesvm.ts)
# or everything in order, with logs:
./scripts/run_litesvm_checks.sh
```

Not audited. Devnet only. Code Apache-2.0. Page: https://wen-watt.github.io/lab/qws.html
