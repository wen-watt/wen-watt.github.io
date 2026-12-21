// PQ-6 sizes from real serialization: the batch with its post-quantum check, as pq6.ts sends it
// (2 compute-budget instructions, k UseProofs of QWS-001, one check of qws-pq-seal with 5 accounts and 34 data bytes).
//   legacy (1,232 bytes) with @solana/web3.js 1.99; v1 with @solana/kit >= 8 (run from a folder where kit 8 is installed).
// Output is recorded in pq6-sizes.json, which pq6-sizes.test.mjs checks.
import { Keypair, PublicKey, Transaction, TransactionInstruction, ComputeBudgetProgram, SYSVAR_INSTRUCTIONS_PUBKEY } from '@solana/web3.js';
const k8 = process.env.KIT8;
const kp = (i) => Keypair.fromSeed(new Uint8Array(32).fill(i)).publicKey;
const [QWS, SEAL, REG, PAYER, KEY, SIG, PIN] = [1, 2, 3, 4, 5, 6, 7].map(kp);
const use = () => new TransactionInstruction({ programId: QWS, keys: [{ pubkey: REG, isSigner: false, isWritable: true }, { pubkey: PAYER, isSigner: true, isWritable: false }], data: Buffer.alloc(41, 1) });
const check = (pin) => new TransactionInstruction({ programId: SEAL, keys: [KEY, SIG, SYSVAR_INSTRUCTIONS_PUBKEY, REG, ...(pin ? [PIN] : [])].map((pubkey) => ({ pubkey, isSigner: false, isWritable: false })), data: Buffer.alloc(pin ? 34 : 33, 1) });
const budget = () => [ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }), ComputeBudgetProgram.requestHeapFrame({ bytes: 256 * 1024 })];
export function legacy(k, pin = true) {
  const tx = new Transaction().add(...budget(), ...Array.from({ length: k }, use), check(pin));
  tx.feePayer = PAYER; tx.recentBlockhash = PublicKey.default.toBase58();
  return tx.serialize({ requireAllSignatures: false, verifySignatures: false }).length;
}
export async function v1(k) {
  const kit = await import(k8 + '/@solana/kit/dist/index.node.mjs').catch(() => import(k8 + '/@solana/kit/dist/index.node.cjs'));
  const a = (p) => kit.address(p.toBase58());
  const toKit = (ix) => ({ programAddress: a(ix.programId), accounts: ix.keys.map((x) => ({ address: a(x.pubkey), role: x.isSigner ? (x.isWritable ? kit.AccountRole.WRITABLE_SIGNER : kit.AccountRole.READONLY_SIGNER) : (x.isWritable ? kit.AccountRole.WRITABLE : kit.AccountRole.READONLY) })), data: new Uint8Array(ix.data) });
  let m = kit.createTransactionMessage({ version: 1 });
  m = kit.setTransactionMessageFeePayer(a(PAYER), m);
  m = kit.setTransactionMessageLifetimeUsingBlockhash({ blockhash: kit.blockhash('EkSnNWid2cvwEVnVx9aBqawnmiCNiDgp3gUdkDPTKN1N'), lastValidBlockHeight: 0n }, m);
  m = kit.appendTransactionMessageInstructions([...budget(), ...Array.from({ length: k }, use), check(true)].map(toKit), m);
  return kit.getTransactionEncoder().encode(kit.compileTransaction(m)).length;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const fits = (k, pin) => { try { return legacy(k, pin) <= 1232; } catch { return false; } };
  const maxLegacy = (pin) => { let k = 0; while (fits(k + 1, pin)) k++; return k; };
  const rows = { legacy: { pq5Layout17: legacy(17, false), pq6Layout17: legacy(17, true), maxKpq5: maxLegacy(false), maxKpq6: maxLegacy(true) } };
  if (k8) {
    const s = {}; for (const k of [1, 2, 17, 61, 62]) s[k] = await v1(k).catch((e) => 'error: ' + e.message.slice(0, 80));
    rows.v1 = { sizes: s, perProof: s[2] - s[1], fixed: s[1] - (s[2] - s[1]) };
  }
  console.log(JSON.stringify(rows, null, 1));
}
