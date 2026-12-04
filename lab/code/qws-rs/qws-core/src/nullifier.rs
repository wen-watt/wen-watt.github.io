//! QWS-001: a one-time proof is used once. Its "passport of iteration" is a nullifier.
//!
//! The registry lives in a byte buffer (an account's data on Solana):
//! `"QWS1" | capacity u32 | len u32 | mint [32] | entries [32] * capacity` (entries kept sorted).
//! Exact set, binary search: no false positives, never evicts.
use sha2::{Digest, Sha256};

pub const DOMAIN: &[u8] = b"QWS-001/nullifier/v0";
pub const MAGIC: &[u8; 4] = b"QWS1";
pub const HEADER: usize = 4 + 4 + 4 + 32;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum NullifierError {
    /// This proof was already used.
    Replay,
    /// The registry is full: open a new epoch, never evict.
    Full,
    /// Capacity must be at least 1.
    ZeroCapacity,
    /// Buffer is too small or not a registry.
    BadLayout,
    /// Already initialized.
    AlreadyInitialized,
}

/// Bytes needed for a registry of `capacity` entries.
pub const fn space(capacity: u32) -> usize {
    HEADER + 32 * capacity as usize
}

/// nullifier = SHA-256 of length-prefixed fields, domain-separated.
/// `proof` is the commitment of one transfer (destination, amount, and anything else it binds).
/// Bound also to the sender, the mint and the epoch, so it cannot be reused elsewhere,
/// while the same sender gets a fresh nullifier for every new transfer.
pub fn nullifier(proof: &[u8], sender: &[u8; 32], mint: &[u8; 32], epoch: u64) -> [u8; 32] {
    nullifier_with(proof, sender, mint, epoch, |parts| {
        let mut h = Sha256::new();
        for p in parts {
            h.update(p);
        }
        h.finalize().into()
    })
}

/// The same nullifier, with the SHA-256 supplied by the caller. On Solana the program passes the
/// runtime's SHA-256 system call (`solana_program::hash::hashv`), which costs far fewer compute units
/// than hashing in software; the bytes hashed, and so the result, are identical.
pub fn nullifier_with(proof: &[u8], sender: &[u8; 32], mint: &[u8; 32], epoch: u64, sha256: impl FnOnce(&[&[u8]]) -> [u8; 32]) -> [u8; 32] {
    let epoch_bytes = epoch.to_le_bytes();
    let fields: [&[u8]; 5] = [DOMAIN, proof, sender.as_slice(), mint.as_slice(), epoch_bytes.as_slice()];
    let lens = fields.map(|f| (f.len() as u32).to_be_bytes());
    let parts: [&[u8]; 10] = [&lens[0], fields[0], &lens[1], fields[1], &lens[2], fields[2], &lens[3], fields[3], &lens[4], fields[4]];
    sha256(&parts)
}

fn rd_u32(d: &[u8], at: usize) -> u32 {
    u32::from_le_bytes([d[at], d[at + 1], d[at + 2], d[at + 3]])
}
fn wr_u32(d: &mut [u8], at: usize, v: u32) {
    d[at..at + 4].copy_from_slice(&v.to_le_bytes());
}

pub fn init(data: &mut [u8], mint: &[u8; 32], capacity: u32) -> Result<(), NullifierError> {
    if capacity == 0 {
        return Err(NullifierError::ZeroCapacity);
    }
    if data.len() != space(capacity) {
        return Err(NullifierError::BadLayout);
    }
    if &data[0..4] == MAGIC {
        return Err(NullifierError::AlreadyInitialized);
    }
    data[0..4].copy_from_slice(MAGIC);
    wr_u32(data, 4, capacity);
    wr_u32(data, 8, 0);
    data[12..44].copy_from_slice(mint);
    Ok(())
}

pub struct Registry<'a> {
    data: &'a mut [u8],
}

