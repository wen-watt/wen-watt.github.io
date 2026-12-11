# qws-pq-verify (QWS-NN-2 measurement program)

One instruction verifies one post-quantum signature (Falcon-512 or ML-DSA-44) over a 32-byte batch
digest, so LiteSVM can measure what that costs inside the Solana VM. A separate workspace: the main
QWS program does not depend on these crates. Not audited, devnet only.

```sh
cargo test --release      # host: real signatures verify, a changed message fails; writes fixtures.json
cargo build-sbf           # the Solana VM build
cd ../.. && npx tsx qws-rs/tests-svm/qws.pq-verify.cu.ts   # writes qws-rs/tests-svm/pq-verify-cu.json
```

Verifiers: `fn-dsa-vrfy` 0.4.0 (Falcon-512, FN-DSA) and `ml-dsa` 0.1.3 (FIPS 204), both pure Rust, no_std.
If a scheme cannot run inside the VM (stack or heap), the script records the error: that is a result too.
