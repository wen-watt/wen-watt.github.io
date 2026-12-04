//! Cross-check: our 82-byte mint reader against the official SPL Token `Mint` (Pack).
//! If the layout ever changed, these checks would fail before any page claimed otherwise.
use qws_core::wen_custody::{self, WEN_MINT, TOKEN_PROGRAM, MINT_LEN};
use solana_program::{program_option::COption, program_pack::Pack, pubkey::Pubkey};
use spl_token::state::Mint;

fn pack(m: Mint) -> Vec<u8> {
    let mut d = vec![0u8; Mint::LEN];
    Mint::pack(m, &mut d).unwrap();
    d
}

#[test]
fn official_mint_length_is_82() {
    assert_eq!(Mint::LEN, MINT_LEN);
}

#[test]
fn our_reader_agrees_with_spl_token_without_authorities() {
    let m = Mint { mint_authority: COption::None, supply: 72_900_000_000_000_000, decimals: 5, is_initialized: true, freeze_authority: COption::None };
    let f = wen_custody::parse(WEN_MINT, TOKEN_PROGRAM, &pack(m)).unwrap();
    assert_eq!((f.supply, f.decimals, f.initialized, f.mint_authority, f.freeze_authority), (m.supply, 5, true, None, None));
    assert_eq!(wen_custody::check_is_wen(&f), Ok(()));
}

#[test]
fn our_reader_agrees_with_spl_token_with_authorities() {
    let a = Pubkey::new_unique();
    let b = Pubkey::new_unique();
    let m = Mint { mint_authority: COption::Some(a), supply: 1, decimals: 9, is_initialized: true, freeze_authority: COption::Some(b) };
    let f = wen_custody::parse(WEN_MINT, TOKEN_PROGRAM, &pack(m)).unwrap();
    assert_eq!(f.mint_authority, Some(a.to_bytes()));
    assert_eq!(f.freeze_authority, Some(b.to_bytes()));
    assert_eq!(wen_custody::check_is_wen(&f), Err(wen_custody::Breach::MintAuthorityPresent));
}

#[test]
fn spl_token_reads_what_we_write_and_we_refuse_what_it_refuses() {
    let m = Mint { mint_authority: COption::None, supply: 42, decimals: 5, is_initialized: true, freeze_authority: COption::None };
    let d = pack(m);
    assert_eq!(Mint::unpack(&d).unwrap(), m);
    let mut bad = d.clone();
    bad[0] = 7; // invalid option tag
    assert!(Mint::unpack_from_slice(&bad).is_err());
    assert!(wen_custody::parse(WEN_MINT, TOKEN_PROGRAM, &bad).is_err());
}

#[test]
fn a_removed_authority_may_leave_old_bytes_and_still_means_none() {
    // SPL Token clears only the 4-byte tag when an authority is removed; the old 32 key bytes stay.
    // Both the official reader and ours must still read "no authority".
    let old = Pubkey::new_unique();
    let mut d = pack(Mint { mint_authority: COption::Some(old), supply: 7, decimals: 5, is_initialized: true, freeze_authority: COption::Some(old) });
    d[0..4].copy_from_slice(&[0, 0, 0, 0]);
    d[46..50].copy_from_slice(&[0, 0, 0, 0]);
    assert_eq!(&d[4..36], old.as_ref());
    let m = Mint::unpack(&d).unwrap();
    assert_eq!((m.mint_authority, m.freeze_authority), (COption::None, COption::None));
    let f = wen_custody::parse(WEN_MINT, TOKEN_PROGRAM, &d).unwrap();
    assert_eq!((f.mint_authority, f.freeze_authority), (None, None));
    assert_eq!(wen_custody::check_is_wen(&f), Ok(()));
}

/// The live WEN mint, copied from Solana mainnet at slot 477,533,685 (2026-12-05), see
/// tests-svm/wen-mint-snapshot.json. Copied from the chain, never rebuilt from fields.
const LIVE_WEN_MINT_HEX: &str = "00000000f6fbafa8e3b1aa2f417a79dc4c78126e7a1f0b8d22043815bc5b84a2dfa98f21aed041607b7a02010501000000000000000000000000000000000000000000000000000000000000000000000000";

fn hex(s: &str) -> Vec<u8> {
    (0..s.len()).step_by(2).map(|i| u8::from_str_radix(&s[i..i + 2], 16).unwrap()).collect()
}

#[test]
fn the_live_wen_mint_snapshot_reads_the_same_in_both_readers() {
    let d = hex(LIVE_WEN_MINT_HEX);
    assert_eq!(d.len(), Mint::LEN);
    assert!(d[4..36].iter().any(|&b| b != 0), "old mint-authority key bytes are still there");
    let m = Mint::unpack(&d).unwrap();
    assert_eq!((m.mint_authority, m.freeze_authority, m.decimals, m.supply), (COption::None, COption::None, 5, 72_755_214_305_841_326));
    let f = wen_custody::parse(WEN_MINT, TOKEN_PROGRAM, &d).unwrap();
    assert_eq!((f.mint_authority, f.freeze_authority, f.supply), (None, None, 72_755_214_305_841_326));
    assert_eq!(wen_custody::check_is_wen(&f), Ok(()));
}

#[test]
fn two_live_readings_show_supply_only_went_down() {
    // Reading 1: v3 run, mainnet slot 477,517,132, supply 72,755,214,485,107,483 (from the unedited log).
    // Reading 2: the snapshot above, slot 477,533,685.
    let later = wen_custody::parse(WEN_MINT, TOKEN_PROGRAM, &hex(LIVE_WEN_MINT_HEX)).unwrap();
    let mut earlier = later;
    earlier.supply = 72_755_214_485_107_483;
    let burned = wen_custody::check_history((477_517_132, &earlier), (477_533_685, &later)).unwrap();
    assert_eq!(burned, 179_266_157); // about 1,792.66 WEN burned between the two readings
}
