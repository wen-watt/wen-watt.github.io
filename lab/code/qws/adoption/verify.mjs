#!/usr/bin/env node
// One command that checks the date of every record in this folder: P13, P14, P15 and the documents TRUST-1 and KERNELS-1.
//   node qws/adoption/verify.mjs          without the network: fingerprints, both timestamps (openssl), the path to Bitcoin, the signature of the public log
//   node qws/adoption/verify.mjs --net    and asks NIST, Solana mainnet and Bitcoin whether they still give the numbers that stand in the records
// It reads only: no key, no wallet, nothing is sent. It ends with 1 if anything differs. What it cannot check it says.
import { X509Certificate, createHash, verify as check } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const at = (f) => fileURLToPath(new URL(f, import.meta.url)), raw = (f) => readFileSync(at(f)), sha = (b) => createHash('sha256').update(b).digest(), hex = (b) => Buffer.from(b).toString('hex');
export const RECORDS = readdirSync(at('.')).filter((f) => /^(P\d+|TRUST-\d+|KERNELS-\d+)\.json$/.test(f)).map((f) => f.slice(0, -5)).sort((a, b) => JSON.parse(raw(`./${a}.json`)).written.utc.localeCompare(JSON.parse(raw(`./${b}.json`)).written.utc)); // in the order they were written
const CA = ['/etc/ssl/certs/ca-certificates.crt', '/etc/ssl/cert.pem', '/etc/pki/tls/certs/ca-bundle.crt'].find((f) => existsSync(f));

