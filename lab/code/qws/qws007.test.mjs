// QWS-007, version 2: the vectors, recomputed here; the Rust host tests recompute the same file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { LAYOUT, VECTORS_HEAD, readVectors, digest, entry, keyHash, nextProof, readRegistry } from './qws007.mjs';
const file = readFileSync(new URL('./qws007-vectors.json', import.meta.url)), v = readVectors(file);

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
test('the vectors name their byte layout: walking its fields gives every hash, and the file of layout 0 is frozen', () => {
  const sha = (b) => createHash('sha256').update(b).digest('hex'), le = (n, size) => { const b = Buffer.alloc(size); let x = BigInt(n); for (let i = 0; i < size; i++, x >>= 8n) b[i] = Number(x & 255n); assert.equal(x, 0n); return b; };
  const hex = (s, size) => { const b = Buffer.from(s, 'hex'); assert.equal(b.length, size ?? b.length); return b; };
  const kinds = { text: (s) => Buffer.from(s), bytes: (s) => hex(s), bytes32: (s) => hex(s, 32), 'bytes32[]': (a) => Buffer.concat(a.map((s) => hex(s, 32))), u8: (n) => le(n, 1), u16le: (n) => le(n, 2), u32le: (n) => le(n, 4), u64le: (n) => le(n, 8) };
  const lay = ({ lengthBefore, fields }, value) => Buffer.concat(fields.flatMap(([name, kind, text]) => {
    const b = kinds[kind](text ?? value[name]); if (!lengthBefore) return [b];
    assert.equal(lengthBefore, 'u32be'); return [le(b.length, 4).reverse(), b];
  }));
  assert.deepEqual(v.layout, LAYOUT);
  assert.equal(v.layout.version, 0);
  // Any change of this file is a new layout version with vectors of its own; the Rust host test holds the same hash.
  assert.equal(sha(file), 'f7aabb91b7fd4d82a99cf1341ef332c2932433d4ac051e67c07ca28fd9a30bf3');
  for (const c of v.cases) {
    const value = { ...c, count: c.proofs.length, sortedEntries: [...c.entries].sort() };
    for (const name of ['digest', 'keyHash', 'nextProof']) assert.equal(sha(lay(v.layout[name], value)), c[name], name);
    c.proofs.forEach((proof, i) => assert.equal(sha(lay(v.layout.entry, { ...value, proof })), c.entries[i]));
  }
});
test('the version of the vectors stands at the head, and another version is refused before anything is parsed', () => {
  assert.equal(file.subarray(0, VECTORS_HEAD.length).toString(), '{"format":"QWS-007/vectors/v0",\n');
  const s = file.toString();
  for (const other of [s.replace('/vectors/v0', '/vectors/v1'), s.replace('/vectors/v0', '/vectors/v00'), ' ' + s, JSON.stringify(v), s.slice(VECTORS_HEAD.length), '', VECTORS_HEAD.slice(0, -2), '{"format":"QWS-007/vectors/v2",\n and no JSON at all']) assert.throws(() => readVectors(other), /not a vectors file of version 0/);
  assert.throws(() => readVectors(VECTORS_HEAD), SyntaxError);
  assert.throws(() => readRegistry(Buffer.concat([Buffer.from('QWS7REG2'), Buffer.alloc(200)])), /not a version 2 registry/);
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
