//! QWS-NN-2 measurement program. One instruction verifies one post-quantum signature over a
//! 32-byte message (a batch digest), so LiteSVM can report its compute cost.
//! Accounts: [0] public key bytes, [1] signature bytes (both as raw account data, so any size fits).
//! Data: [scheme: 1 = Falcon-512, 2 = ML-DSA-44][message: 32 bytes].
//! Errors: 0x10 bad key, 0x11 bad signature encoding, 0x12 signature does not verify.
//! Not audited, devnet only.
extern crate alloc;
use solana_program::{account_info::AccountInfo, entrypoint::ProgramResult, msg, program_error::ProgramError, pubkey::Pubkey};

pub const BAD_KEY: u32 = 0x10;
pub const BAD_SIG: u32 = 0x11;
pub const NOT_VERIFIED: u32 = 0x12;

/// Falcon-512 (FN-DSA) verification, raw message, no domain.
/// `VerifyingKey512` sizes its scratch buffers for degree 512 only (1 KiB + 2 KiB) instead of the
/// 1024-capable `VerifyingKeyStandard` (2 KiB + 4 KiB), so each frame stays under the Solana VM's
/// 4,096-byte stack frame. The decoded key lives on the heap.
#[inline(never)]
fn falcon_decode(pk: &[u8]) -> Option<alloc::boxed::Box<fn_dsa_vrfy::VerifyingKey512>> {
    use fn_dsa_vrfy::VerifyingKey;
    fn_dsa_vrfy::VerifyingKey512::decode(pk).map(alloc::boxed::Box::new)
}
#[inline(never)]
fn falcon_check(vk: &fn_dsa_vrfy::VerifyingKey512, sig: &[u8], m: &[u8]) -> bool {
    use fn_dsa_vrfy::{VerifyingKey, DOMAIN_NONE, HASH_ID_RAW};
    vk.verify(sig, &DOMAIN_NONE, &HASH_ID_RAW, m)
}
pub fn verify_falcon512(pk: &[u8], sig: &[u8], m: &[u8]) -> Result<bool, u32> {
    let vk = falcon_decode(pk).ok_or(BAD_KEY)?;
    Ok(falcon_check(&vk, sig, m))
}

/// ML-DSA-44 (FIPS 204) verification, empty context. Split into three non-inlined steps so the
/// Solana VM build reports which step needs the most stack (the first build showed one 92,800-byte frame).
#[inline(never)]
fn mldsa_decode_vk(pk: &[u8]) -> Option<alloc::boxed::Box<ml_dsa::VerifyingKey<ml_dsa::MlDsa44>>> {
    use ml_dsa::{EncodedVerifyingKey, MlDsa44, VerifyingKey};
    let enc: &EncodedVerifyingKey<MlDsa44> = pk.try_into().ok()?;
    Some(alloc::boxed::Box::new(VerifyingKey::<MlDsa44>::decode(enc)))
}
#[inline(never)]
fn mldsa_decode_sig(sig: &[u8]) -> Option<alloc::boxed::Box<ml_dsa::Signature<ml_dsa::MlDsa44>>> {
    ml_dsa::Signature::<ml_dsa::MlDsa44>::try_from(sig).ok().map(alloc::boxed::Box::new)
}
#[inline(never)]
fn mldsa_check(vk: &ml_dsa::VerifyingKey<ml_dsa::MlDsa44>, m: &[u8], s: &ml_dsa::Signature<ml_dsa::MlDsa44>) -> bool {
    vk.verify_with_context(m, &[], s)
}
pub fn verify_mldsa44(pk: &[u8], sig: &[u8], m: &[u8]) -> Result<bool, u32> {
    let vk = mldsa_decode_vk(pk).ok_or(BAD_KEY)?;
    let s = mldsa_decode_sig(sig).ok_or(BAD_SIG)?;
    Ok(mldsa_check(&vk, m, &s))
}

#[cfg(not(feature = "no-entrypoint"))]
solana_program::entrypoint!(process_instruction);

pub fn process_instruction(_program_id: &Pubkey, accounts: &[AccountInfo], data: &[u8]) -> ProgramResult {
    let [pk, sig, ..] = accounts else { return Err(ProgramError::NotEnoughAccountKeys) };
    let (&scheme, m) = data.split_first().ok_or(ProgramError::InvalidInstructionData)?;
    if m.len() != 32 { return Err(ProgramError::InvalidInstructionData); }
    let pk = pk.try_borrow_data()?;
    let sig = sig.try_borrow_data()?;
    let r = match scheme {
        1 => verify_falcon512(&pk, &sig, m),
        2 => verify_mldsa44(&pk, &sig, m),
        _ => return Err(ProgramError::InvalidInstructionData),
    };
    match r {
        Ok(true) => { msg!("QWS-NN-2: post-quantum signature verified"); Ok(()) }
        Ok(false) => Err(ProgramError::Custom(NOT_VERIFIED)),
        Err(c) => Err(ProgramError::Custom(c)),
    }
}
