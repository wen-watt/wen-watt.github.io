//! PQ-6 host checks: both prepared seals accept D and refuse every changed batch with 4; the pin binds one key
//! to one registry (0x40 otherwise); A2 codes stay out of QWS-001 and qws-pq-verify; S1 for Falcon; the fixture.
use qws_pq_seal::*;

const EPOCH: u64 = 2027;
const K: usize = 17;
fn proofs(k: usize) -> Vec<[u8; 32]> { (0..k).map(|i| [i as u8 + 1; 32]).collect() }
fn ids() -> ([u8; 32], [u8; 32], [u8; 32]) { ([1; 32], [2; 32], [3; 32]) }

/// Four-byte aligned storage, as account data is.
struct Aligned(Vec<u32>);
impl Aligned {
    fn from(b: &[u8]) -> Self { let mut a = Aligned(vec![0u32; (b.len() + 3) / 4]); a.bytes()[..b.len()].copy_from_slice(b); a }
    fn zero(n: usize) -> Self { Aligned(vec![0u32; n / 4]) }
    fn bytes(&mut self) -> &mut [u8] { let n = self.0.len() * 4; unsafe { core::slice::from_raw_parts_mut(self.0.as_mut_ptr() as *mut u8, n) } }
    fn view(&self, n: usize) -> &[u8] { unsafe { core::slice::from_raw_parts(self.0.as_ptr() as *const u8, n) } }
}

pub struct Falcon { pub pk: Vec<u8>, pub prepared: Vec<u8>, sk: pqcrypto_falcon::falcon512::SecretKey }
pub fn falcon() -> Falcon {
    use pqcrypto_traits::sign::PublicKey as _;
    let (pk, sk) = pqcrypto_falcon::falcon512::keypair();
    let pkb = pk.as_bytes().to_vec();
    let prepared = solana_falcon512::Falcon512Pubkey::<false>::try_from(&pkb[..]).unwrap().try_prepare_pubkey().unwrap().as_bytes().to_vec();
    Falcon { pk: pkb, prepared, sk }
}
pub fn falcon_sign(f: &Falcon, d: &[u8; 32]) -> Vec<u8> {
    use pqcrypto_traits::sign::DetachedSignature as _;
    let mut s = pqcrypto_falcon::falcon512::detached_sign(d, &f.sk).as_bytes().to_vec();
    assert!(s.len() <= FALCON_SIG_LEN && s[0] == 0x39);
    s.resize(FALCON_SIG_LEN, 0);
    s
}
pub fn mldsa(seed: [u8; 32], d: &[u8; 32]) -> (Vec<u8>, Vec<u8>, Vec<u8>) {
    use ml_dsa::{ExpandedSigningKey, MlDsa44, B32};
    let ek = ExpandedSigningKey::<MlDsa44>::from_seed(&B32::from(seed));
    let sig = ek.sign_deterministic(d, &[]).unwrap().encode().to_vec();
    let raw = ek.verifying_key().encode().to_vec();
    let mut out = Aligned::zero(MLDSA_KEY_LEN);
    for (a, b) in [(0, 4), (5, 9), (10, 14), (15, 19)] { prepare_range(&raw, out.bytes(), a, b).unwrap(); }
    (raw, out.view(MLDSA_KEY_LEN).to_vec(), sig)
}

fn forged(q: &[u8; 32], m: &[u8; 32], r: &[u8; 32], p: &[[u8; 32]]) -> Vec<(&'static str, [u8; 32])> {
    let mut changed = p.to_vec(); changed[5][0] ^= 1;
    let mut swapped = p.to_vec(); swapped.swap(2, 3);
    let mut dropped = p.to_vec(); dropped.pop();
    vec![("one changed proof", batch_digest(q, m, r, EPOCH, &changed)), ("two swapped", batch_digest(q, m, r, EPOCH, &swapped)),
         ("one dropped", batch_digest(q, m, r, EPOCH, &dropped)), ("another epoch", batch_digest(q, m, r, EPOCH + 1, p)),
         ("another registry", batch_digest(q, m, &[4; 32], EPOCH, p))]
}

