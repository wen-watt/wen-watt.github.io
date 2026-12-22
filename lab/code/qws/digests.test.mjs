// The digests D of the four sealed PQ-6 batches and the bytes of their registries, recomputed from public inputs. No network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const j = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const G = j('./digests.json'), I = G.inputs;
const A = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const pk = (s) => { let n = 0n; for (const c of s) n = n * 58n + BigInt(A.indexOf(c)); return Buffer.from(n.toString(16).padStart(64, '0'), 'hex'); };
const sha = (...b) => createHash('sha256').update(Buffer.concat(b)).digest();
const num = (n, len, le = true) => { const b = Buffer.alloc(len); for (let i = 0; i < len; i++) b[le ? i : len - 1 - i] = Number((BigInt(n) >> BigInt(8 * i)) & 255n); return b; };
const proofs = Array.from({ length: I.k }, (_, i) => Buffer.alloc(32, i + 1));
test('D of each sealed batch', () => {
  assert.equal(new Set(G.batches.map((b) => b.D)).size, 4, 'four registries, four digests');
  for (const b of G.batches)
    assert.equal(sha(Buffer.from('QWS-PQ1/batch/v0'), pk(I.qwsProgram), pk(I.mint), pk(b.registry), num(I.epoch, 8), num(I.k, 2), ...proofs).toString('hex'), b.D);
});
test('the registry bytes: header, 17 sorted entries, zeros', () => {
  const L = (x) => Buffer.concat([num(x.length, 4, false), x]);
  const es = proofs.map((p) => sha(...[Buffer.from('QWS-001/nullifier/v0'), p, pk(I.sender), pk(I.mint), num(I.epoch, 8)].map(L))).sort(Buffer.compare);
  assert.deepEqual(es.map((x) => x.toString('hex')), G.registry.entries);
  const all = Buffer.concat([Buffer.from('QWS1'), num(I.capacity, 4), num(I.k, 4), pk(I.mint), ...es, Buffer.alloc(32 * (I.capacity - I.k))]);
  assert.equal(all.length, G.registry.bytes);
  assert.equal(sha(all).toString('hex'), G.registry.sha256);
});
test('the inputs are those of the records', () => {
  const recs = [j('../qws-rs/devnet/pq6-devnet-keeper.json'), j('../qws-rs/devnet/pq6-devnet-6nit2t-keeper.json')];
  assert.equal(recs[1].mint, I.mint); assert.equal(recs[1].epoch, I.epoch);
  for (const b of G.batches) {
    const r = recs.find((x) => x.pqSeal === b.program), s = r.seals[b.seal];
    assert.equal(s.registry, b.registry); assert.equal(s.batch.signature, b.batchSignature); assert.equal(r.payer, I.sender); assert.equal(r.k, I.k); assert.equal(r.qwsProgram, I.qwsProgram);
  }
});
