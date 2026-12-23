# Trust proof: who keeps us honest

> **Key note.** Anyone can write "we are open". Here we stand in a place where we cannot cheat about a date, even if we wanted to, and every name below can be checked without asking us.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

Version 1.0. This is the copy for QWS of a page that anyone can read with less effort: [How a Decision Gets Its Date](https://wen-watt.github.io/posts/how-a-decision-gets-its-date-the-open-process-behind-qws.html). It is a document and no decision: it adds no right and takes none. It has a date of its own, made in the same way: [`TRUST-1`](qws/adoption/README.md). A change of this text is a new version with a new record.

## The rule in one line
```
max(NIST, Solana) ≤ t(record) ≤ min(DigiCert, SSL.com)
```
It holds if
- at least one number inside was unknown before its time;
- at least one witness after it tells the truth;
- nobody finds a second text with the same SHA-256.

So one honest name on each side is enough, and you choose which one you believe.

It says nothing about
- whether the text is right;
- whether the idea is new;
- whether NIST, DigiCert, SSL.com, GitHub or Sigstore agree with it.

## The three decisions
Times are UTC, December 23, 2026.

| Decision | SHA-256 of the record | Not before | Not after | In Bitcoin |
|---|---|---|---|---|
| P13 | `3c23c02b3248a454e388810117d863f0b9c8cbb7eb1c4f4f34c4d92df17a3fb0` | 10:49:01 (Solana) | 10:49:03 (DigiCert, SSL.com) | 981,310 and 981,312 |
| P14 | `cff143fd251d73aa1422c978e2715177d82407d4a324e790382e7139adeecd75` | 12:41:15 (Solana) | 12:41:17 (DigiCert, SSL.com) | 981,310 and 981,312 |
| P15 | `1fd909ea17b1204da956de6613a1c9268007252d556aabe41013ed319fb07ef0` | 15:19:36 (Solana) | 15:19:38 (DigiCert, SSL.com) | 981,322 and 981,332 |

The transactions of Bitcoin:
- block 981,310: `e18f68259d53a7ec3e5c12e0434b5599ba624955298ae7e2f5b1b80e805248be`
- block 981,312: `2d5593a5934c72b11931b198021533c0b465560d51e0057632db3f8d56e7d56f`
- block 981,322: `421609b24a38bbd263228858de06c8c199c466279661cdddec8b538b9f0fc56e`
- block 981,332: `0225f0ba2959d074b4bb876f2f0275320d24e5687a1f7b592e6d98e07f497d33`

## The names

### Bitcoin: We cannot take it back.
The fingerprint of our decision stands under blocks of Bitcoin, and we hold no key to them. If one day we dislike what we wrote, we cannot erase it, give it an older date or put a nicer text in its place. The lock holds for us exactly as it holds for you.

**For an engineer.** The proof is a path of SHA-256 from the record to the Merkle root of a block. No signature stands in this path, neither ours nor that of the calendar server, so Shor’s algorithm has nothing to forge in it. To move the date one has to find a second record with the same SHA-256, or do the work of every block since then again. It is no fine clock: a block comes about every ten minutes, and its miner writes the time himself.

| Closes | Rests on | Breaks with | Look here |
|---|---|---|---|
| A later change of the text, and a date that we would like better. | SHA-256 holds, and nobody rewrites the chain of blocks. | A second record with the same SHA-256, or a rewritten Bitcoin. | [P15: block 981,322, transaction 421609b24a38bbd263228858de06c8c199c466279661cdddec8b538b9f0fc56e, and block 981,332, transaction 0225f0ba2959d074b4bb876f2f0275320d24e5687a1f7b592e6d98e07f497d33](qws/adoption/P15.json.ots) |

### NIST: We could not have made it earlier.
Every minute NIST, the National Institute of Standards and Technology of the United States, publishes a number that nobody can guess. The number of that minute stands inside our record. Think of a photograph with the newspaper of the day in the hand: the picture cannot be older than the paper. NIST publishes the number for everyone and approves nothing by it.

**For an engineer.** A pulse is 512 random bits, signed by the beacon and chained to the pulse before it. It gives a lower bound: the record was put together after the pulse. The bound needs a pulse that nobody knew before its minute. So it does not stand alone: the hashes of a Solana block and of a Bitcoin block, made by other people, stand next to it, and each of them gives a bound of its own.

| Closes | Rests on | Breaks with | Look here |
|---|---|---|---|
| A record prepared in advance and shown as fresh. | The number was not known before its minute. | A leak of the number before it is published. Then the hashes of Solana and Bitcoin still hold. | [P15: chain 2, pulse 2,076,280, December 23, 2026, 15:18:00 UTC](https://beacon.nist.gov/beacon/2.0/chain/2/pulse/2076280) |

### DigiCert: The clock is not ours.
We did not write the time ourselves. A company from the United States looked at its own clock and signed: this fingerprint was here at 15:19:38. It got the fingerprint and not the text. It is a witness of the hour and no judge of what we wrote.

**For an engineer.** An RFC 3161 token over the SHA-256 of the record, signed with RSA of 4,096 bits; the certificate of the signer runs until November 4, 2037. It gives an upper bound: at that second the record was there. An earlier date than 15:19:36 is impossible for this record, because the hash of a Solana block of that second stands inside it. RSA is not post-quantum. For the decades after, the path to Bitcoin carries the date.

| Closes | Rests on | Breaks with | Look here |
|---|---|---|---|
| A date that we write ourselves. | An honest clock and a safe key at DigiCert. | A stolen key, or later a large quantum computer. For that day Bitcoin stands beside it. | [P15: serial 5B01B260946FF901C66969E85370328B, 15:19:38 UTC](qws/adoption/P15.digicert.tsr) |

### SSL.com: And a second one, so that you need not believe the first.
One witness can be wrong. So we asked another company, with another key and another clock. Both name the same second. If they did not agree, you would see it, because both answers lie open in the same folder.

**For an engineer.** An RFC 3161 token signed with ECDSA on the curve P-256, accuracy one second, certificate until June 9, 2036. Another company, another key and another kind of signature: RSA there, an elliptic curve here. A false early date needs both at once, and the public log and Bitcoin as well. Both signatures are classical; we say so and do not call this part post-quantum.

| Closes | Rests on | Breaks with | Look here |
|---|---|---|---|
| Trust in one single company. | DigiCert and SSL.com do not make the same false statement. | Both keys in the wrong hands at the same time. | [P15: serial 731A8C4689388944, 15:19:38 UTC](qws/adoption/P15.sslcom.tsr) |

### Solana: The network where WEN lives gives the closest second.
The newest finished block of the network on which WEN lives stands inside the record. Before anybody was asked for a date, the script read WEN there and compared it with what we say about it. If WEN had been different, there would be no date at all.

**For an engineer.** The hash of the final block in slot 485,046,191, 15:19:36 UTC, is the closest lower bound. With the two signatures it leaves two seconds: 15:19:36 ≤ t ≤ 15:19:38. The time of a Solana block is an estimate from the votes of its validators in whole seconds, so read it as about two seconds and not as a stopwatch.

| Closes | Rests on | Breaks with | Look here |
|---|---|---|---|
| A record made long before its date, and a story about WEN that the network does not confirm. | The hash of the block was not known before the block. | Validators who make a block in advance and keep silent. NIST and Bitcoin stay. | [P15: slot 485,046,191, block hash AbLPLC6muzv2mYFpPizYkFYeBtmuUAg6jDWSW7PU8wfp](qws/adoption/P15.json) |

### Sigstore: You see which door it came through.
A signature tells when. The public log tells from where: out of a workflow in our open repository, at a commit that is named, and not from somebody’s laptop. Everybody can read the script that did it.

**For an engineer.** A signed statement with the SHA-256 of the record, a short-lived certificate that carries the identity of the GitHub workflow, and an entry in an append-only Merkle log. For P15 it is entry 4567591470, 15:19:45 UTC. It needs GitHub and Sigstore to name the workflow honestly; whoever watches the log sees an entry that disappears.

| Closes | Rests on | Breaks with | Look here |
|---|---|---|---|
| The question who made it, and with which script. | GitHub and Sigstore name the workflow honestly. | A false identity at GitHub. The date stays, because it does not come from here. | [P15: log entry 4567591470, attestation 85875508](https://github.com/wen-watt/wen-watt.github.io/attestations/85875508) |

### Software Heritage: It stays, even if we go.
If our site, our repository and we ourselves were gone tomorrow, an independent archive would still have the files. It took them on December 23, 2026, 26 seconds before the two signatures.

**For an engineer.** The archive names everything by its content. Its visit of 15:19:12 UTC holds the revision 1cb8572945c9c5ca49ef26cefe517439c315d8fd, the very commit that P15 names. So the files behind the fingerprints in P15 can be found without us.

| Closes | Rests on | Breaks with | Look here |
|---|---|---|---|
| A record whose files have disappeared. | The archive goes on and keeps what it has. | The loss of the archive, of GitHub and of every copy at the same time. | [swh:1:snp:688b50aa43152bbb265f337df94516cf8a4abc39](https://archive.softwareheritage.org/swh:1:snp:688b50aa43152bbb265f337df94516cf8a4abc39) |

### Falcon-512 + ML-DSA-44: We did to ourselves what we ask of others.
The protocol asks everybody to name the base before an act that cannot be undone. So we did it with our own decision: the name of P13 is the first record of two registries on the test network of Solana, one under each seal. Nobody can take it out again.

**For an engineer.** Two registries of the locked program, slots 536,226,735 and 536,227,215, with 6 of 6 bad attempts refused: a foreign seal, one bit changed, the same name twice. The two seals are post-quantum signatures. That nobody can forge them is an assumption. It is devnet, it is no mainnet, and no third party has audited it.

| Closes | Rests on | Breaks with | Look here |
|---|---|---|---|
| A rule that its own authors do not keep. | Falcon-512 and ML-DSA-44 cannot be forged; devnet keeps its state. | A break of the lattice assumption for one of them. The rule stays and takes another seal. | [P13: Falcon-512 5mTbfDV6pcvtfb2vir456gEWrEYAYqyusiEmqoqSbako, ML-DSA-44 85hiAxKysNXGupNTCm8yBziSeGrNzq2kf8GKpiMQvwHB](https://wen-watt.github.io/qws/#live) |

### WEN: The ground asks for no trust, so neither may we.
WEN is a cat on Solana who came out to the people with nobody’s hand on the switch: nobody can print more of it, nobody can freeze it. Whoever builds on such a ground should not ask for more trust than the ground itself does. That is why every line here can be checked.

**For an engineer.** Mint authority none, freeze authority none, read from mainnet every day at 04:41 UTC together with the NFT of the poem, the supply and the burn. A difference ends red, in public. WEN does not vouch for QWS: a green check of WEN says something about WEN and nothing about our programs.

| Closes | Rests on | Breaks with | Look here |
|---|---|---|---|
| A model that stands on a promise. | Solana mainnet answers truthfully about its own state. | A difference between the network and our record. Then the check is red, and no date is asked for. | [WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk](https://wen-watt.github.io/about.html#wen-record) |

## If we wanted to cheat
| What we would want | What would have to happen |
|---|---|
| We want an older date | DigiCert, SSL.com, the log and Bitcoin all tell the same false time. One honest witness among them is enough to show it. And P15 can never be older than 15:19:36, because a Solana block of that second stands inside it. |
| We show an old record as fresh | We know the numbers of NIST, Solana and Bitcoin in advance. One number that nobody could know is enough to stop us. |
| We put a nicer text in its place | We find a second text with the same SHA-256. |
| We disappear | The archive, GitHub and every copy disappear with us. |
| A quantum computer comes | It can forge the signatures of DigiCert and SSL.com of that day. The path of hashes to Bitcoin stays, and it is older than that day. |

Even all of this together would only move a date. It would not make a wrong sentence right. For the sentences there are the tests, the proofs and you.

## Check it yourself
```bash
cd qws/adoption            # in the main repository: lab/code/qws/adoption
sha256sum P13.json P14.json P15.json
openssl ts -verify -data P15.json -in P15.digicert.tsr -CAfile /etc/ssl/certs/ca-certificates.crt
openssl ts -verify -data P15.json -in P15.sslcom.tsr -CAfile /etc/ssl/certs/ca-certificates.crt
ots verify P15.json.ots    # pip install opentimestamps-client
node --test ../adoption.test.mjs
```
The programs of QWS run on Solana devnet and not on mainnet. **No third-party security audit has been made.**

WEN · nothing to trust, everything to check.
