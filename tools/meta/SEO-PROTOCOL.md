# SEO protocol of the Wen Almanac

One place for every change that search engines see, and for every decision about it. A new question about search goes here first: under **Open**, with its date. When it is settled it gets a number under **Decisions** and its day under **Day by day**. The rule book of titles, descriptions and links is [README.md](README.md); this file is its history and its memory.

Main site: https://wen-watt.github.io/ (canonical). Gateway: https://wen-crypto.com/ (independent, tied by links). Both are open to every reader, human or machine.

## Decisions in force
| No. | Since | Decision |
|---|---|---|
| D1 | 2026-12-24 | Google Search Console is never connected. Indexing stays natural, with IndexNow. This is not proposed again. |
| D2 | 2026-12-23 | `lastmod` changes only when the words or pictures inside `<main>` change (`tools/meta/dates.mjs`). A menu, a title, keywords, a theme box or JSON-LD do not count. |
| D3 | 2026-12-23 | IndexNow receives only the pages of D2, never the whole site. |
| D4 | 2026-12-24 | The titles, descriptions and keywords written on December 23 and 24, 2026 stay. No rollback. After the pass of D5 the rule is quiet: one page at a time, with a reason, and a line here. |
| D5 | 2026-12-24 | Search words stand first in a title where the name of an article stood first: "Falcon-512, the Batch and the Shor Chain: The Human Second · WEN". 35 posts and sections, by hand in `pages.json`. The `h1` stays the name of the article. |
| D6 | 2026-12-23 | Every page that may be indexed stands in the sitemap, and the check fails if one is missing. A redirect (`go/`, a moved page) names the original as canonical and carries no `noindex`. Redirects are not in the sitemap. |
| D7 | 2026-12-24 | The breadcrumb of a post is: Wen Almanac, its theme on `topics.html`, the post. |
| D8 | 2026-12-24 | A page with its own text stands on its own: `qws/trust/` is not canonical to the post on dates. A test fails if a run of eight words of the post or of `TRUST-PROOF.md` stands on it. |
| D9 | 2026-12-21 | The gateway keeps only its own sitemap in its `robots.txt`, and its `llms.txt` is its own map, not a copy of the main site. Its `AI-POLICY.md` is a copy of the original, made by `tools/meta/policy.py`, and a daily check fails when it falls behind (since 2026-12-24). |
| D10 | 2026-12-23 | Titles and descriptions follow the rules of words of the whole project: no "first" without a measurement, no prices, no forecasts, "signature" and not "encryption". |
| D11 | 2026-12-24 | Two pages of `wen-media/` are open: `WNS_almanac_EN.html` and `WNS_roadmap_EN.html`. Five sentences that said "first" are rewritten, one date is corrected (the poem came on December 23, 2023, its NFT in January 2024), every outside link goes through `sources.html`, both pages carry a canonical and stand in the sitemap. A test holds it. The other three pages of the folder stay out of the sitemap. |
| D12 | 2026-12-25 | The pictures, their alt texts and the titles and descriptions of their pages stay as they are while search engines read the changes of December 23 and 24: no further mass change; one picture or one page is changed only for a reason, one at a time. |
| D13 | 2026-12-25 | Every page of the sitemap names its picture, and names it the same way in each place: `og:image`, `twitter:image` and the `image` of its main JSON-LD node. Where one was missing, the page's own `og:image` was copied; six pages without any got a picture they already belong to (the counter app in four languages takes the picture of the counter page, the live proof the picture of its post, the two WNS pages their own screens of the almanac). No picture was changed, and no `lastmod` moved, because nothing in `<main>` changed. A test holds it. |

## Day by day
Counted from git for every page that may be indexed, at the end of each day (UTC). "Titles" means pages whose `<title>` changed that day.

