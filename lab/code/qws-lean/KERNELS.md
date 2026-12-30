# Second opinions: the 77 theorems under six checkers

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

`check.sh` asks Lean's own kernel whether the 77 theorems hold, with the standard axioms only. A proof assistant is as sound as its kernel, so Lean is designed to be checked again by kernels written independently of it, and the Lean 4.36.0 distribution carries several. This file records one run of all of them over the same theorems, and a negative control: a false theorem that every one of them must refuse.

Rerun: `bash kernels.sh --negative` in this folder (about twenty minutes on an ordinary machine).

## Run of December 30, 2026

Lean 4.36.0 (commit `611c117bfaf7b7ae1cfcf246ce6fba31e8f509e9`), Linux x86_64. Repository revision tested: `ace2046b6049f5f2beab11377dc41d787cad817d` of wen-watt/qws (the Lean files are the same in `lab/code/qws-lean/` of the main repository).

The export: lean4export 3.1.0 wrote the four modules `QWS`, `Binding`, `Sealed`, `Sorted` and everything they import (the core library `Init`) into one file of 6,580,429 lines. All 77 named theorems are in it, beside 174 theorems that Lean generates for our definitions.

| Checker | Written in | Independent of Lean's kernel | Input | Verdict | Time |
|---|---|---|---|---|---|
| leanchecker `--fresh` | C++ (Lean's kernel) | no: a fresh replay of every declaration from the compiled files | each module and all it imports | accepted, all four | 47 to 57 s each |
| leanchecker-paranoid `--fresh` | C++ (Lean's kernel, stricter mode) | no | each module and all it imports | accepted, all four | 55 to 59 s each |
| con-leche `--verified` | Lean, with a machine-checked proof that it never accepts a proof of False | yes | the export | accepted 59,097 declarations | 56 s |
| con-ron `--verified` | Rust, a port of con-leche | yes | the export | accepted 59,097 declarations | 65 s |
| nanoda_bin 0.4.17 | Rust | yes | the export; only `propext`, `Classical.choice`, `Quot.sound` permitted | checked 60,579 declarations, no type-checker errors | 44 s |
| lean4lean, branch `arena-v4.36.0`, commit `932afa1` | Lean, a port of the official kernel | yes, as a second implementation | each module and all it imports | checked 64,105 / 64,189 / 64,326 / 64,503 declarations | 73 to 91 s each |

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

## What this shows, and what it does not

**It shows** that the proofs of the 77 theorems are accepted by six checkers, four of them implemented apart from Lean's kernel, each with the standard axioms only; and that all six refuse a falsehood that was slipped past the kernel, and name it, while the three that read an export accept its true twin, added the same way.

**It does not show**
- that the statements say what we mean: a kernel checks a proof against its statement, and the definitions of the model (about 1,300 lines in this folder) are for a reader to compare with the rule;
- that the Rust program does what the Lean model says: that is tested, not proved;
- that the seal is unforgeable: `binding_many` holds under the named hypothesis `hUnforge`, and 9 of the 77 theorems carry a named hypothesis;
- anything about a third-party security audit: none has been made.

## Credits

The checkers are the work of others, and we name them first. con-leche and con-ron: the Lean FRO. nanoda: Chris Bailey (github.com/ammkrn/nanoda_lib). lean4lean: Mario Carneiro (github.com/digama0/lean4lean). lean4export, leanchecker and the Lean kernel: the Lean developers. The idea of checking one proof under several independent kernels, with a deliberately false input as a control, comes from the practice of the Lean community around the large formal proofs of 2026.
