// PQ-5 on devnet: ML-DSA-44 path A. The same batch rule as PQ-3 (17 UseProofs of QWS-001 and one check in
// one transaction), but the seal is ML-DSA-44 and its public key is PREPARED once into a 20,544-byte account
// (Blueshift solana-ml-dsa, MIT), so the VM never expands the matrix on its stack.
//   npx tsx qws-rs/devnet/pq5.ts prepare  -> creates local account keys, prints the env line for the fixture
//   npx tsx qws-rs/devnet/pq5.ts run      -> writes key and signature, prepares the key, runs refusals and the batch
// Devnet only: the script refuses any other network. Payer: the one-time Solana CLI keypair
// (~/.config/solana/qws-devnet.json), read locally, never printed or sent.
// QWS-001 is the program already locked on devnet (2GZEB…qo7C, Authority: none); a NEW registry is used.
// Writes qws-rs/devnet/pq5-devnet.json with every signature to check in an explorer.
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, ComputeBudgetProgram, SYSVAR_INSTRUCTIONS_PUBKEY } from '@solana/web3.js';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';

const RPC = 'https://api.devnet.solana.com';
const here = (p: string) => new URL(p, import.meta.url);
const kpFile = (f: string) => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(f, 'utf8'))));
const QWS = new PublicKey('2GZEBjHFcYdE2s2gavz1uVA296meVqanWeSAWic7qo7C');
const PQ = kpFile(here('../qws-pq-mldsa/target/deploy/qws_pq_mldsa-keypair.json').pathname).publicKey;
const MINT = Keypair.fromSeed(new Uint8Array(32).fill(150)).publicKey;
const LOCAL = here('./local/').pathname;
const hexOf = (k: PublicKey) => Buffer.from(k.toBytes()).toString('hex');
const local = (n: string) => {
  const f = LOCAL + n + '.json';
  if (!existsSync(f)) { mkdirSync(LOCAL, { recursive: true }); writeFileSync(f, JSON.stringify(Array.from(Keypair.generate().secretKey))); }
  return kpFile(f);
};

const stage = process.argv[2];
if (stage === 'prepare') {
  const reg = local('pq5-registry');
  console.log(`QWS-001 program  ${QWS.toBase58()} (locked)\nqws-pq-mldsa     ${PQ.toBase58()}\nregistry (new)   ${reg.publicKey.toBase58()}`);
  console.log(`\nNext, in lab/code/qws-rs/qws-pq-mldsa:\nQWS_PROGRAM=${hexOf(QWS)} QWS_MINT=${hexOf(MINT)} QWS_REG=${hexOf(reg.publicKey)} cargo test --release devnet_fixture -- --ignored`);
  process.exit(0);
}
if (stage !== 'run') { console.log('usage: pq5.ts prepare | run'); process.exit(1); }

