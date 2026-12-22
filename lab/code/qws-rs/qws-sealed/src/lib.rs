//! QWS-007, version 2: one program keeps the registry and checks the seal.
//!
//! The rule: an entry is added to a registry only under a seal of that registry's own key, over exactly this batch,
//! for exactly this sender. In one registry each proof enters once, whoever sends it.
//!
//! Accounts (every account of this program begins with an 8-byte type; integers little-endian, fields packed):
//!   QWS7REG1  registry   8 capacity u32 | 12 length u32 | 16 mint 32 | 48 algorithm u8 | 49 key hash 32 | 81 epoch u64
//!                        | 89 entries, sorted, 32 bytes each. Size exactly 89 + 32 * capacity.
//!   QWS7KEY1  key        8 algorithm u8 | 9 ready u8 | 10 zeros 2 | 12 done u32 | 16 opener 32 | 48 raw key hash 32
//!                        | 80 prepared key (1,024 B Falcon-512, 20,544 B ML-DSA-44)
//!   QWS7RAW1  raw key    8 opener 32 | 40 raw ML-DSA-44 key (1,312 B)
//!   QWS7SIG1  signature  8 opener 32 | 40 signature (666 B Falcon-512, 2,420 B ML-DSA-44)
//!
//! Instructions (first byte):
//!   0 create   [capacity u32][epoch u64]   [0] registry (signer, writable, new), [1] mint, [2] ready key
//!   1 open     [kind u8]                   [0] account (signer, writable, new), [1] opener (signer)
//!              kind: 1 Falcon-512 key, 2 ML-DSA-44 key, 3 raw ML-DSA-44 key, 4 signature
//!   2 write    [offset u32][bytes]         [0] account (writable), [1] its opener (signer). Offsets count from the payload.
//!   3 prepare  [from u8][to u8]            [0] key (writable), [1] its opener (signer), [2] raw key (ML-DSA-44 only)
//!   4 record   [k u16][k * proof 32]       [0] registry (writable), [1] sender (signer), [2] key, [3] signature
//! Only `create` makes a registry and only `record` changes one. No instruction closes an account.
//! On Solana devnet, locked. No third-party security audit has been made.
extern crate alloc;
use alloc::vec::Vec;
use solana_falcon512::{Falcon512PreparedPubkey, Falcon512Signature, FALCON_512_PREPARED_PUBKEY_LEN, FALCON_512_SIGNATURE_LEN};
use solana_ml_dsa::ml_dsa_44::{PreparedPoly, PreparedVerifyingKey, Signature as MlDsaSignature, VerifyingKey};
use solana_program::{account_info::AccountInfo, entrypoint::ProgramResult, hash::hashv, log::sol_log_data, program_error::ProgramError, pubkey::Pubkey};

/// One range that no other QWS program uses.
pub mod code {
    pub const BAD_DIGEST: u32 = 0x50; // the seal does not verify over D2 of exactly this batch and sender
    pub const BAD_KEY: u32 = 0x51; // not the key of this registry
    pub const BAD_ALG: u32 = 0x52; // unknown algorithm or kind, or not the algorithm of this registry
    pub const BAD_PREPARED: u32 = 0x53; // the key is not ready, cannot be prepared this way, or is an ML-DSA-44 key and cannot be written
    pub const BAD_SIG: u32 = 0x54; // wrong size for this algorithm, or not an ML-DSA-44 signature encoding
    pub const BAD_OWNER: u32 = 0x55; // the account belongs to another program
    pub const BAD_TYPE: u32 = 0x56; // the account is of another type, or too short to have one
    pub const BAD_LENGTH: u32 = 0x57; // instruction data or account size is wrong
    pub const EMPTY: u32 = 0x58; // no proofs
    pub const DUPLICATE: u32 = 0x59; // one proof twice in this batch
    pub const REPLAY: u32 = 0x5A; // a proof is already in the registry
    pub const FULL: u32 = 0x5B; // no room for the whole batch
    pub const EXISTS: u32 = 0x5C; // the first eight bytes are not zero: the account is not new
    pub const SIGNER: u32 = 0x5D; // a required signature is missing, or the signer is not the opener
    pub const BAD_MINT: u32 = 0x5E; // not an initialized mint of a token program
    pub const UNKNOWN: u32 = 0x5F; // no such instruction, or no data at all
    pub const ALL: [u32; 16] = [BAD_DIGEST, BAD_KEY, BAD_ALG, BAD_PREPARED, BAD_SIG, BAD_OWNER, BAD_TYPE, BAD_LENGTH,
        EMPTY, DUPLICATE, REPLAY, FULL, EXISTS, SIGNER, BAD_MINT, UNKNOWN];
}
use code::*;

