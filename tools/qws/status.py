#!/usr/bin/env python3
"""One statement of where QWS stands, the same on every page that speaks about it.
Search engines and digital minds quote the sentence they find. So there is one statement, in one place, whole on the two main pages and in one line on the others:
tools/qws/status.json. This script writes it between <!-- status:start --> and <!-- status:end -->.
It never says that QWS was audited or certified (PROTOCOL.md, 11.2), and it does not hide that it was not.
Run from anywhere: python3 tools/qws/status.py   (a second run writes nothing). Apache-2.0."""
import html, json, os, re
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'
S = json.load(open(R + 'tools/qws/status.json', encoding='utf8'))
def link(f, u): return u if u.startswith('http') else os.path.relpath(R + u.split('#')[0], os.path.dirname(R + f)) + ('#' + u.split('#')[1] if '#' in u else '')
def block(f, lg):
    w = S['words'][lg]; b = html.escape(w['text'], quote=False)
    b = b.replace(S['program'], f'<code style="overflow-wrap:anywhere">{S["program"]}</code>')
    a = ' &middot; '.join(f'<a href="{link(f, u)}">{html.escape(t)}</a>' for t, u in w['links'])
    if f in S['short']: return f'<!-- status:start -->\n<p id="status" class="lab-note" style="font-size:14px;border-left:3px solid #14f195;padding-left:12px"><strong>{html.escape(w["kicker"])}.</strong> {html.escape(w["short"], quote=False)} <a href="{link(f, "qws/index.html#status")}">{html.escape(w["title"])} &rarr;</a></p>\n<!-- status:end -->'
    return ('<!-- status:start -->\n<aside id="status" class="dyk" aria-label="' + html.escape(w['title'], True) + '" style="scroll-margin-top:90px;border-left:3px solid #14f195;padding-left:14px;margin:18px 0"><p class="dyk-kicker">' + html.escape(w['kicker']) + '</p>'
            f'<p><strong>{html.escape(w["title"])}.</strong> {b}</p><p style="margin:0;font-size:.92em">{a}</p></aside>\n<!-- status:end -->')
bare = lambda t: re.sub(r' title="[^"]*"', '', t)   # build_meta.py adds the titles of links afterwards
n = 0
for lg, files in S['pages'].items():
    for f in files:
        t = open(R + f, encoding='utf8').read(); b = block(f, lg)
        if '<!-- status:start -->' in t: u = re.sub(r'<!-- status:start -->.*?<!-- status:end -->', lambda m: b, t, count=1, flags=re.S)
        else:
            m = re.search(r'<p class="(?:lede|intro)"[^>]*>.*?</p>', t[t.index('<h1'):], re.S) or re.search(r'</h1>(?:\s*<p class="meta">.*?</p>)?', t[t.index('<h1'):], re.S)
            i = t.index('<h1') + m.end(); u = t[:i] + '\n' + b + t[i:]
        if bare(u) != bare(t): open(R + f, 'w', encoding='utf8').write(u); n += 1
for f in S['markdown']:
    t = open(R + f, encoding='utf8').read(); w = S['words']['en']
    b = '<!-- status:start -->\n> **' + w['title'] + '.** ' + w['text'].replace(S['program'], '`' + S['program'] + '`') + '\n<!-- status:end -->'
    assert '<!-- status:start -->' in t, f; u = re.sub(r'<!-- status:start -->.*?<!-- status:end -->', lambda m: b, t, count=1, flags=re.S)
    if u != t: open(R + f, 'w', encoding='utf8').write(u); n += 1
print(n, 'files written')
