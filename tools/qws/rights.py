#!/usr/bin/env python3
"""Puts section 11 of lab/code/PROTOCOL.md, word for word, into the page of rights qws/protocol/index.html, between the marks adopt:start and adopt:end.
One text, two places: change it in PROTOCOL.md, then run this and tools/meta/build_meta.py. lab/code/qws/graphs.test.mjs holds both together."""
import html, os, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); os.chdir(ROOT)
P, OUT = 'lab/code/PROTOCOL.md', 'qws/protocol/index.html'
def link(m):
    text, u = m[1], m[2]
    if u == 'https://cirg.org/statements/1/': u = '../../sources.html#lat-1'      # outside links of the site go through the page of sources
    elif u.startswith('#'): u = '../../' + P + u
    elif not u.startswith('http'): u = '../../lab/code/' + u
    return f'<a href="{u}">{text}</a>'
def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r'\[((?:`[^`]*`|[^\]])*)\]\(([^)]+)\)', link, s); s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s); s = re.sub(r'`([^`]+)`', r'<code>\1</code>', s)
    return re.sub(r'\*([^*]+)\*', r'<em>\1</em>', s)
def section():
    t = open(P, encoding='utf8').read(); a = t.index('## 11. Proof, decision, responsibility'); b = t.index('## 12. Versions'); L = t[a:b].strip().split('\n'); out = []; rows = []
    for l in L[1:]:
        if l.startswith('|'):
            if set(l) <= set('|- '): continue
            rows.append([inline(c.strip()) for c in l.strip('|').split('|')]); continue
        m = re.match(r'- \*\*(11\.\d) · (.+?)\*\* (.+)', l)
        if m: out.append(f'<div class="cl" id="s{m[1].replace(".", "-")}"><h3><span>{m[1]}</span> {inline(m[2])}</h3><p>{inline(m[3])}</p></div>')
        elif l.startswith('**'): out.append(f'<h3 id="road">{inline(l.strip("*"))}</h3>')
        elif l.strip(): out.append(f'<p>{inline(l)}</p>')
    head, body = rows[0], rows[1:]
    out.append('<div style="overflow-x:auto"><table class="lab-table" style="width:100%;border-collapse:collapse"><thead><tr>' + ''.join(f'<th>{c}</th>' for c in head) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in body) + '</tbody></table></div>')
    return '\n    '.join(out)
if __name__ == '__main__':
    s = open(OUT, encoding='utf8').read(); a = s.index('<!-- adopt:start -->') + 20; b = s.index('<!-- adopt:end -->')
    new = s[:a] + '\n    ' + section() + '\n    ' + s[b:]
    if new != s: open(OUT, 'w', encoding='utf8').write(new)
    print('section 11:', section().count('class="cl"'), 'clauses')
