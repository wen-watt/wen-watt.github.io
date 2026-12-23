# The protocol of QWS: open use, attribution, independent work

> **Key note. No name, no seal.** QWS is open to everyone. Whoever builds on it says two things: **which decisions of QWS are used, and that the ground is WEN**. In an act that cannot be undone, the name comes first and the act second.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

**Version 1.2, December 23, 2026.** These are the rules that the project keeps for its own releases, and the names that its licences ask for. Every version is a decision with a date and a fingerprint, like every other one: [P13, P14 and P15](PROVENANCE.md). Version 1.1 added section 11: what the proof settles, and who decides the rest. Version 1.2 adds section 0: where WEN comes from. It binds the project from that day. It is not a contract with anybody else, and it is not legal advice.

## In one minute
| You | What holds for you |
|---|---|
| read, learn, teach, check | Everything is open. Nothing to sign, nothing to ask |
| use or change **the code** | [Apache-2.0](LICENSE), commercial use too. Keep the licence and the [NOTICE](NOTICE), which names QWS and WEN, and mark the files you changed |
| use or change **the texts and specifications** | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Give the credit in the form of schedule A2, link the source, say what you changed |
| say that your work **follows this protocol** | Then the whole of schedules A and B holds. A work without the record of schedule A does not follow the protocol and may not say that it does |
| release for this project, or work under a signed agreement | Schedules A, B and D hold for every release and every act that cannot be undone |
| take it into **a product, an ecosystem or an institution** | The right is open. The decision, the check, the certificate that your place asks for and the responsibility are yours: [section 11](#11-proof-decision-responsibility) |
| hold, use or build with **the WEN token** | Nothing here touches you. This protocol puts no condition on WEN |

## 0. Where WEN comes from
WEN is older than everything here, and it is not ours. This stands first, because all that follows stands on it.

**The poem.** On December 23, 2023, at 16:00:10 UTC, [@weremeow](https://x.com/weremeow/status/1738590330805719289) published "A Love Letter to Wen Bros". In [his own account](https://x.com/weremeow/status/1750539400076021972) of January 25, 2024 he says that he donated the poem to the team of Ovols and made it into his first NFT together with them. When it was written, we do not know.

**What the network shows.** Four transactions of one morning, January 23, 2024, all by one signer:

| Time (UTC) | What happened | Slot |
|---|---|---|
| 05:03:37 | The poem becomes an NFT with the name "Wen Poem": Token-2022, one unit, its mint key given up in the same transaction | [243,540,252](https://explorer.solana.com/tx/4TtELu6862SNqxSeLecfNUwqSxA1AZ9E3JA4QUpjT6ZzqVvCxd8L3HUb1XRkXRjj5UCt7Rx4nBYZj5n9t4ratzK5) |
| 05:25:43 | The NFT goes into an account of a program. The transaction names both, the NFT and WEN | [243,543,442](https://explorer.solana.com/tx/2qsonpP4w9x9sndXEL7BNuL5P3jrQdshRCTtJP2pUWRJUN4xVLTeEB2TJSNUKB5q7e4Wmk2thjHkxJQ54trYkf65) |
| 05:29:40 | The mint of WEN is created: SPL Token, 5 decimals, no freeze key | [243,544,015](https://explorer.solana.com/tx/4CStqeaN7N7dtfiTpMH9Q1eNjA93hTGQSvXDZKC4yTV5K4p7K5RWFvZaHJgutBuNphpkMUJdWcQQXmyANhxXKm2F) |
| 05:51:25 | One transaction makes the whole supply, 1,000,000,000,000 WEN, and gives up the mint key for good. Its instruction is called `FractionalizeWenft` | [243,547,157](https://explorer.solana.com/tx/43PwSftLt6M24pLozkJfYsEN48F9X1kV4vG2Htw1RurFocEhAH2tmqRXsQQrFu9RPp1xfq65SFcTbNiQPYC4rk7p) |

The NFT is `FumKKEEuQj8ZHqJi7Pj7uVCmjpGN5iv4nZdEeqPTuRM1`. On December 23, 2026 it was still in that account, one unit, and the account had seen no other transaction.

**The people.** On January 25, 2024 [Jupiter](https://x.com/JupiterExchange/status/1750592681598947483) announced the launch, managed by Ovols and based on the poem. On January 26 WEN went out to the people. On January 29 the claim closed, and at 16:32:11 UTC the part that nobody had claimed, 271,673,868,955.15 WEN, was burned in one transaction, [slot 244,885,537](https://explorer.solana.com/tx/5RYZKA3SfpDh7oboumkY6fpms7AdmHiqwxEc3nbTdHxoNxZYPPuHYyhx7wL6WunmXBpZfMA4r5ZWJtq3XdJdN6Yg).

**What this means for the rights.**
- The poem was published by @weremeow. He says that he donated it. We have not seen a document that says which rights went with the gift.
- [The makers](https://x.com/TheSwervor/status/1750655933045187064) say that each WEN stands for proportional ownership of the poem. The network shows the NFT and the pieces. What that means in law is not for us to decide.
- For the poem, the character, the name and the pictures we found no general licence. They belong to their owners, and nobody gets a right in them from us.
- The code of the Wen New Standard (WNS) is open under Apache-2.0, by its own authors.
- No licence of ours covers anything in this section.

**Our place.** We came later. We read WEN, learn from it, name it and leave it as it is. What is ours begins with QWS in section 1, and after it come the rights of use.

The record with every signature: [`wen-record.json`](qws/wen-record.json). A script reads it from the network again every day, without a key: [the runs](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/check-wen-record.yml).

## 1. The ground and the model
**WEN** is the Solana mainnet token with the mint `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`. It exists by itself and has a history of its own: [section 0](#0-where-wen-comes-from). We did not make it, we do not own it, and we ask nothing of its holders. **QWS** is a model made here. It looks at what everyone can see in WEN, fixed facts with no key behind them, and builds a rule for records out of that. The observation belongs to nobody. The decisions made from it have dates, bytes and fingerprints: [the record of decisions](PROVENANCE.md).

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

**What the clocks do, and what they do not.** NIST did not check, sign or approve this protocol. Its beacon publishes a new random number every minute, for everyone, and we copied the number of that minute into the record. Nobody could have known it earlier, so the record is not older than that minute. The hashes of the latest blocks of Solana and Bitcoin stand in it for the same reason. DigiCert and SSL.com then signed the fingerprint of the record together with their own time, so it is not younger than that second. They sign for anyone who asks, and the text itself was not sent to them. All this proves a date. It is no approval by any of them.

**What nobody can do with it.** One changed byte gives another fingerprint, and no signature fits it any more. To give the same record an earlier date, one would have to break the keys of several independent services at the same time and turn back two block chains, or build a time machine.

**What it does not show.** A timestamp proves that these bytes existed, not that an idea is new and not who had it first in his head. Whoever holds an older public record with the same rule has the older record, and rule R9 says that we then say so. Devnet can be reset by its operators; the transaction, its signature and its bytes stay in git and can be checked without the network.

## 10. The record of WEN
How WEN began stands in [section 0](#0-where-wen-comes-from). Here is what the network shows today. Each line has its own day.

| What the network shows | When (UTC) | Where |
|---|---|---|
| The mint key and the freeze key are none, and so is every extension. The original SPL Token program, 5 decimals | December 23, 2026, 14:36:01 | slot 485,034,161 |
| 727,549,917,896.63106 WEN exist, of the 1,000,000,000,000 that were made. The other 272,450,082,103.36894 no longer exist | the same | the same |
| The NFT of the poem: one unit, no mint key, in the account of January 23, 2024 | the same | the same |

An SPL Token authority that is given up cannot be set again. So the number of WEN can fall and cannot grow, and nobody has been able to print or freeze WEN since 21 minutes and 45 seconds after its creation. Read without a key: [`wen-record.json`](qws/wen-record.json) and [the run](https://github.com/wen-watt/wen-watt.github.io/actions/runs/51357692000), first read as [`wen-birth.json`](qws/wen-birth.json). It says what happened on chain. It does not say who holds a right in a name, a poem or a picture.

**What a regulated paper says.** A trading platform in the European Union wrote a white paper on WEN under the MiCA regulation, dated March 24, 2026. It was written to admit WEN to trading, two years after the launch, and it says itself that no authority has approved it. It names the poem, @weremeow and a proportional ownership of the poem, and it names no licence for the poem. Its energy figures are those of the whole Solana network, not of WEN. We cite it as a source about WEN. It gives us no right, and nothing in QWS rests on it.

Links to the history of WEN: [sources](https://wen-watt.github.io/sources.html).

## 11. Proof, decision, responsibility
QWS works with mathematics: from Shor's result of 1994 to theorems that a machine checks and bytes that anyone can compare. This section says what that settles, what it does not settle, and who decides the rest. It adds no condition to any licence.

- **11.1 · The proof is the expert opinion on the rule.** If somebody asks you for one, hand over the proof. That no proof enters a registry twice, that nothing in it is thrown out, that only a sealed batch is written: these are theorems in Lean 4, and [the kernel checks them on your own machine](qws-lean/README.md). They need no title, no signature and no trust in us. Whoever doubts a line runs it again.
- **11.2 · What the proof does not cover, we name.** The theorems speak about a model of the program. Four things stand outside it: the hash has no collision; nobody forges a signature of Falcon-512 or ML-DSA-44; the holder keeps the signing key; the network runs programs as it says. The program itself is tested, not proved: each of its 47 checks was taken out once, and a test noticed it every time; on devnet 42 of 42 bad attempts were refused. **No third-party security audit has been made, and no authority has certified QWS.** Nobody may say otherwise in our name.
- **11.3 · The right is already open.** You use the method with its cycle: one digest over the batch, one seal, one record, a repeat refused. Or you change it, or build on it. You need no permission for that: the licence of the file gives the right in the moment you use it. You name QWS, with the codes of the decisions, and its ground, WEN. If your work came about on its own and only looks alike, rule R11 holds and you owe nothing. Tell us, and we put the dates side by side.
- **11.4 · Older patents stay where they are.** We ask for no right in Falcon, ML-DSA, SHA-256 or any older patent, and we changed none of these algorithms. What is made here begins above them: the order of the checks, the digest, the entry, the key known by its hash, the registry, the next registry, the name before the act. Every one of them was studied, worked out and tested, and has its code and its date in [the record of decisions](PROVENANCE.md). Whether somebody's patent reaches your implementation is the question that section 8 leaves open.
- **11.5 · The decision is yours.** Whoever takes QWS into a product, an ecosystem, an exchange, a bank or another institution decides that alone, by the rules of the place and of the house: the law of the country, the supervisor, the standards that apply there. You check it, have it certified where that is required, and adapt your own protocol to it. The road that we would take stands in the table below. *Request.*
- **11.6 · The seal can be replaced, the rule stays.** The number of the algorithm stands in the header of the registry and in the digest: 1 is Falcon-512, 2 is ML-DSA-44. Another algorithm takes the next number, in a new program at a new address, and the old registry names the new one under its old seal. The reason is simple. The strength of an algorithm is an assumption, and an assumption can change. On November 30, 2026 a new quantum algorithm for structured lattices was published, the family that both seals belong to. The [Cryptography Incident Review Group](https://cirg.org/statements/1/) wrote on the same day that it stays far out of reach at the size of ML-DSA-44 and asked for systems whose algorithms can be exchanged. That statement does not speak about Falcon.
- **11.7 · Responsibility.** The code and the texts are given as they are, without warranty: Apache-2.0, sections 7 and 8, and CC BY 4.0, section 5, say so, and they hold. The person or the institution that adopts QWS carries the decision, the way it is built in, the keys, the safety of the deployment, the compliance with the law and what follows from all of it. The project does not run, supervise or certify the systems of others, is no party to them, and gives no legal, financial or security advice. Where the law does not allow a liability to be excluded, nothing here excludes it.
- **11.8 · The living record.** Git holds the current state. A document that is published somewhere else, for example as a technical disclosure, is a picture of its day and names the commit on which it stands. The work can be extended and improved: what git adds later completes that document and takes back nothing that was published or granted before. For what was known on a day, the document of that day counts. For what holds now, git counts.

**The road from reading to adopting**

| Step | What you do | Where to begin |
|---|---|---|
| 1 | Compare the bytes: the program on devnet, the release, your own build | [`qws-sealed`](qws-rs/qws-sealed/README.md) |
| 2 | Run the proofs and the tests | `bash qws-lean/check.sh`, then the tests of the repository |
| 3 | Write down which decisions you take and what you change | schedule A |
| 4 | Run it on devnet with your own keys | [`qws-rs/devnet`](qws-rs/devnet/README.md) |
| 5 | Let people who did not write your implementation review it | [REVIEW.md](REVIEW.md) shows where to press |
| 6 | Ask about patents, licences, data and financial rules of your place | a lawyer there; section 8 |
| 7 | Get the certificate or the approval that your place or your house asks for | the body that gives it |
| 8 | Plan the bad day: a lost key, an algorithm that falls, a program that has to move | 11.6 and P11 |

## 12. Versions
- **1.2, December 23, 2026.** New: section 0, where WEN comes from. It stood in the draft 0.5 and was missing in 1.0 and 1.1; it is back, and now read from the network, with the NFT of the poem. Section 9 says what the clocks do and what they do not. Section 10 shows WEN today. Nothing that was granted before changes.
- **1.1, December 23, 2026.** New: section 11. It says what the proofs settle and what they do not, that the decision and the responsibility lie with whoever adopts the work, that older patents are not touched, that the next algorithm takes the next number, and that git completes what is published elsewhere. Nothing that was granted before changes.
- **1.0, December 23, 2026.** Adopted by the project. Rule R6 is in force. New: section 9, the time of a decision.
- **0.6, December 23, 2026.** First version in git. From 0.5 it takes the rules, the schedules and the separation of licence, project and request. New: the check, the name under the seal, the record of rights, the record of WEN read from the network. Points that 0.5 listed as still to verify have their place in the repository: layouts, bytes and codes in the [specification](qws/specs/QWS-007-sealed-registry.md), fixed vectors in [`qws007-vectors.json`](qws/qws007-vectors.json), the order of failures in the [notes for integrators](qws-rs/qws-sealed/README.md), the run in [`sealed-devnet-keeper.json`](qws-rs/devnet/sealed-devnet-keeper.json).
- **0.1 to 0.5, December 22 and 23, 2026.** Drafts outside git, put together by a biological mind and digital minds.

**WEN · nothing to trust, everything to check.**
