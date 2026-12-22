# Call for review: QWS programs

Anyone is invited to review the QWS programs. A review is welcome at any time; it is not a condition for the devnet stage ([DEVNET-STAGE.md](DEVNET-STAGE.md) says how the stage was checked and why). No third-party security audit has been made. There is no bounty and no payment. Findings are credited with the reviewer's consent. Open an issue in this repository; for anything sensitive, open one that asks for a private channel.

## Scope
| Program | Path | Devnet address (Authority: none) |
|---|---|---|
| QWS-001, the registry | `qws-rs/qws-program`, `qws-rs/qws-core` | `2GZEBjHFcYdE2s2gavz1uVA296meVqanWeSAWic7qo7C` |
| qws-pq-seal, two prepared seals and the pin | `qws-rs/qws-pq-seal` | `Grau9scRs5vrF1X8qXvb5hwNnnWKdSkyJgP7d7rvD2Zu` |
| qws-pq-mldsa (PQ-5) | `qws-rs/qws-pq-mldsa` | `BM98jHBsE1aW8RYg4iniXhjvgFMgxYj9rPSSiQULRN1k` |
| qws-pq-verify (PQ-3) | `qws-rs/qws-pq-verify` | `55v22TexRcutk6r7kc8U8LLZNkP36n3tfJxXpfXc99UG` |

Out of scope: Blueshift's verifiers (`solana-falcon512`, `solana-ml-dsa`), Solana itself, wallets.

## Invariants to break, if you can
1. In a transaction that includes the seal check, a batch is written only if a seal over D of **exactly** its proofs verifies (same program, mint, registry, epoch, count and order).
2. Only the key pinned to the registry can seal it. The pin is made once, only with the registry's signature, and never changes.
3. A refused transaction writes nothing. A proof used by a sender cannot be used again by that sender in the same registry and epoch. A full registry evicts nothing.
4. `collect_batch` reads only UseProof instructions of QWS-001 on this registry, all in one epoch.
5. Error codes are unique across the four programs.

## Recorded suite
- 22 of 22 refusals on `Grau9…` (December 21) and 22 of 22 on `6nit2t…` (December 22), with the same codes.

## Known limits (not findings)
- The seal covers transactions that include the seal check. QWS-001 does not ask for it itself.
- One use is counted per sender: the registry entry names the sender, the seal does not ([DEVNET-STAGE.md](DEVNET-STAGE.md)).
- The digest D and the seals rest on SHA-256, Falcon-512 and ML-DSA-44 as published.
- The pin hashes the whole key account, so ML-DSA pays about 12,000 CU more per batch for it.
- Review this program: `6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni` on devnet, deployed from the verifiable build (hash `1d9f6df9d13af61e120d739718255109e482e26ff91cd91e9d8b31ee7e60b396`, same as the build anyone can repeat). The older Grau9… was built on the keeper's machine. Both ran the recorded suite.

## How to start
```bash
npm install && npm test
bash qws-lean/check.sh
(cd qws-rs/qws-pq-seal && cargo test --release)
```
Records with every transaction: `qws-rs/devnet/pq3-devnet-keeper.json`, `pq5-devnet-keeper.json`, `pq6-devnet-keeper.json`, `pq6-devnet-6nit2t-keeper.json`.
