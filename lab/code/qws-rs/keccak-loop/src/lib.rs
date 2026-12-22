//! One measurement, not a part of QWS and not deployed: `data[0]` extra Keccak-f[1600] permutations of solana-shake.
//! The difference between n and n + 1 is the cost of one. Used by tests-svm/qws.keccak-share.ts.
use solana_program::{account_info::AccountInfo, entrypoint, entrypoint::ProgramResult, program::set_return_data, pubkey::Pubkey};
entrypoint!(run);
fn run(_: &Pubkey, _: &[AccountInfo], d: &[u8]) -> ProgramResult {
    let mut s = solana_shake::Shake::<256, false>::new();
    s.absorb(d);
    let mut x = s.finalize_with_domain::<0x1f>();
    for _ in 0..d[0] { x.permute(); }
    set_return_data(&x.rate_lanes()[0].to_le_bytes()); // the result is used, so the loop stays
    Ok(())
}
