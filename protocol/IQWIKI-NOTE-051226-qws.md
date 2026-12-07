# Note: how P = BQP and Quantum Wen Save connect — a primary engineering description, a plain-words version, and the IQ.wiki paragraph

Version 2 · 07.12.2026 · Wen Almanac · basis: the QWS page (`lab/qws.html`, Tabs 3, 4.4, 4.5, 4.8, 4.9, 8 and the FAQ), the post "QWS v3: the edges and the live WEN mint" (`#live-bqp`), the Rust program and its tests (`lab/code/qws-rs/`), protocol §149–§190.
Version 1 (05.12.2026) held only the short IQ.wiki paragraph; it is kept, updated, in Part C.
Published on the site as QWS Tab 4.11 (`lab/qws.html#pbqp`, also in Italian, Chinese and Korean), with nine square cards (`wen-media-f/qws/pbqp-01…09`).

Licence: text CC BY 4.0, code Apache-2.0. Every number here is on the QWS page, where a test on every pull request keeps it equal to its source file. No prices, no forecasts, nobody named.

Contents
- Part A · Primary engineering description (for builders and reviewers)
- Part B · The same in plain words (for everyone)
- Part C · For IQ.wiki: the short, sourced paragraph and how to submit it

---

# Part A · Primary engineering description

## A1. The question, stated precisely

The usual question is "when will a quantum computer break Solana?". It asks for a date, and a date is a forecast. QWS asks a sharper question, first raised in the public conversation and quoted without a name on our post (`#live-bqp`):

> What if P = BQP?

P is the class of problems an ordinary computer can decide in polynomial time. BQP is the same for a quantum computer, with bounded error. P = BQP would mean that anything a quantum computer can do efficiently, an ordinary computer can also do efficiently.

What follows from it, in the form the source put it: P = BQP breaks no widely believed post-quantum assumption (learning with errors, the polynomial hierarchy, P ≠ NP, the exponential time hypothesis all survive). It collapses only "abelian cryptomania": the schemes whose hardness rests on structure in abelian groups — factoring (RSA), discrete logarithms (Diffie–Hellman) and elliptic curves (ECC) — the same family Shor's algorithm attacks. Lattices and hash functions are untouched.

**Basis of our attention** (a condition, not a forecast; we do not estimate the probability of P = BQP):

1. P. W. Shor, *Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer* (1994; SIAM journal version 1997) — https://arxiv.org/abs/quant-ph/9508027
2. J. Proos, C. Zalka, *Shor's discrete logarithm quantum algorithm for elliptic curves* (2003) — https://arxiv.org/abs/quant-ph/0301141
3. M. Roetteler, M. Naehrig, K. Svore, K. Lauter, *Quantum Resource Estimates for Computing Elliptic Curve Discrete Logarithms* (ASIACRYPT 2017) — https://eprint.iacr.org/2017/598

Together: discrete logarithms on elliptic curves are in BQP; so if P = BQP, they are in P. The post "Not a Theory, a Theorem" sets this out with an animated curve.

QWS does not judge whether P = BQP is likely. That is a question for complexity theorists. QWS uses it as a **stress test**: the strongest version of "the curves fall", arriving with no quantum machine and no warning.

## A2. The threat model: one parameter, not a date

QWS models every attack on a public-key scheme with a single parameter:

- `T_attack` — the time needed to derive a private key from a visible public key.

Three different worlds change only this one number:

| World | How the private key is derived | `T_attack` for elliptic curves |
| --- | --- | --- |
| Today | No public attack on any 256-bit curve | Out of reach |
| A large, error-corrected quantum computer | Shor's algorithm | Short, from the day such a machine exists |
| P = BQP, or a classical weakness in 256-bit curves | An ordinary computer | Short, possibly with no warning |

The design rule that follows: **nothing in QWS depends on how a key gets weaker.** A quantum computer and a classical shortcut lead to the same steps; only the priority changes (Tab 4.9). So the model never needed a quantum date, and the P = BQP question does not change its design — it confirms it.

