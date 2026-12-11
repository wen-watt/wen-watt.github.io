// QWS · the batch constant B: how many QWS-001 proofs one signature can carry.
//
// Solana charges its base fee per signature, a constant that does not depend on the amount moved
// or on the number of instructions a transaction carries (LAMPORTS_PER_SIGNATURE in
// qws-rs/qws-core/src/fees.rs). So several useful actions can share one signature. How many is not a
// setting we choose: it follows from the network's own limits and from our instruction layout.
//
//   B = min( floor((PACKET - fixed(s)) / per_ix),  floor(CU_TX / cu_max),  TRACE )
//
// PACKET 1232 bytes per transaction, CU_TX 1,400,000 compute units per transaction, TRACE 64
// instructions per transaction; per_ix and fixed(s) come from the legacy wire format below;
// cu_max is the largest UseProof cost measured in LiteSVM (cu-report-2026-12-05-current.json).
// Code Apache-2.0. Not audited. A computation and a serialization check, not yet a run on a chain.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

/** Network limits (Solana). Each is cross-checked in batch-constant.test.mjs where a library exposes it. */
export const NET = Object.freeze({
  PACKET_DATA_SIZE: 1232, // bytes, the largest serialized transaction
  SIGNATURE: 64, // bytes, ed25519 signature
  PUBKEY: 32, // bytes
  BLOCKHASH: 32, // bytes
  MESSAGE_HEADER: 3, // bytes
  MAX_COMPUTE_UNITS_PER_TX: 1_400_000,
  MAX_INSTRUCTION_TRACE: 64, // instructions per transaction, top level and inner together
});

/** Read the per-signature constant from the Rust source, so the two never drift apart. */
export function lamportsPerSignature() {
  const src = readFileSync(join(here, '..', 'qws-rs', 'qws-core', 'src', 'fees.rs'), 'utf8');
  return Number(src.match(/pub const LAMPORTS_PER_SIGNATURE: u64 = ([\d_]+);/)[1].replaceAll('_', ''));
}

/** UseProof as the program decodes it: tag u8 | proof [u8;32] | epoch u64; accounts [registry (w), sender (signer)]. */
export const USE_PROOF = Object.freeze({ data: 1 + 32 + 8, accounts: 2 });

/** compact-u16 ("shortvec") length prefix used by the Solana wire format. */
export const shortvec = (n) => (n < 0x80 ? 1 : n < 0x4000 ? 2 : 3);

/** Bytes one UseProof adds to a legacy message: program index, account list, data. */
export const perInstruction = () => 1 + shortvec(USE_PROOF.accounts) + USE_PROOF.accounts + shortvec(USE_PROOF.data) + USE_PROOF.data;

/**
 * Serialized size of one legacy transaction carrying k UseProof instructions signed by s holders
 * (each holder signs for their own proofs; the first holder pays). Account keys: s signers,
 * the registry, the program.
 */
export function txSize(k, s = 1) {
  const keys = s + 2;
  return shortvec(s) + NET.SIGNATURE * s + NET.MESSAGE_HEADER + shortvec(keys) + NET.PUBKEY * keys + NET.BLOCKHASH + shortvec(k) + k * perInstruction();
}

/** The largest measured UseProof cost, from the LiteSVM report the page already cites. */
export function measuredUseProof() {
  const r = JSON.parse(readFileSync(join(here, '..', 'qws-rs', 'tests-svm', 'cu-report-2026-12-05-current.json'), 'utf8'));
  const u = r.summary.find((x) => x.instruction === 'UseProof');
  return { min: u.min, median: u.median, max: u.max, runs: u.runs, capacity: 64, fingerprint: r.fingerprint };
}

/** B for s signing holders: the three limits, and which one binds. */
export function batchConstant(s = 1) {
  const cu = measuredUseProof();
  let byBytes = 0;
  while (txSize(byBytes + 1, s) <= NET.PACKET_DATA_SIZE) byBytes++;
  const byCompute = Math.floor(NET.MAX_COMPUTE_UNITS_PER_TX / cu.max);
  const byTrace = NET.MAX_INSTRUCTION_TRACE;
  const B = Math.min(byBytes, byCompute, byTrace);
  const binds = B === byBytes ? 'bytes' : B === byCompute ? 'compute' : 'trace';
  return { s, B, byBytes, byCompute, byTrace, binds, bytesAtB: txSize(B, s), bytesAtBplus1: txSize(B + 1, s), cuAtB: B * cu.max };
}

/** The cycle of one registry of capacity C: transactions to saturate it, then FULL (0x2), then a new epoch. */
export function cycle(C, s = 1) {
  const { B } = batchConstant(s);
  return { C, B, txToSaturate: Math.ceil(C / B), lastTxProofs: C - B * (Math.ceil(C / B) - 1), nextProof: 'refused by name: FULL (0x2); open a new epoch, never evict' };
}

/** Efficiency without any price: signatures, bytes and compute per useful action. */
export function efficiency(s = 1) {
  const b = batchConstant(s);
  const alone = txSize(1, 1);
  return {
    signaturesPerAction: { alone: 1, batched: s / b.B, fewerTimes: b.B / s },
    bytesPerAction: { alone, batched: b.bytesAtB / b.B },
    computeShareOfTxLimit: b.cuAtB / NET.MAX_COMPUTE_UNITS_PER_TX,
  };
}

/**
 * The formula cycle shown on the page (#pbqp2-formula-cycle): eight steps, each with a forward value and its
 * mirror (the inverse that takes you back), so a person can check every line by hand. Step 8 returns to step 1.
 */
