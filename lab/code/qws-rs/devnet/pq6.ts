// PQ-6 on devnet: one program (qws-pq-seal), two prepared seals, the key pinned to its registry, every refusal (S1 on chain).
//   Falcon-512 with a prepared key (Blueshift solana-falcon512, MIT) on registry F;
//   ML-DSA-44 with a prepared key (Blueshift solana-ml-dsa, MIT) on registry M;
//   QWS-001 is the program already locked on devnet (2GZEB…qo7C, Authority: none).
//   npx tsx qws-rs/devnet/pq6.ts prepare  -> local account keys, prints the line for the fixture
//   npx tsx qws-rs/devnet/pq6.ts run      -> accounts, pins, refusals, both signed batches, replay
// Devnet only: the script refuses any other network. Payer: the one-time Solana CLI keypair
// (~/.config/solana/qws-devnet.json), read locally, never printed or sent.
// Writes qws-rs/devnet/pq6-devnet.json with every signature to check in an explorer.
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, ComputeBudgetProgram, SYSVAR_INSTRUCTIONS_PUBKEY } from '@solana/web3.js';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';

const RPC = 'https://api.devnet.solana.com';
const here = (p: string) => new URL(p, import.meta.url);
const kpFile = (f: string) => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(f, 'utf8'))));
const QWS = new PublicKey('2GZEBjHFcYdE2s2gavz1uVA296meVqanWeSAWic7qo7C');
// QWS_SEAL=<address> runs the same suite on a program that is already deployed (fresh registries and accounts, own output file).
const SEAL = process.env.QWS_SEAL ? new PublicKey(process.env.QWS_SEAL) : kpFile(here('../qws-pq-seal/target/deploy/qws_pq_seal-keypair.json').pathname).publicKey;
const TAG = process.env.QWS_SEAL ? SEAL.toBase58().slice(0, 6) : '';
const OUT = TAG ? `pq6-devnet-${TAG}.json` : 'pq6-devnet.json';
const MINT = Keypair.fromSeed(new Uint8Array(32).fill(150)).publicKey;
const LOCAL = here(TAG ? `./local/${TAG}/` : './local/').pathname;
const hexOf = (k: PublicKey) => Buffer.from(k.toBytes()).toString('hex');
const local = (n: string) => {
  const f = LOCAL + n + '.json';
  if (!existsSync(f)) { mkdirSync(LOCAL, { recursive: true }); writeFileSync(f, JSON.stringify(Array.from(Keypair.generate().secretKey))); }
  return kpFile(f);
};
const ALG = { falcon: 1, mldsa: 2 } as const;

const stage = process.argv[2];
if (stage === 'prepare') {
  const rf = local('pq6-registry-falcon'), rm = local('pq6-registry-mldsa');
  console.log(`QWS-001 program   ${QWS.toBase58()} (locked)\nqws-pq-seal       ${SEAL.toBase58()}\nregistry Falcon   ${rf.publicKey.toBase58()}\nregistry ML-DSA   ${rm.publicKey.toBase58()}`);
  console.log(`\nNext, in lab/code/qws-rs/qws-pq-seal:\nQWS_PROGRAM=${hexOf(QWS)} QWS_MINT=${hexOf(MINT)} QWS_REG_F=${hexOf(rf.publicKey)} QWS_REG_M=${hexOf(rm.publicKey)} cargo test --release --test host devnet_fixture -- --ignored`);
  process.exit(0);
}
if (stage !== 'run') { console.log('usage: pq6.ts prepare | run'); process.exit(1); }

