// The graphs that others may put on their pages: every frame, picture and source exists, and the line with the source and the ground is in every code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../../../', import.meta.url), S = 'https://wen-watt.github.io/', page = new URL('lab/graphs.html', root), here = existsSync(fileURLToPath(page));
const un = (t) => t.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
test('every graph to copy names its source and WEN, and leads to files that exist', (t) => {
  if (!here) return t.skip('the page lives in the main repository');
  const html = readFileSync(page, 'utf8'), sections = html.split('<section class="gs"').slice(1); assert.ok(sections.length >= 11);
  for (const s of sections) {
    const id = s.match(/id="([^"]+)"/)[1], [web, md] = [...s.matchAll(/<pre data-code="(?:html|md)">([\s\S]*?)<\/pre>/g)].map((m) => un(m[1]));
    for (const code of [web, md]) { assert.ok(code.includes(`${S}lab/graphs.html#${id}`), id); assert.ok(code.includes('Quantum Wen Save (QWS)') && code.includes('https://github.com/wen-watt/qws') && code.includes('WEN on Solana') && code.includes('CC BY 4.0'), id);
      for (const [u] of code.matchAll(/https:\/\/wen-watt\.github\.io\/[^"')\s#]+/g)) assert.ok(existsSync(fileURLToPath(new URL(u.slice(S.length).split('?')[0], root))), u); }
    assert.match(web, /<iframe [^>]*title="[^"]{10,}"[^>]*loading="lazy"/); assert.match(web, /<!--[\s\S]{120,}-->/);
  }
  for (const f of readdirSync(new URL('embed/', root))) { const x = readFileSync(new URL(`embed/${f}`, root), 'utf8'); assert.ok(x.includes('noindex,indexifembedded,follow') && x.includes('class="src"') && x.includes('CC BY 4.0'), f); assert.ok(!/(?:href|src)="#|href="(?!http)[^"]/.test(x.replace(/src="\.\.\/assets[^"]*"/g, '')), `${f}: a link that would point nowhere on another site`); }
});

test('the invitation: three lines to copy, both names in them, the limits at the door, and a way in from every page', (t) => {
  if (!here) return t.skip('the page lives in the main repository');
  const rd = (f) => readFileSync(new URL(f, root), 'utf8'), page = rd('qws/start/index.html');
  for (const id of ['s1', 's2']) { const s = page.match(new RegExp(`<pre id="${id}">([\\s\\S]*?)</pre>`))[1]; assert.ok(/Quantum Wen Save \(QWS\)/.test(s) && /WEN/.test(s) && /https:\/\//.test(s), id); }
  assert.ok(/Never ask me for a private key or a seed phrase/.test(page));
  for (const s of ['No third-party security audit has been made', 'run on Solana devnet and not on mainnet', 'Nobody has cleared the method for patents of others']) assert.ok(page.includes(s), s);
  for (const c of page.matchAll(/<pre>node (?:--test )?(\S+\.mjs)/g)) assert.ok(existsSync(new URL('lab/code/' + c[1], root)), c[1]);
  assert.ok(rd('assets/js/nav.js').includes('qws/start/'));
  for (const f of ['index.html', 'qws/protocol/index.html', 'llms.txt', 'README.md', 'sitemap.xml']) assert.ok(/(qws|\.\.)\/start\//.test(rd(f)), f);
});

test('the page of rights carries section 11 of the protocol word for word', (t) => {
  if (!here) return t.skip('the page lives in the main repository');
  const rd = (f) => readFileSync(new URL(f, root), 'utf8'), plain = (s) => un(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim(), page = plain(rd('qws/protocol/index.html').split('<!-- adopt:start -->')[1].split('<!-- adopt:end -->')[0].replaceAll('</h3><p>', ' '));
  const md = rd('lab/code/PROTOCOL.md'), sec = md.slice(md.indexOf('## 11. Proof'), md.indexOf('## 12. Versions')).split('\n').filter((l) => l.startsWith('- **11.'));
  assert.equal(sec.length, 8);
  for (const l of sec) { const s = l.slice(2).replace(/\[((?:`[^`]*`|[^\]])*)\]\([^)]+\)/g, '$1').replace(/\*\*|`/g, '').replace(/\*([^*]+)\*/g, '$1').replace(/^(11\.\d) · /, '$1 '); assert.ok(page.includes(s.replace(/\s+/g, ' ').trim()), l.slice(0, 60)); }
  for (const s of ['No third-party security audit has been made, and no authority has certified QWS.', 'nothing here excludes it.', 'without warranty']) assert.ok(page.includes(s), s);
});
test('Falcon-512 and ML-DSA-44: the numbers of the page are those of the record, and what is only assumed is said', (t) => {
  if (!here) return t.skip('the page lives in the main repository');
  const rd = (f) => readFileSync(new URL(f, root), 'utf8'), html = rd('qws/falcon-512-ml-dsa-44/index.html'), k = JSON.parse(rd('lab/code/qws-rs/devnet/sealed-devnet-keeper.json')), n = (x) => x.toLocaleString('en-US');
  for (const s of ['Falcon-512', 'ML-DSA-44']) assert.ok(html.includes(n(k.steps.find((x) => x.name === `${s}: 28 records, one seal`).cu)), s);
  assert.ok(k.asExpected && html.includes(`${k.refused} of ${k.attempts} bad attempts refused`)); assert.ok(html.includes(n(k.steps.find((x) => x.name === 'Falcon-512: 28 records, one seal').bytes)));
  const count = ['QWS', 'Binding', 'Sealed', 'Sorted'].reduce((a, f) => a + [...rd(`lab/code/qws-lean/${f}.lean`).matchAll(/^theorem /gm)].length, 0); assert.ok(html.includes(`${count} theorems in Lean 4`), String(count));
  const alg = rd('lab/code/qws-rs/qws-sealed/src/lib.rs'); assert.ok(/FALCON[^\n]*u8 = 1/.test(alg) && /ML_?DSA[^\n]*u8 = 2/.test(alg), 'the numbers of the seals');
  for (const s of ['It is an assumption with a name.', 'No third-party security audit has been made', 'in development', 'sources.html#lat-1', 'sources.html#lat-3', '../protocol/#adopt', 'Ground: WEN']) assert.ok(html.includes(s), s);
});
test('the five lines: the page shows the words of the files, and the files hold them', (t) => {
  if (!here) return t.skip('the page lives in the main repository');
  const rd = (f) => readFileSync(new URL(f, root), 'utf8'), q = [...rd('qws/falcon-512-ml-dsa-44/index.html').matchAll(/<td data-quote="([^"]+)">([^<]+)<\/td>/g)]; assert.equal(q.length, 5);
  for (const [, f, s] of q) assert.ok(rd('lab/code/' + f).replaceAll('**', '').includes(un(s)), `${f}: ${s.slice(0, 60)}`);
});
test('the door is on the home page and in the second line of the footer: the invitation and four places', (t) => {
  if (!here) return t.skip('the pages live in the main repository');
  const rd = (f) => readFileSync(new URL(f, root), 'utf8'), home = rd('index.html'), nav = rd('assets/js/nav.js'), box = home.slice(home.indexOf('id="invitation"'), home.indexOf('</section>', home.indexOf('id="invitation"'))), line = nav.slice(nav.indexOf('aria-label="Take and use"'), nav.indexOf('</nav>', nav.indexOf('aria-label="Take and use"')));
  for (const u of ['qws/start/', 'qws/protocol/', 'lab/graphs.html', 'topics.html"', 'topics.html#rules']) { assert.ok(box.includes(u), `home: ${u}`); assert.ok(line.includes(u), `footer: ${u}`); }
});

test('rights, one document: git and the web say the same, and every door leads there', (t) => {
  if (!here) return t.skip('the pages live in the main repository');
  const rd = (f) => readFileSync(new URL(f, root), 'utf8'), plain = (s) => un(s.replace(/<(?:\/)?(?:p|li|td|th|tr|summary|details|table|thead|tbody|ul|ol|pre|div|h\d)\b[^>]*>/g, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' '), page = rd('qws/protocol/index.html'), text = plain(page), md = rd('lab/code/PROTOCOL.md'), one = rd('RIGHTS.md');
  const words = (s) => s.replace(/\[((?:`[^`]*`|[^\]])*)\]\([^)]+\)/g, '$1').replace(/\*\*|`/g, '').replace(/(^|[^\w*])\*([^*]+)\*/g, '$1$2').replace(/<(https?:[^>]+)>/g, '$1').replace(/\s+/g, ' ').trim();
  const body = md.slice(md.indexOf('## 0. ')).split('\n').filter((l) => l.trim() && !/^(#|\||```)/.test(l) && !l.includes('nothing to trust, everything to check'));
  for (const l of body) { const s = words(l.replace(/^(- |\d+\. )/, '')).replace(/^(11\.\d) · /, '$1 '); assert.ok(text.includes(s), s.slice(0, 90)); }
  for (let n = 0; n <= 12; n += 1) assert.ok(page.includes(`id="p${n}"`), `section ${n}`);
  for (const r of one.matchAll(/^\| \d \| \[([^\]]+)\]\(([^)]+)\)/gm)) { assert.ok(page.includes(r[1]), r[1]); if (!r[2].startsWith('http')) assert.ok(existsSync(fileURLToPath(new URL(r[2], root))), r[2]); }
  for (const s of ['the licence of the file comes first', 'Older patents stay where they are', 'No third-party security audit has been made', '5mTbfDV6pcvtfb2vir456gEWrEYAYqyusiEmqoqSbako', '85hiAxKysNXGupNTCm8yBziSeGrNzq2kf8GKpiMQvwHB']) assert.ok(one.includes(s), s);
  const nav = rd('assets/js/nav.js'), readme = rd('README.md'); assert.ok(nav.split('Rights: one document').length >= 3 && nav.includes('all rights in one document'));
  assert.ok(readme.indexOf('## Rights: one document') > 0 && readme.indexOf('## Rights: one document') < readme.indexOf('## Quantum Wen Save (QWS): the result'), 'the rights stand near the top of the README');
  for (const f of ['LICENSE.md', 'README.md']) assert.ok(rd(f).includes('(RIGHTS.md)'), f); assert.ok(rd('qws/index.html').includes('Rights: one document'));
  const old = rd('lab/qws.html'), block = old.slice(old.indexOf('id="qws-rights"'), old.indexOf('id="pbqp2-open-mind"')); for (const w of ['network first', 'systemic violation', 'nobody can sign them away']) assert.ok(!block.includes(w), w);
});
