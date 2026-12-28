#!/usr/bin/env python3
"""The three files for digital readers (AI), kept true by the pages themselves:
  llms.txt         the door. Its text is written by hand; five lists in it are built here from the pages.
  llms-full.txt    the same text, then tools/meta/llms-extra.md, every question the pages answer, and the 270 facts of the quiz.
  llms-images.txt  every picture of the sitemap with the words that stand under it on its page.
Run after tools/meta/build_meta.py: python3 tools/meta/llms.py   (a second run writes nothing). A test holds the sizes, so the files cannot be cut in silence again. Apache-2.0."""
import collections, datetime, html, json, os, re, subprocess
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'; S = 'https://wen-watt.github.io/'
rd = lambda p: open(R + p, encoding='utf8').read(); sq = lambda s: re.sub(r'\s+', ' ', html.unescape(s)).strip(); G = lambda t, p: sq((re.search(p, t, re.S) or [0, ''])[1])
MAP = rd('sitemap.xml'); URLS = re.findall(r'<url>(.*?)</url>', MAP, re.S); PAGES = {}
for u in URLS:
    loc = html.unescape(re.search(r'<loc>([^<]+)', u)[1]); f = loc.replace(S, '') or 'index.html'; f += 'index.html' if f.endswith('/') else ''
    t = rd(f); ld = re.search(r'"datePublished":\s*"(\d{4}-\d\d-\d\d)', t)
    PAGES[f] = dict(url=loc, t=t, title=G(t, r'<title>(.*?)</title>'), h1=re.sub('<[^>]+>', '', G(t, r'<h1[^>]*>(.*?)</h1>')), desc=G(t, r'name="description"\s+content="([^"]*)"'), date=ld[1] if ld else '', img=[html.unescape(x).replace(S, '') for x in re.findall(r'<image:loc>([^<]+)', u)])
line = lambda f, d='': f'- [{PAGES[f]["title"]}]({PAGES[f]["url"]}){d}: {PAGES[f]["desc"]}'
en = [f for f in PAGES if not re.match(r'(it|cn|ko)-wen/', f)]
about = [f for f in en if '/' not in f] + [f for f in en if f.startswith(('truth/', 'wen-says/', 'skills/'))]
qws = [f for f in en if f.startswith(('qws/', 'post-quantum/'))] + [f for f in en if f in ('lab/qws.html', 'lab/graphs.html') or f.startswith('lab/live/')]
lab = [f for f in en if f.startswith('lab/') and f not in qws]
posts = sorted((f for f in en if f.startswith('posts/')), key=lambda f: PAGES[f]['date'], reverse=True)
story = json.loads(rd('tools/media/image-stories.json')); stories = [f for f in en if f.startswith('image-story/') and not f.endswith('index.html')]
city = [f for f in en if f.startswith('wandering-wen/')]
# every picture: the longest words that stand beside it, and the page it is shown on
IMG = collections.OrderedDict(); NAMES = {}
for f, p in PAGES.items():
    for m in re.finditer(r'"contentUrl":\s*"([^"]+)"((?:(?!"contentUrl").){0,900})', p['t'], re.S):
        n = re.search(r'"(?:name|caption|description)":\s*"((?:[^"\\\\]|\\\\.)*)"', m[2]) or re.search(r'"name":\s*"((?:[^"\\\\]|\\\\.)*)"[^{}]*$', p['t'][max(0, m.start() - 500):m.start()])
        if n: NAMES.setdefault(m[1].replace(S, ''), sq(json.loads('"' + n[1] + '"')))
far = lambda f: 2 if f in ('wen-media.html', 'sources.html') else 1 if f in ('index.html', 'topics.html') else 0
for f, p in PAGES.items():
    alts = {}
    for m in re.findall(r'<img [^>]*>', p['t']):
        s, a = re.search(r'src="([^"]+)"', m), re.search(r'alt="([^"]*)"', m)
        if s and a and not s[1].startswith(('http', 'data:')): alts[os.path.normpath(os.path.join(os.path.dirname(f), html.unescape(s[1]).split('?')[0]))] = sq(a[1])
    for m in re.finditer(r'<a [^>]*href="([^"]+\.(?:jpg|png|webp|gif))"[^>]*?title="([^"]*)"', p['t']): alts.setdefault(os.path.normpath(os.path.join(os.path.dirname(f), html.unescape(m[1]))), sq(m[2]).replace('Open the picture: ', '').replace('…', ''))
    for i in p['img']:
        a = alts.get(i) or NAMES.get(i, ''); q = IMG.setdefault(i, ['', f])
        IMG[i] = [a if len(a) > len(q[0]) else q[0], f if far(f) < far(q[1]) or f.startswith('image-story/') else q[1]]
