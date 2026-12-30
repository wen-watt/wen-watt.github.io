#!/usr/bin/env python3
"""Titles, descriptions, keywords, themes and link titles of every page, by one rule book: tools/meta/README.md.

Run after any other generator:  python3 tools/meta/build_meta.py
Data: themes.json (the themes), pages.json (hand-written titles, descriptions and themes).
Running it twice changes nothing the second time; lab/code/qws/meta.test.mjs holds the result.
"""
import collections, html, json, os, re, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); os.chdir(ROOT)
TH = json.load(open(HERE + '/themes.json')); PG = json.load(open(HERE + '/pages.json')); DAY = json.load(open('tools/media/picture-dates.json', encoding='utf-8'))   # the day each picture came to this site
SITE = 'https://wen-watt.github.io/'; CORE = ['WEN', 'Wen coin', 'crypto', 'Solana']
E = lambda s: html.escape(s, quote=True); U = html.unescape
strip = lambda s: re.sub(r'\s+', ' ', U(re.sub(r'<[^>]+>', ' ', s))).strip()
one = lambda t, r: (lambda m: U(m[1]).strip() if m else '')(re.search(r, t, re.S))

files = [f for f in subprocess.check_output(['git', 'ls-files', '-c', '-o', '--exclude-standard', '*.html'], text=True).split('\n')
         if f and os.path.exists(f) and not f.startswith(('wen-media/', 'embed/'))]
T = {f: open(f, encoding='utf8').read() for f in files}
live = [f for f in files if 'http-equiv="refresh"' not in T[f] and not re.search(r'<meta name="robots" content="[^"]*noindex', T[f]) and '<title' in T[f]]

RULES = [  # theme of a picture story, by its question and its fact; the first match wins
 ('quantum', r'quantum|SHA-256|encryption|Shor|Falcon'),
 ('cats', r'\bcats?\b(?! (token|coin|season))[^.]*(Egypt|temple|sail|ship|legend|farmer|ancient|buried|door|Station|Hemingway|English tale|Siam|navigator)|Bastet|Thoth|Li Shou|Dickin|maneki|calico|Whittington|goddess|Hemingway|Hae Nang Maew|navigator'),
 ('economy', r'Mastercard|Western Union|stablecoin|\bbanks?\b|CBDC|won fund|Shinhan|MOU|xStocks|\bETF|\bETP|exchange-traded|BSOL|IRS|GENIUS|CLARITY|\bSEC\b|tokenized|card fee|real-world assets|Visa|Wall Street'),
 ('lab', r'Wen Counter|Open Lab|\bLab\b|Solana Pay|warranty|invoice|receipt|validateTransfer'),
 ('market', r'[Aa]lt season|active wallets|market cap|leverag|Bitcoin dominance|fear and greed|technical analysis|\bchart\b(?! of most)'),
 ('jupiter', r'Jupiter|\bJUP\b|airdrop|launchpad|LFG|Planetary|launch of WEN|WEN launch|January 5, 2024|WEN peak'),
 ('token', r'Token-2022|extension|WNS|\bmint\b|SPL|metadata|royalt|transfer hook|supply|burn|program ID|integrated|trillion|\.wen domain|liquid staking|Wen Program Library|WPL'),
 ('safety', r'scam|\bcopy\b|never|verify|check|malicious|fake|address|confirmed|summary says'),
 ('market', r'\bprice|altcoin'),
 ('history', r'Bitcoin|The DAO|Ethereum|blockchain|Satoshi|mining|halving'),
 ('culture', r'.')]
def theme(f):
    if PG.get(f, {}).get('theme'): return PG[f]['theme']
    m = re.match(r'(it|cn|ko)-wen/(.+)', f)
    if m: return PG.get(m[2], {}).get('theme') or 'lab'
    if f.startswith('wandering-wen/'): return 'travel'
    if f.startswith('wen-says/'): return 'culture'
    if f == 'image-story/index.html': return 'media'
    if f.startswith('image-story/'):
        s = one(T[f], r'<h1[^>]*>(.*?)</h1>') + ' ' + strip((re.search(r'<section class="dyk".*?</p>\s*<p>(.*?)</p>', T[f], re.S) or ['', ''])[1])
        return next(k for k, r in RULES if re.search(r, s, re.I if k in ('safety', 'market') else 0))
    if f.startswith('lab/'): return 'lab'
    return 'almanac'
