# QWS-007 · The sealed registry (version 2)

**Status:** revision 4, December 22, 2026. The program is written and tested on the host and in the Solana VM; its model is proved in Lean. **It runs on Solana devnet since December 22, 2026** at `Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3`: the bytes of the verifiable build, no upgrade key ([what devnet says](../../qws-rs/devnet/sealed-on-chain.json)). Not on mainnet. · **License:** CC BY 4.0 (text), Apache-2.0 (code) · **Builds on:** QWS-001, QWS-004, QWS-006.
**Code:** [`qws-sealed`](../../qws-rs/qws-sealed/src/lib.rs) · **Vectors:** [`qws007-vectors.json`](../qws007-vectors.json) · **VM record:** [`qws007-vm.json`](../../qws-rs/tests-svm/qws007-vm.json) · **Lean:** [`Sealed.lean`](../../qws-lean/Sealed.lean), [`Sorted.lean`](../../qws-lean/Sorted.lean) · **Which test watches which check:** [`checks.json`](../../qws-rs/qws-sealed/checks.json)

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

## 1. Why
Version 1 works as two programs. QWS-001 keeps the registry; `qws-pq-seal` checks the seal in the same transaction. Its limits are listed in [RESULT.md](../../RESULT.md) as L1 to L8. Version 2 closes three of them by construction and gives a rule for a fourth:

| Limit of version 1 | In version 2 |
|---|---|
| L1 · the registry does not ask for the seal | the only instruction that adds an entry checks the seal |
| L2 · any signer may take a place in the registry | only a batch sealed by the registry's key can take places |
| L3 · the seal does not name the sender | the sender is inside the signed digest |
| L7 · the chain does not link one registry to the next | the old registry records a proof that names the new one (section 8). It is a convention for readers, not a rule of the program |

L4 changes its meaning. In version 2 no entry can exist without an accepted seal, so an entry in the registry says that it was sealed. Which seal it was, only the transaction says. L5, L6 and L8 stay as they are.

It is a new program at a new address. Version 1 and its records stay as they are.

## 2. The rule
> An entry is added to a registry only under a seal of that registry's own key, over exactly this batch, for exactly this sender. In one registry each proof enters once, whoever sends it.

## 3. Accounts
Every account the program owns begins with an 8-byte type. An instruction that meets another type stops. Integers are little-endian and fields are packed, without gaps.

**`QWS7REG1` · registry**, exactly 89 + 32 × capacity bytes

| Offset | Bytes | Field |
|---|---|---|
| 0 | 8 | type |
| 8 | 4 | capacity, u32, at least 1 |
| 12 | 4 | length, u32: the only header field that changes, and only upward |
| 16 | 32 | mint |
| 48 | 1 | algorithm: 1 Falcon-512, 2 ML-DSA-44 |
| 49 | 32 | key hash (section 4) |
| 81 | 8 | epoch, u64 |
| 89 | 32 × capacity | entries, sorted by their bytes; places not yet used are zeros |

**`QWS7KEY1` · prepared key**, 80 + 1,024 bytes (Falcon-512) or 80 + 20,544 bytes (ML-DSA-44)

| Offset | Bytes | Field |
|---|---|---|
| 0 | 8 | type |
| 8 | 1 | algorithm |
| 9 | 1 | ready: 1 or 0 |
| 10 | 2 | zeros |
| 12 | 4 | parts done, one bit for each of the twenty ML-DSA-44 polynomials |
| 16 | 32 | opener |
| 48 | 32 | SHA-256 of the raw ML-DSA-44 key the parts come from |
| 80 | … | the prepared key |

**`QWS7RAW1` · raw ML-DSA-44 key** and **`QWS7SIG1` · signature:** type 8 · opener 32 · payload at 40. The payload is 1,312 bytes for a raw key, 666 for a Falcon-512 signature, 2,420 for an ML-DSA-44 signature.

