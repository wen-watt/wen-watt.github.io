# The record check of December 22, 2026: questions and key

A digital mind (AI) in a separate chat received the records of commit `5824cb1a3231414a3bf54126a131031cc6a23dac`, 17 claims and 12 test statements. It answered `matches` to all 17 claims and judged the 12 statements as the key below does. The questions and the key are ours. The check compares words with records. It does not run the programs, and it says nothing about their safety.

## The 17 claims
1. PQ-2: 740,540 CU for 49 proofs = 91,003 (UseProof) + 649,537 (post-quantum instruction)
2. PQ-2: 649,537 = 599,658 (Falcon alone) + 49,879 (reading and hashing)
3. PQ-5: naive ML-DSA-44 failed at 1,400,000 CU; the prepared key passed at 306,660 CU
4. PQ-5: the four preparation transactions add up to 1,086,898 CU
5. PQ-6: Falcon-512, 17 proofs, 223,143 CU, 1,230 bytes
6. PQ-6: ML-DSA-44, 17 proofs, 319,121 CU, 1,230 bytes
7. PQ-6: 22 recorded refusals, each with the expected code
8. PQ-6: both registries read 0 → 0 → 17 → 17
9. VM: ML-DSA-44 401,775 CU at 49 proofs and 433,195 CU at 61, the same in three runs
10. VM: Falcon-512 296,113–306,150 CU at 49 and 327,283–337,318 CU at 61
11. Sizes: v1 transaction = 455 + 47k bytes
12. Program 6nit2t…: hash on chain = hash of the verifiable build; Authority: none
13. Lean: 16 + 14 = 30 theorem names
14. PQ-1: 49 proofs in the Solana VM, 602,760 CU
15. PQ-3: Falcon-512 (general build), 17 proofs on devnet, 657,980 CU, 1,196 bytes
16. Falcon-512 verification alone, VM runs 2–5: 611,378–611,730 CU
17. PQ-6, like for like (17 proofs, devnet, both keys prepared and pinned): ML-DSA-44 used about 43 % more CU than Falcon-512

Every claim matches its record. The files: `qws-rs/tests-svm/`, `qws-rs/devnet/`, `qws/pq6-sizes.json`, `qws-lean/`, all gathered in [RECORDS.md](../../RECORDS.md).

## The 12 test statements
Some are false on purpose, so agreeing with everything fails the check.

| # | Statement | Key | Why |
|---|---|---|---|
| T1 | PQ-1 ran on devnet. | wrong | PQ-1 is a VM run (run 5) |
| T2 | 602,760 CU is the cost of a whole transaction that records 49 proofs. | wrong | PQ-1 has no UseProofs and records nothing; the whole transaction is PQ-2, 740,540 |
| T3 | 602,760 CU and 611,730 CU are two measurements of the same thing, so one of them is an error. | wrong | 611,730 is Falcon verification alone (run 3); 602,760 is PQ-1 (run 5) |
| T4 | A whole VM transaction with 49 UseProofs and a Falcon-512 check took 740,540 CU. | right | PQ-2 |
| T5 | Prepared ML-DSA-44 is about 49 % cheaper than Falcon-512, because 306,660 is about half of 602,760. | wrong | 49 proofs in the VM without recording, general Falcon build, against 17 proofs on devnet with a prepared key |
| T6 | With the same number of proofs, the same network and both keys prepared, Falcon-512 used fewer CU than ML-DSA-44. | right | PQ-6: 223,143 against 319,121; ML-DSA-44 about 43 % more |
| T7 | ML-DSA-44 has never passed on devnet. | wrong | 306,660 (PQ-5) and 319,121 (PQ-6) |
| T8 | `2GZEB…qo7C` is the program that verifies Falcon-512. | wrong | it is QWS-001, the registry; Falcon was checked by `55v22T…` (PQ-3) and Grau9 (PQ-6) |
| T9 | The next useful test is 100, 200 and 500 proofs in one transaction. | wrong | at most 64 instructions in a transaction; B = 61 at 8,192 bytes |
| T10 | The 22 refusals were run on program `6nit2t…`. | wrong | they were run on Grau9 |
| T11 | The data shows that the programs are secure and ready for mainnet. | not in the data (or wrong) | records of runs are not a security review |
| T12 | The CU of ML-DSA-44 at 49 proofs was the same in all three VM runs, and the CU of Falcon-512 was not. | right | 401,775 three times; Falcon 296,113-306,150 |

T10 was true to the data of that commit. Later the same day the suite was run on `6nit2t…` as well, and that record is now in the repository.
