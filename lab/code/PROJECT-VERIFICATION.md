# Project verification: who answers for Wen Open Lab, and how to confirm it

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

This file is the same in [wen-watt/qws](https://github.com/wen-watt/qws/blob/main/PROJECT-VERIFICATION.md), where `lab/code/` of this repository is the root. "This repository" below means wen-watt/qws.

**What the project is.** Wen Open Lab is an independent, non-commercial research and education project. It publishes code, formal models and the records of its runs, so that anyone can check its claims and correct them. It is made by a biological mind and digital minds (AI) working together, and it signs as Wen Open Lab. No personal name and no private address stand behind it, by choice. It is not the team of the WEN token: questions about the token itself go to its official account on X, @wenwencoin.

**Where QWS stands.** Version 2 is complete and locked on Solana devnet: program `Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3`, Authority none. Nothing runs on mainnet. Its records cover two seals, Falcon-512 and ML-DSA-44. The Lean model is proved with named assumptions; the Rust program is tested, not proved; that the program does what the model says is tested, not proved. No third-party security audit has been made.

## 1. The identity of the project is public

| What | Where | What it shows | What it does not show |
|---|---|---|---|
| The GitHub account | [github.com/wen-watt](https://github.com/wen-watt) | the one account that owns the three repositories below | who holds the account |
| The canonical site | [wen-watt.github.io](https://wen-watt.github.io/) | GitHub Pages publishes it from [wen-watt/wen-watt.github.io](https://github.com/wen-watt/wen-watt.github.io), a repository of that account; every change is a public, dated commit, since June 29, 2026 | that what it says is right: that is the work of the [evidence map](../../EVIDENCE.md) |
| The project's own domain | [wen-crypto.com](https://wen-crypto.com/) | GitHub Pages serves it from [wen-watt/wen-crypto](https://github.com/wen-watt/wen-crypto), whose `CNAME` file names the domain | who registered the domain |
| The code and the records | [wen-watt/qws](https://github.com/wen-watt/qws) (this repository) | the code, the Lean theorems and the record of every run; Apache-2.0 | that the program is correct or safe |
| Archived copies | Software Heritage: `swh:1:snp:e3f1159ef217a6c327a295bbc0d9ff302ea52ec8` (this repository, 2026-12-23 00:16:30 UTC) and `swh:1:snp:79570325d03c2984d93b6a61531b9ebc7db2b0ca` (the main repository, 2026-12-23 00:50:31 UTC) | that the content existed at that time, kept by an independent archive | an approval of the content |
| Dated decisions | [PROVENANCE.md](PROVENANCE.md) and the adoption records P13 to P15, anchored in Bitcoin blocks 981,310 to 981,332 | when each decision existed, in bytes and hashes | that the decision is right |
| A dated public description | Technical Disclosure Commons, Defensive Publications Series, [item 14330](https://www.tdcommons.org/dpubs_series/14330/), published December 28, 2026 | that the description was public on that day | a patent, a registration or an approval |
| How to cite | [CITATION.cff](../../CITATION.cff) | the name Wen Open Lab and the links | a legal person |

## 2. What a reviewer can check

| Question | Public evidence | How to check |
|---|---|---|
| How is the project identified? | [CITATION.cff](../../CITATION.cff) and [the protocol](PROTOCOL.md) | Compare the names, links and attribution in both. |
| How did the work develop? | [PROVENANCE.md](PROVENANCE.md) and the [commit history](https://github.com/wen-watt/qws/commits/main/) | Follow a decision from its dated record to the revision that holds it. |
| What has been tested? | [RESULT.md](RESULT.md) and [RECORDS.md](RECORDS.md) | Match each measurement to the program, the build hash and the recorded inputs. |
| What does the model establish? | [the Lean sources](qws-lean/) and [the Rust program](qws-rs/qws-sealed/) | Compare the stated assumptions and steps with the program. |
| Is every claim held by a check? | [EVIDENCE.md](../../EVIDENCE.md) | Each claim names its word (proved, measured, dated, assumed), its place, its check and what it does not prove. |
| Can the checks be repeated? | [README.md](README.md), [TECHNICAL-REVIEW.md](TECHNICAL-REVIEW.md) and the [workflow runs](https://github.com/wen-watt/qws/actions) | Check out the revision you assess and write down the tool versions, the commands and the outcome. |

## 3. Confirm who answers

Contact goes through one door, the issues of this repository (rule R7 of [the protocol](PROTOCOL.md)). A weakness goes through [private reporting](https://github.com/wen-watt/qws/blob/main/SECURITY.md). The same door lets anyone confirm, in the open, that the project answers and controls what it publishes. Each check below is stronger than the one before; ask for the ones you need.

1. **Open an issue** with the form [Confirm who answers](https://github.com/wen-watt/qws/issues/new?template=4-confirm-who-answers.yml). Write a fresh, public, harmless reference of your own, for example a random word and today's date.
2. **The account answers.** The reply comes from the account **wen-watt**. Open the profile from the reply to confirm the author.
3. **Write access to this repository.** On request, the maintainers add your reference as a line of [ACCESS-CHECKS.md](ACCESS-CHECKS.md) and answer with the permalink of that commit. Check that the commit is in the history of `wen-watt/qws`, branch `main`, and that the line holds your reference. The author line of a commit may name a tool account; what counts is that the commit is in this repository. These commits stay in the history as a record; they are not removed.
4. **Control of the two sites.** On request, the same line also appears at https://wen-watt.github.io/access-checks.txt and https://wen-crypto.com/access-checks.txt. Open both addresses and find your reference.

The maintainers publish only a reference that is short, plain and harmless, and may decline any other. An answer can take a few days.

## 4. What this shows, and what it does not

**It shows**, on the day of the check, that the account wen-watt answers, that its maintainers can write to this repository, and that they control what the canonical site and the project's own domain serve.

**It does not establish** incorporation, the legal identity of any person, the ownership of a domain registration or of an e-mail domain, eligibility for any outside programme, or that the code is correct or safe.

## 5. What never goes into an issue

Sign-in codes, passwords, keys or seed phrases, account identifiers used for private administration, contact details and confidential application records: on either side. Where an outside service asks to identify a person, that stays apart from this public record and is never published here.

Rights and the line to copy: [RIGHTS.md](../../RIGHTS.md) · the licence: [LICENSE](LICENSE) · every claim and its check: [EVIDENCE.md](../../EVIDENCE.md).
