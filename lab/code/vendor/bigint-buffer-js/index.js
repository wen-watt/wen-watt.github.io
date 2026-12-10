'use strict';
// Pure-JS drop-in for bigint-buffer. Same four functions, no native code, every read bounded by the buffer length.
// Replaces bigint-buffer@1.1.5 (GHSA-3gc7-fjrx-p6mg: out-of-bounds read in the native toBigIntLE). Apache-2.0.
function hex(buf) { if (!Buffer.isBuffer(buf)) throw new TypeError('expected a Buffer'); return buf.toString('hex'); }
function toBigIntBE(buf) { const h = hex(buf); return h.length ? BigInt('0x' + h) : 0n; }
function toBigIntLE(buf) { if (!Buffer.isBuffer(buf)) throw new TypeError('expected a Buffer'); return toBigIntBE(Buffer.from(buf).reverse()); }
function toBufferBE(num, width) {
  if (typeof num !== 'bigint') num = BigInt(num);
  if (!Number.isInteger(width) || width < 0) throw new RangeError('width must be a non-negative integer');
  if (num < 0n) throw new RangeError('negative numbers are not supported');
  let h = num.toString(16); if (h.length > width * 2) h = h.slice(h.length - width * 2);
  return Buffer.from(h.padStart(width * 2, '0'), 'hex');
}
function toBufferLE(num, width) { return toBufferBE(num, width).reverse(); }
module.exports = { toBigIntLE, toBigIntBE, toBufferLE, toBufferBE };
