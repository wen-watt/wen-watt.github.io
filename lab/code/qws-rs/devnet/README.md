# QWS on devnet: the result, what each part means, and how to repeat it

**Quantum Wen Save (QWS) is WEN's open specification for one-time records on Solana.** A receipt, a warranty or a pass is written once, sealed by a post-quantum key, and nobody holds a key that could change the rule.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

**Why WEN.** WEN has had no mint key and no freeze key since its launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record. The runs below use a test mint. The WEN token on mainnet (`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`) is not changed by them.

Devnet only. Proved in Lean, run on chain, records read from outside. **WEN · nothing to trust, everything to check.**

## The result at a glance

A multisig app such as Squads shows an approval: who signed, and how many of the signers. QWS shows a record: what was written, which key sealed it, and what was refused. A parallel of form only; Squads' result is on mainnet and is theirs, ours is on devnet.

| QWS batch, December 21, 2026 | Falcon-512 | ML-DSA-44 |
|---|---|---|
| Status | ✅ recorded | ✅ recorded |
| Records written | 17 of 17 | 17 of 17 |
| Key | ✅ pinned to its registry | ✅ pinned to its registry |
| Cost of the whole transaction | **223,143 CU**, 1,230 bytes | **319,121 CU**, 1,230 bytes |
| Bad attempts refused | **11 of 11** | **11 of 11** |
| Registry before → after refusals → after the batch → at the end | 0 → 0 → 17 → 17 | 0 → 0 → 17 → 17 |
| Who can change the rule | nobody (Authority: none) | nobody (Authority: none) |

Every transaction is in [`pq6-devnet-keeper.json`](pq6-devnet-keeper.json).

## The technologies, decoded

| Term | In plain words | What it does in QWS | What we recorded |
|---|---|---|---|
| **QWS-001** (nullifier registry) | a list of used tickets | writes each record once; a second use is refused | locked on devnet since Dec 14 |
| **UseProof** | punching one ticket | one instruction writes one record | 17 in one transaction |
| **Digest D** (SHA-256) | a fingerprint of the whole box | covers program, mint, registry, epoch, count and every record in order | one changed bit gives another D |
| **Falcon-512** (FN-DSA) | a compact post-quantum signature | seals D | 666-byte signature, 223,143 CU for the batch |
| **ML-DSA-44** (FIPS 204) | the NIST standard post-quantum signature | seals the same D under the same rule | 2,420-byte signature, 319,121 CU for the batch |
| **Prepared key** | heavy work done once | the key is expanded into an account, and later checks only read it | Falcon 1,024 bytes; ML-DSA 20,544 bytes, 4 transactions, 1,086,898 CU in PQ-5 |
| **Key pin** | one stamp registered to one box | ties one key to one registry, once, with the registry's own signature | 14,316 CU and 22,502 CU |
| **CU** (compute units) | the work Solana counts | shows what a check costs in work, not in money | limit 1,400,000 per transaction |
| **Batch constant B** | how many records fit | set by transaction size and instruction count, not by our choice | 17 here; 22 without a seal; 61 at 8,192 bytes |
| **Lean 4** | a proof checked by a machine | proves the batch binding and the pin in a model, with named assumptions | 30 theorems, standard axioms only |
| **Verifiable build** | a recipe anyone can repeat | the bytes on chain equal the bytes of the public build | `1d9f6df9…b396` |
| **Authority: none** | no master key | nobody can change a program after it is locked, including us | every QWS program here |

The Falcon-512 and ML-DSA-44 verifiers in PQ-5 and PQ-6 are Blueshift's open work (MIT). The binding, the pin and the registry are QWS.

## The checks, decoded

Each was sent to devnet once per seal. The program refused all 22, and the registry did not change.

