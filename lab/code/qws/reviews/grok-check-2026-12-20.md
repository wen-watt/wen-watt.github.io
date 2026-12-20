# Outside check by Grok, December 20, 2026 (verbatim)

Copied word for word from the Grok conversation. Share links: https://wen-watt.github.io/sources.html#ext-grok-check · Screenshots: wen-media-f/qws/grok-check/. Not an audit; devnet only.

---

Verify SHA-256 Proof and Devnet Custom 4
@grok check this, don't trust it:
1) does the live page really recompute SHA-256 D and refuse 3/64?
2) did the devnet program return Custom 4 on a changed proof, with Authority: none?
Records: wen-watt.github.io/sources.html#sa-pq3
Live: wen-watt.github.io/lab/live/qws-proof-live.html

Thought for 33s
Short answer: The published records and page source are consistent with both claims. Independent live chain confirmation of the exact explorer pages is limited here (JS-heavy explorers), but the public keeper log, sources links, and live-page code support what is asserted.

1) Does the live page really recompute SHA-256 digest D and refuse on anything short of 64/64?
Yes, according to the page source and its own description.

The live page ([qws-proof-live.html](https://wen-watt.github.io/lab/live/qws-proof-live.html)) states it recomputes the proof in the browser (no server, no wallet, no login).⁠[Wen-watt.github](https://wen-watt.github.io/lab/live/qws-proof-live.html)
It explicitly describes Block A as SHA-256 over program · mint · registry · epoch · k · proofs, shows SIGNED · D vs ARRIVED · D′, and reports IDENTICAL: n of 64.
Copy on the page: only 64 of 64 passes; the program compares the whole hash. By chance ~4/64 hex digits can match; anything less is treated as a mismatch (and is linked to on-chain code 4).⁠[Wen-watt.github](https://wen-watt.github.io/lab/live/qws-proof-live.html)
The HTML/JS source (from the repo) implements the digest comparison UI (64 hex digits / dots, match vs mismatch styling, case switching between signed and altered batches). It is client-side presentation of recomputed digests, not a server round-trip for the hash itself.⁠[Raw.githubusercontent](https://raw.githubusercontent.com/wen-watt/wen-watt.github.io/main/lab/live/qws-proof-live.html)
So the “recompute SHA-256 D and refuse anything that is not 64/64” behavior is what the page is built to show. (You can still open it and watch the comparison yourself.)

2) Did the devnet program return Custom 4 on a changed proof, with Authority: none?
Yes, according to the published run record and sources.

From the public keeper log (lab/code/qws-rs/devnet/pq3-devnet-keeper.json):⁠[Raw.githubusercontent](https://raw.githubusercontent.com/wen-watt/wen-watt.github.io/main/lab/code/qws-rs/devnet/pq3-devnet-keeper.json)

Check	Signature (devnet)	Result
One changed proof	5vTSeSvxuucoxDNi7LN9yaX1dxj4zcVe7Wr6uHUSW5Y6VNZVzoWGzDZ29jo7qL8RUGiWbd68dptVigV46SfTr4uH	"err": "{\"InstructionError\":[19,{\"Custom\":4}]}" · 656,830 CU
17 unsigned proofs	1Nk2FoJEiQWqza964FXnP8yzhMhY4XBLrDQyrZYCsYga1SPM4gY9SeXWeVK7SWaejoXibQyT2cM1215z1ts6wYT	same Custom 4 · 657,815 CU
Signed batch of 17	2zcdUNuj1XeJSpt3ErtvHxzp8qP5uNCPvyMn2YacqLjMxfSJLZZ7AzvHEnqmx8Yx1TPLqCpbuGpWdJVEsHjfK5Ta	success · 657,980 CU · registry 0 → 17
Sources page links those exact explorer URLs under the PQ-3 / sa-pq3 section and labels the changed-proof tx as “refused (Custom 4)”.⁠[Wen-watt.github](https://wen-watt.github.io/sources.html)
The same record states both programs were locked with solana program set-upgrade-authority … --final, and records:

QWS-001 (2GZEBjHFcYdE2s2gavz1uVA296meVqanWeSAWic7qo7C): authority: none
qws-pq-verify (55v22TexRcutk6r7kc8U8LLZNkP36n3tfJxXpfXc99UG): authority: none
The post “Zero Keys on Devnet” describes the same sequence: changed/unsigned batches refused with code 4 (BAD_DIGEST), nothing written; signed batch accepted; then upgrade authority removed.⁠[Wen-watt.github](https://wen-watt.github.io/posts/zero-keys-on-devnet-a-batch-no-one-can-forge.html)

Caveats (why “don’t trust it” is still the right stance)
Devnet only, explicitly not audited, educational.⁠[Wen-watt.github](https://wen-watt.github.io/posts/zero-keys-on-devnet-a-batch-no-one-can-forge.html)
The live page is a browser demo of the digest comparison; the on-chain refusal is a separate fact recorded in the keeper JSON and linked txs.
Explorer UIs are heavily client-rendered; this check relied on the published JSON + sources links + page source rather than a live parsed explorer receipt in this session. Anyone can re-check with:

bash
solana program show 2GZEBjHFcYdE2s2gavz1uVA296meVqanWeSAWic7qo7C --url devnet
solana program show 55v22TexRcutk6r7kc8U8LLZNkP36n3tfJxXpfXc99UG --url devnet
and by opening the three tx links on a Solana explorer (devnet).

Bottom line: The records and live-page code match the two claims (client-side SHA-256 digest comparison that only treats 64/64 as a match, and a documented Custom 4 refusal on a changed proof with programs recorded as Authority: none). Treat it as a checkable public log, not as an audited mainnet guarantee.