THEME = {f: theme(f) for f in live}
LANG = {f: (re.search(r'<html[^>]*\blang="(\w+)', T[f]) or ['', 'en'])[1] for f in live}
H1 = {f: strip(re.sub(r'<span class="lab-badge.*?</span>', '', (re.search(r'<h1[^>]*>(.*?)</h1>', T[f], re.S) or ['', ''])[1])) for f in live}

def fact_line(f):
    """Description of a picture story: the checked fact, whole sentences only, then what this one picture shows. No sentence that two pages share."""
    m = re.search(r'<p class="dyk-kicker">.*?</p>\s*<p><strong>(.*?)</strong>\s*(.*?)</p>', T[f], re.S)
    bold, fact = strip(m[1]), strip(m[2])
    fact = re.sub(r'\s*A( Wen){3,}\.?$', '', fact)
    if len(fact) > 150:
        cut = [i.end() for i in re.finditer(r'[.!?](?=\s)|[;:](?=\s)', fact) if 55 < i.end() <= 150]
        if cut: fact = re.sub(r'[;:]$', '.', fact[:cut[-1]])
        else:
            c = fact[:150].rfind(', ')
            fact = (fact[:c] if c > 60 else fact[:150].rsplit(' ', 1)[0]) + '.'
    if len(fact) < 60 and bold.lower().strip('.') not in fact.lower(): fact = bold.rstrip('.') + '. ' + fact
    alt = STORY[os.path.basename(f)]['alt'] if os.path.basename(f) in STORY else ''
    s = shown(alt, 158 - len(fact) - 1) if alt else ''
    if not re.search('wen', fact + s, re.I):            # the fact does not speak of WEN: the sentence on the picture does, in as many words as there is room for
        if len(fact) > 118:
            cut = [i.end() for i in re.finditer(r'[.!?](?=\s)', fact) if 45 < i.end() <= 118]
            if cut: fact = fact[:cut[-1]]
        room = 158 - len(fact) - 1; s = shown(alt, room - 4, 'Wen picture') or brief(alt, room)
    return (fact.rstrip() + ' ' + s).strip()

STORY = json.load(open('tools/media/image-stories.json', encoding='utf-8'))
def shown(alt, room, word='Picture'):
    """The picture in a few words: its own description, cut where a clause ends."""
    best = ''
    for m in list(re.finditer(r'[,;:](?=\s)', alt)) + [None]:
        s = alt[:m.start()] if m else alt
        if len(s.split()) >= 5 and len(s) + 10 <= room and not re.search(r'\b(and|or|of|in|the|a|an|with|by|on|to|from)$', s): best = s
    return f'{"Picture" if "wen" in best.lower() else word}: {best}.' if best else ''
def brief(alt, room):
    """The shortest fair name of the picture: its description, cut before a word that opens a new part."""
    best = ''
    for m in re.finditer(r' (?=(?:with|in|on|and|that|who|which|before|beside|under|over|above|at|from|of|by|around|between|behind|near|while|as|holds|stands|waves|sits|flies|looks|to)\b)|[,;:](?=\s)|$', alt):
        s = alt[:m.start()]
        if len(s.split()) >= 2 and len(s) + 14 <= room: best = s
    return f'{"Picture" if "wen" in best.lower() else "Wen picture"}: {best}.' if best else ''
def answer(f):
    """The short answer of the story as a keyword, if it is short enough to be one."""
    m = re.search(r'<p class="dyk-kicker">.*?</p>\s*<p><strong>(.*?)</strong>', T[f], re.S); a = strip(m[1]).strip(' .') if m else ''
    a = re.split(r' [—–-] |, | \(|: ', a)[0]; return '' if a.lower() in ('no', 'yes', 'none', 'nothing', 'up', 'one', 'free') else a if 1 < len(a) and len(a.split()) <= 5 and len(a) < 40 else ''