pub const REG: &[u8; 8] = b"QWS7REG1";
pub const KEY: &[u8; 8] = b"QWS7KEY1";
pub const RAW: &[u8; 8] = b"QWS7RAW1";
pub const SIG: &[u8; 8] = b"QWS7SIG1";
pub const REG_HEADER: usize = 89;
pub const KEY_HEADER: usize = 80;
pub const DATA_HEADER: usize = 40;
pub const FALCON: u8 = 1;
pub const MLDSA: u8 = 2;
pub const FALCON_KEY: usize = FALCON_512_PREPARED_PUBKEY_LEN; // 1,024
pub const FALCON_SIG: usize = FALCON_512_SIGNATURE_LEN; // 666
pub const MLDSA_KEY: usize = PreparedVerifyingKey::<false>::BYTE_LEN; // 20,544
pub const MLDSA_RAW: usize = 1312;
pub const MLDSA_SIG: usize = 2420;
pub const POLYS: usize = 20;
pub const POLY: usize = 1024;
const ALL_DONE: u32 = (1 << POLYS) - 1;
const TOKEN: Pubkey = solana_program::pubkey!("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
const TOKEN_2022: Pubkey = solana_program::pubkey!("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");

pub type Hash = [u8; 32];
fn arr<const N: usize>(d: &[u8], at: usize) -> [u8; N] { let mut a = [0; N]; a.copy_from_slice(&d[at..at + N]); a }

/// SHA-256(domain | algorithm | prepared key): what a registry pins.
pub fn key_hash(alg: u8, prepared: &[u8]) -> Hash { hashv(&[b"QWS-007/key/v0", &[alg], prepared]).to_bytes() }

/// What the seal covers.
pub fn digest(program: &Hash, mint: &Hash, registry: &Hash, alg: u8, sender: &Hash, epoch: u64, proofs: &[Hash]) -> Hash {
    let (a, e, k) = ([alg], epoch.to_le_bytes(), (proofs.len() as u16).to_le_bytes());
    let mut parts: Vec<&[u8]> = Vec::with_capacity(8 + proofs.len());
    parts.extend_from_slice(&[b"QWS-007/batch/v0", program, mint, registry, &a, sender, &e, &k]);
    for p in proofs { parts.push(p); }
    hashv(&parts).to_bytes()
}

/// One registry entry. The sender is left out, so one proof counts once for everyone in that registry.
pub fn entry(proof: &Hash, mint: &Hash, epoch: u64) -> Hash {
    let (e, l) = (epoch.to_le_bytes(), |n: usize| (n as u32).to_be_bytes());
    let dom: &[u8] = b"QWS-007/entry/v0";
    hashv(&[&l(dom.len()), dom, &l(32), proof, &l(32), mint, &l(8), &e]).to_bytes()
}

/// The proof an issuer records in the old registry to name the next one (a convention for readers, no instruction needs it).
/// `entries` are all other entries of the old registry once this one is recorded, sorted; an entry added later breaks the link.
pub fn next_proof(old: &Hash, new: &Hash, entries: &[u8]) -> Hash {
    let n = ((entries.len() / 32) as u32).to_le_bytes();
    hashv(&[b"QWS-007/next/v0", old, new, &n, entries]).to_bytes()
}

/// A registry seen as bytes.
pub struct Registry<'a>(&'a [u8]);
impl<'a> Registry<'a> {
    pub fn read(d: &'a [u8]) -> Result<Self, u32> {
        if d.len() < REG_HEADER || &d[..8] != REG { return Err(BAD_TYPE); }
        let r = Registry(d);
        if r.capacity() == 0 || d.len() != REG_HEADER + 32 * r.capacity() || r.len() > r.capacity() { return Err(BAD_LENGTH); }
        Ok(r)
    }
    pub fn capacity(&self) -> usize { u32::from_le_bytes(arr(self.0, 8)) as usize }
    pub fn len(&self) -> usize { u32::from_le_bytes(arr(self.0, 12)) as usize }
    pub fn is_empty(&self) -> bool { self.len() == 0 }
    pub fn mint(&self) -> Hash { arr(self.0, 16) }
    pub fn alg(&self) -> u8 { self.0[48] }
    pub fn key_hash(&self) -> Hash { arr(self.0, 49) }
    pub fn epoch(&self) -> u64 { u64::from_le_bytes(arr(self.0, 81)) }
    pub fn entries(&self) -> &'a [u8] { &self.0[REG_HEADER..REG_HEADER + 32 * self.len()] }
    pub fn contains(&self, e: &Hash) -> bool { place(self.entries(), e).is_ok() }
}

