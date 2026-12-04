//! Quantum Wen Save (QWS) core rules.
//!
//! Pure, `no_std`, no `unsafe`. The same code runs in host tests and inside the
//! `qws-program` Solana program. Sandbox code: not audited, devnet only.
#![no_std]
#![forbid(unsafe_code)]

pub mod exposure;
pub mod fees;
pub mod nullifier;
pub mod threshold;
pub mod wen_custody;
