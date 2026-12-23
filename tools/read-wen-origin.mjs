#!/usr/bin/env node
// Follows the large amounts of WEN from the account that received the whole supply, up to January 31, 2024, and shows where the total fell. Read-only.
const MINT = 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk', START = '3qsDD3wGK428oCyoQ69cJ95m7w445JNQqHCreMit4Tw9', RPC = 'https://api.mainnet-beta.solana.com', BIG = 10n ** 15n;
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), iso = (s) => new Date(s * 1000).toISOString();
async function rpc(method, params, n = 0) {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }).catch(() => ({ status: 599 }));
  const j = r.status === 200 ? await r.json() : null; if (!j || j.error) { if (n > 10) throw new Error(`${method}: ${r.status} ${JSON.stringify(j?.error ?? '')}`); await wait(1500 * (n + 1)); return rpc(method, params, n + 1); } return j.result;
}
const tx = (s) => rpc('getTransaction', [s, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'finalized' }]);
const anchor = async (slot) => { for (let s = slot; ; s++) { const b = await rpc('getBlock', [s, { transactionDetails: 'signatures', rewards: false, maxSupportedTransactionVersion: 0, commitment: 'finalized' }], 8).catch(() => null); if (b?.signatures?.length) return { slot: s, time: iso(b.blockTime), signature: b.signatures[0] }; } };
const END = await anchor(245_250_000); console.log('until', JSON.stringify(END));
const seen = new Set(), queue = [[START, 0]], done = new Set();
while (queue.length) {
  const [acc, depth] = queue.shift(); if (seen.has(acc) || depth > 6) continue; seen.add(acc);
  const sigs = []; let before = END.signature, full = false; for (let k = 0; k < 4; k++) { const p = await rpc('getSignaturesForAddress', [acc, { before, limit: 1000 }]); sigs.push(...p); if (p.length < 1000) { full = true; break; } before = p.at(-1).signature; }
  const ok = sigs.filter((s) => !s.err), take = ok.length > 260 ? [...ok.slice(0, 200), ...ok.slice(-60)] : ok; console.log(`\n${acc} depth ${depth}: ${sigs.length} signatures${full ? ', whole history' : ''}, ${ok.length} without error, reading ${take.length}`);
  for (let i = 0; i < take.length; i += 4) {
    for (const [s, t] of await Promise.all(take.slice(i, i + 4).map((s) => tx(s.signature).then((t) => [s, t])))) {
      if (!t || done.has(s.signature)) continue; const keys = t.transaction.message.accountKeys.map((k) => k.pubkey), d = new Map();
      for (const [list, sign] of [[t.meta.preTokenBalances || [], -1n], [t.meta.postTokenBalances || [], 1n]]) for (const b of list) if (b.mint === MINT) { const k = keys[b.accountIndex], o = d.get(k) || { x: 0n, owner: b.owner }; o.x += sign * BigInt(b.uiTokenAmount.amount); d.set(k, o); }
      const big = [...d].filter(([, o]) => o.x > BIG || o.x < -BIG); if (!big.length) continue; done.add(s.signature); const sum = [...d.values()].reduce((a, o) => a + o.x, 0n);
      console.log('  ', iso(t.blockTime), t.slot, s.signature, sum ? `TOTAL CHANGES BY ${sum}` : ''); for (const [k, o] of big) { console.log('      ', k, o.x.toString(), 'owner', o.owner); if (o.x > 0n) queue.push([k, depth + 1]); }
      if (sum < 0n) for (const i of [...t.transaction.message.instructions, ...(t.meta.innerInstructions || []).flatMap((x) => x.instructions)]) if (/^burn/.test(i.parsed?.type || '')) console.log('       BURN', JSON.stringify(i.parsed));
    }
    await wait(300);
  }
}
