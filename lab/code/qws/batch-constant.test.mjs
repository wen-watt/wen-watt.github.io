// Checks for batch-constant.mjs. Each number is checked against something outside the script:
// the Solana library's real serialization, the Rust program's own decoder, and the measured CU report.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Keypair, PublicKey, Transaction, TransactionInstruction, PACKET_DATA_SIZE, SIGNATURE_LENGTH_IN_BYTES } from '@solana/web3.js';
import { NET, USE_PROOF, txSize, perInstruction, batchConstant, cycle, efficiency, lamportsPerSignature, measuredUseProof, report, derivation, nnConstant } from './batch-constant.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const PROGRAM = new PublicKey('Qws1111111111111111111111111111111111111111');
const REGISTRY = Keypair.generate().publicKey;
const BLOCKHASH = '11111111111111111111111111111111';

// UseProof exactly as qws.cu.ts sends it: tag 1 | proof [32] | epoch u64 LE.
const useProof = (sender, b) => {
  const epoch = Buffer.alloc(8); epoch.writeBigUInt64LE(805n);
  return new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: REGISTRY, isSigner: false, isWritable: true }, { pubkey: sender.publicKey, isSigner: true, isWritable: false }], data: Buffer.concat([Buffer.from([1]), Buffer.alloc(32, b), epoch]) });
};
// k proofs spread over s holders (each signs for their own; the first pays). Returns the real wire size, or the library's refusal.
const realSize = (k, s = 1) => {
  const holders = Array.from({ length: s }, () => Keypair.generate());
  const tx = new Transaction({ feePayer: holders[0].publicKey, recentBlockhash: BLOCKHASH });
  for (let i = 0; i < k; i++) tx.add(useProof(holders[i % s], i));
  tx.sign(...holders);
  try { return tx.serialize().length; } catch (e) { return { refused: String(e.message) }; }
};

test('network limits match the Solana library', () => {
  assert.equal(NET.PACKET_DATA_SIZE, PACKET_DATA_SIZE);
  assert.equal(NET.SIGNATURE, SIGNATURE_LENGTH_IN_BYTES);
});

test('UseProof layout matches the program decoder (tag | proof 32 | epoch u64) and its two accounts', () => {
  const lib = readFileSync(join(here, '..', 'qws-rs', 'qws-program', 'src', 'lib.rs'), 'utf8');
  assert.match(lib, /1 `UseProof \{ proof: \[u8;32\], epoch: u64 \}`\s+accounts: \[registry \(w\), sender \(signer\)\]/);
  assert.match(lib, /let proof = take::<32>\(rest, 0\)\?;/);
  assert.match(lib, /let epoch = u64::from_le_bytes\(take::<8>\(rest, 32\)\?\);/);
  assert.equal(USE_PROOF.data, 41);
  assert.equal(perInstruction(), 46);
});

test('the size formula equals the real serialized size for every k up to the limit, and s = 1..5 holders', () => {
  for (let s = 1; s <= 5; s++) for (let k = s; k <= batchConstant(s).B; k++) assert.equal(txSize(k, s), realSize(k, s), `k=${k} s=${s}`);
});

test('B = 22 for one holder: 22 proofs fit in 1,210 bytes, the 23rd is refused by the library itself', () => {
  const b = batchConstant(1);
  assert.deepEqual([b.B, b.binds, b.bytesAtB, b.bytesAtBplus1], [22, 'bytes', 1210, 1256]);
  assert.equal(realSize(22), 1210);
  const over = realSize(23);
  assert.ok(over.refused && /too large/i.test(over.refused) && over.refused.includes('1232'), JSON.stringify(over));
});

