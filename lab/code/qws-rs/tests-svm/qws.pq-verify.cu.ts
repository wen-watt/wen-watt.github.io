// QWS-NN-2: the on-chain compute cost of verifying one post-quantum signature, measured in LiteSVM.
//   cd lab/code/qws-rs/qws-pq-verify && cargo test --release && cargo build-sbf
//   cd ../.. && npx tsx qws-rs/tests-svm/qws.pq-verify.cu.ts
// The fixtures (real Falcon-512 and ML-DSA-44 keys and signatures over a 32-byte batch digest) are
// written by the host test. Each scheme is sent with the full 1,400,000-unit budget and a 256 KiB heap,
// once with the right message (must verify) and once with a changed message (must fail with 0x12).
// If the program cannot run a scheme inside the Solana VM (stack or heap), the error is recorded as is:
// that is a result too. PQ-1 (scheme 3): the program recomputes the batch digest of 49 proofs and checks the
// Falcon-512 signature over it; one changed proof must fail with BAD_DIGEST 0x4.
// Writes qws-rs/tests-svm/pq-verify-cu.json.
import { LiteSVM, FailedTransactionMetadata, TransactionMetadata } from 'litesvm';
import { Keypair, PublicKey, Transaction, TransactionInstruction, ComputeBudgetProgram } from '@solana/web3.js';
import { getTransactionDecoder, address, lamports } from '@solana/kit';
import { readFileSync, writeFileSync } from 'node:fs';

const fx = JSON.parse(readFileSync(new URL('../qws-pq-verify/target/fixtures.json', import.meta.url), 'utf8'));
const so = readFileSync(new URL('../qws-pq-verify/target/deploy/qws_pq_verify.so', import.meta.url));
const seed = (i: number) => Keypair.fromSeed(new Uint8Array(32).fill(i));
const svm = new LiteSVM();
const PROGRAM = seed(210).publicKey;
svm.addProgram(address(PROGRAM.toBase58()), so);
const payer = seed(1);
svm.airdrop(address(payer.publicKey.toBase58()), lamports(100_000_000_000n));

const put = (i: number, data: Uint8Array) => {
  const k = seed(i).publicKey;
  svm.setAccount({ address: address(k.toBase58()), data, executable: false, lamports: lamports(svm.minimumBalanceForRentExemption(BigInt(data.length))), programAddress: address(PROGRAM.toBase58()), space: BigInt(data.length) });
  return k;
};
const hex = (h: string) => Uint8Array.from(Buffer.from(h, 'hex'));

function run(scheme: number, pk: PublicKey, sig: PublicKey, msg: Uint8Array) {
  return runData(pk, sig, Buffer.from([scheme, ...msg]));
}
function runData(pk: PublicKey, sig: PublicKey, data: Buffer, extra?: PublicKey) {
  const tx = new Transaction().add(
    ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }),
    ComputeBudgetProgram.requestHeapFrame({ bytes: 256 * 1024 }),
    new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: pk, isSigner: false, isWritable: false }, { pubkey: sig, isSigner: false, isWritable: false }, ...(extra ? [{ pubkey: extra, isSigner: false, isWritable: false }] : [])], data }),
  );
  tx.feePayer = payer.publicKey; tx.recentBlockhash = svm.latestBlockhash(); tx.sign(payer);
  const res = svm.sendTransaction(getTransactionDecoder().decode(tx.serialize()));
  svm.expireBlockhash();
  if (res instanceof FailedTransactionMetadata) {
    const logs = res.meta().logs();
    const m = logs.join('\n').match(/custom program error: 0x([0-9a-f]+)/i);
    return { ok: false, cu: Number(res.meta().computeUnitsConsumed()), code: m ? `0x${m[1]}` : 'error', tail: logs.slice(-3) };
  }
  return { ok: true, cu: Number((res as TransactionMetadata).computeUnitsConsumed()), code: 'ok', tail: [] as string[] };
}

const msg = hex(fx.message);
const bad = Uint8Array.from(msg); bad[0] ^= 1;
const rows: Record<string, unknown>[] = [];
let n = 30;
for (const [name, scheme, f] of [['Falcon-512', 1, fx.falcon512], ['ML-DSA-44', 2, fx.mldsa44]] as const) {
  const pk = put(n++, hex(f.pk)); const sig = put(n++, hex(f.sig));
  const good = run(scheme, pk, sig, msg);
  const wrong = run(scheme, pk, sig, bad);
  rows.push({ scheme: name, pkBytes: hex(f.pk).length, sigBytes: hex(f.sig).length, verify: good, changedMessage: wrong });
  console.log(`${name}: verify ${good.ok ? 'ok' : 'FAILED ' + good.code} in ${good.cu} CU; changed message ${wrong.code === '0x12' ? 'refused 0x12' : wrong.code}`);
  if (!good.ok) console.log('  last log lines:', good.tail.join(' | '));
}
if (fx.pq1) {
  const pk = put(n++, hex(fx.pq1.pk)); const sig = put(n++, hex(fx.pq1.sig));
  const body = hex(fx.pq1.body);
  const goodBody = put(n++, body);
  const tampered = Uint8Array.from(body); tampered[105 + 17 * 32] ^= 1;
  const badBody = put(n++, tampered);
  const good = runData(pk, sig, Buffer.from([3]), goodBody);
  const wrong = runData(pk, sig, Buffer.from([3]), badBody);
  rows.push({ scheme: 'PQ-1 Falcon-512 over the digest of 49 proofs', bodyBytes: body.length, verify: good, changedProof: wrong });
  console.log(`PQ-1 batch of 49: ${good.ok ? 'bound and verified' : 'FAILED ' + good.code} in ${good.cu} CU; one changed proof ${wrong.code === '0x4' ? 'refused 0x4 BAD_DIGEST' : wrong.code}`);
  if (!good.ok) console.log('  last log lines:', good.tail.join(' | '));
}
const out = { date: new Date().toISOString().slice(0, 10), budget: 1_400_000, heapBytes: 262144, rows };
writeFileSync(new URL('./pq-verify-cu.json', import.meta.url), JSON.stringify(out, null, 2));
console.log('wrote qws-rs/tests-svm/pq-verify-cu.json');
