// LiteSVM run of the compiled qws-program (needs Solana platform tools to build the .so):
//   cd lab/code/qws-rs && cargo build-sbf
//   cd ..           && npx tsx qws-rs/tests-svm/qws.litesvm.ts
// Not run in the environment where this sandbox was written: platform tools could not be
// downloaded there. The same rules are covered by `cargo test` (host) and `npm run test:qws`.
import { LiteSVM, FailedTransactionMetadata } from 'litesvm';
import { Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, SYSVAR_CLOCK_PUBKEY } from '@solana/web3.js';
import { getTransactionDecoder, address, lamports } from '@solana/kit';
import { readFileSync } from 'node:fs';

const svm = new LiteSVM();
const PROGRAM = Keypair.generate().publicKey;
svm.addProgram(address(PROGRAM.toBase58()), readFileSync(new URL('../target/deploy/qws_program.so', import.meta.url)));
let failures = 0;
const check = (name: string, ok: boolean) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) failures++; };
const payer = Keypair.generate();
svm.airdrop(address(payer.publicKey.toBase58()), lamports(10_000_000_000n));

function send(ixs: TransactionInstruction[], signers: Keypair[]) {
  const tx = new Transaction().add(...ixs);
  tx.feePayer = signers[0].publicKey; tx.recentBlockhash = svm.latestBlockhash(); tx.sign(...signers);
  const res = svm.sendTransaction(getTransactionDecoder().decode(tx.serialize()));
  svm.expireBlockhash();
  return !(res instanceof FailedTransactionMetadata);
}
function createOwned(space: number) {
  const acc = Keypair.generate();
  const rent = Number(svm.minimumBalanceForRentExemption(BigInt(space)));
  send([SystemProgram.createAccount({ fromPubkey: payer.publicKey, newAccountPubkey: acc.publicKey, lamports: rent, space, programId: PROGRAM })], [payer, acc]);
  return acc.publicKey;
}

// QWS-001
const registry = createOwned(44 + 32 * 4);
const mint = Keypair.generate().publicKey;
const init = Buffer.concat([Buffer.from([0]), Buffer.from(new Uint32Array([4]).buffer)]);
check('QWS-001 registry initialised', send([new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: registry, isSigner: false, isWritable: true }, { pubkey: mint, isSigner: false, isWritable: false }], data: init })], [payer]));
const useProof = (signer: Keypair) => new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: registry, isSigner: false, isWritable: true }, { pubkey: signer.publicKey, isSigner: true, isWritable: false }], data: Buffer.concat([Buffer.from([1]), Buffer.alloc(32, 5), Buffer.from(new BigUint64Array([805n]).buffer)]) });
check('QWS-001 first use accepted', send([useProof(payer)], [payer]));
check('QWS-001 replay refused', !send([useProof(payer)], [payer]));

// QWS-002 (2 of 3, window 10 slots)
const [a, b, c] = [Keypair.generate(), Keypair.generate(), Keypair.generate()];
const state = createOwned(4 + 1 + 1 + 8 + 32 * 9 + 1 + 32 + 1 + 32 + 8);
const initT = Buffer.concat([Buffer.from([2, 2]), Buffer.from(new BigUint64Array([10n]).buffer), a.publicKey.toBuffer(), b.publicKey.toBuffer(), c.publicKey.toBuffer()]);
check('QWS-002 state initialised', send([new TransactionInstruction({ programId: PROGRAM, keys: [{ pubkey: state, isSigner: false, isWritable: true }], data: initT })], [payer]));
const tkeys = (extra: PublicKey[]) => [{ pubkey: state, isSigner: false, isWritable: true }, { pubkey: SYSVAR_CLOCK_PUBKEY, isSigner: false, isWritable: false }, ...extra.map((k) => ({ pubkey: k, isSigner: true, isWritable: false }))];
const propose = new TransactionInstruction({ programId: PROGRAM, keys: tkeys([a.publicKey, b.publicKey]), data: Buffer.concat([Buffer.from([3]), Buffer.alloc(32, 9)]) });
check('QWS-002 two real signatures propose', send([propose], [payer, a, b]));
check('QWS-002 finalize refused inside the window', !send([new TransactionInstruction({ programId: PROGRAM, keys: tkeys([]), data: Buffer.from([5]) })], [payer]));
svm.warpToSlot(svm.getClock().slot + 20n);
check('QWS-002 finalize accepted after the window', send([new TransactionInstruction({ programId: PROGRAM, keys: tkeys([]), data: Buffer.from([5]) })], [payer]));

process.exit(failures ? 1 : 0);
