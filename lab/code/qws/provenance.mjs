// The record of decisions: what was decided, when, how many bytes, which fingerprint, and where the network saw it.
//   node qws/provenance.mjs          prints what it finds
//   node qws/provenance.mjs --write  also writes qws/provenance.json and the table in PROVENANCE.md (main repository, whole history)
// The bytes come from git itself, so nobody has to believe the table: `git show <commit>:<path> | sha256sum` gives the same number.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const here = (p) => new URL(p, import.meta.url), json = (p) => JSON.parse(readFileSync(here(p), 'utf8'));
const git = (...a) => execFileSync('git', a, { maxBuffer: 1 << 28, cwd: here('.') });
export const REPO = 'https://github.com/wen-watt/wen-watt.github.io';

/** Code, the decision in one line, commit where its file first appears, the file, pull request and the time GitHub merged it. */
export const DECISIONS = [
  ['P1', 'One proof, one record: a used proof is not taken again, and a full registry removes nothing', 'ae785e9a', 'lab/code/qws/specs/QWS-001-nullifier.md', 57, '2026-12-04T12:50:15Z'],
  ['P2', 'The ground is WEN: fixed facts with no key behind them, checked by code', '15eb59b3', 'lab/code/qws-rs/qws-core/src/wen_custody.rs', 59, '2026-12-04T13:12:52Z'],
  ['P3', 'The batch constant: how many proofs one signature carries, computed from real bytes', '6a5a688e', 'lab/code/qws/batch-constant.mjs', 119, '2026-12-10T20:35:38Z'],
  ['P4', 'The rule as theorems about a model: no repeat, nothing evicted, one success is one new entry', '11924d6b', 'lab/code/qws-lean/QWS.lean', 131, '2026-12-11T00:16:42Z'],
  ['P5', 'From TT to NN: a proof is used in one moment, and that moment becomes the past once', 'd989019c', 'lab/qws.html', 141, '2026-12-11T08:47:37Z'],
  ['P6', 'One post-quantum seal over the whole batch: the digest names the program, the registry and every proof', '7d46fdb4', 'lab/code/qws/specs/QWS-004-pq-batch-binding.md', 186, '2026-12-13T22:36:51Z'],
  ['P7', 'Two layers: who acts, and what is written', '64c91f07', 'posts/two-layers-of-one-future-who-acts-and-what-is-written.html', 194, '2026-12-15T22:27:44Z'],
  ['P8', 'The same rule under ML-DSA-44 with a prepared key', 'd63fc482', 'lab/code/qws/specs/QWS-005-mldsa44-path-a.md', 222, '2026-12-21T09:05:25Z'],
  ['P9', 'Two lattices under one rule, and the key pinned to its registry', '2a17b60e', 'lab/code/qws/specs/QWS-006-pq-seal.md', 227, '2026-12-21T12:07:53Z'],
  ['P10', 'No seal, no write: one program keeps the registry and checks the seal over this batch and this sender', '5e5e729a', 'lab/code/qws/specs/QWS-007-sealed-registry.md', 250, '2026-12-22T06:57:05Z'],
  ['P11', 'The next registry is named inside the old one, under the old seal', 'c0c6fcec', 'lab/code/qws/specs/QWS-007-sealed-registry.md', 253, '2026-12-22T11:03:24Z'],
  ['P12', 'Falcon-512 has two prices on Solana: 8 or 9 Keccak permutations', '34cc934a', 'lab/code/qws/notes/keccak-share.md', 259, '2026-12-22T15:09:37Z'],
  ['P13', 'The protocol: open to everyone, the name before an act that cannot be undone, and no patents sought by the project', '2c10384d', 'lab/code/PROTOCOL.md', 274, '2026-12-23T10:46:07Z'],
  ['P14', 'Proof, decision, responsibility: what the mathematics settles, who decides the rest, and a number for the next seal', '1a0a4f26', 'lab/code/PROTOCOL.md', 280, '2026-12-23T12:37:05Z'],
  ['P15', 'Where WEN comes from stands first: the poem, its NFT, the mint, the supply and the burn, read from the network, with no right of ours in them', 'dfd40db0', 'lab/code/PROTOCOL.md', 284, '2026-12-23T15:17:22Z'],
];

