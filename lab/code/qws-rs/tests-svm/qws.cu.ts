// Compute-unit (CU) measurement of every qws-program instruction, in LiteSVM.
//   cd lab/code && npx tsx qws-rs/tests-svm/qws.cu.ts
// What it gives:
//   1. CU per instruction (min / median / max over repeated runs), and how the nullifier insert grows
//      as the registry fills (the "bit frame": one row per fill level).
//   2. The honest fee arithmetic for Tab 4.5 (E2Ec): the base fee depends on signatures, not on CU;
//      CU only matters for the priority fee (CU limit x price) and for the per-transaction CU cap.
//   3. A run fingerprint: SHA-256 over the canonical results. Keys are derived from fixed seeds, so the
//      same program and the same LiteSVM give the same fingerprint on any machine. A different number
//      means something differs, and that is worth a look.
// No network, no real keys, nothing sent anywhere. Writes qws-rs/tests-svm/cu-report.json.
import { LiteSVM, FailedTransactionMetadata, TransactionMetadata } from 'litesvm';
import { Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, SYSVAR_CLOCK_PUBKEY } from '@solana/web3.js';
import { getTransactionDecoder, address, lamports } from '@solana/kit';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const seed = (i: number) => Keypair.fromSeed(new Uint8Array(32).fill(i));
const so = readFileSync(new URL('../target/deploy/qws_program.so', import.meta.url));
const svm = new LiteSVM();
const PROGRAM = seed(200).publicKey;
svm.addProgram(address(PROGRAM.toBase58()), so);
const payer = seed(1);
svm.airdrop(address(payer.publicKey.toBase58()), lamports(100_000_000_000n));
const WEN_MINT = new PublicKey('WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk');

type Run = { ok: boolean; cu: number; code: string };
function send(ixs: TransactionInstruction[], signers: Keypair[]): Run {
  const tx = new Transaction().add(...ixs);
  tx.feePayer = signers[0].publicKey; tx.recentBlockhash = svm.latestBlockhash(); tx.sign(...signers);
  const res = svm.sendTransaction(getTransactionDecoder().decode(tx.serialize()));
  svm.expireBlockhash();
  if (res instanceof FailedTransactionMetadata) {
    const logs = res.meta().logs().join('\n');
    const m = logs.match(/custom program error: 0x([0-9a-f]+)/i);
    return { ok: false, cu: Number(res.meta().computeUnitsConsumed()), code: m ? `0x${m[1]}` : 'error' };
  }
  return { ok: true, cu: Number((res as TransactionMetadata).computeUnitsConsumed()), code: 'ok' };
}
let acc = 10;
function createOwned(space: number) {
  const kp = seed(acc++);
  const rent = Number(svm.minimumBalanceForRentExemption(BigInt(space)));
  const r = send([SystemProgram.createAccount({ fromPubkey: payer.publicKey, newAccountPubkey: kp.publicKey, lamports: rent, space, programId: PROGRAM })], [payer, kp]);
  if (!r.ok) throw new Error('setup failed');
  return { key: kp.publicKey, rent };
}
const u32 = (n: number) => Buffer.from(new Uint32Array([n]).buffer);
const u64 = (n: bigint) => Buffer.from(new BigUint64Array([n]).buffer);
const rows: { instruction: string; detail: string; cu: number; code: string }[] = [];
const rec = (instruction: string, detail: string, r: Run) => { rows.push({ instruction, detail, cu: r.cu, code: r.code }); return r; };

// ---- QWS-001: init, then fill a registry of 64 and measure every insert ----
const CAP = 64;
const mint = seed(150).publicKey;
const reg = createOwned(44 + 32 * CAP);
rec('InitRegistry', `capacity ${CAP}`, send([new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: reg.key, isSigner: false, isWritable: true }, { pubkey: mint, isSigner: false, isWritable: false }], data: Buffer.concat([Buffer.from([0]), u32(CAP)]) })], [payer]));
const use = (b: number) => new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: reg.key, isSigner: false, isWritable: true }, { pubkey: payer.publicKey, isSigner: true, isWritable: false }], data: Buffer.concat([Buffer.from([1]), Buffer.alloc(32, b), u64(805n)]) });
for (let i = 0; i < CAP; i++) rec('UseProof', `fill ${i} of ${CAP}`, send([use(i)], [payer]));
rec('UseProof', `replay (refused)`, send([use(0)], [payer]));
rec('UseProof', `registry full (refused)`, send([use(200)], [payer]));

