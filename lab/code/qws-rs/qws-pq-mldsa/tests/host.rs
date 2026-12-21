//! PQ-5 host checks: a prepared key built polynomial by polynomial (as on chain) accepts an ML-DSA-44
//! signature over the QWS digest D and refuses every changed batch with 4; plus the devnet fixture.
use qws_pq_mldsa::{batch_digest, collect_batch, prepare_range, verify_prepared, BAD_DIGEST, BAD_PREPARED, PREPARED_LEN};

fn h32(s: &str) -> [u8; 32] { hex::decode(s).unwrap().try_into().unwrap() }
const EPOCH: u64 = 2027;
const K: usize = 17;
fn proofs(k: usize) -> Vec<[u8; 32]> { (0..k).map(|i| [i as u8 + 1; 32]).collect() }
fn ids() -> ([u8; 32], [u8; 32], [u8; 32]) { ([1; 32], [2; 32], [3; 32]) }

fn sign(d: &[u8; 32], seed: [u8; 32]) -> (Vec<u8>, Vec<u8>) {
    use ml_dsa::{ExpandedSigningKey, MlDsa44, B32};
    let ek = ExpandedSigningKey::<MlDsa44>::from_seed(&B32::from(seed));
    let sig = ek.sign_deterministic(d, &[]).unwrap();
    (ek.verifying_key().encode().to_vec(), sig.encode().to_vec())
}

/// Account-like, four-byte aligned storage.
fn store() -> Vec<u32> { vec![0u32; PREPARED_LEN / 4] }
fn bytes(v: &mut [u32]) -> &mut [u8] { unsafe { core::slice::from_raw_parts_mut(v.as_mut_ptr() as *mut u8, v.len() * 4) } }

fn prepared(pk: &[u8]) -> Vec<u32> {
    let mut s = store();
    // as the devnet script does it: four transactions of five polynomials each
    for (a, b) in [(0, 4), (5, 9), (10, 14), (15, 19)] { prepare_range(pk, bytes(&mut s), a, b).unwrap(); }
    s
}

#[test]
fn prepared_key_accepts_d_and_refuses_every_changed_batch() {
    let (q, m, r) = ids();
    let p = proofs(K);
    let d = batch_digest(&q, &m, &r, EPOCH, &p);
    let (pk, sig) = sign(&d, [9; 32]);
    let mut s = prepared(&pk);
    let pb = bytes(&mut s).to_vec();
    assert_eq!(verify_prepared(&pb, &sig, &d), Ok(()));
    let mut changed = p.clone(); changed[5][0] ^= 1;
    let mut swapped = p.clone(); swapped.swap(2, 3);
    let mut added = p.clone(); added.push([99; 32]);
    for (name, dd) in [
        ("one changed proof", batch_digest(&q, &m, &r, EPOCH, &changed)),
        ("two proofs swapped", batch_digest(&q, &m, &r, EPOCH, &swapped)),
        ("an 18th proof", batch_digest(&q, &m, &r, EPOCH, &added)),
        ("another epoch", batch_digest(&q, &m, &r, EPOCH + 1, &p)),
        ("another registry", batch_digest(&q, &m, &[4; 32], EPOCH, &p)),
    ] { assert_eq!(verify_prepared(&pb, &sig, &dd), Err(BAD_DIGEST), "{name}"); }
    // a signature by another key over the same D
    let (_, other_sig) = sign(&d, [10; 32]);
    assert_eq!(verify_prepared(&pb, &other_sig, &d), Err(BAD_DIGEST));
}

#[test]
fn half_prepared_key_does_not_verify_and_bad_ranges_are_refused() {
    let (q, m, r) = ids();
    let d = batch_digest(&q, &m, &r, EPOCH, &proofs(K));
    let (pk, sig) = sign(&d, [9; 32]);
    let mut s = store();
    prepare_range(&pk, bytes(&mut s), 0, 9).unwrap();
    assert_eq!(verify_prepared(&bytes(&mut s).to_vec(), &sig, &d), Err(BAD_DIGEST));
    assert_eq!(prepare_range(&pk, bytes(&mut s), 5, 20), Err(BAD_PREPARED));
    assert_eq!(prepare_range(&pk, bytes(&mut s), 6, 5), Err(BAD_PREPARED));
    assert_eq!(prepare_range(&pk[..100], bytes(&mut s), 0, 0), Err(BAD_PREPARED));
}

#[test]
fn collect_batch_reads_only_our_use_proofs() {
    let (q, _, r) = ids();
    let use_data = |p: &[u8; 32], e: u64| { let mut v = vec![1u8]; v.extend_from_slice(p); v.extend_from_slice(&e.to_le_bytes()); v };
    let ps = proofs(3);
    let datas: Vec<Vec<u8>> = ps.iter().map(|p| use_data(p, EPOCH)).collect();
    let mut ixs: Vec<([u8; 32], Option<[u8; 32]>, &[u8])> = vec![([9; 32], None, &[2u8, 0, 0][..])];
    for d in &datas { ixs.push((q, Some(r), d.as_slice())); }
    assert_eq!(collect_batch(ixs.clone(), &q, &r), Ok((EPOCH, ps.clone())));
    let mixed = use_data(&[7; 32], EPOCH + 1);
    ixs.push((q, Some(r), mixed.as_slice()));
    assert_eq!(collect_batch(ixs, &q, &r), Err(BAD_DIGEST));
}

/// Devnet fixture: a fresh random ML-DSA-44 key signs D of the 17 proofs once; the secret is dropped here.
/// QWS_PROGRAM=.. QWS_MINT=.. QWS_REG=.. cargo test --release devnet_fixture -- --ignored
#[test]
#[ignore]
fn devnet_fixture() {
    use rand_core::RngCore;
    let g = |k: &str| h32(&std::env::var(k).expect(k));
    let (qws, mint, reg) = (g("QWS_PROGRAM"), g("QWS_MINT"), g("QWS_REG"));
    let p = proofs(K);
    let d = batch_digest(&qws, &mint, &reg, EPOCH, &p);
    let mut seed = [0u8; 32]; rand_core::OsRng.fill_bytes(&mut seed);
    let (pk, sig) = sign(&d, seed);
    let mut s = prepared(&pk);
    assert_eq!(verify_prepared(&bytes(&mut s).to_vec(), &sig, &d), Ok(()));
    let j = serde_json::json!({ "pk": hex::encode(&pk), "sig": hex::encode(&sig), "k": K, "epoch": EPOCH, "digest": hex::encode(d) });
    std::fs::create_dir_all(concat!(env!("CARGO_MANIFEST_DIR"), "/target")).unwrap();
    std::fs::write(concat!(env!("CARGO_MANIFEST_DIR"), "/target/devnet-fixture.json"), serde_json::to_string_pretty(&j).unwrap()).unwrap();
}
