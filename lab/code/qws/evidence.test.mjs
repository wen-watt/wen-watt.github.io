// Evidence, one document: EVIDENCE.md is built from evidence.json (tools/qws/evidence.py), and every number of it is the number of a record.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const root = new URL('../../../', import.meta.url), rd = (p) => readFileSync(new URL(p, root), 'utf8'), j = (p) => JSON.parse(rd(p));
const E = j('lab/code/qws/evidence.json'), md = rd('EVIDENCE.md'), C = Object.fromEntries(E.claims.map((c) => [c.id, c]));

test('the numbers of the evidence are the numbers of the records', () => {
  const n = j('qws/theorems/index.json').counts;
  assert.deepEqual(C.theorems.counts, { all: n.all, version2: n.version2, version1: n.version1, with_named_hypothesis: n.with_named_hypothesis });
  assert.ok(C.theorems.claim.startsWith(`${n.all} theorems in Lean 4, ${n.version2} of them for version 2`) && C.theorems.claim.includes(`${n.with_named_hypothesis} of them carry`));
  const w = j('lab/code/qws/wen-record.json');
  assert.equal(C['wen-keys'].mint, w.mints.wen); assert.equal(w.now.wen.mintAuthority, null); assert.equal(w.now.wen.freezeAuthority, null);
  assert.deepEqual(C['wen-origin'].slots, w.steps.map((s) => s.slot));
  assert.deepEqual(C['wen-origin'].supply_now, { raw: w.now.wen.supply, decimals: w.now.wen.decimals, slot: w.now.slot });
  const on = j('lab/code/qws-rs/devnet/sealed-on-chain.json'), q = C['qws-locked'];
  assert.deepEqual([q.program, q.programData, q.slot, q.sha256, on.authority], [on.program, on.programData, on.slot, on.sha256, 'none']);
  assert.equal(q.program, j('tools/qws/status.json').program);
  const keep = j('lab/code/qws-rs/devnet/sealed-devnet-keeper.json'), r = C.refused;
  assert.deepEqual(r.refused, [keep.refused, keep.attempts]); assert.equal(keep.asExpected, true);
  assert.equal(Object.values(on.refused).reduce((a, b) => a + b), r.refused[0]); assert.equal(on.transactions.length, r.transactions);
  assert.ok(r.claim.includes(`${r.refused[0]} bad attempts`));
  const k14 = j('lab/code/qws/result.json').K.find((k) => k.id === 'K14'), s = C.size;
  assert.deepEqual(s.records, k14.value.v2); assert.deepEqual(k14.value.refused, r.refused); assert.equal(k14.value.theorems, n.version2);
  const big = JSON.stringify(keep);
  for (const cu of s.cu) assert.ok(big.includes(`"cu":${cu}`), `${cu} CU stands in the devnet record`);
  const fmt = (x) => x.toLocaleString('en-US');
  assert.ok(s.claim.includes(`${s.records[0]} records fit in one legacy transaction of ${fmt(s.records[1])} bytes`) && s.cu.every((x) => s.claim.includes(`${fmt(x)} CU`)));
  const prov = rd('lab/code/PROVENANCE.md'); for (const x of C.archive.snapshots) assert.ok(prov.includes(x), x);
  assert.ok(rd('lab/code/qws/disclosure/README.md').includes(String(C.disclosure.item)));
  for (const t of C.once.theorems) assert.ok(rd('lab/code/qws-lean/Sealed.lean').includes(`theorem ${t}`) || rd('lab/code/qws-lean/Sorted.lean').includes(`theorem ${t}`), t);
  assert.ok(rd('lab/code/qws-rs/qws-sealed/tests/host.rs').includes(`fn ${C.once.host_test}`));
  assert.ok(rd('lab/code/qws-rs/qws-sealed/src/lib.rs').includes('0x5A'));
});

test('every place of the evidence exists', () => {
  const local = (p) => typeof p === 'string' && !p.startsWith('http') && !p.includes(' ');
  const places = [...E.claims.flatMap((c) => [...c.where, ...c.check.filter(local)]), ...E.policies.map((p) => p.where), ...E.adding.map((a) => a.where), ...E.chain.links.map((l) => l.where)].filter(local);
  const bad = places.map((p) => p.split('#')[0]).filter((p) => !existsSync(new URL(p, root))); assert.deepEqual(bad, []);
  for (const c of E.claims) for (const x of c.check) if (typeof x === 'string' && /^(node|bash) /.test(x)) assert.ok(existsSync(new URL(x.split(' ').at(-1), root)), x);
});

