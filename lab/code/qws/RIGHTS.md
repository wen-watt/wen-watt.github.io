# The record of rights: Quantum Wen Save (QWS)

> **Key note.** What was observed, what was made here, what was taken from others, and on what basis. If a basis is missing, the material stays out.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

Reviewed on December 23, 2026 (twice, the second time for section 11 of the protocol), for version 2 (QWS-007, revision 4) and version 1. Next review: a new dependency, a mainnet decision, or a commercial product. This page is a record, not legal advice. The form is schedule D of [the protocol](../PROTOCOL.md).

## What is whose
| | |
|---|---|
| **Observed** | WEN has a fixed address and no mint or freeze key behind it. Anyone can read that. Nobody owns the observation |
| **Made here** | The [recorded decisions](../PROVENANCE.md): the rule, the order of the steps, the digest, the entry, the batch under one seal, the next registry, the name under the seal, the proofs about a model, the tests and the records |
| **Known before us** | One-way hashes and signatures over a hash; one signature over many items; lists of used marks, known from electronic cash, and the word *nullifier* from Zcash; programs without an upgrade key |
| **Not claimed** | WEN, its poem, its character, its name; Solana; the algorithms; the verifiers |

What is ours is the model as a whole: which checks, in which order, over which bytes, with which proof that it holds. Single steps of it are old, and we say so.

## What it is built from
| Input | Used for | Basis | Decision |
|---|---|---|---|
| The WEN mint, read from the network | the ground, by name and address | public facts | named, never claimed |
| The word WEN | to say what the ground is | truthful description. The same word is registered as a mark by others for other goods, for example for a television channel since 2020 | no logo, no claim to speak for WEN |
| Poem, character, community pictures | not in the code and not in this record | no general permission is known to us | not licensed by us |
| `solana-falcon512`, `solana-ml-dsa`, `solana-shake` | the check of the two seals | MIT, Blueshift Labs Limited | used, notices kept in [NOTICE](../NOTICE) |
| Solana crates, SPL Token | the program and its accounts | Apache-2.0 | used unchanged |
| All other Rust crates of `qws-sealed` | build and tests | every one of them offers MIT, Apache-2.0, BSD, Zlib, CC0, the Unlicense or a similar open licence, read from the metadata of the build | used unchanged. None of them forces a licence on our code |
| `@noble/post-quantum`, LiteSVM, `tsx`, TypeScript | tests only | MIT, MIT, MIT, Apache-2.0 | not part of the program |

## Falcon-512 and ML-DSA-44: what we took, what we added
| Taken as it is | Added here, above it | Left alone |
|---|---|---|
| The two algorithms, as their authors and NIST describe them. ML-DSA is [FIPS 204](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.204.pdf); Falcon will be published as [FIPS 206, in development](https://csrc.nist.gov/projects/post-quantum-cryptography/post_quantum_cryptography_standardization) | One seal over a whole batch, and a digest that names the program, the registry, the algorithm, the sender, the epoch and every record (P6, P10) | Every older patent on them. We ask for no right in one and describe none as ours |
| The verifiers of Blueshift, MIT, at fixed versions, without a changed line, and their idea of a prepared key | The key known by the hash of its prepared bytes and bound to one registry (P8, P9); nothing written without a seal (P10); the next registry named under the old seal (P11) | The names of the algorithms and of their makers |
| | The measurement that Falcon-512 has two prices on Solana, 8 or 9 Keccak permutations (P12); the name before the act (P13); the next algorithm takes the next number: 1 and 2 are used, 3 is free | |

The same as a page with its sources: <https://wen-watt.github.io/qws/falcon-512-ml-dsa-44/>

## Patents: what we know about the building blocks
| Block | What is public | What it means here |
|---|---|---|
| **ML-DSA-44** | [FIPS 204](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.204.pdf), item 11, says that the algorithm may be covered by U.S. or foreign patents. It names none | open standard, no number to check. The sentence is a warning and not a finding |
| **Falcon-512** | US 7,308,097 was declared for Falcon in the NIST process. It was filed on December 6, 2002, and its term was extended by 889 days | counted the longest way, that term ended in May 2025, before the first line of QWS |
| **SHA-256** | US 6,829,355 of the U.S. government, [declared royalty-free to the IETF](https://datatracker.ietf.org/ipr/858/). It was granted in 2004 | free to use |
| **Blueshift's verifiers** | MIT, with no word about patents | we know of no claim |
| **The method of QWS as a whole** | not searched to the depth that a clearance needs | open question. A patent attorney answers it before mainnet or a product |

We look at blocks and dates here. We do not read the claims of other people's patents into this page, and we do not say that none exists.

## What leaves this repository
Code under [Apache-2.0](../LICENSE), texts under CC BY 4.0, both with the names of schedule A. Excluded: the names as marks, the poem, the character, the pictures of others.

**WEN · nothing to trust, everything to check.**
