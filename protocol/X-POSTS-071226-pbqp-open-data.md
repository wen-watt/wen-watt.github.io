# X · two posts with the nine P = BQP cards, open data in the replies

Post 1: cards 1–4 + 4 replies. Post 2: cards 5–9 + 5 replies.
X takes at most 4 images per post, so in post 2 attach cards 6–9 to the post and card 5 to its first reply (that reply is about card 5).
Every text fits 280 characters (a link counts as 23). No prices, no forecasts, nobody named.

## POST 1 · attach cards 1, 2, 3, 4

```
What if P = BQP? 🐾 Part 1 of 2
Not a forecast. A stress test of the whole model: what would fall, what would stand, and why.
4 cards, 4 replies with the open data.
CC BY 4.0, take it, use it:
https://wen-watt.github.io/lab/qws.html#pbqp
```

### Reply 1 · card 1

```
1 · What if P = BQP?
P: what an ordinary computer decides fast. BQP: the same for a quantum one.
If they are equal, factoring, discrete logs and elliptic curves fall with no quantum machine.
We do not judge if that is likely.
https://wen-watt.github.io/lab/qws.html#pbqp-question
```

### Reply 2 · card 2

```
2 · One parameter, not a date
Attack time: how long it takes to get a private key from a visible public key.
Quantum machine or classical shortcut: the same steps.
A key is at risk when it stays visible longer than an attack needs.
https://wen-watt.github.io/lab/qws.html#pbqp-threat
```

### Reply 3 · card 3

```
3 · What would fall
Ed25519 (every Solana signature), P-256 (passkeys), secp256k1 (Bitcoin).
A Solana address is its public key, visible from the first deposit, so holders' keys are exposed first.
https://wen-watt.github.io/lab/qws.html#pbqp-layers
```

### Reply 4 · card 4

```
4 · What would stand
SHA-256 (our QWS-001 nullifier), one-time hash keys, ML-DSA-44, Falcon-512, SLH-DSA-128s.
All three recovery-key schemes Solana chose for its March 31, 2027 target sit on this side.
https://wen-watt.github.io/lab/qws.html#pbqp-layers
```

## POST 2 · attach cards 6, 7, 8, 9 (card 5 goes on reply 5)

```
What if P = BQP? 🐾 Part 2 of 2
What survives must also fit, and what we built must say where it is weak.
5 cards, 5 replies with the open data.
Open draft, not audited. Check it yourself:
https://wen-watt.github.io/lab/qws.html#pbqp
```

### Reply 5 · attach card 5

```
5 · A door that does not exist
WEN mint: original SPL Token, 82 bytes, mint authority none, freeze authority none.
Our checker reads those bytes and refuses any breach, tested on the live mint.
https://wen-watt.github.io/lab/qws.html#t3
```

### Reply 6 · card 6

```
6 · Will it fit?
Measured with a real library:
Falcon-512: key 897 B, sig 666 B → fits a 1,232 B tx
ML-DSA-44: 1,312 / 2,420 B → only the 4,096 B v1 format
SLH-DSA-128s: 32 / 7,856 B → no single tx
https://wen-watt.github.io/lab/qws.html#pbqp-fit
```

### Reply 7 · card 7

```
7 · Two rules, set before the moment
QWS-001, a proof used once (SHA-256): repeat → REPLAY 0x1, full register → FULL 0x2. Stands.
QWS-002, t of n + window + veto: approvals are Ed25519 today, so it weakens. Said openly.
```

### Reply 8 · card 8

```
8 · Time beats secrecy
Your address is visible as long as you hold funds: years.
A one-time key behind a hash: only until the transfer is final.
Set up a recovery key in your own wallet. Never share a seed phrase or approve a "migration".
https://wen-watt.github.io/lab/qws.html#t48
```

### Reply 9 · card 9

```
9 · The honest limit
43/43 Rust checks · LiteSVM 30/30 · fuzzing · a page test on every PR.
Not audited. Not deployed. Devnet gate A1–C4: not run yet.
Run it yourself: same build, same fingerprint.
https://github.com/wen-watt/wen-watt.github.io
```

---

## Add-on · under post 1, after reply 3: why we see these four on the "falls" side

Our position, unchanged: we do not estimate the probability of P = BQP or of any attack, and we make no forecast. What we see is two separate things: the math says which family falls *if* the stress test comes true, and the industry is already moving off that family. Three replies, each ≤ 280 characters.

### Add-on 1 · the math

```
Why these four? One family.
Ed25519, P-256 and secp256k1 are all elliptic curves: their safety is one hard problem, the discrete log in an abelian group.
That is exactly what Shor's algorithm solves, and what P = BQP would hand to an ordinary computer.
```

### Add-on 2 · why holders' keys come first

```
Why holders' keys?
On Solana an address is its public key, visible from the first deposit for as long as funds stay there.
An attacker needs a public key and time. A visible key gives both.
WEN itself has no key, so nothing to take there.
```

### Add-on 3 · what the world is doing (facts, not a forecast)

```
What we see, not what we predict:
an NSA advisory asks to speed the move off curves, EdDSA named
Solana: post-quantum target March 31, 2027
Coinbase: "Code Red"
No public attack on any 256-bit curve exists.
https://wen-watt.github.io/lab/qws.html#t49
```
