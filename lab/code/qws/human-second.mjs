// QWS · the human second: what one second of human time holds on one lane, computed from the roots.
// No money: energy is counted in E2Ec (lamports per signature), what it is worth is for people to decide.
// Every link of the Shor chain points to the test or run record that carries it.
// Code Apache-2.0. Not audited. Check it yourself.
import { nnConstant, lamportsPerSignature } from './batch-constant.mjs';
import { pqBatch, falconVerifyCU, falconVerifiesPerTx } from './self-quantization.mjs';

export function humanSecond(slotMs = 400) {
  const nn = nnConstant(slotMs);
  const txPerSecond = 1000 / slotMs;
  const pq = pqBatch();
  return {
    tauMs: nn.share,
    proofsPerSecond: nn.lane,
    e2ecPerSecond: nn.lane * nn.e2ecPerProof,
    e2ecPerSecondCheck: txPerSecond * lamportsPerSignature(),
    pqProofsPerSecond: txPerSecond * pq.B,
    pqVerifyCU: falconVerifyCU().max,
    pqVerifiesPerTx: falconVerifiesPerTx(),
    pqB: pq.B,
  };
}

/** The Shor chain: each link with the file that carries it. */
export const SHOR_CHAIN = Object.freeze([
  { link: 'Shor breaks ed25519 (discrete logarithm)', carriedBy: 'sources.html#th-1' },
  { link: 'the answer: a signature Shor does not break (Falcon-512)', carriedBy: 'lab/code/qws-rs/qws-pq-verify/tests/host.rs' },
  { link: 'its cost measured: 611,730 CU', carriedBy: 'lab/code/qws-rs/tests-svm/pq-verify-cu-run3-keeper.json' },
  { link: 'the batch shares it by 49', carriedBy: 'lab/code/qws/self-quantization.test.mjs' },
  { link: 'NN shares the slot: 18.18 ms per proof', carriedBy: 'lab/code/qws-lean/QWS.lean' },
  { link: 'the human second: 55 proofs per lane', carriedBy: 'lab/code/qws/human-second.test.mjs' },
]);