# what a frame can show; a picture story takes the first four that its own description names
SEEN = ['bus stop', 'red umbrella', 'light sword', 'cat statue', 'Eye of Horus', 'sports car', 'racing car', 'limousine', 'skateboard', 'steering wheel', 'white van', 'rocket', 'flying saucer', 'spaceship', 'space station', 'cockpit', 'cabin', 'helicopter', 'high-speed train', 'train', 'fireworks', 'lanterns', 'neon signs', 'Eiffel Tower', 'croissants', 'broadcasting tower', 'stock exchange', 'Wall Street', 'skyscraper', 'villa', 'bedroom', 'beach', 'sandcastle', 'deck chair', 'coconut', 'palms', 'palm-lined', 'snow', 'fir branches', 'red hat', 'scarf', 'Mt. Everest', 'rope', 'prayer flags', 'mountain suit',
 'ice cream', 'pizza', 'grill', 'chef’s hat', 'teddy bear', 'tin robot', 'toy cars', 'toy shop', 'clothes shop', 'hoodie', 'shirt with a collar', 'dark cap', 'paper bag', 'price chart', 'bar chart', 'chart', 'phone', 'laptop', 'search field', 'GitHub', 'Reddit', 'Pinterest', 'profile card', 'news page', 'film poster', 'red storm', 'crypto timeline', 'crypto eras', 'cauldron', 'dinosaur', 'three eyes', 'robots', 'robot', 'owl', 'stone cat', 'black cats', 'orange dog', 'dog in a suit', 'yellow cartoon creatures', 'halo', 'wings', 'spaghetti', 'football', 'basketball', 'seal', 'parcel', 'gift box', 'golden key', 'music notes', 'moon', 'ringed planet', 'planet', 'asteroids', 'doughnuts', 'gold coin', 'gold Wen coin', 'bronze coin', 'coins',
 'badge', 'white triangles', 'map of requests', 'ecosystem map', 'relationship map', 'dictionary', 'Chinese characters', 'flags', 'lightning', 'desert', 'forest', 'meadow', 'green grass', 'anime girl', 'children', 'thumbs up', 'winks', 'sunglasses', 'red suit', 'violet knitted suit', 'space armour', 'helmet', 'lab card', 'banner', 'poster', 'collage', 'spacesuit']
def picture_word(f):
    a = STORY[os.path.basename(f)]['alt']; out = []
    for w in SEEN:
        if re.search(r'(?<![\w-])' + re.escape(w.rstrip('s')) + r's?(?![\w-])', a, re.I) and not any(w.lower() in o.lower() or o.lower() in w.lower() for o in out): out.append(w)
    return ', '.join(sorted(out, key=lambda w: a.lower().find(w.rstrip('s').lower()))[:4])

# names that a reader may search for; a picture story takes those that stand in its question or its fact
NAMES = ['Token-2022', 'WNS', 'SPL Token', 'NFT', 'Falcon-512', 'SHA-256', 'Bitcoin', 'Ethereum', 'Jupiter', 'JUP', 'JupUSD', 'Bonk', 'MEW', 'WIF', 'Pengu', 'Phantom', 'Seeker', 'Seed Vault', 'Solana Pay', 'Wen Counter',
 'Wen Open Lab', 'LiteSVM', 'devnet', 'transfer hook', 'soulbound', 'metadata', 'royalties', 'memo', 'airdrop', 'burn', 'validator', 'liquid staking', 'wenSOL', '.wen domains', 'IQ.wiki', 'Shinhan', 'CBDC', 'Western Union', 'USDPT', 'Mastercard',
 'Chainlink', 'Swapper Finance', 'xStocks', 'BSOL', 'ETF', 'ETP', 'SEC', 'IRS', 'GENIUS Act', 'CLARITY Act', 'stablecoin', 'MiCA', 'Visa', 'PayPay', 'Elevate Pictures', 'Toymak3rs', 'Playground', 'Copa de los Memes', 'Devcon', 'Catlumpur',
 'Planetary Call', 'weremeow', 'A Love Letter to Wen Bros', 'Satoshi', 'proof of stake', 'proof of work', 'finality', 'seed phrase', 'rug pull', 'phishing', 'mint authority', 'freeze authority', 'Bastet', 'maneki-neko', 'calico cat', 'Egypt', 'Japan', 'China',
 'Pinterest', 'Reddit', 'GitHub', 'Apache-2.0', 'npm', 'PPP', 'PvP', 'alt season', 'DAO', 'governance', 'gold coin', 'plush toys', 'WooCommerce', 'QR code', 'USDC']
def names(f):
    s = H1[f] + ' ' + strip((re.search(r'<section class="dyk".*?</section>', T[f], re.S) or [''])[0])
    return [n for n in NAMES if re.search(r'(?<![\w-])' + re.escape(n.rstrip('s')) + r's?(?![\w-])', s)][:5]
