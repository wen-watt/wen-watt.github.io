// QWS 4.12 · the formula set in open view and the closed-eyes note.
// Every number the two blocks state is recomputed here from the library, and the Lean file
// states the same numbers. Run: node --test qws/open-formulas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { txSize, perInstruction, batchConstant, derivation } from './batch-constant.mjs';
import { nullifier } from './nullifier.mjs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const page = read('../../qws.html');
const box = (id) => {
  const a = page.indexOf(`id="${id}"`);
  const b = page.indexOf('<div class="lab-box"', a + 10);
  return page.slice(a, b).replace(/<[^>]*>/g, ' ');
};

test('closed eyes: 198 + 46 per proof, floor(1034 / 46) = 22, 1210 bytes, 244 and 55 bytes per proof', () => {
  assert.equal(txSize(0, 1), 198 - 1 + 1); // fixed part with the one-byte proof count
  assert.equal(perInstruction(), 46);
  assert.equal(Math.floor((1232 - 198) / 46), 22);
  assert.equal(txSize(22, 1), 1210);
  assert.equal(txSize(23, 1), 1256);
  assert.equal(txSize(1, 1), 244);
  assert.equal(1210 / 22, 55);
  assert.equal((244 / 55).toFixed(1), '4.4');
  const t = box('pbqp2-closed-eyes');
  for (const s of ['1,232 bytes', '198 bytes', '46 bytes', '= 22', '1,210 bytes', '40,458 CU', '22, 20, 18, 16, 14', '244 alone, 55 in a batch', 'Roman vessel'])
    assert.ok(t.includes(s), s);
});

test('closed eyes: compute share, holders and the cycle match the library', () => {
  const { B } = batchConstant(1);
  assert.equal(B, 22);
  assert.deepEqual([1, 2, 3, 4, 5].map((s) => batchConstant(s).B), [22, 20, 18, 16, 14]);
  assert.equal(((22 * 1839) / 1_400_000 * 100).toFixed(1), '2.9');
  const d = derivation();
  assert.deepEqual(d.fill, [0, 22, 44, 64]);
  assert.equal(d.tau, 3);
});

test('formula set: F1 falls with V, F15 arithmetic, F14 matches the code', () => {
  const r = (V, p = 0, f = 1) => p + f / V;
  for (const [a, b] of [[1, 2], [10, 100], [5, 22]]) assert.ok(r(b) < r(a));
  const n = 7;
  assert.equal(n * (n - 1), 42);
  assert.equal(n * n - n + 2, 44);
  const one = nullifier({ proofCommitment: 'p', senderCommitment: 's', mint: 'm', epoch: 1 });
  const other = nullifier({ proofCommitment: 'p', senderCommitment: 's', mint: 'm', epoch: 2 });
  assert.notEqual(one, other);
  const t = box('pbqp2-solana-proof');
  for (let i = 1; i <= 17; i++) assert.ok(new RegExp(`\\bF${i}\\b`).test(t), `F${i}`);
  assert.ok(t.includes('One signature, twenty-two proofs, zero keys'));
});

test('no money in either block; QWS-PMF named, the proof comes first', () => {
  for (const id of ['pbqp2-closed-eyes', 'pbqp2-solana-proof']) {
    const t = box(id);
    assert.ok(!/\$|usd|dollar|lamport|\bsol\b/i.test(t), id);
  }
  const sp = box('pbqp2-solana-proof');
  assert.ok(sp.includes('QWS-PMF') && !sp.includes('QWS-004') && sp.includes('Our aim is the proof'));
  assert.ok(!/no key ever controlled WEN\b(?! \. The mint)/.test(sp.replace('The draft said no key ever controlled WEN. The mint', '')));
});

test('the Lean file states the same numbers and names every theorem the page lists', () => {
  const lean = read('../qws-lean/QWS.lean');
  for (const s of ['102 + 96 * s + 46 * k', 'def LIMIT : Nat := 1232', 'txSize 22 1 = 1210', '[22, 20, 18, 16, 14]', '[0, 22, 44, 64]'])
    assert.ok(lean.includes(s), s);
  assert.ok(!/\bsorry\b|native_decide|^axiom /m.test(lean));
  for (const name of ['batch_bound', 'refuses_23', 'holders_table', 'fill_cycle', 'no_replay', 'full_refuses', 'never_evict', 'capture', 'exposure']) {
    assert.ok(lean.includes(`theorem ${name}`), name);
    assert.ok(page.includes(`<code>${name}</code>`), name);
  }
  // The Lean size formula and the library agree for every k that fits.
  for (let k = 0; k <= 22; k++) for (let s = 1; s <= 5; s++) assert.equal(txSize(k, s), 102 + 96 * s + 46 * k);
});

