// Prints the env line for the PQ-6 VM fixture: the fixed LiteSVM addresses of QWS-001, the mint and the registry.
import { Keypair } from '@solana/web3.js';
const hex = (i) => Buffer.from(Keypair.fromSeed(new Uint8Array(32).fill(i)).publicKey.toBytes()).toString('hex');
console.log(`export QWS_PROGRAM=${hex(220)} QWS_MINT=${hex(150)} QWS_REG=${hex(160)} QWS_KS=17,49,61`);