const conn = new Connection(RPC, 'confirmed');
if (!(await conn.getGenesisHash()).startsWith('EtWTRABZaYq6iMfeYKouRu166VU2xqa1')) throw new Error('not devnet: refusing to run');
const payer = kpFile(process.env.QWS_PAYER ?? `${homedir()}/.config/solana/qws-devnet.json`);
const fx = JSON.parse(readFileSync(here('../qws-pq-mldsa/target/devnet-fixture.json'), 'utf8'));
const reg = local('pq5-registry'), rawAcc = local('pq5-mldsa-key'), prepAcc = local('pq5-mldsa-prepared'), sigAcc = local('pq5-mldsa-sig');
const pk = Buffer.from(fx.pk, 'hex'), sig = Buffer.from(fx.sig, 'hex');
const u32 = (n: number) => Buffer.from(new Uint32Array([n]).buffer);
const u64 = (n: bigint) => Buffer.from(new BigUint64Array([n]).buffer);
const out: Record<string, unknown> = { run: 'PQ-5 devnet (ML-DSA-44, prepared key)', date: new Date().toISOString(), rpc: RPC, payer: payer.publicKey.toBase58(), qwsProgram: QWS.toBase58(), pqMldsa: PQ.toBase58(), registry: reg.publicKey.toBase58(), preparedKey: prepAcc.publicKey.toBase58(), mint: MINT.toBase58(), k: fx.k, epoch: fx.epoch, digest: fx.digest, steps: [] as unknown[] };
const steps = out.steps as unknown[];
const link = (s: string) => `https://explorer.solana.com/tx/${s}?cluster=devnet`;
async function send(name: string, ixs: TransactionInstruction[], signers: Keypair[], expectFail = false) {
  const tx = new Transaction().add(...ixs);
  tx.feePayer = payer.publicKey; tx.recentBlockhash = (await conn.getLatestBlockhash()).blockhash;
  tx.sign(payer, ...signers);
  const bytes = tx.serialize().length;
  const s = await conn.sendRawTransaction(tx.serialize(), { skipPreflight: true });
  await conn.confirmTransaction(s, 'confirmed').catch(() => {});
  let info = null; for (let i = 0; i < 20 && !info; i++) { info = await conn.getTransaction(s, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 }); if (!info) await new Promise((r) => setTimeout(r, 1500)); }
  const err = info?.meta?.err ? JSON.stringify(info.meta.err) : null;
  const cu = info?.meta?.computeUnitsConsumed ?? null;
  const row = { name, signature: s, explorer: link(s), bytes, cu, err };
  steps.push(row);
  console.log(`${name}: ${err ? 'failed ' + err : 'ok'}${cu != null ? ', ' + cu + ' CU' : ''}, ${bytes} bytes\n  ${link(s)}`);
  if (!expectFail && err) throw new Error(`${name} failed`);
  return row;
}
const create = async (name: string, kp: Keypair, space: number, owner: PublicKey) => {
  if (await conn.getAccountInfo(kp.publicKey)) { console.log(`${name}: exists`); return; }
  const lamports = await conn.getMinimumBalanceForRentExemption(space);
  await send(`create ${name}`, [SystemProgram.createAccount({ fromPubkey: payer.publicKey, newAccountPubkey: kp.publicKey, lamports, space, programId: owner })], [kp]);
};
const write = async (name: string, kp: Keypair, bytes: Buffer) => {
  for (let o = 0; o < bytes.length; o += 800)
    await send(`write ${name} @${o}`, [new TransactionInstruction({ programId: PQ, keys: [{ pubkey: kp.publicKey, isSigner: true, isWritable: true }], data: Buffer.concat([Buffer.from([5]), u32(o), bytes.subarray(o, o + 800)]) })], [kp]);
};
const budget = (units: number) => [ComputeBudgetProgram.setComputeUnitLimit({ units }), ComputeBudgetProgram.requestHeapFrame({ bytes: 256 * 1024 })];

// 1. accounts: raw key (1,312 B), signature (2,420 B), prepared key (20,544 B), new registry
await create('ML-DSA-44 key account', rawAcc, pk.length, PQ); await write('ML-DSA-44 key', rawAcc, pk);
await create('ML-DSA-44 signature account', sigAcc, sig.length, PQ); await write('ML-DSA-44 signature', sigAcc, sig);
await create('prepared key account', prepAcc, 20544, PQ);
await create('registry', reg, 44 + 32 * 64, QWS);
const regInfo = await conn.getAccountInfo(reg.publicKey);
if (regInfo && regInfo.data.subarray(0, 4).toString() !== 'QWS1')
  await send('init registry', [new TransactionInstruction({ programId: QWS, keys: [{ pubkey: reg.publicKey, isSigner: false, isWritable: true }, { pubkey: MINT, isSigner: false, isWritable: false }], data: Buffer.concat([Buffer.from([0]), u32(64)]) })], []);

// 1b. the NAIVE path, for the record: the same ML-DSA-44 key and signature checked by scheme 2 of the locked
// qws-pq-verify (RustCrypto ml-dsa, compact key expanded on the VM stack). Expected to FAIL on chain; the error is the evidence.
const PQV = new PublicKey('55v22TexRcutk6r7kc8U8LLZNkP36n3tfJxXpfXc99UG');
const nKey = local('pq5-naive-key'), nSig = local('pq5-naive-sig');
const writeTo = async (name: string, kp: Keypair, bytes: Buffer) => {
  for (let o = 0; o < bytes.length; o += 800)
    await send(`write ${name} @${o}`, [new TransactionInstruction({ programId: PQV, keys: [{ pubkey: kp.publicKey, isSigner: true, isWritable: true }], data: Buffer.concat([Buffer.from([5]), u32(o), bytes.subarray(o, o + 800)]) })], [kp]);
};
await create('naive key account (qws-pq-verify)', nKey, pk.length, PQV); await writeTo('naive key', nKey, pk);
await create('naive signature account (qws-pq-verify)', nSig, sig.length, PQV); await writeTo('naive signature', nSig, sig);
const naive = await send('naive ML-DSA-44 (compact key, scheme 2, locked qws-pq-verify)', [...budget(1_400_000), new TransactionInstruction({ programId: PQV, keys: [{ pubkey: nKey.publicKey, isSigner: false, isWritable: false }, { pubkey: nSig.publicKey, isSigner: false, isWritable: false }], data: Buffer.concat([Buffer.from([2]), Buffer.from(fx.digest, 'hex')]) })], [], true);

