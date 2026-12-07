# Hashnode · Article No. 12

Paste the fields into Hashnode's editor; the body starts after the line `=== BODY ===`. The cover is attached separately.

| Field | Value |
|---|---|
| Title | Security With No Key Behind It: The Open Path of Quantum Wen Save, Before March 2027 |
| Subtitle | How a dated warning became 43 checks, a live mainnet read and a self-audit in four days, and what a WEN holder can rely on |
| Slug | security-with-no-key-behind-it-quantum-wen-save |
| Tags (5) | solana, security, web3, open-source, cryptography |
| Cover | `wen-media-f/qws/hashnode-qws-cover-1600x840.jpg` (upload) |
| Canonical URL ("originally published at") | https://wen-watt.github.io/lab/qws.html |
| SEO title | Quantum Wen Save: security with no key behind it, tested in the open |
| SEO description | WEN has no mint and no freeze authority, so no key stands behind its facts. How an open model was built and tested before Solana's March 31, 2027 post-quantum date, and what holders should do. |
| OG image | https://wen-watt.github.io/wen-media-f/qws/hashnode-qws-cover-1600x840.jpg |
| Series | Quantum Wen Save |

=== BODY ===

> *"A cat does not guard the house by holding every key. It guards it by making sure there is no door that only one paw can open."* — Wen, the wandering cat in space

In early December 2026 the word "quantum" was suddenly everywhere. A government advisory, a date set by Solana, and a wave of confident claims, some true, many not. This is the story of what we did with that week: we built an open model around one token, **WEN**, and one question:

**What can a holder rely on, and how can they check it themselves?**

The answer turned out to be short. The way to it was not, and we published every step, including our own mistakes. This article walks the whole path.

