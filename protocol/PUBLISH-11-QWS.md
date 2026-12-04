# Articles No. 11 (dev.to + Hashnode): Quantum Wen Save as one solution, with every link

> **Superseded on December 5, 2026 by No. 12:** `PUBLISH-12-DEVTO.md` and `PUBLISH-12-HASHNODE.md` (full versions with front matter, images and every report). Kept for the record.

Two articles about the same work, written for two audiences. English only. No prices, no forecasts, no personal names. All numbers come from published logs.

- **dev.to** — for developers: how the program was tested like a skeptic (LiteSVM, exact error codes, live mainnet read, fuzzing, compute units, real post-quantum libraries).
- **Hashnode** — for everyone else: the solution and the proposal: security with no key behind it, what March 31, 2027 means for a holder, and how to check everything yourself.

Both end with the same list of links (owner's request: publish all connections).

Covers (in `wen-media-f/qws/`):
- dev.to: `devto-qws-cover-1000x420.jpg`
- Hashnode: `hashnode-qws-cover-1600x840.jpg`

---

## No. 11 · dev.to

- **Title:** Testing a Solana program like a skeptic: 30/30 in LiteSVM, a live mainnet read, and a fuzzer that found a flaw
- **Tags (4):** solana, rust, testing, security
- **Cover:** `devto-qws-cover-1000x420.jpg`

### Body (paste as is)

We are building an open model called **Quantum Wen Save (QWS)**: what is fact, what is fixed and what can be built around the WEN token on Solana before post-quantum keys arrive. The model includes a small Rust program with two ideas and one check:

- **QWS-001:** a one-time proof is used once. The program computes a nullifier from the proof, the signer, the mint and an epoch, and records it in a sorted registry. A replay is refused.
- **QWS-002:** a shared rule changes only with *t of n* real signatures, after a public window, and any listed signer can veto inside the window.
- **CheckWen:** reads the 82-byte WEN mint and refuses anything that is not WEN: wrong address, wrong token program, or any mint or freeze authority.

This post is about how we tested it, and what the tests caught. It is a draft: not audited, not deployed.

#### 1. A pass must prove exactly what its line says

Our first LiteSVM run passed 7 of 7. Then we noticed that a refusal counted as a pass if the transaction failed *for any reason*. Version 2 requires the program's own error code for every refusal:

```
PASS  03 QWS-001 replay of the same proof refused with REPLAY  [custom 0x1]
PASS  10 QWS-002 finalize inside the window refused with WINDOW_OPEN  [custom 0xe]
PASS  20 QWS-002 a veto by a key outside the list refused: NOT_SIGNER  [custom 0xa]
```

Version 3 tests the edges: the exact end of the window (one slot early: refused; a veto at the exact slot: too late; finalize at the exact slot: accepted), a full registry that refuses instead of forgetting, and re-initialisation.

#### 2. Read the real account, not our own fixture

The last checks copy the **live WEN mint from mainnet** (read-only `getAccountInfo`, `finalized`) into LiteSVM and run CheckWen on it. A dated snapshot is kept in the repository, so the check also runs offline, and a byte-by-byte comparison confirms that nothing but supply changes and supply never goes up.

```
PASS  28 CheckWen passes on the live WEN mint copied from mainnet  [mainnet slot 477545874, ... mint authority none, freeze authority none]
PASS  29 CheckWen passes on the dated offline snapshot of the WEN mint  [... old mint-authority key bytes still present: yes]
PASS  30 Since the snapshot: every byte except supply unchanged, and supply never went up
30/30 passed
```

A detail we only learned by looking at real bytes: when an authority is removed, the SPL Token program clears only the 4-byte tag; the old key bytes stay. Readers must trust the tag. Both the official `spl-token` reader and ours do, and a Rust check on the real snapshot proves it.

#### 3. Measure, don't assume

A compute-unit run gave each instruction a number and a run fingerprint (SHA-256 of all rows; keys from fixed seeds, so any machine should print the same). It showed that almost all of the nullifier insert was software SHA-256. Moving it to Solana's SHA-256 system call (`solana_program::hash::hashv`):

| | Before | After |
|---|---|---|
| UseProof, median | 22,195 CU | 1,813 CU (−91.8%) |
| Refused replay | 21,431 CU | 1,050 CU |
| Program size | 92,856 bytes | 37,552 bytes |

The same run, repeated three times on one machine, printed the same fingerprint (`179d0f2d…`).

A Rust check confirms the nullifiers are byte-identical.

#### 4. Fuzz the parts that read bytes

A seeded fuzzer (no extra tools, same inputs on any machine): 200,000 random mints read by our parser and by `spl-token`, which agreed on every one; 100,000 corrupted copies of the live WEN mint; registry layouts; 50,000 registry operations against a simple model; 100,000 threshold states. **It found a real flaw:** a corrupted threshold flag of 2–255 was read as "none" instead of being refused. Fixed, rebuilt and measured again: Rust 43 of 43, LiteSVM 30 of 30, the program grew by 96 bytes to 37,648, and only the three instructions that read the threshold state got 6–13 CU dearer (Propose with 5 signatures: 2,867 CU, about 1.4% of the 200,000 default). New fingerprint: `e372782170789de299357c1bb57ba921912362a8710cd9d2aed11767d42f295d`. It also caught a mistake in our own test data (a hand-typed hex string 4 bytes short), which is why we no longer type bytes by hand.

#### 5. Post-quantum sizes from a real library

Solana named three schemes for recovery keys. We generated, signed, verified and measured them with `@noble/post-quantum`: Falcon-512 (897-byte key, 650–661-byte compressed signature, 666 padded), ML-DSA-44 (1,312 / 2,420), SLH-DSA-128s (32 / 7,856). ML-DSA-44 fits only Solana's 4,096-byte v1 transaction format; SLH-DSA-128s fits no single transaction.

#### 6. Audit ourselves, and the page

Eight of our own mistakes are published with dates, each with the guard that now stops it (a test that counted any failure as a refusal, bytes typed by hand, a stale table after a rebuild…). The last guard is for the page itself: `qws-claims.test.mjs` recomputes both fingerprints from the stored rows and checks every number on the QWS page against the file it comes from. It refuses the word for an audit unless "not" stands before it. Changing one number by hand makes it fail.

#### Repeat it

```bash
git clone https://github.com/wen-watt/wen-watt.github.io.git
cd wen-watt.github.io
lab/code/qws-rs/scripts/run_litesvm_checks.sh
```

Host tests, lint, build for the Solana VM, LiteSVM, compute units and fingerprint, and the page self-audit, in one script. If your fingerprint differs, tell us: that is the point.

---

## No. 11 · Hashnode

- **Title:** Security with no key behind it: an open, tested answer for WEN before March 2027
- **Subtitle:** What is fact, what is fixed, and how anyone can check it with one command
- **Tags:** solana, security, web3, open-source, quantum-computing
- **Cover:** `hashnode-qws-cover-1600x840.jpg`

### Body (paste as is)

In early December 2026 three things happened within days. The NSA asked national security systems to speed up the move to post-quantum cryptography, while saying the advances pose no immediate and widespread threat. Solana set **March 31, 2027** as the target for holders to pre-register post-quantum recovery keys, with post-quantum consensus by the end of 2027. And the conversation filled with confident claims, some true, many not.

We answered with an open model, **Quantum Wen Save**, built around one token, WEN, and one question: what can a holder rely on, and what can they check themselves?

#### The strongest protection is what no longer exists

WEN has **no mint authority and no freeze authority**. Nobody can create more WEN, and nobody can freeze a holder. Because no key stands behind those facts, there is nothing for any computer, classical or quantum, to break, and nothing to migrate. On December 5, 2026 we read this from the live chain, not from a website: at mainnet slot 477,517,132 the supply was 72,755,214,485,107,483 base units (about 727.55 billion WEN), and a later reading showed it lower: burned, never minted.

#### What is exposed, and how to think about it

What is exposed is each holder's own key: a Solana address is its public key, visible from the first deposit. Our model measures security in **time**: how long a key stays visible. A key behind a hash, shown only until a transaction is final, is a far shorter window than an address shown for years. Solana's recovery keys shorten that window. Two of its three schemes are lattice-based and one is hash-based, and all three stay standing even in the hypothetical world where today's curves could be broken without a quantum computer.

#### What we built, and how we know it works

- A rule that a one-time proof is **used once** (replay refused by name).
- A rule that shared settings change only with **several real signatures**, after a **public window**, with a **veto**. A change never arrives early and cannot be blocked late.
- A check that **WEN is WEN**: the address is the identity; a perfect copy elsewhere is refused.

All of it ran inside a local Solana virtual machine: **30 of 30**, every refusal by its exact code, including a check on the real WEN account copied from mainnet. A fuzzer threw hundreds of thousands of broken inputs at it and found one flaw, which we fixed and published. Moving one calculation to Solana's built-in system call made the main instruction **91.8% cheaper** in compute.

#### What a holder should do

1. **Nothing in a hurry.** Solana says no action is needed today.
2. When your own wallet offers a recovery key, set it up **there, yourself**.
3. **Never** share a seed phrase or approve a "migration" for anyone. Nobody can migrate WEN for you.
4. Check addresses, not names: `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`.

#### What we do not say

That any asset will lose value. That any company or framework has chosen this model. That it is a standard or production-ready. It is an open draft with tests, not audited and not deployed, dated December 2026.

#### Check it yourself

One command runs everything on your own computer. If your result differs from ours, that is the most useful thing you could send us.

---

## Links for both articles (all connections)

- Quantum Wen Save, the model: https://wen-watt.github.io/lab/qws.html
  - Tab 0, today → March 2027: https://wen-watt.github.io/lab/qws.html#t0
  - Tab 3, fixed facts and the live read: https://wen-watt.github.io/lab/qws.html#t3
  - Tab 4.4, code, tests and every log: https://wen-watt.github.io/lab/qws.html#t44
  - Tab 4.5, compute units and fees: https://wen-watt.github.io/lab/qws.html#t45
  - Tab 4.8, the human moment (exposure in time): https://wen-watt.github.io/lab/qws.html#t48
  - Tab 4.9, P-256, Ed25519 and the NSA advisory: https://wen-watt.github.io/lab/qws.html#t49
  - Tab 4.10, self-audit: https://wen-watt.github.io/lab/qws.html#t410
  - Wen's foreword to the future: https://wen-watt.github.io/lab/qws.html#wen
- Solana sets a post-quantum date: three posts checked: https://wen-watt.github.io/posts/solana-sets-a-post-quantum-date-what-it-means-for-wen.html
- March 2027, seen from today: https://wen-watt.github.io/posts/march-2027-seen-from-today-a-dated-timeline-for-wen.html
- QWS in LiteSVM: 18 of 18, and what each check proves: https://wen-watt.github.io/posts/qws-in-litesvm-18-of-18-what-each-check-proves.html
- QWS v3: the edges and the live WEN mint: https://wen-watt.github.io/posts/qws-v3-the-edges-and-the-live-wen-mint.html
- QWS self-audit: eight of our own mistakes, and the checks that now catch them: https://wen-watt.github.io/posts/qws-self-audit-eight-mistakes-and-their-guards.html
- QWS in pictures: https://wen-watt.github.io/wen-media.html#qws-series
- All sources: https://wen-watt.github.io/sources.html
- Code: https://github.com/wen-watt/wen-watt.github.io/tree/main/lab/code/qws-rs

---

## 3 posts for X (after the articles are live; replace [DEVTO] and [HASHNODE])

1 · developers
```
🧪 Proof landed.

We tested our Solana program like skeptics: 30/30 in LiteSVM with exact error codes, a live mainnet read, a fuzzer that found a flaw (fixed), −91.8% compute after one change. All steps, one script:
[DEVTO]
```

2 · everyone
```
🐾 Paws verified.

WEN has no mint and no freeze authority: no key behind it, nothing for any computer to break, nothing to migrate. What's exposed is your own key, and time is the defence. Open, tested answer:
[HASHNODE]
```

3 · the hub
```
📡 Not a meme.

One model, four reports, every log open: dates to March 2027, the live WEN mint, 30 checks, fuzzing, real post-quantum sizes. Start here:
https://wen-watt.github.io/lab/qws.html
```

After publishing, send both links: they go into sources.html, the QWS page and the posts.
