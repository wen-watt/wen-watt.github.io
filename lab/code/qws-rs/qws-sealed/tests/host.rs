//! QWS-007 host checks: the accepted path for both seals, every refusal with its code and an unchanged registry,
//! exact bytes, and the vectors that the JavaScript side recomputes.
use qws_sealed::{code::*, *};
use solana_program::{account_info::AccountInfo, program_error::ProgramError, pubkey::Pubkey};

const EPOCH: u64 = 2027;
const TOKEN: Pubkey = solana_program::pubkey!("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
const TOKEN_2022: Pubkey = solana_program::pubkey!("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");
fn id() -> Pubkey { Pubkey::new_from_array([0xA7; 32]) }
fn pk(b: u8) -> Pubkey { Pubkey::new_from_array([b; 32]) }
fn proofs(from: u8, k: usize) -> Vec<Hash> { (0..k).map(|i| [from + i as u8; 32]).collect() }

/// An account with eight-byte aligned data, as the runtime gives it.
#[derive(Clone)]
struct Acc { key: Pubkey, owner: Pubkey, signer: bool, words: Vec<u64>, len: usize, lamports: u64 }
impl Acc {
    fn new(key: Pubkey, owner: Pubkey, signer: bool, len: usize) -> Self { Acc { key, owner, signer, words: vec![0; len.div_ceil(8)], len, lamports: 1 } }
    fn data(&self) -> &[u8] { unsafe { core::slice::from_raw_parts(self.words.as_ptr() as *const u8, self.len) } }
    fn data_mut(&mut self) -> &mut [u8] { unsafe { core::slice::from_raw_parts_mut(self.words.as_mut_ptr() as *mut u8, self.len) } }
    fn signs(mut self, s: bool) -> Self { self.signer = s; self }
    fn owned(mut self, o: Pubkey) -> Self { self.owner = o; self }
}
/// Run one instruction. As on chain, a refused instruction leaves every account as it was.
fn run(accs: &mut [&mut Acc], data: &[u8]) -> Result<(), u32> {
    let before: Vec<Vec<u64>> = accs.iter().map(|a| a.words.clone()).collect();
    let r = {
        let infos: Vec<AccountInfo> = accs.iter_mut().map(|a| {
            let d = unsafe { core::slice::from_raw_parts_mut(a.words.as_mut_ptr() as *mut u8, a.len) };
            AccountInfo::new(&a.key, a.signer, true, &mut a.lamports, d, &a.owner, false, 0)
        }).collect();
        process_instruction(&id(), &infos, data)
    };
    r.map_err(|e| {
        let touched = accs.iter().zip(&before).any(|(a, b)| &a.words != b);
        assert!(!touched, "a refused instruction changed an account before returning");
        match e { ProgramError::Custom(c) => c, other => panic!("{other:?}") }
    })
}

fn wdata(off: usize, b: &[u8]) -> Vec<u8> { let mut v = vec![2]; v.extend((off as u32).to_le_bytes()); v.extend(b); v }
fn cdata(cap: usize) -> Vec<u8> { let mut v = vec![0]; v.extend((cap as u32).to_le_bytes()); v.extend(EPOCH.to_le_bytes()); v }
fn rdata(p: &[Hash]) -> Vec<u8> { let mut v = vec![4]; v.extend((p.len() as u16).to_le_bytes()); for x in p { v.extend(x); } v }
fn write_all(a: &mut Acc, o: &mut Acc, b: &[u8]) { for (i, c) in b.chunks(900).enumerate() { run(&mut [&mut *a, &mut *o], &wdata(i * 900, c)).unwrap(); } }
fn mint() -> Acc { let mut m = Acc::new(pk(2), TOKEN_2022, false, 82); m.data_mut()[45] = 1; m }
fn registry(b: u8, cap: usize) -> Acc { Acc::new(pk(b), id(), true, REG_HEADER + 32 * cap) }

enum Signer { Falcon(Box<pqcrypto_falcon::falcon512::SecretKey>), Mldsa([u8; 32]) }
/// An issuer: the opener account, the ready key account, and the secret half.
struct Issuer { alg: u8, opener: Acc, key: Acc, sk: Signer, raw: Vec<u8> }
impl Issuer {
    fn falcon(tag: u8) -> Self {
        use pqcrypto_traits::sign::PublicKey as _;
        let (p, sk) = pqcrypto_falcon::falcon512::keypair();
        let raw = p.as_bytes().to_vec();
        let prepared = solana_falcon512::Falcon512Pubkey::<false>::try_from(&raw[..]).unwrap().try_prepare_pubkey().unwrap().as_bytes().to_vec();
        let (mut opener, mut key) = (Acc::new(pk(tag), pk(0), true, 0), Acc::new(pk(tag + 1), id(), true, KEY_HEADER + FALCON_KEY));
        run(&mut [&mut key, &mut opener], &[1, 1]).unwrap();
        write_all(&mut key, &mut opener, &prepared);
        assert_eq!(key.data()[9], 0);
        run(&mut [&mut key, &mut opener], &[3]).unwrap();
        Issuer { alg: FALCON, opener, key, sk: Signer::Falcon(Box::new(sk)), raw }
    }
    fn mldsa(tag: u8) -> Self { Self::mldsa_from(tag, [tag; 32]) }
    fn mldsa_from(tag: u8, seed: [u8; 32]) -> Self {
        use ml_dsa::{ExpandedSigningKey, MlDsa44, B32};
        let raw = ExpandedSigningKey::<MlDsa44>::from_seed(&B32::from(seed)).verifying_key().encode().to_vec();
        let (mut opener, mut key) = (Acc::new(pk(tag), pk(0), true, 0), Acc::new(pk(tag + 1), id(), true, KEY_HEADER + MLDSA_KEY));
        let mut r = Acc::new(pk(tag + 2), id(), true, DATA_HEADER + MLDSA_RAW);
        run(&mut [&mut key, &mut opener], &[1, 2]).unwrap();
        run(&mut [&mut r, &mut opener], &[1, 3]).unwrap();
        write_all(&mut r, &mut opener, &raw);
        for (a, b) in [(0u8, 4u8), (5, 9), (10, 14), (15, 19)] {
            assert_eq!(key.data()[9], 0, "not ready before the last part");
            run(&mut [&mut key, &mut opener, &mut r], &[3, a, b]).unwrap();
        }
        Issuer { alg: MLDSA, opener, key, sk: Signer::Mldsa(seed), raw }
    }
    fn sign(&self, d: &Hash) -> Vec<u8> {
        match &self.sk {
            Signer::Falcon(sk) => {
                use pqcrypto_traits::sign::DetachedSignature as _;
                let mut s = pqcrypto_falcon::falcon512::detached_sign(d, sk).as_bytes().to_vec();
                s.resize(FALCON_SIG, 0); s
            }
            Signer::Mldsa(seed) => {
                use ml_dsa::{ExpandedSigningKey, MlDsa44, B32};
                ExpandedSigningKey::<MlDsa44>::from_seed(&B32::from(*seed)).sign_deterministic(d, &[]).unwrap().encode().to_vec()
            }
        }
    }
    /// The signature account of one batch.
    fn seal(&mut self, reg: &Pubkey, sender: &Pubkey, p: &[Hash]) -> Acc {
        let d = digest(&id().to_bytes(), &pk(2).to_bytes(), &reg.to_bytes(), self.alg, &sender.to_bytes(), EPOCH, p);
        self.seal_over(&d)
    }
    fn seal_over(&mut self, d: &Hash) -> Acc {
        let s = self.sign(d);
        let mut a = Acc::new(pk(0xEE), id(), true, DATA_HEADER + s.len());
        run(&mut [&mut a, &mut self.opener], &[1, 4]).unwrap();
        write_all(&mut a, &mut self.opener, &s);
        a.signs(false)
    }
    fn create(&mut self, b: u8, cap: usize) -> Acc {
        let mut r = registry(b, cap);
        run(&mut [&mut r, &mut mint(), &mut self.key], &cdata(cap)).unwrap();
        r.signs(false)
    }
}
fn record(reg: &mut Acc, sender: &mut Acc, i: &mut Issuer, sig: &mut Acc, p: &[Hash]) -> Result<(), u32> { run(&mut [reg, sender, &mut i.key, sig], &rdata(p)) }
fn sender(b: u8) -> Acc { Acc::new(pk(b), pk(0), true, 0) }
fn both() -> [Issuer; 2] { [Issuer::falcon(0x20), Issuer::mldsa(0x30)] }

#[test]
fn codes_are_distinct_and_in_their_own_range() {
    let mut c = ALL.to_vec(); c.sort(); c.dedup();
    assert_eq!(c.len(), 16);
    assert!(c.iter().all(|x| (0x50..0x60).contains(x)));
}

#[test]
fn both_seals_two_batches_exact_bytes() {
    for mut i in both() {
        let mut reg = i.create(3, 40);
        assert_eq!(reg.len, REG_HEADER + 32 * 40);
        let (mut a, mut b) = (sender(8), sender(9));
        let (p, q) = (proofs(1, 28), proofs(100, 5));
        let mut s = i.seal(&reg.key, &a.key, &p);
        record(&mut reg, &mut a, &mut i, &mut s, &p).unwrap();
        let mut t = i.seal(&reg.key, &b.key, &q);
        record(&mut reg, &mut b, &mut i, &mut t, &q).unwrap();
        // The whole account, rebuilt from the rules alone.
        let mut e: Vec<Hash> = p.iter().chain(&q).map(|x| entry(x, &pk(2).to_bytes(), EPOCH)).collect();
        e.sort();
        let mut want = b"QWS7REG1".to_vec();
        want.extend(40u32.to_le_bytes()); want.extend(33u32.to_le_bytes()); want.extend([2u8; 32]); want.push(i.alg);
        want.extend(key_hash(i.alg, &i.key.data()[KEY_HEADER..])); want.extend(EPOCH.to_le_bytes());
        for x in &e { want.extend(x); }
        want.resize(REG_HEADER + 32 * 40, 0);
        assert_eq!(reg.data(), &want[..]);
        let r = Registry::read(reg.data()).unwrap();
        assert!(e.iter().all(|x| r.contains(x)) && !r.contains(&[9; 32]));
        // The same proof again: the same sender, another sender, alone or among new ones.
        for (who, again) in [(8u8, p.clone()), (9, vec![p[0]]), (9, vec![[200; 32], q[4]])] {
            let mut w = sender(who); let mut s = i.seal(&reg.key, &w.key, &again);
            assert_eq!(record(&mut reg, &mut w, &mut i, &mut s, &again), Err(REPLAY));
        }
    }
}

#[test]
fn nothing_enters_without_a_seal_over_exactly_this_batch() {
    for mut i in both() {
        let mut reg = i.create(3, 40); let mut other = i.create(4, 40);
        let mut a = sender(8); let p = proofs(1, 6);
        let mut s = i.seal(&reg.key, &a.key, &p);
        let mut changed = p.clone(); changed[2][0] ^= 1;
        let mut swapped = p.clone(); swapped.swap(0, 1);
        let mut longer = p.clone(); longer.push([77; 32]);
        for bad in [&changed, &swapped, &p[..5].to_vec(), &longer] { assert_eq!(record(&mut reg, &mut a, &mut i, &mut s, bad), Err(BAD_DIGEST)); }
        assert_eq!(record(&mut reg, &mut sender(9), &mut i, &mut s, &p), Err(BAD_DIGEST), "another sender");
        assert_eq!(record(&mut other, &mut a, &mut i, &mut s, &p), Err(BAD_DIGEST), "another registry");
        // A seal over the version 1 digest of the same batch.
        let mut v1: Vec<u8> = b"QWS-PQ1/batch/v0".to_vec();
        for x in [id(), pk(2), reg.key] { v1.extend(x.to_bytes()); }
        v1.extend(EPOCH.to_le_bytes()); v1.extend(6u16.to_le_bytes()); for x in &p { v1.extend(x); }
        let mut old = i.seal_over(&solana_program::hash::hash(&v1).to_bytes());
        assert_eq!(record(&mut reg, &mut a, &mut i, &mut old, &p), Err(BAD_DIGEST), "version 1 seal");
        assert_eq!(Registry::read(reg.data()).unwrap().len(), 0);
        record(&mut reg, &mut a, &mut i, &mut s, &p).unwrap();
        // The seal for the other registry is its own seal: one registry, one rule.
        let mut s2 = i.seal(&other.key, &a.key, &p);
        record(&mut other, &mut a, &mut i, &mut s2, &p).unwrap();
        assert_eq!(reg.data()[REG_HEADER..], other.data()[REG_HEADER..]);
    }
}

#[test]
fn record_refuses_wrong_accounts_data_and_room() {
    let [mut f, mut m] = both();
    let mut f2 = Issuer::falcon(0x40);
    let mut reg = f.create(3, 8); let mut a = sender(8); let p = proofs(1, 6);
    let mut s = f.seal(&reg.key, &a.key, &p);
    let (r0, k0, s0) = (reg.clone(), f.key.clone(), s.clone());
    // owner and type of each role
    for (n, want) in [(0, BAD_OWNER), (2, BAD_OWNER), (3, BAD_OWNER)] {
        let mut v = [r0.clone(), a.clone(), k0.clone(), s0.clone()];
        v[n] = v[n].clone().owned(pk(0x99));
        let [w, x, y, z] = &mut v;
        assert_eq!(run(&mut [w, x, y, z], &rdata(&p)), Err(want));
    }
    assert_eq!(run(&mut [&mut s0.clone(), &mut a, &mut f.key, &mut s], &rdata(&p)), Err(BAD_TYPE));
    assert_eq!(run(&mut [&mut reg, &mut a, &mut s0.clone(), &mut s], &rdata(&p)), Err(BAD_TYPE));
    assert_eq!(run(&mut [&mut reg, &mut a, &mut f.key, &mut k0.clone()], &rdata(&p)), Err(BAD_TYPE));
    // sender, algorithm, key
    assert_eq!(record(&mut reg, &mut a.clone().signs(false), &mut f, &mut s, &p), Err(SIGNER));
    assert_eq!(record(&mut reg, &mut a, &mut m, &mut s, &p), Err(BAD_ALG));
    assert_eq!(record(&mut reg, &mut a, &mut f2, &mut s, &p), Err(BAD_KEY));
    // data
    assert_eq!(run(&mut [&mut reg, &mut a, &mut f.key, &mut s], &[4]), Err(BAD_LENGTH));
    let mut short = rdata(&p); short.pop();
    assert_eq!(run(&mut [&mut reg, &mut a, &mut f.key, &mut s], &short), Err(BAD_LENGTH));
    let mut long = rdata(&p); long.push(0);
    assert_eq!(run(&mut [&mut reg, &mut a, &mut f.key, &mut s], &long), Err(BAD_LENGTH));
    assert_eq!(run(&mut [&mut reg, &mut a, &mut f.key], &rdata(&p)), Err(BAD_LENGTH));
    assert_eq!(record(&mut reg, &mut a, &mut f, &mut s, &[]), Err(EMPTY));
    let mut twice = p.clone(); twice[5] = twice[0];
    assert_eq!(record(&mut reg, &mut a, &mut f, &mut s, &twice), Err(DUPLICATE));
    // a signature account of the other algorithm, and an empty one
    let mut ms = m.seal(&reg.key, &a.key, &p);
    assert_eq!(record(&mut reg, &mut a, &mut f, &mut ms, &p), Err(BAD_SIG));
    let mut none = Acc::new(pk(0xEF), id(), true, DATA_HEADER + FALCON_SIG);
    run(&mut [&mut none, &mut f.opener], &[1, 4]).unwrap();
    assert!([BAD_SIG, BAD_DIGEST].contains(&record(&mut reg, &mut a, &mut f, &mut none, &p).unwrap_err()));
    // room: 6 of 8, then 3 do not fit, then 2 fill it, then 1 does not fit
    assert_eq!(reg.data(), r0.data());
    record(&mut reg, &mut a, &mut f, &mut s, &p).unwrap();
    for (from, k, want) in [(100u8, 3usize, Err(FULL)), (100, 2, Ok(())), (110, 1, Err(FULL))] {
        let q = proofs(from, k); let mut s = f.seal(&reg.key, &a.key, &q);
        assert_eq!(record(&mut reg, &mut a, &mut f, &mut s, &q), want);
    }
    assert_eq!(Registry::read(reg.data()).unwrap().len(), 8);
}

#[test]
fn only_create_makes_a_registry_and_only_record_changes_one() {
    let mut f = Issuer::falcon(0x20);
    let mut o = f.opener.clone();
    // A new account takes no bytes at all before `open`, whatever they say.
    let mut n = registry(5, 4);
    assert_eq!(run(&mut [&mut n, &mut o], &wdata(0, b"QWS7REG1")), Err(BAD_TYPE));
    // An opened account keeps its type: offsets count from the payload.
    let mut s = Acc::new(pk(6), id(), true, DATA_HEADER + FALCON_SIG);
    run(&mut [&mut s, &mut o], &[1, 4]).unwrap();
    run(&mut [&mut s, &mut o], &wdata(0, b"QWS7REG1")).unwrap();
    assert_eq!(&s.data()[..8], SIG);
    assert_eq!(run(&mut [&mut s, &mut o], &wdata(FALCON_SIG, &[1])), Err(BAD_LENGTH));
    assert_eq!(run(&mut [&mut s, &mut o], &wdata(u32::MAX as usize, &[1])), Err(BAD_LENGTH));
    assert_eq!(run(&mut [&mut s, &mut o], &wdata(0, &[])), Err(BAD_LENGTH));
    // Only its opener writes, and the opener signs.
    assert_eq!(run(&mut [&mut s, &mut sender(9)], &wdata(0, &[1])), Err(SIGNER));
    assert_eq!(run(&mut [&mut s, &mut o.clone().signs(false)], &wdata(0, &[1])), Err(SIGNER));
    assert_eq!(run(&mut [&mut s.clone().owned(pk(9)), &mut o], &wdata(0, &[1])), Err(BAD_OWNER));
    // A registry is not written, opened or created again.
    let mut reg = f.create(3, 4).signs(true);
    assert_eq!(run(&mut [&mut reg, &mut o], &wdata(0, &[1])), Err(BAD_TYPE));
    assert_eq!(run(&mut [&mut reg, &mut o], &[1, 4]), Err(EXISTS));
    assert_eq!(run(&mut [&mut reg, &mut mint(), &mut f.key], &cdata(4)), Err(EXISTS));
    for t in [5u8, 6, 255] { assert_eq!(run(&mut [&mut reg, &mut o], &[t]), Err(UNKNOWN)); }
    assert_eq!(run(&mut [&mut reg], &[]), Err(UNKNOWN));
}

#[test]
fn create_and_open_refuse_what_does_not_fit() {
    let mut f = Issuer::falcon(0x20); let mut k = f.key.clone();
    let go = |r: &mut Acc, m: &mut Acc, k: &mut Acc, d: &[u8]| run(&mut [r, m, k], d);
    assert_eq!(go(&mut registry(3, 4), &mut mint(), &mut k, &cdata(5)), Err(BAD_LENGTH));
    assert_eq!(go(&mut registry(3, 0), &mut mint(), &mut k, &cdata(0)), Err(BAD_LENGTH));
    assert_eq!(go(&mut registry(3, 4), &mut mint(), &mut k, &cdata(4)[..12]), Err(BAD_LENGTH));
    assert_eq!(go(&mut registry(3, 4).signs(false), &mut mint(), &mut k, &cdata(4)), Err(SIGNER));
    assert_eq!(go(&mut registry(3, 4).owned(pk(9)), &mut mint(), &mut k, &cdata(4)), Err(BAD_OWNER));
    // the mint
    let long = |t: u8, n: usize| { let mut m = Acc::new(pk(2), TOKEN_2022, false, n); m.data_mut()[45] = 1; m.data_mut()[165] = t; m };
    for mut m in [mint().owned(pk(9)), Acc::new(pk(2), TOKEN, false, 82), Acc::new(pk(2), TOKEN, false, 165), long(2, 200), long(1, 355)] {
        assert_eq!(go(&mut registry(3, 4), &mut m, &mut k, &cdata(4)), Err(BAD_MINT));
    }
    for mut m in [mint().owned(TOKEN), long(1, 234)] { go(&mut registry(3, 4), &mut m, &mut k, &cdata(4)).unwrap(); }
    // a key that is not ready: one byte written again
    let b = f.key.data()[KEY_HEADER];
    run(&mut [&mut f.key, &mut f.opener], &wdata(0, &[b])).unwrap();
    assert_eq!(go(&mut registry(3, 4), &mut mint(), &mut f.key, &cdata(4)), Err(BAD_PREPARED));
    run(&mut [&mut f.key, &mut f.opener], &[3]).unwrap();
    go(&mut registry(3, 4), &mut mint(), &mut f.key, &cdata(4)).unwrap();
    // open: sizes, kinds, the opener
    let n = |len| Acc::new(pk(7), id(), true, len);
    for (kind, len) in [(1u8, KEY_HEADER + MLDSA_KEY), (2, KEY_HEADER + FALCON_KEY), (3, DATA_HEADER + 1311), (4, DATA_HEADER + 667)] {
        assert_eq!(run(&mut [&mut n(len), &mut f.opener], &[1, kind]), Err(BAD_LENGTH));
    }
    assert_eq!(run(&mut [&mut n(DATA_HEADER + 666), &mut f.opener], &[1, 5]), Err(BAD_ALG));
    assert_eq!(run(&mut [&mut n(DATA_HEADER + 666), &mut f.opener.clone().signs(false)], &[1, 4]), Err(SIGNER));
}

#[test]
fn a_changed_key_no_longer_opens_its_registry_and_the_same_bytes_do() {
    let mut f = Issuer::falcon(0x20);
    let mut reg = f.create(3, 8); let mut a = sender(8); let p = proofs(1, 3);
    let mut s = f.seal(&reg.key, &a.key, &p);
    let was = f.key.data()[KEY_HEADER..].to_vec();
    let mut other = was.clone(); other[0] ^= 1;
    run(&mut [&mut f.key, &mut f.opener], &wdata(0, &other[..1])).unwrap();
    assert_eq!(record(&mut reg, &mut a, &mut f, &mut s, &p), Err(BAD_KEY));
    // Put back in a new account by somebody else: the registry pins bytes, not an address.
    let mut o2 = sender(0x51); let mut k2 = Acc::new(pk(0x52), id(), true, KEY_HEADER + FALCON_KEY);
    run(&mut [&mut k2, &mut o2], &[1, 1]).unwrap(); write_all(&mut k2, &mut o2, &was);
    run(&mut [&mut k2, &mut o2], &[3]).unwrap();
    run(&mut [&mut reg, &mut a, &mut k2, &mut s], &rdata(&p)).unwrap();
}

#[test]
fn an_mldsa_key_is_ready_only_from_one_raw_key_in_full() {
    let mut m = Issuer::mldsa(0x30); let raw2 = Issuer::mldsa(0x60).raw;
    let mut o = m.opener.clone();
    // The ready key takes no more bytes and is not prepared again.
    assert_eq!(run(&mut [&mut m.key, &mut o], &wdata(0, &[1])), Err(BAD_PREPARED));
    let mut r1 = Acc::new(pk(0x71), id(), true, DATA_HEADER + MLDSA_RAW);
    run(&mut [&mut r1, &mut o], &[1, 3]).unwrap(); write_all(&mut r1, &mut o, &m.raw);
    assert_eq!(run(&mut [&mut m.key, &mut o, &mut r1], &[3, 0, 4]), Err(BAD_PREPARED));
    // Parts in any order, twice, but from one raw key.
    let mut k = Acc::new(pk(0x72), id(), true, KEY_HEADER + MLDSA_KEY);
    run(&mut [&mut k, &mut o], &[1, 2]).unwrap();
    for (a, b) in [(10u8, 14u8), (0, 4), (3, 6)] { run(&mut [&mut k, &mut o, &mut r1], &[3, a, b]).unwrap(); }
    assert_eq!(run(&mut [&mut registry(3, 4), &mut mint(), &mut k], &cdata(4)), Err(BAD_PREPARED));
    let mut r2 = Acc::new(pk(0x73), id(), true, DATA_HEADER + MLDSA_RAW);
    run(&mut [&mut r2, &mut o], &[1, 3]).unwrap(); write_all(&mut r2, &mut o, &raw2);
    assert_eq!(run(&mut [&mut k, &mut o, &mut r2], &[3, 7, 9]), Err(BAD_PREPARED));
    for d in [&[3u8, 5, 4][..], &[3, 0, 20], &[3, 0], &[3]] { assert_eq!(run(&mut [&mut k, &mut o, &mut r1], d), Err(BAD_LENGTH)); }
    assert_eq!(run(&mut [&mut k, &mut sender(9), &mut r1], &[3, 7, 9]), Err(SIGNER));
    assert_eq!(run(&mut [&mut k, &mut o, &mut r1.clone().owned(pk(9))], &[3, 7, 9]), Err(BAD_OWNER));
    for (a, b) in [(7u8, 9u8), (15, 19)] { run(&mut [&mut k, &mut o, &mut r1], &[3, a, b]).unwrap(); }
    assert_eq!(k.data()[9], 1);
    assert_eq!(k.data()[KEY_HEADER..], m.key.data()[KEY_HEADER..], "the same prepared bytes whatever the order");
}

#[test]
fn a_falcon_key_of_a_wrong_shape_is_not_made_ready() {
    let mut o = sender(0x20); let mut k = Acc::new(pk(0x21), id(), true, KEY_HEADER + FALCON_KEY);
    run(&mut [&mut k, &mut o], &[1, 1]).unwrap();
    write_all(&mut k, &mut o, &[0xFF; FALCON_KEY]);
    assert_eq!(run(&mut [&mut k, &mut o], &[3]), Err(BAD_PREPARED));
    assert_eq!(run(&mut [&mut k, &mut o], &[3, 0, 4]), Err(BAD_LENGTH));
}

/// Every role of every instruction: a wrong type, a wrong owner, a wrong length, an account missing or used twice.
#[test]
fn every_role_has_its_own_check() {
    let [mut f, mut m] = both(); let mut o = m.opener.clone();
    // `prepare` looks for an opener at byte 16; a registry keeps its mint there. The type stops it.
    for i in [&mut f, &mut m] {
        let mut reg = i.create(3, 4); let mut holder = sender(2);
        assert_eq!(run(&mut [&mut reg, &mut holder], &[3]), Err(BAD_TYPE));
        assert_eq!(run(&mut [&mut reg, &mut holder, &mut o.clone()], &[3, 0, 19]), Err(BAD_TYPE));
    }
    // prepare: the raw key must be a raw key, and another account than the key
    let mut k = Acc::new(pk(0x72), id(), true, KEY_HEADER + MLDSA_KEY);
    run(&mut [&mut k, &mut o], &[1, 2]).unwrap();
    let mut s = Acc::new(pk(0x74), id(), true, DATA_HEADER + MLDSA_SIG);
    run(&mut [&mut s, &mut o], &[1, 4]).unwrap();
    assert_eq!(run(&mut [&mut k, &mut o, &mut s], &[3, 0, 4]), Err(BAD_TYPE));
    assert_eq!(run(&mut [&mut k, &mut o], &[3, 0, 4]), Err(BAD_LENGTH));
    {
        let d = unsafe { core::slice::from_raw_parts_mut(k.words.as_mut_ptr() as *mut u8, k.len) };
        let a = AccountInfo::new(&k.key, true, true, &mut k.lamports, d, &k.owner, false, 0);
        let b = AccountInfo::new(&o.key, true, true, &mut o.lamports, &mut [], &o.owner, false, 0);
        assert_eq!(process_instruction(&id(), &[a.clone(), b, a], &[3, 0, 4]), Err(ProgramError::Custom(BAD_TYPE)));
    }
    // create: the key account
    assert_eq!(run(&mut [&mut registry(3, 4), &mut mint(), &mut s], &cdata(4)), Err(BAD_TYPE));
    assert_eq!(run(&mut [&mut registry(3, 4), &mut mint(), &mut f.key.clone().owned(pk(9))], &cdata(4)), Err(BAD_OWNER));
    assert_eq!(run(&mut [&mut registry(3, 4), &mut mint()], &cdata(4)), Err(BAD_LENGTH));
    // create: a token account of SPL Token is not a mint, whatever its bytes; one byte of data too many
    let mut t = Acc::new(pk(2), TOKEN, false, 165); t.data_mut().fill(1);
    assert_eq!(run(&mut [&mut registry(3, 4), &mut t, &mut f.key], &cdata(4)), Err(BAD_MINT));
    let mut long = cdata(4); long.push(0);
    assert_eq!(run(&mut [&mut registry(3, 4), &mut mint(), &mut f.key], &long), Err(BAD_LENGTH));
    // open: data, a very short account, an account that is open already
    let mut n = Acc::new(pk(7), id(), true, DATA_HEADER + FALCON_SIG);
    for d in [&[1u8][..], &[1, 4, 0]] { assert_eq!(run(&mut [&mut n, &mut o], d), Err(BAD_LENGTH)); }
    assert_eq!(run(&mut [&mut Acc::new(pk(7), id(), true, 4), &mut o], &[1, 4]), Err(BAD_LENGTH));
    assert_eq!(run(&mut [&mut n], &[1, 4]), Err(BAD_LENGTH));
    for a in [&mut s, &mut k, &mut f.key] { assert_eq!(run(&mut [a, &mut o], &[1, 4]), Err(EXISTS)); }
    // write
    assert_eq!(run(&mut [&mut Acc::new(pk(7), id(), true, 4), &mut o], &wdata(0, &[1])), Err(BAD_TYPE));
    assert_eq!(run(&mut [&mut s], &wdata(0, &[1])), Err(BAD_LENGTH));
}

/// The reader inside the program takes only a registry that `create` could have made.
#[test]
fn a_registry_is_read_only_in_its_exact_shape() {
    let mut f = Issuer::falcon(0x20); let good = f.create(3, 4).data().to_vec();
    assert!(Registry::read(&good).is_ok());
    let with = |at: usize, v: u32| { let mut b = good.clone(); b[at..at + 4].copy_from_slice(&v.to_le_bytes()); b };
    for bad in [with(8, 0), with(8, 5), with(12, 5), good[..good.len() - 1].to_vec()] { assert_eq!(Registry::read(&bad).err(), Some(BAD_LENGTH)); }
    for bad in [with(0, 0), good[..80].to_vec()] { assert_eq!(Registry::read(&bad).err(), Some(BAD_TYPE)); }
}

/// Many batches in arbitrary order give the same account as one sorted list: 1,000 entries, both ends of the order.
#[test]
fn many_batches_give_one_sorted_registry() {
    let mut f = Issuer::falcon(0x20);
    let mut reg = f.create(3, 1000); let mut a = sender(8); let mut all: Vec<Hash> = vec![]; let mut n = 0u32;
    while all.len() < 1000 {
        let k = [1usize, 28, 7, 16][all.len() % 4].min(1000 - all.len());
        let p: Vec<Hash> = (0..k).map(|_| { n += 1; solana_program::hash::hash(&n.to_le_bytes()).to_bytes() }).collect();
        let mut s = f.seal(&reg.key, &a.key, &p);
        record(&mut reg, &mut a, &mut f, &mut s, &p).unwrap();
        all.extend(p.iter().map(|x| entry(x, &pk(2).to_bytes(), EPOCH)));
    }
    all.sort();
    assert_eq!(&reg.data()[REG_HEADER..], &all.concat()[..]);
    let p = proofs(1, 1); let mut s = f.seal(&reg.key, &a.key, &p);
    assert_eq!(record(&mut reg, &mut a, &mut f, &mut s, &p), Err(FULL));
}

/// One seal, one batch of 28, one sender. Then every single bit of every proof and of the sender, every pair of proofs
/// swapped, every proof left out, and every byte of the signature changed: only the signed batch is recorded.
#[test]
fn only_the_signed_batch_is_recorded_out_of_thousands() {
    for mut i in both() {
        let mut reg = i.create(3, 28); let a = sender(8); let p = proofs(1, 28);
        let mut s = i.seal(&reg.key, &a.key, &p); let empty = reg.data().to_vec(); let mut n = [0usize; 5];
        for k in 0..28 { for bit in 0..256 {
            let mut q = p.clone(); q[k][bit / 8] ^= 1 << (bit % 8);
            let e = record(&mut reg, &mut a.clone(), &mut i, &mut s, &q).unwrap_err();
            assert!(e == BAD_DIGEST || (e == DUPLICATE && q.iter().filter(|x| **x == q[k]).count() == 2)); n[0] += 1;
        } }
        for bit in 0..256 {
            let mut k = a.key.to_bytes(); k[bit / 8] ^= 1 << (bit % 8);
            let mut b = Acc::new(Pubkey::new_from_array(k), pk(0), true, 0);
            assert_eq!(record(&mut reg, &mut b, &mut i, &mut s, &p), Err(BAD_DIGEST)); n[1] += 1;
        }
        for x in 0..28 { for y in x + 1..28 {
            let mut q = p.clone(); q.swap(x, y);
            assert_eq!(record(&mut reg, &mut a.clone(), &mut i, &mut s, &q), Err(BAD_DIGEST)); n[2] += 1;
        } }
        for x in 0..28 { let mut q = p.clone(); q.remove(x); assert_eq!(record(&mut reg, &mut a.clone(), &mut i, &mut s, &q), Err(BAD_DIGEST)); n[3] += 1; }
        for x in DATA_HEADER..s.len {
            s.data_mut()[x] ^= 1;
            assert!([BAD_DIGEST, BAD_SIG].contains(&record(&mut reg, &mut a.clone(), &mut i, &mut s, &p).unwrap_err()), "signature byte {x}");
            s.data_mut()[x] ^= 1; n[4] += 1;
        }
        assert_eq!(reg.data(), &empty[..], "nothing was written");
        record(&mut reg, &mut a.clone(), &mut i, &mut s, &p).unwrap();
        let sig = if i.alg == FALCON { FALCON_SIG } else { MLDSA_SIG };
        assert_eq!(n, [7168, 256, 378, 28, sig]);
        println!("algorithm {}: 1 recorded, {} refused", i.alg, n.iter().sum::<usize>());
    }
}

/// The convention that names the next registry: any entry added later changes the hash, so the reader sees it.
#[test]
fn the_next_registry_is_named_under_the_old_seal() {
    let mut f = Issuer::falcon(0x20);
    let mut old = f.create(3, 8); let new = f.create(4, 8); let mut a = sender(8); let p = proofs(1, 3);
    let mut s = f.seal(&old.key, &a.key, &p); record(&mut old, &mut a, &mut f, &mut s, &p).unwrap();
    let held = Registry::read(old.data()).unwrap().entries().to_vec();
    let link = next_proof(&old.key.to_bytes(), &new.key.to_bytes(), &held);
    let mut s = f.seal(&old.key, &a.key, &[link]); record(&mut old, &mut a, &mut f, &mut s, &[link]).unwrap();
    let e = entry(&link, &pk(2).to_bytes(), EPOCH);
    let check = |r: &Acc| { let r = Registry::read(r.data()).unwrap(); let rest: Vec<u8> = r.entries().chunks(32).filter(|x| *x != &e[..]).flatten().copied().collect();
        next_proof(&old.key.to_bytes(), &new.key.to_bytes(), &rest) == link && r.contains(&e) };
    assert!(check(&old));
    let mut later = old.clone(); let q = proofs(50, 1); let mut s = f.seal(&old.key, &a.key, &q);
    record(&mut later, &mut a, &mut f, &mut s, &q).unwrap();
    assert!(!check(&later));
    // The link may share its batch: the other proofs of the batch are counted among the other entries.
    let mut old = f.create(5, 8); let mates = proofs(70, 2); let e_mates: Vec<Hash> = mates.iter().map(|x| entry(x, &pk(2).to_bytes(), EPOCH)).collect();
    let mut s = f.seal(&old.key, &a.key, &p); record(&mut old, &mut a, &mut f, &mut s, &p).unwrap();
    let mut all: Vec<Hash> = Registry::read(old.data()).unwrap().entries().chunks(32).map(|x| x.try_into().unwrap()).chain(e_mates).collect();
    all.sort();
    let link = next_proof(&old.key.to_bytes(), &new.key.to_bytes(), &all.concat());
    let batch = vec![mates[0], link, mates[1]];
    let mut s = f.seal(&old.key, &a.key, &batch); record(&mut old, &mut a, &mut f, &mut s, &batch).unwrap();
    let e = entry(&link, &pk(2).to_bytes(), EPOCH);
    let rest: Vec<u8> = Registry::read(old.data()).unwrap().entries().chunks(32).filter(|x| *x != &e[..]).flatten().copied().collect();
    assert_eq!(next_proof(&old.key.to_bytes(), &new.key.to_bytes(), &rest), link);
}

/// A new key means a new registry. The old proofs can be sealed into it under the new key, with no instruction of its own,
/// and with the same mint and epoch they come out as the same entries. The old registry stays as it was and still takes the old key only.
#[test]
fn old_proofs_go_into_a_new_registry_under_a_new_key_as_the_same_entries() {
    let [mut old, mut new] = [Issuer::falcon(0x20), Issuer::mldsa(0x30)];
    let mut r1 = old.create(3, 28); let mut r2 = new.create(4, 28); let mut a = sender(8); let p = proofs(1, 28);
    let mut s1 = old.seal(&r1.key, &a.key, &p); record(&mut r1, &mut a, &mut old, &mut s1, &p).unwrap();
    let was = r1.data().to_vec();
    let mut s2 = new.seal(&r2.key, &a.key, &p); record(&mut r2, &mut a, &mut new, &mut s2, &p).unwrap();
    assert_eq!(r1.data()[REG_HEADER..], r2.data()[REG_HEADER..]); assert_ne!(r1.data()[..REG_HEADER], r2.data()[..REG_HEADER]);
    assert_eq!(record(&mut r1, &mut a, &mut new, &mut s2, &proofs(60, 1)), Err(BAD_ALG)); assert_eq!(r1.data(), &was[..]);
}

/// Every count and every length of the data of `record`, tried one by one: no panic, one answer each, and the registry stays as it was.
/// The seal is real and over a full batch, so only the data decides.
#[test]
fn every_count_and_length_of_record_has_one_answer() {
    for mut i in both() {
        let cap = 6usize; let mut reg = i.create(3, cap); let mut a = sender(8); let p = proofs(1, cap);
        let mut s = i.seal(&reg.key, &a.key, &p); let empty = reg.data().to_vec();
        let mut seen = std::collections::BTreeMap::new();
        for bytes in 0..=32 * (cap + 2) + 1 {
            for n in (0..=cap as u16 + 3).chain([255, 256, 1023, u16::MAX - 1, u16::MAX]) {
                let mut d = vec![4u8]; d.extend(n.to_le_bytes()); d.extend((0..bytes).map(|b| (1 + b / 32) as u8));
                let got = run(&mut [&mut reg, &mut a, &mut i.key, &mut s], &d);
                let want = if bytes != 32 * n as usize { Err(BAD_LENGTH) } else if n == 0 { Err(EMPTY) }
                    else if n as usize > cap { Err(FULL) } else if (n as usize) < cap { Err(BAD_DIGEST) } else { Ok(()) };
                assert_eq!(got, want, "k = {n}, {bytes} bytes of proofs");
                *seen.entry(got.err().unwrap_or(0)).or_insert(0u32) += 1;
                if got.is_ok() { reg.data_mut().copy_from_slice(&empty); } else { assert_eq!(reg.data(), &empty[..]); }
            }
        }
        // k = 1 to 5 under a seal for 6, k = 6 once, k = 7 and 8 over the room, k = 0 once, and every other pair is a wrong length.
        assert_eq!([seen[&BAD_DIGEST], seen[&0], seen[&FULL], seen[&EMPTY]], [5, 1, 2, 1]);
        assert_eq!(seen.values().sum::<u32>(), 258 * 15); assert_eq!(seen[&BAD_LENGTH], 258 * 15 - 9);
        // The count itself cut off: no data at all has its own code, a tag without its two bytes is a wrong length.
        assert_eq!(run(&mut [&mut reg, &mut a, &mut i.key, &mut s], &[]), Err(UNKNOWN));
        for d in [&[4u8][..], &[4, 6]] { assert_eq!(run(&mut [&mut reg, &mut a, &mut i.key, &mut s], d), Err(BAD_LENGTH)); }
    }
}

/// The order of the steps, as section 5 of the specification numbers them: a call with every fault at once gets the code of the
/// first step, and each repaired fault moves the answer to the next one. So a code names the step that a call has reached.
#[test]
fn the_first_fault_in_the_order_of_the_steps_answers() {
    let steps: [(u8, u32); 13] = [(0, UNKNOWN), (0, BAD_LENGTH), (1, BAD_OWNER), (1, BAD_TYPE), (2, SIGNER), (3, BAD_ALG), (3, BAD_KEY),
        (4, BAD_LENGTH), (5, DUPLICATE), (6, REPLAY), (7, FULL), (8, BAD_SIG), (8, BAD_DIGEST)];
    assert!(steps.windows(2).all(|w| w[0].0 <= w[1].0));
    let ([f, m], [f2, m2]) = (both(), [Issuer::falcon(0x40), Issuer::mldsa(0x50)]);
    for (mut i, mut same, mut other) in [(f, f2, Issuer::mldsa(0x60)), (m, m2, Issuer::falcon(0x70))] {
        let mut reg = i.create(3, 4); let mut a = sender(8); let old = proofs(1, 1);
        let mut s = i.seal(&reg.key, &a.key, &old); record(&mut reg, &mut a, &mut i, &mut s, &old).unwrap();
        // room for three more. Faults from number `first` on are present, those before it are repaired
        for first in 0..=steps.len() {
            let bad = |n: usize| n >= first;
            let mut p = proofs(10, if bad(10) { 4 } else { 3 });
            if bad(9) { p[1] = old[0]; }
            if bad(8) { p[2] = p[0]; }
            let mut data = rdata(&p); if bad(7) { data.push(0); } if bad(0) { data.clear(); }
            let mut sig = if bad(11) { other.seal(&reg.key, &a.key, &p) } else if bad(12) { i.seal(&reg.key, &pk(9), &p) } else { i.seal(&reg.key, &a.key, &p) };
            if bad(3) { sig.data_mut()[..8].copy_from_slice(RAW); }
            let mut key = if bad(5) { other.key.clone() } else if bad(6) { same.key.clone() } else { i.key.clone() };
            let mut r = reg.clone(); if bad(2) { r = r.owned(pk(0x99)); }
            let mut who = a.clone().signs(!bad(4));
            let got = if bad(1) { run(&mut [&mut r, &mut who, &mut key], &data) } else { run(&mut [&mut r, &mut who, &mut key, &mut sig], &data) };
            assert_eq!(got, steps.get(first).map_or(Ok(()), |x| Err(x.1)), "fault {first}");
            assert_eq!(Registry::read(r.data()).unwrap().len(), if first == steps.len() { 4 } else { 1 });
        }
        // no proofs at all: the same step as a wrong length, so a wrong key answers before it, and it answers before a false seal
        let mut wrong = i.seal(&reg.key, &pk(9), &old);
        assert_eq!(record(&mut reg, &mut a, &mut same, &mut wrong, &[]), Err(BAD_KEY));
        assert_eq!(record(&mut reg, &mut a, &mut i, &mut wrong, &[]), Err(EMPTY));
    }
}

/// The name of the protocol and of its ground goes into a registry as an ordinary proof of the first batch (PROTOCOL.md, schedule B):
/// it takes one place, it stands for good, and it is not taken twice. naming.test.mjs computes the same number.
#[test]
fn the_name_is_an_ordinary_proof_and_stands_once() {
    let name = |registry: &[u8], manifest: &[u8]| solana_program::hash::hashv(&[b"QWS-007/name/v0", registry, &solana_program::hash::hash(manifest).to_bytes()]).to_bytes();
    assert_eq!(hex::encode(name(&[1; 32], b"manifest")), "09f19d57da32ac3b0f8f9c6f9eebc7ee1155a8d68e742a41c6407a16a6cb1bc0");
    for mut i in both() {
        let mut reg = i.create(3, 4); let mut a = sender(8);
        let named = [name(&reg.key.to_bytes(), b"manifest")]; let rest = proofs(1, 2);
        let mut s = i.seal(&reg.key, &a.key, &named); record(&mut reg, &mut a, &mut i, &mut s, &named).unwrap();
        let mut s = i.seal(&reg.key, &a.key, &rest); record(&mut reg, &mut a, &mut i, &mut s, &rest).unwrap();
        let mut s = i.seal(&reg.key, &a.key, &named); assert_eq!(record(&mut reg, &mut a, &mut i, &mut s, &named), Err(REPLAY));
        assert_eq!(Registry::read(reg.data()).unwrap().len(), 3);
    }
}

/// The vectors file is what this code computes; qws007.test.mjs recomputes the same values in JavaScript.
#[test]
fn vectors_match() {
    let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../qws/qws007-vectors.json");
    let v: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let h = |x: &serde_json::Value| -> Hash { hex::decode(x.as_str().unwrap()).unwrap().try_into().unwrap() };
    let list = v["cases"].as_array().unwrap(); assert!(list.len() >= 3);
    for c in list {
        let p: Vec<Hash> = c["proofs"].as_array().unwrap().iter().map(h).collect();
        let (e, a) = (c["epoch"].as_str().unwrap().parse().unwrap(), c["algorithm"].as_u64().unwrap() as u8);
        assert_eq!(digest(&h(&c["program"]), &h(&c["mint"]), &h(&c["registry"]), a, &h(&c["sender"]), e, &p), h(&c["digest"]));
        let mut es: Vec<Hash> = p.iter().map(|x| entry(x, &h(&c["mint"]), e)).collect();
        assert_eq!(es, c["entries"].as_array().unwrap().iter().map(h).collect::<Vec<_>>());
        es.sort();
        assert_eq!(next_proof(&h(&c["registry"]), &h(&c["next"]), &es.concat()), h(&c["nextProof"]));
        assert_eq!(key_hash(a, &h(&c["keySample"])), h(&c["keyHash"]));
    }
}

/// The bytes that go under SHA-256, put together from the layout in the vectors file and from nothing else.
fn laid_out(rule: &serde_json::Value, value: &dyn Fn(&str) -> serde_json::Value) -> Vec<u8> {
    let mut out = vec![];
    for f in rule["fields"].as_array().unwrap() {
        let (name, kind) = (f[0].as_str().unwrap(), f[1].as_str().unwrap());
        let v = if kind == "text" { f[2].clone() } else { value(name) };
        let num = || v.as_str().map_or_else(|| v.as_u64().unwrap(), |s| s.parse::<u64>().unwrap());
        let h = |x: &serde_json::Value| hex::decode(x.as_str().unwrap()).unwrap();
        let b = match kind {
            "text" => v.as_str().unwrap().as_bytes().to_vec(),
            "bytes32" => { let b = h(&v); assert_eq!(b.len(), 32); b }
            "bytes" => h(&v),
            "bytes32[]" => v.as_array().unwrap().iter().flat_map(h).collect(),
            "u8" => vec![u8::try_from(num()).unwrap()],
            "u16le" => u16::try_from(num()).unwrap().to_le_bytes().to_vec(),
            "u32le" => u32::try_from(num()).unwrap().to_le_bytes().to_vec(),
            "u64le" => num().to_le_bytes().to_vec(),
            other => panic!("no such type: {other}"),
        };
        match rule["lengthBefore"].as_str() { None => (), Some("u32be") => out.extend((b.len() as u32).to_be_bytes()), Some(o) => panic!("{o}") }
        out.extend(b);
    }
    out
}
/// Layout 0, field by field, gives the same hashes as the program, and the file of layout 0 is frozen: a field that is added, moved
/// or widened needs a new version with vectors of its own. The program on devnet is locked and speaks layout 0 for good.
#[test]
fn the_vectors_name_their_byte_layout_and_layout_0_is_frozen() {
    let file = std::fs::read(concat!(env!("CARGO_MANIFEST_DIR"), "/../../qws/qws007-vectors.json")).unwrap();
    let sha = |b: &[u8]| hex::encode(solana_program::hash::hash(b).to_bytes());
    // the version stands at a fixed place, before the parser: a file of another version is refused by its first bytes
    assert!(file.starts_with(b"{\"format\":\"QWS-007/vectors/v0\",\n"));
    let v: serde_json::Value = serde_json::from_slice(&file).unwrap();
    assert_eq!(v["layout"]["version"], 0);
    assert_eq!(sha(&file), "f7aabb91b7fd4d82a99cf1341ef332c2932433d4ac051e67c07ca28fd9a30bf3");
    for c in v["cases"].as_array().unwrap() {
        let mut sorted: Vec<String> = c["entries"].as_array().unwrap().iter().map(|e| e.as_str().unwrap().into()).collect(); sorted.sort();
        let of = |name: &str| match name { "count" => c["proofs"].as_array().unwrap().len().into(), "sortedEntries" => sorted.clone().into(), n => c[n].clone() };
        for name in ["digest", "keyHash", "nextProof"] { assert_eq!(sha(&laid_out(&v["layout"][name], &of)), c[name], "{name}"); }
        for (i, p) in c["proofs"].as_array().unwrap().iter().enumerate() {
            let one = |name: &str| if name == "proof" { p.clone() } else { of(name) };
            assert_eq!(sha(&laid_out(&v["layout"]["entry"], &one)), c["entries"][i]);
        }
    }
}

/// Not a check: signs the digests of the VM run (tests-svm/qws.sealed-vm.env.mjs) with one-time test keys: the Falcon-512 key is
/// new in every run, the ML-DSA-44 key comes from a fixed test seed.
#[test]
#[ignore]
fn vm_fixture() {
    let dir = concat!(env!("CARGO_MANIFEST_DIR"), "/target/");
    let req: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(format!("{dir}vm-request.json")).unwrap()).unwrap();
    let mut out = serde_json::Map::new();
    for i in both() {
        let sigs: Vec<String> = req[i.alg.to_string()].as_array().unwrap().iter()
            .map(|d| hex::encode(i.sign(&hex::decode(d.as_str().unwrap()).unwrap().try_into().unwrap()))).collect();
        out.insert(i.alg.to_string(), serde_json::json!({ "raw": hex::encode(&i.raw), "prepared": hex::encode(&i.key.data()[KEY_HEADER..]), "sigs": sigs }));
    }
    std::fs::write(format!("{dir}vm-fixture.json"), serde_json::to_string(&out).unwrap()).unwrap();
}

