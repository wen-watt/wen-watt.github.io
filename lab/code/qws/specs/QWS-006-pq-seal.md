# QWS-006 · One program, two prepared seals, the key pinned to its registry

Status: **run on devnet (December 21, 2026): 22 of 22 refusals with their expected codes, both batches written.** Program `qws-pq-seal` `Grau9scRs5vrF1X8qXvb5hwNnnWKdSkyJgP7d7rvD2Zu`. Prepared Falcon-512 sealed 17 proofs in **223,143 CU** and prepared ML-DSA-44 in **319,121 CU** (1,230 bytes each). Record: [`pq6-devnet-keeper.json`](../../qws-rs/devnet/pq6-devnet-keeper.json). Devnet; how it was checked, and the limits: [DEVNET-STAGE.md](../../DEVNET-STAGE.md).

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

It closes in one deployment the four open items left by PQ-5 (QWS-005):

| # | Open item | What closes it | Status |
|---|---|---|---|
| 2 | a like-for-like seal comparison | Falcon-512 with a **prepared** key (Blueshift `solana-falcon512` 0.2.1, MIT) next to ML-DSA-44 with a prepared key (Blueshift `solana-ml-dsa`, MIT), in one program, under the same rule | devnet ✓ (223,143 / 319,121 CU) |
| 3 | the prepared key bound to the registry | a **pin**: one account per registry holds the algorithm and a hash of the exact key bytes; made once, only with the registry's signature; never replaced | devnet ✓ (pins 14,316 / 22,502 CU; 0x40, 0x44, 0x45 seen) |
| 4 | S1 on chain and A2 | every refusal in one devnet script with its expected code; codes of this program in their own range 0x40..0x46 | devnet ✓ 22 of 22 |
| 5 | B for 8,192 bytes (SIMD-0742) | real serialization of this exact layout: B = 61, bound by the 64-instruction trace | ✓ |
| 6 | mainnet | the gate below; nothing is deployed to mainnet without the owner's explicit yes | ⟂ owner |

Program: `lab/code/qws-rs/qws-pq-seal` (separate workspace). QWS-001 is unchanged: the same program, locked on devnet since December 14, 2026.

## Instructions

| Byte | Name | Data | Accounts |
|---|---|---|---|
| 0x20 | write | offset u32 LE, bytes | [0] data account owned by the program, signer |
| 0x21 | prepare (ML-DSA) | from u8, to u8 | [0] prepared key (20,544 B, signer), [1] raw key (1,312 B) |
| 0x22 | pin | alg u8, QWS-001 id | [0] payer, [1] registry (**signer**), [2] key account, [3] pin account, [4] system program |
| 0x23 | verify | alg u8, QWS-001 id | [0] key, [1] signature, [2] instructions sysvar, [3] registry, [4] pin account |

alg 1 = Falcon-512 (key: 1,024-byte prepared key; signature: 666 bytes, compressed, zero-padded). alg 2 = ML-DSA-44 (key: 20,544-byte prepared key; signature: 2,420 bytes).

**The pin.** The pin account sits at the program address `["qws-pin", registry]`. Its data is `[alg][bump][SHA-256("QWS-PQ6/key/v0" ‖ alg ‖ key bytes)]`.
- **Who can create it:** only a transaction signed by the registry account itself, so only the holder of the key that created the registry. The registry must be a QWS-001 registry.
- **How often:** once. A second pin is refused (0x44). The program has no instruction to change or close a pin.
- **When verify checks it:** first, before any signature work. A key that is not pinned is refused with 0x40, and so is the pinned key account after a rewrite.

## Codes (A2)

| Code | Name | Meaning |
|---|---|---|
| 4 | BAD_DIGEST | the seal does not cover D of exactly this batch (as QWS-004, PQ-5) |
| 0x40 | BAD_KEY | no pin, or the key is not the pinned key |
| 0x41 | BAD_PREPARED | not a prepared key of this algorithm, or a bad range |
| 0x42 | BAD_SIG | not a signature encoding of this algorithm |
| 0x43 | BAD_OWNER | an account the program must own, it does not |
| 0x44 | PIN_EXISTS | the registry already has a pinned key |
| 0x45 | PIN_SIGNER | the registry did not sign the pin, or is not a QWS-001 registry |
| 0x46 | BAD_ALG | unknown algorithm |

None collides with QWS-001 (1, 2, 3, 10–16, 20), qws-pq-verify (0x10–0x12) or qws-pq-mldsa (0x30–0x32). A test checks it: `a2_codes_live_in_their_own_range`.

## Host tests (`cargo test --release`, 5 + 1 fixture)

- Falcon-512 prepared (signed with PQClean through `pqcrypto-falcon`, as Blueshift tests it) accepts D. It refuses a changed proof, a swap, a dropped proof, another epoch, another registry, another key and a short signature.
- ML-DSA-44 prepared: the same refusals.
- The pin accepts the pinned key. It refuses another key, the key rewritten after the pin, another algorithm and a short pin. Key shapes are checked, and a Falcon coefficient out of range is refused.
- A2: the codes 0x40 to 0x46 are used by no other QWS program. `4` is shared by the three seal programs on purpose.
- S1 for Falcon: 1 accepted, 5,153 refused (every bit of every proof, every swapped pair, every signature byte after the header).