#[test]
fn falcon_prepared_accepts_d_and_refuses_every_changed_batch() {
    let (q, m, r) = ids(); let p = proofs(K);
    let d = batch_digest(&q, &m, &r, EPOCH, &p);
    let f = falcon(); let sig = falcon_sign(&f, &d);
    let key = Aligned::from(&f.prepared);
    let kv = key.view(FALCON_KEY_LEN);
    assert_eq!(kv.len(), 1024);
    assert_eq!(verify_seal(ALG_FALCON, kv, &sig, &d), Ok(()));
    for (name, dd) in forged(&q, &m, &r, &p) { assert_eq!(verify_seal(ALG_FALCON, kv, &sig, &dd), Err(BAD_DIGEST), "{name}"); }
    let other = falcon();
    assert_eq!(verify_seal(ALG_FALCON, kv, &falcon_sign(&other, &d), &d), Err(BAD_DIGEST), "another key");
    assert!(verify_seal(ALG_FALCON, kv, &sig[..600], &d).is_err(), "short signature");
}

#[test]
fn mldsa_prepared_accepts_d_and_refuses_every_changed_batch() {
    let (q, m, r) = ids(); let p = proofs(K);
    let d = batch_digest(&q, &m, &r, EPOCH, &p);
    let (_, prepared, sig) = mldsa([9; 32], &d);
    let key = Aligned::from(&prepared);
    let kv = key.view(MLDSA_KEY_LEN);
    assert_eq!(verify_seal(ALG_MLDSA, kv, &sig, &d), Ok(()));
    for (name, dd) in forged(&q, &m, &r, &p) { assert_eq!(verify_seal(ALG_MLDSA, kv, &sig, &dd), Err(BAD_DIGEST), "{name}"); }
    let (_, _, other) = mldsa([10; 32], &d);
    assert_eq!(verify_seal(ALG_MLDSA, kv, &other, &d), Err(BAD_DIGEST), "another key");
}

#[test]
fn the_pin_binds_one_key_to_one_registry() {
    let d = [7u8; 32];
    let f = falcon(); let g = falcon();
    let (_, mp, _) = mldsa([9; 32], &d);
    let mut pin = vec![ALG_FALCON, 255]; pin.extend_from_slice(&key_hash(ALG_FALCON, &f.prepared));
    assert_eq!(check_pin(&pin, ALG_FALCON, &f.prepared), Ok(()), "the pinned key");
    assert_eq!(check_pin(&pin, ALG_FALCON, &g.prepared), Err(BAD_KEY), "another Falcon key");
    let mut rewritten = f.prepared.clone(); rewritten[100] ^= 1;
    assert_eq!(check_pin(&pin, ALG_FALCON, &rewritten), Err(BAD_KEY), "the key account rewritten after the pin");
    assert_eq!(check_pin(&pin, ALG_MLDSA, &mp), Err(BAD_KEY), "another algorithm");
    assert_eq!(check_pin(&pin[..20], ALG_FALCON, &f.prepared), Err(BAD_KEY), "a short pin");
    assert_ne!(key_hash(ALG_FALCON, &f.prepared), key_hash(ALG_MLDSA, &f.prepared), "the algorithm is part of the hash");
    // key shapes: a Falcon key is not an ML-DSA key, an unknown algorithm is refused
    let fk = Aligned::from(&f.prepared);
    assert_eq!(key_shape(ALG_FALCON, fk.view(FALCON_KEY_LEN)), Ok(()));
    assert_eq!(key_shape(ALG_MLDSA, fk.view(FALCON_KEY_LEN)), Err(BAD_PREPARED));
    assert_eq!(key_shape(9, fk.view(FALCON_KEY_LEN)), Err(BAD_ALG));
    let mut bad = f.prepared.clone(); bad[0] = 0xff; bad[1] = 0xff; // coefficient out of range
    assert_eq!(key_shape(ALG_FALCON, Aligned::from(&bad).view(FALCON_KEY_LEN)), Err(BAD_PREPARED));
}

