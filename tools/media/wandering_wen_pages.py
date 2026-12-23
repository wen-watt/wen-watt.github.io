#!/usr/bin/env python3
"""After this, run tools/meta/build_meta.py: it holds the titles, descriptions and links of every page.
Wandering Wen: rebuild every place page, the index, the sources section, Wen Media entries and sitemap.
Data: tools/media/wandering-wen-items.json (slug, city, country, place) + tools/media/wandering-wen-content.json
(hist, sol with [n] refs, src [[url,title,about]], wen = index in tools/compare/almanac-record.json (verified only), wish).
Posters: wen-media-f/wandering-wen-<slug>.jpg (tools/media/wandering_wen_posters.py).
Run: python3 tools/media/wandering_wen_pages.py && python3 tools/media/build_media.py
"""
import json, html, re, os, datetime
os.chdir(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
E = lambda s: html.escape(s, quote=True)
B = 'https://wen-watt.github.io/'
TODAY = os.environ.get('WEN_DATE', datetime.date.today().isoformat())
items = json.load(open('tools/media/wandering-wen-items.json')); C = json.load(open('tools/media/wandering-wen-content.json'))
REC = json.load(open('tools/compare/almanac-record.json'))
src = open('wen-says/be-strong.html').read()
head_top = src[:src.index('<title>')]
fonts = src[src.index('<link rel="preconnect"'):src.index('<style>.ws-card')]
body_bg = src[src.index('</head>') + 7:src.index('<div class="site-shell">')]
tail = src[src.index('  <div id="footer-slot"></div>'):]
N = len(items)


def refs(text, slug):
    return re.sub(r'\[(\d+)\]', lambda m: f' <a href="../sources.html#ww-{slug}-{m.group(1)}" class="src-ref">source</a>', E(text))


def page(i, it):
    s = it['slug']; c = C[s]; city = it['city']
    T = f"Wandering Wen in {city}: the city, and Solana there"
    D = f"Wen the astronaut cat visits {city}, {it['country']}: a short story of the city, what we found about Solana there, and a kind word from Wen."
    url = f"{B}wandering-wen/{s}.html"; img = f"{B}wen-media-f/wandering-wen-{s}.jpg"
    alt = f"Wen the astronaut cat in {city}, {it['country']}, by the {it['place']}, poster from the Wandering Wen series"
    r = REC[c['wen'] - 1]; assert r['s'] == 'verified', s
    prev = items[i - 1]['slug']; nxt = items[(i + 1) % N]['slug']
    ld = {"@context": "https://schema.org", "@type": "Article", "headline": T, "description": D, "image": {"@type": "ImageObject", "url": img, "caption": alt}, "inLanguage": "en", "datePublished": it.get('date', '2026-11-27'), "author": {"@type": "Organization", "name": "Wen Almanac"}, "license": "https://creativecommons.org/licenses/by/4.0/", "about": {"@type": "Place", "name": city, "containedInPlace": {"@type": "Country", "name": it['country']}}, "isPartOf": {"@type": "CollectionPage", "name": "Wandering Wen", "url": B + "wandering-wen/"}}
    return f'''{head_top}<title>{E(T)}</title>
<link rel="canonical" href="{url}">
<meta name="description" content="{E(D)}">
<meta property="og:site_name" content="Wen Almanac">
<meta property="og:type" content="article">
<meta property="og:title" content="{E(T)}">
<meta property="og:description" content="{E(D)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{img}">
<meta property="og:image:width" content="1000">
<meta property="og:image:height" content="1500">
<meta property="og:image:alt" content="{E(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{img}">
<meta name="twitter:image:alt" content="{E(alt)}">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
{fonts}<style>.ww{{max-width:720px;margin:0 auto}}.ww figure img{{width:100%;max-width:520px;height:auto;border-radius:14px;display:block;margin:0 auto}}.ww h2{{margin-top:28px}}.ww-nav{{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:22px;font-size:.95rem}}.ww-wish{{border-left:3px solid #4fd1c5;padding:10px 16px;background:rgba(79,209,197,.07);border-radius:8px}}</style>
</head>
{body_bg}<div class="site-shell">
  <div id="sidebar-slot"></div>
  <main class="wrap">
    <article class="ww">
    <p class="meta"><a href="./">Wandering Wen</a> · {i + 1} of {N} · {E(it['country'])}</p>
    <h1>Wandering Wen in {E(city)}</h1>
    <figure><img src="../wen-media-f/wandering-wen-{s}.jpg" alt="{E(alt)}" width="1000" height="1500"></figure>
    <h2>The city</h2>
    <p>{E(c['hist'])}</p>
    <h2>Solana here</h2>
    <p>{refs(c['sol'], s)}</p>
    <h2>Wen's note</h2>
    <p><strong>{E(r['t'])}.</strong> {E(r['f'])} <a href="../{E(r['src'])}">From the almanac &rarr;</a></p>
    <p>Wherever Wen walks, the same check works: <a href="../compare-wen.html">compare WEN with any Solana token</a>, read from the chain itself.</p>
    <div class="ww-wish"><p style="margin:0"><span style="color:#4fd1c5;font-weight:700;letter-spacing:.12em;font-size:.8rem">WEN SAYS</span><br><strong>{E(c['wish'][0])}</strong> {E(c['wish'][1])}</p></div>
    <div class="ww-nav"><a href="{prev}.html">&larr; previous place</a><a href="./">all places</a><a href="../wen-says/">six wishes</a><a href="{nxt}.html">next place &rarr;</a></div>
    <p style="margin-top:22px;font-size:13.5px;color:var(--ink-dim)">Wen hero art made by a biological mind and a digital mind, a first important stage, material for open learning, from the Wen character; the scene is imagined, the city is real. City history is general reference knowledge; Solana facts link to their sources. Texts CC BY 4.0. Not financial advice.</p>
    </article>
{tail}'''


os.makedirs('wandering-wen', exist_ok=True)
for i, it in enumerate(items):
    open(f"wandering-wen/{it['slug']}.html", 'w').write(page(i, it))
found = sum(1 for it in items if re.search(r'\[\d+\]', C[it['slug']]['sol']) and 'did not find' not in C[it['slug']]['sol'])
cards = ''.join(f'<a href="{it["slug"]}.html" style="display:block;text-decoration:none"><img src="../wen-media-f/wandering-wen-{it["slug"]}.jpg" alt="Wen the astronaut cat in {E(it["city"])}, {E(it["country"])}" width="1000" height="1500" loading="lazy" style="width:100%;height:auto;border-radius:12px;display:block"><span style="display:block;margin-top:6px;font-weight:600">{E(it["city"])}</span><span style="display:block;font-size:.85rem;color:var(--ink-dim)">{E(it["country"])}</span></a>' for it in items)
names = ', '.join(it['city'] for it in items)
idx = f'''{head_top}<title>Wandering Wen: {N} places, one cat, and where Solana already lives</title>
<link rel="canonical" href="{B}wandering-wen/">
<meta name="description" content="Wen the astronaut cat walks through {N} places, from New York to Montevideo: a short story of each city, what we found about Solana there with sources, and a kind word from Wen.">
<meta property="og:site_name" content="Wen Almanac">
<meta property="og:type" content="website">
<meta property="og:title" content="Wandering Wen: {N} places, one cat">
<meta property="og:description" content="{E(names)}.">
<meta property="og:url" content="{B}wandering-wen/">
<meta property="og:image" content="{B}wen-media-f/wandering-wen-cover.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{B}wen-media-f/wandering-wen-cover.jpg">
{fonts}</head>
{body_bg}<div class="site-shell">
  <div id="sidebar-slot"></div>
  <main class="wrap">
    <article>
    <h1>Wandering Wen</h1>
    <p>Wen came down from the sky and started to walk. In each place he learns the city's story, looks for where Solana already lives, and leaves a kind word. In {found} of the {N} places we found public Solana communities or events, each with its source; where we found none, the page says so honestly.</p>
    <figure><img src="../wen-media-f/wandering-wen-cover.jpg" alt="Wandering Wen series cover: Wen the astronaut cat waving, with city posters behind" width="1000" height="1500" style="width:100%;max-width:420px;height:auto;border-radius:14px;display:block;margin:0 auto"></figure>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:16px;margin:24px 0">{cards}</div>
    <p style="font-size:13.5px;color:var(--ink-dim)">All posters are also in <a href="../wen-media.html">Wen Media</a>. More from Wen: <a href="../wen-says/">six wishes</a> · <a href="../compare-wen.html">Compare WEN</a> · <a href="../sources.html#wandering-wen">sources</a>.</p>
    </article>
{tail}'''
open('wandering-wen/index.html', 'w').write(idx)
# sources section (replace)
s = open('sources.html').read(); cards = ''; n = 0
for it in items:
    for k, (u, t, a) in enumerate(C[it['slug']]['src'], 1):
        dom = re.sub(r'^https?://(www\.)?', '', u).split('/')[0]; n += 1
        cards += f'\n          <li class="src-card src-web" id="ww-{it["slug"]}-{k}"><a href="{E(u)}" rel="noopener" target="_blank"><span class="src-kicker">{E(it["city"])} · {E(dom)}</span><span class="src-title">{E(t)}</span><span class="src-url">{E(u)}</span><span class="src-about">{E(a)}</span></a></li>'
sec = f'''      <section class="src-post" id="wandering-wen">
        <h3><a href="wandering-wen/">Wandering Wen: {N} places, one cat</a></h3>
        <p class="meta">Updated {TODAY}</p>
        <ul class="src-grid">{cards}
        </ul>
      </section>
'''
m = re.search(r'      <section class="src-post" id="wandering-wen">.*?</section>\n', s, re.S)
old_n = m.group(0).count('class="src-card') if m else 0
s = s[:m.start()] + sec + s[m.end():] if m else s.replace('      <section class="src-post" id="compare-wen-with-any-solana-token">', sec + '      <section class="src-post" id="compare-wen-with-any-solana-token">', 1)
mm = re.search(r'<span>Posts 2026</span><small>(\d+) links</small>', s)
s = s.replace(mm.group(0), f'<span>Posts 2026</span><small>{int(mm.group(1)) - old_n + n} links</small>')
open('sources.html', 'w').write(s)
# Wen Media entries
db = json.load(open('tools/media/media.json')); have = {d['file'] for d in db}; new = []
for it in items:
    f = f"wen-media-f/wandering-wen-{it['slug']}.jpg"
    if f not in have:
        new.append({'file': f, 'alt': f"Wen the astronaut cat in {it['city']}, {it['country']}, by the {it['place']}", 'note': f"Wandering Wen in {it['city']}: the city's story, Solana there and a kind word from Wen.", 'link': f"wandering-wen/{it['slug']}.html", 'series': 'Wandering Wen'})
json.dump(new + db, open('tools/media/media.json', 'w'), ensure_ascii=False, indent=1)
# sitemap
sm = open('sitemap.xml').read()
for it in items:
    loc = f"{B}wandering-wen/{it['slug']}.html"
    if loc not in sm:
        sm = sm.replace('\n</urlset>', f"\n  <url>\n    <loc>{loc}</loc>\n    <lastmod>{TODAY}</lastmod>\n    <priority>0.5</priority>\n    <image:image><image:loc>{B}wen-media-f/wandering-wen-{it['slug']}.jpg</image:loc></image:image>\n  </url>\n</urlset>")
for u in ['wandering-wen/', 'sources.html']:
    sm = re.sub(r'(<loc>' + re.escape(B + u) + r'</loc>\s*<lastmod>)[^<]*', r'\g<1>' + TODAY, sm)
open('sitemap.xml', 'w').write(sm)
print('places', N, 'sources', n, 'new media', len(new))