## S1 on devnet (`devnet/pq6.ts`), for each seal

Expected codes, in order:
1. no key pinned yet → 0x40;
2. pin without the registry's signature → 0x45;
3. pin (ok);
4. pin a second key → 0x44;
5. one changed proof → 4;
6. two swapped → 4;
7. one dropped → 4;
8. another epoch → 4;
9. 17 unsigned → 4;
10. a valid seal by an unpinned key → 0x40;
11. **the signed batch of 17 (ok)**;
12. the same batch again → 1 (QWS-001 REPLAY);
13. the pinned key account rewritten → 0x40.

The registry must read 0 → 0 → 17 → 17. That makes 11 refusals per seal and 22 in all. The script records which code each one returned.

## Measured in the Solana VM at 17, 49 and 61 proofs (three CI runs, `qws-rs/tests-svm/pq6-vm-ci.json`)

| Proofs | Falcon-512, prepared | ML-DSA-44, prepared | v1 bytes |
|---|---|---|---|
| 17 | 213,487–223,592 CU | 319,098 CU | 1,254 |
| 49 | 296,113–306,150 CU | **401,775 CU** | 2,758 |
| 61 | 327,283–337,318 CU | 433,195 CU | 3,322 |

ML-DSA-44 at 49 proofs is now measured: **401,775 CU** (8,199 per proof). It is the same in all three runs, because the key is fixed. Falcon-512 varies with each signature. At 49, a changed proof is refused with 4 under both seals; an unpinned key was tried at 49 for Falcon-512 only and is refused with 0x40. The registry stays unchanged. On devnet, at 17, the unpinned key is refused for both seals. Every figure is under the 1,400,000 CU budget. The CI build repeats byte for byte.

## B at 8,192 bytes (`qws/pq6-sizes.mjs`, `pq6-sizes.json`)

The layout is the one pq6.ts sends: 2 compute-budget instructions, k UseProofs, and one check with 5 accounts and 34 data bytes.
- **legacy:** 17 proofs take 1,230 of 1,232 bytes (PQ-5's layout took 1,196), and 18 do not fit.
- **v1:** 455 + 47k bytes. The encoder refuses k = 62, because that would be 65 instructions.
- **B at 8,192** = min(bytes 164, trace 61, capacity 64, compute model ≈ 426–459) = **61, bound by the trace**. 61 proofs take 3,322 bytes, so they already fit in 4,096. For this batch the larger transaction does not raise B; the instruction limit does the binding. The compute side is now measured in the VM at 61 proofs: Falcon-512 327,283–337,318 CU, ML-DSA-44 433,195 CU, both far under 1,400,000.

## The mainnet gate (item 6): all of these, then the owner's explicit yes

- [x] PQ-6 devnet run: 22 refusals with their expected codes, both batches written (December 21, 2026).
- [x] The program locked (`--final`): `program show` gives Authority: none (December 21, 2026; program data `EYGEc7kRhip4Y8VHPVUD2eswZxrh7SUxuSLmNRAbD9tZ`, 375,856 bytes).
- [x] The record kept unchanged in `pq6-devnet-keeper.json`, checked by `pq6-record.test.mjs`.
- [x] The Lean binding (`Binding.lean`) extended to the pin: `pin_once`, `pin_binds`, `unpinned_refused` (December 21, 2026).
- [x] A verifiable build, deployed and locked on devnet: `6nit2t…`, hash on chain = build `1d9f6df9…` (December 21, 2026).
- [x] The same suite on `6nit2t…`: 22 of 22, both batches written, Falcon-512 223,287 CU, ML-DSA-44 318,988 CU (December 22, 2026; [`pq6-devnet-6nit2t-keeper.json`](../../qws-rs/devnet/pq6-devnet-6nit2t-keeper.json)).
- Review by people: welcome at any time, not a condition for devnet ([DEVNET-STAGE.md](../../DEVNET-STAGE.md)). No third-party security audit has been made.
- [x] A one-page statement of what a mainnet deployment would and would not protect: [MAINNET-SCOPE.md](../../MAINNET-SCOPE.md).
- [x] ⟂ **The owner's explicit yes** (December 21, 2026). The deployment itself is a separate decision.

## Credit

The Falcon-512 and ML-DSA-44 verifiers and the prepared-key design are Blueshift's open work (MIT): `solana-falcon512`, `solana-ml-dsa`. Squads showed both lattices signing on mainnet on December 14, 2026. This is a parallel of use; we claim no connection. Blueshift's published figures for one Vector `Verify` + `Advance`, measured in Mollusk: Falcon-512 165–175K CU, ML-DSA-44 260K CU.
