#!/usr/bin/env node
// Makes the record of a decision that carries rights (PROTOCOL.md, section 9), with values that nobody could know in advance.
//   node qws/adoption/witness.mjs P13 P13.json        network, read-only; no key, no wallet
// The timestamps are added by .github/workflows/witness-time.yml of the main repository.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { FOUNDATION, PROTOCOL } from '../naming.mjs';
const [, , code, out] = process.argv, root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root)), sha = (b) => createHash('sha256').update(b).digest('hex');
const record = JSON.parse(read('qws/provenance.json')), d = record.decisions.find((x) => x.code === code);
if (!d || !out) { console.error('node qws/adoption/witness.mjs CODE FILE'); process.exit(2); }
const FILES = ['PROTOCOL.md', 'PROVENANCE.md', 'LICENSE', 'NOTICE', 'RESULT.md', 'qws/provenance.json', 'qws/result.json', 'qws/RIGHTS.md', 'qws/naming.mjs', 'qws/wen-birth.json', 'qws/qws007.mjs', 'qws/qws007-vectors.json',
  'qws/specs/QWS-001-nullifier.md', 'qws/specs/QWS-004-pq-batch-binding.md', 'qws/specs/QWS-005-mldsa44-path-a.md', 'qws/specs/QWS-006-pq-seal.md', 'qws/specs/QWS-007-sealed-registry.md', 'qws-rs/qws-sealed/src/lib.rs', 'qws-rs/devnet/sealed-devnet-keeper.json'];
async function get(url, body) {
  for (let n = 0; ; n++) {
    try { const r = await fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}); if (!r.ok) throw new Error(`${r.status}`); const t = await r.text(); try { return JSON.parse(t); } catch { return t.trim(); } }
    catch (e) { if (n === 5) { console.error(`${url}: ${e.message}`); return null; } await new Promise((r) => setTimeout(r, 3000 * (n + 1))); }
  }
}
const sol = async (method, params) => (await get('https://api.mainnet-beta.solana.com', { jsonrpc: '2.0', id: 1, method, params }))?.result;
const slot = await sol('getLatestBlockhash', [{ commitment: 'finalized' }]), time = slot && await sol('getBlockTime', [slot.context.slot]);
const nist = (await get('https://beacon.nist.gov/beacon/2.0/pulse/last'))?.pulse, tip = await get('https://mempool.space/api/blocks/tip/height'), hash = tip && await get(`https://mempool.space/api/block-height/${tip}`), block = hash && await get(`https://mempool.space/api/block/${hash}`);
const iso = (s) => new Date(1000 * s).toISOString(), now = new Date();
const r = {
  format: 'QWS/adoption/v0', decision: code, what: d.decision,
  statement: 'Wen Open Lab adopts the protocol of QWS, version 1.0, for its own releases. The method is what the files below hold: which checks, in which order, over which bytes, with which proof. It is open to everyone. Whoever builds on it names the decisions and the ground, WEN. The project does not seek patents on its decisions or on the method. No condition is put on WEN.',
  foundation: FOUNDATION, protocol: { ...PROTOCOL, revision: '1.0', text: `${record.repository}/blob/${d.commit}/${d.path}` },
  repository: record.repository, commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root }).toString().trim(),
  files: FILES.map((path) => ({ path, sha256: sha(read(path)) })),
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
