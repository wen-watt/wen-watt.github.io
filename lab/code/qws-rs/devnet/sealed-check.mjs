// Checks the record of the QWS-007 devnet run without the network: node qws-rs/devnet/sealed-check.mjs [file]
// Everything is computed again from the bytes of the transactions in the record: their Ed25519 signatures, the
// instructions, the digests, the seals (with @noble/post-quantum, if it is installed), the entries and the registries.
// What it cannot show: that the network accepted them. That is what the signatures and slots are for, as long as the
// history of devnet is kept.
import { createPublicKey, verify, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { digest, entry, keyHash, nextProof, readRegistry } from '../../qws/qws007.mjs';

const ABC = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export const base58 = (b) => { let n = BigInt('0x' + (Buffer.from(b).toString('hex') || '0')), s = ''; while (n) { s = ABC[Number(n % 58n)] + s; n /= 58n; } for (const x of b) { if (x) break; s = '1' + s; } return s; };
const sha = (b) => createHash('sha256').update(b).digest('hex');
/** A legacy transaction, read by hand. */
export function readTx(b64) {
  const b = Buffer.from(b64, 'base64'); let i = 0;
  const len = () => { let n = 0, s = 0, x; do { x = b[i++]; n |= (x & 127) << s; s += 7; } while (x & 128); return n; };
  const take = (n) => { const r = b.subarray(i, i + n); assert.equal(r.length, n); i += n; return r; };
  const signatures = Array.from({ length: len() }, () => take(64)), message = b.subarray(i), [signers, roSigned, roUnsigned] = take(3);
  const keys = Array.from({ length: len() }, () => take(32)); take(32);
  const instructions = Array.from({ length: len() }, () => { const program = b[i++], accounts = [...take(len())], data = take(len()); return { program: base58(keys[program]), accounts, data }; });
  assert.equal(i, b.length); assert.equal(signatures.length, signers);
  return { size: b.length, signatures, message, keys, signers, instructions, writable: (k) => (k < signers ? k < signers - roSigned : k < keys.length - roUnsigned) };
}
const signed = (key, message, sig) => verify(null, message, createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), key]), format: 'der', type: 'spki' }), sig);

