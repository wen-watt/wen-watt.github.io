#!/usr/bin/env node
// First look, read-only: the two transactions of January 23, 2024 in full, and the burn after the claim of January 29, 2024.
const MINT = 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk', RPC = process.env.RPC_URL || 'https://api.mainnet-beta.solana.com';
const TWO = ['4CStqeaN7N7dtfiTpMH9Q1eNjA93hTGQSvXDZKC4yTV5K4p7K5RWFvZaHJgutBuNphpkMUJdWcQQXmyANhxXKm2F', '43PwSftLt6M24pLozkJfYsEN48F9X1kV4vG2Htw1RurFocEhAH2tmqRXsQQrFu9RPp1xfq65SFcTbNiQPYC4rk7p'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), iso = (s) => new Date(s * 1000).toISOString();
async function rpc(method, params, n = 0) {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }).catch(() => ({ status: 599 }));
  if (r.status !== 200) { if (n > 12) throw new Error(`${method}: ${r.status}`); await wait(1500 * (n + 1)); return rpc(method, params, n + 1); }
  const j = await r.json(); if (j.error) { if (n > 12 || ![429, -32005, -32004, -32019].includes(j.error.code)) throw new Error(`${method}: ${JSON.stringify(j.error)}`); await wait(2000 * (n + 1)); return rpc(method, params, n + 1); }
  return j.result;
}
const tx = (s) => rpc('getTransaction', [s, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'finalized' }]);
const all = (t) => [...t.transaction.message.instructions, ...(t.meta?.innerInstructions || []).flatMap((x) => x.instructions)];
for (const s of TWO) {
  const t = await tx(s); console.log('\n=== ', s, t.slot, iso(t.blockTime));
  for (const a of t.transaction.message.accountKeys) console.log('acct', a.pubkey, a.signer ? 'signer' : '', a.writable ? 'w' : '');
  for (const i of all(t)) console.log('ix', i.program || '', i.programId, i.parsed ? JSON.stringify(i.parsed).slice(0, 700) : `${(i.data || '').slice(0, 60)} ${(i.accounts || []).join(' ')}`);
  console.log('post', JSON.stringify((t.meta.postTokenBalances || []).map((b) => [b.mint, b.owner, b.uiTokenAmount.uiAmountString, b.programId])));
  for (const l of t.meta.logMessages || []) if (!/consumed|success/.test(l)) console.log('log', l.slice(0, 220));
}
// every other mint in those two transactions: what is it?
const seen = new Set(); for (const s of TWO) { const t = await tx(s); for (const a of t.transaction.message.accountKeys) seen.add(a.pubkey); }
for (const k of seen) { const a = (await rpc('getAccountInfo', [k, { encoding: 'jsonParsed' }]))?.value; if (a) console.log('now', k, a.owner, a.executable ? 'program' : '', a.data?.parsed ? JSON.stringify(a.data.parsed).slice(0, 1200) : `${(a.data?.[0] || '').length} b64`); await wait(200); }
console.log('supply now', JSON.stringify(await rpc('getTokenSupply', [MINT, { commitment: 'finalized' }]))); if (process.argv.includes('--two')) process.exit(0);
// the slot of a time, by halving
async function slotAt(unix) { let lo = 243547157, hi = lo + 2_000_000; const time = async (s) => { for (let k = s; k < s + 200; k++) { const b = await rpc('getBlockTime', [k]).catch(() => null); if (b) return b; } }; while (hi - lo > 40) { const m = (lo + hi) >> 1; (await time(m)) < unix ? lo = m : hi = m; await wait(80); } return hi; }
const anchor = async (slot) => { for (let s = slot; ; s++) { const b = await rpc('getBlock', [s, { transactionDetails: 'signatures', rewards: false, maxSupportedTransactionVersion: 0, commitment: 'finalized' }]).catch(() => null); if (b?.signatures?.length) return { slot: s, time: iso(b.blockTime), signature: b.signatures[0] }; } };
const T = (h) => Date.parse(`2024-01-29T${h}Z`) / 1000;
let hi = await anchor(await slotAt(T('16:45:00'))); console.log('\nfrom', JSON.stringify(hi)); let read = 0; const found = [];
for (const back of ['16:20:00', '15:50:00', '15:20:00', '15:00:00', '14:40:00']) {
  const lo = await anchor(await slotAt(T(back))); let before = hi.signature; const sigs = [];
  for (;;) { const p = await rpc('getSignaturesForAddress', [MINT, { before, until: lo.signature, limit: 1000, commitment: 'finalized' }]); sigs.push(...p); if (p.length < 1000) break; before = p.at(-1).signature; }
  const ok = sigs.filter((s) => !s.err); console.log(`back to ${lo.time}, slot ${lo.slot}: ${sigs.length} signatures, ${ok.length} without error`);
  for (let i = 0; i < ok.length; i += 4) {
    const ts = await Promise.all(ok.slice(i, i + 4).map((s) => tx(s.signature).then((t) => [s.signature, t]))); read += ts.length;
    for (const [sig, t] of ts) for (const x of t ? all(t) : []) if (/^burn/.test(x.parsed?.type || '') && x.parsed.info.mint === MINT) { const amount = x.parsed.info.amount || x.parsed.info.tokenAmount?.amount; if (BigInt(amount) > 10n ** 14n) { found.push(sig); console.log('BURN', sig, t.slot, iso(t.blockTime), JSON.stringify(x.parsed)); } }
    await wait(350);
  }
  if (found.length || read > 6000) break; hi = lo;
}
console.log('transactions read', read, 'found', found.length);
const now = await rpc('getTokenSupply', [MINT, { commitment: 'finalized' }]); console.log('supply now', JSON.stringify(now));
