// PQ-6 in the Solana VM (LiteSVM): both prepared seals of qws-pq-seal over batches of 17, 49 and 61 proofs,
// each key pinned to its registry. Measures the whole transaction (budget + k UseProofs of QWS-001 + one check),
// then the refusals at 49: one changed proof (4), a valid seal by an unpinned key (0x40); the registry must stay
// as it was. ML-DSA-44 at 49 proofs was not measured before this run; no number was given until now.
// Needs: target/deploy/qws_program.so (qws-rs workspace), qws-pq-seal/target/deploy/qws_pq_seal.so,
//        qws-pq-seal/target/vm-fixture.json (cargo test --release --test host vm_fixture -- --ignored).
// LiteSVM does not enforce the packet size; sizes on the network come from qws/pq6-sizes.json (v1: 455 + 47k).
// Writes qws-rs/tests-svm/pq6-vm-cu.json.
import { LiteSVM, FailedTransactionMetadata, TransactionMetadata } from 'litesvm';
import { Keypair, PublicKey } from '@solana/web3.js';
import { createTransactionMessage, setTransactionMessageFeePayerSigner, setTransactionMessageLifetimeUsingBlockhash, appendTransactionMessageInstructions, signTransactionMessageWithSigners, createKeyPairSignerFromPrivateKeyBytes, getTransactionEncoder, lamports, address, AccountRole, type Address } from '@solana/kit';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const fx = JSON.parse(readFileSync(new URL('../qws-pq-seal/target/vm-fixture.json', import.meta.url), 'utf8'));
const qwsSo = readFileSync(new URL('../target/deploy/qws_program.so', import.meta.url));
const sealSo = readFileSync(new URL('../qws-pq-seal/target/deploy/qws_pq_seal.so', import.meta.url));
const kp = (i: number) => Keypair.fromSeed(new Uint8Array(32).fill(i)).publicKey;
const key = (i: number) => address(kp(i).toBase58());
const hex = (h: string) => Uint8Array.from(Buffer.from(h, 'hex'));
const cat = (...a: Uint8Array[]) => Uint8Array.from(Buffer.concat(a));
const u32 = (n: number) => Uint8Array.from(Buffer.from(new Uint32Array([n]).buffer));
const u64 = (n: bigint) => Uint8Array.from(Buffer.from(new BigUint64Array([n]).buffer));

const svm = new LiteSVM();
const QWS = key(220), SEAL = key(211), MINT = key(150), REG = key(160);
svm.addProgram(QWS, qwsSo); svm.addProgram(SEAL, sealSo);
const payer = await createKeyPairSignerFromPrivateKeyBytes(new Uint8Array(32).fill(1));
svm.airdrop(payer.address, lamports(100_000_000_000n));
const SYSVAR_IX = address('Sysvar1nstructions1111111111111111111111111');
const CB = address('ComputeBudget111111111111111111111111111111');
const put = (a: Address, data: Uint8Array, owner: Address) => svm.setAccount({ address: a, data, executable: false, lamports: lamports(svm.minimumBalanceForRentExemption(BigInt(data.length))), programAddress: owner, space: BigInt(data.length) });

const ALG = { falcon: 1, mldsa: 2 };
const [pinPk, bump] = PublicKey.findProgramAddressSync([Buffer.from('qws-pin'), kp(160).toBuffer()], kp(211));
const PIN = address(pinPk.toBase58());
const keyHash = (alg: number, k: Uint8Array) => createHash('sha256').update(Buffer.from('QWS-PQ6/key/v0')).update(Buffer.from([alg])).update(k).digest();
const pin = (alg: number, k: Uint8Array) => put(PIN, cat(Uint8Array.from([alg, bump]), keyHash(alg, k)), SEAL);
const FKEY = key(240), FSIG = key(241), MKEY = key(242), MSIG = key(243), OKEY = key(244), OSIG = key(245);
const fKey = hex(fx.falconPrepared), mKey = hex(fx.mldsaPrepared), oKey = hex(fx.otherFalconPrepared);
put(FKEY, fKey, SEAL); put(MKEY, mKey, SEAL); put(OKEY, oKey, SEAL);

