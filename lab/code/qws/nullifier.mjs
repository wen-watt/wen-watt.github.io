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
  // capacity is required and checked: a registry created without one is refused,
  // instead of silently refusing every proof later.
  constructor({ capacity } = {}) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error('capacity must be a positive integer');
    this.capacity = capacity; this.used = new Set();
  }
  // Exact set: no false positives (a Bloom filter could reject an honest proof).
  consume(n) {
    if (this.used.has(n)) return { ok: false, reason: 'replay: this proof was already used' };
    if (this.used.size >= this.capacity) return { ok: false, reason: 'registry full: open a new epoch' };
    this.used.add(n);
    return { ok: true };
  }
  get size() { return this.used.size; }
}

// The proof is verified and its nullifier consumed in ONE step, by the same program.
// A separate, permissionless "register" step would let anyone who sees a proof in flight
// register its nullifier first and block the honest payment (griefing).
export function verifyAndConsume(set, { proof, verify }) {
  if (!verify(proof)) return { ok: false, reason: 'invalid proof' };
  return set.consume(nullifier(proof));
}
