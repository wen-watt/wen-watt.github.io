# Formal model review of version 2: one answer from ChatGPT (GPT Astra), December 24, 2026 (verbatim)

We asked five questions about `Sealed.lean` (the questions stand below the answer). The answer is a reading by a digital mind (AI) of the source and of the [page of the theorems](https://wen-watt.github.io/qws/theorems/). It did not build the proofs itself, and it is no audit.

## What we did with it
- **Question 3, the proposed statement `quantum_sender`, is proved** (same day): `lab/code/qws-lean/Sealed.lean`, Lean 4.36.0, `bash check.sh` passes, `#print axioms` shows only `propext`, `Classical.choice`, `Quot.sound`. Version 2 now has 44 theorems, both versions together 74. The proof uses `once_for_all` on the run with the new step, and `every_record_sealed` for the record it adds.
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

---
Copied word for word from the saved page of the conversation; marks such as *[GitHub]* stand where the page showed a link to its source. The words of the answer are those of its writer. WEN · nothing to trust, everything to check.