The second quantity is exposure:

- `T_exposed` — how long a public key has been visible to an attacker before it is no longer useful to them.

A key is at risk when `T_exposed ≥ T_attack`. Since `T_attack` is unknown, the only lever anyone controls is `T_exposed` (Tab 4.8, "security measured in time").

## A3. The layer map: what each part rests on, and what happens to it if P = BQP

This is the core of the connection. Each row names a part of WEN or QWS, the primitive under it, its fate in a P = BQP world, and the test that keeps the claim honest.

| Layer | Primitive under it | If P = BQP | What QWS does about it | Guarded by |
| --- | --- | --- | --- | --- |
| **WEN's fixed facts**: no mint authority, no freeze authority, the original SPL Token program | **No key at all** | **Untouched in any world** | CheckWen reads the 82 bytes of the mint and refuses on any breach: address, owner program, mint and freeze authority | LiteSVM check 28 on the live mint; the page test decodes the pinned snapshot (82 bytes, initialised, 5 decimals) |
| **Holders' wallets** | Ed25519 (a Solana address *is* its public key, visible from the first deposit) | **Falls** | Plain guidance: protect your own key; when your wallet offers a post-quantum recovery key, set it up yourself; never approve a "migration" | The FAQ (9 questions) and Tab 4.8 |
| **Solana's recovery-key schemes** (target March 31, 2027) | ML-DSA-44 and Falcon-512 (lattices), SLH-DSA-128s (hashes) | **All three stand** | Real sizes measured and laid against the transaction budget (A4) | `pqc-real-libs.test.mjs`, `pqc-size-budget.mjs` |
| **QWS-001 nullifier** ("a proof used once") | SHA-256, through Solana's SHA-256 system call | **Stands** | A repeat is refused by name; a full register refuses new proofs and still refuses old ones | Checks 17–18: `FULL` (0x2), then `REPLAY` (0x1) |
| **One-time key behind a hash** (Winternitz-style) | Hash function; the key is shown only when spent | **Stands**, if never reused | Exposure shrinks from "years" to "until finality" | Tab 4.8; reuse is the one forbidden act |
| **QWS-002 threshold** (t of n, public window, veto) | Approvals are Ed25519 signatures today | **Weakens** | The window and the veto give time to notice, but if the signers' own keys are weak, the threshold protects less | Checks 21–23: one slot early refused, a veto at the exact slot refused, finalize at the exact slot accepted |

Read down the "If P = BQP" column: everything that holds value or enforces a rule in QWS sits on hashes, lattices or no key at all — except the approvals in QWS-002, which is named as the one weak point rather than hidden.

## A4. The size budget: can the surviving schemes actually be used?

Surviving in theory is not enough; a signature must fit in a transaction. Sizes measured with a real library (Tab 4.4, 4.5):

| Scheme | Family | Public key | Signature | Fits |
| --- | --- | --- | --- | --- |
| Falcon-512 | Lattice | 897 bytes | 666 bytes (padded upper bound; compressed signatures vary) | Signature alone fits a classic 1,232-byte transaction; with its key, only the 4,096-byte v1 format |
| ML-DSA-44 | Lattice | 1,312 bytes | 2,420 bytes | Only in the v1 format, key included |
| SLH-DSA-128s | Hash | 32 bytes | 7,856 bytes | No single transaction |

Why Falcon's figure is 666: 1 header byte + 40 bytes of nonce + 625 bytes of compressed signature body, padded to a fixed length so every signature has the same size.

Engineering consequence: the scheme that is safest on the weakest assumptions (SLH-DSA, hashes only) is the one that fits least. That is why QWS keeps its own on-chain logic on SHA-256 (cheap and small) and leaves signature schemes to Solana's recovery-key program.

## A5. Cost on-chain (compute units, build 3)

| Instruction | Compute units |
| --- | --- |
| UseProof (QWS-001, SHA-256 system call) | 1,813 (was 22,195 with software SHA-256: −91.8%) |
| Propose (QWS-002) | 2,867 |
| Veto | 1,412 |
| Finalize | 1,149 |
| Refused Finalize | 930 |

