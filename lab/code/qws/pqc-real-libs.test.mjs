// QWS-003, checked against real implementations, not only the standards' tables.
// Library: @noble/post-quantum 0.7.1 (pure JavaScript): Falcon-512 (FN-DSA), ML-DSA-44 (FIPS 204),
// SLH-DSA-SHA2-128s (FIPS 205). For each: generate a key, sign, verify, measure the real byte lengths,
// then ask our size budget whether that real signature fits one Solana transaction.
//   cd lab/code && npm install && npm run test:pq-libs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { falcon512, falcon512padded } from '@noble/post-quantum/falcon.js';
import { ml_dsa44 } from '@noble/post-quantum/ml-dsa.js';
import { slh_dsa_sha2_128s } from '@noble/post-quantum/slh-dsa.js';
import { SOLANA_BACKUP, TX_LIMIT, BASE_OVERHEAD } from './pqc-size-budget.mjs';

const msg = (i) => new TextEncoder().encode(`QWS-003 real size check #${i}`);
function measure(alg, n) {
  const k = alg.keygen();
  const lens = [];
  for (let i = 0; i < n; i++) {
    const m = msg(i);
    const s = alg.sign(m, k.secretKey);
    assert.equal(alg.verify(s, m, k.publicKey), true, 'a real signature must verify');
    assert.equal(alg.verify(s, msg(i + 1000), k.publicKey), false, 'and fail on another message');
    lens.push(s.length);
  }
  return { publicKey: k.publicKey.length, sigMin: Math.min(...lens), sigMax: Math.max(...lens) };
}
const fits = (bytes, limit) => BASE_OVERHEAD + bytes <= limit;

test('Falcon-512: real keys and signatures match the table; compressed signatures vary in length', () => {
  const r = measure(falcon512, 40);
  console.log('Falcon-512 (compressed):', r);
  assert.equal(r.publicKey, SOLANA_BACKUP['Falcon-512'].publicKey); // 897
  assert.ok(r.sigMax <= SOLANA_BACKUP['Falcon-512'].signature, 'never above the 666-byte bound');
  const p = measure(falcon512padded, 10);
  console.log('Falcon-512 (padded):', p);
  assert.equal(p.sigMin, 666); assert.equal(p.sigMax, 666);
  assert.equal(fits(p.sigMax, TX_LIMIT.legacy), true);
  assert.equal(fits(p.sigMax + p.publicKey, TX_LIMIT.legacy), false);
  assert.equal(fits(p.sigMax + p.publicKey, TX_LIMIT.v1), true);
});

test('ML-DSA-44: real sizes equal FIPS 204 (1,312-byte key, 2,420-byte signature); fits only the v1 format', () => {
  const r = measure(ml_dsa44, 20);
  console.log('ML-DSA-44:', r);
  assert.deepEqual([r.publicKey, r.sigMin, r.sigMax], [1312, 2420, 2420]);
  assert.deepEqual(SOLANA_BACKUP['ML-DSA-44'], { publicKey: 1312, signature: 2420 });
  assert.equal(fits(r.sigMax, TX_LIMIT.legacy), false);
  assert.equal(fits(r.sigMax + r.publicKey, TX_LIMIT.v1), true);
});

test('SLH-DSA-SHA2-128s: real sizes equal FIPS 205 (32-byte key, 7,856-byte signature); fits no single transaction', () => {
  const r = measure(slh_dsa_sha2_128s, 2);
  console.log('SLH-DSA-SHA2-128s:', r);
  assert.deepEqual([r.publicKey, r.sigMin, r.sigMax], [32, 7856, 7856]);
  assert.equal(fits(r.sigMax, TX_LIMIT.v1), false);
});
