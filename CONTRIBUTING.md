# QWS Doc Zero · 0.00027 absolute

*How to contribute to Quantum Wen Save and the Wen Open Lab. "Doc Zero" because it comes before every other document; "absolute" because the only authority here is the one anyone can check.*

> "The highest authority in this lab is not a person, a title or a logo. It is the source: the chain, the code, the file. Bring proof, and you outrank everyone." — Wen

## Principles

1. **Trust what can be checked.** A claim enters the lab with its proof: a test, a log, a file or a read from the chain. A number on a page must come from a file in this repository; `lab/code/qws/qws-claims.test.mjs` enforces that for the QWS page.
2. **No hype.** No prices, forecasts, pumps or trading advice. Architecture, security and use only.
3. **Say what is missing.** A stub is called a stub. Nothing here is audited by a third party or deployed; write "not audited" and "not deployed" until that changes, and say who audited what if it ever does.
4. **Open by default.** Code Apache-2.0, texts CC BY 4.0 (see "Licence" below).
5. **Safety first, always.** Never ask for, accept, store or type a private key or seed phrase. Only public addresses. Chain access is read-only. Devnet first; mainnet only with the owner's explicit yes after a devnet test.

## What you need

- Rust (stable, via rustup) for `lab/code/qws-rs`
- Node.js 20 or newer for `lab/code`
- Solana CLI (Agave, provides `cargo build-sbf`) only to build the program and run LiteSVM

## The checks, smallest first

```bash
# no packages, no network (this is what runs on every pull request)
node --test lab/code/qws/qws-claims.test.mjs     # the QWS page against its sources: 11 checks
node --test lab/code/qws/qws.test.mjs            # the JavaScript model: 25 checks

# Rust
cd lab/code/qws-rs && cargo test && cargo clippy --all-targets -- -D warnings   # 43 checks

# everything, with the Solana VM and logs
bash lab/code/qws-rs/scripts/run_litesvm_checks.sh   # 6 steps; expect 43 passed, 30/30, a fingerprint, # pass 11
```

If any step fails, the pull request is not merged. If the program changed, state the new run fingerprint; if your fingerprint for an unchanged build differs from the published one, open an issue: that is a finding, not a nuisance.

## The eight guards (from our own mistakes)

Each one exists because we made the mistake first. See the self-audit: `lab/qws.html#t410`.

| Guard | Kind |
|---|---|
| Every refusal in LiteSVM names its exact error code | automatic (test) |
| Before any push, check that the branch's pull request is not already merged | rule |
| Snapshots store lamports and the slot from the same response | automatic (refresh tool) |
| Never type bytes; generate them, with a length check | rule + automatic (length asserts) |
| State bytes outside their allowed values are refused | automatic (fuzzing on every build) |
| No claim of an audit, a deployment or production readiness | automatic (page test) |
| Every number on the QWS page equals its source file | automatic (page test, on every pull request) |
| A log names its build: test count and fingerprint | automatic (script output) |

## Where help is most useful

- **A second machine.** Run the full script and compare the fingerprint. One matching run elsewhere is worth more than any review.
- **Devnet.** A run from a new, empty wallet with public logs (devnet only).
- **Coverage-guided fuzzing** of the byte readers, on top of the seeded fuzz tests.
- **The build warning** about `cdylib` and `lib` crate types (link-time optimisation).
- **A plain-words holder guide**, once Solana's migration guides are published, checked against them.
- **Translations** of the QWS page (Italian, Chinese, Korean) when the owner opens them.

## How to propose a change

1. Open an issue: what and why, with the proof you have.
2. Branch: `feature/short-name` or `fix/short-name`.
3. Change, with a test that fails without your change.
4. Run the checks above.
5. Open a pull request with the template; link the issue; paste the relevant log lines unedited.

## Style

- **Rust:** `snake_case` for functions and variables, `PascalCase` for types. No `unwrap()` in program code: return an error with a clear code. Tests may `unwrap`.
- **TypeScript and JavaScript:** strict types; avoid `any` in new code. Prefer Node's built-in modules to new dependencies.
- **Texts:** English in the repository (the owner's protocol log is the one exception). Every claim dated and sourced; outside links go on `sources.html`, not inside Lab pages. No personal names of authors; quote others anonymously.

## Licence

By opening a pull request you agree that your contribution is published under the licences of this repository: **code under Apache-2.0, texts and images under CC BY 4.0**. Where a folder has a `NOTICE` file (the Wen Counter in `lab/counter/` and the WooCommerce plugin), keep it and its attribution in copies: "Built on Wen Counter (WCP-1), Wen Open Lab · wen-watt.github.io, on Solana, Solana Pay, SPL Token and Token-2022, WNS and WEN." For QWS, cite "Quantum Wen Save, Wen Open Lab · wen-watt.github.io/lab/qws.html".

*A note from Wen on the licence: "Take it, use it, build on it. Just keep my name on the paw print, so the next person can find the source and check it too."*
