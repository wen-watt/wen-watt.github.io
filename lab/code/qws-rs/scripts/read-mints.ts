// QWS · read four mints, read-only: the presence block of lab/qws.html#pbqp2-batch-world.
//   cd lab/code && npx tsx qws-rs/scripts/read-mints.ts
// One getAccountInfo call per mint (finalized, base64). No keys, no signing, nothing is sent.
// It prints what the chain says, the same three facts for every token, and judges none of them:
// the program that owns the mint, whether a mint authority is set, whether a freeze authority is set.
// Writes qws-rs/tests-svm/mints-read.json with the slot of each reading.
import { writeFileSync } from 'node:fs';

const RPC = process.env.SOLANA_RPC ?? 'https://api.mainnet-beta.solana.com';
const MINTS: Record<string, string> = {
  WEN: 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk',
  BONK: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  POPCAT: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr',
  WIF: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
};
const PROGRAMS: Record<string, string> = { TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA: 'SPL Token (original)', TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb: 'Token-2022' };

async function read(mint: string) {
  const res = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getAccountInfo', params: [mint, { encoding: 'base64', commitment: 'finalized' }] }) });
  const j = await res.json();
  const v = j.result?.value;
  if (!v) throw new Error(`${mint}: no account (${JSON.stringify(j.error ?? j)})`);
  const d = Buffer.from(v.data[0], 'base64');
  return {
    mint, slot: j.result.context.slot, owner: v.owner, program: PROGRAMS[v.owner] ?? 'other program', bytes: d.length,
    mintAuthority: d.readUInt32LE(0) === 0 ? null : 'set', freezeAuthority: d.readUInt32LE(46) === 0 ? null : 'set', decimals: d[44],
  };
}

const rows: Record<string, unknown>[] = [];
for (const [name, mint] of Object.entries(MINTS)) {
  const r = await read(mint);
  rows.push({ name, ...r });
  console.log(`${name.padEnd(7)} ${r.program.padEnd(21)} bytes ${r.bytes}  mint authority: ${r.mintAuthority ?? 'none'}  freeze authority: ${r.freezeAuthority ?? 'none'}  slot ${r.slot}`);
}
writeFileSync(new URL('../tests-svm/mints-read.json', import.meta.url), JSON.stringify({ date: new Date().toISOString().slice(0, 10), rpc: RPC.replace(/\?.*$/, ''), rows }, null, 2) + '\n');
console.log('\nSaved: qws-rs/tests-svm/mints-read.json (read-only, no judgement: the same three facts for every token)');
