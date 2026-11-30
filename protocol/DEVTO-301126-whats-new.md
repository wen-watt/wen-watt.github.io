---
title: "What's new in the Wen Almanac: a token comparer, 20 places with sources, and graphics rebuilt by scripts"
published: false
description: "A short recap of the last week in an open Solana almanac: Compare WEN, an IQ.wiki check by mint address, Wandering Wen pages generated from JSON, Wen says cards, 303 image stories and a Wen Counter Pay 0.2.0 pre-release."
tags: solana, javascript, opensource, webdev
cover_image: https://wen-watt.github.io/wen-media-f/devto-nov30-1-cover.jpg
---

The Wen Almanac is an open, fact-checked record of the Wen cat on Solana, served as a static site from GitHub Pages. Here is what shipped this week and how it is built. Everything is in one public repository: [wen-watt/wen-watt.github.io](https://github.com/wen-watt/wen-watt.github.io).

## 1. Compare WEN: 14 properties, read from the chain

![Compare WEN table from the end-to-end test](https://wen-watt.github.io/wen-media-f/devto-nov30-2-compare.jpg)

[Compare WEN](https://wen-watt.github.io/compare-wen.html) reads WEN and any Solana mint with one read-only call, `getAccountInfo` with `jsonParsed`, and lines up program, decimals, supply, mint and freeze authority and the Token-2022 extensions (transfer fee, permanent delegate, transfer hook, default frozen state, non-transferable, close authority, pausable, metadata). Every row has a **What it means** button in plain words.

- Public nodes in turn (PublicNode → dRPC → Solana Foundation), because browsers often get 403 from the default endpoint.
- Wallet addresses and token accounts are refused, not misread.
- All cells are built with `textContent`; the end-to-end test feeds hostile token names.
- The image above comes from that test, with mocked chain data; the live page reads real accounts.

Full walkthrough with code: the earlier post on [comparing Solana tokens in the browser](https://wen-watt.github.io/posts/compare-wen-with-any-solana-token.html).

## 2. A wiki page counts only if it lists the same mint

![IQ.wiki check](https://wen-watt.github.io/wen-media-f/devto-nov30-3-iqwiki.jpg)

The page asks the public IQ.wiki GraphQL API whether a page exists. Page ids rarely match tickers (JUP lives at `jupiter`), so the script tries name variants, a `name-ticker` pattern, preset hints and IQ.wiki search, and calls a page **found** only when its metadata contains the same mint address. A small hand-checked record (`tools/compare/iqwiki-record.json`) labels pages that describe the token but omit the address, or that are related but different (`pyusd0` is the omnichain PYUSD0, `jito` is the protocol, not JitoSOL). Every page is still read live.

## 3. Graphics as data, rebuilt by scripts

![Pipelines](https://wen-watt.github.io/wen-media-f/devto-nov30-4-pipelines.jpg)

Two new content series are generated, not hand-written:

- **Wen says**: `tools/media/wen_says.py` takes a three-panel image, finds the panels by their white gaps, cuts square cards, writes the caption and, with `--gallery`, adds them to the media index.
- **Wandering Wen**: `tools/media/wandering_wen_pages.py` rebuilds 20 place pages, the index, a sources section and sitemap entries from two JSON files. Each page has a short city history, what we found about Solana there with sources, one WEN fact taken only from entries marked *verified*, and a kind word. The script asserts the fact is verified, and where no Solana community was found the page says so.
- `tools/media/build_media.py` then rebuilds the static gallery (678 tiles), its ImageGallery JSON-LD and the image sitemap.

External links stay in one file, `sources.html`; pages link to its anchors, so every claim has one place to be checked.

## 4. 303 image stories

Each image story is a picture plus one checked fact and a quiz button. The latest batch of 25 (Wen Counter cards, shop scenes, Lab frames) is defined in `tools/media/stories-batch2.json` and built by `tools/media/build_stories.py`, which also updates the prev/next ring, the index and the sitemap.

## 5. Wen Counter Pay 0.2.0, a pre-release

![Release](https://wen-watt.github.io/wen-media-f/devto-nov30-5-release.jpg)

The free, receive-only Solana Pay checkout for WooCommerce now has its first [GitHub release](https://github.com/wen-watt/wen-watt.github.io/releases/tag/wen-counter-pay-v0.2.0), with the zip and its SHA-256. It is marked pre-release: the code passes 59 checks, and the devnet run on a live shop is still to come. The agent skill that installs it is listed on agentskill.sh with a 100/100 security audit.

```bash
npx skills add wen-watt/wen-watt.github.io   # or the small mirror: npx skills add wen-watt/skills
```

---

- Compare WEN: https://wen-watt.github.io/compare-wen.html
- Wandering Wen: https://wen-watt.github.io/wandering-wen/
- Wen says: https://wen-watt.github.io/wen-says/
- Sources: https://wen-watt.github.io/sources.html

The one real WEN is the Solana mint `WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`. Check addresses, not names.

*Educational content, not financial advice. Code Apache-2.0, texts CC BY 4.0. Wen hero art is made with AI image tools from the Wen character.*
