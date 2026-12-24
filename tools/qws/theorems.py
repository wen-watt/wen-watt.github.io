#!/usr/bin/env python3
"""The theorems of QWS, one by one: qws/theorems/index.html from the Lean files and tools/qws/theorems.json.

Names and lines come from lab/code/qws-lean/*.lean, the plain words from theorems.json, the named hypotheses
from the signature of each theorem. Run it after a change of a Lean file, then build_meta.py, then dates.mjs.
lab/code/qws/theorems.test.mjs holds the page to the Lean files.
"""
import html, json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LEAN = os.path.join(ROOT, 'lab', 'code', 'qws-lean')
OUT = os.path.join(ROOT, 'qws', 'theorems', 'index.html')
OUT_JSON = os.path.join(ROOT, 'qws', 'theorems', 'index.json')
REPO = 'https://github.com/wen-watt/wen-watt.github.io/blob/main/lab/code/qws-lean/'
DATA = json.load(open(os.path.join(os.path.dirname(__file__), 'theorems.json'), encoding='utf-8'))
E = lambda s: html.escape(s, quote=True)
HYP = ('hD', 'hKey', 'hinj', 'hUnforge')
WORD = {5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve'}


def parse(path):
    """Every theorem of a Lean file: name, line, and the named hypotheses in its signature."""
    lines = open(path, encoding='utf-8').read().split('\n')
    out = []
    for i, l in enumerate(lines):
        m = re.match(r'^\s*(?:@\[[^\]]*\]\s*)?(?:private\s+|protected\s+)?(theorem|lemma)\s+([^\s(:{\[]+)', l)
        if not m:
            continue
        sig = []
        for j in range(i, min(i + 12, len(lines))):
            sig.append(lines[j])
            if ':=' in lines[j]:
                break
        sig = ' '.join(sig).split(':=')[0]
        needs = [h for h in HYP if re.search(r'\(' + h + r'\s*:', sig)]
        out.append({'name': m.group(2), 'line': i + 1, 'needs': needs})
    return out


def collect():
    rows = []
    for f in DATA['files']:
        words = DATA['words'][f['file']]
        for t in parse(os.path.join(LEAN, f['file'])):
            if t['name'] not in words:
                raise SystemExit(f"no words for {f['file']} {t['name']} in tools/qws/theorems.json")
            kind, plain = words[t['name']]
            rows.append({**t, 'file': f['file'], 'version': f['version'], 'kind': kind, 'plain': plain})
        names = {t['name'] for t in parse(os.path.join(LEAN, f['file']))}
        extra = sorted(set(words) - names)
        if extra:
            raise SystemExit(f"words for theorems that {f['file']} does not have: {extra}")
    return rows


def table(rows):
    k = DATA['kinds']
    body = ''.join(
        f'<tr id="{E(r["file"][:-5].lower())}-{E(r["name"].replace(".", "-"))}"><td><a href="{REPO}{r["file"]}#L{r["line"]}" title="Open the line: {E(r["file"])}, line {r["line"]}"><code>{E(r["name"])}</code></a></td>'
        f'<td>{E(r["plain"])}</td><td>{k[r["kind"]]}</td><td>{", ".join(f"<code>{h}</code>" for h in r["needs"]) or "nothing"}</td></tr>'
        for r in rows)
    return ('<div class="tw" tabindex="0" role="region" aria-label="Theorems"><table class="th"><thead><tr><th scope="col">Theorem and its line</th>'
            '<th scope="col">What it says</th><th scope="col">Kind</th><th scope="col">Needs</th></tr></thead><tbody>' + body + '</tbody></table></div>')


def page(rows):
    v2 = [r for r in rows if r['version'] == 2]
    v1 = [r for r in rows if r['version'] == 1]
    n = lambda rs, k: sum(1 for r in rs if r['kind'] == k)
    crypto = [r for r in rows if r['needs']]
    files = ''
    for f in DATA['files']:
        rs = [r for r in rows if r['file'] == f['file']]
        files += (f'<tr><td><a href="{REPO}{f["file"]}" title="Open the file: {f["file"]}"><code>{f["file"]}</code></a></td><td>{f["version"]}</td>'
                  f'<td>{len(rs)}</td><td>{n(rs, "main")}</td><td>{n(rs, "number") + n(rs, "run")}</td><td>{n(rs, "helper")}</td><td>{f["added"]}</td></tr>')
    sections = ''
    for f in DATA['files']:
        rs = [r for r in rows if r['file'] == f['file']]
        sections += (f'<h3 id="{f["file"][:-5].lower()}">{E(f["title"])}: <code>{f["file"]}</code>, {len(rs)} theorems</h3>'
                     f'<p>{E(f["what"])}</p>' + table(rs))
    history = ''.join(f"<tr><td>{h['date']}</td><td>{h['all']}</td><td>{h['version2']}</td><td>{E(h['what'])}</td></tr>" for h in DATA['history'])
    needs = ''.join(f'<li><code>{h}</code>: {E(w)}. Needed by {", ".join(f"<code>{r["name"]}</code>" for r in crypto if h in r["needs"])}.</li>'
                    for h, w in DATA['needs'].items())
    title = 'Lean 4 Theorems of QWS, One by One: Every Proof of the Rule · WEN'
    desc = 'Every Lean 4 theorem of Quantum Wen Save (QWS) by WEN, one by one, with its line, its plain words and what it needs; any sender allowed, no Ed25519 assumed.'
    faq = [
        ('Do the theorems prove the program on Solana?', 'No. They prove a model of it, written instruction by instruction. The program itself is tested: each of its 47 checks was taken out once and a test noticed it, and on devnet 42 of 42 bad attempts were refused. No third-party security audit has been made.'),
        ('Do I need an engineer or an auditor to accept them?', 'Not for the rule. The kernel of Lean checks every line on your own machine; it needs no title, no signature and no trust in us. Whether your country or your house asks for a certificate on top, you decide: section 11.5 of the protocol.'),
        ('Does a broken Ed25519 break the rule?', 'No theorem assumes Ed25519: the model asks for no transaction-level authentication of the sender, and quantum_sender shows that an accepted record step, whatever sender it names, still keeps every proof once and carries an accepted seal over exactly its message. The network itself signs with Ed25519; it is named outside the theorems, not proved.'),
        ('What if Falcon-512 or ML-DSA-44 falls one day?', 'Then the hypothesis hUnforge no longer holds for that seal, and the ' + WORD[sum('hUnforge' in r['needs'] for r in rows)] + ' theorems that need it say nothing about it any more. The theorems that need no cryptographic security assumption, such as once_for_all and sealed_only, still hold. A new seal takes the next number in a new program: section 11.6.'),
    ]
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'TechArticle', 'headline': title, 'description': desc, 'datePublished': '2026-12-24', 'dateModified': '2026-12-24',
         'author': {'@type': 'Organization', 'name': 'Wen Open Lab', 'url': 'https://wen-watt.github.io/'},
         'url': 'https://wen-watt.github.io/qws/theorems/', 'inLanguage': 'en', 'isAccessibleForFree': True,
         'license': 'https://creativecommons.org/licenses/by/4.0/', 'about': ['Lean 4', 'formal proof', 'Quantum Wen Save', 'post-quantum signatures', 'Solana']},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Wen Almanac', 'item': 'https://wen-watt.github.io/'},
            {'@type': 'ListItem', 'position': 2, 'name': 'QWS', 'item': 'https://wen-watt.github.io/qws/'},
            {'@type': 'ListItem', 'position': 3, 'name': 'Theorems', 'item': 'https://wen-watt.github.io/qws/theorems/'}]},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]}]}
    faq_html = ''.join(f'<h3>{E(q)}</h3><p>{E(a)}</p>' for q, a in faq)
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
<title>{E(title)}</title>
<link rel="canonical" href="https://wen-watt.github.io/qws/theorems/">
<meta name="description" content="{E(desc)}">
<!-- seo:start -->
<meta property="og:site_name" content="Wen Almanac">
<meta property="og:type" content="article">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="https://wen-watt.github.io/qws/theorems/">
<meta property="og:image" content="https://wen-watt.github.io/wen-media-f/qws/graphs/proof-path.jpg">
<meta property="og:image:alt" content="The path of proof in nine steps, from the bytes of a batch to the record, and what would break each step">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<!-- seo:end -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../assets/css/style.css?v=20261211">
<style>.qp h2,.qp h3{{scroll-margin-top:90px}}.tw{{overflow-x:auto;margin:10px 0 18px}}.th{{width:100%;border-collapse:collapse;font-size:.94em}}.th th,.th td{{text-align:left;vertical-align:top;padding:7px 8px;border-bottom:1px solid var(--panel-line)}}.th td:first-child{{white-space:nowrap}}.th tr:target{{background:rgba(20,241,149,.08)}}.qp pre{{overflow-x:auto}}</style>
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
    <p class="kicker" style="color:var(--amber,#ffcd6e);font-size:13px;letter-spacing:.04em">WEN &middot; QWS &middot; THE THEOREMS &middot; DECEMBER 24, 2026</p>
    <h1>The theorems of QWS, one by one</h1>
    <p><strong>{len(rows)} theorems in Lean 4: {len(v2)} for version 2, which runs locked on Solana devnet, and {len(v1)} for version 1.</strong> A theorem here is a sentence about the rule that a machine checks to the last step. You do not have to believe it, and you do not have to believe us: the kernel of Lean checks every one of them on your own machine, and every pull request builds them again in public. Each line below leads to its place in the code.</p>
    <p>The proof is the expert opinion on the rule (<a href="../protocol/index.html#s11-1" title="Check the seal: 11.1 The proof is the expert opinion on the rule.">protocol, section 11.1</a>). It needs no title and no signature. What it does not cover stands below, by name.</p>
    <pre><code>cd lab/code/qws-lean
