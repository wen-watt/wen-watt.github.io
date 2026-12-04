//! Fuzzing with a fixed seed (reproducible on any machine, no extra tools):
//! hundreds of thousands of random and corrupted inputs to the 82-byte mint reader, the nullifier
//! registry and the threshold state. Nothing may panic; every input is either read correctly or refused.
use qws_core::nullifier::{self, NullifierError, Registry};
use qws_core::threshold;
use qws_core::wen_custody::{self, MINT_LEN, TOKEN_PROGRAM, WEN_MINT};
use solana_program::{program_option::COption, program_pack::Pack};
use spl_token::state::Mint;
use std::collections::BTreeSet;

/// xorshift64*: tiny, deterministic, good enough to spread inputs.
struct Rng(u64);
impl Rng {
    fn next(&mut self) -> u64 {
        self.0 ^= self.0 >> 12;
        self.0 ^= self.0 << 25;
        self.0 ^= self.0 >> 27;
        self.0.wrapping_mul(0x2545_F491_4F6C_DD1D)
    }
    fn byte(&mut self) -> u8 {
        self.next() as u8
    }
    fn below(&mut self, n: u64) -> u64 {
        self.next() % n
    }
    fn fill(&mut self, b: &mut [u8]) {
        for x in b {
            *x = self.byte();
        }
    }
}

const LIVE_WEN_MINT_HEX: &str = "00000000f6fbafa8e3b1aa2f417a79dc4c78126e7a1f0b8d22043815bc5b84a2dfa98f21aed041607b7a02010501000000000000000000000000000000000000000000000000000000000000000000000000"; // same bytes as spl_layout.rs, generated from the snapshot, never typed
fn hex(s: &str) -> Vec<u8> {
    let v: Vec<u8> = (0..s.len()).step_by(2).map(|i| u8::from_str_radix(&s[i..i + 2], 16).unwrap()).collect();
    assert_eq!(v.len(), MINT_LEN, "the snapshot must be exactly 82 bytes");
    v
}

/// Make a random byte more likely to hit the interesting values of a tag or flag.
fn edgy(r: &mut Rng) -> u8 {
    [0, 1, 2, 0xff, r.byte()][r.below(5) as usize]
}

#[test]
fn fuzz_mint_reader_agrees_with_the_official_one_on_200k_inputs() {
    let mut r = Rng(0x5157_5345_4544_0001);
    let (mut ok, mut refused) = (0u32, 0u32);
    for _ in 0..200_000 {
        let mut d = vec![0u8; MINT_LEN];
        r.fill(&mut d);
        // bias the tags and the initialized flag towards their edges
        for at in [0usize, 46] {
            d[at] = edgy(&mut r);
            if r.below(2) == 0 {
                d[at + 1..at + 4].fill(0);
            }
        }
        d[45] = edgy(&mut r);
        let ours = wen_custody::parse(WEN_MINT, TOKEN_PROGRAM, &d);
        let official = Mint::unpack_from_slice(&d);
        assert_eq!(ours.is_ok(), official.is_ok(), "readers disagree on {d:02x?}");
        if let (Ok(f), Ok(m)) = (ours, official) {
            ok += 1;
            assert_eq!(f.supply, m.supply);
            assert_eq!(f.decimals, m.decimals);
            assert_eq!(f.initialized, m.is_initialized);
            assert_eq!(f.mint_authority, Option::from(m.mint_authority).map(|k: solana_program::pubkey::Pubkey| k.to_bytes()));
            assert_eq!(f.freeze_authority, Option::from(m.freeze_authority).map(|k: solana_program::pubkey::Pubkey| k.to_bytes()));
        } else {
            refused += 1;
        }
    }
    println!("mint reader: {ok} read, {refused} refused, readers agreed on every one");
    assert!(ok > 1_000 && refused > 1_000, "both paths exercised: ok {ok}, refused {refused}");
}

#[test]
fn fuzz_wrong_lengths_are_refused_never_read() {
    let mut r = Rng(0x5157_5345_4544_0002);
    for len in 0..300usize {
        if len == MINT_LEN {
            continue;
        }
        let mut d = vec![0u8; len];
        r.fill(&mut d);
        assert!(wen_custody::parse(WEN_MINT, TOKEN_PROGRAM, &d).is_err());
    }
}

