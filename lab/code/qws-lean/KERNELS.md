# Second opinions: the 77 theorems under six checkers

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

Version 1.0. It is a document and no decision: it adds no right and takes none. It has a date of its own, made in the same way as the date of the trust proof: [`KERNELS-1`](../qws/adoption/README.md). A change of this text is a new version with a new record.

`check.sh` asks Lean's own kernel whether the 77 theorems hold, with the standard axioms only. A proof assistant is as sound as its kernel, so Lean is designed to be checked again by kernels written independently of it, and the Lean 4.36.0 distribution carries several. This file records one run of all of them over the same theorems, and two controls: a false theorem that every one of them must refuse, and a proof resting on an extra axiom that the axiom gate must refuse.

Rerun: `bash kernels.sh --negative` in this folder (about twenty minutes on an ordinary machine).

## Run of December 30, 2026

Lean 4.36.0 (commit `611c117bfaf7b7ae1cfcf246ce6fba31e8f509e9`), Linux x86_64. Repository revision tested: `ace2046b6049f5f2beab11377dc41d787cad817d` of wen-watt/qws (the Lean files are the same in `lab/code/qws-lean/` of the main repository, and have not changed since).

The export: lean4export 3.1.0 wrote the four modules `QWS`, `Binding`, `Sealed`, `Sorted` and everything they import (the core library `Init`) into one file of 6,580,429 lines, SHA-256 `67dbc711559e4006c0c1f94949fbc3d70aca803ab75d40363f29bc569fb1d2c6`. Every export so far gave the same file: three on our machine and one on GitHub's (`ubuntu-24.04`, the CI run of the same day), so a rerun can compare its hash with this one (`kernels.sh` prints it). All 77 named theorems are in it, beside 174 theorems that Lean generates for our definitions. The export declares four axioms: `propext`, `Classical.choice`, `Quot.sound`, and `sorryAx`, which lives in `Init` as the axiom behind `sorry`.

| Checker | Written in | Line of design | Input | Verdict | Time |
|---|---|---|---|---|---|
| leanchecker `--fresh` | C++ | 1, Lean's kernel: a fresh replay of every declaration from the compiled files | each module and all it imports | accepted, all four | 47 to 57 s each |
| leanchecker-paranoid `--fresh` | C++ | 1, Lean's kernel in a stricter mode | each module and all it imports | accepted, all four | 55 to 59 s each |
| lean4lean, branch `arena-v4.36.0`, commit `932afa1` | Lean | 1, the same algorithm as Lean's kernel, implemented a second time | each module and all it imports | checked 64,105 / 64,189 / 64,326 / 64,503 declarations | 73 to 91 s each |
| con-leche `--verified` | Lean, with a machine-checked proof that it never accepts a proof of False | 2 | the export | accepted 59,097 declarations | 56 s |
| con-ron `--verified` | Rust, a port of con-leche | 2 | the export | accepted 59,097 declarations | 65 s |
| nanoda_bin 0.4.17 | Rust | 3 | the export; only `propext`, `Classical.choice`, `Quot.sound` permitted | checked 60,579 declarations, no type-checker errors | 44 s |

Counted plainly: six checkers; four implementations apart from Lean's C++ kernel; three lines of design. lean4lean is a separate implementation, but of the same algorithm as Lean's kernel, so it belongs to line 1; con-ron is a port of con-leche.

nanoda drops a declared axiom that is not permitted (here `sorryAx`) and fails on any declaration that uses it (see the axiom control), so its clean run also says that none of the 60,579 declarations uses `sorry`. Its one note, "Unable to print axioms", comes from its report printer after the check.

The lean4lean binary inside the Lean 4.36.0 distribution reads the files of an earlier nightly, so this run built lean4lean from its branch made for 4.36.0; `kernels.sh` runs it when `LEAN4LEAN` points to that build. The declaration counts differ because each checker counts generated records differently.

## Negative control

A throwaway module, `NegCtl`, adds two theorems by the same route, with Lean's kernel check switched off (`debug.skipKernelTC`): a true twin, `NegCtl.good : True := True.intro`, and a false one, `NegCtl.bad : False := True.intro`. The module is built in a temporary folder and never enters the repository. Each checker must refuse the false theorem and name it; the three that read an export are also given the true twin alone, and must accept it. So a refusal comes from the false statement, not from the route that added it.

