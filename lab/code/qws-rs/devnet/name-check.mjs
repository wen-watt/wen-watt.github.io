// Checks the record of the name run without the network: node qws-rs/devnet/name-check.mjs [file]; without a file: your own run, or the keeper's record
// From the bytes of the transactions alone: their Ed25519 signatures, the name as SHA-256 of the exact record and the
// registry, the digest, both post-quantum seals (with @noble/post-quantum, if it is installed), the entry and the account.
import { createHash, createPublicKey, verify } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { base58, readTx } from './sealed-check.mjs';
import { digest, entry, keyHash, readRegistry } from '../../qws/qws007.mjs';
import { check as complete, isNamed, key, nameProof } from '../../qws/naming.mjs';
const sha = (b) => createHash('sha256').update(b).digest('hex'), root = new URL('../../', import.meta.url), read = (p) => readFileSync(new URL(p, root));
export async function check(rec) {
  let pq = null; try { pq = { 1: (await import('@noble/post-quantum/falcon.js')).falcon512padded, 2: (await import('@noble/post-quantum/ml-dsa.js')).ml_dsa44 }; } catch { /* the seals are then not checked, and the result says so */ }
  const manifest = read(rec.manifest.path), adoption = read(rec.adoption.path), m = JSON.parse(manifest);
  assert.equal(sha(manifest), rec.manifest.sha256); assert.equal(sha(adoption), rec.adoption.sha256); assert.equal(m.implementation.artifactSha256, sha(adoption));
  assert.deepEqual(complete(m, JSON.parse(read('qws/provenance.json'))), []);
  assert.deepEqual([rec.program.address, rec.program.authority, rec.program.sha256], ['Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3', 'none', '64facbc8395e5dc03595bcd9fca00d559b9744aaa649ce3b3b1b1afe484956e2']);
  const steps = new Map(); let signatures = 0, seals = 0;
  for (const s of rec.steps) {
    const t = readTx(s.tx); assert.equal(base58(t.signatures[0]), s.signature, s.name); assert.equal(t.size, s.bytes, s.name);
    t.signatures.forEach((x, k) => { assert.ok(verify(null, t.message, createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), t.keys[k]]), format: 'der', type: 'spki' }), x), s.name); signatures++; });
    steps.set(s.signature, { ...s, t });
  }
  assert.deepEqual(rec.refusals.map((r) => [r.seal, r.want]), ['Falcon-512', 'ML-DSA-44'].flatMap((s) => [[s, '0x50'], [s, '0x50'], [s, '0x5a']]));
  for (const r of rec.refusals) { assert.equal(steps.get(r.signature).code, r.want, r.case); assert.equal(r.registryUnchanged, true, r.case); }
  assert.equal(rec.steps.filter((s) => s.err).length, rec.refusals.length); assert.deepEqual(rec.seals.map((s) => s.algorithm), [1, 2]);
  for (const s of rec.seals) {
    const { t, err } = steps.get(s.signature), i = t.instructions.find((x) => x.program === rec.program.address), name = nameProof(s.registry, manifest);
    assert.equal(err, null); assert.equal(i.data.toString('hex'), `040100${name}`); assert.equal(name, s.name); assert.equal(base58(t.keys[i.accounts[0]]), s.registry);
    const after = Buffer.from(s.registryAfter, 'hex'), g = readRegistry(after), sender = t.keys[i.accounts[1]];
    assert.equal(base58(sender), rec.sender); assert.equal(g.keyHash, keyHash(s.algorithm, Buffer.from(s.preparedKey, 'hex')));
    const D = digest({ program: key(rec.program.address).toString('hex'), mint: g.mint, registry: key(s.registry).toString('hex'), algorithm: s.algorithm, sender: sender.toString('hex'), epoch: g.epoch, proofs: [name] });
    assert.equal(D, s.digest); assert.deepEqual(g.entries, [entry({ proof: name, mint: g.mint, epoch: g.epoch })], 'the name is the first and only entry'); assert.ok(isNamed(s.registry, after, manifest));
    if (pq) { assert.ok(pq[s.algorithm].verify(Buffer.from(s.sealBytes, 'hex'), Buffer.from(D, 'hex'), Buffer.from(s.rawKey, 'hex')), s.seal); seals++; }
  }
  return { transactions: steps.size, signatures, seals, pq: Boolean(pq) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rec = JSON.parse(readFileSync(process.argv[2] ?? ['./name-devnet.json', './name-devnet-keeper.json'].map((f) => fileURLToPath(new URL(f, import.meta.url))).find(existsSync), 'utf8')), r = await check(rec);
  console.log(`${r.transactions} transactions, ${r.signatures} signatures, 6 refusals, ${r.pq ? `${r.seals} post-quantum seals verified` : 'seals NOT checked: install @noble/post-quantum'}: P13 is named in both registries, on the ground of WEN`);
  for (const s of rec.seals) console.log(`${s.seal}: registry ${s.registry}, slot ${s.slot}, ${s.time}, ${s.signature}`);
}
