// The name under the seal (PROTOCOL.md, schedule B3 and section 9): the adoption of the protocol, P13, goes into two new
// registries of version 2 on Solana devnet, one sealed with Falcon-512 and one with ML-DSA-44, as the first proof of each.
//   npx tsx qws-rs/devnet/name.ts                    the run; about 0.3 SOL of devnet
//   node qws-rs/devnet/name-check.mjs                checks the record without the network
// Devnet only: the script refuses any other network, and any program other than the locked one. Payer: the one-time Solana
// CLI keypair (~/.config/solana/qws-devnet.json), read locally, never printed or sent. All other keys are made for this run.
// Writes qws-rs/devnet/name-devnet.json. QWS_LOCAL=1 runs the same against a validator on this machine.
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, ComputeBudgetProgram } from '@solana/web3.js';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { digest } from '../../qws/qws007.mjs';
import { check, isNamed, nameProof } from '../../qws/naming.mjs';

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url)), LOCAL = process.env.QWS_LOCAL === '1';
const conn = new Connection(LOCAL ? 'http://127.0.0.1:8899' : 'https://api.devnet.solana.com', 'confirmed');
const OUT = at(LOCAL ? './local/name-rehearsal.json' : './name-devnet.json'), sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex'), hex = (k: PublicKey) => Buffer.from(k.toBytes()).toString('hex'), H = (s: string) => Buffer.from(s, 'hex');
const le = (n: number | bigint, b: number) => { const o = Buffer.alloc(8); o.writeBigUInt64LE(BigInt(n)); return o.subarray(0, b); };
if (!LOCAL && !(await conn.getGenesisHash()).startsWith('EtWTRABZaYq6iMfeYKouRu166VU2xqa1')) throw new Error('not devnet: refusing to run');

// ---- the name comes first: the record is complete, or nothing is sent
const MANIFEST = readFileSync(at('../../qws/naming/adoption-devnet.json')), ADOPTION = readFileSync(at('../../qws/adoption/P13.json')), m = JSON.parse(MANIFEST.toString());
const no = check(m, JSON.parse(readFileSync(at('../../qws/provenance.json'), 'utf8')));
if (no.length) throw new Error(`the record is not complete:\n- ${no.join('\n- ')}`);
if (m.implementation.artifactSha256 !== sha(ADOPTION)) throw new Error('the record names another P13.json');

// ---- the program: the locked one, with the bytes that everyone can build
const PROG = new PublicKey('Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3'), HASH = '64facbc8395e5dc03595bcd9fca00d559b9744aaa649ce3b3b1b1afe484956e2';
const pa = await conn.getAccountInfo(PROG); if (!pa?.executable) throw new Error('the program is not on this network');
const pd = (await conn.getAccountInfo(new PublicKey(pa.data.subarray(4, 36))))!.data; let end = pd.length; while (end > 45 && pd[end - 1] === 0) end--;
const prog = { address: PROG.toBase58(), authority: pd[12] && !(LOCAL && pd.subarray(13, 45).every((x) => x === 0)) ? 'SOMEONE' : 'none', sha256: sha(pd.subarray(45, end)) };
if (prog.authority !== 'none' || prog.sha256 !== HASH) throw new Error('not the locked program of version 2: refusing to run');
const payer = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(process.env.QWS_PAYER ?? `${homedir()}/.config/solana/qws-devnet.json`, 'utf8'))));
const START = (await conn.getBalance(payer.publicKey)) / 1e9;
console.log(`program ${prog.address}, locked, sha256 ${prog.sha256}\npayer ${payer.publicKey.toBase58()}, ${START} SOL\nrecord ${sha(MANIFEST)}\nP13    ${sha(ADOPTION)}`);
if (START < 0.35) throw new Error('about 0.35 SOL of the test network are needed for the accounts');

