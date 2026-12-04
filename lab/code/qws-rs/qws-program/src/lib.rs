//! Quantum Wen Save sandbox program for Solana (QWS-001, QWS-002, WEN custody check).
//!
//! Not audited. Devnet only. The rules live in `qws-core`; this file only maps accounts
//! and instruction bytes onto them.
//!
//! Instructions (first byte):
//! - 0 `InitRegistry { capacity: u32 }`            accounts: [registry (w), mint]
//! - 1 `UseProof { proof: [u8;32], epoch: u64 }`   accounts: [registry (w), sender (signer)]
//! - 2 `InitThreshold { t: u8, window: u64, n x signer [u8;32] }` accounts: [state (w)]
//! - 3 `Propose { root: [u8;32] }`                 accounts: [state (w), clock, proposer (signer), approvers... (signers)]
//! - 4 `Veto`                                      accounts: [state (w), clock, signer]
//! - 5 `Finalize`                                  accounts: [state (w), clock]
//! - 6 `CheckWen`                                  accounts: [WEN mint]   (read-only, fails on any breach)
use qws_core::{nullifier, threshold, wen_custody};
use solana_program::{
    account_info::AccountInfo, clock::Clock, entrypoint::ProgramResult, msg, program_error::ProgramError, pubkey::Pubkey,
    sysvar::{self, Sysvar},
};

#[cfg(not(feature = "no-entrypoint"))]
solana_program::entrypoint!(process_instruction);

/// Custom error codes, stable for clients and tests.
pub mod err {
    pub const REPLAY: u32 = 1;
    pub const FULL: u32 = 2;
    pub const BAD_REGISTRY: u32 = 3;
    pub const NOT_SIGNER: u32 = 10;
    pub const PENDING: u32 = 11;
    pub const NOT_ENOUGH: u32 = 12;
    pub const NOTHING_PENDING: u32 = 13;
    pub const WINDOW_OPEN: u32 = 14;
    pub const WINDOW_CLOSED: u32 = 15;
    pub const BAD_STATE: u32 = 16;
    pub const NOT_WEN: u32 = 20;
}

fn e(code: u32) -> ProgramError {
    ProgramError::Custom(code)
}

fn map_n(x: nullifier::NullifierError) -> ProgramError {
    use nullifier::NullifierError::*;
    match x {
        Replay => e(err::REPLAY),
        Full => e(err::FULL),
        _ => e(err::BAD_REGISTRY),
    }
}

fn map_t(x: threshold::ThresholdError) -> ProgramError {
    use threshold::ThresholdError::*;
    match x {
        ProposerNotSigner | NotSigner => e(err::NOT_SIGNER),
        UpdatePending => e(err::PENDING),
        NotEnoughApprovals => e(err::NOT_ENOUGH),
        NothingPending => e(err::NOTHING_PENDING),
        WindowOpen => e(err::WINDOW_OPEN),
        WindowClosed => e(err::WINDOW_CLOSED),
        _ => e(err::BAD_STATE),
    }
}

fn owned_writable(program_id: &Pubkey, a: &AccountInfo) -> ProgramResult {
    if a.owner != program_id {
        return Err(ProgramError::IncorrectProgramId);
    }
    if !a.is_writable {
        return Err(ProgramError::InvalidAccountData);
    }
    Ok(())
}

fn clock_slot(a: &AccountInfo) -> Result<u64, ProgramError> {
    if a.key != &sysvar::clock::ID {
        return Err(ProgramError::InvalidArgument);
    }
    Ok(Clock::from_account_info(a)?.slot)
}

fn take<const N: usize>(d: &[u8], at: usize) -> Result<[u8; N], ProgramError> {
    d.get(at..at + N).and_then(|s| s.try_into().ok()).ok_or(ProgramError::InvalidInstructionData)
}

