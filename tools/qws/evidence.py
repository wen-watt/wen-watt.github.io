#!/usr/bin/env python3
"""Builds EVIDENCE.md, "Evidence: one document", from lab/code/qws/evidence.json.
  python3 tools/qws/evidence.py                 writes EVIDENCE.md at the root of this repository
  python3 tools/qws/evidence.py --mirror DIR    writes the copy for the mirror wen-watt/qws (paths of the mirror)
The numbers stand in evidence.json; lab/code/qws/evidence.test.mjs compares them with the records.
One text, one place: change evidence.json, then run this. EVIDENCE.md is the pair of RIGHTS.md."""
import json, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); os.chdir(ROOT)
E = json.load(open('lab/code/qws/evidence.json', encoding='utf8'))
MAIN, MIRROR, SITE = 'https://github.com/wen-watt/wen-watt.github.io/', 'https://github.com/wen-watt/qws/blob/main/', 'https://wen-watt.github.io/'
ROOTS = {'LICENSE.md': 'LICENSE', 'RIGHTS.md': 'RIGHTS.md', 'AI-POLICY.md': 'AI-POLICY.md', 'AGENTS.md': 'AGENTS.md', 'CITATION.cff': 'CITATION.cff', 'EVIDENCE.md': 'EVIDENCE.md'}

def site(p):                                  # a page of the site is read on the site, not as a file in git
    f, _, a = p.partition('#')
    return SITE + (f[:-len('index.html')] if f.endswith('index.html') else f) + ('#' + a if a else '')

def url(p, mirror):
    """Where a path of evidence.json points, in the main repository or in the mirror."""
    if p.startswith(MIRROR): return p[len(MIRROR):] if mirror else p
    if p.startswith('http'): return p
    f, _, a = p.partition('#'); tail = '#' + a if a else ''
    if f.endswith('.html'): return site(p)
    if not mirror: return p
    m = ROOTS.get(f) or (f[len('lab/code/'):] if f.startswith('lab/code/') else None)
    if m and os.path.exists(os.path.join(mirror, m.rstrip('/'))): return m + tail
    return MAIN + ('tree/main/' if f.endswith('/') else 'blob/main/') + f + tail

def name(p):
    f = p.split('#')[0]
    for pre in (MIRROR, MAIN + 'blob/main/', SITE): f = f[len(pre):] if f.startswith(pre) else f
    return f.rstrip('/').split('/')[-1] or f

def link(p, mirror, text=None):
    if not p: return ''
    return f'[{text or "`" + name(p) + "`"}]({url(p, mirror)})'

def check(c, mirror):                         # a command stays a command; a place becomes a link
    if isinstance(c, dict): return f'[{c["text"]}]({url(c["url"], mirror)})'
    if c.startswith(('node ', 'bash ', 'cd ')): return f'`{c}`'
    if c.startswith(('https://github.com/wen-watt/', SITE)) and ('/actions/' in c or c.startswith(SITE)): return f'[{c.split("/")[-1] or c.split("/")[-2]}]({c})'
    return link(c, mirror)

def cell(s): return s.replace('|', '\\|')

def day(iso):
    import datetime; d = datetime.date.fromisoformat(iso); return f'{d:%B} {d.day}, {d.year}'

