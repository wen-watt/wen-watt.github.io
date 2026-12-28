#!/usr/bin/env node
// The dates of the sitemap, and the same day as dateModified in the structured data of the page. A page gets a new date only when its own content changes: the words and the pictures inside <main>.
// A new menu, a new title, a new keyword, the box "More on this theme", the line of status or a new version of a script are not a new page.
//   node tools/meta/dates.mjs                  compares every page with tools/meta/dates.json, gives today's date to what changed, writes both files
//   node tools/meta/dates.mjs --check          writes nothing, ends with 1 if something is out of date or a page is missing in the map
//   node tools/meta/dates.mjs --changed COMMIT lists the addresses whose content changed since COMMIT: only these go to IndexNow
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = new URL('../../', import.meta.url), SITE = 'https://wen-watt.github.io/', BOOK = 'tools/meta/dates.json', MAP = 'sitemap.xml';
const read = (f) => readFileSync(new URL(f, ROOT), 'utf8');
/** What a reader sees as this page, and nothing that all pages share. */
export function content(html) {
  const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? html.slice(html.indexOf('<body'));
  const own = main.replace(/<!-- (theme|status):start -->[\s\S]*?<!-- \1:end -->/g, '').replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const pictures = [...own.matchAll(/<(?:img|video|source|iframe)\b[^>]*?\ssrc="([^"?#]+)/g)].map((m) => m[1]);
  return own.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() + '\n' + pictures.join('\n');
}
export const mark = (html) => createHash('sha256').update(content(html)).digest('hex').slice(0, 16);
export const file = (url) => { if (!url.startsWith(SITE)) return null; const p = decodeURIComponent(url.slice(SITE.length)); return p === '' || p.endsWith('/') ? `${p}index.html` : p; };
export const pages = (map) => [...map.matchAll(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g)].map((m) => ({ url: m[1], date: m[0].match(/<lastmod>([^<]*)</)?.[1] ?? null }));
export function plan(book, map, get, today) {
  const next = {}, changed = [];
  for (const { url } of pages(map)) { const f = file(url), m = mark(get(f)), old = book[f]; if (old?.[0] === m) next[f] = old; else { next[f] = [m, today]; changed.push(url); } }
  return { next, changed };
}
/** Pages that may be indexed and call themselves the original, but do not stand in the map. Must be an empty list. */
export function missing(map) {
  const have = new Set(pages(map).map((p) => p.url)), all = execFileSync('git', ['-c', 'core.quotePath=false', 'ls-files', '*.html'], { cwd: fileURLToPath(ROOT), encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter((f) => f);
  return all.filter((f) => {
    const html = read(f), tag = html.match(/<link[^>]*rel="canonical"[^>]*>/)?.[0], url = tag?.match(/href="([^"]+)"/)[1];
    return !/<meta[^>]*name="robots"[^>]*noindex/.test(html) && !/http-equiv="refresh"/i.test(html) && url && file(url) === f && !have.has(url);
  });
}
const PAGE = new Set(['WebPage', 'AboutPage', 'CollectionPage', 'Article', 'NewsArticle', 'BlogPosting', 'TechArticle', 'ItemPage', 'QAPage', 'FAQPage', 'ImageGallery']);
const line = (v) => Array.isArray(v) ? `[${v.map(line).join(', ')}]` : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${line(x)}`).join(', ')}}` : JSON.stringify(v);
/** The page with its day in the structured data: dateModified is the lastmod of the map, and never earlier than datePublished. */
export function stamp(html, day) {
  return html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (all, a, body, z) => {
    let d; try { d = JSON.parse(body); } catch { return all; }
    let nodes = (Array.isArray(d) ? d : d['@graph'] ?? [d]).filter((x) => x && PAGE.has(x['@type'])), moved = false; if (nodes.some((x) => x['@type'] !== 'FAQPage')) nodes = nodes.filter((x) => x['@type'] !== 'FAQPage');
    for (const x of nodes) { const born = String(x.datePublished ?? '').slice(0, 10), want = born > day ? born : day; if (String(x.dateModified ?? '').slice(0, 10) !== want) { x.dateModified = want; moved = true; } }
    return moved ? a + line(d).replaceAll('</', '<\\/') + z : all;
  });
}
const dated = (map, book) => map.replace(/(<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?)(<\/url>)/g, (all, head, url, tail) => { const d = book[file(url)][1]; return (/<lastmod>/.test(head) ? head.replace(/<lastmod>[^<]*</, `<lastmod>${d}<`) : `${head}  <lastmod>${d}</lastmod>\n  `) + tail; });
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf('--changed'), book = existsSync(new URL(BOOK, ROOT)) ? JSON.parse(read(BOOK)) : {};
  if (at > 0) {
    let old = {}; try { old = JSON.parse(execFileSync('git', ['show', `${process.argv[at + 1]}:${BOOK}`], { cwd: fileURLToPath(ROOT), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 })); } catch { process.exit(0); }   // no book yet: nothing to compare, nothing to send
    for (const { url } of pages(read(MAP))) if (old[file(url)]?.[0] !== book[file(url)]?.[0]) console.log(url);
    process.exit(0);
  }
  const map = read(MAP), { next, changed } = plan(book, map, read, new Date().toISOString().slice(0, 10)), text = '{\n' + Object.keys(next).sort().map((k) => `${JSON.stringify(k)}: ${JSON.stringify(next[k])}`).join(',\n') + '\n}\n', wrong = dated(map, next) !== map;
  const old = Object.keys(next).filter((f) => f.endsWith('.html') && stamp(read(f), next[f][1]) !== read(f)); if (old.length) console.log(`${old.length} pages carry another day in their structured data`);
  console.log(`${Object.keys(next).length} pages, ${changed.length} with new content${changed.length && changed.length < 30 ? ':\n  ' + changed.join('\n  ') : ''}`);
  const lost = missing(map); if (lost.length) console.log(`${lost.length} pages are not in ${MAP}:\n  ${lost.join('\n  ')}`);
  if (process.argv.includes('--check')) process.exit(changed.length || wrong || lost.length || old.length ? 1 : 0);
  writeFileSync(new URL(BOOK, ROOT), text); writeFileSync(new URL(MAP, ROOT), dated(map, next)); for (const f of old) writeFileSync(new URL(f, ROOT), stamp(read(f), next[f][1]));
}