/// Where `e` stands in a sorted list of entries: `Ok` if it is there, otherwise `Err` of the place it would take.
fn place(list: &[u8], e: &Hash) -> Result<usize, usize> {
    let (mut lo, mut hi) = (0, list.len() / 32);
    while lo < hi {
        let mid = (lo + hi) / 2;
        match list[32 * mid..32 * mid + 32].cmp(&e[..]) {
            core::cmp::Ordering::Equal => return Ok(mid),
            core::cmp::Ordering::Less => lo = mid + 1,
            core::cmp::Ordering::Greater => hi = mid,
        }
    }
    Err(lo)
}

/// Put sorted new entries into the sorted registry, the largest first. Every old entry moves at most once, in one
/// block, straight to its final place. The caller has checked room and novelty.
fn merge(d: &mut [u8], new: &[Hash]) {
    let old = u32::from_le_bytes(arr(d, 12)) as usize;
    let (at, mut hi) = (|i: usize| REG_HEADER + 32 * i, old);
    for (j, e) in new.iter().enumerate().rev() {
        let lo = place(&d[at(0)..at(hi)], e).unwrap_or_else(|i| i);
        d.copy_within(at(lo)..at(hi), at(lo + j + 1));
        d[at(lo + j)..at(lo + j + 1)].copy_from_slice(e);
        hi = lo;
    }
    d[12..16].copy_from_slice(&((old + new.len()) as u32).to_le_bytes());
}

/// Ok only if the seal of `alg` covers `d` under this prepared key. `Err(BAD_SIG)`: the bytes are not a signature at all.
#[inline(never)]
fn verify_seal(alg: u8, key: &[u8], sig: &[u8], d: &Hash) -> Result<(), u32> {
    match alg {
        FALCON => {
            let k = Falcon512PreparedPubkey::<false>::try_from_slice(key).map_err(|_| BAD_PREPARED)?;
            let s = Falcon512Signature::try_from_slice(sig).map_err(|_| BAD_SIG)?;
            if s.verify_with_prepared(d, k) { Ok(()) } else { Err(BAD_DIGEST) }
        }
        MLDSA => {
            let k = PreparedVerifyingKey::<false>::ref_from_bytes(key).map_err(|_| BAD_PREPARED)?;
            let s = MlDsaSignature::ref_from_bytes(sig).map_err(|_| BAD_SIG)?;
            k.verify(d, s).map_err(|_| BAD_DIGEST)
        }
        _ => Err(BAD_ALG),
    }
}

#[inline(never)]
fn prepare_mldsa(raw: &[u8], out: &mut [u8], from: usize, to: usize, last: bool) -> Result<(), u32> {
    let key = VerifyingKey::<false>::ref_from_bytes(raw).map_err(|_| BAD_PREPARED)?;
    for i in from..=to {
        let mut poly = PreparedPoly::ZERO;
        key.prepare_poly_into(i, &mut poly).map_err(|_| BAD_PREPARED)?;
        out[i * POLY..(i + 1) * POLY].copy_from_slice(poly.as_bytes());
    }
    if last {
        out[PreparedVerifyingKey::<false>::PUBLIC_KEY_HASH_OFFSET..].copy_from_slice(&key.public_key_hash());
        PreparedVerifyingKey::<false>::ref_from_bytes(out).map_err(|_| BAD_PREPARED)?;
    }
    Ok(())
}

/// An initialized mint of SPL Token (82 bytes) or Token-2022 (82 bytes, or longer with account type 1 at byte 165;
/// 355 bytes is a multisig).
fn is_mint(owner: &Pubkey, d: &[u8]) -> bool {
    let shape = if owner == &TOKEN { d.len() == 82 }
        else if owner == &TOKEN_2022 { d.len() == 82 || (d.len() > 165 && d.len() != 355 && d[165] == 1) }
        else { false };
    shape && d[45] == 1
}

/// Owned by this program and of this type. A new account has eight zeros where the type will be.
fn typed(a: &AccountInfo, id: &Pubkey, t: &[u8; 8]) -> Result<(), u32> {
    if a.owner != id { return Err(BAD_OWNER); }
    let d = a.data.borrow();
    if d.len() < 8 || &d[..8] != t { return Err(BAD_TYPE); }
    Ok(())
}
fn fresh(a: &AccountInfo, id: &Pubkey) -> Result<(), u32> {
    if a.owner != id { return Err(BAD_OWNER); }
    if !a.is_signer { return Err(SIGNER); }
    let d = a.data.borrow();
    if d.len() < 8 { return Err(BAD_LENGTH); }
    if d[..8] != [0; 8] { return Err(EXISTS); }
    Ok(())
}
fn opened_by(d: &[u8], at: usize, who: &AccountInfo) -> Result<(), u32> {
    if !who.is_signer || d[at..at + 32] != who.key.to_bytes() { return Err(SIGNER); }
    Ok(())
}

