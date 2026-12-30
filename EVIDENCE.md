# Evidence: one document

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

**The pair of this document:** [Rights: one document](RIGHTS.md). Every right there has its evidence here. **As data:** [evidence.json](lab/code/qws/evidence.json).

Written on December 29, 2026. It is information, and not legal or financial advice.

## 0. What this is
Information, not advice. Each line states what was proved, measured, dated or assumed, where it lies and how to check it yourself. Nothing here ranks a network, a signature or a project, and nothing here asks you to trust us.

The Wen Almanac tells the story from its sources, the Wen Open Lab builds and checks. The work is non-commercial: we sell nothing, run no ads and no analytics, ask for no money, no wallet and no keys, and publish no prices or forecasts. The licences let anyone build on it, commercially too.

## 1. Where, and who answers
| Address | What it is | Note |
|---|---|---|
| https://wen-watt.github.io/ | The canonical site: the Wen Almanac, the Wen Open Lab and QWS | every change public and dated, since June 29, 2026; source: https://github.com/wen-watt/wen-watt.github.io |
| https://wen-crypto.com/ | The project's own domain: a short gateway in 27 languages that leads to the canonical site | GitHub Pages, CNAME wen-crypto.com, HTTPS enforced; tied to the canonical site by links only; source: https://github.com/wen-watt/wen-crypto |
| https://github.com/wen-watt/qws | The mirror of QWS: code, records of every run, Lean theorems | Apache-2.0; changes go to main directly |
| https://wenwencoin.com/ | Not ours: the site of the WEN token itself | we do not keep it and do not speak for its team |

