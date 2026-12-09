import test from 'node:test';
import assert from 'node:assert/strict';
import { readFacts, powers, fixedFacts, TOKEN_PROGRAM, TOKEN_2022_PROGRAM } from './b2w-fact-custody.mjs';
import { nullifier, NullifierSet, verifyAndConsume } from './nullifier.mjs';
import { ThresholdUpdate } from './threshold-update.mjs';
import { networkFee, percentFee, ppm, effectivePpm, retentionPpm } from './e2-fee-model.mjs';
import { Journal, matchInvoice } from './ledger-record.mjs';
import { fits, keySlotFits } from './pqc-size-budget.mjs';

// WEN mint as the chain reports it (jsonParsed). Same shape the Compare WEN test uses.
const WEN = { owner: TOKEN_PROGRAM, data: { program: 'spl-token', parsed: { type: 'mint', info: { decimals: 5, supply: '99999987327845760', mintAuthority: null, freezeAuthority: null, isInitialized: true } } } };
// An invented Token-2022 mint with powers, for contrast. Not a real token.
const POWERFUL = { owner: TOKEN_2022_PROGRAM, data: { program: 'spl-token-2022', parsed: { type: 'mint', info: { decimals: 6, supply: '1000000', mintAuthority: 'Auth111', freezeAuthority: 'Frz111', isInitialized: true, extensions: [ { extension: 'permanentDelegate', state: { delegate: 'Dlg111' } }, { extension: 'transferHook', state: { programId: 'Hook111', authority: 'HookAuth111' } } ] } } } };
// A toy verifier for the sandbox: an approval is valid if it carries "ok:<root>".
const toyVerify = (a, root) => a.sig === `ok:${root}`;
const ok = (signer, root) => ({ signer, sig: `ok:${root}` });

// ---------- B2W: custody of a fact ----------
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

