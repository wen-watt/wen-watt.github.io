#!/usr/bin/env python3
"""qws/trust/index.html: who keeps QWS honest, as a system. Words from tools/qws/trust-page.json, numbers from the records.

The records are read by tools/qws/trust-records.mjs with the checker of the folder (verify.mjs, offline). Run it after a new
record, then build_meta.py, then dates.mjs. lab/code/qws/trust-page.test.mjs holds the page to the records and keeps it its
own text, apart from the post on dates and from TRUST-PROOF.md. It also writes the box of the four Lab pages.
"""
import html, json, os, re, subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); os.chdir(ROOT)
D = json.load(open('tools/qws/trust-page.json', encoding='utf-8'))
OUT = 'qws/trust/index.html'
SITE = 'https://wen-watt.github.io/'
GIT = 'https://github.com/wen-watt/wen-watt.github.io/blob/main/'
E = lambda s: html.escape(s, quote=False)
A = lambda s: html.escape(s, quote=True)
SOURCES = open('sources.html', encoding='utf-8').read()
SRC = {'wen-record': ('../../about.html#wen-record', 'What is confirmed about WEN'), 'batch': ('../../posts/batch-history-the-economic-mirror-of-presence-in-qws.html', 'Batch History'), 'records': ('#records', 'The records')}


def href(u):
    if u.startswith('http') or u.startswith('#'):
        return u
    return '../../' + u


