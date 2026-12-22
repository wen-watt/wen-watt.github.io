# QWS-005 · ML-DSA-44, path A: a prepared key in account memory

Status: **run on devnet (December 21, 2026)**. The naive path failed with all 1,400,000 CU; the prepared key passed: 17 proofs at 306,660 CU, three refusals Custom 4, registry 0 → 0 → 17, program `qws-pq-mldsa` `BM98jHBsE1aW8RYg4iniXhjvgFMgxYj9rPSSiQULRN1k` locked (Authority: none). Record: [`pq5-devnet-keeper.json`](../../qws-rs/devnet/pq5-devnet-keeper.json). The binding is proved in Lean ([`Binding.lean`](../../qws-lean/Binding.lean)); S1 host stress: 1 accepted, 9,180 refused. Devnet only, not audited.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

## The blocker we had

The QWS check for ML-DSA-44 already existed in `qws-pq-verify`, as scheme 2. It used RustCrypto `ml-dsa` 0.1.3, which verifies correctly on the host. Inside the Solana VM it failed on the stack: verification expands the public matrix **A** (4×4 polynomials of 256 coefficients) from a 1,312-byte key, and those frames do not fit the VM's 4,096-byte stack frame.

## The open solution we follow

Squads approved a mainnet transaction 2-of-3 with an ML-DSA-44 member and a Falcon-512 member (December 14, 2026). The verifier underneath is Blueshift's `solana-ml-dsa` (MIT). Its approach is simple: do the heavy expansion **once**, write the result to an account, and verify from those bytes after that.

| Item | Size or cost (their measurements, SBPF v3, SHAKE) |
|---|---|
| Public key | 1,312 B |
| Signature | 2,420 B |
| Prepared key: 20 polynomials × 1,024 B + 64-byte public-key hash | 20,544 B |
| Prepare the whole key | 1,086,923 CU |
| Prepare one matrix polynomial | 57,405 CU |
| Prepare one `t1` polynomial | 16,972 CU |
| **Verify with a prepared key** | **261,320 CU** |
| Verify with a compact key | 1,328,354 CU |

We adopt their path and credit it. The library is used as is, pinned to commit `ffbadd4c42d4f22def26374c0854a7f72a514dc1`, and its MIT notice is kept.

## What stays ours: the binding

Their verifier answers one question: does this signature match this message under this key? QWS asks a narrower one: does this signature cover **exactly the batch this transaction writes**? The answer comes from the same digest D as Falcon in QWS-004:

```
D = SHA-256("QWS-PQ1/batch/v0" ‖ program ‖ mint ‖ registry ‖ epoch u64 LE ‖ k u16 LE ‖ proof_1 … proof_k)
```

The program builds D from the UseProof instructions of its own transaction, read through the instructions sysvar, and verifies ML-DSA-44 over D with the prepared key. Another batch, or a signature that does not verify over D, returns `4`, and the whole transaction rolls back.

## Planned instructions

| Scheme | Instruction | Accounts | Notes |
|---|---|---|---|
| 6 | prepare polynomials from..to | [prepared-key account (writable, 20,544 B), key-holder account] | 20 calls (16 × ~57k + 4 × ~17k CU), or the whole key at once if it fits; stores the public-key hash at the offset |
| 7 | verify over D | [prepared-key account, signature account, instructions sysvar, registry] | signature 2,420 B does not fit a 1,232-byte legacy tx → written first to an account (scheme-5 pattern), or carried in v1 when SIMD-0742 (8,192 B) is live |

**Binding the key.** The prepared account carries the 64-byte hash of the public key it was built from. Scheme 7 compares that hash with the batch's registered key hash. A different key returns a new code (A2 range, `0x30–0x32` at the next deployment).

## Steps

| Step | What | Status |
|---|---|---|
| P5.1 | read solana-ml-dsa: layout, prepared key, stack use | ✓ |
| P5.2 | host test `qws-pq-verify/tests/pq5_mldsa_prepared.rs`: our key and signature over D are accepted by both verifiers; changed D or signature refused; the key prepared polynomial by polynomial equals the whole | ✓ 4/4 |
| P5.3 | program `qws-pq-mldsa` (schemes 5 write, 6 prepare a range of polynomials, 7 verify over D; codes 4, 0x30–0x32) with host tests 3/3: prepared in four steps it accepts D and refuses a changed proof, a swap, an 18th proof, another epoch, another registry and another key | ✓ code; VM run by the keeper |
| P5.4 | refusals: changed proof, swapped order, foreign batch → 4 (devnet); S1 host stress `tests/stress.rs`: 9,180 forged inputs and 64 other keys refused; A2 renumbering with the next deployment space | ✓ devnet and host; A2 ○ |
| P5.5 | recompute B for v1 8,192 B (SIMD-0742) with real serialization | ○ |
| P5.6 | devnet run `devnet/pq5.ts`: new verifier program, new registry under the locked QWS-001, 4 prepare transactions (1,086,898 CU), three refusals and the signed batch of 17 (306,660 CU), then `--final` | ✓ Dec 21, 2026 |
| P5.7 | the binding as a Lean theorem (`binding`, `code4`, `nothing_written`, 11 in all) | ✓ |
| P5.8 | bind the prepared key hash to a key named in the registry | ○ |

## Measured cost

Devnet, 17 proofs, one transaction: **306,660 CU** (Falcon-512 under the same rule, PQ-3: 657,980 CU, a different verifier build). Preparation, once per key: 246,425 + 246,446 + 246,452 + 347,575 = **1,086,898 CU**. The earlier 49-proof estimate (≈ 402,000 CU) is retired: no 49-proof ML-DSA number is published until it is measured.

## What we still do not do

- **ZK proof of ML-DSA:** still rejected. Groth16 on BN254 is a pre-quantum curve with a trusted setup (law L22), and the prepared key makes direct verification affordable anyway.
- **Confidential transfers:** out of scope. Not used until they are available and audited.
- **Inverse-quantization ZK:** still rejected. Proving absence is no easier than proving knowledge. The nullifier set stays as it is.

Credit: Blueshift Labs, `solana-ml-dsa` (MIT), https://github.com/blueshift-gg/solana-ml-dsa · Squads, the mainnet 2-of-3 approval with ML-DSA-44 and Falcon-512. This is a parallel of use; we claim no connection to either project.