impl<'a> Registry<'a> {
    pub fn load(data: &'a mut [u8]) -> Result<Self, NullifierError> {
        if data.len() < HEADER || &data[0..4] != MAGIC {
            return Err(NullifierError::BadLayout);
        }
        let cap = rd_u32(data, 4);
        if data.len() != space(cap) || rd_u32(data, 8) > cap {
            return Err(NullifierError::BadLayout);
        }
        Ok(Self { data })
    }
    pub fn capacity(&self) -> u32 {
        rd_u32(self.data, 4)
    }
    pub fn len(&self) -> u32 {
        rd_u32(self.data, 8)
    }
    pub fn is_empty(&self) -> bool {
        self.len() == 0
    }
    pub fn mint(&self) -> [u8; 32] {
        let mut m = [0u8; 32];
        m.copy_from_slice(&self.data[12..44]);
        m
    }
    fn entry(&self, i: usize) -> &[u8] {
        &self.data[HEADER + 32 * i..HEADER + 32 * (i + 1)]
    }
    fn search(&self, n: &[u8; 32]) -> Result<usize, usize> {
        let (mut lo, mut hi) = (0usize, self.len() as usize);
        while lo < hi {
            let mid = (lo + hi) / 2;
            match self.entry(mid).cmp(n.as_slice()) {
                core::cmp::Ordering::Less => lo = mid + 1,
                core::cmp::Ordering::Greater => hi = mid,
                core::cmp::Ordering::Equal => return Ok(mid),
            }
        }
        Err(lo)
    }
    pub fn contains(&self, n: &[u8; 32]) -> bool {
        self.search(n).is_ok()
    }
    /// Record a nullifier once. Replay and a full registry are refused; nothing is evicted.
    pub fn consume(&mut self, n: &[u8; 32]) -> Result<(), NullifierError> {
        let at = match self.search(n) {
            Ok(_) => return Err(NullifierError::Replay),
            Err(at) => at,
        };
        let len = self.len() as usize;
        if len as u32 >= self.capacity() {
            return Err(NullifierError::Full);
        }
        // shift the tail one slot right to keep the entries sorted
        let start = HEADER + 32 * at;
        let end = HEADER + 32 * len;
        self.data.copy_within(start..end, start + 32);
        self.data[start..start + 32].copy_from_slice(n);
        wr_u32(self.data, 8, len as u32 + 1);
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    extern crate std;
    use super::*;
    use std::vec;

    const MINT: [u8; 32] = [7u8; 32];
    const ALICE: [u8; 32] = [1u8; 32];
    const BOB: [u8; 32] = [2u8; 32];

    fn fresh(cap: u32) -> std::vec::Vec<u8> {
        let mut d = vec![0u8; space(cap)];
        init(&mut d, &MINT, cap).unwrap();
        d
    }

    #[test]
    fn a_proof_is_used_once() {
        let mut d = fresh(4);
        let mut r = Registry::load(&mut d).unwrap();
        let n = nullifier(b"proof-1", &ALICE, &MINT, 805);
        assert_eq!(r.consume(&n), Ok(()));
        assert_eq!(r.consume(&n), Err(NullifierError::Replay));
        assert_eq!(r.len(), 1);
    }

    #[test]
    fn bound_to_sender_mint_epoch_and_length_prefixed() {
        let n = nullifier(b"p", &ALICE, &MINT, 1);
        assert_ne!(n, nullifier(b"p", &BOB, &MINT, 1));
        assert_ne!(n, nullifier(b"p", &ALICE, &[8u8; 32], 1));
        assert_ne!(n, nullifier(b"p", &ALICE, &MINT, 2));
        assert_ne!(nullifier(b"ab", &ALICE, &MINT, 1), nullifier(b"a", &ALICE, &MINT, 1));
    }

    #[test]
    fn one_signer_can_make_many_transfers_each_with_its_own_passport() {
        // `proof` is the commitment of one transfer (it carries destination and amount),
        // so the same signer gets a new nullifier for every new transfer.
        let mut d = fresh(8);
        let mut r = Registry::load(&mut d).unwrap();
        for t in 0..8u8 {
            assert_eq!(r.consume(&nullifier(&[t; 32], &ALICE, &MINT, 805)), Ok(()));
        }
    }

    #[test]
    fn capacity_is_required_and_layout_checked() {
        let mut d = vec![0u8; space(0)];
        assert_eq!(init(&mut d, &MINT, 0), Err(NullifierError::ZeroCapacity));
        let mut small = vec![0u8; space(3) - 1];
        assert_eq!(init(&mut small, &MINT, 3), Err(NullifierError::BadLayout));
        let mut d = fresh(2);
        assert_eq!(init(&mut d, &MINT, 2), Err(NullifierError::AlreadyInitialized));
        let mut junk = vec![9u8; space(2)];
        assert!(Registry::load(&mut junk).is_err());
    }

    #[test]
    fn full_registry_refuses_and_never_evicts() {
        let mut d = fresh(2);
        let mut r = Registry::load(&mut d).unwrap();
        let a = nullifier(b"a", &ALICE, &MINT, 1);
        let b = nullifier(b"b", &ALICE, &MINT, 1);
        let c = nullifier(b"c", &ALICE, &MINT, 1);
        r.consume(&a).unwrap();
        r.consume(&b).unwrap();
        assert_eq!(r.consume(&c), Err(NullifierError::Full));
        assert_eq!(r.consume(&a), Err(NullifierError::Replay));
        assert!(r.contains(&a) && r.contains(&b) && !r.contains(&c));
    }

    #[test]
    fn stays_sorted_under_many_inserts() {
        let mut d = fresh(64);
        let mut r = Registry::load(&mut d).unwrap();
        for i in 0..64u8 {
            r.consume(&nullifier(&[i], &ALICE, &MINT, 9)).unwrap();
        }
        for i in 0..64u8 {
            assert!(r.contains(&nullifier(&[i], &ALICE, &MINT, 9)));
        }
        for i in 1..64usize {
            assert!(r.entry(i - 1) < r.entry(i));
        }
    }
}
