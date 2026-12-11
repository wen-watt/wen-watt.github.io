// QWS-NN-2: the post-quantum overlay, with real signatures over a real batch digest.
// Library: @noble/post-quantum 0.7.1. Run: cd lab/code && node --test qws/pq-overlay.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { falcon512padded } from '@noble/post-quantum/falcon.js';
import { ml_dsa44 } from '@noble/post-quantum/ml-dsa.js';
import { nullifier } from './nullifier.mjs';
import { overlay, overlayTable, extraInstruction } from './pq-overlay.mjs';
import { txSize } from './batch-constant.mjs';

// A batch digest: SHA-256 over the nullifiers of the proofs in the batch.
const batchDigest = (k) => {
  const h = createHash('sha256');
  for (let i = 0; i < k; i++) h.update(nullifier({ proofCommitment: 'p' + i, senderCommitment: 'signer', mint: 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk', epoch: 805 }));
  return new Uint8Array(h.digest());
};

test('legacy layout: Falcon-512 leaves room for 7 proofs; with its key, or ML-DSA-44 at all, nothing fits', () => {
  assert.equal(extraInstruction(666), 670);
  const f = overlay('Falcon-512');
  assert.deepEqual([f.bytesBound, f.B, f.size], [7, 7, txSize(7, 1) + 670]);
  assert.ok(f.size <= 1232 && txSize(8, 1) + 670 > 1232, '7 fits, 8 does not');
  assert.equal(overlay('Falcon-512', { withPublicKey: true }).fitsAtAll, false);
  assert.equal(overlay('ML-DSA-44').fitsAtAll, false);
  assert.equal(overlay('ML-DSA-44', { withPublicKey: true }).fitsAtAll, false);
});

test('v1 limit (estimate under the same layout): Falcon-512 64 (trace binds), with key 50; ML-DSA-44 32, with key 3', () => {
  const t = overlayTable();
  const pick = (s, k, fmt) => t.rows.find((r) => r.scheme === s && r.withPublicKey === k && r.format === fmt).B;
  assert.equal(t.base, 22);
  assert.equal(pick('Falcon-512', false, 'v1 (estimate)'), 64);
  assert.equal(pick('Falcon-512', true, 'v1 (estimate)'), 50);
  assert.equal(pick('ML-DSA-44', false, 'v1 (estimate)'), 32);
  assert.equal(pick('ML-DSA-44', true, 'v1 (estimate)'), 3);
});

test('real signatures over a 7-proof batch digest: Falcon-512 is 666 bytes and verifies; ML-DSA-44 is 2,420 and verifies', () => {
  const d = batchDigest(7);
  const fk = falcon512padded.keygen();
  const fs = falcon512padded.sign(d, fk.secretKey);
  assert.equal(fs.length, 666);
  assert.equal(falcon512padded.verify(fs, d, fk.publicKey), true);
  assert.equal(falcon512padded.verify(fs, batchDigest(8), fk.publicKey), false, 'a different batch does not verify');
  const mk = ml_dsa44.keygen();
  const ms = ml_dsa44.sign(d, mk.secretKey);
  assert.equal(ms.length, 2420);
  assert.equal(ml_dsa44.verify(ms, d, mk.publicKey), true);
  assert.equal(ml_dsa44.verify(ms, batchDigest(6), mk.publicKey), false);
});
