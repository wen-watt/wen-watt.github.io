// Serializes real legacy and v1 batch transactions with @solana/kit >= 8 (v1 support), to fix the
// v1 size model used by pq-overlay.mjs. The Lab pins @solana/kit 6.10, so run it from a scratch folder:
//   mkdir /tmp/kit8 && cd /tmp/kit8 && npm i @solana/kit@8 && ln -s /tmp/kit8/node_modules <dir>/node_modules
// Its output is recorded in pq-v1-sizes.json, which the overlay test checks.
import { createTransactionMessage, setTransactionMessageFeePayer, setTransactionMessageLifetimeUsingBlockhash, appendTransactionMessageInstructions, compileTransaction, getTransactionEncoder, address, AccountRole, blockhash } from '@solana/kit';
const PROGRAM = address('11111111111111111111111111111112');
const REG = address('SysvarC1ock11111111111111111111111111111111');
const PAYER = address('Vote111111111111111111111111111111111111111');
const BH = blockhash('EkSnNWid2cvwEVnVx9aBqawnmiCNiDgp3gUdkDPTKN1N');
const useProof = () => ({ programAddress: PROGRAM, accounts: [{ address: REG, role: AccountRole.WRITABLE }, { address: PAYER, role: AccountRole.WRITABLE_SIGNER }], data: new Uint8Array(41) });
const extra = (n) => ({ programAddress: PROGRAM, accounts: [], data: new Uint8Array(n) });
export function size(version, k, extraLen = 0) {
  let m = createTransactionMessage({ version });
  m = setTransactionMessageFeePayer(PAYER, m);
  m = setTransactionMessageLifetimeUsingBlockhash({ blockhash: BH, lastValidBlockHeight: 0n }, m);
  const ix = Array.from({ length: k }, useProof);
  if (extraLen) ix.push(extra(extraLen));
  m = appendTransactionMessageInstructions(ix, m);
  const tx = compileTransaction(m);
  return getTransactionEncoder().encode(tx).length;
}
const legacyCheck = [0, 1, 22, 23].map((k) => [k, size('legacy', k), 102 + 96 + 46 * k]);
console.log('legacy kit vs formula', JSON.stringify(legacyCheck));
const fitsK = (v, k, n, lim) => { try { return size(v, k, n) <= lim; } catch { return false; } };
const maxK = (version, limit, extraLen = 0) => { let k = 0; while (fitsK(version, k + 1, extraLen, limit)) k++; return k; };
const v1 = [0, 1, 2, 22].map((k) => [k, size(1, k)]);
console.log('v1 sizes', JSON.stringify(v1));
console.log('v1 maxK no overlay', maxK(1, 4096));
for (const [name, n] of [['falcon sig', 666], ['falcon sig+pk', 666 + 897], ['mldsa sig', 2420], ['mldsa sig+pk', 2420 + 1312]])
  console.log(name, 'legacy', fitsK('legacy', 0, n, 1232) ? maxK('legacy', 1232, n) : 'none', 'v1', fitsK(1, 0, n, 4096) ? maxK(1, 4096, n) : 'none');

console.log('v1 per proof', size(1,2)-size(1,1), 'v1 fixed one holder', size(1,1)-(size(1,2)-size(1,1)));
console.log('v1 at 64', size(1,64), 'bytes-only bound', Math.floor((4096-(size(1,1)-(size(1,2)-size(1,1))))/(size(1,2)-size(1,1))));
