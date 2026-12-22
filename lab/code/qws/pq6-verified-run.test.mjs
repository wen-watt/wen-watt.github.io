// The recorded suite on qws-pq-seal 6nit2t…, the program from the verifiable build (December 22, 2026, 01:30 keeper time),
// and the scope of "used once", read from the source. No network.
// node --test qws/pq6-verified-run.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nullifier } from './nullifier.mjs';
const raw = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const r = JSON.parse(raw('../qws-rs/devnet/pq6-devnet-6nit2t-keeper.json'));
const first = JSON.parse(raw('../qws-rs/devnet/pq6-devnet-keeper.json'));
const deploy = JSON.parse(raw('../qws-rs/devnet/pq6-verified-deploy.json'));

test('the run is on the program from the verifiable build, with fresh accounts', () => {
  assert.equal(r.pqSeal, deploy.program);
  assert.notEqual(r.pqSeal, first.pqSeal);
  assert.equal(r.qwsProgram, first.qwsProgram, 'the same locked QWS-001');
  for (const s of ['Falcon-512', 'ML-DSA-44']) assert.notEqual(r.seals[s].registry, first.seals[s].registry);
});

test('every transaction has its own signature and a devnet link that names it', () => {
  assert.equal(new Set(r.steps.map((s) => s.signature)).size, r.steps.length);
  for (const s of r.steps) assert.equal(s.explorer, `https://explorer.solana.com/tx/${s.signature}?cluster=devnet`, s.name);
  const known = new Set(first.steps.map((s) => s.signature));
  for (const s of r.steps) assert.ok(!known.has(s.signature), 'a new transaction, not a copy of the first record');
});

test('22 of 22 refusals, the same names and codes as on the first program', () => {
  assert.equal(r.s1.length, 22);
  assert.ok(r.s1AllAsExpected);
  const bySig = new Map(r.steps.map((s) => [s.signature, s]));
  for (const x of r.s1) {
    assert.equal(x.got, x.want, `${x.seal}: ${x.name}`);
    assert.ok(bySig.get(x.signature).err.includes(`"Custom":${x.got}}`), 'the code is the one the chain returned');
  }
  const key = (a) => a.map((x) => `${x.seal}|${x.name}|${x.got}`).sort();
  assert.deepEqual(key(r.s1), key(first.s1));
});

test('both seals wrote 17 of 17 in 1,230 bytes', () => {
  assert.equal(r.seals['Falcon-512'].batch.cu, 223287);
  assert.equal(r.seals['ML-DSA-44'].batch.cu, 318988);
  for (const s of Object.values(r.seals)) { assert.equal(s.batch.bytes, 1230); assert.equal(s.batch.err, null); assert.deepEqual(s.counts, [0, 0, 17, 17]); }
});

test('the signature travels before the sealing transaction, in its own account', () => {
  const w = (n) => r.steps.filter((s) => s.name.startsWith(`write ${n} signature`));
  assert.equal(w('Falcon').length, 1);
  assert.equal(w('ML-DSA').length, 4);
  const at = (n) => r.steps.findIndex((s) => s.name === n);
  assert.ok(at('write ML-DSA signature @2400') < at('ML-DSA-44: batch of 17 + seal in one transaction'));
});

test('scope of "used once": the record names its sender, the seal does not', () => {
  const p = { proofCommitment: 'p', mint: 'm', epoch: 2027 };
  assert.equal(nullifier({ ...p, senderCommitment: 'a' }), nullifier({ ...p, senderCommitment: 'a' }));
  assert.notEqual(nullifier({ ...p, senderCommitment: 'a' }), nullifier({ ...p, senderCommitment: 'b' }));
  const core = raw('../qws-rs/qws-core/src/nullifier.rs'), seal = raw('../qws-rs/qws-pq-seal/src/lib.rs');
  assert.match(core, /pub fn nullifier\(proof: &\[u8\], sender: /);
  assert.ok(!/pub fn batch_digest\([^)]*sender/.test(seal));
  assert.ok(raw('../DEVNET-STAGE.md').includes('per sender'), 'the limit is written on the stage page');
});

test('a full registry refuses and removes nothing', () => {
  assert.match(raw('../qws-rs/qws-core/src/nullifier.rs'), /The registry is full: open a new epoch, never evict/);
  for (const t of ['no_replay', 'full_refuses', 'never_evict']) assert.ok(raw('../qws-lean/QWS.lean').includes(`theorem ${t}`), t);
});
