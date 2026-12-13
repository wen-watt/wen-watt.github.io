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
