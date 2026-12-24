#!/usr/bin/env python3
"""The keys on the page compare-wen.html: three tables, the record the script of the page reads, and the source cards behind them.
Reads tools/compare/tokens-record.json (written by read-tokens.mjs from Solana mainnet), tools/compare/keys.json (written by hand, every row with a source)
and tools/compare/almanac-record.json. After this: tools/meta/build_meta.py. Run from anywhere: python3 tools/compare/build_compare.py   Apache-2.0."""
import html, json, os, re
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'
rd = lambda p: open(R + p, encoding='utf8').read(); e = lambda s: html.escape(s, quote=False)
T, K, A = json.loads(rd('tools/compare/tokens-record.json')), json.loads(rd('tools/compare/keys.json')), json.loads(rd('tools/compare/almanac-record.json'))
SRC = rd('sources.html')
bare = lambda t: re.sub(r' title="[^"]*"', '', t)   # build_meta.py adds the titles of links afterwards
def wr(p, t):
    if bare(rd(p)) != bare(t): open(R + p, 'w', encoding='utf8').write(t); print('written', p)
def between(t, name, body, before):
    a, b = f'<!-- {name}:start -->', f'<!-- {name}:end -->'; new = a + '\n' + body + '\n' + b
    return re.sub(re.escape(a) + '.*?' + re.escape(b), lambda m: new, t, count=1, flags=re.S) if a in t else t.replace(before, new + '\n' + before, 1)
def src(ids): return ' &middot; '.join(f'<a href="{i if "." in i.split("#")[0] else "sources.html#" + i}">{e(n)}</a>' for n, i in ids)
def table(cid, head, rows, cap): return f'<div style="overflow-x:auto" tabindex="0" role="region" aria-label="{html.escape(re.sub("<[^>]+>", "", cap), True)}"><table class="cw-table cw-wide" id="{cid}"><caption style="text-align:left;padding:6px 0;font-size:.92em;color:var(--ink-dim)">{cap}</caption><thead><tr>' + ''.join(f'<th scope="col">{h}</th>' for h in head) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join((f'<th scope="row">{c}</th>' if i == 0 else f'<td>{c}</td>') for i, c in enumerate(r)) + '</tr>' for r in rows) + '</tbody></table></div>'
KIND = {'Ed25519 key': 'one Ed25519 key', 'address of a program': 'an address of a program', 'multisig of the token program': 'multisig'}
def kind(k): return f'multisig, {k["needs"]}' if k.get('needs') else KIND[k['kind']]
def keys(t):
    if not t['keys']: return '<strong>None</strong>'
    g = {}
    for n, k in t['keys'].items(): g.setdefault((k['address'], kind(k)), []).append(n)
    return '<br>'.join(f'{", ".join(n)}: {k}' for (a, k), n in g.items())
def under(t): u = T['programs'][t['program']]['upgradeKey']; return 'No upgrade key' if u is None else 'Upgrade key: ' + kind(u)
day = 'December ' + str(int(T['time'][8:10])) + ', 2026'; free = [n for n, t in T['tokens'].items() if not t['keys']]
NUM = 'zero one two three four five six seven eight nine'.split()
rowsA = [[f'{n}', t['program'], keys(t), under(t), (f'<a href="sources.html#cmp-t-{n.lower()}">Explorer</a>' if n != 'WEN' else '<a href="sources.html#off-5">Explorer</a>') + (f' &middot; <a href="compare-wen.html?mint={t["mint"]}">read it live</a>' if n != 'WEN' else ' &middot; <a href="qws/protocol/index.html#origin">its birth</a>')] for n, t in T['tokens'].items()]
rowsB = [[f'<strong>{e(x["where"])}</strong>', e(x['now']), e(x['pq']), e(x['decides']), src(x['src'])] for x in K['ecosystems']]
rowsC = [[f'<strong>{e(x["name"])}</strong>' + (f'<br><code style="overflow-wrap:anywhere;font-size:.82em">{x["address"]}</code>' if x.get('address') else ''), e(x['what']), e(x['where']), e(x['key'] if x['key'] != 'READ' else 'Upgrade key: ' + kind(T['programs'][x['read']]['upgradeKey'])), src(x['src'])] for x in K['programs']]
body = f'''<section id="keys" style="scroll-margin-top:90px">
<h2>Verification keys: which key checks, and who can change it</h2>
<p>A signature is checked with a key. So two questions fit any token and any network: which key does the check, and who can change what is checked? Three tables answer them, and every row names its source. The rows are facts, not grades.</p>
<h3 id="keys-tokens">Nine tokens: the keys that can still act</h3>
<p>{NUM[len(free)].capitalize()} of the nine have no key left in the mint: {", ".join(free[:-1])} and {free[-1]}. On this point they are equal. The program under them, SPL Token, has no upgrade key either: only a change of the network itself, agreed by its validators, can replace it. A company that must be able to mint or to freeze needs such keys, so a key in this table is not a fault.</p>
{table("cw-t-tokens", ["Token", "Program", "Keys that can still act", "The program under the token", "Source"], rowsA, f'Read from Solana mainnet on {day}, slot {T["slot"]:,}, by <a href="sources.html#cmp-run">a public job</a>. The tool above reads the same again, live.')}
<h3 id="keys-ecosystems">Ecosystems: the key that checks today, and the post-quantum key</h3>
<p>In most networks the key of an account rests on a curve, and Shor&rsquo;s algorithm on a large quantum computer would break it. No such computer exists today. What each network has done about it by {day}:</p>
{table("cw-t-eco", ["Where", "The key that checks today", "Post-quantum key", "What that key decides", "Source"], rowsB, "State of December 24, 2026, by the documents named in the last column.")}
<h3 id="keys-programs">Programs, proofs and tools around WEN, each with its source</h3>
<p>WEN itself is a plain token without a key. These are the things built around it: the standard of its team, and the open work of the Wen Open Lab. WEN does not vouch for the Lab, and the Lab changes nothing in WEN. <a href="qws/index.html#status">Where QWS stands &rarr;</a></p>
{table("cw-t-prog", ["Name", "What it does", "Where it runs", "Who can change it", "Source"], rowsC, "WNS and its royalty program were read on mainnet by the same job; the programs of the Lab are read from their records on devnet.")}
<p>For another token the comparison says &ldquo;not checked here&rdquo;. That is no verdict. If you know such a program, key or proof for your token, send it with its source: <a href="https://github.com/wen-watt/wen-watt.github.io/issues">an issue on GitHub</a>. It will stand here the same way.</p>
</section>
<script type="application/json" id="cw-keys">{json.dumps(dict(rows=K["live"], cards=K["cards"]), ensure_ascii=False).replace("</", "<" + chr(92) + "/")}</script>'''
P = 'compare-wen.html'; t = rd(P); t = between(t, 'compare-keys', body, '<h2 id="five-axes">')
def cards(x):
    f = x['src'].split('#')[0]; s = f.replace('posts/', '').replace('.html', '').replace('/index', '')
    return next((c for c in (x.get('cards'), s, 'page-' + s, s.replace('lab/', 'lab-'), s.replace('/', '-')) if c and f'id="{c}"' in SRC), None)