def build(mirror=None):
    m = mirror
    L = ['# Evidence: one document', '',
         '> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.', '',
         f'**The pair of this document:** {link("RIGHTS.md", m, "Rights: one document")}. Every right there has its evidence here. **As data:** {link("lab/code/qws/evidence.json", m, "evidence.json")}.', '',
         f'Written on {day(E["written"])}. It is information, and not legal or financial advice.', '']
    if m: L += ['In this mirror, `lab/code/` of the main repository is the root. The commands below are written for a clone of the main repository, https://github.com/wen-watt/wen-watt.github.io.', '']
    L += ['## 0. What this is', E['nature'], '', E['purpose'], '']
    L += ['## 1. Where, and who answers', '| Address | What it is | Note |', '|---|---|---|']
    for w in E['where']: L.append(f'| {w["url"]} | {w["what"]} | {w["note"]}' + (f'; source: {w["repo"]}' if w['repo'] and w['repo'] != w['url'] else '') + ' |')
    L += ['', '**Three doors, and one for a weakness:**', '| About | Where to write |', '|---|---|']
    for d in E['doors']: L.append(f'| {d["about"]} | [{d["door"]}]({d["url"]}) |')
    v = E['verify']
    L += ['', E['doors_note'], '', f'**Who answers.** {v["text"]}: {link(v["doc"], m, "Project verification")}, [the form]({v["form"]}), {link(v["log"], m, "the log of checks")}. {v["limit"]}', '']
    L += ['## 2. The ground: the licence',
          f'What holds for you, the line to copy and who decides stand in {link("RIGHTS.md", m, "Rights: one document")}; which licence holds for which file stands in {link("LICENSE.md", m, "the licence")}. They are not copied here, so that two texts cannot drift apart. If two texts differ, the licence of the file comes first, then the protocol, then everything else, this document too.', '',
          '**Name the base, then build on it.** Every use is welcome, commercial too. In an act that cannot be undone, name QWS and its decisions, and the ground, WEN. WEN itself stays free of any condition.', '']
    L += ['## 3. How to read', '| Word | What it means |', '|---|---|'] + [f'| **{w["word"]}** | {w["means"]} |' for w in E['words']]
    L += [''] + [f'{i}. {r}' for i, r in enumerate(E['reading'], 1)]
    L += ['', 'Seven levels of confirmation, from the strongest: ' + '; '.join(E['levels']) + '.', '']
    L += ['## 4. The evidence map', 'One line for each claim: the word, where it lies, how often it is checked, how to check it yourself, and what it does not prove.', '',
          '| | Claim | Word | Where | How often | Check it yourself | What it does not prove |', '|---|---|---|---|---|---|---|']
    for i, c in enumerate(E['claims'], 1):
        L.append(f'| {i} | {cell(c["claim"])} | **{c["word"]}**, {c["how"]} | ' + ', '.join(link(p, m) for p in c['where']) + f' | {c["often"]} | ' + '<br>'.join(check(x, m) for x in c['check']) + f' | {cell(c["does_not_say"])} |')
    L += ['']
    L += ['## 5. The policies and their force', 'How strong a document is: **licence** is the licence itself, **rule** is a rule of the project, **evidence** is a record that can be checked, **request** is no duty.', '',
          '| | Document | What it says | Force |', '|---|---|---|---|']
    for i, p in enumerate(E['policies'], 1): L.append(f'| {i} | {link(p["where"], m, p["doc"])} | {cell(p["says"])} | {p["force"]} |')
    L += ['', '## 6. How anyone adds or corrects', '| What | How | Where |', '|---|---|---|']
    for a in E['adding']: L.append(f'| {a["step"]} | {cell(a["how"])} | {link(a["where"], m, a.get("text") or name(a["where"]))} |')
    ch = E['chain']
    L += ['', '## 7. One rule, end to end', f'**{ch["rule"]}**', '', '| Link | What | Word | Where |', '|---|---|---|---|']
    for c in ch['links']: L.append(f'| {c["link"]} | {cell(c["what"])} | {c["word"] or "—"} | {link(c["where"], m)} |')
    L += ['', f'Every step, its transactions and the commands to run it again: {link("lab/code/TECHNICAL-REVIEW.md", m, "the technical review")}.', '']
    L += ['## 8. Limits'] + [f'- {x}' for x in E['limits']] + ['']
    L += ['## 9. Where things lie']
    for r in E['layout']:
        L += [f'**{r["repo"]}**', '```'] + [f'{a:<34}{b}' for a, b in r['lines']] + ['```', '']
    L += ['## 10. How this document changes', E['changes'], '', '**WEN · nothing to trust, everything to check.**', '']
    return '\n'.join(L)

if __name__ == '__main__':
    if '--mirror' in sys.argv:
        d = os.path.abspath(sys.argv[sys.argv.index('--mirror') + 1])
        open(os.path.join(d, 'qws', 'evidence.json'), 'w', encoding='utf8').write(open('lab/code/qws/evidence.json', encoding='utf8').read())
        open(os.path.join(d, 'EVIDENCE.md'), 'w', encoding='utf8').write(build(d))
        print('wrote the mirror copy:', d)
    else:
        new = build(); old = open('EVIDENCE.md', encoding='utf8').read() if os.path.exists('EVIDENCE.md') else ''
        if new != old: open('EVIDENCE.md', 'w', encoding='utf8').write(new); print('EVIDENCE.md written')
        else: print('EVIDENCE.md: 0 written')