#[test]
fn fuzz_corrupted_live_wen_mint_passes_check_wen_only_if_the_facts_survive() {
    let live = hex(LIVE_WEN_MINT_HEX);
    let mut r = Rng(0x5157_5345_4544_0003);
    for _ in 0..100_000 {
        let mut d = live.clone();
        for _ in 0..=r.below(4) {
            let at = r.below(MINT_LEN as u64) as usize;
            d[at] = if r.below(3) == 0 { edgy(&mut r) } else { r.byte() };
        }
        let facts_hold = d[0..4] == [0, 0, 0, 0] && d[46..50] == [0, 0, 0, 0] && d[45] == 1;
        let verdict = wen_custody::parse(WEN_MINT, TOKEN_PROGRAM, &d).map(|f| wen_custody::check_is_wen(&f).is_ok()).unwrap_or(false);
        assert_eq!(verdict, facts_hold, "CheckWen verdict wrong for {d:02x?}");
        // the official reader agrees that no authority exists exactly when the tags are zero
        if let Ok(m) = Mint::unpack_from_slice(&d) {
            assert_eq!(m.mint_authority == COption::None, d[0..4] == [0, 0, 0, 0]);
        }
    }
}

#[test]
fn fuzz_registry_layout_random_buffers_never_panic() {
    let mut r = Rng(0x5157_5345_4544_0004);
    for _ in 0..100_000 {
        let cap = r.below(12) as u32;
        let len = if r.below(2) == 0 { nullifier::space(cap) } else { r.below(500) as usize };
        let mut d = vec![0u8; len];
        r.fill(&mut d);
        if d.len() >= 12 && r.below(2) == 0 {
            d[0..4].copy_from_slice(nullifier::MAGIC);
            d[4..8].copy_from_slice(&cap.to_le_bytes());
            d[8..12].copy_from_slice(&(r.below(cap as u64 + 3) as u32).to_le_bytes());
        }
        let expect = d.len() >= nullifier::HEADER
            && &d[0..4] == nullifier::MAGIC
            && d.len() == nullifier::space(u32::from_le_bytes(d[4..8].try_into().unwrap()))
            && u32::from_le_bytes(d[8..12].try_into().unwrap()) <= u32::from_le_bytes(d[4..8].try_into().unwrap());
        assert_eq!(Registry::load(&mut d).is_ok(), expect);
    }
}

#[test]
fn fuzz_registry_against_a_simple_model_for_50k_operations() {
    let mut r = Rng(0x5157_5345_4544_0005);
    for round in 0..50 {
        let cap = 1 + r.below(40) as u32;
        let mut d = vec![0u8; nullifier::space(cap)];
        nullifier::init(&mut d, &[7; 32], cap).unwrap();
        let mut model = BTreeSet::new();
        let pool: Vec<[u8; 32]> = (0..cap * 2).map(|_| { let mut k = [0u8; 32]; r.fill(&mut k); k }).collect();
        for _ in 0..1_000 {
            let n = pool[r.below(pool.len() as u64) as usize];
            let mut reg = Registry::load(&mut d).unwrap();
            let got = reg.consume(&n);
            let want = if model.contains(&n) {
                Err(NullifierError::Replay)
            } else if model.len() as u32 >= cap {
                Err(NullifierError::Full)
            } else {
                model.insert(n);
                Ok(())
            };
            assert_eq!(got, want, "round {round}");
            assert_eq!(reg.len() as usize, model.len());
        }
        // stored entries are exactly the model, in sorted order
        let reg = Registry::load(&mut d).unwrap();
        for n in &pool {
            assert_eq!(reg.contains(n), model.contains(n));
        }
        let stored: Vec<&[u8]> = (0..model.len()).map(|i| &d[nullifier::HEADER + 32 * i..nullifier::HEADER + 32 * (i + 1)]).collect();
        let want: Vec<&[u8]> = model.iter().map(|k| k.as_slice()).collect();
        assert_eq!(stored, want);
    }
}

#[test]
fn fuzz_threshold_state_random_bytes_are_read_canonically_or_refused() {
    let mut r = Rng(0x5157_5345_4544_0006);
    let flag_active = 14 + 32 * threshold::MAX_SIGNERS;
    let flag_pending = flag_active + 33;
    let (mut ok, mut refused) = (0u32, 0u32);
    for _ in 0..100_000 {
        let mut d = vec![0u8; threshold::SPACE];
        r.fill(&mut d);
        d[0..4].copy_from_slice(threshold::MAGIC);
        d[4] = 1 + r.below(threshold::MAX_SIGNERS as u64) as u8;
        d[5] = 1 + r.below(d[4] as u64) as u8;
        d[flag_active] = edgy(&mut r);
        d[flag_pending] = edgy(&mut r);
        match threshold::State::read(&d) {
            Ok(s) => {
                ok += 1;
                // a state that was accepted must write back to exactly the same flags
                let mut back = vec![0u8; threshold::SPACE];
                s.write(&mut back).unwrap();
                assert!(d[flag_active] <= 1 && d[flag_pending] <= 1, "accepted a non-canonical flag {} / {}", d[flag_active], d[flag_pending]);
                assert_eq!(back[flag_active], d[flag_active]);
                assert_eq!(back[flag_pending], d[flag_pending]);
            }
            Err(_) => refused += 1,
        }
    }
    assert!(ok > 1_000 && refused > 1_000, "ok {ok}, refused {refused}");
}
