#!/usr/bin/env node
// The keys behind nine tokens, read from Solana mainnet: who can still act on the token, what kind of key that is, and who can change the programs under it.
//   node tools/compare/read-tokens.mjs            prints the record
//   node tools/compare/read-tokens.mjs --write    writes tools/compare/tokens-record.json
// Read-only: getAccountInfo and nothing else. No key, no wallet, no dependency. It says what is there; it does not judge. Apache-2.0.
import { writeFileSync } from 'node:fs';
const RPC = process.env.RPC_URL || 'https://api.mainnet-beta.solana.com', OUT = new URL('./tokens-record.json', import.meta.url);
export const TOKENS = { WEN: 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk', BONK: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', JUP: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', WIF: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm', POPCAT: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr', MEW: 'MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5', USDC: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', PYUSD: '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo', JitoSOL: 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn' };
export const PROGRAMS = { 'SPL Token': 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'Token-2022': 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb', WNS: 'wns1gDLt8fgLcGhWi5MqAqgXpwEP1JftKE9eZnXS1HM', 'WNS royalties': 'diste3nXmK7ddDTs1zb6uday6j4etCa9RChD8fJ1xay' };
const A = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', P = 2n ** 255n - 19n, D = 37095705934669439343138083508754565189542113879843219016388785533085940283555n;
export function bytes(s) { let n = 0n; for (const c of s) n = n * 58n + BigInt(A.indexOf(c)); const o = []; for (; n > 0n; n >>= 8n) o.unshift(Number(n & 255n)); for (const c of s) { if (c !== '1') break; o.unshift(0); } return o; }
export function text(b) { let n = 0n, o = ''; for (const x of b) n = n * 256n + BigInt(x); for (; n > 0n; n /= 58n) o = A[Number(n % 58n)] + o; for (const x of b) { if (x) break; o = '1' + o; } return o; }
const pow = (b, e) => { let r = 1n; for (b %= P; e > 0n; e >>= 1n, b = b * b % P) if (e & 1n) r = r * b % P; return r; };
/** Is the address a point of the curve? If so, one Ed25519 key can sign for it. If not, only a program can. */
export function onCurve(addr) { const b = bytes(addr); if (b.length !== 32) return false; let y = 0n; for (let i = 31; i >= 0; i--) y = y * 256n + BigInt(i === 31 ? b[i] & 127 : b[i]); if (y >= P) return false; const u = (y * y - 1n + P) % P, v = (D * y % P * y + 1n) % P, w = u * pow(v, P - 2n) % P; return w === 0n || pow(w, (P - 1n) / 2n) === 1n; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let slot = 0;
async function info(k, opt = {}, n = 0) {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getAccountInfo', params: [k, { encoding: 'jsonParsed', commitment: 'finalized', ...opt }] }) }).catch(() => ({ status: 599 }));
  const j = r.status === 200 ? await r.json() : null; if (!j || j.error) { if (n > 10) throw new Error(`${k}: ${r.status}`); await wait(1500 * (n + 1)); return info(k, opt, n + 1); }
  slot = Math.max(slot, j.result.context.slot); await wait(150); return j.result.value;
}
const SYS = '11111111111111111111111111111111', seen = {};
async function kind(k) {
  if (!k) return null; if (seen[k]) return seen[k]; const v = await info(k), own = v?.owner ?? null, multi = v?.data?.parsed?.type === 'multisig';
  return (seen[k] = { address: k, kind: multi ? 'multisig of the token program' : onCurve(k) ? 'Ed25519 key' : 'address of a program', ...(multi ? { needs: `${v.data.parsed.info.numRequiredSigners} of ${v.data.parsed.info.numValidSigners}` } : {}), ...(own && own !== SYS && !multi ? { heldBy: own } : {}) });
}
export async function program(k) {
  const v = await info(k); if (!v?.executable) return { address: k, executable: false };
  if (v.owner !== 'BPFLoaderUpgradeab1e11111111111111111111111') return { address: k, executable: true, loader: v.owner, upgradeKey: null, why: 'this loader cannot replace a program' };
  const d = await info(v.data.parsed.info.programData, { encoding: 'base64', dataSlice: { offset: 0, length: 45 } }), b = Buffer.from(d.data[0], 'base64');
  return { address: k, executable: true, loader: v.owner, changedInSlot: Number(b.readBigUInt64LE(4)), upgradeKey: b[12] ? await kind(text(b.subarray(13, 45))) : null };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const tokens = {}, programs = {};
  for (const [n, k] of Object.entries(PROGRAMS)) programs[n] = await program(k);
  for (const [n, k] of Object.entries(TOKENS)) {
    const v = await info(k), i = v.data.parsed.info, x = Object.fromEntries((i.extensions || []).map((e) => [e.extension, e.state])), keys = {};
    const add = async (name, key) => { if (key) keys[name] = await kind(key); };
    await add('mint', i.mintAuthority); await add('freeze', i.freezeAuthority); await add('permanent delegate', x.permanentDelegate?.delegate); await add('transfer fee', x.transferFeeConfig?.transferFeeConfigAuthority);
    await add('transfer hook', x.transferHook?.authority); await add('close', x.mintCloseAuthority?.closeAuthority); await add('pause', x.pausableConfig?.authority); await add('metadata', x.tokenMetadata?.updateAuthority);
    tokens[n] = { mint: k, program: Object.keys(PROGRAMS).find((p) => PROGRAMS[p] === v.owner), decimals: i.decimals, extensions: Object.keys(x), keys, ...(x.transferHook?.programId ? { hook: await program(x.transferHook.programId) } : {}) };
  }
  const out = JSON.stringify({ format: 'WEN/compare-keys/v0', network: 'solana:mainnet', readOnly: true, method: 'getAccountInfo', slot, time: new Date().toISOString(), run: process.env.GITHUB_RUN_ID ? `https://github.com/wen-watt/wen-watt.github.io/actions/runs/${process.env.GITHUB_RUN_ID}` : null, programs, tokens }, null, 1);
  if (process.argv.includes('--write')) writeFileSync(OUT, out + '\n'); console.log(out);
}
