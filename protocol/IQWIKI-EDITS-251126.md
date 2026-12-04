# Note: IQ.wiki edits — mint addresses on the WEN, WIF, MEW and USDC pages

25.11.2026 · Wen Almanac · basis: the check in Compare WEN (protocol §121)

## Why

Four IQ.wiki pages about Solana tokens have no mint address. Anyone can copy a name, ticker and logo; a mint address cannot be faked. If it is in the **Contract** field (as on the BONK and Jupiter pages), the reader sees at once which token is meant, and Compare WEN shows "Page found" without a manual mark.

## How to submit (owner)

1. Sign in to iq.wiki with your own wallet (only the owner signs: keys and seed phrases are entered nowhere except your own wallet).
2. Open the page → **Edit** → Profile / Links block → **Contract** field.
3. Paste the link from the block below; put the text from the block below into "Edit summary".
4. Publish. The edit goes through their confirmation (IPFS + Polygon).
5. Report back after publishing, and the manual mark is removed from `tools/compare/iqwiki-record.json` (it becomes "address").

Only the address and the source. No prices, ratings, promotion or links to the almanac inside the article text.

---

## 1. WEN — https://iq.wiki/wiki/wen

**Contract:** `https://solscan.io/token/WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`

**Edit summary (EN):**
> Added the Solana mint address of WEN (WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk) to the Contract field. Readable on-chain: SPL Token program, 5 decimals, mint and freeze authorities revoked.

Source: the mint itself on Solana (getAccountInfo; live read 25.11.2026, slot 473638297), the almanac's weekly mint check, the almanac's "verified chain" page.

## 2. dogwifhat (WIF) — https://iq.wiki/wiki/dogwifhat-wif

**Contract:** `https://solscan.io/token/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm`

**Edit summary (EN):**
> Added the Solana mint address of WIF (EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm) to the Contract field, as posted by the official @dogwifcoin account at launch on November 20, 2023.

Sources: the @dogwifcoin launch post (CA), the Coinbase listing (Solana network, this address).

## 3. cat in a dogs world (MEW) — https://iq.wiki/wiki/cat-in-a-dogs-world-mew

**Contract:** `https://solscan.io/token/MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5`

**Edit summary (EN):**
> Added the Solana mint address of MEW (MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5) to the Contract field. The same address is listed for MEW on Solana by Coinbase and in the Chainlink CCIP token directory.

Sources: the Coinbase listing, the Chainlink CCIP token directory (Solana · MEW1g…PP5).

## 4. USDC — https://iq.wiki/wiki/usdc

**Contract:** `https://solscan.io/token/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`

**Edit summary (EN):**
> Added the native Solana USDC mint address (EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v) to the Contract field, as published in Circle's official USDC contract addresses list.

Source: Circle, developers.circle.com → USDC Contract Addresses (Solana).

---

## Do not edit (these are not page errors)

- **pyusd0** — the page is about PYUSD0, the omnichain version of PYUSD (LayerZero OFT), not Solana PYUSD. The Solana PYUSD address must not be added there.
- **jito** — the Jito protocol page; Contract shows JTO, which is correct for it. JitoSOL is a separate token.

## Sources

- https://iq.wiki/wiki/wen · https://iq.wiki/wiki/dogwifhat-wif · https://iq.wiki/wiki/cat-in-a-dogs-world-mew · https://iq.wiki/wiki/usdc
- https://developers.circle.com/stablecoins/usdc-contract-addresses
- https://www.coinbase.com/price/dogwifhat · https://www.coinbase.com/price/mew
- https://docs.chain.link/ccip/directory/mainnet/token/MEW
- https://knowyourmeme.com/memes/dogwifhat-meme-coin (quote of the @dogwifcoin launch post)
