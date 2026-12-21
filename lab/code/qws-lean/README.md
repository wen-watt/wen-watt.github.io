# QWS in Lean 4

The batch constant and the QWS-001 registry, written as Lean theorems (core Lean, no Mathlib).

Status: proved. On 2026-12-11 the keeper's machine (macOS, Apple Silicon, Lean 4.36.0) built every theorem; `#print axioms` shows only `propext`, `Classical.choice`, `Quot.sound` (`exposure` needs none). Record: `run-2026-12-11-keeper.json`. Repeat it:

```sh
cd lab/code/qws-lean
lake build                  # every theorem must pass the Lean kernel
lake env lean Axioms.lean   # only propext, Classical.choice, Quot.sound may appear
```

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

`QWS.lean` is unchanged, so the commit sent to Lean Directory still builds as sent.

The model mirrors `qws/batch-constant.mjs` and `qws/nullifier.mjs`; the program itself is tested in LiteSVM (30/30).
Code Apache-2.0. Not audited.

## For reviewers: where this leads (updated 2026-12-11)

The links sent in our applications still land on the same sections; from there the chain continues:

1. **Proved here:** the 16 theorems above, and 14 more in `Binding.lean` (the batch binding and the pinned key).
2. **NN, the moment of use:** [QWS NN](https://wen-watt.github.io/lab/qws.html#qws-nn), τ = 400 / 22 ≈ 18.18 ms.
3. **Post-quantum in the Solana VM (measured):** [QWS-NN-2](https://wen-watt.github.io/lab/qws.html#qws-nn-2), Falcon-512 verified in 611,462 and 611,730 CU (records in `../qws-rs/tests-svm/`).
4. **Roots behind every number:** [QWS-SQ](https://wen-watt.github.io/lab/qws.html#qws-sq), code `../qws/self-quantization.mjs`.
5. **The human second:** [4.13](https://wen-watt.github.io/lab/qws.html#qws-hs), 55 proofs per lane-second, 122.5 with Falcon-512 on every batch.
6. **The whole model on one page:** [the silence post](https://wen-watt.github.io/posts/silence-a-pause-to-grow-oxygen-where-there-is-none.html#model).

### Candidate theorems (not yet in `QWS.lean`)

Plain arithmetic, already checked in JavaScript tests; each can become a theorem in the next keeper build:

| Candidate | Statement | Checked today in |
|---|---|---|
| `falcon_pk_bytes` | 1 + 512 · 14 / 8 = 897 | `qws/self-quantization.test.mjs` |
| `mldsa_sizes` | 32 + 4·256·10/8 = 1312 and 32 + 4·256·18/8 + 84 = 2420 | `qws/self-quantization.test.mjs` |
| `legacy_step` | size(22) = 1210 ≤ 1232 < 1256 = size(23) | `qws/self-quantization.test.mjs` |
| `pq_batch_49` | 202 + 47·49 + 4 + 1563 ≤ 4096 < 202 + 47·50 + 4 + 1563 | `qws/self-quantization.test.mjs` |
| `falcon_two_per_tx` | 2 · 611730 ≤ 1400000 < 3 · 611730 | `qws/human-second.test.mjs` |
