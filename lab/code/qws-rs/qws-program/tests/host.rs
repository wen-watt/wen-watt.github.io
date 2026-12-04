//! Runs `process_instruction` on the host with real `AccountInfo` values.
//! Same code path as on-chain, without a validator. (LiteSVM: see tests-svm/.)
use qws_core::{nullifier, threshold, wen_custody};
use qws_program::{err, process_instruction};
use solana_program::{account_info::AccountInfo, clock::Clock, program_error::ProgramError, pubkey::Pubkey, sysvar};

struct Acc {
    key: Pubkey,
    owner: Pubkey,
    lamports: u64,
    data: Vec<u8>,
    signer: bool,
    writable: bool,
}
impl Acc {
    fn new(key: Pubkey, owner: Pubkey, data: Vec<u8>, signer: bool, writable: bool) -> Self {
        Self { key, owner, lamports: 1_000_000, data, signer, writable }
    }
    fn info(&mut self) -> AccountInfo<'_> {
        AccountInfo::new(&self.key, self.signer, self.writable, &mut self.lamports, &mut self.data, &self.owner, false, 0)
    }
}
fn clock(slot: u64) -> Acc {
    let c = Clock { slot, ..Clock::default() };
    let mut d = vec![0u8; 40];
    d[0..8].copy_from_slice(&c.slot.to_le_bytes());
    Acc::new(sysvar::clock::ID, sysvar::ID, d, false, false)
}
fn run(pid: &Pubkey, accs: &mut [&mut Acc], data: &[u8]) -> Result<(), ProgramError> {
    let infos: Vec<AccountInfo> = accs.iter_mut().map(|a| a.info()).collect();
    process_instruction(pid, &infos, data)
}
fn ix_use(proof: [u8; 32], epoch: u64) -> Vec<u8> {
    let mut v = vec![1u8];
    v.extend_from_slice(&proof);
    v.extend_from_slice(&epoch.to_le_bytes());
    v
}

#[test]
fn qws_001_proof_used_once_by_its_signer_only() {
    let pid = Pubkey::new_unique();
    let mint = Pubkey::new_unique();
    let mut reg = Acc::new(Pubkey::new_unique(), pid, vec![0; nullifier::space(4)], false, true);
    let mut m = Acc::new(mint, Pubkey::new_unique(), vec![], false, false);
    let mut init = vec![0u8];
    init.extend_from_slice(&4u32.to_le_bytes());
    run(&pid, &mut [&mut reg, &mut m], &init).unwrap();

    let alice = Pubkey::new_unique();
    let mut a_signed = Acc::new(alice, Pubkey::default(), vec![], true, false);
    let mut a_not_signed = Acc::new(alice, Pubkey::default(), vec![], false, false);
    // a stranger cannot use (or pre-register) Alice's proof without Alice's signature
    assert_eq!(run(&pid, &mut [&mut reg, &mut a_not_signed], &ix_use([5; 32], 805)), Err(ProgramError::MissingRequiredSignature));
    run(&pid, &mut [&mut reg, &mut a_signed], &ix_use([5; 32], 805)).unwrap();
    assert_eq!(run(&pid, &mut [&mut reg, &mut a_signed], &ix_use([5; 32], 805)), Err(ProgramError::Custom(err::REPLAY)));
    // the same proof bytes from another signer are a different nullifier
    let mut bob = Acc::new(Pubkey::new_unique(), Pubkey::default(), vec![], true, false);
    run(&pid, &mut [&mut reg, &mut bob], &ix_use([5; 32], 805)).unwrap();
}

#[test]
fn qws_001_registry_must_belong_to_the_program_and_fills_up_honestly() {
    let pid = Pubkey::new_unique();
    let mut foreign = Acc::new(Pubkey::new_unique(), Pubkey::new_unique(), vec![0; nullifier::space(1)], false, true);
    let mut m = Acc::new(Pubkey::new_unique(), Pubkey::new_unique(), vec![], false, false);
    let mut init = vec![0u8];
    init.extend_from_slice(&1u32.to_le_bytes());
    assert_eq!(run(&pid, &mut [&mut foreign, &mut m], &init), Err(ProgramError::IncorrectProgramId));

    let mut reg = Acc::new(Pubkey::new_unique(), pid, vec![0; nullifier::space(1)], false, true);
    run(&pid, &mut [&mut reg, &mut m], &init).unwrap();
    let mut s = Acc::new(Pubkey::new_unique(), Pubkey::default(), vec![], true, false);
    run(&pid, &mut [&mut reg, &mut s], &ix_use([1; 32], 1)).unwrap();
    assert_eq!(run(&pid, &mut [&mut reg, &mut s], &ix_use([2; 32], 1)), Err(ProgramError::Custom(err::FULL)));
}

fn init_threshold(pid: &Pubkey, state: &mut Acc, signers: &[Pubkey], t: u8, window: u64) {
    let mut v = vec![2u8, t];
    v.extend_from_slice(&window.to_le_bytes());
    for s in signers {
        v.extend_from_slice(s.as_ref());
    }
    run(pid, &mut [state], &v).unwrap();
}
fn ix_propose(root: [u8; 32]) -> Vec<u8> {
    let mut v = vec![3u8];
    v.extend_from_slice(&root);
    v
}