/** The time in an RFC 3161 token, and whether it speaks about these bytes. */
export function stamp(name, server, digest) {
  const b = raw(`./${name}.${server}.tsr`), t = b.toString('latin1').match(/(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)Z/);
  return { time: new Date(`${t[1]}-${t[2]}-${t[3]}T${t[4]}:${t[5]}:${t[6]}Z`), same: b.includes(digest) };
}
/** Walks an OpenTimestamps proof: every step is SHA-256, append or prepend. Returns the Merkle root that a block has to carry. */
export function bitcoin(file, digest) {
  const b = raw(file), out = [], open = []; let p = 31;
  const num = () => { let x = 0, s = 0; for (;;) { const v = b[p++]; x += (v & 127) * 2 ** s; s += 7; if (v < 128) return x; } }, bytes = () => { const n = num(); return b.subarray(p, p += n); };
  if (num() !== 1 || b[p++] !== 0x08) throw new Error(`${file}: another version or another hash`);
  if (!b.subarray(p, p += 32).equals(digest)) throw new Error(`${file}: speaks about other bytes`);
  const step = (tag, m) => {
    if (tag === 0x00) {
      const kind = hex(b.subarray(p, p += 8)), body = bytes();
      if (kind === '0588960d73d71901') { let x = 0, s = 0; for (const v of body) { x += (v & 127) * 2 ** s; s += 7; } out.push({ height: x, root: hex(Buffer.from(m).reverse()) }); }
      else open.push(kind === '83dfe30d2ef90c8e' ? body.subarray(1).toString() : kind);
    } else walk(tag === 0x08 ? sha(m) : tag === 0xf0 ? Buffer.concat([m, bytes()]) : tag === 0xf1 ? Buffer.concat([bytes(), m]) : (() => { throw new Error(`${file}: unknown step ${tag}`); })());
  };
  function walk(m) { let t = b[p++]; while (t === 0xff) { step(b[p++], m); t = b[p++]; } step(t, m); }
  walk(digest); if (p !== b.length) throw new Error(`${file}: ${b.length - p} bytes left`);
  return { blocks: out.sort((x, y) => x.height - y.height), open };
}
/** The entry of the public log: the envelope is signed with the key of its certificate, the certificate names the workflow, the statement names the record. */
export function log(name, digest) {
  const s = JSON.parse(raw(`./${name}.sigstore.json`)), e = s.dsseEnvelope, body = Buffer.from(e.payload, 'base64'), cert = new X509Certificate(Buffer.from(s.verificationMaterial.certificate.rawBytes, 'base64')), t = s.verificationMaterial.tlogEntries[0];
  const pae = Buffer.concat([Buffer.from(`DSSEv1 ${e.payloadType.length} ${e.payloadType} ${body.length} `), body]), time = new Date(1000 * t.integratedTime);
  return { signed: check('sha256', pae, cert.publicKey, Buffer.from(e.signatures[0].sig, 'base64')), same: JSON.parse(body).subject[0].digest.sha256 === hex(digest), workflow: cert.subjectAltName, index: t.logIndex, time, within: time >= new Date(cert.validFrom) && time <= new Date(cert.validTo) };
}
export function offline(name) {
  const b = raw(`./${name}.json`), r = JSON.parse(b), d = sha(b), v = r.notBefore, line = [], say = (ok, text) => line.push([ok, text]);
  const [dc, ss] = ['digicert', 'sslcom'].map((x) => stamp(name, x, d)), first = Math.min(dc.time, ss.time), last = Math.max(dc.time, ss.time), T = (k) => new Date(v[k].time);
  say(dc.same && ss.same, `both timestamps speak about SHA-256 ${hex(d)}`);
  if (CA) for (const x of ['digicert', 'sslcom']) { const o = spawnSync('openssl', ['ts', '-verify', '-data', at(`./${name}.json`), '-in', at(`./${name}.${x}.tsr`), '-CAfile', CA], { encoding: 'utf8' }); say(o.error ? null : /Verification: OK/.test(o.stdout + o.stderr), `openssl accepts the signature of ${x === 'digicert' ? 'DigiCert' : 'SSL.com'}`); }
  else say(null, 'no list of root certificates on this computer: the two signatures were not checked');
  say(T('nist') <= first && T('solana') <= first, `the numbers of NIST and Solana are older than the first signature`);
  const g = log(name, d); say(g.signed && g.same && g.within, `the public log of Sigstore, entry ${g.index}: signed for ${g.workflow.replace(/^URI:https:\/\/github\.com\//, '')}`);
  const c = bitcoin(`./${name}.json.ots`, d); say(c.blocks.length ? true : null, c.blocks.length ? `the path of hashes ends in Bitcoin, ${c.blocks.map((x) => `block ${x.height}`).join(' and ')}` : 'no block of Bitcoin yet: the path is with the calendar servers');
  const clock = (x) => new Date(x).toISOString().slice(11, 19);
  return { name, r, line, blocks: c.blocks, day: new Date(last).toISOString().slice(0, 10), window: { nist: (last - T('nist')) / 1000, solana: (last - T('solana')) / 1000 }, from: clock(T('solana')), pulse: clock(T('nist')), to: clock(last) };
}
async function ask(url, body) {
  for (let n = 0; ; n += 1) {
    try { const a = await fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}); if (!a.ok) throw new Error(String(a.status)); const t = await a.text(); try { return JSON.parse(t); } catch { return t.trim(); } }
    catch (e) { if (n === 4) return null; await new Promise((r) => setTimeout(r, 2500 * (n + 1))); }
  }
}
export async function online({ r, blocks }) {
  const line = [], v = r.notBefore, say = (ok, text) => line.push([ok, text]), same = (a, b, text) => say(a === null || a === undefined ? null : a === b, a === null || a === undefined ? `${text}: no answer` : text);
  const p = (await ask(v.nist.pulse))?.pulse; same(p ? `${p.outputValue} ${new Date(p.timeStamp).toISOString()}` : null, `${v.nist.outputValue} ${new Date(v.nist.time).toISOString()}`, `NIST gives the same number and time for this pulse`);
  const s = (await ask('https://api.mainnet-beta.solana.com', { jsonrpc: '2.0', id: 1, method: 'getBlock', params: [v.solana.slot, { transactionDetails: 'none', rewards: false, maxSupportedTransactionVersion: 0 }] }))?.result; same(s?.blockhash, v.solana.blockhash, `Solana mainnet gives the same hash for slot ${v.solana.slot}`);
  same(await ask(`https://mempool.space/api/block-height/${v.bitcoin.height}`), v.bitcoin.hash, `Bitcoin gives the same hash for block ${v.bitcoin.height}`);
  for (const b of blocks) { const h = await ask(`https://mempool.space/api/block-height/${b.height}`), m = h && await ask(`https://mempool.space/api/block/${h}`); same(m?.merkle_root, b.root, `block ${b.height} of Bitcoin carries the root at the end of our path`); }
  return line;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let bad = 0, open = 0; const net = process.argv.includes('--net'), rows = [];
  for (const n of RECORDS) {
    const o = offline(n), all = [...o.line, ...(net ? await online(o) : [])]; console.log(`\n${n}  ${o.r.what}`);
    for (const [ok, t] of all) { console.log(`  ${ok === null ? 'open ' : ok ? 'ok   ' : 'WRONG'} ${t}`); bad += ok === false; open += ok === null; }
    rows.push(o);
  }
  console.log('\nNot older than the newest number inside, not younger than the last of the two signatures (UTC):');
  for (const o of rows) console.log(`  ${o.name.padEnd(9)} ${o.day}  Solana ${o.from} → ${o.to}: ${o.window.solana} s   NIST ${o.pulse} → ${o.to}: ${o.window.nist} s`);
  console.log(`\n${bad ? `${bad} WRONG` : 'nothing wrong'}, ${open} open. ${net ? '' : 'Add --net to ask NIST, Solana and Bitcoin themselves. '}A date is proved here and nothing else: nobody named above has checked or approved a text.`);
  console.log('Not checked here: the chain of the log certificate up to Sigstore. For that: gh attestation verify P15.json --repo wen-watt/wen-watt.github.io');
  process.exit(bad ? 1 : 0);
}
