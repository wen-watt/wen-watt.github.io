# QWS on devnet: how the stage was checked, and why we do not wait

December 22, 2026. A decision of the WEN project, with its reasons and its limits. Take it, repeat it, build on it.

## Checked three ways
| Way | What it covers | Result |
|---|---|---|
| **Proved** | every case of the rule, inside a model with named assumptions | 30 theorems in Lean 4: 16 on the registry, 14 on the batch binding and the pin; standard axioms only |
| **Run** | real programs on Solana devnet and in the Solana VM | 22 of 22 bad attempts refused with the expected code; both seals wrote 17 of 17; ML-DSA-44 at 49 records cost 401,775 CU in three of three runs. On the host: 14,333 altered batches or signatures refused |
| **Read from outside** | whether our claims say what our records say | an outside AI: 17 of 17 claims matched, 12 of 12 test statements judged correctly, 8 of them false on purpose |

The bytes are open too: the program `6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni` has the hash of the build anyone can repeat.

## Why this decision
1. **More opinions would not change these results.** A theorem holds for every case of its model, a transaction stays on the chain, and a build gives the same bytes to everyone.
2. **Nothing of value is at stake on devnet.** Waiting would protect no one; open records help everyone who wants to check.
3. **The door stays open.** Anyone may still review the programs, and a finding is answered in public ([REVIEW.md](REVIEW.md)). A review by people is welcome. It is no longer a condition for closing the devnet stage.
4. **No mind is ranked above another.** A biological mind asked the questions and ran the programs, digital minds computed and compared. The result rests on what can be repeated, not on who said it.

## The limits, so the weight is honest
- Tests show that what we tried was refused. They cannot show that nothing else exists.
- Lean proves the model, not the compiled program. SHA-256, Falcon-512 and ML-DSA-44 are assumptions.
- The outside AI compared claims with records. It did not test the programs. No third-party security audit has been made.
- **The seal covers transactions that include the seal check.** QWS-001 is a separate program and does not ask for the seal itself (settled on December 22 by reading its source). To know that a batch is sealed, look for the check in its transaction. If a use needs the registry itself to demand the seal, that is version 2: a new program at a new address.

## State of the stage
- [x] Both seals, the pin and the refusals recorded on devnet (`Grau9…`).
- [x] Verifiable build, deployed and locked (`6nit2t…`).
- [x] The seal question settled: scope stated above.
- [ ] The same 22 refusals on `6nit2t…`: being run; the record is added here when it lands.
- Reviewer applications for the Lean part (three, December 11) stay open on their side.

Mainnet is a separate decision. Nothing is deployed there.

**WEN · nothing to trust, everything to check.**