/** What Solana devnet holds for these decisions, taken from the records of the runs. */
export function onChain() {
  const p3 = json('../qws-rs/devnet/pq3-devnet-keeper.json'), p5 = json('../qws-rs/devnet/pq5-devnet-keeper.json'), v = json('../qws-rs/devnet/pq6-verified-deploy.json');
  const s = json('../qws-rs/devnet/sealed-on-chain.json'), k = json('../qws-rs/devnet/sealed-devnet-keeper.json');
  const next = k.steps.find((x) => x.name === 'Falcon-512: the next registry is named, the last place is taken');
  return {
    P1: { program: p3.qwsProgram, slot: p3.lock.qwsProgram.lastDeployedSlot, deploy: p3.deploy.qwsProgram, bytes: p3.lock.qwsProgram.dataLength },
    P6: { program: p3.pqVerify, slot: p3.lock.pqVerify.lastDeployedSlot, deploy: p3.deploy.pqVerify, bytes: p3.lock.pqVerify.dataLength },
    P8: { program: p5.pqMldsa, deploy: p5.deploy.pqMldsa },
    P9: { program: v.program, slot: v.last_deployed_slot, deploy: v.deploy_signature, bytes: v.data_length, hash: v.hash.on_chain },
    P10: { program: s.program, slot: s.slot, bytes: s.bytes, hash: s.sha256, transactions: k.steps.length, transactionBytes: k.steps.reduce((a, x) => a + x.bytes, 0),
      release: { url: 'https://github.com/wen-watt/qws/releases/tag/qws-sealed-devnet', publishedAt: '2026-12-22T13:41:51Z' } },
    P11: { program: s.program, slot: next.slot, transaction: next.signature, bytes: next.bytes },
  };
}
/** The first version of the file, read from git: bytes, SHA-256 and the git object, which is also its Software Heritage identifier. */
export function firstVersion(commit, path) {
  const full = git('rev-parse', `${commit}^{commit}`).toString().trim(), b = git('show', `${full}:${path}`);
  return { commit: full, date: new Date(1000 * +git('show', '-s', '--format=%ct', full).toString()).toISOString().replace('.000', ''), bytes: b.length, kb: +(b.length / 1024).toFixed(1),
    sha256: createHash('sha256').update(b).digest('hex'), swhid: `swh:1:cnt:${createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')}` };
}
const n = (x) => x.toLocaleString('en-US');
export const row = (d) => `| <a id="${d.code.toLowerCase()}"></a>**${d.code}** | ${d.decision} | ${d.mergedAt.slice(0, 16).replace('T', ' ')} UTC, [#${d.pullRequest}](${REPO}/pull/${d.pullRequest}) | [${d.path.split('/').pop()}](${REPO}/blob/${d.commit}/${d.path}), ${n(d.bytes)} bytes (${d.kb} KB) | \`${d.sha256.slice(0, 16)}…\` | ${d.onChain?.slot ? `slot ${n(d.onChain.slot)}` : d.onChain ? 'devnet' : ''} |`;
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const chain = onChain();
  const decisions = DECISIONS.map(([code, decision, commit, path, pullRequest, mergedAt]) => ({ code, decision, path, pullRequest, mergedAt, ...firstVersion(commit, path), ...(chain[code] ? { onChain: chain[code] } : {}) }));
  const base = git('rev-parse', 'origin/main').toString().trim(), files = git('ls-tree', '-r', '-l', '--full-tree', base).toString().trim().split('\n').map((l) => l.split(/\s+/));
  const out = { name: 'Quantum Wen Save (QWS): the record of decisions', repository: REPO, mirror: 'https://github.com/wen-watt/qws', ground: { token: 'WEN', mint: 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk', mintAuthority: 'none', freezeAuthority: 'none' },
    network: 'solana:devnet', state: { commit: base, tree: git('rev-parse', `${base}^{tree}`).toString().trim(), files: files.length, bytes: files.reduce((a, f) => a + (+f[3] || 0), 0) }, decisions };
  for (const d of decisions) console.log(row(d));
  if (process.argv.includes('--write')) {
    writeFileSync(here('./provenance.json'), JSON.stringify(out, null, 1) + '\n');
    const p = here('../PROVENANCE.md'), t = readFileSync(p, 'utf8'), a = t.indexOf('<!-- table -->'), b = t.indexOf('<!-- /table -->');
    writeFileSync(p, `${t.slice(0, a)}<!-- table -->\n| Code | The decision | Merged by GitHub | First version | SHA-256 | Solana devnet |\n|---|---|---|---|---|---|\n${decisions.map(row).join('\n')}\n${t.slice(b)}`);
  }
}
