#!/usr/bin/env node
// Reads from Solana mainnet, read-only, when the WEN mint was created and when its two authorities were removed.
// No key, no wallet, no dependency. node tools/read-wen-birth.mjs [--write]
// It pages the signatures of the mint account backwards from a block after the launch, so every instruction that names the mint is seen.
import { writeFileSync } from 'node:fs';
const MINT = 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk';
const CREATE = '4CStqeaN7N7dtfiTpMH9Q1eNjA93hTGQSvXDZKC4yTV5K4p7K5RWFvZaHJgutBuNphpkMUJdWcQQXmyANhxXKm2F';
const RPC = process.env.RPC_URL || 'https://api.mainnet-beta.solana.com';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function rpc(method, params, n = 0) {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }).catch((e) => ({ status: 599, e }));
  if (r.status !== 200) { if (n > 12) throw new Error(`${method}: ${r.status}`); await wait(2000 * (n + 1)); return rpc(method, params, n + 1); }
  const j = await r.json(); if (j.error) { if (n > 5 || ![429, -32005, -32004].includes(j.error.code)) throw new Error(`${method}: ${JSON.stringify(j.error)}`); await wait(3000 * (n + 1)); return rpc(method, params, n + 1); }
  return j.result;
}
const tx = (s) => rpc('getTransaction', [s, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'finalized' }]);
const all = (t) => [...t.transaction.message.instructions, ...(t.meta?.innerInstructions || []).flatMap((x) => x.instructions)];
const iso = (s) => new Date(s * 1000).toISOString();
const birth = await tx(CREATE);
if (!birth) throw new Error('the creating transaction is not served by this RPC');
const about = (t) => all(t).filter((i) => i.parsed && i.parsed.info && (i.parsed.info.mint === MINT || i.parsed.info.account === MINT || i.parsed.info.newAccount === MINT)).map((i) => ({ type: i.parsed.type, ...i.parsed.info }));
console.log('create', birth.slot, iso(birth.blockTime), JSON.stringify(about(birth)));
// a block at least N slots later, and any signature in it, as the upper end of the paging
const LAST = Number(process.env.LAST_SLOT || birth.slot + 700_000);
let block = null; for (let s = LAST; !block; s++) block = await rpc('getBlock', [s, { transactionDetails: 'signatures', rewards: false, maxSupportedTransactionVersion: 0, commitment: 'finalized' }]).catch(() => null);
console.log('paging back from', block.parentSlot + 1, iso(block.blockTime));
let before = block.signatures[0], sigs = [], pages = 0;
for (;;) {
  const p = await rpc('getSignaturesForAddress', [MINT, { before, limit: 1000, commitment: 'finalized' }]);
  sigs.push(...p); pages++; if (pages % 25 === 0) console.log(pages, sigs.length, p.length && iso(p.at(-1).blockTime));
  if (p.length < 1000) break; before = p.at(-1).signature; if (pages > 3000) break; await wait(120);
}
const oldest = sigs.at(-1);
console.log('signatures', sigs.length, 'oldest', oldest?.signature, oldest?.slot, 'is the creating one:', oldest?.signature === CREATE);
// the oldest ones, in order, until both authorities are gone
const auth = { mintTokens: 'unknown', freezeAccount: 'unknown' }, steps = [];
for (const s of sigs.toReversed()) {
  if (s.err) continue;
  const t = await tx(s.signature); if (!t) { steps.push({ signature: s.signature, missing: true }); continue; }
  for (const i of about(t)) {
    if (/^initializeMint2?$/.test(i.type)) { auth.mintTokens = i.mintAuthority ?? null; auth.freezeAccount = i.freezeAuthority ?? null; steps.push({ what: i.type, slot: t.slot, time: iso(t.blockTime), signature: s.signature, decimals: i.decimals, mintAuthority: i.mintAuthority ?? null, freezeAuthority: i.freezeAuthority ?? null }); }
    if (/^mintTo/.test(i.type)) steps.push({ what: i.type, slot: t.slot, time: iso(t.blockTime), signature: s.signature, amount: i.amount || i.tokenAmount?.amount });
    if (i.type === 'setAuthority') { auth[i.authorityType] = i.newAuthority ?? null; steps.push({ what: 'setAuthority', slot: t.slot, time: iso(t.blockTime), signature: s.signature, authorityType: i.authorityType, newAuthority: i.newAuthority ?? null }); }
  }
  if (auth.mintTokens === null && auth.freezeAccount === null) break;
  await wait(150);
}
for (const s of steps) console.log(JSON.stringify(s));
console.log('authorities after the last step', JSON.stringify(auth));
if (process.argv.includes('--write')) writeFileSync('wen-birth.json', JSON.stringify({ mint: MINT, rpc: RPC, oldestIsCreate: oldest?.signature === CREATE, signaturesRead: sigs.length, readBackFromSlot: block.parentSlot + 1, steps, auth }, null, 1) + '\n');
