// qws/trust/: who keeps us honest, as a system. tools/qws/trust_page.py builds it from tools/qws/trust-page.json and the records.
// The page must agree with the records, and must be its own text: no run of eight words from the post on dates or from TRUST-PROOF.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { RECORDS, offline } from './adoption/verify.mjs';
const root = new URL('../../../', import.meta.url), rd = (p) => readFileSync(new URL(p, root), 'utf8');
const page = rd('qws/trust/index.html'), data = JSON.parse(rd('tools/qws/trust-page.json'));
const FIX = ['check it yourself welcome to the world of wen', 'art of wen made by a biological mind and a digital mind', 'nothing to trust everything to check', 'the one real wen is the solana mint', 'no prices no forecasts'];
const words = (h) => {
  let t = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<pre>[\s\S]*?<\/pre>|<code>[\s\S]*?<\/code>/g, '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#\d+;/g, ' ');
  t = t.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ');
  for (const f of FIX) t = t.split(f).join(' | ');
  return t;
};
const grams = (t, n = 8) => new Set(t.split('|').flatMap((p) => { const w = p.trim().split(' ').filter(Boolean); return w.slice(0, Math.max(0, w.length - n + 1)).map((_, i) => w.slice(i, i + n).join(' ')); }));
test('every record of the folder stands on the page, with the numbers that its own files give', () => {
  for (const name of RECORDS) {
    const o = offline(name), r = o.r, row = page.match(new RegExp(`<tr id="r-${name.toLowerCase()}">([\\s\\S]*?)</tr>`))?.[1];
    assert.ok(row, name);
    const sha = createHash('sha256').update(readFileSync(new URL(`adoption/${name}.json`, import.meta.url))).digest('hex');
    assert.ok(row.includes(sha.slice(0, 16)), `${name} fingerprint`);
    assert.ok(row.includes(`Solana slot ${r.notBefore.solana.slot.toLocaleString('en-US')}, ${o.from}`), `${name} slot`);
    assert.ok(row.includes(`DigiCert and SSL.com ${o.to}`), `${name} signatures`);
    for (const b of o.blocks) assert.ok(row.includes(b.height.toLocaleString('en-US')), `${name} block ${b.height}`);
    assert.ok(row.includes(`${o.window.solana} s after Solana`) && row.includes(`${o.window.nist} s after NIST`), `${name} window`);
  }
  assert.equal((page.match(/<tr id="r-/g) || []).length, RECORDS.length);
});
test('nine witnesses, each with its card, its row and a place to check it', () => {
  assert.equal(data.witnesses.length, 9);
  for (const w of data.witnesses) { assert.ok(page.includes(`<li id="${w.id}">`), w.id); assert.ok(page.includes(`<a href="#${w.id}"`), `${w.id} row`); }
});
test('its own text: no run of eight words from the post on dates or from TRUST-PROOF.md', () => {
  const mine = grams(words(page));
  for (const f of ['posts/how-a-decision-gets-its-date-the-open-process-behind-qws.html', 'lab/code/TRUST-PROOF.md']) {
    const shared = [...grams(words(rd(f)))].filter((g) => mine.has(g));
    assert.deepEqual(shared, [], f);
  }
  assert.ok(page.includes('<link rel="canonical" href="https://wen-watt.github.io/qws/trust/">'));
});
test('the road from SWIFT: every station has a year, what moves, who gives the time and a source that exists', () => {
  const src = rd('sources.html');
  for (const st of data.path.stations) {
    assert.ok(st.year && st.moves && st.clock, st.id);
    assert.ok(page.includes(`<li id="${st.id}">`), st.id);
    for (const s of st.src) if (!['wen-record', 'batch', 'records'].includes(s)) assert.ok(src.includes(`id="${s}"`), `${st.id}: ${s}`);
  }
});
test('the words keep our rules', () => {
  const t = words(page);
  assert.doesNotMatch(t, /encrypt|unbreakable|guarantee|\bprice\b|\bfirst to\b|never been done/);
  assert.match(t, /we make no claim of being first/);
});
test('the Lab in four languages and the short link lead here', () => {
  for (const f of ['lab/index.html', 'it-wen/lab/index.html', 'cn-wen/lab/index.html', 'ko-wen/lab/index.html']) assert.match(rd(f), /<div class="lab-box" id="who-keeps-us-honest"[\s\S]*?href="(\.\.\/)+qws\/trust\/"/, f);
  assert.ok(rd('go/trust/index.html').includes('url=https://wen-watt.github.io/qws/trust/index.html'));
  assert.ok(rd('posts/how-a-decision-gets-its-date-the-open-process-behind-qws.html').includes('href="../qws/trust/"'));
});
