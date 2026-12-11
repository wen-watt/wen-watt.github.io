/-
  Quantum Wen Save in Lean 4: the batch constant and the QWS-001 registry as theorems.
  Core Lean only (no Mathlib). Status: proved on 2026-12-11 (run-2026-12-11-keeper.json). Check it yourself:
    lake build && lake env lean Axioms.lean
  Only the standard axioms (propext, Classical.choice, Quot.sound) may appear.
  Code Apache-2.0. Not audited.
-/
namespace QWS

/-- Serialized size of a legacy transaction with `k` UseProof instructions and `s` holders,
    for k < 128 (one-byte length prefixes): 102 + 96 s + 46 k bytes. Mirrors txSize in batch-constant.mjs. -/
def txSize (k s : Nat) : Nat := 102 + 96 * s + 46 * k

/-- PACKET_DATA_SIZE: the largest serialized transaction on Solana. -/
def LIMIT : Nat := 1232

theorem fits_22 : txSize 22 1 ≤ LIMIT := by decide
theorem size_22 : txSize 22 1 = 1210 := by decide
theorem refuses_23 : ¬ txSize 23 1 ≤ LIMIT := by decide

/-- No transaction with one holder carries more than 22 proofs. -/
theorem batch_bound (k : Nat) (h : txSize k 1 ≤ LIMIT) : k ≤ 22 := by
  unfold txSize LIMIT at h; omega

/-- With s holders the bound falls by two proofs per holder: 22, 20, 18, 16, 14. -/
theorem holders_bound (k s : Nat) (h : txSize k s ≤ LIMIT) : 46 * k + 96 * s ≤ 1130 := by
  unfold txSize LIMIT at h; omega

theorem holders_table :
    [1, 2, 3, 4, 5].map (fun s => (1130 - 96 * s) / 46) = [22, 20, 18, 16, 14] := by decide

/-- A 64-entry registry fills in three transactions: 0, 22, 44, 64. -/
theorem fill_cycle : [0, 1, 2, 3].map (fun t => min 64 (t * 22)) = [0, 22, 44, 64] := by decide
theorem tau_3 : (64 + 22 - 1) / 22 = 3 := by decide

/-! The QWS-001 registry: a set of used proofs with a fixed capacity. -/

inductive Err where
  | replay
  | full
  deriving DecidableEq, Repr

structure Reg where
  cap : Nat
  items : List Nat

def insert (r : Reg) (x : Nat) : Except Err Reg :=
  if x ∈ r.items then .error .replay
  else if r.cap ≤ r.items.length then .error .full
  else .ok { r with items := x :: r.items }

/-- A proof already used is refused by name: REPLAY. -/
theorem no_replay (r : Reg) (x : Nat) (h : x ∈ r.items) : insert r x = .error .replay := by
  simp [insert, h]

/-- A full registry refuses a new proof: FULL. -/
theorem full_refuses (r : Reg) (x : Nat) (hx : x ∉ r.items) (hf : r.cap ≤ r.items.length) :
    insert r x = .error .full := by
  simp [insert, hx, hf]

/-- Never evict: every entry that was there stays there after a successful insert. -/
theorem never_evict (r r' : Reg) (x y : Nat) (h : insert r x = .ok r') (hy : y ∈ r.items) :
    y ∈ r'.items := by
  unfold insert at h
  split at h
  · cases h
  · split at h
    · cases h
    · cases h; simp [hy]

/-- Capture: a successful insert adds exactly one entry. -/
theorem capture (r r' : Reg) (x : Nat) (h : insert r x = .ok r') :
    r'.items.length = r.items.length + 1 := by
  unfold insert at h
  split at h
  · cases h
  · split at h
    · cases h
    · cases h; simp

/-- Exposure (F9): if risk grows with exposure, a shorter exposure can only lower it. -/
theorem exposure (F : Nat → Nat) (mono : ∀ a b, a ≤ b → F a ≤ F b) (k₁ k₂ : Nat) (h : k₁ ≤ k₂) :
    F k₁ ≤ F k₂ := mono k₁ k₂ h

/-! NN, Not Now: the computed core. The moment a proof becomes the past is divided by B. -/

/-- Bytes per proof in a full batch: 1,210 / 22 = 55, exactly. -/
theorem nn_bytes_per_proof : txSize 22 1 / 22 = 55 ∧ txSize 22 1 % 22 = 0 := by decide

/-- Proofs per second on one signature lane at a 400 ms slot: 22 · 1000 / 400 = 55, exactly. -/
theorem nn_lane : 22 * 1000 / 400 = 55 ∧ 22 * 1000 % 400 = 0 := by decide

/-- One epoch of 64 sits between two and three full batches: 2 · 22 < 64 ≤ 3 · 22. -/
theorem nn_epoch_between : 2 * 22 < 64 ∧ 64 ≤ 3 * 22 := by decide

end QWS
