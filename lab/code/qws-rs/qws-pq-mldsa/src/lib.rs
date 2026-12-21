//! QWS PQ-5 (path A): ML-DSA-44 over the QWS batch digest D, with the public key prepared once into an
//! account and read in place, so no matrix is expanded on the VM stack (the cause of the scheme-2 overflow).
//! The verifier is Blueshift's solana-ml-dsa (MIT), the path Squads used for its mainnet 2-of-3 approval.
//! What is ours is the binding: the signature must cover D of exactly the batch this transaction records.
//!
//! Instructions (first byte = scheme):
//!   5 write    [offset u32 LE][bytes]   accounts [0] data account owned by this program, signer
//!              (the 1,312-byte key and the 2,420-byte signature are written in chunks: a legacy
//!              transaction carries 1,232 bytes).
//!   6 prepare  [from u8][to u8]         accounts [0] prepared-key account (20,544 B, owned, signer, writable),
//!              [1] raw key account (1,312 B, owned). Prepares matrix polynomials from..to (0..=19); when `to`
//!              is 19 it also writes the public-key hash. Polynomials can be prepared over several
//!              transactions (≈57K CU each, Blueshift's figure).
//!   7 verify   [QWS-001 program id 32]  accounts [0] prepared key, [1] signature account (both owned),
//!              [2] instructions sysvar, [3] QWS-001 registry. Reads every UseProof of QWS-001 on that registry
//!              in this transaction, builds D, verifies ML-DSA-44 over D with the prepared key.
//!              Any mismatch returns 4 (BAD_DIGEST) and the whole transaction fails: no proof is recorded.
//! Errors: 0x4 BAD_DIGEST, 0x30 bad prepared key or index, 0x31 bad signature encoding, 0x32 bad account owner
//!         (the A2 range). Not audited, devnet only.
extern crate alloc;
use solana_ml_dsa::ml_dsa_44::{PreparedPoly, PreparedVerifyingKey, Signature, VerifyingKey};
use solana_program::{account_info::AccountInfo, entrypoint::ProgramResult, msg, program_error::ProgramError, pubkey::Pubkey};

pub const BAD_DIGEST: u32 = 0x4;
pub const BAD_PREPARED: u32 = 0x30;
pub const BAD_SIG: u32 = 0x31;
pub const BAD_OWNER: u32 = 0x32;
pub const PREPARED_LEN: usize = PreparedVerifyingKey::<false>::BYTE_LEN; // 20,544
pub const POLY_LEN: usize = 1024;
pub const POLYS: usize = 20;

pub const PQ1_DOMAIN: &[u8] = b"QWS-PQ1/batch/v0";
/// The same D as QWS-004 (Falcon): domain, program, mint, registry, epoch u64 LE, k u16 LE, proofs in order.
pub fn batch_digest(program_id: &[u8; 32], mint: &[u8; 32], registry: &[u8; 32], epoch: u64, proofs: &[[u8; 32]]) -> [u8; 32] {
    let e = epoch.to_le_bytes();
    let k = (proofs.len() as u16).to_le_bytes();
    let mut parts: alloc::vec::Vec<&[u8]> = alloc::vec![PQ1_DOMAIN, program_id, mint, registry, &e, &k];
    for p in proofs { parts.push(p); }
    solana_program::hash::hashv(&parts).to_bytes()
}

/// UseProof (tag 1, 32-byte proof, 8-byte epoch) of `qws` on `reg`, one epoch for all, at least one.
pub fn collect_batch<'a, I>(ixs: I, qws: &[u8; 32], reg: &[u8; 32]) -> Result<(u64, alloc::vec::Vec<[u8; 32]>), u32>
where I: IntoIterator<Item = ([u8; 32], Option<[u8; 32]>, &'a [u8])> {
    let mut epoch: Option<u64> = None;
    let mut proofs = alloc::vec::Vec::new();
    for (pid, first, data) in ixs {
        if &pid != qws || first.as_ref() != Some(reg) || data.first() != Some(&1) { continue; }
        if data.len() != 41 { return Err(BAD_DIGEST); }
        let e = u64::from_le_bytes(data[33..41].try_into().unwrap());
        if *epoch.get_or_insert(e) != e { return Err(BAD_DIGEST); }
        proofs.push(data[1..33].try_into().unwrap());
    }
    if proofs.is_empty() || proofs.len() > u16::MAX as usize { return Err(BAD_DIGEST); }
    Ok((epoch.unwrap(), proofs))
}

/// QWS-001 registry: "QWS1" magic, 4 + 4 bytes, then the mint at offset 12.
pub fn registry_mint(data: &[u8]) -> Option<[u8; 32]> {
    if data.len() < 44 || &data[0..4] != b"QWS1" { return None; }
    data[12..44].try_into().ok()
}