li = ''
for x in A:
    x['cards'] = cards(x)
    li += f'<li><strong>{e(x["t"])}.</strong> {e(x["f"])} <span class="m">{e(x["m"])} <span class="cw-st {x["s"]}">{x["s"]}</span> &middot; <a href="{x["src"]}">source</a>' + (f' &middot; <a href="sources.html#{x["cards"]}">source cards</a>' if x['cards'] else '') + (f' &middot; <a href="image-story/{x["story"]}">picture story</a>' if x.get('story') else '') + '</span></li>'
print('facts without cards:', [x['t'] for x in A if not x['cards']])
t = re.sub(r'<ol class="cw-list">.*?</ol>', lambda m: '<ol class="cw-list">' + li + '</ol>', t, count=1, flags=re.S)
t = re.sub(r'(<script type="application/json" id="cw-almanac">).*?(</script>)', lambda m: m[1] + json.dumps(A, ensure_ascii=False).replace('</', '<\\/') + m[2], t, count=1, flags=re.S)
wr(P, t); wr('tools/compare/almanac-record.json', json.dumps(A, ensure_ascii=False, indent=1) + '\n')
def card(c): return f'          <li class="src-card src-{c.get("k", "solana")}" id="{c["id"]}"><a href="{c["url"]}" rel="noopener" target="_blank" title="Go to the source: {html.escape(re.sub("^https://", "", c["url"])[:70], True)}"><span class="src-kicker">{e(c["kicker"])}</span><span class="src-title">{e(c["title"])}</span><span class="src-url">{c["url"]}</span><span class="src-about">{e(c["about"])}</span></a></li>'
C = [dict(id='cmp-run', url=T['run'], kicker='GitHub Actions · run', title='The keys behind nine tokens, read from Solana mainnet', about=f'{day}, slot {T["slot"]:,}. Read-only, one method: getAccountInfo. The code: tools/compare/read-tokens.mjs.')] + K['sources'] + [dict(id=f'cmp-t-{n.lower()}', url=f'https://explorer.solana.com/address/{x["mint"]}', kicker='Solana Explorer', title=f'The mint of {n}', about='The address used on the page Compare WEN; its program and its keys can be read there.') for n, x in T['tokens'].items() if n != 'WEN']
sec = '      <section class="src-post" id="compare-keys">\n        <h3><a href="compare-wen.html#keys">Verification keys: tokens, ecosystems and programs, compared</a></h3>\n        <p class="meta">' + day + '</p>\n        <ul class="src-grid">\n' + '\n'.join(card(c) for c in C) + '\n        </ul>\n      </section>'
s = between(SRC, 'compare-keys', sec, '      <section class="src-post" id="compare-wen-with-any-solana-token">'); wr('sources.html', s)
ids = set(re.findall(r'id="([^"]+)"', s)); bad = [i for i in re.findall(r'sources\.html#([\w-]+)', t) + [c for r in K['live'] for _, c in r['src'] if '.' not in c] + list(K['cards'].values()) if i not in ids]; assert not bad, bad
