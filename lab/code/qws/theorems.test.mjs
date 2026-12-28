// The page of the theorems (qws/theorems/) against the Lean files: every theorem stands there with its file, its line and the hypotheses
// that its signature names, and nothing stands there that Lean does not have. tools/qws/theorems.py builds the page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const root = new URL('../../../', import.meta.url), rd = (p) => readFileSync(new URL(p, root), 'utf8');
const page = rd('qws/theorems/index.html'), data = JSON.parse(rd('tools/qws/theorems.json'));
const HYP = ['hD', 'hKey', 'hinj', 'hUnforge'];
function parse(file) {
  const lines = rd(`lab/code/qws-lean/${file}`).split('\n'), out = [];
  lines.forEach((l, i) => {
    const m = l.match(/^\s*(?:@\[[^\]]*\]\s*)?(?:private\s+|protected\s+)?(?:theorem|lemma)\s+([^\s(:{[]+)/);
    if (!m) return;
    let sig = ''; for (let j = i; j < Math.min(i + 12, lines.length); j++) { sig += ` ${lines[j]}`; if (lines[j].includes(':=')) break; }
    sig = sig.split(':=')[0];
    out.push({ name: m[1], line: i + 1, needs: HYP.filter((h) => new RegExp(`\\(${h}\\s*:`).test(sig)) });
  });
  return out;
}
const all = data.files.flatMap((f) => parse(f.file).map((t) => ({ ...t, file: f.file, version: f.version })));
test('77 theorems: 47 for version 2, 30 for version 1, and every text that counts them says the same', () => {
  assert.equal(all.length, 77);
  const v2 = all.filter((t) => t.version === 2).length;
  assert.equal(v2, 47);
  assert.ok(page.includes(`<strong>${all.length} theorems in Lean 4: ${v2} for version 2`));
  for (const f of ['tools/qws/status.json', 'tools/compare/keys.json', 'lab/code/qws/result.json', 'lab/code/RESULT.md', 'README.md', 'lab/code/qws/specs/QWS-007-sealed-registry.md', 'qws/index.html', 'lab/qws.html', 'qws/key/index.html']) {
    const n = [...rd(f).matchAll(/\b(\d+) theorems\b/g)].map((m) => +m[1]).filter((x) => x > 40);
    assert.ok(n.length && n.every((x) => x === v2 || x === all.length), `${f}: ${n}`);
  }
  for (const f of ['tools/graphs/build.py', 'qws/falcon-512-ml-dsa-44/index.html', 'tools/qws/invite.json', 'assets/js/nav.js']) assert.ok(rd(f).includes(`${all.length} `), f);
});
test('every theorem stands on the page with its line and what it needs, and has its plain words', () => {
  const bad = [];
  for (const t of all) {
    const id = `${t.file.slice(0, -5).toLowerCase()}-${t.name.replace('.', '-')}`;
    const row = page.match(new RegExp(`<tr id="${id}">(.*?)</tr>`))?.[1];
    if (!row) { bad.push(`missing ${id}`); continue; }
    if (!row.includes(`${t.file}#L${t.line}"`)) bad.push(`line ${id}`);
    const needs = t.needs.length ? t.needs.map((h) => `<code>${h}</code>`).join(', ') : 'nothing';
    if (!row.includes(`<td>${needs}</td>`)) bad.push(`needs ${id}`);
    if (!data.words[t.file]?.[t.name]) bad.push(`words ${id}`);
  }
  assert.deepEqual(bad, []);
});
test('no words stand for a theorem that Lean does not have, and the page has no row more', () => {
  for (const f of data.files) assert.deepEqual(Object.keys(data.words[f.file]).filter((n) => !parse(f.file).some((t) => t.name === n)), [], f.file);
  assert.equal((page.match(/<tr id="/g) || []).length, all.length);
});
test('only the theorems that the README names as needing cryptography carry a hypothesis', () => {
  assert.deepEqual(all.filter((t) => t.needs.length).map((t) => t.name).sort(),
    ['binding', 'binding_many', 'binding_many_before', 'code4', 'every_entry_was_signed', 'nothing_written', 'other_refused', 'pin_binds', 'unpinned_refused']);
});
test('any sender is a theorem; the quantum part is context apart from it: signatures not encryption, no date, no claim that a seal is unbreakable', () => {
  const sd = page.slice(page.indexOf('id="sender"'), page.indexOf('id="quantum"')), q = page.slice(page.indexOf('id="quantum"'), page.indexOf('id="list"'));
  assert.ok(sd.includes('quantum_sender') && sd.includes('The theorem requires no cryptographic security assumptions.'));
  assert.ok(sd.includes('It does not say that any sender can get a step accepted'));
  assert.doesNotMatch(sd, /act as any Solana account|It needs no cryptography/);
  for (const n of ['quantum_sender_fields', 'record_frame', 'binding_many_before']) assert.ok(all.some((t) => t.name === n), n);
  assert.ok(all.some((t) => t.name === 'quantum_sender' && t.needs.length === 0));
  assert.ok(q.includes('It is independent of the theorems, and no theorem uses it'));
  assert.ok(q.includes('nobody can give a date'));
  assert.ok(q.includes('2,330') && q.includes('9n + 2'));
  assert.doesNotMatch(sd + q, /encrypt|unbreakable|proved unforgeable|quantum-proof/i);
});
test('the data beside the page says the same as the Lean files, and its history ends at today\'s count', () => {
  const j = JSON.parse(rd('qws/theorems/index.json')), v2 = all.filter((t) => t.version === 2).length;
  assert.deepEqual([j.counts.all, j.counts.version2, j.counts.version1], [all.length, v2, all.length - v2]);
  assert.deepEqual(j.theorems.map((t) => `${t.file}:${t.name}:${t.line}`), all.map((t) => `${t.file}:${t.name}:${t.line}`));
  assert.deepEqual(j.theorems.map((t) => t.needs.join()), all.map((t) => t.needs.join()));
  const last = data.history.at(-1);
  assert.deepEqual([last.all, last.version2, j.as_of], [all.length, v2, last.date]);
  for (const h of data.history) assert.ok(page.includes(`<tr><td>${h.date}</td><td>${h.all}</td><td>${h.version2}</td>`), h.what);
  assert.ok(page.includes('href="index.json"'));
});