test('bytes bind, not compute: 22 proofs use under 3% of the per-transaction compute limit', () => {
  const b = batchConstant(1), cu = measuredUseProof();
  assert.equal(cu.max, 1839);
  assert.equal(b.byCompute, Math.floor(1_400_000 / 1839));
  assert.ok(b.byCompute > b.byTrace && b.byTrace > b.byBytes);
  assert.equal(b.cuAtB, 22 * 1839);
  assert.ok(b.cuAtB / NET.MAX_COMPUTE_UNITS_PER_TX < 0.03);
});

test('more holders under one transaction: each extra signer costs 96 bytes, so B falls by two per holder', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((s) => batchConstant(s).B), [22, 20, 18, 16, 14]);
  for (let s = 1; s < 5; s++) assert.equal(txSize(1, s + 1) - txSize(1, s), 64 + 32);
});

test('the per-signature constant is read from the Rust source and agrees with its own Rust test', () => {
  assert.equal(lamportsPerSignature(), 5000);
  const fees = readFileSync(join(here, '..', 'qws-rs', 'qws-core', 'src', 'fees.rs'), 'utf8');
  assert.match(fees, /assert_eq!\(\(f\.total, f\.burned, f\.to_validator\), \(5_000, 2_500, 2_500\)\);/);
});

test('the cycle of a 64-entry registry: 3 transactions (22 + 22 + 20) saturate it, then FULL and a new epoch', () => {
  const c = cycle(64);
  assert.deepEqual([c.txToSaturate, c.lastTxProofs], [3, 20]);
  const lib = readFileSync(join(here, '..', 'qws-rs', 'qws-core', 'src', 'nullifier.rs'), 'utf8');
  assert.match(lib, /The registry is full: open a new epoch, never evict\./);
});

test('efficiency without any price: 22 times fewer signatures, 244 -> 55 bytes per action', () => {
  const e = efficiency(1);
  assert.equal(e.signaturesPerAction.fewerTimes, 22);
  assert.deepEqual([e.bytesPerAction.alone, e.bytesPerAction.batched], [244, 55]);
  assert.equal(realSize(1), 244);
  assert.ok(!/\$|usd|dollar|price/i.test(JSON.stringify(report())), 'the report speaks of signatures, bytes and compute, never of money');
});

test('the derivation: N(t) = min(C, t·B) reaches C at tau = ceil(C/B); settled records only grow, n·C; signatures per epoch = tau, not C', () => {
  const d = derivation(64, 3);
  assert.deepEqual(d.fill, [0, 22, 44, 64]);
  assert.equal(d.tau, 3); assert.deepEqual(d.settled, [0, 64, 128, 192]); assert.ok(d.monotone);
  assert.equal(d.signaturesPerEpoch, 3); assert.equal(d.signaturesAlonePerEpoch, 64);
  const run = JSON.parse(readFileSync(join(here, '..', 'qws-rs', 'tests-svm', 'run-2026-12-11-keeper.json'), 'utf8'));
  assert.ok(run.batch.rows.some((r) => r.includes('22 + 22 + 20, registry 64')), 'the run on a real machine filled the registry the same way');
});

test('NN computed core: every value has a mirror, and the CU comes from the keeper run', async () => {
  const { readFileSync } = await import('node:fs');
  const run = JSON.parse(readFileSync(new URL('../qws-rs/tests-svm/run-2026-12-11-keeper.json', import.meta.url), 'utf8'));
  const cu22 = run.batch?.cu_22_proofs ?? run.cu_22_proofs;
  assert.equal(cu22, 38913);
  const nn = nnConstant(400, cu22);
  assert.equal(nn.B, 22);
  assert.equal(nn.share.toFixed(2), '18.18');
  assert.equal(nn.lane, 55);
  assert.equal(nn.bytes, 55);
  assert.equal(nn.cu.toFixed(1), '1768.8');
  assert.equal(nn.e2ecPerProof.toFixed(2), '227.27');
  assert.equal(nn.tau, 3);
  assert.deepEqual(nn.settled, [64, 128, 192]);
  for (const [k, v] of Object.entries(nn.mirrors)) assert.ok(v, 'mirror ' + k);
});
