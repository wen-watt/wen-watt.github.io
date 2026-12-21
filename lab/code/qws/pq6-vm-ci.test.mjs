// PQ-6 in the Solana VM, three CI runs (wen-watt/qws, measure.yml): both seals at 17, 49, 61 proofs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const r = JSON.parse(readFileSync(new URL('../qws-rs/tests-svm/pq6-vm-ci.json', import.meta.url), 'utf8'));
const sizes = JSON.parse(readFileSync(new URL('./pq6-sizes.json', import.meta.url), 'utf8'));
test('three runs, each with both seals at 17, 49 and 61 proofs, linked to its CI run', () => {
  assert.equal(r.runs.length, 3);
  for (const run of r.runs) {
    assert.match(run.run, /^https:\/\/github\.com\/wen-watt\/qws\/actions\/runs\/\d+$/);
    assert.deepEqual(run.rows.map((x) => `${x.seal}@${x.k}`), ['Falcon-512@17', 'ML-DSA-44@17', 'Falcon-512@49', 'ML-DSA-44@49', 'Falcon-512@61', 'ML-DSA-44@61']);
  }
});
test('ML-DSA-44 at 49 proofs: 401,775 CU in every run (fixed key); at 61: 433,195', () => {
  for (const run of r.runs) {
    assert.equal(run.rows.find((x) => x.seal === 'ML-DSA-44' && x.k === 49).cu, 401775);
    assert.equal(run.rows.find((x) => x.seal === 'ML-DSA-44' && x.k === 61).cu, 433195);
  }
});
test('everything fits the budget; at 8,192 bytes the trace binds at 61, not compute', () => {
  for (const run of r.runs) for (const x of run.rows) assert.ok(x.cu < r.summary.budget, `${x.seal}@${x.k}`);
  assert.equal(sizes.b8192.B, 61);
});
test('at 49 a changed proof is refused with 4 and an unpinned key with 0x40, in every run', () => {
  for (const run of r.runs) {
    assert.equal(run.refusalsAt49['Falcon-512'].changedProof, 4);
    assert.equal(run.refusalsAt49['Falcon-512'].unpinnedKey, 0x40);
    assert.equal(run.refusalsAt49['ML-DSA-44'].changedProof, 4);
  }
});
test('the CI build repeats byte for byte; the verifiable build is recorded and differs from the keeper-built devnet program', () => {
  assert.equal(new Set(r.runs.map((x) => x.ciBuildSha256)).size, 1);
  assert.equal(r.verifiableBuild.match, false);
  assert.notEqual(r.verifiableBuild.hash, r.verifiableBuild.devnetProgramHash);
});
