import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const b = createRequire(import.meta.url)('./index.js');
test('round trips and known values', () => {
  for (const n of [0n, 1n, 255n, 256n, 5000n, 2n ** 64n - 1n, 72755197702703670n]) {
    assert.equal(b.toBigIntLE(b.toBufferLE(n, 8)), n); assert.equal(b.toBigIntBE(b.toBufferBE(n, 8)), n);
  }
  assert.deepEqual([...b.toBufferLE(1n, 4)], [1, 0, 0, 0]); assert.deepEqual([...b.toBufferBE(1n, 4)], [0, 0, 0, 1]);
  assert.equal(b.toBigIntLE(Buffer.from([0x88, 0x13, 0, 0, 0, 0, 0, 0])), 5000n);
});
test('reads never leave the buffer; empty is zero; bad input refused', () => {
  assert.equal(b.toBigIntLE(Buffer.alloc(0)), 0n); assert.throws(() => b.toBigIntLE('x')); assert.throws(() => b.toBufferLE(-1n, 8));
  const big = Buffer.alloc(3, 0xff); assert.equal(b.toBigIntLE(big), 0xffffffn);
});
