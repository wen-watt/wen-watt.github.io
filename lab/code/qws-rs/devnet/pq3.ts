// PQ-3 on devnet: the PQ-2 mechanism with 17 proofs (the most that fit a 1,232-byte transaction with the
// check), one Falcon-512 signature over the digest of exactly those proofs, read from the same transaction.
//   npx tsx qws-rs/devnet/pq3.ts prepare   -> creates local keypairs, prints the env line for the fixture
//   npx tsx qws-rs/devnet/pq3.ts run       -> creates accounts, writes key and signature, runs the batch and the refusals
// Devnet only: the script refuses any other RPC. Payer: the Solana CLI keypair (~/.config/solana/qws-devnet.json),
// read locally, never printed or sent. Writes qws-rs/devnet/pq3-devnet.json with signatures to check in an explorer.
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, ComputeBudgetProgram, SYSVAR_INSTRUCTIONS_PUBKEY, sendAndConfirmTransaction } from '@solana/web3.js';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';

const RPC = 'https://api.devnet.solana.com';
const here = (p: string) => new URL(p, import.meta.url);
const kpFile = (f: string) => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(f, 'utf8'))));
const QWS = kpFile(here('../target/deploy/qws_program-keypair.json').pathname).publicKey;
const PQ = kpFile(here('../qws-pq-verify/target/deploy/qws_pq_verify-keypair.json').pathname).publicKey;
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
  const reg = local('registry');
  console.log(`QWS-001 program  ${QWS.toBase58()}\nqws-pq-verify    ${PQ.toBase58()}\nregistry         ${reg.publicKey.toBase58()}`);
  console.log(`\nNext, in lab/code/qws-rs/qws-pq-verify:\nQWS_PROGRAM=${hexOf(QWS)} QWS_MINT=${hexOf(MINT)} QWS_REG=${hexOf(reg.publicKey)} cargo test --release devnet_fixture -- --ignored`);
  process.exit(0);
}
if (stage !== 'run') { console.log('usage: pq3.ts prepare | run'); process.exit(1); }

const conn = new Connection(RPC, 'confirmed');
if (!(await conn.getGenesisHash()).startsWith('EtWTRABZaYq6iMfeYKouRu166VU2xqa1')) throw new Error('not devnet: refusing to run');
const payer = kpFile(process.env.QWS_PAYER ?? `${homedir()}/.config/solana/qws-devnet.json`);
const fx = JSON.parse(readFileSync(here('../qws-pq-verify/target/devnet-fixture.json'), 'utf8'));
const reg = local('registry'), pkAcc = local('falcon-key'), sigAcc = local('falcon-sig');
const pk = Buffer.from(fx.pk, 'hex'), sig = Buffer.from(fx.sig, 'hex');
const u32 = (n: number) => Buffer.from(new Uint32Array([n]).buffer);
const u64 = (n: bigint) => Buffer.from(new BigUint64Array([n]).buffer);
const out: Record<string, unknown> = { date: new Date().toISOString(), rpc: RPC, payer: payer.publicKey.toBase58(), qwsProgram: QWS.toBase58(), pqVerify: PQ.toBase58(), registry: reg.publicKey.toBase58(), mint: MINT.toBase58(), k: fx.k, digest: fx.digest, steps: [] as unknown[] };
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

await create('falcon key account', pkAcc, pk.length, PQ); await write('falcon key', pkAcc, pk);
await create('falcon signature account', sigAcc, sig.length, PQ); await write('falcon signature', sigAcc, sig);
await create('registry', reg, 44 + 32 * 64, QWS);
const regInfo = await conn.getAccountInfo(reg.publicKey);
if (regInfo && regInfo.data.subarray(0, 4).toString() !== 'QWS1')
  await send('init registry', [new TransactionInstruction({ programId: QWS, keys: [{ pubkey: reg.publicKey, isSigner: false, isWritable: true }, { pubkey: MINT, isSigner: false, isWritable: false }], data: Buffer.concat([Buffer.from([0]), u32(64)]) })], []);

const budget = [ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }), ComputeBudgetProgram.requestHeapFrame({ bytes: 256 * 1024 })];
const proof = (i: number) => Buffer.alloc(32, i + 1);
const use = (p: Buffer) => new TransactionInstruction({ programId: QWS, keys: [{ pubkey: reg.publicKey, isSigner: false, isWritable: true }, { pubkey: payer.publicKey, isSigner: true, isWritable: false }], data: Buffer.concat([Buffer.from([1]), p, u64(BigInt(fx.epoch))]) });
const check = new TransactionInstruction({ programId: PQ, keys: [{ pubkey: pkAcc.publicKey, isSigner: false, isWritable: false }, { pubkey: sigAcc.publicKey, isSigner: false, isWritable: false }, { pubkey: SYSVAR_INSTRUCTIONS_PUBKEY, isSigner: false, isWritable: false }, { pubkey: reg.publicKey, isSigner: false, isWritable: false }], data: Buffer.concat([Buffer.from([4]), QWS.toBuffer()]) });
const count = async () => (await conn.getAccountInfo(reg.publicKey))!.data.readUInt32LE(8);
const batch = Array.from({ length: fx.k }, (_, i) => use(proof(i)));

const c0 = await count();
const changed = batch.slice(); const p5 = proof(5); p5[0] ^= 1; changed[5] = use(p5);
const t1 = await send(`refusal: one changed proof`, [...budget, ...changed, check], [], true);
const other = Array.from({ length: fx.k }, (_, i) => use(Buffer.alloc(32, 100 + i)));
const t2 = await send(`refusal: ${fx.k} proofs the key never signed`, [...budget, ...other, check], [], true);
const c1 = await count();
console.log(`registry after refusals: ${c1} proofs (was ${c0}) -> ${c1 === c0 ? 'unchanged' : 'CHANGED'}`);
const ok = c0 === 0 ? await send(`batch of ${fx.k} + Falcon check in one transaction`, [...budget, ...batch, check], []) : (console.log('batch already recorded earlier: skipped'), null);
const c2 = await count();
console.log(`registry after the batch: ${c2} proofs`);
Object.assign(out, { registryBefore: c0, registryAfterRefusals: c1, registryAfterBatch: c2, refusalCodes: [t1.err, t2.err], batch: ok });
writeFileSync(here('./pq3-devnet.json'), JSON.stringify(out, null, 2));
console.log('wrote qws-rs/devnet/pq3-devnet.json');
