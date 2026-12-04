#!/usr/bin/env bash
# QWS: build the Solana program and run all checks, including LiteSVM.
# Needs: Rust (rustup), Solana CLI (Agave, provides cargo build-sbf), Node 20+.
set -euo pipefail
cd "$(dirname "$0")/.."                       # lab/code/qws-rs
echo "== versions";  rustc --version; cargo --version; solana --version; node --version
echo "== 1/6 rules and program on the host";  cargo test 2>&1 | tee ../qws-rs-host.log
echo "== 2/6 lint";                            cargo clippy --all-targets -- -D warnings
echo "== 3/6 build the program for the Solana VM"; cargo build-sbf --manifest-path qws-program/Cargo.toml
ls -l target/deploy/qws_program.so
echo "== 4/6 LiteSVM";  cd .. && npm install --no-audit --no-fund >/dev/null && npx tsx qws-rs/tests-svm/qws.litesvm.ts 2>&1 | tee qws-rs-litesvm.log
echo "== 5/6 compute units and run fingerprint"; npx tsx qws-rs/tests-svm/qws.cu.ts 2>&1 | tee qws-rs-cu.log
echo "== 6/6 self-audit: every number on lab/qws.html against its source file"; node --test qws/qws-claims.test.mjs 2>&1 | tee qws-claims.log | grep -E "^# (pass|fail)"
echo "== done. Logs: lab/code/qws-rs-host.log, qws-rs-litesvm.log, qws-rs-cu.log, qws-claims.log; report: qws-rs/tests-svm/cu-report.json"
