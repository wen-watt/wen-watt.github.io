// QWS-001 sandbox: a nullifier set against replay of a one-time proof.
// Model only. In a real program the set lives on-chain; here it is a Set in memory.
import { createHash } from 'node:crypto';

const DOMAIN = 'QWS-001/nullifier/v0';

// Every field is length-prefixed, so ("ab","c") and ("a","bc") never collide.
export function nullifier({ proofCommitment, senderCommitment, mint, epoch }) {
  const h = createHash('sha256');
  for (const part of [DOMAIN, proofCommitment, senderCommitment, mint, String(epoch)]) {
    const b = Buffer.from(String(part));
    const len = Buffer.alloc(4); len.writeUInt32BE(b.length);
    h.update(len); h.update(b);
  }
  return h.digest('hex');
}

export class NullifierSet {
  constructor() { this.used = new Set(); }
  // Exact set: no false positives (a Bloom filter could reject an honest proof).
  consume(n) {
    if (this.used.has(n)) return { ok: false, reason: 'replay: this proof was already used' };
    this.used.add(n);
    return { ok: true };
  }
  get size() { return this.used.size; }
}