const conn = new Connection(RPC, 'confirmed');
if (!(await conn.getGenesisHash()).startsWith('EtWTRABZaYq6iMfeYKouRu166VU2xqa1')) throw new Error('not devnet: refusing to run');
const payer = kpFile(process.env.QWS_PAYER ?? `${homedir()}/.config/solana/qws-devnet.json`);
const fx = JSON.parse(readFileSync(here('../qws-pq-seal/target/devnet-fixture.json'), 'utf8'));
const H = (s: string) => Buffer.from(s, 'hex');
const u32 = (n: number) => Buffer.from(new Uint32Array([n]).buffer);
const u64 = (n: bigint) => Buffer.from(new BigUint64Array([n]).buffer);
const out: Record<string, unknown> = { run: 'PQ-6 devnet (qws-pq-seal: prepared Falcon-512 and ML-DSA-44, pinned keys, S1)', date: new Date().toISOString(), rpc: RPC, payer: payer.publicKey.toBase58(), qwsProgram: QWS.toBase58(), pqSeal: SEAL.toBase58(), mint: MINT.toBase58(), k: fx.k, epoch: fx.epoch, steps: [] as unknown[] };
const steps = out.steps as Record<string, unknown>[];
const link = (s: string) => `https://explorer.solana.com/tx/${s}?cluster=devnet`;
async function send(name: string, ixs: TransactionInstruction[], signers: Keypair[], expect: 'ok' | 'fail' = 'ok') {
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
  if (expect === 'ok' && err) throw new Error(`${name} failed`);
  if (expect === 'fail' && !err) throw new Error(`${name} was expected to be refused`);
  return row;
}
const create = async (name: string, kp: Keypair, space: number, owner: PublicKey) => {
  if (await conn.getAccountInfo(kp.publicKey)) { console.log(`${name}: exists`); return; }
  const lamports = await conn.getMinimumBalanceForRentExemption(space);
  await send(`create ${name}`, [SystemProgram.createAccount({ fromPubkey: payer.publicKey, newAccountPubkey: kp.publicKey, lamports, space, programId: owner })], [kp]);
};
const writeIx = (kp: Keypair, off: number, bytes: Buffer) => new TransactionInstruction({ programId: SEAL, keys: [{ pubkey: kp.publicKey, isSigner: true, isWritable: true }], data: Buffer.concat([Buffer.from([0x20]), u32(off), bytes]) });
const write = async (name: string, kp: Keypair, bytes: Buffer) => {
  for (let o = 0; o < bytes.length; o += 800) await send(`write ${name} @${o}`, [writeIx(kp, o, bytes.subarray(o, o + 800))], [kp]);
};
const budget = () => [ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }), ComputeBudgetProgram.requestHeapFrame({ bytes: 256 * 1024 })];
const pinAddr = (reg: PublicKey) => PublicKey.findProgramAddressSync([Buffer.from('qws-pin'), reg.toBuffer()], SEAL)[0];
const pinIx = (alg: number, reg: PublicKey, key: PublicKey, regSigns = true) => new TransactionInstruction({ programId: SEAL, keys: [
  { pubkey: payer.publicKey, isSigner: true, isWritable: true }, { pubkey: reg, isSigner: regSigns, isWritable: false },
  { pubkey: key, isSigner: false, isWritable: false }, { pubkey: pinAddr(reg), isSigner: false, isWritable: true },
  { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }], data: Buffer.concat([Buffer.from([0x22, alg]), QWS.toBuffer()]) });
const checkIx = (alg: number, reg: PublicKey, key: PublicKey, sig: PublicKey) => new TransactionInstruction({ programId: SEAL, keys: [
  key, sig, SYSVAR_INSTRUCTIONS_PUBKEY, reg, pinAddr(reg)].map((pubkey) => ({ pubkey, isSigner: false, isWritable: false })), data: Buffer.concat([Buffer.from([0x23, alg]), QWS.toBuffer()]) });