#[test]
fn a2_codes_live_in_their_own_range() {
    let qws001 = [1u32, 2, 3, 10, 11, 12, 13, 14, 15, 16, 20];
    let pq_verify = [0x10u32, 0x11, 0x12];
    let mldsa_pq5 = [0x30u32, 0x31, 0x32];
    let set: std::collections::BTreeSet<u32> = CODES.iter().copied().collect();
    assert_eq!(set.len(), CODES.len(), "no code twice");
    for c in CODES {
        assert!(!qws001.contains(&c) && !pq_verify.contains(&c) && !mldsa_pq5.contains(&c), "code {c:#x} collides");
        assert!(c == BAD_DIGEST || (0x40..=0x46).contains(&c), "code {c:#x} outside 0x40..0x46");
    }
}

#[test]
fn s1_falcon_only_the_signed_batch_passes() {
    let (q, m, r) = ids(); let p = proofs(K);
    let d = batch_digest(&q, &m, &r, EPOCH, &p);
    let f = falcon(); let sig = falcon_sign(&f, &d);
    let key = Aligned::from(&f.prepared); let kv = key.view(FALCON_KEY_LEN);
    assert_eq!(verify_seal(ALG_FALCON, kv, &sig, &d), Ok(()));
    let mut n = 0;
    for i in 0..K { for bit in 0..256 {
        let mut b = p.clone(); b[i][bit / 8] ^= 1 << (bit % 8);
        assert_eq!(verify_seal(ALG_FALCON, kv, &sig, &batch_digest(&q, &m, &r, EPOCH, &b)), Err(BAD_DIGEST)); n += 1;
    } }
    for i in 0..K { for j in i + 1..K {
        let mut b = p.clone(); b.swap(i, j);
        assert_eq!(verify_seal(ALG_FALCON, kv, &sig, &batch_digest(&q, &m, &r, EPOCH, &b)), Err(BAD_DIGEST)); n += 1;
    } }
    for i in 1..sig.len() { // byte 0 is the header: changing it is a bad encoding, also refused
        let mut s = sig.clone(); s[i] ^= 1;
        assert!(verify_seal(ALG_FALCON, kv, &s, &d).is_err(), "signature byte {i}"); n += 1;
    }
    println!("S1 Falcon (prepared): 1 accepted, {n} refused");
    assert_eq!(n, 4352 + 136 + 665);
}