// 2. prepare the key once: four transactions of five polynomials (≈57K CU each, Blueshift's figure)
const prepIx = (a: number, b: number) => new TransactionInstruction({ programId: PQ, keys: [{ pubkey: prepAcc.publicKey, isSigner: true, isWritable: true }, { pubkey: rawAcc.publicKey, isSigner: false, isWritable: false }], data: Buffer.from([6, a, b]) });
for (const [a, b] of [[0, 4], [5, 9], [10, 14], [15, 19]]) await send(`prepare polynomials ${a}..${b}`, [...budget(1_400_000), prepIx(a, b)], [prepAcc]);

// 3. the batch rule: refusals first (registry must stay unchanged), then the signed batch of k
const proof = (i: number) => Buffer.alloc(32, i + 1);
const use = (p: Buffer) => new TransactionInstruction({ programId: QWS, keys: [{ pubkey: reg.publicKey, isSigner: false, isWritable: true }, { pubkey: payer.publicKey, isSigner: true, isWritable: false }], data: Buffer.concat([Buffer.from([1]), p, u64(BigInt(fx.epoch))]) });
const check = new TransactionInstruction({ programId: PQ, keys: [{ pubkey: prepAcc.publicKey, isSigner: false, isWritable: false }, { pubkey: sigAcc.publicKey, isSigner: false, isWritable: false }, { pubkey: SYSVAR_INSTRUCTIONS_PUBKEY, isSigner: false, isWritable: false }, { pubkey: reg.publicKey, isSigner: false, isWritable: false }], data: Buffer.concat([Buffer.from([7]), QWS.toBuffer()]) });
const count = async () => (await conn.getAccountInfo(reg.publicKey))!.data.readUInt32LE(8);
const batch = Array.from({ length: fx.k }, (_, i) => use(proof(i)));

const c0 = await count();
const changed = batch.slice(); const p5 = proof(5); p5[0] ^= 1; changed[5] = use(p5);
const t1 = await send('refusal: one changed proof', [...budget(1_400_000), ...changed, check], [], true);
const swapped = batch.slice(); [swapped[2], swapped[3]] = [swapped[3], swapped[2]];
const t2 = await send('refusal: two proofs swapped', [...budget(1_400_000), ...swapped, check], [], true);
const other = Array.from({ length: fx.k }, (_, i) => use(Buffer.alloc(32, 100 + i)));
const t3 = await send(`refusal: ${fx.k} proofs the key never signed`, [...budget(1_400_000), ...other, check], [], true);
const c1 = await count();
console.log(`registry after refusals: ${c1} proofs (was ${c0}) -> ${c1 === c0 ? 'unchanged' : 'CHANGED'}`);
const ok = c0 === 0 ? await send(`batch of ${fx.k} + ML-DSA-44 check in one transaction`, [...budget(1_400_000), ...batch, check], []) : (console.log('batch already recorded earlier: skipped'), null);
const c2 = await count();
console.log(`registry after the batch: ${c2} proofs`);
Object.assign(out, { registryBefore: c0, registryAfterRefusals: c1, registryAfterBatch: c2, refusalCodes: [t1.err, t2.err, t3.err], naive, batch: ok });
writeFileSync(here('./pq5-devnet.json'), JSON.stringify(out, null, 2));
console.log('wrote qws-rs/devnet/pq5-devnet.json');
console.log(`\nLock it (no upgrade key left): solana program set-upgrade-authority ${PQ.toBase58()} --final\nThen: solana program show ${PQ.toBase58()}   # Authority: none`);
