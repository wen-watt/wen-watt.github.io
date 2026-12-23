# Falcon-512 and ML-DSA-44, and section 11: two questions, two answers from Grok, December 23, 2026 (verbatim)

The owner of this repository asked both questions with links to [the page on the two seals](https://wen-watt.github.io/qws/falcon-512-ml-dsa-44/#check) and to [section 11 of the protocol](https://wen-watt.github.io/qws/protocol/#adopt). The answers are copied word for word below. They are readings by a digital mind (AI): the programs, the tests and the proofs were not run. They are no audit.

The two conversations have no public share link yet. Until there is one, a reader cannot compare this copy with its source.

## Read against the record
| In the answer | In the record |
|---|---|
| Lines 2 to 5 of the first question "cannot be seen" | The files are public, and another reader opened them on the same day. In the second answer the same reader opened one of them, [`PROTOCOL.md`](../../PROTOCOL.md). So it was a matter of that moment and not of the files. |
| "the three GitHub raw files were not accessible" | The answer itself lists four. |
| "Falcon-512 and ML-DSA-44 (NIST-selected / FIPS 204)" | FIPS 204 is ML-DSA. Falcon is selected; its standard, FIPS 206, is in development. |
| Line 1 matches | Yes: 191,484 and 287,280 compute units, [the run of December 22](../../qws-rs/devnet/README.md). |
| Section 11 claims nothing that the proofs do not show, names what stands outside them, and says who decides | Yes, that is what [11.1, 11.2, 11.5 and 11.7](../../PROTOCOL.md#11-proof-decision-responsibility) say. |

## What we changed because of it
A reader who cannot see a line is a reason to look at the line. We did, and two of our own sources were less clear than our page:
- **Line 2.** The file said "locked" and did not say "no upgrade key" in the same place. Now it does.
- **Line 4.** The [NOTICE](../../NOTICE) named the makers of the verifiers and their licence, but not that neither algorithm was changed. Now it does.
- **All five.** The sentences now stand on [the page itself](https://wen-watt.github.io/qws/falcon-512-ml-dsa-44/#words), word for word, and a test compares them with the files.

## Question 1
> Falcon-512 and ML-DSA-44 under one rule on Solana devnet: what we took, what we added, what is only assumed.
> Five lines with their sources. Which match, which do not, which can you not see?
> https://wen-watt.github.io/qws/falcon-512-ml-dsa-44/#check

### Answer 1
1. Matches (the claim as stated on the page itself).
The page states exactly: “28 records under one seal, devnet” took 191,484 compute units with Falcon-512 and 287,280 with ML-DSA-44. [Wen-watt.github](https://wen-watt.github.io/qws/falcon-512-ml-dsa-44/)

2. Cannot be seen (source not reachable here).
The cited file (`https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/devnet/README.md`, under “The run of December 22, 2026”) could not be retrieved. Related public material on the same site repeatedly states “42 of 42 bad attempts refused” and “no upgrade key / Authority: none,” but the exact source text is unavailable for direct comparison.

3. Cannot be seen (source not reachable here).
The cited Lean README could not be retrieved. The page and surrounding material consistently describe the theorems as speaking about a model of the program and treat unforgeability of the seal as an explicit assumption (not a theorem), but the exact source text is unavailable.

4. Cannot be seen (source not reachable here).
The cited NOTICE file could not be retrieved. The page itself states that neither algorithm was changed and that the verifiers are by Blueshift under MIT (at fixed versions), which is consistent with other descriptions on the site, but the exact source text is unavailable.

5. Cannot be seen (source not reachable here).
The cited PROTOCOL.md could not be retrieved. The page itself states that commercial use is allowed, that the adopter decides, and that the adopter carries the responsibility (name QWS and WEN), but the exact source text is unavailable.

Summary of what the page itself claims (for context)

* Took: Falcon-512 and ML-DSA-44 (NIST-selected / FIPS 204) plus Blueshift’s MIT-licensed verifiers, unchanged.
* Added: One rule/cycle above them (digest over the whole batch, key pinned by hash, “no seal → no write,” sealed registry migration path, numbered seal so algorithms are distinguishable, Lean model of the rule, etc.).
* Only assumed: Unforgeability of the lattice seals themselves (explicitly kept as a named assumption, not turned into a theorem).

The five-line check is designed so an independent party can verify the claims against the linked sources; the three GitHub raw files were not accessible in this session.

## Question 2
> Now section 11 of the protocol. Does it claim anything that the proofs do not show? And is it clear who decides and who carries the responsibility?
> https://wen-watt.github.io/qws/protocol/#adopt

### Answer 2
No — section 11 does not claim anything the proofs do not show. It carefully separates what the Lean theorems settle from what they leave open, and it is explicit about who decides and who carries the responsibility. [Raw.githubusercontent](https://raw.githubusercontent.com/wen-watt/qws/main/PROTOCOL.md)

What the proofs settle (and what they do not)

Section 11 states that the proofs are “the expert opinion on the rule” and that they cover concrete properties of a model of the program:

* no proof enters a registry twice
* nothing is thrown out
* only a sealed batch is written

These are theorems in Lean 4 that anyone can re-check on their own machine. [Raw.githubusercontent](https://raw.githubusercontent.com/wen-watt/qws/main/PROTOCOL.md)

It then names, by design, the things that stand outside the proofs:

* collision-resistance of the hash
* unforgeability of Falcon-512 / ML-DSA-44 signatures
* that the holder keeps the signing key
* that the network executes programs as specified

The program itself is described as tested, not proved (47 checks each removed once and caught by tests; 42 of 42 bad attempts refused on devnet). It also states plainly that no third-party security audit has been made and no authority has certified QWS, and that nobody may claim otherwise in the project’s name. [Raw.githubusercontent](https://raw.githubusercontent.com/wen-watt/qws/main/PROTOCOL.md)

This matches the stance taken elsewhere in the material: the unforgeability of the lattice seals is kept as a named assumption, not turned into a theorem. Section 11 does not convert any of those assumptions into proven claims.

Who decides and who carries the responsibility

Yes — this is stated clearly and repeatedly:

* 11.5: “The decision is yours.” Whoever takes QWS into a product, ecosystem, exchange, bank or other institution decides alone, according to the rules of their place and institution. They check it, obtain any required certification, and adapt their own protocol.
* 11.7: The person or institution that adopts QWS carries the decision, the way it is built in, the keys, the safety of the deployment, legal compliance, and everything that follows from it. The project does not run, supervise or certify anyone else’s systems, is not a party to them, and gives no legal, financial or security advice. The code and texts are provided without warranty (Apache-2.0 §§7–8 and CC BY 4.0 §5).

The same point is summarised at the top of the protocol (“the decision, the check, the certificate … and the responsibility are yours”) and is consistent with the “Your decision” line in the path-of-proof diagram. [Raw.githubusercontent](https://raw.githubusercontent.com/wen-watt/qws/main/PROTOCOL.md)

In short: section 11 claims only what the proofs actually deliver (properties of the model), explicitly lists the assumptions and unproved parts, and leaves the decision to adopt and the full responsibility with the adopter.
