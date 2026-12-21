// PQ-6 devnet record: two prepared seals, pinned keys, S1 on chain (22 refusals), checked against itself and the spec.
// node --test lab/code/qws/pq6-record.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const j = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const r = j('../qws-rs/devnet/pq6-devnet-keeper.json');
const pq5 = j('../qws-rs/devnet/pq5-devnet-keeper.json');
const sizes = j('./pq6-sizes.json');
const spec = readFileSync(new URL('./specs/QWS-006-pq-seal.md', import.meta.url), 'utf8');

test('every transaction is recorded with a signature and a devnet link that names it', () => {
  assert.equal(r.steps.length, 68);
  for (const s of r.steps) assert.equal(s.explorer, `https://explorer.solana.com/tx/${s.signature}?cluster=devnet`, s.name);
  assert.equal(new Set(r.steps.map((s) => s.signature)).size, r.steps.length);
  assert.equal(r.qwsProgram, pq5.qwsProgram, 'the same locked QWS-001');
  assert.equal(r.mainnet, false);
});

test('S1 on devnet: 22 refusals, each with the code the spec names', () => {
  assert.equal(r.s1.length, 22);
  assert.ok(r.s1AllAsExpected);
  for (const x of r.s1) assert.equal(x.got, x.want, `${x.seal}: ${x.name}`);
  const codes = r.s1.map((x) => x.got);
  for (const c of [4, 0x40, 0x44, 0x45, 1]) assert.ok(codes.includes(c), `code ${c}`);
  for (const c of ['0x40', '0x44', '0x45']) assert.ok(spec.includes(c));
});

test('both seals wrote the batch of 17 in 1,230 bytes, the size measured by serialization', () => {
  for (const [name, s] of Object.entries(r.seals)) {
    assert.equal(s.batch.result, 'ok', name);
    assert.equal(s.batch.bytes, sizes.legacy.pq6Layout17, name);
    assert.deepEqual(s.counts, [0, 0, 17, 17], name);
  }
});

test('the like-for-like numbers', () => {
  const f = r.seals['Falcon-512'].batch.cu, m = r.seals['ML-DSA-44'].batch.cu;
  assert.equal(f, 223143);
  assert.equal(m, 319121);
  assert.ok(f < r.compare.falconPQ3GeneralBuildCU / 2.9, 'prepared Falcon under a third of the general build');
  assert.equal(m - pq5.batch.cu, 12461, 'the pin check costs ML-DSA 12,461 CU over PQ-5');
  assert.equal(Math.floor(f / 17), 13126);
  assert.equal(Math.floor(m / 17), 18771);
  assert.equal(r.prepareMldsaTotalCU, 1086825);
});

test('the program is locked: Authority: none, no buffer left', () => {
  assert.equal(r.lock.authority, 'none');
  assert.equal(r.lock.programShow.programId, r.pqSeal);
  assert.equal(r.lock.programShow.authority, 'none');
  assert.equal(r.lock.buffersAfterClose, 0);
});
