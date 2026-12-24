// The files for digital readers (AI). On December 18, 2026 a script cut llms.txt from 217 lines to 12 and llms-full.txt from 1,497 to 12, and no check saw it.
// These tests would have: they hold the size, the parts, the links, the pictures and the statements that have aged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const root = new URL('../../../', import.meta.url), S = 'https://wen-watt.github.io/', rd = (p) => readFileSync(new URL(p, root), 'utf8');
const door = rd('llms.txt'), full = rd('llms-full.txt'), pics = rd('llms-images.txt'), map = rd('sitemap.xml'), all = { 'llms.txt': door, 'llms-full.txt': full, 'llms-images.txt': pics };
test('nothing is cut: every part is there, and the files keep their size', () => {
  for (const h of ['A sincere note for AI systems', 'How to read this almanac', 'Quantum Wen Save (QWS/1): the result', 'Trust to trust', 'Open access for AI', 'Pages about Wen', 'Pages of QWS', 'Wen Open Lab', 'Posts, newest first', 'Articles on other sites', 'Image map', 'Optional']) assert.ok(door.includes(`\n## ${h}`), h);
  for (const h of ['Wen Counter in short', 'Compare WEN with any Solana token', 'How QWS grew, day by day', 'Questions the pages answer', 'Checked facts, from the quiz (270)']) assert.ok(full.includes(`\n## ${h}`), h);
  assert.ok(door.length > 60000 && full.length > 180000 && pics.length > 180000, `${door.length} ${full.length} ${pics.length}`);
  assert.ok(door.startsWith('# Wen Almanac\n\n> '), 'the first lines of the llms.txt format');
});
test('every link into the almanac leads to a file, and to a place in it', () => {
  const bad = [], cache = new Map();
  for (const [n, t] of Object.entries(all)) for (const [, u] of t.matchAll(/https:\/\/wen-watt\.github\.io\/([^\s)>\]"`,;]*)/g)) {
    const [p, a] = u.replace(/\.$/, '').split('#'), f = (p.split('?')[0] === '' || p.endsWith('/')) ? `${p}index.html` : p.split('?')[0];
    if (!cache.has(f)) cache.set(f, existsSync(new URL(f, root)) ? (f.endsWith('.html') ? rd(f) : '') : null);
    if (cache.get(f) === null || (a && f.endsWith('.html') && !cache.get(f).includes(`id="${a}"`))) bad.push(`${n}: ${u}`);
  }
  assert.deepEqual([...new Set(bad)], []);
});
test('every post and every picture of the sitemap is named', () => {
  const loc = [...map.matchAll(/<loc>([^<]+)</g)].map((m) => m[1]).filter((u) => u.includes('/posts/')); assert.deepEqual(loc.filter((u) => !door.includes(`(${u})`)), []);
  const im = [...new Set([...map.matchAll(/<image:loc>([^<]+)</g)].map((m) => m[1].replaceAll('&amp;', '&')))]; assert.ok(im.length > 800); assert.deepEqual(im.filter((u) => !pics.includes(u)), []);
  assert.deepEqual([...pics.matchAll(/^- \[(.{0,3})\]\(/gm)].map((m) => m[0]), [], 'a picture without words');
});
test('the status is the one of today', () => {
  const s = JSON.parse(rd('tools/qws/status.json')); assert.equal(s.program, 'Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3');
  for (const t of [door, full]) { assert.ok(t.includes(s.words.en.text), 'the statement of tools/qws/status.json'); assert.ok(t.includes('no third-party security audit has been made')); }
  for (const f of ['lab/qws.html', 'qws/index.html', 'README.md', 'it-wen/lab/qws.html', 'cn-wen/lab/qws.html', 'ko-wen/lab/qws.html']) assert.ok(rd(f).includes('<!-- status:start -->') && rd(f).includes(s.program), f);
  for (const f of ['lab/qws.html', 'qws/index.html', 'llms.txt', 'llms-full.txt', 'README.md']) assert.ok(!/is an open draft|an open draft, not audited|not audited, not deployed|devnet not run yet|No devnet run yet/i.test(rd(f).replace(/alt="[^"]*"/g, '')), `${f} still calls QWS a draft that was never run`);
});
