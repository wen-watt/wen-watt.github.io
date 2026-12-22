# QWS-002 · Threshold update with a challenge window (draft, sandbox)

**Problem.** A shared list (for example a block list root) must not change by one key, or instantly.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

**Rule.** A signer proposes; at least *t* distinct signers' approvals must verify for this exact root;
the change waits `windowSlots`; any signer may veto inside the window; anyone may finalize after it.
One pending update at a time.

**Fixed in review of the draft Anchor code.** The signature check was a stub that returned `true`;
duplicate shares from one node counted toward the quorum; any account could propose;
the "challenge window" had no challenge instruction (only a delay); the public key slot was 32 bytes,
while an ML-DSA-44 key is 1,312 bytes.

**Out of scope until audited libraries exist for Solana programs:** threshold ML-DSA itself.
