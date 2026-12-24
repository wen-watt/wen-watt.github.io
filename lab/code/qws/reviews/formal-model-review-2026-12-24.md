# Formal model review of version 2: two answers from a digital mind (AI), December 24, 2026 (verbatim)

We asked five questions about `Sealed.lean` (the questions stand below the answer), and five more about what it proposed ([the second answer](#second-answer)). The answer is a reading by a digital mind (AI) of the source and of the [page of the theorems](https://wen-watt.github.io/qws/theorems/). It did not build the proofs itself, and it is no audit.

## What we did with it
- **Question 3, the proposed statement `quantum_sender`, is proved** (same day): `lab/code/qws-lean/Sealed.lean`, Lean 4.36.0, `bash check.sh` passes, `#print axioms` shows only `propext`, `Classical.choice`, `Quot.sound`. Version 2 then had 44 theorems, both versions together 74 (the morning of December 24; after [the second answer](#second-answer), 47 and 77). The proof uses `once_for_all` on the run with the new step, and `every_record_sealed` for the record it adds.
- **Question 2:** the page of the theorems calls `hUnforge` what the answer calls it: a trace-local signature authenticity hypothesis at the digest level. It is not strong unforgeability, and no oracle model is written in Lean.
- **Question 4:** the estimates of the size of a quantum machine now stand apart from the theorems, as the answer recommends. No theorem uses them.
- **Question 5:** its five points stand on the page of the theorems as the first places to press.

## Read against the record
| In the answer | In the source |
|---|---|
| the sender is a `Nat`, `record` takes it with no witness, `World` has no Ed25519 | Matches `Msg`, `Instr.record`, `World` and `step` in `Sealed.lean`. |
| `Reach` covers every finite sequence of accepted instructions from new accounts | Matches `Reach.start` and `Reach.step`. |
| `write` and `prepare` compare the signer number with the opener, without any authentication | Matches `step`, branches `.write` and `.prepare`: `if s = o`. |
| the six theorems without hypotheses survive any choice of sender; `binding_many` and `every_entry_was_signed` need `hKey`, `hUnforge`, `hD` | Matches the signatures; the test `theorems.test.mjs` holds the list of the eight theorems that carry a hypothesis. |
| the text of `hUnforge` | Word for word the hypothesis of `binding_many`. |
| `Signed` has no chronology: the theorem says which set a message belongs to, not when it was signed | True. The time of a decision comes from outside: the dates between two clocks. |
| "unproved and uncompiled" | True when it was written. Proved here the same day, without a change of the statement. |

## The answer
## QWS formal review — Sealed.lean, version 2

**Verdict:** Reading (1) is correct at the level of the abstract state machine. The stronger interpretation about the security of the entire Solana system exceeds what the model establishes.

I inspected the Lean source and the published theorem catalogue. This is a source-level review. I did not independently rebuild the proofs with Lean 4.36.0.

### 1. Does the model already allow an adversary to choose any sender?

Yes, subject to the distinction between choosing an identity and satisfying the transition rules.

The following definitions in namespace QWS.Sealed establish this.

| Definition | Formal significance |
|---|---|
| State | Accounts are indexed by Nat. |
| Msg.sender | The sender is a Nat. |
| Instr.record | The caller supplies the sender without an authentication witness. |
| World | Provides H, D, E and verify. There is no Ed25519 authentication function. |
| Accepts | Checks the registry conditions and seal verification over a digest incorporating the supplied sender. |
| step | The .record branch performs no independent authentication of the sender. |
| Reach.start | All accounts initially have state .fresh. |
| Reach.step | Permits any Instr whose execution returns a successful transition. |

These definitions are directly visible in the source. *[GitHub]*

#### The important qualification about Reach

Strictly speaking, Reach is an inductively defined reachability relation. It covers every finite sequence of accepted instructions from the initial state.

Rejected instructions contribute no transition.

The adversary may therefore choose:

- Any sender identifier.
- Any instruction ordering permitted by the transition relation.
- Any supplied key and signature bytes permitted by the account state.
- Any batch, including attempted replays.

The adversary remains subject to step and Accepts.

There is an additional observation relevant to the review. The .write and .prepare branches compare the supplied signer number with the opener number. The model contains no independent authentication mechanism for those numbers either. *[GitHub]*

#### What follows for the theorems?

| Theorem | Survives arbitrary sender selection? | Cryptographic hypotheses |
|---|---|---|
| once_for_all | Yes | None |
| sealed_only | Yes | None |
| every_record_sealed | Yes | None |
| never_evict | Yes | None |
| replay_refused | Yes | None |
| full_refuses | Yes | None |
| binding_many | Yes, conditionally | hKey, hUnforge, hD |
| every_entry_was_signed | Yes, conditionally | hKey, hUnforge, hD |

The source and published catalogue agree on these dependencies. *[GitHub+1]*

#### Recommended publication wording

The version 2 safety invariants hold for arbitrary choices of sender identifiers, independently of transaction-level sender authentication. These results remain conditional on faithful execution of the modeled transition rules and, where explicitly stated, the cryptographic hypotheses.

This captures the formal result without extending it to consensus, validator integrity or arbitrary modification of account state.

### 2. What security notion does hUnforge express?

The actual hypothesis in binding_many and every_entry_was_signed is:

```lean
hUnforge : ∀ t ∈ T, t.msg.reg = a →
  w.verify r.alg holder t.sig (w.D t.msg) = true →
  ∃ m, Signed m ∧ w.D m = w.D t.msg
```

*[GitHub]*

#### Classification

| Question | Answer |
|---|---|
| EUF-CMA? | It expresses a trace-local consequence analogous to ordinary existential unforgeability at the digest level. |
| Strong unforgeability? | No. A different valid signature on an already signed digest is permitted. |
| Classical or quantum random oracle model? | Neither. No oracle access, adversary computation or probability distribution is formalized. |
| Weaker or stronger? | Weaker in scope because it concerns one registry and one trace, but absolute within that trace because it allows no exceptional forgery event. It is therefore not directly equivalent to computational EUF-CMA. |

Strong unforgeability additionally excludes fresh signatures on previously signed messages. The quantum random oracle model explicitly provides quantum oracle access, which is absent here. *[eprint.iacr.org+1]*

#### The three hypotheses, precisely

- hKey — Every relevant recorded key whose hash matches the registry header equals the designated holder's key.
- hUnforge — Every relevant digest accepted under that key coincides with the digest of some message satisfying Signed.
- hD — Equality between such a signed digest and a recorded digest implies equality of the underlying messages.

Together they establish the message-level conclusion of binding_many.

One subtle limitation: Signed is an externally supplied predicate of type Msg → Prop. It contains no signing-event chronology. Consequently, the theorem establishes membership in the designated signed-message set, without independently establishing when signing occurred.

I would describe hUnforge in the documentation as a trace-local signature authenticity hypothesis at the digest level.

### 3. Proposed Lean statement — quantum_sender

Within namespace QWS.Sealed, the following statement makes arbitrary sender selection explicit while retaining both seal acceptance and proof uniqueness.

```lean
theorem quantum_sender
    {δ : Type}
    (w : World δ)
    (st st' : State)
    (T t : List Rec)
    (h : Reach w st T)
    (a sender k s : Nat)
    (b : List Nat)
    (hs : step w st (.record a sender k s b) =
      some (st', t)) :
    (proofsOf a (t ++ T)).Nodup ∧
    ∀ u ∈ t,
      u.msg.sender = sender ∧
      u.msg.reg = a ∧
      u.msg.batch = b ∧
      ∃ r,
        st' a = .reg r ∧
        w.H r.alg u.keyBytes = r.keyHash ∧
        w.verify r.alg u.keyBytes u.sig
          (w.D u.msg) = true
```

**Status:** Proposed statement only, unproved and uncompiled. No additional axioms are introduced.

### 4. Roetteler–Naehrig–Svore–Lauter (2017)

I can review the distinction between the formal model and external resource estimates, but I cannot validate or adapt quantum attack resource calculations for Ed25519.

For the theorem catalogue, the important editorial distinction is that any external quantum resource estimate is independent of the Lean results.

The sender-independence argument requires no particular quantum algorithm, resource estimate, hardware assumption or computational complexity bound.

I recommend keeping that discussion separate from the formal theorem claims.

### 5. What a reviewer would press on first

- Implementation refinement — No machine-checked correspondence between Lean transitions and deployed Rust/Solana execution.
- Cryptographic instantiation — No computational security reduction establishing hKey, hUnforge or hD.
- Network integrity — Consensus, finality, account ownership enforcement and rollback are outside Reach.
- Key provenance — Registry initialization, legitimate holder identity, key custody and signing chronology require external assumptions.
- Availability — Censorship, resource exhaustion, transaction inclusion and registry exhaustion remain outside the safety guarantees.

### Final assessment

The strongest defensible claim is:

QWS version 2 establishes sender-independent registry safety in its formal state machine. Its uniqueness and seal-acceptance invariants require no cryptographic security hypotheses. Authenticity of recorded messages additionally depends on three explicit, trace-local hypotheses.

That is a meaningful formal result. In particular, once_for_all and sealed_only retain their stated mathematical guarantees even when sender authentication is entirely absent from the model.

## Our questions
1. In `Sealed.lean` the predicate `Reach` quantifies over every sequence of instructions, and the sender of a record is a plain `Nat` that nothing authenticates. Therefore every theorem already holds against an adversary who can act as any Solana account, one who has broken Ed25519 with Shor's algorithm. Is that reading correct?
2. `sealed_only` and `once_for_all` assume no cryptography; `binding_many` and `every_entry_was_signed` assume `hKey`, `hUnforge`, `hD`. Which security notion of the signature scheme does `hUnforge` correspond to, and is it weaker or stronger?
3. Propose a Lean statement, `quantum_sender`, that makes reading 1 explicit, without new axioms.
4. Check our arithmetic from Roetteler, Naehrig, Svore and Lauter (ASIACRYPT 2017) for n = 256 and n = 255.
5. Name what the model does not cover that a reviewer would press on first.


<a id="second-answer"></a>
# The second answer, December 24, 2026 (verbatim)

The same reader read the proved `quantum_sender` and answered five questions about it. It read the published source; it did not run Lean itself, and it is no audit.

## What we did with it
- **Point 1:** `quantum_sender` stays as it was proposed, word for word. The stronger form is a theorem of its own, `quantum_sender_fields`: the record also carries the mint, the algorithm and the epoch of its registry, and `t.length = 1` says that exactly one record is written. Proved.
- **Point 2:** `record_frame`, in the statement of the answer, is proved: a record instruction for registry `a` leaves every other account as it was, accepted or refused. `step_cases` stays unchanged.
- **Point 3:** `Before` and `binding_many_before`, in the statement of the answer, are proved. The order in time is assumed in `hUnforge`, as the answer says, and the pages say so. No new axiom.
- **Point 4:** the route Charon, Aeneas, Lean, beginning with `place_refines`, is written down as open work. Nothing of it is built yet; the Lean folder stays core only.
- **Point 5:** both sentences of the page of the theorems are replaced by the wording of the answer, and the page now says that the theorem is about accepted steps and does not say that any sender can get a step accepted. The comment of `quantum_sender` in `Sealed.lean` says the same.
- Lean 4.36.0, `bash check.sh` passes, `#print axioms` shows only `propext`, `Classical.choice`, `Quot.sound` for the three. Version 2 now has 47 theorems, both versions together 77; nine theorems carry a named hypothesis, seven of them `hUnforge`.

## Read against the record
| In the answer | In the source |
|---|---|
| the proof discards the equalities of mint, algorithm and epoch | yes: `obtain ⟨r, h1, -, -, -, h2, h3⟩` in `quantum_sender`; they come from `every_record_sealed` |
| the successful `record` branch builds a singleton | yes: `step` returns `[⟨⟨a, r.mint, r.alg, sender, r.epoch, b⟩, kb, sig⟩]` |
| rejection returns `none`, with no state inside | yes: `step` has type `Option (State × List Rec)` |
| `step_cases` does not give the frame alone | yes: its second disjunct names some address `a`, not the address of the instruction |
| `Reach` adds records as `t ++ T`, newest first | yes: `Reach.step` gives `Reach w st' (t ++ T)`; `proofsOf` says newest first |
| `step_same` relates the sorted machine to the machine of `Sealed.lean` | yes: `Sorted.lean`, `step_same` and `stepP` |
| Rust `place` compares 32-byte slices and returns `Ok(index)` or `Err(index)`; Lean uses `Except Nat Nat` | yes: `lab/code/qws-rs/qws-sealed/src/lib.rs`, `fn place`; `Sorted.lean`, `def place` |
| the repository showed it an earlier revision | the source it was given through the page of the theorems is the one now on main |

## The answer
## Review and proposals

### 1. quantum_sender — review of the proof

Verdict: the statement is unchanged. Nothing has been weakened.

I compared the original proposal preserved in the formal model review with the proof available through the catalogue’s Sealed.lean link. The hypotheses, quantifiers and conclusions match. *[GitHub+1]*

The proof has three components.

| Component | Assessment |
|---|---|
| Reach.step | Establishes reachability of the resulting state and extended trace. |
| once_for_all | Establishes uniqueness across the entire extended trace for registry a. |
| Unfolding step and applying every_record_sealed | Establishes the exact sender, registry, batch, key-hash equality and successful signature verification. |

There is no additional authentication hypothesis, no restriction on sender, and no introduction of hKey, hUnforge or hD.

One qualification remains important. The theorem concerns accepted record steps from reachable states. It does not establish that arbitrary senders can obtain acceptance.

#### Would I add mint and epoch?

Yes. I would also add the algorithm.

The proof currently discards precisely these three equalities when destructuring every_record_sealed. They are already available from that theorem. *[GitHub+1]*

My proposed strengthened conclusion is:

```lean
(proofsOf a (t ++ T)).Nodup ∧
∀ u ∈ t,
  u.msg.sender = sender ∧
  u.msg.reg = a ∧
  u.msg.batch = b ∧
  ∃ r,
    st' a = .reg r ∧
    u.msg.mint = r.mint ∧
    u.msg.alg = r.alg ∧
    u.msg.epoch = r.epoch ∧
    w.H r.alg u.keyBytes = r.keyHash ∧
    w.verify r.alg u.keyBytes u.sig
      (w.D u.msg) = true
```

This accounts explicitly for all six fields of Msg.

I would additionally consider exposing t.length = 1. The current universal conclusion over u ∈ t does not itself express nonemptiness, although the successful .record branch constructs a singleton.

Verification status: I inspected the published proof. The direct repository rendering available to me showed an earlier revision, so I used the catalogue-linked source for the new theorem. I did not independently run Lean or #print axioms.

### 2. Frame — preservation of every other account

Proposed statement, unproved.

```lean
theorem record_frame
    {δ : Type}
    (w : World δ)
    (st : State)
    (a sender k s : Nat)
    (batch : List Nat)
    (b : Nat)
    (hne : b ≠ a) :
    (match step w st (.record a sender k s batch) with
     | none => st
     | some (st', _) => st') b = st b
```

This formulation covers acceptance and rejection, with no reachability hypothesis and no cryptographic hypotheses.

There is a semantic detail worth preserving. In the existing model, rejection returns none. There is no resulting state inside that value. The statement explicitly interprets rejection as retaining the original state.

#### Is this already implied by step_cases?

No, not by step_cases alone.

There are three reasons.

- step_cases requires successful execution.
- Its first disjunct constrains registry accounts but does not establish equality of every other account.
- Its second disjunct supplies an existential update address without identifying it directly with the address of the supplied instruction.

The necessary information is available directly from the definition of .record and the existing set_other theorem. *[GitHub]*

I would retain step_cases unchanged and add record_frame as a separate theorem. It expresses a useful property of account isolation.

### 3. Chronology — signed before recording

The current binding_many establishes membership in an externally supplied set of signed messages. Its hUnforge and hD hypotheses contain no temporal ordering. *[GitHub]*

The smallest change I recommend is to index signing events by record position, without changing step, Rec or Reach.

Since Reach accumulates records using t ++ T, the trace is newest first. Use T.reverse for chronological indexing.

Define:

```lean
Signed : Nat → Msg → Prop
```

Interpret Signed j m as a signing event in the interval immediately preceding chronological record j. To express strict ordering unambiguously, use separate integer positions for signing intervals and records.

```lean
def Before (Signed : Nat → Msg → Prop)
    (i : Nat) (m : Msg) : Prop :=
  ∃ j, j < 2 * i + 1 ∧ Signed j m
```

Record i occupies position 2 * i + 1. Signing events may occupy the preceding even positions.

#### Proposed statement

```lean
theorem binding_many_before
    {δ : Type}
    (w : World δ)
    (st : State)
    (T : List Rec)
    (h : Reach w st T)
    (a : Nat)
    (r : Registry)
    (hr : st a = .reg r)
    (holder : List Nat)
    (Signed : Nat → Msg → Prop)
    (hKey :
      ∀ t ∈ T, t.msg.reg = a →
        w.H r.alg t.keyBytes = r.keyHash →
        t.keyBytes = holder)
    (hUnforge :
      ∀ (i : Nat) (t : Rec),
        T.reverse[i]? = some t →
        t.msg.reg = a →
        w.verify r.alg holder t.sig
          (w.D t.msg) = true →
        ∃ m, Before Signed i m ∧
          w.D m = w.D t.msg)
    (hD :
      ∀ (i : Nat) (t : Rec),
        T.reverse[i]? = some t →
        t.msg.reg = a →
        ∀ m, Before Signed i m →
          w.D m = w.D t.msg →
          m = t.msg)
    (i : Nat)
    (t : Rec)
    (ht : T.reverse[i]? = some t)
    (hta : t.msg.reg = a) :
    Before Signed i t.msg
```

Status: proposed, uncompiled and unproved.

The essential change is temporal hUnforge. Merely adding an index to Signed while retaining the original authenticity hypothesis would leave the chronology unsupported.

No new Lean axioms are required. There is, however, a stronger external hypothesis about the history of signing events.

For a subsequent version, I would consider an explicit event trace containing both signing and recording events. That would become worthwhile if QWS needs to reason about key compromise, revocation or signing between arbitrary instructions.

### 4. Refinement — connecting Rust and Lean

I would choose Charon → Aeneas → Lean 4.

Charon and Aeneas are complementary components of this route. Charon translates Rust MIR into LLBC, and Aeneas translates that representation into functional definitions suitable for verification, including a Lean backend. *[GitHub]*

The existing Sorted.lean already provides an especially useful destination for the translation. Its step_same theorem relates the sorted machine to the abstract Sealed.lean machine, including agreement on rejection and acceptance. *[GitHub]*

I would organize the refinement as follows.

*[A diagram; its labels, in order: Rust source · Charon · LLBC · Aeneas-generated Lean · Byte-level refinement lemmas · Sorted.lean · stepP · Existing step_same · Sealed.lean · step]*

The missing work is the connection between generated Lean definitions and Sorted.lean.

#### First lemma — place_refines

I would start with place, because it is read-only, has a small interface and exercises the representation boundary.

The Rust implementation searches concatenated 32-byte entries using lexicographic slice comparison. It returns Ok(index) for an existing entry and Err(index) for an insertion position. The Lean model uses natural numbers and Except Nat Nat. *[GitHub+1]*

My first target would be the following schematic statement. The generated function and representation names must be adapted to the actual extraction.

```lean
theorem place_refines
    (bytes : List UInt8)
    (e : Hash32)
    (xs : List Nat)
    (hlayout : decodeEntries bytes = some xs)
    (hsorted : Asc xs)
    (hsize : FitsUsize bytes.length) :
    runRustPlace bytes e =
      .ok (encodeResult (place xs (decodeBE e)))
```

The intended definitions are:

| Name | Meaning |
|---|---|
| decodeEntries | Decode complete consecutive 32-byte entries. |
| decodeBE | Interpret a 32-byte entry as a big-endian natural number. |
| encodeResult | Preserve both the result constructor and its index. |
| runRustPlace | The extracted Rust computation, retaining possible execution failure. |
| FitsUsize | The bounds required by the target's machine arithmetic. |

The outer .ok is significant. It requires successful execution of the extracted computation, including absence of panic or arithmetic failure. An ordinary Rust Err(index) remains a successful execution with an insertion position.

#### Subsequent refinement targets

- merge_refines — exact decoded contents, updated count, preserved header fields and untouched bytes outside the intended writes.
- accepts_refines — agreement between concrete validation and the abstract acceptance predicate under explicit representation invariants.
- record_refines — agreement on rejection, accepted state transitions and emitted record information.
- step_refines — composition with the existing step_same theorem.

I would keep the generated verification project separate from the current core-only Lean project initially. This preserves the existing dependency boundary while allowing the extraction toolchain to introduce its required libraries.

Scope limitation: this route would establish a link relative to the extraction semantics and explicitly modeled external functions. Verification of the deployed Solana binary, compiler correctness and runtime behavior would remain separate obligations.

### 5. Catalogue — is #sender fair?

Mostly yes. I would revise two sentences.

The final paragraph accurately preserves the central qualification of the original review concerning faithful execution and named hypotheses. The attribution of the proposed theorem is also consistent with the archived review. *[WEN+1]*

#### Change 1 — adversary scope

Original:

So the theorems already allow an adversary who can act as any Solana account, one who has broken Ed25519 for example.

Suggested replacement:

The model permits arbitrary sender identifiers without requiring transaction-level authentication. This includes the sender-selection capability that a compromise of Ed25519 could provide, subject to the modelled transition rules.

The distinction matters because arbitrary sender selection is only one capability associated with compromised transaction authentication.

#### Change 2 — cryptographic assumptions

Original:

It needs no cryptography.

Suggested replacement:

The theorem requires no cryptographic security assumptions. Signature verification and hashing are abstract operations whose results the transition rule checks.

This is the more precise formulation. quantum_sender still invokes w.H, w.D and w.verify. Its conclusion remains valid without assuming collision resistance or signature unforgeability.

I would also make successful acceptance explicit in the introductory description of quantum_sender, as the catalogue's individual theorem-table entry already does. *[WEN]*

### Final assessment

| Question | Verdict |
|---|---|
| Original proposal preserved? | Yes, unchanged. |
| Add mint, algorithm and epoch? | Yes. |
| Frame already supplied by step_cases alone? | No. |
| Chronology possible without new Lean axioms? | Yes, with a time-indexed authenticity hypothesis. |
| Preferred refinement route | Charon → Aeneas → Lean. |
| Catalogue faithful to the review? | Yes, subject to the wording corrections above. |

The strongest defensible summary of the new result is:

For every reachable state and every sender identifier, an accepted record step preserves registry-wide proof uniqueness and produces a record whose specified sender, registry and batch agree with the instruction and whose signature verification succeeds under the modelled rule. This result requires no assumption about the security of transaction-level sender authentication.

## Our questions, the second round (in short)
1. Read the proof of `quantum_sender`: is the statement the one proposed, and would you add the mint and the epoch?
2. A frame: does an accepted record for registry `a` leave every other account `b` as it was, and is that already in `step_cases`?
3. Chronology: `Signed` has no time in it. What is the smallest change that says a record was signed before it was recorded?
4. Which route would join the Rust code and the Lean model, and which lemma comes before the others?
5. Is the section `#sender` of the page of the theorems fair to the first answer? Which sentence would you change?

---
Copied word for word from the saved page of the conversation; marks such as *[GitHub]* stand where the page showed a link to its source. The words of the answer are those of its writer. WEN · nothing to trust, everything to check.
