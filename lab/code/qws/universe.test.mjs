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
test('nothing from outside, nothing stored, no hidden part', () => {
  for (const [f, t] of [['scene', scene], ['introduction', intro]]) {
    assert.doesNotMatch(t, /<(script|img|iframe|audio|video|source)\b[^>]*\ssrc=["']?(https?:)?\/\//i, f);
    assert.doesNotMatch(t, /XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie|crypto\.subtle|PBKDF2|type="password"/, f);
    assert.doesNotMatch(t, /[\u0400-\u04FF]/, f);
    assert.ok(t.includes('WEN · nothing to trust, everything to check.') && t.includes('WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk'), f);
  }
  // Two requests of its own: the full model and the chosen language, from the same folder. Every named file stands there, and no file stands there unnamed
  assert.deepEqual([...(scene + intro).matchAll(/fetch\(([^,)]*)/g)].map((m) => m[1]).sort(), ["'media/wen-full-27.bin'", 'files[l]', 'files[l]']);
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
