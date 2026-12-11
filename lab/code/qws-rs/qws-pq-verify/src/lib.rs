//! QWS-NN-2 measurement program. One instruction verifies one post-quantum signature over a
//! 32-byte message (a batch digest), so LiteSVM can report its compute cost.
//! Accounts: [0] public key bytes, [1] signature bytes (both as raw account data, so any size fits).
//! Data: [scheme: 1 = Falcon-512, 2 = ML-DSA-44][message: 32 bytes].
//! Errors: 0x10 bad key, 0x11 bad signature encoding, 0x12 signature does not verify.
//! Not audited, devnet only.
use solana_program::{account_info::AccountInfo, entrypoint::ProgramResult, msg, program_error::ProgramError, pubkey::Pubkey};

pub const BAD_KEY: u32 = 0x10;
pub const BAD_SIG: u32 = 0x11;
pub const NOT_VERIFIED: u32 = 0x12;

/// Falcon-512 (FN-DSA) verification, raw message, no domain.
pub fn verify_falcon512(pk: &[u8], sig: &[u8], m: &[u8]) -> Result<bool, u32> {
    use fn_dsa_vrfy::{VerifyingKey, VerifyingKeyStandard, DOMAIN_NONE, HASH_ID_RAW};
    let vk = VerifyingKeyStandard::decode(pk).ok_or(BAD_KEY)?;
    Ok(vk.verify(sig, &DOMAIN_NONE, &HASH_ID_RAW, m))
}

/// ML-DSA-44 (FIPS 204) verification, empty context.
pub fn verify_mldsa44(pk: &[u8], sig: &[u8], m: &[u8]) -> Result<bool, u32> {
    use ml_dsa::{EncodedVerifyingKey, MlDsa44, Signature, VerifyingKey};
    let enc: &EncodedVerifyingKey<MlDsa44> = pk.try_into().map_err(|_| BAD_KEY)?;
    let vk = VerifyingKey::<MlDsa44>::decode(enc);
    let s = Signature::<MlDsa44>::try_from(sig).map_err(|_| BAD_SIG)?;
    Ok(vk.verify_with_context(m, &[], &s))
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
