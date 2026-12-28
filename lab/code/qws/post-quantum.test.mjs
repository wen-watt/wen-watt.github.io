// The section Time and Ownership (post-quantum/) recomputed: every number it states about Bitcoin is worked out here again from
// the subsidy rule of Bitcoin Core and from block times in our own record, every number about QWS is read from the records, and the
// page keeps its limits: no outside link that bypasses sources.html, and the missing audit stays named. No network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const root = new URL('../../../', import.meta.url), rd = (p) => readFileSync(new URL(p, root), 'utf8');
const page = rd('post-quantum/index.html');
const text = page.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&middot;/g, '·').replace(/\s+/g, ' ');
const f = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// GetBlockSubsidy in Bitcoin Core: 50 BTC >> (height / 210,000), zero from the 64th halving
const sub = (h) => { const e = Math.floor(h / 210000); return e >= 64 ? 0n : 5000000000n >> BigInt(e); };
const minedBefore = (h) => { let t = 0n; for (let e = 0; e * 210000 < h; e++) t += BigInt(Math.min(h, (e + 1) * 210000) - e * 210000) * sub(e * 210000); return t; };
const btc = (sat) => Number(sat) / 1e8;

test('the issuance table follows from the subsidy rule alone', () => {
  const total = minedBefore(64 * 210000);
  assert.equal(total, 2099999997690000n);
  assert.ok(text.includes('20,999,999.9769'));
  let last = 6929999; assert.equal(sub(last), 1n); assert.equal(sub(last + 1), 0n);
  assert.ok(text.includes('6,929,999') && text.includes('1 satoshi'));
  const now = JSON.parse(rd('lab/code/qws/adoption/TRUST-1.json')).notBefore.bitcoin;
  assert.equal(now.height, 981349);
  assert.ok(text.includes(`${f(btc(minedBefore(now.height + 1)), 2)} BTC with it`) && text.includes('3.125 BTC'));
  for (const [h, want] of [[1050000, '20,343,750 BTC'], [2100000, '20,979,492.1875 BTC'], [4830000, '20,999,997.4821 BTC']]) {
    const got = btc(minedBefore(h));
    assert.ok(want.startsWith(f(got, want.includes('.') ? want.split('.')[1].split(' ')[0].length : 0)), `${h}: ${got}`);
    assert.ok(text.includes(want), want);
  }
  assert.equal(sub(1050000), 156250000n); assert.equal(sub(2100000), 4882812n); assert.equal(sub(4830000), 596n);
  assert.ok(text.includes('1.5625 BTC') && text.includes('0.04882812 BTC') && text.includes('596 satoshis'));
});

test('the block interval is measured between two blocks with their times', () => {
  const now = JSON.parse(rd('lab/code/qws/adoption/TRUST-1.json')).notBefore.bitcoin;
  const t0 = Date.parse('2016-01-01T13:29:07Z'), h0 = 391259, genesis = Date.parse('2009-01-03T18:15:05Z');
  assert.ok(rd('sources.html').includes('Mined on January 1, 2016 at 13:29:07 UTC'));
  const since2016 = (Date.parse(now.time) - t0) / 60000 / (now.height - h0), sinceGenesis = (Date.parse(now.time) - genesis) / 60000 / now.height;
  assert.equal(now.height - h0, 590090); assert.ok(text.includes('590,090 blocks'));
  assert.ok(text.includes(`${since2016.toFixed(3)} minutes`) && text.includes(`it is ${sinceGenesis.toFixed(3)}`));
});

test('the block-space arithmetic: one input, two outputs, signature and public key in the witness', () => {
  const nonWitness = 4 + 1 + 41 + 1 + 2 * 43 + 4, vb = (w) => (nonWitness * 4 + w) / 4;
  const schnorr = vb(2 + 1 + 1 + 64), falcon = vb(2 + 1 + 3 + 666 + 3 + 897), mldsa = vb(2 + 1 + 3 + 2420 + 3 + 1312);
  assert.ok(text.includes(`Schnorr ${Math.round(schnorr)} vbytes`), String(schnorr));
  assert.ok(text.includes(`Falcon-512 ${Math.round(falcon)} (${(falcon / schnorr).toFixed(2)} times)`), String(falcon));
  assert.ok(text.includes(`ML-DSA-44 ${f(Math.round(mldsa))} (${(mldsa / schnorr).toFixed(2)} times)`), String(mldsa));
});

test('the numbers about QWS are the numbers of the records', () => {
  const run = JSON.parse(rd('lab/code/qws-rs/devnet/sealed-devnet-keeper.json')).seals.map((s) => s.accepted[0]);
  assert.deepEqual(run.map((x) => x.k), [28, 28]);
  for (const x of run) assert.ok(text.includes(`${f(x.cu)} CU`), String(x.cu));
  assert.ok(text.includes(`${f(Math.round(run[0].cu / 28))} and ${f(Math.round(run[1].cu / 28))} CU per record`));
  const c = JSON.parse(rd('qws/theorems/index.json')).counts, th = JSON.parse(rd('qws/theorems/index.json')).theorems;
  assert.equal(th.length, c.all); assert.equal(th.filter((t) => t.version === 2).length, c.version2);
  assert.ok(text.includes(`${c.all} Lean 4 theorems, ${c.version2} for version 2`) && text.includes(`${c.all} theorems, ${c.version2} of them for version 2`));
  assert.ok(text.includes(`${c.with_named_hypothesis} theorems carry one, 7 of them the signature assumption hUnforge`));
  assert.equal(th.filter((t) => t.needs.includes('hUnforge')).length, 7);
  const chain = JSON.parse(rd('lab/code/qws-rs/devnet/sealed-on-chain.json'));
  assert.ok(text.includes('42 of 42') && JSON.stringify(chain).includes('Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3'));
  for (const r of ['P13', 'P14', 'P15', 'TRUST-1']) {
    const d = JSON.parse(rd(`lab/code/qws/adoption/${r}.json`));
    assert.ok(text.includes(`block ${f(d.notBefore.bitcoin.height)}`), r);
    assert.ok(text.includes(d.written.utc.slice(11, 19) + ' UTC'), r);
  }
});

test('the page keeps its limits', () => {
  const article = page.slice(page.indexOf('<article>'), page.indexOf('</article>'));
  assert.deepEqual([...article.matchAll(/href="(https?:[^"]+)"/g)].map((m) => m[1]), [], 'outside links go through sources.html');
  for (const id of [...article.matchAll(/sources\.html#([\w-]+)"/g)].map((m) => m[1])) assert.ok(rd('sources.html').includes(`id="${id}"`), id);
  assert.ok(text.includes('No third-party security audit has been made.'));
  assert.ok(text.includes('that a proof replaces an audit or is stricter than one'));
  assert.ok(!/\bhas been audited|\baudited by\b|\bprice target|\bwill reach\b/i.test(text));
  assert.ok(text.includes('We give no date for a quantum computer.') && text.includes('carries the responsibility'));
  assert.ok(!/[\u0400-\u04FF]/.test(page), 'no Russian on the site');
});
