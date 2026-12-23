#!/usr/bin/env python3
"""Writes what belongs to each picture alone: tools/media/image-stories.json → image-story/*.html, its index, the gallery and the sitemap.
Each entry: alt (what the frame really shows), see (the picture in words), more (the fact, carried on). One entry, one picture, no template.
Run: python3 tools/media/image_stories.py, then tools/meta/build_meta.py and node tools/meta/dates.mjs."""
import html, json, os, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); os.chdir(ROOT)
D = json.load(open('tools/media/image-stories.json', encoding='utf-8')); E = lambda s: html.escape(s, quote=True); P = lambda s: html.escape(s, quote=False)
rd = lambda p: open(p, encoding='utf-8').read()
def wr(p, t):
    if rd(p) != t: open(p, 'w', encoding='utf-8').write(t); return 1
    return 0
IMG = {}; n = 0
for f, x in D.items():
    p = f'image-story/{f}'; t = rd(p); img = re.search(r'<figure class="photo-view">\s*<img src="\.\./([^"]+)"', t)[1]; IMG[img] = x
    a = E(x['alt'])
    t = re.sub(r'(<figure class="photo-view">\s*<img src="[^"]+" alt=")[^"]*', lambda m: m[1] + a, t)
    t = re.sub(r'<figcaption>[\s\S]*?</figcaption>', f'<figcaption>From the <a href="../wen-media.html">Wen Media</a> community archive · <a href="../{img}">open the original</a></figcaption>', t, count=1)
    t = re.sub(r'(<meta property="og:image:alt" content=")[^"]*', lambda m: m[1] + a, t)
    t = re.sub(r'("primaryImageOfPage": \{"@type": "ImageObject"[^{}]*?"name": )"(?:[^"\\]|\\.)*"', lambda m: m[1] + json.dumps(x['alt'], ensure_ascii=False).replace('</', '<\\/'), t)
    t = re.sub(r'\n    <p class="see">[\s\S]*?</p>', '', t); t = re.sub(r'\n      <p class="more">[\s\S]*?</p>', '', t)
    i = t.index('</figure>', t.index('photo-view')) + 9; t = t[:i] + f'\n    <p class="see"><strong>In the picture.</strong> {P(x["see"])}</p>' + t[i:]
    m = re.search(r'dyk-kicker">.*?</p>\s*<p>[\s\S]*?</p>', t); t = t[:m.end()] + f'\n      <p class="more">{P(x["more"])}</p>' + t[m.end():]
    t = re.sub(r'<p class="claim-note"[^>]*>[\s\S]*?</p>', '<p class="claim-note" style="font-size:13px;">The picture belongs to its maker and the community: share it, say that it is Wen, keep prices out. The fact stands in the <a href="../quiz.html">quiz</a>, its status in the <a href="../lab/trust.html">trust chain</a>. No financial advice.</p>', t, count=1)
    n += wr(p, t)
def alts(t, base=''):
    for img, x in IMG.items(): t = re.sub(r'(<img[^>]*\bsrc="' + re.escape(base + img) + r'"[^>]*\balt=")[^"]*', lambda m: m[1] + E(x['alt']), t)
    return t
n += wr('image-story/index.html', alts(rd('image-story/index.html'), '../'))
t = rd('wen-media.html')
for f, x in D.items(): t = re.sub(r'(<a href="image-story/' + re.escape(f) + r'"[^>]*\btitle=")[^"]*', lambda m: m[1] + E(x['alt'][:117].rsplit(' ', 1)[0] + '…' if len(x['alt']) > 118 else x['alt']), t)
n += wr('wen-media.html', alts(t))
s = rd('sitemap.xml')
for f, x in D.items():
    a = s.index(f'image-story/{f}</loc>'); b = s.index('</url>', a); u = s[a:b]
    u = re.sub(r'(<image:loc>[^<]*</image:loc>)(?:\s*<image:(?:title|caption)>[^<]*</image:(?:title|caption)>)*', lambda m: f'{m[1]}<image:caption>{P(x["alt"])}</image:caption>', u, count=1); s = s[:a] + u + s[b:]
n += wr('sitemap.xml', s)
m = json.loads(rd('tools/media/media.json'))
for y in m:
    k = y['file'] if y['file'].startswith('wen-media') else 'wen-media/' + y['file']
    if k in IMG: y['alt'] = IMG[k]['alt']
n += wr('tools/media/media.json', json.dumps(m, ensure_ascii=False, indent=1) + ('\n' if rd('tools/media/media.json').endswith('\n') else ''))
print(len(D), 'pictures,', n, 'files written')