const EPOCH = BigInt(fx.epoch);
const budget = [{ programAddress: CB, accounts: [], data: cat(Uint8Array.from([2]), u32(1_400_000)) }, { programAddress: CB, accounts: [], data: cat(Uint8Array.from([1]), u32(256 * 1024)) }];
const proof = (i: number) => new Uint8Array(32).fill(i + 1);
const use = (p: Uint8Array) => ({ programAddress: QWS, accounts: [{ address: REG, role: AccountRole.WRITABLE }, { address: payer.address, role: AccountRole.READONLY_SIGNER }], data: cat(Uint8Array.from([1]), p, u64(EPOCH)) });
const check = (alg: number, k: Address, s: Address) => ({ programAddress: SEAL, accounts: [k, s, SYSVAR_IX, REG, PIN].map((a) => ({ address: a, role: AccountRole.READONLY })), data: cat(Uint8Array.from([0x23, alg]), kp(220).toBytes()) });

async function send(ixs: any[]) {
  let m: any = createTransactionMessage({ version: 0 });
  m = setTransactionMessageFeePayerSigner(payer, m);
  m = setTransactionMessageLifetimeUsingBlockhash({ blockhash: svm.latestBlockhash() as any, lastValidBlockHeight: 0n }, m);
  m = appendTransactionMessageInstructions(ixs, m);
  const tx = await signTransactionMessageWithSigners(m);
  const res = svm.sendTransaction(tx); svm.expireBlockhash();
  if (res instanceof FailedTransactionMetadata) {
    const logs = res.meta().logs(); const err = String(res.err());
    const c = logs.join('\n').match(/custom program error: 0x([0-9a-f]+)/i);
    return { ok: false, cu: Number(res.meta().computeUnitsConsumed()), code: c ? `0x${c[1]}` : err.slice(0, 120), tail: logs.slice(-3) };
  }
  return { ok: true, cu: Number((res as TransactionMetadata).computeUnitsConsumed()), code: 'ok', tail: [] as string[] };
}
const fresh = async () => { put(REG, new Uint8Array(44 + 32 * 64), QWS); return send([{ programAddress: QWS, accounts: [{ address: REG, role: AccountRole.WRITABLE }, { address: MINT, role: AccountRole.READONLY }], data: cat(Uint8Array.from([0]), u32(64)) }]); };
const count = () => Buffer.from((svm.getAccount(REG) as any).data).readUInt32LE(8);
const v1Bytes = (k: number) => 455 + 47 * k;

const rows: any[] = [];
for (const b of fx.batches) {
  const k = b.k as number; const batch = Array.from({ length: k }, (_, i) => use(proof(i)));
  for (const [name, alg, K, S, sig] of [['Falcon-512', ALG.falcon, FKEY, FSIG, b.falconSig], ['ML-DSA-44', ALG.mldsa, MKEY, MSIG, b.mldsaSig]] as const) {
    put(S, hex(sig), SEAL); pin(alg, alg === ALG.falcon ? fKey : mKey);
    await fresh(); const r = await send([...budget, ...batch, check(alg, K, S)]); const after = count();
    const row: any = { seal: name, k, ok: r.ok, cu: r.cu, code: r.code, registryAfter: after, v1Bytes: v1Bytes(k), cuPerProof: r.ok ? Math.round(r.cu / k) : null };
    if (k === 49) {
      await fresh(); const before = count();
      const changed = batch.slice(); changed[17] = use(Uint8Array.from(proof(17).map((x, j) => (j === 0 ? x ^ 1 : x))));
      const t1 = await send([...budget, ...changed, check(alg, K, S)]);
      row.changedProof = { code: t1.code, cu: t1.cu, registryUnchanged: count() === before };
      if (alg === ALG.falcon) { put(OSIG, hex(b.otherFalconSig), SEAL); const t2 = await send([...budget, ...batch, check(alg, OKEY, OSIG)]); row.unpinnedKey = { code: t2.code, cu: t2.cu, registryUnchanged: count() === before }; }
    }
    if (!r.ok) row.tail = r.tail;
    rows.push(row);
    console.log(`${name} k=${k}: ${r.ok ? r.cu + ' CU (' + Math.round(r.cu / k) + ' per proof)' : 'FAILED ' + r.code}, registry ${after}, v1 ${v1Bytes(k)} B${row.changedProof ? `; changed proof ${row.changedProof.code}${row.changedProof.registryUnchanged ? ', registry unchanged' : ''}` : ''}${row.unpinnedKey ? `; unpinned key ${row.unpinnedKey.code}` : ''}`);
  }
}
writeFileSync(new URL('./pq6-vm-cu.json', import.meta.url), JSON.stringify({ run: 'PQ-6 in LiteSVM', date: new Date().toISOString().slice(0, 10), budget: 1_400_000, rows }, null, 2));
console.log('wrote qws-rs/tests-svm/pq6-vm-cu.json');
