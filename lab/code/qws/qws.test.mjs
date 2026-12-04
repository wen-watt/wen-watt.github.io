import test from 'node:test';
import assert from 'node:assert/strict';
import { readFacts, powers, fixedFacts, TOKEN_PROGRAM, TOKEN_2022_PROGRAM } from './b2w-fact-custody.mjs';
import { nullifier, NullifierSet } from './nullifier.mjs';
import { ThresholdUpdate } from './threshold-update.mjs';
import { networkFee, percentFee, ppm } from './e2-fee-model.mjs';

// WEN mint as the chain reports it (jsonParsed). Same shape the Compare WEN test uses.
const WEN = { owner: TOKEN_PROGRAM, data: { program: 'spl-token', parsed: { type: 'mint', info: { decimals: 5, supply: '99999987327845760', mintAuthority: null, freezeAuthority: null, isInitialized: true } } } };
// An invented Token-2022 mint with powers, for contrast. Not a real token.
const POWERFUL = { owner: TOKEN_2022_PROGRAM, data: { program: 'spl-token-2022', parsed: { type: 'mint', info: { decimals: 6, supply: '1000000', mintAuthority: 'Auth111', freezeAuthority: 'Frz111', isInitialized: true, extensions: [ { extension: 'permanentDelegate', state: { delegate: 'Dlg111' } }, { extension: 'transferHook', state: { programId: 'Hook111', authority: 'HookAuth111' } } ] } } } };

test('B2W: WEN has no powers left; its key properties are fixed facts', () => {
  const f = readFacts(WEN);
  assert.equal(f.programName, 'SPL Token');
  assert.deepEqual(powers(f), []);
  assert.equal(fixedFacts(f).length, 3);
});

test('B2W: a mint with a permanent delegate and a hook is reported as powers, with holders', () => {
  const p = powers(readFacts(POWERFUL));
  assert.deepEqual(p.map((x) => x.what), ['mintAuthority', 'freezeAuthority', 'permanentDelegate', 'transferHook']);
  assert.equal(p.find((x) => x.what === 'permanentDelegate').holder, 'Dlg111');
});

test('B2W: a wallet or token account is refused, not misread', () => {
  assert.throws(() => readFacts({ owner: TOKEN_PROGRAM, data: { parsed: { type: 'account', info: {} } } }), /not a mint/);
});

test('QWS-001: a proof can be used once; a replay is refused', () => {
  const s = new NullifierSet();
  const n = nullifier({ proofCommitment: 'p1', senderCommitment: 's1', mint: 'm', epoch: 805 });
  assert.equal(s.consume(n).ok, true);
  assert.deepEqual(s.consume(n), { ok: false, reason: 'replay: this proof was already used' });
});

test('QWS-001: the nullifier is bound to sender, mint and epoch (no cross-use, no field-shift collision)', () => {
  const base = { proofCommitment: 'p1', senderCommitment: 's1', mint: 'm', epoch: 805 };
  const n = nullifier(base);
  assert.notEqual(n, nullifier({ ...base, senderCommitment: 's2' }));
  assert.notEqual(n, nullifier({ ...base, mint: 'm2' }));
  assert.notEqual(n, nullifier({ ...base, epoch: 806 }));
  assert.notEqual(nullifier({ ...base, proofCommitment: 'ab', senderCommitment: 'c' }), nullifier({ ...base, proofCommitment: 'a', senderCommitment: 'bc' }));
});

test('QWS-002: fewer than t approvals cannot propose; duplicates and outsiders do not count', () => {
  const u = new ThresholdUpdate({ signers: ['a', 'b', 'c', 'd', 'e'], threshold: 3, windowSlots: 600 });
  assert.equal(u.propose('root1', ['a', 'a', 'x', 'b'], 100).ok, false);
  assert.equal(u.propose('root1', ['a', 'b', 'c'], 100).ok, true);
});

test('QWS-002: the change waits for the window; a veto inside the window stops it', () => {
  const u = new ThresholdUpdate({ signers: ['a', 'b', 'c', 'd', 'e'], threshold: 3, windowSlots: 600 });
  u.propose('root1', ['a', 'b', 'c'], 100);
  assert.equal(u.finalize(699).ok, false);
  assert.equal(u.veto('e', 650).ok, true);
  assert.equal(u.finalize(800).ok, false);
  assert.equal(u.active, null);
});

test('QWS-002: with no veto the new root becomes active after the window, not before', () => {
  const u = new ThresholdUpdate({ signers: ['a', 'b', 'c', 'd', 'e'], threshold: 3, windowSlots: 600 });
  u.propose('root2', ['b', 'c', 'd'], 1000);
  assert.equal(u.veto('a', 1600).reason, 'window closed');
  assert.equal(u.finalize(1600).ok, true);
  assert.equal(u.active, 'root2');
});

test('E2: one signature costs 5,000 lamports; half is burned', () => {
  assert.deepEqual(networkFee(), { base: 5000n, priority: 0n, total: 5000n, burned: 2500n, toValidator: 2500n });
});

test('E2: the network fee does not depend on the amount; a percentage fee does', () => {
  const fee = networkFee().total;
  const small = 1_000_000n, large = 1_000_000_000_000n; // in lamports
  assert.equal(ppm(fee, small), 5000);   // 0.5% of a tiny amount
  assert.equal(ppm(fee, large), 0);      // rounds to 0 ppm of a large amount
  assert.equal(ppm(percentFee(small, 250), small), ppm(percentFee(large, 250), large)); // 2.5% stays 2.5%
});

test('E2: priority fee = CU price x CU limit / 1,000,000, rounded up, all to the validator', () => {
  const f = networkFee({ microLamportsPerCU: 1001n, computeUnits: 200_000n });
  assert.equal(f.priority, 201n);
  assert.equal(f.toValidator, 2500n + 201n);
});