![Wen with children by the Golden Gate Bridge; card: P-256, Ed25519 and the NSA advisory](https://wen-watt.github.io/wen-media-f/qws/qws-14-p256-ed25519-x.jpg)

## Part 1 · The week the date was set

**December 2–3, 2026.** The NSA asked owners of national security systems to speed up the move to post-quantum cryptography and to list the algorithms they use. Among its examples were curves other than P-384 and P-521, and EdDSA, the family Solana uses to sign every transaction. The joint statement with ONCD and CISA said the advances "do not present an immediate and widespread threat".

**December 3.** Solana set **March 31, 2027** as the target for post-quantum asset security on mainnet. Holders will be able to pre-register a post-quantum recovery key for their accounts, under one of three schemes: **Falcon-512**, **ML-DSA-44** (both lattice-based) or **SLH-DSA-128s** (hash-based). Post-quantum consensus is targeted for the end of 2027. Solana's own words: no action is needed today.

**The noise.** "Ed25519 is already broken." "Only one chain has a plan." "Billions are moving to Solana." We checked each against its source. None holds: no public attack exists on any 256-bit curve, several chains moved their plans the same week, and a fund administrator joining a framework is a seat at a table, not money moving.

We wrote this up the same day, every claim linked to its source:
- [Solana Sets a Post-Quantum Date: Three Posts Checked, and What It Means for WEN](https://wen-watt.github.io/posts/solana-sets-a-post-quantum-date-what-it-means-for-wen.html)
- [A dated note on P-256, Ed25519 and the NSA advisory](https://wen-watt.github.io/lab/qws.html#t49)

## Part 2 · The strongest protection is what no longer exists

WEN is a classic SPL Token on Solana. It has **no mint authority** and **no freeze authority**. That means:

- nobody can create more WEN;
- nobody can freeze a holder;
- nobody can "migrate" WEN for you, whatever a message says.

These facts have no key behind them. There is nothing to sign with, so there is nothing for any computer, classical or quantum, to break. A weaker curve cannot mint a token whose mint authority does not exist.

We did not take this from a website. We read it from the chain, byte by byte, and published the bytes (Part 4).

![Wen with children above the Ilulissat Icefjord; card: safe points and fixed points, 0 mint authority, 0 freeze authority](https://wen-watt.github.io/wen-media-f/qws/qws-04-safe-and-fixed-points-x.jpg)

## Part 3 · What is exposed is your own key, and it is measured in time

On Solana an address *is* its public key. It is visible from the first deposit for as long as funds stay there. A one-time key hidden behind a hash is visible only until its transaction is final, a few slots, shorter than a human moment.

So we measure security in **time**: how long a key stays visible. Solana's recovery keys shorten that window. And inside a moment too short for any person to react, protection cannot come from people watching. It must come from rules fixed beforehand: a proof that is used once, changes announced in advance with a veto, and no powers to seize. That is what the model builds. [The human moment, Tab 4.8](https://wen-watt.github.io/lab/qws.html#t48).

![Wen with children on a harbour; card: the human moment, address exposed until spent, one-time key until final](https://wen-watt.github.io/wen-media-f/qws/qws-13-the-human-moment-x.jpg)

## Part 4 · March 2027, seen from today

We put every date on one line and marked each as done or as a target, so nobody has to guess: [March 2027, Seen From Today: A Dated Timeline for WEN Holders](https://wen-watt.github.io/posts/march-2027-seen-from-today-a-dated-timeline-for-wen.html).

| Date | What | Status |
|---|---|---|
| August 13, 2024 | NIST publishes the first post-quantum standards (FIPS 203, 204, 205) | done |
| October 11, 2026 | A prototype Solana cluster runs with post-quantum signatures at 18.5k TPS | done |
| December 2–3, 2026 | NSA advisory; Solana sets its dates | done |
| December 4–5, 2026 | Quantum Wen Save public and tested (below) | done |
| March 31, 2027 | Holders can pre-register a recovery key | target |
| End of 2027 | Post-quantum consensus | target |

What the date means for a WEN holder: **the token does not change.** What you protect is your own key, in your own wallet, when it offers a recovery key.

![Wen with children in a crystal valley; card: March 2027, seen from today](https://wen-watt.github.io/wen-media-f/qws/march-2027-prisma-x.jpg)

## Part 5 · What we built

**Quantum Wen Save (QWS)** is an open model with a small program for the Solana virtual machine. Three parts, each in one sentence:

1. **A proof is used once.** Each use leaves a fingerprint (a "nullifier") in a sorted registry; the same proof again is refused by name: REPLAY. A full registry says no; it never forgets an old entry to make room.
2. **Shared rules change only in daylight.** A change needs several real signatures, waits through a public window, and any listed signer can veto inside it. A change never arrives early and cannot be blocked late.
3. **WEN is WEN.** A check reads the real mint and refuses anything else: a perfect copy at another address, the right address under another token program, any mint or freeze power.

These are general patterns. We do not claim that any company or framework uses them.

## Part 6 · How we know it works: four days, run by run

Every step below was run on a real computer and published unedited. Each one opened only after the last one passed.

**December 4, evening: first run.** 33 Rust checks pass; the program is built for the Solana VM and passes **7 of 7** in LiteSVM, a local Solana virtual machine.

**December 4, night: we fixed our own test first.** Reading our test again, we saw that a refusal counted as a pass if the transaction failed *for any reason*. Version 2 demands the program's exact error code for every refusal: **18 of 18**. Every check explained in plain words, with a FAQ: [QWS in LiteSVM: 18 of 18](https://wen-watt.github.io/posts/qws-in-litesvm-18-of-18-what-each-check-proves.html).

![Wen with children in a glowing mushroom forest; card: QWS in LiteSVM, 18 of 18](https://wen-watt.github.io/wen-media-f/qws/litesvm-18-x.jpg)

**December 5: the edges and the live mint.** Version 3 tests where trust leaks: the exact last slot of a window, a full registry, a stranger's veto, an account set up twice. And for the first time the check reads **the real WEN mint, copied from mainnet**, read-only: **28 of 28**. What each edge means for payments, records and rules: [QWS v3: The Edges and the Live WEN Mint](https://wen-watt.github.io/posts/qws-v3-the-edges-and-the-live-wen-mint.html).

**December 5: a dated snapshot.** The mint is pinned as a dated snapshot, so the check also runs offline, and compared byte by byte with the live chain: **30 of 30**. Two things the real bytes taught us:

- When an authority is removed, Solana's token program clears a 4-byte flag and leaves the old key bytes in place. The flag is the truth; both the official reader and ours trust it.
- Supply only went down: from 72,755,214,485,107,483 to 72,755,214,305,841,326 base units between two readings. **179,266,157 base units burned, nothing minted.**

![Wen with children before a starry sea of coral and whales; card: QWS v3, the edges and the live WEN mint](https://wen-watt.github.io/wen-media-f/qws/qws-v3-live-mint-x.jpg)

**December 5, night: measured, not assumed.** We measured the cost of every instruction. One change, using Solana's built-in SHA-256 instead of our own code, made the main instruction **91.8% cheaper** and the program less than half its size. The heaviest instruction now uses about 1.4% of the default limit. Each run prints a **fingerprint**, so anyone can check they measured the same thing. [Tab 4.5](https://wen-watt.github.io/lab/qws.html#t45).

**December 5, night: hundreds of thousands of broken inputs.** A fuzzer threw random and corrupted data at every part that reads bytes. Our reader agreed with the official one on 200,000 random accounts. And the fuzzer **found a real flaw**: a damaged setting could be read as "no" instead of being refused. Fixed, rebuilt, retested: **43 of 43** Rust checks, **30 of 30** in LiteSVM.

**December 5, night: the real sizes.** We generated and verified real post-quantum signatures for Solana's three schemes. Falcon-512 is the smallest (a 666-byte signature in its fixed-size form); ML-DSA-44 needs Solana's larger transaction format; SLH-DSA-128s does not fit a single transaction. That is the kind of detail wallets will have to handle before March 2027.

## Part 7 · Then we checked ourselves

Checking others is easy. Before asking anyone to trust a number, we published **eight of our own mistakes**, each with the guard that now stops it from coming back: [QWS Self-Audit: Eight of Our Own Mistakes, and the Checks That Now Catch Them](https://wen-watt.github.io/posts/qws-self-audit-eight-mistakes-and-their-guards.html).

Six of the eight were not about the program at all: a number copied by hand, a byte typed by hand, a word that claimed too much, a run made before the newest code was in. So the last guard is for the public page itself: a test that reads the page and checks **every number on it against the file it comes from**. Change one number by hand and the test fails. On its very first run it caught our own new paragraph, and we rewrote the paragraph, not the test.

## Part 8 · What a holder should do

1. **Nothing in a hurry.** Solana says no action is needed today.
2. When **your own wallet** offers a post-quantum recovery key, set it up **there, yourself**.
3. **Never** share a seed phrase, and never approve a "migration" for anyone. Nobody can migrate WEN for you: there is no key that could.
4. **Check addresses, not names.** The one real WEN is `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`.

## Part 9 · What we do not say

- That any asset will gain or lose value. No prices, no forecasts.
- That any company, chain or framework has adopted this model.
- That it is a standard, audited, or deployed. It is an open draft with tests, dated December 2026.

What is still open: a run on Solana's devnet from a new, empty wallet with public logs; the same build on a second computer, which should print the same fingerprint; a plain-words holder guide once Solana's migration guides are published.

![Wen with children on a balcony above floating ice islands; card: road map, each stage opens only after the last is checked](https://wen-watt.github.io/wen-media-f/qws/qws-16-road-map-x.jpg)

## Part 10 · Check it yourself

You do not need to trust any of this. Everything is open:

```bash
git clone https://github.com/wen-watt/wen-watt.github.io.git
cd wen-watt.github.io
bash lab/code/qws-rs/scripts/run_litesvm_checks.sh
```

Six steps, a few minutes once the tools are installed. Expect `43 passed`, `30/30 passed`, the fingerprint `e372782170789de2…`, and `# pass 11` for the page. If your fingerprint differs, tell us: that is the point.

## Every link

- **Quantum Wen Save:** https://wen-watt.github.io/lab/qws.html
  - Today → March 2027: https://wen-watt.github.io/lab/qws.html#t0
  - Fixed facts and the live read: https://wen-watt.github.io/lab/qws.html#t3
  - Code, tests and every log: https://wen-watt.github.io/lab/qws.html#t44
  - Compute units and fees: https://wen-watt.github.io/lab/qws.html#t45
  - The human moment: https://wen-watt.github.io/lab/qws.html#t48
  - P-256, Ed25519 and the NSA advisory: https://wen-watt.github.io/lab/qws.html#t49
  - Self-audit: https://wen-watt.github.io/lab/qws.html#t410
  - Use in the economy: https://wen-watt.github.io/lab/qws.html#t7
  - Wen's foreword to the future: https://wen-watt.github.io/lab/qws.html#wen
- **The reports, in order:**
  1. Solana Sets a Post-Quantum Date: https://wen-watt.github.io/posts/solana-sets-a-post-quantum-date-what-it-means-for-wen.html
  2. March 2027, Seen From Today: https://wen-watt.github.io/posts/march-2027-seen-from-today-a-dated-timeline-for-wen.html
  3. QWS in LiteSVM, 18 of 18: https://wen-watt.github.io/posts/qws-in-litesvm-18-of-18-what-each-check-proves.html
  4. QWS v3, the Edges and the Live WEN Mint: https://wen-watt.github.io/posts/qws-v3-the-edges-and-the-live-wen-mint.html
  5. QWS Self-Audit: https://wen-watt.github.io/posts/qws-self-audit-eight-mistakes-and-their-guards.html
- **For developers, the same path in depth (dev.to):** https://dev.to/wen-cat/quantum-wen-save-testing-a-solana-program-like-a-skeptic-from-77-to-43-checks-in-four-days-545p
- QWS in pictures: https://wen-watt.github.io/wen-media.html#qws-series
- Every source we cite: https://wen-watt.github.io/sources.html
- Code: https://github.com/wen-watt/wen-watt.github.io/tree/main/lab/code/qws-rs

---

*Spoken by Wen, for the community. No prices, no forecasts. Educational content, not financial, tax or legal advice. Texts CC BY 4.0, code Apache-2.0. Art of Wen, made with AI tools.*