#[cfg(not(feature = "no-entrypoint"))]
solana_program::entrypoint!(process_instruction);

pub fn process_instruction(id: &Pubkey, accounts: &[AccountInfo], data: &[u8]) -> ProgramResult {
    let (&tag, m) = data.split_first().ok_or(ProgramError::Custom(UNKNOWN))?;
    match tag {
        0 => create(id, accounts, m),
        1 => open(id, accounts, m),
        2 => write(id, accounts, m),
        3 => prepare(id, accounts, m),
        4 => record(id, accounts, m),
        _ => Err(UNKNOWN),
    }.map_err(ProgramError::Custom)
}

fn create(id: &Pubkey, accounts: &[AccountInfo], m: &[u8]) -> Result<(), u32> {
    let [reg, mint, key, ..] = accounts else { return Err(BAD_LENGTH) };
    if m.len() != 12 { return Err(BAD_LENGTH); }
    fresh(reg, id)?;
    typed(key, id, KEY)?;
    if !is_mint(mint.owner, &mint.data.borrow()) { return Err(BAD_MINT); }
    let capacity = u32::from_le_bytes(arr(m, 0)) as usize;
    let mut d = reg.data.borrow_mut();
    if capacity == 0 || d.len() != REG_HEADER + 32 * capacity { return Err(BAD_LENGTH); }
    let k = key.data.borrow();
    if k[9] != 1 { return Err(BAD_PREPARED); }
    d[..8].copy_from_slice(REG);
    d[8..12].copy_from_slice(&m[..4]);
    d[12..16].fill(0);
    d[16..48].copy_from_slice(&mint.key.to_bytes());
    d[48] = k[8];
    d[49..81].copy_from_slice(&key_hash(k[8], &k[KEY_HEADER..]));
    d[81..89].copy_from_slice(&m[4..12]);
    Ok(())
}

fn open(id: &Pubkey, accounts: &[AccountInfo], m: &[u8]) -> Result<(), u32> {
    let [a, opener, ..] = accounts else { return Err(BAD_LENGTH) };
    let [kind] = m else { return Err(BAD_LENGTH) };
    fresh(a, id)?;
    if !opener.is_signer { return Err(SIGNER); }
    let mut d = a.data.borrow_mut();
    let (t, at, fits) = match kind {
        1 => (KEY, 16, d.len() == KEY_HEADER + FALCON_KEY),
        2 => (KEY, 16, d.len() == KEY_HEADER + MLDSA_KEY),
        3 => (RAW, 8, d.len() == DATA_HEADER + MLDSA_RAW),
        4 => (SIG, 8, d.len() == DATA_HEADER + FALCON_SIG || d.len() == DATA_HEADER + MLDSA_SIG),
        _ => return Err(BAD_ALG),
    };
    if !fits { return Err(BAD_LENGTH); }
    d[..8].copy_from_slice(t);
    if t == KEY { d[8] = *kind; }
    d[at..at + 32].copy_from_slice(&opener.key.to_bytes());
    Ok(())
}

fn write(id: &Pubkey, accounts: &[AccountInfo], m: &[u8]) -> Result<(), u32> {
    let [a, opener, ..] = accounts else { return Err(BAD_LENGTH) };
    if a.owner != id { return Err(BAD_OWNER); }
    if m.len() < 5 { return Err(BAD_LENGTH); }
    let mut d = a.data.borrow_mut();
    if d.len() < 8 { return Err(BAD_TYPE); }
    // A registry, an ML-DSA-44 key and an account without a type stop here.
    let (at, header) = match &d[..8] {
        t if t == RAW || t == SIG => (8, DATA_HEADER),
        t if t == KEY && d[8] == FALCON => (16, KEY_HEADER),
        t if t == KEY => return Err(BAD_PREPARED),
        _ => return Err(BAD_TYPE),
    };
    opened_by(&d, at, opener)?;
    let from = header.checked_add(u32::from_le_bytes(arr(m, 0)) as usize).ok_or(BAD_LENGTH)?;
    let to = from.checked_add(m.len() - 4).ok_or(BAD_LENGTH)?;
    if to > d.len() { return Err(BAD_LENGTH); }
    if header == KEY_HEADER { d[9] = 0; } // a changed key is not ready until it is prepared again
    d[from..to].copy_from_slice(&m[4..]);
    Ok(())
}