bash check.sh          # builds every theorem; only propext, Classical.choice, Quot.sound may appear</code></pre>

    <h2 id="files">Four files</h2>
    <div class="tw" tabindex="0" role="region" aria-label="Files"><table class="th"><thead><tr><th scope="col">File</th><th scope="col">Version</th><th scope="col">Theorems</th><th scope="col">Rules</th><th scope="col">Numbers and runs</th><th scope="col">Helpers</th><th scope="col">Added</th></tr></thead><tbody>{files}</tbody></table></div>
    <p>A rule is a sentence about every run. A number or a small run is computed to the end by the kernel. A helper carries a step of a longer proof.</p>
    <h3 id="history">How the count grew</h3>
    <p>A copy of this page from an earlier day shows an earlier count. The list as data, with the same history: <a href="index.json" title="Open the file: index.json">index.json</a>.</p>
    <div class="tw" tabindex="0" role="region" aria-label="History"><table class="th"><thead><tr><th scope="col">Date</th><th scope="col">All</th><th scope="col">Version 2</th><th scope="col">What came</th></tr></thead><tbody>{history}</tbody></table></div>

    <h2 id="needs">What they need, by name</h2>
    <p>No theorem adds an axiom. Where cryptography is needed it stands as a named hypothesis, and only {len(crypto)} theorems carry one:</p>
    <ul>{needs}</ul>
    <p>In <code>binding_many</code>, <code>Signed</code> is a set of messages given from outside, with no time in it: the theorem says which set a recorded message belongs to, not when it was signed. <a href="#sealed-binding_many_before" title="Check the seal: binding_many_before"><code>binding_many_before</code></a> adds time: <code>Signed j m</code> says that the holder signed <code>m</code> at position <code>j</code>, and record <code>i</code> of the run stands at position 2i + 1. The order is assumed in <code>hUnforge</code>, not proved from the program; the theorem carries it to every record of the registry. The time of a decision comes from the clocks outside: <a href="../trust/index.html" title="Check the seal: Who keeps us honest">who keeps us honest</a>.</p>
    <p>Four things stand outside every theorem (<a href="../protocol/index.html#s11-2" title="Check the seal: 11.2 What the proof does not cover, we name.">section 11.2</a>): the hash has no collision; nobody forges Falcon-512 or ML-DSA-44; the holder keeps the signing key; the network runs programs as it says. The model is not the Rust code; the host tests and the run in the VM check the code.</p>

    <h2 id="sender">Any sender: a theorem, not a reading</h2>
    <p>In the model the sender of a record is a number, and no rule of the model asks how a transaction authenticates it. The model permits arbitrary sender identifiers without requiring transaction-level authentication. This includes the sender-selection capability that a compromise of Ed25519 could provide, subject to the modelled transition rules. <a href="#sealed-quantum_sender" title="Check the seal: quantum_sender"><code>quantum_sender</code></a> says in one statement what an accepted record step can still do, whatever sender it names: the registry holds every proof once, and the new record carries exactly that sender, its registry, its batch, a key with the hash in the header and a seal accepted over exactly that message. It does not say that any sender can get a step accepted: the step is accepted only when its checks pass, the seal check among them. <a href="#sealed-quantum_sender_fields" title="Check the seal: quantum_sender_fields"><code>quantum_sender_fields</code></a> adds the mint, the algorithm and the epoch of the registry, and shows that exactly one record is written; <a href="#sealed-record_frame" title="Check the seal: record_frame"><code>record_frame</code></a> shows that the step leaves every other account as it was, accepted or refused. The theorem requires no cryptographic security assumptions. Signature verification and hashing are abstract operations whose results the transition rule checks. An outside reader proposed the statements on December 24, 2026; they were proved the same day (<a href="../../sources.html#ext-formal-review" title="Check the source: Formal model review of version 2">the review and its second answer, word for word</a>).</p>
    <p>In the words of that review: the safety invariants of version 2 hold for any choice of sender, independently of how a transaction authenticates its sender. They stay conditional on a faithful execution of the modelled rules and, where a theorem says so, on its named hypotheses. That says nothing about consensus, about the validators or about an account changed outside the rules.</p>
    <p><strong>Where a reviewer presses first.</strong> No machine-checked link joins the transitions in Lean to the Rust program on Solana; the route proposed for it runs from Charon through Aeneas to Lean, starting with the search <code>place</code>, and it is not built yet. No computational reduction stands behind <code>hKey</code>, <code>hUnforge</code> and <code>hD</code>. Consensus, finality, ownership of accounts and rollback stay outside <code>Reach</code>. Who the holder is, how the key was made and kept, and when it signed come from outside. Censorship, exhaustion of resources, inclusion of a transaction and a full registry are not safety questions of the model.</p>

    <h2 id="quantum">Outside the model: Shor, and the size of a machine</h2>
    <p>What follows is context. It is independent of the theorems, and no theorem uses it. <a href="../../sources.html#shor-1994" title="Check the source: Shor, 1994">Shor showed in 1994</a> that a large enough quantum computer finds discrete logarithms in polynomial time. <a href="../../sources.html#th-2" title="Check the source: Proos and Zalka, 2003">Proos and Zalka (2003)</a> worked it out for elliptic curves: around 1,000 qubits for a key of 160 bits. <a href="../../sources.html#th-3" title="Check the source: Roetteler, Naehrig, Svore and Lauter, 2017">Roetteler, Naehrig, Svore and Lauter (2017)</a> counted at most 9n + 2&lceil;log&#8322; n&rceil; + 10 logical qubits for a curve over a prime field of n bits; for n = 256 their formula gives 2,330, by our own arithmetic. Ed25519, the signature of every Solana account, rests on a curve over a field of 255 bits: the same family. No machine in public runs this at that size, and nobody can give a date.</p>
    <p>Where Shor does reach is the fourth thing outside the theorems, the network itself, which signs with Ed25519 too. That is why the network is named and not proved, and why Solana plans post-quantum signatures of its own, <a href="../../sources.html#spq-9" title="Check the source: Solana, the post-quantum roadmap">with a target of February 2027</a>.</p>

    <h2 id="list">Every theorem</h2>
    {sections}

    <h2 id="faq">Questions</h2>
    {faq_html}

    <p><a href="../index.html#status" title="Check the seal: Where QWS stands"><strong>Where QWS stands</strong></a> &middot; <a href="../start/index.html#cycle" title="Check the seal: From invitation to responsibility">From invitation to responsibility</a> &middot; <a href="../falcon-512-ml-dsa-44/" title="Check the seal: Falcon-512 and ML-DSA-44: what is taken, added and assumed">Falcon-512 and ML-DSA-44</a> &middot; <a href="../key/" title="Check the seal: The key and the message for engineers">The key and the message</a> &middot; <a href="../../lab/code/qws-lean/README.md" title="Open the file: README.md">The Lean folder</a></p>
    <p style="font-size:14px;color:var(--ink-dim)">Built from the Lean files by <code>tools/qws/theorems.py</code>; a test fails when this page falls behind them. Art of Wen, made by a biological mind and a digital mind, a first important stage, material for open learning. The one real WEN is the Solana mint <code>WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk</code>. No prices, no forecasts, no legal or financial advice.</p>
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


