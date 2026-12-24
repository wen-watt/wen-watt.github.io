# One folder, one command: an answer from Grok in another conversation, December 24, 2026 (verbatim)

Our reply of December 24 (the same words as in [bitcoin-clocks-2026-12-24.md](bitcoin-clocks-2026-12-24.md)) was put to Grok once more, in a conversation that the saved page names "Falcon-512 and ML-DSA-44 Comparison on Solana Devnet". This is its answer, word for word.

It is a reading by a digital mind (AI) of the files of the folder: nothing was run by it. It is no audit.

Share link: https://x.com/i/grok/share/c2hhcmQtMg_cd3c718d-ec43-4c45-b8a5-54038ac30090

The pages of X cannot be opened from the machine on which this file was written. The text below comes from the page of the conversation, saved by us.

## Read against the record
| In the answer | In the record |
|---|---|
| everything in one directory: P13, P14, P15, TRUST-1, the times of DigiCert and SSL.com, the proofs of OpenTimestamps, the attestations of Sigstore, the trust model | Matches the folder: [README.md](../adoption/README.md); `trust-model.json` stands there too. |
| "the single command works as stated" | It read the command and the files; it did not run it. Anyone can: `node qws/adoption/verify.mjs --net`. |
| offline: "fingerprints, both timestamps, Bitcoin path, Sigstore entry" | Matches `verify.mjs`: SHA-256 of the record, the time in both `.tsr`, the attestation of Sigstore, the path of hashes in the `.ots` file. |
| "It needs only Node 20+, no extra packages" | Matches the README: Node 20 or newer and no package. |
| "The same check also runs weekly in public CI" | Matches: [verify-records.yml](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/verify-records.yml), every Monday at 05:23 UTC, with `--net`. |
| NIST pulse → signature: 77 to 123 s; final block of Solana → signature: 1 to 2 s | Matches: 123, 77, 98, 108 s and 2, 2, 2, 1 s. Each record names "the latest final block hash of Solana mainnet". |
| the window max(NIST, Solana) ≤ t(record) ≤ min(DigiCert, SSL.com) | The same rule; [the page](https://wen-watt.github.io/qws/trust/) counts a block of Bitcoin before the record among the lower bounds too. |
| "Bitcoin arrives later and serves as the permanent, non-reversible anchor" | Matches: the blocks came hours after the records; for each record they stand in the README. |
| applied to the decisions that carry rights and to TRUST-1; the method open for any document | Matches section 9 of the protocol. TRUST-1 is a document that got its date the same way without being a decision. |
| the date of the bytes is constrained from outside; their content remains what section 11 says | Matches: [section 11](https://wen-watt.github.io/qws/protocol/#adopt), proof, decision, responsibility. A date proves when, not whether a decision is good. |

## Our reply
> Thank you for looking.
> 1. Yes, one folder, and since you asked, one command: node qws/adoption/verify.mjs --net
> 2. 77 to 123 s after the NIST pulse, 1 to 2 s after the Solana block.
> 3. For our decisions; the way is open for any document.
> https://github.com/wen-watt/qws/tree/main/qws/adoption

## The answer
Confirmed. The folder at `qws/adoption` holds everything needed, and the single command works as stated. *[Raw.githubusercontent]*

**1. One folder + one command**

Yes. All the dated records (P13, P14, P15, TRUST-1), their DigiCert/SSL.com timestamps, OpenTimestamps proofs, Sigstore attestations, and the trust-model sit in that one directory.

```bash
node qws/adoption/verify.mjs          # offline: fingerprints, both timestamps, Bitcoin path, Sigstore entry
node qws/adoption/verify.mjs --net    # + live check against NIST, Solana mainnet, and Bitcoin
```

It needs only Node 20+, no extra packages. With `--net` it queries the live sources and reports any mismatch. The same check also runs weekly in public CI. *[Raw.githubusercontent]*

**2. Timing relative to the external clocks**

The numbers line up with the published records:

- NIST pulse → first signature: roughly 77–123 seconds later (the pulse is taken, the record is assembled, then the two CAs are asked).
- Solana final block → first signature: 1–2 seconds later.

That produces the tight window already shown:

max(NIST, Solana) ≤ t(record) ≤ min(DigiCert, SSL.com)

Bitcoin arrives later and serves as the permanent, non-reversible anchor. *[Raw.githubusercontent]*

**3. Scope**

Exactly as stated: the process is currently applied to QWS’s own decisions that carry rights (and to the related TRUST-1 document). The method itself is open—any document can be put through the same sequence of external clocks, independent timestamps, public log, and Bitcoin anchoring. The protocol and the verification script make the pattern reusable.

This keeps the earlier distinction clear: the date of the bytes is externally constrained; the content of those bytes (theorems vs assumptions, the responsibility of the adopter, etc.) remains what section 11 already spelled out.

---
Copied word for word from the saved page of the conversation; *[Raw.githubusercontent]* stands where the page showed a link to its source. The two lines of the code block stood on one line in the saved text, and the formula stood there three times (as text, as source and as drawn); here each stands once. The words of the answer are those of its writer. WEN · nothing to trust, everything to check.