fn prepare(id: &Pubkey, accounts: &[AccountInfo], m: &[u8]) -> Result<(), u32> {
    let [key, opener, rest @ ..] = accounts else { return Err(BAD_LENGTH) };
    typed(key, id, KEY)?;
    let mut d = key.data.borrow_mut();
    opened_by(&d, 16, opener)?;
    if d[8] == FALCON {
        if !m.is_empty() { return Err(BAD_LENGTH); }
        Falcon512PreparedPubkey::<false>::try_from_slice(&d[KEY_HEADER..]).map_err(|_| BAD_PREPARED)?;
        d[9] = 1;
        return Ok(());
    }
    let ([from, to], [raw, ..]) = (m, rest) else { return Err(BAD_LENGTH) };
    let (from, to) = (*from as usize, *to as usize);
    if from > to || to >= POLYS { return Err(BAD_LENGTH); }
    if raw.key == key.key { return Err(BAD_TYPE); } // one account in both places: it is borrowed already
    typed(raw, id, RAW)?;
    let r = raw.data.borrow();
    let rh = hashv(&[&r[DATA_HEADER..]]).to_bytes();
    let mut done = u32::from_le_bytes(arr(&d, 12));
    // All twenty polynomials come from one raw key, and a ready key is not prepared again.
    if d[9] == 1 || (done != 0 && arr::<32>(&d, 48) != rh) { return Err(BAD_PREPARED); }
    for i in from..=to { done |= 1 << i; }
    let last = done == ALL_DONE;
    prepare_mldsa(&r[DATA_HEADER..], &mut d[KEY_HEADER..], from, to, last)?;
    d[48..80].copy_from_slice(&rh);
    d[12..16].copy_from_slice(&done.to_le_bytes());
    d[9] = last as u8;
    Ok(())
}

fn record(id: &Pubkey, accounts: &[AccountInfo], m: &[u8]) -> Result<(), u32> {
    let [reg, sender, key, sig, ..] = accounts else { return Err(BAD_LENGTH) };
    // 1. types and owners
    typed(reg, id, REG)?; typed(key, id, KEY)?; typed(sig, id, SIG)?;
    // 2. the sender signed
    if !sender.is_signer { return Err(SIGNER); }
    let (new, d2, len) = {
        let d = reg.data.borrow(); let r = Registry::read(&d)?;
        // 3. the key of this registry
        let k = key.data.borrow();
        if k[8] != r.alg() { return Err(BAD_ALG); }
        if key_hash(k[8], &k[KEY_HEADER..]) != r.key_hash() { return Err(BAD_KEY); }
        // 4. exactly k proofs, at least one
        if m.len() < 2 { return Err(BAD_LENGTH); }
        let n = u16::from_le_bytes(arr(m, 0)) as usize;
        if m.len() != 2 + 32 * n { return Err(BAD_LENGTH); }
        if n == 0 { return Err(EMPTY); }
        let proofs: Vec<Hash> = m[2..].chunks_exact(32).map(|p| arr(p, 0)).collect();
        // 5. no proof twice in the batch: equal proofs give equal entries, and entries are compared
        let (mint, epoch) = (r.mint(), r.epoch());
        let mut new: Vec<Hash> = proofs.iter().map(|p| entry(p, &mint, epoch)).collect();
        new.sort_unstable();
        if new.windows(2).any(|w| w[0] == w[1]) { return Err(DUPLICATE); }
        // 6. none of them is in the registry
        if new.iter().any(|e| r.contains(e)) { return Err(REPLAY); }
        // 7. room for all of them
        if r.len() + n > r.capacity() { return Err(FULL); }
        // 8. the seal over exactly this batch, for exactly this sender
        let d2 = digest(&id.to_bytes(), &mint, &reg.key.to_bytes(), r.alg(), &sender.key.to_bytes(), epoch, &proofs);
        verify_seal(r.alg(), &k[KEY_HEADER..], &sig.data.borrow()[DATA_HEADER..], &d2)?;
        (new, d2, (r.len() + n) as u32)
    };
    // 9. all entries at once; then one line for indexers, which no rule depends on
    merge(&mut reg.data.borrow_mut(), &new);
    sol_log_data(&[b"QWS7REC1", &reg.key.to_bytes(), &sender.key.to_bytes(), &(new.len() as u16).to_le_bytes(), &len.to_le_bytes(), &d2]);
    Ok(())
}
