#!/usr/bin/env python3
"""Browser test for compare-wen.html with a mocked Solana RPC (needs Playwright for Python).
Run from the repository root:  python3 -m http.server 8790 &   then   python3 tools/compare/compare-wen.e2e.py
Checks: SPL and Token-2022 mints are read and compared, powers are flagged, a hostile token name is shown as text,
wallets and token accounts are refused, bad input sends no request, only getAccountInfo is used, the kind of a key and the upgrade key of a program are read right, every row has a source, ?mint= repeats, mobile fits. Apache-2.0."""
import asyncio, base64, json, os, re, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8790/'
SPL = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'; T22 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'
WEN = 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk'; BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'; PY = '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo'
WALLET = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM'; TACC = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU'
def mint(owner, info, prog): return {'context': {'slot': 470000000}, 'value': {'owner': owner, 'executable': False, 'lamports': 1, 'data': {'program': prog, 'parsed': {'type': 'mint', 'info': info}, 'space': 82}}}
DATA = {
 WEN: mint(SPL, {'decimals': 5, 'supply': '99999987327845760', 'mintAuthority': None, 'freezeAuthority': None, 'isInitialized': True}, 'spl-token'),
 BONK: mint(SPL, {'decimals': 5, 'supply': '8848800000000000000', 'mintAuthority': None, 'freezeAuthority': None, 'isInitialized': True}, 'spl-token'),
 PY: mint(T22, {'decimals': 6, 'supply': '500000000000', 'mintAuthority': 'Auth1111111111111111111111111111111111111', 'freezeAuthority': 'Frz11111111111111111111111111111111111111', 'isInitialized': True,
   'extensions': [{'extension': 'permanentDelegate', 'state': {'delegate': 'Dlg11111111111111111111111111111111111111'}},
     {'extension': 'transferFeeConfig', 'state': {'transferFeeConfigAuthority': 'Fee11111111111111111111111111111111111111', 'newerTransferFee': {'epoch': 1, 'maximumFee': 0, 'transferFeeBasisPoints': 0}}},
     {'extension': 'transferHook', 'state': {'authority': 'Hk111111111111111111111111111111111111111', 'programId': 'HkP11111111111111111111111111111111111111'}},
     {'extension': 'tokenMetadata', 'state': {'updateAuthority': 'Up111111111111111111111111111111111111111', 'name': '<img src=x onerror="window.__xss++">', 'symbol': 'PYUSD'}}]}, 'spl-token-2022'),
 'wns1gDLt8fgLcGhWi5MqAqgXpwEP1JftKE9eZnXS1HM': {'context': {'slot': 470000001}, 'value': {'owner': 'BPFLoaderUpgradeab1e11111111111111111111111', 'executable': True, 'lamports': 1, 'data': {'program': 'bpf-upgradeable-loader', 'parsed': {'type': 'program', 'info': {'programData': 'PD11111111111111111111111111111111111111111'}}, 'space': 36}}},
 'diste3nXmK7ddDTs1zb6uday6j4etCa9RChD8fJ1xay': {'context': {'slot': 470000002}, 'value': {'owner': 'BPFLoaderUpgradeab1e11111111111111111111111', 'executable': True, 'lamports': 1, 'data': {'program': 'bpf-upgradeable-loader', 'parsed': {'type': 'program', 'info': {'programData': 'PD21111111111111111111111111111111111111111'}}, 'space': 36}}},
 WALLET: {'context': {'slot': 1}, 'value': {'owner': '11111111111111111111111111111111', 'executable': False, 'lamports': 5, 'data': ['', 'base64']}},
 TACC: {'context': {'slot': 1}, 'value': {'owner': SPL, 'executable': False, 'lamports': 5, 'data': {'program': 'spl-token', 'parsed': {'type': 'account', 'info': {}}, 'space': 165}}},
}
LOADER = 'BPFLoaderUpgradeab1e11111111111111111111111'; REAL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tokens-record.json')))
def prog(pd): return {'context': {'slot': 470000003}, 'value': {'owner': LOADER, 'executable': True, 'lamports': 1, 'data': {'program': 'bpf-upgradeable-loader', 'parsed': {'type': 'program', 'info': {'programData': pd}}, 'space': 36}}}
def code(key): b = b'\3\0\0\0' + (419472000).to_bytes(8, 'little') + (b'\1' + key if key else b'\0' + bytes(32)); return {'context': {'slot': 470000003}, 'value': {'owner': LOADER, 'executable': False, 'lamports': 1, 'data': [base64.b64encode(b).decode(), 'base64']}}
def b58d(s):
    n = 0
    for c in s: n = n * 58 + '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'.index(c)
    return n.to_bytes(32, 'big')
