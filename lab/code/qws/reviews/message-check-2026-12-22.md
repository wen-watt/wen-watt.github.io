# Three lines of the message, checked by Grok, December 22, 2026 (verbatim)

The request was the one on the [key page](https://wen-watt.github.io/qws/key/#ask): decode the nine parts of the message with the key, then check three lines against their sources. This is the part of the answer about the three lines, copied word for word. Share link: https://x.com/i/grok/share/c2hhcmQtMg_71c88228-fb0a-4167-a4fc-fcd46142e6d3

It is a reading: the programs, the tests and the proofs were not run. The numbers it names are of revision 4 of [QWS-007](../specs/QWS-007-sealed-registry.md).

---

Three lines checked against source
I selected three claims that appear in the 8/8 fragment and verified them against the named sources.
1. sealed(e) = S1 & S2 & S3 & S4 & S5

* Key page + result.json both list exactly these five conditions with the same wording.
* Confirmed: the definition matches the authoritative key.
* Difference: none. The source text is identical to the decoded statements.

2. v2 properties — “no seal → no write, s in D, k = 28”

* Source: `qws-rs/qws-sealed/src/lib.rs` (the v2 program) and K14 text.
* The `record` instruction is the only way to add entries; it requires a verified post-quantum seal over a digest that explicitly includes the sender (`digest(..., sender, ...)`). Entries are never written without that check.
* Capacity claim: K14 / result.json state 28 records in a 1 221-byte legacy transaction; the source header comments and layout support a compact sealed-registry design.
* Confirmed on the “no write without seal” and “sender in D” points.
* Difference / caveat: I did not re-run the exact size calculation or the VM CU numbers (202 225 / 298 036); those come from the recorded test artifacts referenced by K14.

3. “v2, not deployed” + “now: devnet”

* Source: explicit comment in `qws-rs/qws-sealed/src/lib.rs` (“Not deployed.”) and the K14 entry (“It is not deployed.”).
* The live programs and keeper records point only to the earlier (version-1-style) deployments on Solana devnet.
* Confirmed: v2 source exists and is tested in the host/VM, but no on-chain deployment of the sealed-registry program is claimed or present in the records.
* Difference: none on the deployment status.

What I did not check

* Full end-to-end re-execution of the 44 refusal cases, the exact CU numbers on live devnet, or the Lean proofs for the v2 model.
* Whether the live devnet registries still match the recorded digests (devnet history can be reset).

Everything above is taken directly from the public key page, result.json, and the linked source files. Nothing to trust — everything checked against those files.
