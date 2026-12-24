// The rule book of titles, descriptions, keywords, themes and links: tools/meta/README.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const skip = new Set(['.git', 'node_modules', 'wen-media', 'embed', 'target', '.github']);
const walk = (d) => readdirSync(d).flatMap((n) => { if (skip.has(n)) return []; const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : n.endsWith('.html') ? [p] : []; });
const un = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
const one = (t, r) => un((t.match(r) ?? ['', ''])[1]);
const pages = walk(root).map((p) => ({ f: relative(root, p).replaceAll('\\', '/'), t: readFileSync(p, 'utf8') }))
  .filter(({ t }) => t.includes('<title') && !t.includes('http-equiv="refresh"') && !/<meta name="robots" content="[^"]*noindex/.test(t))
  .map((p) => ({ ...p, cjk: /<html[^>]*\blang="(zh|ko)/.test(p.t), title: one(p.t, /<title[^>]*>([\s\S]*?)<\/title>/), desc: one(p.t, /<meta name="description" content="([^"]*)"/), kw: one(p.t, /<meta name="keywords" content="([^"]*)"/) }));
const len = (s) => [...s].length;
const bad = (rule, f) => assert.deepEqual(pages.filter(f).map((p) => p.f), [], rule);

test('titles: whole, short, with WEN, one of a kind', () => {
  assert.ok(pages.length > 500, `${pages.length} pages`);
  bad('title too long or too short', (p) => len(p.title) > (p.cjk ? 45 : 65) || len(p.title) < 12);
  bad('title cut', (p) => /…|\.\.\.$/.test(p.title));
  bad('no WEN in the title', (p) => !/wen/i.test(p.title));
  const n = new Map(); for (const p of pages) n.set(p.title, (n.get(p.title) ?? 0) + 1);
  bad('title used twice', (p) => n.get(p.title) > 1);
});
test('descriptions: whole, with WEN, one of a kind, no stuffing', () => {
  bad('length', (p) => len(p.desc) > (p.cjk ? 110 : 160) || len(p.desc) < (p.cjk ? 30 : 68));
  bad('no WEN', (p) => !/wen/i.test(p.desc));
  bad('the same word in a row', (p) => /(\b\S+\b)( \1){2,}/i.test(p.desc.replace('Wen Wen Come', '')));
  const n = new Map(); for (const p of pages) n.set(p.desc, (n.get(p.desc) ?? 0) + 1);
  bad('description used twice', (p) => n.get(p.desc) > 1);
});
test('keywords: the common words first, then the theme; no prices, no repeats', () => {
  bad('the beginning', (p) => !p.kw.startsWith('WEN, Wen coin, crypto, Solana, '));
  bad('the number', (p) => { const k = p.kw.split(', '); return k.length < 7 || k.length > 14 || new Set(k.map((x) => x.toLowerCase())).size !== k.length; });
  bad('words we do not use', (p) => /price|forecast|prediction|encryption|100x/i.test(p.kw));
});
test('no template: no two pages share a row of keywords, and no closing sentence stands under more than three descriptions', () => {
  const rows = new Map(), last = new Map();
  for (const p of pages) { const k = p.kw.toLowerCase(), s = p.desc.split(/(?<=[.!?。])\s*/).filter((x) => x).at(-1); rows.set(k, [...(rows.get(k) ?? []), p.f]); last.set(s, [...(last.get(s) ?? []), p.f]); }
  assert.deepEqual([...rows.values()].filter((v) => v.length > 1), [], 'the same keywords');
  assert.deepEqual([...last].filter(([, v]) => v.length > 3).map(([s, v]) => [s, v.length]), [], 'the same closing sentence');
});
test('pictures wait: after the second one every picture of a page loads only when a reader comes near it', () => {
  bad('too many pictures at once', (p) => [...p.t.slice(p.t.indexOf('<body')).replace(/<script\b[\s\S]*?<\/script>/g, '').matchAll(/<img [^>]*>/g)].slice(2).some((m) => !/ loading=/.test(m[0])));
});
test('Open Graph says the same as the page', () => {
  bad('og:title', (p) => one(p.t, /<meta property="og:title" content="([^"]*)"/) !== p.title);
  bad('og:description', (p) => one(p.t, /<meta property="og:description" content="([^"]*)"/) !== p.desc);
});
test('themes: every post has one, the box leads to it, and topics.html lists every post', () => {
  const themes = Object.keys(JSON.parse(readFileSync(join(root, 'tools', 'meta', 'themes.json'), 'utf8')));
  const topics = readFileSync(join(root, 'topics.html'), 'utf8');
  for (const k of themes) assert.ok(topics.includes(`<section id="${k}"`), k);
  for (const p of pages.filter((x) => x.f.startsWith('posts/'))) {
    assert.equal((p.t.match(/<!-- theme:start -->/g) ?? []).length, 1, p.f);
    assert.ok(themes.includes(p.t.match(/topics\.html#(\w+)"/)?.[1]), p.f);
    assert.ok(topics.includes(`href="${p.f}"`), `${p.f} is not on topics.html`);
  }
});
test('links in the text carry a title, and the titles are not cut in the middle of a page name', () => {
  let all = 0, none = 0;
  for (const p of pages) for (const m of p.t.slice(p.t.indexOf('<body')).replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/<a\b[^>]*\bhref="([^"]*)"[^>]*>/g)) {
    all += 1; if (!/\stitle="[^"]+"/.test(m[0])) none += 1;
  }
  assert.ok(none / all < 0.02, `${none} of ${all} links have no title`);
  bad('"Read more" alone', (p) => /<a\b[^>]*>\s*(Read more|Click here|here|More)\s*(&rarr;|→)?\s*<\/a>/i.test(p.t));
});
test('no stuffed text is left in the picture archive', () => {
  for (const f of ['wen-media.html', 'tools/media/media.json']) if (existsSync(join(root, f))) assert.ok(!/A( Wen){3,}/.test(readFileSync(join(root, f), 'utf8')), f);
});
test('the dates of the sitemap follow the content of a page, not its menu or its title', async () => {
  const { content, mark, pages: listed, file, plan } = await import('../../../tools/meta/dates.mjs'), rd = (f) => readFileSync(join(root, f), 'utf8'), book = JSON.parse(rd('tools/meta/dates.json')), map = rd('sitemap.xml');
  assert.deepEqual(plan(book, map, rd, 'today').changed, [], 'content changed: run node tools/meta/dates.mjs'); for (const { url, date } of listed(map)) assert.equal(date, book[file(url)][1], url);
  const page = '<head><title>A</title></head><body><main><p>Wen</p><!-- theme:start --><p>box</p><!-- theme:end --></main><script src="nav.js?v=1"></script></body>', other = page.replace('>A<', '>B<').replace('box', 'another box').replace('v=1', 'v=2');
  assert.equal(mark(page), mark(other)); assert.notEqual(mark(page), mark(page.replace('Wen<', 'Wen the cat<'))); assert.equal(content(page).trim(), 'Wen');
  assert.ok(new Set(listed(map).map((p) => p.date)).size > 5, 'one day for the whole site says nothing');
});
test('every page that may be indexed stands in the sitemap', async () => {
  const { missing } = await import('../../../tools/meta/dates.mjs'), map = readFileSync(join(root, 'sitemap.xml'), 'utf8'); assert.deepEqual(missing(map), []);
  assert.deepEqual(missing(map.replace(/<url>\s*<loc>https:\/\/wen-watt\.github\.io\/about\.html<\/loc>[\s\S]*?<\/url>/, '')), ['about.html'], 'the check itself must be able to fail');
});
test('every picture story has words of its own: what the frame shows, and the fact carried on', () => {
  const D = JSON.parse(readFileSync(join(root, 'tools/media/image-stories.json'), 'utf8')), all = Object.entries(D), words = (s) => s.split(/\s+/).length; assert.equal(all.length, 303);
  for (const k of ['alt', 'see', 'more']) assert.equal(new Set(all.map(([, x]) => x[k])).size, all.length, k + ': two pictures share one text');
  const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  for (const [f, x] of all) {
    const t = readFileSync(join(root, 'image-story', f), 'utf8'); assert.ok(t.includes(esc(x.see)) && t.includes(esc(x.more)), f + ': run python3 tools/media/image_stories.py');
    assert.ok(words(x.alt) >= 10 && words(x.see) + words(x.more) >= 75, f); assert.ok(!/community art, free to use/i.test(t), f);
  }
});
test('IndexNow gets only pages with new content', () => {
  const y = readFileSync(join(root, '.github', 'workflows', 'indexnow.yml'), 'utf8'); assert.ok(y.includes('node tools/meta/dates.mjs --changed "$BASE"')); assert.ok(!/grep -E '\\\.\(html\|/.test(y));
});
test('the breadcrumb of a post: home, its theme on topics.html, the post itself; never the home page twice', () => {
  // On December 20, 2026 the middle step of 84 posts was "Posts" at index.html#post-silence-…, the home page again.
  const bad = [];
  for (const { f, t } of pages) {
    if (!f.startsWith('posts/') || /http-equiv="refresh"|<meta name="robots" content="[^"]*noindex/.test(t)) continue;
    const can = one(t, /<link[^>]*rel="canonical"[^>]*href="([^"]+)"/);
    for (const [, j] of t.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const st = [JSON.parse(j)];
      while (st.length) {
        const x = st.pop();
        if (Array.isArray(x)) { st.push(...x); continue; }
        if (!x || typeof x !== 'object') continue;
        if (x['@type'] === 'BreadcrumbList') {
          const it = x.itemListElement;
          if (it.at(-1).item !== can) bad.push(`${f}: last step is not the canonical`);
          if (it.some((i) => /\/index\.html(#|$)/.test(i.item ?? ''))) bad.push(`${f}: a step leads to index.html`);
          if (it.length === 3 && !/^https:\/\/wen-watt\.github\.io\/topics\.html#[a-z]+$/.test(it[1].item)) bad.push(`${f}: middle step ${it[1].item}`);
        }
        st.push(...Object.values(x));
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('every page of the sitemap names its picture, and names it the same way in each place', () => {
  const sm = readFileSync(join(root, 'sitemap.xml'), 'utf8');
  const SITE = 'https://wen-watt.github.io/';
  const pages = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].slice(SITE.length) || 'index.html').map((p) => (p.endsWith('/') ? p + 'index.html' : p)).filter((p) => p.endsWith('.html'));
  const bad = [];
  for (const p of pages) {
    const t = readFileSync(join(root, p), 'utf8');
    const meta = (key) => { for (const m of t.matchAll(/<meta\b[^>]*>/g)) { if (m[0].includes(`"${key}"`)) { const c = m[0].match(/content="([^"]*)"/); if (c) return c[1]; } } return undefined; };
    const og = meta('og:image'), tw = meta('twitter:image');
    if (!og) { bad.push(`${p}: no og:image`); continue; }
    if (!og.startsWith(SITE) || !existsSync(join(root, og.slice(SITE.length)))) bad.push(`${p}: og:image file missing`);
    if (tw !== og) bad.push(`${p}: twitter:image differs`);
  }
  assert.deepEqual(bad, []);
});