const use = (reg: PublicKey, p: Buffer, epoch = BigInt(fx.epoch)) => new TransactionInstruction({ programId: QWS, keys: [{ pubkey: reg, isSigner: false, isWritable: true }, { pubkey: payer.publicKey, isSigner: true, isWritable: false }], data: Buffer.concat([Buffer.from([1]), p, u64(epoch)]) });
const proof = (i: number) => Buffer.alloc(32, i + 1);
const count = async (reg: PublicKey) => (await conn.getAccountInfo(reg))!.data.readUInt32LE(8);
const newRegistry = async (name: string, reg: Keypair) => {
  await create(`registry ${name}`, reg, 44 + 32 * 64, QWS);
  const info = await conn.getAccountInfo(reg.publicKey);
  if (info && info.data.subarray(0, 4).toString() !== 'QWS1')
    await send(`init registry ${name}`, [new TransactionInstruction({ programId: QWS, keys: [{ pubkey: reg.publicKey, isSigner: false, isWritable: true }, { pubkey: MINT, isSigner: false, isWritable: false }], data: Buffer.concat([Buffer.from([0]), u32(64)]) })], []);
};
const code = (row: { err: string | null }) => { const m = row.err?.match(/"Custom":(\d+)/); return m ? Number(m[1]) : row.err; };
const s1: Record<string, unknown>[] = [];
const refuse = async (seal: string, name: string, ixs: TransactionInstruction[], want: number, signers: Keypair[] = []) => {
  const r = await send(`${seal} refusal: ${name}`, ixs, signers, 'fail');
  const got = code(r);
  s1.push({ seal, name, want, got, cu: r.cu, signature: r.signature, ok: got === want });
  if (got !== want) console.log(`  !! expected Custom ${want}, got ${got}`);
};

// 1. accounts
const rf = local('pq6-registry-falcon'), rm = local('pq6-registry-mldsa');
const fKey = local('pq6-falcon-key'), fSig = local('pq6-falcon-sig'), fOther = local('pq6-falcon-other-key'), fOtherSig = local('pq6-falcon-other-sig');
const mRaw = local('pq6-mldsa-raw'), mKey = local('pq6-mldsa-prepared'), mSig = local('pq6-mldsa-sig');
const oRaw = local('pq6-mldsa-other-raw'), oKey = local('pq6-mldsa-other-prepared'), oSig = local('pq6-mldsa-other-sig');
await newRegistry('Falcon', rf); await newRegistry('ML-DSA', rm);
for (const [n, kp, b] of [['Falcon key (prepared)', fKey, H(fx.falcon.prepared)], ['Falcon signature', fSig, H(fx.falcon.sig)], ['other Falcon key', fOther, H(fx.falcon.otherPrepared)], ['other Falcon signature', fOtherSig, H(fx.falcon.otherSig)],
  ['ML-DSA raw key', mRaw, H(fx.mldsa.raw)], ['ML-DSA signature', mSig, H(fx.mldsa.sig)], ['other ML-DSA raw key', oRaw, H(fx.mldsa.otherRaw)], ['other ML-DSA signature', oSig, H(fx.mldsa.otherSig)]] as [string, Keypair, Buffer][]) {
  await create(n, kp, b.length, SEAL); await write(n, kp, b);
}
await create('ML-DSA prepared key', mKey, 20544, SEAL); await create('other ML-DSA prepared key', oKey, 20544, SEAL);
const prepIx = (prep: Keypair, raw: Keypair, a: number, b: number) => new TransactionInstruction({ programId: SEAL, keys: [{ pubkey: prep.publicKey, isSigner: true, isWritable: true }, { pubkey: raw.publicKey, isSigner: false, isWritable: false }], data: Buffer.from([0x21, a, b]) });
for (const [prep, raw, n] of [[mKey, mRaw, 'ML-DSA'], [oKey, oRaw, 'other ML-DSA']] as [Keypair, Keypair, string][])
  for (const [a, b] of [[0, 4], [5, 9], [10, 14], [15, 19]]) await send(`prepare ${n} polynomials ${a}..${b}`, [...budget(), prepIx(prep, raw, a, b)], [prep]);

