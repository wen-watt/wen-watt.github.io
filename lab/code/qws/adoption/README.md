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

## P13, the adoption of the protocol
| Clock | Value | Time (UTC) |
|---|---|---|
| before | block 981,302 of Bitcoin | December 23, 2026, 10:39:51 |
| before | [pulse 2,076,009](https://beacon.nist.gov/beacon/2.0/chain/2/pulse/2076009) of NIST | 10:47:00 |
| before | final block of Solana mainnet, slot 484,971,168 | 10:49:01 |
| **the record** | [`P13.json`](P13.json), SHA-256 `3c23c02b3248a454e388810117d863f0b9c8cbb7eb1c4f4f34c4d92df17a3fb0` | 5:49 in New York, 2:49 in California |
| after | signed by DigiCert and by SSL.com | 10:49:03 |
| after | the [public log of Sigstore](https://github.com/wen-watt/wen-watt.github.io/attestations/85751665), with the identity of this repository | 10:49:11 |
| after | Bitcoin, through OpenTimestamps | sent at 10:49, in blocks 981,310 and 981,312 |

## P14, section 11 of the protocol: proof, decision, responsibility
| Clock | Value | Time (UTC) |
|---|---|---|
| before | block 981,307 of Bitcoin | December 23, 2026, 12:36:25 |
| before | [pulse 2,076,122](https://beacon.nist.gov/beacon/2.0/chain/2/pulse/2076122) of NIST | 12:40:00 |
| before | final block of Solana mainnet, slot 485,002,323 | 12:41:15 |
| **the record** | [`P14.json`](P14.json), SHA-256 `cff143fd251d73aa1422c978e2715177d82407d4a324e790382e7139adeecd75` | 7:41 in New York, 4:41 in California |
| after | signed by DigiCert and by SSL.com | 12:41:17 |
| after | the [public log of Sigstore](https://github.com/wen-watt/wen-watt.github.io/attestations/85801324), with the identity of this repository | 12:41:23 |
| after | Bitcoin, through OpenTimestamps | sent at 12:41, in blocks 981,310 and 981,312 |

## P15, section 0 of the protocol: where WEN comes from
Before this record was made, the workflow read WEN from Solana mainnet and compared it with [`wen-record.json`](../wen-record.json): the poem's NFT, the mint, the whole supply, the burn, the two keys that are gone. Only then it asked for the time.

| Clock | Value | Time (UTC) |
|---|---|---|
| before | [pulse 2,076,280](https://beacon.nist.gov/beacon/2.0/chain/2/pulse/2076280) of NIST | December 23, 2026, 15:18:00 |
| before | final block of Solana mainnet, slot 485,046,191 | 15:19:36 |
| before | block 981,318 of Bitcoin | 15:23:40 by the clock of its miner, see below |
| **the record** | [`P15.json`](P15.json), SHA-256 `1fd909ea17b1204da956de6613a1c9268007252d556aabe41013ed319fb07ef0` | 10:19 in New York, 7:19 in California |
| after | signed by DigiCert and by SSL.com | 15:19:38 |
| after | the [public log of Sigstore](https://github.com/wen-watt/wen-watt.github.io/attestations/85875508), with the identity of this repository | the same minute |
| after | Bitcoin, through OpenTimestamps | sent at 15:19, in blocks 981,322 and 981,332 |

The miner of a Bitcoin block writes its time himself, and his clock may run ahead. Here it runs four minutes and two seconds ahead of the two signatures. The hash of the block was there, or it could not stand in the record. So the order is certain, and the time comes from the others.

P13 holds version 1.0 of the protocol and stays as it is. P14 adds section 11, P15 adds section 0, and neither takes anything back.

## TRUST-1, the trust proof as a document
[`TRUST-PROOF.md`](../../TRUST-PROOF.md) says who stands around a date, under which three conditions it holds and what it does not show. It is a document and no decision: it adds no right and takes none. Its date was made by the same workflow, and the record names the exact bytes of P13, P14, P15 and of all their signatures, and the technical disclosure of that day.

| Clock | Value | Time (UTC) |
|---|---|---|
| before | [pulse 2,076,649](https://beacon.nist.gov/beacon/2.0/chain/2/pulse/2076649) of NIST | December 23, 2026, 21:27:00 |
| before | block 981,349 of Bitcoin | 21:27:36 by the clock of its miner |
| before | final block of Solana mainnet, slot 485,148,657 | 21:28:47 |
| **the record** | [`TRUST-1.json`](TRUST-1.json), SHA-256 `61b9728f310d4c8c517bb94cc2c6c65cc9f57cab74af5f9fc487171edfc17185` | 16:28 in New York, 13:28 in California |
| after | signed by DigiCert and by SSL.com | 21:28:48 |
| after | the [public log of Sigstore](https://github.com/wen-watt/wen-watt.github.io/attestations/86043773), with the identity of this repository | 21:28:54 |
| after | Bitcoin, through OpenTimestamps | sent at 21:28, in blocks 981,353, 981,360 and 981,385 |

Version 1.0 of the text and of [its model](trust-model.json) stays as it is. A change is version 1.1, with a record of its own.

## KERNELS-1, the second opinions as a document
[`KERNELS.md`](../../qws-lean/KERNELS.md) says that the 77 theorems of the Lean model were accepted by six checkers in three lines of design, that every one of them refused a false theorem slipped past the kernel, that the axiom gate refused a proof resting on an extra axiom, and what this does not show. It is a document and no decision: it adds no right and takes none. Its date was made by the same workflow, and the record names the exact bytes of the twelve files of the Lean folder and of the files that every record names.

| Clock | Value | Time (UTC) |
|---|---|---|
| before | block 982,301 of Bitcoin | December 30, 2026, 11:51:42 by the clock of its miner |
| before | [pulse 2,086,156](https://beacon.nist.gov/beacon/2.0/chain/2/pulse/2086156) of NIST | 11:54:00 |
| before | final block of Solana mainnet, slot 487,785,208 | 11:55:33 |
| **the record** | [`KERNELS-1.json`](KERNELS-1.json), SHA-256 `8455d2d6eac7aea3ba8ac40c7c8b23fccaddabd52be4e4ac073a6ed0130c27fd` | 6:55 in New York, 3:55 in California |
| after | signed by DigiCert and by SSL.com | 11:55:33 and 11:55:34 |
| after | the [public log of Sigstore](https://github.com/wen-watt/wen-watt.github.io/attestations/88883775), with the identity of this repository | 11:55:42 |
| after | Bitcoin, through OpenTimestamps | sent at 11:55, in blocks 982,304, 982,305 and 982,313 |

Version 1.0 of KERNELS.md stays as it is. A change is version 1.1, with a record of its own.

## What the clocks do not do
NIST, DigiCert and SSL.com did not check, sign or approve a protocol. NIST publishes a new random number every minute for everyone, and we copied it. The two servers signed a fingerprint with their time, as they do for anyone who asks; the text was not sent to them. All this proves a date and nothing else.

## The witness that is QWS itself
On December 23, 2026 the name of P13 went into two new registries on Solana devnet as their first record, by [`name.ts`](../../qws-rs/devnet/name.ts). The record that is named there is [`adoption-devnet.json`](../naming/adoption-devnet.json).

| Seal | Registry | Slot | Time (UTC) |
|---|---|---|---|
| Falcon-512 | `5mTbfDV6pcvtfb2vir456gEWrEYAYqyusiEmqoqSbako` | 536,226,735 | 12:37:39 |
| ML-DSA-44 | `85hiAxKysNXGupNTCm8yBziSeGrNzq2kf8GKpiMQvwHB` | 536,227,215 | 12:39:33 |

33 transactions, and 6 of 6 bad attempts refused: the name under a foreign seal, a record with one bit changed, the same name twice. The whole run with its bytes: [`name-devnet-keeper.json`](../../qws-rs/devnet/name-devnet-keeper.json). `node qws-rs/devnet/name-check.mjs` checks 41 signatures and both post-quantum seals without the network.

## Check it yourself
Everything at once, with Node 20 or newer and no package:
```bash
node qws/adoption/verify.mjs          # in the main repository: node lab/code/qws/adoption/verify.mjs
node qws/adoption/verify.mjs --net    # and asks NIST, Solana mainnet and Bitcoin themselves
```
The same runs [once a week in public](https://github.com/wen-watt/wen-watt.github.io/actions/workflows/verify-records.yml). Or step by step, with the tools of others:
```bash
cd qws/adoption            # in the main repository: lab/code/qws/adoption
sha256sum P13.json P14.json P15.json TRUST-1.json KERNELS-1.json
openssl ts -verify -data P13.json -in P13.digicert.tsr -CAfile /etc/ssl/certs/ca-certificates.crt
openssl ts -reply -in P13.digicert.tsr -text | grep "Time stamp"
node --test ../adoption.test.mjs
ots verify P13.json.ots    # pip install opentimestamps-client
gh attestation verify P13.json --repo wen-watt/wen-watt.github.io
```

## What it shows, and what it does not
It shows that these exact bytes existed between the two clocks. It does not show that an idea is new, or who had it first in his head. Whoever has an older public record of the same rule has the older record, and we would say so.
