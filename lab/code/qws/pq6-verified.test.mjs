// The redeploy of qws-pq-seal from the verifiable build: every hash in the record is the same, the format is SBPFv3,
// the program is locked, and the pages that cite it say the same numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const here = new URL('.', import.meta.url);
const R = JSON.parse(readFileSync(new URL('../qws-rs/devnet/pq6-verified-deploy.json', here), 'utf8'));
test('every hash in the record is the verifiable build hash', () => {
  const h = R.hash.verifiable_build;
  assert.match(h, /^[0-9a-f]{64}$/);
  for (const [k, v] of Object.entries(R.hash)) assert.equal(v, h, k);
  assert.notEqual(R.earlier_attempt.hash, h);
  assert.notEqual(R.older_program.hash, h);
});
test('SBPFv3, locked, no buffers', () => {
  assert.equal(R.sbpf_e_flags, '03000000');
  assert.equal(R.earlier_attempt.sbpf_e_flags, '00000000');
  assert.equal(R.authority, 'none');
  assert.equal(R.buffers_left, 0);
  assert.match(R.program, /^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
  assert.match(R.deploy_signature, /^[1-9A-HJ-NP-Za-km-z]{80,90}$/);
});
test('the pages cite the same program and hash', () => {
  for (const p of ['../../qws.html', '../MAINNET-SCOPE.md', '../../../qws/index.html']) {
    const s = readFileSync(new URL(p, here), 'utf8');
    assert.ok(s.includes(R.program.slice(0, 6)), p + ' program');
    assert.ok(s.includes(R.hash.on_chain.slice(0, 8)), p + ' hash');
  }
});