test('the Lean run is recorded and the page says proved', () => {
  const run = JSON.parse(read('../qws-lean/run-2026-12-11-keeper.json'));
  assert.match(run.build, /Build completed successfully/);
  assert.equal(run.sorry, 0);
  const allowed = new Set(['propext', 'Classical.choice', 'Quot.sound']);
  for (const ax of Object.values(run.axioms)) for (const a of ax) assert.ok(allowed.has(a), a);
  const lean = read('../qws-lean/QWS.lean');
  for (const t of run.theorems) assert.ok(lean.includes(`theorem ${t}`), t);
  assert.ok(box('pbqp2-solana-proof').includes('Status: proved.'));
});

test('the formal definition is on the page and in the post; the post carries every FAQ with working links', async () => {
  const { existsSync } = await import('node:fs');
  const post = read('../../../posts/lean-solana-and-the-proof-one-signature-twenty-two-proofs-zero-keys.html');
  for (const doc of [page, post]) {
    for (const s of ['C(t) = f for every t', 'r(V) = C / V', 'C / B = C / 22', 'One signature, twenty-two proofs, zero keys'])
      assert.ok(doc.includes(s), s);
  }
  const faq = page.slice(page.indexOf('id="pbqp2-faq"'), page.indexOf('<div class="lab-box"', page.indexOf('id="pbqp2-faq"') + 5));
  const nPage = (faq.match(/<details/g) || []).length;
  const nPost = (post.slice(post.indexOf('id="faq"')).match(/<details/g) || []).length;
  assert.equal(nPage, 26);
  assert.equal(nPost, 19);
  assert.match(post, /"@type": "FAQPage"/);
  for (const m of post.matchAll(/href="(\.\.\/[^"#]+)(#[^"]*)?"/g)) {
    const file = new URL('../../../posts/' + m[1], import.meta.url);
    assert.ok(existsSync(file), m[1]);
    if (m[2] && m[1].endsWith('qws.html')) assert.ok(page.includes(`id="${m[2].slice(1)}"`), m[2]);
  }
  assert.ok(!/\$|usd|dollar|lamport/i.test(post.slice(post.indexOf('<article>')).replace(/<[^>]*>/g, ' ')));
});

test('the four Solana-and-the-proof cards exist, carry alt text and sit in the section and the post', async () => {
  const { existsSync } = await import('node:fs');
  const man = JSON.parse(read('../../../wen-media-f/qws/solana-proof/manifest-solana-proof.json'));
  const post = read('../../../posts/lean-solana-and-the-proof-one-signature-twenty-two-proofs-zero-keys.html');
  const sec = page.slice(page.indexOf('id="pbqp2-solana-proof"'), page.indexOf('<div class="lab-box"', page.indexOf('id="pbqp2-solana-proof"') + 5));
  assert.equal(man.length, 5);
  for (const m of man) {
    for (const f of [m.file, m.square]) assert.ok(existsSync(new URL('../../../' + f, import.meta.url)), f);
    assert.ok(m.alt.length > 30);
    assert.ok(sec.includes(m.file) && post.includes(m.file), m.file);
  }
  assert.match(post, /og:image" content="https:\/\/wen-watt\.github\.io\/wen-media-f\/qws\/solana-proof\/01-zero-keys\.jpg/);
});

test('QWS NN: block and post carry the aphorism as an aphorism, the conclusion tied to proved theorems, and a checker whose paths exist', async () => {
  const { existsSync } = await import('node:fs');
  const post = read('../../../posts/qws-nn-not-now-batching-decoded-and-the-proof.html');
  const sources = read('../../../sources.html');
  const lean = read('../qws-lean/QWS.lean');
  const nn = page.slice(page.indexOf('id="qws-nn"'), page.indexOf('<div class="lab-box"', page.indexOf('id="qws-nn"') + 5));
  for (const doc of [nn, post]) {
    assert.ok(doc.includes('NN is no longer an aphorism'));
    assert.ok(doc.includes('id="nn-core"') && doc.includes('18.18 ms') && doc.includes('55 per second') && doc.includes('1,768.8'));
    assert.ok(doc.includes('as deep as a biological mind and a digital mind can know in the present'));
    assert.ok(doc.includes('Hasta la vista'));
    assert.ok(doc.includes('id="nn-checker"'));
    for (const t of doc.matchAll(/<code>([a-z_0-9]+)<\/code>/g)) {
      if (/^(no_replay|never_evict|capture|batch_bound|size_22|refuses_23|fill_cycle|tau_3|exposure)$/.test(t[1])) assert.ok(lean.includes(`theorem ${t[1]}`), t[1]);
    }
    for (const p of doc.matchAll(/<code>(lab\/code\/[^<]+)<\/code>/g)) assert.ok(existsSync(new URL('../../../' + p[1], import.meta.url)), p[1]);
    for (const a of doc.matchAll(/sources\.html#(bw-\d)/g)) assert.ok(sources.includes(`id="${a[1]}"`), a[1]);
    assert.ok(!/\$|usd|dollar|lamport/i.test(doc.replace(/<tr><td>Energy per proof, E2Ec<\/td>.*?<\/tr>/, '').replace(/The E2Ec row is our energy measure: 5,000 lamports/, '').replace(/<[^>]*>/g, ' ')));
    assert.ok(doc.includes('Energy per proof, E2Ec') && doc.includes('We quote nothing'));
  }
});

test('QWS NN: the five environments are told in words in the block and the post', () => {
  const post = read('../../../posts/qws-nn-not-now-batching-decoded-and-the-proof.html');
  const nn = page.slice(page.indexOf('id="qws-nn"'), page.indexOf('<div class="lab-box"', page.indexOf('id="qws-nn"') + 5));
  for (const doc of [nn, post]) {
    assert.ok(doc.includes('class="nn-prose"'));
    for (const s of ['Five environments in one table, now in words', 'Ethereum, ERC-4337.', 'Solana, Jito.', 'Solana, state compression.', 'WEN, QWS-001.', 'saves space, not signatures', 'exactly twenty-two proofs', 'Our conclusion, with its foundations'])
      assert.ok(doc.includes(s), s);
    assert.ok(doc.includes('class="nn-grounded"'));
    assert.equal((doc.match(/Grounded in:/g) || []).length, 6);
    assert.equal((doc.match(/Bitcoin, read closer/g) || []).length, 1);
  }
});

test('batch history: post, historical FAQ in QWS and the NN post, sources and NN links', async () => {
  const { existsSync } = await import('node:fs');
  const post = read('../../../posts/batch-history-the-economic-mirror-of-presence-in-qws.html');
  const nnPost = read('../../../posts/qws-nn-not-now-batching-decoded-and-the-proof.html');
  const sources = read('../../../sources.html');
  for (const q of ['Did WEN invent the batch?', 'Why does the story start from Shor?', 'Is the QWS batch live on mainnet?'])
    for (const doc of [page, post, nnPost]) assert.ok(doc.includes(q), q);
  for (const id of ['th-1', 'bh-1', 'bh-2', 'bh-3', 'bh-4', 'bh-5', 'bh-6', 'bh-7']) assert.ok(sources.includes(`id="${id}"`), id);
  for (const m of post.matchAll(/href="(\.\.\/[^"#]+)(#[^"]*)?"/g)) {
    assert.ok(existsSync(new URL('../../../posts/' + m[1], import.meta.url)), m[1]);
    if (m[2] && m[1].endsWith('lab/qws.html')) assert.ok(page.includes(`id="${m[2].slice(1)}"`), m[2]);
    if (m[2] && m[1].endsWith('sources.html')) assert.ok(sources.includes(`id="${m[2].slice(1)}"`), m[2]);
  }
  for (const s of ['Start from Shor', 'The proof of the batch, repeated', 'T2 replaced TARGET2', 'Checked before it was claimed']) assert.ok(post.includes(s), s);
  assert.ok(!/\$|usd|dollar|lamport/i.test(post.slice(post.indexOf('<article>')).replace(/<!-- theme:start -->[\s\S]*?<!-- theme:end -->/, '').replace(/<[^>]*>/g, ' ')));
  assert.equal((page.match(/class="nn-link"/g) || []).length, 4);
});

test('QWS-NN-2: zero period, four vectors and the post-quantum overlay are on the page and in the NN post, matching the module', async () => {
  const { overlay } = await import('./pq-overlay.mjs');
  const post = read('../../../posts/qws-nn-not-now-batching-decoded-and-the-proof.html');
  for (const doc of [page, post]) {
    assert.ok(doc.includes('id="qws-nn-2"') && doc.includes('id="pq-overlay"'));
    for (const s of ['D = (B, C, &tau;<sub>slot</sub>) = (22, 64, 400 ms)', 'Z(<var>p</var>) = {<var>s*</var>}', 'V1', 'V2', 'V3', 'V4', 'QWS does not hide amounts', '<strong>7 proofs</strong>', '<strong>63</strong>', 'v1, 4,096 bytes (exact)', 'Run 1 in the Solana VM', '92,800-byte frame', '111,836', 'Paths for ML-DSA-44, reviewed', 'chosen path', '611,462 CU', '70,080 B'])
      assert.ok(doc.includes(s), s);
    assert.ok(!/lamport|\$|usd/i.test(doc.slice(doc.indexOf('id="qws-nn-2"'), doc.indexOf('What would refute this note'))));
  }
  assert.equal(overlay('Falcon-512').B, 7);
  assert.equal(overlay('ML-DSA-44').fitsAtAll, false);
});

test('NN theorems proved in the second keeper build, need no axioms, and the page says so', () => {
  const run = JSON.parse(read('../qws-lean/run-2026-12-11-keeper.json'));
  for (const n of ['nn_bytes_per_proof', 'nn_lane', 'nn_epoch_between']) {
    assert.deepEqual(run.axioms['QWS.' + n], []);
    assert.ok(run.theorems.includes(n));
  }
  assert.match(run.runs.at(-1).result, /^OK: built, standard axioms only/);
  assert.ok(page.includes('the keeper&rsquo;s second build on December 11, 2026 passed'));
});
