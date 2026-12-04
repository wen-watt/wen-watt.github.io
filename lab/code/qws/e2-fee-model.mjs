// QWS E2: the lamport economy. Fees on Solana are counted in lamports per signature,
// not as a share of the amount. Source: solana.com/docs/core/fees (base fee 5,000 lamports
// per signature, 50% of it burned; priority fee optional, 100% to the validator).
// All math in BigInt lamports. No prices.
export const LAMPORTS_PER_SIGNATURE = 5000n;
export const BURN_PERCENT = 50n;

export function networkFee({ signatures = 1n, microLamportsPerCU = 0n, computeUnits = 0n } = {}) {
  const base = signatures * LAMPORTS_PER_SIGNATURE;
  // priority fee = CU price (micro-lamports) x CU limit / 1,000,000, rounded up
  const priority = (microLamportsPerCU * computeUnits + 999_999n) / 1_000_000n;
  const burned = (base * BURN_PERCENT) / 100n;
  return { base, priority, total: base + priority, burned, toValidator: base - burned + priority };
}

// A percentage fee grows with the amount; a lamport fee does not.
export function percentFee(amount, bps) { return (amount * BigInt(bps)) / 10_000n; }

// Fee as parts per million of the amount (to compare without prices).
export function ppm(fee, amount) { return Number((fee * 1_000_000n) / amount); }
