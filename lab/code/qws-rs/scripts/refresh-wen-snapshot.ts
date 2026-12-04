// QWS: refresh the dated snapshot of the WEN mint from mainnet, read-only.
//
//   cd lab/code && npx tsx qws-rs/scripts/refresh-wen-snapshot.ts          # read, check, save to history
//   cd lab/code && npx tsx qws-rs/scripts/refresh-wen-snapshot.ts --pin    # ...and make it the pinned snapshot
//
// One getAccountInfo call (finalized). The slot is taken from the same response (context.slot), so the
// bytes and the slot always belong together. No keys, no signing, nothing is sent.
// A new reading is saved only if the facts still hold; it is pinned only if, compared with the pinned
// snapshot, every byte except supply is unchanged and supply did not go up. Old snapshots are never
// overwritten: each one stays in tests-svm/snapshots/ under its slot.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const MINT = 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk';
const TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const RPC = process.env.SOLANA_RPC ?? 'https://api.mainnet-beta.solana.com';
const dir = new URL('../tests-svm/', import.meta.url);
const PINNED = new URL('wen-mint-snapshot.json', dir);
const HISTORY = new URL('snapshots/', dir);
const pin = process.argv.includes('--pin');

type Snap = { mint: string; slot: number; owner: string; lamports: string | null; base64: string; source?: string; notes?: string };

function facts(d: Buffer, owner: string): string[] {
  const bad: string[] = [];
  if (d.length !== 82) bad.push(`length ${d.length}, expected 82`);
  if (owner !== TOKEN) bad.push(`owner ${owner}, expected the SPL Token program`);
  if (d.length === 82) {
    if (d.readUInt32LE(0) !== 0) bad.push('a mint authority is set');
    if (d.readUInt32LE(46) !== 0) bad.push('a freeze authority is set');
    if (d[45] !== 1) bad.push('not initialized');
    if (d[44] !== 5) bad.push(`decimals ${d[44]}, expected 5`);
  }
  return bad;
}

async function main() {
  const res = await fetch(RPC, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getAccountInfo', params: [MINT, { encoding: 'base64', commitment: 'finalized' }] }),
  });
  const j = await res.json() as { result?: { context: { slot: number }; value: { data: [string, string]; owner: string; lamports: number } | null } };
  if (!j.result?.value) throw new Error('no account returned: check SOLANA_RPC');
  const { context: { slot }, value } = j.result;
  const d = Buffer.from(value.data[0], 'base64');
  const supply = d.readBigUInt64LE(36);
  console.log(`read: slot ${slot}, owner ${value.owner}, ${d.length} bytes, supply ${supply}, lamports ${value.lamports}`);

  const bad = facts(d, value.owner);
  if (bad.length) { console.error(`STOP: the facts do not hold: ${bad.join('; ')}. Nothing saved.`); process.exit(2); }
  console.log('facts: no mint authority, no freeze authority, SPL Token, initialized, decimals 5');

  const snap: Snap = {
    mint: MINT, slot, owner: value.owner, lamports: String(value.lamports), base64: d.toString('base64'),
    source: `Live read-only getAccountInfo (finalized) from Solana mainnet by refresh-wen-snapshot.ts on ${new Date().toISOString().slice(0, 10)}. Slot from the same response. Copied from the chain, never typed.`,
  };
  mkdirSync(HISTORY, { recursive: true });
  const hist = new URL(`wen-mint-${slot}.json`, HISTORY);
  if (existsSync(hist)) console.log(`history: ${hist.pathname} already exists, kept as is`);
  else { writeFileSync(hist, JSON.stringify(snap, null, 2) + '\n'); console.log(`history: saved ${hist.pathname}`); }

  if (existsSync(PINNED)) {
    const old = JSON.parse(readFileSync(PINNED, 'utf8')) as Snap;
    const o = Buffer.from(old.base64, 'base64');
    const changed = [...d.keys()].filter((i) => (i < 36 || i >= 44) && d[i] !== o[i]);
    const oldSupply = o.readBigUInt64LE(36);
    console.log(`since pinned slot ${old.slot}: supply ${oldSupply} -> ${supply} (${supply <= oldSupply ? `burned ${oldSupply - supply}` : 'WENT UP'}), other bytes changed: ${changed.length}`);
    if (changed.length || supply > oldSupply) {
      console.error('STOP: something other than a burn changed. Not pinned; compare the two files by hand.'); process.exit(3);
    }
    if (pin) {
      const keep = new URL(`wen-mint-${old.slot}.json`, HISTORY);   // the old pinned one goes to history first
      if (!existsSync(keep)) writeFileSync(keep, JSON.stringify(old, null, 2) + '\n');
    }
  }
  if (pin) { writeFileSync(PINNED, JSON.stringify(snap, null, 2) + '\n'); console.log(`pinned: tests-svm/wen-mint-snapshot.json is now slot ${slot}. Rerun the checks; then update the page (npm run test:claims will say what is stale).`); }
  else console.log('not pinned (add --pin to replace the pinned snapshot).');
}

main().catch((e) => { console.error(`error: ${e.message}`); process.exit(1); });
