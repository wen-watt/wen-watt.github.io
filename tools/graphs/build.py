#!/usr/bin/env python3
"""After this, run tools/meta/build_meta.py: it holds the titles, descriptions and links of every page.
Builds the graphs that anyone may put on a page of their own: embed/*.html and the page lab/graphs.html with the code to copy.
The drawing code of the older graphs is taken from the pages where they live, so there is one source for each. Run: python3 tools/graphs/build.py"""
import html, json, os, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); S = 'https://wen-watt.github.io/'; GIT = 'https://github.com/wen-watt/qws'
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read(); e = html.escape
def cut(t, a, b, after=0): i = t.index(a, after); return t[i:t.index(b, i) + len(b)]
def absolute(t, base):  # links of a fragment, seen from another site
    def f(m):
        u = m[2]
        if u.startswith(('http', 'data:', 'mailto:')): return m[0]
        return f'{m[1]}{S}{base if u.startswith("#") else os.path.normpath(os.path.join(os.path.dirname(base), u.split("#")[0]))}{("#" + u.split("#")[1]) if "#" in u else ""}"'
    return re.sub(r'((?:href|src)=")([^"]*)"', f, t)
QWS = rd('lab/qws.html')
def older(page, fig, extra=''):
    t = rd(page); f = cut(t, fig, '</figure>'); i = t.index(f) + len(f); return absolute(f, page) + cut(t, '<style>', '</style>', i) + cut(t, '<script>', '</script>', i) + extra
def presence():
    i = QWS.index('aria-label="Token on the presence map"'); a = QWS.rindex('<div', 0, i); f = QWS[a:QWS.index('</script>', a) + 9]
    f = f.replace("['#t3','#t44','counter.html','#t410','#t45']", json.dumps([S + 'lab/' + x for x in ('qws.html#t3', 'qws.html#t44', 'counter.html', 'qws.html#t410', 'qws.html#t45')])).replace("'../compare-wen.html?mint='", f"'{S}compare-wen.html?mint='").replace("'#pbqp2-batch'", f"'{S}lab/qws.html#pbqp2-batch'").replace("ln.textContent", "ln.target='_blank';ln.rel='noopener';ln.textContent")
    return f'<div class="scroll">{f}</div>'
def svg(label): i = QWS.index(f'aria-label="{label}'); a = QWS.rindex('<svg', 0, i); return QWS[a:QWS.index('</svg>', a) + 6]
D = json.loads(rd('lab/code/qws-rs/devnet/sealed-devnet-keeper.json')); K = json.loads(rd('lab/code/qws-rs/tests-svm/keccak-share.json')); P13 = json.loads(rd('lab/code/qws/adoption/P13.json'))
cu = lambda seal, name: next(s['cu'] for s in D['steps'] if s['name'] == f'{seal}{name}')
SEALS = ('Falcon-512', 'ML-DSA-44'); n = lambda x: f'{x:,}'
one = {s: cu(s, ': the next registry is named, the last place is taken') for s in SEALS}
batch = {s: [(1, one[s]), (10, cu(s, ': 10 records')), (28, cu(s, ': 28 records, one seal'))] for s in SEALS}
def bars(groups, unit='CU', note=''):
    """groups: [(label, [(series, value, text)])]; one scale for all."""
    top = max(v for _, r in groups for _, v, _ in r); o = ''
    for label, r in groups:
        o += f'<div class="row"><div class="lab">{label}</div><div class="bs">' + ''.join(f'<div class="b" tabindex="0" title="{e(s)}: {e(t)}"><i class="s{0 if s.startswith("Falcon") else 1}" style="width:calc((100% - 92px) * {max(v / top, .006):.4f})"></i><span>{t}</span></div>' for s, v, t in r) + '</div></div>'
    return f'<div class="bars">{o}</div>' + (f'<p class="note">{note}</p>' if note else '')
LEG = '<div class="leg"><span><i class="s0"></i>Falcon-512</span><span><i class="s1"></i>ML-DSA-44</span></div>'
def tabs(views):
    b = ''.join(f'<button type="button" class="qg-btn" data-v="{i}" aria-pressed="{"true" if i == 0 else "false"}">{t}</button>' for i, (t, _) in enumerate(views))
    return f'<div role="group" aria-label="View" class="tabs">{b}</div>' + ''.join(f'<div class="view"{"" if i == 0 else " hidden"} data-view="{i}">{h}</div>' for i, (_, h) in enumerate(views)) + \
        "<script>(function(){var b=document.querySelectorAll('[data-v]');function go(i){b.forEach(function(x){x.setAttribute('aria-pressed',x.dataset.v===i)});document.querySelectorAll('[data-view]').forEach(function(x){x.hidden=x.dataset.view!==i})}b.forEach(function(x){x.addEventListener('click',function(){go(x.dataset.v)})});var m=/[?&]view=(\\d)/.exec(location.search);if(m&&m[1]<b.length)go(m[1])})()</script>"