- **A new account** belongs to this program, signs, and begins with eight zero bytes. Solana gives new accounts zeros, so the places not yet used, the reserved bytes and a payload not yet written are zeros too.
- Only `create` makes a registry, and only `record` changes one.
- `open` gives a new account its type and stores who opened it. A new account takes no bytes before that, so its first bytes are never the caller's choice.
- `write` counts its offset from the payload, so it cannot reach a type or a header. It takes at least one byte and stays inside the account. Only the opener writes.
- A Falcon-512 signature shorter than 666 bytes is filled with zeros at the end. The signature account does not name its algorithm; the registry decides, and a payload of the wrong size gets `BAD_SIG`.
- No instruction closes an account. An opener can use one signature account for all batches.

## 4. The hashes
```
D2  = SHA-256( "QWS-007/batch/v0" ‖ program ‖ mint ‖ registry ‖ algorithm u8 ‖ sender ‖ epoch u64 LE ‖ k u16 LE ‖ proof_1 ‖ … ‖ proof_k )
e2  = SHA-256( L‖"QWS-007/entry/v0" ‖ L‖proof ‖ L‖mint ‖ L‖epoch u64 LE )        L = length of the next field, u32 big-endian
key = SHA-256( "QWS-007/key/v0" ‖ algorithm u8 ‖ prepared key )
```
- The seal is a Falcon-512 or ML-DSA-44 signature over the 32 bytes of D2, with an empty context for ML-DSA-44.
- The epoch comes from the registry header, not from the caller. One registry is one epoch.
- D2 begins with another domain than D of version 1, so a version 1 seal does not pass here. A test checks it.
- The entry leaves the sender out, so one proof counts once for everyone in that registry. The sender is in the transaction and in the log line.
- D2 names no network. **Do not reuse a program or registry key pair on a second network:** the address is what tells two deployments apart.
- D2 has no expiry. An issuer can cancel a batch that was sealed and not yet recorded: seal one of its proofs for the issuer's own address and record it first. The old batch then gets `REPLAY`. The price: that proof is used, it takes a place in the registry, and the other proofs of the batch need a new seal.

## 5. Instructions

| Tag | Data | Accounts | What it does |
|---|---|---|---|
| 0 `create` | capacity u32 · epoch u64 | registry (signer, writable, new) · mint · ready key | writes the header, once. The mint must be an initialized mint: 82 bytes under SPL Token; under Token-2022 82 bytes, or more than 165 with the account type 1 at byte 165 and not 355; byte 45 is 1 in all cases. Algorithm and key hash are taken from the key account |
| 1 `open` | kind u8 | account (signer, writable, new) · opener (signer) | 1 Falcon-512 key, 2 ML-DSA-44 key, 3 raw ML-DSA-44 key, 4 signature |
| 2 `write` | offset u32 · bytes | account (writable) · opener (signer) | puts bytes into the payload. A Falcon-512 key that is written again is no longer ready. An ML-DSA-44 key is never written, only prepared |
| 3 `prepare` | Falcon-512: none · ML-DSA-44: from u8, to u8 | key (writable) · opener (signer) · raw key (ML-DSA-44) | checks the shape of a Falcon-512 key, or expands polynomials `from` to `to`, both included, of an ML-DSA-44 key. A key becomes ready only when all twenty come from one raw key; a ready ML-DSA-44 key is not prepared again. The raw key is known by its bytes, not by its opener |
| 4 `record` | k u16 · k × proof 32 | registry (writable) · sender (signer) · key · signature | records the whole batch or nothing |

Extra accounts are ignored. The sender is any address that signs; it may be the fee payer or not. It may also be an address that another program signs for; then "the sender" is whoever that program lets call it.

**If the preparation of an ML-DSA-44 key stops halfway,** the account stays not ready and remembers which parts are done and the hash of the raw key. The way out: go on with the same raw bytes, from any raw account. If the first part used wrong bytes, open a new key account; there is no reset.

**Order inside `record`.** The first failure ends the transaction, and nothing is written before the last step.
1. types and owners of the accounts
2. the sender signed; then the size and the length of the registry are read
3. the algorithm and the key hash equal the header. The key is hashed in every `record`; nothing is taken from its address. The ready mark is not asked again: `create` pinned the bytes of a ready key, and equal bytes are the same key
4. the data has exactly 3 + 32k bytes, and k ≥ 1
5. no proof appears twice in the batch (the entries are compared: equal proofs give equal entries)
6. no entry is already in the registry → `REPLAY`
7. there is room for all k → `FULL`
8. D2 is rebuilt, and the seal is verified over it
9. all k entries are written

