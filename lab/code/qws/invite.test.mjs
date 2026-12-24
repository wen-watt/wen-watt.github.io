// The invitation on qws/start/: the cycle from invitation to responsibility, and the block of questions, newest notes and proofs.
// tools/qws/invite.py writes both from tools/qws/invite.json; these tests hold them to the posts and to our rules of words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const root = new URL('../../../', import.meta.url), rd = (p) => readFileSync(new URL(p, root), 'utf8');
const page = rd('qws/start/index.html'), data = JSON.parse(rd('tools/qws/invite.json'));
const block = (k) => page.slice(page.indexOf(`<!-- ${k}:start -->`), page.indexOf(`<!-- ${k}:end -->`));
const cycle = block('cycle'), ask = block('ask');
test('four steps in their order: invitation, acceptance, use, responsibility; use has the three ways A, B and C', () => {
  const at = ['Invitation', 'Acceptance', 'Use', 'Responsibility'].map((n) => cycle.indexOf(`<h3>${n} <span`));
  assert.ok(at.every((x) => x > 0) && at.every((x, i) => i === 0 || x > at[i - 1]), String(at));
  for (const k of ['a', 'b', 'c']) assert.ok(cycle.includes(`id="way-${k}"`), k);
  assert.ok(cycle.includes('Apache-2.0') && cycle.includes('CC BY 4.0') && cycle.includes('name QWS'));
  assert.ok(cycle.includes('The one who uses answers for the use, not the one who made it.'));
  assert.ok(cycle.includes('no third-party security audit has been made'));
});
test('the words keep our rules: no first, no never done, no promise, no claim of an audit, no money', () => {
  const text = (cycle + ask).replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(text, /\bfirst (to|ever|time|of its kind)\b|never (been )?done|nobody (has )?ever|unique|guarantee|audited by|certified by us|\$\s?\d|\bUSD\b|price/i);
  assert.doesNotMatch(text, /encrypt/i);
});
test('the questions on the economy are the questions of those pages, every one', () => {
  for (const p of data.ask.economy) {
    const s = rd(p), qs = [...s.matchAll(/"@type":\s*"Question",\s*"name":\s*"([^"]+)"/g)].map((m) => m[1]);
    assert.ok(qs.length > 5, p);
    for (const q of qs) assert.ok(ask.includes(q.replaceAll('&', '&amp;')), q);
  }
});
test('the ten newest notes are the ten newest posts by their date', () => {
  const rows = readdirSync(new URL('posts/', root)).filter((f) => f.endsWith('.html')).map((f) => {
    const s = rd(`posts/${f}`), d = s.match(/"datePublished":\s*"(\d{4}-\d{2}-\d{2})/);
    return d && !/<meta name="robots" content="[^"]*noindex/.test(s) && !s.includes('http-equiv="refresh"') ? [d[1], `posts/${f}`] : null;
  }).filter(Boolean).sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? 1 : -1)).slice(0, 10);
  const shown = [...ask.matchAll(/<time datetime="([^"]+)">[^<]*<\/time> &middot; <a href="\.\.\/\.\.\/([^"]+)"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(shown, rows);
});
test('every proof leads to a file that is there, and the status leads to the cycle and to the theorems', () => {
  for (const [, u] of data.ask.proofs) assert.ok(existsSync(new URL(u.split('#')[0], root)), u);
  const status = rd('qws/index.html');
  assert.ok(status.includes('href="start/index.html#cycle"') && status.includes('href="theorems/index.html"'));
});
