# QWS/1 · the result

**Quantum Wen Save, version 1. Solana devnet, December 22, 2026.** The result of the work, stated in constants. Each one names the file where it can be checked. The road that led here stays in the git history.

> In one QWS-001 registry, a proof enters once per sender and epoch. The entry is 32 bytes: a hash of the proof, the sender, the mint and the epoch. An entry is sealed when conditions S1 to S5 hold. If any instruction of its transaction fails, none of its entries stay.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

Codes: **K** a constant, **S** a condition of a sealed entry, **L** a limit, **W** where to look. The same codes in machine form: [`qws/result.json`](qws/result.json). The key to the signs and the message for engineers: [wen-watt.github.io/qws/key](https://wen-watt.github.io/qws/key/).

## When an entry is sealed

- **S1.** The check was made by qws-pq-seal (6nit2t… or Grau9…), the program that knows the pin.
- **S2.** The fourth account of the check is this registry.
- **S3.** The transaction succeeded.
- **S4.** Every UseProof of this registry in that transaction is a top-level instruction. The check does not see one made inside another program's call.
- **S5.** The sender is the one you expect.

All five together. Finding a seal check in the transaction is not enough.

## Constants

### K1 · Entry
`e = H(L(dom1), L(p), L(s), L(m), L(t))`

One registry entry is SHA-256 of five fields: the domain QWS-001/nullifier/v0, the proof, the sender, the mint and the epoch. Before each field goes its length as u32 big-endian; the epoch itself is u64 little-endian. The entry holds the hash only.

Source: [`nullifier.rs L48-L54`](qws-rs/qws-core/src/nullifier.rs#L48-L54)

### K2 · Batch
`D = H(dom2 | Q | m | R | t | k | p1..pk)`

The digest D is SHA-256 of the domain QWS-PQ1/batch/v0, the QWS-001 program, the mint, the registry, the epoch (u64 LE), the count (u16 LE) and the proofs in order, joined without lengths. The sender, the seal program, the algorithm, the network and an expiry are not in D.

Source: [`lib.rs L62-L68`](qws-rs/qws-pq-seal/src/lib.rs#L62-L68)

### K3 · Order
`tx = b, b, U x k, V`

In the recorded transactions two budget commands come first, then k UseProof commands of QWS-001, then one check. Each UseProof looks for a repeat, then for room, then writes. The check looks at owners, the pin, the registry header, D and the seal, in this order. One failure rolls everything back.

Source: [`nullifier.rs L127-L143`](qws-rs/qws-core/src/nullifier.rs#L127-L143), [`lib.rs L203-L232`](qws-rs/qws-pq-seal/src/lib.rs#L203-L232), [`pq6.ts`](qws-rs/devnet/pq6.ts)

### K4 · Records per transaction
`22 | 17 | 61`

22 records without a seal take 1,210 bytes. 17 with a seal take 1,230 of 1,232. In a v1 transaction 61 with a seal take 3,322 bytes, and the limit of 64 instructions binds, not the bytes.

Source: [`pq6-sizes.json`](qws/pq6-sizes.json), [`batch-constant.mjs`](qws/batch-constant.mjs)

### K5 · Work on devnet
`F 223143, 223287 | M 319121, 318988`

Version 1: 17 records with a seal, both keys prepared and pinned, on two deployments: Falcon-512 used 223,143 and 223,287 compute units, ML-DSA-44 319,121 and 318,988. The two seals covered the same 17 records, each in its own registry.

Source: [`pq6-devnet-keeper.json`](qws-rs/devnet/pq6-devnet-keeper.json), [`pq6-devnet-6nit2t-keeper.json`](qws-rs/devnet/pq6-devnet-6nit2t-keeper.json)

### K6 · Work in the Solana VM
`k=49: M 401775 | k=61: M 433195`

Three runs in CI. ML-DSA-44 used 401,775 compute units at 49 records and 433,195 at 61, the same each time. Falcon-512 used 296,113 to 306,150 at 49 and 327,283 to 337,318 at 61.

Source: [`pq6-vm-ci.json`](qws-rs/tests-svm/pq6-vm-ci.json)

### K7 · Transactions before the first seal
`F 8, then 2 | M 16, then 5`

The sealing transaction is the last step. Registry, key, pin and signature need 8 transactions before it for Falcon-512 and 16 for ML-DSA-44. Each later batch needs 2 or 5 for its new signature. The ML-DSA-44 key is prepared once.

Source: [`pq6-devnet-6nit2t-keeper.json`](qws-rs/devnet/pq6-devnet-6nit2t-keeper.json)

### K8 · Refusals
`11 x 2 x 2 = 44/44 | codes 4, 40h, 44h, 45h, 1`

Version 1: 11 bad attempts, 2 seals, 2 deployments: 44 of 44 refused with the expected code. 4 is another batch or a seal that does not verify, 0x40 another key, 0x44 a second pin, 0x45 a pin without the registry's signature, 1 a repeat. The registries read 0, 0, 17, 17. Version 2 refused 42 of 42, K14.

Source: [`pq6-devnet-keeper.json`](qws-rs/devnet/pq6-devnet-keeper.json), [`pq6-devnet-6nit2t-keeper.json`](qws-rs/devnet/pq6-devnet-6nit2t-keeper.json)

### K9 · Room
`|R| = 64 | full -> 2 | again -> 1 | removed = 0`

A registry in these runs has 64 places in 2,092 bytes. A repeat is refused with REPLAY 1, a new entry without room with FULL 2, and no entry is ever removed. Two full batches of 22 fit and leave 20 places; three sealed batches of 17 fit and leave 13.

Source: [`nullifier.rs L127-L143`](qws-rs/qws-core/src/nullifier.rs#L127-L143), [`QWS.lean`](qws-lean/QWS.lean)

### K10 · Accounts apart
`44 + 32c != 376`

QWS-001 has one more kind of account, and its commands write only to an account of exactly 376 bytes. A registry takes 44 + 32c bytes. No whole c gives 376, so no other command of the program can write over a registry.

Source: [`threshold.rs`](qws-rs/qws-core/src/threshold.rs), [`nullifier.rs L27-L29`](qws-rs/qws-core/src/nullifier.rs#L27-L29)

### K11 · Same bytes
`hash(chain) = hash(build) = 1d9f6df9..b396`

The seal program 6nit2t… on devnet has the hash of the build that CI repeats from this source with solana-verify and --arch v3. This holds for 6nit2t… only. The earlier Grau9… was built on the keeper's machine, and QWS-001 has no such record yet.

Source: [`pq6-verified-deploy.json`](qws-rs/devnet/pq6-verified-deploy.json)

### K12 · No upgrade key
`authority = none x 5`

All five programs of version 1 on devnet show Authority: none, and so does version 2. Nobody can change them. A fix is a new program at a new address.

Source: [`pq3-devnet-keeper.json`](qws-rs/devnet/pq3-devnet-keeper.json), [`pq5-devnet-keeper.json`](qws-rs/devnet/pq5-devnet-keeper.json), [`pq6-devnet-keeper.json`](qws-rs/devnet/pq6-devnet-keeper.json), [`pq6-verified-deploy.json`](qws-rs/devnet/pq6-verified-deploy.json)

### K13 · Proved in a model
`Lean: 16 + 14 | assume: D, key hash, one signed D`

Version 1: 30 Lean 4 theorems, 16 in QWS.lean and 14 in Binding.lean, checked by the kernel without added axioms. They speak about a model. Three things are assumed by name: D has no collision, the key hash has no collision, and the seal accepts one digest, the signed one. A key that signs many batches is covered in the model of version 2, K14: 77 theorems in all, 47 for version 2.

Source: [`QWS.lean`](qws-lean/QWS.lean), [`Binding.lean`](qws-lean/Binding.lean)

### K14 · Version 2, on devnet, locked
`v2: 28 | no seal -> no write | s in D`

Version 2 is one program for the registry and the seal. Nothing is written without a seal, the seal names the sender, and a proof enters a registry once for everyone. 28 records fit in one legacy transaction of 1,221 bytes. In the Solana VM, with 1,008 entries already there, they took 202,225 CU with Falcon-512 and 298,036 CU with ML-DSA-44. The program is tested on the host and in the VM, and its model is proved in 47 theorems. It runs on Solana devnet since December 22, 2026 at Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3, with no upgrade key: 42 of 42 bad attempts were refused with the expected code.

Source: [`QWS-007-sealed-registry.md`](qws/specs/QWS-007-sealed-registry.md), [`lib.rs`](qws-rs/qws-sealed/src/lib.rs), [`sealed-on-chain.json`](qws-rs/devnet/sealed-on-chain.json), [`qws007-vm.json`](qws-rs/tests-svm/qws007-vm.json), [`Sealed.lean`](qws-lean/Sealed.lean), [`Sorted.lean`](qws-lean/Sorted.lean), [`checks.json`](qws-rs/qws-sealed/checks.json)

## Limits

- **L1.** QWS-001 does not ask for the seal. An entry without S1 to S5 is an entry, not a sealed one.
- **L2.** A version 1 registry is open: any signer may enter any 32 bytes, so its places are shared.
- **L3.** The seal does not name the sender. The same sealed batch sent from another address counts as new entries.
- **L4.** The entry keeps no trace of the seal. The proof of sealing is the transaction, and devnet history may be reset; the records in this repository stay.
- **L5.** The epoch is a number in the instruction. It is not compared with the clock.
- **L6.** What a proof stands for is decided by the application. The program sees 32 bytes. The runs used test values and a test mint.
- **L7.** The chain does not say which registry is the official one, or which comes next. The issuer says it.
- **L8.** SHA-256, Falcon-512 and ML-DSA-44 are taken as published. Runs are tests, Lean proves a model. L2, L3 and S4 were read from the source, not run. No third-party security audit has been made.

## Where to look

A reader of a few files cannot see everything. These are the questions readers could not answer from what they had, and the place of each answer.

- **W1. Were the 17 records the same for both seals?** Yes. Record i is the byte i+1 repeated 32 times, for both seals and in both runs. They are test values, not real receipts. Source: [`pq6.ts`](qws-rs/devnet/pq6.ts)
- **W2. What are the digests D themselves?** Four batches, four digests. They are computed from public inputs, and a test computes them again. Source: [`digests.json`](qws/digests.json), [`digests.test.mjs`](qws/digests.test.mjs)
- **W3. What exactly do the registries hold?** By computation, the same 2,092 bytes in five registries: SHA-256 5afc08b5..d3b0. The live page compares the accounts on devnet with this value. Source: [`digests.json`](qws/digests.json)
- **W4. Where are the setup steps?** In the two JSON records, every transaction with its signature. RECORDS.md is shorter and leaves them out. Source: [`pq6-devnet-keeper.json`](qws-rs/devnet/pq6-devnet-keeper.json), [`pq6-devnet-6nit2t-keeper.json`](qws-rs/devnet/pq6-devnet-6nit2t-keeper.json)
- **W5. Where is the capacity of 64?** In the script that creates the registry, 44 + 32 x 64 bytes, and in the header of the account. Source: [`pq6.ts`](qws-rs/devnet/pq6.ts), [`nullifier.rs`](qws-rs/qws-core/src/nullifier.rs)
- **W6. Can another command of QWS-001 change a registry?** No. See K10; the length is checked in threshold.rs. Source: [`threshold.rs`](qws-rs/qws-core/src/threshold.rs), [`result.test.mjs`](qws/result.test.mjs)
- **W7. Who makes the signatures?** Two libraries that are not the verifiers: pqcrypto-falcon and ml-dsa, off chain, in a test. The keys are random, used once and not kept. Source: [`host.rs`](qws-rs/qws-pq-seal/tests/host.rs), [`Cargo.toml`](qws-rs/qws-pq-seal/Cargo.toml)
- **W8. Where are the 14,333 host refusals?** 9,180 in stress.rs for ML-DSA-44 and 5,153 in host.rs for Falcon-512. Both print their count. Source: [`stress.rs`](qws-rs/qws-pq-mldsa/tests/stress.rs), [`host.rs`](qws-rs/qws-pq-seal/tests/host.rs)
- **W9. Do the earlier seal programs use the same D?** Yes. Their sources and their key and signature lengths are in the repository. Source: [`lib.rs`](qws-rs/qws-pq-verify/src/lib.rs), [`lib.rs`](qws-rs/qws-pq-mldsa/src/lib.rs)
- **W10. Which axioms do the theorems use?** Axioms.lean prints them for all 30, and check.sh fails on any axiom beyond the three standard ones. Source: [`Axioms.lean`](qws-lean/Axioms.lean), [`check.sh`](qws-lean/check.sh)
- **W11. Can the scripts reach another network or show a key?** They compare the genesis hash and stop outside devnet. They read a one-time key file locally and never print it. Source: [`pq6.ts`](qws-rs/devnet/pq6.ts), [`README.md`](qws-rs/devnet/README.md)
- **W12. Where is the WEN mint without keys?** In a snapshot of the mainnet account, bytes and slot included. A weekly job on the main site reads it again. Source: [`wen-mint-snapshot.json`](qws-rs/tests-svm/wen-mint-snapshot.json), [`wen_custody.rs`](qws-rs/qws-core/src/wen_custody.rs)
- **W13. Where are the questions of the record check?** The 17 claims, the 12 test statements and their key are published. Source: [`record-check-2026-12-22.md`](qws/reviews/record-check-2026-12-22.md)

## Signs

| Sign | Meaning |
|---|---|
| `H` | SHA-256 |
| `L(x)` | length of x as u32 big-endian, then x |
| `dom1, dom2` | the two domain strings, see K1 and K2 |
| `p` | proof, 32 bytes |
| `s` | sender, the signer of UseProof |
| `m` | mint |
| `t` | epoch |
| `Q` | the QWS-001 program |
| `R` | registry |
| `\|R\|` | places in the registry |
| `k` | number of records in the batch |
| `e` | registry entry |
| `D` | batch digest |
| `b` | a compute-budget command |
| `U` | UseProof, one record |
| `V` | the seal check |
| `F` | Falcon-512 |
| `M` | ML-DSA-44 |
| `40h` | the same as 0x40 |
| `&` | and |
| `!` | not |
| `->` | then |
| `CU` | compute unit |

## Check it

```bash
node --test qws/result.test.mjs
bash qws-lean/check.sh
solana program show 6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni --url devnet
solana-verify build qws-rs/qws-pq-seal --library-name qws_pq_seal --arch v3
solana-verify get-executable-hash qws-rs/qws-pq-seal/target/deploy/qws_pq_seal.so
solana-verify get-program-hash -u devnet 6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni
```

The last two lines print the same hash, K11. The first one compares every constant on this page with the records and the source.

## Who read it

This version is a collaboration of minds, biological and digital. Four digital minds (AI) from four makers read the same twelve files in separate chats: the specifications, the code and the records. None of them found a wrong number. What they corrected in our words is already in this page. They read; they did not run the programs. Minds of the same kinds also helped to write it, so this is a reading among participants, and no mind is placed above another.

How the checks fit together: [DEVNET-STAGE.md](DEVNET-STAGE.md). What mainnet would protect: [MAINNET-SCOPE.md](MAINNET-SCOPE.md). Mainnet is a separate decision; nothing is deployed there.

**WEN · nothing to trust, everything to check.**
