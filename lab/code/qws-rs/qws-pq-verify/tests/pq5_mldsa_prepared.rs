//! PQ-5 path A, step P5.2: the same ML-DSA-44 key and signature over a QWS batch digest D,
//! checked by Blueshift's solana-ml-dsa (MIT) with a prepared key held in account-sized memory.
//! The prepared key replaces on-stack matrix expansion, the cause of our stack overflow.
//! Credit: https://github.com/blueshift-gg/solana-ml-dsa (MIT, Copyright (c) 2026 Blueshift Labs Limited).
use qws_pq_verify::verify_mldsa44;
use solana_ml_dsa::ml_dsa_44::{PreparedVerifyingKey, Signature, VerifyingKey};

fn digest() -> [u8; 32] { let mut d = [0u8; 32]; for (i, b) in d.iter_mut().enumerate() { *b = (i as u8).wrapping_mul(37) ^ 0x22; } d }

fn mldsa() -> (Vec<u8>, Vec<u8>) {
    use ml_dsa::{ExpandedSigningKey, MlDsa44, B32};
    let ek = ExpandedSigningKey::<MlDsa44>::from_seed(&B32::from([7u8; 32]));
    let sig = ek.sign_deterministic(&digest(), &[]).unwrap();
    (ek.verifying_key().encode().to_vec(), sig.encode().to_vec())
}

/// Account-like storage: 20,544 bytes, four-byte aligned, as an on-chain account would hold it.
fn prepared_storage() -> Vec<u32> { vec![0u32; PreparedVerifyingKey::<false>::BYTE_LEN / 4] }

fn as_bytes_mut(v: &mut [u32]) -> &mut [u8] { unsafe { core::slice::from_raw_parts_mut(v.as_mut_ptr() as *mut u8, v.len() * 4) } }

#[test]
fn sizes_match_fips204_and_the_prepared_layout() {
    let (vk, sig) = mldsa();
    assert_eq!(vk.len(), VerifyingKey::<false>::BYTE_LEN);
    assert_eq!(sig.len(), Signature::BYTE_LEN);
    assert_eq!(PreparedVerifyingKey::<false>::BYTE_LEN, 20_544);
}

#[test]
fn compact_key_accepts_our_signature_over_d_and_refuses_a_changed_d() {
    let (vk, sig) = mldsa();
    let key = VerifyingKey::<false>::ref_from_bytes(&vk).unwrap();
    let s = Signature::ref_from_bytes(&sig).unwrap();
    assert!(key.verify(&digest(), s).is_ok());
    let mut other = digest(); other[0] ^= 1;
    assert!(key.verify(&other, s).is_err());
    // Same verdicts as the verifier already in qws-pq-verify (RustCrypto ml-dsa).
    assert_eq!(verify_mldsa44(&vk, &sig, &digest()), Ok(true));
    assert_eq!(verify_mldsa44(&vk, &sig, &other), Ok(false));
}

#[test]
fn prepared_key_in_account_memory_accepts_d_and_refuses_every_forgery() {
    let (vk, sig) = mldsa();
    let mut store = prepared_storage();
    {
        let p = PreparedVerifyingKey::<false>::mut_from_bytes(as_bytes_mut(&mut store)).unwrap();
        VerifyingKey::<false>::ref_from_bytes(&vk).unwrap().prepare_into(p);
    }
    let p = PreparedVerifyingKey::<false>::ref_from_bytes(as_bytes_mut(&mut store)).unwrap();
    let s = Signature::ref_from_bytes(&sig).unwrap();
    assert!(p.verify(&digest(), s).is_ok(), "signed D must pass");
    // One changed bit in D, as one changed proof would cause: refused.
    for i in [0usize, 15, 31] { let mut d = digest(); d[i] ^= 0x01; assert!(p.verify(&d, s).is_err()); }
    // One changed bit in the signature: refused.
    let mut bad = sig.clone(); bad[100] ^= 0x01;
    assert!(p.verify(&digest(), Signature::ref_from_bytes(&bad).unwrap()).is_err());
    // The prepared key carries the hash of the public key it came from: the binding to bind on chain.
    assert_eq!(p.public_key_hash(), &VerifyingKey::<false>::ref_from_bytes(&vk).unwrap().public_key_hash());
}

#[test]
fn prepared_key_built_one_polynomial_at_a_time_equals_the_whole() {
    use solana_ml_dsa::ml_dsa_44::PreparedPoly;
    let (vk, _) = mldsa();
    let key = VerifyingKey::<false>::ref_from_bytes(&vk).unwrap();
    let whole = key.prepare();
    let mut parts = prepared_storage();
    let bytes = as_bytes_mut(&mut parts);
    for i in 0..20 {
        let mut poly = PreparedPoly::ZERO;
        key.prepare_poly_into(i, &mut poly).unwrap();
        bytes[i * 1024..(i + 1) * 1024].copy_from_slice(poly.as_bytes());
    }
    let off = PreparedVerifyingKey::<false>::PUBLIC_KEY_HASH_OFFSET;
    bytes[off..].copy_from_slice(&key.public_key_hash());
    assert_eq!(&bytes[..], &whole.as_bytes()[..]);
}