export async function check(rec) {
  let pq = null; try { pq = { 1: (await import('@noble/post-quantum/falcon.js')).falcon512padded, 2: (await import('@noble/post-quantum/ml-dsa.js')).ml_dsa44 }; } catch { /* the seals are then not checked, and the result says so */ }
  const seen = { transactions: 0, signatures: 0, refusals: 0, records: 0, seals: 0 }, P = rec.program.address, recorded = {};
  const steps = new Map();
  for (const s of rec.steps) {
    const t = readTx(s.tx);
    assert.equal(t.size, s.bytes, s.name); assert.ok(t.size <= 1232, s.name); assert.equal(base58(t.signatures[0]), s.signature, s.name);
    t.signatures.forEach((x, k) => { assert.ok(signed(t.keys[k], t.message, x), `${s.name}: signature ${k}`); seen.signatures++; });
    assert.equal(s.code, s.err?.InstructionError?.[1]?.Custom === undefined ? null : `0x${s.err.InstructionError[1].Custom.toString(16)}`, s.name);
    if (!s.err) for (const x of t.instructions) if (x.program === P && x.data[0] === 4) {
      const [reg, sender] = x.accounts, k = x.data.readUInt16LE(1); assert.equal(x.data.length, 3 + 32 * k, s.name); assert.ok(sender < t.signers && t.writable(reg), s.name);
      const line = s.log.map((l) => l.match(/^Program data: (.*)$/)?.[1]).filter(Boolean).map((l) => l.split(' ').map((y) => Buffer.from(y, 'base64')));
      (recorded[base58(t.keys[reg])] ??= []).push({ signature: s.signature, sender: t.keys[sender], proofs: Array.from({ length: k }, (_, n) => x.data.subarray(3 + 32 * n, 35 + 32 * n).toString('hex')), line });
    }
    steps.set(s.signature, s); seen.transactions++;
  }
  for (const r of rec.refusals) { const s = steps.get(r.signature); assert.ok(s, r.case); assert.equal(s.code, r.want, `${r.seal}: ${r.case}`); assert.notEqual(r.registryUnchanged, false, r.case); seen.refusals++; }
  assert.equal(rec.steps.filter((s) => s.err).length, rec.refusals.length, 'nothing failed but the bad attempts');
  assert.deepEqual(rec.seals.map((s) => s.algorithm), [1, 2]);
  assert.deepEqual(Object.keys(recorded).sort(), rec.seals.map((s) => s.registry).sort(), 'records were made in these two registries only');
  for (const s of rec.seals) {
    const before = readRegistry(Buffer.from(s.registryBefore, 'hex')), bytes = Buffer.from(s.registryAfter, 'hex'), after = readRegistry(bytes), prepared = Buffer.from(s.preparedKey, 'hex');
    assert.equal(before.length, 0); assert.equal(sha(bytes), s.registrySha256); assert.equal(after.keyHash, keyHash(s.algorithm, prepared)); assert.equal(base58(Buffer.from(after.mint, 'hex')), rec.mint);
    const unhex = (a) => { let n = 0n; for (const c of a) n = n * 58n + BigInt(ABC.indexOf(c)); return n.toString(16).padStart(64, '0'); };
    const registry = unhex(s.registry), all = [], did = recorded[s.registry];
    assert.equal(did.length, s.accepted.length);
    for (const [n, a] of s.accepted.entries()) {
      const d = did[n]; assert.equal(d.signature, a.signature); assert.deepEqual(d.proofs, a.proofs); assert.equal(base58(d.sender), a.sender); assert.equal(steps.get(a.signature).cu, a.cu);
      const D = digest({ program: unhex(P), mint: after.mint, registry, algorithm: s.algorithm, sender: d.sender.toString('hex'), epoch: after.epoch, proofs: d.proofs });
      assert.equal(D, a.digest); all.push(...d.proofs); seen.records += d.proofs.length;
      const [l] = d.line; assert.deepEqual([l[0].toString(), l[1].toString('hex'), l[2].toString('hex'), l[3].readUInt16LE(), l[4].readUInt32LE(), l[5].toString('hex')], ['QWS7REC1', registry, d.sender.toString('hex'), d.proofs.length, all.length, D]);
      if (pq) { assert.ok(pq[s.algorithm].verify(Buffer.from(a.seal, 'hex'), Buffer.from(D, 'hex'), Buffer.from(s.rawKey, 'hex')), `${s.seal}: seal ${n}`); seen.seals++; }
    }
    const e = (proof) => entry({ proof, mint: after.mint, epoch: after.epoch });
    assert.deepEqual(after.entries, all.map(e).sort(), 'the registry holds the entries of these proofs and nothing else');
    assert.deepEqual({ ...after, length: 0, entries: [] }, before, 'the header did not change');
    assert.equal(bytes.subarray(89 + 32 * after.length).every((x) => x === 0), true);
    const link = s.accepted.at(-1).proofs[0];
    assert.equal(nextProof(registry, unhex(s.nextRegistry), after.entries.filter((x) => x !== e(link))), link, 'the next registry');
  }
  if (rec.programAtTheEnd) assert.deepEqual([rec.programAtTheEnd.authority, rec.programAtTheEnd.sha256], ['none', rec.program.sha256], 'locked, with the bytes that ran');
  return { ...seen, sealsChecked: Boolean(pq), locked: Boolean(rec.programAtTheEnd) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2] ?? fileURLToPath(new URL('./sealed-devnet-keeper.json', import.meta.url));
  const r = await check(JSON.parse(readFileSync(file, 'utf8')));
  console.log(`${r.transactions} transactions, ${r.signatures} signatures, ${r.refusals} refusals with their codes, ${r.records} records in two registries, ${r.sealsChecked ? `${r.seals} seals verified` : 'seals NOT checked: install @noble/post-quantum'}, ${r.locked ? 'program locked' : 'lock not in the record yet'}: all as the rules say`);
}