UP = REAL['programs']['Token-2022']['upgradeKey']['address']; WUP = REAL['programs']['WNS']['upgradeKey']['address']
DATA[SPL] = prog('PDSPL'); DATA['PDSPL'] = code(None); DATA[T22] = prog('PDT22'); DATA['PDT22'] = code(b58d(UP)); DATA['HkP11111111111111111111111111111111111111'] = prog('PDHOOK'); DATA['PDHOOK'] = code(b58d(WUP))
DATA['Frz11111111111111111111111111111111111111'] = {'context': {'slot': 1}, 'value': {'owner': SPL, 'executable': False, 'lamports': 5, 'data': {'program': 'spl-token', 'parsed': {'type': 'multisig', 'info': {'numRequiredSigners': 2, 'numValidSigners': 4, 'signers': []}}, 'space': 355}}}
DATA['7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr'] = DATA[BONK]; DATA['JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'] = DATA[BONK]; DATA['EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm'] = DATA[BONK]; DATA['J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn'] = DATA[BONK]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome') if __import__('os').path.exists('/usr/bin/google-chrome') else await p.chromium.launch(); n = 0; fail = 0; methods = []
        def ck(name, ok, extra=''):
            nonlocal n, fail; n += 1; fail += (not ok); print(('ok ' if ok else 'FAIL ') + name + (' · ' + extra if extra else ''))
        hosts = []; down = set(); limit = {}
        async def route(r):
            host = r.request.url.split('/')[2]; hosts.append(host)
            if host in down: await r.fulfill(status=403, body='forbidden'); return
            if host in limit and limit[host] <= 0: await r.fulfill(status=429, body='too many requests'); return
            if host in limit: limit[host] -= 1
            body = json.loads(r.request.post_data); methods.append(body['method'])
            await r.fulfill(json={'jsonrpc': '2.0', 'id': 1, 'result': DATA.get(body['params'][0], {'context': {'slot': 1}, 'value': None})})
        IQW = {'wen': {'id': 'wen', 'title': 'Wen', 'updated': '2026-10-20T09:35:29.963Z', 'metadata': [{'id': 'website', 'value': 'https://wenwencoin.com/'}]},
               'bonk': {'id': 'bonk', 'title': 'Bonk', 'updated': '2026-09-01T00:00:00Z', 'metadata': [{'id': 'contract_url', 'value': 'https://solscan.io/token/' + BONK}]},
               'jupiter': {'id': 'jupiter', 'title': 'Jupiter', 'updated': '2026-07-01T00:00:00Z', 'metadata': [{'id': 'contract_url', 'value': 'https://solscan.io/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'}]},
               'dogwifhat-wif': {'id': 'dogwifhat-wif', 'title': 'Dogwifhat (WIF)', 'updated': '2026-06-01T00:00:00Z', 'metadata': []},
               'jito': {'id': 'jito', 'title': 'Jito', 'updated': '2026-06-01T00:00:00Z', 'metadata': [{'id': 'contract_url', 'value': 'https://solscan.io/token/jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL'}]},
               'popcat': {'id': 'popcat', 'title': 'Popcat', 'updated': '2026-08-01T00:00:00Z', 'metadata': []}}
        iq_state = {'down': False}; iq_q = []
        async def iq_route(r):
            if iq_state['down']: await r.abort(); return
            H = {'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS'}
            if r.request.method == 'OPTIONS': await r.fulfill(status=204, headers=H); return
            body = json.loads(r.request.post_data); v = body.get('variables') or {}; iq_q.append(v)
            if 'search' in body['query']:
                sug = [{'id': 'jupiter', 'title': 'Jupiter'}] if v.get('q') == 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN' else []
                await r.fulfill(json={'data': {'search': {'suggestions': sug}}}, headers=H); return
            await r.fulfill(json={'data': {'wiki': IQW.get(v.get('id'))}}, headers=H)
        ctx = await b.new_context(viewport={'width': 1200, 'height': 1600}); await ctx.add_init_script('window.__xss=0')
        await ctx.route('https://api.iq.wiki/**', iq_route)
        for h in ['https://solana-rpc.publicnode.com', 'https://solana.drpc.org', 'https://api.mainnet-beta.solana.com']:
            await ctx.route(h, route); await ctx.route(h + '/**', route)
        pg = await ctx.new_page(); await pg.goto(BASE + 'compare-wen.html'); await pg.wait_for_timeout(600)
        await pg.click(f'button.cw-preset[data-mint="{BONK}"]'); await pg.wait_for_timeout(1000)
        t = await pg.inner_text('#cw-result')
        ck('preset BONK compared, names on cards', 'SPL Token (original)' in t and 'BONK' in t and 'WEN' in t)
        ck('both: no active keys', await pg.locator('.cw-card-s.none').count() == 2)
        lg = await pg.inner_text('#cw-log')
        ck('WNS program checked live', 'WNS program on mainnet: live on mainnet, executable' in lg)
        ck('royalty transfer hook program checked live', 'Royalties through a transfer hook: live on mainnet, executable' in lg)
        ck('20 almanac facts listed next to the token', await pg.locator('table.cw-rec tbody tr').count() == 20 and await pg.locator('table.cw-rec td.cw-none').count() == 20)
        ck('live badge on almanac rows', await pg.locator('.cw-st.live').count() == 2)
        await pg.locator('button.cw-q').first.click()
        ck('What it means opens an explanation with a picture story', await pg.locator('tr.cw-explain:not([hidden]) a[href^="image-story/"]').count() == 1)
        ck('static list of 20 facts for readers and search engines', await pg.locator('ol.cw-list li').count() == 20)
        kt = await pg.inner_text('table.cw-keyt'); rows = pg.locator('table.cw-keyt tbody tr')
        ck('keys: ten rows, each with a source', await rows.count() == 10 and await pg.locator('table.cw-keyt tbody th .cw-src a').count() >= 10)
        ck('keys: no key on both tokens, and no upgrade key on the program under them', kt.count('Read live now.') == 2 and kt.count('SPL Token: no upgrade key') == 2)
        ck('keys: open evidence is named for WEN, the other token is not judged', kt.count('Not checked here') == 6 and 'no third-party audit has been made' in kt)
        ck('the curve check agrees with the record read on GitHub', await pg.evaluate('(r)=>r.every(([k,v])=>window.__compareWen.onCurve(k)===v)', [[k['address'], k['kind'] == 'Ed25519 key'] for t in REAL['tokens'].values() for k in t['keys'].values() if k['kind'] != 'multisig of the token program'] + [[UP, False], [WUP, True]]))
        src = open('sources.html', encoding='utf8').read(); ids = set(re.findall(r'id="([^"]+)"', src)); hrefs = await pg.evaluate("[...document.querySelectorAll('#cw-result a, #keys a, ol.cw-list a')].map(a=>a.getAttribute('href'))")
        ck('every link to a source card leads to a card', len([h for h in hrefs if h.startswith('sources.html#')]) > 60 and not [h for h in hrefs if h.startswith('sources.html#') and h[13:] not in ids], str([h for h in hrefs if h.startswith('sources.html#') and h[13:] not in ids][:4]))
        ck('every row of the 14 properties has a source', await pg.locator('table.cw-table tr.cw-explain a[href^="sources.html#"]').count() == 14)
        ck('three static tables: nine tokens, eleven places, thirteen programs and tools', [await pg.locator(f'#{i} tbody tr').count() for i in ('cw-t-tokens', 'cw-t-eco', 'cw-t-prog')] == [9, 11, 13])
        iqt = await pg.inner_text('table.cw-iq')
        ck('IQ.wiki: WEN page found, linked through sources', 'Page found: Wen' in iqt and await pg.locator('table.cw-iq a[href="sources.html#off-10"]').count() == 1)
        ax = pg.locator('table.cw-ax tbody tr')
        ck('five QWS axes plus "one number?" row', await ax.count() == 6)
        axt = await pg.inner_text('table.cw-ax')
        ck('axis 1 read live for both: revoked, no key', axt.count('Read live now: mint and freeze authority revoked, no other key') == 2)
        ck('axes 2-4: open evidence for WEN, "not checked here" for the other token', await pg.locator('table.cw-ax .ax-open').count() == 3 and await pg.locator('table.cw-ax .ax-none').count() == 3)
        ck('economy axis read live: no token fee, fixed network fee; B = 22 for WEN only', axt.count('no token fee on transfers') == 2 and axt.count('B = 22') == 1)
        ck('each axis links into QWS, and the definitions link follows', await pg.locator('table.cw-ax a[href^="lab/qws.html#"]').count() == 5 and await pg.locator('.cw-presence a[href="lab/qws.html#pbqp2-batch-world"]').count() == 1)
        ck('no score anywhere in the axes table', not any(x in axt for x in ['0.9', '0.1', 'score:', ' points', 'rank']))
        ck('IQ.wiki: BONK page found by its mint address', 'Page found: Bonk' in iqt and 'lists this mint address' in iqt)
        await pg.click('button.cw-preset[data-mint="JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN"]'); await pg.wait_for_timeout(1000)
        ck('IQ.wiki: JUP found as page "jupiter" by its mint address', 'Page found: Jupiter' in await pg.inner_text('table.cw-iq'))
        await pg.fill('#cw-mint', 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'); await pg.click('#cw-run'); await pg.wait_for_timeout(1000)
        ck('IQ.wiki: pasted address with no name → found through search by address', 'Page found: Jupiter' in await pg.inner_text('table.cw-iq') and await pg.locator('table.cw-iq a[href="https://iq.wiki/wiki/jupiter"]').count() == 1)
        await pg.click('button.cw-preset[data-mint="EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm"]'); await pg.wait_for_timeout(1000)
        iqt = await pg.inner_text('table.cw-iq')
        ck('IQ.wiki: WIF from the hand-checked record, honest note', 'Page found: Dogwifhat (WIF)' in iqt and 'Matched by hand in the Wen Almanac record' in iqt)
        await pg.click('button.cw-preset[data-mint="J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn"]'); await pg.wait_for_timeout(1000)
        iqt = await pg.inner_text('table.cw-iq')
        ck('IQ.wiki: JitoSOL → Jito shown as related, not as the token', 'Related page: Jito' in iqt and 'not JitoSOL' in iqt)
        await pg.click('button.cw-preset[data-mint="7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr"]'); await pg.wait_for_timeout(1000)
        iqt = await pg.inner_text('table.cw-iq')
        ck('IQ.wiki: POPCAT from the hand-checked record (26.11), honest note', 'Page found: Popcat' in iqt and 'Matched by hand in the Wen Almanac record' in iqt)
        await pg.fill('#cw-mint', PY); await pg.click('#cw-run'); await pg.wait_for_timeout(1000)
        t = await pg.inner_text('#cw-result')
        ck('Token-2022 read', 'Token-2022' in t)
        ck('Token-2022 with live keys: axis 1 shows the keys, not a score', 'Read live now: a key is present (mint, freeze' in await pg.inner_text('table.cw-ax'))
        ck('IQ.wiki: new address clears the old name; no page → neutral wording', 'No page found' in t and 'says nothing about the token itself' in t and 'try the search on IQ.wiki yourself' in t and await pg.input_value('#cw-name') == '')
        iq_state['down'] = True; await pg.click('#cw-run'); await pg.wait_for_timeout(1200)
        t = await pg.inner_text('#cw-result')
        ck('IQ.wiki down: comparison still shown, honest message', 'Could not be checked from this browser' in t and 'Token-2022' in t)
        iq_state['down'] = False
        kt = await pg.inner_text('table.cw-keyt')
        ck('keys of a Token-2022 mint: a multisig is named with its numbers', 'Multisig, 2 of 4' in kt)
        ck('the program under it has an upgrade key, and it is an address of a program', 'Token-2022: upgrade key: ' + UP[:4] in kt and 'An address of a program. It can replace the program.' in kt)
        ck('the program of the hook has an upgrade key, and it is one Ed25519 key', 'upgrade key: ' + WUP[:4] in kt and 'One Ed25519 key. It can replace the program.' in kt)
        ck('permanent delegate flagged', 'ANY holder' in t)
        ck('transfer hook authority shown', 'Can be changed by' in t)
        ck('0% fee with its authority shown', '0% per transfer' in t and 'Fee can be changed' in t)
        ck('five active keys counted', '5 keys can still act' in t)
        ck('differing rows tinted', await pg.locator('tr.diff').count() >= 6)
        ck('hostile token name stays text', await pg.evaluate('window.__xss') == 0 and await pg.locator('#cw-result img').count() == 0)
        for addr, txt, name in [(WALLET, 'Not a token mint', 'wallet refused'), (TACC, 'token account, not a mint', 'token account refused'),
                                ('1111111111111111111111111111111111111111111', 'No account at this address', 'missing account explained')]:
            await pg.fill('#cw-mint', addr); await pg.click('#cw-run')
            try:  # wait for the answer itself, not for a fixed half second: a slow runner once missed it (2026-12-29)
                await pg.wait_for_function('t => (document.querySelector("#cw-log") || {innerText: ""}).innerText.includes(t)', arg=txt, timeout=8000)
            except Exception:
                pass
            ck(name, txt in await pg.inner_text('#cw-log'))
        before = len(methods); await pg.fill('#cw-mint', 'hello'); await pg.click('#cw-run'); await pg.wait_for_timeout(300)
        ck('bad input refused with no request', 'not a Solana address' in await pg.inner_text('#cw-log') and len(methods) == before)
        ck('only getAccountInfo is used', set(methods) == {'getAccountInfo'}, str(set(methods)))
        limit['solana-rpc.publicnode.com'] = 1; hosts.clear()
        await pg.fill('#cw-mint', BONK); await pg.click('#cw-run'); await pg.wait_for_timeout(900)
        lg = await pg.inner_text('#cw-log')
        ck('node answers WEN, then rate-limits: the next node still reads the second mint', 'HTTP 429' in lg and 'dRPC answered' in lg and 'BONK' in await pg.inner_text('#cw-result'), str(hosts))
        limit.clear()
        down.add('solana-rpc.publicnode.com'); hosts.clear()
        await pg.fill('#cw-mint', BONK); await pg.click('#cw-run'); await pg.wait_for_timeout(800)
        lg = await pg.inner_text('#cw-log')
        ck('first node down: falls back to the next', 'dRPC answered' in lg and 'BONK' in await pg.inner_text('#cw-result'), str(hosts))
        down.update(['solana.drpc.org', 'api.mainnet-beta.solana.com'])
        await pg.click('#cw-run'); await pg.wait_for_timeout(800)
        ck('all nodes down: clear message', 'No RPC answered' in await pg.inner_text('#cw-log'))
        down.clear()
        p2 = await ctx.new_page(); await p2.goto(BASE + 'compare-wen.html?mint=' + PY); await p2.wait_for_timeout(900)
        ck('?mint= repeats the check', 'Token-2022' in await p2.inner_text('#cw-result'))
        m = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True); await m.route('https://solana-rpc.publicnode.com', route); await m.route('https://api.iq.wiki/**', iq_route)
        mp = await m.new_page(); await mp.goto(BASE + 'compare-wen.html?mint=' + BONK); await mp.wait_for_timeout(1200)
        ck('mobile: no horizontal overflow', await mp.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'))
        print(f'{n - fail}/{n} checks passed'); await b.close(); sys.exit(1 if fail else 0)
asyncio.run(main())
