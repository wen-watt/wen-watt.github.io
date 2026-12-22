# QWS-001 · Nullifier set (draft, sandbox)

**Problem.** A valid one-time proof seen in flight could be sent again.

**Rule.** `nullifier = SHA-256(len‖"QWS-001/nullifier/v0" ‖ len‖proof ‖ len‖sender ‖ len‖mint ‖ len‖epoch)`.
The program that verifies the proof consumes its nullifier in the same step. There is no separate register instruction.

`proof` is the commitment of one transfer: it binds the destination and the amount. So the same sender gets a fresh nullifier for every new transfer, and a replay of the same transfer is refused. Two different senders get two different nullifiers for the same proof: one use is counted per sender.

**Why exact, not a Bloom filter.** A false positive would refuse an honest payment.

**Capacity.** Required at creation; a full registry refuses with "open a new epoch" and never evicts.

**Fixed in review of the draft Anchor code.** Capacity was never set (every proof would fail); account space missed a field;
a 32 KB array on the stack and created by CPI exceeds Solana limits (use a zero-copy account or an SPL concurrent Merkle tree);
the register instruction took any signer, which allowed griefing by pre-registering someone else's nullifier.