def table(head, rows): return '<div class="scroll"><table><thead><tr>' + ''.join(f'<th>{h}</th>' for h in head) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows) + '</tbody></table></div>'
rec = lambda k: f'{k} record' + ('' if k == 1 else 's')
BATCH = tabs([('Per record', LEG + bars([(rec(k), [(s, round(batch[s][i][1] / k), f'{n(round(batch[s][i][1] / k))} CU') for s in SEALS]) for i, k in enumerate((1, 10, 28))], note='One seal is checked per transaction, whatever the size of the batch. So each record gets cheaper as the batch fills up.')),
              ('Whole transaction', LEG + bars([(rec(k), [(s, batch[s][i][1], f'{n(batch[s][i][1])} CU') for s in SEALS]) for i, k in enumerate((1, 10, 28))], note='The limit of one Solana transaction is 1,400,000 CU.')),
              ('Table', table(['Records', 'Falcon-512, transaction', 'per record', 'ML-DSA-44, transaction', 'per record'], [[k, n(batch['Falcon-512'][i][1]), n(round(batch['Falcon-512'][i][1] / k)), n(batch['ML-DSA-44'][i][1]), n(round(batch['ML-DSA-44'][i][1] / k))] for i, k in enumerate((1, 10, 28))]))])
kg = [(r['seal'], g) for r in K['rows'] for g in r['groups']]; topk = max(g['cuMean'] for _, g in kg)
SHARE = tabs([('Chart', '<div class="leg"><span><i class="k0"></i>Keccak permutations</span><span><i class="k1"></i>everything else</span></div><div class="bars">' + ''.join(
    f'<div class="row"><div class="lab">{s}<small>{g["permutations"]} permutations</small></div><div class="bs"><div class="b" tabindex="0" title="{s}, {g["permutations"]} permutations: Keccak {n(g["keccakCu"])} CU of {n(g["cuMean"])} CU"><i class="k0" style="width:calc((100% - 94px) * {g["keccakCu"] / topk:.4f})"></i><i class="k1" style="width:calc((100% - 94px) * {(g["cuMean"] - g["keccakCu"]) / topk:.4f})"></i><span>{n(g["cuMean"])} CU</span></div><div class="sub">Keccak {round(g["keccakShare"] * 100)} %, {g["signatures"]} of 37 signatures</div></div></div>' for s, g in kg) +
    f'</div><p class="note">Falcon-512 has two prices, not a range: its hash needs 8 or 9 permutations of {n(K["cuPerPermutation"])} CU each. 28 records under one seal, measured in the Solana VM.</p>'),
    ('Table', table(['Seal', 'Permutations', 'Signatures', 'Transaction, mean', 'Keccak part', 'Share'], [[s, g['permutations'], g['signatures'], n(g['cuMean']) + ' CU', n(g['keccakCu']) + ' CU', f'{round(g["keccakShare"] * 100)} %'] for s, g in kg]))])
r = lambda s, c: cu(s, ' refusal: ' + c); STEPS = [('2', '0x5D', 'the sender did not sign', 'a sender who did not sign'), ('3', '0x52', 'a key of the other algorithm', 'the key of the other algorithm'), ('3', '0x51', 'a foreign key', 'a foreign key with its own seal'), ('4', '0x58', 'no proofs in the call', 'no proofs'),
    ('5', '0x59', 'one proof twice in the batch', 'one proof twice in the batch'), ('6', '0x5A', 'a proof that is already recorded', 'a recorded proof, sealed again for another sender'), ('7', '0x5B', 'no room for the batch', 'one proof more than the registry holds'), ('8', '0x50', 'a false seal', 'one changed proof')]
