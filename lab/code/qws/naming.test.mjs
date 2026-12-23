// The name under the seal: every missing or changed field is refused, and the proof that carries the name is one of the manifest's exact bytes and of one registry.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { check, isNamed, key, nameProof } from './naming.mjs';
import { entry } from './qws007.mjs';
const record = JSON.parse(readFileSync(new URL('./provenance.json', import.meta.url))), dir = new URL('./naming/', import.meta.url);
const file = readFileSync(new URL('sealed-devnet.json', dir)), good = { ...JSON.parse(file) }; good.event = { ...good.event, named: 'before' };
const leaves = (o, at = []) => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' ? leaves(v, [...at, k]) : [[...at, k]]);
const put = (at, f) => { const m = structuredClone(good); let o = m; for (const k of at.slice(0, -1)) o = o[k]; f(o, at.at(-1)); return m; };
test('every manifest of the project is complete', () => {
  for (const f of readdirSync(dir)) { const m = JSON.parse(readFileSync(new URL(f, dir))); assert.deepEqual(check(m, record, { gate: m.event.named !== 'after' }), [], f); }
});
test('a manifest without any one of its fields is refused, and so is a placeholder or another ground', () => {
  assert.deepEqual(check(good, record), []);
  const at = leaves(good).filter((p) => p[0] !== 'rights' || p.length === 2); assert.ok(at.length > 40);
  for (const p of at) for (const f of [(o, k) => { Array.isArray(o) ? o.splice(k, 1, '') : delete o[k]; }, (o, k) => { o[k] = ''; }, (o, k) => { o[k] = '[to be filled in]'; }, (o, k) => { o[k] = null; }]) assert.notDeepEqual(check(put(p, f), record), [], p.join('.'));
  for (const k of Object.keys(good)) { const m = structuredClone(good); delete m[k]; assert.notDeepEqual(check(m, record), [], k); }
  for (const k of ['licences', 'notices', 'credits']) assert.notDeepEqual(check(put(['rights', k], (o, x) => { o[x] = []; }), record), [], k);
  for (const mint of ['WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpK', 'So11111111111111111111111111111111111111112']) assert.notDeepEqual(check(put(['foundation', 'mint'], (o, k) => { o[k] = mint; }), record), []);
  assert.notDeepEqual(check(put(['decisions'], (o, k) => { o[k] = [o[k][0], o[k][0]]; }), record), []);
  assert.notDeepEqual(check(put(['decisions', '0', 'id'], (o, k) => { o[k] = 'P99'; }), record), []);
  for (const m of [null, {}, [], 'WEN', 7]) assert.notDeepEqual(check(m, record), []);
});
test('a name given after the event cannot pass as one given before it', () => {
  const m = JSON.parse(file); assert.equal(m.event.named, 'after');
  assert.match(check(m, record).join(), /only stand as a correction/); assert.deepEqual(check(m, record, { gate: false }), []);
});
test('the proof is of the exact bytes and of one registry; the registry shows whether it holds the name', () => {
  assert.equal(nameProof('01'.repeat(32), Buffer.from('manifest')), '09f19d57da32ac3b0f8f9c6f9eebc7ee1155a8d68e742a41c6407a16a6cb1bc0', 'the same number stands in the Rust host test');
  const reg = 'Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3', p = nameProof(reg, file);
  assert.notEqual(p, nameProof('01'.repeat(32), file)); assert.notEqual(p, nameProof(reg, Buffer.concat([file, Buffer.from(' ')])));
  assert.equal(nameProof(key(reg).toString('hex'), file), p);
  const mint = '07'.repeat(32), epoch = 2027n, list = [entry({ proof: p, mint, epoch }), entry({ proof: '05'.repeat(32), mint, epoch })].sort();
  const account = (entries) => { const d = Buffer.alloc(89 + 32 * 4); d.write('QWS7REG1'); d.writeUInt32LE(4, 8); d.writeUInt32LE(entries.length, 12); d.write(mint, 16, 'hex'); d[48] = 1; d.writeBigUInt64LE(epoch, 81); entries.forEach((e, i) => d.write(e, 89 + 32 * i, 'hex')); return d; };
  assert.equal(isNamed(reg, account(list), file), true);
  assert.equal(isNamed(reg, account(list.filter((e) => e !== entry({ proof: p, mint, epoch }))), file), false);
  assert.equal(isNamed('01'.repeat(32), account(list), file), false);
  assert.equal(key('1'.repeat(32)).toString('hex'), '00'.repeat(32)); assert.equal(key('WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk')[0], 7);
  for (const s of ['', '0OIl', 'WEN', '1'.repeat(31), '1'.repeat(33), `1${reg}`]) assert.throws(() => key(s), /not an address/, s);
});
