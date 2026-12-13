// PQ-2: one whole transaction. 49 UseProof instructions of QWS-001 and, in the same transaction, one
// qws-pq-verify instruction (scheme 4) that reads those 49 proofs through the instructions sysvar, builds the
// PQ-1 digest D from them and checks a Falcon-512 signature over D. Three parts are measured:
//   A = 49 x UseProof alone;  B = the same plus the PQ instruction;  F = Falcon-512 verify alone.
//   PQ instruction = B - A;  reading the batch and hashing D ~ (B - A) - F.
// Then the refusals: one changed proof, or a 50th unsigned proof, fails the whole transaction (0x4), and the
// registry is left exactly as before: no proof is recorded without the signature.
//   cd lab/code/qws-rs && cargo build-sbf --manifest-path qws-program/Cargo.toml
//   cd qws-pq-verify && cargo test --release && cargo build-sbf
//   cd ../.. && npx tsx qws-rs/tests-svm/qws.pq2.cu.ts
// LiteSVM does not enforce the 1,232-byte packet limit; the transaction size is printed and the v1 size
// model (pq-overlay) is the reference for what the network carries. Writes qws-rs/tests-svm/pq2-cu.json.
import { LiteSVM, FailedTransactionMetadata, TransactionMetadata } from 'litesvm';
import { Keypair } from '@solana/web3.js';
import { createTransactionMessage, setTransactionMessageFeePayerSigner, setTransactionMessageLifetimeUsingBlockhash, appendTransactionMessageInstructions, signTransactionMessageWithSigners, createKeyPairSignerFromPrivateKeyBytes, getTransactionEncoder, lamports, address, AccountRole, type Address } from '@solana/kit';
import { readFileSync, writeFileSync } from 'node:fs';

const fx = JSON.parse(readFileSync(new URL('../qws-pq-verify/target/fixtures.json', import.meta.url), 'utf8'));
if (!fx.pq2) throw new Error('fixtures.json has no pq2 entry: run cargo test --release in qws-pq-verify first');
const qwsSo = readFileSync(new URL('../target/deploy/qws_program.so', import.meta.url));
const pqSo = readFileSync(new URL('../qws-pq-verify/target/deploy/qws_pq_verify.so', import.meta.url));
const key = (i: number) => address(Keypair.fromSeed(new Uint8Array(32).fill(i)).publicKey.toBase58());
const hex = (h: string) => Uint8Array.from(Buffer.from(h, 'hex'));

const svm = new LiteSVM();
const QWS = key(220), PQ = key(210), MINT = key(150), REG = key(160);
svm.addProgram(QWS, qwsSo);
svm.addProgram(PQ, pqSo);
const payer = await createKeyPairSignerFromPrivateKeyBytes(new Uint8Array(32).fill(1));
svm.airdrop(payer.address, lamports(100_000_000_000n));
const SYSVAR_IX = address('Sysvar1nstructions1111111111111111111111111');
const CB = address('ComputeBudget111111111111111111111111111111');

const put = (a: Address, data: Uint8Array, owner: Address) => svm.setAccount({ address: a, data, executable: false, lamports: lamports(svm.minimumBalanceForRentExemption(BigInt(data.length))), programAddress: owner, space: BigInt(data.length) });
const PK = key(240), SIG = key(241), FPK = key(242), FSIG = key(243);
put(PK, hex(fx.pq2.pk), PQ); put(SIG, hex(fx.pq2.sig), PQ);
put(FPK, hex(fx.falcon512.pk), PQ); put(FSIG, hex(fx.falcon512.sig), PQ);

const u32 = (n: number) => Uint8Array.from(Buffer.from(new Uint32Array([n]).buffer));
const u64 = (n: bigint) => Uint8Array.from(Buffer.from(new BigUint64Array([n]).buffer));
const cat = (...a: Uint8Array[]) => Uint8Array.from(Buffer.concat(a));
const EPOCH = BigInt(fx.pq2.epoch), K = fx.pq2.k as number;
const budget = [
  { programAddress: CB, accounts: [], data: cat(Uint8Array.from([2]), u32(1_400_000)) },
  { programAddress: CB, accounts: [], data: cat(Uint8Array.from([1]), u32(256 * 1024)) },
];
const freshRegistry = () => {
  put(REG, new Uint8Array(44 + 32 * 64), QWS);
  return send([{ programAddress: QWS, accounts: [{ address: REG, role: AccountRole.WRITABLE }, { address: MINT, role: AccountRole.READONLY }], data: cat(Uint8Array.from([0]), u32(64)) }]);
};
const proof = (i: number) => new Uint8Array(32).fill(i + 1);
const use = (p: Uint8Array) => ({ programAddress: QWS, accounts: [{ address: REG, role: AccountRole.WRITABLE }, { address: payer.address, role: AccountRole.READONLY_SIGNER }], data: cat(Uint8Array.from([1]), p, u64(EPOCH)) });
const pqIx = { programAddress: PQ, accounts: [{ address: PK, role: AccountRole.READONLY }, { address: SIG, role: AccountRole.READONLY }, { address: SYSVAR_IX, role: AccountRole.READONLY }, { address: REG, role: AccountRole.READONLY }], data: cat(Uint8Array.from([4]), Uint8Array.from(Buffer.from(new Uint8Array(Keypair.fromSeed(new Uint8Array(32).fill(220)).publicKey.toBytes())))) };
const falconIx = { programAddress: PQ, accounts: [{ address: FPK, role: AccountRole.READONLY }, { address: FSIG, role: AccountRole.READONLY }], data: cat(Uint8Array.from([1]), hex(fx.message)) };

