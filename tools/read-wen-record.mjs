#!/usr/bin/env node
// The record of WEN: where it comes from, and what the network shows today. Read-only: no key, no wallet, no dependency.
//   node tools/read-wen-record.mjs            reads Solana mainnet and compares it with lab/code/qws/wen-record.json; one difference ends with 1
//   node tools/read-wen-record.mjs --write    writes the record
// The steps never change: they are finished transactions. What can change is the part "now".
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
const OUT = new URL('../lab/code/qws/wen-record.json', import.meta.url), RPC = process.env.RPC_URL || 'https://api.mainnet-beta.solana.com';
export const WEN = 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk', NFT = 'FumKKEEuQj8ZHqJi7Pj7uVCmjpGN5iv4nZdEeqPTuRM1', HOLDER = 'Hd7tQ6JUPaKPid8tiqyhLfWEaivRnf7YJDyMi4abmsvx', ACCOUNT = 'B4mrcqzQoScTXHBVkhV1mDbWA4SUpL1XerBUyqVQAbCg';
const STEPS = [
  ['nft', '4TtELu6862SNqxSeLecfNUwqSxA1AZ9E3JA4QUpjT6ZzqVvCxd8L3HUb1XRkXRjj5UCt7Rx4nBYZj5n9t4ratzK5', 'The poem becomes an NFT: Token-2022, one unit, its mint key given up in the same transaction'],
  ['deposit', '2qsonpP4w9x9sndXEL7BNuL5P3jrQdshRCTtJP2pUWRJUN4xVLTeEB2TJSNUKB5q7e4Wmk2thjHkxJQ54trYkf65', 'The NFT goes into an account of a program. The transaction names both, the NFT and WEN'],
  ['mint', '4CStqeaN7N7dtfiTpMH9Q1eNjA93hTGQSvXDZKC4yTV5K4p7K5RWFvZaHJgutBuNphpkMUJdWcQQXmyANhxXKm2F', 'The mint of WEN is created: SPL Token, 5 decimals, no freeze key'],
  ['supply', '43PwSftLt6M24pLozkJfYsEN48F9X1kV4vG2Htw1RurFocEhAH2tmqRXsQQrFu9RPp1xfq65SFcTbNiQPYC4rk7p', 'One transaction makes the whole supply and gives up the mint key for good'],
  ['burn', '5RYZKA3SfpDh7oboumkY6fpms7AdmHiqwxEc3nbTdHxoNxZYPPuHYyhx7wL6WunmXBpZfMA4r5ZWJtq3XdJdN6Yg', 'After the claim has closed, the part that nobody claimed is burned'],
];
const SAID = [
  { who: '@weremeow', post: '1738590330805719289', what: 'publishes the poem "A Love Letter to Wen Bros"' },
  { who: '@weremeow', post: '1750539400076021972', what: 'introduces WEN: he donated the poem to the team of @OvolsNFT and made it into his first NFT with them; version 0.0 of WNS; one NFT in a trillion pieces' },
  { who: '@JupiterExchange', post: '1750592681598947483', what: 'announces the launch: managed by @OvolsNFT, based on the poem of @weremeow, 70 % of the supply set aside for claiming' },
  { who: '@TheSwervor', post: '1750655933045187064', what: 'for the makers: each WEN stands for proportional ownership of the poem' },
  { who: '@wenwencoin', post: '1752008920942428451', what: 'reports the burn transaction' },
];
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), iso = (s) => new Date(s * 1000).toISOString();
/** The time inside the number of a post on X: 41 bits of milliseconds since November 4, 2010. */
export const timeOfPost = (id) => new Date(Number((BigInt(id) >> 22n) + 1288834974657n)).toISOString();
async function rpc(method, params, n = 0) {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }).catch(() => ({ status: 599 }));
  const j = r.status === 200 ? await r.json() : null;
  if (!j || j.error) { if (n > 10) throw new Error(`${method}: ${r.status} ${JSON.stringify(j?.error ?? '')}`); await wait(1500 * (n + 1)); return rpc(method, params, n + 1); }
  return j.result;
}
const all = (t) => [...t.transaction.message.instructions, ...(t.meta?.innerInstructions || []).flatMap((x) => x.instructions)];
async function steps() {
  const out = [];
  for (const [id, signature, what] of STEPS) {
    const t = await rpc('getTransaction', [signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'finalized' }]); if (!t || t.meta.err) throw new Error(`${id}: the transaction is not served, or it failed`);
    const keys = t.transaction.message.accountKeys.map((k) => k.pubkey), p = all(t).filter((i) => i.parsed?.type).map((i) => ({ type: i.parsed.type, ...i.parsed.info })), of = (ty, f = () => true) => p.find((x) => x.type === ty && f(x));
    const facts = { names: [NFT, WEN].filter((k) => keys.includes(k)), instructions: (t.meta.logMessages || []).map((l) => l.match(/^Program log: Instruction: (\w+)$/)?.[1]).filter((x) => /Wenft|CreateMintAccount/.test(x || '')), signer: keys[0] };
    if (id === 'nft') { const m = of('initializeTokenMetadata'), k = of('mintTo'), a = of('setAuthority'); Object.assign(facts, { name: m.name, symbol: m.symbol, decimals: of('initializeMint2').decimals, made: k.amount, mintAuthorityAfter: a.newAuthority ?? null }); }
    if (id === 'deposit') { const k = of('transferChecked', (x) => x.mint === NFT); Object.assign(facts, { moved: k.tokenAmount.amount, into: k.destination, heldBy: of('initializeAccount3').owner }); }
    if (id === 'mint') { const k = of('initializeMint', (x) => x.mint === WEN); Object.assign(facts, { decimals: k.decimals, mintAuthority: k.mintAuthority, freezeAuthority: k.freezeAuthority ?? null }); }
    if (id === 'supply') { const k = of('mintTo', (x) => x.mint === WEN), a = of('setAuthority', (x) => x.mint === WEN); Object.assign(facts, { made: k.amount, by: k.mintAuthority, authorityType: a.authorityType, mintAuthorityAfter: a.newAuthority ?? null }); }
    if (id === 'burn') { const k = p.find((x) => /^burn/.test(x.type) && x.mint === WEN); Object.assign(facts, { burned: k.tokenAmount?.amount ?? k.amount }); }
    out.push({ id, what, slot: t.slot, time: iso(t.blockTime), signature, ...facts }); await wait(200);
  }
  const one = new Set(out.slice(0, 4).map((s) => s.signer)).size === 1; for (const s of out) delete s.signer;           // one signer in the four transactions of January 23; an address is not an author, so it is not named here
  return { oneSigner: one, steps: out };
}
async function today() {
  const get = async (k) => rpc('getAccountInfo', [k, { encoding: 'jsonParsed', commitment: 'finalized' }]), w = await get(WEN), n = await get(NFT), a = await get(ACCOUNT), i = w.value.data.parsed.info, j = n.value.data.parsed.info, h = a.value.data.parsed.info;
  const moves = await rpc('getSignaturesForAddress', [ACCOUNT, { limit: 1000, commitment: 'finalized' }]), time = await rpc('getBlockTime', [w.context.slot]).catch(() => null);
  return { slot: w.context.slot, time: time ? iso(time) : new Date().toISOString(), wen: { program: w.value.owner, supply: i.supply, decimals: i.decimals, mintAuthority: i.mintAuthority, freezeAuthority: i.freezeAuthority },
    nft: { supply: j.supply, mintAuthority: j.mintAuthority, name: j.extensions.find((x) => x.extension === 'tokenMetadata')?.state.name, inAccount: ACCOUNT, heldBy: h.owner, amount: h.tokenAmount.amount, transactionsOfTheAccount: moves.length } };
}
export const fmt = (units, d = 5) => { const s = String(units).padStart(d + 1, '0'); return `${BigInt(s.slice(0, -d)).toLocaleString('en-US')}${/^0*$/.test(s.slice(-d)) ? '' : '.' + s.slice(-d)}`; };
/** What must hold today, whatever the day: each line is a rule, not a number that may move. */
export function differences(record, s, now) {
  const bad = [], same = (x, y, what) => { if (JSON.stringify(x) !== JSON.stringify(y)) bad.push(`${what}: ${JSON.stringify(y)}, in the record ${JSON.stringify(x)}`); };
  same(record.oneSigner, s.oneSigner, 'one signer'); same(record.steps, s.steps, 'the steps of January 2024');
  same(null, now.wen.mintAuthority, 'mint key of WEN'); same(null, now.wen.freezeAuthority, 'freeze key of WEN'); same('1', now.nft.supply, 'supply of the NFT'); same(null, now.nft.mintAuthority, 'mint key of the NFT');
  if (BigInt(now.wen.supply) > BigInt(record.now.wen.supply)) bad.push('the supply of WEN has grown');
  same(record.now.nft.heldBy, now.nft.heldBy, 'the NFT is held by'); same('1', now.nft.amount, 'the NFT in its account'); return bad;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const s = await steps(), now = await today(), made = BigInt(s.steps.find((x) => x.id === 'supply').made), gone = (made - BigInt(now.wen.supply)).toString();
  if (process.argv.includes('--write')) {
    writeFileSync(OUT, JSON.stringify({ format: 'WEN/record/v0', network: 'solana:mainnet', readOnly: true, mints: { wen: WEN, nft: NFT }, said: SAID.map((x) => ({ who: x.who, time: timeOfPost(x.post), post: `https://x.com/${x.who.slice(1)}/status/${x.post}`, what: x.what })), saidIs: 'the words of others, retold; the time is read from the number of the post', ...s, now, gone, run: process.env.GITHUB_RUN_ID ? `https://github.com/wen-watt/wen-watt.github.io/actions/runs/${process.env.GITHUB_RUN_ID}` : null }, null, 1) + '\n');
    console.log(readFileSync(OUT, 'utf8')); process.exit(0);
  }
  const record = JSON.parse(readFileSync(OUT)), bad = differences(record, s, now);
  const text = [`Read at slot ${now.slot} (finalized), ${now.time}`, ...s.steps.map((x) => `${x.time}  slot ${x.slot}  ${x.what}`), `WEN today: ${fmt(now.wen.supply)} of ${fmt(made)}; ${fmt(gone)} no longer exist; mint key ${now.wen.mintAuthority ?? 'none'}, freeze key ${now.wen.freezeAuthority ?? 'none'}`, `The NFT of the poem: ${now.nft.supply} unit, held by the program since January 23, 2024, transactions of its account: ${now.nft.transactionsOfTheAccount}`, bad.length ? `DIFFERS:\n${bad.join('\n')}` : 'equal to the record'].join('\n');
  console.log(text); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## The record of WEN\n\n\`\`\`\n${text}\n\`\`\`\n`);
  process.exit(bad.length ? 1 : 0);
}
