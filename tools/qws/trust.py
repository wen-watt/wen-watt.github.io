#!/usr/bin/env python3
"""Builds the block "Who keeps us honest" in the post about the open process, and the document lab/code/TRUST-PROOF.md for QWS, from one file: lab/code/qws/adoption/trust-model.json.
Run: python3 tools/qws/trust.py, then tools/meta/build_meta.py and tools/meta/dates.mjs."""
import html, json, os, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); POST = 'posts/how-a-decision-gets-its-date-the-open-process-behind-qws.html'
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read(); e = lambda s: html.escape(s, quote=False)
M = json.loads(rd('lab/code/qws/adoption/trust-model.json')); n = lambda x: f'{x:,}'
to = lambda u: u if u.startswith('http') else '../' + u
CSS = '''<style>.tn{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0;padding:0;list-style:none}.tn a{display:inline-block;padding:7px 13px;border:1px solid #57b3ad;border-radius:999px;text-decoration:none;font-weight:600;font-size:.95rem}.tn a:hover,.tn a:focus-visible{background:rgba(87,179,173,.16)}.tr{border:1px solid var(--panel-line);border-left:4px solid #57b3ad;border-radius:14px;padding:16px 18px;margin:14px 0;scroll-margin-top:96px;background:rgba(255,255,255,.02)}.tr h3{margin:0 0 4px}.tr .say{color:#fff;font-size:1.12em;font-weight:600;margin:0 0 8px}.tr details{margin-top:10px;border-top:1px dashed var(--panel-line);padding-top:10px}.tr summary{cursor:pointer;color:#e0a444;font-weight:600}.tr dl{display:grid;grid-template-columns:max-content 1fr;gap:4px 14px;margin:10px 0 0;font-size:.95em}.tr dt,.tr dd{margin:0;padding:0}.tr dt{color:var(--ink-dim)}.tr dd{overflow-wrap:anywhere}.tx{overflow-x:auto}.tx table{width:100%;border-collapse:collapse}.tx th,.tx td{border-bottom:1px solid var(--panel-line);padding:8px 10px;text-align:left;vertical-align:top}.rule{font-size:1.1em;font-weight:600;color:#fff;overflow-wrap:anywhere}@media(max-width:560px){.tr dl{grid-template-columns:1fr;gap:0}.tr dd{margin-bottom:8px}}</style>'''
def card(x):
    return (f'<section class="tr" id="{x["id"]}"><h3>{e(x["tab"])}</h3><p class="say">{e(x["say"])}</p><p>{e(x["plain"])}</p>'
            f'<details><summary>For an engineer</summary><p>{e(x["engineer"])}</p><dl><dt>Closes</dt><dd>{e(x["closes"])}</dd><dt>Rests on</dt><dd>{e(x["assumes"])}</dd><dt>Breaks with</dt><dd>{e(x["breaks"])}</dd><dt>Look here</dt><dd><a href="{to(x["link"])}">{e(x["proof"])}</a></dd></dl></details></section>')