async function send(ixs: any[]) {
  let m: any = createTransactionMessage({ version: 0 });
  m = setTransactionMessageFeePayerSigner(payer, m);
  m = setTransactionMessageLifetimeUsingBlockhash({ blockhash: svm.latestBlockhash() as any, lastValidBlockHeight: 0n }, m);
  m = appendTransactionMessageInstructions(ixs, m);
  const tx = await signTransactionMessageWithSigners(m);
  const bytes = getTransactionEncoder().encode(tx).length;
  const res = svm.sendTransaction(tx);
  svm.expireBlockhash();
  if (res instanceof FailedTransactionMetadata) {
    const logs = res.meta().logs();
    const err = String(res.err());
    const c = logs.join('\n').match(/custom program error: 0x([0-9a-f]+)/i) || err.match(/Custom\D*(\d+)/);
    const code = c ? (c[0].startsWith('Custom') ? `0x${Number(c[1]).toString(16)}` : `0x${c[1]}`) : 'error';
    return { ok: false, cu: Number(res.meta().computeUnitsConsumed()), code, err, bytes, tail: logs.slice(-4) };
  }
  return { ok: true, cu: Number((res as TransactionMetadata).computeUnitsConsumed()), code: 'ok', bytes, tail: [] as string[] };
}
const regData = () => Buffer.from((svm.getAccount(REG) as any).data).toString('hex');
const batch = Array.from({ length: K }, (_, i) => use(proof(i)));

await freshRegistry();
const A = await send([...budget, ...batch]);
await freshRegistry();
const B = await send([...budget, ...batch, pqIx]);
const F = await send([...budget, falconIx]);

await freshRegistry();
const before1 = regData();
const changed = batch.slice(); changed[17] = use(Uint8Array.from(proof(17).map((b, j) => (j === 0 ? b ^ 1 : b))));
const T1 = await send([...budget, ...changed, pqIx]);
const kept1 = regData() === before1;
const before2 = regData();
const T2 = await send([...budget, ...batch, use(new Uint8Array(32).fill(200)), pqIx]);
const kept2 = regData() === before2;

const pq = B.cu - A.cu, read = pq - F.cu;
console.log(`A  49 x UseProof alone: ${A.ok ? A.cu + ' CU' : 'FAILED ' + A.code} (${A.bytes} bytes)`);
console.log(`B  49 x UseProof + PQ-2 in one transaction: ${B.ok ? B.cu + ' CU' : 'FAILED ' + B.code} (${B.bytes} bytes)`);
console.log(`F  Falcon-512 verify alone: ${F.ok ? F.cu + ' CU' : 'FAILED ' + F.code}`);
if (A.ok && B.ok && F.ok) console.log(`   parts: UseProof ${A.cu} | PQ instruction ${pq} | of which reading the batch and hashing D ~ ${read} | total ${B.cu} of 1,400,000`);
console.log(`one changed proof: ${T1.code === '0x4' ? 'refused 0x4 BAD_DIGEST' : T1.code}; registry ${kept1 ? 'unchanged' : 'CHANGED'}`);
console.log(`a 50th unsigned proof: ${T2.code === '0x4' ? 'refused 0x4 BAD_DIGEST' : T2.code}; registry ${kept2 ? 'unchanged' : 'CHANGED'}`);
for (const [n, r] of [['A', A], ['B', B], ['F', F], ['changed', T1], ['50th', T2]] as const) if (!r.ok && r.code !== '0x4') console.log(`  ${n}: ${(r as any).err ?? ''} | last log lines:`, r.tail.join(' | '));
writeFileSync(new URL('./pq2-cu.json', import.meta.url), JSON.stringify({ date: new Date().toISOString().slice(0, 10), k: K, budget: 1_400_000, A, B, F, parts: { useProof: A.cu, pqInstruction: pq, readAndHash: read }, changedProof: { ...T1, registryUnchanged: kept1 }, fiftiethProof: { ...T2, registryUnchanged: kept2 } }, null, 2));
console.log('wrote qws-rs/tests-svm/pq2-cu.json');