pub fn process_instruction(program_id: &Pubkey, accounts: &[AccountInfo], data: &[u8]) -> ProgramResult {
    let (&tag, rest) = data.split_first().ok_or(ProgramError::InvalidInstructionData)?;
    match tag {
        0 => {
            let [registry, mint, ..] = accounts else { return Err(ProgramError::NotEnoughAccountKeys) };
            owned_writable(program_id, registry)?;
            let capacity = u32::from_le_bytes(take::<4>(rest, 0)?);
            nullifier::init(&mut registry.try_borrow_mut_data()?, &mint.key.to_bytes(), capacity).map_err(map_n)
        }
        1 => {
            // The proof is accepted only from its signer; the nullifier is computed here,
            // never supplied by the caller. So no one can pre-register someone else's proof.
            let [registry, sender, ..] = accounts else { return Err(ProgramError::NotEnoughAccountKeys) };
            owned_writable(program_id, registry)?;
            if !sender.is_signer {
                return Err(ProgramError::MissingRequiredSignature);
            }
            let proof = take::<32>(rest, 0)?;
            let epoch = u64::from_le_bytes(take::<8>(rest, 32)?);
            let mut d = registry.try_borrow_mut_data()?;
            let mut r = nullifier::Registry::load(&mut d).map_err(map_n)?;
            // SHA-256 through the runtime's system call: same bytes, same result, far fewer compute units.
            let n = nullifier::nullifier_with(&proof, &sender.key.to_bytes(), &r.mint(), epoch, |parts| solana_program::hash::hashv(parts).to_bytes());
            r.consume(&n).map_err(map_n)?;
            msg!("QWS-001: proof used once, {} of {}", r.len(), r.capacity());
            Ok(())
        }
        2 => {
            let [state, ..] = accounts else { return Err(ProgramError::NotEnoughAccountKeys) };
            owned_writable(program_id, state)?;
            let t = *rest.first().ok_or(ProgramError::InvalidInstructionData)?;
            let window = u64::from_le_bytes(take::<8>(rest, 1)?);
            let keys = &rest[9..];
            if keys.is_empty() || keys.len() % 32 != 0 {
                return Err(ProgramError::InvalidInstructionData);
            }
            let mut signers = [[0u8; 32]; threshold::MAX_SIGNERS];
            let n = keys.len() / 32;
            if n > threshold::MAX_SIGNERS {
                return Err(e(err::BAD_STATE));
            }
            for (i, s) in signers.iter_mut().take(n).enumerate() {
                *s = take::<32>(keys, 32 * i)?;
            }
            let mut d = state.try_borrow_mut_data()?;
            if d.get(0..4) == Some(threshold::MAGIC.as_slice()) {
                return Err(ProgramError::AccountAlreadyInitialized);
            }
            threshold::State::new(&signers[..n], t, window).map_err(map_t)?.write(&mut d).map_err(map_t)
        }
        3..=5 => {
            let [state, clock, rest_accounts @ ..] = accounts else { return Err(ProgramError::NotEnoughAccountKeys) };
            owned_writable(program_id, state)?;
            let slot = clock_slot(clock)?;
            let mut d = state.try_borrow_mut_data()?;
            let mut s = threshold::State::read(&d).map_err(map_t)?;
            match tag {
                3 => {
                    let root = take::<32>(rest, 0)?;
                    let (proposer, approvers) = rest_accounts.split_first().ok_or(ProgramError::NotEnoughAccountKeys)?;
                    if !proposer.is_signer {
                        return Err(ProgramError::MissingRequiredSignature);
                    }
                    // Only accounts that actually signed this transaction count as approvals.
                    let mut keys = [[0u8; 32]; 16];
                    let mut k = 0;
                    for a in core::iter::once(proposer).chain(approvers.iter()).filter(|a| a.is_signer).take(16) {
                        keys[k] = a.key.to_bytes();
                        k += 1;
                    }
                    let at = s.propose(&proposer.key.to_bytes(), root, &keys[..k], slot).map_err(map_t)?;
                    msg!("QWS-002: proposed, active after slot {}", at);
                }
                4 => {
                    let signer = rest_accounts.first().ok_or(ProgramError::NotEnoughAccountKeys)?;
                    if !signer.is_signer {
                        return Err(ProgramError::MissingRequiredSignature);
                    }
                    s.veto(&signer.key.to_bytes(), slot).map_err(map_t)?;
                    msg!("QWS-002: vetoed in the window");
                }
                _ => {
                    s.finalize(slot).map_err(map_t)?;
                    msg!("QWS-002: finalized");
                }
            }
            s.write(&mut d).map_err(map_t)
        }
        6 => {
            let [mint, ..] = accounts else { return Err(ProgramError::NotEnoughAccountKeys) };
            let f = wen_custody::parse(mint.key.to_bytes(), mint.owner.to_bytes(), &mint.try_borrow_data()?).map_err(|_| e(err::NOT_WEN))?;
            wen_custody::check_is_wen(&f).map_err(|_| e(err::NOT_WEN))?;
            msg!("WEN custody: no mint authority, no freeze authority, SPL Token, supply {}", f.supply);
            Ok(())
        }
        _ => Err(ProgramError::InvalidInstructionData),
    }
}
