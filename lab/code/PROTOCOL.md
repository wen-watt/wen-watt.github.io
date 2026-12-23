# The protocol of QWS: open use, attribution, independent work

> **Key note. No name, no seal.** QWS is open to everyone. Whoever builds on it says two things: **which decisions of QWS are used, and that the ground is WEN**. In an act that cannot be undone, the name comes first and the act second.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

**Version 1.0, adopted by the project on December 23, 2026.** These are the rules that the project keeps for its own releases, and the names that its licences ask for. The adoption is a decision with a date and a fingerprint, like every other one: [P13](PROVENANCE.md). It binds the project from that day. It is not a contract with anybody else, and it is not legal advice.

## In one minute
| You | What holds for you |
|---|---|
| read, learn, teach, check | Everything is open. Nothing to sign, nothing to ask |
| use or change **the code** | [Apache-2.0](LICENSE), commercial use too. Keep the licence and the [NOTICE](NOTICE), which names QWS and WEN, and mark the files you changed |
| use or change **the texts and specifications** | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Give the credit in the form of schedule A2, link the source, say what you changed |
| say that your work **follows this protocol** | Then the whole of schedules A and B holds. A work without the record of schedule A does not follow the protocol and may not say that it does |
| release for this project, or work under a signed agreement | Schedules A, B and D hold for every release and every act that cannot be undone |
| hold, use or build with **the WEN token** | Nothing here touches you. This protocol puts no condition on WEN |

## 1. The ground and the model
**WEN** is the Solana mainnet token with the mint `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`. It exists by itself. We did not make it, we do not own it, and we ask nothing of its holders. **QWS** is a model made here. It looks at what everyone can see in WEN, fixed facts with no key behind them, and builds a rule for records out of that. The observation belongs to nobody. The decisions made from it have dates, bytes and fingerprints: [the record of decisions](PROVENANCE.md).

So the chain is always the same, and it is written in this order: **your work → the decisions of QWS that it uses → WEN, the ground.**

## 2. The rules
How strong a rule is stands in front of it. **Licence**: a duty under the licence of the file. **Project**: a duty for the releases of this project and for work under a signed agreement that takes these rules in. **Request**: we ask, and nobody has to.

