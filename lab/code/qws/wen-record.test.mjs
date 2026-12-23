// Where WEN comes from: the record read from the network, against the words that we use about it. No network here; tools/read-wen-record.mjs reads it again every day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const at = (p) => new URL(p, import.meta.url), raw = (p) => readFileSync(at(p), 'utf8'), r = JSON.parse(raw('./wen-record.json')), step = (id) => r.steps.find((s) => s.id === id), WEN = 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk', NFT = 'FumKKEEuQj8ZHqJi7Pj7uVCmjpGN5iv4nZdEeqPTuRM1';
const n = (x) => BigInt(x).toLocaleString('en-US'), units = (s) => { const d = s.slice(-5).replace(/0+$/, ''); return n(s.slice(0, -5)) + (d && `.${d}`); };
test('the poem, its NFT, the mint, the whole supply, the burn: one chain, in this order', () => {
  assert.deepEqual(r.mints, { wen: WEN, nft: NFT }); assert.equal(r.readOnly, true); assert.deepEqual(r.steps.map((s) => s.id), ['nft', 'deposit', 'mint', 'supply', 'burn']);
  for (let i = 1; i < r.steps.length; i += 1) assert.ok(r.steps[i].slot > r.steps[i - 1].slot && r.steps[i].time > r.steps[i - 1].time);
  assert.ok(r.oneSigner); assert.equal(step('nft').name, 'Wen Poem'); assert.equal(step('nft').made, '1'); assert.equal(step('nft').mintAuthorityAfter, null);
  assert.deepEqual(step('deposit').names, [NFT, WEN], 'one transaction names both'); assert.equal(step('deposit').heldBy, step('mint').mintAuthority, 'the address that holds the poem is the one that made WEN'); assert.equal(step('supply').by, step('deposit').heldBy);
  assert.equal(step('mint').freezeAuthority, null); assert.equal(step('supply').made, '100000000000000000'); assert.equal(step('supply').mintAuthorityAfter, null); assert.deepEqual(step('supply').instructions, ['FractionalizeWenft']);
  const b = JSON.parse(raw('./wen-birth.json')); assert.equal(b.steps[0].signature, step('mint').signature); assert.equal(b.steps[1].signature, step('supply').signature);
  assert.equal(r.now.nft.amount, '1'); assert.equal(r.now.nft.heldBy, step('deposit').heldBy); assert.equal(r.now.nft.inAccount, step('deposit').into); assert.equal(r.now.nft.transactionsOfTheAccount, 1);
  assert.equal(r.now.wen.mintAuthority, null); assert.equal(r.now.wen.freezeAuthority, null); assert.equal(BigInt(r.now.wen.supply) + BigInt(r.gone), BigInt(step('supply').made)); assert.ok(BigInt(step('burn').burned) <= BigInt(r.gone));
});
test('the time of a post is the time inside its number', () => {
  for (const s of r.said) assert.equal(new Date(Number((BigInt(s.post.split('/').pop()) >> 22n) + 1288834974657n)).toISOString(), s.time, s.who);
  assert.equal(r.said[0].who, '@weremeow'); assert.equal(r.said[0].time.slice(0, 19), '2023-12-23T16:00:10');
});
test('the protocol says what the record holds, puts it first, and claims nothing', () => {
  const t = raw('../PROTOCOL.md'), zero = t.slice(t.indexOf('## 0. Where WEN comes from'), t.indexOf('## 1. ')), ten = t.slice(t.indexOf('## 10. '), t.indexOf('## 11. ')); assert.ok(zero.length > 1000);
  for (const s of r.steps) assert.ok(zero.includes(s.signature) && zero.includes(n(s.slot)) && zero.includes(s.time.slice(11, 19)), s.id);
  for (const x of [NFT, '@weremeow', 'Ovols', 'Jupiter', units(step('burn').burned), 'We have not seen a document that says which rights went with the gift', 'No licence of ours covers anything in this section', 'leave it as it is']) assert.ok(zero.includes(x), x);
  assert.ok(zero.includes(r.said[0].post) && zero.includes(r.said[1].post)); for (const x of [units(r.now.wen.supply), units(r.gone), n(r.now.slot), r.now.time.slice(11, 19), r.run]) assert.ok(ten.includes(x), x);
  assert.doesNotMatch(zero, /transferred the copyright|we own|our token|first ever|price/i);
  const nine = t.slice(t.indexOf('## 9. '), t.indexOf('## 10. ')); assert.ok(nine.includes('NIST did not check, sign or approve this protocol') && nine.includes('It is no approval by any of them'));
});
test('RIGHTS.md begins with WEN, then our place, then QWS and the rights of use', (t) => {
  const f = [at('../../../RIGHTS.md'), at('../RIGHTS.md')].find((u) => existsSync(fileURLToPath(u))); if (!f) return t.skip('no RIGHTS.md here');
  const s = readFileSync(f, 'utf8'), p = ['## Where WEN comes from', '**Our place.**', '## What holds for you', '## The line to copy', '## What belongs to the rights', '## Who decides', '## What the date proves'].map((x) => s.indexOf(x)); assert.ok(p.every((x, i) => x > 0 && (!i || x > p[i - 1])), p.join());
  for (const x of [units(step('burn').burned), '16:00:10', '05:03:37', '05:51:25', '16:32:11']) assert.ok(s.includes(x), x);
});
test('About Wen and the policy say how each link is confirmed, and that one does not vouch for the other', (t) => {
  const root = at('../../../'), has = (f) => existsSync(fileURLToPath(new URL(f, root))); if (!has('about.html')) return t.skip('the pages live in the main repository');
  for (const f of ['about.html', 'AI-POLICY.md']) { const s = readFileSync(new URL(f, root), 'utf8'); for (const x of ['check-wen-record.yml', 'devnet-programs.yml', 'wen-record.json', 'P1 to P15', 'WEN does not vouch for QWS, and QWS does not speak for WEN', 'none of them checked or approved a text', 'No third-party security audit has been made']) assert.ok(s.includes(x), `${f}: ${x}`); }
  const a = readFileSync(new URL('about.html', root), 'utf8'); for (const x of ['16:00:10', '981,310', '981,312', '981,322', '981,332']) assert.ok(a.includes(x), x);
});
