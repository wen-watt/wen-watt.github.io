// QWS · self-quantization: the root model.
//
// A root is a number that is not chosen: it follows from algebra or from a measured limit.
// Everything above it (trunk, branches) is computed from the roots, so a reader can recompute it.
//
//   roots    key and signature bytes from the scheme's own parameters (n, q, k, l, gamma1, omega);
//            network limits (bytes, compute, instructions); measured verify cost (keeper runs 2 and 3)
//   trunk    B = min over the limits; it moves only in whole steps (quantized), never by fractions
//   branches NN tau = slot / B, energy per proof in E2Ec, the PQ batch (one PQ signature shared by B_PQ proofs)
//
// Code Apache-2.0. Not audited. A computation from recorded runs; check it yourself.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { NET, txSize, measuredUseProof, lamportsPerSignature } from './batch-constant.mjs';
import { V1, v1Size } from './pq-overlay.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const bits = (x) => Math.ceil(Math.log2(x));

/** Root 1: bytes from algebra. */
export const FALCON512 = Object.freeze({ n: 512, q: 12289, sigPadded: 666 });
export const MLDSA44 = Object.freeze({ n: 256, q: 8380417, k: 4, l: 4, d: 13, gamma1: 2 ** 17, omega: 80, ctilde: 32, rho: 32 });

/** Falcon public key: header byte + n coefficients of ceil(log2 q) = 14 bits each. */
export const falconPublicKeyBytes = (p = FALCON512) => 1 + (p.n * bits(p.q)) / 8;
/** ML-DSA public key: rho + k polynomials of t1, each coefficient (bits(q) - d) = 10 bits. */
export const mldsaPublicKeyBytes = (p = MLDSA44) => p.rho + (p.k * p.n * (bits(p.q) - p.d)) / 8;
/** ML-DSA signature: c-tilde + l polynomials of z at (1 + log2 gamma1) = 18 bits + hint (omega + k). */
export const mldsaSignatureBytes = (p = MLDSA44) => p.ctilde + (p.l * p.n * (1 + Math.log2(p.gamma1))) / 8 + p.omega + p.k;
/** One ML-DSA polynomial held as 32-bit words: what path A streams through account memory. */
export const mldsaPolyBytes = (p = MLDSA44) => p.n * 4;
export const mldsaMatrixBytes = (p = MLDSA44) => p.k * p.l * mldsaPolyBytes(p);

/** Root 2: measured Falcon-512 verify cost on the keeper machine (runs 2 and 3). */
export function falconVerifyCU() {
  const r = [2, 3].map((n) => JSON.parse(readFileSync(join(here, '..', 'qws-rs', 'tests-svm', `pq-verify-cu-run${n}-keeper.json`), 'utf8')).falcon512.cu_total);
  return { runs: r, max: Math.max(...r), spread: Math.max(...r) - Math.min(...r) };
}

/** Trunk: legacy B as a step function of the packet limit. */
export function legacyB(packet = NET.PACKET_DATA_SIZE, s = 1) {
  let k = 0;
  while (txSize(k + 1, s) <= packet) k++;
  return { B: k, size: txSize(k, s), nextStepAt: txSize(k + 1, s), slack: packet - txSize(k, s) };
}

/** Branch: the PQ batch. One Falcon-512 signature (and optionally its key) shared by B_PQ proofs in one v1 transaction. */
export function pqBatch({ withPublicKey = true, cuTx = NET.MAX_COMPUTE_UNITS_PER_TX } = {}) {
  const extra = FALCON512.sigPadded + (withPublicKey ? falconPublicKeyBytes() : 0);
  let bytes = 0;
  while (v1Size(bytes + 1, extra) <= V1.limit) bytes++;
  const verify = falconVerifyCU().max;
  const cuMax = measuredUseProof().max;
  const compute = Math.floor((cuTx - verify) / cuMax);
  const instructions = V1.maxInstructions - 1; // one instruction carries the PQ check
  const B = Math.min(bytes, compute, instructions);
  const binds = B === bytes ? 'bytes' : B === compute ? 'compute' : 'instructions';
  return { B, bytes, compute, instructions, binds, verifyCU: verify, cuPerProofShared: verify / B, lamportsPerProof: lamportsPerSignature() / B };
}

/** How many Falcon-512 verifications fit one transaction by compute (a T-of-N quorum needs ceil(T / this) transactions). */
export const falconVerifiesPerTx = (cuTx = NET.MAX_COMPUTE_UNITS_PER_TX) => Math.floor(cuTx / falconVerifyCU().max);
