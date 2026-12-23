#!/usr/bin/env node
// The dates of the sitemap. A page gets a new date only when its own content changes: the words and the pictures inside <main>.
// A new menu, a new title, a new keyword, the box "More on this theme" or a new version of a script are not a new page.
//   node tools/meta/dates.mjs                  compares every page with tools/meta/dates.json, gives today's date to what changed, writes both files
//   node tools/meta/dates.mjs --check          writes nothing, ends with 1 if something is out of date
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
  const own = main.replace(/<!-- theme:start -->[\s\S]*?<!-- theme:end -->/g, '').replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const pictures = [...own.matchAll(/<(?:img|video|source|iframe)\b[^>]*?\ssrc="([^"?#]+)/g)].map((m) => m[1]);
  return own.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() + '\n' + pictures.join('\n');
}
export const mark = (html) => createHash('sha256').update(content(html)).digest('hex').slice(0, 16);
export const file = (url) => { const p = decodeURIComponent(url.slice(SITE.length)); return p === '' || p.endsWith('/') ? `${p}index.html` : p; };
export const pages = (map) => [...map.matchAll(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g)].map((m) => ({ url: m[1], date: m[0].match(/<lastmod>([^<]*)</)?.[1] ?? null }));
export function plan(book, map, get, today) {
  const next = {}, changed = [];
  for (const { url } of pages(map)) { const f = file(url), m = mark(get(f)), old = book[f]; if (old?.[0] === m) next[f] = old; else { next[f] = [m, today]; changed.push(url); } }
  return { next, changed };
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
  console.log(`${Object.keys(next).length} pages, ${changed.length} with new content${changed.length && changed.length < 30 ? ':\n  ' + changed.join('\n  ') : ''}`);
  if (process.argv.includes('--check')) process.exit(changed.length || wrong ? 1 : 0);
  writeFileSync(new URL(BOOK, ROOT), text); writeFileSync(new URL(MAP, ROOT), dated(map, next));
}