| Day | What changed | Pages | Titles | Descriptions | Keywords | Link titles | Commit |
|---|---|---|---|---|---|---|---|
| 2026-12-18 | A script cut `llms.txt` from 217 lines to 12 and `llms-full.txt` from 1,497 to 12; nobody saw it for six days | 515 | 0 | 0 | 0 | 1,508 | `2e9c4ffa` |
| 2026-12-19 | The Google list (below) | 515 | 0 | 0 | 0 | 1,508 | |
| 2026-12-20 | Breadcrumbs on 84 posts (wrong middle step, see 12-24), canonical and Article JSON-LD where missing, one broken JSON-LD fixed | 515 | 0 | 0 | 0 | 1,514 | `a9b8dc5d` (#221) |
| 2026-12-21 | Gateway: a copy of the AI policy, a line of policy in `robots.txt`, a section in `llms.txt` | 520 | 0 | 0 | 0 | 1,544 | gateway `0d63270`, `a7ab34a` |
| 2026-12-22 | Small: one title, four descriptions | 523 | 1 | 4 | 1 | 1,557 | |
| 2026-12-23 | **The large rebuild** at 11:16 UTC: one rule book for every page, keywords in one order, a theme box on 399 pages, a `title` on every link. That evening: true dates back in the sitemap (all 526 pages had carried one date from 11:16 to 20:06 UTC), IndexNow only for new content, 26 pages back in the sitemap of the gateway | 529 | 292 | 370 | 518 | 17,350 | `5ba87343`, `2661bb67`, `d66a602e`, gateway #32 |
| 2026-12-24 | Second wave: a description of their own for the 303 picture stories, six titles with their search words back, `llms` whole again with a map of 857 pictures; then D5 (35 titles, search words first), D7 (breadcrumbs of 88 posts), D9 (the policy of the gateway); short links without `noindex`; the home page loads its pictures when they are needed | 531 | 36 | 323 | 359 | 17,645 | #299, #300, #301, gateway #33, #34 |

On none of these days did a `lastmod` move for a change of the head alone (D2).

## The Google list of 2026-12-19 and what it was
| Item of the list | What we answered on 2026-12-20 | What it was |
|---|---|---|
| No `sitemap.xml` | It is there | Right: it was there and served, and it is now. |
| No `robots.txt` | It is there, with the line of the sitemap | Right. |
| No `llms.txt` | It is there, first heading `# Wen Almanac` | **Half wrong on our side.** From 2026-12-18 21:09 UTC the file was a fragment of 12 to 41 lines without its heading; our answer had come from a copy two months old. Whole again since 2026-12-24 (#299), and a test guards its size and parts. |
| The newest cards of the home page are hidden | They are not hidden | Right: no `display:none` then or now. But the 21 newest cards loaded their pictures late and 66 older ones at once, about 11 MB: likely what the tool saw. Since 2026-12-24 every picture of the home page loads when it is needed. |
| Check canonical, Article and BreadcrumbList | Added on 84 posts | Done, with one mistake: the middle step pointed at the home page again (`index.html#post-silence-…`). Fixed on 2026-12-24 (D7). |
| Title and `h1` of the home page say the same | Left as they are | Kept: they should agree. |
| Large home page | — | 94 cards, 127 KB of HTML; no need to split it. |
| A copy of robots, llms and policy on the domain | A zip to put on wen-crypto.com, then: added by hand | The gateway kept its own files (D9). The copy of the policy did not name its original and fell four sections behind; fixed on 2026-12-24. The builder of the gateway would have dropped the hand-written parts; it keeps them now. |

## Open
- **2026-12-25 · Pictures of Wen in Google Images** (the owner no longer finds them there). Checked on our side, nothing is lost:
  - `robots.txt` allows every crawler and every path;
  - the sitemap holds 532 pages with 3,027 picture entries for 858 different pictures, and every file exists;
  - all 3,960 `<img>` carry `src` and `alt`, with the browser's own `loading="lazy"` and no `data-src`;
  - no page with pictures carries `noindex`, except the 3D scene and the example post; every canonical points at its own page; the picture stories keep their `ImageObject`;
  - no picture was removed or renamed since 2026-12-18, except the eight cards of `wen-media-f/qws/proof-live/` replaced on 2026-12-18;
  - the site was built and published after every merge.

  What did change around the pictures: on 2026-12-23 the 303 picture stories got new alt texts (the same 303 in the gallery), 206 new titles and 303 new descriptions; on 2026-12-24, 279 of those descriptions changed again; both on top of the rebuild of the whole site on 2026-12-23. The cause is not proven (D12).

  Assigned pictures, counted on 2026-12-25 over the 532 entries of the sitemap: `og:image` on 522 (on 489 on 2026-12-05), every file present; `twitter:image` on 516; a picture in the JSON-LD on 485. After D13: `og:image` on 529 (the other three are a text file, `SKILL.md` and `AGENTS.md`), `twitter:image` equal to it on all 529, a picture in the JSON-LD on 503 (the rest carry no JSON-LD, or only `FAQPage` or `WebSite`). Still open: on 47 pages the picture of `og:image` does not stand in the page itself; 44 picture stories have a picture smaller than 600 pixels wide, as the originals are.

  What stood there before, counted from git: from October to 2026-12-22, 60 picture stories ended their description with a run of the word "Wen" ("A Wen Wen Wen Wen…"), and 103 alt texts were shared by two or more pages ("Wen cat artwork from the community archive" on 12, "Wen orbit" on 7) without describing the frame. Both are gone since 2026-12-23: every alt now describes its own frame (rule L19) and no description repeats a word. 47 of the new alt texts do not contain "Wen"; some frames do not show Wen, some call him a cat. The spam update of Google ran on December 8 and 9, while the old texts stood.
- **2026-12-24 · Three pages in `wen-media/`** stay closed (the two WNS pages are open, D11):
  - `token2022-korea-flow-wns-wen-sol.html`: a diagram without any source on the page ("5 independent security audits", "expected February 2027"). Its comments in Russian were translated into English on 2026-12-24 (rule L30). To open: a source for each box.
  - `wen-resource-hub.html`: a page that says "Content pending" and "TODO". Not to be opened until it has content.
  - `index.html`: an empty file of 0 bytes.
- **2026-12-24 · One source card leads to a page in Russian**: `sources.html#saf-13` points at `gate.com/ru/alpha/…`, a risk scanner of an exchange. To check: whether the same page without `/ru/` shows the same, then change the address.
- **2026-12-23 · The drop in Google** noticed on the evening of 2026-12-23. Its cause is not proven. Google's core update of December 2026 ran from December 2 to 18 and a spam update on December 8 and 9; a core update of January 2027 is announced. No further mass change is made while it is read (D4).

## How to add to this file
A question: a line under **Open**, with its date and the pages it touches. A decision: the next D-number, its day, one sentence. A change of many pages: a line under **Day by day**, with the numbers that git gives and the pull request. Git keeps the rest.
