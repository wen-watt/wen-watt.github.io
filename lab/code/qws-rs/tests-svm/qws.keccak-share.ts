// How much of a sealed batch is Keccak, and why does Falcon-512 not cost the same for every signature?
// For every signature of the VM fixture over 28 records: how many Keccak-f[1600] permutations the seal check needs,
// counted here with the SHAKE256 of node:crypto, outside the program; and how many compute units the program used
// for that batch in an empty registry. Then keccak-loop gives the cost of one permutation alone.
// Needs what qws.sealed-vm.cu.ts needs, and `cargo build-sbf` in qws-rs/keccak-loop. Writes keccak-share.json.
import { LiteSVM, FailedTransactionMetadata } from 'litesvm';
import { createTransactionMessage, setTransactionMessageFeePayerSigner, setTransactionMessageLifetimeUsingBlockhash, appendTransactionMessageInstructions, signTransactionMessageWithSigners, createKeyPairSignerFromPrivateKeyBytes, lamports, address, AccountRole } from '@solana/kit';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { ID, EPOCH, K, CAP, SEALS, BATCHES, seed, pub, digestOf } from './qws.sealed-vm.env.mjs';
import { keyHash } from '../../qws/qws007.mjs';

const at = (p: string) => new URL(p, import.meta.url), hex = (h: string) => Uint8Array.from(Buffer.from(h, 'hex'));
const so = readFileSync(at('../qws-sealed/target/deploy/qws_sealed.so')), fx = JSON.parse(readFileSync(at('../qws-sealed/target/vm-fixture.json'), 'utf8'));
const cat = (...a: (Uint8Array | number[])[]) => Uint8Array.from(Buffer.concat(a.map((x) => Buffer.from(x as any))));
const le = (n: number | bigint, b: number) => { const o = Buffer.alloc(8); o.writeBigUInt64LE(BigInt(n)); return Uint8Array.from(o.subarray(0, b)); };
const shake = (n: number, ...a: Uint8Array[]) => { const h = createHash('shake256', { outputLength: n }); a.forEach((x) => h.update(x)); return h.digest(); };
const RATE = 136, Q = 12289;
/** Falcon-512: SHAKE256(nonce of 40 bytes, message), 16-bit candidates, w < 5q is kept, until 512 are kept. */
function falconPermutations(sig: Uint8Array, msg: Uint8Array) {
  const out = shake(RATE * 16, sig.subarray(1, 41), msg);
  for (let i = 0, got = 0; ; i += 2) if (out.readUInt16BE(i) < 5 * Q && ++got === 512) return Math.floor(i / RATE) + 1; // block 1 is there after the absorb
}
/** ML-DSA-44 with a prepared key: mu, the challenge polynomial c (tau = 39), and the hash of mu and w1 (832 bytes). */
function mldsaPermutations(sig: Uint8Array) {
  const s = shake(RATE * 4, sig.subarray(0, 32)); let pos = 8;
  for (let i = 256 - 39; i < 256; i++) { while (s[pos] > i) pos++; pos++; }
  const mu = Math.floor((64 + 2 + 32) / RATE) + 1, c = Math.floor((pos - 1) / RATE) + 1, last = Math.floor((64 + 768) / RATE) + 1;
  return mu + c + last;
}
const svm = new LiteSVM(), LOOP = address(pub(201).toBase58()), PROG = address(pub(ID.program).toBase58());
svm.addProgram(PROG, so); svm.addProgram(LOOP, readFileSync(at('../keccak-loop/target/deploy/keccak_loop.so')));
const payer = await createKeyPairSignerFromPrivateKeyBytes(seed(ID.payer)); svm.airdrop(payer.address, lamports(1_000_000_000_000n));
const put = (i: number, data: Uint8Array) => svm.setAccount({ address: address(pub(i).toBase58()), data, executable: false, lamports: lamports(svm.minimumBalanceForRentExemption(BigInt(data.length))), programAddress: PROG, space: BigInt(data.length) });
const limit = { programAddress: address('ComputeBudget111111111111111111111111111111'), accounts: [], data: cat([2], le(1_400_000, 4)) };
async function cu(ix: any) {
  let m: any = createTransactionMessage({ version: 'legacy' });
  m = setTransactionMessageLifetimeUsingBlockhash({ blockhash: svm.latestBlockhash() as any, lastValidBlockHeight: 0n }, setTransactionMessageFeePayerSigner(payer, m));
  const r = svm.sendTransaction(await signTransactionMessageWithSigners(appendTransactionMessageInstructions([limit, ix], m)) as any); svm.expireBlockhash();
  assert.ok(!(r instanceof FailedTransactionMetadata), String(r)); return Number((r as any).computeUnitsConsumed());
}
const text = (t: string) => Buffer.from(t), report: any[] = [], me = pub(ID.payer).toBytes();
const R = (i: number, role = AccountRole.READONLY) => ({ address: address(pub(i).toBase58()), role });
for (const s of SEALS) {
  const f = fx[s.algorithm], prepared = hex(f.prepared);
  put(s.key, cat(text('QWS7KEY1'), [s.algorithm, 1, 0, 0], le(0, 4), me, new Uint8Array(32), prepared));
  const rows = [];
  for (let n = 0; n < BATCHES.length; n++) {
    const b = BATCHES[n]; if (b.sender !== ID.payer || b.proofs.length !== K) continue;
    const reg = new Uint8Array(89 + 32 * CAP); reg.set(cat(text('QWS7REG1'), le(CAP, 4), le(0, 4), pub(ID.mint).toBytes(), [s.algorithm], hex(keyHash(s.algorithm, prepared)), le(EPOCH, 8)));
    put(s.reg, reg); const sig = hex(f.sigs[n]); put(s.sig, cat(text('QWS7SIG1'), me, sig));
    const used = await cu({ programAddress: PROG, accounts: [R(s.reg, AccountRole.WRITABLE), { address: payer.address, role: AccountRole.READONLY_SIGNER, signer: payer }, R(s.key), R(s.sig)], data: cat([4], le(K, 2), hex(b.proofs.join(''))) });
    rows.push([s.algorithm === 1 ? falconPermutations(sig, hex(digestOf(s, b))) : mldsaPermutations(sig), used]);
  }
  const groups = [...new Set(rows.map((r) => r[0]))].sort((a, b) => a - b).map((p) => { const c = rows.filter((r) => r[0] === p).map((r) => r[1]); return { permutations: p, signatures: c.length, cuMin: Math.min(...c), cuMax: Math.max(...c), cuMean: Math.round(c.reduce((a, b) => a + b) / c.length) }; });
  report.push({ seal: s.name, k: K, groups }); console.log(s.name, groups);
}
const loop: number[] = []; for (const n of [0, 1, 9, 10]) loop.push(await cu({ programAddress: LOOP, accounts: [], data: Uint8Array.of(n) }));
const one = loop[3] - loop[2]; assert.ok(Math.abs(loop[1] - loop[0] - one) <= 5); console.log('one permutation', one, 'CU');
const [falcon, mldsa] = report;
assert.deepEqual(falcon.groups.map((g: any) => g.permutations), [8, 9]); assert.deepEqual(mldsa.groups.map((g: any) => g.permutations), [9]);
assert.ok(falcon.groups[0].cuMax < falcon.groups[1].cuMin, 'two groups that do not touch');
const gap = falcon.groups[1].cuMean - falcon.groups[0].cuMean; assert.ok(Math.abs(gap - one) < 500, `gap ${gap}, one permutation ${one}`);
for (const r of report) for (const g of r.groups) { g.keccakCu = g.permutations * one; g.keccakShare = +(g.keccakCu / g.cuMean).toFixed(3); console.log(`${r.seal}: ${g.permutations} permutations, ${g.signatures} signatures, mean ${g.cuMean} CU, Keccak ${g.keccakCu} CU = ${(100 * g.keccakShare).toFixed(1)} %`); }
writeFileSync(at('./keccak-share.json'), JSON.stringify({ run: 'Keccak share of a sealed batch, QWS-007 in LiteSVM', date: new Date().toISOString().slice(0, 10), litesvm: '1.6.0', crates: 'solana-falcon512 0.2.1, solana-ml-dsa rev ffbadd4c, solana-shake 0.1.1', programSha256: createHash('sha256').update(so).digest('hex'), note: 'cuMean, cuMin and cuMax are whole transactions: one budget instruction and one record instruction with 28 records into an empty registry. The Falcon-512 key is new in every run, so the number of signatures in each group changes.', cuPerPermutation: one, gapBetweenFalconGroups: gap, rows: report }, null, 1) + '\n');
console.log('wrote qws-rs/tests-svm/keccak-share.json');
