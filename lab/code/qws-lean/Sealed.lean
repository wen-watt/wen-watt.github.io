/-
  QWS-007, version 2: the sealed registry, as theorems. Core Lean only (no Mathlib).

  What is modelled: every instruction of the program (create, open, write, prepare, record), every type of account,
  and every state that any sequence of accepted instructions can reach from new accounts. A refused instruction
  changes nothing, so it does not appear in a run.
    H      : the hash of a key (algorithm, prepared bytes)
    D      : the digest of a message (registry, mint, algorithm, sender, epoch, batch)
    E      : the entry of a proof under a mint and an epoch; the sender is not an argument
    verify : the post-quantum check (Falcon-512 or ML-DSA-44; the theorems do not depend on which)
  `write` and `prepare` are modelled wider than the program: they may put any bytes into an account of their type
  and mark a key ready at will. What holds here holds for the narrower program.
  What is assumed, as named hypotheses and never as `axiom`: only `binding_many`, `binding_many_before` and
  `every_entry_was_signed` need cryptography (`hKey`, `hUnforge`, `hD`), and only for the records of one registry and the
  messages its holder signed. The other theorems need no cryptographic security assumption: hashing and the seal check
  are abstract operations whose results the steps check.
  The model is not the Rust code; the host tests and the run in the VM check the code.

  Code Apache-2.0. No third-party security audit has been made.
-/
namespace QWS.Sealed

structure Registry where
  cap : Nat
  mint : Nat
  alg : Nat
  keyHash : Nat
  epoch : Nat
  items : List Nat
  deriving DecidableEq, Repr

/-- The header: everything but the entries. -/
def Registry.header (r : Registry) : Nat × Nat × Nat × Nat × Nat := (r.cap, r.mint, r.alg, r.keyHash, r.epoch)

inductive Acct where
  | fresh
  | store (opener : Nat) (payload : List Nat)
  | key (opener alg : Nat) (payload : List Nat) (ready : Bool)
  | reg (r : Registry)
  deriving DecidableEq, Repr

abbrev State := Nat → Acct
def State.set (st : State) (a : Nat) (v : Acct) : State := fun b => if b = a then v else st b

/-- What a seal covers. The program address is one constant for the whole model. -/
structure Msg where
  reg : Nat
  mint : Nat
  alg : Nat
  sender : Nat
  epoch : Nat
  batch : List Nat
  deriving DecidableEq, Repr

structure World (δ : Type) where
  H : Nat → List Nat → Nat
  D : Msg → δ
  E : Nat → Nat → Nat → Nat
  verify : Nat → List Nat → List Nat → δ → Bool

inductive Instr where
  | create (a mint k cap epoch : Nat)
  | openStore (a opener : Nat)
  | openKey (a opener alg : Nat)
  | write (a signer : Nat) (payload : List Nat)
  | prepare (a signer : Nat) (payload : List Nat) (ready : Bool)
  | record (a sender k s : Nat) (batch : List Nat)

/-- One accepted record step: what was sent, and under which key bytes and which seal. -/
structure Rec where
  msg : Msg
  keyBytes : List Nat
  sig : List Nat

variable {δ : Type}

/-- The checks of `record`, apart from the types of the accounts. -/
def Accepts (w : World δ) (a : Nat) (r : Registry) (alg : Nat) (kb sig : List Nat) (sender : Nat) (b : List Nat) : Prop :=
  alg = r.alg ∧ w.H alg kb = r.keyHash ∧ b ≠ [] ∧ (b.map (w.E r.mint r.epoch)).Nodup ∧
  (∀ x ∈ b.map (w.E r.mint r.epoch), x ∉ r.items) ∧ r.items.length + b.length ≤ r.cap ∧
  w.verify r.alg kb sig (w.D ⟨a, r.mint, r.alg, sender, r.epoch, b⟩) = true

