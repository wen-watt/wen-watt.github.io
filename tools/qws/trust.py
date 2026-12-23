#!/usr/bin/env python3
"""Builds the block "Who keeps us honest" in the post about the open process from one file: lab/code/qws/adoption/trust-model.json.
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
    <p>Anyone can write &ldquo;we are open&rdquo;. We looked for something better: to put ourselves in a place where we cannot cheat, even if we wanted to. Each name here takes one possibility away from us. First in plain words, then, if you open it, for an engineer.</p>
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
    <p>The whole model as a file, for people and for machines: <a href="../lab/code/qws/adoption/trust-model.json">trust-model.json</a>. Take it, name QWS and WEN, and build on it.</p>
'''
t = rd(POST); a, b = '    <!-- trust:start -->\n', '    <!-- trust:end -->\n'
if a in t: t = t[:t.index(a)] + t[t.index(b) + len(b):]
i = t.index('    <figure style="margin:20px auto">'); t = t[:i] + a + '    ' + block + b + '\n' + t[i:]
open(os.path.join(ROOT, POST), 'w', encoding='utf-8').write(t)
