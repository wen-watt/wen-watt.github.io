# QWS-001 · Nullifier set (draft, sandbox)

**Problem.** A valid one-time proof seen in flight could be sent again.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

**Rule.** `nullifier = SHA-256(len‖"QWS-001/nullifier/v0" ‖ len‖proof ‖ len‖sender ‖ len‖mint ‖ len‖epoch)`.
`len` is the length of the next field as u32 big-endian. The epoch is u64 little-endian, 8 bytes. The entry in the registry is this 32-byte hash and nothing else.

The program that receives the proof computes its nullifier and records it in the same step. A caller cannot supply a ready nullifier.

`proof` is 32 bytes whose meaning the application sets. In the intended use it is the commitment of one record or transfer, and it binds what matters there, such as the destination and the amount. The program does not check that meaning.

The epoch is a number in the instruction. The program does not compare it with the clock.

The same sender gets a fresh nullifier for every new transfer, and a replay of the same transfer is refused. Two different senders get two different nullifiers for the same proof: one use is counted per sender.

**Why exact, not a Bloom filter.** A false positive would refuse an honest payment.

**Capacity.** Required at creation; a full registry refuses with "open a new epoch" and never evicts.

**Fixed in review of the draft Anchor code.** Capacity was never set (every proof would fail); account space missed a field;
a 32 KB array on the stack and created by CPI exceeds Solana limits (use a zero-copy account or an SPL concurrent Merkle tree);
the register instruction took any signer, which allowed griefing by pre-registering someone else's nullifier.

**The deployed program (devnet, `2GZEBj…`).** UseProof (tag 1) computes the entry itself from the signer, so nobody can enter a proof in another sender's name. A version 1 registry is open: any signer may enter a proof, and the places are shared. No other command of the program writes to a registry, because they accept only an account of exactly 376 bytes and a registry has 44 + 32c. The result and its limits: [RESULT.md](../../RESULT.md).
