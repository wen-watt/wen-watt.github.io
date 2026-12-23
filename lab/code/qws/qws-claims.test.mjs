// QWS self-audit: every number the public page states is checked against the files it comes from.
// No network, no keys. Run: npm run test:claims (from lab/code).
// If a number on the page drifts from its source file, this test fails before anyone else notices.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOLANA_BACKUP } from './pqc-size-budget.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const code = join(here, '..');                       // lab/code
const root = join(code, '..', '..');                 // site root
const svm = join(code, 'qws-rs', 'tests-svm');
const page = readFileSync(join(root, 'lab', 'qws.html'), 'utf8');
const protocol = readFileSync(join(root, 'protocol', 'WEN_PROTOCOL.md'), 'utf8');
const json = (f) => JSON.parse(readFileSync(join(svm, f), 'utf8'));
const fmt = (n) => (typeof n === 'bigint' ? n : Number(n)).toLocaleString('en-US');

// The fingerprint is recomputed exactly as qws.cu.ts computes it.
const fingerprintOf = (r) => createHash('sha256').update(JSON.stringify({ program_bytes: r.program_bytes, rows: r.rows })).digest('hex');
const summaryOf = (rows) => {
  const by = new Map();
  for (const r of rows) if (!/refused/.test(r.detail)) by.set(r.instruction, [...(by.get(r.instruction) ?? []), r.cu]);
  const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  return [...by.entries()].map(([k, a]) => ({ instruction: k, runs: a.length, min: Math.min(...a), median: med(a), max: Math.max(...a) }));
};

for (const [file, label] of [['cu-report-2026-12-05-syscall.json', 'build 2'], ['cu-report-2026-12-05-current.json', 'build 3 (current)']]) {
  test(`${label}: the stored fingerprint is the hash of its own rows`, () => {
    const r = json(file);
    assert.equal(fingerprintOf(r), r.fingerprint);
    assert.deepEqual(r.summary, summaryOf(r.rows));
  });
  test(`${label}: the page shows this fingerprint and program size`, () => {
    const r = json(file);
    assert.ok(page.includes(r.fingerprint), 'fingerprint missing on lab/qws.html');
    assert.ok(page.includes(`${fmt(r.program_bytes)} bytes`), `program size ${fmt(r.program_bytes)} missing`);
  });
}

test('current build: every CU number in the table on the page comes from the report', () => {
  const r = json('cu-report-2026-12-05-current.json');
  const s = Object.fromEntries(r.summary.map((x) => [x.instruction, x]));
  const cell = (label) => {
    const m = page.match(new RegExp(`<td[^>]*>${label.replace(/[()]/g, '\\$&')}</td>(?:<td[^>]*>([^<]*)</td>){3}`));
    assert.ok(m, `row "${label}" not found`); return m[1];
  };
  assert.equal(cell('Propose (5 signatures)'), fmt(s.Propose.max));
  assert.equal(cell('Veto'), fmt(s.Veto.median));
  assert.equal(cell('Finalize'), fmt(s.Finalize.median));
  assert.equal(cell('UseProof (64 inserts, median)'), fmt(s.UseProof.median));
  assert.equal(cell('CheckWen (dated snapshot)'), fmt(s.CheckWen.median));
  const refused = r.rows.find((x) => x.instruction === 'Finalize' && /refused/.test(x.detail));
  assert.equal(cell('Finalize, refused inside the window'), fmt(refused.cu));
  assert.ok(page.includes(`Propose with 5 signatures, ${fmt(s.Propose.max)} CU`), 'the "Limits" line is stale');
});

test('the public protocol carries the current fingerprint and program size (the open constant)', () => {
  const r = json('cu-report-2026-12-05-current.json');
  assert.ok(protocol.includes(r.fingerprint));
  assert.ok(protocol.includes(r.program_bytes.toLocaleString('en-US') + ' bytes'));
  assert.ok(protocol.includes('WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk'));
});

