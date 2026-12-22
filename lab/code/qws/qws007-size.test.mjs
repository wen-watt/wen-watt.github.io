// QWS-007: how many records fit in one sealed legacy transaction, by real serialization.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import web3 from '@solana/web3.js';
const { Keypair, Transaction, TransactionInstruction, TransactionMessage, VersionedTransaction, AddressLookupTableAccount, ComputeBudgetProgram } = web3;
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

/** A v0 transaction with registry, key and signature in a lookup table. The program itself must stay outside of the table. */
const sizeV0 = (k, heap = false, payer = false) => {
  const p = Keypair.generate(), s = payer ? Keypair.generate() : p, a = () => Keypair.generate().publicKey;
  const [program, reg, key, sig] = [a(), a(), a(), a()];
  const table = new AddressLookupTableAccount({ key: a(), state: { deactivationSlot: 2n ** 64n - 1n, lastExtendedSlot: 0, lastExtendedSlotStartIndex: 0, addresses: [program, reg, key, sig] } });
  const ixs = [ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }), ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 })];
  if (heap) ixs.push(ComputeBudgetProgram.requestHeapFrame({ bytes: 256 * 1024 }));
  ixs.push(new TransactionInstruction({ programId: program, keys: [
    { pubkey: reg, isSigner: false, isWritable: true }, { pubkey: s.publicKey, isSigner: true, isWritable: false },
    { pubkey: key, isSigner: false, isWritable: false }, { pubkey: sig, isSigner: false, isWritable: false }], data: Buffer.alloc(3 + 32 * k) }));
  const m = new TransactionMessage({ payerKey: p.publicKey, recentBlockhash: a().toBase58(), instructions: ixs }).compileToV0Message([table]);
  assert.ok(m.staticAccountKeys.some((x) => x.equals(program)), 'the program is a static key');
  const t = new VersionedTransaction(m); t.sign([...new Set([p, s])]);
  return t.serialize().length;
};
test('v0 with a lookup table: 30 records fit, 31 do not; 27 and 28 with a separate fee payer', () => {
  assert.deepEqual([30, 31].map((k) => sizeV0(k)), [1228, 1260]);
  assert.deepEqual([27, 28].map((k) => sizeV0(k, false, true)), [1228, 1260]);
  assert.equal(sizeV0(30, true), 1236, 'a heap request would be over 1,232; the program does not need one');
  assert.equal(sizeV0(28), 1164);
});
