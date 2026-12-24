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
test('73 theorems: 43 for version 2, 30 for version 1, as the status and the README say', () => {
  assert.equal(all.length, 73);
  assert.equal(all.filter((t) => t.version === 2).length, 43);
  assert.ok(page.includes('<strong>73 theorems in Lean 4: 43 for version 2'));
  assert.ok(rd('tools/qws/status.json').includes('43 theorems in Lean 4'));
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
    ['binding', 'binding_many', 'code4', 'every_entry_was_signed', 'nothing_written', 'other_refused', 'pin_binds', 'unpinned_refused']);
});
test('the quantum part keeps its limits: a reading of the model, signatures not encryption, no date, no claim that a seal is unbreakable', () => {
  const q = page.slice(page.indexOf('id="quantum"'), page.indexOf('id="list"'));
  assert.ok(q.includes('Read from the model, not a new theorem'));
  assert.ok(q.includes('nobody can give a date'));
  assert.ok(q.includes('2,330') && q.includes('9n + 2'));
  assert.doesNotMatch(q, /encrypt|unbreakable|proved unforgeable|quantum-proof/i);
});