def ladder(s): return bars([(f'<b>{st}</b> {w}<small>{c}</small>', [(s, r(s, x), f'{n(r(s, x))} CU')]) for st, c, w, x in STEPS] + [('<b>&#10003;</b> all right<small>28 records written</small>', [(s, cu(s, ': 28 records, one seal'), f'{n(cu(s, ": 28 records, one seal"))} CU')])], note='A bad call stops at the first step that fails. Nothing is written before the last one.')
LADDER = tabs([('Falcon-512', ladder('Falcon-512')), ('ML-DSA-44', ladder('ML-DSA-44')), ('Table', table(['Step', 'Code', 'What was wrong', 'Falcon-512', 'ML-DSA-44'], [[st, c, w, n(r('Falcon-512', x)) + ' CU', n(r('ML-DSA-44', x)) + ' CU'] for st, c, w, x in STEPS]))])
nb = P13['notBefore']; t = lambda x: x['time'][11:19]
CLOCKS = '<ol class="clock">' + ''.join(f'<li class="{c}"><time>{a}</time><div><b>{b}</b><small>{d}</small></div></li>' for c, a, b, d in [
    ('in', t(nb['bitcoin']), f'Bitcoin, block {n(nb["bitcoin"]["height"])}', 'its hash stands inside the record'), ('in', t(nb['nist']), 'NIST, pulse 2,076,009', 'a random value of the US time service, inside the record'), ('in', t(nb['solana']), f'Solana, slot {n(nb["solana"]["slot"])}', 'its block hash stands inside the record'),
    ('rec', '', 'The record P13.json', 'SHA-256 3c23c02b…3fb0'), ('out', '10:49:03', 'DigiCert and SSL.com', 'two US timestamp servers sign that SHA-256'), ('out', '10:49:11', 'Sigstore', 'the public log, with the identity of the repository'), ('out', 'hours later', 'Bitcoin again', 'the same SHA-256 through OpenTimestamps')]) + '</ol><p class="note">December 23, 2026, UTC. Older than the first signature, younger than the last value inside: nobody can move this date without a time machine.</p>'
# The path of proof: what each step stands on, and what would break it. Colours: the kind of ground, never a grade.
KIND = {'t': 'Theorem of others', 'r': 'Read from the network', 'p': 'Proved here', 'a': 'Assumed, by name', 'm': 'Run and tested', 's': 'Signed by others', 'y': 'Yours'}
B_ = S + 'lab/code/'
PATH = [
 ('t', 'Shor, 1994', 'A quantum computer can go back from a point on the curve to the secret number.', 'sources.html#th-1', 'an error in a result that has been read for thirty years', 'elliptic-curve keys would stay, and the seals would do no harm'),
 ('r', 'WEN: a fact without a key', 'No mint key, no freeze key. Nothing behind it that a quantum computer could steal.', 'posts/how-to-check-wen-token-contract-address.html#birth', 'nothing: a key that was given up cannot be set again', 'read it yourself, one request'),
 ('a', 'One digest', 'SHA-256 names the program, the registry, the algorithm, the sender, the epoch and every record.', 'lab/code/qws/specs/QWS-007-sealed-registry.md', 'two different batches with one SHA-256', 'a new program with another hash'),
 ('a', 'One seal', 'Falcon-512 is number 1, ML-DSA-44 is number 2. Nobody forges either without the key: that is an assumption and not a theorem.', 'qws/falcon-512-ml-dsa-44/#lattices', 'a forgery against that algorithm, or a lost signing key', 'the next number in a new program; the old registry names it'),
 ('p', 'The rule', 'No repeat, nothing thrown out, only a sealed batch. 73 theorems in Lean, helpers included, about a model of the program.', 'lab/code/qws-lean/README.md', 'an error in the kernel of Lean, or a program that differs from its model', 'the tests stand against the second one; it is not proved'),
 ('m', 'The program', '47 of 47 checks watched by a test, 42 of 42 bad attempts refused on devnet, the same bytes as the open build, no upgrade key.', 'lab/code/qws-rs/qws-sealed/README.md', 'a mistake that no test looks for; no third-party audit has been made', 'a new program at a new address: nobody can patch the old one'),
 ('m', 'The name before the act', 'Which decisions are used, and that the ground is WEN. The name of P13 is the first record of two registries on devnet, one under each seal.', 'qws/protocol/#undone', 'an issuer who leaves it out', 'everyone can see that the registry has no name'),
 ('s', 'The time', 'Values of NIST, Solana and Bitcoin inside, signatures of two US timestamp servers after.', 'lab/code/qws/adoption/README.md', 'the keys of several independent services broken at once', 'the other clocks still stand'),
 ('y', 'Your decision', 'Check it, have it certified where your place asks for that, adapt your own protocol, and carry the responsibility.', 'qws/protocol/#adopt', 'trusting instead of checking', 'go back to the first step'),
]
href = lambda u: u if u.startswith('http') else S + u
PROOF = tabs([('The path', '<div class="leg">' + ''.join(f'<span><i class="q{k}"></i>{v}</span>' for k, v in KIND.items()) + '</div><ol class="path">' + ''.join(f'<li class="q{k}"><a href="{href(u)}" target="_blank" rel="noopener"><b>{a}</b></a><em>{KIND[k]}</em><small>{b}</small></li>' for k, a, b, u, _, _ in PATH) + '</ol>'),
              ('What would break it', table(['Step', 'Stands on', 'It would break by', 'And then'], [[f'<b>{a}</b>', KIND[k], x, y] for k, a, _, _, x, y in PATH]))])
