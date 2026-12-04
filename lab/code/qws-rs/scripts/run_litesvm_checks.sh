#!/usr/bin/env bash
# QWS: build the Solana program and run all checks, including LiteSVM.
# Needs: Rust (rustup), Solana CLI (Agave, provides cargo build-sbf), Node 20+.
set -euo pipefail
cd "$(dirname "$0")/.."                       # lab/code/qws-rs
echo "== versions";  rustc --version; cargo --version; solana --version; node --version
echo "== 1/5 rules and program on the host";  cargo test 2>&1 | tee ../qws-rs-host.log
echo "== 2/5 lint";                            cargo clippy --all-targets -- -D warnings
echo "== 3/5 build the program for the Solana VM"; cargo build-sbf --manifest-path qws-program/Cargo.toml
ls -l target/deploy/qws_program.so
echo "== 4/5 LiteSVM";  cd .. && npm install --no-audit --no-fund >/dev/null && npx tsx qws-rs/tests-svm/qws.litesvm.ts 2>&1 | tee qws-rs-litesvm.log
echo "== 5/5 compute units and run fingerprint"; npx tsx qws-rs/tests-svm/qws.cu.ts 2>&1 | tee qws-rs-cu.log
echo "== done. Logs: lab/code/qws-rs-host.log, qws-rs-litesvm.log, qws-rs-cu.log; report: qws-rs/tests-svm/cu-report.json"