BAD = re.compile(r'price|forecast|prediction|\bbuy\b|100x|encryption|prices', re.I)
def words(f, old):
    th = TH[THEME[f]]; lg = LANG[f]; w = CORE + th['words'][:5]
    if lg in ('it', 'zh', 'ko'): w = CORE + re.split(r', ', th[lg]) + th['words'][:4]
    if f.startswith('image-story/') and 'class="dyk"' in T[f]: w = CORE + th['words'][:1] + [x for x in th['words'][1:2] if x.lower() in strip(T[f]).lower()] + [answer(f)] + names(f); old = picture_word(f) + ', Wen picture'
    if f.startswith('wen-says/'): old = 'kind words, wishes, ' + strip(H1[f])
    if f.startswith('wandering-wen/') and 'index' not in f: w = CORE + ['Wandering Wen']; old = H1[f].replace('Wandering Wen in ', '') + ', ' + PG.get(f, {}).get('words', '')
    if PG.get(f, {}).get('words') and not f.startswith('wandering-wen/'): old = PG[f]['words']; w = w[:7 if lg in ('it', 'zh', 'ko') else 9]
    out, seen = [], set()
    for x in w + [i.strip() for i in (old or '').split(',')]:
        x = x.strip(' .'); k = x.lower().lstrip('$')
        if x and k not in seen and not BAD.search(x) and len(x) < 48: seen.add(k); out.append(x)
    return ', '.join(out[:14])

TITLE, DESC, KW = {}, {}, {}
for f in live:
    t = T[f]; o = PG.get(f, {})
    TITLE[f] = o.get('title') or one(t, r'<title[^>]*>(.*?)</title>')
    DESC[f] = o.get('description') or (fact_line(f) if f.startswith('image-story/') and 'class="dyk"' in t else one(t, r'<meta\s+name="description"\s+content="([^"]*)"'))
    KW[f] = words(f, one(t, r'<meta\s+name="keywords"\s+content="([^"]*)"'))

def head(f, t):
    oldt, oldd = one(t, r'<title[^>]*>(.*?)</title>'), one(t, r'<meta\s+name="description"\s+content="([^"]*)"')
    title, desc, kw, th = TITLE[f], DESC[f], KW[f], TH[THEME[f]]
    def put(t, rx, tag, after):
        if re.search(rx, t): return re.sub(rx, lambda m: tag, t, count=1)
        m = re.search(after, t, re.S); return t[:m.end()] + '\n' + tag + t[m.end():]
    t = re.sub(r'<title[^>]*>.*?</title>', lambda m: f'<title>{E(title)}</title>', t, count=1, flags=re.S)
    t = put(t, r'<meta\s+name="description"\s+content="[^"]*"\s*/?>', f'<meta name="description" content="{E(desc)}">', r'</title>')
    t = put(t, r'<meta\s+name="keywords"\s+content="[^"]*"\s*/?>', f'<meta name="keywords" content="{E(kw)}">', r'<meta name="description" content="[^"]*">')
    t = put(t, r'<meta\s+property="og:title"\s+content="[^"]*"\s*/?>', f'<meta property="og:title" content="{E(title)}">', r'<meta name="keywords" content="[^"]*">')
    t = put(t, r'<meta\s+property="og:description"\s+content="[^"]*"\s*/?>', f'<meta property="og:description" content="{E(desc)}">', r'<meta property="og:title" content="[^"]*">')
    if f.startswith('posts/'): t = put(t, r'<meta property="article:section" content="[^"]*">', f'<meta property="article:section" content="{E(th["label"])}">', r'<meta property="og:description" content="[^"]*">')
    # search engines may show the pictures of this site in full size; without this line they show a small one
    if not re.search(r'<meta\s+name="robots"', t): t = put(t, r'<meta name="robots" content="[^"]*">', '<meta name="robots" content="max-image-preview:large">', r'<meta name="keywords" content="[^"]*">')
    og = one(t, r'<meta\s+property="og:image"\s+content="([^"]*)"')
    if og and not re.search(r'<meta\s+name="twitter:image"', t):
        # the picture of a page is named the same way in every place: og:image, twitter:image, JSON-LD
        t = put(t, r'<meta\s+name="twitter:image"\s+content="[^"]*"\s*/?>', f'<meta name="twitter:image" content="{og}">', r'<meta\s+property="og:image"\s+content="[^"]*"\s*/?>')
    def ld(m):
        try: d = json.loads(m[1])
        except ValueError: return m[0]
        ch = [False]
        def walk(x, top):
            if isinstance(x, list): [walk(i, top) for i in x]
            elif isinstance(x, dict):
                ty = x.get('@type')
                if ty in ('WebPage', 'Article', 'NewsArticle', 'BlogPosting', 'TechArticle', 'CollectionPage', 'WebSite') and top:
                    for k, a, b in (('name', oldt, title), ('description', oldd, desc)):
                        if x.get(k) == a and a and a != b: x[k] = b; ch[0] = True
                    if ty != 'WebSite' and (x.get('description') == desc or x.get('name') == title or x.get('headline')) and x.get('keywords') != kw: x['keywords'] = kw; ch[0] = True
                    if ty in ('Article', 'NewsArticle', 'BlogPosting', 'TechArticle') and x.get('articleSection') != th['label']: x['articleSection'] = th['label']; ch[0] = True
                    if ty != 'WebSite' and og and not x.get('image') and not x.get('primaryImageOfPage'): x['image'] = og; ch[0] = True
                if ty == 'ImageObject':
                    day = DAY.get((x.get('contentUrl') or x.get('url') or '').replace(SITE, ''))
                    if day and x.get('uploadDate') != day: x['uploadDate'] = day; ch[0] = True
                if ty == 'BreadcrumbList' and f.startswith('posts/') and len(x.get('itemListElement', [])) == 3:
                    # the middle step of a post is its theme on topics.html: a page of its own, not the home page again
                    mid = {'@type': 'ListItem', 'position': 2, 'name': th['label'], 'item': f'{SITE}topics.html#{THEME[f]}'}
                    if x['itemListElement'][1] != mid: x['itemListElement'][1] = mid; ch[0] = True
                for k, v in x.items():
                    if isinstance(v, (dict, list)): walk(v, k == '@graph')
        walk(d, True)
        return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + '</script>' if ch[0] else m[0]
    h = t.index('</head>')
    return re.sub(r'<script type="application/ld\+json">(.*?)</script>', ld, t[:h], flags=re.S) + t[h:]

