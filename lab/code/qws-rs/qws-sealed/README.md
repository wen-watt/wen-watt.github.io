# qws-sealed: notes for integrators

Version 2 of QWS, one program for the registry and the seal. The rule itself is in the [specification](../../qws/specs/QWS-007-sealed-registry.md). This page answers what a reader asks before building on it: what an entry costs, which transaction to build, what a key is, and what a bad call gets back.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

Solana devnet, `Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3`, no upgrade key. Not on mainnet. No third-party security audit has been made.

## What one entry costs
From the [devnet record](../devnet/sealed-devnet-keeper.json), December 22, 2026. One seal is checked per transaction, whatever the size of the batch.

| Records in the batch | Bytes | Falcon-512, whole transaction | per entry | ML-DSA-44, whole transaction | per entry |
|---|---|---|---|---|---|
| 1 | 356 | 177,377 CU | 177,377 CU | 272,812 CU | 272,812 CU |
| 10 | 645 | 173,280 CU | 17,328 CU | 279,348 CU | 27,935 CU |
| 28 | 1,221 | 191,484 CU | 6,839 CU | 287,280 CU | 10,260 CU |

**One record per transaction is the expensive way.** Per entry it takes about 26 times the compute of a full batch with Falcon-512 and about 27 times with ML-DSA-44, and it pays the base fee of a transaction 28 times instead of once. Collect records and seal them together. Falcon-512 has two prices, 8 or 9 Keccak permutations ([measured](../../qws/notes/keccak-share.md)), so set the compute limit for 9.

## Which transaction to build
The client in this repository, [`sealed.ts`](../devnet/sealed.ts), always builds a legacy transaction without a lookup table. It does not switch by the number of records.

| Form | Records | Checked how |
|---|---|---|
| legacy, the sender pays the fee | 28 | serialized in a test, and run on devnet |
| legacy, another account pays | 25 | serialized in a test, and run on devnet |
| v0 with a lookup table | 30, or 27 when another account pays ¹ | serialized in a test only |

¹ Measured on the serialized bytes, never sent: no transaction with a lookup table has been run on devnet, and the client here does not build one.

Our advice for a client of your own: legacy up to 28. A table must exist before it is used, and it brings two more records. Do not count records to know whether a batch fits. Serialize the transaction and compare the bytes with 1,232, as [`qws007-size.test.mjs`](../../qws/qws007-size.test.mjs) does: `325 + 32k` bytes for k of 4 and more. The program has no 28 in it. It reads k and stops at the room that is left.

