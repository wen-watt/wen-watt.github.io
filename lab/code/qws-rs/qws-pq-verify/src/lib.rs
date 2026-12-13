//! QWS-NN-2 measurement program. One instruction verifies one post-quantum signature over a
//! 32-byte message (a batch digest), so LiteSVM can report its compute cost.
//! Accounts: [0] public key bytes, [1] signature bytes (both as raw account data, so any size fits).
//! Data: [scheme: 1 = Falcon-512, 2 = ML-DSA-44][message: 32 bytes], or
//!       [3 = PQ-1 batch binding] with account [2] holding the batch body
//!       [program id 32][mint 32][registry 32][epoch u64 LE][k u8][k proofs of 32 bytes] (1,673 bytes for 49 proofs,
//!       more than a 1,232-byte legacy transaction carries as data, so it rides in an account here):
//!       the program recomputes D = batch_digest(...) itself and checks the Falcon-512 signature over D.
//! Errors: 0x4 BAD_DIGEST (the signature does not cover this exact batch), 0x10 bad key,
//!         0x11 bad signature encoding, 0x12 signature does not verify. 0x10-0x12 are renumbered at merge (protocol A2).
//! Not audited, devnet only.
extern crate alloc;
use solana_program::{account_info::AccountInfo, entrypoint::ProgramResult, msg, program_error::ProgramError, pubkey::Pubkey};

pub const BAD_KEY: u32 = 0x10;
pub const BAD_SIG: u32 = 0x11;
pub const NOT_VERIFIED: u32 = 0x12;
pub const BAD_DIGEST: u32 = 0x4;

/// PQ-1: the digest a post-quantum signature must cover. Domain-separated, every field fixed-size or
/// counted, so no two different batches can produce the same input bytes.
pub const PQ1_DOMAIN: &[u8] = b"QWS-PQ1/batch/v0";
pub fn batch_digest(program_id: &[u8; 32], mint: &[u8; 32], registry: &[u8; 32], epoch: u64, proofs: &[[u8; 32]]) -> [u8; 32] {
    let e = epoch.to_le_bytes();
    let k = (proofs.len() as u16).to_le_bytes();
    let mut parts: alloc::vec::Vec<&[u8]> = alloc::vec![PQ1_DOMAIN, program_id, mint, registry, &e, &k];
    for p in proofs { parts.push(p); }
    solana_program::hash::hashv(&parts).to_bytes()
}

/// PQ-1 check: Ok(()) if the Falcon-512 signature covers exactly this batch, Err(code) otherwise.
pub fn check_batch(pk: &[u8], sig: &[u8], body: &[u8]) -> Result<(), u32> {
    const HEAD: usize = 32 * 3 + 8 + 1;
    if body.len() < HEAD { return Err(BAD_DIGEST); }
    let a = |o: usize| -> [u8; 32] { body[o..o + 32].try_into().unwrap() };
    let (pid, mint, reg) = (a(0), a(32), a(64));
    let epoch = u64::from_le_bytes(body[96..104].try_into().unwrap());
    let k = body[104] as usize;
    if body.len() != HEAD + 32 * k { return Err(BAD_DIGEST); }
    let proofs: alloc::vec::Vec<[u8; 32]> = (0..k).map(|i| a(HEAD + 32 * i)).collect();
    let d = batch_digest(&pid, &mint, &reg, epoch, &proofs);
    match verify_falcon512(pk, sig, &d)? { true => Ok(()), false => Err(BAD_DIGEST) }
}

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
    let pk = pk.try_borrow_data()?;
    let sig = sig.try_borrow_data()?;
    if scheme == 3 {
        let body = accounts.get(2).ok_or(ProgramError::NotEnoughAccountKeys)?.try_borrow_data()?;
        return match check_batch(&pk, &sig, &body) {
            Ok(()) => { msg!("QWS PQ-1: Falcon-512 signature covers this exact batch"); Ok(()) }
            Err(c) => Err(ProgramError::Custom(c)),
        };
    }
    if m.len() != 32 { return Err(ProgramError::InvalidInstructionData); }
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
