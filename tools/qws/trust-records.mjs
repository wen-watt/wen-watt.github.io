#!/usr/bin/env node
// The records of lab/code/qws/adoption as data for qws/trust/: computed by the same code that checks them (verify.mjs, without the network).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { RECORDS, offline, log } from '../../lab/code/qws/adoption/verify.mjs';
const dir = new URL('../../lab/code/qws/adoption/', import.meta.url);
const out = RECORDS.map((name) => {
  const bytes = readFileSync(new URL(`${name}.json`, dir)), d = createHash('sha256').update(bytes).digest(), o = offline(name), r = o.r, v = r.notBefore, g = log(name, d);
  return {
    name, kind: r.document ? 'document' : 'decision', what: r.what, sha256: d.toString('hex'), day: v.solana.time.slice(0, 10),
    nist: { pulse: v.nist.pulse, time: o.pulse }, solana: { slot: v.solana.slot, time: o.from }, bitcoinBefore: v.bitcoin.height,
    signed: o.to, log: { index: g.index, time: g.time.toISOString().slice(11, 19) }, blocks: o.blocks.map((b) => b.height),
    window: o.window, ok: o.line.every(([ok]) => ok !== false),
  };
});
console.log(JSON.stringify(out));
