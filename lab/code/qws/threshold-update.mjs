// QWS-002 sandbox: how a shared list (for example a block list root) may change.
// t-of-n approvals, each one checked by a verifier; then a public challenge window
// in which any signer can veto. Nothing changes before the window closes.
export class ThresholdUpdate {
  // verify(signer, root) must return true for an approval to count. There is no default:
  // a verifier that always says yes would let anyone change the list.
  constructor({ signers, threshold, windowSlots, verify }) {
    if (typeof verify !== 'function') throw new Error('a verifier is required');
    if (threshold > signers.length || threshold < 1) throw new Error('bad threshold');
    if (!Number.isInteger(windowSlots) || windowSlots < 1) throw new Error('a challenge window is required');
    this.signers = new Set(signers); this.threshold = threshold; this.windowSlots = windowSlots; this.verify = verify;
    this.active = null; this.pending = null; this.log = [];
  }
  propose(proposer, root, approvals, slot) {
    if (!this.signers.has(proposer)) return this.#note({ ok: false, reason: 'proposer is not a signer' });
    if (this.pending) return this.#note({ ok: false, reason: 'an update is already pending' });
    const counted = new Set(approvals.filter((a) => this.signers.has(a.signer) && this.verify(a, root)).map((a) => a.signer));
    if (counted.size < this.threshold) return this.#note({ ok: false, reason: `needs ${this.threshold} valid approvals, got ${counted.size}` });
    this.pending = { root, activatesAt: slot + this.windowSlots };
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