# ---- themes: what to read next -------------------------------------------------------------------
date = {f: one(T[f], r'article:published_time" content="([^"]*)"') for f in live}
posts = collections.defaultdict(list)
for f in sorted((f for f in live if f.startswith('posts/')), key=lambda f: (date[f], f)): posts[THEME[f]].append(f)
short = lambda f: re.sub(r' (·|\|) (WEN|Wen|Wen Media|WEN QWS|Wen Open Lab|Quantum Wen Save|Wen says)$', '', TITLE[f])
rel = lambda a, b: os.path.relpath(b, os.path.dirname(a) or '.')
NEAR = {'cats': 'culture', 'market': 'economy', 'history': 'market', 'media': 'culture', 'travel': 'culture', 'ai': 'safety', 'lab': 'token', 'safety': 'token', 'almanac': 'culture'}
def nexts(f, n):
    th = THEME[f]; L = posts[th]
    if f in L: i = L.index(f); L = L[i + 1:] + L[:i]
    elif L: i = sum(map(ord, f)) % len(L); L = L[i:] + L[:i]
    if len(L) < n and th in NEAR: L = L + posts[NEAR[th]][::-1]
    return [x for x in dict.fromkeys(L) if x != f][:n]
BOX = re.compile(r'\n?\s*<!-- theme:start -->.*?<!-- theme:end -->', re.S)
def box(f, t):
    t = BOX.sub('', t)
    if not (f.startswith('posts/') or (f.startswith('image-story/') and 'class="dyk"' in t)): return t
    th = TH[THEME[f]]; pic = f.startswith('image-story/')
    top = f'<a href="{rel(f, "topics.html")}#{THEME[f]}">{E(th["label"])}</a>'
    L = ''.join(f'<li><a href="{rel(f, x)}">{E(short(x))}</a></li>' for x in nexts(f, 2 if pic else 4))
    b = (f'\n    <!-- theme:start --><section class="lab-box theme-next" aria-label="More on this theme"><h2 style="margin-top:0;font-size:1.1rem">More on this theme: {top}</h2>'
         f'<p style="margin:0 0 6px">{E(th["line"])}</p><ul style="margin:0">{L}</ul></section><!-- theme:end -->')
    k = t.rfind('</article>') if not pic else t.find('<p class="claim-note"')
    if k < 0: k = t.rfind('<div id="footer-slot">')
    return t[:k].rstrip() + b + '\n    ' + t[k:]

