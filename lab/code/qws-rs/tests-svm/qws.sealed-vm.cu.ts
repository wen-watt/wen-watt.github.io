// QWS-007 in the Solana VM (LiteSVM), every step by real transactions through the program: open, write, prepare,
// create, record. 37 batches of 28 under one key, then 25 from a second sender with a separate fee payer, until the
// registry is full; the refusals with their codes; the same bytes rebuilt in JavaScript at the end.
// Every record transaction is a legacy transaction of at most 1,232 bytes; its size is checked here.
// Needs: qws-sealed/target/deploy/qws_sealed.so and qws-sealed/target/vm-fixture.json (see qws.sealed-vm.env.mjs).
// Writes qws-rs/tests-svm/qws007-vm.json.
import { LiteSVM, FailedTransactionMetadata, TransactionMetadata } from 'litesvm';
import { createTransactionMessage, setTransactionMessageFeePayerSigner, setTransactionMessageLifetimeUsingBlockhash, appendTransactionMessageInstructions, signTransactionMessageWithSigners, createKeyPairSignerFromPrivateKeyBytes, getTransactionEncoder, lamports, address, AccountRole } from '@solana/kit';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { ID, EPOCH, FILL, K, CAP, LARGEST, SEALS, BATCHES, seed, pub, digestOf, proof } from './qws.sealed-vm.env.mjs';
import { entry, keyHash, readRegistry } from '../../qws/qws007.mjs';

const at = (p: string) => new URL(p, import.meta.url);
const so = readFileSync(at('../qws-sealed/target/deploy/qws_sealed.so'));
const fx = JSON.parse(readFileSync(at('../qws-sealed/target/vm-fixture.json'), 'utf8'));
const hex = (h: string) => Uint8Array.from(Buffer.from(h, 'hex'));
const cat = (...a: (Uint8Array | number[])[]) => Uint8Array.from(Buffer.concat(a.map((x) => Buffer.from(x as any))));
const le = (n: number | bigint, b: number) => { const o = Buffer.alloc(8); o.writeBigUInt64LE(BigInt(n)); return Uint8Array.from(o.subarray(0, b)); };
const key = (i: number) => address(pub(i).toBase58());
const signer = (i: number) => createKeyPairSignerFromPrivateKeyBytes(seed(i));
const SYS = address('11111111111111111111111111111111'), CB = address('ComputeBudget111111111111111111111111111111');
const T22 = address('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb');

const svm = new LiteSVM();
const PROG = key(ID.program), MINT = key(ID.mint);
svm.addProgram(PROG, so);
const payer = await signer(ID.payer), second = await signer(ID.second);
for (const s of [payer, second]) svm.airdrop(s.address, lamports(1_000_000_000_000n));
const mint = new Uint8Array(82); mint[45] = 1;
svm.setAccount({ address: MINT, data: mint, executable: false, lamports: lamports(svm.minimumBalanceForRentExemption(82n)), programAddress: T22, space: 82n });

const W = (i: number) => ({ address: key(i), role: AccountRole.WRITABLE }), R = (i: number) => ({ address: key(i), role: AccountRole.READONLY });
const S = (s: any, w = false) => ({ address: s.address, role: w ? AccountRole.WRITABLE_SIGNER : AccountRole.READONLY_SIGNER, signer: s });
const ix = (accounts: any[], ...data: (Uint8Array | number[])[]) => ({ programAddress: PROG, accounts, data: cat(...data) });
const limit = { programAddress: CB, accounts: [], data: cat([2], le(1_400_000, 4)) }, price = { programAddress: CB, accounts: [], data: cat([3], le(1, 8)) };
const alloc = (s: any, n: number) => ({ programAddress: SYS, accounts: [S(payer, true), S(s, true)], data: cat(le(0, 4), le(svm.minimumBalanceForRentExemption(BigInt(n)), 8), le(n, 8), pub(ID.program).toBytes()) });

