// QWS-007 (version 2, one program: qws-sealed) on Solana devnet, both seals, from the first account to a full registry.
//   npx tsx qws-rs/devnet/sealed.ts run     accounts, keys, registries, every bad attempt, four sealed batches per seal
//   npx tsx qws-rs/devnet/sealed.ts show    after the lock: adds the state of the program on chain to the record
//   node qws-rs/devnet/sealed-check.mjs     checks the record without the network
// Before `run`: the program is deployed, and its address keypair is qws-rs/devnet/local/qws-sealed-id.json.
// Devnet only: the script refuses any other network. Payer: the one-time Solana CLI keypair
// (~/.config/solana/qws-devnet.json), read locally, never printed or sent. All other keys are made for this run.
// Writes qws-rs/devnet/sealed-devnet.json: every transaction with its bytes, result and log, every seal, every proof and
// both registries, so that the record can be checked even if the history of devnet is reset.
// QWS_LOCAL=1 runs the same against a validator on this machine (a rehearsal, own output file).
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, ComputeBudgetProgram } from '@solana/web3.js';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { digest, entry, keyHash, nextProof, readRegistry } from '../../qws/qws007.mjs';

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const LOCAL = process.env.QWS_LOCAL === '1';
const RPC = LOCAL ? 'http://127.0.0.1:8899' : 'https://api.devnet.solana.com';
const OUT = at(LOCAL ? './local/sealed-rehearsal.json' : './sealed-devnet.json');
const kpFile = (f: string) => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(f, 'utf8'))));
const conn = new Connection(RPC, 'confirmed');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const hex = (k: PublicKey) => Buffer.from(k.toBytes()).toString('hex');
if (!LOCAL && !(await conn.getGenesisHash()).startsWith('EtWTRABZaYq6iMfeYKouRu166VU2xqa1')) throw new Error('not devnet: refusing to run');

const PROG = kpFile(process.env.QWS_SEALED_ID ?? at('./local/qws-sealed-id.json')).publicKey;
/** The program as it stands on chain. The hash is the one solana-verify prints: the bytes without the zeros at the end. */
async function program() {
  const a = await conn.getAccountInfo(PROG);
  if (!a?.executable) throw new Error(`no program at ${PROG.toBase58()}: deploy it first`);
  const dataAt = new PublicKey(a.data.subarray(4, 36)), d = (await conn.getAccountInfo(dataAt))!.data;
  let end = d.length; while (end > 45 && d[end - 1] === 0) end--;
  return { address: PROG.toBase58(), programData: dataAt.toBase58(), slot: Number(d.readBigUInt64LE(4)), authority: d[12] ? new PublicKey(d.subarray(13, 45)).toBase58() : 'none', space: d.length - 45, bytes: end - 45, sha256: sha(d.subarray(45, end)) };
}

const stage = process.argv[2];
if (stage === 'show') {
  const rec = JSON.parse(readFileSync(OUT, 'utf8')), p = await program();
  rec.programAtTheEnd = { ...p, read: new Date().toISOString() };
  writeFileSync(OUT, JSON.stringify(rec, null, 1) + '\n');
  console.log(p, p.sha256 === rec.program.sha256 ? '\nthe same bytes as in the run' : '\nOTHER BYTES than in the run  <- CHECK');
  process.exit(0);
}
if (stage !== 'run') { console.log('usage: sealed.ts run | show'); process.exit(1); }

const payer = kpFile(process.env.QWS_PAYER ?? `${homedir()}/.config/solana/qws-devnet.json`);
const prog = await program();
const START = (await conn.getBalance(payer.publicKey)) / 1e9;
console.log(`program ${prog.address}\n  ${prog.bytes} bytes, sha256 ${prog.sha256}, upgrade authority ${prog.authority}\npayer ${payer.publicKey.toBase58()}, ${START} SOL on ${LOCAL ? 'this machine' : 'devnet'}`);
if (START < 1.2) throw new Error('about 1.2 SOL of the test network are needed for the accounts');

