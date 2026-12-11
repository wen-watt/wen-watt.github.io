import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { humanSecond, SHOR_CHAIN } from './human-second.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const h = humanSecond();

test('one human second holds 55 proofs on one lane, 18.18 ms each', () => {
  assert.equal(h.proofsPerSecond, 55); assert.equal(Math.round(h.tauMs * 100) / 100, 18.18);
});
test('energy in that second: 12,500 E2Ec, and it mirrors 2.5 signatures x 5,000', () => {
  assert.equal(Math.round(h.e2ecPerSecond), 12500); assert.equal(h.e2ecPerSecondCheck, 12500);
});
test('with a Falcon-512 signature on every batch: 122.5 proofs per second per lane', () => {
  assert.equal(h.pqB, 49); assert.equal(h.pqProofsPerSecond, 122.5);
});
test('the PQ verification stays measured: 611,730 CU, 2 per transaction', () => {
  assert.equal(h.pqVerifyCU, 611730); assert.equal(h.pqVerifiesPerTx, 2);
});
test('every link of the Shor chain points to a file that exists', () => {
  assert.equal(SHOR_CHAIN.length, 6);
  for (const l of SHOR_CHAIN) assert.ok(existsSync(join(root, l.carriedBy.split('#')[0])), l.carriedBy);
});
