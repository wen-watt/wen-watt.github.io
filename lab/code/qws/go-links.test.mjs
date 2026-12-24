// Permanent short links for X (/go/<name>/): each must exist, redirect to a page that exists, and name it as canonical.
// They are never removed; a target may change only to a page that exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const root = new URL('../../../', import.meta.url);
const links = JSON.parse(readFileSync(new URL('go/links.json', root), 'utf8'));
const KEEP = ['done', 'tech', 'proofs', 'seal', 'live', 'qws', 'app', 'key', 'rights', 'trust'];
test('no short link is ever removed', () => { for (const k of KEEP) assert.ok(k in links, k); });
test('every short link redirects to an existing page and names it canonical', () => {
  for (const [k, t] of Object.entries(links)) {
    const page = readFileSync(new URL(`go/${k}/index.html`, root), 'utf8');
    const [file, anchor] = t.split('#');
    assert.ok(existsSync(new URL(file, root)), `${k} -> ${t}`);
    if (anchor) assert.ok(readFileSync(new URL(file, root), 'utf8').includes(`id="${anchor}"`), `${k} anchor`);
    const u = 'https://wen-watt.github.io/' + t, own = readFileSync(new URL(file, root), 'utf8').match(/rel="canonical"\s+href="([^"]+)"/)[1];
    assert.ok(page.includes(`<link rel="canonical" href="${own}">`), `${k}: the canonical address is the one the page gives itself`);
    assert.ok(page.includes(`content="0; url=${u}"`), `${k}: refresh at once`);
    // "do not index" beside "the original is there" are two different orders. A redirect needs only the second.
    assert.ok(!page.includes('noindex'), `${k}: no noindex on a redirect`);
  }
});