| What was tried | Code | Meaning | What it protects |
|---|---|---|---|
| one record changed | 4 | the seal does not cover this batch | the text of a record |
| two records swapped | 4 | same | the order |
| one record dropped | 4 | same | the count |
| another epoch | 4 | same | the time frame |
| 17 records the key never signed | 4 | same | the origin |
| no key pinned yet | 0x40 | the registry has no key | a registry before setup |
| a valid seal by another key | 0x40 | not the registry's key | who may seal |
| the pinned key account rewritten | 0x40 | the key bytes changed | the key itself |
| a pin without the registry's signature | 0x45 | the registry did not agree | who may set the key |
| a second pin | 0x44 | a pin is never replaced | the key for good |
| the same batch again | 1 | REPLAY: already used | "used once per sender" |

## Who checked what

| Check | Result | Limit |
|---|---|---|
| Record tests (`node --test`) | pages and records say the same numbers | they compare, they do not attack |
| Host stress test | ML-DSA-44: 1 accepted, 9,180 refused; Falcon-512: 1 accepted, 5,153 refused | off chain |
| Solana VM in CI, three runs | ML-DSA-44 at 49 records: 401,775 CU each time | a local VM |
| Verifiable build | `6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni`: hash on chain = hash of the build | same code, not safe code |
| Outside digital mind (AI), [record check](../../qws/reviews/record-check-2026-12-22.md) (Dec 22) | 17 of 17 claims matched the records, 12 of 12 test statements judged correctly | compares words with records; it does not run the programs |