// ---- what will be recorded: known before the first transaction, because every digest is signed in advance
const K = 28, SECOND = 25, REST = 10, CAP = K + SECOND + REST + 1, EPOCH = 2027n;
const run = new Date().toISOString();
const proof = (n: number) => createHash('sha256').update(`qws-007 devnet ${run} proof ${n}`).digest('hex');
const range = (a: number, k: number) => Array.from({ length: k }, (_, i) => proof(a + i));
const second = Keypair.generate(), mint = Keypair.generate();
const make = (name: string, algorithm: number, base: number) => {
  const acc = Object.fromEntries(['registry', 'next', 'key', 'sig', 'raw', 'otherKey', 'otherRaw'].map((x) => [x, Keypair.generate()])) as Record<string, Keypair>;
  const m = hex(mint.publicKey), of = (sender: PublicKey, proofs: string[]) => digest({ program: hex(PROG), mint: m, registry: hex(acc.registry.publicKey), algorithm, sender: hex(sender), epoch: EPOCH, proofs });
  const first = range(base, K), b2 = range(base + 100, SECOND), b3 = range(base + 200, REST);
  const e = (p: string) => entry({ proof: p, mint: m, epoch: EPOCH });
  const next = nextProof(hex(acc.registry.publicKey), hex(acc.next.publicKey), [...first, ...b2, ...b3].map(e).sort());
  const v1 = createHash('sha256').update(Buffer.concat([Buffer.from('QWS-PQ1/batch/v0'), PROG.toBuffer(), mint.publicKey.toBuffer(), acc.registry.publicKey.toBuffer(), le(EPOCH, 8), le(K, 2), ...first.map((x) => Buffer.from(x, 'hex'))])).digest('hex');
  const p = payer.publicKey, s2 = second.publicKey;
  const own = { first: of(p, first), second: of(s2, b2), rest: of(p, b3), next: of(p, [next]), replay: of(s2, [first[3]]), more: of(p, [proof(base + 900)]), v1 };
  return { name, algorithm, acc, first, b2, b3, next, more: proof(base + 900), own, other: { first: own.first }, e };
};
function le(n: number | bigint, b: number) { const o = Buffer.alloc(8); o.writeBigUInt64LE(BigInt(n)); return o.subarray(0, b); }
const seals = [make('Falcon-512', 1, 0), make('ML-DSA-44', 2, 10_000)];

// ---- the keys and the signatures, made by the Rust fixture for this run only
const dir = at(`./local/sealed-${run.replace(/\W/g, '')}`); mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/request.json`, JSON.stringify(Object.fromEntries(seals.map((s) => [s.algorithm, { own: s.own, other: s.other }]))));
console.log('making the keys of this run and signing (cargo, the first time takes a few minutes) ...');
const c = spawnSync('cargo', ['test', '--release', '--test', 'host', 'devnet_fixture', '--', '--ignored'], { cwd: at('../qws-sealed'), encoding: 'utf8', env: { ...process.env, QWS_FIXTURE_DIR: dir } });
if (!/1 passed/.test(c.stdout)) { console.error(c.stdout, c.stderr); throw new Error('the fixture did not run'); }
const fx = JSON.parse(readFileSync(`${dir}/fixture.json`, 'utf8'));

// ---- sending
const steps: any[] = [];
const link = (s: string) => `https://explorer.solana.com/tx/${s}?cluster=${LOCAL ? 'custom' : 'devnet'}`;
async function send(name: string, ixs: TransactionInstruction[], signers: Keypair[] = [], fee = payer) {
  for (let attempt = 1; ; attempt++) {
    const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash('confirmed');
    const tx = new Transaction({ feePayer: fee.publicKey, blockhash, lastValidBlockHeight }).add(...ixs);
    tx.sign(...new Map([fee, ...signers].map((k) => [k.publicKey.toBase58(), k])).values());
    const raw = tx.serialize({ requireAllSignatures: false }), sig = await conn.sendRawTransaction(raw, { skipPreflight: true, maxRetries: 5 });
    // A bad attempt must land and fail on chain, so nothing is tried out first. Wait for the network's own answer.
    let st = null;
    for (let i = 0; !st; i++) {
      await sleep(LOCAL ? 250 : 1200);
      st = (await conn.getSignatureStatuses([sig])).value[0];
      if (st && !['confirmed', 'finalized'].includes(st.confirmationStatus ?? '')) st = null;
      if (!st && i % 5 === 4) { if ((await conn.getBlockHeight('confirmed')) > lastValidBlockHeight) break; await conn.sendRawTransaction(raw, { skipPreflight: true }).catch(() => {}); }
    }
    if (!st) { if (attempt === 5) throw new Error(`${name}: did not reach the network five times`); console.log(`${name}: expired, once more`); continue; }
    let t = null; for (let i = 0; i < 40 && !t; i++) { t = await conn.getTransaction(sig, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 }); if (!t) await sleep(LOCAL ? 250 : 1200); }
    if (!t) throw new Error(`${name}: ${sig} is confirmed, but the node does not show it`);
    const m = t.meta!, err: any = m.err, code = err?.InstructionError?.[1]?.Custom;
    const row = { name, signature: sig, slot: t.slot, time: t.blockTime, bytes: raw.length, cu: m.computeUnitsConsumed ?? null, fee: m.fee, err, code: code === undefined ? null : `0x${code.toString(16)}`, log: m.logMessages ?? [], tx: raw.toString('base64') };
    steps.push(row);
    console.log(`${name}: ${err ? `refused ${row.code ?? JSON.stringify(err)}` : 'ok'}, ${row.cu} CU, ${row.bytes} bytes`);
    return row;
  }
}
const ok = async (...a: Parameters<typeof send>) => { const r = await send(...a); if (r.err) throw new Error(`${r.name} failed: ${JSON.stringify(r.err)}\n${r.log.join('\n')}`); return r; };
const W = (k: Keypair, s = false) => ({ pubkey: k.publicKey, isSigner: s, isWritable: true }), R = (k: Keypair, s = false) => ({ pubkey: k.publicKey, isSigner: s, isWritable: false });
const ix = (keys: any[], ...data: (Uint8Array | number[])[]) => new TransactionInstruction({ programId: PROG, keys, data: Buffer.concat(data.map((x) => Buffer.from(x as any))) });
const budget = () => [ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }), ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 })];
const alloc = async (k: Keypair, space: number, programId = PROG) => SystemProgram.createAccount({ fromPubkey: payer.publicKey, newAccountPubkey: k.publicKey, space, programId, lamports: await conn.getMinimumBalanceForRentExemption(space) });
const data = async (k: Keypair) => Buffer.from((await conn.getAccountInfo(k.publicKey, 'confirmed'))!.data);
const write = async (what: string, k: Keypair, b: Buffer) => { for (let o = 0; o < b.length; o += 900) await ok(`${what}: write ${o}..${Math.min(b.length, o + 900) - 1}`, [ix([W(k), R(payer, true)], [2], le(o, 4), b.subarray(o, o + 900))]); };