def records():
    out = subprocess.run(['node', 'tools/qws/trust-records.mjs'], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def src_links(ids):
    out = []
    for i in ids:
        if i in SRC:
            u, t = SRC[i]; out.append(f'<a href="{u}">{E(t)}</a>')
        else:
            card = re.search(r'id="' + re.escape(i) + r'"[\s\S]*?<span class="src-kicker">(.*?)</span>', SOURCES)
            name = html.unescape(re.sub(r'<[^>]+>', '', card.group(1))) if card else 'source'
            out.append(f'<a href="../../sources.html#{i}" class="src-ref">{E(name)}</a>')
    return ' &middot; '.join(out)


def path():
    p = D['path']; li = ''
    for st in p['stations']:
        li += (f'<li id="{st["id"]}"><p class="yr">{E(st["year"])}</p><h3>{E(st["name"])}</h3><p>{E(st["text"])}</p>'
               f'<p class="mv"><span>What moves</span> {E(st["moves"])}</p><p class="mv"><span>Who gives the time</span> {E(st["clock"])}</p>'
               f'<p class="sr">{src_links(st["src"])}</p></li>')
    return f'<h2 id="path">{E(p["title"])}</h2><p>{E(p["lead"])}</p><ol class="road">{li}</ol><p>The same road, the witnesses and the records stand inside a 3D scene: <a href="../../universe/">WEN Universe</a>. It loads only when you enter it.</p>'


def system():
    rows = ''.join(f'<tr><th scope="row"><a href="#{w["id"]}">{E(w["name"])}</a></th><td>{E(w["side"])}</td><td>{E(w["takes"])}</td><td>{E(w["rests"])}</td><td>{E(w["fails"])}</td></tr>' for w in D['witnesses'])
    table = ('<div class="tw" tabindex="0" role="region" aria-label="Witnesses"><table class="th"><thead><tr><th scope="col">Witness</th><th scope="col">Side</th>'
             '<th scope="col">What it takes out of our hands</th><th scope="col">What it rests on</th><th scope="col">If it fails</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
    cards = ''.join(
        f'<li id="{w["id"]}"><h3>{E(w["name"])} <span class="mk">{E(w["side"])}</span></h3><p class="ln">{E(w["line"])}</p><p>{E(w["gives"])}</p>'
        f'<p class="mv"><span>Check</span> <a href="{href(w["check"][1])}">{E(w["check"][0])}</a></p></li>' for w in D['witnesses'])
    return (f'<h2 id="system">Nine witnesses, one table</h2><p>{E(D["witnesses_lead"])}</p>{table}'
            f'<h2 id="witnesses">Each witness, and where to check it</h2><ul class="cards">{cards}</ul>')


def rule():
    r = D['rule']
    nots = ''.join(f'<li>{E(x)}</li>' for x in r['not'])
    return (f'<h2 id="rule">The rule as an inequality</h2><pre><code>{E(r["line"])}</code></pre><p>{E(r["text"])}</p>'
            f'<h3 id="not">What a date does not say</h3><ul>{nots}</ul>')


def protocol():
    p = D['protocol']
    rows = ''.join(f'<tr><th scope="row"><a href="{href(u)}">{E(c)}</a></th><td>{E(n)}</td><td>{E(t)}</td></tr>' for c, n, t, u in p['rows'])
    return (f'<h2 id="protocol">Which rules ask for it</h2><p>{E(p["lead"])}</p><div class="tw" tabindex="0" role="region" aria-label="Rules">'
            f'<table class="th"><thead><tr><th scope="col">Where</th><th scope="col">Name</th><th scope="col">What it says</th></tr></thead><tbody>{rows}</tbody></table></div>')


def recs(R):
    rows = ''
    for r in R:
        f = f'lab/code/qws/adoption/{r["name"]}'
        files = ' '.join(f'<a href="../../{f}{x}">{x.lstrip(".")}</a>' for x in ('.json', '.digicert.tsr', '.sslcom.tsr', '.json.ots', '.sigstore.json'))
        rows += (f'<tr id="r-{r["name"].lower()}"><th scope="row">{E(r["name"])}<br><small>{E(r["kind"])}, {r["day"]}</small></th><td>{E(r["what"])}</td>'
                 f'<td><a href="{A(r["nist"]["pulse"])}">NIST {r["nist"]["time"]}</a><br>Solana slot {r["solana"]["slot"]:,}, {r["solana"]["time"]}<br>Bitcoin block {r["bitcoinBefore"]:,}</td>'
                 f'<td>DigiCert and SSL.com {r["signed"]}<br>Sigstore entry {r["log"]["index"]}, {r["log"]["time"]}<br>Bitcoin {", ".join(f"{b:,}" for b in r["blocks"]) if r["blocks"] else "block to come, from the calendar servers"}</td>'
                 f'<td>{r["window"]["solana"]:g} s after Solana<br>{r["window"]["nist"]:g} s after NIST</td><td><code>{r["sha256"][:16]}…</code><br>{files}</td></tr>')
    return (f'<h2 id="records">The records</h2><p>{E(D["records_lead"])} Times are UTC.</p><div class="tw" tabindex="0" role="region" aria-label="Records">'
            '<table class="th"><thead><tr><th scope="col">Code</th><th scope="col">What it fixes</th><th scope="col">Not before</th><th scope="col">Not after, and kept</th>'
            f'<th scope="col">Window</th><th scope="col">Fingerprint and files</th></tr></thead><tbody>{rows}</tbody></table></div>')


def attacks():
    rows = ''.join(f'<tr><th scope="row">{E(a)}</th><td>{E(b)}</td></tr>' for a, b in D['attacks'])
    return (f'<h2 id="cheat">If we tried to cheat</h2><div class="tw" tabindex="0" role="region" aria-label="Attempts"><table class="th"><thead><tr><th scope="col">The attempt</th>'
            f'<th scope="col">What it would take</th></tr></thead><tbody>{rows}</tbody></table></div><p>{E(D["attacks_end"])}</p>'
            f'<h2 id="others">Known tools, our order</h2><p>{E(D["others"])} <a href="../../sources.html#time-1" class="src-ref">Sources</a></p>')


def check():
    return (f'<h2 id="check">Check it without us</h2><p>{E(D["check_lead"])}</p><pre><code>git clone https://github.com/wen-watt/qws && cd qws\n'
            'node qws/adoption/verify.mjs          # fingerprints, both timestamps, the path to Bitcoin, the public log\n'
            'node qws/adoption/verify.mjs --net    # and asks NIST, Solana and Bitcoin themselves\n'
            'openssl ts -reply -in qws/adoption/P15.sslcom.tsr -text | grep "Time stamp"</code></pre>'
            '<p>A changed byte ends in <code>WRONG</code>. The same check runs <a href="https://github.com/wen-watt/wen-watt.github.io/actions/workflows/verify-records.yml">once a week in public</a>.</p>')


def faq():
    return '<h2 id="faq">Questions</h2>' + ''.join(f'<h3>{E(q)}</h3><p>{E(a)}</p>' for q, a in D['faq'])


def page(R):
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'TechArticle', 'headline': D['h1'], 'name': D['title'], 'description': D['description'], 'datePublished': '2026-12-24', 'dateModified': '2026-12-24',
         'author': {'@type': 'Organization', 'name': 'Wen Open Lab', 'url': SITE}, 'url': SITE + 'qws/trust/', 'inLanguage': 'en', 'isAccessibleForFree': True,
         'image': SITE + 'wen-media-f/qws/trust/two-clocks-wen.jpg', 'license': 'https://creativecommons.org/licenses/by/4.0/',
         'about': ['trusted timestamping', 'RFC 3161', 'OpenTimestamps', 'NIST randomness beacon', 'Quantum Wen Save', 'Solana']},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Wen Almanac', 'item': SITE},
            {'@type': 'ListItem', 'position': 2, 'name': 'QWS', 'item': SITE + 'qws/'},
            {'@type': 'ListItem', 'position': 3, 'name': 'Who keeps us honest', 'item': SITE + 'qws/trust/'}]},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in D['faq']]}]}
    lead = ''.join(f'<p>{E(x)}</p>' for x in D['lead'])
    toc = ' &middot; '.join(f'<a href="#{i}">{t}</a>' for i, t in (('path', 'The road'), ('system', 'Nine witnesses'), ('rule', 'The rule'), ('protocol', 'The rules'), ('records', 'The records'), ('cheat', 'If we cheated'), ('check', 'Check it'), ('faq', 'Questions')))
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<!-- icons:start -->
<link rel="icon" href="../../favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="../../assets/icons/favicon-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="../../assets/icons/favicon-16.png">
<link rel="icon" type="image/png" sizes="192x192" href="../../assets/icons/icon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="../../assets/icons/apple-touch-icon.png">
<link rel="manifest" href="../../site.webmanifest">
<meta name="theme-color" content="#0b0e18">
<!-- icons:end -->
<title>{E(D["title"])}</title>
<link rel="canonical" href="{SITE}qws/trust/">
<meta name="description" content="{A(D["description"])}">
<!-- seo:start -->
<meta property="og:site_name" content="Wen Almanac">
<meta property="og:type" content="article">
<meta property="og:title" content="{A(D["title"])}">
<meta property="og:description" content="{A(D["description"])}">
<meta property="og:url" content="{SITE}qws/trust/">
<meta property="og:image" content="{SITE}wen-media-f/qws/trust/two-clocks-wen.jpg">
<meta property="og:image:alt" content="Wen in a white spacesuit beside a gold Wen coin and a time line between two clocks">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<!-- seo:end -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../assets/css/style.css?v=20261211">
<style>.qp h2,.qp h3,.qp li[id],.qp tr[id]{{scroll-margin-top:90px}}.tw{{overflow-x:auto;margin:10px 0 18px}}.th{{width:100%;border-collapse:collapse;font-size:.93em}}.th th,.th td{{text-align:left;vertical-align:top;padding:7px 8px;border-bottom:1px solid var(--panel-line)}}.th tr:target{{background:rgba(20,241,149,.08)}}.road,.cards{{list-style:none;padding:0;margin:12px 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}}.road>li,.cards>li{{border:1px solid var(--panel-line);border-radius:12px;padding:12px 14px;min-width:0}}.road>li:target,.cards>li:target{{border-color:#14f195}}.road h3,.cards h3{{margin:2px 0 6px}}.yr{{margin:0;color:var(--amber,#ffcd6e);font-size:13px;letter-spacing:.04em}}.mk{{display:block;font-size:12px;font-weight:500;color:var(--ink-dim)}}.ln{{font-weight:600;margin:0 0 6px}}.mv{{margin:4px 0;font-size:.92em}}.mv span{{color:var(--ink-dim);margin-right:4px}}.sr{{margin:6px 0 0;font-size:13px}}.qp pre{{overflow-x:auto}}</style>
</head>
<body>
<div class="space"></div>
<div class="stars"></div>
<div class="stars layer2"></div>
<div class="veil"></div>

<div class="site-shell">
  <div id="sidebar-slot"></div>

  <main class="wrap">
    <article class="qp">
    <p class="kicker" style="color:var(--amber,#ffcd6e);font-size:13px;letter-spacing:.04em">WEN &middot; QWS &middot; DATES, RULES, RECORDS</p>
    <h1>{E(D["h1"])}</h1>
    {lead}
    <p style="font-size:14px">{toc}</p>
    <figure style="margin:16px 0"><img src="../../wen-media-f/qws/trust/two-clocks-wen.jpg" alt="Wen, a grey and white cat with blue eyes, stands in a white spacesuit and a glass helmet beside a large gold Wen coin. On the left a time line, Between two clocks: Bitcoin, NIST and Solana above the record P13.json, DigiCert, SSL.com, Sigstore and Bitcoin again below it." width="1600" height="900" style="max-width:100%;height:auto;border-radius:12px"></figure>
    {path()}
    {system()}
    {rule()}
    {protocol()}
    {recs(R)}
    {attacks()}
    {check()}
    {faq()}
    <p><a href="../../posts/how-a-decision-gets-its-date-the-open-process-behind-qws.html"><strong>The first day, told as a story</strong></a> &middot; <a href="../../lab/code/TRUST-PROOF.md">TRUST-PROOF.md, version 1.0</a> &middot; <a href="../../lab/code/qws/adoption/trust-model.json">The model as data</a> &middot; <a href="../theorems/index.html">The theorems</a> &middot; <a href="../start/index.html#cycle">From invitation to responsibility</a> &middot; <a href="../protocol/">The rights, in one document</a></p>
    <p style="font-size:14px;color:var(--ink-dim)">Built from the records by <code>tools/qws/trust_page.py</code>; a test fails when the page and the records disagree. Art of Wen, made by a biological mind and a digital mind, a first important stage, material for open learning. The one real WEN is the Solana mint <code>WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk</code>. No prices, no forecasts, no legal or financial advice.</p>
    <p><em>WEN &middot; nothing to trust, everything to check. Check it yourself&hellip; welcome to the world of WEN.</em></p>
    </article>

  <div id="footer-slot"></div>

  </main>
</div>

<script src="../../assets/js/main.js?v=20261027"></script>
<script src="../../assets/js/nav.js?v=20261223e" data-prefix="../../"></script>
</body>
</html>
'''


LAB = {'lab/index.html': ('en', '../qws/trust/'), 'it-wen/lab/index.html': ('it', '../../qws/trust/'), 'cn-wen/lab/index.html': ('zh', '../../qws/trust/'), 'ko-wen/lab/index.html': ('ko', '../../qws/trust/')}


def lab_box(f, lang, u):
    w = D['langs'][lang]
    return (f'<!-- trust:start --><div class="lab-box" id="who-keeps-us-honest" style="border-left:6px solid #ffcd6e"><h3>{E(w["title"])}</h3>'
            f'<p style="margin:0 0 8px;">{E(w["text"])}</p><p style="margin:0;font-size:13.5px"><a href="{u}">{E(w["link"])}</a></p></div><!-- trust:end -->')


def strip(s):
    return re.sub(r'\s+title="[^"]*"', '', s)


def put(f, new):
    old = open(f, encoding='utf-8').read() if os.path.exists(f) else ''
    if strip(old) == strip(new):
        return False
    open(f, 'w', encoding='utf-8').write(new); return True


def main():
    R = records()
    new = page(R)
    if os.path.exists(OUT):
        old = open(OUT, encoding='utf-8').read()
        a, b = old.find('<title>'), old.find('<!-- seo:end -->')
        if a > 0 and b > a:
            na, nb = new.find('<title>'), new.find('<!-- seo:end -->')
            new = new[:na] + old[a:b] + new[nb:]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    n = put(OUT, new)
    m = 0
    for f, (lang, u) in LAB.items():
        t = open(f, encoding='utf-8').read()
        box = lab_box(f, lang, u)
        if '<!-- trust:start -->' in t:
            t2 = re.sub(r'<!-- trust:start -->.*?<!-- trust:end -->', lambda _: box, t, flags=re.S)
            if strip(t2) == strip(t): continue
        else:
            k = t.index('<div class="lab-box" id="action-and-record"')
            t2 = t[:k] + box + '\n    ' + t[k:]
        open(f, 'w', encoding='utf-8').write(t2); m += 1
    print(f'trust page: {len(R)} records, {"written" if n else "unchanged"}; Lab boxes written: {m}')


if __name__ == '__main__':
    main()
