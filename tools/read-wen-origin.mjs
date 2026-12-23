#!/usr/bin/env node
// Second look, read-only: what the authority of the mint holds, the metadata of WEN, and the first steps of the program that made the fractions.
const MINT = 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk', PDA = 'Hd7tQ6JUPaKPid8tiqyhLfWEaivRnf7YJDyMi4abmsvx', FRAC = '2qGyiNeWyZxNdkvWHc2jT5qkCnYa1j1gDLSSUmyoWMh8', META = '6EkJaiTQk4NfbGjxCFx6wdRgr36KJSk6gPVNzMXBUJ2R', RPC = 'https://api.mainnet-beta.solana.com';
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), iso = (s) => new Date(s * 1000).toISOString();
async function rpc(method, params, n = 0) {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }).catch(() => ({ status: 599 }));
  if (r.status !== 200) { if (n > 12) throw new Error(`${method}: ${r.status}`); await wait(1500 * (n + 1)); return rpc(method, params, n + 1); }
  const j = await r.json(); if (j.error) { if (n > 8 || ![429, -32005, -32004, -32019].includes(j.error.code)) throw new Error(`${method}: ${JSON.stringify(j.error)}`); await wait(2000 * (n + 1)); return rpc(method, params, n + 1); }
  return j.result;
}
const tx = (s) => rpc('getTransaction', [s, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'finalized' }]);
const all = (t) => [...t.transaction.message.instructions, ...(t.meta?.innerInstructions || []).flatMap((x) => x.instructions)];
const m = Buffer.from((await rpc('getAccountInfo', [META, { encoding: 'base64' }])).value.data[0], 'base64'); console.log('metadata of WEN', JSON.stringify(m.toString('latin1').replace(/[^\x20-\x7e]+/g, '|')));
for (const programId of ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb']) {
  const r = await rpc('getTokenAccountsByOwner', [PDA, { programId }, { encoding: 'jsonParsed' }]).catch((e) => ({ value: [], e: e.message })); console.log('held by the authority', programId.slice(0, 7), r.value.length, r.e || '');
  for (const a of r.value) { const i = a.account.data.parsed.info; console.log('  ', a.pubkey, i.mint, i.tokenAmount.uiAmountString); const v = (await rpc('getAccountInfo', [i.mint, { encoding: 'jsonParsed' }]))?.value; console.log('   mint', JSON.stringify(v?.data?.parsed || v).slice(0, 1800)); }
}
for (const [name, a, max] of [['authority', PDA, 3], ['program', FRAC, 6]]) {
  const sigs = []; let before; for (let k = 0; k < max; k++) { const p = await rpc('getSignaturesForAddress', [a, { limit: 1000, ...(before ? { before } : {}) }]); sigs.push(...p); if (p.length < 1000) break; before = p.at(-1).signature; }
  console.log(`\n${name} ${a}: ${sigs.length} signatures, oldest ${iso(sigs.at(-1).blockTime)}`);
  for (const s of sigs.reverse().slice(0, 14)) {
    const t = s.err ? null : await tx(s.signature); console.log('--', s.signature, s.slot, iso(s.blockTime), s.err ? 'failed' : ''); if (!t) continue; await wait(250);
    console.log('   accts', t.transaction.message.accountKeys.map((x) => x.pubkey).join(' '));
    for (const l of t.meta.logMessages || []) if (/Instruction:/.test(l)) console.log('   ', l.slice(0, 160));
    for (const i of all(t)) if (i.parsed?.type && /mint|initialize|token|transfer|metadata/i.test(i.parsed.type)) console.log('   ix', i.program, JSON.stringify(i.parsed).slice(0, 500));
    console.log('   post', JSON.stringify((t.meta.postTokenBalances || []).map((b) => [b.mint, b.owner, b.uiTokenAmount.uiAmountString, b.programId.slice(0, 7)])));
  }
}