The cheap checks come first, so `REPLAY` or `FULL` says nothing about the seal. If two senders bring the same proof, the first recorded transaction keeps it; the second gets `REPLAY`, and its whole batch rolls back.

**The log line.** After step 9 the program logs six fields: `QWS7REC1`, registry, sender, k (u16 LE), new length (u32 LE), D2. It is there for indexers. No rule depends on it, and a log line alone proves nothing: a record that is rolled back later in its transaction leaves the line too, and another program can log the same bytes. An indexer takes a transaction that succeeded, reads the instruction, also when another program made the call, rebuilds the entries and compares them with the registry. New length minus k is the length before; a gap shows a missed record.

## 6. Codes
One range that no other QWS program uses.

| Code | Name | Step of `record` | Meaning |
|---|---|---|---|
| 0x50 | `BAD_DIGEST` | 8 | the seal does not verify over D2 of this batch and this sender |
| 0x51 | `BAD_KEY` | 3 | not the key of this registry |
| 0x52 | `BAD_ALG` | 3 | unknown algorithm or kind, or not the registry's |
| 0x53 | `BAD_PREPARED` | – | the key is not ready, cannot be prepared this way, or is an ML-DSA-44 key and cannot be written |
| 0x54 | `BAD_SIG` | 8 | the payload has the wrong size for this algorithm, or is not an ML-DSA-44 encoding. Falcon-512 bytes of the right size that are no signature get 0x50 |
| 0x55 | `BAD_OWNER` | 1 | the account belongs to another program |
| 0x56 | `BAD_TYPE` | 1 | the account is of another type or too short to have one, or one account stands in two places |
| 0x57 | `BAD_LENGTH` | 0, 4 | wrong size of data or account, or an account is missing |
| 0x58 | `EMPTY` | 4 | no proofs |
| 0x59 | `DUPLICATE` | 5 | one proof twice in the batch |
| 0x5A | `REPLAY` | 6 | a proof is already in the registry |
| 0x5B | `FULL` | 7 | no room for the whole batch |
| 0x5C | `EXISTS` | – | the first eight bytes are not zero: the account is not new |
| 0x5D | `SIGNER` | 2 | a signature is missing, or the signer is not the opener |
| 0x5E | `BAD_MINT` | – | not an initialized mint of a token program |
| 0x5F | `UNKNOWN` | 0 | no such instruction, or no data |

**The step is the number in the order of section 5,** where the code is decided when `record` returns it. Step 0 comes before that list: an instruction byte and four accounts must be there. A dash means that `record` does not return the code. `0x5B` belongs to step 7: the data was decoded, the entries were hashed and looked up, and the seal was not looked at yet.

A changed batch and a false seal give one answer, `BAD_DIGEST`: the program cannot tell them apart.

## 7. Size and compute
Each proof takes 32 bytes; version 1 needs 46. With two compute-budget instructions and four accounts a legacy transaction takes 325 + 32k bytes for k ≥ 4. Real serialization, test [`qws007-size.test.mjs`](../qws007-size.test.mjs):

| | Records | Bytes | One more |
|---|---|---|---|
| legacy, the sender pays the fee | **28** | 1,221 | 1,253, over the limit of 1,232 |
| legacy, another account pays the fee | **25** | 1,221 | 1,253 |
| v0 with a lookup table, the sender pays | **30** | 1,228 | 1,260 |
| v0 with a lookup table, another account pays | **27** | 1,228 | 1,260 |

The lookup table holds the registry, the key and the signature account; the program and the signers cannot be in it. A heap request adds 8 bytes: 28 and 25 still fit, 30 and 27 do not. The program does not need one. **The two rows with a table come from serialization only:** no such transaction has been run on devnet, and the client does not build one.

Compute of the whole transaction in the Solana VM (LiteSVM):

