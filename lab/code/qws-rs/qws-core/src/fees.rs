//! E2Ec (E2, economy): fees counted in lamports per signature, and the effective rate of any fee.
//!   r(V) = p + f / V        retention  eta(V) = 1 - r(V)
pub const LAMPORTS_PER_SIGNATURE: u64 = 5_000;
pub const BURN_PERCENT: u64 = 50;

pub struct NetworkFee {
    pub total: u64,
    pub burned: u64,
    pub to_validator: u64,
}

/// priority fee = ceil(micro-lamports per CU x CU limit / 1,000,000), all to the validator.
pub fn network_fee(signatures: u64, micro_lamports_per_cu: u64, compute_units: u64) -> NetworkFee {
    let base = signatures * LAMPORTS_PER_SIGNATURE;
    let priority = (micro_lamports_per_cu as u128 * compute_units as u128).div_ceil(1_000_000) as u64;
    let burned = base * BURN_PERCENT / 100;
    NetworkFee { total: base + priority, burned, to_validator: base - burned + priority }
}

/// Effective rate in parts per million: bps*100 + fixed*1e6/amount (same unit for fixed and amount).
pub fn effective_ppm(amount: u64, bps: u64, fixed: u64) -> u64 {
    bps * 100 + (fixed as u128 * 1_000_000 / amount as u128) as u64
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn one_signature_is_5000_lamports_half_burned() {
        let f = network_fee(1, 0, 0);
        assert_eq!((f.total, f.burned, f.to_validator), (5_000, 2_500, 2_500));
    }
    #[test]
    fn priority_fee_rounds_up_and_goes_to_the_validator() {
        let f = network_fee(1, 1_001, 200_000);
        assert_eq!(f.total - 5_000, 201);
        assert_eq!(f.to_validator, 2_701);
    }
    #[test]
    fn fixed_part_weighs_on_small_payments_percentage_on_all() {
        assert_eq!(effective_ppm(100, 100, 30), 310_000);
        assert_eq!(effective_ppm(10_000, 100, 30), 13_000);
        assert!(effective_ppm(1_000_000_000, 0, 5_000) < effective_ppm(1_000_000, 0, 5_000));
    }
}