export function formulaCycle() {
  const fixed = txSize(0, 1), per = perInstruction(), P = NET.PACKET_DATA_SIZE, cu = measuredUseProof().max;
  const B = batchConstant(1).B, room = P - fixed;
  const holders = [1, 2, 3, 4, 5].map((s) => ({ s, fixed: txSize(0, s), B: Math.floor((P - txSize(0, s)) / per) }));
  return [
    { n: 1, name: 'size', forward: { k: B, size: fixed + per * B }, mirror: { size: fixed + per * B, k: (fixed + per * B - fixed) / per } },
    { n: 2, name: 'bound', forward: { room, B: Math.floor(room / per) }, mirror: { lower: per * B, upper: per * (B + 1), room } },
    { n: 3, name: 'compute', forward: { B, cu, total: B * cu, share: (B * cu) / NET.MAX_COMPUTE_UNITS_PER_TX }, mirror: { total: B * cu, B: (B * cu) / cu } },
    { n: 4, name: 'signatures', forward: { C: 64, B, tx: Math.ceil(64 / B) }, mirror: { below: (Math.ceil(64 / B) - 1) * B, above: Math.ceil(64 / B) * B } },
    { n: 5, name: 'holders', forward: holders, mirror: { perSigner: NET.SIGNATURE + NET.PUBKEY, fixedOne: fixed, base: fixed - (NET.SIGNATURE + NET.PUBKEY) } },
    { n: 6, name: 'bytes per proof', forward: { alone: txSize(1, 1), batched: (fixed + per * B) / B }, mirror: { ratio: txSize(1, 1) / ((fixed + per * B) / B) } },
    { n: 7, name: 'registry cycle', forward: [0, B, 2 * B, 64].map((x) => Math.min(x, 64)), mirror: { next: 'FULL (0x2)', newEpoch: 0 } },
    { n: 8, name: 'per-signature constant', forward: { signaturesAlone: B, signaturesBatched: 1 }, mirror: { backTo: 1 } },
  ];
}

/**
 * The derivation shown on the page (#pbqp2-batch-derivation): the keeper's sketch in symbols, met by the code.
 *   N(e, t)  registry entries after t batched transactions in epoch e: min(C, t·B)
 *   tau      transactions that saturate one epoch: ceil(C / B)
 *   S_n      settled records after n full epochs: n·C (records only grow; nothing is evicted)
 *   sigma_n  signatures per epoch, counted apart from the path (E2Ec): ceil(C / B)
 */
export function derivation(C = 64, epochs = 3) {
  const { B } = batchConstant(1);
  const tau = Math.ceil(C / B);
  const fill = Array.from({ length: tau + 1 }, (_, t) => Math.min(C, t * B));
  const settled = Array.from({ length: epochs + 1 }, (_, n) => n * C);
  return { C, B, tau, fill, settled, signaturesPerEpoch: tau, signaturesAlonePerEpoch: C, monotone: settled.every((x, i) => i === 0 || x >= settled[i - 1]) };
}

/**
 * NN, Not Now: the computed core of the moment a proof becomes the past.
 * The NN event of a proof p is the slot s* of the transaction that inserts p's nullifier:
 * TF before s*, TT at s*, TP after. Its four properties are proved in Lean
 * (no_replay, never_evict, capture, fill_cycle). The divisor that catches the moment is B.
 *   share    = slotMs / B        a share of one slot per proof (accounting, from a declared input)
 *   lane     = B / (slotMs/1000) proofs per second on one signature lane, one batch per slot
 *   bytes    = size(B) / B       bytes per proof in a full batch
 *   cu       = measured / B      compute units per proof, measured on the keeper's machine
 *   fee      = 1 / B             the share of one signature (one fee) carried by each proof
 *   e2ec     = 5000 / B          energy per proof in E2Ec units (lamports per signature / B; we quote no value)
 * slotMs is a model input (400 ms), not a measurement; share and lane inherit that status.
 */
export function nnConstant(slotMs = 400, measured22 = 38913, C = 64) {
  const { B } = batchConstant(1);
  const share = slotMs / B;
  const lane = B / (slotMs / 1000);
  const bytes = txSize(B, 1) / B;
  const cu = measured22 / B;
  const tau = Math.ceil(C / B);
  return {
    B, slotMs, share, lane, bytes, cu, feeShare: 1 / B, e2ecPerProof: 5000 / B, C, tau, settled: [1, 2, 3].map((n) => n * C),
    mirrors: {
      share: Math.round(share * B * 1e9) / 1e9 === slotMs,
      lane: Math.round(lane * (slotMs / 1000) * 1e9) / 1e9 === B,
      bytes: bytes * B === txSize(B, 1),
      cu: Math.round(cu * B * 1e6) / 1e6 === measured22,
      fee: Math.round((1 / B) * B * 1e12) / 1e12 === 1,
      e2ec: Math.round((5000 / B) * B * 1e9) / 1e9 === 5000,
      epoch: (tau - 1) * B < C && C <= tau * B,
    },
  };
}

export function report() {
  const cu = measuredUseProof();
  const one = batchConstant(1);
  return {
    constant: { name: 'LAMPORTS_PER_SIGNATURE', value: lamportsPerSignature(), meaning: 'the base fee is counted per signature, not per amount and not per instruction' },
    network: NET,
    useProof: { ...USE_PROOF, perInstructionBytes: perInstruction(), measuredCU: cu },
    fixedBytes: txSize(0, 1),
    batch: one,
    bySigners: [1, 2, 3, 4, 5].map((s) => { const b = batchConstant(s); return { s, B: b.B, binds: b.binds }; }),
    cycle64: cycle(64, 1),
    efficiency: efficiency(1),
    formulaCycle: formulaCycle(),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(report(), null, 2));
