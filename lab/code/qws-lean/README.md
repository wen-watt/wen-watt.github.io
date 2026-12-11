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

The model mirrors `qws/batch-constant.mjs` and `qws/nullifier.mjs`; the program itself is tested in LiteSVM (30/30).
Code Apache-2.0. Not audited.
