// PQ-5 devnet record against itself, against the PQ-3 record and against the Lean file.
// node --test lab/code/qws/pq5-record.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const here = new URL('.', import.meta.url);
const j = (p) => JSON.parse(readFileSync(new URL(p, here), 'utf8'));
const pq5 = j('../qws-rs/devnet/pq5-devnet-keeper.json');
const pq3 = j('../qws-rs/devnet/pq3-devnet-keeper.json');
const lean = readFileSync(new URL('../qws-lean/Binding.lean', here), 'utf8');
const B58 = /^[1-9A-HJ-NP-Za-km-z]{64,90}$/;

test('every recorded transaction has a signature and a devnet explorer link that names it', () => {
  const all = [...pq5.setup, pq5.naive, ...pq5.prepare, ...pq5.refusals, pq5.batch];
  assert.equal(all.length, 28);
  for (const s of all) {
    assert.match(s.signature, B58, s.name);
    assert.equal(s.explorer, `https://explorer.solana.com/tx/${s.signature}?cluster=devnet`, s.name);
  }
  assert.equal(new Set(all.map((s) => s.signature)).size, all.length, 'no signature repeats');
});

test('the program is locked and devnet only', () => {
  assert.equal(pq5.programShow.authority, 'none');
  assert.equal(pq5.programShow.programId, pq5.pqMldsa);
  assert.equal(pq5.cluster, 'devnet');
  assert.equal(pq5.mainnet, false);
  assert.equal(pq5.qwsProgram, pq3.qwsProgram, 'the same locked QWS-001 as PQ-3');
});

test('naive path fails with every compute unit spent; prepared path passes', () => {
  assert.equal(pq5.naive.result, 'failed');
  assert.deepEqual(pq5.naive.error, { InstructionError: [2, 'ProgramFailedToComplete'] });
  assert.equal(pq5.naive.cu, 1_400_000);
  assert.equal(pq5.batch.result, 'ok');
  assert.equal(pq5.batch.cu, 306_660);
  assert.equal(pq5.batch.bytes, 1196);
});

test('preparation: four transactions of five polynomials, 1,086,898 CU, as in Lean prepare_total', () => {
  assert.deepEqual(pq5.prepare.map((s) => s.cu), [246425, 246446, 246452, 347575]);
  const sum = pq5.prepare.reduce((a, s) => a + s.cu, 0);
  assert.equal(sum, pq5.prepareTotalCU);
  assert.equal(sum, 1_086_898);
  assert.match(lean, /246425 \+ 246446 \+ 246452 \+ 347575 = 1086898/);
  assert.equal(pq5.verifier.preparedKeyBytes, 20 * 1024 + 64);
});

test('every refusal is Custom 4 at the same size, and the registry stays at 0 until the signed batch', () => {
  assert.equal(pq5.refusals.length, 3);
  for (const r of pq5.refusals) {
    assert.equal(r.result, 'failed', r.name);
    assert.deepEqual(r.error.InstructionError[1], { Custom: 4 }, r.name);
    assert.equal(r.bytes, 1196, r.name);
  }
  assert.deepEqual(pq5.registry, { before: 0, afterRefusals: 0, afterBatch: 17 });
});

test('the divisor at 17, as in Lean divisor_17, and the comparison with PQ-3', () => {
  const falcon = pq3.checks.find((c) => c.name.startsWith('batch of 17')).cu;
  assert.equal(falcon, 657_980);
  assert.equal(pq5.compare.falconPQ3BatchCU, falcon);
  assert.equal(Math.floor(falcon / 17), 38704);
  assert.equal(Math.floor(pq5.batch.cu / 17), 18038);
  assert.match(lean, /657980 \/ 17 = 38704 ∧ 306660 \/ 17 = 18038/);
  assert.equal(pq3.txBytes, pq5.txBytes, 'both seals ride in 1,196 bytes');
});