#[test]
fn qws_002_only_real_signatures_count_and_the_window_holds() {
    let pid = Pubkey::new_unique();
    let keys: Vec<Pubkey> = (0..5).map(|_| Pubkey::new_unique()).collect();
    let mut st = Acc::new(Pubkey::new_unique(), pid, vec![0; threshold::SPACE], false, true);
    init_threshold(&pid, &mut st, &keys, 3, 600);
    let mut signed: Vec<Acc> = keys.iter().map(|k| Acc::new(*k, Pubkey::default(), vec![], true, false)).collect();
    let mut unsigned: Vec<Acc> = keys.iter().map(|k| Acc::new(*k, Pubkey::default(), vec![], false, false)).collect();
    let mut c = clock(100);

    // two signatures plus two listed-but-unsigned keys: not enough
    {
        let (a, b) = signed.split_at_mut(1);
        let (_, rest) = unsigned.split_at_mut(2);
        let (x, y) = rest.split_at_mut(1);
        let r = run(&pid, &mut [&mut st, &mut c, &mut a[0], &mut b[0], &mut x[0], &mut y[0]], &ix_propose([7; 32]));
        assert_eq!(r, Err(ProgramError::Custom(err::NOT_ENOUGH)));
    }
    // three real signatures: proposed
    {
        let (a, rest) = signed.split_at_mut(1);
        let (b, rest) = rest.split_at_mut(1);
        run(&pid, &mut [&mut st, &mut c, &mut a[0], &mut b[0], &mut rest[0]], &ix_propose([7; 32])).unwrap();
    }
    // too early to finalize
    let mut c699 = clock(699);
    assert_eq!(run(&pid, &mut [&mut st, &mut c699], &[5]), Err(ProgramError::Custom(err::WINDOW_OPEN)));
    // a signer vetoes inside the window
    let mut c650 = clock(650);
    run(&pid, &mut [&mut st, &mut c650, &mut signed[4]], &[4]).unwrap();
    let mut c800 = clock(800);
    assert_eq!(run(&pid, &mut [&mut st, &mut c800], &[5]), Err(ProgramError::Custom(err::NOTHING_PENDING)));
    assert_eq!(threshold::State::read(&st.data).unwrap().active, None);
}

#[test]
fn qws_002_finalizes_after_the_window_and_rejects_a_fake_clock() {
    let pid = Pubkey::new_unique();
    let keys: Vec<Pubkey> = (0..3).map(|_| Pubkey::new_unique()).collect();
    let mut st = Acc::new(Pubkey::new_unique(), pid, vec![0; threshold::SPACE], false, true);
    init_threshold(&pid, &mut st, &keys, 2, 10);
    let mut signed: Vec<Acc> = keys.iter().map(|k| Acc::new(*k, Pubkey::default(), vec![], true, false)).collect();
    let mut c = clock(50);
    {
        let (a, rest) = signed.split_at_mut(1);
        run(&pid, &mut [&mut st, &mut c, &mut a[0], &mut rest[0]], &ix_propose([9; 32])).unwrap();
    }
    let mut fake = Acc::new(Pubkey::new_unique(), sysvar::ID, vec![0; 40], false, false);
    assert_eq!(run(&pid, &mut [&mut st, &mut fake], &[5]), Err(ProgramError::InvalidArgument));
    let mut c60 = clock(60);
    run(&pid, &mut [&mut st, &mut c60], &[5]).unwrap();
    assert_eq!(threshold::State::read(&st.data).unwrap().active, Some([9; 32]));
}

fn wen_mint_data(mint_auth: bool) -> Vec<u8> {
    let mut d = vec![0u8; wen_custody::MINT_LEN];
    if mint_auth {
        d[0] = 1;
        d[4..36].copy_from_slice(&[3; 32]);
    }
    d[36..44].copy_from_slice(&72_900_000_000_000_000u64.to_le_bytes());
    d[44] = 5;
    d[45] = 1;
    d
}

#[test]
fn check_wen_passes_for_the_real_facts_and_fails_for_an_impostor_or_a_power() {
    let pid = Pubkey::new_unique();
    let wen = Pubkey::new_from_array(wen_custody::WEN_MINT);
    let token = Pubkey::new_from_array(wen_custody::TOKEN_PROGRAM);
    let mut ok = Acc::new(wen, token, wen_mint_data(false), false, false);
    run(&pid, &mut [&mut ok], &[6]).unwrap();
    let mut impostor = Acc::new(Pubkey::new_unique(), token, wen_mint_data(false), false, false);
    assert_eq!(run(&pid, &mut [&mut impostor], &[6]), Err(ProgramError::Custom(err::NOT_WEN)));
    let mut powered = Acc::new(wen, token, wen_mint_data(true), false, false);
    assert_eq!(run(&pid, &mut [&mut powered], &[6]), Err(ProgramError::Custom(err::NOT_WEN)));
    assert_eq!(wen.to_string(), "WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk");
    assert_eq!(token.to_string(), "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
}

#[test]
fn the_runtime_sha256_gives_the_same_nullifier_as_the_software_one() {
    use qws_core::nullifier::{nullifier, nullifier_with};
    for i in 0..32u8 {
        let proof = [i; 32];
        let sender = [i.wrapping_mul(7); 32];
        let mint = [i.wrapping_add(3); 32];
        let a = nullifier(&proof, &sender, &mint, 805 + i as u64);
        let b = nullifier_with(&proof, &sender, &mint, 805 + i as u64, |p| solana_program::hash::hashv(p).to_bytes());
        assert_eq!(a, b);
    }
}
