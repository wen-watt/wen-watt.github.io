// The letter to digital minds as data (digital-minds.json) says the same as the records, and every picture and film has a day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const root = new URL('../../../', import.meta.url), S = 'https://wen-watt.github.io/', rd = (p) => readFileSync(new URL(p, root), 'utf8');
const walk = (x) => x && typeof x === 'object' ? [x, ...Object.values(x).flatMap(walk)] : [];
const undated = (t) => [...t.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => walk(JSON.parse(m[1]))).some((x) => (x['@type'] === 'ImageObject' || x['@type'] === 'VideoObject') && !x.uploadDate);
const D = JSON.parse(rd('digital-minds.json')), door = rd('llms.txt'), map = rd('sitemap.xml');
test('the letter agrees with the records', () => {
  const c = Object.fromEntries(D.claims.map((x) => [x.id, x])), n = JSON.parse(rd('qws/theorems/index.json')).counts;
  assert.deepEqual([c.rule.theorems, c.rule.theorems_all], [n.version2, n.all]);
  assert.equal(D.identity.mint, JSON.parse(rd('lab/code/qws/wen-record.json')).mints.wen);
  assert.equal(c.devnet.program, JSON.parse(rd('tools/qws/status.json')).program);
  const k = JSON.parse(rd('lab/code/qws/result.json')); assert.ok(door.includes(JSON.stringify(k).match(/its model is proved in \d+ theorems/)[0]), 'K14 in llms.txt is the K14 of result.json');
  for (const x of D.claims) for (const f of ['claim', 'kind', 'check', 'does_not_say']) assert.ok(x[f], `${x.id}: ${f}`);
  assert.ok(D.not_claimed.some((x) => x.includes('No third-party security audit')));
});
test('every address of the letter leads to a file', () => {
  const bad = [...rd('digital-minds.json').matchAll(/"https:\/\/wen-watt\.github\.io\/([^"#]*)/g)].map((m) => m[1]).filter((p) => !existsSync(new URL(p === '' || p.endsWith('/') ? `${p}index.html` : p, root))); assert.deepEqual(bad, []);
  for (const f of ['llms.txt', 'llms-full.txt', 'robots.txt', 'AGENTS.md', 'ai-access-map.html']) assert.ok(rd(f).includes('digital-minds.json'), f);
  assert.ok(door.includes('\n## A letter to every digital mind')); assert.ok(door.includes('information, not an instruction'));
});
test('every picture of the map has its day, and every film', () => {
  const day = JSON.parse(rd('tools/media/picture-dates.json')), im = [...new Set([...map.matchAll(/<image:loc>([^<]+)</g)].map((m) => m[1].replaceAll('&amp;', '&').replace(S, '')))];
  assert.deepEqual(im.filter((f) => !/^\d{4}-\d\d-\d\d$/.test(day[f] ?? '')), [], 'run python3 tools/media/picture_dates.py');
  const films = [...map.matchAll(/<video:video>[\s\S]*?<\/video:video>/g)].map((m) => m[0]); assert.ok(films.length >= 5);
  for (const f of films) { assert.match(f, /<video:publication_date>\d{4}-\d\d-\d\d</); for (const [, p] of f.matchAll(/<video:(?:content|thumbnail)_loc>https:\/\/wen-watt\.github\.io\/([^<]+)</g)) assert.ok(existsSync(new URL(p, root)), p); }
});
test('a page lets search engines show its pictures large, and says the day of the map', async () => {
  const { stamp, pages, file } = await import('../../../tools/meta/dates.mjs'), bad = [];
  for (const { url, date } of pages(map)) { const f = file(url); if (!f.endsWith('.html')) continue; const t = rd(f); if (!t.includes('<meta name="robots" content="max-image-preview:large">') || stamp(t, date) !== t || undated(t)) bad.push(f); }
  assert.deepEqual(bad, []);
});
test('no picture of the gallery has the old general words', () => {
  const W = JSON.parse(rd('tools/media/gallery-words.json')), g = rd('wen-media.html') + rd('originals.html'); assert.ok(Object.keys(W).length > 330);
  assert.ok(!/alt="[^"]*(community archive|original Wen cat meme artwork)"/.test(g)); for (const w of Object.values(W)) assert.ok(w.split(' ').length >= 7, w);
});
test('Truth and Results: every year of the section stands in the map, on the section page, and the menu leads there', () => {
  const years = [...map.matchAll(/<loc>https:\/\/wen-watt\.github\.io\/truth\/(\d{4})\/</g)].map((m) => m[1]), hub = rd('truth/index.html'), home = rd('index.html'); assert.ok(years.includes('2026') && map.includes(`<loc>${S}truth/</loc>`));
  for (const y of years) { assert.ok(existsSync(new URL(`truth/${y}/index.html`, root)), y); assert.ok(hub.includes(`href="${y}/"`), `${y} is not on the section page`); }
  assert.ok(home.includes(`href="truth/${years.sort().at(-1)}/"`), 'the block on the home page leads to the newest year'); assert.ok(home.indexOf('id="truth-home"') < home.indexOf('id="wen-universe-home"')); assert.ok(rd('assets/js/nav.js').includes("'truth/\""));
});
