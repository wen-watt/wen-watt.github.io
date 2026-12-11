// QWS-NN-2 · the post-quantum overlay on the batch.
// If a post-quantum signature over the batch rides inside the same legacy transaction,
// as data of one more instruction of the QWS program (no new account key), how many
// one-time proofs still fit? Exact for the legacy layout (1,232 bytes), built from the
// same size model that gives B = 22. The v1 format (4,096 bytes, version byte 129) is exact too:
// size(k) = 202 + 47k for k >= 1 with one signer, an extra instruction costs 4 + n bytes, and a
// transaction holds at most 64 instructions; all fixed from real serialization with @solana/kit 8.6
// (pq-v1-sizes.json). The compute cost of verifying the signature is measured separately
// (qws-pq-verify, LiteSVM).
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

// v1, exact: fixed part and per-proof bytes from real serialization; at most 64 instructions.
export const V1 = Object.freeze({ fixed: 202, perProof: 47, extra: (n) => 4 + n, maxInstructions: 64, limit: 4096 });
export const v1Size = (k, extraData = 0) => V1.fixed + V1.perProof * k + (extraData ? V1.extra(extraData) : 0);

export function overlayV1(scheme, { withPublicKey = false, trace = 64 } = {}) {
  const p = SOLANA_BACKUP[scheme];
  const data = scheme === 'none' ? 0 : p.signature + (withPublicKey ? p.publicKey : 0);
  const extraIx = data ? 1 : 0;
  let k = 0;
  while (v1Size(k + 1, data) <= V1.limit && k + 1 + extraIx <= V1.maxInstructions) k++;
  const bytesOnly = Math.floor((V1.limit - V1.fixed - (data ? V1.extra(data) : 0)) / V1.perProof);
  return { scheme, withPublicKey, data, bytesOnly, instructionBound: V1.maxInstructions - extraIx, B: Math.min(k, trace), size: v1Size(Math.min(k, trace), data) };
}
