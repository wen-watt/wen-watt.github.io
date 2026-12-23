// The record of decisions against git and against the devnet records. In a clone without the whole history only the second part can run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { DECISIONS, onChain, firstVersion, row } from './provenance.mjs';
const raw = (p) => readFileSync(new URL(p, import.meta.url), 'utf8'), p = JSON.parse(raw('./provenance.json'));
const has = (c) => { try { execFileSync('git', ['cat-file', '-e', `${c}^{commit}`], { cwd: new URL('.', import.meta.url), stdio: 'ignore' }); return true; } catch { return false; } };
test('the table, the data and the list say the same', () => {
  const md = raw('../PROVENANCE.md');
  assert.deepEqual(p.decisions.map((d) => [d.code, d.decision, d.commit.slice(0, 8), d.path, d.pullRequest, d.mergedAt]), DECISIONS);
  for (const d of p.decisions) { assert.ok(md.includes(row(d)), d.code); assert.match(d.sha256, /^[0-9a-f]{64}$/); assert.match(d.swhid, /^swh:1:cnt:[0-9a-f]{40}$/); }
  assert.ok(p.decisions.every((d, i, a) => i === 0 || a[i - 1].mergedAt < d.mergedAt), 'in the order of time');
  for (const [, c] of md.matchAll(/\b(P\d+)\b/g)) assert.ok(DECISIONS.some((d) => d[0] === c), c);
});
test('what devnet holds comes from the records of the runs', () => {
  const chain = onChain();
  for (const d of p.decisions) assert.deepEqual(d.onChain, chain[d.code], d.code);
  assert.equal(p.ground.mint, 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk');
});
test('bytes and fingerprints of every first version are what git holds', (t) => {
  if (!has(p.decisions[0].commit)) return t.skip('this clone does not hold the history of the main repository');
  for (const d of p.decisions) { const f = firstVersion(d.commit, d.path); for (const k of Object.keys(f)) assert.equal(d[k], f[k], `${d.code} ${k}`); }
  const base = execFileSync('git', ['rev-parse', `${p.state.commit}^{tree}`], { cwd: new URL('.', import.meta.url) }).toString().trim();
  assert.equal(base, p.state.tree);
});
