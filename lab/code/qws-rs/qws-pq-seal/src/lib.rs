//! QWS PQ-6: one program, two prepared post-quantum seals over the QWS batch digest D.
//!
//! What it closes, after PQ-5 (ML-DSA-44, Dec 21, 2026):
//!   * A like-for-like seal comparison: Falcon-512 with a PREPARED key (Blueshift solana-falcon512, MIT, the crate
//!     behind vector-falcon512) and ML-DSA-44 with a prepared key (Blueshift solana-ml-dsa, MIT), in one program.
//!   * The key is pinned to its registry. A pin account at the program address ["qws-pin", registry] holds the
//!     algorithm and a hash of the exact key bytes. It is created once, only with the registry account's own
//!     signature, and nothing can change or close it. A seal by any other key, or by the pinned key account after
//!     a rewrite, is refused with 0x40 before any signature work.
//!   * A2: every code of this program outside 4 lives in its own range 0x40..0x46, apart from QWS-001
//!     (1, 2, 3, 10..16, 20) and qws-pq-verify (0x10..0x12).
//!
//! Instructions (first byte):
//!   0x20 write    [offset u32 LE][bytes]     [0] data account owned by this program, signer, writable
//!   0x21 prepare  [from u8][to u8]           [0] ML-DSA prepared key (20,544 B, owned, signer, writable),
//!                                             [1] raw ML-DSA key (1,312 B, owned). Polynomials from..=to; hash at 19.
//!   0x22 pin      [alg u8][QWS-001 id 32]    [0] payer (signer, writable), [1] QWS-001 registry (signer),
//!                                             [2] key account (owned), [3] pin account (writable), [4] system program
//!   0x23 verify   [alg u8][QWS-001 id 32]    [0] key account, [1] signature account (both owned),
//!                                             [2] instructions sysvar, [3] QWS-001 registry, [4] pin account.
//!                 Reads every UseProof of QWS-001 on that registry in this transaction, builds D, checks the pin,
//!                 then the seal over D. Any mismatch fails the whole transaction: no proof is recorded.
//! alg: 1 Falcon-512 (key = the 1,024-byte prepared key, signature = 666 bytes, compressed, zero-padded),
//!      2 ML-DSA-44 (key = the 20,544-byte prepared key, signature = 2,420 bytes).
//! Not audited, devnet only.
extern crate alloc;
use solana_falcon512::{Falcon512PreparedPubkey, Falcon512Signature, FALCON_512_PREPARED_PUBKEY_LEN, FALCON_512_SIGNATURE_LEN};
use solana_ml_dsa::ml_dsa_44::{PreparedPoly, PreparedVerifyingKey, Signature as MlDsaSignature, VerifyingKey};
use solana_program::{account_info::AccountInfo, entrypoint::ProgramResult, msg, program::{invoke, invoke_signed},
    program_error::ProgramError, pubkey::Pubkey, rent::Rent, sysvar::Sysvar};
#[allow(deprecated)]
use solana_program::system_instruction;

/// The seal does not cover D of exactly this batch (the same code as QWS-004 and PQ-5).
pub const BAD_DIGEST: u32 = 0x4;
/// A2 range: 0x40..0x46.
pub const BAD_KEY: u32 = 0x40; // not the key pinned to this registry, or no pin
pub const BAD_PREPARED: u32 = 0x41; // not a prepared key of the given algorithm, or a bad range
pub const BAD_SIG: u32 = 0x42; // not a signature encoding of the given algorithm
pub const BAD_OWNER: u32 = 0x43; // an account this program must own, it does not
pub const PIN_EXISTS: u32 = 0x44; // the registry already has a pinned key: a pin is never replaced
pub const PIN_SIGNER: u32 = 0x45; // the registry did not sign the pin, or is not a QWS-001 registry
pub const BAD_ALG: u32 = 0x46; // unknown algorithm
pub const CODES: [u32; 8] = [BAD_DIGEST, BAD_KEY, BAD_PREPARED, BAD_SIG, BAD_OWNER, PIN_EXISTS, PIN_SIGNER, BAD_ALG];

pub const ALG_FALCON: u8 = 1;
pub const ALG_MLDSA: u8 = 2;
pub const FALCON_KEY_LEN: usize = FALCON_512_PREPARED_PUBKEY_LEN; // 1,024
pub const FALCON_SIG_LEN: usize = FALCON_512_SIGNATURE_LEN; // 666
pub const MLDSA_KEY_LEN: usize = PreparedVerifyingKey::<false>::BYTE_LEN; // 20,544
pub const MLDSA_RAW_LEN: usize = 1312;
pub const MLDSA_SIG_LEN: usize = 2420;
pub const POLY_LEN: usize = 1024;
pub const POLYS: usize = 20;
pub const PIN_SEED: &[u8] = b"qws-pin";
/// Pin data: [alg][bump][key hash 32].
pub const PIN_LEN: usize = 34;
pub const KEY_DOMAIN: &[u8] = b"QWS-PQ6/key/v0";
pub const PQ1_DOMAIN: &[u8] = b"QWS-PQ1/batch/v0";

