# Between two clocks: the time of a decision

> **Key note.** A date that we write ourselves proves little. Here the date is signed by others: not earlier than one minute, not later than another.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

A decision that carries rights gets a record here. The rule is section 9 of [the protocol](../../PROTOCOL.md#9-between-two-clocks-the-time-of-a-decision).

## What stands in a record
The decision, the exact files with their SHA-256 and commits, every earlier decision with its fingerprint, WEN as the ground, and three values that nobody could know in advance:
- the latest pulse of the randomness beacon of [NIST](https://beacon.nist.gov/home), signed by NIST, the time service of the United States;
- the hash of the latest final block of Solana mainnet;
- the hash of the latest block of Bitcoin.

The record cannot be older than the youngest of them.

## What is added to it afterwards
| File | What it is | Who signs |
|---|---|---|
| `*.digicert.tsr` | RFC 3161 timestamp over the SHA-256 of the record | DigiCert, United States |
| `*.sslcom.tsr` | the same from a second company | SSL.com, United States |
| `*.ots` | OpenTimestamps proof, which ends in a block of Bitcoin | nobody: it is a path of hashes |
| `*.sigstore.json` | the record and the identity of this repository, in the public log of Sigstore | GitHub and Sigstore |

The record is not younger than the oldest of these.

## Check it yourself
```bash
cd qws/adoption            # in the main repository: lab/code/qws/adoption
sha256sum P13.json
openssl ts -verify -data P13.json -in P13.digicert.tsr -CAfile /etc/ssl/certs/ca-certificates.crt
openssl ts -reply -in P13.digicert.tsr -text | grep "Time stamp"
node --test ../adoption.test.mjs
ots verify P13.json.ots    # pip install opentimestamps-client
gh attestation verify P13.json --repo wen-watt/wen-watt.github.io
```

## What it shows, and what it does not
It shows that these exact bytes existed between the two clocks. It does not show that an idea is new, or who had it first in his head. Whoever has an older public record of the same rule has the older record, and we would say so.
