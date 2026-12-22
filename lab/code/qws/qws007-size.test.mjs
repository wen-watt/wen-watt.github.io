// QWS-007: how many records fit in one sealed legacy transaction, by real serialization.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import web3 from '@solana/web3.js';
const { Keypair, Transaction, TransactionInstruction, ComputeBudgetProgram } = web3;
const size = (k, heap = false, payer = false) => {
  const p = Keypair.generate(), s = payer ? Keypair.generate() : p, a = () => Keypair.generate().publicKey;
  const t = new Transaction({ feePayer: p.publicKey, recentBlockhash: a().toBase58() });
  t.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }), ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 }));
  if (heap) t.add(ComputeBudgetProgram.requestHeapFrame({ bytes: 256 * 1024 }));
  t.add(new TransactionInstruction({ programId: a(), keys: [
    { pubkey: a(), isSigner: false, isWritable: true }, { pubkey: s.publicKey, isSigner: true, isWritable: false },
    { pubkey: a(), isSigner: false, isWritable: false }, { pubkey: a(), isSigner: false, isWritable: false }],
  data: Buffer.alloc(3 + 32 * k) })); // tag, k u16, proofs; algorithm and epoch are in the registry header
  t.sign(...new Set([p, s]));
  return t.serialize().length;
};
test('28 records fit, 29 do not', () => {
  for (const k of [4, 17, 28]) assert.equal(size(k), 325 + 32 * k);
  assert.equal(size(28), 1221);
  assert.equal(size(28, true), 1229, 'with a heap request');
  assert.throws(() => size(29), /too large/);
});
test('with a separate fee payer 25 records fit, 26 do not', () => {
  assert.equal(size(25, false, true), 1221); // 96 bytes more: one signature and one key
  assert.equal(size(25, true, true), 1229, 'with a heap request');
  assert.throws(() => size(26, false, true), /too large/);
});
