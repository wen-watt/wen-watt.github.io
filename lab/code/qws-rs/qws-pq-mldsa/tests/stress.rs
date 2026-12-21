//! S1 stress: one ML-DSA-44 seal over D of 17 proofs, then thousands of forged batches, keys and signatures.
//! Exactly one input is accepted: the signed batch. Everything else is refused, and a changed batch is refused with 4.
//! Run: cargo test --release --test stress -- --nocapture
use qws_pq_mldsa::{batch_digest, prepare_range, verify_prepared, BAD_DIGEST, PREPARED_LEN};

const EPOCH: u64 = 2027;
const K: usize = 17;

fn proofs() -> Vec<[u8; 32]> { (0..K).map(|i| [i as u8 + 1; 32]).collect() }
fn ids() -> ([u8; 32], [u8; 32], [u8; 32]) { ([1; 32], [2; 32], [3; 32]) }

fn sign(d: &[u8; 32], seed: [u8; 32]) -> (Vec<u8>, Vec<u8>) {
    use ml_dsa::{ExpandedSigningKey, MlDsa44, B32};
    let ek = ExpandedSigningKey::<MlDsa44>::from_seed(&B32::from(seed));
    let sig = ek.sign_deterministic(d, &[]).unwrap();
    (ek.verifying_key().encode().to_vec(), sig.encode().to_vec())
}

/// Four-byte aligned copy of the prepared key, as account data is.
struct Aligned(Vec<u32>);
impl Aligned {
    fn new() -> Self { Aligned(vec![0u32; PREPARED_LEN / 4]) }
    fn bytes(&mut self) -> &mut [u8] { unsafe { core::slice::from_raw_parts_mut(self.0.as_mut_ptr() as *mut u8, self.0.len() * 4) } }
    fn view(&self) -> &[u8] { unsafe { core::slice::from_raw_parts(self.0.as_ptr() as *const u8, self.0.len() * 4) } }
}

fn prepared(pk: &[u8]) -> Aligned {
    let mut a = Aligned::new();
    for (x, y) in [(0, 4), (5, 9), (10, 14), (15, 19)] { prepare_range(pk, a.bytes(), x, y).unwrap(); }
    a
}

/// Small deterministic generator, so every run forges the same batches.
struct XorShift(u64);
impl XorShift { fn next(&mut self) -> u64 { self.0 ^= self.0 << 13; self.0 ^= self.0 >> 7; self.0 ^= self.0 << 17; self.0 } }

#[test]
fn s1_only_the_signed_batch_passes() {
    let (q, m, r) = ids();
    let p = proofs();
    let d = batch_digest(&q, &m, &r, EPOCH, &p);
    let (pk, sig) = sign(&d, [9; 32]);
    let key = prepared(&pk);
    let pv = key.view();
    assert_eq!(verify_prepared(pv, &sig, &d), Ok(()), "the signed batch passes");
    let refuse = |b: &[[u8; 32]], e: u64, what: &str| {
        assert_eq!(verify_prepared(pv, &sig, &batch_digest(&q, &m, &r, e, b)), Err(BAD_DIGEST), "{what}");
    };
    let mut n = [0usize; 7];

    // 1. every single bit of every proof: 17 x 256 = 4,352 batches
    for i in 0..K { for bit in 0..256 {
        let mut b = p.clone(); b[i][bit / 8] ^= 1 << (bit % 8);
        refuse(&b, EPOCH, "one bit"); n[0] += 1;
    } }
    // 2. every pair of proofs swapped: 136 batches
    for i in 0..K { for j in i + 1..K {
        let mut b = p.clone(); b.swap(i, j); refuse(&b, EPOCH, "swap"); n[1] += 1;
    } }
    // 3. each proof dropped, each proof doubled, each foreign proof added: 51 batches
    for i in 0..K {
        let mut b = p.clone(); b.remove(i); refuse(&b, EPOCH, "dropped"); n[2] += 1;
        let mut b = p.clone(); b.insert(i, p[i]); refuse(&b, EPOCH, "doubled"); n[2] += 1;
        let mut b = p.clone(); b.insert(i, [200 + i as u8; 32]); refuse(&b, EPOCH, "added"); n[2] += 1;
    }
    // 4. the same 17 proofs under 200 other epochs
    for e in (1900..2100u64).chain([u64::MAX]).filter(|e| *e != EPOCH).take(200) { refuse(&p, e, "epoch"); n[3] += 1; }
    // 5. 2,000 random batches of 1 to 22 proofs
    let mut g = XorShift(0x5157_5350_4535);
    for _ in 0..2000 {
        let len = 1 + (g.next() % 22) as usize;
        let b: Vec<[u8; 32]> = (0..len).map(|_| { let mut x = [0u8; 32]; for c in x.chunks_mut(8) { c.copy_from_slice(&g.next().to_le_bytes()); } x }).collect();
        refuse(&b, EPOCH, "random"); n[4] += 1;
    }
    // 6. the signature with one bit changed, at every byte: 2,420 signatures (refused, never accepted)
    for i in 0..sig.len() {
        let mut s = sig.clone(); s[i] ^= 1;
        assert!(verify_prepared(pv, &s, &d).is_err(), "signature byte {i}"); n[5] += 1;
    }
    // 7. the prepared key with one bit changed in each of the 20 polynomials and in its hash: 21 keys
    for off in (0..20).map(|i| i * 1024 + 517).chain([PREPARED_LEN - 7]) {
        let mut bad = Aligned::new(); bad.bytes().copy_from_slice(pv); bad.bytes()[off] ^= 1;
        assert!(verify_prepared(bad.view(), &sig, &d).is_err(), "prepared key byte {off}"); n[6] += 1;
    }
    let total: usize = n.iter().sum();
    println!("S1: 1 accepted, {total} refused: bits {}, swaps {}, drop/double/add {}, epochs {}, random {}, signature bits {}, key bits {}",
        n[0], n[1], n[2], n[3], n[4], n[5], n[6]);
    assert_eq!(total, 4352 + 136 + 51 + 200 + 2000 + 2420 + 21);
}

#[test]
fn s1_other_keys_never_pass() {
    let (q, m, r) = ids();
    let d = batch_digest(&q, &m, &r, EPOCH, &proofs());
    let (pk, _) = sign(&d, [9; 32]);
    let key = prepared(&pk);
    // 64 other keys sign the very same D; the prepared key accepts none of them
    for s in 0..64u8 {
        let (_, other) = sign(&d, [s.wrapping_add(100); 32]);
        assert_eq!(verify_prepared(key.view(), &other, &d), Err(BAD_DIGEST), "key {s}");
    }
}
