# QWS in Lean 4

The batch constant and the QWS-001 registry, written as Lean theorems (core Lean, no Mathlib).

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

Status: proved. On 2026-12-11 the keeper's machine (macOS, Apple Silicon, Lean 4.36.0) built every theorem; `#print axioms` shows only `propext`, `Classical.choice`, `Quot.sound` (`exposure` needs none). Record: `run-2026-12-11-keeper.json`. Repeat it:

```sh
cd lab/code/qws-lean
lake build                  # every theorem must pass the Lean kernel
lake env lean Axioms.lean   # and AxiomsSealed.lean; only propext, Classical.choice, Quot.sound may appear
```

**Second opinions (2026-12-30).** The same 77 theorems are also accepted by six checkers: Lean's kernel, replayed twice from scratch, and four kernels implemented apart from it (con-leche, con-ron, nanoda, lean4lean), in three lines of design. All six refuse a false theorem slipped past the kernel, and a proof that rests on an extra axiom is refused by the axiom gate: [KERNELS.md](KERNELS.md). Rerun: `bash kernels.sh --negative`.

| Theorem | What it says |
|---|---|
| `fits_22`, `size_22`, `refuses_23` | 22 proofs fit in 1,210 bytes; the 23rd does not fit in 1,232 |
| `batch_bound` | no one-holder transaction carries more than 22 proofs |
| `holders_bound`, `holders_table` | 22, 20, 18, 16, 14 for 1 to 5 holders |
| `fill_cycle`, `tau_3` | 0, 22, 44, 64; three transactions fill 64 |
| `no_replay` | a used proof is refused as REPLAY |
| `full_refuses` | a full registry refuses as FULL |
| `never_evict` | a successful insert keeps every earlier entry |
| `capture` | a successful insert adds exactly one entry |
| `nn_bytes_per_proof`, `nn_lane`, `nn_epoch_between` | NN computed core: 55 bytes per proof, 55 proofs per second on one lane at a 400 ms slot, 2·22 < 64 ≤ 3·22 (added 2026-12-11; proved in the keeper's second build, no axioms needed) |
| `exposure` | a shorter exposure can only lower a risk that grows with exposure |

### Binding.lean: the PQ-4 batch binding and the PQ-6 key pin (added 2026-12-21, 14 theorems)

Built with Lean 4.36.0 on 2026-12-21 (Linux); `bash check.sh` passes: standard axioms only, no `sorry`, no new axiom. Every pull request rebuilds it (`.github/workflows/qws-lean.yml`). Collision resistance of D and unforgeability of the seal are **named hypotheses** of the theorems, never axioms.

| Theorem | What it says |
|---|---|
| `binding` | if the seal accepts a batch, that batch is the one the key holder signed |
| `other_refused`, `code4` | any other batch is refused by the seal; the transaction fails with BAD_DIGEST |
| `nothing_written` | after a refused batch the registry is exactly what it was |
| `swap_differs`, `change_differs` | a swap or a changed proof makes a different batch |
| `batch_never_evict` | a written batch keeps every earlier entry |
| `devnet_0_to_17`, `devnet_replay` | 17 fresh proofs: 0 → 17; the same 17 again: REPLAY |
| `pin_once`, `pin_binds`, `unpinned_refused` | PQ-6 (QWS-006): a registry is pinned once; a key whose hash matches the pin is the pinned key; any other key is refused (0x40) |
| `divisor_17`, `prepare_total` | 657,980 / 17 = 38,704 and 306,660 / 17 = 18,038 (rounded down); 1,086,898 CU of preparation |

### Sealed.lean: version 2, the sealed registry (added 2026-12-22, 15 theorems; 19 since 2026-12-24)

QWS-007 over all five instructions and every state they can reach from new accounts. `AxiomsSealed.lean` prints the axioms; `check.sh` covers this file too.

| Theorem | What it says |
|---|---|
| `sealed_only`, `every_record_sealed` | every entry came from a recorded step whose seal was accepted over exactly its batch and its sender |
| `once_for_all` | in one registry no proof is recorded twice, over all senders and all batches |
| `exact_content` | a registry holds exactly the entries of what was recorded in it, within its capacity |
| `never_evict` | the header stays and every earlier entry stays, after any instruction |
| `replay_refused`, `full_refuses` | a repeated proof or a batch without room is refused whole |
| `binding_many`, `every_entry_was_signed` | for a key that signs any number of batches, every entry belongs to a batch the holder signed. These two need `hKey`, `hUnforge` and `hD`, and only for the records of this registry |
| `binding_many_before` | the same with time: record `i` of the run, counted from the first, is a message the holder signed before it (`Before`: record `i` at position 2i + 1, signing at any earlier position). The order is assumed in `hUnforge`, not proved from the program. Needs `hKey`, `hUnforge` and `hD`. Proposed by an outside review on 2026-12-24 and proved the same day |
| `two_batches_accepted`, `third_sender_refused`, `write_does_not_make_a_registry` | small runs, computed: the model accepts what it should and refuses what it should |
| `quantum_sender` | any sender: an accepted record step, whatever sender it names, keeps every proof once, and its record carries that sender, its registry, its batch, a key with the hash in the header and a seal accepted over exactly that message. It does not say that any sender can get a step accepted. No cryptographic security assumption; hashing and the seal check are abstract operations whose results the step checks; Ed25519 is not assumed anywhere. Proposed by an outside review on 2026-12-24 and proved the same day: [the review](../qws/reviews/formal-model-review-2026-12-24.md) |
| `quantum_sender_fields` | the same step with every field named: exactly one record, and its mint, algorithm and epoch are those of its registry. Suggested by the same review |
| `record_frame` | a record instruction for one registry leaves every other account as it was, accepted or refused; no reachability, no cryptography. Proposed by the same review |
| `step_cases`, `set_same`, `set_other` | helpers |

### Sorted.lean: the order of the entries (added 2026-12-22, 28 theorems with the helpers)

The program keeps a registry sorted and searches it by halves. `Sorted.lean` writes `place` and `merge` as they stand in `qws-sealed/src/lib.rs` and proves that nothing changes by it.

| Theorem | What it says |
|---|---|
| `place_finds`, `place_spec` | in a sorted registry the search finds an entry exactly when it is there, and otherwise gives its place |
| `merge_perm`, `merge_asc` | the insertion loses nothing, adds only the batch, and keeps the order |
| `noTwins_nodup` | two equal neighbours in the sorted batch: the same as a proof twice in the batch |
| `step_same`, `run_same` | the sorted machine and the machine of `Sealed.lean` accept, refuse and record the same |
| `sorted_content`, `sorted_once_for_all`, `sorted_sealed_only` | the main theorems, for the sorted machine |
| `place_runs`, `merge_runs`, `sorted_run`, `sorted_replay` | small runs, computed |

`QWS.lean` is unchanged, so the commit sent to Lean Directory still builds as sent.

The model mirrors `qws/batch-constant.mjs` and `qws/nullifier.mjs`; the program itself is tested in LiteSVM (30/30).
Code Apache-2.0. Not audited.

## For reviewers: where this leads (updated 2026-12-21)

The links in our three applications (December 11) still land on the same places: this folder, [QWS · Solana and the proof](https://wen-watt.github.io/lab/qws.html#pbqp2-solana-proof) and [QWS-SQ](https://wen-watt.github.io/lab/qws.html#qws-sq). Each place now opens with this update, so nothing has to be sent again. `QWS.lean` is unchanged and builds as it was sent.

1. **Proved here:** 30 theorems. The 16 in `QWS.lean` are unchanged. `Binding.lean` adds 14: the batch binding (`binding`, `code4`, `nothing_written`) and the pinned key (`pin_binds`, `unpinned_refused`, `pin_once`). No added axioms; the assumptions are named hypotheses: D has no collision (`hD`), the key hash has no collision (`hinj`), and the seal accepts one digest, the signed one (`hUnforge`). The last one describes a key that signed one batch; the version for a set of signed messages is `binding_many` in `Sealed.lean`, for version 2. In the model the seal is checked before the entries are added; on chain the entries go first and roll back if the seal fails. The final state is the same. Every pull request rebuilds them (`.github/workflows/qws-lean.yml`).
2. **On a real network, Falcon-512 (PQ-3, Dec 14):** 17 proofs and one seal in one transaction, 657,980 CU, forgeries refused with code 4; both programs locked. [Zero keys on devnet](https://wen-watt.github.io/lab/qws.html#qws-devnet).
3. **On a real network, ML-DSA-44 (PQ-5, Dec 21):** the naive path fails at 1,400,000 CU; with a prepared key, 306,660 CU; refusals code 4; locked. [PQ-5](https://wen-watt.github.io/lab/qws.html#qws-pq5) · record `../qws-rs/devnet/pq5-devnet-keeper.json`.
4. **Stress (S1):** 1 accepted, 9,180 refused (ML-DSA) and 5,153 refused (Falcon) on the host.
5. **PQ-6, one program for what was left:** prepared Falcon-512 next to prepared ML-DSA-44, a key pinned to its registry, error codes in their own range, B = 61 at 8,192 bytes. [PQ-6](https://wen-watt.github.io/lab/qws.html#qws-pq6) · spec `../qws/specs/QWS-006-pq-seal.md`. Run on devnet on December 21: prepared Falcon-512 223,143 CU, prepared ML-DSA-44 319,121 CU, 22 of 22 refusals with their codes.
6. **NN, the moment of use:** [QWS NN](https://wen-watt.github.io/lab/qws.html#qws-nn), τ = 400 / 22 ≈ 18.18 ms.
7. **Roots behind every number:** [QWS-SQ](https://wen-watt.github.io/lab/qws.html#qws-sq), code `../qws/self-quantization.mjs`.
8. **The whole road in one post:** [One Seal, Two Lattices](https://wen-watt.github.io/posts/one-seal-two-lattices-falcon-512-and-ml-dsa-44-over-the-same-batch.html).

### Candidate theorems (not yet in `QWS.lean`)

Plain arithmetic, already checked in JavaScript tests; each can become a theorem in the next keeper build:

| Candidate | Statement | Checked today in |
|---|---|---|
| `falcon_pk_bytes` | 1 + 512 · 14 / 8 = 897 | `qws/self-quantization.test.mjs` |
| `mldsa_sizes` | 32 + 4·256·10/8 = 1312 and 32 + 4·256·18/8 + 84 = 2420 | `qws/self-quantization.test.mjs` |
| `legacy_step` | size(22) = 1210 ≤ 1232 < 1256 = size(23) | `qws/self-quantization.test.mjs` |
| `pq_batch_49` | 202 + 47·49 + 4 + 1563 ≤ 4096 < 202 + 47·50 + 4 + 1563 | `qws/self-quantization.test.mjs` |
| `falcon_two_per_tx` | 2 · 611730 ≤ 1400000 < 3 · 611730 | `qws/human-second.test.mjs` |