Program size: 37,648 bytes. Run fingerprint of build 3: `e372782170789de299357c1bb57ba921912362a8710cd9d2aed11767d42f295d`, where fingerprint = SHA-256 of the report's program bytes and every row. The same build on another machine should print the same fingerprint.

## A6. The verification chain

| Step | Status |
| --- | --- |
| 43 Rust checks (24 core, 6 fuzz, 6 host, 7 SPL layout) | Pass |
| LiteSVM, the Solana virtual machine run locally | 30 of 30, including the live WEN mint |
| Fuzzing (seeded; 100,000 random states per build) | Pass; it found and closed one real bug (a threshold flag byte of 2–255 read as "none") |
| Page test (`qws-claims.test.mjs`) on every pull request | 13 of 13: every number on the page equals its source file; forbidden claims are refused |
| Devnet from an empty wallet (pass criteria A1–C4, `#gate-devnet`) | **Not run yet.** The page test refuses "passed" without a devnet log in which every check passed |
| Second machine reproduces the fingerprint | Invited, not done |
| Outside audit | Not done |

## A7. Invariants (the rules the design keeps in any world)

1. **No key behind the facts.** Nothing QWS adds may give anyone a power over WEN: no mint, no freeze, no upgrade of the mint.
2. **Attack time is a parameter.** Never a date, never a forecast.
3. **Shrink exposure, do not promise secrecy.** One-time keys, used once, shown only until finality.
4. **Rules are fixed before the moment.** A proof used once; changes only through a public window with a veto.
5. **Number + source + test.** A number appears on the page only if a file holds it and a test compares the two.
6. **Name the weak point.** QWS-002 approvals rest on Ed25519 today; that is written on the page, not hidden.

## A8. The honest limit

- QWS is an open draft: not audited, not deployed, not a product, not a standard.
- It does not judge whether P = BQP is likely, and it makes no forecast of when any attack becomes practical.
- It does not know what any regulator will require, and does not claim that anyone uses or will use its templates.
- Open engineering question: moving QWS-002 approvals off Ed25519 depends on what Solana offers for post-quantum signature verification on-chain; until then the window and the veto are the mitigation.

---

# Part B · The same in plain words

**A question better than "when".** People ask when a quantum computer will break crypto. Nobody knows, and we do not guess. We asked a harder question instead: what if ordinary computers could one day do everything a quantum computer can? Scientists write this as "P = BQP". We do not say it will happen. We use it as the worst case, to see what would still stand.

**What would fall.** The kind of locks that Solana, Bitcoin and many banks use for signatures today — elliptic curves — would fall, and with no warning, because no special machine would be needed.

**What would stand.** Locks built on hashes (like SHA-256) and on lattices would still stand. All three new lock types Solana chose for its post-quantum plan belong to this group.

**What cannot fall at all: a door that does not exist.** WEN has no mint key and no freeze key. Nobody can print more WEN or lock anyone's WEN — not a team, not a thief, not a quantum computer — because there is no key to steal. In every possible world, these facts stay the same. You can check them on the chain yourself.

**What you protect is your own key.** Your wallet address is also your public key, so it is visible for as long as you hold funds there. That is the real risk, and it is yours to manage, calmly: when your wallet offers a post-quantum recovery key, set it up there yourself. Never share a seed phrase. Never approve a "migration" for anyone — WEN has nothing to migrate, and urgent messages are a known scam pattern.

**What Quantum Wen Save adds.** Two small rules, written as code and tested:
- *A proof can be used only once* (QWS-001). It rests on SHA-256, so it stands even in the worst case.
- *Rules cannot change quietly* (QWS-002): several people must agree, everyone sees the change in advance, and anyone on the list can stop it. Its one weak spot today is that the approvals use the old kind of signature; we say so openly.

**Why time matters more than secrecy.** An attacker needs two things: your public key and time. A key that is visible for years gives them years. A one-time key, shown only for the few seconds until a transfer is final and never used again, gives them almost nothing.