/// Not a check: signs the digests of the devnet run (devnet/sealed.ts) with keys made for this run only. The secret
/// halves stay in this process and are gone when it ends.
#[test]
#[ignore]
fn devnet_fixture() {
    use rand_core::RngCore;
    let dir = std::env::var("QWS_FIXTURE_DIR").expect("QWS_FIXTURE_DIR");
    let seed = || { let mut s = [0u8; 32]; rand_core::OsRng.fill_bytes(&mut s); s };
    let req: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(format!("{dir}/request.json")).unwrap()).unwrap();
    let mut out = serde_json::Map::new();
    for (own, other) in [(Issuer::falcon(0x20), Issuer::falcon(0x24)), (Issuer::mldsa_from(0x30, seed()), Issuer::mldsa_from(0x34, seed()))] {
        let mut one = serde_json::Map::new();
        for (who, i) in [("own", &own), ("other", &other)] {
            let sigs: serde_json::Map<String, serde_json::Value> = req[own.alg.to_string()][who].as_object().unwrap().iter()
                .map(|(name, d)| (name.clone(), hex::encode(i.sign(&hex::decode(d.as_str().unwrap()).unwrap().try_into().unwrap())).into())).collect();
            one.insert(who.into(), serde_json::json!({ "raw": hex::encode(&i.raw), "prepared": hex::encode(&i.key.data()[KEY_HEADER..]), "sigs": sigs }));
        }
        out.insert(own.alg.to_string(), one.into());
    }
    std::fs::write(format!("{dir}/fixture.json"), serde_json::to_string(&out).unwrap()).unwrap();
}