- **R1 · Ground.** WEN is named as the ground of QWS: name, network, exact mint. This says where the idea came from. It says nothing about who owns or wrote WEN, and it claims no approval by anyone.
- **R2 · Open use.** Everything released here is open to everyone under the licence of its file, commercial use included. No registration, no token, no signature is needed.
- **R3 · Name.** *Licence:* keep the NOTICE with the code; give the credit of A2 with the texts. *Project:* every act of schedule B carries the whole record of schedule A. *Request:* everyone else does the same where it is practical. A link to a repository alone does not meet the project rule.
- **R4 · Extensions.** *Project:* an extension names the decisions it uses, by code and version, and says what it changes and what it adds. The chain goes on through a new name, a port to another language or ledger, a wrapper, a migration and a successor. *Request:* the same from independent work.
- **R5 · Names.** No licence here gives a right in the names WEN, Wen Almanac, Wen Open Lab, Quantum Wen Save or QWS. Saying truthfully that a work is built on QWS is welcome. Passing for QWS, for WEN or for their successor is not.
- **R6 · Patents.** *Project:* the project publishes what it makes. It does not seek patents on its decisions or on the method described in the specifications, and it asks nobody for a patent fee on its own work. The code comes with the patent grant of Apache-2.0, section 3. CC BY 4.0 grants no patent rights. Someone else's patent can still stand in the way of an implementation; see section 8.
- **R7 · One door.** Questions, extensions, collaboration, "this looks alike": [issues of wen-watt/qws](https://github.com/wen-watt/qws/issues/new/choose). Weaknesses go through [private reporting](https://github.com/wen-watt/qws/security/advisories/new). An issue or an answer in it is not a contract, not a licence and not a promise.
- **R8 · Four levels.** 0: use under the licences. 1: an issue that says "we extended this". 2: a pull request with tests and the record of schedule D. 3: joint work, only under a written agreement signed by both sides, with their real names and their authority to sign.
- **R9 · Evidence.** The dates of writing, of publishing and of running are kept apart, each with its evidence. A decision that carries rights is also put between two clocks that the project does not control: section 9. Earlier work of others is credited, also when we learn of it late. Naming WEN as the ground does not claim that an idea is new.
- **R10 · A missing name.** *Project:* an act without the record is stopped before it happens. If it has already happened, the original stays, and a correction is added that says so. A breach of a licence, a breach of an agreement and a request that was declined are three different things, and we name which one it is. We first write to the person and wait 30 days where the law allows it. A missing voluntary credit is no reason for a takedown.
- **R11 · What this is not.** It creates no property in an idea and no right to exclude others, and it does not promise that an implementation is free of other people's rights.
- **R12 · Versions.** Every change has a new version, a date and a line in the list below. What was granted before stays granted.

## 3. Schedule A · The record
**A1. What it holds.** For a release or an act of schedule B, all of it, as a file. The format is `QWS/naming/v0`, the check is [`qws/naming.mjs`](qws/naming.mjs), an example is [`qws/naming/sealed-devnet.json`](qws/naming/sealed-devnet.json).

| Field | What stands there |
|---|---|
| `foundation` | WEN, `solana:mainnet`, the exact mint, the day it was looked at, a link to the evidence |
| `protocol` | Wen Open Lab, Quantum Wen Save (QWS), its source and home, the revision |
| `decisions` | every decision used: code, path, commit, SHA-256, exactly as in [`provenance.json`](qws/provenance.json) |
| `implementation` | repository, whole commit, SHA-256 of what is released, and what is new in it |
| `event` | type, environment, object, a reference that exists before the act, and whether the name came before or after |
| `rights` | the record of schedule D, licences, notices, credits to others |

The mint of the application and the ground are two different fields. A shop with a token of its own still names WEN as the ground, and it does not have to hold, buy or move any WEN for that.

**A2. The credit for texts, specifications and articles.** This is the form of attribution that we ask for under CC BY 4.0, section 3(a)(1):
```
Quantum Wen Save (QWS), Wen Open Lab, https://github.com/wen-watt/qws
Decisions used: P1, P6, P10. Ground: WEN, WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk
CC BY 4.0. Changed: what you changed
```
**A3. The NOTICE for code** is the file [NOTICE](NOTICE). Under Apache-2.0, section 4(d), it travels with every copy and every work built on the code. Add your own lines under it and do not take ours out. It informs; it adds no condition to the licence.

## 4. Schedule B · Acts that cannot be undone
**B1. Which acts.** A public release, a deployment without an upgrade key, a new registry, a sealed batch, a migration, the naming of a successor, giving up an authority. Drafts, reading, and any ordinary use of WEN are not among them.

**B2. The order.** *Project.*
1. Write the record of schedule A. No secrets in it.
2. Check it: `node qws/naming.mjs check your-record.json`. One missing field, a placeholder, another mint or a decision that is not in the list is a refusal.
3. Publish its exact bytes at an address that does not change, for example a commit.
4. Bind it to the act, before the act: put its SHA-256 into the release, and into a registry as described in B3.
5. Act. Then publish the transaction or the release next to the record.

**B3. The name under the seal.** A registry of version 2 can carry the name itself, with the program that is on devnet today, because the name is an ordinary proof:
```
name = SHA-256( "QWS-007/name/v0" ‖ registry ‖ SHA-256(record) )
```
The issuer puts `name` into the **first** batch of a new registry and seals it with the key of that registry. From then on nobody can take it out or enter it twice. Whoever has the record computes `name` and its entry and finds it in the account, or does not (`isNamed` in the same file). It costs one place of the registry. One record can serve many registries, since each gives another `name`.

**B4. The boundary.** The program does not ask for the name. It cannot: it is locked, and it takes any 32 bytes as a proof. A tool can stop our own release, and a gateway can stop what goes through it. Only a program that asks for the name in every write could promise it for a whole registry, and that would be a new program at a new address. Until then a registry without a name is not a broken registry. It is a registry that does not follow this protocol, and everyone can see that.

**B5. Late is late.** If the name came after the act, the record says `after`, and it stays that way. The devnet program of version 2 was deployed on December 22, 2026, one day before this protocol, so its own record says `after`.

What was checked for B3: host tests in Rust and JavaScript, which give the same number, and the run described in section 9, step 5, when its record stands in [`qws/adoption`](qws/adoption/README.md).

## 5. Schedule C · Joint work
Level 3 needs an agreement in writing. It names both sides with their legal names and their authority to sign; the work and its limits; the decisions that are kept, changed or replaced, and their tests; what each side brings and what happens to new work; patents; the time to repair a breach; the end of the agreement and what outlives it; the law and the court. It takes in schedules A, B and D, and each side binds the people who act for it.

It cannot give away WEN, speak for its holders, or take back what a public licence has already given to everyone. A draft form exists. It is not published here before a lawyer has read it.

## 6. Schedule D · The record of rights
Every model, implementation, data set or document gets one page that says what was observed, what was made, what was taken from others and on what basis. If the basis is missing, the material stays out: a credit does not replace a permission. The page for QWS itself: [`qws/RIGHTS.md`](qws/RIGHTS.md). Copy its form for your own work.

## 7. Schedule E · Where things live
| Place | What it is |
|---|---|
| [wen-watt.github.io](https://github.com/wen-watt/wen-watt.github.io) | the main repository: Wen Almanac, Wen Open Lab, and the first version of every decision |
| [qws](https://github.com/wen-watt/qws) | the code and the records of QWS, and the door for everything about it |
| [skills](https://github.com/wen-watt/skills) | skills for agents. They name QWS only where they use it |
| [wen-crypto](https://github.com/wen-watt/wen-crypto) | the gateway, tied by links |

A work that does not use QWS says so and does not name its decisions. A fork or a copy keeps the names of those who made the original.

## 8. What the licences do, and patents
| | It covers | It does not cover |
|---|---|---|
| Apache-2.0 | copies and changes of the code; a patent grant by each contributor for what they contributed; the NOTICE travels | the names; an independent program written from the idea alone |
| CC BY 4.0 | copies and changes of texts and pictures; credit in the form that is asked for, as far as it is reasonable | patents; extra conditions, which nobody may add |
| MIT, for the verifiers of Blueshift | copies; the notice stays | no word about patents |

**An idea is not covered by a licence.** Someone who writes a program of their own from the idea owes us nothing in law. That is why this protocol asks for the name openly, makes it easy to check, and keeps the dates in public.

**Publishing protects the open road.** What has been published with its date is known, and in general what is known cannot be patented as new by somebody else. That is what the specifications, the variants in them, the record of decisions and the public archive are for. It is not a promise about the decision of any patent office.

**We have not made a search that would clear the method for commercial use.** What we know about the building blocks stands in [`qws/RIGHTS.md`](qws/RIGHTS.md). Before a mainnet deployment or a product, that is a question for a patent attorney.

## 9. Between two clocks: the time of a decision
A date that we write ourselves proves little. So a decision that carries rights gets a record, and the record gets its time from others.

| Step | What is done | What it shows |
|---|---|---|
| 1 | The record takes in values that nobody could know in advance: the latest pulse of the randomness beacon of NIST, the time service of the United States, and the hash of the latest block of Solana | **not earlier than** that minute |
| 2 | Two timestamp servers in the United States, DigiCert and SSL.com, sign the SHA-256 of the record together with their own time (RFC 3161) | **not later than** that second, under their signatures |
| 3 | The same SHA-256 goes into the block chain of Bitcoin through OpenTimestamps, and into the public log of Sigstore with the identity of this repository | the same, without trust in one company |
| 4 | The record lies in git under its commit, and an outside archive keeps a copy | everyone can read the bytes |
| 5 | The name of the record goes into two registries of QWS on Solana devnet, one sealed with Falcon-512 and one with ML-DSA-44 | entered once, and no instruction of the program takes it out again, not for the project either |

Files, script and check: [`qws/adoption`](qws/adoption/README.md).

**What nobody can do with it.** One changed byte gives another fingerprint, and no signature fits it any more. To give the same record an earlier date, one would have to break the keys of several independent services at the same time and turn back two block chains, or build a time machine.

**What it does not show.** A timestamp proves that these bytes existed, not that an idea is new and not who had it first in his head. Whoever holds an older public record with the same rule has the older record, and rule R9 says that we then say so. Devnet can be reset by its operators; the transaction, its signature and its bytes stay in git and can be checked without the network.

## 10. The record of WEN
What is stated here is what the network shows. Each line has its own day.

| What the network shows | When (UTC) | Where |
|---|---|---|
| The mint is created: SPL Token, 5 decimals. No freeze key is given, so there never was one | January 23, 2024, 05:29:40 | slot 243,544,015, [transaction](https://explorer.solana.com/tx/4CStqeaN7N7dtfiTpMH9Q1eNjA93hTGQSvXDZKC4yTV5K4p7K5RWFvZaHJgutBuNphpkMUJdWcQQXmyANhxXKm2F) |
| **One transaction makes the whole supply, 1,000,000,000,000 WEN, and gives up the mint key for good** | January 23, 2024, 05:51:25 | slot 243,547,157, [transaction](https://explorer.solana.com/tx/43PwSftLt6M24pLozkJfYsEN48F9X1kV4vG2Htw1RurFocEhAH2tmqRXsQQrFu9RPp1xfq65SFcTbNiQPYC4rk7p) |
| Both keys are still none, and so is every extension | November 11, 2026 | slot 468,049,071, [the check](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-mint.yml) |

The public launch followed three days later, on January 26, 2024. An SPL Token authority that is given up cannot be set again, so nobody has been able to print or freeze WEN since 21 minutes and 45 seconds after its creation. We read this from the network on December 23, 2026, without a key: [`wen-birth.json`](qws/wen-birth.json), [the script](https://github.com/wen-watt/wen-watt.github.io/blob/main/tools/read-wen-birth.mjs), [the run](https://github.com/wen-watt/wen-watt.github.io/actions/runs/51293132061). It says what happened on chain. It does not say who holds a right in a name, a poem or a picture.

The poem, the character of the cat, the pictures of the community and the marks belong to their owners. No document that we know gives a general permission for them, so we claim none and pass none on. Links to the history of WEN: [sources](https://wen-watt.github.io/sources.html).

## 11. Versions
- **1.0, December 23, 2026.** Adopted by the project. Rule R6 is in force. New: section 9, the time of a decision.
- **0.6, December 23, 2026.** First version in git. From 0.5 it takes the rules, the schedules and the separation of licence, project and request. New: the check, the name under the seal, the record of rights, the record of WEN read from the network. Points that 0.5 listed as still to verify have their place in the repository: layouts, bytes and codes in the [specification](qws/specs/QWS-007-sealed-registry.md), fixed vectors in [`qws007-vectors.json`](qws/qws007-vectors.json), the order of failures in the [notes for integrators](qws-rs/qws-sealed/README.md), the run in [`sealed-devnet-keeper.json`](qws-rs/devnet/sealed-devnet-keeper.json).
- **0.1 to 0.5, December 22 and 23, 2026.** Drafts outside git, put together by a biological mind and digital minds.

**WEN · nothing to trust, everything to check.**