// ---------- QWS-001: nullifier ----------
test('QWS-001: a proof can be used once; a replay is refused', () => {
  const s = new NullifierSet({ capacity: 10 });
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
test('QWS-001 review: a registry without a set capacity is refused at creation (draft code left it at 0, so every proof failed)', () => {
  assert.throws(() => new NullifierSet(), /capacity/);
  assert.throws(() => new NullifierSet({ capacity: 0 }), /capacity/);
});
test('QWS-001: a full registry says so, and never drops an old nullifier to make room', () => {
  const s = new NullifierSet({ capacity: 1 });
  const a = nullifier({ proofCommitment: 'a', senderCommitment: 's', mint: 'm', epoch: 1 });
  const b = nullifier({ proofCommitment: 'b', senderCommitment: 's', mint: 'm', epoch: 1 });
  assert.equal(s.consume(a).ok, true);
  assert.equal(s.consume(b).reason, 'registry full: open a new epoch');
  assert.equal(s.consume(a).reason, 'replay: this proof was already used');
});
test('QWS-001 review: verify and consume in one step; a stranger cannot pre-register an honest proof', () => {
  const proof = { proofCommitment: 'p9', senderCommitment: 's9', mint: 'm', epoch: 805, valid: true };
  const verify = (p) => p.valid === true;
  // Draft design: a separate, permissionless register step. Anyone who sees the proof can call it first.
  const naive = new NullifierSet({ capacity: 10 });
  naive.consume(nullifier(proof));                       // a stranger front-runs
  assert.equal(verifyAndConsume(naive, { proof, verify }).ok, false); // the honest payment is now blocked
  // Our design: there is no separate register step at all; only verifyAndConsume writes to the set.
  const s = new NullifierSet({ capacity: 10 });
  assert.equal(verifyAndConsume(s, { proof: { ...proof, valid: false }, verify }).ok, false); // a forged proof writes nothing
  assert.equal(s.size, 0);
  assert.equal(verifyAndConsume(s, { proof, verify }).ok, true);
});

// ---------- QWS-002: threshold update ----------
const mk = () => new ThresholdUpdate({ signers: ['a', 'b', 'c', 'd', 'e'], threshold: 3, windowSlots: 600, verify: toyVerify });
test('QWS-002 review: no verifier, no window, no update (draft code verified every signature as true)', () => {
  assert.throws(() => new ThresholdUpdate({ signers: ['a'], threshold: 1, windowSlots: 600 }), /verifier/);
  assert.throws(() => new ThresholdUpdate({ signers: ['a'], threshold: 1, windowSlots: 0, verify: toyVerify }), /window/);
});
test('QWS-002 review: duplicate, outside and forged approvals do not count; only a signer may propose', () => {
  const u = mk();
  assert.equal(u.propose('x', 'r1', [ok('a', 'r1'), ok('b', 'r1'), ok('c', 'r1')], 100).reason, 'proposer is not a signer');
  assert.equal(u.propose('a', 'r1', [ok('a', 'r1'), ok('a', 'r1'), ok('x', 'r1'), { signer: 'b', sig: 'forged' }], 100).ok, false);
  assert.equal(u.propose('a', 'r1', [ok('a', 'r1'), ok('b', 'r1'), ok('c', 'r1')], 100).ok, true);
  assert.equal(u.propose('b', 'r2', [ok('a', 'r2'), ok('b', 'r2'), ok('c', 'r2')], 101).reason, 'an update is already pending');
});
test('QWS-002: approvals are bound to the root they sign (an approval for r1 cannot pass r2)', () => {
  const u = mk();
  assert.equal(u.propose('a', 'r2', [ok('a', 'r1'), ok('b', 'r1'), ok('c', 'r1')], 100).ok, false);
});
test('QWS-002: the change waits for the window; a veto inside the window stops it', () => {
  const u = mk();
  u.propose('a', 'r1', [ok('a', 'r1'), ok('b', 'r1'), ok('c', 'r1')], 100);
  assert.equal(u.finalize(699).ok, false);
  assert.equal(u.veto('e', 650).ok, true);
  assert.equal(u.finalize(800).ok, false);
  assert.equal(u.active, null);
});
test('QWS-002: with no veto the new root becomes active after the window, not before', () => {
  const u = mk();
  u.propose('b', 'r2', [ok('b', 'r2'), ok('c', 'r2'), ok('d', 'r2')], 1000);
  assert.equal(u.veto('a', 1600).reason, 'window closed');
  assert.equal(u.finalize(1600).ok, true);
  assert.equal(u.active, 'r2');
});

// ---------- Post-quantum size budget ----------
test('PQC budget: no ML-DSA signature fits a legacy 1,232-byte transaction', () => {
  for (const p of ['ML-DSA-44', 'ML-DSA-65', 'ML-DSA-87']) assert.equal(fits(p, 'legacy', { withPublicKey: false }).fits, false);
});
test('PQC budget: in a 4,096-byte v1 transaction only ML-DSA-44 fits, signature plus key, with little room left', () => {
  const r = fits('ML-DSA-44', 'v1', { withPublicKey: true });
  assert.equal(r.fits, true);
  assert.ok(r.limit - r.used < 250, `room left: ${r.limit - r.used}`);
  assert.equal(fits('ML-DSA-65', 'v1', { withPublicKey: true }).fits, false);
  assert.equal(fits('ML-DSA-87', 'v1', { withPublicKey: false }).fits, false);
});
test('PQC budget review: a 32-byte key slot cannot hold any ML-DSA public key (draft code used [u8; 32])', () => {
  assert.equal(keySlotFits(32, 'ML-DSA-44'), false);
  assert.equal(keySlotFits(1312, 'ML-DSA-44'), true);
});

// ---------- Record-keeping ----------
test('Ledger: every entry balances; an unbalanced entry is refused', () => {
  const j = new Journal();
  j.append({ memo: 'sale #1', lines: [{ account: 'cash', debit: 1000n }, { account: 'revenue', credit: 1000n }] });
  assert.throws(() => j.append({ memo: 'bad', lines: [{ account: 'cash', debit: 10n }, { account: 'revenue', credit: 9n }] }), /does not balance/);
  assert.equal(j.balance('cash'), 1000n);
});
test('Ledger: the history keeps itself honest; editing any past entry breaks the chain from there', () => {
  const j = new Journal();
  j.append({ memo: 'sale #1', lines: [{ account: 'cash', debit: 1000n }, { account: 'revenue', credit: 1000n }] });
  j.append({ memo: 'fee', lines: [{ account: 'fees', debit: 5000n }, { account: 'cash', credit: 5000n }] });
  j.append({ memo: 'sale #2', lines: [{ account: 'cash', debit: 7000n }, { account: 'revenue', credit: 7000n }] });
  assert.equal(j.verify().ok, true);
  j.entries[1].lines[0].debit = 1n; // quietly lower a past fee
  assert.deepEqual(j.verify(), { ok: false, brokenAt: 1 });
});
test('Ledger: an invoice is matched by exact memo, once, and not below its amount', () => {
  const pays = [{ memo: 'invoice:INV-7', amount: 1000n }, { memo: 'invoice:INV-8', amount: 400n }, { memo: 'invoice:INV-9', amount: 500n }, { memo: 'invoice:INV-9', amount: 500n }];
  assert.equal(matchInvoice(pays, { id: 'INV-7', amount: 1000n }).ok, true);
  assert.equal(matchInvoice(pays, { id: 'INV-8', amount: 500n }).reason, 'amount below the invoice');
  assert.equal(matchInvoice(pays, { id: 'INV-9', amount: 500n }).reason, 'paid more than once');
  assert.equal(matchInvoice(pays, { id: 'INV-1', amount: 1n }).reason, 'no payment with this invoice memo');
});

// ---------- E2Ec (E2, economy): lamport economy ----------
test('E2Ec: one signature costs 5,000 lamports; half is burned', () => {
  assert.deepEqual(networkFee(), { base: 5000n, priority: 0n, total: 5000n, burned: 2500n, toValidator: 2500n });
});
test('E2Ec: the network fee does not depend on the amount; a percentage fee does', () => {
  const fee = networkFee().total;
  const small = 1_000_000n, large = 1_000_000_000_000n; // in lamports
  assert.equal(ppm(fee, small), 5000);
  assert.equal(ppm(fee, large), 0);
  assert.equal(ppm(percentFee(small, 250), small), ppm(percentFee(large, 250), large));
});
test('E2Ec: priority fee = CU price x CU limit / 1,000,000, rounded up, all to the validator', () => {
  const f = networkFee({ microLamportsPerCU: 1001n, computeUnits: 200_000n });
  assert.equal(f.priority, 201n);
  assert.equal(f.toValidator, 2500n + 201n);
});
test('E2Ec formula: r(V) = p + f/V; a fixed part weighs most on small payments, a percentage part on everyone', () => {
  // the same fee schedule (1% + fixed 30 units) on 100 and on 10,000 units
  assert.equal(effectivePpm({ amount: 100n, bps: 100, fixed: 30n }), 310_000);   // 31%
  assert.equal(effectivePpm({ amount: 10_000n, bps: 100, fixed: 30n }), 13_000); // 1.3%
  assert.equal(retentionPpm({ amount: 10_000n, bps: 100, fixed: 30n }), 987_000);
  // only a fixed network fee, in lamports: falls toward zero as the amount grows
  assert.ok(effectivePpm({ amount: 10n ** 9n, fixed: 5000n }) < effectivePpm({ amount: 10n ** 6n, fixed: 5000n }));
});

// ---------- Review of the draft test itself ----------
test('Test review: the draft "challenge window" test passes even when the window does NOT stop finalization', async () => {
  // A finalize that wrongly succeeds (the bug the test was meant to catch):
  const finalizeEarly = async () => 'done';
  // Draft pattern: expect.fail is thrown inside try, caught by the same catch,
  // and its own message contains the expected error name, so the check passes.
  let draftVerdict;
  try {
    await finalizeEarly();
    throw new Error('Expected ChallengeWindowNotExpired, but the transaction went through');
  } catch (err) {
    draftVerdict = err.message.includes('ChallengeWindowNotExpired') ? 'pass' : 'fail';
  }
  assert.equal(draftVerdict, 'pass'); // the draft test would report success: a false positive
  // Our pattern: assert that the call rejects with the right error; a success fails the test.
  await assert.rejects(assert.rejects(finalizeEarly(), /ChallengeWindowNotExpired/));
});

test('QWS-003: Solana backup-key schemes (Dec 3, 2026) against one transaction', async () => {
  const { fits, SOLANA_BACKUP } = await import('./pqc-size-budget.mjs');
  assert.deepEqual(Object.keys(SOLANA_BACKUP), ['Falcon-512', 'ML-DSA-44', 'SLH-DSA-128s']);
  // Falcon-512: the signature alone fits a legacy transaction; with its key only the v1 format.
  assert.equal(fits('Falcon-512', 'legacy', { withPublicKey: false }).fits, true);
  assert.equal(fits('Falcon-512', 'legacy', { withPublicKey: true }).fits, false);
  assert.equal(fits('Falcon-512', 'v1', { withPublicKey: true }).fits, true);
  // ML-DSA-44: only the v1 format, key included (3,902 of 4,096 bytes).
  assert.equal(fits('ML-DSA-44', 'legacy', { withPublicKey: false }).fits, false);
  assert.deepEqual(fits('ML-DSA-44', 'v1', { withPublicKey: true }), { param: 'ML-DSA-44', format: 'v1', used: 3902, limit: 4096, fits: true });
  // SLH-DSA-128s: tiny key, but a 7,856-byte signature fits no single transaction.
  assert.equal(fits('SLH-DSA-128s', 'v1', { withPublicKey: false }).fits, false);
  assert.equal(fits('SLH-DSA-128s', 'v1', { withPublicKey: false }).used, 8026);
});
