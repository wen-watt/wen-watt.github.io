# QWS on devnet: build, deploy, run, lock, check

Anyone can repeat the PQ-3 run. Devnet only; `pq3.ts` refuses any other network. Use a one-time CLI key: never import a wallet you use for real value, never share a seed phrase.

```bash
# 0. one-time devnet key and free devnet SOL (or faucet.solana.com with the public address)
solana-keygen new --no-bip39-passphrase -o ~/.config/solana/qws-devnet.json
solana config set --url https://api.devnet.solana.com --keypair ~/.config/solana/qws-devnet.json
solana airdrop 2

# 1. build
cd lab/code/qws-rs && cargo build-sbf --manifest-path qws-program/Cargo.toml
cd qws-pq-verify && cargo test --release && cargo build-sbf && cd ..

# 2. deploy (about 1.2 devnet SOL)
solana program deploy target/deploy/qws_program.so --program-id target/deploy/qws_program-keypair.json --max-len 40000
solana program deploy qws-pq-verify/target/deploy/qws_pq_verify.so --program-id qws-pq-verify/target/deploy/qws_pq_verify-keypair.json --max-len 130000

# 3. local account keys (kept in devnet/local/, never committed), then the Falcon signature over D
cd .. && npx tsx qws-rs/devnet/pq3.ts prepare
#    run the printed line in qws-rs/qws-pq-verify: QWS_PROGRAM=.. QWS_MINT=.. QWS_REG=.. cargo test --release devnet_fixture -- --ignored

# 4. run: two refusals (Custom 4, registry unchanged), then the signed batch of 17
npx tsx qws-rs/devnet/pq3.ts run

# 5. lock: no upgrade key left, for anyone
solana program set-upgrade-authority <QWS-001 id> --final
solana program set-upgrade-authority <qws-pq-verify id> --final
solana program show <id>     # Authority: none
```

Our run: QWS-001 `2GZEBjHFcYdE2s2gavz1uVA296meVqanWeSAWic7qo7C`, qws-pq-verify `55v22TexRcutk6r7kc8U8LLZNkP36n3tfJxXpfXc99UG`, both `Authority: none`; every signature in [`pq3-devnet-keeper.json`](pq3-devnet-keeper.json). Spec: [`QWS-004`](../../qws/specs/QWS-004-pq-batch-binding.md).

## PQ-5: ML-DSA-44 with a prepared key (path A)

Same batch rule as PQ-3, but the seal is ML-DSA-44. Its public key is prepared once into a 20,544-byte account (Blueshift `solana-ml-dsa`, MIT), so the VM never expands the matrix on its stack. QWS-001 is the program already locked on devnet; the run uses a new registry and a new verifier program, `qws-pq-mldsa`.

```bash
# 0. free devnet SOL for the one-time key (about 1.5 SOL for deploy + accounts)
solana config set --url https://api.devnet.solana.com --keypair ~/.config/solana/qws-devnet.json
solana airdrop 2

# 1. build and test (the verifier crate uses Rust edition 2024: if build-sbf refuses it, update the Solana tools first)
cd lab/code/qws-rs/qws-pq-mldsa && cargo test --release && cargo build-sbf && cd ..

# 2. deploy the new verifier (QWS-001 stays as it is)
solana program deploy qws-pq-mldsa/target/deploy/qws_pq_mldsa.so --program-id qws-pq-mldsa/target/deploy/qws_pq_mldsa-keypair.json

# 3. local account keys, then a fresh ML-DSA-44 key signs D once (its secret is dropped)
cd .. && npx tsx qws-rs/devnet/pq5.ts prepare
#    run the printed line in qws-rs/qws-pq-mldsa: QWS_PROGRAM=.. QWS_MINT=.. QWS_REG=.. cargo test --release devnet_fixture -- --ignored

# 4. run: write key and signature, the naive ML-DSA path on the locked qws-pq-verify (expected to fail: the evidence), prepare the key (4 tx), three refusals (Custom 4, registry unchanged), the signed batch of 17
npx tsx qws-rs/devnet/pq5.ts run

# 5. lock it
solana program set-upgrade-authority <qws-pq-mldsa id> --final
solana program show <qws-pq-mldsa id>     # Authority: none
```