# ---- links ----------------------------------------------------------------------------------------
LI = {'it': 'Scopri: ', 'zh': '查看：', 'ko': '살펴보기: '}
INV = tuple(v['invite'] + ': ' for v in TH.values()) + ('Go to the source: ', 'Check the source: ', 'On this page: ', 'Open the picture: ', 'Open the file: ') + tuple(LI.values())
IDS = {}
def ident(f, i):
    if f not in IDS:
        d = {}
        for m in re.finditer(r'<(\w+)\b[^>]*\bid="([^"]+)"[^>]*>', T[f]):
            seg = T[f][m.end():m.end() + 900]
            if not re.fullmatch('h[1-6]', m[1]):
                h = re.search(r'<h[1-6][^>]*>(.*?)</h[1-6]>', seg, re.S)
                s = re.search(r'<span class="src-title">(.*?)</span>', seg, re.S) if f == 'sources.html' else None
                b = re.search(r'<(?:b|strong|summary|figcaption|a)\b[^>]*>(.*?)</(?:b|strong|summary|figcaption|a)>', seg, re.S)
                g = s or h or b
            else: g = re.match(r'(.*?)</h[1-6]>', seg, re.S)
            d[U(m[2])] = strip(g[1])[:120] if g else ''
        IDS[f] = d
    return IDS[f].get(i, '')
cut = lambda s, n: s if len(s) <= n else s[:n].rsplit(' ', 1)[0].rstrip(' ,;:·—-') + '…'
def link_title(f, href, text):
    href = U(href).strip()
    if href.startswith(('mailto:', 'javascript:', 'data:', 'tel:')) or href == '#': return ''
    ex = re.match(r'https?://', href) and not href.startswith(SITE)
    if ex:
        if LANG[f] in LI: return LI[LANG[f]] + cut(re.sub(r'^https?://(www\.)?', '', href), 70).rstrip('/')
        return 'Go to the source: ' + cut(re.sub(r'^https?://(www\.)?', '', href), 70).rstrip('/')
    if href.startswith(SITE): p = href[len(SITE):]
    elif href.startswith('/'): p = href[1:]
    else: p = None
    path, _, frag = (p if p is not None else href).partition('#'); path = path.split('?')[0]
    tgt = f if (not path and p is None) else os.path.normpath(os.path.join('' if p is not None else os.path.dirname(f), path)) if path else 'index.html'
    if tgt == '.' : tgt = 'index.html'
    if os.path.isdir(tgt): tgt = os.path.join(tgt, 'index.html')
    if re.search(r'\.(png|jpe?g|gif|webp|svg|mp4|webm)$', tgt):
        al = re.search(r'<img\b[^>]*src="[^"]*' + re.escape(os.path.basename(tgt)) + r'"[^>]*alt="([^"]+)"', T[f])
        if al: return 'Open the picture: ' + cut(U(al[1]), 90)
        return 'Open the picture: ' + cut(text, 80) if text else ''
    if tgt not in T: return 'Open the file: ' + cut(os.path.basename(tgt), 60) if os.path.exists(tgt) and not os.path.isdir(tgt) else ''
    name = cut(ident(tgt, frag), 80) if frag else ''
    if tgt == f: s = ('On this page: ' if LANG[f] not in LI else LI[LANG[f]]) + name if name else ''
    else:
        pg = short(tgt) if tgt in TITLE else ''
        if not (name or pg): return ''
        if tgt == 'topics.html' and frag in TH: return TH[frag]['invite'] + ': ' + TH[frag]['label'] + ' · WEN by Topic'
        if name and len(pg) > 40: pg = pg.split(': ')[0]
        inv = LI.get(LANG[f]) or ('Check the source: ' if tgt == 'sources.html' and frag else TH[THEME.get(tgt, 'almanac')]['invite'] + ': ')
        s = inv + (name if frag and name and tgt == 'sources.html' else cut(name + ' · ' + pg, 100) if name and name != pg else pg)
    return '' if s.split(': ', 1)[-1].strip().lower() == text.lower() and len(s) > 90 else s
