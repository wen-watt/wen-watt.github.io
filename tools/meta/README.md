# Titles, descriptions, keywords and links: the rule book

One command builds them on every page, and one test holds them:

```
python3 tools/meta/build_meta.py
cd lab/code && node --test qws/meta.test.mjs
```

Run the command after any other generator (`tools/graphs`, `tools/media`). A second run changes nothing.

## The rules

| Part | Rule |
|---|---|
| Title | Up to 65 signs (45 in Chinese and Korean), whole, never cut with "…". The topic stands first, WEN or Wen is always in it. One page, one title: no two are the same. |
| Description | 68 to 160 signs (30 to 110 in Chinese and Korean). Whole sentences that say what the page holds. WEN or Wen is in it. No two are the same. |
| Keywords | They begin with `WEN, Wen coin, crypto, Solana`, then come the words of the theme, then the words of the page. 8 to 14 terms, no repeats. Search engines give this tag little weight or none; what a reader sees in the title, the headings and the links counts. |
| Theme | Every page has one theme from `themes.json`. The theme gives the words, the inviting prefix of the links, the box "More on this theme" and the place on [topics.html](../../topics.html). A post on SWIFT carries the words economy and SWIFT; a post on seals carries post-quantum cryptography, Falcon-512 and ML-DSA-44. |
| Links | Every link in the text has a `title`: the inviting prefix of the theme it leads to, then the name of the place. A link to the sources names the source. The visible words of a link say where it leads; "Read more" alone is not used. |
| Pictures | `alt` tells what is in the frame. It is not a place for keywords. |
| Words we do not use here | Prices, forecasts, advice, "encryption" for signatures, a claim of an audit by others, "first" and "fastest". |

## Where to change what

- `themes.json`: a theme, its words, its prefix, its line.
- `pages.json`: a hand-written title or description, and the theme of a page. What is not there is taken from the page itself; for a picture story, from its question and its checked fact.
- `build_meta.py`: the engine. It writes `<title>`, the description, the keywords, the Open Graph copy, the keywords in JSON-LD, the box of the theme, the titles of links, and `topics.html`.

The heading of a page (`h1`) stays the name of the article. The title may be shorter than the name.

## Dates of the sitemap, and what goes to IndexNow
- `node tools/meta/dates.mjs` runs last, after `build_meta.py`. A page gets today's date only when its own words or pictures changed. A new menu, title, keyword or theme box does not count.
- Google uses `lastmod` only while it is accurate, and IndexNow asks not to submit pages whose content is the same. On December 23, 2026 a rebuild had given all 526 pages one day; the true dates are back, and a test holds them.
- `nav.js?v=` stays as it is when only the menu changes. The browser keeps a file from GitHub Pages for ten minutes, and a new number would touch every page.
- Titles and descriptions of old pages are not rewritten in bulk. One page at a time, with a reason.
- The same tool names every page that may be indexed and does not stand in the map. On the gateway wen-crypto.com 26 pages had dropped out in silence; now such a thing ends red.

## Picture stories
- `tools/media/image-stories.json` holds, for each of the 303 pictures, what the frame really shows (`alt`), the picture in words (`see`) and the fact carried on (`more`). One entry, one picture, no template. A test refuses two pictures with one text.
- `python3 tools/media/image_stories.py` writes them into the pages, their index, the gallery and the sitemap. Then `build_meta.py`, then `dates.mjs`.
- `tools/media/build_media.py` does not know the tiles that were added by hand after December 20, 2026. Do not run it before they stand in `media.json`.
