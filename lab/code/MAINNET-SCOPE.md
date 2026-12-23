# What a mainnet deployment of QWS would protect, and what it would not

One page, written before any mainnet deployment and kept as part of the gate in [QWS-006](qws/specs/QWS-006-pq-seal.md). The result it rests on is stated in [RESULT.md](RESULT.md). Nothing is on mainnet today. Mainnet happens only after this gate and the owner's explicit yes.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

## It would protect
- **One-time records.** A receipt, a warranty or a pass, written once into a QWS-001 registry. A second use by the same sender is refused (`REPLAY 1`). A full registry evicts nothing (`FULL 2`).
- **Exactly what was sealed.** A post-quantum seal (Falcon-512 or ML-DSA-44) covers the digest D of exactly the batch its own transaction writes, when conditions S1 to S5 of [RESULT.md](RESULT.md#when-an-entry-is-sealed) hold. A changed, swapped, dropped or foreign record fails the whole transaction (`4`), and nothing is written.
- **Who may seal.** Each registry has one key, pinned once with the registry's own signature. Any other key is refused (`0x40`) before any signature work. The pin cannot be replaced (`0x44`).
- **The rules themselves.** Programs are deployed with no upgrade key (`--final`, Authority: none). Nobody, including the authors, can change them. A fix would be a new program at a new address.

## It would not protect
- **Against a second sender.** One use is counted per sender. The seal does not name the sender, so the same sealed batch sent from another address would count as new entries. A use that needs one-time for everyone checks the sender, or waits for version 2, whose seal names it ([QWS-007](qws/specs/QWS-007-sealed-registry.md)).
- **The places of a version 1 registry.** Any signer may enter any 32 bytes, so the places are shared (L2). In version 2 only a sealed batch can take a place.
- **Wallets.** Holders' wallets sign with Ed25519 until Solana's own migration. QWS does not change that.
- **Prices, balances or value.** QWS moves no funds and promises no price. It protects a record from forgery, nothing more.
- **Keys you lose or leak.** The key that signs a batch is the issuer's responsibility. A leaked signing key can seal false batches for its own registry; the pin cannot know intent.
- **The cryptography itself.** QWS relies on SHA-256, Falcon-512 and ML-DSA-44 as published; the Lean binding names these assumptions instead of proving them. FIPS 206 (Falcon) is not final. New results on structured lattices were published on November 30, 2026; at the size of ML-DSA-44 they are far out of reach ([CIRG](https://cirg.org/statements/1/)), and for Falcon a separate assessment was asked for and is open. The seal has a number so that it can be replaced: section 11.6 of [the protocol](PROTOCOL.md).
- **Bugs that are already in the code.** Locked programs cannot be patched in place. This is why the proofs, the runs and the verifiable build come first.

## Before mainnet (the gate, QWS-006)
- [x] Devnet run: 22 of 22 refusals with their expected codes; both seals written.
- [x] Records kept unchanged and checked by tests.
- [x] The binding and the pin proved in Lean (30 theorems, no added axioms).
- [x] Devnet program locked (Authority: none).
- [x] Verifiable build, and a deployment from it (Dec 21): qws-pq-seal `6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni` on devnet; the on-chain hash equals the build hash `1d9f6df9d13af61e120d739718255109e482e26ff91cd91e9d8b31ee7e60b396` (solana-verify, `--arch v3`; the same bytes from cargo-build-sbf in CI); locked, Authority: none. Record `qws-rs/devnet/pq6-verified-deploy.json`. The first build (`a6050681…`, SBPFv0) was refused by devnet at deploy and never deployed.
- [x] The seal question settled (December 22): the seal covers transactions that include the check; QWS-001 does not ask for it itself. The exact conditions are S1 to S5 in [RESULT.md](RESULT.md#when-an-entry-is-sealed).
- [x] The recorded PQ-6 suite repeated on `6nit2t…`, the program from the verifiable build: 22 of 22, December 22. Record `qws-rs/devnet/pq6-devnet-6nit2t-keeper.json`.
- Review by people is welcome at any time; for the devnet stage it is not a condition ([DEVNET-STAGE.md](DEVNET-STAGE.md)). No third-party security audit has been made.
- [x] Version 2 of the registry, which demands the seal and names the sender: revision 4 of [QWS-007](qws/specs/QWS-007-sealed-registry.md), on devnet since December 22 at `Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3`, from the verifiable build, 42 of 42 bad attempts refused, locked. What devnet itself says: [`sealed-on-chain.json`](qws-rs/devnet/sealed-on-chain.json).
- [x] This page.
- [x] ⟂ The owner's explicit yes: given on 2026-12-21. The deployment itself is a separate decision, and nothing is on mainnet today.

**WEN · nothing to trust, everything to check.** Devnet only.