## What a key is here
- **A registry pins the bytes of its key, not an address.** The hash is written once, when the registry is created, and no instruction changes it.
- **A new account with the same key bytes is the same authority. This is by design.** Anyone may open one, and the registry accepts it. A public key gives nobody the right to seal; only the signing key does.
- An account with other bytes is refused with `0x51`. This also holds if somebody takes over the address that opened a Falcon-512 key account and writes into it: the registry stops accepting that account, and any copy of the right bytes works again. An ML-DSA-44 key account that is ready cannot be written at all.
- **There is no rotation in place.** A new key means a new registry, named inside the old one ([section 8](../../qws/specs/QWS-007-sealed-registry.md#8-the-next-registry)). Old entries stay where they are. An issuer who still has the proofs can seal them into the new registry too, 28 at a time. With the same mint and the same epoch they come out as the same 32 bytes, because an entry names the proof, the mint and the epoch, not the registry or the key.

## What a bad call gets back
**The first step that fails gives the code, and nothing is written before the last one.** So a code also says how far the call came. These are the steps of `record`, as [section 5](../../qws/specs/QWS-007-sealed-registry.md#5-instructions) of the specification numbers them:

| Step | What is looked at | Codes, in this order | CU on devnet, Falcon-512 / ML-DSA-44 |
|---|---|---|---|
| 0 | the instruction byte is there, and so are four accounts | `0x5F` `UNKNOWN`, `0x57` `BAD_LENGTH` |  |
| 1 | owner and type of the registry, the key and the seal account | `0x55` `BAD_OWNER`, `0x56` `BAD_TYPE` |  |
| 2 | the sender signed | `0x5D` `SIGNER` | 1,255 / 1,255 |
| 3 | the key is of the algorithm of this registry, then it is the pinned key | `0x52` `BAD_ALG`, `0x51` `BAD_KEY` | 1,302 / 1,302; 1,963 / 11,723 |
| 4 | **decode:** the data is exactly 3 + 32k bytes, and k is not 0 | `0x57` `BAD_LENGTH`, `0x58` `EMPTY` | k = 0: 1,983 / 11,743 |
| 5 | the entries are hashed and sorted; none stands twice in the batch | `0x59` `DUPLICATE` | 28 proofs: 14,065 / 23,459 |
| 6 | none of them is in the registry | `0x5A` `REPLAY` | 1 proof: 2,522 / 12,318; 28: 14,266 / 23,735 |
| 7 | **room:** all of them fit | `0x5B` `FULL` | 1 proof: 2,583 / 12,337 |
| 8 | the digest is rebuilt and the seal is checked | `0x54` `BAD_SIG`, `0x50` `BAD_DIGEST` | 19,000 / 25,394; 178,716 to 188,688 / 283,836 to 284,574 |

The compute is that of the whole transaction from the devnet record, where a bad attempt landed at that step.

**`0x5B` is not a decode error.** The count and the length were right, the entries were hashed and looked up, and only then the room was compared. It comes before the seal: in the Solana VM a batch with one proof too many stopped after 2,653 CU with Falcon-512 and 12,413 CU with ML-DSA-44. So `0x5B` says nothing about whether the seal was good. All sixteen codes: [section 6](../../qws/specs/QWS-007-sealed-registry.md#6-codes).

Two host tests hold this. One sends a call with every fault at once and repairs them one by one: the answer moves from step to step in this order. The other goes through 3,870 pairs of count and length for each seal, under a real seal: each gets the one answer that this table names, and the registry does not change.

## Fixed vectors
[`qws007-vectors.json`](../../qws/qws007-vectors.json) holds digests, entries, key hashes and `next` for fixed programs, mints, registries, senders and epochs: batches of 1 and 28 with Falcon-512, of 3 and 28 with ML-DSA-44; one epoch is the largest u64. The Rust program and an independent JavaScript version, [`qws007.mjs`](../../qws/qws007.mjs), must both give these bytes. The digests of the devnet run are rebuilt from the transactions by [`sealed-check.mjs`](../devnet/sealed-check.mjs).

**The file names its byte layout, version 0, field by field.** Each test suite, in Rust and in JavaScript, builds every hash twice: with the code, and by walking the fields of the layout in the file. Both also hold the SHA-256 of the whole file. A field that is added, moved or widened therefore shows as a changed file, never as a silent difference between two languages, and it needs a new layout version with vectors of its own. The program on devnet is locked, so it speaks layout 0 for good.

**The version stands at the head of the file, at a fixed place.** The first line is `{"format":"QWS-007/vectors/v0",`. A reader compares these bytes before it parses anything, and a file of another version is refused there. The head was added on December 23, 2026, some hours after the layout, so the hash of the file changed once; the layout and the cases did not. On chain it has been so from the start: the first eight bytes of every account are its type and version, `QWS7REG1` for a registry, and the program looks at them before it reads any other field.

## Name it first
Before a release, a deployment or a new registry, write the record of [schedule A](../../PROTOCOL.md): which decisions of QWS you use, and that the ground is WEN. `node qws/naming.mjs check your-record.json` refuses an incomplete one. `node qws/naming.mjs name your-record.json REGISTRY` gives the proof that carries the name into the first batch of your registry.

## Check it
```bash
cargo test --release                              # 20 host tests
node ../scripts/sealed-checks.mjs                 # takes one check out at a time; a test must fail: 47 of 47
node --test ../../qws/qws007.test.mjs ../../qws/qws007-size.test.mjs ../../qws/result.test.mjs
```

Several of these points came from readers. Thank you: each question made the page more exact.

**WEN · nothing to trust, everything to check.**
