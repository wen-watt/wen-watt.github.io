// QWS-007, version 2: the vectors, recomputed here; the Rust host tests recompute the same file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { digest, entry, keyHash, nextProof, readRegistry } from './qws007.mjs';
const v = JSON.parse(readFileSync(new URL('./qws007-vectors.json', import.meta.url), 'utf8'));

test('every vector is what the specification gives', () => {
  assert.ok(v.cases.length >= 3);
  for (const c of v.cases) {
    assert.equal(digest(c), c.digest);
    const e = c.proofs.map((proof) => entry({ proof, mint: c.mint, epoch: c.epoch }));
    assert.deepEqual(e, c.entries);
    assert.equal(keyHash(c.algorithm, Buffer.from(c.keySample, 'hex')), c.keyHash);
    assert.equal(nextProof(c.registry, c.next, [...e].sort()), c.nextProof);
  }
});
test('every field of the batch changes the digest', () => {
  const c = v.cases[1], other = 'ab'.repeat(32), seen = new Set([c.digest]);
  const variants = [...['program', 'mint', 'registry', 'sender'].map((f) => ({ ...c, [f]: other })), { ...c, algorithm: 2 }, { ...c, epoch: '2028' },
    { ...c, proofs: c.proofs.slice(1) }, { ...c, proofs: [c.proofs[1], c.proofs[0], ...c.proofs.slice(2)] }, { ...c, proofs: [other, ...c.proofs.slice(1)] }];
  for (const x of variants) seen.add(digest(x));
  assert.equal(seen.size, variants.length + 1);
});
test('the entry leaves the sender out: one proof counts once for everyone in one registry', () => {
  const [c] = v.cases, args = { proof: c.proofs[0], mint: c.mint, epoch: c.epoch };
  assert.equal(entry({ ...args, sender: 'ab'.repeat(32) }), entry(args));
});
test('the reader takes only the exact layout', () => {
  const c = v.cases[3], e = [...c.entries].sort(), d = Buffer.alloc(89 + 32 * 30);
  d.write('QWS7REG1', 'latin1'); d.writeUInt32LE(30, 8); d.writeUInt32LE(28, 12); Buffer.from(c.mint, 'hex').copy(d, 16); d[48] = 2;
  Buffer.from(c.keyHash, 'hex').copy(d, 49); d.writeBigUInt64LE(BigInt(c.epoch), 81); e.forEach((x, i) => Buffer.from(x, 'hex').copy(d, 89 + 32 * i));
  const r = readRegistry(d);
  assert.deepEqual([r.capacity, r.length, r.mint, r.algorithm, r.keyHash, r.epoch, r.entries], [30, 28, c.mint, 2, c.keyHash, 2027n, e]);
  assert.throws(() => readRegistry(d.subarray(0, d.length - 1)), /wrong size/);
  const t = Buffer.from(d); t.write('QWS7SIG1', 'latin1'); assert.throws(() => readRegistry(t), /not a version 2 registry/);
  const s = Buffer.from(d); d.copy(s, 89, 121, 153); assert.throws(() => readRegistry(s), /not sorted/);
});
