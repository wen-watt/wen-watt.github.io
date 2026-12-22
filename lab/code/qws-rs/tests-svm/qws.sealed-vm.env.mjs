// Addresses and batches of the QWS-007 run in the Solana VM, and the digests that the fixture signs.
// The digests come from qws/qws007.mjs, so an accepted seal also shows that the JavaScript and the program agree.
// `node qws-rs/tests-svm/qws.sealed-vm.env.mjs` writes qws-rs/qws-sealed/target/vm-request.json.
import { Keypair } from '@solana/web3.js';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { digest } from '../../qws/qws007.mjs';
export const seed = (i) => new Uint8Array(32).fill(i);
export const pub = (i) => Keypair.fromSeed(seed(i)).publicKey;
const h = (i) => Buffer.from(pub(i).toBytes()).toString('hex');
export const ID = { program: 200, mint: 150, payer: 1, second: 2 };
export const EPOCH = 2027n;
export const FILL = 36, K = 28, CAP = FILL * K + K + 25; // 1,061 places
/** What one call from another program can carry: 10,240 bytes of instruction data = 3 + 32 x 319 + 29. */
export const LARGEST = 319;
export const proof = (n) => createHash('sha256').update(`qws-007 vm proof ${n}`).digest('hex');
const range = (from, k) => Array.from({ length: k }, (_, i) => proof(from + i));
export const SEALS = [{ name: 'Falcon-512', algorithm: 1, reg: 160, key: 161, sig: 162 }, { name: 'ML-DSA-44', algorithm: 2, reg: 170, key: 171, sig: 172, raw: 173 }];
/** 37 batches of 28, one of 25 for a second sender, the batches that must be refused, and the largest call. */
export const BATCHES = [
  ...Array.from({ length: FILL + 1 }, (_, i) => ({ name: `batch ${i}`, sender: ID.payer, proofs: range(i * K, K) })),
  { name: 'separate payer', sender: ID.second, proofs: range(5000, 25) },
  { name: 'replay by another sender', sender: ID.second, proofs: [proof(3)] },
  { name: 'one too many', sender: ID.second, proofs: [proof(9000)] },
  { name: 'the largest call', sender: ID.payer, proofs: range(20000, LARGEST) },
];
export const digestOf = (s, b) => digest({ program: h(ID.program), mint: h(ID.mint), registry: h(s.reg), algorithm: s.algorithm, sender: h(b.sender), epoch: EPOCH, proofs: b.proofs });
if (process.argv[1] && process.argv[1].endsWith('qws.sealed-vm.env.mjs')) {
  const dir = new URL('../qws-sealed/target/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('vm-request.json', dir), JSON.stringify(Object.fromEntries(SEALS.map((s) => [s.algorithm, BATCHES.map((b) => digestOf(s, b))]))));
  console.log('wrote qws-rs/qws-sealed/target/vm-request.json');
}
