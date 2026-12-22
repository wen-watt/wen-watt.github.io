/-
  QWS-007, version 2: the order of the entries. Core Lean only (no Mathlib).

  `Sealed.lean` keeps the entries of a registry as a plain list and asks "is it in the list?". The program keeps them
  sorted and asks a binary search. This file writes the two functions of `qws-sealed/src/lib.rs`, `place` and `merge`,
  as they stand there, and proves:
    `place` finds an entry exactly when it is in the registry, and otherwise gives the place where it belongs;
    `merge` keeps the registry sorted, loses nothing and adds nothing but the batch;
    a registry of the sorted machine always holds the same entries as the registry of `Sealed.lean`, and both accept
    and refuse the same instructions. So every theorem about what is recorded holds for the sorted machine too.
  An entry is a number here; 32 bytes compared from the first byte are in the same order as the number they write.
  This is still a model: it follows the Rust text, it is not made from it.

  Code Apache-2.0. No third-party security audit has been made.
-/
import Sealed

namespace QWS.Sealed

/-- Strictly ascending: sorted, and nothing twice. -/
abbrev Asc (l : List Nat) : Prop := l.Pairwise (· < ·)

/-- The loop of `place`: `ok i` if the entry stands at `i`, `error i` if it belongs there. `n` bounds the rounds. -/
def seek (l : List Nat) (e : Nat) : Nat → Nat → Nat → Except Nat Nat
  | 0, lo, _ => .error lo
  | n + 1, lo, hi =>
    if lo < hi then
      if l.getD ((lo + hi) / 2) 0 = e then .ok ((lo + hi) / 2)
      else if l.getD ((lo + hi) / 2) 0 < e then seek l e n ((lo + hi) / 2 + 1) hi
      else seek l e n lo ((lo + hi) / 2)
    else .error lo

def place (l : List Nat) (e : Nat) : Except Nat Nat := seek l e l.length 0 l.length

theorem getD_get (l : List Nat) {i : Nat} (h : i < l.length) : l.getD i 0 = l[i] := by simp [List.getD, h]

theorem asc_getD {l : List Nat} (h : Asc l) {i j : Nat} (hij : i < j) (hj : j < l.length) : l.getD i 0 < l.getD j 0 := by
  have hi : i < l.length := by omega
  rw [getD_get _ hi, getD_get _ hj]
  exact List.pairwise_iff_getElem.1 h i j hi hj hij