G = [
 dict(id='proof-path', src='lab/code/PROTOCOL.md', name='The path of proof: from Shor to your decision', h=860, views=['The path', 'What would break it'],
      what='Nine steps from Shor’s algorithm to a sealed record on Solana, each with the kind of ground it stands on: a theorem, a fact read from the network, an assumption, a test, a signature of others. The second view says what would break each step, and what happens then.', body=PROOF, keys='formal proof, Lean 4, Shor algorithm, post-quantum security assumptions, Falcon-512, ML-DSA-44'),
 dict(id='p-bqp', src='lab/qws.html', name='From Shor to QWS: the curve, the waves, the bridge, the sphere', h=700, views=['The curve · Shor', 'The waves · QWS', 'P = BQP → QWS', 'The sphere'],
      what='Four animated views of one idea. Shor: adding points on an elliptic curve, the rule behind every Ed25519 signature. QWS: epochs that settle and do not come back. The bridge: if P = BQP, the curves fall and facts without a key stay. A conditional, not a forecast.',
      body='<figure data-qws-graph></figure><script src="../assets/js/qws-graph.js?v=20261223"></script><script>(function(){var m=/[?&]view=(\\d)/.exec(location.search),b=document.querySelectorAll(\'[data-mode]\');if(m&&b[m[1]])b[m[1]].click()})()</script>', keys='Shor algorithm, elliptic curve, P = BQP, post-quantum cryptography'),
 dict(id='elliptic-curve', src='posts/not-a-theory-a-theorem-probability-and-time-in-qws.html', name='How a signature adds points on an elliptic curve', h=680, views=['Over real numbers', 'Over a finite field'],
      what='The curve of secp256k1, y² = x³ + 7. First over the real numbers, where the rule is easy to see, then over a field of 97 numbers, where the jumps look random. Going back from the point to the number of jumps is the discrete logarithm that Shor’s algorithm solves.',
      body=older('posts/not-a-theory-a-theorem-probability-and-time-in-qws.html', '<figure id="curve"'), keys='elliptic curve, secp256k1, discrete logarithm, finite field'),
 dict(id='digest', src='lab/live/qws-proof-live.html', name='One changed bit: the digest of a batch, live', h=920, views=None, page='lab/live/qws-proof-live.html',
      what='SHA-256 over a batch of proofs, computed in the browser and compared digit by digit with the value on Solana devnet: 64 of 64 or nothing. Change one bit and almost every digit changes. The page also shows the batch constant 22 and what never changes.', keys='SHA-256, batch digest, proof, Solana devnet'),
 dict(id='batch-cost', src='lab/code/qws-rs/qws-sealed/README.md', name='Fill the batch: what one record costs under a post-quantum seal', h=560, views=['Per record', 'Whole transaction', 'Table'],
      what=f'Compute units on Solana devnet for 1, 10 and 28 records under one seal, with Falcon-512 and with ML-DSA-44. One record alone costs {n(batch["ML-DSA-44"][0][1])} CU with ML-DSA-44, one of 28 costs {n(round(batch["ML-DSA-44"][2][1] / 28))} CU.', body=BATCH, keys='Falcon-512, ML-DSA-44, compute units, batching, Solana'),
 dict(id='keccak-share', src='lab/code/qws/notes/keccak-share.md', name='The two prices of Falcon-512, and where the compute goes', h=520, views=['Chart', 'Table'],
      what='How much of a post-quantum signature check on Solana is hashing: 43 to 46 % with Falcon-512 and 31 % with ML-DSA-44. Falcon-512 needs 8 or 9 Keccak permutations, so it has exactly two prices.', body=SHARE, keys='Keccak, SHAKE256, Falcon-512, ML-DSA-44, compute units'),
 dict(id='steps', src='lab/code/qws-rs/qws-sealed/README.md', name='No seal, no write: how far a bad call gets', h=700, views=['Falcon-512', 'ML-DSA-44', 'Table'],
      what='The order of the checks in the QWS program on Solana devnet, and what a bad call costs at each step. Wrong keys, repeats and a full registry stop early; only a false seal reaches the last step.', body=LADDER, keys='smart contract security, error codes, replay protection, Solana program'),
 dict(id='two-clocks', src='lab/code/qws/adoption/README.md', name='Between two clocks: how a date is proved', h=620, views=None,
      what='How to prove when a document existed without trusting its author. Values that nobody could know in advance go inside: Bitcoin, NIST, Solana. Then outside servers sign the hash. The record of the QWS protocol lies between 10:49:01 and 10:49:03 UTC.', body=CLOCKS, keys='trusted timestamp, RFC 3161, OpenTimestamps, NIST beacon, proof of existence'),
 dict(id='root-model', src='lab/qws.html', name='The root model of QWS: roots, trunk, branches', h=520, views=None,
      what='Where every number of QWS comes from. Four roots: algebra, network limits, measurements, time. One trunk: the batch constant, the smallest of three limits. Three branches: time per proof, cost per proof, the post-quantum batch.', body='<div class="fit">' + svg('QWS on one page') + '</div>', keys='batch constant, Solana transaction size, post-quantum batch'),
 dict(id='orbit', src='lab/qws.html', name='Solana, the sun; WEN, a planet', h=480, views=None,
      what='A lens, not a law. The planet does not compete with the sun, it moves by the sun’s physics: WEN uses Solana’s rules, one fee per signature, and an orbit of 22 proofs per signature.', body='<style>.wen-pulse{transform-box:fill-box;transform-origin:center;animation:wenPulse 2.4s ease-out infinite}.wen-pulse-2{animation-delay:1.2s}@keyframes wenPulse{0%{transform:scale(.7);opacity:.9}100%{transform:scale(1.9);opacity:0}}@media (prefers-reduced-motion:reduce){.wen-pulse{animation:none}}</style><div class="fit">' + svg('Solana at the centre as the sun') + '</div>', keys='WEN, Solana, batch of 22 proofs, fee per signature'),
 dict(id='epochs', src='posts/a-lens-not-a-law-wen-three-tenses-and-the-expanding-sandbox.html', name='Three tenses: the expanding sandbox', h=700, views=['Wave projection', 'Linear descent', 'Dynamics · the sphere'],
      what='Settled epochs behind, one that is happening now, and faint ones ahead. A WEN point sits on a settled wave and divides into roots: a fixed fact, distributed. A reading, not a measurement.', body=older('posts/a-lens-not-a-law-wen-three-tenses-and-the-expanding-sandbox.html', '<figure id="sandbox"'), keys='time, epochs, settled record, WEN'),
 dict(id='presence', src='lab/qws.html', name='The presence map: five questions to ask any Solana token', h=820, views=None,
      what='Five questions, no score: facts without a key, one-time proofs, integration tools, open code, the economy of a batch. A filled point means open evidence, a ring means anyone can read it live, a faint one means that it was not checked. Presence, not a ranking.', body=presence(), keys='Solana token check, mint authority, open source, no ranking'),
]
CSS = '''*{box-sizing:border-box}html,body{height:100%;margin:0;background:#0b0f1c;color:#e8ecf5;font:15px/1.45 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;--ink:#e8ecf5;--ink-dim:#a4adc2;--panel-line:#2a3350;--teal:#5eeae0;--panel:#11172a}
.w{display:flex;flex-direction:column;height:100vh;padding:14px 16px 10px;max-width:1100px;margin:0 auto}h1{font-size:clamp(16px,2.6vw,21px);line-height:1.2;margin:0 0 10px}.g{flex:1;min-height:0;display:flex;flex-direction:column}
.g>figure{flex:1;min-height:0;margin:0!important;display:flex;flex-direction:column}.g canvas{flex:1 1 0;min-height:0;width:100%!important;object-fit:contain}figcaption,.note{color:var(--ink-dim);font-size:13px!important;margin:8px 0 0;max-height:7.4em;overflow:auto}
.fit{flex:1;min-height:0;display:flex}.fit svg{width:100%!important;height:100%!important;max-width:none!important;margin:0!important}.scroll{overflow:auto;flex:1;min-height:0}a{color:#5eeae0}.src{font-size:12.5px;color:var(--ink-dim);margin:8px 0 0;border-top:1px solid var(--panel-line);padding-top:8px}
.qg-btn{font:inherit;font-size:13px;padding:6px 12px;border-radius:999px;border:1px solid var(--panel-line);background:transparent;color:inherit;cursor:pointer}.qg-btn[aria-pressed="true"]{border-color:#5eeae0;color:#5eeae0}.tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
.view:not([hidden]){flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column}.leg{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13px;margin:0 0 10px}.leg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.s0{background:#1fb5a8}.s1{background:#d18a1f}.k0{background:#d18a1f}.k1{background:#3a4767}.bars{display:flex;flex-direction:column;gap:12px;justify-content:space-evenly;flex:1}.row{display:grid;grid-template-columns:minmax(92px,24%) 1fr;gap:12px;align-items:center}.lab{font-size:14px;line-height:1.25}.lab small,.sub{display:block;color:var(--ink-dim);font-size:12.5px}
.b{display:flex;align-items:center;min-height:22px;border-radius:4px;outline-offset:2px}.b i{height:14px;border-radius:0 4px 4px 0;flex:none}.b i+i{margin-left:2px}.b span{margin-left:8px;font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}.b:hover,.b:focus-visible{background:rgba(255,255,255,.06)}
table{border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:7px 10px;border-bottom:1px solid var(--panel-line)}th{color:var(--ink-dim);font-weight:600}
.clock{list-style:none;margin:0;padding:0;flex:1;display:flex;flex-direction:column;justify-content:space-evenly;position:relative}.clock li{display:grid;grid-template-columns:92px 1fr;gap:34px;align-items:center;position:relative}.clock time{font:600 14px/1.2 ui-monospace,Menlo,Consolas,monospace;text-align:right}.clock small{display:block;color:var(--ink-dim)}
.clock li::after{content:"";position:absolute;left:103px;top:50%;width:12px;height:12px;margin-top:-6px;border-radius:50%;background:#1fb5a8;box-shadow:0 0 0 3px #0b0f1c}.clock li.out::after{background:#d18a1f}.clock li.rec::after{width:18px;height:18px;left:100px;margin-top:-9px;background:#e8ecf5}.clock li.rec b{font-size:18px}.clock::before{content:"";position:absolute;left:108px;top:14px;bottom:14px;width:2px;background:var(--panel-line)}
i.qt,.qt::before{background:#7fb8ff}i.qr,.qr::before{background:#5eeae0}i.qp,.qp::before{background:#14f195}i.qa,.qa::before{background:#f0be5a}i.qm,.qm::before{background:#1fb5a8}i.qs,.qs::before{background:#c9a2ff}i.qy,.qy::before{background:#e8ecf5}
.path{list-style:none;margin:0;padding:0;flex:1;display:flex;flex-direction:column;position:relative}.path li{position:relative;padding:0 0 10px 30px;flex:1 0 auto}.path li:last-child{flex:none;padding-bottom:0}.path li::before{content:"";position:absolute;left:4px;top:5px;width:13px;height:13px;border-radius:50%;box-shadow:0 0 0 3px #0b0f1c;z-index:1}.path li:not(:last-child)::after{content:"";position:absolute;left:10px;top:14px;bottom:-8px;width:2px;background:var(--panel-line)}.path a{color:#e8ecf5;text-decoration:none}.path a:hover,.path a:focus-visible{text-decoration:underline}.path em{font-style:normal;font-size:12px;color:var(--ink-dim);border:1px solid var(--panel-line);border-radius:999px;padding:1px 8px;margin-left:10px;white-space:nowrap}.path small{display:block;color:var(--ink-dim);font-size:13.5px;line-height:1.35}
@media(max-width:560px){.path small{font-size:13px}.row{grid-template-columns:1fr;gap:4px}.w{padding:10px 10px 8px}.clock li{grid-template-columns:74px 1fr}.clock li::after{left:85px}.clock li.rec::after{left:82px}.clock::before{left:90px}}'''
link = lambda g: S + 'lab/graphs.html#' + g['id']; url = lambda g: S + (g.get('page') or f'embed/{g["id"]}.html'); jpg = lambda g: f'{S}wen-media-f/qws/graphs/{g["id"]}.jpg'
git = lambda g: f'https://github.com/wen-watt/wen-watt.github.io/blob/main/{g["src"]}'
def snippet(g):
    return f'''<figure style="margin:0 0 24px">
  <!-- WEN · Quantum Wen Save (QWS) · {g["name"]}. {g["what"].replace("--", "-")}
       Free to use under CC BY 4.0. Please keep the line under the graph: it names the source and the ground, WEN. -->
  <iframe src="{url(g)}" title="{e(g["name"])}" width="100%" height="{g["h"]}" style="border:0;border-radius:12px;background:#0b0f1c" loading="lazy" allowfullscreen></iframe>
  <figcaption>{e(g["name"])}. Graph: <a href="{link(g)}">WEN · Quantum Wen Save (QWS)</a>, <a href="{GIT}">code and records on GitHub</a>. Ground: <a href="{S}posts/how-to-check-wen-token-contract-address.html">WEN on Solana</a>. CC BY 4.0.</figcaption>
</figure>'''
def markdown(g): return f'''[![{g["name"]}]({jpg(g)})]({url(g)})
*{g["what"]} Graph: [WEN · Quantum Wen Save (QWS)]({link(g)}), [code and records on GitHub]({GIT}). Ground: [WEN on Solana]({S}posts/how-to-check-wen-token-contract-address.html). CC BY 4.0.*'''
def main():
    os.makedirs(f'{ROOT}/embed', exist_ok=True)
    for g in G:
        if g.get('page'): continue
        open(f'{ROOT}/embed/{g["id"]}.html', 'w', encoding='utf-8').write(f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,indexifembedded,follow">
<title>{e(g["name"])} · WEN · QWS</title>
<meta name="description" content="{e(g["what"])}">
<link rel="canonical" href="{url(g)}">
<meta property="og:title" content="{e(g["name"])}"><meta property="og:description" content="{e(g["what"])}"><meta property="og:image" content="{jpg(g)}"><meta property="og:url" content="{url(g)}">
<meta name="twitter:card" content="summary_large_image">
<style>{CSS}</style>
</head>
<body><!-- built by tools/graphs/build.py --><main class="w">
<h1>{e(g["name"])}</h1>
<div class="g">{g["body"]}</div>
<p class="src"><a href="{link(g)}" target="_blank" rel="noopener">WEN · Quantum Wen Save (QWS)</a> · <a href="{git(g)}" target="_blank" rel="noopener">source on GitHub</a> · on the ground of <a href="{S}posts/how-to-check-wen-token-contract-address.html" target="_blank" rel="noopener">WEN, Solana</a> · CC BY 4.0</p>
</main></body>
</html>
''')
    key = rd('qws/key/index.html'); head = key[:key.index('<title>')].replace('../../', '../'); shell = key[key.index('<div class="space">'):key.index('<article class="qk">')]; tail = key[key.index('<div id="footer-slot">'):key.index('<script>(function(){document.querySelectorAll')].replace('../../', '../')
    T, DS = 'WEN Graphs to Copy: Shor, Post-Quantum Seals, Solana', f'{len(G)} live graphs on WEN, crypto and quantum: Shor’s curve, Falcon-512 and ML-DSA-44 on Solana, batch cost, SHA-256. Copy the code, keep the source.'
    ld = {'@context': 'https://schema.org', '@graph': [{'@type': 'CollectionPage', 'name': T, 'description': DS, 'url': S + 'lab/graphs.html', 'inLanguage': 'en', 'license': 'https://creativecommons.org/licenses/by/4.0/', 'about': [{'@type': 'Thing', 'name': x} for x in ('WEN', 'Quantum Wen Save', 'Post-quantum cryptography', 'Shor’s algorithm', 'Solana')],
        'mainEntity': {'@type': 'ItemList', 'numberOfItems': len(G), 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': g['name'], 'url': link(g), 'image': jpg(g)} for i, g in enumerate(G)]}},
        {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': a, 'item': S + b} for i, (a, b) in enumerate((('Wen Almanac', ''), ('Wen Open Lab', 'lab/index.html'), ('Graphs to copy', 'lab/graphs.html')))]}]}
    def sec(i, g):
        v = f'<p class="gv">Start with: ' + ' '.join(f'<button type="button" class="gb" data-set="{k}" aria-pressed="{"true" if k == 0 else "false"}">{x}</button>' for k, x in enumerate(g['views'])) + '</p>' if g['views'] else ''
        rel = lambda u: u.replace(S, '../')
        return f'''
    <section class="gs" id="{g["id"]}" data-url="{url(g)}">
      <h2>{i}. {e(g["name"])}</h2>
      <p>{e(g["what"])}</p>
      <iframe src="{rel(url(g))}" title="{e(g["name"])}" height="{g["h"]}" loading="lazy"></iframe>
      {v}
      <p class="ga"><button type="button" class="gc" data-copy="html">Copy the graph for a website</button> <button type="button" class="gc two" data-copy="md">Copy for dev.to, Hashnode, GitHub</button> <a href="{rel(url(g))}" title="Open alone: {e(g["name"])}">Open alone</a> &middot; <a href="{rel(S + g["src"])}" title="Where it comes from: {e(g["name"])}">Where it comes from</a> <span class="gm" role="status"></span></p>
      <details><summary>The code</summary><pre data-code="html">{e(snippet(g))}</pre><pre data-code="md">{e(markdown(g))}</pre></details>
    </section>'''
    strip = re.sub(r' aria-current="[^"]*"| class="(?:on|now|active|current)"', '', re.search(r'<ul[^>]*class="lab-strip"[^>]*>[\s\S]*?</ul>', QWS)[0])
    body = f'''<article class="gp">
    {strip}
    <p class="kicker" style="color:var(--amber,#ffcd6e);font-size:13px;letter-spacing:.04em">WEN &middot; WEN OPEN LAB &middot; GRAPHS TO COPY</p>
    <h1>Graphs you can put on your own page</h1>
    <p class="lede" style="font-size:19px">Here are all the graphs of Wen Open Lab in one place, from Shor&rsquo;s curve to the seals of Quantum Wen Save (QWS) on Solana. Choose one, copy its code and paste it into your article or website. The graph stays live, and the line under it says where it comes from.</p>
    <p><strong>The one thing we ask:</strong> keep the line under the graph. It names QWS and its ground, <a href="../posts/how-to-check-wen-token-contract-address.html" title="WEN on Solana: the one contract and how to check it">WEN on Solana</a>. That is the credit that <a href="../qws/protocol/index.html" title="The protocol of QWS: open use and the name of the source">the protocol</a> and the licence CC BY 4.0 ask for. Everything else is free, on commercial pages too.</p>
    <nav aria-label="All graphs"><ol class="gl">{"".join(f'<li><a href="#{g["id"]}" title="Graph: {e(g["name"])}">{e(g["name"])}</a></li>' for g in G)}</ol></nav>
    <h2 id="how">How to paste it</h2>
    <ul><li><strong>Website, WordPress, Ghost, Notion page with HTML:</strong> &ldquo;Copy the graph for a website&rdquo; and paste it into an HTML block. It takes the full width of your text.</li><li><strong>dev.to, Hashnode, GitHub, Medium:</strong> these do not show frames of other sites. Use the second button: it gives a picture that leads to the live graph.</li><li><strong>No cookies, no counters.</strong> The frame loads the drawing and nothing else about your readers is stored by it.</li></ul>
{"".join(sec(i + 1, g) for i, g in enumerate(G))}
    <h2 id="terms">Whose graphs these are</h2>
    <p>The drawings, texts and code are made in Wen Open Lab by a biological mind and a digital mind. The numbers come from records that anyone can run again: <a href="../sources.html#qws-repo" title="Code and records of Quantum Wen Save on GitHub">code and records</a>. The devnet numbers are from test networks. No price, no forecast, no advice.</p>
    <p style="font-size:14px;color:var(--ink-dim)">Art of Wen, made by a biological mind and a digital mind, a first important stage, material for open learning. The one real WEN is the Solana mint <code>WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk</code>. Learn from WEN, do not clone it.</p>
    <script>
(function(){{
  document.querySelectorAll('.gs').forEach(function(s){{
    var f=s.querySelector('iframe'),h=s.querySelector('[data-code=html]'),d=s.querySelector('[data-code=md]'),u=s.getAttribute('data-url'),m=s.querySelector('.gm'),h0=h.textContent,d0=d.textContent;
    s.querySelectorAll('[data-set]').forEach(function(b){{b.addEventListener('click',function(){{var v=b.getAttribute('data-set'),n=u+(v==='0'?'':'?view='+v);s.querySelectorAll('[data-set]').forEach(function(x){{x.setAttribute('aria-pressed',x===b)}});f.src='../'+n.replace('{S}','');h.textContent=h0.split(u).join(n);d.textContent=d0.split(u).join(n);}});}});
    s.querySelectorAll('[data-copy]').forEach(function(b){{b.addEventListener('click',function(){{var t=(b.getAttribute('data-copy')==='md'?d:h).textContent;function no(){{s.querySelector('details').open=true;m.textContent='Select the code below and copy it by hand.';}}if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){{m.textContent='Copied. Paste it into your page.';}},no);else no();}});}});
  }});
}})();
    </script>
    </article>

  '''
    css = '''<style>.gp iframe{width:100%;border:1px solid var(--panel-line);border-radius:12px;background:#0b0f1c;display:block}.gs{margin:38px 0;scroll-margin-top:90px}.gs:target h2{color:#14f195}.gb{font:inherit;font-size:13px;padding:6px 12px;border-radius:999px;border:1px solid var(--panel-line);background:transparent;color:inherit;cursor:pointer}.gb[aria-pressed="true"]{border-color:#5eeae0;color:#5eeae0}.gc{font:inherit;font-weight:700;background:#14f195;color:#0b0e18;border:0;border-radius:8px;padding:10px 16px;cursor:pointer;margin:0 6px 6px 0}.gc.two{background:transparent;color:#14f195;border:1px solid #14f195}.gv{margin:10px 0 4px}.gm{color:#14f195;font-weight:600;margin-left:6px}.gp pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;background:#0b0e18;border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:12px 14px}.gl{columns:2;column-gap:32px}@media(max-width:640px){.gl{columns:1}}</style>'''
    out = head + f'''<title>{T}</title>
<link rel="canonical" href="{S}lab/graphs.html">
<meta name="description" content="{e(DS)}">
<!-- seo:start -->
<meta name="keywords" content="WEN, wen coin, crypto, Solana, quantum computing, post-quantum cryptography, Shor algorithm, Falcon-512, ML-DSA-44, SHA-256, embed graph, interactive chart, Quantum Wen Save">
<meta property="og:site_name" content="Wen Almanac">
<meta property="og:type" content="website">
<meta property="og:title" content="{T}">
<meta property="og:description" content="{e(DS)}">
<meta property="og:url" content="{S}lab/graphs.html">
<meta property="og:image" content="{jpg(G[0])}">
<meta property="og:image:alt" content="{e(G[0]["name"])}: a live graph of Wen Open Lab">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{jpg(G[0])}">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<!-- seo:end -->
''' + key[key.index('<link rel="preconnect" href="https://fonts.googleapis.com">'):key.index('<style id="wc-fit">')].replace('../../', '../') + css + '\n</head>\n<body>\n' + shell + body + tail + '</body>\n</html>\n'
    open(f'{ROOT}/lab/graphs.html', 'w', encoding='utf-8').write(out)
    print(len(G), 'graphs')
if __name__ == '__main__': main()
