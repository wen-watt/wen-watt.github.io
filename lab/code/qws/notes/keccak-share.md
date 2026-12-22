# Keccak in a sealed batch: why Falcon-512 has two prices, and what a syscall would touch

December 22, 2026. Measured in the Solana VM (LiteSVM 1.6.0) with the program of [QWS-007](../specs/QWS-007-sealed-registry.md), 28 records, one seal, into an empty registry. The devnet run is compared below.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

## What was found
1. **Falcon-512 has two prices, not a range.** A seal check needs either 8 or 9 Keccak-f[1600] permutations, and nothing in between. With 8, the whole transaction used 180,189 to 181,658 CU; with 9, 189,948 to 191,682 CU. The means differ by 9,790 CU. One permutation alone costs 9,805 CU.
2. **ML-DSA-44 with a prepared key needs 9** for every signature here: 286,220 to 287,536 CU.
3. **Keccak is 43 to 46 % of a transaction sealed with Falcon-512, and 31 % of one sealed with ML-DSA-44.**

| Seal | Permutations | Signatures | Mean, whole transaction | Keccak part | Share |
|---|---|---|---|---|---|
| Falcon-512 | 8 | 10 | 181,200 CU | 78,440 CU | 43.3 % |
| Falcon-512 | 9 | 27 | 190,990 CU | 88,245 CU | 46.2 % |
| ML-DSA-44 | 9 | 37 | 286,824 CU | 88,245 CU | 30.8 % |

## The same on devnet
The run of version 2 on Solana devnet, December 22, 2026, shows the same two prices. Six bad attempts with 28 records went as far as the seal check and were refused there. The number of permutations, counted from the signature and the digest alone, tells the price of each:

| Permutations | Refused with 0x50, 28 records | Compute units |
|---|---|---|
| 8 | a seal by a foreign key · two proofs swapped · a seal over the version 1 digest | 178,716 · 178,803 · 178,898 |
| 9 | the same seal, another sender · one changed proof · the same seal, another registry | 188,623 · 188,648 · 188,688 |

Every transaction is in [the record](../../qws-rs/devnet/sealed-devnet-keeper.json), and a test counts them again.

## Why 8 or 9
Falcon hashes a message to 512 coefficients. It reads 16-bit numbers from SHAKE256 and keeps those below 5 · 12,289 = 61,445, which is 93.8 % of them. One block of 136 bytes gives 68 numbers. Eight blocks give 544, and on average 510 of them are kept, right at the 512 that are needed. So about two signatures in five are done after eight blocks, and the rest need a ninth. The signer cannot know the price before the nonce is chosen, and a verifier sees it from the nonce and the message.

For ML-DSA-44 the nine are: one for μ, one for the challenge polynomial, seven for the last hash over μ and w₁ (832 bytes).

## What a syscall would touch
[SIMD-0579](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0579-keccak-p1600-syscall.md) proposes `sol_keccak_p1600`. Its text of November 27, 2026 prices a call at 10 + 5 · rounds, so 130 CU for 24 rounds with the base cost in it, and puts a standard implementation in a program at about 12,000 CU for 24 rounds; here it is 9,805. By arithmetic, not by a run, and without the few instructions around each call, the same transactions would then use about 104,000 CU with Falcon-512, whichever of the two prices it had, and about 200,000 CU with ML-DSA-44. The two prices of Falcon-512 would be 130 CU apart.

## One more thing for builders
`solana-ml-dsa` (rev `ffbadd4c`) does not build for SBF with `overflow-checks = true`: `rustc-LLVM ERROR: Branch target out of insn range` (platform-tools v1.57, the default target and `--arch v3`). A workspace that switches the checks on for everything can switch them off for this crate only:
```toml
[profile.release.package.solana-ml-dsa]
overflow-checks = false
```

## Repeat it
The count is made outside the program, with the SHAKE256 of `node:crypto`, from the signature and the digest. The compute units come from the program. The script fails if the two groups touch, or if their distance is not the price of one permutation.
```
node qws-rs/tests-svm/qws.sealed-vm.env.mjs
(cd qws-rs/qws-sealed && cargo test --release --test host vm_fixture -- --ignored && cargo build-sbf)
(cd qws-rs/keccak-loop && cargo build-sbf)
npx tsx qws-rs/tests-svm/qws.keccak-share.ts
```
The Falcon-512 key is new in every run, so the number of signatures in each group changes: a second run gave 15 and 22, and the same two prices. Record: [`keccak-share.json`](../../qws-rs/tests-svm/keccak-share.json).

## Limits
One program, one size of batch, 37 signatures of each kind under one key. The verifiers are Blueshift's `solana-falcon512` 0.2.1 and `solana-ml-dsa`, the hash is their `solana-shake` 0.1.1 (MIT). Another implementation of Keccak has another price; the number of permutations stays. No third-party security audit has been made.
