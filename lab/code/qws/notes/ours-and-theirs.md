# What is theirs, what is ours, and where the two meet

December 23, 2026. Read from the [Solana Improvement Documents](https://github.com/solana-foundation/solana-improvement-documents) at commit `5000a47` and from the pull requests named below, as they stood that day. A proposal can change or be dropped; the word in the status column is the word in its own file.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

## Two different questions
Solana's engineers are changing **who can sign**: transactions, wallets and the finality of blocks move to post-quantum signatures. QWS asks something smaller: **may this record be written, and has it been written before?** A stronger signature on a transaction does not answer that, and QWS does not make a transaction post-quantum. They are two layers, and the first one makes ours better.

## Their work, and where it touches QWS
| Work | What it changes | Status in its file | What it means for QWS |
|---|---|---|---|
| [SIMD-0759](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0759-typed-transaction-signers.md), typed transaction signers | A transaction can be signed, and its fee paid, with ML-DSA-44 | Idea, in the repository since December 17 | Version 2 still has one limit here: the sender and the account that opens a key sign with Ed25519. A typed signer would lift it. The proposal says that programs relying on ordinary signers need no change, and `qws-sealed` reads nothing but the signer flag and the 32-byte address. Read, not run |
| [SIMD-0742](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0742-increase-txv1-size-limit.md) and [pull request 784](https://github.com/solana-foundation/solana-improvement-documents/pull/784) | Transactions of 8,192 bytes, later 12,288 | Draft · Idea | Our 28 records come from 1,232 bytes. The program has no 28 in it. Larger sizes are not measured for version 2 |
| [SIMD-0579](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0579-keccak-p1600-syscall.md) and [pull request 788](https://github.com/solana-foundation/solana-improvement-documents/pull/788) | A cheaper hash step: raw Keccak, or the whole SHAKE256 | Idea · Draft | Both would lower the price of a seal. Our part is a number: Falcon-512 needs 8 or 9 permutations, never a range ([measured](keccak-share.md)) |
| [Pull request 714](https://github.com/solana-foundation/solana-improvement-documents/pull/714) | Vector instructions for programs | Draft | Their prototype checks a Falcon-512 signature for 21,394 CU instead of 182,738 |
| [Pull request 772](https://github.com/solana-foundation/solana-improvement-documents/pull/772) | A post-quantum signal that a block is final | Draft | A record is as final as its block. Nothing to change on our side |
| [pq-key-registry](https://github.com/solana-program/pq-key-registry) and [pull request 782](https://github.com/solana-foundation/solana-improvement-documents/pull/782) | A wallet writes down its post-quantum keys before it needs them, and gets its account back with them | Demo · Draft | The same word for another thing. Theirs is a registry of **keys**, ours is a registry of **records** |
| [Vector](https://github.com/blueshift-gg/vector) by Blueshift | An account controlled by any kind of key | Version 2.0 not deployed, by its own README | Vector stops a repeat with a number that moves on with every action of one account, so the actions have an order. QWS stops a repeat proof by proof, so records need no order |

Squads approved a transaction on Solana mainnet with ML-DSA-44 and Falcon-512 on December 14, 2026. That protects who acts. QWS protects what is written.

## What QWS takes from others
- **The mathematics.** SHA-256, Falcon-512 and ML-DSA-44 belong to their authors and to NIST's process.
- **The verifiers.** Blueshift's `solana-falcon512` and `solana-ml-dsa`, MIT licence, named in our [NOTICE](https://github.com/wen-watt/qws/blob/main/NOTICE).
- **The idea of a list of used marks.** Electronic cash has had it for decades, and the word nullifier comes from Zcash.
- **One signature over a whole batch, and a program without an upgrade key.** Both are common practice.

## What is ours
Not one of the parts, but this joining of them, written down so that anyone can rebuild and test it:
1. **No seal, no write.** The only instruction that adds an entry checks a post-quantum seal over exactly this batch, for this sender, in this registry of this program. There is no instruction for an administrator, none that closes an account, and no upgrade key.
2. **The exact bytes.** What goes into the digest, the entry and the key hash, in which order, under which names: `QWS-001/nullifier/v0`, `QWS-PQ1/batch/v0`, `QWS-007/batch/v0`, `/entry/v0`, `/key/v0`, `/next/v0`.
3. **The next registry, named under the old seal,** together with a hash of everything the old one holds.
4. **The measurements:** 22, 17 and 28 records in 1,232 bytes, the two prices of Falcon-512, and the compute on devnet.
5. **The checks:** every bad attempt with its code, 47 of 47 watched checks, the theorems and what they assume, and the records that anyone can recompute offline.
6. **The ground it grew from.** WEN has had no mint key and no freeze key since launch. QWS measured that and carried it over to a record.

We do not say that nobody else has done this. On December 23 we searched the 153 files in the folder of proposals and 236 pull requests from number 380 to 790 for a registry of used proofs and did not find one. That is what a search found, not a proof.

## Dates that others can check
| Date | What | Where the date comes from |
|---|---|---|
| December 4, 2026 | The rule QWS-001 and its first program | commits `ae785e9a` and `15eb59b3` of the [main repository](https://github.com/wen-watt/wen-watt.github.io), merged by GitHub at 12:50 and 13:12 UTC |
| December 14, 2026 | QWS-001 and the Falcon-512 check on devnet | the deploy transactions in [`pq3-devnet-keeper.json`](../../qws-rs/devnet/pq3-devnet-keeper.json) |
| December 21, 2026 | Both seals, prepared and pinned | slot 535,618,904, [`pq6-verified-deploy.json`](../../qws-rs/devnet/pq6-verified-deploy.json) |
| December 22, 2026 | Version 2, locked | slot 535,900,660 and the program hash, [`sealed-on-chain.json`](../../qws-rs/devnet/sealed-on-chain.json); release [`qws-sealed-devnet`](https://github.com/wen-watt/qws/releases/tag/qws-sealed-devnet) |

*Corrected on December 23: the first line said December 10. That was the oldest commit in a shortened copy of the history. The whole history shows December 4.* All twelve decisions with their bytes and fingerprints: [PROVENANCE.md](../../PROVENANCE.md).

They do not all weigh the same. The author of a commit writes its date, so alone it proves little. GitHub sets the time of a merge and of a release, and the network sets a slot. Devnet can be reset, so the bytes of the transactions are kept here as well.

## If somebody copies it
- **The code may be copied.** That is what Apache-2.0 is for, also in a product. The licence and the [NOTICE](https://github.com/wen-watt/qws/blob/main/NOTICE) have to stay, and changed files have to say that they were changed.
- **Texts, and the pictures that carry "Art of Wen" and "CC BY 4.0",** are free to use with the credit.
- **An idea is not covered by a licence.** What protects it here is that it is public, dated and complete. A copy without the source can be compared with this page, and whoever asks for a patent later has to deal with work that was already published. This is a plain description, not legal advice.
- **What a copy cannot take along:** the addresses, the slots and the history on the chain, and the one WEN contract.

To name the source: *Quantum Wen Save (QWS), Wen Open Lab, wen-watt.github.io*. GitHub shows a ready citation in [wen-watt/qws](https://github.com/wen-watt/qws), and the codes of the decisions are in [PROVENANCE.md](../../PROVENANCE.md).

**WEN · nothing to trust, everything to check.**
