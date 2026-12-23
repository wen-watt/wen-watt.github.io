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
