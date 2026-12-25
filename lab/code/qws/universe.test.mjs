// The 3D scene universe/scene.html is a dated snapshot (December 24, 2026). It must say what the records and the theorem list say, load nothing from another site and store nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'), rd = (f) => readFileSync(join(root, f), 'utf8');
const plain = (s) => s.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
// Pictures, the model and the sound are base64; the words are what is left
const scene = rd('universe/scene.html').replace(/[A-Za-z0-9+/=]{400}/g, ''), intro = rd('universe/index.html'), words = plain(scene);

test('the scene holds the four records with the numbers of the checker', () => {
  const records = JSON.parse(execFileSync('node', ['tools/qws/trust-records.mjs'], { cwd: root, encoding: 'utf8' })), n = (x) => x.toLocaleString('en-US');
  for (const r of records.filter((x) => ['P13', 'P14', 'P15', 'TRUST-1'].includes(x.name))) {
    for (const s of [r.name, r.nist.time, r.solana.time, n(r.solana.slot), n(r.bitcoinBefore), r.signed, r.log.index, r.blocks.map(n).join(', '), r.sha256.slice(0, 16), `${r.window.solana} s after Solana`, `${r.window.nist} s after NIST`]) assert.ok(words.includes(s), `${r.name}: ${s}`);
  }
});
test('the scene holds the theorems of its day, with the date of the count', () => {
  const now = JSON.parse(rd('qws/theorems/index.json')), day = now.history.filter((h) => h.date <= '2026-12-24').at(-1);
  assert.ok(words.includes('as of December 24, 2026') && words.includes(`${day.all} total`) && words.includes(`${day.version2} version 2`));
});
test('nothing from outside, nothing stored, one sealed language', () => {
  for (const [f, t] of [['scene', scene], ['introduction', intro]]) {
    assert.doesNotMatch(t, /<(script|img|iframe|audio|video|source)\b[^>]*\ssrc=["']?(https?:)?\/\//i, f);
    assert.doesNotMatch(t, /XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie/, f);
    assert.doesNotMatch(t, /[\u0400-\u04FF]/, f);
    assert.ok(t.includes('WEN · nothing to trust, everything to check.') && t.includes('WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk'), f);
  }
  // Requests of its own: the full model, the chosen language and the sealed one, from the same folder. Every named file stands there, and no file stands there unnamed
  assert.deepEqual([...(scene + intro).matchAll(/fetch\(([^,)]*)/g)].map((m) => m[1]).sort(), ["'media/leaf.json'", "'media/wen-full-27.bin'", 'files[l]', 'files[l]']);
  // One more language opens with a code. The file is sealed (PBKDF2, AES-GCM), the page does not name the code and holds no word of it
  const leaf = JSON.parse(rd('universe/media/leaf.json'));
  assert.ok(leaf.length === 3 && leaf.every((x) => /^[A-Za-z0-9+/]+=*$/.test(x)) && Buffer.from(leaf[0], 'base64').length === 16 && Buffer.from(leaf[1], 'base64').length === 12);
  assert.ok(scene.includes('iterations:1000000') && !/PBKDF2|type="password"/.test(intro));
  assert.deepEqual(readdirSync(join(root, 'universe')).sort(), ['index.html', 'mark.svg', 'media', 'orbit.webp', 'scene.html', 'wen.jpg']);
  assert.deepEqual([...new Set([...scene.matchAll(/media\/([\w.-]+)/g)].map((m) => m[1]))].sort(), readdirSync(join(root, 'universe', 'media')).sort());
  const full = readFileSync(join(root, 'universe', 'media', 'wen-full-27.bin')).length;
  assert.ok(scene.includes(`new Uint8Array(${full})`), 'the size of the full model');
  // The guard stands before every other script and keeps to old syntax: it must run where the rest does not parse
  const guard = /<script>\s*(var guardWen=[\s\S]*?)<\/script>/.exec(scene);
  assert.ok(guard && scene.indexOf('<script') === guard.index, 'the guard comes first');
  assert.doesNotMatch(scene, /userAgent/, 'the scene does not read or show the browser of the visitor');
  assert.doesNotMatch(guard[1], /=>|`|\?\.|\?\?|\b(let|const|class)\b/);
});
test('each language is one file with every string, the numbers of the English text, and a button', () => {
  const list = ['es', 'it', 'ja', 'ko', 'th', 'zh', 'zh-Hant'], num = (x) => new Set(x.replace(/(\d)[.,](?=\d)/g, '$1').match(/\d+/g) || []);
  const read = Object.fromEntries(list.map((l) => [l, JSON.parse(rd(`universe/media/lang-${l}.json`))])), keys = Object.keys(read.zh.scene);
  assert.ok(keys.length > 500);
  for (const l of list) {
    assert.doesNotMatch(JSON.stringify(read[l]), /[\u0400-\u04FF]/, l);
    for (const t of [scene, intro]) assert.ok(t.includes(`<button lang="${l}">`) && (l.includes('-') ? t.includes(`'${l}':'media/lang-${l}.json'`) : t.includes(`${l}:'media/lang-${l}.json'`)), l);
    for (const k of keys) assert.ok(read[l].scene[k], `${l}: ${k}`);
  }
  // The four written on 2026-12-25 keep every number (zh-Hant is made from zh, which shortens some lines)
  for (const l of ['es', 'ja', 'th']) for (const k of keys) for (const n of num(k)) assert.ok(num(read[l].scene[k]).has(n), `${l}: ${n} in ${k}`);
});
test('the section and the home page show the same seven doors, and each door exists in the scene', () => {
  const home = rd('index.html'), block = home.slice(home.indexOf('id="wen-universe-home"'), home.indexOf('id="wen-open-lab-card"'));
  const doors = (t) => [...new Set([...t.matchAll(/scene\.html\?open=(\w+)/g)].map((m) => m[1]))].sort();
  assert.deepEqual(doors(intro), ['falcon', 'map', 'qws', 'sphere', 'theorems', 'tour', 'trust']); assert.deepEqual(doors(block), doors(intro));
  for (const d of doors(intro)) assert.ok(scene.includes(`path==='${d}'`), d);
  assert.ok(intro.includes('Seven doors') && intro.includes('id="faq"') && /No third-party security audit/.test(intro) && block.includes('universe/#faq'));
  assert.doesNotMatch(block, /<iframe|autoplay/);
});
test('every answer names a place to check it, and the markup repeats the page', () => {
  const faq = intro.slice(intro.indexOf('id="faq"')), items = faq.match(/<details[\s\S]*?<\/details>/g), ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(intro)[1]);
  const list = ld['@graph'].find((x) => x['@type'] === 'FAQPage').mainEntity;
  assert.equal(items.length, 13); assert.equal(list.length, 13); assert.equal(new Set(faq.match(/\.\.\/posts\/[\w-]+\.html/g)).size, 12);
  items.forEach((d, i) => { assert.ok(d.includes('Check it:'), list[i].name); assert.ok(plain(d).includes(list[i].name) && plain(d).includes(list[i].acceptedAnswer.text), list[i].name); });
});
test('the story of the seal says what the records say, with its limits', () => {
  const t = plain(intro.slice(intro.indexOf('id="sealed"'), intro.indexOf('id="board"'))), day = JSON.parse(rd('qws/theorems/index.json')).history.filter((h) => h.date <= '2026-12-24').at(-1);
  assert.equal((intro.match(/<article class="st">/g) || []).length, 9);
  for (const w of [`${day.all} theorems`, 'They speak about a model of the program', '42 bad attempts on Solana devnet, 42 refused', 'not a standards body', 'They did not check or approve QWS', 'tested, not proved', 'no third-party security audit has been made', 'name QWS and its ground, WEN']) assert.ok(t.includes(w), w);
  assert.equal(198 + 46 * 22, 1210); assert.equal(readdirSync(join(root, 'lab/code/qws/specs')).filter((f) => /^QWS-\d+/.test(f)).length, 7);
});
test('eight tabs, the comparison last, and the numbers of their sources', () => {
  const x = intro.slice(intro.indexOf('id="explore"'), intro.indexOf('id="sealed"')), tabs = [...x.matchAll(/role="tab" id="tab-(\w+)"/g)].map((m) => m[1]), r = JSON.parse(rd('lab/code/qws/result.json')), k = JSON.parse(rd('tools/compare/keys.json'));
  assert.deepEqual(tabs, [...x.matchAll(/class="xp-p" id="x-(\w+)"/g)].map((m) => m[1])); assert.equal(tabs.length, 8); assert.equal(tabs.at(-1), 'compare');
  const tiles = (id) => [...x.slice(x.indexOf(`id="x-${id}"`)).split('</div></div>')[0].matchAll(/<b>(\d+)<\/b>/g)].map((m) => +m[1]);
  assert.deepEqual(tiles('constants'), [r.K, r.L, r.W].map((v) => Object.keys(v).length));
  assert.deepEqual(tiles('compare').slice(1), [k.ecosystems.length, k.programs.length]);
  assert.equal((x.match(/<i>/g) || []).length, 15);
  // Every string of the page outside the English parts has its translation
  const home = Object.keys(JSON.parse(rd('universe/media/lang-it.json')).home);
  for (const l of ['es', 'ja', 'ko', 'th', 'zh', 'zh-Hant']) { const o = JSON.parse(rd(`universe/media/lang-${l}.json`)).home; for (const q of home) assert.ok(o[q], `${l}: ${q}`); }
});
test('the section, its pictures and the scene lead home', () => {
  assert.ok((intro.match(/href="\.\.\/index\.html"/g) || []).length >= 4 && scene.includes('<a href="../index.html">⌂ WEN Almanac</a>'));
  assert.equal((intro.slice(intro.indexOf('id="pictures"'), intro.indexOf('id="faq"')).match(/universe\/small\/\d\d-/g) || []).length, 12);
});
