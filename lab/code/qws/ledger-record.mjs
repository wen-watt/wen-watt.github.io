// QWS B2W in record-keeping: a journal that keeps its own history honest.
// Each entry is linked to the previous one by a hash (like slots in a chain), every
// entry balances (debits = credits), and an invoice is matched only by an exact memo.
import { createHash } from 'node:crypto';

const h = (s) => createHash('sha256').update(s).digest('hex');
const GENESIS = '0'.repeat(64);

export class Journal {
  constructor() { this.entries = []; }
  // lines: [{ account, debit, credit }] in integer units (BigInt)
  append({ memo, lines }) {
    const d = lines.reduce((s, l) => s + (l.debit ?? 0n), 0n);
    const c = lines.reduce((s, l) => s + (l.credit ?? 0n), 0n);
    if (d !== c) throw new Error(`entry does not balance: debit ${d} != credit ${c}`);
    if (lines.some((l) => (l.debit ?? 0n) < 0n || (l.credit ?? 0n) < 0n)) throw new Error('negative amounts are not allowed');
    const prev = this.entries.length ? this.entries.at(-1).hash : GENESIS;
    const body = JSON.stringify({ n: this.entries.length, memo, lines: lines.map((l) => [l.account, String(l.debit ?? 0n), String(l.credit ?? 0n)]), prev });
    const entry = { n: this.entries.length, memo, lines, prev, body, hash: h(body) };
    this.entries.push(entry);
    return entry.hash;
  }
  // Recompute every link. Any edit to any past entry breaks the chain from that point.
  verify() {
    let prev = GENESIS;
    for (const e of this.entries) {
      const body = JSON.stringify({ n: e.n, memo: e.memo, lines: e.lines.map((l) => [l.account, String(l.debit ?? 0n), String(l.credit ?? 0n)]), prev });
      if (e.prev !== prev || h(body) !== e.hash) return { ok: false, brokenAt: e.n };
      prev = e.hash;
    }
    return { ok: true, head: prev };
  }
  balance(account) {
    let b = 0n;
    for (const e of this.entries) for (const l of e.lines) if (l.account === account) b += (l.debit ?? 0n) - (l.credit ?? 0n);
    return b;
  }
}

// Same rule as Lab Model 3: the chain checks that a memo exists, not what it says,
// so the invoice number is matched here, off-chain, exactly once.
export function matchInvoice(payments, invoice) {
  const hits = payments.filter((p) => p.memo === `invoice:${invoice.id}`);
  if (hits.length !== 1) return { ok: false, reason: hits.length ? 'paid more than once' : 'no payment with this invoice memo' };
  if (hits[0].amount < invoice.amount) return { ok: false, reason: 'amount below the invoice' };
  return { ok: true, payment: hits[0] };
}