def links(f, t):
    k = t.find('<body'); h, b = t[:k], t[k:]
    def r(m):
        tag, inner = m[1], m[2]
        q = re.search(r'\shref="([^"]*)"', tag)
        if not q: return m[0]
        old = re.search(r'\s+title="([^"]*)"', tag)
        if old and not U(old[1]).startswith(INV): return m[0]
        if old: tag = tag.replace(old[0], '')
        alt = re.search(r'\balt="([^"]*)"', inner)
        s = link_title(f, q[1], strip(inner) or (U(alt[1]) if alt else ''))
        return (tag[:-1] + f' title="{E(s)}">' if s else tag) + inner + '</a>'
    parts = re.split(r'(<script\b.*?</script>|<style\b.*?</style>|<template\b.*?</template>|<textarea\b.*?</textarea>)', b, flags=re.S)
    return h + ''.join(p if i % 2 else re.sub(r'(<a\b[^>]*>)(.*?)</a>', r, p, flags=re.S) for i, p in enumerate(parts))

# ---- weak link texts -----------------------------------------------------------
def story(f, t):
    if LANG[f] != 'en': return t
    def more(m):
        tgt = os.path.normpath(os.path.join(os.path.dirname(f), m[1].split('#')[0]))
        return f'<a href="{m[1]}">Read: {E(short(tgt))} &rarr;</a>' if tgt in TITLE else m[0]
    t = re.sub(r'<a href="([^"]+)"[^>]*>(?:Read more in the almanac|Read more|Read: [^<]*) &rarr;</a>', more, t)
    if not (f.startswith('image-story/') and 'class="dyk"' in t): return t
    for rl, l, r_ in (('prev', '&larr; ', ''), ('next', '', ' &rarr;')):
        def nb(m):
            tgt = 'image-story/' + m[1]
            return f'<a href="{m[1]}" rel="{rl}">{l}{E(short(tgt))}{r_}</a>' if tgt in TITLE and tgt != 'image-story/index.html' else m[0]
        t = re.sub(rf'<a href="([^"]+)" rel="{rl}"[^>]*>.*?</a>', nb, t, flags=re.S)
    return t

