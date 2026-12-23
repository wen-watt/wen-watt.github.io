// The result (result.json, codes K1..K14, S1..S5, L1..L8) against the records, the source and the pages that carry it. No network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const raw = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const j = (p) => JSON.parse(raw(p));
const R = j('./result.json');
const K = Object.fromEntries(R.K.map((x) => [x.id, x]));
const a = j('../qws-rs/devnet/pq6-devnet-keeper.json'), b = j('../qws-rs/devnet/pq6-devnet-6nit2t-keeper.json');
const f = (n) => n.toLocaleString('en-US');

test('codes are complete and in order', () => {
  assert.deepEqual(R.K.map((x) => x.id), Array.from({ length: 14 }, (_, i) => `K${i + 1}`));
  assert.deepEqual(R.S.map((x) => x.id), ['S1', 'S2', 'S3', 'S4', 'S5']);
  assert.deepEqual(R.L.map((x) => x.id), Array.from({ length: 8 }, (_, i) => `L${i + 1}`));
  assert.deepEqual(R.W.map((x) => x.id), Array.from({ length: 13 }, (_, i) => `W${i + 1}`));
  for (const x of R.W) for (const s of x.src) assert.ok(existsSync(new URL('../' + s, import.meta.url)), `${x.id} ${s}`);
  for (const x of R.K) for (const s of x.src) assert.ok(existsSync(new URL('../' + s.split('#')[0], import.meta.url)), s);
});
test('K4: sizes', () => {
  const s = j('./pq6-sizes.json');
  assert.equal(s.legacy.pq6Layout17, K.K4.value.sealed[1]);
  assert.equal(455 + 47 * 61, K.K4.value.sealed_v1[1]);
  assert.equal(198 + 46 * 22, K.K4.value.plain[1]);
  for (const [, n] of Object.values(K.K4.value)) assert.ok(K.K4.text.includes(f(n)));
});
test('K5: work on devnet; the same 17 records, two registries', () => {
  assert.deepEqual(K.K5.value.falcon, [a, b].map((r) => r.seals['Falcon-512'].batch.cu));
  assert.deepEqual(K.K5.value.mldsa, [a, b].map((r) => r.seals['ML-DSA-44'].batch.cu));
  for (const r of [a, b]) assert.notEqual(r.seals['Falcon-512'].registry, r.seals['ML-DSA-44'].registry);
  assert.match(raw('../qws-rs/devnet/pq6.ts'), /const proof = \(i: number\) => Buffer\.alloc\(32, i \+ 1\)/);
});
test('K6: work in the VM', () => {
  const rows = j('../qws-rs/tests-svm/pq6-vm-ci.json').runs.flatMap((r) => r.rows);
  const cu = (seal, k) => rows.filter((x) => x.seal === seal && x.k === k).map((x) => x.cu);
  assert.ok(cu('ML-DSA-44', 49).every((x) => x === K.K6.value.mldsa49) && cu('ML-DSA-44', 61).every((x) => x === K.K6.value.mldsa61));
  assert.deepEqual([Math.min(...cu('Falcon-512', 49)), Math.max(...cu('Falcon-512', 49))], K.K6.value.falcon49);
  assert.deepEqual([Math.min(...cu('Falcon-512', 61)), Math.max(...cu('Falcon-512', 61))], K.K6.value.falcon61);
});
test('K7: transactions before the first seal, counted in the record', () => {
  const n = b.steps.map((s) => s.name);
  const own = (seal, word) => {
    const end = n.indexOf(`${seal}: batch of 17 + seal in one transaction`);
    return n.slice(0, end).filter((x) => !x.includes('refusal') && !x.includes('other') && (x.startsWith(`${seal}:`) || (!/^(Falcon-512|ML-DSA-44)/.test(x) && x.includes(word))));
  };
  const fa = own('Falcon-512', 'Falcon'), ml = own('ML-DSA-44', 'ML-DSA');
  assert.deepEqual([fa.length, fa.filter((x) => x.includes('signature')).length], K.K7.value.falcon);
  assert.deepEqual([ml.length, ml.filter((x) => x.includes('signature')).length], K.K7.value.mldsa);
});
test('K8: 44 of 44, five codes', () => {
  const all = [...a.s1, ...b.s1];
  assert.equal(all.length, K.K8.value.total);
  assert.ok(all.every((x) => x.got === x.want));
  assert.equal(new Set(a.s1.map((x) => x.name)).size, K.K8.value.cases);
  assert.deepEqual([...new Set(all.map((x) => x.got))].sort((x, y) => x - y), K.K8.value.codes);
});
test('K9, K10: room, and accounts that can never be mistaken for each other', () => {
  assert.equal(44 + 32 * K.K9.value.capacity, K.K9.value.bytes);
  assert.match(raw('../qws-rs/devnet/pq6.ts'), /44 \+ 32 \* 64/);
  const m = raw('../qws-rs/qws-core/src/threshold.rs').match(/pub const SPACE: usize = ([^;]+);/)[1].replace('MAX_SIGNERS', '9');
  assert.match(m, /^[0-9 +*]+$/);
  const space = m.split('+').reduce((t, x) => t + x.split('*').reduce((q, y) => q * Number(y), 1), 0);
  assert.equal(space, K.K10.value.other);
  assert.notEqual((space - 44) % 32, 0);
  assert.equal(64 - 2 * 22, 20);
  assert.equal(64 - 3 * 17, 13);
});
test('K11, K12: hash and authority', () => {
  const v = j('../qws-rs/devnet/pq6-verified-deploy.json');
  assert.equal(v.hash.on_chain, K.K11.value.hash);
  assert.equal(v.program, K.K11.value.program);
  assert.equal(new Set(K.K12.value.programs).size, 5);
});
test('K13: 30 theorem names, and the three assumptions exist by name', () => {
  const q = raw('../qws-lean/QWS.lean'), bi = raw('../qws-lean/Binding.lean');
  assert.equal((q.match(/^theorem /gm) || []).length, 16);
  assert.equal((bi.match(/^theorem /gm) || []).length, 14);
  for (const h of ['hUnforge', 'hD', 'hinj']) assert.ok(bi.includes(h), h);
});
test('K1: the entry can be recomputed from the text of K1', () => {
  const L = (x) => { const n = Buffer.alloc(4); n.writeUInt32BE(x.length); return Buffer.concat([n, x]); };
  const t = Buffer.alloc(8); t.writeBigUInt64LE(2027n);
  const e = createHash('sha256').update(Buffer.concat([Buffer.from('QWS-001/nullifier/v0'), Buffer.alloc(32, 1), Buffer.alloc(32, 2), Buffer.alloc(32, 3), t].map(L))).digest();
  assert.equal(e.length, 32);
  const src = raw('../qws-rs/qws-core/src/nullifier.rs');
  assert.ok(src.includes('to_be_bytes') && src.includes('epoch.to_le_bytes()') && src.includes('b"QWS-001/nullifier/v0"'));
});
test('the readable page says what the data says', () => {
  const md = raw('../RESULT.md');
  for (const x of [...R.K, ...R.S, ...R.L, ...R.W]) assert.ok(md.includes(x.text), x.id);
  assert.ok(md.includes(R.guarantee));
});
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/&middot;/g, '·').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&rsquo;/g, '’');
const page = new URL('../../../qws/key/index.html', import.meta.url);
test('the key page carries every code, with its anchor and its words', { skip: !existsSync(page) }, () => {
  const h = readFileSync(page, 'utf8'), t = strip(h);
  for (const x of [...R.K, ...R.S, ...R.L, ...R.W]) { assert.ok(h.includes(`id="${x.id}"`), x.id); assert.ok(t.includes(x.text), x.id + ' text'); }
  for (const m of R.message) assert.ok(t.includes(m.text), m.id);
});
test('the message: nine parts, each fits one post, each points at an existing anchor', () => {
  assert.equal(R.message.length, 9);
  const ids = new Set([...R.K, ...R.S, ...R.L].map((x) => x.id).concat('sealed', 'limits'));
  for (const m of R.message) {
    assert.ok(m.text.replace(/https?:\/\/\S+/g, 'x'.repeat(23)).length <= 280, m.id);
    const a = m.text.match(/qws\/key\/#(\w+)/);
    if (m.id !== 'main') assert.ok(a && ids.has(a[1]), m.id);
  }
});
test('the message says the numbers of the constants', () => {
  const t = R.message.map((m) => m.text).join('\n'), v = (i) => K[i].value;
  for (const n of [...v('K5').falcon, ...v('K5').mldsa, v('K6').mldsa61, v('K4').plain[1], v('K4').sealed[1], v('K4').sealed_v1[1], v('K10').other]) assert.ok(t.includes(String(n)), String(n));
  assert.ok(t.includes(`F ${v('K7').falcon[0]}, M ${v('K7').mldsa[0]}`));
  assert.ok(t.includes(v('K11').hash.slice(0, 8)) && t.includes(v('K11').hash.slice(-4)));
  assert.equal(198 + 46 * 23, 1256);
  assert.ok(2 * 22 < 64 && 64 <= 3 * 22 && 61 + 3 === 64);
});
test('W3, W10: the hash of the registries and the axioms of all 30 theorems', () => {
  const g = j('./digests.json').registry.sha256, w = Object.fromEntries(R.W.map((x) => [x.id, x.text]));
  assert.ok(w.W3.includes(`${g.slice(0, 8)}..${g.slice(-4)}`));
  const ax = raw('../qws-lean/Axioms.lean');
  assert.equal((ax.match(/^#print axioms /gm) || []).length, K.K13.value.theorems);
  for (const m of raw('../qws-lean/QWS.lean').matchAll(/^theorem (\w+)/gm)) assert.ok(ax.includes(`QWS.${m[1]}\n`), m[1]);
  for (const m of raw('../qws-lean/Binding.lean').matchAll(/^theorem (\w+)/gm)) assert.ok(ax.includes(`QWS.Binding.${m[1]}\n`), m[1]);
});
test('K14: version 2 says what its record, its code and its theorems say', () => {
  const v = K.K14.value, vm = j('../qws-rs/tests-svm/qws007-vm.json').rows;
  assert.deepEqual(vm.map((r) => r.cuNearFull), v.vm_cu);
  assert.deepEqual(vm.map((r) => [r.k, r.bytes, r.entriesBeforeLast, r.entries]), [[28, 1221, 1008, 1061], [28, 1221, 1008, 1061]]);
  assert.deepEqual(vm.map((r) => [r.separatePayer.k, r.separatePayer.bytes]), [[25, 1221], [25, 1221]]);
  for (const r of vm) assert.deepEqual(r.refusals.map((x) => x.code), ['0x50', '0x50', '0x50', '0x56', '0x5f', '0x5a', '0x5b']);
  for (const n of [...v.vm_cu, v.v2[1]]) assert.ok(K.K14.text.includes(n.toLocaleString('en-US')), String(n));
  const names = ['Sealed', 'Sorted'].flatMap((f) => [...raw(`../qws-lean/${f}.lean`).matchAll(/^theorem ([\w.']+)/gm)].map((m) => m[1]));
  assert.equal(names.length, v.theorems);
  const ch = j('../qws-rs/devnet/sealed-on-chain.json'); // read from devnet by on-chain.mjs
  assert.deepEqual([ch.program, ch.authority, ch.sha256], [v.program, 'none', '64facbc8395e5dc03595bcd9fca00d559b9744aaa649ce3b3b1b1afe484956e2']);
  assert.ok(K.K14.text.includes(ch.program) && raw('../qws-rs/devnet/on-chain.mjs').includes(ch.sha256));
  assert.equal(ch.transactions.filter((t) => t[2] !== 'ok').length, v.refused[0]);
  assert.deepEqual(Object.keys(ch.refused).sort(), ['0x50', '0x51', '0x52', '0x53', '0x54', '0x56', '0x58', '0x59', '0x5a', '0x5b', '0x5c', '0x5d', '0x5f']);
  assert.deepEqual([...raw('../qws-lean/AxiomsSealed.lean').matchAll(/^#print axioms QWS\.Sealed\.([\w.']+)$/gm)].map((m) => m[1]), names);
  const ck = j('../qws-rs/qws-sealed/checks.json');
  assert.deepEqual([ck.seen, ck.of, ck.rows.length], [47, 47, 47]);
  assert.ok(ck.rows.every((r) => r.tests.length > 0));
  const spec = raw('./specs/QWS-007-sealed-registry.md'), rs = raw('../qws-rs/qws-sealed/src/lib.rs');
  for (const [, name, n] of rs.matchAll(/pub const (\w+): u32 = 0x([0-9A-F]+);/g)) assert.ok(spec.includes(`| 0x${n} | \`${name}\` |`), name);
  for (const r of vm) for (const n of [r.cuFirst, r.cuNearFull, r.cuAt100000, r.largestCall.cu]) assert.ok(spec.includes(n.toLocaleString('en-US')), String(n));
  assert.ok(spec.includes('47 of 47') && spec.includes(`${names.length} theorems`));
  assert.ok(spec.includes(vm[0].cuMax.toLocaleString('en-US')) && spec.includes(vm[1].prepareCu.reduce((a, b) => a + b).toLocaleString('en-US')));
});
test('every key document says what it is for, and leads to the home of Wen and to the one contract', () => {
  const docs = ['PROVENANCE', 'PROTOCOL', 'TRUST-PROOF', 'qws/RIGHTS', 'RESULT', 'DEVNET-STAGE', 'MAINNET-SCOPE', 'REVIEW', 'RECORDS', 'qws/notes/keccak-share', 'qws/notes/ours-and-theirs', 'qws-rs/qws-sealed/README', 'qws-lean/README', 'qws-rs/README', 'qws-rs/devnet/README',
    ...['001-nullifier', '002-threshold-update', '003-size-budget', '004-pq-batch-binding', '005-mldsa44-path-a', '006-pq-seal', '007-sealed-registry'].map((x) => `qws/specs/QWS-${x}`)];
  for (const d of docs) {
    const t = raw(`../${d}.md`);
    assert.equal(t.split('**Wen and QWS.**').length, 2, d);
    assert.ok(t.includes('](https://wen-watt.github.io/)') && t.includes('[`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html)'), d);
  }
});
test('the Keccak note says what the record holds', () => {
  const r = j('../qws-rs/tests-svm/keccak-share.json'), t = raw('./notes/keccak-share.md'), n = (x) => x.toLocaleString('en-US');
  assert.deepEqual(r.rows.map((x) => x.groups.map((g) => g.permutations)), [[8, 9], [9]]);
  assert.ok(t.includes(`differ by ${n(r.gapBetweenFalconGroups)} CU`) && t.includes(`costs ${n(r.cuPerPermutation)} CU`));
  for (const x of r.rows) for (const g of x.groups) {
    assert.equal(g.keccakCu, g.permutations * r.cuPerPermutation);
    assert.ok(t.includes(`${n(g.cuMin)} to ${n(g.cuMax)} CU`));
    assert.ok(t.includes(`| ${x.seal} | ${g.permutations} | ${g.signatures} | ${n(g.cuMean)} CU | ${n(g.keccakCu)} CU | ${(100 * g.keccakCu / g.cuMean).toFixed(1)} % |`));
    assert.equal(Math.round((g.cuMean - g.keccakCu + 130 * g.permutations) / 1000), x.seal === 'Falcon-512' ? 104 : 200);
  }
});
test('the notes for integrators say what the record, the program and the tests say', () => {
  const t = raw('../qws-rs/qws-sealed/README.md'), rec = j('../qws-rs/devnet/sealed-devnet-keeper.json'), vm = j('../qws-rs/tests-svm/qws007-vm.json').rows, n = (x) => Math.round(x).toLocaleString('en-US');
  const [f, m] = rec.seals, of = (s, k) => s.accepted.find((a) => a.k === k);
  assert.deepEqual([f.seal, m.seal], ['Falcon-512', 'ML-DSA-44']);
  for (const k of [1, 10, 28]) {
    assert.equal(of(f, k).bytes, of(m, k).bytes);
    assert.ok(t.includes(`| ${k} | ${n(of(f, k).bytes)} | ${n(of(f, k).cu)} CU | ${n(of(f, k).cu / k)} CU | ${n(of(m, k).cu)} CU | ${n(of(m, k).cu / k)} CU |`), String(k));
  }
  assert.deepEqual([f, m].map((s) => Math.round(of(s, 1).cu / (of(s, 28).cu / 28))), [26, 27]);
  const full = vm.map((r) => r.refusals.find((x) => x.case === 'one proof more than the registry holds'));
  assert.deepEqual(full.map((x) => x.code), ['0x5b', '0x5b']);
  assert.ok(t.includes(`${n(full[0].cu)} CU with Falcon-512 and ${n(full[1].cu)} CU with ML-DSA-44`));
  const rs = raw('../qws-rs/qws-sealed/src/lib.rs'), host = raw('../qws-rs/qws-sealed/tests/host.rs');
  for (const [, code, name] of t.matchAll(/`0x([0-9A-F]{2})` `(\w+)`/g)) assert.ok(rs.includes(`pub const ${name}: u32 = 0x${code};`), name);
  const tests = (host.match(/^#\[test\]$/gm) ?? []).length - (host.match(/^#\[ignore\]$/gm) ?? []).length;
  assert.equal(tests, 20);
  for (const d of [t, raw('../qws-rs/README.md')]) assert.ok(d.includes(`${tests} host tests`));
  assert.ok(raw('./specs/QWS-007-sealed-registry.md').includes(`Host, ${tests} tests in Rust`));
  assert.ok(host.includes('258 * 15') && t.includes((258 * 15).toLocaleString('en-US')));
  // the table of steps: the codes stand in the order that the host test proves, the same numbers stand in the specification, and the compute is that of the devnet record
  const spec = raw('./specs/QWS-007-sealed-registry.md'), codes = Object.fromEntries([...rs.matchAll(/pub const (\w+): u32 = 0x(5[0-9A-F]);/g)].map(([, name, c]) => [name, c]));
  const order = [...host.match(/let steps: \[\(u8, u32\); 13\] = \[([\s\S]*?)\];/)[1].matchAll(/\((\d), (\w+)\)/g)].map(([, s, name]) => [s, name]);
  assert.equal(order.length, 13); order.splice(order.findIndex(([, name]) => name === 'DUPLICATE'), 0, ['4', 'EMPTY']);
  const table = t.split('\n').filter((l) => /^\| \d \| /.test(l) && l.includes('`0x5')).flatMap((l) => [...l.matchAll(/`0x(5[0-9A-F])` `(\w+)`/g)].map(([, c, name]) => { assert.equal(codes[name], c, name); return [l[2], name]; }));
  assert.deepEqual(table, order);
  for (const [name, c] of Object.entries(codes)) {
    const s = [...new Set(order.filter(([, x]) => x === name).map(([x]) => x))].join(', ') || '–';
    assert.ok(spec.includes(`| 0x${c} | \`${name}\` | ${s} |`), name);
  }
  const steps = j('../qws-rs/devnet/sealed-devnet-keeper.json').steps, cu = (c) => ['Falcon-512', 'ML-DSA-44'].map((s) => n(steps.find((x) => x.name === `${s} refusal: ${c}`).cu)).join(' / ');
  for (const c of ['a sender who did not sign', 'the key of the other algorithm', 'a foreign key with its own seal', 'no proofs', 'one proof twice in the batch', 'a recorded proof, sealed again for another sender', 'the same batch again', 'one proof more than the registry holds', 'the signature account of the other algorithm']) assert.ok(t.includes(cu(c)), c);
  const seal = ['Falcon', 'ML-DSA'].map((s) => steps.filter((x) => x.code === '0x50' && x.name.startsWith(s)).map((x) => x.cu)).map((x) => `${n(Math.min(...x))} to ${n(Math.max(...x))}`).join(' / ');
  assert.ok(t.includes(seal), seal);
  for (const d of [t, spec]) assert.ok(d.includes('client') && /serializ/.test(d) && /(has been run|been run) on devnet/.test(d), 'the lookup table is measured, not run');
  assert.ok(!/VersionedTransaction|LookupTable/.test(raw('../qws-rs/devnet/sealed.ts')), 'the client builds legacy transactions only');
  const v = j('./qws007-vectors.json').cases.map((c) => [c.algorithm, c.proofs.length]);
  assert.deepEqual(v, [[1, 1], [1, 28], [2, 3], [2, 28]]);
});
test('version 2 on devnet: the whole record, what devnet says and the live page agree', async () => {
  const rec = j('../qws-rs/devnet/sealed-devnet-keeper.json'), ch = j('../qws-rs/devnet/sealed-on-chain.json'), n = (x) => x.toLocaleString('en-US');
  const { check } = await import('../qws-rs/devnet/sealed-check.mjs'), r = await check(rec);
  assert.deepEqual([r.transactions, r.signatures, r.refusals, r.records, r.locked], [113, 134, 42, 128, true]);
  const seen = new Map(ch.transactions.map(([s, , c]) => [s, c])); // the test mint does not name the program
  for (const s of rec.steps.slice(1)) assert.equal(seen.get(s.signature), s.code ?? 'ok', s.name);
  assert.equal(seen.size, rec.steps.length); assert.ok(!seen.has(rec.steps[0].signature));
  const live = new URL('../../../qws/index.html', import.meta.url); if (!existsSync(live)) return; // the mirror has no pages
  const page = readFileSync(live, 'utf8');
  for (const s of rec.seals) { assert.ok(page.includes(`data-registry="${s.registry}" data-sha="${s.registrySha256}"`)); for (const a of s.accepted) if (a.k !== 25) assert.ok(page.includes(`${n(a.cu)} CU &middot; ${n(a.bytes)} bytes`), `${s.seal} ${a.k}`); }
});
test('the two prices of Falcon-512 show on devnet: 8 or 9 permutations, counted from the signature and the digest', async () => {
  const { readTx, base58 } = await import('../qws-rs/devnet/sealed-check.mjs'), { digest } = await import('./qws007.mjs');
  const rec = j('../qws-rs/devnet/sealed-devnet-keeper.json'), note = raw('./notes/keccak-share.md'), sigs = {}, cu = { 8: [], 9: [] }, h = (b) => b.toString('hex');
  for (const s of rec.steps) for (const t of [readTx(s.tx)]) for (const i of t.instructions.filter((x) => x.program === rec.program.address)) {
    if (!i.accounts.length) continue; // the call that fails on purpose brings none
    const k = i.accounts.map((a) => t.keys[a]), to = base58(k[0]);
    if (i.data[0] === 2 && s.code === null) i.data.subarray(5).copy(sigs[to] ??= Buffer.alloc(2500), i.data.readUInt32LE(1));
    if (i.data[0] !== 4 || s.code !== '0x50' || !s.name.startsWith('Falcon') || i.data.readUInt16LE(1) !== 28) continue;
    const proofs = Array.from({ length: 28 }, (_, x) => h(i.data.subarray(3 + 32 * x, 35 + 32 * x))), id = readTx(s.tx).keys.find((x) => base58(x) === rec.program.address), mint = Buffer.from(rec.seals[0].registryBefore, 'hex').subarray(16, 48);
    const d = digest({ program: h(id), mint: h(mint), registry: h(k[0]), algorithm: 1, sender: h(k[1]), epoch: BigInt(rec.epoch), proofs });
    const out = createHash('shake256', { outputLength: 136 * 12 }).update(sigs[base58(k[3])].subarray(1, 41)).update(Buffer.from(d, 'hex')).digest();
    let kept = 0, at = 0; for (; ; at += 2) if (out.readUInt16BE(at) < 5 * 12289 && ++kept === 512) break;
    cu[Math.floor(at / 136) + 1].push(s.cu);
  }
  assert.deepEqual(cu[8].concat(cu[9]).length, 6);
  for (const p of [8, 9]) assert.ok(note.includes(`| ${cu[p].sort((a, b) => a - b).map((x) => x.toLocaleString('en-US')).join(' · ')} |`), `${p}: ${cu[p]}`);
  assert.ok(Math.min(...cu[9]) - Math.max(...cu[8]) > 9500);
});