**Three doors, and one for a weakness:**
| About | Where to write |
|---|---|
| the WEN token itself | [its official account on X, @wenwencoin](https://x.com/wenwencoin) |
| a line of the almanac that is wrong or out of date, or a run of your own | [the issue tracker of the almanac, which collects and checks what is written about Wen](https://github.com/wen-watt/wen-watt.github.io/issues) |
| QWS: build on it, work together, two works look alike, a line does not match its source | [the three issue forms of its repository (rule R7 of the protocol, one door)](https://github.com/wen-watt/qws/issues/new/choose) |
| a weakness in QWS | [private reporting, with no secret in the text](https://github.com/wen-watt/qws/security/advisories/new) |

GitHub tells the maintainers by its own mail, and the answer stays in the open. No personal name and no private address stand behind the project.

**Who answers.** To confirm in the open that the account wen-watt answers, that its maintainers can write to wen-watt/qws and that they control what the two sites serve, ask for a check in an issue: [Project verification](lab/code/PROJECT-VERIFICATION.md), [the form](https://github.com/wen-watt/qws/issues/new?template=4-confirm-who-answers.yml), [the log of checks](lab/code/ACCESS-CHECKS.md). It shows access on the day of the check, not the legal identity of anyone.

## 2. The ground: the licence
What holds for you, the line to copy and who decides stand in [Rights: one document](RIGHTS.md); which licence holds for which file stands in [the licence](LICENSE.md). They are not copied here, so that two texts cannot drift apart. If two texts differ, the licence of the file comes first, then the protocol, then everything else, this document too.

**Name the base, then build on it.** Every use is welcome, commercial too. In an act that cannot be undone, name QWS and its decisions, and the ground, WEN. WEN itself stays free of any condition.

## 3. How to read
| Word | What it means |
|---|---|
| **proved** | a theorem about the model, checked by the kernel of Lean 4 |
| **measured** | a run or a read of the network, with its record in git |
| **dated** | a date fixed by outside witnesses that publish their own numbers |
| **assumed** | taken as it is published (SHA-256, Falcon-512, ML-DSA-44), or a hypothesis named in a theorem (hUnforge) |

1. Keep the word when you pass a claim on: proved, measured, dated or assumed.
2. Mark every line you check as run (you ran it) or read (you read it in a record). They are not the same.
3. Read in this order: lab/code/RESULT.md, the specification QWS-007, the Lean model, the program, the host test, the devnet records and their offline check, the limits.
4. Every document has a border: what it does not prove stands in the same line.

Seven levels of confirmation, from the strongest: the network; the Solana virtual machine; the code; a measurement; the page; the process; you, on your own machine.

## 4. The evidence map
One line for each claim: the word, where it lies, how often it is checked, how to check it yourself, and what it does not prove.

| | Claim | Word | Where | How often | Check it yourself | What it does not prove |
|---|---|---|---|---|---|---|
| 1 | No key can mint or freeze WEN. | **measured**, read from Solana mainnet | [`wen-record.json`](lab/code/qws/wen-record.json) | every day at 04:41 UTC, and the mint again every Monday | [check-wen-record.yml](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-record.yml)<br>[check-wen-mint.yml](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-mint.yml) | That WEN is the only token without keys: others have none either. At its creation the mint had a key for 21 minutes and 45 seconds; it was given up in the transaction that made the whole supply. |
| 2 | The NFT of the poem, the mint, the whole supply and the burn stand in the network with their slots and times. | **measured**, read from Solana mainnet and compared with the record | [`wen-record.json`](lab/code/qws/wen-record.json), [`read-wen-record.mjs`](tools/read-wen-record.mjs) | every day at 04:41 UTC | [check-wen-record.yml](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-record.yml) | The date of the poem comes from the number of a post on X, not from the network. Which rights went with the gift of the poem is not known to us. |
| 3 | Version 2 of QWS runs on Solana devnet, and no key can change its program. | **measured**, read from devnet without a key | [`sealed-on-chain.json`](lab/code/qws-rs/devnet/sealed-on-chain.json), [`on-chain.mjs`](lab/code/qws-rs/devnet/on-chain.mjs) | every Wednesday, in the mirror | [devnet-programs.yml](https://github.com/wen-watt/qws/actions/workflows/devnet-programs.yml)<br>[the verifiable build, release qws-sealed-devnet](https://github.com/wen-watt/qws/releases) | Nothing of QWS runs on mainnet. Devnet can be reset; the records in git stay. |
| 4 | Every one of the 42 bad attempts of the devnet run was refused with the expected code. | **measured**, a run on devnet, with every transaction in git, checked again without the network | [`sealed-devnet-keeper.json`](lab/code/qws-rs/devnet/sealed-devnet-keeper.json), [`sealed-check.mjs`](lab/code/qws-rs/devnet/sealed-check.mjs) | the record is fixed; the offline check runs with the tests | `node lab/code/qws-rs/devnet/sealed-check.mjs` | That no other bad attempt exists. The 42 are the attempts that were written and run. |
| 5 | 28 records fit in one legacy transaction of 1,221 bytes; on devnet they took 191,484 CU under Falcon-512 and 287,280 CU under ML-DSA-44. | **measured**, two transactions on devnet, December 22, 2026 | [`sealed-devnet-keeper.json`](lab/code/qws-rs/devnet/sealed-devnet-keeper.json), [`RESULT.md`](lab/code/RESULT.md#k14--version-2-on-devnet-locked) | the record is fixed | [`sealed-devnet-keeper.json`](lab/code/qws-rs/devnet/sealed-devnet-keeper.json) | Numbers of devnet on that day, not of mainnet. In the Solana VM, with 1,008 entries already there, the same transaction took other numbers: they stand in K14. |
| 6 | A proof enters a registry once, whoever sends it: a second sender with a fresh seal of its own is refused with 0x5A, before the seal is checked. | **proved**, proved in the model, measured on the host and on devnet | [`Sealed.lean`](lab/code/qws-lean/Sealed.lean), [`Sorted.lean`](lab/code/qws-lean/Sorted.lean), [`host.rs`](lab/code/qws-rs/qws-sealed/tests/host.rs), [`TECHNICAL-REVIEW.md`](lab/code/TECHNICAL-REVIEW.md) | the Lean check on every change of the model; the host test with the programs | `bash lab/code/qws-lean/check.sh`<br>[`TECHNICAL-REVIEW.md`](lab/code/TECHNICAL-REVIEW.md) | That the Rust program does what the model says: no proof of that exists. The bytes of the registry after each step are not recorded. |
| 7 | 77 theorems in Lean 4, 47 of them for version 2, are checked by the kernel; 9 of them carry a named hypothesis. | **proved**, the kernel of Lean 4, with the standard axioms only; on 2026-12-30 the same proofs were also accepted by six checkers (Lean's kernel replayed twice, and con-leche, con-ron, nanoda and lean4lean, implemented apart from it), in three lines of design; all six refused a false theorem slipped past the kernel, and the axiom gate refused a proof resting on an extra axiom (kernels.sh --negative); that record is dated between two clocks as the document KERNELS-1 | [`qws-lean`](lab/code/qws-lean/), [`KERNELS.md`](lab/code/qws-lean/KERNELS.md), [`index.json`](qws/theorems/index.json) | on every change of the model | `bash lab/code/qws-lean/check.sh`<br>`bash lab/code/qws-lean/kernels.sh`<br>[theorems](https://wen-watt.github.io/qws/theorems/) | The theorems speak of the model, with their assumptions named. SHA-256, Falcon-512 and ML-DSA-44 are assumed as published. The seal is not proved unforgeable. |
| 8 | Every pull request runs the builders, the tests of the model and of the pages, and a browser test, and is not merged when one fails. | **measured**, GitHub Actions on every pull request and push | [`site.yml`](.github/workflows/site.yml), [`qws`](lab/code/qws/) | on every pull request | `cd lab/code && node --test qws/*.test.mjs`<br>[site.yml](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/site.yml) | A test checks what it names. Passing tests are not an audit. |
| 9 | The decisions P13, P14 and P15 and the documents TRUST-1 and KERNELS-1 lie between two clocks: public numbers of NIST, Solana and Bitcoin inside the record, signatures of DigiCert, SSL.com and Sigstore after it, and then Bitcoin blocks. | **dated**, outside witnesses, checked again by one command | [`adoption`](lab/code/qws/adoption/), [`TRUST-PROOF.md`](lab/code/TRUST-PROOF.md), [`KERNELS.md`](lab/code/qws-lean/KERNELS.md) | every Monday, with the network | `node lab/code/qws/adoption/verify.mjs`<br>[verify-records.yml](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/verify-records.yml) | The witnesses prove a date. None of them read, checked or approved a text. |
| 10 | Fifteen decisions, P1 to P15, each with its date, its bytes and its fingerprint. | **dated**, merge times of GitHub, SHA-256, git objects and slots | [`PROVENANCE.md`](lab/code/PROVENANCE.md), [`provenance.json`](lab/code/qws/provenance.json) | with the tests | `node --test lab/code/qws/provenance.test.mjs` | A date of ours shows when we wrote something. It does not show that nobody had the idea earlier. |
| 11 | Software Heritage keeps both repositories with their whole history. | **dated**, visits of the public archive of source code | [`PROVENANCE.md`](lab/code/PROVENANCE.md) | on a release and on a change of PROVENANCE.md | [`swh:1:snp:79570325d03c2984d93b6a61531b9ebc7db2b0ca`](https://archive.softwareheritage.org/swh:1:snp:79570325d03c2984d93b6a61531b9ebc7db2b0ca)<br>[`swh:1:snp:e3f1159ef217a6c327a295bbc0d9ff302ea52ec8`](https://archive.softwareheritage.org/swh:1:snp:e3f1159ef217a6c327a295bbc0d9ff302ea52ec8) | An archive keeps bytes and the day it saw them. It checks nothing. |
| 12 | The method is described in four pages in a public archive: Technical Disclosure Commons, item 14330, published on December 28, 2026. | **dated**, a public archive | [`README.md`](lab/code/qws/disclosure/README.md) | once | [item 14330 of Technical Disclosure Commons](https://www.tdcommons.org/dpubs_series/14330/) | Not a patent, not a registration and not an approval. The archive adds a cover, a head and a foot, so the bytes of its PDF differ from ours. |
| 13 | Every outside fact on the site has its card on one page, and every outside link of the site goes through it. | **measured**, a test over every page, and a check of the links every Monday | [`sources.html`](https://wen-watt.github.io/sources.html) | on every pull request, and the links every Monday | [the page of sources](https://wen-watt.github.io/sources.html)<br>[check-links.yml](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-links.yml) | A card says where a fact comes from. It does not make the source agree with us. |

## 5. The policies and their force
How strong a document is: **licence** is the licence itself, **rule** is a rule of the project, **evidence** is a record that can be checked, **request** is no duty.

| | Document | What it says | Force |
|---|---|---|---|
| 1 | [LICENSE.md](LICENSE.md) | which licence holds for which file: code Apache-2.0; texts, specifications and the Art of Wen pictures CC BY 4.0; wen-media/ belongs to its creators; no right in the character, the poem or the name WEN | licence |
| 2 | [LICENSE and NOTICE of the code](lab/code/NOTICE) | NOTICE names QWS, WEN and the makers of the two verifiers (MIT, not changed) and travels with every copy of the code | licence |
| 3 | [RIGHTS.md](RIGHTS.md) | all rights in one document: where WEN comes from, what holds for you, the line to copy, the documents of the rights, who decides in eight lines | rule and map |
| 4 | [PROTOCOL.md, version 1.2](lab/code/PROTOCOL.md) | section 0: where WEN comes from; the rules; the record before an act that cannot be undone; section 9: time between two clocks; section 11: proof, decision, responsibility | rule; what is a duty and what is a request is marked |
| 5 | [EVIDENCE.md](EVIDENCE.md) | this document: every claim with its word, its place, how often it is checked, the command and what it does not prove | evidence |
| 6 | [DOC_ZERO.md](DOC_ZERO.md) | five principles, seven levels of confirmation, what we do not speak about | rule |
| 7 | [CONTRIBUTING.md](CONTRIBUTING.md) | how to propose a change: checks, the safeguards, a failing test first | rule |
| 8 | [AGENTS.md](AGENTS.md) | rules for AI agents: name the base, do not clone, read only, devnet first | rule |
| 9 | [AI-POLICY.md](AI-POLICY.md) | learn from WEN, do not clone it; the word digital mind; a chain of five checks | a rule about names; the rest is a request |
| 10 | [OPEN-USE.md](https://github.com/wen-watt/qws/blob/main/OPEN-USE.md) | open use, and keeping WEN as it is; six rules of safety | rule |
| 11 | [SECURITY.md](https://github.com/wen-watt/qws/blob/main/SECURITY.md) | devnet only, no audit, private reporting, no bounty; a fix is a new program at a new address | rule |
| 12 | [PROVENANCE.md](lab/code/PROVENANCE.md) | fifteen decisions, P1 to P15: date, bytes, fingerprint, slot | evidence |
| 13 | [TRUST-PROOF.md](lab/code/TRUST-PROOF.md) | the date of a record between two clocks, with Bitcoin after | evidence |
| 14 | [RESULT.md and RECORDS.md](lab/code/RESULT.md) | constants K1 to K14, conditions S1 to S5, limits L1 to L8, where to look W1 to W13; the records of every run | evidence |
| 15 | [DEVNET-STAGE.md, MAINNET-SCOPE.md, REVIEW.md](lab/code/DEVNET-STAGE.md) | how it was checked on devnet, what mainnet would and would not protect, an invitation to check | rule and limits |
| 16 | [TECHNICAL-REVIEW.md and its run](lab/code/TECHNICAL-REVIEW.md) | one case in five steps, with the model, the host test and the devnet transactions; the run of December 29, 2026 | evidence |
| 17 | [The technical disclosure](lab/code/qws/disclosure/README.md) | the method in four pages, published by Technical Disclosure Commons as item 14330 | a dated public description |
| 18 | [Privacy and cookies](https://wen-watt.github.io/privacy-policy-cookie-policy.html) | a static site; no cookies of our own; three small settings stay in your browser; no analytics, no ads; not financial advice | rule |
| 19 | [How we write](https://wen-watt.github.io/topics.html#rules) | titles, words, links, alt texts; no prices and no praise that cannot be checked | rule, held by a test |
| 20 | [Five rules of the year](https://wen-watt.github.io/truth/) | four words for every result; a failure stands beside a success; a closed year is not rewritten | rule |
| 21 | [CITATION.cff](CITATION.cff) | how to cite QWS | request |
| 22 | [Maps for machines](llms.txt) | access is open; what lies where; a letter to digital minds with every claim and its check (digital-minds.json) | map |

## 6. How anyone adds or corrects
| What | How | Where |
|---|---|---|
| A line of the almanac is wrong or out of date | an issue in the tracker of the almanac | [the tracker of the almanac](https://github.com/wen-watt/wen-watt.github.io/issues) |
| A line about QWS does not match its source | the form "A line does not match its source" | [the forms of QWS](https://github.com/wen-watt/qws/issues/new/choose) |
| Build on QWS, or work together | the form "I build on QWS, or I want to work together" | [the forms of QWS](https://github.com/wen-watt/qws/issues/new/choose) |
| Two works look alike, or somebody was earlier | the form "Two works look alike, or somebody was earlier"; the comparison is public: the older date first, then the bytes and the rule, then the path from draft to run | [PROVENANCE.md](lab/code/PROVENANCE.md) |
| A change of code or text | an issue, a branch, a test that fails without the change, the checks, a pull request; nothing is merged on a failing test | [CONTRIBUTING.md](CONTRIBUTING.md) |
| A weakness | private reporting only, with no secret in the text | [private reporting](https://github.com/wen-watt/qws/security/advisories/new) |
| A new decision | a new P-code with its date, bytes and fingerprint; a new version of the protocol gets a new number and new witnesses of time | [PROVENANCE.md](lab/code/PROVENANCE.md) |
| An error in something published | a dated correction; the old words stay readable | [Truth and Results](https://wen-watt.github.io/truth/) |
| An outside reading, a digital mind (AI) among them | only what holds when checked is taken, without the name of who wrote it; forecasts and rankings are left out, and we say why | [an example: the readings of Time and Ownership](https://wen-watt.github.io/post-quantum/#readings) |
| Build your own | Name the base, then build on it: the line to copy, the codes of the decisions, the ground WEN | [RIGHTS.md](RIGHTS.md#the-line-to-copy) |

## 7. One rule, end to end
**A proof enters a registry once, whoever sends it.**

| Link | What | Word | Where |
|---|---|---|---|
| Rule | the entry e2 names the proof, the mint and the epoch, and not the sender | — | [`QWS-007-sealed-registry.md`](lab/code/qws/specs/QWS-007-sealed-registry.md) |
| Model | once_for_all (no cryptographic assumption), replay_refused, third_sender_refused; for the sorted store sorted_once_for_all, sorted_replay | proved | [`Sealed.lean`](lab/code/qws-lean/Sealed.lean) |
| Program | step 6 of record answers 0x5A REPLAY, before the seal is checked at step 8 | — | [`lib.rs`](lab/code/qws-rs/qws-sealed/src/lib.rs) |
| Host | a second sender with a fresh seal gets REPLAY, under both seals; the bytes of the registry are compared exactly | measured | [`host.rs`](lab/code/qws-rs/qws-sealed/tests/host.rs) |
| Devnet | December 22, 2026, both seals: 0x5A at 2,522 and 12,318 CU; the 25 fresh records of the second sender were accepted | measured | [`sealed-devnet-keeper.json`](lab/code/qws-rs/devnet/sealed-devnet-keeper.json) |
| Open | no proof that the Rust program does what the model says; the bytes of the registry are not recorded after each step; no third-party security audit | — | [`TECHNICAL-REVIEW.md`](lab/code/TECHNICAL-REVIEW.md) |

Every step, its transactions and the commands to run it again: [the technical review](lab/code/TECHNICAL-REVIEW.md).

## 8. Limits
- Everything of QWS runs on Solana devnet; nothing on mainnet.
- No third-party security audit has been made.
- Lean proves the model with named assumptions, not the Rust program.
- SHA-256, Falcon-512 and ML-DSA-44 are taken as published.
- NIST, DigiCert, SSL.com, Sigstore and Bitcoin prove a date; none of them checked or approved anything.
- Readings by digital minds (AI) are kept word for word in lab/code/qws/reviews/ and are not an audit.

## 9. Where things lie
**wen-watt/wen-watt.github.io**
```
posts/                            dated posts
truth/                            Truth and Results, one page per year
post-quantum/                     Time and Ownership
qws/                              QWS live, key, protocol, theorems, trust, start
universe/                         the 3D scene
lab/                              the Wen Open Lab; lab/code holds the QWS code, Lean and the records (Apache-2.0)
wen-media-f/                      Art of Wen pictures and films (CC BY 4.0)
wen-media/                        community pictures (their creators')
tools/                            generators and checks
.github/workflows/                WEN read every day, the mint every week, records, links, Lean, IndexNow
sources.html                      every outside link
access-checks.txt                 the lines of the access checks, served by the site
llms.txt, sitemap.xml, robots.txt maps for machines
```

**wen-watt/qws**
```
RESULT.md                         the result: K1 to K14, S1 to S5, L1 to L8, W1 to W13
RECORDS.md                        the records of every run in one readable file
qws/                              result.json, the JavaScript model, the specifications QWS-001 to QWS-007, the tests
qws-rs/                           the programs, LiteSVM runs, devnet scripts and records
qws-lean/                         the Lean 4 theorems and check.sh
PROJECT-VERIFICATION.md           who answers for the project, and how to confirm it
ACCESS-CHECKS.md                  the log of the access checks
```

**wen-watt/wen-crypto**
```
xx/                               the gateway in 27 languages, a QWS page in each
AI-POLICY.md                      a copy of the original, checked every day
CNAME                             wen-crypto.com
LICENSE.md                        the licences, as in the main repository
access-checks.txt                 the same lines, served by the project's own domain
```

## 10. How this document changes
This document is built from lab/code/qws/evidence.json by tools/qws/evidence.py. Its numbers come from the records, and lab/code/qws/evidence.test.mjs fails when one of them differs. A change is a new commit with its date; what stood before stays readable in git.

**WEN · nothing to trust, everything to check.**
