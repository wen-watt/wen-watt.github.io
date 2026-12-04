<!-- QWS Doc Zero · 0.00027 absolute. Read CONTRIBUTING.md first. -->

## What changes, and why

<!-- One or two sentences. Link the issue if there is one. -->

## Proof

- [ ] `node --test lab/code/qws/qws-claims.test.mjs` passes (the page against its sources)
- [ ] `node --test lab/code/qws/qws.test.mjs` passes
- [ ] If Rust changed: `cargo test` and `cargo clippy --all-targets -- -D warnings` in `lab/code/qws-rs`
- [ ] If the program changed: `bash lab/code/qws-rs/scripts/run_litesvm_checks.sh`, log attached, new fingerprint stated
- [ ] Every new number on a page comes from a file or a log in this pull request, not from memory

## The rules (all must hold)

- [ ] No private key, seed phrase or secret anywhere, not even a test one typed by hand
- [ ] No bytes typed by hand: generated from a snapshot or a log, with a length check
- [ ] No prices, forecasts or trading advice; no claim of an audit, a deployment or readiness for production
- [ ] Read-only chain access; devnet before mainnet
- [ ] I checked that the branch I push to does not belong to an already merged pull request
