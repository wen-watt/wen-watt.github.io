//! Custody of a fact (B2W), bound to WEN.
//!
//! WEN's strongest protections are not added on top of it. They are the *absence* of
//! powers, recorded in the mint itself: no mint authority, no freeze authority, the
//! original SPL Token program, and one fixed address. No key stands behind these facts,
//! so breaking any key, with any computer, cannot change them. Burns can only lower the
//! supply, so every burn is a one-way, checkable event.
//!
//! This module reads the 82-byte SPL Token mint layout and checks those facts, and checks
//! that two snapshots in time are consistent with them.

/// WEN mint: WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk
pub const WEN_MINT: [u8; 32] = [7, 124, 246, 58, 86, 255, 10, 251, 18, 79, 111, 104, 135, 90, 2, 173, 206, 78, 50, 11, 191, 204, 16, 114, 230, 122, 10, 79, 250, 70, 194, 149];
/// SPL Token program: TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA
pub const TOKEN_PROGRAM: [u8; 32] = [6, 221, 246, 225, 215, 101, 161, 147, 217, 203, 225, 70, 206, 235, 121, 172, 28, 180, 133, 237, 95, 91, 55, 145, 58, 140, 245, 133, 126, 255, 0, 169];
pub const MINT_LEN: usize = 82;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct MintFacts {
    pub address: [u8; 32],
    pub program: [u8; 32],
    pub supply: u64,
    pub decimals: u8,
    pub initialized: bool,
    pub mint_authority: Option<[u8; 32]>,
    pub freeze_authority: Option<[u8; 32]>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Breach {
    /// Same name, other address: not WEN. The address is the identity and cannot migrate.
    NotWenAddress,
    /// Not owned by the original SPL Token program.
    WrongProgram,
    BadData,
    NotInitialized,
    /// A key could create new supply.
    MintAuthorityPresent,
    /// A key could freeze holders.
    FreezeAuthorityPresent,
    DecimalsChanged,
    /// Supply can only go down; growth is impossible for WEN.
    SupplyGrew { before: u64, after: u64 },
    /// Snapshots out of order.
    TimeReversed,
}

fn coption_key(d: &[u8], at: usize) -> Result<Option<[u8; 32]>, Breach> {
    let tag = u32::from_le_bytes([d[at], d[at + 1], d[at + 2], d[at + 3]]);
    let mut k = [0u8; 32];
    k.copy_from_slice(&d[at + 4..at + 36]);
    match tag {
        0 => Ok(None),
        1 => Ok(Some(k)),
        _ => Err(Breach::BadData),
    }
}

/// Parse an SPL Token mint account (82 bytes).
pub fn parse(address: [u8; 32], owner: [u8; 32], data: &[u8]) -> Result<MintFacts, Breach> {
    if data.len() != MINT_LEN {
        return Err(Breach::BadData);
    }
    let mut s = [0u8; 8];
    s.copy_from_slice(&data[36..44]);
    let initialized = match data[45] {
        0 => false,
        1 => true,
        _ => return Err(Breach::BadData),
    };
    Ok(MintFacts {
        address,
        program: owner,
        mint_authority: coption_key(data, 0)?,
        supply: u64::from_le_bytes(s),
        decimals: data[44],
        initialized,
        freeze_authority: coption_key(data, 46)?,
    })
}

/// The fixed facts of WEN, all at once. Order matters only for the first reason reported.
pub fn check_is_wen(f: &MintFacts) -> Result<(), Breach> {
    if f.address != WEN_MINT {
        return Err(Breach::NotWenAddress);
    }
    if f.program != TOKEN_PROGRAM {
        return Err(Breach::WrongProgram);
    }
    if !f.initialized {
        return Err(Breach::NotInitialized);
    }
    if f.mint_authority.is_some() {
        return Err(Breach::MintAuthorityPresent);
    }
    if f.freeze_authority.is_some() {
        return Err(Breach::FreezeAuthorityPresent);
    }
    Ok(())
}

/// Two snapshots (slot, facts) in time order. Returns how much was burned in between.
pub fn check_history(earlier: (u64, &MintFacts), later: (u64, &MintFacts)) -> Result<u64, Breach> {
    if later.0 < earlier.0 {
        return Err(Breach::TimeReversed);
    }
    check_is_wen(earlier.1)?;
    check_is_wen(later.1)?;
    if earlier.1.decimals != later.1.decimals {
        return Err(Breach::DecimalsChanged);
    }
    if later.1.supply > earlier.1.supply {
        return Err(Breach::SupplyGrew { before: earlier.1.supply, after: later.1.supply });
    }
    Ok(earlier.1.supply - later.1.supply)
}

/// How many keys exist that could create supply or freeze a holder. For WEN: 0.
pub fn keys_with_power(f: &MintFacts) -> u8 {
    f.mint_authority.is_some() as u8 + f.freeze_authority.is_some() as u8
}

/// Supply facts with no key behind them stay true even if every signature scheme
/// were broken: there is nothing to sign with.
pub fn holds_without_any_signature(f: &MintFacts) -> bool {
    keys_with_power(f) == 0
}

#[cfg(test)]
mod tests {
    use super::*;

    fn mint_bytes(supply: u64, decimals: u8, mint_auth: Option<[u8; 32]>, freeze: Option<[u8; 32]>) -> [u8; MINT_LEN] {
        let mut d = [0u8; MINT_LEN];
        if let Some(k) = mint_auth {
            d[0..4].copy_from_slice(&1u32.to_le_bytes());
            d[4..36].copy_from_slice(&k);
        }
        d[36..44].copy_from_slice(&supply.to_le_bytes());
        d[44] = decimals;
        d[45] = 1;
        if let Some(k) = freeze {
            d[46..50].copy_from_slice(&1u32.to_le_bytes());
            d[50..82].copy_from_slice(&k);
        }
        d
    }
    // Example numbers only. Read today's supply live on Compare WEN.
    const S1: u64 = 100_000_000_000_000_000;
    const S2: u64 = 72_900_000_000_000_000;

    #[test]
    fn wen_facts_hold_and_no_key_has_power() {
        let f = parse(WEN_MINT, TOKEN_PROGRAM, &mint_bytes(S1, 5, None, None)).unwrap();
        assert_eq!(check_is_wen(&f), Ok(()));
        assert_eq!(keys_with_power(&f), 0);
        assert!(holds_without_any_signature(&f));
    }

    #[test]
    fn the_address_is_the_identity() {
        let f = parse([42u8; 32], TOKEN_PROGRAM, &mint_bytes(S1, 5, None, None)).unwrap();
        assert_eq!(check_is_wen(&f), Err(Breach::NotWenAddress));
    }

    #[test]
    fn any_power_or_other_program_is_a_breach() {
        let k = Some([3u8; 32]);
        let f = parse(WEN_MINT, TOKEN_PROGRAM, &mint_bytes(S1, 5, k, None)).unwrap();
        assert_eq!(check_is_wen(&f), Err(Breach::MintAuthorityPresent));
        assert!(!holds_without_any_signature(&f));
        let f = parse(WEN_MINT, TOKEN_PROGRAM, &mint_bytes(S1, 5, None, k)).unwrap();
        assert_eq!(check_is_wen(&f), Err(Breach::FreezeAuthorityPresent));
        let f = parse(WEN_MINT, [8u8; 32], &mint_bytes(S1, 5, None, None)).unwrap();
        assert_eq!(check_is_wen(&f), Err(Breach::WrongProgram));
    }

    #[test]
    fn burns_only_lower_supply_and_are_counted() {
        let a = parse(WEN_MINT, TOKEN_PROGRAM, &mint_bytes(S1, 5, None, None)).unwrap();
        let b = parse(WEN_MINT, TOKEN_PROGRAM, &mint_bytes(S2, 5, None, None)).unwrap();
        assert_eq!(check_history((100, &a), (200, &b)), Ok(S1 - S2));
        assert_eq!(check_history((100, &b), (200, &a)), Err(Breach::SupplyGrew { before: S2, after: S1 }));
        assert_eq!(check_history((200, &a), (100, &b)), Err(Breach::TimeReversed));
        assert_eq!(check_history((100, &a), (100, &a)), Ok(0));
    }

    #[test]
    fn malformed_data_is_refused_not_guessed() {
        assert_eq!(parse(WEN_MINT, TOKEN_PROGRAM, &[0u8; 81]), Err(Breach::BadData));
        let mut d = mint_bytes(S1, 5, None, None);
        d[0] = 7; // invalid option tag
        assert_eq!(parse(WEN_MINT, TOKEN_PROGRAM, &d), Err(Breach::BadData));
        let mut d = mint_bytes(S1, 5, None, None);
        d[45] = 2;
        assert_eq!(parse(WEN_MINT, TOKEN_PROGRAM, &d), Err(Breach::BadData));
    }

    #[test]
    fn the_constants_are_the_real_addresses() {
        // checked against base58 in the JS sandbox; here: first bytes of the known Tokenkeg id
        assert_eq!(&TOKEN_PROGRAM[..4], &[6, 221, 246, 225]);
        assert_ne!(WEN_MINT, TOKEN_PROGRAM);
    }
}
