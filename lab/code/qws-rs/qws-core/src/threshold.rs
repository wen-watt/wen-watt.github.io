//! QWS-002: a shared list changes only with t of n approvals and after a public window.
//!
//! Approvals are keys that already proved themselves (on Solana: transaction signers,
//! verified by the runtime). This module counts distinct, listed approvals; it never
//! trusts a count it did not compute.

pub const MAX_SIGNERS: usize = 9;
pub const MAGIC: &[u8; 4] = b"QWS2";
/// magic | n | t | window u64 | signers 32*9 | has_active | active | has_pending | pending | activates_at u64
pub const SPACE: usize = 4 + 1 + 1 + 8 + 32 * MAX_SIGNERS + 1 + 32 + 1 + 32 + 8;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ThresholdError {
    BadConfig,
    BadLayout,
    AlreadyInitialized,
    ProposerNotSigner,
    UpdatePending,
    NotEnoughApprovals,
    NothingPending,
    NotSigner,
    WindowClosed,
    WindowOpen,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct State {
    pub n: u8,
    pub t: u8,
    pub window: u64,
    pub signers: [[u8; 32]; MAX_SIGNERS],
    pub active: Option<[u8; 32]>,
    pub pending: Option<([u8; 32], u64)>,
}

impl State {
    pub fn new(signers: &[[u8; 32]], t: u8, window: u64) -> Result<Self, ThresholdError> {
        let n = signers.len();
        if n == 0 || n > MAX_SIGNERS || t == 0 || t as usize > n || window == 0 {
            return Err(ThresholdError::BadConfig);
        }
        for i in 0..n {
            for j in 0..i {
                if signers[i] == signers[j] {
                    return Err(ThresholdError::BadConfig);
                }
            }
        }
        let mut s = [[0u8; 32]; MAX_SIGNERS];
        s[..n].copy_from_slice(signers);
        Ok(Self { n: n as u8, t, window, signers: s, active: None, pending: None })
    }

    pub fn is_signer(&self, k: &[u8; 32]) -> bool {
        self.signers[..self.n as usize].iter().any(|s| s == k)
    }

    /// Count each listed signer once, ignore everyone else.
    pub fn count_approvals(&self, approvals: &[[u8; 32]]) -> u8 {
        let mut seen = [false; MAX_SIGNERS];
        for a in approvals {
            if let Some(i) = self.signers[..self.n as usize].iter().position(|s| s == a) {
                seen[i] = true;
            }
        }
        seen.iter().filter(|x| **x).count() as u8
    }

    pub fn propose(&mut self, proposer: &[u8; 32], root: [u8; 32], approvals: &[[u8; 32]], slot: u64) -> Result<u64, ThresholdError> {
        if !self.is_signer(proposer) {
            return Err(ThresholdError::ProposerNotSigner);
        }
        if self.pending.is_some() {
            return Err(ThresholdError::UpdatePending);
        }
        if self.count_approvals(approvals) < self.t {
            return Err(ThresholdError::NotEnoughApprovals);
        }
        let at = slot.saturating_add(self.window);
        self.pending = Some((root, at));
        Ok(at)
    }

    pub fn veto(&mut self, signer: &[u8; 32], slot: u64) -> Result<(), ThresholdError> {
        let (_, at) = self.pending.ok_or(ThresholdError::NothingPending)?;
        if !self.is_signer(signer) {
            return Err(ThresholdError::NotSigner);
        }
        if slot >= at {
            return Err(ThresholdError::WindowClosed);
        }
        self.pending = None;
        Ok(())
    }

    pub fn finalize(&mut self, slot: u64) -> Result<[u8; 32], ThresholdError> {
        let (root, at) = self.pending.ok_or(ThresholdError::NothingPending)?;
        if slot < at {
            return Err(ThresholdError::WindowOpen);
        }
        self.active = Some(root);
        self.pending = None;
        Ok(root)
    }

    pub fn write(&self, d: &mut [u8]) -> Result<(), ThresholdError> {
        if d.len() != SPACE {
            return Err(ThresholdError::BadLayout);
        }
        let mut o = 0;
        let mut put = |b: &[u8], o: &mut usize| {
            d[*o..*o + b.len()].copy_from_slice(b);
            *o += b.len();
        };
        put(MAGIC, &mut o);
        put(&[self.n, self.t], &mut o);
        put(&self.window.to_le_bytes(), &mut o);
        for s in &self.signers {
            put(s, &mut o);
        }
        put(&[self.active.is_some() as u8], &mut o);
        put(&self.active.unwrap_or([0; 32]), &mut o);
        put(&[self.pending.is_some() as u8], &mut o);
        let (pr, pa) = self.pending.unwrap_or(([0; 32], 0));
        put(&pr, &mut o);
        put(&pa.to_le_bytes(), &mut o);
        Ok(())
    }

    pub fn read(d: &[u8]) -> Result<Self, ThresholdError> {
        if d.len() != SPACE || &d[0..4] != MAGIC {
            return Err(ThresholdError::BadLayout);
        }
        let k = |at: usize| {
            let mut x = [0u8; 32];
            x.copy_from_slice(&d[at..at + 32]);
            x
        };
        let u = |at: usize| u64::from_le_bytes([d[at], d[at + 1], d[at + 2], d[at + 3], d[at + 4], d[at + 5], d[at + 6], d[at + 7]]);
        let (n, t, window) = (d[4], d[5], u(6));
        let mut signers = [[0u8; 32]; MAX_SIGNERS];
        for (i, s) in signers.iter_mut().enumerate() {
            *s = k(14 + 32 * i);
        }
        let b = 14 + 32 * MAX_SIGNERS;
        let p = b + 33;
        // Flags are exactly 0 or 1; anything else is a corrupted state, refused rather than guessed
        // (found by fuzzing: a 2..255 flag used to be read as "none").
        if d[b] > 1 || d[p] > 1 {
            return Err(ThresholdError::BadLayout);
        }
        let active = if d[b] == 1 { Some(k(b + 1)) } else { None };
        let pending = if d[p] == 1 { Some((k(p + 1), u(p + 33))) } else { None };
        if n == 0 || n as usize > MAX_SIGNERS || t == 0 || t > n || window == 0 {
            return Err(ThresholdError::BadLayout);
        }
        Ok(Self { n, t, window, signers, active, pending })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    const S: [[u8; 32]; 5] = [[1; 32], [2; 32], [3; 32], [4; 32], [5; 32]];
    const OUT: [u8; 32] = [9; 32];
    fn st() -> State {
        State::new(&S, 3, 600).unwrap()
    }

    #[test]
    fn config_is_checked() {
        assert_eq!(State::new(&S, 0, 600), Err(ThresholdError::BadConfig));
        assert_eq!(State::new(&S, 6, 600), Err(ThresholdError::BadConfig));
        assert_eq!(State::new(&S, 3, 0), Err(ThresholdError::BadConfig));
        assert_eq!(State::new(&[[1; 32], [1; 32]], 1, 10), Err(ThresholdError::BadConfig));
    }

    #[test]
    fn duplicates_and_outsiders_do_not_count_and_only_signers_propose() {
        let mut s = st();
        assert_eq!(s.propose(&OUT, [7; 32], &S[..3], 100), Err(ThresholdError::ProposerNotSigner));
        assert_eq!(s.propose(&S[0], [7; 32], &[S[0], S[0], S[0], OUT], 100), Err(ThresholdError::NotEnoughApprovals));
        assert_eq!(s.propose(&S[0], [7; 32], &S[..3], 100), Ok(700));
        assert_eq!(s.propose(&S[1], [8; 32], &S[..3], 101), Err(ThresholdError::UpdatePending));
    }

    #[test]
    fn veto_in_window_stops_it_and_nothing_changes_early() {
        let mut s = st();
        s.propose(&S[0], [7; 32], &S[..3], 100).unwrap();
        assert_eq!(s.finalize(699), Err(ThresholdError::WindowOpen));
        assert_eq!(s.veto(&OUT, 650), Err(ThresholdError::NotSigner));
        assert_eq!(s.veto(&S[4], 650), Ok(()));
        assert_eq!(s.finalize(800), Err(ThresholdError::NothingPending));
        assert_eq!(s.active, None);
    }

    #[test]
    fn after_the_window_it_activates_and_veto_is_too_late() {
        let mut s = st();
        s.propose(&S[1], [8; 32], &S[1..4], 1000).unwrap();
        assert_eq!(s.veto(&S[0], 1600), Err(ThresholdError::WindowClosed));
        assert_eq!(s.finalize(1600), Ok([8; 32]));
        assert_eq!(s.active, Some([8; 32]));
    }

    #[test]
    fn state_round_trips_through_bytes() {
        let mut s = st();
        s.propose(&S[0], [7; 32], &S[..3], 5).unwrap();
        let mut d = [0u8; SPACE];
        s.write(&mut d).unwrap();
        assert_eq!(State::read(&d).unwrap(), s);
        d[5] = 0; // t = 0 is never a valid state
        assert_eq!(State::read(&d), Err(ThresholdError::BadLayout));
    }
}