async function send(ixs: any[], fee: any = payer, wire = true) {
  let m: any = createTransactionMessage({ version: 'legacy' });
  m = setTransactionMessageFeePayerSigner(fee, m);
  m = setTransactionMessageLifetimeUsingBlockhash({ blockhash: svm.latestBlockhash() as any, lastValidBlockHeight: 0n }, m);
  const tx = await signTransactionMessageWithSigners(appendTransactionMessageInstructions([limit, price, ...ixs], m));
  const bytes = getTransactionEncoder().encode(tx).length;
  if (wire) assert.ok(bytes <= 1232, `${bytes} bytes`);
  const res = svm.sendTransaction(tx as any); svm.expireBlockhash();
  if (res instanceof FailedTransactionMetadata) {
    const logs = res.meta().logs().join('\n'), c = logs.match(/custom program error: 0x([0-9a-f]+)/i);
    return { ok: false, bytes, cu: Number(res.meta().computeUnitsConsumed()), code: c ? `0x${c[1]}` : String(res.err()), logs };
  }
  const meta = res as TransactionMetadata;
  return { ok: true, bytes, cu: Number(meta.computeUnitsConsumed()), code: 'ok', logs: meta.logs().join('\n') };
}
const must = (r: any, what: string) => { assert.ok(r.ok, `${what}: ${r.code}\n${r.logs}`); return r; };
const refused = (r: any, code: string, what: string) => { assert.equal(r.code, code, `${what}\n${r.logs}`); return { case: what, code: r.code, cu: r.cu }; };
const data = (i: number) => Buffer.from((svm.getAccount(key(i)) as any).data);
const write = async (i: number, b: Uint8Array) => { for (let o = 0; o < b.length; o += 900) must(await send([ix([W(i), S(payer)], [2], le(o, 4), b.subarray(o, o + 900))]), 'write'); };

