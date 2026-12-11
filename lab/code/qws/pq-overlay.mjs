// QWS-NN-2 · the post-quantum overlay on the batch.
// If a post-quantum signature over the batch rides inside the same legacy transaction,
// as data of one more instruction of the QWS program (no new account key), how many
// one-time proofs still fit? Exact for the legacy layout (1,232 bytes), built from the
// same size model that gives B = 22. The 4,096-byte v1 limit is reported as an estimate:
// its layout is not yet serialized in our tests. On-chain verification cost of a
// post-quantum signature is not measured here, so these are byte bounds only.
import { txSize, shortvec, batchConstant } from './batch-constant.mjs';
import { SOLANA_BACKUP, TX_LIMIT } from './pqc-size-budget.mjs';

// One extra instruction: program index (1) + account count (shortvec 0 = 1) + data length + data.
export const extraInstruction = (dataLen) => 1 + shortvec(0) + shortvec(dataLen) + dataLen;

export function overlay(scheme, { withPublicKey = false, limit = TX_LIMIT.legacy, trace = 64 } = {}) {
  const p = SOLANA_BACKUP[scheme];
  if (!p) throw new Error('unknown scheme ' + scheme);
  const data = p.signature + (withPublicKey ? p.publicKey : 0);
  const extra = extraInstruction(data);
  let k = 0;
  while (txSize(k + 1, 1) + extra <= limit) k++;
  const fitsAtAll = txSize(0, 1) + extra <= limit;
  const bytesBound = fitsAtAll ? k : 0;
  const B = Math.min(bytesBound, trace);
  return { scheme, withPublicKey, limit, data, extra, bytesBound, B, fitsAtAll, size: fitsAtAll ? txSize(B, 1) + extra : null };
}

export function overlayTable() {
  const rows = [];
  for (const scheme of ['Falcon-512', 'ML-DSA-44'])
    for (const withPublicKey of [false, true])
      for (const [format, limit] of [['legacy', TX_LIMIT.legacy], ['v1 (estimate)', TX_LIMIT.v1]])
        rows.push({ format, ...overlay(scheme, { withPublicKey, limit }) });
  return { base: batchConstant(1).B, rows };
}
