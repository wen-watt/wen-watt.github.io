#!/usr/bin/env node
// Makes the record of a decision that carries rights (PROTOCOL.md, section 9), with values that nobody could know in advance.
//   node qws/adoption/witness.mjs P13 P13.json        network, read-only; no key, no wallet
// The timestamps are added by .github/workflows/witness-time.yml of the main repository.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { FOUNDATION, PROTOCOL } from '../naming.mjs';
const [, , code, out] = process.argv, root = new URL('../../', import.meta.url);
// A document that gets a date and is no decision: it adds no right and takes none.
const DOC = { 'TRUST-1': { path: 'TRUST-PROOF.md', version: '1.0', files: ['TRUST-PROOF.md', 'qws/adoption/trust-model.json', ...['P13', 'P14', 'P15'].flatMap((p) => ['json', 'digicert.tsr', 'sslcom.tsr', 'sigstore.json', 'json.ots'].map((x) => `qws/adoption/${p}.${x}`)), 'qws/disclosure/README.md', 'qws/disclosure/WEN-QWS-Technical-Disclosure-231226-Wen-open-lab.pdf'],
  what: 'The trust proof of QWS: who can contradict us about a date, under which conditions the date holds, and what it does not show',
  statement: 'This is a document and no decision: it adds no right to QWS and takes none away. It says who stands around the date of a decision, WEN, NIST, Solana, Bitcoin, DigiCert, SSL.com, Sigstore, Software Heritage and the two post-quantum seals, and what each of them takes out of our hands. The date holds if at least one number inside the record was unknown before its time, if at least one witness after it tells the truth, and if nobody finds a second text with the same SHA-256. It says nothing about whether a text is right or an idea is new. The public numbers and the timestamps around this record prove a date. They are no approval by those who give them.' },
  'KERNELS-1': { path: 'qws-lean/KERNELS.md', version: '1.0', files: ['qws-lean/KERNELS.md', ...['Axioms.lean', 'AxiomsSealed.lean', 'Binding.lean', 'QWS.lean', 'Sealed.lean', 'Sorted.lean', 'check.sh', 'kernels.sh', 'lakefile.toml', 'lean-toolchain', 'README.md'].map((f) => `qws-lean/${f}`)],
  what: 'Second opinions on the 77 theorems of the Lean model: six checkers, a false theorem and an extra axiom refused, and what this does not show',
  statement: 'This is a document and no decision: it adds no right to QWS and takes none away. It records that on December 30, 2026 the 77 theorems of the Lean model of QWS were accepted by six checkers in three lines of design, with the three standard axioms only; that every one of them refused a false theorem slipped past the kernel; and that the axiom gate refused a proof resting on an extra axiom. It does not say that the statements mean what we mean, that the Rust program follows the model, that the seal cannot be forged, or that the logic of Lean is consistent. No third-party security audit has been made. The public numbers and the timestamps around this record prove a date. They are no approval by those who give them.' } }[code];
const read = (p) => readFileSync(new URL(p, root)), sha = (b) => createHash('sha256').update(b).digest('hex');
const record = JSON.parse(read('qws/provenance.json')), d = DOC ? { decision: DOC.what, path: DOC.path } : record.decisions.find((x) => x.code === code);
if (!d || !out) { console.error('node qws/adoption/witness.mjs CODE FILE'); process.exit(2); }
const FILES = ['PROTOCOL.md', 'PROVENANCE.md', 'LICENSE', 'NOTICE', 'RESULT.md', 'qws/provenance.json', 'qws/result.json', 'qws/RIGHTS.md', 'qws/naming.mjs', 'qws/wen-birth.json', 'qws/wen-record.json', 'qws/qws007.mjs', 'qws/qws007-vectors.json',
  'qws/specs/QWS-001-nullifier.md', 'qws/specs/QWS-004-pq-batch-binding.md', 'qws/specs/QWS-005-mldsa44-path-a.md', 'qws/specs/QWS-006-pq-seal.md', 'qws/specs/QWS-007-sealed-registry.md', 'qws-rs/qws-sealed/src/lib.rs', 'qws-rs/devnet/sealed-devnet-keeper.json'];