**When an entry is sealed:** conditions S1 to S5 in [RESULT.md](../../RESULT.md#when-an-entry-is-sealed); the limits are L1 to L8 there. The same 22 of 22 are recorded on `6nit2t…`, the program from the verifiable build. To repeat that build: `solana-verify build qws-rs/qws-pq-seal --library-name qws_pq_seal --arch v3`. How the stage was checked: [DEVNET-STAGE.md](../../DEVNET-STAGE.md).

---

# How to repeat it

Paths are written for `wen-watt/wen-watt.github.io`. In [`wen-watt/qws`](https://github.com/wen-watt/qws) leave out `lab/code/`.

## PQ-3: Falcon-512 over one batch (December 14)

**For QWS:** the first post-quantum seal over a batch on devnet: 17 records, 657,980 CU. **For WEN:** the first two programs of the specification locked with no key, like the mint itself.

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

**For QWS:** the second lattice under the same rule. **For WEN:** the seal can be replaced, the rule stays.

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

**For QWS:** both seals like for like, and each registry with its own key. **For WEN:** the full set in one place: written once, sealed, pinned, refused by name, no key behind it. ("S1" is our name for the set of refusals decoded above.)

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

### The same suite on the program from the verifiable build

`6nit2t…` is already deployed and locked, so nothing is built or deployed. `QWS_SEAL` makes fresh registries and accounts and writes its own file.

```bash
cd lab/code && npm install
export QWS_SEAL=6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni
npx tsx qws-rs/devnet/pq6.ts prepare
#    run the printed line in qws-rs/qws-pq-seal
npx tsx qws-rs/devnet/pq6.ts run      # writes qws-rs/devnet/pq6-devnet-6nit2t.json
```

Recorded on December 22, 2026: **22 of 22** with the same codes; Falcon-512 223,287 CU, ML-DSA-44 318,988 CU; both registries 0 → 0 → 17 → 17. Record: [`pq6-devnet-6nit2t-keeper.json`](pq6-devnet-6nit2t-keeper.json). Check: `node --test lab/code/qws/pq6-verified-run.test.mjs`.

## QWS-007: version 2, one program for the registry and the seal

**For QWS:** nothing is written without a seal, the seal names the sender, and a proof counts once for everyone. **For WEN:** the whole rule in one place, and no key behind it.

The program is `qws-sealed`. The bytes come from the verifiable build in CI, so that the hash on chain can be compared with a build that anyone can repeat.

```bash
# 0. about 3 devnet SOL for the program and the accounts
solana balance -u devnet -k ~/.config/solana/qws-devnet.json

# 1. in lab/code: the packages, the program from the release of wen-watt/qws, its hash, and an address for it
npm install
mkdir -p qws-rs/devnet/local
curl -L -o qws-rs/devnet/local/qws_sealed.so https://github.com/wen-watt/qws/releases/download/qws-sealed-devnet/qws_sealed.so
solana-verify get-executable-hash qws-rs/devnet/local/qws_sealed.so
solana-keygen new -s --no-bip39-passphrase -o qws-rs/devnet/local/qws-sealed-id.json

# 2. deploy, then the whole run: keys, registries, 42 bad attempts, eight sealed batches (about ten minutes)
solana program deploy qws-rs/devnet/local/qws_sealed.so --program-id qws-rs/devnet/local/qws-sealed-id.json -u devnet -k ~/.config/solana/qws-devnet.json
npx tsx qws-rs/devnet/sealed.ts run

# 3. check the record without the network
node qws-rs/devnet/sealed-check.mjs qws-rs/devnet/sealed-devnet.json

# 4. only if everything is as expected: lock it, no upgrade key left, and add the state on chain to the record
solana program set-upgrade-authority $(solana-keygen pubkey qws-rs/devnet/local/qws-sealed-id.json) --final -u devnet -k ~/.config/solana/qws-devnet.json
npx tsx qws-rs/devnet/sealed.ts show
```

`run` can be repeated: every run makes its own accounts, keys and proofs. The secret halves of the post-quantum keys never leave the process that signs, and `local/` is never committed. The record is `sealed-devnet.json`; the one of December 22 is kept as [`sealed-devnet-keeper.json`](sealed-devnet-keeper.json), with the bytes, the log and the signatures of all 113 transactions. `node qws-rs/devnet/sealed-check.mjs` checks it without the network.

**The run of December 22, 2026:** `Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3`, 42 of 42 bad attempts were refused, 128 records in two registries of 64. The program is locked: it has no upgrade key. 28 records in one transaction of 1,221 bytes: 191,484 CU with Falcon-512, 287,280 CU with ML-DSA-44. To hear it from devnet and not from us:
```bash
node qws-rs/devnet/on-chain.mjs
```
It needs no key and sends nothing. [`sealed-on-chain.json`](sealed-on-chain.json) is what it wrote after the lock: 113 transactions named the program then, one is the deployment and 112 are steps of the run (one more step, the test mint, does not name it). Since December 23 there are 32 more, from the run below. Spec: [`QWS-007`](../../qws/specs/QWS-007-sealed-registry.md).

## The name under the seal: P13 in two registries

**For QWS:** the first proof of a new registry says which protocol it follows. **For WEN:** the ground is named under both post-quantum seals.

```bash
# in lab/code; about 0.35 devnet SOL, a few minutes
npm ci && npx tsx qws-rs/devnet/name.ts
node qws-rs/devnet/name-check.mjs
```

The script uses the locked program `Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3` and refuses any other bytes. It checks the record first; if one field is missing, nothing is sent. Then it makes one registry per seal and tries three things that must fail: the name sealed by a foreign key (`0x50`), a record with one bit changed (`0x50`), and the same name twice (`0x5a`). **The run of December 23, 2026:** 33 transactions, 6 of 6 refused, 0.072 SOL of devnet. The name stands in `5mTbfDV6pcvtfb2vir456gEWrEYAYqyusiEmqoqSbako` (Falcon-512, slot 536,226,735, 176,459 CU) and in `85hiAxKysNXGupNTCm8yBziSeGrNzq2kf8GKpiMQvwHB` (ML-DSA-44, slot 536,227,215, 272,407 CU). The record: [`name-devnet-keeper.json`](name-devnet-keeper.json). The meaning: [the protocol, section 9](../../PROTOCOL.md#9-between-two-clocks-the-time-of-a-decision).
