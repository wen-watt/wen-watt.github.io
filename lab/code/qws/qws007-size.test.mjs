// QWS-007 is a design. This checks the one number it states: 28 records in one sealed legacy transaction.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import web3 from '@solana/web3.js';
const { Keypair, Transaction, TransactionInstruction, ComputeBudgetProgram } = web3;
const size = (k) => {
  const p = Keypair.generate(), a = () => Keypair.generate().publicKey;
  const t = new Transaction({ feePayer: p.publicKey, recentBlockhash: a().toBase58() });
  t.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }), ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 }));
  t.add(new TransactionInstruction({ programId: a(), keys: [
    { pubkey: a(), isSigner: false, isWritable: true }, { pubkey: p.publicKey, isSigner: true, isWritable: false },
    { pubkey: a(), isSigner: false, isWritable: false }, { pubkey: a(), isSigner: false, isWritable: false }],
  data: Buffer.alloc(12 + 32 * k) })); // tag, algorithm, epoch u64, k u16, proofs
  t.sign(p);
  return t.serialize().length;
};
test('28 records fit, 29 do not', () => {
  for (const k of [4, 17, 28]) assert.equal(size(k), 334 + 32 * k);
  assert.equal(size(28), 1230);
  assert.throws(() => size(29), /too large/);
});
