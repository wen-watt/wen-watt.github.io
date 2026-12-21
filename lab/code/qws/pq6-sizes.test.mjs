// B for the larger transaction (SIMD-0742, 8,192 bytes) and the PQ-6 layout, from real serialization.
// node --test lab/code/qws/pq6-sizes.test.mjs   (needs @solana/web3.js, as batch-constant.test.mjs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { legacy } from './pq6-sizes.mjs';
const rec = JSON.parse(readFileSync(new URL('./pq6-sizes.json', import.meta.url), 'utf8'));

test('legacy: the pin account still leaves room for 17 proofs and the check (1,230 of 1,232 bytes)', () => {
  assert.equal(legacy(17, false), 1196, 'the PQ-5 layout, as measured on devnet');
  assert.equal(legacy(17, true), rec.legacy.pq6Layout17);
  assert.equal(rec.legacy.pq6Layout17, 1230);
  assert.throws(() => legacy(18, true), /too large/);
});

test('v1: 455 + 47k bytes; the 64-instruction trace stops the batch at 61', () => {
  const v = rec.v1;
  for (const [k, n] of Object.entries(v.sizes)) assert.equal(n, v.fixed + v.perProof * Number(k), `k = ${k}`);
  assert.equal(2 + 61 + 1, 64);
});

test('B at 8,192 bytes = min(bytes 164, trace 61, capacity 64, compute model) = 61, bound by the trace', () => {
  const b = rec.b8192;
  assert.equal(b.bytes, Math.floor((8192 - rec.v1.fixed) / rec.v1.perProof));
  assert.equal(b.trace, 64 - 3);
  const m = b.computeModel;
  assert.equal(m.perProofCU, Math.round((306660 - 261320) / 17));
  assert.equal(m.falcon, Math.floor((1_400_000 - m.falconVerifyCU) / m.perProofCU));
  assert.equal(m.mldsa, Math.floor((1_400_000 - m.mldsaVerifyCU) / m.perProofCU));
  assert.equal(b.B, Math.min(b.bytes, b.trace, b.capacity, m.falcon, m.mldsa));
  assert.equal(b.B, 61);
  assert.ok(rec.v1.sizes['61'] <= 4096, 'already fits in 4,096: the larger size does not raise B for this batch');
});
