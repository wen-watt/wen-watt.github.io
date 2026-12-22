# QWS-007 · The sealed registry (version 2)

**Status:** design, revision 2, December 22, 2026. No program is written or deployed. · **License:** CC BY 4.0 (text), Apache-2.0 (code) · **Builds on:** QWS-001, QWS-004, QWS-006.

## 1. Why
Version 1 works as two programs. QWS-001 keeps the registry; `qws-pq-seal` checks the seal in the same transaction. Its limits are listed in [RESULT.md](../../RESULT.md) as L1 to L8. Version 2 closes four of them by construction:

| Limit of version 1 | In version 2 |
|---|---|
| L1 · the registry does not ask for the seal | the only instruction that adds an entry checks the seal first |
| L2 · any signer may take a place in the registry | only a batch sealed by the registry's key can take places |
| L3 · the seal does not name the sender | the sender is inside the signed digest |
| L7 · the chain does not link one registry to the next | the header names the previous registry, and the previous registry signs for it |

It is a new program at a new address. Version 1 and its records stay as they are.

## 2. The rule
> An entry is added to a registry only under a seal of that registry's own key, over exactly this batch, for exactly this sender. In one registry each proof enters once, whoever sends it.

## 3. Accounts have types
Every account the program owns begins with an 8-byte type. An instruction that meets another type stops before it reads further.

| Type | Holds | Who may change it |
|---|---|---|
| `QWS7REG1` | a registry: header and entries | only `record`, and only by adding entries |
| `QWS7KEY1` | a prepared public key | `write` and `prepare`, until it is marked ready; then nobody |
| `QWS7SIG1` | a signature | `write`, by the signer who opened it |

**`write` and `prepare` refuse a registry by its type.** Without this line one program that both keeps entries and accepts raw bytes would have a second way to change a registry.

The registry header, fixed at creation: type 8 B · capacity u32 · length u32 · mint 32 B · algorithm u8 · hash of the prepared key 32 B · epoch u64 · previous registry 32 B (zeros for the first). Only the length changes, and only upward.

## 4. The digest and the entry
```
D2 = SHA-256( "QWS-007/batch/v0" ‖ program ‖ mint ‖ registry ‖ algorithm u8 ‖ sender ‖ epoch u64 LE ‖ k u16 LE ‖ proof_1 ‖ … ‖ proof_k )
e2 = SHA-256( L‖"QWS-007/entry/v0" ‖ L‖proof ‖ L‖mint ‖ L‖epoch )        L = length of the next field, u32 big-endian
```
- The epoch comes from the registry header, not from the caller. One registry is one epoch.
- D2 begins with another domain than D of version 1. A version 1 seal passes here only if two different inputs give one SHA-256 value, or if the key holder signs D2.
- The entry leaves the sender out, so one proof counts once for everyone in that registry. The sender cannot be read back from the entry; it is in the transaction and in the event (section 5).
- D2 carries no network name and no expiry. The program address separates deployments when each network has its own address; a deployment at one address on two networks would need a network byte first.

## 5. Instructions
| Tag | Name | What it does |
|---|---|---|
| 0 | `create` | writes the header. Needs the registry's own signature, a mint account owned by a token program, and a ready key account, which it hashes itself. If a previous registry is named, that registry signs too. Once; there is no instruction to change or close a registry |
| 1 | `write` | puts bytes into a key or signature account |
| 2 | `prepare` | expands an ML-DSA-44 key as in QWS-006, or marks a Falcon-512 key ready |
| 3 | `record` | one instruction for the whole batch: `[tag][k u16 LE][k × proof 32 B]`. Accounts: registry (writable), sender (signer), key, signature |

**Order inside `record`.** The first failure ends the transaction, and nothing is written before the last step.
1. types and owners of the accounts
2. the sender signed
3. the algorithm and the key hash equal the header
4. the data has exactly 3 + 32k bytes, and k ≥ 1
5. no proof appears twice in the batch
6. no entry is already in the registry → `REPLAY`
7. there is room for all k → `FULL`
8. D2 is rebuilt, and the seal is verified over it
9. all k entries are written, and one event line gives the registry, the sender, k and D2

If two senders bring the same proof, the first recorded transaction keeps it; the second gets `REPLAY`, and its whole batch rolls back.

## 6. Codes
The names stay, and the numbers get one range that no other QWS program uses, from 0x50: `BAD_DIGEST`, `BAD_KEY`, `BAD_ALG`, `BAD_PREPARED`, `BAD_SIG`, `BAD_OWNER`, `BAD_TYPE`, `BAD_LENGTH`, `EMPTY`, `DUPLICATE`, `REPLAY`, `FULL`, `EXISTS`, `SIGNER`, `BAD_MINT`, `BAD_PREVIOUS`. Final numbers come with the code. A seal that does not verify and a changed batch give one answer, `BAD_DIGEST`: the program cannot tell them apart.

## 7. Size, from real serialization
One batch instruction carries each proof in 32 bytes; version 1 needs 46. With two compute-budget instructions and four accounts a legacy transaction takes 325 + 32k bytes for k ≥ 4: **28 records in 1,221 bytes**. 29 would need 1,253, over the limit of 1,232. A third budget instruction for the heap adds 8 bytes, and 28 still fit, in 1,229. Measured with `@solana/web3.js`; test: `qws/qws007-size.test.mjs`. Compute is not measured, because the program does not exist.

## 8. What must be true before it is called done
- The QWS-006 suite, adapted, on the host, in the VM and on devnet, for both seals.
- New refusals: `write` and `prepare` on a registry; a batch from another sender; a proof sealed again for another sender; a repeat inside one batch; an empty batch; extra bytes at the end; a registry named as previous without its signature.
- Lean, over all four instructions and not only `record`:
  - `sealed_only`: every entry in a reachable registry came from an accepted seal;
  - `once_for_all`: in one registry an entry appears once, whoever sends it;
  - `binding_many`: the binding with a **set** of signed digests, for a key that signs many batches;
  - next to `no_replay`, `full_refuses` and `never_evict`.
- The verifiable build first, then devnet, then `--final`.

## 9. Limits that stay
- The issuer keeps the signing key. A leaked key can seal false batches for its own registry, and the way out is a new registry.
- "Once" means once in one registry. An issuer who opens two registries can enter a proof in both.
- What a proof stands for is decided by the application.
- SHA-256, Falcon-512 and ML-DSA-44 are assumptions.
- The sender signs with Ed25519 until Solana's own migration.

**WEN · nothing to trust, everything to check.** Devnet first; mainnet is a separate decision.
