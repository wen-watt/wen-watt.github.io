// Rule L30: nothing in Russian on the WEN sites or in git. Russian is only for the chat and the notes of the project.
// On December 24, 2026 one file of wen-media/ still had nineteen comments in Russian in its code; they are English now.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const root = new URL('../../../', import.meta.url);
const bin = /\.(png|jpe?g|gif|webp|ico|mp4|webm|mov|wav|zip|woff2?|ttf|pdf|ots|tsr|so|wasm|bin|lock)$/i;
test('no tracked text file holds Cyrillic letters', () => {
  const files = execFileSync('git', ['-c', 'core.quotePath=false', 'ls-files'], { cwd: new URL('.', root), encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter((f) => f && !bin.test(f));
  const bad = [];
  for (const f of files) { let t; try { t = readFileSync(new URL(f, root), 'utf8'); } catch { continue; } if (/[\u0400-\u04FF]/.test(t)) bad.push(f); }
  assert.deepEqual(bad, []);
});
test('the two pages of wen-media opened on December 24, 2026 keep the rules; the other three stay out of the sitemap', () => {
  const map = readFileSync(new URL('sitemap.xml', root), 'utf8'), src = readFileSync(new URL('sources.html', root), 'utf8');
  for (const n of ['WNS_almanac_EN.html', 'WNS_roadmap_EN.html']) {
    const t = readFileSync(new URL(`wen-media/${n}`, root), 'utf8'), text = t.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
    assert.ok(t.includes(`<link rel="canonical" href="https://wen-watt.github.io/wen-media/${n}">`), `${n}: canonical`);
    assert.ok(map.includes(`<loc>https://wen-watt.github.io/wen-media/${n}</loc>`), `${n}: sitemap`);
    assert.match(t, /<meta name="description" content="[^"]*\bWEN\b[^"]*">/, `${n}: description`);
    assert.doesNotMatch(text, /\bfirst\b/i, `${n}: a claim of being first`);
    const out = [...t.matchAll(/<a [^>]*href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]).filter((u) => !u.startsWith('https://wen-watt.github.io/'));
    assert.deepEqual(out, [], `${n}: outside links go through sources.html`);
    for (const [, id] of t.matchAll(/href="\.\.\/sources\.html#([^"]+)"/g)) assert.ok(src.includes(`id="${id}"`), `${n}: card ${id}`);
  }
  for (const n of ['token2022-korea-flow-wns-wen-sol.html', 'wen-resource-hub.html', 'index.html']) assert.ok(!map.includes(`/wen-media/${n}</loc>`), n);
});