// ---- QWS-002: 3 of 9 signers, window 10 ----
const signers = Array.from({ length: 9 }, (_, i) => seed(100 + i));
const st = createOwned(4 + 1 + 1 + 8 + 32 * 9 + 1 + 32 + 1 + 32 + 8);
rec('InitThreshold', '3 of 9, window 10', send([new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: st.key, isSigner: false, isWritable: true }], data: Buffer.concat([Buffer.from([2, 3]), u64(10n), ...signers.map((s) => s.publicKey.toBuffer())]) })], [payer]));
const tk = (extra: Keypair[]) => [{ pubkey: st.key, isSigner: false, isWritable: true }, { pubkey: SYSVAR_CLOCK_PUBKEY, isSigner: false, isWritable: false }, ...extra.map((k) => ({ pubkey: k.publicKey, isSigner: true, isWritable: false }))];
const prop = (who: Keypair[], b: number) => new TransactionInstruction({ programId: PROGRAM, keys: tk(who), data: Buffer.concat([Buffer.from([3]), Buffer.alloc(32, b)]) });
rec('Propose', '3 real signatures', send([prop(signers.slice(0, 3), 1)], [payer, ...signers.slice(0, 3)]));
rec('Veto', 'listed signer, in window', send([new TransactionInstruction({ programId: PROGRAM, keys: tk([signers[8]]), data: Buffer.from([4]) })], [payer, signers[8]]));
rec('Propose', '5 real signatures', send([prop(signers.slice(0, 5), 2)], [payer, ...signers.slice(0, 5)]));
rec('Finalize', 'inside window (refused)', send([new TransactionInstruction({ programId: PROGRAM, keys: tk([]), data: Buffer.from([5]) })], [payer]));
svm.warpToSlot(svm.getClock().slot + 20n);
rec('Finalize', 'after window', send([new TransactionInstruction({ programId: PROGRAM, keys: tk([]), data: Buffer.from([5]) })], [payer]));

// ---- CheckWen on the dated snapshot (no network) ----
const snapUrl = new URL('./wen-mint-snapshot.json', import.meta.url);
if (existsSync(snapUrl)) {
  const snap = JSON.parse(readFileSync(snapUrl, 'utf8')) as { owner: string; base64: string };
  const d = Buffer.from(snap.base64, 'base64');
  svm.setAccount({ address: address(WEN_MINT.toBase58()), data: d, executable: false, lamports: lamports(svm.minimumBalanceForRentExemption(82n)), programAddress: address(snap.owner), space: 82n });
  rec('CheckWen', 'dated snapshot of the WEN mint', send([new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: WEN_MINT, isSigner: false, isWritable: false }], data: Buffer.from([6]) })], [payer]));
}

// ---- summary ----
const by = new Map<string, number[]>();
for (const r of rows) if (!/refused/.test(r.detail)) by.set(r.instruction, [...(by.get(r.instruction) ?? []), r.cu]);
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const summary = [...by.entries()].map(([k, a]) => ({ instruction: k, runs: a.length, min: Math.min(...a), median: med(a), max: Math.max(...a) }));
const fills = rows.filter((r) => r.instruction === 'UseProof' && /^fill/.test(r.detail)).map((r) => r.cu);
const canonical = JSON.stringify({ program_bytes: so.length, rows });
const fingerprint = createHash('sha256').update(canonical).digest('hex');

console.log('instruction        runs     min  median     max   (compute units)');
for (const s of summary) console.log(`${s.instruction.padEnd(16)} ${String(s.runs).padStart(6)} ${String(s.min).padStart(7)} ${String(s.median).padStart(7)} ${String(s.max).padStart(7)}`);
console.log(`UseProof growth: fill 0 -> ${fills[0]} CU, fill ${CAP - 1} -> ${fills[CAP - 1]} CU (registry of ${CAP})`);
for (const r of rows.filter((x) => /refused/.test(x.detail))) console.log(`refused: ${r.instruction} ${r.detail} -> ${r.code}, ${r.cu} CU`);
const maxCu = Math.max(...rows.map((r) => r.cu));
console.log(`largest single instruction: ${maxCu} CU (default limit 200,000 per instruction, 1,400,000 per transaction)`);
console.log('fee arithmetic: base fee = 5,000 lamports x signatures, whatever the CU; priority fee = CU limit x price (micro-lamports per CU) / 1,000,000');
console.log(`run fingerprint (sha256 of all rows + program size): ${fingerprint}`);
writeFileSync(new URL('./cu-report.json', import.meta.url), JSON.stringify({ date: new Date().toISOString().slice(0, 10), program_bytes: so.length, summary, rows, fingerprint }, null, 2) + '\n');
console.log('written: qws-rs/tests-svm/cu-report.json');
