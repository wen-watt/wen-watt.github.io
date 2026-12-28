#!/usr/bin/env python3
"""What the gallery pictures without a page of their own show: tools/media/gallery-words.json (file → words) → wen-media.html, originals.html, media.json.
The words describe the frame and nothing else. The home page and the posts keep their own words. Two files with the same bytes share one line.
Run: python3 tools/media/gallery_words.py, then tools/meta/build_meta.py, tools/meta/llms.py and node tools/meta/dates.mjs. A second run writes nothing."""
import html, json, os, re
os.chdir(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
D = json.load(open('tools/media/gallery-words.json', encoding='utf-8')); E = lambda s: html.escape(s, quote=True); n = 0
rd = lambda p: open(p, encoding='utf-8').read()
def wr(p, t):
    if rd(p) == t: return 0
    open(p, 'w', encoding='utf-8').write(t); return 1
def tag(m):
    w = D.get(html.unescape(re.search(r'\bsrc="([^"]*)"', m[0])[1])); return re.sub(r'\balt="[^"]*"', lambda _: f'alt="{E(w)}"', m[0], count=1) if w else m[0]
def tile(m):
    w = D.get(html.unescape(m[1])); return f'<a href="{m[1]}" title="{E(w)}"><img' if w else m[0]
t = rd('wen-media.html'); n += wr('wen-media.html', re.sub(r'<a href="(wen-media/[^"]+)" title="[^"]*"><img', tile, re.sub(r'<img\b[^>]*\bsrc="wen-media/[^>]*>', tag, t)))
t = rd('originals.html'); n += wr('originals.html', re.sub(r'<img\b[^>]*\bsrc="wen-media/[^>]*>', tag, t))
m = json.loads(rd('tools/media/media.json'))
for y in m:
    k = y['file'] if y['file'].startswith('wen-media') else 'wen-media/' + y['file']
    if k in D: y['alt'] = D[k]
n += wr('tools/media/media.json', json.dumps(m, ensure_ascii=False, indent=1) + ('\n' if rd('tools/media/media.json').endswith('\n') else ''))
print(len(D), 'pictures,', n, 'files written')
