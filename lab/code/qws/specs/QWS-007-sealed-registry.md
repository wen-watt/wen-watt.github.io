# QWS-007 · The sealed registry (version 2)

**Status:** revision 3, December 22, 2026. The program is written and tested on the host and in the Solana VM; its model is proved in Lean. **It is not deployed on any network.** · **License:** CC BY 4.0 (text), Apache-2.0 (code) · **Builds on:** QWS-001, QWS-004, QWS-006.
**Code:** [`qws-sealed`](../../qws-rs/qws-sealed/src/lib.rs) · **Vectors:** [`qws007-vectors.json`](../qws007-vectors.json) · **VM record:** [`qws007-vm.json`](../../qws-rs/tests-svm/qws007-vm.json) · **Lean:** [`Sealed.lean`](../../qws-lean/Sealed.lean)

## 1. Why
Version 1 works as two programs. QWS-001 keeps the registry; `qws-pq-seal` checks the seal in the same transaction. Its limits are listed in [RESULT.md](../../RESULT.md) as L1 to L8. Version 2 closes three of them by construction and gives a rule for a fourth:

| Limit of version 1 | In version 2 |
|---|---|
| L1 · the registry does not ask for the seal | the only instruction that adds an entry checks the seal |
| L2 · any signer may take a place in the registry | only a batch sealed by the registry's key can take places |
| L3 · the seal does not name the sender | the sender is inside the signed digest |
| L7 · the chain does not link one registry to the next | the old registry records a proof that names the new one (section 8). It is a convention for readers, not a rule of the program |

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

- Only `create` makes a registry, and only `record` changes one.
- `open` gives a new account its type and stores who opened it. A new account takes no bytes before that, so its first bytes are never the caller's choice.
- `write` counts its offset from the payload, so it cannot reach a type or a header. Only the opener writes.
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
- D2 has no expiry. An issuer can cancel a batch that was sealed and not yet sent: seal one of its proofs for the issuer's own address and record it. The old batch then gets `REPLAY`.

## 5. Instructions

| Tag | Data | Accounts | What it does |
|---|---|---|---|
| 0 `create` | capacity u32 · epoch u64 | registry (signer, writable, new) · mint · ready key | writes the header, once. The mint must be an initialized mint of SPL Token or Token-2022. Algorithm and key hash are taken from the key account |
| 1 `open` | kind u8 | account (signer, writable, new) · opener (signer) | 1 Falcon-512 key, 2 ML-DSA-44 key, 3 raw ML-DSA-44 key, 4 signature |
| 2 `write` | offset u32 · bytes | account (writable) · opener (signer) | puts bytes into the payload. A Falcon-512 key that is written again is no longer ready. An ML-DSA-44 key is never written, only prepared |
| 3 `prepare` | Falcon-512: none · ML-DSA-44: from u8, to u8 | key (writable) · opener (signer) · raw key (ML-DSA-44) | checks the shape of a Falcon-512 key, or expands polynomials `from` to `to` of an ML-DSA-44 key. A key becomes ready only when all twenty come from one raw key |
| 4 `record` | k u16 · k × proof 32 | registry (writable) · sender (signer) · key · signature | records the whole batch or nothing |

Extra accounts are ignored. The sender is any address that signs; it may be the fee payer or not.

**Order inside `record`.** The first failure ends the transaction, and nothing is written before the last step.
1. types and owners of the accounts
2. the sender signed
3. the algorithm and the key hash equal the header. The key is hashed in every `record`; nothing is taken from its address
4. the data has exactly 3 + 32k bytes, and k ≥ 1
5. no proof appears twice in the batch
6. no entry is already in the registry → `REPLAY`
7. there is room for all k → `FULL`
8. D2 is rebuilt, and the seal is verified over it
9. all k entries are written

The cheap checks come first, so `REPLAY` or `FULL` says nothing about the seal. If two senders bring the same proof, the first recorded transaction keeps it; the second gets `REPLAY`, and its whole batch rolls back.

**The log line.** After step 9 the program logs six fields: `QWS7REC1`, registry, sender, k (u16 LE), new length (u32 LE), D2. It is there for indexers. No rule depends on it, and a log line alone proves nothing: read the registry or rebuild the entries.

## 6. Codes
One range that no other QWS program uses.