/// The same D as QWS-004 and PQ-5: domain, program, mint, registry, epoch u64 LE, k u16 LE, proofs in order.
pub fn batch_digest(program_id: &[u8; 32], mint: &[u8; 32], registry: &[u8; 32], epoch: u64, proofs: &[[u8; 32]]) -> [u8; 32] {
    let e = epoch.to_le_bytes();
    let k = (proofs.len() as u16).to_le_bytes();
    let mut parts: alloc::vec::Vec<&[u8]> = alloc::vec![PQ1_DOMAIN, program_id, mint, registry, &e, &k];
    for p in proofs { parts.push(p); }
    solana_program::hash::hashv(&parts).to_bytes()
}

/// The pinned value: a hash of the algorithm and the exact key bytes.
pub fn key_hash(alg: u8, key: &[u8]) -> [u8; 32] {
    solana_program::hash::hashv(&[KEY_DOMAIN, &[alg], key]).to_bytes()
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

/// Prepare ML-DSA-44 polynomials `from..=to` of `raw` into `out`; write the public-key hash when `to` is the last.
#[inline(never)]
pub fn prepare_range(raw: &[u8], out: &mut [u8], from: usize, to: usize) -> Result<(), u32> {
    if out.len() != MLDSA_KEY_LEN || from > to || to >= POLYS { return Err(BAD_PREPARED); }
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

/// Is `key` a prepared key of `alg`? (Shape only: every coefficient in range for Falcon, the layout for ML-DSA.)
pub fn key_shape(alg: u8, key: &[u8]) -> Result<(), u32> {
    match alg {
        ALG_FALCON => Falcon512PreparedPubkey::<false>::try_from_slice(key).map(|_| ()).map_err(|_| BAD_PREPARED),
        ALG_MLDSA => PreparedVerifyingKey::<false>::ref_from_bytes(key).map(|_| ()).map_err(|_| BAD_PREPARED),
        _ => Err(BAD_ALG),
    }
}

/// Ok(()) only if the seal of `alg` covers D under the prepared key.
#[inline(never)]
pub fn verify_seal(alg: u8, key: &[u8], sig: &[u8], d: &[u8; 32]) -> Result<(), u32> {
    match alg {
        ALG_FALCON => {
            let k = Falcon512PreparedPubkey::<false>::try_from_slice(key).map_err(|_| BAD_PREPARED)?;
            let s = Falcon512Signature::try_from_slice(sig).map_err(|_| BAD_SIG)?;
            if s.verify_with_prepared(d, k) { Ok(()) } else { Err(BAD_DIGEST) }
        }
        ALG_MLDSA => {
            let k = PreparedVerifyingKey::<false>::ref_from_bytes(key).map_err(|_| BAD_PREPARED)?;
            let s = MlDsaSignature::ref_from_bytes(sig).map_err(|_| BAD_SIG)?;
            k.verify(d, s).map_err(|_| BAD_DIGEST)
        }
        _ => Err(BAD_ALG),
    }
}

/// The pin must name this algorithm and the hash of exactly these key bytes.
pub fn check_pin(pin: &[u8], alg: u8, key: &[u8]) -> Result<(), u32> {
    if pin.len() != PIN_LEN || pin[0] != alg || pin[2..] != key_hash(alg, key) { return Err(BAD_KEY); }
    Ok(())
}

#[cfg(not(feature = "no-entrypoint"))]
solana_program::entrypoint!(process_instruction);

fn owned(a: &AccountInfo, id: &Pubkey) -> Result<(), ProgramError> {
    if a.owner != id { Err(ProgramError::Custom(BAD_OWNER)) } else { Ok(()) }
}
fn qws_id(m: &[u8]) -> Result<Pubkey, ProgramError> {
    let b: [u8; 32] = m.get(1..33).and_then(|s| s.try_into().ok()).ok_or(ProgramError::InvalidInstructionData)?;
    Ok(Pubkey::new_from_array(b))
}

pub fn process_instruction(program_id: &Pubkey, accounts: &[AccountInfo], data: &[u8]) -> ProgramResult {
    let (&tag, m) = data.split_first().ok_or(ProgramError::InvalidInstructionData)?;
    let c = ProgramError::Custom;
    match tag {
        0x20 => {
            let t = accounts.first().ok_or(ProgramError::NotEnoughAccountKeys)?;
            owned(t, program_id)?;
            if !t.is_signer { return Err(ProgramError::MissingRequiredSignature); }
            let off = u32::from_le_bytes(m.get(0..4).ok_or(ProgramError::InvalidInstructionData)?.try_into().unwrap()) as usize;
            let bytes = &m[4..];
            let mut d = t.try_borrow_mut_data()?;
            d.get_mut(off..off + bytes.len()).ok_or(ProgramError::InvalidInstructionData)?.copy_from_slice(bytes);
            Ok(())
        }
        0x21 => {
            let [out, raw, ..] = accounts else { return Err(ProgramError::NotEnoughAccountKeys) };
            owned(out, program_id)?; owned(raw, program_id)?;
            if !out.is_signer { return Err(ProgramError::MissingRequiredSignature); }
            let (from, to) = (*m.first().ok_or(ProgramError::InvalidInstructionData)? as usize, *m.get(1).ok_or(ProgramError::InvalidInstructionData)? as usize);
            prepare_range(&raw.try_borrow_data()?, &mut out.try_borrow_mut_data()?, from, to).map_err(c)?;
            msg!("QWS PQ-6: prepared ML-DSA-44 polynomials {}..={}", from, to);
            Ok(())
        }
        0x22 => {
            let [payer, registry, key, pin, system, ..] = accounts else { return Err(ProgramError::NotEnoughAccountKeys) };
            let alg = *m.first().ok_or(ProgramError::InvalidInstructionData)?;
            let qws = qws_id(m)?;
            if !registry.is_signer || registry.owner != &qws || registry_mint(&registry.try_borrow_data()?).is_none() { return Err(c(PIN_SIGNER)); }
            owned(key, program_id)?;
            let kd = key.try_borrow_data()?;
            key_shape(alg, &kd).map_err(c)?;
            let (addr, bump) = Pubkey::find_program_address(&[PIN_SEED, registry.key.as_ref()], program_id);
            if pin.key != &addr { return Err(c(BAD_KEY)); }
            if pin.owner == program_id { return Err(c(PIN_EXISTS)); }
            // Works even if someone sent lamports to the pin address first: top up, then allocate and assign.
            let need = Rent::get()?.minimum_balance(PIN_LEN).saturating_sub(pin.lamports());
            if need > 0 { invoke(&system_instruction::transfer(payer.key, pin.key, need), &[payer.clone(), pin.clone(), system.clone()])?; }
            let seeds: &[&[u8]] = &[PIN_SEED, registry.key.as_ref(), &[bump]];
            invoke_signed(&system_instruction::allocate(pin.key, PIN_LEN as u64), &[pin.clone(), system.clone()], &[seeds])?;
            invoke_signed(&system_instruction::assign(pin.key, program_id), &[pin.clone(), system.clone()], &[seeds])?;
            let mut p = pin.try_borrow_mut_data()?;
            p[0] = alg; p[1] = bump; p[2..].copy_from_slice(&key_hash(alg, &kd));
            msg!("QWS PQ-6: key pinned to registry {} (alg {})", registry.key, alg);
            Ok(())
        }
        0x23 => {
            use solana_program::sysvar::instructions as ix;
            let [key, sig, sysvar, registry, pin, ..] = accounts else { return Err(ProgramError::NotEnoughAccountKeys) };
            let alg = *m.first().ok_or(ProgramError::InvalidInstructionData)?;
            let qws = qws_id(m)?;
            owned(key, program_id)?; owned(sig, program_id)?;
            // the pin first: no signature work for a key that is not the registry's
            if pin.owner != program_id { return Err(c(BAD_KEY)); }
            {
                let pd = pin.try_borrow_data()?;
                let bump = *pd.get(1).ok_or(c(BAD_KEY))?;
                let addr = Pubkey::create_program_address(&[PIN_SEED, registry.key.as_ref(), &[bump]], program_id).map_err(|_| c(BAD_KEY))?;
                if pin.key != &addr { return Err(c(BAD_KEY)); }
                check_pin(&pd, alg, &key.try_borrow_data()?).map_err(c)?;
            }
            if registry.owner != &qws { return Err(c(BAD_DIGEST)); }
            let mint = registry_mint(&registry.try_borrow_data()?).ok_or(c(BAD_DIGEST))?;
            let count = { let d = sysvar.try_borrow_data()?; u16::from_le_bytes(d.get(0..2).ok_or(ProgramError::InvalidAccountData)?.try_into().unwrap()) };
            let mut all = alloc::vec::Vec::with_capacity(count as usize);
            for i in 0..count as usize {
                let x = ix::load_instruction_at_checked(i, sysvar)?;
                all.push((x.program_id.to_bytes(), x.accounts.first().map(|a| a.pubkey.to_bytes()), x.data));
            }
            let reg = registry.key.to_bytes();
            let (epoch, proofs) = collect_batch(all.iter().map(|(p, f, d)| (*p, *f, d.as_slice())), &qws.to_bytes(), &reg).map_err(c)?;
            let d = batch_digest(&qws.to_bytes(), &mint, &reg, epoch, &proofs);
            verify_seal(alg, &key.try_borrow_data()?, &sig.try_borrow_data()?, &d).map_err(c)?;
            msg!("QWS PQ-6: the pinned key (alg {}) seals the {} proofs this transaction records", alg, proofs.len());
            Ok(())
        }
        _ => Err(ProgramError::InvalidInstructionData),
    }
}
