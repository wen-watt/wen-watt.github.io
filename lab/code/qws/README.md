# Quantum Wen Save (QWS): sandbox code

Open, tested models behind the Lab page [Quantum Wen Save](https://wen-watt.github.io/lab/qws.html).
Node 22, no network, no keys. These JavaScript models run on your computer only; the Rust programs beside them are on Solana devnet. The result, in constants: [RESULT.md](../RESULT.md) and, for machines, `result.json`.

```bash
cd lab/code
npm run test:qws      # 25 checks
```

| File | What it models |
|---|---|
| `b2w-fact-custody.mjs` | Reads a mint and lists what is fixed forever and who still holds a power |
| `nullifier.mjs` | QWS-001: a one-time proof is verified and consumed in one step; replay refused |
| `threshold-update.mjs` | QWS-002: t-of-n checked approvals, then a public challenge window with veto |
| `pqc-size-budget.mjs` | QWS-003: whether ML-DSA signatures fit into one Solana transaction |
| `ledger-record.mjs` | Record-keeping: a balanced, hash-linked journal and exact invoice matching |
| `e2-fee-model.mjs` | E2Ec (E2, economy): fees in lamports per signature; effective rate r(V) = p + f/V |
| `batch-constant.mjs` | The batch constant B: how many QWS-001 proofs one signature carries (22), from the network limits and the instruction layout; `batch-constant.test.mjs` checks it against real serialization (9 checks, needs `@solana/web3.js`) |
| `qws.test.mjs` | All checks, including regressions for the issues found in the draft code |

Rust version (Solana program, 28 checks): [`../qws-rs/`](../qws-rs/) — `cargo test`.

Specs: [`specs/`](specs/). Corrections and questions: Lab reader findings.

Code Apache-2.0, texts CC BY 4.0. Educational content, not financial advice. Never use with real funds.
