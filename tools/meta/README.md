# Titles, descriptions, keywords and links: the rule book

One command builds them on every page, and one test holds them:

```
python3 tools/meta/build_meta.py
cd lab/code && node --test qws/meta.test.mjs
```

Run the command after any other generator (`tools/graphs`, `tools/media`, `tools/qws/theorems.py`, `tools/qws/invite.py`, `tools/qws/status.py`). A second run changes nothing.


## The rules

| Part | Rule |
|---|---|
| Title | Up to 65 signs (45 in Chinese and Korean), whole, never cut with "…". The topic stands first, WEN or Wen is always in it. One page, one title: no two are the same. |
| Description | 68 to 160 signs (30 to 110 in Chinese and Korean). Whole sentences that say what the page holds. WEN or Wen is in it. No two are the same, and no closing sentence stands under more than three pages. A picture story ends with what its own picture shows. |
| Keywords | They begin with `WEN, Wen coin, crypto, Solana`, then come the words of the theme, then the words of the page. 8 to 14 terms, no repeats, and no two pages carry the same row: a page may name its own words in `pages.json`, field `words`. Search engines give this tag little weight or none; what a reader sees in the title, the headings and the links counts. |
| Theme | Every page has one theme from `themes.json`. The theme gives the words, the inviting prefix of the links, the box "More on this theme" and the place on [topics.html](../../topics.html). A post on SWIFT carries the words economy and SWIFT; a post on seals carries post-quantum cryptography, Falcon-512 and ML-DSA-44. |
| Links | Every link in the text has a `title`: the inviting prefix of the theme it leads to, then the name of the place. A link to the sources names the source. The visible words of a link say where it leads; "Read more" alone is not used. |
| Pictures | `alt` tells what is in the frame. It is not a place for keywords. The first two pictures of a page load at once, the others when a reader comes near them. |
| Words we do not use here | Prices, forecasts, advice, "encryption" for signatures, a claim of an audit by others, "first" and "fastest". |

## Where to change what

- `themes.json`: a theme, its words, its prefix, its line.
- `pages.json`: a hand-written title or description, and the theme of a page. What is not there is taken from the page itself; for a picture story, from its question and its checked fact.
- `build_meta.py`: the engine. It writes `<title>`, the description, the keywords, the Open Graph copy, the keywords in JSON-LD, the box of the theme, the titles of links, and `topics.html`.

The heading of a page (`h1`) stays the name of the article. The title may be shorter than the name.

## Dates of the sitemap, and what goes to IndexNow
- `python3 tools/media/picture_dates.py` gives a new picture its day (the first commit that holds it); `build_meta.py` writes it as `uploadDate`. It runs before `build_meta.py`.
- `python3 tools/media/gallery_words.py` writes what the gallery pictures without a page of their own show, from `tools/media/gallery-words.json`.
- A film in the sitemap carries `video:publication_date`. A picture has no date tag in a sitemap; its day stands in the structured data of the page.
- `node tools/meta/dates.mjs` runs last, after `build_meta.py`, and writes the same day as `dateModified` into the page. A page gets today's date only when its own words or pictures changed. A new menu, title, keyword or theme box does not count.
- Google uses `lastmod` only while it is accurate, and IndexNow asks not to submit pages whose content is the same. On December 23, 2026 a rebuild had given all 526 pages one day; the true dates are back, and a test holds them.
- `nav.js?v=` stays as it is when only the menu changes. The browser keeps a file from GitHub Pages for ten minutes, and a new number would touch every page.
- Titles and descriptions of old pages are not rewritten in bulk. One page at a time, with a reason. On December 23, 2026 one rebuild had changed 284 titles in a day. Six of them had lost words that people look for, such as Solana Program Library; those words are back since December 24.
- The search words stand first (owner, December 24, 2026). Where a title began with the name of an article and only then said what it is about, the two parts change places: "Falcon-512, the Batch and the Shor Chain: The Human Second · WEN". 35 posts and sections, each by hand in `pages.json`; the heading `h1` stays the name of the article, the translations and the picture stories stay as they were. A description of these pages opens with the same words. After this one pass, the rule above holds again: one page at a time, with a reason.
- A short link (`go/`) and any other redirect carries the address of the original and no `noindex`: two orders at once contradict each other.
- The same tool names every page that may be indexed and does not stand in the map. On the gateway wen-crypto.com 26 pages had dropped out in silence; now such a thing ends red.

## Picture stories
- `tools/media/image-stories.json` holds, for each of the 303 pictures, what the frame really shows (`alt`), the picture in words (`see`) and the fact carried on (`more`). One entry, one picture, no template. A test refuses two pictures with one text.
- `python3 tools/media/image_stories.py` writes them into the pages, their index, the gallery and the sitemap. Then `build_meta.py`, then `dates.mjs`.
- `tools/media/build_media.py` does not know the tiles that were added by hand after December 20, 2026. Do not run it before they stand in `media.json`.

## The files for digital readers (AI)
- `python3 tools/meta/llms.py` runs after `build_meta.py`. It keeps three files: `llms.txt`, the door, whose text is written by hand while five lists come from the pages; `llms-full.txt`, the same with `llms-extra.md`, every question the pages answer and the 270 facts of the quiz; `llms-images.txt`, every picture of the sitemap with the words that stand under it.
- The statement of where QWS stands comes from `tools/qws/status.json` and stands on the pages, in README.md and in these files word for word. Change it there, then run `python3 tools/qws/status.py`.
- On December 18, 2026 a script cut the first two files to 12 lines and nobody saw it for six days. `lab/code/qws/llms.test.mjs` holds their size, parts, links and pictures now.

## The order of the builders
Generators of single pages, then `tools/qws/status.py`, `tools/compare/build_compare.py`, `tools/meta/build_meta.py` until it writes nothing, `tools/meta/llms.py`, and `node tools/meta/dates.mjs` last.