const batch = (reg: PublicKey) => Array.from({ length: fx.k }, (_, i) => use(reg, proof(i)));
const seals = [
  { name: 'Falcon-512', alg: ALG.falcon, reg: rf, key: fKey, sig: fSig, otherKey: fOther, otherSig: fOtherSig },
  { name: 'ML-DSA-44', alg: ALG.mldsa, reg: rm, key: mKey, sig: mSig, otherKey: oKey, otherSig: oSig },
];
const results: Record<string, unknown> = {};
for (const s of seals) {
  const R = s.reg.publicKey;
  const chk = checkIx(s.alg, R, s.key.publicKey, s.sig.publicKey);
  const c0 = await count(R);
  // 2. before the pin: no pin, no seal
  await refuse(s.name, 'no key pinned yet', [...budget(), ...batch(R), chk], 0x40);
  // 3. the pin: refused without the registry's signature, made once with it, refused the second time
  await refuse(s.name, 'pin without the registry signature', [pinIx(s.alg, R, s.key.publicKey, false)], 0x45);
  const pinned = await send(`${s.name}: pin the key to its registry`, [pinIx(s.alg, R, s.key.publicKey)], [s.reg]);
  await refuse(s.name, 'pin a second key', [pinIx(s.alg, R, s.otherKey.publicKey)], 0x44, [s.reg]);
  // 4. S1 on chain: every forged batch, then a valid seal by an unpinned key
  const changed = batch(R); const p5 = proof(5); p5[0] ^= 1; changed[5] = use(R, p5);
  await refuse(s.name, 'one changed proof', [...budget(), ...changed, chk], 4);
  const swapped = batch(R); [swapped[2], swapped[3]] = [swapped[3], swapped[2]];
  await refuse(s.name, 'two proofs swapped', [...budget(), ...swapped, chk], 4);
  await refuse(s.name, 'one proof dropped', [...budget(), ...batch(R).slice(0, -1), chk], 4);
  await refuse(s.name, 'another epoch', [...budget(), ...Array.from({ length: fx.k }, (_, i) => use(R, proof(i), BigInt(fx.epoch) + 1n)), chk], 4);
  await refuse(s.name, `${fx.k} proofs the key never signed`, [...budget(), ...Array.from({ length: fx.k }, (_, i) => use(R, Buffer.alloc(32, 100 + i))), chk], 4);
  await refuse(s.name, 'a valid seal by a key that is not pinned', [...budget(), ...batch(R), checkIx(s.alg, R, s.otherKey.publicKey, s.otherSig.publicKey)], 0x40);
  const c1 = await count(R);
  // 5. the signed batch, then the same batch again (QWS-001 REPLAY, code 1)
  const ok = await send(`${s.name}: batch of ${fx.k} + seal in one transaction`, [...budget(), ...batch(R), chk], []);
  const c2 = await count(R);
  await refuse(s.name, 'the same batch again (REPLAY)', [...budget(), ...batch(R), chk], 1);
  // 6. the pinned key account rewritten after the pin: refused before any signature work
  await send(`${s.name}: rewrite one byte of the pinned key account`, [writeIx(s.key, 100, Buffer.from([0x00]))], [s.key]);
  await refuse(s.name, 'the pinned key account rewritten', [...budget(), ...Array.from({ length: fx.k }, (_, i) => use(R, Buffer.alloc(32, 200 + i))), chk], 0x40);
  const c3 = await count(R);
  console.log(`${s.name} registry: ${c0} -> ${c1} after refusals -> ${c2} after the batch -> ${c3} at the end`);
  results[s.name] = { registry: R.toBase58(), pin: pinAddr(R).toBase58(), pinTx: pinned.signature, counts: [c0, c1, c2, c3], batch: ok };
}
const allOk = s1.every((r) => r.ok);
Object.assign(out, { seals: results, s1, s1AllAsExpected: allOk });
writeFileSync(here(`./${OUT}`), JSON.stringify(out, null, 2));
console.log(`\nS1 on devnet: ${s1.length} refusals, ${s1.filter((r) => r.ok).length} with the expected code${allOk ? '' : '  <- CHECK'}`);
console.log(`wrote qws-rs/devnet/${OUT}`);
if (!TAG) console.log(`\nLock it (no upgrade key left): solana program set-upgrade-authority ${SEAL.toBase58()} --final\nThen: solana program show ${SEAL.toBase58()}`);