Send back `pq5-devnet.json` and the `program show` output; they are kept as `pq5-devnet-keeper.json`. Spec: [`QWS-005`](../../qws/specs/QWS-005-mldsa44-path-a.md).

### Result, December 21, 2026 (recorded in [`pq5-devnet-keeper.json`](pq5-devnet-keeper.json))

| Step | Result | CU |
|---|---|---|
| naive ML-DSA-44 on the locked qws-pq-verify (scheme 2) | failed, ProgramFailedToComplete | 1,400,000 |
| prepare polynomials 0..4 · 5..9 · 10..14 · 15..19 + hash | ok | 246,425 · 246,446 · 246,452 · 347,575 |
| one changed proof · two swapped · 17 unsigned | Custom 4, registry 0 → 0 | 306,177 · 306,177 · 306,147 |
| signed batch of 17 + ML-DSA-44 check, 1,196 bytes | ok, registry 0 → 17 | **306,660** |

Program `qws-pq-mldsa` `BM98jHBsE1aW8RYg4iniXhjvgFMgxYj9rPSSiQULRN1k`: Authority: none (program data `4dvJUGbrhDniPmq8kD3LTaYWdny41CMtSb6iFMnJaXK6`, slot 535,477,960). Registry `CdMwfJYs5c6vDTkHHKPj5aNTPPBU4L5YpmiUNRkSAH5k`. Check: `node --test lab/code/qws/pq5-record.test.mjs`.

## PQ-6: one program, two prepared seals, the key pinned, S1 on chain (QWS-006)

`qws-pq-seal` checks a prepared Falcon-512 (Blueshift `solana-falcon512`) or a prepared ML-DSA-44 (Blueshift `solana-ml-dsa`) over D. Each key is pinned to its own registry, once, with the registry's signature. QWS-001 stays the locked program. Two new registries are used: one per seal.

```bash
cd lab/code/qws-rs/qws-pq-seal && cargo test --release && cargo build-sbf && cd ..
solana program deploy qws-pq-seal/target/deploy/qws_pq_seal.so --program-id qws-pq-seal/target/deploy/qws_pq_seal-keypair.json
cd .. && npx tsx qws-rs/devnet/pq6.ts prepare
#    run the printed line in qws-rs/qws-pq-seal (cargo test ... devnet_fixture -- --ignored)
npx tsx qws-rs/devnet/pq6.ts run
solana program set-upgrade-authority <qws-pq-seal id> --final
solana program show <qws-pq-seal id>
```

`run` makes the accounts, prepares both ML-DSA keys (4 transactions each) and pins each key to its registry. For each seal it then sends 11 refusals, each with its expected code, and the signed batch of 17. It writes `pq6-devnet.json`, which is kept as `pq6-devnet-keeper.json`. The run is one-shot: a pin cannot be made twice, so a second run needs new registries (delete `local/pq6-registry-*.json`).

### Result, December 21, 2026 (recorded in [`pq6-devnet-keeper.json`](pq6-devnet-keeper.json))

| | Falcon-512, prepared | ML-DSA-44, prepared |
|---|---|---|
| batch of 17 + seal, 1,230 bytes | **223,143 CU** | **319,121 CU** |
| pin, once per registry | 14,316 CU | 22,502 CU |
| forged batches (5 kinds) | code 4, 209,792–222,428 CU | code 4, 315,705–318,451 CU |
| no pin · unpinned key · rewritten key | 0x40 ×3 | 0x40 ×3 |
| pin unsigned · second pin · replay | 0x45 · 0x44 · 1 | 0x45 · 0x44 · 1 |
| registry | 0 → 0 → 17 → 17 | 0 → 0 → 17 → 17 |

S1 on devnet: 22 of 22 refusals with the expected code. Program `qws-pq-seal` `Grau9scRs5vrF1X8qXvb5hwNnnWKdSkyJgP7d7rvD2Zu`; registries Falcon `AV7ek3YAq7J47xuu87rj518eEU9ZBipzi2UPATBmFRY5`, ML-DSA `Dh8VFWEKhrEgWZqwWeJJdLigjoFDsK5neQEcrBeXrPVx`. Check: `node --test lab/code/qws/pq6-record.test.mjs`.