| Checker | The false theorem | The true twin alone |
|---|---|---|
| leanchecker | refused: declaration type mismatch, `NegCtl.bad` has type `True`, expected `False` | (replays the whole module) |
| leanchecker-paranoid | refused, the same mismatch | (replays the whole module) |
| lean4lean | refused: `at NegCtl.bad: (kernel) declaration type mismatch` | (replays the whole module) |
| con-leche | invalid: type mismatch in theorem `NegCtl.bad` | accepted |
| con-ron | rejected: type mismatch in declaration, at `NegCtl.bad` | accepted |
| nanoda_bin | refused: `assertion failed: self.def_eq(u, v)`, exit code 101; it names no declaration, so the script asks for `def_eq` | accepted |

lean4lean prints a panic of its pretty printer before the refusal; the refusal itself is the type mismatch above.

## Axiom control

A kernel checks that every proof has the type it claims. An axiom is a declaration without a proof, and a kernel accepts it as such. Which axioms a proof may rest on is a separate gate: Lean's `#print axioms`, which `check.sh` runs for all 77 theorems, and the readers of an export, which are told what is permitted. To show that gate at work, the module `AxCtl` declares `axiom AxCtl.cheat : False` and proves `AxCtl.viaAxiom : 1 = 2` from it.

| Checker | `AxCtl.viaAxiom`, which rests on an extra axiom |
|---|---|
| Lean's `#print axioms` (the gate of `check.sh`) | names `AxCtl.cheat`: refused by the gate |
| leanchecker, leanchecker-paranoid, lean4lean | accepted, by design: the proof has its type, and the axiom is a declaration |
| con-leche | refused: non-standard axiom `AxCtl.cheat` |
| con-ron | declined: non-standard axiom |
| nanoda_bin | refused: the axiom is not permitted, so it is dropped, and the proof that uses it is not found (exit code 101) |

## What this shows, and what it does not

**It shows** that the proofs of the 77 theorems are accepted by six checkers, four of them implemented apart from Lean's kernel, in three lines of design, each with the standard axioms only; that all six refuse a falsehood that was slipped past the kernel, and name it, while the three that read an export accept its true twin, added the same way; and that a proof resting on an extra axiom is refused by the axiom gate and by the three export readers.

**It does not show**
- that the statements say what we mean: a kernel checks a proof against its statement, and the definitions of the model (about 1,300 lines in this folder) are for a reader to compare with the rule;
- that the Rust program does what the Lean model says: that is tested, not proved;
- that the seal is unforgeable: `binding_many` holds under the named hypothesis `hUnforge`, and 9 of the 77 theorems carry a named hypothesis;
- that Lean's logic with its three standard axioms is consistent: every proof in Lean assumes it, and no consistent system strong enough for arithmetic can prove its own consistency (Gödel, 1931);
- anything about a third-party security audit: none has been made.

## Reading of December 30, 2026

A digital mind (AI) read this file the day it was written and answered seven questions. We read the answer against the record. What held is in this file now; what did not hold is left out.

| The reading said | What we did, with its check | What we left out, and why |
|---|---|---|
| Count lines of design, not checkers: lean4lean shares the algorithm of Lean's kernel, con-ron is a port of con-leche | the table and the sentence below it: six checkers, four implementations apart from Lean's C++ kernel, three lines of design | its count left con-leche out as a line of its own; con-leche and con-ron are line 2 |
| Add a control that type-checks but rests on a forbidden axiom | the axiom control above, run by `kernels.sh --negative` | its example of a "substituted eliminator": in Lean that needs an axiom or a switched-off kernel, which the two controls already cover |
| Pin the runner and check the hash of the tools | both workflows run on `ubuntu-24.04` and check the SHA-256 of the Lean 4.36.0 archive, which holds every checker but lean4lean | its call to pin lean4lean: it was pinned already, at commit `932afa14` |
| Name the export and its integrity | the SHA-256 of the export, the same on every run, on our machine and on GitHub's | — |
| Write down that the axioms are assumed consistent | the fourth line of "It does not show" | — |
| nanoda's note "Unable to print axioms" is harmless | agreed; the axioms of the export are now named above | — |
| The note of con-leche on `Lean.Syntax` does not weaken the check | agreed for our theorems | its reason: the export readers read lean4export records, not source text; the note says that one nested type of `Init` is rebuilt inside the checker |
| Five statements checked against the rule | — | none of its five theorem names is in the catalogue (`qws/theorems/index.json`): the reading had no access to the files. Checking statements against the rule stays open, for a reader |

## Credits

The checkers are the work of others, and we name them first. con-leche and con-ron: the Lean FRO. nanoda: Chris Bailey (github.com/ammkrn/nanoda_lib). lean4lean: Mario Carneiro (github.com/digama0/lean4lean). lean4export, leanchecker and the Lean kernel: the Lean developers. Checking one proof again with independent kernels is what these tools are made for; the two controls were written for this run.