const report: any[] = [];
for (const s of SEALS) {
  const f = fx[s.algorithm], prepared = hex(f.prepared), sigLen = hex(f.sigs[0]).length;
  // the key
  const k = await signer(s.key), prep: number[] = [];
  must(await send([alloc(k, 80 + prepared.length), ix([S(k, true), S(payer)], [1, s.algorithm])]), 'open key');
  if (s.raw) {
    const r = await signer(s.raw), raw = hex(f.raw);
    must(await send([alloc(r, 40 + raw.length), ix([S(r, true), S(payer)], [1, 3])]), 'open raw key');
    await write(s.raw, raw);
    for (const [a, b] of [[0, 4], [5, 9], [10, 14], [15, 19]]) prep.push(must(await send([ix([W(s.key), S(payer), R(s.raw)], [3, a, b])]), 'prepare').cu);
  } else {
    await write(s.key, prepared);
    prep.push(must(await send([ix([W(s.key), S(payer)], [3])]), 'prepare').cu);
  }
  assert.ok(data(s.key).subarray(80).equals(Buffer.from(prepared)), 'the program prepares the same bytes as the host');
  // the registry and the signature account
  const reg = await signer(s.reg), sg = await signer(s.sig);
  must(await send([alloc(reg, 89 + 32 * CAP), ix([S(reg, true), R(ID.mint), R(s.key)], [0], le(CAP, 4), le(EPOCH, 8))]), 'create');
  must(await send([alloc(sg, 40 + sigLen), ix([S(sg, true), S(payer)], [1, 4])]), 'open signature');
  const seal = (n: number) => write(s.sig, hex(f.sigs[n]));
  const rec = (sender: any, proofs: string[]) => ix([W(s.reg), S(sender), R(s.key), R(s.sig)], [4], le(proofs.length, 2), hex(proofs.join('')));
  const sender = (b: any) => (b.sender === ID.payer ? payer : second);
  // refusals on the empty registry, under a real seal
  await seal(0);
  const b0 = BATCHES[0], empty = data(s.reg), changed = b0.proofs.slice(); changed[17] = proof(777777);
  const refusals = [
    refused(await send([rec(payer, changed)]), '0x50', 'one changed proof'),
    refused(await send([rec(payer, [b0.proofs[1], b0.proofs[0], ...b0.proofs.slice(2)])]), '0x50', 'two swapped'),
    refused(await send([rec(second, b0.proofs)], second), '0x50', 'the same seal, another sender'),
    refused(await send([ix([W(s.reg), S(payer)], [2], le(0, 4), [1])]), '0x56', 'write to the registry'),
    refused(await send([rec(payer, b0.proofs), ix([], [99])]), '0x5f', 'accepted, then a later instruction fails'),
  ];
  assert.ok(data(s.reg).equals(empty), 'the registry is as it was');
  // 37 batches of 28 under one key
  const cu: number[] = [], all: string[] = []; let size = 0;
  for (let n = 0; n <= FILL; n++) {
    await seal(n); const r = must(await send([rec(payer, BATCHES[n].proofs)]), BATCHES[n].name);
    cu.push(r.cu); size = r.bytes; all.push(...BATCHES[n].proofs);
    if (n === 0) { // the log line for indexers
      const line = r.logs.match(/Program data: (.*)/)![1].split(' ').map((x: string) => Buffer.from(x, 'base64'));
      assert.deepEqual([line[0].toString(), line[1].toString('hex'), line[2].toString('hex'), line[3].readUInt16LE(), line[4].readUInt32LE(), line[5].toString('hex')],
        ['QWS7REC1', Buffer.from(pub(s.reg).toBytes()).toString('hex'), Buffer.from(pub(ID.payer).toBytes()).toString('hex'), K, K, digestOf(s, b0)]);
    }
  }
  // a second sender, another account pays the fee
  const split = BATCHES[FILL + 1]; await seal(FILL + 1);
  const sp = must(await send([rec(second, split.proofs)], payer), split.name); all.push(...split.proofs);
  // the registry is full: 1,061 of 1,061
  const full = data(s.reg);
  await seal(FILL + 2); refusals.push(refused(await send([rec(second, BATCHES[FILL + 2].proofs)], second), '0x5a', 'a recorded proof, sealed again for another sender'));
  await seal(FILL + 3); refusals.push(refused(await send([rec(second, BATCHES[FILL + 3].proofs)], second), '0x5b', 'one proof more than the registry holds'));
  assert.ok(data(s.reg).equals(full), 'the registry is as it was');
  const got = readRegistry(full);
  assert.deepEqual(got, { capacity: CAP, length: CAP, mint: Buffer.from(pub(ID.mint).toBytes()).toString('hex'), algorithm: s.algorithm, keyHash: keyHash(s.algorithm, prepared), epoch: EPOCH,
    entries: all.map((p) => entry({ proof: p, mint: Buffer.from(pub(ID.mint).toBytes()).toString('hex'), epoch: EPOCH })).sort() });
  // the same batch in a large registry: 100,000 entries put in place by the test, not by the program
  const N = 100_000, M = N + 28 + LARGEST, big = new Uint8Array(89 + 32 * M); big.set(full.subarray(0, 89)); big.set(le(M, 4), 8); big.set(le(N, 4), 12);
  Array.from({ length: N }, (_, i) => createHash('sha256').update(`filler ${i}`).digest()).sort(Buffer.compare).forEach((e, i) => big.set(e, 89 + 32 * i));
  svm.setAccount({ address: key(s.reg), data: big, executable: false, lamports: lamports(svm.minimumBalanceForRentExemption(BigInt(big.length))), programAddress: PROG, space: BigInt(big.length) });
  await seal(0); const large = must(await send([rec(payer, b0.proofs)]), 'large registry');
  // 319 records in one instruction, with the default heap of 32 KiB. No packet carries it; a call from another program can.
  await seal(FILL + 4); const most = must(await send([rec(payer, BATCHES[FILL + 4].proofs)], payer, false), 'the largest call');
  assert.equal(readRegistry(data(s.reg)).length, M); // the reader also checks that every entry stands in order
  const row = { seal: s.name, k: K, bytes: size, cuFirst: cu[0], cuNearFull: cu[FILL], cuMax: Math.max(...cu), entriesBeforeLast: FILL * K, cuAt100000: large.cu, largestCall: { k: LARGEST, cu: most.cu }, separatePayer: { k: split.proofs.length, bytes: sp.bytes, cu: sp.cu }, prepareCu: prep, entries: CAP, registrySha256: createHash('sha256').update(full).digest('hex'), refusals };
  report.push(row);
  console.log(`${s.name}: 28 records in ${size} B, ${cu[0]} CU in an empty registry, ${cu[FILL]} CU at ${FILL * K} entries (largest ${row.cuMax}), ${large.cu} CU at 100,000; ${LARGEST} in one instruction ${most.cu} CU; 25 with a separate payer in ${sp.bytes} B, ${sp.cu} CU; prepare ${prep.join(' + ')} CU; ${CAP} of ${CAP} entries, same bytes as in JavaScript`);
  for (const r of refusals) console.log(`  refused ${r.code}  ${r.case} (${r.cu} CU)`);
}
writeFileSync(at('./qws007-vm.json'), JSON.stringify({ run: 'QWS-007 in LiteSVM', date: new Date().toISOString().slice(0, 10), litesvm: '1.6.0', programSha256: createHash('sha256').update(so).digest('hex'), programBytes: so.length, note: 'One-time test keys: the Falcon-512 key is new in every run, the ML-DSA-44 key comes from a fixed test seed. Falcon-512 verification does not cost the same for every signature.', rows: report }, null, 1) + '\n');
console.log('wrote qws-rs/tests-svm/qws007-vm.json');