for i in IMG:                                                                            # a graph has the name of its own page
    g = 'embed/' + os.path.splitext(os.path.basename(i))[0] + '.html'
    if not IMG[i][0] and i.startswith('wen-media-f/qws/graph') and os.path.exists(R + g): IMG[i][0] = 'Graph: ' + G(rd(g), r'<title>(.*?)</title>')
IMG['wen-media-f/qws/graphs/digest.jpg'][0] = IMG['wen-media-f/qws/graphs/digest.jpg'][0] or 'Graph: the digest of a batch, 64 hex digits that must all be the same'; IMG['wen-media-f/qws/graph/p-bqp-qws.jpg'][0] = IMG['wen-media-f/qws/graph/p-bqp-qws.jpg'][0] or 'Graph: P = BQP and the curve in QWS'; IMG['assets/media/compare-wen-yt-poster.jpg'][0] = IMG['assets/media/compare-wen-yt-poster.jpg'][0] or 'Poster of the video Compare WEN: read the chain, open your mind'
SERIES = [('The two clocks: how a date is proved', 'qws/trust/'), ('Graphs of QWS', 'qws/graphs/'), ('The door: open to everyone', 'qws/open-space/'), ('Where to begin', 'qws/start/'), ('Sapphire cards: before the proof', 'qws/sapphire/'), ('The message for engineers', 'qws/message/'), ('Seven riddles', 'qws/riddles/'), ('One seal, two lattices', 'qws/two-lattices/'), ('A build that anyone can repeat', 'qws/verified/'), ('Proved', 'qws/proved/'), ('An outside mind checks the record', 'qws/grok-check/'), ('Two layers of one future', 'qws/two-layers/'), ('Proof, live', 'qws/cuts/'), ('The post-quantum check', 'qws/pq/'), ('The human second', 'qws/human-second/'), ('Solana and the proof', 'qws/solana-proof/'), ('Batch', 'qws/batch/')]
def of(p): return sorted((i for i in IMG if i.startswith('wen-media-f/' + p)), key=lambda i: not IMG[i][0])
pic = lambda i: f'- [{IMG[i][0] or os.path.splitext(os.path.basename(i))[0].replace("-", " ")}]({S}{i}) · on {PAGES[IMG[i][1]]["url"]}'
short = '''Every picture of the site stands in https://wen-watt.github.io/llms-images.txt with what it shows and the page it belongs to: ''' + f'{len(IMG)} pictures, {len(stories)} of them with a page of their own that says what the frame shows and carries one checked fact. As data: https://wen-watt.github.io/tools/media/image-stories.json . The gallery: https://wen-watt.github.io/wen-media.html . Community pictures belong to their makers; Art of Wen is CC BY 4.0.\n\nThe newest series, one picture of each:\n\n' + '\n'.join(f'- {n} ({len(of(p))}): [{IMG[of(p)[0]][0]}]({S}{of(p)[0]}) · on {PAGES[IMG[of(p)[0]][1]]["url"]}' for n, p in SERIES if of(p)) + f'\n- Wandering Wen ({len(city)} pages): a place on Earth per page, https://wen-watt.github.io/wandering-wen/' * bool(city)
LISTS = {'Pages about Wen': '\n'.join(map(line, about)), 'Pages of QWS': '\n'.join(map(line, qws)), 'Wen Open Lab: usefulness you can test': '\n'.join(map(line, lab)), 'Posts, newest first': '\n'.join(line(f, f' ({PAGES[f]["date"]})' if PAGES[f]['date'] else '') for f in posts), 'Image map': short}
t = rd('llms.txt')
for h, b in LISTS.items():
    i = t.index(f'## {h}\n'); j = t.find('\n## ', i + 4); t = t[:i] + f'## {h}\n\n{b}\n' + (t[j:] if j > 0 else '')
