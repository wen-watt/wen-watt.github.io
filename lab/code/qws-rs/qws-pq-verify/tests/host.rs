//! Host checks: real Falcon-512 and ML-DSA-44 signatures over a 32-byte batch digest verify with
//! the program's functions, fail on a changed message, and are written as fixtures for LiteSVM.
use qws_pq_verify::{verify_falcon512, verify_mldsa44};

fn digest() -> [u8; 32] { let mut d = [0u8; 32]; for (i, b) in d.iter_mut().enumerate() { *b = (i as u8).wrapping_mul(37) ^ 0x22; } d }

fn falcon() -> (Vec<u8>, Vec<u8>) {
    use fn_dsa::{sign_key_size, signature_size, vrfy_key_size, KeyPairGenerator, KeyPairGeneratorStandard, SigningKey, SigningKeyStandard, DOMAIN_NONE, FN_DSA_LOGN_512, HASH_ID_RAW};
    let mut rng = rand_core::OsRng;
    let mut kg = KeyPairGeneratorStandard::default();
    let mut sk = vec![0u8; sign_key_size(FN_DSA_LOGN_512)];
    let mut vk = vec![0u8; vrfy_key_size(FN_DSA_LOGN_512)];
    kg.keygen(FN_DSA_LOGN_512, &mut rng, &mut sk, &mut vk);
    let mut s = SigningKeyStandard::decode(&sk).unwrap();
    let mut sig = vec![0u8; signature_size(s.get_logn())];
    s.sign(&mut rng, &DOMAIN_NONE, &HASH_ID_RAW, &digest(), &mut sig);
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
    let j = serde_json::json!({
        "message": hex::encode(digest()),
        "falcon512": { "pk": hex::encode(&fvk), "sig": hex::encode(&fsig) },
        "mldsa44": { "pk": hex::encode(&mvk), "sig": hex::encode(&msig) }
    });
    std::fs::write(concat!(env!("CARGO_MANIFEST_DIR"), "/target/fixtures.json"), serde_json::to_string_pretty(&j).unwrap()).unwrap();
}
