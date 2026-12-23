// The name under the seal: which protocol and which ground a QWS event stands on, and how that name gets into a registry.
//   node qws/naming.mjs check qws/naming/sealed-devnet.json                    prints what is missing, exit code 1 if anything is
//   node qws/naming.mjs name  qws/naming/sealed-devnet.json REGISTRY           prints the proof that carries the name into that registry
// Rule and reasons: PROTOCOL.md, schedules A and B. No network, no key.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { entry, readRegistry } from './qws007.mjs';
const sha = (...p) => { const h = createHash('sha256'); for (const x of p) h.update(x); return h.digest(); };
export const FORMAT = 'QWS/naming/v0', DOMAIN = 'QWS-007/name/v0';
export const FOUNDATION = { name: 'WEN', network: 'solana:mainnet', mint: 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk' };
export const PROTOCOL = { lab: 'Wen Open Lab', model: 'Quantum Wen Save (QWS)', source: 'https://github.com/wen-watt/qws', home: 'https://wen-watt.github.io/' };
export const EVENTS = ['release', 'deployment', 'registry', 'record', 'seal', 'migration', 'successor', 'authority-removal'];
const hex = (n) => new RegExp(`^[0-9a-f]{${n}}$`), text = (x) => typeof x === 'string' && x.trim().length > 1 && !/^\s*[[<(].*[\])>]\s*$|\b(todo|tbd|placeholder|example\.com|unknown)\b/i.test(x);
const list = (x) => Array.isArray(x) && x.length > 0;

/** Every reason to refuse this manifest, or an empty list. `record` is qws/provenance.json. With `gate` the name must come before the event. */
export function check(m, record, { gate = true } = {}) {
  const no = [], want = (ok, why) => { if (!ok) no.push(why); };
  want(m?.format === FORMAT, `format: ${FORMAT}`);
  for (const k of Object.keys(FOUNDATION)) want(m?.foundation?.[k] === FOUNDATION[k], `foundation.${k}: ${FOUNDATION[k]}`);
  want(/^\d{4}-\d\d-\d\d$/.test(m?.foundation?.observed ?? '') && /^https:\/\//.test(m?.foundation?.evidence ?? ''), 'foundation: the day it was looked at and a link to the evidence');
  for (const k of Object.keys(PROTOCOL)) want(m?.protocol?.[k] === PROTOCOL[k], `protocol.${k}: ${PROTOCOL[k]}`);
  want(text(m?.protocol?.revision), 'protocol.revision');
  want(list(m?.decisions), 'decisions: at least one');
  for (const d of list(m?.decisions) ? m.decisions : []) {
    const r = record.decisions.find((x) => x.code === d.id);
    want(r && d.path === r.path && d.commit === r.commit && d.sha256 === r.sha256, `decision ${d.id}: not as in provenance.json`);
  }
  want(list(m?.decisions) && new Set(m.decisions.map((d) => d.id)).size === m.decisions.length, 'decisions: each one once');
  want(/^https:\/\//.test(m?.implementation?.repository ?? '') && hex(40).test(m?.implementation?.commit ?? '') && hex(64).test(m?.implementation?.artifactSha256 ?? ''), 'implementation: repository, whole commit, SHA-256 of what is released');
  want(text(m?.implementation?.changes), 'implementation.changes: what is new and what comes from QWS');
  want(EVENTS.includes(m?.event?.type) && text(m?.event?.environment) && text(m?.event?.object) && text(m?.event?.reference), 'event: type, environment, object, reference');
  want(['before', 'after'].includes(m?.event?.named), 'event.named: before or after');
  if (gate) want(m?.event?.named === 'before', 'the name comes after the event: it can only stand as a correction');
  want(list(m?.rights?.licences) && list(m?.rights?.notices) && list(m?.rights?.credits) && text(m?.rights?.record), 'rights: record, licences, notices, credits');
  return no;
}

const ABC = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export const key = (s) => {
  if (hex(64).test(s)) return Buffer.from(s, 'hex');
  let n = 0n; for (const c of s) { const i = ABC.indexOf(c); if (i < 0) throw new Error('not an address'); n = n * 58n + BigInt(i); }
  const h = n ? n.toString(16) : '', b = Buffer.concat([Buffer.alloc(s.match(/^1*/)[0].length), Buffer.from(h.padStart(h.length + h.length % 2, '0'), 'hex')]);
  if (b.length !== 32) throw new Error('not an address'); return b;
};
/** The proof that carries the name: an ordinary 32-byte proof for the first batch of a registry. The exact bytes of the manifest are in it. */
export const nameProof = (registry, manifest) => sha(DOMAIN, key(registry), sha(manifest)).toString('hex');
/** Does this registry hold the name? `data` is the account as read from the network. */
export const isNamed = (registry, data, manifest) => {
  const r = readRegistry(data); return r.entries.includes(entry({ proof: nameProof(registry, manifest), mint: r.mint, epoch: r.epoch }));
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , what, file, registry] = process.argv;
  if (!['check', 'name'].includes(what) || !file) { console.error('node qws/naming.mjs check|name MANIFEST [REGISTRY]'); process.exit(2); }
  const bytes = readFileSync(file), m = JSON.parse(bytes), record = JSON.parse(readFileSync(new URL('./provenance.json', import.meta.url)));
  const no = check(m, record, { gate: m.event?.named !== 'after' });
  if (no.length) { console.error(`refused, ${no.length} missing or wrong:\n- ${no.join('\n- ')}`); process.exit(1); }
  console.log(`${m.protocol.model} · ${m.decisions.map((d) => d.id).join(', ')} · on the ground of ${m.foundation.name}, ${m.foundation.mint}`);
  console.log(`manifest SHA-256 ${sha(bytes).toString('hex')}`);
  if (m.event.named === 'after') console.log('named after the event: a correction, not a binding at the time');
  if (what === 'name') console.log(`proof for the first batch of ${registry}\n${nameProof(registry, bytes)}`);
}