w = json.loads(rd('tools/qws/status.json'))['words']['en']; i = t.index('\n', t.index('## Quantum Wen Save (QWS/1)')) + 1    # the one statement of status stands first
rest = re.sub(r'^\s*(?:> \*\*' + re.escape(w['title']) + r'[^\n]*\n)?\s*', '', t[i:], count=1); t = t[:i] + f'\n> **{w["title"]} ({w["kicker"].split(" · ")[1]}).** {w["text"]}\n\n' + rest
DAY = re.compile(r'Last updated: \d{4}-\d\d-\d\d')
def put(f, t):
    old = rd(f) if os.path.exists(R + f) else ''
    if old and DAY.sub('', old) == DAY.sub('', t): return
    open(R + f, 'w', encoding='utf8').write(DAY.sub('Last updated: ' + (datetime.datetime.now(datetime.timezone.utc)).strftime('%Y-%m-%d'), t, 1)); print('written', f, len(t))
put('llms.txt', t)
qa, seen = [], set()
for f in en:
    for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>', PAGES[f]['t'], re.S):
        d = json.loads(b)
        for x in (d.get('@graph') or [d]) if isinstance(d, dict) else d:
            if isinstance(x, dict) and x.get('@type') == 'FAQPage' and not f.startswith('image-story/'):
                for q in x['mainEntity']:
                    if q['name'] not in seen: seen.add(q['name']); qa.append(f'Q: {sq(q["name"])}\nA: {sq(re.sub("<[^>]+>", "", q["acceptedAnswer"]["text"]))}\nPage: {PAGES[f]["url"]}')
z = rd('assets/js/quiz-data.js'); i = z.index('[', z.index('WEN_QUIZ')); quiz, _ = json.JSONDecoder().raw_decode(z[i:])
facts = '\n'.join(f'- {sq(q["q"])} {sq(q["f"])}' + (f' · {S}{q["l"]}' if q.get('l') else '') for q in quiz)
i = t.index('## Optional'); full = t.replace('# Wen Almanac\n', '# Wen Almanac, the long form\n', 1); i = full.index('## Optional')
put('llms-full.txt', full[:i] + rd('tools/meta/llms-extra.md').strip() + f'\n\n## Questions the pages answer ({len(qa)})\n\n' + '\n\n'.join(qa) + f'\n\n## Checked facts, from the quiz ({len(quiz)})\n\nEach question with its answer and the page that explains it.\n\n' + facts + '\n\n' + full[i:])
out = [f'# Wen Almanac, the image map\n\n> Every picture of https://wen-watt.github.io/ with the words that stand under it on its page. {len(IMG)} pictures. The words say what the frame shows; they are written for people who cannot see it, and for digital readers.\n\nLast updated: 2026-12-24. Art of Wen, made by a biological mind and a digital mind, is CC BY 4.0 with credit "Source: Wen Almanac (wen-watt.github.io)". Community pictures belong to their makers.\n\nThe text of the site: {S}llms.txt · the long form: {S}llms-full.txt']
used = set()
def group(h, L):
    L = [i for i in L if i not in used]; used.update(L)
    if L: out.append(f'## {h} ({len(L)})\n\n' + '\n'.join(map(pic, L)))
for n, p in SERIES: group(n, of(p))
group('More pictures of QWS', of('qws/')); group('Wandering Wen: places on Earth', [i for i in IMG if IMG[i][1].startswith('wandering-wen/')]); group('Wen says', [i for i in IMG if IMG[i][1].startswith('wen-says/')])
S3 = [f for f in stories]; L = []
for f in S3:
    s = story[os.path.basename(f)]; im = next((i for i in PAGES[f]['img']), None)
    if im: used.add(im)
    L.append(f'- [{PAGES[f]["h1"]}]({PAGES[f]["url"]}): {s["alt"]}' + (f' · {S}{im}' if im else ''))
out.append(f'## Picture stories: a picture, what it shows, one checked fact ({len(L)})\n\n' + '\n'.join(L))
group('Other pictures of the gallery and the articles', list(IMG))
put('llms-images.txt', '\n\n'.join(out) + '\n'); print('pictures without words:', [i for i in IMG if not IMG[i][0]][:12], sum(not v[0] for v in IMG.values()))