| Records | Entries already in the registry | Falcon-512 | ML-DSA-44 |
|---|---|---|---|
| 28 | 0 | 191,530 CU | 287,116 CU |
| 28 | 1,008 | 202,225 CU | 298,036 CU |
| 28 | 100,000 (put in place by the test) | 222,063 CU | 317,649 CU |
| 319, one instruction | 100,028 | 625,792 CU | 721,712 CU |

The last row is what a call from another program can carry: 10,240 bytes of data hold 319 records. It ran with the default heap, so for such a call the data is the first limit, before memory and before compute.

Falcon-512 does not cost the same for every signature. It has two prices, because its hash needs 8 or 9 Keccak permutations ([measured](../notes/keccak-share.md)): over 37 batches the largest was 202,575 CU, and runs with other keys gave 192,272 to 202,281 CU at 1,008 entries. Preparing an ML-DSA-44 key takes four transactions, 1,088,702 CU in all; a Falcon-512 key takes 3,920 CU. The Falcon-512 keys were new in every run; the ML-DSA-44 key came from a fixed test seed. These are numbers of the VM, not of a network.

## 8. The next registry
A registry can fill up, end its epoch, or lose its key. The issuer then opens a new one and says so inside the old one, under the old seal:
```
next = SHA-256( "QWS-007/next/v0" ‖ old registry ‖ new registry ‖ n u32 LE ‖ all n other entries of the old registry, sorted )
```
`next` is recorded in the old registry as an ordinary proof, sealed like any other. "Other entries" are all that the old registry holds once `next` is recorded, except the entry of `next` itself; proofs of the same batch are among them.

**The issuer publishes** the program, both registry addresses and the 32 bytes of `next`. The old registry alone does not show them: it holds a hash of `next`, not `next`.

**A reader** makes the entry of `next`, finds it in the old registry, sets it aside, and rebuilds `next` from the rest. If it fits, the old key named this successor, and the old registry holds nothing that `next` did not count.

What this does not do: the program does not know about it. A batch that was sealed earlier and recorded later breaks the link, so cancel or record such batches first. If `next` takes the last free place, nothing can follow it. A holder of a leaked key can name a successor too.

