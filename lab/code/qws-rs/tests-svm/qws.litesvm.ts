// LiteSVM run of the compiled qws-program: a local Solana virtual machine, no network, no keys of anyone.
//   cd lab/code/qws-rs && cargo build-sbf
//   cd ..           && npx tsx qws-rs/tests-svm/qws.litesvm.ts
// v1 (December 4, 2026): 7 checks, first run 7/7 on macOS (Apple Silicon).
// v2 (same day): every refusal must fail with the expected error code, not just "fail somehow";
// plus signer binding, veto, a fake clock, unsigned calls and CheckWen on the real WEN mint layout.
import { LiteSVM, FailedTransactionMetadata } from 'litesvm';
import { Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, SYSVAR_CLOCK_PUBKEY } from '@solana/web3.js';
import { getTransactionDecoder, address, lamports } from '@solana/kit';
import { readFileSync } from 'node:fs';

// Custom error codes from qws-program/src/lib.rs (mod err).
const ERR = { REPLAY: 1, NOT_ENOUGH: 12, NOTHING_PENDING: 13, WINDOW_OPEN: 14, NOT_WEN: 20 } as const;
const WEN_MINT = new PublicKey('WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk');
const TOKEN_PROGRAM = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');

const svm = new LiteSVM();
const PROGRAM = Keypair.generate().publicKey;
svm.addProgram(address(PROGRAM.toBase58()), readFileSync(new URL('../target/deploy/qws_program.so', import.meta.url)));
let failures = 0;
let n = 0;
const check = (name: string, ok: boolean, detail = '') => {
  n++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${String(n).padStart(2, '0')} ${name}${detail ? `  [${detail}]` : ''}`);
  if (!ok) failures++;
};
const payer = Keypair.generate();
svm.airdrop(address(payer.publicKey.toBase58()), lamports(10_000_000_000n));

type Result = { ok: true } | { ok: false; code: number | null; text: string };
function send(ixs: TransactionInstruction[], signers: Keypair[]): Result {
  const tx = new Transaction().add(...ixs);
  tx.feePayer = signers[0].publicKey; tx.recentBlockhash = svm.latestBlockhash(); tx.sign(...signers);
  const res = svm.sendTransaction(getTransactionDecoder().decode(tx.serialize()));
  svm.expireBlockhash();
  if (!(res instanceof FailedTransactionMetadata)) return { ok: true };
  const logs = res.meta().logs().join('\n');
  const m = logs.match(/custom program error: 0x([0-9a-f]+)/i);
  return { ok: false, code: m ? parseInt(m[1], 16) : null, text: m ? `custom 0x${m[1]}` : res.toString().slice(0, 80) };
}
const accepted = (r: Result) => r.ok;
const refusedWith = (r: Result, code: number) => !r.ok && r.code === code;
const why = (r: Result) => (r.ok ? 'accepted' : r.text);

function createOwned(space: number) {
  const acc = Keypair.generate();
  const rent = Number(svm.minimumBalanceForRentExemption(BigInt(space)));
  const r = send([SystemProgram.createAccount({ fromPubkey: payer.publicKey, newAccountPubkey: acc.publicKey, lamports: rent, space, programId: PROGRAM })], [payer, acc]);
  if (!r.ok) throw new Error('setup: account creation failed');
  return acc.publicKey;
}

// ---------- QWS-001: a one-time proof, used once (Tab 4.4) ----------
const registry = createOwned(44 + 32 * 8);
const mint = Keypair.generate().publicKey;
const init = Buffer.concat([Buffer.from([0]), Buffer.from(new Uint32Array([8]).buffer)]);
let r = send([new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: registry, isSigner: false, isWritable: true }, { pubkey: mint, isSigner: false, isWritable: false }], data: init })], [payer]);
check('QWS-001 registry initialised (capacity 8)', accepted(r), why(r));
const useProof = (signer: PublicKey, proofByte: number, isSigner = true) => new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: registry, isSigner: false, isWritable: true }, { pubkey: signer, isSigner, isWritable: false }], data: Buffer.concat([Buffer.from([1]), Buffer.alloc(32, proofByte), Buffer.from(new BigUint64Array([805n]).buffer)]) });
r = send([useProof(payer.publicKey, 5)], [payer]);
check('QWS-001 first use of a proof accepted', accepted(r), why(r));
r = send([useProof(payer.publicKey, 5)], [payer]);
check('QWS-001 replay of the same proof refused with REPLAY', refusedWith(r, ERR.REPLAY), why(r));
r = send([useProof(payer.publicKey, 6)], [payer]);
check('QWS-001 a new transfer by the same signer accepted (fresh nullifier)', accepted(r), why(r));
const other = Keypair.generate();
svm.airdrop(address(other.publicKey.toBase58()), lamports(1_000_000_000n));
r = send([useProof(other.publicKey, 5)], [other]);
check('QWS-001 the same proof bytes from another signer are a different nullifier', accepted(r), why(r));
r = send([useProof(other.publicKey, 7, false)], [payer]);
check('QWS-001 a use without the sender\'s signature refused', !r.ok, why(r));

// ---------- QWS-002: t-of-n with a challenge window and a veto (Tab 4.7) ----------
const [a, b, c] = [Keypair.generate(), Keypair.generate(), Keypair.generate()];
const STATE_SPACE = 4 + 1 + 1 + 8 + 32 * 9 + 1 + 32 + 1 + 32 + 8;
const newState = () => {
  const st = createOwned(STATE_SPACE);
  const initT = Buffer.concat([Buffer.from([2, 2]), Buffer.from(new BigUint64Array([10n]).buffer), a.publicKey.toBuffer(), b.publicKey.toBuffer(), c.publicKey.toBuffer()]);
  return { st, r: send([new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: st, isSigner: false, isWritable: true }], data: initT })], [payer]) };
};
const tkeys = (st: PublicKey, extra: { k: PublicKey; s: boolean }[], clock = SYSVAR_CLOCK_PUBKEY) => [{ pubkey: st, isSigner: false, isWritable: true }, { pubkey: clock, isSigner: false, isWritable: false }, ...extra.map((x) => ({ pubkey: x.k, isSigner: x.s, isWritable: false }))];
const ix = (st: PublicKey, tag: number, extra: { k: PublicKey; s: boolean }[], clock?: PublicKey) => new TransactionInstruction({ programId: PROGRAM, keys: tkeys(st, extra, clock), data: tag === 3 ? Buffer.concat([Buffer.from([3]), Buffer.alloc(32, 9)]) : Buffer.from([tag]) });

const s1 = newState();
check('QWS-002 state initialised (2 of 3, window 10 slots)', accepted(s1.r), why(s1.r));
r = send([ix(s1.st, 3, [{ k: a.publicKey, s: true }, { k: b.publicKey, s: false }])], [payer, a]);
check('QWS-002 a listed key that did not sign does not count: refused with NOT_ENOUGH', refusedWith(r, ERR.NOT_ENOUGH), why(r));
r = send([ix(s1.st, 3, [{ k: a.publicKey, s: true }, { k: b.publicKey, s: true }])], [payer, a, b]);
check('QWS-002 two real signatures propose', accepted(r), why(r));
r = send([ix(s1.st, 5, [])], [payer]);
check('QWS-002 finalize inside the window refused with WINDOW_OPEN', refusedWith(r, ERR.WINDOW_OPEN), why(r));
r = send([ix(s1.st, 5, [], Keypair.generate().publicKey)], [payer]);
check('QWS-002 a fake clock account refused', !r.ok, why(r));
svm.warpToSlot(svm.getClock().slot + 20n);
r = send([ix(s1.st, 5, [])], [payer]);
check('QWS-002 finalize accepted after the window', accepted(r), why(r));

const s2 = newState();
r = send([ix(s2.st, 3, [{ k: a.publicKey, s: true }, { k: b.publicKey, s: true }])], [payer, a, b]);
const proposed2 = accepted(r);
r = send([ix(s2.st, 4, [{ k: c.publicKey, s: true }])], [payer, c]);
check('QWS-002 a signer vetoes inside the window', proposed2 && accepted(r), why(r));
svm.warpToSlot(svm.getClock().slot + 20n);
r = send([ix(s2.st, 5, [])], [payer]);
check('QWS-002 after a veto there is nothing to finalize: NOTHING_PENDING', refusedWith(r, ERR.NOTHING_PENDING), why(r));

// ---------- CheckWen: WEN's fixed facts, read from the 82-byte mint layout (Tab 3) ----------
function mintBytes(mintAuthority: PublicKey | null, supply: bigint, freezeAuthority: PublicKey | null) {
  const d = Buffer.alloc(82);
  if (mintAuthority) { d.writeUInt32LE(1, 0); mintAuthority.toBuffer().copy(d, 4); }
  d.writeBigUInt64LE(supply, 36); d[44] = 5; d[45] = 1;
  if (freezeAuthority) { d.writeUInt32LE(1, 46); freezeAuthority.toBuffer().copy(d, 50); }
  return d;
}
function putMint(at: PublicKey, data: Buffer, owner = TOKEN_PROGRAM) {
  svm.setAccount({ address: address(at.toBase58()), data, executable: false, lamports: lamports(1_461_600n), programAddress: address(owner.toBase58()), space: 82n });
}
const checkWen = (at: PublicKey) => send([new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: at, isSigner: false, isWritable: false }], data: Buffer.from([6]) })], [payer]);
putMint(WEN_MINT, mintBytes(null, 72_900_000_000_000_000n, null));
r = checkWen(WEN_MINT);
check('CheckWen passes for the WEN address with no mint and no freeze authority', accepted(r), why(r));
const impostor = Keypair.generate().publicKey;
putMint(impostor, mintBytes(null, 72_900_000_000_000_000n, null));
r = checkWen(impostor);
check('CheckWen refuses a copy with the same data at another address: NOT_WEN', refusedWith(r, ERR.NOT_WEN), why(r));
putMint(WEN_MINT, mintBytes(Keypair.generate().publicKey, 1n, null));
r = checkWen(WEN_MINT);
check('CheckWen refuses if a mint authority existed: NOT_WEN', refusedWith(r, ERR.NOT_WEN), why(r));
putMint(WEN_MINT, mintBytes(null, 1n, null), new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'));
r = checkWen(WEN_MINT);
check('CheckWen refuses the right address under another token program: NOT_WEN', refusedWith(r, ERR.NOT_WEN), why(r));

console.log(`${n - failures}/${n} passed`);
process.exit(failures ? 1 : 0);
