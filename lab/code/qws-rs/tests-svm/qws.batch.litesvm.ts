// QWS · the batch constant, run in LiteSVM: one signature, 22 QWS-001 proofs.
//   cd lab/code && npx tsx qws-rs/tests-svm/qws.batch.litesvm.ts
// Needs the built program (cargo build-sbf, see run_litesvm_checks.sh). No network, no real keys.
// What it checks, against the numbers on lab/qws.html#pbqp2-batch (computed by qws/batch-constant.mjs):
//   1. 22 UseProof instructions under ONE signature land in one transaction of 1,210 bytes; the registry holds 22.
//   2. A 23rd does not fit: the library refuses to serialize 1,256 bytes (> 1,232).
//   3. A 64-entry registry saturates in 3 transactions (22 + 22 + 20); the next proof is refused FULL (0x2).
//   4. A proof already used is refused REPLAY (0x1) inside a batch, and the whole transaction is rolled back.
//   5. The same proof bytes under a new epoch give a new nullifier and are accepted in a fresh registry.
// Writes qws-rs/tests-svm/batch-report.json with the compute units of each batched transaction.
import { LiteSVM, FailedTransactionMetadata, TransactionMetadata } from 'litesvm';
import { Keypair, SystemProgram, Transaction, TransactionInstruction } from '@solana/web3.js';
import { getTransactionDecoder, address, lamports } from '@solana/kit';
import { readFileSync, writeFileSync } from 'node:fs';
import { report } from '../../qws/batch-constant.mjs';

const seed = (i: number) => Keypair.fromSeed(new Uint8Array(32).fill(i));
const so = readFileSync(new URL('../target/deploy/qws_program.so', import.meta.url));
const svm = new LiteSVM();
const PROGRAM = seed(200).publicKey;
svm.addProgram(address(PROGRAM.toBase58()), so);
const payer = seed(1);
svm.airdrop(address(payer.publicKey.toBase58()), lamports(100_000_000_000n));
const expected = report();

type Run = { ok: boolean; cu: number; code: string; bytes: number };
function send(ixs: TransactionInstruction[], signers: Keypair[]): Run {
  const tx = new Transaction().add(...ixs);
  tx.feePayer = signers[0].publicKey; tx.recentBlockhash = svm.latestBlockhash(); tx.sign(...signers);
  const wire = tx.serialize();
  const res = svm.sendTransaction(getTransactionDecoder().decode(wire));
  svm.expireBlockhash();
  if (res instanceof FailedTransactionMetadata) {
    const m = res.meta().logs().join('\n').match(/custom program error: 0x([0-9a-f]+)/i);
    return { ok: false, cu: Number(res.meta().computeUnitsConsumed()), code: m ? `0x${m[1]}` : 'error', bytes: wire.length };
  }
  return { ok: true, cu: Number((res as TransactionMetadata).computeUnitsConsumed()), code: 'ok', bytes: wire.length };
}
let acc = 10;
function registry(cap: number) {
  const kp = seed(acc++), space = 44 + 32 * cap;
  const rent = Number(svm.minimumBalanceForRentExemption(BigInt(space)));
  if (!send([SystemProgram.createAccount({ fromPubkey: payer.publicKey, newAccountPubkey: kp.publicKey, lamports: rent, space, programId: PROGRAM })], [payer, kp]).ok) throw new Error('setup');
  const init = new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: kp.publicKey, isSigner: false, isWritable: true }, { pubkey: seed(150).publicKey, isSigner: false, isWritable: false }], data: Buffer.concat([Buffer.from([0]), Buffer.from(new Uint32Array([cap]).buffer)]) });
  if (!send([init], [payer]).ok) throw new Error('init');
  return kp.publicKey;
}
const u64 = (n: bigint) => Buffer.from(new BigUint64Array([n]).buffer);
const use = (reg: ReturnType<typeof registry>, b: number, epoch = 805n) => new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: reg, isSigner: false, isWritable: true }, { pubkey: payer.publicKey, isSigner: true, isWritable: false }], data: Buffer.concat([Buffer.from([1]), Buffer.alloc(32, b), u64(epoch)]) });
const len = (reg: ReturnType<typeof registry>) => { const a = svm.getAccount(address(reg.toBase58())); if (!a.exists) throw new Error('no registry'); return Buffer.from(a.data).readUInt32LE(8); };
const range = (from: number, n: number) => Array.from({ length: n }, (_, i) => from + i);

const results: { check: string; pass: boolean; detail: string }[] = [];
const check = (name: string, pass: boolean, detail: string) => { results.push({ check: name, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name} · ${detail}`); };
const B = expected.batch.B;

// 1. one signature, B proofs
const r1 = registry(64);
const t1 = send(range(0, B).map((b) => use(r1, b)), [payer]);
check(`${B} proofs under one signature`, t1.ok && t1.bytes === expected.batch.bytesAtB && len(r1) === B, `${t1.code}, ${t1.bytes} bytes, registry ${len(r1)}, ${t1.cu} CU`);

// 2. B + 1 does not fit
let refused = '';
try { send(range(100, B + 1).map((b) => use(r1, b)), [payer]); } catch (e) { refused = String((e as Error).message); }
check(`${B + 1} proofs do not fit`, /too large/i.test(refused) && refused.includes(String(expected.batch.bytesAtBplus1)), refused || 'no refusal');

// 3. saturate the registry, then FULL
const t2 = send(range(B, B).map((b) => use(r1, b)), [payer]);
const t3 = send(range(2 * B, 64 - 2 * B).map((b) => use(r1, b)), [payer]);
check(`64-entry registry in ${expected.cycle64.txToSaturate} transactions`, t2.ok && t3.ok && len(r1) === 64, `${B} + ${B} + ${64 - 2 * B}, registry ${len(r1)}`);
const full = send([use(r1, 200)], [payer]);
check('next proof refused FULL (0x2)', !full.ok && full.code === '0x2', full.code);

// 4. a replay inside a batch rolls back the whole transaction
const r2 = registry(64);
send([use(r2, 1)], [payer]);
const rep = send([use(r2, 2), use(r2, 1), use(r2, 3)], [payer]);
check('replay inside a batch: REPLAY (0x1), nothing written', !rep.ok && rep.code === '0x1' && len(r2) === 1, `${rep.code}, registry ${len(r2)}`);

// 5. new epoch, same bytes, new nullifier
const r3 = registry(64);
const e1 = send([use(r3, 7, 805n), use(r3, 7, 806n)], [payer]);
check('same proof bytes, two epochs: two nullifiers', e1.ok && len(r3) === 2, `${e1.code}, registry ${len(r3)}`);

const out = { date: new Date().toISOString().slice(0, 10), program_bytes: so.length, B, transactions: [{ proofs: B, bytes: t1.bytes, cu: t1.cu }, { proofs: B, bytes: t2.bytes, cu: t2.cu }, { proofs: 64 - 2 * B, bytes: t3.bytes, cu: t3.cu }], results };
writeFileSync(new URL('batch-report.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed} of ${results.length} passed · report: qws-rs/tests-svm/batch-report.json`);
process.exit(failed ? 1 : 0);
