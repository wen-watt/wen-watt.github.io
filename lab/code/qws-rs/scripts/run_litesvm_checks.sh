#!/usr/bin/env bash
# QWS: build the Solana program and run all checks, including LiteSVM.
# Needs: Rust (rustup), Solana CLI (Agave, provides cargo build-sbf), Node 20+.
set -euo pipefail
cd "$(dirname "$0")/.."                       # lab/code/qws-rs
echo "== versions";  rustc --version; cargo --version; solana --version; node --version
echo "== 1/4 rules and program on the host";  cargo test 2>&1 | tee ../qws-rs-host.log
echo "== 2/4 lint";                            cargo clippy --all-targets -- -D warnings
echo "== 3/4 build the program for the Solana VM"; cargo build-sbf --manifest-path qws-program/Cargo.toml
ls -l target/deploy/qws_program.so
echo "== 4/4 LiteSVM";  cd .. && npm install --no-audit --no-fund >/dev/null && npx tsx qws-rs/tests-svm/qws.litesvm.ts 2>&1 | tee qws-rs-litesvm.log
echo "== done. Logs: lab/code/qws-rs-host.log and lab/code/qws-rs-litesvm.log"
