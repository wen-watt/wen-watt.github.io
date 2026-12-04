// QWS-002 sandbox: how a shared list (for example a block list root) may change.
// t-of-n approvals, then a public challenge window; any approver can veto inside the window.
// The cryptography of the approvals is out of scope here: an approval is a signer id.
export class ThresholdUpdate {
  constructor({ signers, threshold, windowSlots }) {
    if (threshold > signers.length || threshold < 1) throw new Error('bad threshold');
    this.signers = new Set(signers); this.threshold = threshold; this.windowSlots = windowSlots;
    this.active = null; this.pending = null; this.log = [];
  }
  propose(root, approvals, slot) {
    const uniq = new Set(approvals.filter((a) => this.signers.has(a)));
    if (uniq.size < this.threshold) return this.#note({ ok: false, reason: `needs ${this.threshold} approvals, got ${uniq.size}` });
    this.pending = { root, opensAt: slot, activatesAt: slot + this.windowSlots, vetoes: new Set() };
    return this.#note({ ok: true, activatesAt: this.pending.activatesAt });
  }
  veto(signer, slot) {
    if (!this.pending) return this.#note({ ok: false, reason: 'nothing pending' });
    if (!this.signers.has(signer)) return this.#note({ ok: false, reason: 'not a signer' });
    if (slot >= this.pending.activatesAt) return this.#note({ ok: false, reason: 'window closed' });
    this.pending = null;
    return this.#note({ ok: true, reason: 'vetoed in the window' });
  }
  finalize(slot) {
    if (!this.pending) return this.#note({ ok: false, reason: 'nothing pending' });
    if (slot < this.pending.activatesAt) return this.#note({ ok: false, reason: 'challenge window still open' });
    this.active = this.pending.root; this.pending = null;
    return this.#note({ ok: true, active: this.active });
  }
  #note(r) { this.log.push(r); return r; }
}
