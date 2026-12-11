import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from './self-quantization.mjs';

test('Falcon-512 public key bytes follow from n and q: 1 + 512*14/8 = 897', () => assert.equal(S.falconPublicKeyBytes(), 897));
test('ML-DSA-44 public key bytes: 32 + 4*256*10/8 = 1312', () => assert.equal(S.mldsaPublicKeyBytes(), 1312));
test('ML-DSA-44 signature bytes: 32 + 4*256*18/8 + 80 + 4 = 2420', () => assert.equal(S.mldsaSignatureBytes(), 2420));
test('one ML-DSA polynomial is 1024 B, the matrix A is 16384 B: over the 4096 B frame, so it streams', () => {
  assert.equal(S.mldsaPolyBytes(), 1024); assert.equal(S.mldsaMatrixBytes(), 16384);
});
test('legacy B = 22 is a step: 1210 B used, the next step needs 1256 B', () => {
  assert.deepEqual(S.legacyB(), { B: 22, size: 1210, nextStepAt: 1256, slack: 22 });
});
test('the trunk moves only in whole steps of 46 B', () => {
  assert.equal(S.legacyB(1255).B, 22); assert.equal(S.legacyB(1256).B, 23);
});
test('Falcon-512 verify measured twice; 2 verifications per transaction', () => {
  const f = S.falconVerifyCU(); assert.deepEqual(f.runs, [611462, 611730]); assert.equal(f.spread, 268);
  assert.equal(S.falconVerifiesPerTx(), 2);
});
test('PQ batch in v1: one Falcon signature + key shared by 49 proofs; bytes bind', () => {
  const p = S.pqBatch(); assert.equal(p.B, 49); assert.equal(p.binds, 'bytes');
  assert.ok(p.compute > 400); assert.equal(Math.round(p.cuPerProofShared), 12484);
});
test('PQ batch with the key kept on-chain (signature only): 63', () => assert.equal(S.pqBatch({ withPublicKey: false }).B, 63));
