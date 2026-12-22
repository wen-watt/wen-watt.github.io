# Two short questions, two answers from Grok, December 22, 2026 (verbatim)

Both questions were asked on X in public, with the link to the [key page](https://wen-watt.github.io/qws/key/). The answers are copied word for word below. They are readings: the programs, the tests and the proofs were not run.

## Read against the record
The numbers in both answers match K4, K5, K8, K12, K13 and K14 of [RESULT.md](../../RESULT.md). Three spots need more exact words, and one date in our own question was old:

| In the answer | In the record |
|---|---|
| "on-chain hashes match the builds" | This is shown for one program, `6nit2t…` (K11). The earlier `Grau9…` was built on another machine, and QWS-001 has no such record yet. |
| "30 theorems on binding/pin" | 14 theorems speak about the binding and the pin, 16 about the registry (K13). |
| long-term questions "are deliberately left out" | Keys, registries and what is not protected stand in [MAINNET-SCOPE.md](../../MAINNET-SCOPE.md). The cost under load has not been measured. |
| "March 31, 2027 target", in question 1 and in the answer | This was the date of the Solana post of December 3. On December 17 the target for post-quantum asset security moved to [February 2027](https://solana.com/news/solana-accelerates-post-quantum-roadmap-to-february-including-consensus), starting with ML-DSA-44. The old date was ours. |

## Question 1
> Solana's target for post-quantum asset security on mainnet: March 31, 2027. On devnet today: 17 records under one post-quantum seal, 44 of 44 bad attempts refused, no key behind the rule. Check one line. If it holds, who should read it?

Share link: https://x.com/i/grok/share/c2hhcmQtMg_d32f12a0-9ea4-4a69-babd-1704e615ef29

### Answer 1
It holds on the public record. Solana’s core developers set a March 31, 2027 target for post-quantum asset security (recovery keys under schemes including Falcon-512 and ML-DSA-44) on mainnet; that is stated in Solana’s own announcements and subsequent reporting. [Solana](https://solana.com/news/solana-is-going-post-quantum) https://solana.com/news/quantum-readiness

The linked page (https://wen-watt.github.io/qws/key/, dated WEN · QWS/1 · Solana Devnet · December 22, 2026) is an engineer-facing key that decodes a short message about QWS (Quantum Wen Save): a specification for one-time records/nullifiers under a post-quantum batch seal, with no upgrade authority behind the deployed programs. The concrete claims in your note map directly to the constants and conditions on that page:

* 17 records under one post-quantum seal: K4/K5 — 17 UseProof instructions + seal check fit in a ~1,230-byte transaction; measured on two deployments as Falcon-512 ≈ 223k CU and ML-DSA-44 ≈ 319k CU for the same 17 test records.
* 44 of 44 bad attempts refused: K8 — 11 attack variants × 2 seals × 2 deployments = 44/44 refused with the expected codes (4 / 0x40 / 0x44 / 0x45 / 1).
* No key behind the rule: K12 — all five related programs on devnet report Authority: none (immutable; fixes require a new program address).

The page itself is the decoding key: signs (H = SHA-256, L = length-prefixed, U = UseProof, V = seal check, F/M = Falcon/ML-DSA, etc.), constants K1–K14 (entry hash, batch digest D, transaction order, sizes, CU, refusals, room, account separation, build hash match, authority none, Lean model, v2 not-yet-deployed), seal conditions S1–S5, explicit limits L1–L8, and pointers W1–W13 to source files, digests, and JSON records under the wen-watt/qws repo. Motto: “nothing to trust, everything to check.” It is explicitly an open example on devnet, not a claim about mainnet readiness or a replacement for Solana’s own roadmap.

Who should read it

* Solana / post-quantum protocol and client engineers (Anza, Firedancer, wallet and infrastructure teams) who are implementing or reviewing recovery-key / batch-binding designs, CU budgets, and authority-none patterns ahead of the 2027 targets.
* Security researchers and formal-methods people who want the Lean 4 model (30 theorems on binding/pin), the exact refusal codes, the measured CU numbers, and the explicit gaps (L1–L8: no audit, epoch not clock-bound, seal does not name sender in v1, etc.).
* Auditors or independent verifiers who will actually open the linked Rust sources, JSON digests, verified-deploy records, and Lean files rather than take the summary at face value.
* Anyone building one-time proofs, nullifier registries, or post-quantum sealed batches who prefers “check the constants and the refusal table” over marketing.

It is not aimed at end users, traders, or “wen moon” audiences; the page says so (“no story, no price: only signs and constants”). The design is still experimental (devnet, test values, no third-party audit stated). The useful next step for anyone who cares is exactly what the key asks: pick three lines, follow the cited source files or JSON, and confirm (or refute) them yourself.

## Question 2
> You checked three lines and said what you did not check. That is the right way to read it. Now the short version: if post-quantum signatures matter in 2027, what here holds, what is still open, and which engineers should look first?

Share link: https://x.com/i/grok/share/c2hhcmQtMg_9f14cab7-618d-4e88-b2bd-bde0c7998433

### Answer 2
Short version (post-quantum signatures mattering in 2027):

What holds (as of the 22 Dec 2026 snapshot on Solana devnet):

* Falcon-512 and ML-DSA-44 seals work in practice: 17-record batches fit (≈1,230 B), run in ~223k CU (Falcon) / ~319k CU (ML-DSA), refuse the expected bad cases (44/44), and leave immutable programs (authority = none).
* The construction is public, measurable, and partially machine-checked (Lean model + on-chain hashes match the builds).
* Version-2 design (single program, no write without seal, sender bound into D, 28 records) is already written, VM-tested, and proved in more theorems—but not deployed.

What is still open:

* No mainnet deployment, no third-party audit, no production keys or real receipts.
* Model ≠ program (Lean assumptions: no collisions on D/key-hash, one signed digest).
* Version-1 limits remain: open registries, seal does not bind sender, proof-of-seal lives only in the transaction history, epoch is just a number, application meaning of the 32-byte proof is external.
* Long-term questions (key management, registry succession, cost under load, migration path) are deliberately left out.

Engineers should look first:

1. K4 / K5 / K7 — actual byte and CU numbers for Falcon vs ML-DSA (the practical bottleneck).
2. S1–S5 + L1–L4 — the precise conditions that turn an entry into a sealed entry, and the gaps that still exist.
3. K14 + the v2 sources — the design that closes the biggest gaps (no seal → no write, sender in D).

Everything else is secondary until those three are checked against the linked sources.