test('the pinned WEN snapshot decodes to the facts the page states', () => {
  const s = json('wen-mint-snapshot.json');
  const d = Buffer.from(s.base64, 'base64');
  assert.equal(d.length, 82);
  assert.equal(s.owner, 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
  assert.equal(d.readUInt32LE(0), 0, 'mint authority tag must be 0 (none)');
  assert.equal(d.readUInt32LE(46), 0, 'freeze authority tag must be 0 (none)');
  assert.equal(d[45], 1, 'initialized');
  assert.equal(d[44], 5, 'decimals');
  assert.ok(d.subarray(4, 36).some((x) => x !== 0), 'the page says the old key bytes remain; the snapshot must show them');
  assert.ok(page.includes(fmt(d.readBigUInt64LE(36))), 'supply from the snapshot missing on the page');
  assert.ok(page.includes(fmt(s.slot)), 'snapshot slot missing on the page');
});

test('the Rust test count on the page equals the #[test] functions in the code', () => {
  let n = 0;
  const walk = (p) => { for (const f of readdirSync(p)) { const q = join(p, f); if (f === 'target' || f === 'qws-pq-verify' || f === 'qws-pq-mldsa' || f === 'qws-pq-seal' || f === 'qws-sealed') continue; if (statSync(q).isDirectory()) walk(q); else if (f.endsWith('.rs')) n += (readFileSync(q, 'utf8').match(/#\[test\]/g) ?? []).length; } };
  walk(join(code, 'qws-rs'));
  assert.ok(page.includes(`${n} of ${n}`), `page does not say "${n} of ${n}"`);
});

test('post-quantum sizes on the page match the size budget used by the tests', () => {
  for (const [name, s] of Object.entries(SOLANA_BACKUP)) {
    assert.ok(page.includes(name), name);
    assert.ok(page.includes(fmt(s.publicKey)), `${name} key ${s.publicKey}`);
    assert.ok(page.includes(fmt(s.signature)), `${name} signature ${s.signature}`);
  }
});

test('words we do not use: no claim of an audit, no deploy claim', () => {
  for (const m of page.matchAll(/audited/gi)) { const before = page.slice(Math.max(0, m.index - 8), m.index); assert.ok(/(not |until |un)$/i.test(before), `"...${before}audited"`); }
  assert.ok(!/\bis deployed\b|\bdeployed on mainnet\b/i.test(page));
  assert.ok(!/production[- ]ready/i.test(page));
});

test('no outside links inside the page body: they live on sources.html', () => {
  const body = page.split('<body')[1];
  const ext = [...body.matchAll(/href="(https?:[^"]+)"/g)].map((m) => m[1]).filter((u) => !u.startsWith('https://wen-watt.github.io/'));
  assert.deepEqual(ext, []);
});

// Stage 4 (devnet): the pass criteria are set before the run, and the page cannot call the stage passed without a log.
const stage4Row = () => {
  const i = page.indexOf('>4 · Devnet<');
  assert.ok(i > 0, 'the road map has a stage 4 · Devnet row');
  return page.slice(i, page.indexOf('</tr>', i));
};
const devnetLogs = () => readdirSync(svm).filter((f) => /^devnet-.*\.json$/.test(f));

test('stage 4 · devnet: all eleven pass criteria A1–C4 are on the page', () => {
  const sec = page.slice(page.indexOf('id="gate-devnet"'));
  for (const id of ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3', 'C4']) assert.ok(sec.includes(`>${id}<`), `criterion ${id} is missing`);
  assert.match(sec, /seed phrase or private key ever shown/);
  assert.match(sec, /Mainnet is not part of this gate/);
});

test('stage 4 · devnet: "passed" only with a devnet log in which every check passed', () => {
  const row = stage4Row();
  const logs = devnetLogs();
  if (logs.length === 0) {
    assert.match(row, /Not run yet/, 'no devnet log in tests-svm, so the page must say "Not run yet"');
    assert.ok(!/\b(passed|done)\b/i.test(row), 'no devnet log, so stage 4 cannot be called passed or done');
    return;
  }
  for (const f of logs) {
    const log = json(f);
    assert.equal(log.cluster, 'devnet', `${f}: cluster must be devnet`);
    assert.ok(Array.isArray(log.checks) && log.checks.length > 0, `${f}: no checks`);
    const failed = log.checks.filter((c) => c.passed !== true);
    if (failed.length) assert.ok(!/\b(passed|done)\b/i.test(row), `${f}: ${failed.length} check(s) failed, so stage 4 stays closed`);
  }
});

test('Doc Zero: the law names the one mint, states the keyless facts, and carries no number that drifts', () => {
  const law = readFileSync(join(root, 'DOC_ZERO.md'), 'utf8');
  assert.ok(law.includes('WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk'), 'the law must name the one real mint');
  assert.match(law, /no mint authority and no freeze authority/i, 'the law must state the keyless facts');
  assert.ok(!/quantum-wen-save/i.test(law), 'the law must not name a repository that does not exist');
  assert.ok(!/[0-9a-f]{64}/i.test(law), 'the law carries no 64-hex fingerprint: living numbers belong to the page and the test');
  // same words-we-do-not-use rule the page is held to
  for (const m of law.matchAll(/audited/gi)) { const before = law.slice(Math.max(0, m.index - 8), m.index); assert.ok(/(not |until |un)$/i.test(before), `"...${before}audited"`); }
  assert.ok(!/\bis deployed\b|\bdeployed on mainnet\b/i.test(law), 'the law claims no deployment');
  assert.ok(!/production[- ]ready/i.test(law), 'the law claims no production readiness');
});

// Section 0 diagrams: plain HTML5 ordered lists, no libraries. The order is the claim, so the test reads it from the markup.
const diagram = (name) => {
  const m = page.match(new RegExp(`<ol[^>]*data-qws-diagram="${name}"[^>]*>([\\s\\S]*?)</ol>`));
  assert.ok(m, `diagram "${name}" is missing`);
  return [...m[1].matchAll(/<li[^>]*data-step="([^"]+)"[^>]*>([\s\S]*?)<\/li>/g)].map((x) => ({ step: x[1], html: x[2] }));
};
const anchorsResolve = (steps) => {
  for (const { step, html } of steps) for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(page.includes(`id="${id}"`), `${step}: link #${id} has no target on the page`);
};

test('section 0 · flow of usefulness: WEN facts → QWS-001 → QWS-002 → E2 → holder → economy, and E2 carries no cost', () => {
  const steps = diagram('utility-flow');
  assert.deepEqual(steps.map((x) => x.step), ['wen-facts', 'qws-001', 'qws-002', 'e2', 'holder', 'economy']);
  anchorsResolve(steps);
  // Decision of December 10, 2026 (keeps the December 7 energy model): E2 is the model's path term only.
  // Compute units and lamports live in the engineering tabs 4.4 and 4.5, never in the E2 step.
  const e2 = steps.find((x) => x.step === 'e2').html;
  assert.ok(!/lamport|compute unit|\bCU\b|\bcost|\bfee|price/i.test(e2), 'the E2 step must not carry lamports, compute units or a cost');
  assert.match(e2, /href="#pbqp2-terms"/, 'the E2 step points to the glossary in Tab 4.12');
  assert.ok(!/<svg|<canvas|<script/i.test(steps.map((x) => x.html).join('')), 'the flow is plain HTML');
});

test('section 0 · road map: NIST → Solana → QWS → February 2027, with the dates the page states', () => {
  const steps = diagram('road-map');
  assert.deepEqual(steps.map((x) => x.step), ['nist', 'solana', 'qws', 'target-2027']);
  anchorsResolve(steps);
  const date = (step) => steps.find((x) => x.step === step).html.match(/datetime="([^"]+)"/)[1];
  assert.equal(date('nist'), '2024-08-13'); assert.ok(page.includes('August 13, 2024'));
  assert.equal(date('solana'), '2025-12-16'); assert.ok(page.includes('December 16, 2025'));
  assert.equal(date('target-2027'), '2027-02'); assert.ok(page.includes('February 2027') && page.includes('it was March 31'));
  assert.match(steps.find((x) => x.step === 'target-2027').html, /not our forecast/, 'a target, not a forecast');
});

// December 10, 2026: E2 is the base term of the model (the path); E2Ec ("E2, economy") carries the lamport fees.
// The same rule holds on the English page and on its three translations, which also carry Tab 4.12 and both diagrams.
const pages = Object.fromEntries(['', 'it-wen/', 'cn-wen/', 'ko-wen/'].map((d) => [d || 'en/', readFileSync(join(root, d, 'lab', 'qws.html'), 'utf8')]));
const FEE = /lamport|램포트|commission|费用|수수료|\bfee|\bCU\b|compute unit|计算单元|컴퓨트/i;

test('E2 and E2Ec: no page lets the base E2 carry fees; the fee model is named E2Ec', () => {
  for (const [lang, html] of Object.entries(pages)) {
    for (const m of html.matchAll(/\bE2\b/g)) {
      const near = html.slice(Math.max(0, m.index - 60), m.index + 90).replace(/<[^>]+>/g, ' ');
      if (/E2Ec/.test(html.slice(Math.max(0, m.index - 200), m.index + 200))) continue; // the E2Ec definition names the base E2 on purpose
      assert.ok(!FEE.test(near.slice(near.indexOf('E2'), near.indexOf('E2') + 70)), `${lang}: "E2" next to a fee word: …${near.trim().slice(0, 120)}…`);
    }
    assert.match(html, /<h2[^>]*>4\.5 · E2Ec[:：]/, `${lang}: Tab 4.5 is titled E2Ec`);
    assert.match(html, /<dt[^>]*>E2Ec/, `${lang}: the glossary in Tab 4.12 defines E2Ec`);
  }
});

test('translations carry both Tab 0 diagrams in the English order, and Tab 4.12 with its glossary', () => {
  const order = (html, name) => [...(html.match(new RegExp(`<ol[^>]*data-qws-diagram="${name}"[^>]*>([\\s\\S]*?)</ol>`)) ?? [, ''])[1].matchAll(/data-step="([^"]+)"/g)].map((x) => x[1]);
  for (const [lang, html] of Object.entries(pages)) {
    assert.deepEqual(order(html, 'utility-flow'), ['wen-facts', 'qws-001', 'qws-002', 'e2', 'holder', 'economy'], `${lang}: flow`);
    assert.deepEqual(order(html, 'road-map'), ['nist', 'solana', 'qws', 'target-2027'], `${lang}: road map`);
    for (const id of ['pbqp2', 'pbqp2-graph', 'pbqp2-terms', 'pbqp2-dynamics-note', 'pbqp2-uniqueness', 'pbqp2-formulas', 'pbqp2-batch']) assert.ok(html.includes(`id="${id}"`), `${lang}: #${id}`);
    assert.ok(/<li><a href="#pbqp2"[^>]*>/.test(html), `${lang}: Tab 4.12 is in the section menu`);
    for (const [, id] of html.matchAll(/<a href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), `${lang}: link #${id} has no target`);
    assert.ok(!html.includes('class="qf"'), `${lang}: the old grid is gone`);
  }
});

test('every Lab stage bar, in all four languages, carries the QWS chip in the English order', () => {
  const strip = (f) => (readFileSync(f, 'utf8').match(/<ul[^>]*class="lab-strip"[^>]*>[\s\S]*?<\/ul>/) ?? [''])[0];
  const hrefs = (f) => [...strip(f).matchAll(/href="([^"]+)"/g)].map((x) => x[1]);
  const ref = hrefs(join(root, 'lab', 'qws.html'));
  assert.ok(ref.includes('qws.html'));
  for (const d of ['lab', 'it-wen/lab', 'cn-wen/lab', 'ko-wen/lab'])
    for (const f of readdirSync(join(root, d)).filter((x) => x.endsWith('.html')))
      assert.deepEqual(hrefs(join(root, d, f)), ref, `${d}/${f}: stage bar differs from the English one`);
});

test('build warning (LTO): while the program is both cdylib and lib, the reason stays written down', () => {
  const manifest = readFileSync(join(code, 'qws-rs', 'qws-program', 'Cargo.toml'), 'utf8');
  const readme = readFileSync(join(code, 'qws-rs', 'README.md'), 'utf8');
  const hostUsesLib = readdirSync(join(code, 'qws-rs', 'qws-program', 'tests')).some((f) => /\bqws_program\b/.test(readFileSync(join(code, 'qws-rs', 'qws-program', 'tests', f), 'utf8')));
  if (/crate-type\s*=\s*\[\s*"cdylib"\s*,\s*"lib"\s*\]/.test(manifest)) {
    assert.ok(hostUsesLib, 'the lib crate type is kept only because the host checks import qws_program');
    assert.match(readme, /## Build warning: link-time optimisation \(LTO\), explained/);
    assert.match(readme, /fresh `cargo build-sbf`/, 'the README says a change needs a fresh measured build');
  }
});

test('no broken internal link on any Lab page, in all four languages: files, in-page anchors and anchors on other pages', () => {
  const bad = [];
  for (const d of ['', 'it-wen/', 'cn-wen/', 'ko-wen/'])
    for (const name of readdirSync(join(root, d, 'lab')).filter((x) => x.endsWith('.html'))) {
      const page = join(root, d, 'lab', name); const html = readFileSync(page, 'utf8');
      for (const [, h] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        if (/^(https?:|mailto:|data:|javascript:)/.test(h)) continue;
        const [p, frag] = h.split('?')[0].split('#');
        const f = p ? normalize(join(dirname(page), p)) : page;
        if (!existsSync(f)) { bad.push(`${d}lab/${name}: no file for ${h}`); continue; }
        if (frag && f.endsWith('.html') && !readFileSync(f, 'utf8').includes(`id="${frag}"`)) bad.push(`${d}lab/${name}: no anchor for ${h}`);
      }
    }
  assert.deepEqual(bad, []);
});

// Tab 4.12 · the batch constant: every number in the box is the script's output, and the script has its own test.
test('Tab 4.12 · batch constant: the numbers on the page are what batch-constant.mjs computes, and no money is named', async () => {
  const { report } = await import('./batch-constant.mjs');
  const r = report();
  const box = (page.match(/<div[^>]*id="pbqp2-batch"[\s\S]*?<\/div>/) ?? [''])[0];
  const txt = box.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/\s+/g, ' ');
  const n = (x) => x.toLocaleString('en-US');
  assert.equal(r.batch.B, 22);
  for (const s of [`${r.useProof.perInstructionBytes} bytes`, `${r.fixedBytes} bytes`, `B = ${r.batch.B}`, `${n(r.batch.bytesAtB)} bytes`, `${n(r.batch.bytesAtBplus1)} > 1,232`,
    `min(${r.batch.byBytes}, ${r.batch.byCompute}, ${r.batch.byTrace}) = ${r.batch.B}`, `${n(r.useProof.measuredCU.max)} compute units`, `${n(r.batch.cuAtB)} units`,
    `${(r.efficiency.computeShareOfTxLimit * 100).toFixed(1)}%`, `B = ${r.bySigners.map((x) => x.B).join(', ')}`, `= ${r.cycle64.txToSaturate} transactions (22 + 22 + ${r.cycle64.lastTxProofs})`,
    `${r.efficiency.signaturesPerAction.fewerTimes} times fewer signatures`, `${r.efficiency.bytesPerAction.batched} bytes per proof instead of ${r.efficiency.bytesPerAction.alone}`,
    `${(r.efficiency.bytesPerAction.alone / r.efficiency.bytesPerAction.batched).toFixed(1)} times less block space`, 'LAMPORTS_PER_SIGNATURE', 'FULL (0x2)', 'open a new epoch, never evict', 'batch-constant.test.mjs'])
    assert.ok(txt.includes(s), `batch box is missing "${s}"`);
  assert.ok(!/\$|\busd\b|dollar/i.test(txt), 'the batch box names no money');
  const run = JSON.parse(readFileSync(join(code, 'qws-rs', 'tests-svm', 'run-2026-12-11-keeper.json'), 'utf8'));
  assert.equal(run.batch.passed, run.batch.of);
  assert.ok(txt.includes(`${run.batch.cu_22_proofs.toLocaleString('en-US')} compute units`) && txt.includes(`${run.batch.passed} of ${run.batch.of} checks`), 'the run on the page is the recorded run');
  assert.ok(txt.includes(`(${(run.batch.cu_22_proofs / 1_400_000 * 100).toFixed(1)}% of the limit)`));
  assert.equal(run.fingerprint, json('cu-report-2026-12-05-current.json').fingerprint, 'the keeper run reproduced the fingerprint');
  assert.match(txt, /welcome to the world of WEN/);
});

test('Tab 4.12 · the formulas box matches the code that draws each view', () => {
  const sec = page.slice(page.indexOf('<section id="pbqp2"'), page.indexOf('</section>', page.indexOf('<section id="pbqp2"')));
  const js = (sec.match(/<script>\n\(function\(\)\{[\s\S]*?<\/script>/) ?? [''])[0];
  const box = (sec.match(/<div[^>]*id="pbqp2-formulas"[\s\S]*?<\/div>/) ?? [''])[0];
  const pairs = [
    ['function fR(x){return x*x*x+7;}', 'y&sup2; = x&sup3; + 7'], ['P97=97', '(mod 97)'],
    ['var sl=(Qq.y-Pp.y)/(Qq.x-Pp.x),x3=sl*sl-Pp.x-Qq.x,y3=sl*(Pp.x-x3)-Pp.y', '&lambda;&sup2; &minus; x<sub>P</sub> &minus; x<sub>Q</sub>'],
    ['d=1+Math.sin(th)*Math.sin(th),x=CXv+Al*Math.cos(th)/d,y=CYv+Al*Math.sin(th)*Math.cos(th)/d', 'A&middot;cos&theta; / (1 + sin&sup2;&theta;)'],
    ['for(k=0;k<7;k++)circ(', 'For n = 7 that is 42 and 44'], ['Math.sin(t*2.0)', 'The pulse runs at 2 rad/s'], ['(t/3.2)', 'repeats every 3.2 s'], ['scl=1+ph*0.72', '1 + 0.72&middot;&phi;'],
  ];
  for (const [code, text] of pairs) { assert.ok(js.includes(code), `script lacks ${code}`); assert.ok(box.includes(text), `formulas box lacks ${text}`); }
  const n = 7; assert.deepEqual([n * (n - 1), n * n - n + 2], [42, 44]);
});

test('the batch box and the formulas box, in all four languages: same formulas, B = 22, the same checks to run, no money', () => {
  for (const [lang, html] of Object.entries(pages)) {
    const batch = (html.match(/<div[^>]*id="pbqp2-batch"[\s\S]*?<\/div>/) ?? [''])[0];
    const formulas = (html.match(/<div[^>]*id="pbqp2-formulas"[\s\S]*?<\/div>/) ?? [''])[0];
    for (const s of ['B = 22', 'min(22, 761, 64) = 22', 'size(k, 1) = 198 + 46k', '&lceil;64 / 22&rceil; = 3', 'LAMPORTS_PER_SIGNATURE', 'FULL (0x2)', 'batch-constant.test.mjs', 'href="#t45"'])
      assert.ok(batch.includes(s), `${lang}: batch box lacks ${s}`);
    for (const s of ['y&sup2; = x&sup3; + 7', '(mod 97)', 'n(n &minus; 1)', 'n&sup2; &minus; n + 2', '1 + 0.72&middot;&phi;', 'P = BQP &rArr; ECDLP &isin; P'])
      assert.ok(formulas.includes(s), `${lang}: formulas box lacks ${s}`);
    assert.ok(!/\$|\busd\b|dollar|dollari|美元|달러/i.test(batch.replace(/<[^>]+>/g, ' ')), `${lang}: the batch box names no money`);
    assert.ok(!/\$200|200 dollari|200 美元|200달러/.test(html.slice(html.indexOf('<section id="pbqp2"'), html.indexOf('</section>', html.indexOf('<section id="pbqp2"')))), `${lang}: Tab 4.12 names no dollar sum`);
  }
});

test('Tab 4.12 · formula cycle: every bold number is what formulaCycle() computes; step 8 returns to step 1', async () => {
  const { formulaCycle } = await import('./batch-constant.mjs');
  const c = formulaCycle();
  const box = page.slice(page.indexOf('id="pbqp2-formula-cycle"'), page.indexOf('</div>', page.indexOf('id="pbqp2-formula-cycle"')));
  const bold = [...box.matchAll(/<strong>([\d,]+(?:, [\d,]+)*)<\/strong>/g)].map((m) => m[1]);
  const n = (x) => x.toLocaleString('en-US');
  assert.deepEqual(bold, [n(c[0].forward.size), n(c[0].mirror.k), n(c[1].forward.B), n(c[2].forward.total), n(c[3].forward.tx), c[4].forward.map((h) => h.B).join(', '), n(c[5].forward.batched)]);
  assert.equal(c[0].mirror.k, c[1].forward.B); assert.equal(c[1].mirror.lower <= c[1].forward.room && c[1].forward.room < c[1].mirror.upper, true);
  assert.equal(c[4].mirror.base + c[4].mirror.perSigner, c[4].mirror.fixedOne);
  assert.ok(box.includes(`(1,232 &minus; fixed(s)) / 46`) && box.includes('102 + 96s'));
  assert.deepEqual(c[6].forward, [0, 22, 44, 64]); assert.equal(c[7].mirror.backTo, 1);
  assert.ok(box.includes('formulaCycle()') && box.includes('qws.batch.litesvm.ts') && box.includes('batch-constant.test.mjs'));
});

test('Tab 4.12 · batch in the token world: presence, not a ranking; no scores, no money, no forecast; the disclaimer and the aphorism stay', () => {
  const w = page.slice(page.indexOf('id="pbqp2-batch-world"'), page.indexOf('id="pbqp2-open-mind"'));
  const txt = w.replace(/<script>[\s\S]*?<\/script>/, ' ').replace(/<[^>]+>/g, ' ');
  assert.ok(/not a ranking/.test(txt) && /does not help anyone choose a token/.test(txt) && /fact of presence/.test(txt));
  assert.ok(!/\b0\.\d\b|\d+(\.\d+)?\s*(×|x\b)|\$|\busd\b|dollar|will (survive|grow|lose)|liquidity|investor/i.test(txt), 'no scores, gaps, money or forecasts in the comparison');
  assert.ok(!/transfer hook|DKG oracle|zero.?commission|whitepaper|quantum-wen-save/i.test(txt.replace(/not a transfer hook/i, '')), 'none of the claims we do not make');
  for (const id of ['bw-1', 'bw-2', 'bw-3', 'bw-4', 'bw-5']) assert.ok(w.includes(`../sources.html#${id}`), id);
  const d = page.slice(page.indexOf('id="pbqp2-open-mind"'), page.indexOf('id="pbqp2-formula-cycle"'));
  assert.ok(/We do not play &ldquo;who is better&rdquo;/.test(d) && /Where there is gravity and no oxygen, there is still a way to melt the ice\. Open your mind: your WEN/.test(d));
});

test('Tab 4.12 · from the sketch to the constant: the numbers are derivation(); FAQ answers name no price or date', async () => {
  const { derivation } = await import('./batch-constant.mjs');
  const d = derivation(64, 3);
  const box = page.slice(page.indexOf('id="pbqp2-batch-derivation"'), page.indexOf('id="pbqp2-faq"'));
  for (const s of [`= ${d.fill.join(', ')}`, `= ${d.tau} for C = 64`, `= ${d.settled.slice(1).join(', ')}`, `= ${d.signaturesPerEpoch} per epoch`, `C = ${d.signaturesAlonePerEpoch} one at a time`])
    assert.ok(box.includes(s), `derivation box lacks ${s}`);
  const faq = page.slice(page.indexOf('id="pbqp2-faq"'), page.indexOf('</div>', page.indexOf('id="pbqp2-faq"'))).replace(/<[^>]+>/g, ' ');
  assert.ok((faq.match(/<summary|\?/g) || []).length >= 12);
  assert.ok(!/\$|\busd\b|dollar|\d+(\.\d+)?\s*%/i.test(faq), 'no money, no percentages in the answers');
});

test('QWS rights and the five-post FAQ are on the page and in the protocol', () => {
  const page = readFileSync(new URL('../../qws.html', import.meta.url), 'utf8');
  const proto = readFileSync(new URL('../../../protocol/WEN_PROTOCOL.md', import.meta.url), 'utf8');
  assert.ok(page.includes('id="qws-rights"') && page.includes('id="pbqp2-complex-faq"'));
  for (const post of ['batch-in-the-world-of-tokens-presence-not-a-ranking','not-a-theory-a-theorem-probability-and-time-in-qws','ultimate-solana-token-2022-and-wen-compliance-and-testing','verified-chain-wen-spl-token-wns-token-2022','w-coin-wen-crypto-coin-expanding-the-gates'])
    assert.ok(page.includes(`../posts/${post}.html`), post);
  assert.ok(proto.includes('17. Rights of use') && proto.includes('systemic violation') && page.includes('time and presence') && page.includes('the contract founds the right') && proto.includes('The contract founds the right'));
  const box = page.slice(page.indexOf('id="pbqp2-complex-faq"'), page.indexOf('id="pbqp2-open-mind"'));
  assert.ok(!/\$|usd|dollar|\d+\s?%/i.test(box.replace(/<[^>]*>/g, ' ')));
  for (const m of page.matchAll(/<img src="\.\.\/(wen-media-f\/qws\/batch\/[^"]+)" alt="([^"]+)"/g)) {
    assert.ok(existsSync(new URL('../../../' + m[1], import.meta.url)), m[1]);
    assert.ok(m[2].length > 20, 'alt ' + m[1]);
  }
});

test('the graph for posts draws with the same code as tab 4.12', () => {
  const root = join(here, '../../..'), js = readFileSync(join(root, 'assets/js/qws-graph.js'), 'utf8'), tab = readFileSync(join(root, 'lab/qws.html'), 'utf8');
  const cut = (s) => s.slice(s.indexOf('// Shared graph core: modes'), s.indexOf("  var mode='bridge', paused=false"));
  assert.ok(cut(tab).length > 10000); assert.equal(cut(js), cut(tab));
  for (const f of ['posts/seven-riddles-guess-first-then-check-it-on-the-chain.html', 'posts/we-just-completed-two-post-quantum-seals-one-rule-22-of-22-refused.html', 'posts/the-weight-of-every-line-ten-technologies-that-seal-what-is-written.html', 'lab/live/qws-graph.html']) {
    const p = readFileSync(join(root, f), 'utf8'); assert.equal(p.split('<figure data-qws-graph').length, 2, f); assert.ok(p.includes('assets/js/qws-graph.js') && p.includes('not a forecast'), f);
  }
});
