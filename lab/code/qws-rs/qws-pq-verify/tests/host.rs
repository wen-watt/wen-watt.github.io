//! Host checks: real Falcon-512 and ML-DSA-44 signatures over a 32-byte batch digest verify with
//! the program's functions, fail on a changed message, and are written as fixtures for LiteSVM.
use qws_pq_verify::{batch_digest, check_batch, verify_falcon512, verify_mldsa44, BAD_DIGEST};

fn digest() -> [u8; 32] { let mut d = [0u8; 32]; for (i, b) in d.iter_mut().enumerate() { *b = (i as u8).wrapping_mul(37) ^ 0x22; } d }

fn falcon() -> (Vec<u8>, Vec<u8>) { falcon_over(&digest()) }

fn falcon_over(msg: &[u8]) -> (Vec<u8>, Vec<u8>) {
    use fn_dsa::{sign_key_size, signature_size, vrfy_key_size, KeyPairGenerator, KeyPairGeneratorStandard, SigningKey, SigningKeyStandard, DOMAIN_NONE, FN_DSA_LOGN_512, HASH_ID_RAW};
    let mut rng = rand_core::OsRng;
    let mut kg = KeyPairGeneratorStandard::default();
    let mut sk = vec![0u8; sign_key_size(FN_DSA_LOGN_512)];
    let mut vk = vec![0u8; vrfy_key_size(FN_DSA_LOGN_512)];
    kg.keygen(FN_DSA_LOGN_512, &mut rng, &mut sk, &mut vk);
    let mut s = SigningKeyStandard::decode(&sk).unwrap();
    let mut sig = vec![0u8; signature_size(s.get_logn())];
    s.sign(&mut rng, &DOMAIN_NONE, &HASH_ID_RAW, msg, &mut sig);
    (vk, sig)
}

fn mldsa() -> (Vec<u8>, Vec<u8>) {
    use ml_dsa::{ExpandedSigningKey, MlDsa44, B32};
    let ek = ExpandedSigningKey::<MlDsa44>::from_seed(&B32::from([7u8; 32]));
    let sig = ek.sign_deterministic(&digest(), &[]).unwrap();
    (ek.verifying_key().encode().to_vec(), sig.encode().to_vec())
}

#[test]
fn falcon512_real_signature_verifies_and_sizes_match() {
    let (vk, sig) = falcon();
    assert_eq!(vk.len(), 897);
    assert!(sig.len() <= 666);
    assert_eq!(verify_falcon512(&vk, &sig, &digest()), Ok(true));
    let mut other = digest(); other[0] ^= 1;
    assert_eq!(verify_falcon512(&vk, &sig, &other), Ok(false));
}

#[test]
fn mldsa44_real_signature_verifies_and_sizes_match() {
    let (vk, sig) = mldsa();
    assert_eq!((vk.len(), sig.len()), (1312, 2420));
    assert_eq!(verify_mldsa44(&vk, &sig, &digest()), Ok(true));
    let mut other = digest(); other[31] ^= 1;
    assert_eq!(verify_mldsa44(&vk, &sig, &other), Ok(false));
}

#[test]
fn write_fixtures_for_litesvm() {
    let (fvk, fsig) = falcon();
    let (mvk, msig) = mldsa();
    let b = batch(49);
    let (bvk, bsig) = falcon_over(&d(&b));
    let j = serde_json::json!({
        "message": hex::encode(digest()),
        "falcon512": { "pk": hex::encode(&fvk), "sig": hex::encode(&fsig) },
        "mldsa44": { "pk": hex::encode(&mvk), "sig": hex::encode(&msig) },
        "pq1": { "pk": hex::encode(&bvk), "sig": hex::encode(&bsig), "body": hex::encode(body(&b)) }
    });
    std::fs::write(concat!(env!("CARGO_MANIFEST_DIR"), "/target/fixtures.json"), serde_json::to_string_pretty(&j).unwrap()).unwrap();
}

// ---- PQ-1: the signature must cover this exact batch ----
struct Batch { pid: [u8; 32], mint: [u8; 32], reg: [u8; 32], epoch: u64, proofs: Vec<[u8; 32]> }
fn batch(k: usize) -> Batch {
    Batch { pid: [1; 32], mint: [2; 32], reg: [3; 32], epoch: 7, proofs: (0..k).map(|i| [i as u8 + 10; 32]).collect() }
}
fn body(b: &Batch) -> Vec<u8> {
    let mut v = Vec::new();
    v.extend_from_slice(&b.pid); v.extend_from_slice(&b.mint); v.extend_from_slice(&b.reg);
    v.extend_from_slice(&b.epoch.to_le_bytes()); v.push(b.proofs.len() as u8);
    for p in &b.proofs { v.extend_from_slice(p); }
    v
}
fn d(b: &Batch) -> [u8; 32] { batch_digest(&b.pid, &b.mint, &b.reg, b.epoch, &b.proofs) }

#[test]
fn pq1_signature_over_the_batch_digest_is_accepted() {
    let b = batch(49);
    let (vk, sig) = falcon_over(&d(&b));
    assert_eq!(check_batch(&vk, &sig, &body(&b)), Ok(()));
}

#[test]
fn pq1_any_change_to_the_batch_is_refused_with_bad_digest() {
    let b = batch(49);
    let (vk, sig) = falcon_over(&d(&b));
    let mut c = batch(49); c.proofs[17][0] ^= 1;               // one proof changed
    assert_eq!(check_batch(&vk, &sig, &body(&c)), Err(BAD_DIGEST));
    let mut c = batch(49); c.proofs.swap(0, 1);                 // order changed
    assert_eq!(check_batch(&vk, &sig, &body(&c)), Err(BAD_DIGEST));
    let c = batch(48);                                          // one proof dropped
    assert_eq!(check_batch(&vk, &sig, &body(&c)), Err(BAD_DIGEST));
    let mut c = batch(49); c.reg[0] ^= 1;                       // moved to another registry
    assert_eq!(check_batch(&vk, &sig, &body(&c)), Err(BAD_DIGEST));
    let mut c = batch(49); c.mint[0] ^= 1;                      // another mint
    assert_eq!(check_batch(&vk, &sig, &body(&c)), Err(BAD_DIGEST));
    let mut c = batch(49); c.epoch += 1;                        // another epoch
    assert_eq!(check_batch(&vk, &sig, &body(&c)), Err(BAD_DIGEST));
    let mut c = batch(49); c.pid[0] ^= 1;                       // another program
    assert_eq!(check_batch(&vk, &sig, &body(&c)), Err(BAD_DIGEST));
    let mut v = body(&b); v.pop();                              // truncated body
    assert_eq!(check_batch(&vk, &sig, &v), Err(BAD_DIGEST));
}

#[test]
fn pq1_batch_body_for_49_proofs_is_the_size_the_overlay_assumes() {
    // 3 x 32 + 8 + 1 + 49 x 32 = 1,673 bytes of instruction data for the binding itself.
    assert_eq!(body(&batch(49)).len(), 1673);
}