instance (w : World δ) (a : Nat) (r : Registry) (alg : Nat) (kb sig : List Nat) (s : Nat) (b : List Nat) :
    Decidable (Accepts w a r alg kb sig s b) := by unfold Accepts; infer_instance

/-- One instruction: `none` is a refusal; otherwise the new state and what was recorded. -/
def step (w : World δ) (st : State) : Instr → Option (State × List Rec)
  | .create a mint k cap epoch =>
    match st a, st k with
    | .fresh, .key _ alg kb true =>
      if 0 < cap then some (st.set a (.reg ⟨cap, mint, alg, w.H alg kb, epoch, []⟩), []) else none
    | _, _ => none
  | .openStore a o => match st a with
    | .fresh => some (st.set a (.store o []), [])
    | _ => none
  | .openKey a o alg => match st a with
    | .fresh => some (st.set a (.key o alg [] false), [])
    | _ => none
  | .write a s p => match st a with
    | .store o _ => if s = o then some (st.set a (.store o p), []) else none
    | .key o alg _ _ => if s = o then some (st.set a (.key o alg p false), []) else none
    | _ => none
  | .prepare a s p ready => match st a with
    | .key o alg _ _ => if s = o then some (st.set a (.key o alg p ready), []) else none
    | _ => none
  | .record a sender k s b => match st a, st k, st s with
    | .reg r, .key _ alg kb _, .store _ sig =>
      if Accepts w a r alg kb sig sender b then
        some (st.set a (.reg { r with items := b.map (w.E r.mint r.epoch) ++ r.items }),
          [⟨⟨a, r.mint, r.alg, sender, r.epoch, b⟩, kb, sig⟩])
      else none
    | _, _, _ => none

/-- Every state that accepted instructions can reach from new accounts, with everything recorded on the way. -/
inductive Reach (w : World δ) : State → List Rec → Prop
  | start (st : State) (h : ∀ a, st a = .fresh) : Reach w st []
  | step {st st' : State} {T t : List Rec} (i : Instr) (h : Reach w st T) (hs : step w st i = some (st', t)) :
      Reach w st' (t ++ T)

/-- The proofs recorded in registry `a`, newest first. -/
def proofsOf (a : Nat) (T : List Rec) : List Nat := (T.filter (fun t => t.msg.reg = a)).flatMap (fun t => t.msg.batch)

theorem set_same (st : State) (a : Nat) (v : Acct) : st.set a v a = v := by simp [State.set]
theorem set_other (st : State) (a b : Nat) (v : Acct) (h : b ≠ a) : st.set a v b = st b := by simp [State.set, h]

/-- The only two ways a step can touch a registry: `create` makes an empty one out of a new account, and an accepted
    `record` puts its entries in front. Everything else leaves every registry as it was. -/