def main():
    rows = collect()
    new = page(rows)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    old = open(OUT, encoding='utf-8').read() if os.path.exists(OUT) else ''
    if old:
        # build_meta.py owns the head from <title> to seo:end and the titles of links; keep what it wrote.
        a, b = old.find('<title>'), old.find('<!-- seo:end -->')
        na, nb = new.find('<title>'), new.find('<!-- seo:end -->')
        if a > 0 and b > a:
            new = new[:na] + old[a:b] + new[nb:]
    strip = lambda s: re.sub(r'\s+title="[^"]*"', '', s)
    changed = strip(new) != strip(old)
    if changed:
        open(OUT, 'w', encoding='utf-8').write(new)
    v2 = sum(1 for r in rows if r['version'] == 2)
    last = DATA['history'][-1]
    if (last['all'], last['version2']) != (len(rows), v2):
        raise SystemExit(f"tools/qws/theorems.json: the last line of history says {last['all']}/{last['version2']}, the Lean files {len(rows)}/{v2}")
    data = {
        'about': 'The Lean 4 theorems of Quantum Wen Save (QWS), read from the Lean files by tools/qws/theorems.py. '
                 'Take the counts from here or from the page, not from an older copy: history says when each count held.',
        'page': 'https://wen-watt.github.io/qws/theorems/',
        'as_of': last['date'],
        'counts': {'all': len(rows), 'version2': v2, 'version1': len(rows) - v2,
                   'files': {f['file']: sum(1 for r in rows if r['file'] == f['file']) for f in DATA['files']},
                   'with_named_hypothesis': sum(1 for r in rows if r['needs'])},
        'history': DATA['history'],
        'theorems': [{'name': r['name'], 'file': r['file'], 'version': r['version'], 'line': r['line'],
                      'source': f"{REPO}{r['file']}#L{r['line']}", 'kind': DATA['kinds'][r['kind']],
                      'needs': r['needs'], 'says': r['plain']} for r in rows],
        'limits': 'The theorems prove a model of the program, not the Rust code on Solana. No third-party security audit has been made.',
        'license': 'CC BY 4.0', 'ground': 'WEN on Solana, WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk'}
    text = json.dumps(data, ensure_ascii=False, indent=1) + '\n'
    old_json = open(OUT_JSON, encoding='utf-8').read() if os.path.exists(OUT_JSON) else ''
    if text != old_json:
        open(OUT_JSON, 'w', encoding='utf-8').write(text)
    print(f'theorems: {len(rows)} ({v2} for version 2), {"written" if changed else "unchanged"}; data {"written" if text != old_json else "unchanged"}')


if __name__ == '__main__':
    main()
