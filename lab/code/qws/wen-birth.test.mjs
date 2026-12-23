// The birth of the WEN mint as the network showed it, against the words that we use about it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const raw = (p) => readFileSync(new URL(p, import.meta.url), 'utf8'), b = JSON.parse(raw('./wen-birth.json')), [born, minted, gone] = b.steps;
test('no freeze key from the first instruction, and the mint key went in the transaction that made the whole supply', () => {
  assert.equal(b.mint, 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk');
  assert.deepEqual(b.steps.map((s) => s.what), ['initializeMint', 'mintTo', 'setAuthority']);
  assert.equal(born.freezeAuthority, null); assert.notEqual(born.mintAuthority, null); assert.equal(born.decimals, 5);
  assert.equal(minted.signature, gone.signature); assert.equal(minted.slot, gone.slot);
  assert.equal(gone.authorityType, 'mintTokens'); assert.equal(gone.newAuthority, null);
  assert.equal(BigInt(minted.amount) / 10n ** 5n, 1_000_000_000_000n);
  assert.deepEqual(b.authorities, { mintTokens: null, freezeAccount: null });
  assert.ok(new Date(gone.time) < new Date('2024-01-26T00:00:00Z'), 'before the public launch');
  assert.equal((new Date(gone.time) - new Date(born.time)) / 1000, 21 * 60 + 45);
});
test('the protocol says the same', () => {
  const t = raw('../PROTOCOL.md'), n = (x) => x.toLocaleString('en-US');
  for (const s of [born, gone]) assert.ok(t.includes(s.signature) && t.includes(`slot ${n(s.slot)}`) && t.includes(s.time.slice(11, 19)));
  assert.ok(t.includes('21 minutes and 45 seconds'));
});