theorem step_cases (w : World δ) (st st' : State) (i : Instr) (t : List Rec) (hs : step w st i = some (st', t)) :
    (t = [] ∧ ∀ a r, (st a = .reg r → st' a = .reg r) ∧ (st' a = .reg r → st a = .reg r ∨ (st a = .fresh ∧ r.items = []))) ∨
    (∃ a r kb sig sender b, st a = .reg r ∧ Accepts w a r r.alg kb sig sender b ∧
      st' = st.set a (.reg { r with items := b.map (w.E r.mint r.epoch) ++ r.items }) ∧
      t = [⟨⟨a, r.mint, r.alg, sender, r.epoch, b⟩, kb, sig⟩]) := by
  have quiet : ∀ (a : Nat) (v : Acct), (∀ r, st a ≠ .reg r) → (∀ r, v = .reg r → st a = .fresh ∧ r.items = []) →
      st' = st.set a v → ∀ b r, (st b = .reg r → st' b = .reg r) ∧ (st' b = .reg r → st b = .reg r ∨ (st b = .fresh ∧ r.items = [])) := by
    intro a v h1 h2 h3 b r
    subst h3
    by_cases hb : b = a
    · subst hb; rw [set_same]; exact ⟨fun h => absurd h (h1 r), fun h => Or.inr (h2 r h)⟩
    · rw [set_other _ _ _ _ hb]; exact ⟨id, Or.inl⟩
  cases i with
  | create a mint k cap epoch =>
    simp only [step] at hs
    split at hs
    · next h1 h2 =>
      split at hs
      · injection hs with hs; injection hs with e1 e2
        refine Or.inl ⟨e2.symm, quiet a _ (by simp [h1]) ?_ e1.symm⟩
        intro r hr; injection hr with hr; exact ⟨h1, by simp [← hr]⟩
      · cases hs
    · cases hs
  | openStore a o =>
    simp only [step] at hs
    split at hs
    · next h1 =>
      injection hs with hs; injection hs with e1 e2
      exact Or.inl ⟨e2.symm, quiet a _ (by simp [h1]) (by intro r hr; cases hr) e1.symm⟩
    · cases hs
  | openKey a o alg =>
    simp only [step] at hs
    split at hs
    · next h1 =>
      injection hs with hs; injection hs with e1 e2
      exact Or.inl ⟨e2.symm, quiet a _ (by simp [h1]) (by intro r hr; cases hr) e1.symm⟩
    · cases hs
  | write a s p =>
    simp only [step] at hs
    split at hs
    · next h1 =>
      split at hs
      · injection hs with hs; injection hs with e1 e2
        exact Or.inl ⟨e2.symm, quiet a _ (by simp [h1]) (by intro r hr; cases hr) e1.symm⟩
      · cases hs
    · next h1 =>
      split at hs
      · injection hs with hs; injection hs with e1 e2
        exact Or.inl ⟨e2.symm, quiet a _ (by simp [h1]) (by intro r hr; cases hr) e1.symm⟩
      · cases hs
    · cases hs
  | prepare a s p ready =>
    simp only [step] at hs
    split at hs
    · next h1 =>
      split at hs
      · injection hs with hs; injection hs with e1 e2
        exact Or.inl ⟨e2.symm, quiet a _ (by simp [h1]) (by intro r hr; cases hr) e1.symm⟩
      · cases hs
    · cases hs
  | record a sender k s b =>
    simp only [step] at hs
    split at hs
    · next r _ alg kb _ _ sig h1 h2 h3 =>
      split at hs
      · next hA =>
        injection hs with hs; injection hs with e1 e2
        have hal : alg = r.alg := hA.1
        subst hal
        exact Or.inr ⟨a, r, kb, sig, sender, b, h1, hA, e1.symm, e2.symm⟩
      · cases hs
    · cases hs

/-- FRAME. A record instruction for registry `a` leaves every other account exactly as it was, whether it is accepted
    or refused (a refusal changes nothing). No reachability and no cryptographic security assumption is needed.
    Statement proposed by an outside review on December 24, 2026; proved here. -/
theorem record_frame (w : World δ) (st : State) (a sender k s : Nat) (batch : List Nat) (b : Nat) (hne : b ≠ a) :
    (match step w st (.record a sender k s batch) with
     | none => st
     | some (st', _) => st') b = st b := by
  simp only [step]
  split
  · split
    · exact set_other _ _ _ _ hne
    · rfl
  · rfl

/-- EXACT CONTENT. A registry holds exactly the entries of the proofs recorded in it, without repeats and within its
    capacity; an account that is not a registry has no records. The list here is newest first; the program keeps the same
    entries sorted, and `Sorted.lean` shows that this changes nothing. -/
theorem exact_content (w : World δ) (st : State) (T : List Rec) (h : Reach w st T) (a : Nat) :
    (∀ r, st a = .reg r → r.items = (proofsOf a T).map (w.E r.mint r.epoch) ∧ r.items.Nodup ∧ r.items.length ≤ r.cap) ∧
    ((∀ r, st a ≠ .reg r) → proofsOf a T = []) := by
  induction h with
  | start st h0 => exact ⟨fun r hr => by simp [h0 a] at hr, fun _ => rfl⟩
  | @step st st' T t i _ hs ih =>
    rcases step_cases w st st' i t hs with ⟨ht, hq⟩ | ⟨c, r, kb, sig, sender, b, hc, hA, hst, ht⟩
    · subst ht
      refine ⟨fun r hr => ?_, fun hn => ih.2 (fun r hr => hn r ((hq a r).1 hr))⟩
      rcases (hq a r).2 hr with hr0 | ⟨hf, he⟩
      · exact ih.1 r hr0
      · have hp : proofsOf a T = [] := ih.2 (fun r' h' => by simp [hf] at h')
        simp [he, hp]
    · subst ht; subst hst
      by_cases hac : a = c
      · subst hac
        obtain ⟨e1, e2, e3⟩ := ih.1 r hc
        obtain ⟨_, _, _, hnd, hnew, hroom, _⟩ := hA
        refine ⟨fun r' hr' => ?_, fun hn => absurd (set_same st a _) (hn _)⟩
        rw [set_same] at hr'; injection hr' with hr'; subst hr'
        refine ⟨?_, ?_, ?_⟩
        · simp [proofsOf, e1]
        · exact List.nodup_append.2 ⟨hnd, e2, fun x hx y hy hxy => hnew x hx (hxy ▸ hy)⟩
        · simp only [List.length_append, List.length_map]; omega
      · have hp : proofsOf a ([⟨⟨c, r.mint, r.alg, sender, r.epoch, b⟩, kb, sig⟩] ++ T) = proofsOf a T := by
          simp [proofsOf, Ne.symm hac]
        rw [hp, set_other _ _ _ _ hac]; exact ih

/-- ONCE FOR ALL. In one registry no proof is recorded twice, whoever sends it: the list of all proofs recorded in
    registry `a`, over all senders and all batches, has no repeats. No cryptography is assumed. -/
theorem once_for_all (w : World δ) (st : State) (T : List Rec) (h : Reach w st T) (a : Nat) : (proofsOf a T).Nodup := by
  have hx := exact_content w st T h a
  cases hs : st a with
  | reg r => have h1 := hx.1 r hs; have h2 := h1.2.1; rw [h1.1] at h2
             exact List.Pairwise.imp (fun hne heq => hne (congrArg _ heq)) (List.pairwise_map.1 h2)
  | _ => rw [hx.2 (by simp [hs])]; exact List.nodup_nil

/-- What every recorded step carried, seen from the registry as it stands at the end: its own mint, algorithm and epoch,
    a key with the hash in the header, and a seal that the check accepted over exactly that message. -/
theorem every_record_sealed (w : World δ) (st : State) (T : List Rec) (h : Reach w st T) (t : Rec) (ht : t ∈ T) :
    ∃ r, st t.msg.reg = .reg r ∧ t.msg.mint = r.mint ∧ t.msg.alg = r.alg ∧ t.msg.epoch = r.epoch ∧
      w.H r.alg t.keyBytes = r.keyHash ∧ w.verify r.alg t.keyBytes t.sig (w.D t.msg) = true := by
  induction h with
  | start => cases ht
  | @step st st' T u i _ hs ih =>
    rcases step_cases w st st' i u hs with ⟨hu, hq⟩ | ⟨c, r, kb, sig, sender, b, hc, hA, hst, hu⟩
    · subst hu
      obtain ⟨r, h1, h2⟩ := ih ht
      exact ⟨r, (hq _ r).1 h1, h2⟩
    · subst hu; subst hst
      rcases List.mem_append.1 ht with hn | ho
      · rw [List.mem_singleton] at hn; subst hn
        exact ⟨_, set_same st c _, rfl, rfl, rfl, hA.2.1, hA.2.2.2.2.2.2⟩
      · obtain ⟨r0, h1, h2⟩ := ih ho
        by_cases hac : t.msg.reg = c
        · rw [hac] at h1 ⊢
          rw [hc] at h1; injection h1 with h1; subst h1
          exact ⟨_, set_same st c _, h2⟩
        · exact ⟨r0, by rw [set_other _ _ _ _ hac]; exact h1, h2⟩

/-- SEALED ONLY. Every entry in every reachable registry was put there by a recorded step for that registry whose seal
    was accepted over exactly its batch and its sender. No cryptography is assumed. -/
theorem sealed_only (w : World δ) (st : State) (T : List Rec) (h : Reach w st T) (a : Nat) (r : Registry)
    (hr : st a = .reg r) (x : Nat) (hx : x ∈ r.items) :
    ∃ t ∈ T, t.msg.reg = a ∧ (∃ p ∈ t.msg.batch, w.E r.mint r.epoch p = x) ∧
      w.H r.alg t.keyBytes = r.keyHash ∧ w.verify r.alg t.keyBytes t.sig (w.D t.msg) = true := by
  have hc := ((exact_content w st T h a).1 r hr).1
  rw [hc] at hx
  obtain ⟨p, hp, hpx⟩ := List.mem_map.1 hx
  obtain ⟨t, ht, hpt⟩ := List.mem_flatMap.1 hp
  obtain ⟨htT, hta⟩ := List.mem_filter.1 ht
  have hta : t.msg.reg = a := by simpa using hta
  obtain ⟨r', h1, _, _, _, h5, h6⟩ := every_record_sealed w st T h t htT
  rw [hta, hr] at h1; injection h1 with h1; subst h1
  exact ⟨t, htT, hta, ⟨p, hpt, hpx⟩, h5, h6⟩

/-- NOTHING LEAVES. After any accepted instruction a registry has the same header, and its old entries stand at the end
    of the new list, all of them and in the same order. -/
theorem never_evict (w : World δ) (st st' : State) (i : Instr) (t : List Rec) (hs : step w st i = some (st', t))
    (a : Nat) (r : Registry) (hr : st a = .reg r) :
    ∃ r', st' a = .reg r' ∧ r'.header = r.header ∧ r.items <:+ r'.items := by
  rcases step_cases w st st' i t hs with ⟨_, hq⟩ | ⟨c, r0, kb, sig, sender, b, hc, _, hst, _⟩
  · exact ⟨r, (hq a r).1 hr, rfl, List.suffix_refl _⟩
  · subst hst
    by_cases hac : a = c
    · subst hac; rw [hc] at hr; injection hr with hr; subst hr
      exact ⟨_, set_same st a _, rfl, List.suffix_append _ _⟩
    · exact ⟨r, by rw [set_other _ _ _ _ hac]; exact hr, rfl, List.suffix_refl _⟩

/-- REPLAY. A batch with a proof that the registry already holds is refused, whoever sends it and whatever the seal. -/
theorem replay_refused (w : World δ) (st : State) (a sender k s : Nat) (b : List Nat) (r : Registry) (hr : st a = .reg r)
    (p : Nat) (hp : p ∈ b) (hin : w.E r.mint r.epoch p ∈ r.items) : step w st (.record a sender k s b) = none := by
  simp only [step, hr]
  split
  · next r' _ _ _ _ _ _ h1 _ _ =>
    injection h1 with h1; subst h1
    split
    · next hA => exact absurd hin (hA.2.2.2.2.1 _ (List.mem_map_of_mem hp))
    · rfl
  · rfl

/-- FULL. A batch that does not fit whole is refused whole. -/
theorem full_refuses (w : World δ) (st : State) (a sender k s : Nat) (b : List Nat) (r : Registry) (hr : st a = .reg r)
    (hf : r.cap < r.items.length + b.length) : step w st (.record a sender k s b) = none := by
  simp only [step, hr]
  split
  · next r' _ _ _ _ _ _ h1 _ _ =>
    injection h1 with h1; subst h1
    split
    · next hA => have := hA.2.2.2.2.2.1; omega
    · rfl
  · rfl

/-- BINDING, for a key that signs many batches. `Signed` is the set of messages the key holder signed, of any size.
    The three hypotheses speak about the records of registry `a` only.
    hKey: no other key bytes among them have the hash in the header. hUnforge: for them the check accepted a digest
    under the holder's key only if the holder signed a message with that digest. hD: no signed message shares its digest
    with another message of this run. Then every recorded step is a signed message: this registry, this sender, this batch. -/
theorem binding_many (w : World δ) (st : State) (T : List Rec) (h : Reach w st T) (a : Nat) (r : Registry)
    (hr : st a = .reg r) (holder : List Nat) (Signed : Msg → Prop)
    (hKey : ∀ t ∈ T, t.msg.reg = a → w.H r.alg t.keyBytes = r.keyHash → t.keyBytes = holder)
    (hUnforge : ∀ t ∈ T, t.msg.reg = a → w.verify r.alg holder t.sig (w.D t.msg) = true → ∃ m, Signed m ∧ w.D m = w.D t.msg)
    (hD : ∀ t ∈ T, t.msg.reg = a → ∀ m, Signed m → w.D m = w.D t.msg → m = t.msg)
    (t : Rec) (ht : t ∈ T) (hta : t.msg.reg = a) : Signed t.msg := by
  obtain ⟨r', h1, _, _, _, h5, h6⟩ := every_record_sealed w st T h t ht
  rw [hta, hr] at h1; injection h1 with h1; subst h1
  rw [hKey t ht hta h5] at h6
  obtain ⟨m, hm, he⟩ := hUnforge t ht hta h6
  exact hD t ht hta m hm he ▸ hm

/-- Together: under the same three hypotheses every entry in the registry belongs to a batch the key holder signed. -/
theorem every_entry_was_signed (w : World δ) (st : State) (T : List Rec) (h : Reach w st T) (a : Nat) (r : Registry)
    (hr : st a = .reg r) (holder : List Nat) (Signed : Msg → Prop)
    (hKey : ∀ t ∈ T, t.msg.reg = a → w.H r.alg t.keyBytes = r.keyHash → t.keyBytes = holder)
    (hUnforge : ∀ t ∈ T, t.msg.reg = a → w.verify r.alg holder t.sig (w.D t.msg) = true → ∃ m, Signed m ∧ w.D m = w.D t.msg)
    (hD : ∀ t ∈ T, t.msg.reg = a → ∀ m, Signed m → w.D m = w.D t.msg → m = t.msg)
    (x : Nat) (hx : x ∈ r.items) :
    ∃ m, Signed m ∧ m.reg = a ∧ ∃ p ∈ m.batch, w.E r.mint r.epoch p = x := by
  obtain ⟨t, ht, hta, hp, _, _⟩ := sealed_only w st T h a r hr x hx
  exact ⟨t.msg, binding_many w st T h a r hr holder Signed hKey hUnforge hD t ht hta, hta, hp⟩

/-- Before: in the order of the run, record `i` stands at position `2 * i + 1`, and signing may happen at any earlier
    position. `Signed j m` says that the key holder signed `m` at position `j`. -/
def Before (Signed : Nat → Msg → Prop) (i : Nat) (m : Msg) : Prop := ∃ j, j < 2 * i + 1 ∧ Signed j m

/-- BINDING IN TIME. The same as `binding_many`, with time: record `i` of the run, counted from the first, is a message
    the key holder signed before that record. The order is not proved from the program: it comes in with `hUnforge`,
    which says that the check accepted a digest under the holder's key for record `i` only if the holder signed a
    message with that digest before it. The theorem carries that order to every record of registry `a`.
    Statement proposed by an outside review on December 24, 2026; proved here. -/
theorem binding_many_before (w : World δ) (st : State) (T : List Rec) (h : Reach w st T) (a : Nat) (r : Registry)
    (hr : st a = .reg r) (holder : List Nat) (Signed : Nat → Msg → Prop)
    (hKey : ∀ t ∈ T, t.msg.reg = a → w.H r.alg t.keyBytes = r.keyHash → t.keyBytes = holder)
    (hUnforge : ∀ (i : Nat) (t : Rec), T.reverse[i]? = some t → t.msg.reg = a →
      w.verify r.alg holder t.sig (w.D t.msg) = true → ∃ m, Before Signed i m ∧ w.D m = w.D t.msg)
    (hD : ∀ (i : Nat) (t : Rec), T.reverse[i]? = some t → t.msg.reg = a →
      ∀ m, Before Signed i m → w.D m = w.D t.msg → m = t.msg)
    (i : Nat) (t : Rec) (ht : T.reverse[i]? = some t) (hta : t.msg.reg = a) : Before Signed i t.msg := by
  have htT : t ∈ T := List.mem_reverse.1 (List.mem_of_getElem? ht)
  obtain ⟨r', h1, _, _, _, h5, h6⟩ := every_record_sealed w st T h t htT
  rw [hta, hr] at h1; injection h1 with h1; subst h1
  rw [hKey t htT hta h5] at h6
  obtain ⟨m, hm, he⟩ := hUnforge i t ht hta h6
  exact hD i t ht hta m hm he ▸ hm

/-! The theorems are not empty: a run in which two batches from two senders are recorded under one key, and in which
    a third sender with an already recorded proof is refused. The functions here are small stand-ins, not cryptography. -/

def toy : World (List Nat) where
  H alg k := alg + 10 * k.length
  D m := m.reg :: m.sender :: m.batch
  E _ _ p := p
  verify _ _ sig d := sig == d

/-- ANY SENDER. The model permits arbitrary sender identifiers without requiring transaction-level authentication. This
    includes the sender-selection capability that a compromise of Ed25519 could provide, subject to the modelled
    transition rules. Whatever sender it names, an accepted record step can do only this: the registry keeps every proof
    once, and the new record names that sender, its registry and its batch, a key with the hash in the header, and a seal
    accepted over exactly that message. It does not say that any sender can get a step accepted. The theorem requires no
    cryptographic security assumptions; hashing and the seal check are abstract operations whose results the step checks.
    Statement proposed by an outside review on December 24, 2026; proved here. -/
theorem quantum_sender (w : World δ) (st st' : State) (T t : List Rec) (h : Reach w st T)
    (a sender k s : Nat) (b : List Nat) (hs : step w st (.record a sender k s b) = some (st', t)) :
    (proofsOf a (t ++ T)).Nodup ∧
    ∀ u ∈ t, u.msg.sender = sender ∧ u.msg.reg = a ∧ u.msg.batch = b ∧
      ∃ r, st' a = .reg r ∧ w.H r.alg u.keyBytes = r.keyHash ∧ w.verify r.alg u.keyBytes u.sig (w.D u.msg) = true := by
  have hR : Reach w st' (t ++ T) := Reach.step _ h hs
  refine ⟨once_for_all w st' (t ++ T) hR a, ?_⟩
  intro u hu
  have hf : u.msg.sender = sender ∧ u.msg.reg = a ∧ u.msg.batch = b := by
    simp only [step] at hs
    split at hs
    · split at hs
      · injection hs with hs
        injection hs with _ ht
        subst ht
        rw [List.mem_singleton] at hu
        subst hu
        exact ⟨rfl, rfl, rfl⟩
      · cases hs
    · cases hs
  obtain ⟨r, h1, -, -, -, h2, h3⟩ := every_record_sealed w st' (t ++ T) hR u (List.mem_append_left _ hu)
  refine ⟨hf.1, hf.2.1, hf.2.2, r, ?_, h2, h3⟩
  rw [← hf.2.1]; exact h1

/-- ANY SENDER, EVERY FIELD. The same step as `quantum_sender`, with every field of the message named: exactly one record
    is written, and besides its sender, registry and batch it carries the mint, the algorithm and the epoch of the
    registry it went into. No assumption about the security of the cryptography is made.
    Suggested by the same outside review on December 24, 2026; proved here. -/
theorem quantum_sender_fields (w : World δ) (st st' : State) (T t : List Rec) (h : Reach w st T)
    (a sender k s : Nat) (b : List Nat) (hs : step w st (.record a sender k s b) = some (st', t)) :
    t.length = 1 ∧ (proofsOf a (t ++ T)).Nodup ∧
    ∀ u ∈ t, u.msg.sender = sender ∧ u.msg.reg = a ∧ u.msg.batch = b ∧
      ∃ r, st' a = .reg r ∧ u.msg.mint = r.mint ∧ u.msg.alg = r.alg ∧ u.msg.epoch = r.epoch ∧
        w.H r.alg u.keyBytes = r.keyHash ∧ w.verify r.alg u.keyBytes u.sig (w.D u.msg) = true := by
  have hR : Reach w st' (t ++ T) := Reach.step _ h hs
  have hone : ∃ m kb sig, t = [⟨m, kb, sig⟩] ∧ m.sender = sender ∧ m.reg = a ∧ m.batch = b := by
    simp only [step] at hs
    split at hs
    · split at hs
      · injection hs with hs
        injection hs with _ ht
        exact ⟨_, _, _, ht.symm, rfl, rfl, rfl⟩
      · cases hs
    · cases hs
  obtain ⟨m, kb, sig, ht, hm1, hm2, hm3⟩ := hone
  refine ⟨by simp [ht], once_for_all w st' (t ++ T) hR a, ?_⟩
  intro u hu
  have hum : u = ⟨m, kb, sig⟩ := by rw [ht, List.mem_singleton] at hu; exact hu
  obtain ⟨r, h1, h2, h3, h4, h5, h6⟩ := every_record_sealed w st' (t ++ T) hR u (List.mem_append_left _ hu)
  have hreg : u.msg.reg = a := by rw [hum]; exact hm2
  refine ⟨by rw [hum]; exact hm1, hreg, by rw [hum]; exact hm3, r, ?_, h2, h3, h4, h5, h6⟩
  rw [← hreg]; exact h1

def play (st : State) : List Instr → Option (State × List Rec)
  | [] => some (st, [])
  | i :: is => match step toy st i with
    | some (st', t) => (play st' is).map (fun q => (q.1, q.2 ++ t))
    | none => none

def setup : List Instr :=
  [.openKey 1 9 2, .write 1 9 [5, 5, 5], .prepare 1 9 [5, 5, 5] true, .create 0 7 1 4 2027, .openStore 2 9,
   .write 2 9 [0, 100, 11, 12], .record 0 100 1 2 [11, 12], .write 2 9 [0, 200, 13], .record 0 200 1 2 [13]]

def items (o : Option (State × List Rec)) : Option (List Nat × Nat) :=
  match o with
  | some (st, T) => match st 0 with
    | .reg r => some (r.items, T.length)
    | _ => none
  | none => none

theorem two_batches_accepted : items (play (fun _ => .fresh) setup) = some ([13, 11, 12], 2) := by decide
theorem third_sender_refused :
    (play (fun _ => .fresh) (setup ++ [.write 2 9 [0, 300, 11], .record 0 300 1 2 [11]])).isNone = true := by decide
theorem write_does_not_make_a_registry : (play (fun _ => .fresh) [.write 0 9 [1]]).isNone = true ∧
    (play (fun _ => .fresh) (setup ++ [.write 0 9 [1]])).isNone = true := by decide

end QWS.Sealed