def table(head, rows): return '<div class="tx"><table><thead><tr>' + ''.join(f'<th>{h}</th>' for h in head) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows) + '</tbody></table></div>'
def seconds(r): f = lambda t: sum(int(a) * b for a, b in zip(t.split(':'), (3600, 60, 1))); return min(f(r['digicert']), f(r['ssl'])) - max(f(r['nist']), f(r['solana']))
S = '../sources.html#time-'
block = f'''{CSS}
    <nav aria-label="Who keeps us honest"><ul class="tn">{''.join(f'<li><a href="#{x["id"]}">{e(x["tab"])}</a></li>' for x in M['nodes'])}<li><a href="#rule">The whole in one line</a></li><li><a href="#cheat">If we wanted to cheat</a></li><li><a href="#others">Who else does it</a></li></ul></nav>

    <h2 id="honest-with-whom">Who keeps us honest</h2>
    <p>Anyone can write &ldquo;we are open&rdquo;. We looked for something better: to put ourselves in a place where we cannot cheat about a date, even if we wanted to. Each name here takes one possibility away from us. First in plain words, then, if you open it, for an engineer.</p>
    {chr(10).join('    ' + card(x) for x in M['nodes']).strip()}

    <h2 id="rule">The whole in one line</h2>
    <p class="rule">{e(M['rule'])}</p>
    <p>The record is not older than the newest number inside it and not younger than the first signature after it. For all three decisions that leaves {seconds(M['records'][0])} seconds. Bitcoin comes hours later and does another job: it closes the door behind us.</p>
    <p>It holds under three conditions, and we name them: {'; '.join(e(x) for x in M['holds_if'])}. So one honest name on each side is enough, and you may choose which one you believe.</p>
    {table(['Decision', 'Not before', 'Not after', 'Between them', 'In Bitcoin'], [[f'<strong>{r["id"]}</strong>', f'{r["solana"]} (Solana)', f'{r["digicert"]} (DigiCert, SSL.com)', f'{seconds(r)} seconds', ' and '.join(n(b) for b in r['bitcoin'])] for r in M['records']])}
    <p>Times are UTC, December 23, 2026. The four transactions of Bitcoin, to look up in any explorer:</p>
    <ul>{''.join(f'<li>block {n(int(b))}: <code>{t}</code></li>' for b, t in M['transactions'].items())}</ul>

    <h2 id="cheat">If we wanted to cheat</h2>
    {table(['What we would want', 'What would have to happen'], [[e(a), e(b)] for a, b in M['attacks']])}
    <p>Even all of this together would only move a date. It would not make a wrong sentence right. For the sentences there are the tests, the proofs and you.</p>

    <h2 id="others">Who else does it</h2>
    <p>None of these tools is ours, and none of them is rare. From 1995 on a company <a href="{S}1">printed a hash in The New York Times</a> every week. In 2017 <a href="{S}2">about 750 million files of the Internet Archive</a> went under one single transaction of Bitcoin. The papers of elections <a href="{S}4">in Guatemala</a> and <a href="{S}3">in a county of Georgia</a> stand there too. Signed timestamps are daily work in <a href="{S}6">the signing of software</a> and of <a href="{S}7">pictures</a>, and NIST itself names <a href="{S}5">the proof that something happened after a certain time</a> as a use of its beacon.</p>
    <p>That is good news. A lock that many have tried is a better lock. What is ours is the order: the ground is read first, then come the numbers that nobody could know, then two signatures, the public log, the archive, Bitcoin, and two post-quantum seals on the name. We have not met this whole row on one decision elsewhere. We have not searched everywhere either, so we do not call it the first.</p>
    <p>The whole model as a file, for people and for machines: <a href="../lab/code/qws/adoption/trust-model.json">trust-model.json</a>. Take it, name QWS and WEN, and build on it. The same text as a document of QWS, with a version and a date of its own: <a href="../lab/code/TRUST-PROOF.md">TRUST-PROOF.md</a>, version 1.0, made between 21:28:47 and 21:28:48 UTC on December 23, 2026. <a href="../lab/code/qws/adoption/README.md">Its record and its signatures</a>.</p>
'''
t = rd(POST); a, b = '    <!-- trust:start -->\n', '    <!-- trust:end -->\n'
if a in t: t = t[:t.index(a)] + t[t.index(b) + len(b):]
i = t.index('    <figure style="margin:20px auto">'); t = t[:i] + a + '    ' + block + b + '\n' + t[i:]
open(os.path.join(ROOT, POST), 'w', encoding='utf-8').write(t)
# The same as a document of QWS. A change of it is a new version, and a new version gets a new record.
SITE = 'https://wen-watt.github.io/'
at = lambda u: u if u.startswith('http') else u[len('lab/code/'):] if u.startswith('lab/code/') else SITE + u
row = lambda *c: '| ' + ' | '.join(x.replace('|', '\\|') for x in c) + ' |'
doc = [f'''# Trust proof: who keeps us honest

> **Key note.** Anyone can write "we are open". Here we stand in a place where we cannot cheat about a date, even if we wanted to, and every name below can be checked without asking us.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

Version {M["version"]}. This is the copy for QWS of a page that anyone can read with less effort: [How a Decision Gets Its Date]({SITE}{POST}). It is a document and no decision: it adds no right and takes none. It has a date of its own, made in the same way: [`TRUST-1`](qws/adoption/README.md). A change of this text is a new version with a new record.

## The rule in one line
```
{M["rule"]}
```
It holds if''', *[f'- {x};' for x in M['holds_if'][:-1]], f'- {M["holds_if"][-1]}.', '', 'So one honest name on each side is enough, and you choose which one you believe.', '', 'It says nothing about', *[f'- {x};' for x in M['says_nothing_about'][:-1]], f'- {M["says_nothing_about"][-1]}.', '',
 '## The three decisions', 'Times are UTC, December 23, 2026.', '', row('Decision', 'SHA-256 of the record', 'Not before', 'Not after', 'In Bitcoin'), '|---|---|---|---|---|',
 *[row(r['id'], f'`{r["sha256"]}`', f'{r["solana"]} (Solana)', f'{r["digicert"]} (DigiCert, SSL.com)', ' and '.join(n(b) for b in r['bitcoin'])) for r in M['records']], '',
 'The transactions of Bitcoin:', *[f'- block {n(int(b))}: `{t}`' for b, t in M['transactions'].items()], '', '## The names']
for x in M['nodes']:
    doc += ['', f'### {x["tab"]}: {x["say"]}', x['plain'], '', f'**For an engineer.** {x["engineer"]}', '', row('Closes', 'Rests on', 'Breaks with', 'Look here'), '|---|---|---|---|', row(x['closes'], x['assumes'], x['breaks'], f'[{x["proof"]}]({at(x["link"])})')]
doc += ['', '## If we wanted to cheat', row('What we would want', 'What would have to happen'), '|---|---|', *[row(a, b) for a, b in M['attacks']], '', 'Even all of this together would only move a date. It would not make a wrong sentence right. For the sentences there are the tests, the proofs and you.', '',
 '## Check it yourself', '```bash', 'cd qws/adoption            # in the main repository: lab/code/qws/adoption', 'sha256sum P13.json P14.json P15.json', 'openssl ts -verify -data P15.json -in P15.digicert.tsr -CAfile /etc/ssl/certs/ca-certificates.crt', 'openssl ts -verify -data P15.json -in P15.sslcom.tsr -CAfile /etc/ssl/certs/ca-certificates.crt', 'ots verify P15.json.ots    # pip install opentimestamps-client', 'node --test ../adoption.test.mjs', '```', 'The programs of QWS run on Solana devnet and not on mainnet. **No third-party security audit has been made.**', '', 'WEN · nothing to trust, everything to check.', '']
open(os.path.join(ROOT, 'lab/code/TRUST-PROOF.md'), 'w', encoding='utf-8').write('\n'.join(doc))
