# Note: IQ.wiki — a short, sourced paragraph on the WEN page about the post-quantum date and the open QWS model

05.12.2026 · Wen Almanac · basis: the QWS page and its live reads of the WEN mint (protocol §149–§185)

## Why

On December 3, 2026 Solana set March 31, 2027 as the target for post-quantum asset security on mainnet. Readers of the WEN page will ask what this means for WEN. The honest answer is short and checkable on-chain: the token itself has no mint authority and no freeze authority, so no key stands behind those facts and nothing has to be migrated; what each holder protects is their own key. An open community model, Quantum Wen Save, documents this with tests.

## How to submit (owner)

1. Sign in to iq.wiki with your own wallet (only the owner signs; keys and seed phrases are entered nowhere except your own wallet).
2. Open https://iq.wiki/wiki/wen → **Edit**.
3. Add the paragraph below at the end of the main text (or under an existing "Technology"/"Tokenomics" heading if there is one). Add the references in the editor's citation field, one per sentence marked [n].
4. Put the edit summary below into "Edit summary". Publish (their confirmation: IPFS + Polygon).
5. Tell me when it is live; I add it to `sources.html` and the QWS log.

Neutral tone only: no prices, no forecasts, no "best", no calls to action. If the editors prefer, drop the last sentence (the link to the model) and keep only the on-chain facts and the Solana date.

---

## Paragraph to add (EN)

**Post-quantum outlook.** On December 3, 2026 the Solana Foundation announced March 31, 2027 as the target for post-quantum asset security on Solana mainnet, through a recovery-key program in which holders can pre-register a key under Falcon-512, ML-DSA-44 or SLH-DSA-128s; it stated that no action is needed by holders at that time [1]. The WEN token is a classic SPL Token mint whose mint authority and freeze authority are both revoked, so its supply cannot be increased and holders cannot be frozen, regardless of the signature scheme used by the network [2]. Any change of cryptography therefore concerns holders' own wallet keys rather than the token, and a token with no authorities cannot be "migrated" on a holder's behalf [1][2]. An open community model, Quantum Wen Save, published in December 2026, reads these facts from the chain and tests related designs in a local Solana virtual machine; it describes itself as an unaudited draft [3].

**References**
1. Solana Foundation, "Solana is going post-quantum" — https://solana.com/news/solana-is-going-post-quantum
2. The WEN mint on Solana (owner program, supply, decimals, mint and freeze authority) — https://solscan.io/token/WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk
3. Quantum Wen Save (open model, English; also in Italian, Chinese and Korean) — https://wen-watt.github.io/lab/qws.html

**Edit summary (EN):**
> Added a short, sourced paragraph on Solana's March 31, 2027 post-quantum target and what it means for WEN: mint and freeze authorities are revoked on-chain, so no key stands behind the token's supply; holders protect their own wallet keys. One reference to an open, unaudited community model that tests this.

---

## What not to add

- No numbers from our tests (43 checks, 30/30, compute units): they belong on our page, where a test keeps them current, not in a wiki that cannot run that test.
- No supply figure: it changes with every burn; the Solscan reference shows the current value.
- No claim that Solana, Jupiter or any framework uses QWS.
- No links to our posts inside the paragraph; one reference to the model is enough.