async function get(url, body) {
  for (let n = 0; ; n++) {
    try { const r = await fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}); if (!r.ok) throw new Error(`${r.status}`); const t = await r.text(); try { return JSON.parse(t); } catch { return t.trim(); } }
    catch (e) { if (n === 5) { console.error(`${url}: ${e.message}`); return null; } await new Promise((r) => setTimeout(r, 3000 * (n + 1))); }
  }
}
const sol = async (method, params) => (await get('https://api.mainnet-beta.solana.com', { jsonrpc: '2.0', id: 1, method, params }))?.result;
// What is adopted. A decision that carries rights gets a line of its own here before its record is made.
const SAY = DOC ? { revision: '1.2', statement: DOC.statement } : { P13: { revision: '1.0', statement: 'Wen Open Lab adopts the protocol of QWS, version 1.0, for its own releases. The method is what the files below hold: which checks, in which order, over which bytes, with which proof. It is open to everyone. Whoever builds on it names the decisions and the ground, WEN. The project does not seek patents on its decisions or on the method. No condition is put on WEN.' },
  P14: { revision: '1.1', statement: 'Wen Open Lab adopts section 11 of the protocol of QWS, version 1.1. The theorems settle the rule of the model and nothing beyond it; what they assume is named. The right to use the work is open to everyone, commercial use too, with QWS and its ground, WEN, named. Older patents on Falcon, ML-DSA and SHA-256 are not touched and no right in them is claimed. Whoever adopts the work decides, checks, certifies where the place asks for it, and carries the responsibility. The seal has a number: 1 is Falcon-512, 2 is ML-DSA-44, the next algorithm takes the next one in a new program. Git completes what is published elsewhere and takes nothing back.' },
  P15: { revision: '1.2', statement: 'Wen Open Lab adopts section 0 of the protocol of QWS, version 1.2: where WEN comes from stands first. The poem was published by @weremeow on December 23, 2023. The network shows the NFT of the poem, the mint, the whole supply made in one transaction, the mint key given up and the burn after the claim: qws/wen-record.json. Which rights went with the gift of the poem no document that we have seen says, and no right in the poem, the character, the name or the token is claimed here. The lab came later: it reads WEN, learns from it, names it and leaves it as it is. What is ours begins with the decisions of QWS. The public numbers and the timestamps around this record prove a date. They are no approval by those who give them.' } }[code];
if (!SAY) { console.error(`say first what ${code} adopts`); process.exit(2); }
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root }).toString().trim();
const slot = await sol('getLatestBlockhash', [{ commitment: 'finalized' }]), time = slot && await sol('getBlockTime', [slot.context.slot]);
const nist = (await get('https://beacon.nist.gov/beacon/2.0/pulse/last'))?.pulse, tip = await get('https://mempool.space/api/blocks/tip/height'), hash = tip && await get(`https://mempool.space/api/block-height/${tip}`), block = hash && await get(`https://mempool.space/api/block/${hash}`);
const iso = (s) => new Date(1000 * s).toISOString(), now = new Date();
const r = {
  format: DOC ? 'QWS/document/v0' : 'QWS/adoption/v0', ...(DOC ? { document: code, version: DOC.version } : { decision: code }), what: d.decision,
  statement: SAY.statement,
  foundation: FOUNDATION, protocol: { ...PROTOCOL, revision: SAY.revision, text: `${record.repository}/blob/${d.commit ?? head}/${DOC ? 'lab/code/' : ''}${d.path}` },
  repository: record.repository, commit: head,
  files: [...(DOC?.files ?? []), ...FILES].map((path) => ({ path, sha256: sha(read(path)) })),
  decisions: record.decisions.map(({ code: id, mergedAt, commit, sha256 }) => ({ id, mergedAt, commit, sha256 })),
  notBefore: {
    nist: nist && { what: 'randomness beacon of NIST, United States', pulse: nist.uri, time: nist.timeStamp, outputValue: nist.outputValue },
    solana: slot && { what: 'latest final block hash of Solana mainnet', slot: slot.context.slot, time: time && iso(time), blockhash: slot.value.blockhash },
    bitcoin: block && { what: 'latest block of Bitcoin', height: tip, time: iso(block.timestamp), hash },
  },
  written: { utc: now.toISOString(), unitedStates: `${now.toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'long', timeStyle: 'long' })} · ${now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles', timeStyle: 'long' })}` },
};
if (!Object.values(r.notBefore).some(Boolean)) throw new Error('none of the three clocks answered');
writeFileSync(out, JSON.stringify(r, null, 1) + '\n'); console.log(sha(readFileSync(out)), out);