// ---- a mint of this run: SPL Token, no supply, and no authority left
const TOKEN = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
const tok = (keys: any[], d: number[] | Buffer) => new TransactionInstruction({ programId: TOKEN, keys, data: Buffer.from(d) });
await ok('test mint: created, then left without an authority; a little for the second sender', [await alloc(mint, 82, TOKEN),
  tok([W(mint)], Buffer.concat([Buffer.from([20, 0]), payer.publicKey.toBuffer(), Buffer.from([0])])), tok([W(mint), R(payer, true)], [6, 0, 0]),
  SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: second.publicKey, lamports: 2_000_000 })], [mint]);

const results: any[] = [], refusals: any[] = [];
const createIx = (r: Keypair, key: Keypair) => ix([W(r, true), R(mint), R(key)], [0], le(CAP, 4), le(EPOCH, 8));
const H = (s: string) => Buffer.from(s, 'hex');
// ---- both issuers and one foreign key for each, before the first registry: each suite borrows accounts of the other
for (const s of seals) {
  const f = fx[s.algorithm], own = f.own, a = s.acc, size = 80 + own.prepared.length / 2;
  for (const [what, k, raw, v] of [[`${s.name} key`, a.key, a.raw, own], [`foreign ${s.name} key`, a.otherKey, a.otherRaw, f.other]] as [string, Keypair, Keypair, any][]) {
    await ok(`${what}: open`, [await alloc(k, size), ix([W(k, true), R(payer, true)], [1, s.algorithm])], [k]);
    if (s.algorithm === 1) await write(what, k, H(v.prepared));
    else { await ok(`${what}: open the raw key`, [await alloc(raw, 40 + 1312), ix([W(raw, true), R(payer, true)], [1, 3])], [raw]); await write(`${what}, raw`, raw, H(v.raw)); }
    if (k === a.key) {
      const r = await send(`${s.name} refusal: create with a key that is not ready`, [...budget(), await alloc(a.registry, 89 + 32 * CAP), createIx(a.registry, k)], [a.registry]);
      refusals.push({ seal: s.name, case: 'create with a key that is not ready', want: '0x53', got: r.code, signature: r.signature });
    }
    const prep: number[] = [];
    if (s.algorithm === 1) prep.push((await ok(`${what}: prepare`, [...budget(), ix([W(k), R(payer, true)], [3])])).cu!);
    else for (const [x, y] of [[0, 4], [5, 9], [10, 14], [15, 19]]) prep.push((await ok(`${what}: prepare ${x}..${y}`, [...budget(), ix([W(k), R(payer, true), R(raw)], [3, x, y])])).cu!);
    if (!(await data(k)).subarray(80).equals(H(v.prepared))) throw new Error(`${what}: the program prepared other bytes than the host`);
    if (k === a.key) (s as any).prepareCu = prep;
  }
  const sigLen = own.sigs.first.length / 2;
  await ok(`${s.name}: open the signature account`, [await alloc(a.sig, 40 + sigLen), ix([W(a.sig, true), R(payer, true)], [1, 4])], [a.sig]);
}
// ---- the suites
for (const [n, s] of seals.entries()) {
  const a = s.acc, f = fx[s.algorithm].own.sigs, foreign = seals[1 - n];
  const rec = (sender: Keypair, proofs: string[], o: any = {}) => ix([W(o.reg ?? a.registry), { ...R(sender, !o.unsigned) }, R(o.key ?? a.key), R(o.sig ?? a.sig)], [4], le(proofs.length, 2), H(proofs.join('')));
  const refuse = async (what: string, want: string, ixs: TransactionInstruction[], signers: Keypair[] = [], fee = payer) => {
    const before = await data(a.registry), r = await send(`${s.name} refusal: ${what}`, ixs, signers, fee), after = await data(a.registry);
    const same = before.equals(after);
    refusals.push({ seal: s.name, case: what, want, got: r.code, registryUnchanged: same, cu: r.cu, signature: r.signature });
    if (r.code !== want || !same) console.log(`  !! wanted ${want}, got ${r.code}; registry ${same ? 'unchanged' : 'CHANGED'}`);
  };
  const seal = (what: string, h: string) => write(`${s.name} seal, ${what}`, a.sig, H(h));
  await ok(`${s.name}: create the registry, ${CAP} places`, [await alloc(a.registry, 89 + 32 * CAP), createIx(a.registry, a.key)], [a.registry]);
  await ok(`${s.name}: create the next registry`, [await alloc(a.next, 89 + 32 * CAP), createIx(a.next, a.key)], [a.next]);
  const empty = await data(a.registry), [b0, b1] = s.first;
  await refuse('write to the registry', '0x56', [ix([W(a.registry), R(payer, true)], [2], le(0, 4), [1])]);
  await refuse('prepare the registry as a key', '0x56', [ix([W(a.registry), R(payer, true), R(a.raw)], [3, 0, 4])]);
  await refuse('create the registry again', '0x5c', [createIx(a.registry, a.key)], [a.registry]);
  await seal('version 1 digest', f.v1);
  await refuse('a seal over the version 1 digest', '0x50', [...budget(), rec(payer, s.first)]);
  await seal('by a foreign key', fx[s.algorithm].other.sigs.first);
  await refuse('a seal by a foreign key', '0x50', [...budget(), rec(payer, s.first)]);
  await refuse('a foreign key with its own seal', '0x51', [...budget(), rec(payer, s.first, { key: a.otherKey })]);
  await seal(`${K} records`, f.first);
  await refuse('one changed proof', '0x50', [...budget(), rec(payer, s.first.map((x, i) => (i === 17 ? proof(777_777) : x)))]);
  await refuse('two proofs swapped', '0x50', [...budget(), rec(payer, [b1, b0, ...s.first.slice(2)])]);
  await refuse('one proof left out', '0x50', [...budget(), rec(payer, s.first.slice(1))]);
  await refuse('the same seal, another sender', '0x50', [...budget(), rec(second, s.first)], [], second);
  await refuse('the same seal, another registry of the same key', '0x50', [...budget(), rec(payer, s.first, { reg: a.next })]);
  await refuse('one proof twice in the batch', '0x59', [...budget(), rec(payer, [...s.first.slice(0, K - 1), b0])]);
  await refuse('no proofs', '0x58', [...budget(), rec(payer, [])]);
  await refuse('a sender who did not sign', '0x5d', [...budget(), rec(second, s.first.slice(0, SECOND), { unsigned: true })]);
  await refuse('the key of the other algorithm', '0x52', [...budget(), rec(payer, s.first, { key: foreign.acc.key })]);
  await refuse('the signature account of the other algorithm', '0x54', [...budget(), rec(payer, s.first, { sig: foreign.acc.sig })]);
  await refuse('accepted, then a later instruction of the transaction fails', '0x5f', [...budget(), rec(payer, s.first), ix([], [99])]);
  if (!(await data(a.registry)).equals(empty)) throw new Error('the registry changed before the first sealed batch');
  const r1 = await ok(`${s.name}: ${K} records, one seal`, [...budget(), rec(payer, s.first)]);
  await refuse('the same batch again', '0x5a', [...budget(), rec(payer, s.first)]);
  await seal('a recorded proof for a second sender', f.replay);
  await refuse('a recorded proof, sealed again for another sender', '0x5a', [...budget(), rec(second, [s.first[3]])], [second]);
  await seal(`${SECOND} records of a second sender`, f.second);
  const r2 = await ok(`${s.name}: ${SECOND} records of a second sender, another account pays`, [...budget(), rec(second, s.b2)], [second]);
  await seal(`${REST} records`, f.rest);
  const r3 = await ok(`${s.name}: ${REST} records`, [...budget(), rec(payer, s.b3)]);
  await seal('the name of the next registry', f.next);
  const r4 = await ok(`${s.name}: the next registry is named, the last place is taken`, [...budget(), rec(payer, [s.next])]);
  await seal('one more', f.more);
  await refuse('one proof more than the registry holds', '0x5b', [...budget(), rec(payer, [s.more])]);
  // the whole account, rebuilt from the rules
  const full = await data(a.registry), all = [...s.first, ...s.b2, ...s.b3, s.next];
  const got = readRegistry(full), want = { capacity: CAP, length: CAP, mint: hex(mint.publicKey), algorithm: s.algorithm, keyHash: keyHash(s.algorithm, H(fx[s.algorithm].own.prepared)), epoch: EPOCH, entries: all.map(s.e).sort() };
  const same = JSON.stringify(got, (_, v) => (typeof v === 'bigint' ? String(v) : v)) === JSON.stringify(want, (_, v) => (typeof v === 'bigint' ? String(v) : v));
  const rest = got.entries.filter((x: string) => x !== s.e(s.next));
  const linked = nextProof(hex(a.registry.publicKey), hex(a.next.publicKey), rest) === s.next;
  console.log(`${s.name}: ${got.length} of ${CAP} entries, ${same ? 'the bytes that the rules give' : 'OTHER BYTES THAN THE RULES GIVE  <- CHECK'}; next registry ${linked ? 'confirmed' : 'NOT CONFIRMED  <- CHECK'}`);
  results.push({ seal: s.name, algorithm: s.algorithm, registry: a.registry.publicKey.toBase58(), nextRegistry: a.next.publicKey.toBase58(), key: a.key.publicKey.toBase58(), rawKeyAccount: s.algorithm === 2 ? a.raw.publicKey.toBase58() : null, signatureAccount: a.sig.publicKey.toBase58(),
    accepted: [r1, r2, r3, r4].map((r, i) => ({ k: [K, SECOND, REST, 1][i], sender: (i === 1 ? second : payer).publicKey.toBase58(), bytes: r.bytes, cu: r.cu, signature: r.signature, proofs: [s.first, s.b2, s.b3, [s.next]][i], digest: [s.own.first, s.own.second, s.own.rest, s.own.next][i], seal: [f.first, f.second, f.rest, f.next][i] })),
    prepareCu: (s as any).prepareCu, bytesAsTheRulesGive: same, nextConfirmed: linked, rawKey: fx[s.algorithm].own.raw, preparedKey: fx[s.algorithm].own.prepared, registryBefore: empty.toString('hex'), registryAfter: full.toString('hex'), registrySha256: sha(full) });
}
const good = refusals.filter((r) => r.got === r.want && r.registryUnchanged !== false).length, allOk = good === refusals.length && results.every((r) => r.bytesAsTheRulesGive && r.nextConfirmed);
const out = { run: `QWS-007 on ${LOCAL ? 'a local validator (rehearsal)' : 'Solana devnet'}: qws-sealed, both seals`, date: run, network: LOCAL ? 'local' : 'solana:devnet', genesis: await conn.getGenesisHash(), version: await conn.getVersion(), program: prog, mint: mint.publicKey.toBase58(), epoch: String(EPOCH), capacity: CAP, payer: payer.publicKey.toBase58(),
  refused: good, attempts: refusals.length, asExpected: allOk, solUsed: Number((START - (await conn.getBalance(payer.publicKey)) / 1e9).toFixed(6)), refusals, seals: results, steps };
writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
console.log(`\n${good} of ${refusals.length} bad attempts refused with the expected code; ${allOk ? 'everything as expected' : 'NOT AS EXPECTED  <- CHECK'}\n${steps.length} transactions, ${out.solUsed} SOL of the test network\nwrote ${OUT.split('/').slice(-3).join('/')}`);