const CAP = 8, EPOCH = 2027n, run = new Date().toISOString(), mint = Keypair.generate(), changed = Buffer.from(MANIFEST); changed[changed.length - 3] ^= 1;
const seals = ([['Falcon-512', 1], ['ML-DSA-44', 2]] as [string, number][]).map(([name, algorithm]) => {
  const acc = Object.fromEntries(['registry', 'key', 'sig', 'raw'].map((x) => [x, Keypair.generate()])) as Record<string, Keypair>;
  const reg = acc.registry.publicKey.toBase58(), proof = nameProof(reg, MANIFEST);
  return { name, algorithm, acc, reg, proof, wrong: nameProof(reg, changed), D: digest({ program: hex(PROG), mint: hex(mint.publicKey), registry: hex(acc.registry.publicKey), algorithm, sender: hex(payer.publicKey), epoch: EPOCH, proofs: [proof] }) };
});
const dir = at(`./local/name-${run.replace(/\W/g, '')}`); mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/request.json`, JSON.stringify(Object.fromEntries(seals.map((s) => [s.algorithm, { own: { name: s.D }, other: { name: s.D } }]))));
console.log('making the keys of this run and signing (cargo, the first time takes a few minutes) ...');
const c = spawnSync('cargo', ['test', '--release', '--test', 'host', 'devnet_fixture', '--', '--ignored'], { cwd: at('../qws-sealed'), encoding: 'utf8', env: { ...process.env, QWS_FIXTURE_DIR: dir } });
if (!/1 passed/.test(c.stdout)) { console.error(c.stdout, c.stderr); throw new Error('the fixture did not run'); }
const fx = JSON.parse(readFileSync(`${dir}/fixture.json`, 'utf8'));

const steps: any[] = [], refusals: any[] = [];
async function send(name: string, ixs: TransactionInstruction[], signers: Keypair[] = []) {
  for (let attempt = 1; ; attempt++) {
    const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash('confirmed');
    const tx = new Transaction({ feePayer: payer.publicKey, blockhash, lastValidBlockHeight }).add(...ixs); tx.sign(payer, ...signers);
    const raw = tx.serialize(), sig = await conn.sendRawTransaction(raw, { skipPreflight: true, maxRetries: 5 }); let st = null;
    for (let i = 0; !st; i++) {
      await sleep(LOCAL ? 250 : 1200); st = (await conn.getSignatureStatuses([sig])).value[0];
      if (st && !['confirmed', 'finalized'].includes(st.confirmationStatus ?? '')) st = null;
      if (!st && i % 5 === 4) { if ((await conn.getBlockHeight('confirmed')) > lastValidBlockHeight) break; await conn.sendRawTransaction(raw, { skipPreflight: true }).catch(() => {}); }
    }
    if (!st) { if (attempt === 5) throw new Error(`${name}: did not reach the network five times`); console.log(`${name}: expired, once more`); continue; }
    let t = null; for (let i = 0; i < 40 && !t; i++) { t = await conn.getTransaction(sig, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 }); if (!t) await sleep(LOCAL ? 250 : 1200); }
    if (!t) throw new Error(`${name}: ${sig} is confirmed, but the node does not show it`);
    const err: any = t.meta!.err, code = err?.InstructionError?.[1]?.Custom;
    const row = { name, signature: sig, slot: t.slot, time: t.blockTime, bytes: raw.length, cu: t.meta!.computeUnitsConsumed ?? null, err, code: code === undefined ? null : `0x${code.toString(16)}`, log: t.meta!.logMessages ?? [], tx: raw.toString('base64') };
    steps.push(row); console.log(`${name}: ${err ? `refused ${row.code ?? JSON.stringify(err)}` : 'ok'}, ${row.cu} CU, ${row.bytes} bytes`); return row;
  }
}
const ok = async (...a: Parameters<typeof send>) => { const r = await send(...a); if (r.err) throw new Error(`${r.name} failed: ${JSON.stringify(r.err)}\n${r.log.join('\n')}`); return r; };
const W = (k: Keypair, s = false) => ({ pubkey: k.publicKey, isSigner: s, isWritable: true }), R = (k: Keypair, s = false) => ({ pubkey: k.publicKey, isSigner: s, isWritable: false });
const ix = (keys: any[], ...data: (Uint8Array | number[])[]) => new TransactionInstruction({ programId: PROG, keys, data: Buffer.concat(data.map((x) => Buffer.from(x as any))) });
const budget = () => [ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }), ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 })];
const alloc = async (k: Keypair, space: number, programId = PROG) => SystemProgram.createAccount({ fromPubkey: payer.publicKey, newAccountPubkey: k.publicKey, space, programId, lamports: await conn.getMinimumBalanceForRentExemption(space) });
const data = async (k: Keypair) => Buffer.from((await conn.getAccountInfo(k.publicKey, 'confirmed'))!.data);
const write = async (what: string, k: Keypair, b: Buffer) => { for (let o = 0; o < b.length; o += 900) await ok(`${what}: write ${o}..${Math.min(b.length, o + 900) - 1}`, [ix([W(k), R(payer, true)], [2], le(o, 4), b.subarray(o, o + 900))]); };

const TOKEN = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'), tok = (keys: any[], d: number[] | Buffer) => new TransactionInstruction({ programId: TOKEN, keys, data: Buffer.from(d) });
await ok('test mint: created, then left without an authority', [await alloc(mint, 82, TOKEN), tok([W(mint)], Buffer.concat([Buffer.from([20, 0]), payer.publicKey.toBuffer(), Buffer.from([0])])), tok([W(mint), R(payer, true)], [6, 0, 0])], [mint]);
const results: any[] = [];
for (const s of seals) {
  const a = s.acc, f = fx[s.algorithm], own = f.own, len = own.sigs.name.length / 2;
  await ok(`${s.name} key: open`, [await alloc(a.key, 80 + own.prepared.length / 2), ix([W(a.key, true), R(payer, true)], [1, s.algorithm])], [a.key]);
  if (s.algorithm === 1) { await write(`${s.name} key`, a.key, H(own.prepared)); await ok(`${s.name} key: prepare`, [...budget(), ix([W(a.key), R(payer, true)], [3])]); }
  else {
    await ok(`${s.name} key: open the raw key`, [await alloc(a.raw, 40 + 1312), ix([W(a.raw, true), R(payer, true)], [1, 3])], [a.raw]); await write(`${s.name} key, raw`, a.raw, H(own.raw));
    for (const [x, y] of [[0, 4], [5, 9], [10, 14], [15, 19]]) await ok(`${s.name} key: prepare ${x}..${y}`, [...budget(), ix([W(a.key), R(payer, true), R(a.raw)], [3, x, y])]);
  }
  if (!(await data(a.key)).subarray(80).equals(H(own.prepared))) throw new Error(`${s.name}: the program prepared other bytes than the host`);
  await ok(`${s.name}: open the signature account`, [await alloc(a.sig, 40 + len), ix([W(a.sig, true), R(payer, true)], [1, 4])], [a.sig]);
  await ok(`${s.name}: create the registry, ${CAP} places`, [await alloc(a.registry, 89 + 32 * CAP), ix([W(a.registry, true), R(mint), R(a.key)], [0], le(CAP, 4), le(EPOCH, 8))], [a.registry]);
  const rec = (proof: string) => [...budget(), ix([W(a.registry), R(payer, true), R(a.key), R(a.sig)], [4], le(1, 2), H(proof))], empty = await data(a.registry);
  const refuse = async (what: string, want: string, proof: string) => {
    const before = await data(a.registry), r = await send(`${s.name} refusal: ${what}`, rec(proof)), same = before.equals(await data(a.registry));
    refusals.push({ seal: s.name, case: what, want, got: r.code, registryUnchanged: same, signature: r.signature });
    if (r.code !== want || !same) console.log(`  !! wanted ${want}, got ${r.code}; registry ${same ? 'unchanged' : 'CHANGED'}`);
  };
  await write(`${s.name} seal by a foreign key`, a.sig, H(f.other.sigs.name));
  await refuse('the name, sealed by a foreign key', '0x50', s.proof);
  await write(`${s.name} seal of the issuer`, a.sig, H(own.sigs.name));
  await refuse('a record with one bit changed', '0x50', s.wrong);
  if (!(await data(a.registry)).equals(empty)) throw new Error('the registry changed before the name');
  const r = await ok(`${s.name}: THE NAME, the first proof of this registry`, rec(s.proof));
  await refuse('the same name again', '0x5a', s.proof);
  const full = await data(a.registry), named = isNamed(s.reg, full, MANIFEST) && !isNamed(s.reg, full, changed);
  console.log(`${s.name}: registry ${s.reg} ${named ? 'holds the name of P13 on the ground of WEN' : 'DOES NOT HOLD THE NAME  <- CHECK'}`);
  results.push({ seal: s.name, algorithm: s.algorithm, registry: s.reg, key: a.key.publicKey.toBase58(), signatureAccount: a.sig.publicKey.toBase58(), name: s.proof, digest: s.D, signature: r.signature, slot: r.slot, time: r.time && new Date(1000 * r.time).toISOString(), cu: r.cu, bytes: r.bytes, named,
    rawKey: own.raw, preparedKey: own.prepared, sealBytes: own.sigs.name, registryAfter: full.toString('hex') });
}
const good = refusals.filter((r) => r.got === r.want && r.registryUnchanged).length, allOk = good === refusals.length && results.every((r) => r.named);
const out = { run: `The name of P13 under the seal, ${LOCAL ? 'on a local validator (rehearsal)' : 'on Solana devnet'}`, date: run, network: LOCAL ? 'local' : 'solana:devnet', genesis: await conn.getGenesisHash(), program: prog, sender: payer.publicKey.toBase58(), mint: mint.publicKey.toBase58(), epoch: String(EPOCH), capacity: CAP,
  manifest: { path: 'qws/naming/adoption-devnet.json', sha256: sha(MANIFEST) }, adoption: { path: 'qws/adoption/P13.json', sha256: sha(ADOPTION) }, refused: good, attempts: refusals.length, asExpected: allOk, solUsed: Number((START - (await conn.getBalance(payer.publicKey)) / 1e9).toFixed(6)), refusals, seals: results, steps };
writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
console.log(`\n${good} of ${refusals.length} bad attempts refused with the expected code; ${allOk ? 'the name stands in both registries' : 'NOT AS EXPECTED  <- CHECK'}\n${steps.length} transactions, ${out.solUsed} SOL of the test network\nwrote ${OUT.split('/').slice(-3).join('/')}`);
