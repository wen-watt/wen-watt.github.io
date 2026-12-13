//! Host checks: real Falcon-512 and ML-DSA-44 signatures over a 32-byte batch digest verify with
//! the program's functions, fail on a changed message, and are written as fixtures for LiteSVM.
use qws_pq_verify::{batch_digest, check_batch, collect_batch, check_collected, registry_mint, verify_falcon512, verify_mldsa44, BAD_DIGEST};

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
    let (p2vk, p2sig) = falcon_over(&pq2_d(&pq2_proofs(49)));
    let j = serde_json::json!({
        "message": hex::encode(digest()),
        "falcon512": { "pk": hex::encode(&fvk), "sig": hex::encode(&fsig) },
        "mldsa44": { "pk": hex::encode(&mvk), "sig": hex::encode(&msig) },
        "pq1": { "pk": hex::encode(&bvk), "sig": hex::encode(&bsig), "body": hex::encode(body(&b)) },
        "pq2": { "pk": hex::encode(&p2vk), "sig": hex::encode(&p2sig), "k": 49, "epoch": PQ2_EPOCH }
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

// ---- PQ-2: the batch is read from the UseProof instructions of the same transaction ----
// Keys of the LiteSVM run (Keypair.fromSeed of 32 bytes equal to 220, 150, 160): QWS-001 program, mint, registry.
fn h32(s: &str) -> [u8; 32] { hex::decode(s).unwrap().try_into().unwrap() }
fn pq2_qws() -> [u8; 32] { h32("e1902ba63dc9495dfc176b80424a63b17e585b6713b583fb2066cc40046a54c4") }
fn pq2_mint() -> [u8; 32] { h32("7dbebbdfb06cb2aefd5d856b69c37426a7abc2530e7dc876e2d80853c6fe29d6") }
fn pq2_reg() -> [u8; 32] { h32("b533d8ad9fcfbdde0b481c1b334ddc3c53412fd614564e7e5afd020368d382c3") }
const PQ2_EPOCH: u64 = 805;
fn pq2_proofs(k: usize) -> Vec<[u8; 32]> { (0..k).map(|i| [i as u8 + 1; 32]).collect() }
fn pq2_d(p: &[[u8; 32]]) -> [u8; 32] { batch_digest(&pq2_qws(), &pq2_mint(), &pq2_reg(), PQ2_EPOCH, p) }
fn use_data(p: &[u8; 32], e: u64) -> Vec<u8> { let mut v = vec![1u8]; v.extend_from_slice(p); v.extend_from_slice(&e.to_le_bytes()); v }

#[test]
fn pq2_batch_is_collected_from_the_transaction_and_verified() {
    let proofs = pq2_proofs(49);
    let (vk, sig) = falcon_over(&pq2_d(&proofs));
    let datas: Vec<Vec<u8>> = proofs.iter().map(|p| use_data(p, PQ2_EPOCH)).collect();
    // compute-budget and a foreign instruction around the batch are ignored
    let mut ixs: Vec<([u8; 32], Option<[u8; 32]>, &[u8])> = vec![([9; 32], None, &[2u8, 0, 0][..])];
    for d in &datas { ixs.push((pq2_qws(), Some(pq2_reg()), d.as_slice())); }
    ixs.push(([7; 32], Some(pq2_reg()), &datas[0][..]));          // same bytes, another program: ignored
    let (e, got) = collect_batch(ixs.clone(), &pq2_qws(), &pq2_reg()).unwrap();
    assert_eq!((e, got.len()), (PQ2_EPOCH, 49));
    assert_eq!(check_collected(&vk, &sig, &pq2_qws(), &pq2_mint(), &pq2_reg(), e, &got), Ok(()));
}

#[test]
fn pq2_anything_not_signed_is_refused() {
    let proofs = pq2_proofs(49);
    let (vk, sig) = falcon_over(&pq2_d(&proofs));
    let run = |datas: &Vec<Vec<u8>>| {
        let ixs: Vec<_> = datas.iter().map(|d| (pq2_qws(), Some(pq2_reg()), d.as_slice())).collect();
        collect_batch(ixs, &pq2_qws(), &pq2_reg()).and_then(|(e, p)| check_collected(&vk, &sig, &pq2_qws(), &pq2_mint(), &pq2_reg(), e, &p))
    };
    let base: Vec<Vec<u8>> = proofs.iter().map(|p| use_data(p, PQ2_EPOCH)).collect();
    let mut x = base.clone(); x.push(use_data(&[200; 32], PQ2_EPOCH));   // a 50th proof slipped in
    assert_eq!(run(&x), Err(BAD_DIGEST));
    let mut x = base.clone(); x.pop();                                   // one dropped
    assert_eq!(run(&x), Err(BAD_DIGEST));
    let mut x = base.clone(); x.swap(3, 4);                              // order changed
    assert_eq!(run(&x), Err(BAD_DIGEST));
    let mut x = base.clone(); x[10][5] ^= 1;                             // one proof changed
    assert_eq!(run(&x), Err(BAD_DIGEST));
    let mut x = base.clone(); x[20] = use_data(&proofs[20], PQ2_EPOCH + 1); // mixed epochs
    assert_eq!(run(&x), Err(BAD_DIGEST));
    assert_eq!(run(&vec![]), Err(BAD_DIGEST));                           // nothing to sign
    let mut x = base.clone(); x[0].push(0);                              // malformed UseProof
    assert_eq!(run(&x), Err(BAD_DIGEST));
}

#[test]
fn pq2_mint_is_read_from_the_registry_header() {
    let mut r = vec![0u8; 44 + 32 * 64];
    r[0..4].copy_from_slice(b"QWS1"); r[12..44].copy_from_slice(&pq2_mint());
    assert_eq!(registry_mint(&r), Some(pq2_mint()));
    r[0] = b'X';
    assert_eq!(registry_mint(&r), None);
}

// ---- PQ-3: devnet fixture. Signs D for the real devnet program, mint and registry given in the environment
// (hex), for the 17 proofs that fit a 1,232-byte transaction. Run on the keeper machine only:
//   QWS_PROGRAM=.. QWS_MINT=.. QWS_REG=.. cargo test --release devnet_fixture -- --ignored
// The Falcon secret key is generated, used once and dropped; it never leaves the process.
pub const PQ3_K: usize = 17;
#[test]
#[ignore]
fn devnet_fixture() {
    let g = |k: &str| h32(&std::env::var(k).expect(k));
    let (qws, mint, reg) = (g("QWS_PROGRAM"), g("QWS_MINT"), g("QWS_REG"));
    let proofs = pq2_proofs(PQ3_K);
    let d = batch_digest(&qws, &mint, &reg, PQ2_EPOCH, &proofs);
    let (vk, sig) = falcon_over(&d);
    assert_eq!(verify_falcon512(&vk, &sig, &d), Ok(true));
    let j = serde_json::json!({ "pk": hex::encode(&vk), "sig": hex::encode(&sig), "k": PQ3_K, "epoch": PQ2_EPOCH, "digest": hex::encode(d) });
    std::fs::write(concat!(env!("CARGO_MANIFEST_DIR"), "/target/devnet-fixture.json"), serde_json::to_string_pretty(&j).unwrap()).unwrap();
}
