# Call for review: QWS programs

We ask for an **outside review** before any mainnet deployment. Until one is done, every place that names these programs says "not audited". There is no bounty and no payment. Findings are credited with the reviewer's consent. Open an issue in this repository; for anything sensitive, open one that asks for a private channel.

## Scope
| Program | Path | Devnet address (Authority: none) |
|---|---|---|
| QWS-001, the registry | `qws-rs/qws-program`, `qws-rs/qws-core` | `2GZEBjHFcYdE2s2gavz1uVA296meVqanWeSAWic7qo7C` |
| qws-pq-seal, two prepared seals and the pin | `qws-rs/qws-pq-seal` | `Grau9scRs5vrF1X8qXvb5hwNnnWKdSkyJgP7d7rvD2Zu` |
| qws-pq-mldsa (PQ-5) | `qws-rs/qws-pq-mldsa` | `BM98jHBsE1aW8RYg4iniXhjvgFMgxYj9rPSSiQULRN1k` |
| qws-pq-verify (PQ-3) | `qws-rs/qws-pq-verify` | `55v22TexRcutk6r7kc8U8LLZNkP36n3tfJxXpfXc99UG` |

Out of scope: Blueshift's verifiers (`solana-falcon512`, `solana-ml-dsa`), Solana itself, wallets.

## Invariants to break, if you can
1. A batch is written only if a seal over D of **exactly** its proofs verifies (same program, mint, registry, epoch, count and order).
2. Only the key pinned to the registry can seal it. The pin is made once, only with the registry's signature, and never changes.
3. A refused transaction writes nothing. A used proof can never be used again. A full registry evicts nothing.
4. `collect_batch` reads only UseProof instructions of QWS-001 on this registry, all in one epoch.
5. Error codes are unique across the four programs.

## Open questions (please look here first)
- **Invariant 1.** The seal is checked by a separate instruction of another program. Whether QWS-001 itself refuses records sent without that check is not settled: it came up when we re-read the code, and no run has confirmed it either way. Until it is settled, read this as a statement about transactions that include the check. Mainnet waits for the answer.
- **The recorded suite.** The 22 of 22 refusals were run on `Grau9…`. The same suite has not been recorded on `6nit2t…` yet.

## Known limits (not findings)
- The digest D and the seals rest on SHA-256, Falcon-512 and ML-DSA-44 as published.
- The pin hashes the whole key account, so ML-DSA pays about 12,000 CU more per batch for it.
- Review this program: `6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni` on devnet, deployed from the verifiable build (hash `1d9f6df9d13af61e120d739718255109e482e26ff91cd91e9d8b31ee7e60b396`, same as the build anyone can repeat). The older Grau9… was built on the keeper's machine; it ran the recorded suite.

## How to start
```bash
npm install && npm test
bash qws-lean/check.sh
(cd qws-rs/qws-pq-seal && cargo test --release)
```
Records with every transaction: `qws-rs/devnet/pq3-devnet-keeper.json`, `pq5-devnet-keeper.json`, `pq6-devnet-keeper.json`.
