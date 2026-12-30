// The adoption record P13 between its two clocks: exact bytes, the files it names, and the times that outside servers signed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FOUNDATION, check } from './naming.mjs';
const at = (p) => fileURLToPath(new URL(p, import.meta.url)), raw = (p) => readFileSync(at(p)), sha = (b) => createHash('sha256').update(b).digest('hex');
const bytes = raw('./adoption/P13.json'), r = JSON.parse(bytes), H = '3c23c02b3248a454e388810117d863f0b9c8cbb7eb1c4f4f34c4d92df17a3fb0';
const stamp = (f) => { const b = raw(`./adoption/${f}`); assert.ok(b.includes(Buffer.from(H, 'hex')), f); const [, y, mo, d, h, mi, s] = b.toString('latin1').match(/(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)Z/); return new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}Z`); };
test('the record is the one that was signed, and it names the ground and every decision before it', () => {
  assert.equal(sha(bytes), H); assert.deepEqual(r.foundation, FOUNDATION); assert.equal(r.decision, 'P13'); assert.equal(r.protocol.revision, '1.0');
  const p = JSON.parse(raw('./provenance.json')); assert.deepEqual(r.decisions, p.decisions.slice(0, 13).map(({ code: id, mergedAt, commit, sha256 }) => ({ id, mergedAt, commit, sha256 })));
});
test('two clocks: the values inside came first, the signatures of others after, two minutes apart', () => {
  const before = Object.values(r.notBefore).map((x) => new Date(x.time)), after = ['P13.digicert.tsr', 'P13.sslcom.tsr'].map(stamp);
  assert.equal(before.length, 3); for (const a of after) for (const b of before) assert.ok(b <= a);
  assert.ok(after[0] - new Date(r.notBefore.nist.time) <= 130_000); assert.equal(after[0].toISOString(), '2026-12-23T10:49:03.000Z');
  const s = JSON.parse(raw('./adoption/P13.sigstore.json')), said = JSON.parse(Buffer.from(s.dsseEnvelope.payload, 'base64'));
  assert.equal(said.subject[0].digest.sha256, H); assert.ok(JSON.stringify(said.predicate).includes('wen-watt/wen-watt.github.io'));
  assert.ok(raw('./adoption/P13.json.ots').includes(Buffer.from(H, 'hex')));
});
test('openssl accepts both timestamps', (t) => {
  const ca = '/etc/ssl/certs/ca-certificates.crt'; if (!existsSync(ca) || spawnSync('openssl', ['version']).status !== 0) return t.skip('no openssl or no list of certificates here');
  for (const f of ['digicert', 'sslcom']) { const x = spawnSync('openssl', ['ts', '-verify', '-data', at('./adoption/P13.json'), '-in', at(`./adoption/P13.${f}.tsr`), '-CAfile', ca], { encoding: 'utf8' }); assert.match(x.stdout + x.stderr, /Verification: OK/, f); }
});
test('the files in the record are the files of its commit', (t) => {
  const git = (...a) => execFileSync('git', a, { cwd: at('.'), maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  try { git('cat-file', '-e', `${r.commit}^{commit}`); } catch { return t.skip('this clone does not hold the commit of the main repository'); }
  assert.ok(r.files.length >= 19); for (const f of r.files) assert.equal(sha(git('show', `${r.commit}:lab/code/${f.path}`)), f.sha256, f.path);
});
test('the record for the registries on devnet names this adoption before the act, and its bytes are fixed', () => {
  const m = raw('./naming/adoption-devnet.json'), j = JSON.parse(m);
  assert.deepEqual(check(j, JSON.parse(raw('./provenance.json'))), []); assert.equal(j.implementation.artifactSha256, H);
  assert.equal(sha(m), 'f1b44066dbec5fe98a38b4ee3c11fe0776702a09a999a5b92a271b39767aa6ee', 'the name under the seal is a hash of these exact bytes');
});

test('P14, section 11 of the protocol: the same two clocks, two seconds apart, and the text of version 1.1', (t) => {
  const b = raw('./adoption/P14.json'), j = JSON.parse(b), h = 'cff143fd251d73aa1422c978e2715177d82407d4a324e790382e7139adeecd75', p = JSON.parse(raw('./provenance.json')); assert.equal(sha(b), h);
  assert.deepEqual(j.foundation, FOUNDATION); assert.equal(j.decision, 'P14'); assert.equal(j.protocol.revision, '1.1');
  assert.deepEqual(j.decisions, p.decisions.slice(0, 14).map(({ code: id, mergedAt, commit, sha256 }) => ({ id, mergedAt, commit, sha256 })));
  for (const f of ['digicert', 'sslcom']) { const x = raw(`./adoption/P14.${f}.tsr`); assert.ok(x.includes(Buffer.from(h, 'hex')), f); assert.ok(x.toString('latin1').includes('20261223124117Z'), f); }
  for (const v of Object.values(j.notBefore)) assert.ok(new Date(v.time) <= new Date('2026-12-23T12:41:17Z'));
  assert.ok(raw('./adoption/P14.json.ots').includes(Buffer.from(h, 'hex'))); const s = JSON.parse(raw('./adoption/P14.sigstore.json')); assert.equal(JSON.parse(Buffer.from(s.dsseEnvelope.payload, 'base64')).subject[0].digest.sha256, h);
  for (const x of ['theorems settle the rule', 'Older patents', 'carries the responsibility', 'Git completes what is published elsewhere']) assert.ok(j.statement.includes(x), x);
  const f = j.files.find((x) => x.path === 'PROTOCOL.md').sha256; assert.equal(f, p.decisions.find((d) => d.code === 'P14').sha256, 'the text in the record is the text of the decision');
});

test('P15, where WEN comes from: WEN is read first, then the time is asked for', (t) => {
  const b = raw('./adoption/P15.json'), j = JSON.parse(b), h = '1fd909ea17b1204da956de6613a1c9268007252d556aabe41013ed319fb07ef0', p = JSON.parse(raw('./provenance.json')), at = new Date('2026-12-23T15:19:38Z'); assert.equal(sha(b), h);
  assert.deepEqual(j.foundation, FOUNDATION); assert.equal(j.decision, 'P15'); assert.equal(j.protocol.revision, '1.2');
  assert.deepEqual(j.decisions, p.decisions.slice(0, 15).map(({ code: id, mergedAt, commit, sha256 }) => ({ id, mergedAt, commit, sha256 })));
  for (const f of ['digicert', 'sslcom']) { const x = raw(`./adoption/P15.${f}.tsr`); assert.ok(x.includes(Buffer.from(h, 'hex')), f); assert.ok(x.toString('latin1').includes('20261223151938Z'), f); }
  for (const k of ['nist', 'solana']) assert.ok(new Date(j.notBefore[k].time) <= at, k); assert.equal((new Date(j.notBefore.bitcoin.time) - at) / 1000, 242, 'the clock of the miner runs ahead, and the README says so');
  assert.ok(raw('./adoption/README.md').toString().includes('four minutes and two seconds ahead'));
  assert.ok(raw('./adoption/P15.json.ots').includes(Buffer.from(h, 'hex'))); const s = JSON.parse(raw('./adoption/P15.sigstore.json')); assert.equal(JSON.parse(Buffer.from(s.dsseEnvelope.payload, 'base64')).subject[0].digest.sha256, h);
  for (const x of ['WEN comes from stands first', '@weremeow', 'no right in the poem', 'They are no approval by those who give them']) assert.ok(j.statement.includes(x), x);
  const f = (q) => j.files.find((x) => x.path === q).sha256; assert.equal(f('PROTOCOL.md'), p.decisions.find((d) => d.code === 'P15').sha256, 'the text in the record is the text of the decision'); assert.equal(f('qws/wen-record.json'), sha(raw('./wen-record.json')), 'the record of WEN that was read before the time was asked for');
});

test('the name of P13 stands under both seals on devnet: the keeper record, checked without the network', async () => {
  const { check: whole } = await import('../qws-rs/devnet/name-check.mjs'), rec = JSON.parse(raw('../qws-rs/devnet/name-devnet-keeper.json')), out = await whole(rec); assert.ok(out);
  assert.deepEqual([rec.steps.length, rec.refused, rec.attempts, rec.asExpected], [33, 6, 6, true]); const md = raw('./adoption/README.md').toString(), n = (x) => x.toLocaleString('en-US');
  assert.deepEqual(rec.seals.map((s) => [s.seal, s.registry, s.slot, s.cu, s.named]), [['Falcon-512', '5mTbfDV6pcvtfb2vir456gEWrEYAYqyusiEmqoqSbako', 536226735, 176459, true], ['ML-DSA-44', '85hiAxKysNXGupNTCm8yBziSeGrNzq2kf8GKpiMQvwHB', 536227215, 272407, true]]);
  for (const s of rec.seals) assert.ok(md.includes(s.registry) && md.includes(n(s.slot)) && md.includes(s.time.slice(11, 19)), s.seal);
  assert.ok(new Date(rec.seals[0].time) > new Date('2026-12-23T10:49:03Z'), 'the name went in after the adoption was signed');
});

test('P13, P14, P15, TRUST-1 and KERNELS-1 stand in blocks of Bitcoin: the finished proofs name them', () => {
  const tag = Buffer.from('0588960d73d71901', 'hex'), blocks = (f) => { const b = raw(f), out = []; for (let i = b.indexOf(tag); i >= 0; i = b.indexOf(tag, i + 1)) { let x = 0, s = 0, p = i + tag.length + 1; for (;;) { const v = b[p++]; x += (v & 127) * 2 ** s; s += 7; if (v < 128) break; } out.push(x); } return [...new Set(out)].sort(); };
  for (const c of ['P13', 'P14']) assert.deepEqual(blocks(`./adoption/${c}.json.ots`), [981310, 981312], c);
  assert.deepEqual(blocks('./adoption/P15.json.ots'), [981322, 981332], 'P15'); assert.deepEqual(blocks('./adoption/TRUST-1.json.ots'), [981353, 981360, 981385], 'TRUST-1'); assert.deepEqual(blocks('./adoption/KERNELS-1.json.ots'), [982304, 982305, 982313], 'KERNELS-1');
  assert.equal(raw('./adoption/README.md').toString().split('in blocks 981,310 and 981,312').length, 3); assert.ok(raw('./adoption/README.md').toString().includes('in blocks 981,322 and 981,332')); assert.ok(raw('./adoption/README.md').toString().includes('in blocks 982,304, 982,305 and 982,313')); assert.ok(raw('./adoption/README.md').toString().includes('in blocks 981,353, 981,360 and 981,385'));
});

test('the trust model says what the three records say, and never calls a date an approval', () => {
  const m = JSON.parse(raw('./adoption/trust-model.json')), ids = m.nodes.map((n) => n.id); assert.deepEqual(ids, ['bitcoin', 'nist', 'digicert', 'ssl', 'solana', 'sigstore', 'archive', 'seals', 'wen']);
  for (const x of m.records) {
    const b = raw(`./adoption/${x.id}.json`), j = JSON.parse(b), hms = (d) => new Date(d).toISOString().slice(11, 19), log = JSON.parse(raw(`./adoption/${x.id}.sigstore.json`)).verificationMaterial.tlogEntries[0];
    assert.equal(sha(b), x.sha256); assert.equal(hms(j.notBefore.nist.time), x.nist); assert.equal(hms(j.notBefore.solana.time), x.solana); assert.equal(hms(Number(log.integratedTime) * 1000), x.sigstore);
    for (const [k, f] of [['digicert', 'digicert'], ['ssl', 'sslcom']]) assert.ok(raw(`./adoption/${x.id}.${f}.tsr`).toString('latin1').includes(`20261223${x[k].replaceAll(':', '')}Z`), x.id + k);
    assert.ok(x.solana <= x.digicert && x.nist <= x.ssl); for (const b2 of x.bitcoin) assert.match(m.transactions[b2], /^[0-9a-f]{64}$/);
  }
  const all = JSON.stringify(m); assert.ok(all.includes('no one named here has checked or approved a text')); for (const bad of ['audited by', 'certified by', 'approved by NIST', 'fastest', 'the only']) assert.ok(!all.includes(bad), bad);
  for (const [a, b] of m.edges) for (const id of [a, b]) assert.ok(ids.includes(id) || ['record', 'bitcoin-before'].includes(id), id);
});
test('the technical disclosure: the file is the one that the README names, and it is called neither a patent nor an approval', () => {
  const md = raw('./disclosure/README.md').toString(); assert.ok(md.includes(sha(raw('./disclosure/WEN-QWS-Technical-Disclosure-231226-Wen-open-lab.pdf')))); assert.ok(md.includes('It is no patent, no registration of a right and no approval.'));
});
test('the trust proof is built from the model, and the witness can date it as a document that is no decision', () => {
  const t = raw('../TRUST-PROOF.md').toString(), m = JSON.parse(raw('./adoption/trust-model.json')), w = raw('./adoption/witness.mjs').toString();
  for (const x of m.nodes) for (const k of ['say', 'plain', 'engineer', 'closes', 'assumes', 'breaks']) assert.ok(t.includes(x[k]), `${x.id} ${k}: run python3 tools/qws/trust.py`);
  for (const x of [...m.holds_if, ...m.says_nothing_about, m.rule, `Version ${m.version}.`, 'It is a document and no decision', 'No third-party security audit has been made.']) assert.ok(t.includes(x), x);
  assert.ok(w.includes("'TRUST-1'") && w.includes("path: 'TRUST-PROOF.md'") && w.includes("format: DOC ? 'QWS/document/v0' : 'QWS/adoption/v0'"));
});
test('TRUST-1: the trust proof has its date, one second wide, and version 1.0 stays the text that was signed', () => {
  const b = raw('./adoption/TRUST-1.json'), j = JSON.parse(b), h = '61b9728f310d4c8c517bb94cc2c6c65cc9f57cab74af5f9fc487171edfc17185', at = new Date('2026-12-23T21:28:48Z'), f = (p) => j.files.find((x) => x.path === p).sha256; assert.equal(sha(b), h);
  assert.deepEqual([j.format, j.document, j.version, j.decision], ['QWS/document/v0', 'TRUST-1', '1.0', undefined]); assert.deepEqual(j.foundation, FOUNDATION); assert.ok(j.statement.startsWith('This is a document and no decision'));
  for (const v of Object.values(j.notBefore)) assert.ok(new Date(v.time) <= at); assert.equal((at - new Date(j.notBefore.solana.time)) / 1000, 1);
  for (const s of ['digicert', 'sslcom']) { const x = raw(`./adoption/TRUST-1.${s}.tsr`); assert.ok(x.includes(Buffer.from(h, 'hex')), s); assert.ok(x.toString('latin1').includes('20261223212848Z'), s); }
  assert.ok(raw('./adoption/TRUST-1.json.ots').includes(Buffer.from(h, 'hex'))); assert.equal(JSON.parse(Buffer.from(JSON.parse(raw('./adoption/TRUST-1.sigstore.json')).dsseEnvelope.payload, 'base64')).subject[0].digest.sha256, h);
  if (JSON.parse(raw('./adoption/trust-model.json')).version === '1.0') for (const [p, x] of [['TRUST-PROOF.md', '../TRUST-PROOF.md'], ['qws/adoption/trust-model.json', './adoption/trust-model.json']]) assert.equal(sha(raw(x)), f(p), `${p} has changed: give it version 1.1 and a record of its own`);
  for (const p of ['P13', 'P14', 'P15']) for (const x of ['json', 'digicert.tsr', 'sslcom.tsr', 'sigstore.json']) assert.equal(sha(raw(`./adoption/${p}.${x}`)), f(`qws/adoption/${p}.${x}`), p + x);
  assert.ok(raw('./adoption/README.md').toString().includes(h));
});
test('one command checks every date: right as it stands, wrong when a byte is changed', async (t) => {
  const { RECORDS, offline } = await import('./adoption/verify.mjs'), { cpSync, mkdtempSync, writeFileSync, rmSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { join } = await import('node:path');
  assert.deepEqual(RECORDS, ['P13', 'P14', 'P15', 'TRUST-1', 'KERNELS-1']); const all = RECORDS.map(offline); for (const o of all) assert.ok(o.line.every(([ok]) => ok !== false), o.name);
  assert.deepEqual(all.map((o) => [o.window.nist, o.window.solana]), [[123, 2], [77, 2], [98, 2], [108, 1], [94, 1]]);
  assert.deepEqual(all[2].blocks.map((x) => [x.height, x.root.slice(0, 8)]), [[981322, '7aa92726'], [981332, '2ea34d5e']], 'the same roots as the client of OpenTimestamps');
  const md = raw('./reviews/open-eyes-2026-12-23.md').toString(); for (const o of all.filter((x) => x.day === '2026-12-23')) assert.ok(md.includes(`| ${o.name} | ${o.window.nist} seconds | ${o.window.solana} second${o.window.solana === 1 ? '' : 's'} |`), o.name);
  const d = mkdtempSync(join(tmpdir(), 'dates-')); t.after(() => rmSync(d, { recursive: true, force: true })); const run = () => spawnSync('node', [join(d, 'verify.mjs')], { encoding: 'utf8' });
  cpSync(at('./adoption'), d, { recursive: true }); assert.equal(run().status, 0);
  const s = JSON.parse(raw('./adoption/P15.sigstore.json')); s.dsseEnvelope.signatures[0].sig = JSON.parse(raw('./adoption/P14.sigstore.json')).dsseEnvelope.signatures[0].sig; writeFileSync(join(d, 'P15.sigstore.json'), JSON.stringify(s)); const x = run(); assert.equal(x.status, 1); assert.match(x.stdout, /WRONG the public log/);
  cpSync(at('./adoption'), d, { recursive: true }); writeFileSync(join(d, 'P14.json'), raw('./adoption/P14.json').toString().replace('version 1.1', 'version 1.2')); assert.notEqual(run().status, 0, 'one changed word');
});
test('KERNELS-1: the record of the second opinions is a document and no decision, at version 1.0', () => {
  const k = raw('../qws-lean/KERNELS.md').toString(), w = raw('./adoption/witness.mjs').toString();
  assert.ok(w.includes("'KERNELS-1': { path: 'qws-lean/KERNELS.md', version: '1.0'"));
  for (const x of ['Version 1.0.', 'It is a document and no decision', '[`KERNELS-1`](../qws/adoption/README.md)', 'none has been made']) assert.ok(k.includes(x), x);
});
test('KERNELS-1: the second opinions have their date, one second wide, and version 1.0 stays the text that was dated', () => {
  const b = raw('./adoption/KERNELS-1.json'), j = JSON.parse(b), h = '8455d2d6eac7aea3ba8ac40c7c8b23fccaddabd52be4e4ac073a6ed0130c27fd', at = new Date('2026-12-30T11:55:33Z'), f = (p) => j.files.find((x) => x.path === p).sha256; assert.equal(sha(b), h);
  assert.deepEqual([j.format, j.document, j.version, j.decision], ['QWS/document/v0', 'KERNELS-1', '1.0', undefined]); assert.deepEqual(j.foundation, FOUNDATION); assert.ok(j.statement.startsWith('This is a document and no decision'));
  for (const v of Object.values(j.notBefore)) assert.ok(new Date(v.time) <= at); assert.equal((at - new Date(j.notBefore.solana.time)) / 1000, 0);
  for (const p of ['qws-lean/KERNELS.md', 'qws-lean/kernels.sh', 'qws-lean/check.sh', 'qws-lean/Sealed.lean', 'qws-lean/Sorted.lean']) assert.equal(sha(raw(`../${p}`)), f(p), `${p}: version 1.0 is frozen; a change is a new version with a new record`);
  for (const s of ['digicert', 'sslcom']) assert.ok(raw(`./adoption/KERNELS-1.${s}.tsr`).includes(Buffer.from(h, 'hex')), s);
  assert.ok(raw('./adoption/KERNELS-1.json.ots').includes(Buffer.from(h, 'hex'))); assert.ok(raw('./adoption/README.md').toString().includes(h));
});
