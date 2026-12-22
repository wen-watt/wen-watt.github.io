// What devnet itself says about version 2 (QWS-007): is the program there, does it have no upgrade key, are its bytes
// the ones of the build, and which transactions name it. Reads only: no key, no wallet, no transaction.
//   node qws-rs/devnet/on-chain.mjs           prints it, and fails if the key or the bytes are not as recorded
//   node qws-rs/devnet/on-chain.mjs write     also writes sealed-on-chain.json
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const RPC = 'https://api.devnet.solana.com', PROGRAM = 'Hbbwe9sVaBj2XFKz3S6GBXme7CPZadNKi4ruuJ557Us3';
const BUILD = '64facbc8395e5dc03595bcd9fca00d559b9744aaa649ce3b3b1b1afe484956e2'; // release qws-sealed-devnet
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function rpc(method, params = []) {
  for (let i = 0; ; i++) try {
    const r = await (await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json();
    if (r.error) throw new Error(JSON.stringify(r.error));
    return r.result;
  } catch (e) { if (i === 6) throw e; await sleep(2000 * (i + 1)); }
}
const A = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const b58 = (b) => { let n = BigInt('0x' + Buffer.from(b).toString('hex')), s = ''; while (n) { s = A[Number(n % 58n)] + s; n /= 58n; } for (const x of b) { if (x) break; s = '1' + s; } return s; };
const data = async (a) => Buffer.from((await rpc('getAccountInfo', [a, { encoding: 'base64' }])).value.data[0], 'base64');

const genesis = await rpc('getGenesisHash');
if (!genesis.startsWith('EtWTRABZaYq6iMfeYKouRu166VU2xqa1')) throw new Error('not devnet');
const programData = b58((await data(PROGRAM)).subarray(4, 36)), d = await data(programData);
let end = d.length; while (end > 45 && d[end - 1] === 0) end--; // the hash that solana-verify prints: without the zeros at the end
const out = { program: PROGRAM, network: 'solana:devnet', genesis, read: new Date().toISOString(), programData, slot: Number(d.readBigUInt64LE(4)),
  authority: d[12] ? b58(d.subarray(13, 45)) : 'none', bytes: end - 45, sha256: createHash('sha256').update(d.subarray(45, end)).digest('hex') };
const all = []; for (let before; ;) { const s = await rpc('getSignaturesForAddress', [PROGRAM, { limit: 1000, ...(before && { before }) }]); all.push(...s); if (s.length < 1000) break; before = s.at(-1).signature; }
const code = (e) => { const c = e?.InstructionError?.[1]?.Custom; return e ? (c === undefined ? JSON.stringify(e) : `0x${c.toString(16)}`) : 'ok'; };
out.transactions = all.reverse().map((s) => [s.signature, s.slot, code(s.err)]);
out.refused = {}; for (const [, , c] of out.transactions) if (c !== 'ok') out.refused[c] = (out.refused[c] ?? 0) + 1;
const n = Object.values(out.refused).reduce((a, b) => a + b, 0);
console.log(`${PROGRAM}\n  authority ${out.authority}, ${out.bytes} bytes, sha256 ${out.sha256} ${out.sha256 === BUILD ? '= the build' : 'OTHER BYTES'}\n  ${out.transactions.length} transactions name it, ${n} of them refused: ${JSON.stringify(out.refused)}`);
if (process.argv[2] === 'write') { writeFileSync(new URL('./sealed-on-chain.json', import.meta.url), JSON.stringify(out, null, 1).replace(/\[\n\s+("[^"]+"),\n\s+(\d+),\n\s+("[^"]+")\n\s+\]/g, '[$1, $2, $3]') + '\n'); console.log('wrote sealed-on-chain.json'); }
process.exit(out.authority === 'none' && out.sha256 === BUILD ? 0 : 1);
