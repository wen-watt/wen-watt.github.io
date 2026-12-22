# QWS-007 · The sealed registry (version 2)

**Status:** design, December 22, 2026. No program is written or deployed. · **License:** CC BY 4.0 (text), Apache-2.0 (code) · **Builds on:** QWS-001, QWS-004, QWS-006.

## 1. Why
Version 1 works as two programs. QWS-001 keeps the registry; `qws-pq-seal` checks the seal in the same transaction. Reading the source on December 22 settled two limits:
1. The registry does not ask for the seal. A record is sealed only if its transaction includes the check.
2. The registry entry names the sender, and the seal does not. One use is counted per sender.

Version 2 closes both. It is a new program at a new address; version 1 and its records stay as they are.

## 2. The rule
> A record enters the registry only under a seal of the registry's own key, over exactly this batch, for exactly this sender. Each proof enters once, for everyone.

## 3. What changes
| | Version 1 | Version 2 |
|---|---|---|
| Programs | registry + seal check | one program does both |
| Writing without a seal | possible in QWS-001 | no such instruction exists |
| Sender | in the entry, not in the seal | in the seal |
| One use | per sender, per epoch | per epoch, for everyone |
| Key | pinned later, in its own account | set when the registry is created, in its header |
| Records per instruction | 1 | the whole batch |

## 4. The digest
```
D2 = SHA-256( "QWS-007/batch/v0" ‖ program ‖ mint ‖ registry ‖ sender ‖ epoch u64 LE ‖ k u16 LE ‖ proof_1 ‖ … ‖ proof_k )
```
The domain differs from version 1, so a version 1 seal is never valid here.

The entry: `SHA-256(len‖"QWS-007/entry/v0" ‖ len‖proof ‖ len‖mint ‖ len‖epoch)`. The sender is left out on purpose: the seal already names it, and one proof then counts once for everyone.

## 5. Instructions
| Tag | Name | What it does |
|---|---|---|
| 0 | create | writes the header: capacity, mint, algorithm, hash of the prepared key. Needs the registry's own signature. Once; nothing can change or close it |
| 1 | write | puts key or signature bytes into an account the program owns |
| 2 | prepare | prepares an ML-DSA-44 key, as in QWS-006 |
| 3 | record | one instruction for the whole batch: `[epoch][k][k × proof 32]`. Accounts: registry, sender (signer), key, signature |

Order inside `record`: key hash → D2 → seal → registry (all new, enough room) → write. Any failure returns before the first write.

## 6. Codes
The names stay; the numbers get their own range, 0x50 and up, so a reader knows which program answered: `BAD_DIGEST`, `BAD_KEY`, `REPLAY`, `FULL`, `BAD_PREPARED`, `BAD_SIG`, `BAD_OWNER`, `EXISTS`, `SIGNER`. Final numbers come with the code.

## 7. Size, from real serialization
One batch instruction carries each proof in 32 bytes instead of 46. With two compute-budget instructions and four accounts, a legacy transaction takes 334 + 32k bytes for k ≥ 4: **28 records in 1,230 bytes** (version 1 with a seal: 17), and 29 need 1,262 of the 1,232 allowed. This is the size of the layout above, measured with `@solana/web3.js` 1.99.0. Compute is not measured, because the program does not exist yet.

## 8. What must be true before it is called done
- The QWS-006 suite, adapted, on the host, in the VM and on devnet, for both seals.
- Three new refusals: no way to write without a seal; the same batch from another sender → `BAD_DIGEST`; the same proof sealed again for another sender → `REPLAY`.
- Lean: `sealed_only` (every entry came from an accepted seal) and `once_for_all` (one entry per proof and epoch, whoever sends it), next to `no_replay`, `full_refuses` and `never_evict`.
- The verifiable build first, then devnet, then `--final`.

## 9. Limits that stay
- The issuer's signing key is the issuer's care. A leaked key can seal false batches for its own registry; the way out is a new registry.
- SHA-256, Falcon-512 and ML-DSA-44 are assumptions.
- A full registry stays full. The next batch needs a new registry.
- The sender signs with Ed25519 until Solana's own migration.

**WEN · nothing to trust, everything to check.** Devnet first; mainnet is a separate decision.
