# QWS-004 · Post-quantum batch binding

**Status:** measured in the Solana VM and on devnet; how it was checked: [DEVNET-STAGE.md](../../DEVNET-STAGE.md) · **License:** CC BY 4.0 (text), Apache-2.0 (code) · **December 2026**
**Requires:** QWS-001 (nullifier set). **Code:** `lab/code/qws-rs/qws-pq-verify` (scheme 3 and 4), `lab/code/qws-rs/tests-svm/qws.pq2.cu.ts`, `lab/code/qws-rs/devnet/pq3.ts`.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

## 1. What it guarantees
A transaction that includes the seal check records its QWS-001 proofs only if one Falcon-512 signature covers exactly those proofs: the same program, mint, registry, epoch, count and order. Anything else fails the whole transaction, so the registry is left unchanged. The program `qws-pq-verify` of this specification has no key pin; the pin came with QWS-006.

**Scope (settled December 22, 2026).** This holds for transactions that include the seal check. The check is a separate instruction of another program; QWS-001 does not ask for it itself. Finding a seal check in the transaction is not enough: an entry is sealed when conditions S1 to S5 of [RESULT.md](../../RESULT.md#when-an-entry-is-sealed) hold. A registry that demands the seal is version 2, a new program ([QWS-007](QWS-007-sealed-registry.md)).

## 2. The digest
```
D = SHA-256( "QWS-PQ1/batch/v0" ‖ program_id[32] ‖ mint[32] ‖ registry[32] ‖ epoch u64 LE ‖ k u16 LE ‖ proof_1[32] ‖ … ‖ proof_k[32] )
```
Every field is fixed-size or counted, so two different batches cannot give the same input bytes. Falcon-512 signs D as a raw message (no domain, raw hash id).

## 3. Instructions of qws-pq-verify
| Scheme | Accounts | Data | Use |
|---|---|---|---|
| 1 | [Falcon key, signature] | [1][message 32] | measure one Falcon-512 verify |
| 2 | [ML-DSA key, signature] | [2][message 32] | measure ML-DSA-44 (over the VM stack frame today) |
| 3 | [key, signature, batch body] | [3] | PQ-1: the program recomputes D from a body account |
| **4** | [key, signature, instructions sysvar, QWS-001 registry] | [4][QWS-001 program id 32] | **PQ-2/PQ-3: D from the UseProof instructions of this same transaction** |
| 5 | [data account owned by the program, must sign] | [5][offset u32][bytes] | write the key and signature into accounts (devnet setup) |

Scheme 4 counts an instruction only if its program is the given QWS-001 id, its first account is the registry, and its tag is 1 (UseProof: tag, proof 32, epoch u64). All counted proofs must share one epoch, at least one must exist, and the registry must be owned by that program; the mint is read from the registry header (bytes 12..44 after the "QWS1" magic).

## 4. Limits, measured
| Where | k | Bytes | CU | Record |
|---|---|---|---|---|
| LiteSVM, one transaction | 49 | 2,670 (v1 limit 4,096) | 740,540 (Falcon 599,658; 49 × UseProof 91,003; reading and hashing ≈ 49,879) | `tests-svm/pq2-cu-run6-keeper.json` |
| Solana devnet | 17 | 1,196 (packet limit 1,232) | 657,980 | `devnet/pq3-devnet-keeper.json` |

Cost per proof falls as 1/k for the signature: ≈ 38,705 CU at k = 17, ≈ 15,113 at k = 49.

## 5. Error codes (D2)
QWS-001 (`qws-program`):

| Code | Name | Meaning |
|---|---|---|
| 1 | REPLAY | this proof was already used |
| 2 | FULL | the registry is full: open a new epoch, never evict |
| 3 | BAD_REGISTRY | not a registry, or bad capacity |
| 10 (0xa) | NOT_SIGNER | a threshold action without a listed signer |
| 11 (0xb) | PENDING | an update is already pending |
| 12 (0xc) | NOT_ENOUGH | not enough approvals |
| 13 (0xd) | NOTHING_PENDING | nothing to approve or apply |
| 14 (0xe) | WINDOW_OPEN | the challenge window is still open |
| 15 (0xf) | WINDOW_CLOSED | the challenge window has closed |
| 16 (0x10) | BAD_STATE | malformed threshold state |
| 20 (0x14) | NOT_WEN | a fixed fact of the WEN mint does not hold |

qws-pq-verify:

| Code | Name | Meaning |
|---|---|---|
| 4 | BAD_DIGEST | the signature does not cover exactly this batch, or the batch is malformed |
| 16 (0x10) | BAD_KEY | the post-quantum key does not decode |
| 17 (0x11) | BAD_SIG | the signature does not decode |
| 18 (0x12) | NOT_VERIFIED | scheme 1 or 2: the signature does not verify |

**A2 (pending):** 0x10 in qws-pq-verify collides with BAD_STATE 0x10 in QWS-001 if the two are ever merged. Planned for the next deployment: BAD_KEY 0x30, BAD_SIG 0x31, NOT_VERIFIED 0x32; BAD_DIGEST stays 0x4. The devnet programs are final and keep the codes above.

## 6. What it does not claim
Devnet only; not audited. Falcon-512 is measured, not proved (the fn-dsa library is trusted, marked). ML-DSA-44 is over the 4,096-byte stack frame (path A, not written). Nothing changes WEN; there is no key that could.