# ---- topics.html ------------------------------------------------------------------------------------------
def topics():
    src = T['navigation.html']; body = []
    chips = ' '.join(f'<a class="chip" href="#{k}">{E(v["label"])}</a>' for k, v in TH.items()) + ' <a class="chip" href="#rules">How we write</a>'
    pages = collections.defaultdict(list)
    for f in live:
        if '/' not in f and f not in ('topics.html',) or f.startswith(('lab/', 'qws/', 'skills/', 'truth/', 'post-quantum/')) or f == 'universe/index.html' or f in ('wandering-wen/index.html', 'wen-says/index.html', 'image-story/index.html'): pages[THEME[f]].append(f)
    pics = collections.defaultdict(list)
    for f in live:
        if f.startswith('image-story/') and 'index' not in f: pics[THEME[f]].append(f)
    li = lambda f: f'<li><a href="{f}">{E(short(f))}</a></li>'
    for k, v in TH.items():
        s = f'<section id="{k}" class="lab-box"><h2 style="margin-top:0">{E(v["label"])}</h2><p>{E(v["line"])} <a href="{v["hub"]}">{E(v["invite"])} &rarr;</a></p>'
        if posts[k]: s += '<h3>Posts</h3><ul>' + ''.join(map(li, posts[k][::-1])) + '</ul>'
        if pages[k]: s += '<h3>Pages</h3><ul>' + ''.join(map(li, sorted(pages[k]))) + '</ul>'
        if pics[k]: s += f'<details><summary>Pictures with one checked fact: {len(pics[k])}</summary><ul>' + ''.join(map(li, pics[k])) + '</ul></details>'
        body.append(s + '</section>')
    body.append('''<section id="rules" class="lab-box"><h2 style="margin-top:0">How we write titles, words and links</h2><p>These rules hold for every page here, and a test keeps them. Take them for your own site if they help.</p><ul>
    <li><strong>Title.</strong> The topic stands first and WEN is in it. Up to 65 signs, never cut, and no two are the same.</li>
    <li><strong>Description.</strong> Whole sentences that say what the page holds. Up to 160 signs, no two the same.</li>
    <li><strong>Words.</strong> First the common ones: WEN, Wen coin, crypto, Solana. Then the words of the theme, then the words of the page. A post on SWIFT carries economy and SWIFT; a post on seals carries Falcon-512 and ML-DSA-44.</li>
    <li><strong>Links.</strong> A link says where it leads. &ldquo;Read more&rdquo; alone is not used.</li>
    <li><strong>Pictures.</strong> The description tells what is in the frame. It is no place for search words.</li>
    <li><strong>What we leave out.</strong> Prices, forecasts, advice, and praise that nobody can check.</li>
    </ul><p>The whole rule book with its script and test: <a href="tools/meta/README.md">the rule book</a>.</p></section>''')
    n = sum(map(len, posts.values()))
    a, z = src.index('<title>'), src.index('<!-- seo:end -->')
    ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": TITLE['topics.html'], "description": DESC['topics.html'], "url": SITE + 'topics.html', "inLanguage": "en",
          "isPartOf": {"@type": "WebSite", "name": "Wen Almanac", "url": SITE}, "keywords": KW['topics.html'],
          "hasPart": [{"@type": "WebPage", "name": v['label'], "url": SITE + 'topics.html#' + k} for k, v in TH.items()]}
    og = re.search(r'<meta property="og:image" content="[^"]*">(\n<meta property="og:image:alt" content="[^"]*">)?', src)[0]
    was = re.search(r'"dateModified": "([^"]*)"', T['topics.html'])      # the day belongs to tools/meta/dates.mjs
    if was: ld["dateModified"] = was[1]
    ld["image"] = re.search(r'<meta property="og:image" content="([^"]*)"', og)[1]
    hd = (f'<title>{E(TITLE["topics.html"])}</title>\n<link rel="canonical" href="{SITE}topics.html">\n<meta name="description" content="{E(DESC["topics.html"])}">\n<!-- seo:start -->\n'
          f'<meta name="keywords" content="{E(KW["topics.html"])}">\n<meta name="robots" content="max-image-preview:large">\n<meta property="og:site_name" content="Wen Almanac">\n<meta property="og:type" content="website">\n<meta property="og:title" content="{E(TITLE["topics.html"])}">\n'
          f'<meta property="og:description" content="{E(DESC["topics.html"])}">\n<meta property="og:url" content="{SITE}topics.html">\n{og}\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:image" content="{ld["image"]}">\n'
          f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n')
    top = re.sub(r'<style.*?</style>\s*', '', src[z:src.index('<article')], flags=re.S)
    top = re.sub(r'<script type="application/ld\+json">.*?</script>\s*', '', top, flags=re.S).replace('</head>', '<style>.chip{display:inline-block;border:1px solid var(--panel-line);border-radius:999px;padding:6px 12px;margin:0 6px 8px 0;text-decoration:none}article section{margin:18px 0}article li{margin:4px 0}</style>\n</head>', 1)
    end = src[src.rindex('</article>'):]
    return (src[:a] + hd + top + f'<article>\n    <h1>WEN by Topic</h1>\n    <p>{n} posts and every page of the Wen Almanac in {len(TH)} themes: crypto, coins, economy, quantum and the cat. Pick a theme, then check what it says.</p>\n    <p>{chips}</p>\n    ' + '\n    '.join(body) + '\n    ' + end)

def calm(t):
    """The first two pictures of a page load at once; every later one waits until a reader comes near it."""
    b = t.find('<body'); n = [0]
    def one_(m):
        if m[0].startswith('<script'): return m[0]
        n[0] += 1; return m[0] if n[0] <= 2 or ' loading=' in m[0] else m[0].replace('<img ', '<img loading="lazy" ', 1)
    return t[:b] + re.sub(r'<script\b.*?</script>|<img [^>]*>', one_, t[b:], flags=re.S)

def main():
    if 'topics.html' not in T:
        T['topics.html'] = ''; live.append('topics.html'); THEME['topics.html'] = 'almanac'; LANG['topics.html'] = 'en'; H1['topics.html'] = 'WEN by Topic'; date['topics.html'] = ''
    TITLE['topics.html'] = PG['topics.html']['title']; DESC['topics.html'] = PG['topics.html']['description']
    KW['topics.html'] = ', '.join(CORE + ['economy', 'quantum', 'Token-2022', 'Jupiter', 'crypto history', 'Wen cat', 'topics', 'Wen Almanac'])
    T['topics.html'] = topics(); IDS.pop('topics.html', None)
    n = 0
    for f in live:
        t = T[f]
        if f != 'topics.html': t = head(f, t)
        t = calm(links(f, box(f, story(f, t))))
        if not os.path.exists(f) or open(f, encoding='utf8').read() != t: open(f, 'w', encoding='utf8').write(t); n += 1
    print(len(live), 'pages,', n, 'written;', dict(collections.Counter(THEME.values())))
if __name__ == '__main__': main()
