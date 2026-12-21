/-
  QWS PQ-4: the batch binding, as theorems. Core Lean only (no Mathlib).
  Added 2026-12-21, after the PQ-5 devnet run (pq5-devnet-keeper.json).

  What is modelled:
    D      : the batch digest, any function from a batch (a list of proofs) to a value.
    verify : the post-quantum check over a digest (Falcon-512 or ML-DSA-44: the lemma does not care which).
  What is assumed, as named hypotheses and never as `axiom`:
    collision resistance of D, for the batches in question (`hD`),
    unforgeability: verify accepts only digests the key holder signed (`hUnforge`).
  What is proved: under those two hypotheses an accepted batch is exactly the signed batch;
  every other batch is refused with code 4; a refusal writes nothing; an accepted batch
  of 17 fresh proofs moves the registry from 0 to 17 (the devnet record).

  Code Apache-2.0. Not audited.
-/
import QWS

namespace QWS.Binding

open QWS

/-- Transaction outcome: refused by the seal (code 4, BAD_DIGEST), refused by the registry, or written. -/
inductive TxErr where
  | badDigest
  | reg (e : Err)
  deriving DecidableEq, Repr

/-- Insert every proof of the batch, in order; the first refusal stops the whole transaction. -/
def insertAll (r : Reg) : List Nat → Except Err Reg
  | [] => .ok r
  | x :: xs => match insert r x with
    | .ok r' => insertAll r' xs
    | .error e => .error e

/-- One batch transaction: the seal is checked first, then the registry. -/
def runBatch {α : Type} (D : List Nat → α) (verify : α → Bool) (r : Reg) (b : List Nat) :
    Except TxErr Reg :=
  if verify (D b) then
    match insertAll r b with
    | .ok r' => .ok r'
    | .error e => .error (.reg e)
  else .error .badDigest

/-- The runtime keeps the old state when a transaction fails: nothing is written. -/
def apply {α : Type} (D : List Nat → α) (verify : α → Bool) (r : Reg) (b : List Nat) : Reg :=
  match runBatch D verify r b with
  | .ok r' => r'
  | .error _ => r

/-- Binding: if the seal accepts a batch, that batch is the one the key holder signed. -/
theorem binding {α : Type} (D : List Nat → α) (verify : α → Bool) (b₀ b : List Nat)
    (hUnforge : ∀ d, verify d = true → d = D b₀)
    (hD : D b = D b₀ → b = b₀)
    (h : verify (D b) = true) : b = b₀ :=
  hD (hUnforge (D b) h)

/-- Any other batch (one proof changed, two swapped, a foreign batch) is refused by the seal. -/
theorem other_refused {α : Type} (D : List Nat → α) (verify : α → Bool) (b₀ b : List Nat)
    (hUnforge : ∀ d, verify d = true → d = D b₀)
    (hD : D b = D b₀ → b = b₀)
    (hne : b ≠ b₀) : verify (D b) = false := by
  cases hv : verify (D b) with
  | false => rfl
  | true => exact absurd (binding D verify b₀ b hUnforge hD hv) hne

/-- Code 4: the transaction for any other batch fails with BAD_DIGEST. -/
theorem code4 {α : Type} (D : List Nat → α) (verify : α → Bool) (b₀ b : List Nat) (r : Reg)
    (hUnforge : ∀ d, verify d = true → d = D b₀)
    (hD : D b = D b₀ → b = b₀)
    (hne : b ≠ b₀) : runBatch D verify r b = .error .badDigest := by
  simp [runBatch, other_refused D verify b₀ b hUnforge hD hne]

/-- Nothing written: after a refused batch the registry is exactly what it was. -/
theorem nothing_written {α : Type} (D : List Nat → α) (verify : α → Bool) (b₀ b : List Nat) (r : Reg)
    (hUnforge : ∀ d, verify d = true → d = D b₀)
    (hD : D b = D b₀ → b = b₀)
    (hne : b ≠ b₀) : apply D verify r b = r := by
  simp [apply, code4 D verify b₀ b r hUnforge hD hne]

/-- Two swapped proofs make a different batch, so the swap is refused (the devnet "two swapped" case). -/
theorem swap_differs (x y : Nat) (t : List Nat) (h : x ≠ y) : y :: x :: t ≠ x :: y :: t := by
  intro e; injection e with e1; exact h e1.symm

/-- One changed proof makes a different batch (the devnet "one changed" case). -/
theorem change_differs (x x' : Nat) (t : List Nat) (h : x' ≠ x) : x' :: t ≠ x :: t := by
  intro e; injection e with e1; exact h e1

/-- Never evict, for a whole batch: every earlier entry survives a written batch. -/
theorem batch_never_evict (r r' : Reg) (b : List Nat) (y : Nat)
    (h : insertAll r b = .ok r') (hy : y ∈ r.items) : y ∈ r'.items := by
  induction b generalizing r with
  | nil => simp [insertAll] at h; cases h; exact hy
  | cons x xs ih =>
    simp only [insertAll] at h
    split at h
    · next r₁ h₁ => exact ih r₁ h (never_evict r r₁ x y h₁ hy)
    · cases h

/-- The devnet record: 17 fresh proofs in an empty registry of 64 give 17 entries (0 → 17). -/
theorem devnet_0_to_17 :
    (match insertAll { cap := 64, items := [] } (List.range 17) with
     | .ok r => r.items.length
     | .error _ => 0) = 17 := by decide

/-- The same 17 sent again are refused as REPLAY: used once, used forever. -/
theorem devnet_replay :
    (match insertAll { cap := 64, items := [] } (List.range 17) with
     | .ok r => (match insertAll r (List.range 17) with
                 | .error .replay => true
                 | _ => false)
     | .error _ => false) = true := by decide

/-- The divisor at the devnet batch: CU per proof, rounded down (Falcon 38,704; ML-DSA prepared 18,038). -/
theorem divisor_17 : 657980 / 17 = 38704 ∧ 306660 / 17 = 18038 := by decide

/-- The PQ-5 preparation total from the four devnet transactions. -/
theorem prepare_total : 246425 + 246446 + 246452 + 347575 = 1086898 := by decide

/-! PQ-6: the key pinned to its registry (QWS-006). The hash of the key bytes is checked before any signature. -/

/-- The pin is made once: with a pin in place, a second pin is refused (0x44, PIN_EXISTS). -/
inductive PinErr where
  | exists
  | badKey
  deriving DecidableEq, Repr

def pinOnce {β : Type} (pin : Option β) (v : β) : Except PinErr β :=
  match pin with
  | some _ => .error .exists
  | none => .ok v

theorem pin_once {β : Type} (x v : β) : pinOnce (some x) v = .error .exists := rfl

/-- Pin binding: if the key's hash equals the pinned hash and the hash has no collision for these keys,
    the key is the pinned key. -/
theorem pin_binds {α β : Type} (h : α → β) (k₀ k : α)
    (hinj : h k = h k₀ → k = k₀) (hc : h k = h k₀) : k = k₀ := hinj hc

/-- A key other than the pinned key is refused (0x40) before the seal is even checked. -/
def checkPin {α β : Type} [DecidableEq β] (h : α → β) (pinned : β) (k : α) : Except PinErr Unit :=
  if h k = pinned then .ok () else .error .badKey

theorem unpinned_refused {α β : Type} [DecidableEq β] (h : α → β) (k₀ k : α)
    (hinj : h k = h k₀ → k = k₀) (hne : k ≠ k₀) : checkPin h (h k₀) k = .error .badKey := by
  unfold checkPin
  split
  · next heq => exact absurd (hinj heq) hne
  · rfl

end QWS.Binding