| Code | Name | Meaning |
|---|---|---|
| 0x50 | `BAD_DIGEST` | the seal does not verify over D2 of this batch and this sender |
| 0x51 | `BAD_KEY` | not the key of this registry |
| 0x52 | `BAD_ALG` | unknown algorithm or kind, or not the registry's |
| 0x53 | `BAD_PREPARED` | the key is not ready, or cannot be prepared this way |
| 0x54 | `BAD_SIG` | the bytes are not a signature encoding of this algorithm |
| 0x55 | `BAD_OWNER` | the account belongs to another program |
| 0x56 | `BAD_TYPE` | the account is of another type |
| 0x57 | `BAD_LENGTH` | wrong size of data or account, or an account is missing |
| 0x58 | `EMPTY` | no proofs |
| 0x59 | `DUPLICATE` | one proof twice in the batch |
| 0x5A | `REPLAY` | a proof is already in the registry |
| 0x5B | `FULL` | no room for the whole batch |
| 0x5C | `EXISTS` | the account already has a type |
| 0x5D | `SIGNER` | a signature is missing, or the signer is not the opener |
| 0x5E | `BAD_MINT` | not an initialized mint of a token program |
| 0x5F | `UNKNOWN` | no such instruction |

A changed batch and a false seal give one answer, `BAD_DIGEST`: the program cannot tell them apart.

## 7. Size and compute
Each proof takes 32 bytes; version 1 needs 46. With two compute-budget instructions and four accounts a legacy transaction takes 325 + 32k bytes for k ≥ 4. Real serialization, test [`qws007-size.test.mjs`](../qws007-size.test.mjs):

| | Records | Bytes | One more |
|---|---|---|---|
| the sender pays the fee | **28** | 1,221 | 1,253, over the limit of 1,232 |
| another account pays the fee | **25** | 1,221 | 1,253 |

Compute of the whole transaction in the Solana VM (LiteSVM), 28 records:

| Entries already in the registry | Falcon-512 | ML-DSA-44 |
|---|---|---|
| 0 | 181,369 CU | 287,116 CU |
| 1,008 | 192,272 CU | 298,036 CU |
| 100,000 (put in place by the test) | 211,902 CU | 317,649 CU |

Falcon-512 does not cost the same for every signature: over 37 batches the largest was 202,621 CU. Preparing an ML-DSA-44 key takes four transactions, 1,088,674 CU in all; a Falcon-512 key takes 3,920 CU. CI repeated the run on another machine with fresh keys: 202,281 CU and 298,053 CU at 1,008 entries. These are numbers of the VM, not of a network.

## 8. The next registry
A registry can fill up, end its epoch, or lose its key. The issuer then opens a new one and says so inside the old one, under the old seal:
```
next = SHA-256( "QWS-007/next/v0" ‖ old registry ‖ new registry ‖ n u32 LE ‖ the n entries of the old registry, sorted, before this one )
```
`next` is recorded in the old registry as an ordinary proof, sealed like any other. A reader takes the old registry, sets aside the entry of `next`, and rebuilds `next` from the rest. If it fits, the old key named this successor, and nothing was added afterwards.

What this does not do: the program does not know about it; an entry added later breaks the link; a holder of a leaked key can name a successor too. Keep one place free for it.

## 9. How it was checked
- **Host, 12 tests in Rust.** Both seals through the whole path; the registry rebuilt byte by byte from this text; every code returned at least once; 1,000 entries in mixed order. After each refusal the accounts are compared with what they were. When any one of 20 checks is taken out of the code, at least one test fails.
- **Two independent versions of the hashes.** [`qws007.mjs`](../qws007.mjs) is written from this text and shares no code with the program. Both compute the same vectors.
- **The Solana VM, for each seal.** 37 batches of 28 records and one of 25 under one key, until all 1,061 places are taken. Seven bad attempts, each refused with its code and no change to the registry. The final bytes equal those rebuilt in JavaScript.
- **Lean, over every instruction and every reachable state**, 15 theorems, standard axioms only:
  - `sealed_only`: every entry came from a recorded step whose seal was accepted over its batch and its sender;
  - `once_for_all`: no proof is recorded twice in one registry, over all senders and all batches;
  - `never_evict`, `replay_refused`, `full_refuses`, `exact_content`;
  - `binding_many`, `every_entry_was_signed`: for a key that signs any number of batches, every entry belongs to a batch the key holder signed. Only these two assume anything about cryptography, by name and only for the messages of the run;
  - `two_batches_accepted`: the model does accept, so the theorems are not empty.

One sheet of questions about revision 2 went to several readers. What held when checked is in this revision.

## 10. Still to do before it is called done
- The verifiable build, then devnet, with the refusals of section 9 on chain for both seals, then `--final`.
- Forged signatures in number on the host for this program, as QWS-006 had. The verifiers are the same.
- Lean proves the model. The link from the model to the Rust code is tests, not a proof.

## 11. Limits that stay
- The issuer keeps the signing key. A leaked key can seal false batches for its own registry, and the way out is a new registry.
- "Once" means once in one registry. An issuer who opens two registries can enter a proof in both.
- The epoch is a number the issuer chose. It is not compared with the clock.
- What a proof stands for is decided by the application.
- SHA-256, Falcon-512 and ML-DSA-44 are assumptions.
- The sender signs with Ed25519 until Solana's own migration.
- No third-party security audit has been made.

**WEN · nothing to trust, everything to check.** Devnet first; mainnet is a separate decision.