/// Devnet fixture for pq6.ts: one fresh Falcon-512 key and one fresh ML-DSA-44 key, each signs D of its own
/// registry once; an unpinned key of each signs the same D (the 0x40 refusals). Secrets are dropped here.
/// QWS_PROGRAM=.. QWS_MINT=.. QWS_REG_F=.. QWS_REG_M=.. cargo test --release --test host devnet_fixture -- --ignored
#[test]
#[ignore]
fn devnet_fixture() {
    use rand_core::RngCore;
    let g = |k: &str| -> [u8; 32] { hex::decode(std::env::var(k).expect(k)).unwrap().try_into().unwrap() };
    let (qws, mint, rf, rm) = (g("QWS_PROGRAM"), g("QWS_MINT"), g("QWS_REG_F"), g("QWS_REG_M"));
    let p = proofs(K);
    let df = batch_digest(&qws, &mint, &rf, EPOCH, &p);
    let dm = batch_digest(&qws, &mint, &rm, EPOCH, &p);
    let f = falcon(); let f_other = falcon();
    let seed = || { let mut s = [0u8; 32]; rand_core::OsRng.fill_bytes(&mut s); s };
    let (m_raw, m_prep, m_sig) = mldsa(seed(), &dm);
    let (o_raw, _, o_sig) = mldsa(seed(), &dm);
    assert_eq!(verify_seal(ALG_FALCON, Aligned::from(&f.prepared).view(FALCON_KEY_LEN), &falcon_sign(&f, &df), &df), Ok(()));
    assert_eq!(verify_seal(ALG_MLDSA, Aligned::from(&m_prep).view(MLDSA_KEY_LEN), &m_sig, &dm), Ok(()));
    let j = serde_json::json!({
        "k": K, "epoch": EPOCH,
        "falcon": { "digest": hex::encode(df), "prepared": hex::encode(&f.prepared), "sig": hex::encode(falcon_sign(&f, &df)),
                    "otherPrepared": hex::encode(&f_other.prepared), "otherSig": hex::encode(falcon_sign(&f_other, &df)) },
        "mldsa": { "digest": hex::encode(dm), "raw": hex::encode(&m_raw), "sig": hex::encode(&m_sig),
                   "otherRaw": hex::encode(&o_raw), "otherSig": hex::encode(&o_sig) }
    });
    std::fs::create_dir_all(concat!(env!("CARGO_MANIFEST_DIR"), "/target")).unwrap();
    std::fs::write(concat!(env!("CARGO_MANIFEST_DIR"), "/target/devnet-fixture.json"), serde_json::to_string_pretty(&j).unwrap()).unwrap();
}

/// VM fixture (LiteSVM): one Falcon-512 key and one ML-DSA-44 key sign D for batches of each size in QWS_KS
/// (for example 17,49,61) on the given program, mint and registry; also an unpinned Falcon key for the 0x40 check.
/// QWS_PROGRAM=.. QWS_MINT=.. QWS_REG=.. QWS_KS=17,49,61 cargo test --release --test host vm_fixture -- --ignored
#[test]
#[ignore]
fn vm_fixture() {
    let g = |k: &str| -> [u8; 32] { hex::decode(std::env::var(k).expect(k)).unwrap().try_into().unwrap() };
    let (qws, mint, reg) = (g("QWS_PROGRAM"), g("QWS_MINT"), g("QWS_REG"));
    let ks: Vec<usize> = std::env::var("QWS_KS").unwrap_or("17,49,61".into()).split(',').map(|x| x.trim().parse().unwrap()).collect();
    let f = falcon(); let other = falcon();
    let d0 = batch_digest(&qws, &mint, &reg, EPOCH, &proofs(1));
    let (m_raw, m_prep, _) = mldsa([77; 32], &d0);
    let mut rows = Vec::new();
    for k in ks {
        let d = batch_digest(&qws, &mint, &reg, EPOCH, &proofs(k));
        let fs = falcon_sign(&f, &d);
        let (_, _, ms) = mldsa([77; 32], &d);
        assert_eq!(verify_seal(ALG_FALCON, Aligned::from(&f.prepared).view(FALCON_KEY_LEN), &fs, &d), Ok(()));
        assert_eq!(verify_seal(ALG_MLDSA, Aligned::from(&m_prep).view(MLDSA_KEY_LEN), &ms, &d), Ok(()));
        rows.push(serde_json::json!({ "k": k, "digest": hex::encode(d), "falconSig": hex::encode(fs), "mldsaSig": hex::encode(ms), "otherFalconSig": hex::encode(falcon_sign(&other, &d)) }));
    }
    let j = serde_json::json!({ "epoch": EPOCH, "falconPrepared": hex::encode(&f.prepared), "otherFalconPrepared": hex::encode(&other.prepared),
        "mldsaRaw": hex::encode(&m_raw), "mldsaPrepared": hex::encode(&m_prep), "batches": rows });
    std::fs::create_dir_all(concat!(env!("CARGO_MANIFEST_DIR"), "/target")).unwrap();
    std::fs::write(concat!(env!("CARGO_MANIFEST_DIR"), "/target/vm-fixture.json"), serde_json::to_string_pretty(&j).unwrap()).unwrap();
}