theorem seek_spec (l : List Nat) (e : Nat) (h : Asc l) : ∀ n lo hi, hi - lo ≤ n → lo ≤ hi → hi ≤ l.length →
    (∀ j, j < lo → l.getD j 0 < e) → (∀ j, hi ≤ j → j < l.length → e < l.getD j 0) →
    match seek l e n lo hi with
    | .ok i => i < l.length ∧ l.getD i 0 = e
    | .error i => i ≤ l.length ∧ (∀ j, j < i → l.getD j 0 < e) ∧ (∀ j, i ≤ j → j < l.length → e < l.getD j 0) := by
  intro n
  induction n with
  | zero =>
    intro lo hi h1 h2 h3 h4 h5
    have : lo = hi := by omega
    subst this
    exact ⟨h3, h4, h5⟩
  | succ n ih =>
    intro lo hi h1 h2 h3 h4 h5
    by_cases hlt : lo < hi
    · have hm : (lo + hi) / 2 < hi := by omega
      have hm2 : lo ≤ (lo + hi) / 2 := by omega
      by_cases he : l.getD ((lo + hi) / 2) 0 = e
      · simp only [seek, hlt, he, ↓reduceIte]
        exact ⟨by omega, trivial⟩
      · by_cases hl : l.getD ((lo + hi) / 2) 0 < e
        · simp only [seek, hlt, he, hl, ↓reduceIte]
          refine ih _ hi (by omega) (by omega) h3 (fun j hj => ?_) h5
          rcases Nat.lt_or_ge j ((lo + hi) / 2) with hj' | hj'
          · exact Nat.lt_trans (asc_getD h hj' (by omega)) hl
          · have : j = (lo + hi) / 2 := by omega
            rw [this]; exact hl
        · simp only [seek, hlt, he, hl, ↓reduceIte]
          refine ih lo _ (by omega) hm2 (by omega) h4 (fun j hj hj2 => ?_)
          rcases Nat.lt_or_ge ((lo + hi) / 2) j with hj' | hj'
          · have := asc_getD h hj' hj2; omega
          · have : j = (lo + hi) / 2 := by omega
            rw [this]; omega
    · have : lo = hi := by omega
      subst this
      simp only [seek, hlt, ↓reduceIte]
      exact ⟨h3, h4, h5⟩

theorem place_spec (l : List Nat) (e : Nat) (h : Asc l) :
    match place l e with
    | .ok i => i < l.length ∧ l.getD i 0 = e
    | .error i => i ≤ l.length ∧ (∀ j, j < i → l.getD j 0 < e) ∧ (∀ j, i ≤ j → j < l.length → e < l.getD j 0) :=
  seek_spec l e h _ _ _ (by omega) (by omega) (by omega) (fun j hj => by omega) (fun j hj hj2 => by omega)

/-- `contains`: the search ended with `ok`. -/
def found (l : List Nat) (e : Nat) : Bool := match place l e with | .ok _ => true | .error _ => false

/-- PLACE. In a sorted registry the search says "found" exactly for the entries that are there. -/
theorem place_finds (l : List Nat) (e : Nat) (h : Asc l) : found l e = true ↔ e ∈ l := by
  have hs := place_spec l e h
  unfold found
  cases hp : place l e with
  | ok i =>
    rw [hp] at hs
    refine ⟨fun _ => ?_, fun _ => rfl⟩
    rw [← hs.2, getD_get _ hs.1]; exact List.getElem_mem hs.1
  | error i =>
      rw [hp] at hs
      refine ⟨fun hx => by simp at hx, fun he => ?_⟩
      obtain ⟨j, hj, hje⟩ := List.getElem_of_mem he
      have hd : l.getD j 0 = e := by rw [getD_get _ hj]; exact hje
      rcases Nat.lt_or_ge j i with h1 | h1
      · have := hs.2.1 j h1; omega
      · have := hs.2.2 j h1 hj; omega

def at' (p : Except Nat Nat) : Nat := match p with | .ok i => i | .error i => i

/-- The loop of `merge`: the largest new entry first. The block of old entries above its place moves up once; below it
    the loop goes on with the next entry. -/
def fill (old : List Nat) : List Nat → List Nat
  | [] => old
  | e :: es => fill (old.take (at' (place old e))) es ++ e :: old.drop (at' (place old e))

/-- `new` is sorted, as in the program; the loop takes it from the end. -/
def merge (old new : List Nat) : List Nat := fill old new.reverse

theorem fill_perm (es : List Nat) : ∀ old, (fill old es).Perm (es ++ old) := by
  induction es with
  | nil => intro old; exact List.Perm.refl _
  | cons e es ih =>
    intro old
    simp only [fill]
    refine ((ih _).append_right _).trans ?_
    rw [List.append_assoc]
    refine (List.perm_middle.append_left es).trans ?_
    refine List.perm_middle.trans ?_
    rw [List.take_append_drop]
    exact List.Perm.refl _

theorem fill_asc (es : List Nat) : ∀ old, Asc old → es.Pairwise (· > ·) → (∀ x ∈ es, x ∉ old) → Asc (fill old es) := by
  induction es with
  | nil => intro old h _ _; exact h
  | cons e es ih =>
    intro old h hes hnew
    have hes' := List.pairwise_cons.1 hes
    have hs := place_spec old e h
    have hno : ¬ found old e = true := fun hx => hnew e (List.mem_cons_self ..) ((place_finds old e h).1 hx)
    cases hp : place old e with
    | ok i => exact absurd (by simp [found, hp]) hno
    | error i =>
      rw [hp] at hs
      obtain ⟨_, hlow, hhigh⟩ := hs
      simp only [fill, hp, at']
      have hlow' : ∀ x ∈ old.take i, x < e := by
        intro x hx
        obtain ⟨j, hj, rfl⟩ := List.getElem_of_mem hx
        have hj2 : j < i ∧ j < old.length := by simpa [Nat.lt_min] using hj
        have := hlow j hj2.1
        rw [getD_get _ hj2.2] at this
        simpa using this
      have hhigh' : ∀ x ∈ old.drop i, e < x := by
        intro x hx
        obtain ⟨j, hj, rfl⟩ := List.getElem_of_mem hx
        have hj2 : i + j < old.length := by simp at hj; omega
        have := hhigh (i + j) (by omega) hj2
        rw [getD_get _ hj2] at this
        simpa using this
      refine List.pairwise_append.2 ⟨ih _ (h.sublist (List.take_sublist _ _)) hes'.2
        (fun x hx hx2 => hnew x (List.mem_cons_of_mem _ hx) (List.mem_of_mem_take hx2)), ?_, ?_⟩
      · exact List.pairwise_cons.2 ⟨hhigh', h.sublist (List.drop_sublist _ _)⟩
      · intro x hx y hy
        have hxe : x < e := by
          rcases List.mem_append.1 ((fill_perm es _).mem_iff.1 hx) with h1 | h1
          · exact hes'.1 x h1
          · exact hlow' x h1
        rcases List.mem_cons.1 hy with h1 | h1
        · rw [h1]; exact hxe
        · exact Nat.lt_trans hxe (hhigh' y h1)

/-- MERGE. Nothing is lost and nothing but the batch is added. -/
theorem merge_perm (old new : List Nat) : (merge old new).Perm (new ++ old) :=
  (fill_perm _ _).trans ((List.reverse_perm new).append_right old)

/-- MERGE. A sorted registry and a sorted batch with nothing in common give a sorted registry. -/
theorem merge_asc (old new : List Nat) (h : Asc old) (hn : Asc new) (hd : ∀ x ∈ new, x ∉ old) : Asc (merge old new) :=
  fill_asc _ _ h (List.pairwise_reverse.2 hn) (fun x hx => hd x (List.mem_reverse.1 hx))

/-- The duplicate check of `record`: in the sorted batch no two neighbours are equal. -/
def noTwins : List Nat → Bool
  | x :: y :: t => x != y && noTwins (y :: t)
  | _ => true

/-- `sort_unstable`: any correct sort gives this list, because equal entries cannot be told apart. -/
def ins (x : Nat) : List Nat → List Nat
  | [] => [x]
  | y :: t => if x ≤ y then x :: y :: t else y :: ins x t
def sorted : List Nat → List Nat
  | [] => []
  | x :: t => ins x (sorted t)

theorem ins_perm (x : Nat) : ∀ l, (ins x l).Perm (x :: l)
  | [] => List.Perm.refl _
  | y :: t => by
    simp only [ins]
    split
    · exact List.Perm.refl _
    · exact ((ins_perm x t).cons y).trans (List.Perm.swap x y t)

theorem sorted_perm : ∀ l, (sorted l).Perm l
  | [] => List.Perm.refl _
  | x :: t => (ins_perm x _).trans ((sorted_perm t).cons x)

theorem ins_le (x : Nat) : ∀ l : List Nat, l.Pairwise (· ≤ ·) → (ins x l).Pairwise (· ≤ ·)
  | [], _ => by simp [ins]
  | y :: t, h => by
    have h' := List.pairwise_cons.1 h
    simp only [ins]
    split
    · next hxy =>
      refine List.pairwise_cons.2 ⟨fun z hz => ?_, h⟩
      rcases List.mem_cons.1 hz with h1 | h1
      · omega
      · have := h'.1 z h1; omega
    · next hxy =>
      refine List.pairwise_cons.2 ⟨fun z hz => ?_, ins_le x t h'.2⟩
      rcases List.mem_cons.1 ((ins_perm x t).mem_iff.1 hz) with h1 | h1
      · omega
      · exact h'.1 z h1

theorem sorted_le : ∀ l, (sorted l).Pairwise (· ≤ ·)
  | [] => List.Pairwise.nil
  | x :: t => ins_le x _ (sorted_le t)

theorem noTwins_asc : ∀ l : List Nat, l.Pairwise (· ≤ ·) → (noTwins l = true ↔ Asc l)
  | [], _ => by simp [noTwins]
  | [x], _ => by simp [noTwins]
  | x :: y :: t, h => by
    have h' := List.pairwise_cons.1 h
    have ih := noTwins_asc (y :: t) h'.2
    simp only [noTwins, Bool.and_eq_true, bne_iff_ne, ih]
    constructor
    · rintro ⟨hne, ht⟩
      refine List.pairwise_cons.2 ⟨fun z hz => ?_, ht⟩
      have hxy : x < y := by have := h'.1 y (List.mem_cons_self ..); omega
      rcases List.mem_cons.1 hz with h1 | h1
      · rw [h1]; exact hxy
      · exact Nat.lt_trans hxy ((List.pairwise_cons.1 ht).1 z h1)
    · intro ha
      have ha' := List.pairwise_cons.1 ha
      exact ⟨by have := ha'.1 y (List.mem_cons_self ..); omega, ha'.2⟩

theorem asc_nodup {l : List Nat} (h : Asc l) : l.Nodup := h.imp (fun hlt => Nat.ne_of_lt hlt)

theorem noTwins_nodup (l : List Nat) : noTwins (sorted l) = true ↔ l.Nodup := by
  rw [noTwins_asc _ (sorted_le l), ← (sorted_perm l).nodup_iff]
  refine ⟨asc_nodup, fun hn => ?_⟩
  exact (List.pairwise_and_iff.2 ⟨sorted_le l, hn⟩).imp (fun h => by omega)

/-! ### The sorted machine -/

variable {δ : Type}

/-- The checks of `record` as the program makes them: neighbours in the sorted batch, and `place` in the registry. -/
def AcceptsP (w : World δ) (a : Nat) (r : Registry) (alg : Nat) (kb sig : List Nat) (sender : Nat) (b : List Nat) : Prop :=
  alg = r.alg ∧ w.H alg kb = r.keyHash ∧ b ≠ [] ∧ noTwins (sorted (b.map (w.E r.mint r.epoch))) = true ∧
  (∀ x ∈ sorted (b.map (w.E r.mint r.epoch)), found r.items x = false) ∧ r.items.length + b.length ≤ r.cap ∧
  w.verify r.alg kb sig (w.D ⟨a, r.mint, r.alg, sender, r.epoch, b⟩) = true

instance (w : World δ) (a : Nat) (r : Registry) (alg : Nat) (kb sig : List Nat) (s : Nat) (b : List Nat) :
    Decidable (AcceptsP w a r alg kb sig s b) := by unfold AcceptsP; infer_instance

/-- `step` with the sorted `record`. The other four instructions do not look at entries. -/
def stepP (w : World δ) (st : State) : Instr → Option (State × List Rec)
  | .record a sender k s b => match st a, st k, st s with
    | .reg r, .key _ alg kb _, .store _ sig =>
      if AcceptsP w a r alg kb sig sender b then
        some (st.set a (.reg { r with items := merge r.items (sorted (b.map (w.E r.mint r.epoch))) }),
          [⟨⟨a, r.mint, r.alg, sender, r.epoch, b⟩, kb, sig⟩])
      else none
    | _, _, _ => none
  | i => step w st i

inductive ReachP (w : World δ) : State → List Rec → Prop
  | start (st : State) (h : ∀ a, st a = .fresh) : ReachP w st []
  | step {st st' : State} {T t : List Rec} (i : Instr) (h : ReachP w st T) (hs : stepP w st i = some (st', t)) :
      ReachP w st' (t ++ T)

/-- The same account in both machines: equal, or two registries with one header and the same entries, the second sorted. -/
inductive SameA : Acct → Acct → Prop
  | eq (v : Acct) (h : ∀ r, v ≠ .reg r) : SameA v v
  | reg (r q : Registry) (hh : r.header = q.header) (hp : r.items.Perm q.items) (hs : Asc q.items) : SameA (.reg r) (.reg q)

def Same (s p : State) : Prop := ∀ a, SameA (s a) (p a)

theorem Same.left {s p : State} (h : Same s p) (a : Nat) (hn : ∀ r, p a ≠ .reg r) : s a = p a := by
  have h1 := h a
  generalize s a = x at h1 ⊢
  generalize p a = y at h1 hn ⊢
  cases h1 with
  | eq => rfl
  | reg _ q => exact absurd rfl (hn q)

theorem Same.set {s p : State} (h : Same s p) (a : Nat) {v v' : Acct} (hv : SameA v v') : Same (s.set a v) (p.set a v') := by
  intro b
  by_cases hb : b = a
  · subst hb; rw [set_same, set_same]; exact hv
  · rw [set_other _ _ _ _ hb, set_other _ _ _ _ hb]; exact h b

/-- Both machines ask the same question of `record`. -/
theorem accepts_iff (w : World δ) (a : Nat) (r q : Registry) (hh : r.header = q.header) (hp : r.items.Perm q.items)
    (hs : Asc q.items) (alg : Nat) (kb sig : List Nat) (sender : Nat) (b : List Nat) :
    AcceptsP w a q alg kb sig sender b ↔ Accepts w a r alg kb sig sender b := by
  obtain ⟨c, m, g, k, e, l⟩ := r
  obtain ⟨c', m', g', k', e', l'⟩ := q
  simp only [Registry.header, Prod.mk.injEq] at hh
  obtain ⟨rfl, rfl, rfl, rfl, rfl⟩ := hh
  simp only at hp hs
  have h1 : (∀ x ∈ sorted (b.map (w.E m e)), found l' x = false) ↔ (∀ x ∈ b.map (w.E m e), x ∉ l) := by
    constructor
    · intro h x hx hx2
      have h1 := h x ((sorted_perm _).mem_iff.2 hx)
      rw [(place_finds l' x hs).2 (hp.mem_iff.1 hx2)] at h1; cases h1
    · intro h x hx
      cases hf : found l' x with
      | false => rfl
      | true => exact absurd (hp.mem_iff.2 ((place_finds l' x hs).1 hf)) (h x ((sorted_perm _).mem_iff.1 hx))
  unfold AcceptsP Accepts
  simp only [noTwins_nodup, h1, hp.length_eq]

/-- ONE STEP. From the same state both machines accept the same instructions, record the same, and stay the same. -/
theorem step_same (w : World δ) (s p : State) (h : Same s p) (i : Instr) :
    (stepP w p i = none ∧ step w s i = none) ∨
    (∃ s' p' t, stepP w p i = some (p', t) ∧ step w s i = some (s', t) ∧ Same s' p') := by
  have key : ∀ a, (∃ r q, s a = .reg r ∧ p a = .reg q ∧ r.header = q.header ∧ r.items.Perm q.items ∧ Asc q.items) ∨
      (s a = p a ∧ ∀ r, p a ≠ .reg r) := by
    intro a
    cases hp : p a with
    | reg q => have := h a; rw [hp] at this; cases hs : s a with
      | reg r => rw [hs] at this; cases this with
        | eq _ hn => exact absurd rfl (hn _)
        | reg _ _ h1 h2 h3 => exact Or.inl ⟨r, q, rfl, rfl, h1, h2, h3⟩
      | _ => rw [hs] at this; cases this
    | _ => exact Or.inr ⟨by rw [← hp]; exact h.left a (by simp [hp]), by simp⟩
  cases i with
  | create a mint k cap epoch =>
    simp only [stepP, step]
    rcases key a with ⟨r, q, h1, h2, _⟩ | ⟨h1, h2⟩
    · rw [h1, h2]; exact Or.inl ⟨rfl, rfl⟩
    · rcases key k with ⟨r, q, h3, h4, _⟩ | ⟨h3, h4⟩
      · rw [h3, h4, h1]; cases p a <;> exact Or.inl ⟨rfl, rfl⟩
      · rw [h1, h3]
        split
        · split
          · exact Or.inr ⟨_, _, _, rfl, rfl, h.set a (.reg _ _ rfl (List.Perm.refl _) List.Pairwise.nil)⟩
          · exact Or.inl ⟨rfl, rfl⟩
        · exact Or.inl ⟨rfl, rfl⟩
  | openStore a o =>
    simp only [stepP, step]
    rcases key a with ⟨r, q, h1, h2, _⟩ | ⟨h1, h2⟩
    · rw [h1, h2]; exact Or.inl ⟨rfl, rfl⟩
    · rw [h1]; split
      · exact Or.inr ⟨_, _, _, rfl, rfl, h.set a (.eq _ (by simp))⟩
      · exact Or.inl ⟨rfl, rfl⟩
  | openKey a o alg =>
    simp only [stepP, step]
    rcases key a with ⟨r, q, h1, h2, _⟩ | ⟨h1, h2⟩
    · rw [h1, h2]; exact Or.inl ⟨rfl, rfl⟩
    · rw [h1]; split
      · exact Or.inr ⟨_, _, _, rfl, rfl, h.set a (.eq _ (by simp))⟩
      · exact Or.inl ⟨rfl, rfl⟩
  | write a sg pl =>
    simp only [stepP, step]
    rcases key a with ⟨r, q, h1, h2, _⟩ | ⟨h1, h2⟩
    · rw [h1, h2]; exact Or.inl ⟨rfl, rfl⟩
    · rw [h1]; split
      · split
        · exact Or.inr ⟨_, _, _, rfl, rfl, h.set a (.eq _ (by simp))⟩
        · exact Or.inl ⟨rfl, rfl⟩
      · split
        · exact Or.inr ⟨_, _, _, rfl, rfl, h.set a (.eq _ (by simp))⟩
        · exact Or.inl ⟨rfl, rfl⟩
      · exact Or.inl ⟨rfl, rfl⟩
  | prepare a sg pl rd =>
    simp only [stepP, step]
    rcases key a with ⟨r, q, h1, h2, _⟩ | ⟨h1, h2⟩
    · rw [h1, h2]; exact Or.inl ⟨rfl, rfl⟩
    · rw [h1]; split
      · split
        · exact Or.inr ⟨_, _, _, rfl, rfl, h.set a (.eq _ (by simp))⟩
        · exact Or.inl ⟨rfl, rfl⟩
      · exact Or.inl ⟨rfl, rfl⟩
  | record a sender k sg b =>
    simp only [stepP, step]
    rcases key a with ⟨r, q, h1, h2, hh, hp, hs⟩ | ⟨h1, h2⟩
    · rw [h1, h2]
      rcases key k with ⟨_, _, h3, h4, _⟩ | ⟨h3, h4⟩
      · rw [h3, h4]; exact Or.inl ⟨rfl, rfl⟩
      · rcases key sg with ⟨_, _, h5, h6, _⟩ | ⟨h5, h6⟩
        · rw [h5, h6, h3]; cases p k <;> exact Or.inl ⟨rfl, rfl⟩
        · rw [h3, h5]
          cases hk : p k with
          | key o alg kb rd => cases hg : p sg with
            | store o2 sig =>
              have hi := accepts_iff w a r q hh hp hs alg kb sig sender b
              by_cases hA : AcceptsP w a q alg kb sig sender b
              · have hB := hi.1 hA
                simp only [hA, hB, ↓reduceIte]
                have hh' : r.cap = q.cap ∧ r.mint = q.mint ∧ r.alg = q.alg ∧ r.keyHash = q.keyHash ∧ r.epoch = q.epoch := by
                  simpa [Registry.header] using hh
                obtain ⟨_, _, _, hnd, hnew, _, _⟩ := hA
                refine Or.inr ⟨_, _, _, rfl, by rw [hh'.2.1, hh'.2.2.1, hh'.2.2.2.2], h.set a (.reg _ _ ?_ ?_ ?_)⟩
                · simp [Registry.header, hh']
                · refine List.Perm.trans ?_ (merge_perm _ _).symm
                  exact ((sorted_perm _).symm).append hp
                · exact merge_asc _ _ hs ((noTwins_asc _ (sorted_le _)).1 hnd)
                    (fun x hx hx2 => by have := hnew x hx; rw [(place_finds _ x hs).2 hx2] at this; cases this)
              · have hB : ¬ Accepts w a r alg kb sig sender b := fun h => hA (hi.2 h)
                simp only [hA, hB, ↓reduceIte]
                exact Or.inl ⟨trivial, trivial⟩
            | _ => exact Or.inl ⟨rfl, rfl⟩
          | _ => exact Or.inl ⟨rfl, rfl⟩
    · rw [h1]
      cases hp : p a with
      | reg q => exact absurd hp (h2 q)
      | _ => exact Or.inl ⟨rfl, rfl⟩

/-- EVERY RUN. Whatever the sorted machine reaches, the machine of `Sealed.lean` reaches with the same records. -/
theorem run_same (w : World δ) (p : State) (T : List Rec) (h : ReachP w p T) : ∃ s, Reach w s T ∧ Same s p := by
  induction h with
  | start st h0 => exact ⟨st, .start st h0, fun a => by rw [h0 a]; exact .eq _ (by simp)⟩
  | step i _ hs ih =>
    obtain ⟨s, h1, h2⟩ := ih
    rcases step_same w s _ h2 i with ⟨h3, _⟩ | ⟨s', p', t', h3, h4, h5⟩
    · rw [hs] at h3; cases h3
    · rw [hs] at h3; injection h3 with h3; injection h3 with e1 e2; subst e1; subst e2
      exact ⟨s', .step i h1 h4, h5⟩

/-- The registry of the sorted machine is always sorted, never over its capacity, and holds exactly the entries of what
    was recorded in it. -/
theorem sorted_content (w : World δ) (p : State) (T : List Rec) (h : ReachP w p T) (a : Nat) (q : Registry)
    (hq : p a = .reg q) :
    Asc q.items ∧ q.items.length ≤ q.cap ∧ q.items.Perm ((proofsOf a T).map (w.E q.mint q.epoch)) := by
  obtain ⟨s, h1, h2⟩ := run_same w p T h
  have h3 := h2 a
  rw [hq] at h3
  cases hs : s a with
  | reg r =>
    rw [hs] at h3
    cases h3 with
    | eq _ hn => exact absurd rfl (hn _)
    | reg _ _ hh hp hasc =>
      obtain ⟨e1, _, e3⟩ := (exact_content w s T h1 a).1 r hs
      have hh' : r.cap = q.cap ∧ r.mint = q.mint ∧ r.alg = q.alg ∧ r.keyHash = q.keyHash ∧ r.epoch = q.epoch := by
        simpa [Registry.header] using hh
      refine ⟨hasc, by rw [← hp.length_eq, ← hh'.1]; exact e3, ?_⟩
      rw [← hh'.2.1, ← hh'.2.2.2.2, ← e1]; exact hp.symm
  | _ => rw [hs] at h3; cases h3

/-- ONCE FOR ALL, for the sorted machine: over all senders and all batches no proof is recorded twice in one registry. -/
theorem sorted_once_for_all (w : World δ) (p : State) (T : List Rec) (h : ReachP w p T) (a : Nat) : (proofsOf a T).Nodup := by
  obtain ⟨s, h1, _⟩ := run_same w p T h
  exact once_for_all w s T h1 a

/-- SEALED ONLY, for the sorted machine. -/
theorem sorted_sealed_only (w : World δ) (p : State) (T : List Rec) (h : ReachP w p T) (a : Nat) (q : Registry)
    (hq : p a = .reg q) (x : Nat) (hx : x ∈ q.items) :
    ∃ t ∈ T, t.msg.reg = a ∧ (∃ y ∈ t.msg.batch, w.E q.mint q.epoch y = x) ∧
      w.H q.alg t.keyBytes = q.keyHash ∧ w.verify q.alg t.keyBytes t.sig (w.D t.msg) = true := by
  obtain ⟨s, h1, h2⟩ := run_same w p T h
  have h3 := h2 a
  rw [hq] at h3
  cases hs : s a with
  | reg r =>
    rw [hs] at h3
    cases h3 with
    | eq _ hn => exact absurd rfl (hn _)
    | reg _ _ hh hp _ =>
      have hh' : r.cap = q.cap ∧ r.mint = q.mint ∧ r.alg = q.alg ∧ r.keyHash = q.keyHash ∧ r.epoch = q.epoch := by
        simpa [Registry.header] using hh
      have := sealed_only w s T h1 a r hs x (hp.mem_iff.2 hx)
      rw [hh'.2.1, hh'.2.2.1, hh'.2.2.2.1, hh'.2.2.2.2] at this
      exact this
  | _ => rw [hs] at h3; cases h3

/-! Small runs, computed: the search, the merge, and the run of `Sealed.lean` on the sorted machine. -/

theorem place_runs : found [2, 3, 5, 7, 11] 7 = true ∧ found [2, 3, 5, 7, 11] 6 = false ∧ at' (place [2, 3, 5, 7, 11] 6) = 3 ∧
    at' (place [] 6) = 0 := by decide
theorem merge_runs : merge [2, 3, 5, 7, 11] [1, 6, 8, 12] = [1, 2, 3, 5, 6, 7, 8, 11, 12] := by decide

def playP (st : State) : List Instr → Option (State × List Rec)
  | [] => some (st, [])
  | i :: is => match stepP toy st i with
    | some (st', t) => (playP st' is).map (fun q => (q.1, q.2 ++ t))
    | none => none

/-- Two batches from two senders are recorded, and the entries stand in order. -/
theorem sorted_run : items (playP (fun _ => .fresh) (setup ++ [.write 2 9 [0, 300, 12, 9], .write 2 9 [0, 300, 4], .record 0 300 1 2 [4]])) =
    some ([4, 11, 12, 13], 3) := by decide
theorem sorted_replay : (playP (fun _ => .fresh) (setup ++ [.write 2 9 [0, 300, 11], .record 0 300 1 2 [11]])).isNone = true := by decide

end QWS.Sealed