test('EVIDENCE.md says what evidence.json says, with every limit and every door', () => {
  for (const c of E.claims) for (const f of ['claim', 'word', 'how', 'often', 'does_not_say']) { assert.ok(c[f], `${c.id}: ${f}`); assert.ok(md.includes(c[f].replaceAll('|', '\\|')), `${c.id}: ${f}`); }
  for (const x of E.limits) assert.ok(md.includes(`- ${x}`), x);
  assert.ok(E.limits.includes('No third-party security audit has been made.'));
  for (const d of E.doors) assert.ok(md.includes(`](${d.url})`), d.url);
  assert.deepEqual(E.doors.map((d) => d.url).slice(0, 3), ['https://x.com/wenwencoin', 'https://github.com/wen-watt/wen-watt.github.io/issues', 'https://github.com/wen-watt/qws/issues/new/choose']);
  for (const w of ['proved', 'measured', 'dated', 'assumed']) assert.ok(E.words.some((x) => x.word === w));
  for (const c of E.claims) assert.ok(E.words.some((x) => x.word === c.word), c.id);
  assert.equal(md.split('**Wen and QWS.**').length, 2);
  assert.ok(md.includes('](https://wen-watt.github.io/)') && md.includes('[`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html)'));
  assert.ok(!/\b(audited|fastest|unique|encryption)\b|\bthe first\b|\bfirst (to|of its kind)\b/i.test(md), 'words the project does not use');
});

test('the evidence stands beside the rights, and the maps lead to it', () => {
  assert.match(rd('RIGHTS.md'), /\| 10 \| \[EVIDENCE\.md\]\(EVIDENCE\.md\) \|/);
  assert.ok(rd('qws/protocol/index.html').includes('href="../../EVIDENCE.md"'));
  for (const f of ['llms.txt', 'llms-full.txt']) assert.ok(rd(f).includes('https://wen-watt.github.io/EVIDENCE.md'), f);
  assert.ok(rd('.github/workflows/site.yml').includes('tools/qws/evidence.py'));
});

test('project verification: who answers, in the open, with no person and no secret', () => {
  const v = rd('lab/code/PROJECT-VERIFICATION.md'), log = rd('lab/code/ACCESS-CHECKS.md'), txt = rd('access-checks.txt');
  assert.ok(v.includes('> **Wen and QWS.** Wen is a cat on Solana.'), 'the purpose block');
  for (const s of ['No third-party security audit has been made', 'Falcon-512 and ML-DSA-44', 'tested, not proved', 'Nothing runs on mainnet', 'from the account **wen-watt**', 'It does not establish', 'they are not removed', '4-confirm-who-answers.yml', 'access-checks.txt', E.verify.form.split('template=')[1]])
    assert.ok(v.includes(s), s);
  assert.ok(v.includes(j('tools/qws/status.json').program), 'the locked program');
  for (const x of C.archive.snapshots) assert.ok(v.includes(x), x);
  assert.ok(v.includes(`item ${C.disclosure.item}`));
  for (const re of [/one person/i, /prototype/i, /SpaceX/i, /\bxAI\b/, /Grok/i, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, /\bunincorporated\b/i])
    for (const [n, t] of [['PROJECT-VERIFICATION.md', v], ['ACCESS-CHECKS.md', log], ['access-checks.txt', txt]]) assert.ok(!re.test(t), `${n}: ${re}`);
  const local = [...v.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]).filter((l) => !l.startsWith('http')).map((l) => l.split('#')[0]);
  assert.deepEqual(local.filter((l) => !existsSync(new URL(l, new URL('lab/code/', root)))), []);
  // every published line of the site file stands in the log, and the log only grows
  const lines = txt.split('\n').filter((l) => l && !l.startsWith('#'));
  for (const l of lines) { assert.match(l, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} \| #\d+ \| .{3,80}$/, l); assert.ok(log.includes(l.split(' | ')[2]), l); }
  assert.ok(md.includes('**Who answers.**') && md.includes('PROJECT-VERIFICATION.md'));
});
