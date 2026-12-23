#!/usr/bin/env node
// Reads from Solana mainnet, read-only, when the WEN mint was created and when its two authorities were removed.
// No key, no wallet, no dependency. node tools/read-wen-birth.mjs [--write]   (record: lab/code/qws/wen-birth.json)
// It reads every transaction that names the mint, from the first one on, until both authorities are gone. An authority that is gone cannot come back.
import { writeFileSync } from 'node:fs';
const MINT = 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk';
const CREATE = '4CStqeaN7N7dtfiTpMH9Q1eNjA93hTGQSvXDZKC4yTV5K4p7K5RWFvZaHJgutBuNphpkMUJdWcQQXmyANhxXKm2F';
const RPC = process.env.RPC_URL || 'https://api.mainnet-beta.solana.com';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function rpc(method, params, n = 0) {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }).catch((e) => ({ status: 599, e }));
  if (r.status !== 200) { if (n > 12) throw new Error(`${method}: ${r.status}`); await wait(2000 * (n + 1)); return rpc(method, params, n + 1); }
  const j = await r.json(); if (j.error) { if (n > 12 || ![429, -32005, -32004, -32019].includes(j.error.code)) throw new Error(`${method}: ${JSON.stringify(j.error)}`); await wait(3000 * (n + 1)); return rpc(method, params, n + 1); }
  return j.result;
}
const tx = (s) => rpc('getTransaction', [s, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'finalized' }]);
const all = (t) => [...t.transaction.message.instructions, ...(t.meta?.innerInstructions || []).flatMap((x) => x.instructions)];
const iso = (s) => new Date(s * 1000).toISOString();
const birth = await tx(CREATE);
if (!birth) throw new Error('the creating transaction is not served by this RPC');
const about = (t) => all(t).filter((i) => i.parsed && i.parsed.info && (i.parsed.info.mint === MINT || i.parsed.info.account === MINT || i.parsed.info.newAccount === MINT)).map((i) => ({ type: i.parsed.type, ...i.parsed.info }));
console.log('create', birth.slot, iso(birth.blockTime), JSON.stringify(about(birth)));
// Windows forward from the birth: every signature that names the mint between two blocks, oldest first, until both authorities are gone.
const anchor = async (slot) => { for (let s = slot; ; s++) { const b = await rpc('getBlock', [s, { transactionDetails: 'signatures', rewards: false, maxSupportedTransactionVersion: 0, commitment: 'finalized' }]).catch(() => null); if (b?.signatures?.length) return { slot: s, time: iso(b.blockTime), signature: b.signatures[0] }; } };
const auth = { mintTokens: 'unknown', freezeAccount: 'unknown' }, steps = []; let read = 0, failed = 0, oldestIsCreate = false, until, last;
const windows = [1_000, 5_000, 20_000, 60_000, 120_000, 200_000, 300_000, 400_000, 500_000, 560_000, 600_000, 640_000];
look: for (const [w, offset] of windows.entries()) {
  const a = await anchor(birth.slot + offset); let before = a.signature; const sigs = [];
  for (;;) {
    const p = await rpc('getSignaturesForAddress', [MINT, { before, ...(until ? { until } : {}), limit: 1000, commitment: 'finalized' }]);
    sigs.push(...p); if (p.length < 1000) break; before = p.at(-1).signature; await wait(150);
  }
  if (w === 0) { oldestIsCreate = sigs.at(-1)?.signature === CREATE; console.log('the oldest signature of the address is the creating one:', oldestIsCreate); }
  console.log(`up to slot ${a.slot}, ${a.time}: ${sigs.length} signatures`); read += sigs.length; until = a.signature; last = a;
  for (const s of sigs.reverse()) {
    if (s.err) { failed++; continue; }
    const t = await tx(s.signature); if (!t) { steps.push({ missing: s.signature, slot: s.slot }); continue; }
    const at = { slot: t.slot, time: iso(t.blockTime), signature: s.signature };
    for (const i of about(t)) {
      if (/^initializeMint2?$/.test(i.type)) { auth.mintTokens = i.mintAuthority ?? null; auth.freezeAccount = i.freezeAuthority ?? null; steps.push({ what: i.type, ...at, decimals: i.decimals, mintAuthority: i.mintAuthority ?? null, freezeAuthority: i.freezeAuthority ?? null }); }
      else if (/^mintTo/.test(i.type)) steps.push({ what: i.type, ...at, amount: i.amount || i.tokenAmount?.amount });
      else if (i.type === 'setAuthority') { auth[i.authorityType] = i.newAuthority ?? null; steps.push({ what: 'setAuthority', ...at, authorityType: i.authorityType, newAuthority: i.newAuthority ?? null }); }
    }
    if (auth.mintTokens === null && auth.freezeAccount === null) { console.log('both authorities are gone'); break look; }
    await wait(120);
  }
}
for (const s of steps) console.log(JSON.stringify(s));
console.log('authorities after the last step', JSON.stringify(auth));
if (process.argv.includes('--write')) writeFileSync(new URL('../lab/code/qws/wen-birth.json', import.meta.url), JSON.stringify({ mint: MINT, network: 'solana:mainnet', readOnly: true, read: new Date().toISOString(), oldestIsCreate, signaturesRead: read, failedTransactions: failed, upTo: last, steps, authorities: auth }, null, 1) + '\n');