**The name.** The issuer of a new registry can write into its first batch which protocol and which ground it stands on. The proof is `name = SHA-256("QWS-007/name/v0" ‖ registry ‖ SHA-256(record))`, where `record` is the exact file of [schedule A of the protocol](../../PROTOCOL.md#3-schedule-a--the-record). To the program it is an ordinary proof: it takes one place, it is entered once, and it stands for good. The program does not ask for it. This is a convention, like `next`; it was checked in host tests and has not been run on devnet. [`naming.mjs`](../naming.mjs) checks the record, computes `name` and finds it in an account.

## 9. How it was checked
- **Host, 20 tests in Rust.** Both seals through the whole path; the registry rebuilt byte by byte from this text; every code returned at least once; 1,000 entries in mixed order; 3,870 pairs of count and length per seal, each with its one answer; old proofs sealed into a new registry under a new key. After each refusal the accounts are compared with what they were.
- **One seal against thousands of changes.** For each seal one batch of 28 is signed. Then every bit of every proof and of the sender is changed, every two proofs are swapped, every proof is left out, and every byte of the signature is changed: 8,496 refused with Falcon-512, 10,250 with ML-DSA-44, and in each case only the signed batch is recorded.
- **Every check is watched.** [`sealed-checks.mjs`](../../qws-rs/scripts/sealed-checks.mjs) takes one check at a time out of the code and runs the tests: 47 of 47 times at least one test fails. The list with names is in [`checks.json`](../../qws-rs/qws-sealed/checks.json), with the three checks that stand twice.
- **Two independent versions of the hashes.** [`qws007.mjs`](../qws007.mjs) is written from this text and shares no code with the program. Both compute the same vectors.
- **The Solana VM, for each seal.** 37 batches of 28 records and one of 25 under one key, until all 1,061 places are taken. Seven bad attempts, each refused with its code and no change to the registry. The final bytes equal those rebuilt in JavaScript.
- **Lean, over every instruction and every reachable state**, 47 theorems with the helpers (`quantum_sender`, `quantum_sender_fields`, `record_frame` and `binding_many_before` since December 24, 2026), standard axioms only:
  - `sealed_only`: every entry came from a recorded step whose seal was accepted over its batch and its sender;
  - `once_for_all`: no proof is recorded twice in one registry, over all senders and all batches;
  - `never_evict`, `replay_refused`, `full_refuses`, `exact_content`;
  - `binding_many`, `every_entry_was_signed`: for a key that signs any number of batches, every entry belongs to a batch the key holder signed; `binding_many_before` adds time: each record is a message signed before it. Only these three assume anything about cryptography, by name: about the records of this registry and the messages the holder signed; the order in time comes in with `hUnforge`;
  - `quantum_sender`, `quantum_sender_fields`, `record_frame`: an accepted record step, whatever sender it names, keeps every proof once, writes one record with every field of its message bound to its registry, and leaves every other account as it was;
  - `place_finds`, `merge_perm`, `merge_asc`: the search and the insertion of the program, as they stand in the code, find exactly what is there and keep the registry sorted;
  - `step_same`, `run_same`, `sorted_content`: the machine with the sorted registry accepts and refuses the same instructions as the machine of the first theorems and holds the same entries, so they are true for it too;
  - `two_batches_accepted`, `sorted_run`: the model does accept, so the theorems are not empty.

Two sheets of questions, one about revision 2 and one about the code of revision 3, went to several readers. What held when checked is in this revision.

## 10. What is done, and what stays open
- **Done on December 22, 2026:** the verifiable build, the run on devnet and `--final`, in this order. The program on chain has the bytes of the build, and nobody can change it. The run is [`sealed.ts`](../../qws-rs/devnet/sealed.ts): for each seal 21 bad attempts, four sealed batches up to a full registry of 64 places, and the next registry named under the old seal. It was rehearsed whole, with the lock, on a local validator first.
- **Open:** Lean proves the model. It follows the Rust text line by line for `place`, `merge` and the checks of `record`, but the link from one to the other is reading and tests, not a proof.
- **Open:** a theorem about `next`, and a run of version 2 in larger transactions.

The vectors name their byte layout, version 0, field by field; both test suites walk it and hold the hash of the file.

Notes for integrators, with the cost of one entry and the choice of the transaction: [`qws-sealed/README.md`](../../qws-rs/qws-sealed/README.md).

**What the [devnet record](../../qws-rs/devnet/sealed-devnet-keeper.json) holds,** so that a stranger can check it even if the history of devnet is reset:
1. commit, build image, lockfile, hash and size of the program on chain, its address, its authority before and after `--final`;
2. for each transaction: signature, slot, time, all its bytes, result, code, compute units, log. Bad attempts are sent without a trial run, so that they land on chain and fail there;
3. mint, registry, sender, epoch, algorithm, k, the proofs in order, D2, the seal, the raw and the prepared key;
4. all bytes of the registry before and after, with their SHA-256.

[`sealed-check.mjs`](../../qws-rs/devnet/sealed-check.mjs) checks such a record without the network, from the bytes of its transactions, and verifies the seals with a library that is not in the program.

After a reset this still lets anyone recompute the hashes, the seals and the change of the registry. It cannot prove that the network accepted them; only the network's own history could.

## 11. Limits that stay
- **A registry that names a key or a mint shows no consent of either.** Anyone can create one with any ready key and any mint, and choose its capacity and epoch. Only entries show that the key holder agreed. The issuer publishes the addresses of its registries.
- The issuer keeps the signing key. A leaked key can seal false batches for its own registry, and the way out is a new registry.
- "Once" means once in one registry. An issuer who opens two registries can enter a proof in both.
- The epoch is a number the issuer chose. It is not compared with the clock.
- What a proof stands for is decided by the application.
- SHA-256, Falcon-512 and ML-DSA-44 are assumptions.
- The sender signs with Ed25519 until Solana's own migration.
- No third-party security audit has been made.

**WEN · nothing to trust, everything to check.** Devnet first; mainnet is a separate decision.
