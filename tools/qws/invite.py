#!/usr/bin/env python3
"""The cycle of the invitation and the block of questions, notes and proofs on qws/start/index.html.

Texts: tools/qws/invite.json. The questions are read from the FAQ (JSON-LD) of the economy pages named there, the notes are
the newest posts by datePublished. Run it after a new post, then build_meta.py, then dates.mjs.
lab/code/qws/invite.test.mjs holds the block.
"""
import glob, html, json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); os.chdir(ROOT)
D = json.load(open('tools/qws/invite.json', encoding='utf-8'))
PAGE = 'qws/start/index.html'
E = lambda s: html.escape(s, quote=False)
A = lambda s: html.escape(s, quote=True)


def questions(path):
    s = open(path, encoding='utf-8').read(); out = []
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        try:
            d = json.loads(m.group(1))
        except ValueError:
            continue
        def walk(x):
            if isinstance(x, dict):
                if x.get('@type') == 'Question':
                    out.append(x['name'])
                for v in x.values():
                    walk(v)
            elif isinstance(x, list):
                for v in x:
                    walk(v)
        walk(d)
    return out


def name(s):
    h = re.search(r'<h1[^>]*>(.*?)</h1>', s, re.S)
    return html.unescape(re.sub(r'<[^>]+>', '', h.group(1))).strip() if h else ''


def newest(n):
    rows = []
    for f in glob.glob('posts/*.html'):
        s = open(f, encoding='utf-8').read()
        d = re.search(r'"datePublished":\s*"(\d{4}-\d{2}-\d{2})', s)
        if not d or re.search(r'<meta name="robots" content="[^"]*noindex', s) or 'http-equiv="refresh"' in s:
            continue
        rows.append((d.group(1), f, name(s)))
    rows.sort(key=lambda r: (r[0], r[1]), reverse=True)
    return rows[:n]


def title(path):
    s = open(path, encoding='utf-8').read()
    return name(s)


def cycle():
    c = D['cycle']; li = ''
    for st in c['steps']:
        body = f'<p>{E(st["text"])}</p>'
        if 'ways' in st:
            body += '<ul class="ways">' + ''.join(f'<li id="way-{k.lower()}"><strong>{k} &middot; {E(t)}.</strong> {E(w)}</li>' for k, t, w in st['ways']) + '</ul>'
        li += f'<li id="{st["id"]}"><h3>{E(st["name"])} <span class="mk">{E(st["mark"])}</span></h3>{body}</li>'
    return (f'<section id="cycle" class="lab-box" style="scroll-margin-top:90px;border-left:6px solid #14f195">'
            f'<h2 style="margin-top:0">{E(c["title"])}</h2><p>{E(c["lead"])}</p><ol class="cyc">{li}</ol>'
            f'<p id="engineer">{E(c["engineer"])} <a href="../theorems/index.html">The theorems, one by one</a> &middot; <a href="../protocol/index.html#s11-2">section 11.2</a>.</p>'
            f'<p id="planet"><em>{E(c["planet"])}</em></p>'
            f'<p id="talk">{E(c["talk"])} <a href="../../sources.html#qws-repo">wen-watt/qws</a> &middot; <a href="../protocol/index.html#s11-7">section 11.7, in full</a>.</p></section>')


def ask():
    a = D['ask']
    faq = ''
    for p in a['economy']:
        qs = questions(p)
        faq += (f'<details><summary><a href="../../{p}#faq">{E(title(p))}</a>, {len(qs)} questions</summary><ul>'
                + ''.join(f'<li><a href="../../{p}#faq">{E(q)}</a></li>' for q in qs) + '</ul></details>')
    posts = ''.join(f'<li><time datetime="{d}">{d}</time> &middot; <a href="../../{f}">{E(n)}</a></li>' for d, f, n in newest(a['posts']))
    proofs = ''.join(f'<li><a href="../../{u}">{E(t)}</a>: {E(w)}</li>' for t, u, w in a['proofs'])
    return (f'<section id="ask" class="lab-box" style="scroll-margin-top:90px">'
            f'<h2 style="margin-top:0">{E(a["title"])}</h2><p>{E(a["lead"])}</p>'
            f'<h3 id="ask-economy">Questions on the economy</h3>{faq}'
            f'<h3 id="ask-notes">The ten newest notes</h3><ol class="nw">{posts}</ol>'
            f'<h3 id="ask-proofs">The proofs</h3><ul>{proofs}</ul></section>')


def put(t, key, block):
    a, b = f'<!-- {key}:start -->', f'<!-- {key}:end -->'
    m = re.search(re.escape(a) + r'.*?' + re.escape(b), t, re.S)
    if not m:
        raise SystemExit(f'{PAGE}: the markers {key}:start and {key}:end are missing')
    old = m.group(0)
    new = f'{a}\n{block}\n{b}'
    # build_meta.py adds the titles of links; compare without them so that a second run changes nothing
    strip = lambda s: re.sub(r'\s+title="[^"]*"', '', s)
    return t if strip(old) == strip(new) else t.replace(old, new)


def main():
    t = open(PAGE, encoding='utf-8').read()
    n = put(put(t, 'cycle', cycle()), 'ask', ask())
    if n != t:
        open(PAGE, 'w', encoding='utf-8').write(n)
    print(f'invite: {"written" if n != t else "unchanged"}')


if __name__ == '__main__':
    main()
