//! The exposure window: security measured in time.
//!
//! A quantum attacker needs a public key and time. How long a key is exposed depends on
//! how it is published:
//! - A Solana wallet address *is* its Ed25519 public key, so it is exposed from the moment
//!   it is funded, for as long as it holds funds.
//! - A key committed behind a hash and used once (a Winternitz vault) is revealed only
//!   when spending, so it is exposed only from broadcast to finality, then never reused.
//!
//! A window of a few slots is shorter than a human can react to. Protection inside it
//! cannot come from people watching; it must come from rules fixed beforehand.

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum KeyKind {
    /// Ed25519 wallet: address = public key.
    AddressIsPublicKey,
    /// Hash-committed one-time key: revealed at spend, never reused.
    HashCommittedOneTime,
}

#[derive(Debug, Clone, Copy)]
pub struct Timeline {
    pub funded_at: u64,
    /// slot the spend was broadcast, if it was
    pub spent_at: Option<u64>,
    /// slots from broadcast to finality (a model input)
    pub finality_slots: u64,
    pub now: u64,
}

/// Slots during which an attacker could work on the key.
pub fn exposure_slots(kind: KeyKind, t: Timeline) -> u64 {
    match kind {
        KeyKind::AddressIsPublicKey => t.spent_at.unwrap_or(t.now).saturating_sub(t.funded_at),
        KeyKind::HashCommittedOneTime => match t.spent_at {
            None => 0,
            Some(_) => t.finality_slots,
        },
    }
}

/// The key holds if the attack needs more slots than the exposure gives.
pub fn holds(attack_slots_needed: u64, exposure: u64) -> bool {
    attack_slots_needed > exposure
}

/// Milliseconds to slots, rounded up (slot length is a model input).
pub fn ms_to_slots(ms: u64, slot_ms: u64) -> u64 {
    ms.div_ceil(slot_ms)
}

/// Can a person react inside the window? (both in ms)
pub fn human_can_react(window_ms: u64, human_reaction_ms: u64) -> bool {
    window_ms >= human_reaction_ms
}

#[cfg(test)]
mod tests {
    use super::*;
    const T: Timeline = Timeline { funded_at: 1_000, spent_at: None, finality_slots: 32, now: 1_000_000 };

    #[test]
    fn a_public_key_address_is_exposed_for_as_long_as_it_holds_funds() {
        assert_eq!(exposure_slots(KeyKind::AddressIsPublicKey, T), 999_000);
        let spent = Timeline { spent_at: Some(5_000), ..T };
        assert_eq!(exposure_slots(KeyKind::AddressIsPublicKey, spent), 4_000);
    }

    #[test]
    fn a_hash_committed_one_time_key_is_exposed_only_until_finality() {
        assert_eq!(exposure_slots(KeyKind::HashCommittedOneTime, T), 0);
        let spent = Timeline { spent_at: Some(5_000), ..T };
        assert_eq!(exposure_slots(KeyKind::HashCommittedOneTime, spent), 32);
    }

    #[test]
    fn the_same_attack_fails_against_a_short_window_and_succeeds_against_a_long_one() {
        let attack = 10_000; // a hypothetical attack time, in slots
        let spent = Timeline { spent_at: Some(5_000), ..T };
        assert!(holds(attack, exposure_slots(KeyKind::HashCommittedOneTime, spent)));
        assert!(!holds(attack, exposure_slots(KeyKind::AddressIsPublicKey, T)));
    }

    #[test]
    fn a_window_of_slots_is_shorter_than_a_human_moment() {
        // model inputs: 400 ms per slot, 1,000 ms for a person to notice and act
        assert_eq!(ms_to_slots(1_000, 400), 3);
        assert!(!human_can_react(2 * 400, 1_000));
        assert!(human_can_react(32 * 400, 1_000));
    }
}