/// Prepare polynomials `from..=to` of `raw` into `out` (20,544 bytes); write the key hash when `to` is the last.
#[inline(never)]
pub fn prepare_range(raw: &[u8], out: &mut [u8], from: usize, to: usize) -> Result<(), u32> {
    if out.len() != PREPARED_LEN || from > to || to >= POLYS { return Err(BAD_PREPARED); }
    let key = VerifyingKey::<false>::ref_from_bytes(raw).map_err(|_| BAD_PREPARED)?;
    for i in from..=to {
        let mut poly = PreparedPoly::ZERO;
        key.prepare_poly_into(i, &mut poly).map_err(|_| BAD_PREPARED)?;
        out[i * POLY_LEN..(i + 1) * POLY_LEN].copy_from_slice(poly.as_bytes());
    }
    if to == POLYS - 1 {
        let off = PreparedVerifyingKey::<false>::PUBLIC_KEY_HASH_OFFSET;
        out[off..].copy_from_slice(&key.public_key_hash());
    }
    Ok(())
}

/// Ok(()) only if the ML-DSA-44 signature covers D under the prepared key.
#[inline(never)]
pub fn verify_prepared(prepared: &[u8], sig: &[u8], d: &[u8; 32]) -> Result<(), u32> {
    let p = PreparedVerifyingKey::<false>::ref_from_bytes(prepared).map_err(|_| BAD_PREPARED)?;
    let s = Signature::ref_from_bytes(sig).map_err(|_| BAD_SIG)?;
    p.verify(d, s).map_err(|_| BAD_DIGEST)
}

#[cfg(not(feature = "no-entrypoint"))]
solana_program::entrypoint!(process_instruction);

fn owned(a: &AccountInfo, id: &Pubkey) -> Result<(), ProgramError> {
    if a.owner != id { Err(ProgramError::Custom(BAD_OWNER)) } else { Ok(()) }
}

pub fn process_instruction(program_id: &Pubkey, accounts: &[AccountInfo], data: &[u8]) -> ProgramResult {
    let (&scheme, m) = data.split_first().ok_or(ProgramError::InvalidInstructionData)?;
    match scheme {
        5 => {
            let t = accounts.first().ok_or(ProgramError::NotEnoughAccountKeys)?;
            owned(t, program_id)?;
            if !t.is_signer { return Err(ProgramError::MissingRequiredSignature); }
            let off = u32::from_le_bytes(m.get(0..4).ok_or(ProgramError::InvalidInstructionData)?.try_into().unwrap()) as usize;
            let bytes = &m[4..];
            let mut d = t.try_borrow_mut_data()?;
            d.get_mut(off..off + bytes.len()).ok_or(ProgramError::InvalidInstructionData)?.copy_from_slice(bytes);
            Ok(())
        }
        6 => {
            let [out, raw, ..] = accounts else { return Err(ProgramError::NotEnoughAccountKeys) };
            owned(out, program_id)?; owned(raw, program_id)?;
            if !out.is_signer { return Err(ProgramError::MissingRequiredSignature); }
            let (from, to) = (*m.first().ok_or(ProgramError::InvalidInstructionData)? as usize, *m.get(1).ok_or(ProgramError::InvalidInstructionData)? as usize);
            let raw = raw.try_borrow_data()?;
            let mut o = out.try_borrow_mut_data()?;
            prepare_range(&raw, &mut o, from, to).map_err(ProgramError::Custom)?;
            msg!("QWS PQ-5: prepared ML-DSA-44 polynomials {}..={}", from, to);
            Ok(())
        }
        7 => {
            use solana_program::sysvar::instructions as ix;
            let [prep, sig, sysvar, registry, ..] = accounts else { return Err(ProgramError::NotEnoughAccountKeys) };
            owned(prep, program_id)?; owned(sig, program_id)?;
            let qws: [u8; 32] = m.get(0..32).and_then(|s| s.try_into().ok()).ok_or(ProgramError::InvalidInstructionData)?;
            if registry.owner.to_bytes() != qws { return Err(ProgramError::Custom(BAD_DIGEST)); }
            let mint = registry_mint(&registry.try_borrow_data()?).ok_or(ProgramError::Custom(BAD_DIGEST))?;
            let count = { let d = sysvar.try_borrow_data()?; u16::from_le_bytes(d.get(0..2).ok_or(ProgramError::InvalidAccountData)?.try_into().unwrap()) };
            let mut all = alloc::vec::Vec::with_capacity(count as usize);
            for i in 0..count as usize {
                let x = ix::load_instruction_at_checked(i, sysvar)?;
                all.push((x.program_id.to_bytes(), x.accounts.first().map(|a| a.pubkey.to_bytes()), x.data));
            }
            let reg = registry.key.to_bytes();
            let (epoch, proofs) = collect_batch(all.iter().map(|(p, f, d)| (*p, *f, d.as_slice())), &qws, &reg).map_err(ProgramError::Custom)?;
            let d = batch_digest(&qws, &mint, &reg, epoch, &proofs);
            verify_prepared(&prep.try_borrow_data()?, &sig.try_borrow_data()?, &d).map_err(ProgramError::Custom)?;
            msg!("QWS PQ-5: ML-DSA-44 covers the {} proofs this transaction records", proofs.len());
            Ok(())
        }
        _ => Err(ProgramError::InvalidInstructionData),
    }
}
