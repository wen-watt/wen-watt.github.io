#!/usr/bin/env python3
"""Builds the parts of qws/protocol/index.html that must not differ from git:
  origin  section 0 of lab/code/PROTOCOL.md, where WEN comes from, word for word;
  map     the table of documents, from RIGHTS.md;
  adopt   section 11 of lab/code/PROTOCOL.md, word for word;
  full    the whole protocol, section by section, word for word.
One text, one place: change it in RIGHTS.md or PROTOCOL.md, then run this and tools/meta/build_meta.py. lab/code/qws/graphs.test.mjs holds them together."""
import html, os, posixpath, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); os.chdir(ROOT)
P, R, OUT = 'lab/code/PROTOCOL.md', 'RIGHTS.md', 'qws/protocol/index.html'
rd = lambda p: open(p, encoding='utf8').read()
SRC = rd('sources.html'); BIRTH = '../../posts/how-to-check-wen-token-contract-address.html#birth'
def target(u, base):
    if u.startswith('#'): return '#p' + re.match(r'#(\d+)', u)[1]                       # a section of the protocol, on this page
    if u.startswith('https://wen-watt.github.io/'): return '../../' + u[27:]
    if u.startswith(('https://github.com/wen-watt/', 'https://creativecommons.org/')): return u
    if u.startswith('https://explorer.solana.com/') and f'href="{u}"' not in SRC: return BIRTH
    if u.startswith('http'):                                                            # other outside links go through the page of sources
        i = SRC.index(f'href="{u}"'); return '../../sources.html#' + re.findall(r'id="([^"]+)"', SRC[:i])[-1]
    f, _, a = u.partition('#'); f = posixpath.normpath(posixpath.join(posixpath.dirname(base), f))
    if f == P: return '#p' + re.match(r'(\d+)', a)[1] if a else '#full'
    return '../../' + f + ('#' + a if a else '')
def inline(s, base=P):
    keep = []
    def hold(x): keep.append(x); return f'\x00{len(keep) - 1}\x01'
    code = lambda x: '<code>' + html.escape(x, quote=False) + '</code>'
    def link(m): return hold(f'<a href="{target(m[2], base)}">' + re.sub(r'`([^`]+)`|([^`]+)', lambda k: code(k[1]) if k[1] else html.escape(k[2], quote=False), m[1]) + '</a>')
    s = re.sub(r'`[^`]*`|\[((?:`[^`]*`|[^\]`])*)\]\(([^)]+)\)', lambda m: link(m) if m[2] else hold(code(m[0][1:-1])), s)   # code and links first, whichever begins earlier
    s = re.sub(r'<(https?://[^>]+)>', r'\1', s); s = html.escape(s, quote=False)
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s); s = re.sub(r'(?<![*\w])\*([^*]+)\*', r'<em>\1</em>', s)
    return re.sub('\x00(\\d+)\x01', lambda m: keep[int(m[1])], s)
def blocks(md, base=P):
    out, L, i = [], md.strip().split('\n'), 0
    while i < len(L):
        l = L[i]
        if l.startswith('```'):
            j = next(k for k in range(i + 1, len(L)) if L[k].startswith('```')); out.append('<pre>' + html.escape('\n'.join(L[i + 1:j]), quote=False) + '</pre>'); i = j + 1; continue
        if l.startswith('|'):
            rows = []
            while i < len(L) and L[i].startswith('|'):
                if not set(L[i]) <= set('|- '): rows.append([inline(c.strip(), base) for c in L[i].strip().strip('|').split('|')])
                i += 1
            out.append('<div style="overflow-x:auto"><table class="lab-table" style="width:100%;border-collapse:collapse"><thead><tr>' + ''.join(f'<th>{c}</th>' for c in rows[0]) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows[1:]) + '</tbody></table></div>'); continue
        m = re.match(r'(- |\d+\. )', l)
        if m:
            tag = 'ul' if m[1] == '- ' else 'ol'; items = []
            while i < len(L) and re.match(r'- ' if tag == 'ul' else r'\d+\. ', L[i]): items.append(f'<li>{inline(re.sub(r"^(- |[0-9]+[.] )", "", L[i]), base)}</li>'); i += 1
            out.append(f'<{tag}>' + ''.join(items) + f'</{tag}>'); continue
        if l.strip(): out.append(f'<p>{inline(l, base)}</p>')
        i += 1
    return '\n    '.join(out)
def sections(): return [(int(m[1]), m[2], m[3]) for m in re.finditer(r'^## (\d+)\. (.+)\n([\s\S]*?)(?=^## |\Z)', rd(P), re.M)]
def adopt():
    body = next(b for n, _, b in sections() if n == 11); out = []
    clauses = re.findall(r'^- \*\*(11\.\d) · (.+?)\*\* (.+)$', body, re.M); first = body[:body.index('- **11.1')]; rest = body[body.index('**The road'):]
    out.append(blocks(first))
    for c, name, text in clauses: out.append(f'<div class="cl" id="s{c.replace(".", "-")}"><h3><span>{c}</span> {inline(name)}</h3><p>{inline(text)}</p></div>')
    out.append(f'<h3 id="road">{inline(rest[2:rest.index("**", 2)])}</h3>'); out.append(blocks(rest[rest.index('**', 2) + 2:]))
    return '\n    '.join(out)
def origin():
    s = blocks(next(b for n, _, b in sections() if n == 0))
    return re.sub(r'<td>(\d\d:\d\d:\d\d|<a [^>]*>[\d,]+</a>)</td>', r'<td style="white-space:nowrap">\1</td>', s)
def full():
    out = []
    for n, name, body in sections():
        inner = f'<p>It stands in full <a href="#{"adopt" if n else "origin"}">above on this page</a>.</p>' if n in (0, 11) else blocks(body.replace('**WEN · nothing to trust, everything to check.**', ''))
        out.append(f'<details class="fp" id="p{n}"><summary>{n}. {inline(name)}</summary>\n    {inner}\n    </details>')
    return '\n    '.join(out)
def docs():
    t = rd(R); a = t.index('## What belongs to the rights') + len('## What belongs to the rights'); return blocks(t[a:t.index('## Who decides', a)], R)
if __name__ == '__main__':
    s = old = rd(OUT)
    for k, f in (('origin', origin), ('map', docs), ('adopt', adopt), ('full', full)):
        a = s.index(f'<!-- {k}:start -->') + len(f'<!-- {k}:start -->'); s = s[:a] + '\n    ' + f() + '\n    ' + s[s.index(f'<!-- {k}:end -->'):]
    if s != old: open(OUT, 'w', encoding='utf8').write(s)
    print('documents:', docs().count('<tr>') - 1, '· clauses of section 11:', adopt().count('class="cl"'), '· sections of the protocol:', len(sections()))
