// Does a post-quantum signature fit into one Solana transaction?
// Sizes from FIPS 204 (ML-DSA). Transaction limits: 1,232 bytes (legacy and v0),
// 4,096 bytes (v1 format, live on mainnet in 2026). Exact v1 sizes for the batch: pq-overlay.mjs (V1).
export const ML_DSA = {
  'ML-DSA-44': { publicKey: 1312, signature: 2420 },
  'ML-DSA-65': { publicKey: 1952, signature: 3309 },
  'ML-DSA-87': { publicKey: 2592, signature: 4627 },
};
// The three schemes Solana named on December 3, 2026 for post-quantum backup keys.
// Sizes: FIPS 204 (ML-DSA), FIPS 205 (SLH-DSA), draft FIPS 206 (FN-DSA, Falcon).
export const SOLANA_BACKUP = {
  'Falcon-512': { publicKey: 897, signature: 666 },
  'ML-DSA-44': { publicKey: 1312, signature: 2420 },
  'SLH-DSA-128s': { publicKey: 32, signature: 7856 },
};
const ALL = { ...ML_DSA, ...SOLANA_BACKUP };
export const TX_LIMIT = { legacy: 1232, v1: 4096 };

// Minimal room the transaction itself needs: one Ed25519 fee-payer signature (64 + 1 length byte),
// message header (3), two account keys (2 x 32 + 1), blockhash (32), one instruction header (~5).
export const BASE_OVERHEAD = 1 + 64 + 3 + 1 + 64 + 32 + 5;

export function fits(param, format, { withPublicKey }) {
  const p = ALL[param];
  const payload = p.signature + (withPublicKey ? p.publicKey : 0);
  const used = BASE_OVERHEAD + payload;
  return { param, format, used, limit: TX_LIMIT[format], fits: used <= TX_LIMIT[format] };
}

// A key slot must be large enough for the key it is meant to hold.
export function keySlotFits(slotBytes, param) { return slotBytes >= ALL[param].publicKey; }