**How we keep ourselves honest.** Every number on the page is checked by a test against its source file, every time anything changes. The test also refuses words like "passed" for steps we have not finished. The next step — a run on Solana's test network from an empty wallet — has its pass rules written before the run, so they cannot be bent to fit the result.

**In one sentence.** If the curves ever fall, by quantum computer or by a shortcut nobody saw coming, WEN's facts stay put because there is no key behind them, QWS's rules stay put because they rest on hashes, and the only thing anyone has to do is protect their own key — calmly, in their own wallet, when their wallet offers the way.

---

# Part C · For IQ.wiki: the short, sourced paragraph

## Why

On December 3, 2026 Solana set March 31, 2027 as the target for post-quantum asset security on mainnet. Readers of the WEN page will ask what this means for WEN. The honest answer is short and checkable on-chain: the token itself has no mint authority and no freeze authority, so no key stands behind those facts and nothing has to be migrated; what each holder protects is their own key. An open community model, Quantum Wen Save, documents this with tests, including the worst case in which elliptic curves fall with no quantum computer at all.

## How to submit (owner)

1. Sign in to iq.wiki with your own wallet (only the owner signs; keys and seed phrases are entered nowhere except your own wallet).
2. Open https://iq.wiki/wiki/wen → **Edit**.
3. Add the paragraph below at the end of the main text (or under an existing "Technology"/"Tokenomics" heading if there is one). Add the references in the editor's citation field, one per sentence marked [n].
4. Put the edit summary below into "Edit summary". Publish (their confirmation: IPFS + Polygon).
5. Tell me when it is live; I add it to `sources.html` and the QWS log.

Neutral tone only: no prices, no forecasts, no "best", no calls to action. If the editors prefer, drop the last sentence (the link to the model) and keep only the on-chain facts and the Solana date.

## Paragraph to add (EN)

**Post-quantum outlook.** On December 3, 2026 the Solana Foundation announced March 31, 2027 as the target for post-quantum asset security on Solana mainnet, through a recovery-key program in which holders can pre-register a key under Falcon-512, ML-DSA-44 or SLH-DSA-128s; it stated that no action is needed by holders at that time [1]. The WEN token is a classic SPL Token mint whose mint authority and freeze authority are both revoked, so its supply cannot be increased and holders cannot be frozen, regardless of the signature scheme used by the network [2]. Any change of cryptography therefore concerns holders' own wallet keys rather than the token, and a token with no authorities cannot be "migrated" on a holder's behalf [1][2]. An open community model, Quantum Wen Save, published in December 2026, reads these facts from the chain, tests related designs in a local Solana virtual machine, and also considers the case in which elliptic-curve signatures become breakable without a quantum computer; it describes itself as an unaudited draft [3].

**References**
1. Solana Foundation, "Solana is going post-quantum" — https://solana.com/news/solana-is-going-post-quantum
2. The WEN mint on Solana (owner program, supply, decimals, mint and freeze authority) — https://solscan.io/token/WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk
3. Quantum Wen Save (open model, English; also in Italian, Chinese and Korean) — https://wen-watt.github.io/lab/qws.html

**Edit summary (EN):**
> Added a short, sourced paragraph on Solana's March 31, 2027 post-quantum target and what it means for WEN: mint and freeze authorities are revoked on-chain, so no key stands behind the token's supply; holders protect their own wallet keys. One reference to an open, unaudited community model that tests this.

## What not to add to the wiki

- No numbers from our tests (43 checks, 30/30, compute units): they belong on our page, where a test keeps them current, not in a wiki that cannot run that test. Parts A and B of this note are for our own maps and readers, not for the wiki.
- No claim about the likelihood of P = BQP, and no wording that suggests curves are broken today.
- No supply figure: it changes with every burn; the Solscan reference shows the current value.
- No claim that Solana, Jupiter or any framework uses QWS.
- No links to our posts inside the paragraph; one reference to the model is enough.
