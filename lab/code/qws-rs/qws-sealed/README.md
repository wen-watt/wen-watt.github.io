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
| v0 with a lookup table | 30, or 27 when another account pays | serialized in a test only |

Our advice for a client of your own: legacy up to 28. A table must exist before it is used, and it brings two more records. Do not count records to know whether a batch fits. Serialize the transaction and compare the bytes with 1,232, as [`qws007-size.test.mjs`](../../qws/qws007-size.test.mjs) does: `325 + 32k` bytes for k of 4 and more. The program has no 28 in it. It reads k and stops at the room that is left.

## What a key is here
- **A registry pins the bytes of its key, not an address.** The hash is written once, when the registry is created, and no instruction changes it.
- **A new account with the same key bytes is the same authority. This is by design.** Anyone may open one, and the registry accepts it. A public key gives nobody the right to seal; only the signing key does.
- An account with other bytes is refused with `0x51`. This also holds if somebody takes over the address that opened a Falcon-512 key account and writes into it: the registry stops accepting that account, and any copy of the right bytes works again. An ML-DSA-44 key account that is ready cannot be written at all.
- **There is no rotation in place.** A new key means a new registry, named inside the old one ([section 8](../../qws/specs/QWS-007-sealed-registry.md#8-the-next-registry)). Old entries stay where they are. An issuer who still has the proofs can seal them into the new registry too, 28 at a time. With the same mint and the same epoch they come out as the same 32 bytes, because an entry names the proof, the mint and the epoch, not the registry or the key.

## What a bad call gets back
Everything about the data of `record` is decided before the seal is looked at:

| Data | Code |
|---|---|
| nothing at all | `0x5F` `UNKNOWN` |
| the count is cut off, a proof is cut off, or there is a byte too many | `0x57` `BAD_LENGTH` |
| k = 0 | `0x58` `EMPTY` |
| one proof twice in the batch | `0x59` `DUPLICATE` |
| a proof that the registry holds | `0x5A` `REPLAY` |
| more proofs than the room that is left | `0x5B` `FULL` |

Then comes the seal: `0x50` `BAD_DIGEST` for another batch, sender, registry or a false signature. In the Solana VM a batch with one proof too many stopped after 2,653 CU with Falcon-512 and 12,413 CU with ML-DSA-44, long before a seal check. All sixteen codes: [section 6](../../qws/specs/QWS-007-sealed-registry.md#6-codes).

A host test goes through 3,870 pairs of count and length for each seal, under a real seal. Each gets the one answer that this table names, and the registry does not change.

## Fixed vectors
[`qws007-vectors.json`](../../qws/qws007-vectors.json) holds digests, entries, key hashes and `next` for fixed programs, mints, registries, senders and epochs: batches of 1 and 28 with Falcon-512, of 3 and 28 with ML-DSA-44; one epoch is the largest u64. The Rust program and an independent JavaScript version, [`qws007.mjs`](../../qws/qws007.mjs), must both give these bytes. The digests of the devnet run are rebuilt from the transactions by [`sealed-check.mjs`](../devnet/sealed-check.mjs).

## Check it
```bash
cargo test --release                              # 17 host tests
node ../scripts/sealed-checks.mjs                 # takes one check out at a time; a test must fail: 47 of 47
node --test ../../qws/qws007.test.mjs ../../qws/qws007-size.test.mjs ../../qws/result.test.mjs
```

Several of these points came from readers. Thank you: each question made the page more exact.

**WEN · nothing to trust, everything to check.**
