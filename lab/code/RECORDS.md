# QWS records, in one file

Every figure QWS publishes comes from these records. This file brings their content into one place, so a reader (or a model that cannot open JSON) can check each number without fetching anything. Each section names its source file; the raw link opens the full file.

> **Wen and QWS.** Wen is a cat on Solana. Its token has had no mint key and no freeze key since launch: nobody can print more of it or freeze it. QWS carries that idea from a token to a record: a receipt, a warranty or a pass that counts once, with no key behind the rule. Home: [wen-watt.github.io](https://wen-watt.github.io/) · the one WEN contract and how to check it: [`WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk`](https://wen-watt.github.io/posts/how-to-check-wen-token-contract-address.html). QWS does not touch the token; its devnet runs use a test mint.

Rule for checking: compare a claim with the record below. Answer "matches", "does not match" or "cannot see". Do not add numbers that are not here.

Two things are not copied here. The setup steps of the devnet runs (accounts, keys, signatures, 8 transactions before the first seal for Falcon-512 and 16 for ML-DSA-44) are in the JSON files named in each section. The host figures, 9,180 and 5,153 refused, come from the tests `qws-rs/qws-pq-mldsa/tests/stress.rs` and `qws-rs/qws-pq-seal/tests/host.rs`. The result drawn from all of it: [RESULT.md](RESULT.md).

## PQ-2 · VM · 49 proofs + Falcon-512 (Dec 13)
Source: `qws-rs/tests-svm/pq2-cu-run6-keeper.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/tests-svm/pq2-cu-run6-keeper.json
```json
{
 "run": 6,
 "date": "2026-12-13",
 "machine": "keeper Mac",
 "commit": "450c5c99",
 "k": 49,
 "A_useproof_only": {
  "cu": 91003,
  "tx_bytes_v0": 2502
 },
 "B_useproof_plus_pq2": {
  "cu": 740540,
  "tx_bytes_v0": 2670,
  "budget": 1400000
 },
 "F_falcon_alone": {
  "cu": 599658
 },
 "parts": {
  "useProof": 91003,
  "pqInstruction": 649537,
  "readAndHash": 49879
 },
 "refusals": {
  "changedProof": {
   "code": "0x4 BAD_DIGEST",
   "registryUnchanged": true
  },
  "fiftiethProof": {
   "code": "0x4 BAD_DIGEST",
   "registryUnchanged": true
  }
 },
 "note": "Rerun 6b with the fixed script: same CU to the unit, both refusals 0x4 BAD_DIGEST, registry unchanged. LiteSVM does not enforce the packet limit; 2,670 bytes is above legacy 1,232 and under v1 4,096."
}
```

## Falcon-512 verify in the VM, run 1
Source: `qws-rs/tests-svm/pq-verify-cu-run1-keeper.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/tests-svm/pq-verify-cu-run1-keeper.json
```json
{
 "date": "2026-12-11",
 "machine": "keeper's computer (macOS, Apple Silicon)",
 "build": "cargo build-sbf, qws-pq-verify 0.1.0, VerifyingKeyStandard (Falcon 512/1024) and ml-dsa VerifyingKey<MlDsa44>",
 "build_warnings": {
  "fn_dsa_vrfy VerifyingKeyStandard::decode": "frame 4288 bytes > 4096",
  "fn_dsa_vrfy VerifyingKeyStandard::verify": "frame 6272 bytes > 4096",
  "qws_pq_verify::verify_mldsa44": "frame 92800 bytes > 4096",
  "qws_pq_verify::verify_falcon512": "frame 4288 bytes > 4096"
 },
 "litesvm": {
  "Falcon-512": {
   "result": "failed",
   "cu": 112192,
   "program_cu": 111836,
   "error": "Access violation writing 2112 bytes (in unallocated region): stack frame overflow"
  },
  "ML-DSA-44": {
   "result": "failed",
   "cu": 1400000,
   "error": "exceeded CUs meter: the full 1,400,000-unit budget was spent"
  }
 },
 "host": "cargo test --release: 3 of 3 (real signatures verify, a changed message fails)",
 "reading": "Neither scheme runs as built inside the Solana VM: both exceed the 4,096-byte stack frame. Not a final answer: run 2 uses the 512-only Falcon type and splits ML-DSA into steps to locate its stack."
}
```

## Falcon-512 verify in the VM, run 2
Source: `qws-rs/tests-svm/pq-verify-cu-run2-keeper.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/tests-svm/pq-verify-cu-run2-keeper.json
```json
{
 "run": 2,
 "date": "2026-12-11",
 "machine": "keeper Mac",
 "commit": "1825e854",
 "tool": "LiteSVM, qws-rs/tests-svm/qws.pq-verify.cu.ts, budget 1,400,000 CU, heap 256 KiB",
 "falcon512": {
  "verify": "ok",
  "cu_total": 611462,
  "changed_message": "refused 0x12",
  "own_frames_over_4096": "none (VerifyingKey512 boxed); the unused VerifyingKeyStandard and VerifyingKey1024 types in the crate still report frames"
 },
 "mldsa44": {
  "verify": "failed",
  "error": "Access violation in stack frame after 6,444 CU",
  "frames_bytes": {
   "mldsa_decode_vk": 70080,
   "mldsa_decode_sig": 23040,
   "mldsa_check": 35008
  }
 },
 "derived": {
  "falcon_verifies_per_transaction": "floor(1,400,000 / 611,462) = 2",
  "falcon_verify_in_qws_proofs": "611,462 / 1,768.8 = 345.7",
  "falcon_shared_by_22_proofs": "611,462 / 22 = 27,794 CU per proof",
  "room_left_after_one_verify": "(1,400,000 - 611,462) / 1,768.8 = 445 proofs, so compute does not bind; bytes do (7 legacy, 63 v1)"
 }
}
```

## Falcon-512 verify in the VM, run 3
Source: `qws-rs/tests-svm/pq-verify-cu-run3-keeper.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/tests-svm/pq-verify-cu-run3-keeper.json
```json
{
 "run": 3,
 "date": "2026-12-11",
 "machine": "keeper Mac",
 "commit": "8db0aff3",
 "purpose": "repeat of run 2 with a fresh Falcon key and signature (host test draws keys from OsRng)",
 "falcon512": {
  "verify": "ok",
  "cu_total": 611730,
  "changed_message": "refused 0x12"
 },
 "mldsa44": {
  "verify": "failed",
  "error": "stack access violation after 6,444 CU",
  "frames_bytes": {
   "mldsa_decode_vk": 70080,
   "mldsa_decode_sig": 23040,
   "mldsa_check": 35008
  }
 },
 "repeatability": "Falcon-512 611,462 (run 2) and 611,730 (run 3): spread 268 CU, about 0.04 %; the derived values (2 verifications per transaction, compute does not bind) do not change"
}
```

## Falcon-512 verify in the VM, run 4
Source: `qws-rs/tests-svm/pq-verify-cu-run4-keeper.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/tests-svm/pq-verify-cu-run4-keeper.json
```json
{
 "run": 4,
 "date": "2026-12-13",
 "machine": "keeper Mac",
 "commit": "ebb1a6f4",
 "falcon512": {
  "verify": "ok",
  "cu_total": 611378,
  "changed_message": "refused 0x12"
 },
 "mldsa44": {
  "verify": "failed",
  "error": "stack access violation after 6,447 CU",
  "frames_bytes": {
   "mldsa_decode_vk": 70080,
   "mldsa_decode_sig": 23040,
   "mldsa_check": 35008
  }
 },
 "pq1": {
  "status": "not run",
  "reason": "the 1,673-byte batch body was sent as instruction data and did not fit a 1,232-byte legacy transaction (web3.js RangeError at offset 1232); fixed next commit: the body rides in an account"
 },
 "host": "6/6 including the three PQ-1 tests",
 "note": "Falcon-512 across runs 2-4: 611,462 / 611,730 / 611,378 CU, spread 352 CU (about 0.06 %)"
}
```

## Falcon-512 verify in the VM, run 5
Source: `qws-rs/tests-svm/pq-verify-cu-run5-keeper.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/tests-svm/pq-verify-cu-run5-keeper.json
```json
{
 "run": 5,
 "date": "2026-12-13",
 "machine": "keeper Mac",
 "commit": "fd34acc1",
 "falcon512": {
  "verify": "ok",
  "cu_total": 611570,
  "changed_message": "refused 0x12"
 },
 "mldsa44": {
  "verify": "failed",
  "error": "stack access violation after 6,452 CU"
 },
 "pq1": {
  "status": "passed",
  "k": 49,
  "body_bytes": 1673,
  "cu_total": 602760,
  "cu_per_proof": 12301.2,
  "changed_proof": "refused 0x4 BAD_DIGEST"
 },
 "host": "6/6",
 "note": "Falcon-512 across runs 2-5: 611,462 / 611,730 / 611,378 / 611,570 CU"
}
```

## PQ-3 · devnet · Falcon-512, 17 proofs (Dec 14)
Source: `qws-rs/devnet/pq3-devnet-keeper.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/devnet/pq3-devnet-keeper.json
```json
{
 "run": "PQ-3 devnet",
 "date": "2026-12-14",
 "cluster": "devnet",
 "payer": "J8eAgRnrBEb5ZuhHiZxKZRTFR8ewJt3CkcpGjkZUj76a",
 "qwsProgram": "2GZEBjHFcYdE2s2gavz1uVA296meVqanWeSAWic7qo7C",
 "pqVerify": "55v22TexRcutk6r7kc8U8LLZNkP36n3tfJxXpfXc99UG",
 "registry": {
  "before": 0,
  "afterRefusals": 0,
  "afterBatch": 17
 },
 "deploy": {
  "qwsProgram": "jWPGohDEy4xxMb7pDszibuo5zqAQy9GDxEngF4vfRmpUxXiEhtddamhRexsoho5W44xLzBcEmyKxXbmLYMiue7B",
  "pqVerify": "2gVPumEwD4jxJxgTtnzWSVfpE1T9SuvSJ5DxT5QBjmKFWeuDFpUoM1EASoB4ZB7h9v1dbukmTokZhnh2HRwrTSv"
 },
 "k": 17,
 "txBytes": 1196,
 "checks": [
  {
   "name": "refusal: one changed proof",
   "signature": "5vTSeSvxuucoxDNi7LN9yaX1dxj4zcVe7Wr6uHUSW5Y6VNZVzoWGzDZ29jo7qL8RUGiWbd68dptVigV46SfTr4uH",
   "explorer": "https://explorer.solana.com/tx/5vTSeSvxuucoxDNi7LN9yaX1dxj4zcVe7Wr6uHUSW5Y6VNZVzoWGzDZ29jo7qL8RUGiWbd68dptVigV46SfTr4uH?cluster=devnet",
   "cu": 656830,
   "bytes": 1196,
   "err": "{\"InstructionError\":[19,{\"Custom\":4}]}"
  },
  {
   "name": "refusal: 17 proofs the key never signed",
   "signature": "1Nk2FoJEiQWqza964FXnP8yzhMhY4XBLrDQyrZYCsYga1SPM4gY9SeXWeVK7SWaejoXibQyT2cM1215z1ts6wYT",
   "explorer": "https://explorer.solana.com/tx/1Nk2FoJEiQWqza964FXnP8yzhMhY4XBLrDQyrZYCsYga1SPM4gY9SeXWeVK7SWaejoXibQyT2cM1215z1ts6wYT?cluster=devnet",
   "cu": 657815,
   "bytes": 1196,
   "err": "{\"InstructionError\":[19,{\"Custom\":4}]}"
  },
  {
   "name": "batch of 17 + Falcon check in one transaction",
   "signature": "2zcdUNuj1XeJSpt3ErtvHxzp8qP5uNCPvyMn2YacqLjMxfSJLZZ7AzvHEnqmx8Yx1TPLqCpbuGpWdJVEsHjfK5Ta",
   "explorer": "https://explorer.solana.com/tx/2zcdUNuj1XeJSpt3ErtvHxzp8qP5uNCPvyMn2YacqLjMxfSJLZZ7AzvHEnqmx8Yx1TPLqCpbuGpWdJVEsHjfK5Ta?cluster=devnet",
   "cu": 657980,
   "bytes": 1196,
   "err": null
  }
 ],
 "cuPerProof": 38704.7,
 "note": "Falcon-512 is a fixed cost per batch: at k = 17 each proof carries about 38,705 CU, at k = 49 (VM) about 15,113. The divisor at work. Both programs are final: upgrade authority none.",
 "lock": {
  "date": "2026-12-14",
  "command": "solana program set-upgrade-authority <id> --final",
  "qwsProgram": {
   "authority": "none",
   "programData": "9nJQ9e7VcdrqkCUyLb6HaHSQMykswZwvbBqfmtUwsRZm",
   "lastDeployedSlot": 532754108,
   "dataLength": 40000
  },
  "pqVerify": {
   "authority": "none",
   "programData": "H7ZD448Kxw8Yz5rWyBgv9qXUwbHGZg4aikuqRWvp3gM9",
   "lastDeployedSlot": 532754362,
   "dataLength": 130000
  }
 }
}
```

## PQ-5 · devnet · ML-DSA-44 (Dec 21)
Source: `qws-rs/devnet/pq5-devnet-keeper.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/devnet/pq5-devnet-keeper.json
```json
{
 "run": "PQ-5 devnet",
 "date": "2026-12-21",
 "cluster": "devnet",
 "source": "keeper terminal output (npx tsx qws-rs/devnet/pq5.ts run, then program show), recorded unchanged",
 "payer": "J8eAgRnrBEb5ZuhHiZxKZRTFR8ewJt3CkcpGjkZUj76a",
 "qwsProgram": "2GZEBjHFcYdE2s2gavz1uVA296meVqanWeSAWic7qo7C",
 "pqVerify": "55v22TexRcutk6r7kc8U8LLZNkP36n3tfJxXpfXc99UG",
 "pqMldsa": "BM98jHBsE1aW8RYg4iniXhjvgFMgxYj9rPSSiQULRN1k",
 "registryAccount": "CdMwfJYs5c6vDTkHHKPj5aNTPPBU4L5YpmiUNRkSAH5k",
 "deploy": {
  "pqMldsa": "3CgsM6CX4bjbmzN73xM1UuJ1UE61vaWf1AWEEcdQKvNsmR7B8rGjnsbE5S3fcQ5wrJLgbtDyQqUVTosYN9Exw1ek"
 },
 "programShow": {
  "programId": "BM98jHBsE1aW8RYg4iniXhjvgFMgxYj9rPSSiQULRN1k",
  "owner": "BPFLoaderUpgradeab1e11111111111111111111111",
  "programData": "4dvJUGbrhDniPmq8kD3LTaYWdny41CMtSb6iFMnJaXK6",
  "authority": "none",
  "lastDeployedSlot": 535477960,
  "dataLength": 299352
 },
 "verifier": {
  "crate": "solana-ml-dsa (Blueshift, MIT)",
  "rev": "ffbadd4c42d4f22def26374c0854a7f72a514dc1",
  "publicKeyBytes": 1312,
  "signatureBytes": 2420,
  "preparedKeyBytes": 20544
 },
 "k": 17,
 "txBytes": 1196,
 "registry": {
  "before": 0,
  "afterRefusals": 0,
  "afterBatch": 17
 },
 "naive": {
  "name": "naive ML-DSA-44 (compact key, scheme 2, locked qws-pq-verify)",
  "result": "failed",
  "cu": 1400000,
  "bytes": 316,
  "signature": "4xKkd8gHZQYBcVTcgqVe6LiM8vm3FSE18M4FrNnDq3jCTH3BzfeKctrdv7UN9i5SHdz7Tsn6DCU1pmUG5amUwxws",
  "explorer": "https://explorer.solana.com/tx/4xKkd8gHZQYBcVTcgqVe6LiM8vm3FSE18M4FrNnDq3jCTH3BzfeKctrdv7UN9i5SHdz7Tsn6DCU1pmUG5amUwxws?cluster=devnet",
  "error": {
   "InstructionError": [
    2,
    "ProgramFailedToComplete"
   ]
  }
 },
 "prepare": [
  {
   "name": "prepare polynomials 0..4",
   "result": "ok",
   "cu": 246425,
   "bytes": 350,
   "signature": "3rNvzTBKYigBJ2xyFvnNbK7BdTM2ocbpm8BN91mxoJcuvT9BhQzmFLbFVc1RAxUfuF7QsvvTTMhZTFSdcsQpMNMV",
   "explorer": "https://explorer.solana.com/tx/3rNvzTBKYigBJ2xyFvnNbK7BdTM2ocbpm8BN91mxoJcuvT9BhQzmFLbFVc1RAxUfuF7QsvvTTMhZTFSdcsQpMNMV?cluster=devnet"
  },
  {
   "name": "prepare polynomials 5..9",
   "result": "ok",
   "cu": 246446,
   "bytes": 350,
   "signature": "5dRBfGrSovGHJc7UHnyLJGVgh8uEcoUuM1ExyJw8dEHSZ8qQgSn8L6VH4dFDtj8uLqdGMTAuRmUNXHa1yEuaeN38",
   "explorer": "https://explorer.solana.com/tx/5dRBfGrSovGHJc7UHnyLJGVgh8uEcoUuM1ExyJw8dEHSZ8qQgSn8L6VH4dFDtj8uLqdGMTAuRmUNXHa1yEuaeN38?cluster=devnet"
  },
  {
   "name": "prepare polynomials 10..14",
   "result": "ok",
   "cu": 246452,
   "bytes": 350,
   "signature": "5rsKWu5obzwsVBMhFwvtNmESSKZCZV1H2dPbyZoqekBzvRWhJsXzZAmkeGHoakJ2MvgP9YZMTf8heGpDKtqLf67H",
   "explorer": "https://explorer.solana.com/tx/5rsKWu5obzwsVBMhFwvtNmESSKZCZV1H2dPbyZoqekBzvRWhJsXzZAmkeGHoakJ2MvgP9YZMTf8heGpDKtqLf67H?cluster=devnet"
  },
  {
   "name": "prepare polynomials 15..19",
   "result": "ok",
   "cu": 347575,
   "bytes": 350,
   "signature": "5tD8VLoDjVFBzGm3nbAmrEUH1jSh62PDX47ueGw6DihGLac5oR3kusVApYXLWJiNfXKvfCsCi561k4LaWGtPsrNC",
   "explorer": "https://explorer.solana.com/tx/5tD8VLoDjVFBzGm3nbAmrEUH1jSh62PDX47ueGw6DihGLac5oR3kusVApYXLWJiNfXKvfCsCi561k4LaWGtPsrNC?cluster=devnet"
  }
 ],
 "prepareTotalCU": 1086898,
 "refusals": [
  {
   "name": "refusal: one changed proof",
   "result": "failed",
   "cu": 306177,
   "bytes": 1196,
   "signature": "3nA8WEYTdFU1LR7FjrH4vZQ1f8HzRXsdnpf44bwdGKSgiydt75SyePnaf3HB5j35YjN26PkpLv5e1GcTiWAch1UR",
   "explorer": "https://explorer.solana.com/tx/3nA8WEYTdFU1LR7FjrH4vZQ1f8HzRXsdnpf44bwdGKSgiydt75SyePnaf3HB5j35YjN26PkpLv5e1GcTiWAch1UR?cluster=devnet",
   "error": {
    "InstructionError": [
     19,
     {
      "Custom": 4
     }
    ]
   }
  },
  {
   "name": "refusal: two proofs swapped",
   "result": "failed",
   "cu": 306177,
   "bytes": 1196,
   "signature": "4WrBQbSSq1CFCLoXYrpJcrYTEp8JuoNRkxCc5YJDkeW9kxmyX7aecg1pLy5avUj9rEfeefM5i289KuhZKgLXtxDM",
   "explorer": "https://explorer.solana.com/tx/4WrBQbSSq1CFCLoXYrpJcrYTEp8JuoNRkxCc5YJDkeW9kxmyX7aecg1pLy5avUj9rEfeefM5i289KuhZKgLXtxDM?cluster=devnet",
   "error": {
    "InstructionError": [
     19,
     {
      "Custom": 4
     }
    ]
   }
  },
  {
   "name": "refusal: 17 proofs the key never signed",
   "result": "failed",
   "cu": 306147,
   "bytes": 1196,
   "signature": "VJtJzdj44zppDW3D5YiL2nvinkzdJDepf16WSMBrEGaksxEMYuiAwnEYB7JhpPxqrz1d8SLQLqg7ux9j8psGvgZ",
   "explorer": "https://explorer.solana.com/tx/VJtJzdj44zppDW3D5YiL2nvinkzdJDepf16WSMBrEGaksxEMYuiAwnEYB7JhpPxqrz1d8SLQLqg7ux9j8psGvgZ?cluster=devnet",
   "error": {
    "InstructionError": [
     19,
     {
      "Custom": 4
     }
    ]
   }
  }
 ],
 "batch": {
  "name": "batch of 17 + ML-DSA-44 check in one transaction",
  "result": "ok",
  "cu": 306660,
  "bytes": 1196,
  "signature": "2VtcvDzW1ENhbKL3KeQtE6HpW4dXa4Tm34vqJEKsBup7CdAxSv8GHV1Z98iLRxTt41zfuSyXhePjHNjMLUf2YoCf",
  "explorer": "https://explorer.solana.com/tx/2VtcvDzW1ENhbKL3KeQtE6HpW4dXa4Tm34vqJEKsBup7CdAxSv8GHV1Z98iLRxTt41zfuSyXhePjHNjMLUf2YoCf?cluster=devnet"
 },
 "compare": {
  "falconPQ3BatchCU": 657980,
  "mldsaPQ5BatchCU": 306660,
  "note": "different verifier builds; Falcon here is our general fn-dsa build"
 },
 "notAudited": true,
 "mainnet": false
}
```

## PQ-6 · devnet · both prepared seals, key pin, S1, lock (Dec 21)
Source: `qws-rs/devnet/pq6-devnet-keeper.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/devnet/pq6-devnet-keeper.json
```json
{
 "run": "PQ-6 devnet",
 "date": "2026-12-21",
 "cluster": "devnet",
 "source": "keeper terminal output (npx tsx qws-rs/devnet/pq6.ts run), recorded unchanged",
 "payer": "J8eAgRnrBEb5ZuhHiZxKZRTFR8ewJt3CkcpGjkZUj76a",
 "qwsProgram": "2GZEBjHFcYdE2s2gavz1uVA296meVqanWeSAWic7qo7C",
 "pqSeal": "Grau9scRs5vrF1X8qXvb5hwNnnWKdSkyJgP7d7rvD2Zu",
 "deploy": {
  "pqSeal": "5SDhS4vM7dYUAmFBJQeetpDJwb41VDtkqprZQmHd34md1CAvVZH21ktkL2FxtR87RnKunxRB13SmhTWBFxmxH61k"
 },
 "lock": {
  "authority": "none",
  "programShow": {
   "programId": "Grau9scRs5vrF1X8qXvb5hwNnnWKdSkyJgP7d7rvD2Zu",
   "owner": "BPFLoaderUpgradeab1e11111111111111111111111",
   "programData": "EYGEc7kRhip4Y8VHPVUD2eswZxrh7SUxuSLmNRAbD9tZ",
   "authority": "none",
   "lastDeployedSlot": 535500428,
   "dataLength": 375856
  },
  "buffersAfterClose": 0,
  "source": "keeper terminal output: set-upgrade-authority --final, program show, program close --buffers"
 },
 "verifiers": {
  "falcon": "solana-falcon512 0.2.1 (Blueshift, MIT), prepared key 1,024 B, signature 666 B",
  "mldsa": "solana-ml-dsa rev ffbadd4c (Blueshift, MIT), prepared key 20,544 B, signature 2,420 B"
 },
 "k": 17,
 "txBytes": 1230,
 "seals": {
  "Falcon-512": {
   "registry": "AV7ek3YAq7J47xuu87rj518eEU9ZBipzi2UPATBmFRY5",
   "pin": {
    "name": "Falcon-512: pin the key to its registry",
    "result": "ok",
    "cu": 14316,
    "bytes": 400,
    "signature": "3vdNbUepFJ6eBL2tywe5ej6YuVQFp9hEMGqJXF99zczuKGWYdemiD2YZ1SadV24M4ks5gymw2Jst6ZZtg9bsmkhh",
    "explorer": "https://explorer.solana.com/tx/3vdNbUepFJ6eBL2tywe5ej6YuVQFp9hEMGqJXF99zczuKGWYdemiD2YZ1SadV24M4ks5gymw2Jst6ZZtg9bsmkhh?cluster=devnet"
   },
   "batch": {
    "name": "Falcon-512: batch of 17 + seal in one transaction",
    "result": "ok",
    "cu": 223143,
    "bytes": 1230,
    "signature": "3AQLbdbAvLWj4Risq8gvhWqSCSnbxs8L7qr7d9XWQxSCjMAmexVLSZKcEfkT5kp4hZW9rc23sLCaD6PsW4zUC5UN",
    "explorer": "https://explorer.solana.com/tx/3AQLbdbAvLWj4Risq8gvhWqSCSnbxs8L7qr7d9XWQxSCjMAmexVLSZKcEfkT5kp4hZW9rc23sLCaD6PsW4zUC5UN?cluster=devnet"
   },
   "rewrite": {
    "name": "Falcon-512: rewrite one byte of the pinned key account",
    "result": "ok",
    "cu": 331,
    "bytes": 272,
    "signature": "38PNLvYgwPfFwDGPPktG7YbvqUPQZQKCNXtP8f3TnPPVofQYDNWouxYdTkpnCsSKEgoeCNrmoPA8UvUTxALzFkoo",
    "explorer": "https://explorer.solana.com/tx/38PNLvYgwPfFwDGPPktG7YbvqUPQZQKCNXtP8f3TnPPVofQYDNWouxYdTkpnCsSKEgoeCNrmoPA8UvUTxALzFkoo?cluster=devnet"
   },
   "counts": [
    0,
    0,
    17,
    17
   ]
  },
  "ML-DSA-44": {
   "registry": "Dh8VFWEKhrEgWZqwWeJJdLigjoFDsK5neQEcrBeXrPVx",
   "pin": {
    "name": "ML-DSA-44: pin the key to its registry",
    "result": "ok",
    "cu": 22502,
    "bytes": 400,
    "signature": "2LScs4s3bB91d39GdY68CFsa82NPUkpDrg8h2mqH5wtgYNtggacdFrJLAJaufmV36bVNtgn8NhmM638ZnPABjmY5",
    "explorer": "https://explorer.solana.com/tx/2LScs4s3bB91d39GdY68CFsa82NPUkpDrg8h2mqH5wtgYNtggacdFrJLAJaufmV36bVNtgn8NhmM638ZnPABjmY5?cluster=devnet"
   },
   "batch": {
    "name": "ML-DSA-44: batch of 17 + seal in one transaction",
    "result": "ok",
    "cu": 319121,
    "bytes": 1230,
    "signature": "2kAaFjoXjvytTpToy1ro98MaHWUnbzdEGzgJ4CqibiH1RZppYoJy4eDQsEVmAChMZASTARDYh3BLJGbYfWkGfymw",
    "explorer": "https://explorer.solana.com/tx/2kAaFjoXjvytTpToy1ro98MaHWUnbzdEGzgJ4CqibiH1RZppYoJy4eDQsEVmAChMZASTARDYh3BLJGbYfWkGfymw?cluster=devnet"
   },
   "rewrite": {
    "name": "ML-DSA-44: rewrite one byte of the pinned key account",
    "result": "ok",
    "cu": 331,
    "bytes": 272,
    "signature": "cdsArn4zN7Kroeo1kXbD9uo7TfMKZRJAuFp8WF3vf5KhGSvDjoZbDHfTVjK4PEKWfoqwNuNF11qiGNhdbC1k7r3",
    "explorer": "https://explorer.solana.com/tx/cdsArn4zN7Kroeo1kXbD9uo7TfMKZRJAuFp8WF3vf5KhGSvDjoZbDHfTVjK4PEKWfoqwNuNF11qiGNhdbC1k7r3?cluster=devnet"
   },
   "counts": [
    0,
    0,
    17,
    17
   ]
  }
 },
 "prepareMldsaCU": [
  246460,
  246390,
  246400,
  347575
 ],
 "prepareMldsaTotalCU": 1086825,
 "prepareOtherMldsaTotalCU": 1086759,
 "s1": [
  {
   "seal": "Falcon-512",
   "name": "no key pinned yet",
   "want": 64,
   "got": 64,
   "cu": 32301,
   "bytes": 1230,
   "signature": "31fdv2rjV7VUgtaReyH9Fpfhmbg4kA3upEByMUGFoWJn4z3EiFFdu2mHMydRHk7xJ7k6nXUKQ9sjYzfXuYLu3nC5",
   "explorer": "https://explorer.solana.com/tx/31fdv2rjV7VUgtaReyH9Fpfhmbg4kA3upEByMUGFoWJn4z3EiFFdu2mHMydRHk7xJ7k6nXUKQ9sjYzfXuYLu3nC5?cluster=devnet",
   "ok": true
  },
  {
   "seal": "Falcon-512",
   "name": "pin without the registry signature",
   "want": 69,
   "got": 69,
   "cu": 1034,
   "bytes": 336,
   "signature": "4XLfg1LdXK165y6pe9oDAwqmDkrZQw4rYmnvrx3xuTWhuN5TSDmwSf5M4cC4ZZAfyts36hhZVxodvo5KNGWAPRFV",
   "explorer": "https://explorer.solana.com/tx/4XLfg1LdXK165y6pe9oDAwqmDkrZQw4rYmnvrx3xuTWhuN5TSDmwSf5M4cC4ZZAfyts36hhZVxodvo5KNGWAPRFV?cluster=devnet",
   "ok": true
  },
  {
   "seal": "Falcon-512",
   "name": "pin a second key",
   "want": 68,
   "got": 68,
   "cu": 5772,
   "bytes": 400,
   "signature": "4kWL2f4ZXJyXBodVJbCFdRpyoqaEiKQjBvhnVFrjadf5EX2UGViJ7ksg32KDAqtzAe87FJ3rRCeNtgBZeknu3b2G",
   "explorer": "https://explorer.solana.com/tx/4kWL2f4ZXJyXBodVJbCFdRpyoqaEiKQjBvhnVFrjadf5EX2UGViJ7ksg32KDAqtzAe87FJ3rRCeNtgBZeknu3b2G?cluster=devnet",
   "ok": true
  },
  {
   "seal": "Falcon-512",
   "name": "one changed proof",
   "want": 4,
   "got": 4,
   "cu": 212515,
   "bytes": 1230,
   "signature": "3vW4Laaph2fB4UYAEEEJdzsFxNgf5rMpQU4yCGYscwwAendUsSjLzLqKc9QyjRQ3hSb11s8nbtNsai4GraQA21Ah",
   "explorer": "https://explorer.solana.com/tx/3vW4Laaph2fB4UYAEEEJdzsFxNgf5rMpQU4yCGYscwwAendUsSjLzLqKc9QyjRQ3hSb11s8nbtNsai4GraQA21Ah?cluster=devnet",
   "ok": true
  },
  {
   "seal": "Falcon-512",
   "name": "two proofs swapped",
   "want": 4,
   "got": 4,
   "cu": 212557,
   "bytes": 1230,
   "signature": "2HLLCwXtigtkPP3tmS1DhYGdkdhLcmYbq2BkhzBP57h98A4oahHjCKWktgv4pVTE8cmrTyz25UuH96fC7JTiQu1E",
   "explorer": "https://explorer.solana.com/tx/2HLLCwXtigtkPP3tmS1DhYGdkdhLcmYbq2BkhzBP57h98A4oahHjCKWktgv4pVTE8cmrTyz25UuH96fC7JTiQu1E?cluster=devnet",
   "ok": true
  },
  {
   "seal": "Falcon-512",
   "name": "one proof dropped",
   "want": 4,
   "got": 4,
   "cu": 209792,
   "bytes": 1184,
   "signature": "3VND2whYTGkM9khnWtviFTFUyfFKcZiM59DzigatCeHmKjzN7PBQ3D7kfbyaCjpseup5aD4EDKDCYVu8y2uqSs6y",
   "explorer": "https://explorer.solana.com/tx/3VND2whYTGkM9khnWtviFTFUyfFKcZiM59DzigatCeHmKjzN7PBQ3D7kfbyaCjpseup5aD4EDKDCYVu8y2uqSs6y?cluster=devnet",
   "ok": true
  },
  {
   "seal": "Falcon-512",
   "name": "another epoch",
   "want": 4,
   "got": 4,
   "cu": 222428,
   "bytes": 1230,
   "signature": "3xr9vChCqE8RnfgJbo7YLrABJXvkYfEZ5An34KVmRuEhtsbv68vMQ74kC51zgoZLKp8SPHtr9mhecxUzCyam8kXr",
   "explorer": "https://explorer.solana.com/tx/3xr9vChCqE8RnfgJbo7YLrABJXvkYfEZ5An34KVmRuEhtsbv68vMQ74kC51zgoZLKp8SPHtr9mhecxUzCyam8kXr?cluster=devnet",
   "ok": true
  },
  {
   "seal": "Falcon-512",
   "name": "17 proofs the key never signed",
   "want": 4,
   "got": 4,
   "cu": 222366,
   "bytes": 1230,
   "signature": "58ZCLHNTBCb6PqHcaGM5bLT2zx6NAuJWWXVqfkY2TKZt2ibg58dZ9GuQMXp59ooiY6e52YDE7XUy3PatNfc1XvmK",
   "explorer": "https://explorer.solana.com/tx/58ZCLHNTBCb6PqHcaGM5bLT2zx6NAuJWWXVqfkY2TKZt2ibg58dZ9GuQMXp59ooiY6e52YDE7XUy3PatNfc1XvmK?cluster=devnet",
   "ok": true
  },
  {
   "seal": "Falcon-512",
   "name": "a valid seal by a key that is not pinned",
   "want": 64,
   "got": 64,
   "cu": 34616,
   "bytes": 1230,
   "signature": "3X3Z49SwkDCZbG27HMmcm5zKnRVEFsVMXBBFRaszXaQPCK6JcCnSbtXTdasNd7wCEjYmJXUDWoYSZXm46X13r6jE",
   "explorer": "https://explorer.solana.com/tx/3X3Z49SwkDCZbG27HMmcm5zKnRVEFsVMXBBFRaszXaQPCK6JcCnSbtXTdasNd7wCEjYmJXUDWoYSZXm46X13r6jE?cluster=devnet",
   "ok": true
  },
  {
   "seal": "Falcon-512",
   "name": "the same batch again (REPLAY)",
   "want": 1,
   "got": 1,
   "cu": 1357,
   "bytes": 1230,
   "signature": "xxcGzAvrBdhLjc6PuL8fzMWgU4pZ2TKrKekV6f4475wvLukMYeNhy9YpHYShcFhNjQU2ZiL71hhA2Eorg3qxWpz",
   "explorer": "https://explorer.solana.com/tx/xxcGzAvrBdhLjc6PuL8fzMWgU4pZ2TKrKekV6f4475wvLukMYeNhy9YpHYShcFhNjQU2ZiL71hhA2Eorg3qxWpz?cluster=devnet",
   "ok": true
  },
  {
   "seal": "Falcon-512",
   "name": "the pinned key account rewritten",
   "want": 64,
   "got": 64,
   "cu": 35420,
   "bytes": 1230,
   "signature": "64aiVcUDchqgiSCKyJuL2v3pwcz1kDB4UVxqENmVCEoqTjcLAPucT4fvcufQBDAwBmJkFgwHoWRuDzgVn8P6JvjQ",
   "explorer": "https://explorer.solana.com/tx/64aiVcUDchqgiSCKyJuL2v3pwcz1kDB4UVxqENmVCEoqTjcLAPucT4fvcufQBDAwBmJkFgwHoWRuDzgVn8P6JvjQ?cluster=devnet",
   "ok": true
  },
  {
   "seal": "ML-DSA-44",
   "name": "no key pinned yet",
   "want": 64,
   "got": 64,
   "cu": 32301,
   "bytes": 1230,
   "signature": "doxo1LpjtJrD2r7MhhqtVwWF1o5mD72wntDWZXzjsHgWU2Tvdcz5ei29C5PyVWt67EYsrQJWEFGCNWzV1brcBJ2",
   "explorer": "https://explorer.solana.com/tx/doxo1LpjtJrD2r7MhhqtVwWF1o5mD72wntDWZXzjsHgWU2Tvdcz5ei29C5PyVWt67EYsrQJWEFGCNWzV1brcBJ2?cluster=devnet",
   "ok": true
  },
  {
   "seal": "ML-DSA-44",
   "name": "pin without the registry signature",
   "want": 69,
   "got": 69,
   "cu": 1034,
   "bytes": 336,
   "signature": "3pQBmp8MK6PkK1iMV6v44qxXgCvfptRgCeozoBpqJ1EoMJXuHUdGUux3W39iN8BhfbWqjvryvnkPJgboheZY8xza",
   "explorer": "https://explorer.solana.com/tx/3pQBmp8MK6PkK1iMV6v44qxXgCvfptRgCeozoBpqJ1EoMJXuHUdGUux3W39iN8BhfbWqjvryvnkPJgboheZY8xza?cluster=devnet",
   "ok": true
  },
  {
   "seal": "ML-DSA-44",
   "name": "pin a second key",
   "want": 68,
   "got": 68,
   "cu": 4198,
   "bytes": 400,
   "signature": "mdcmM7qbmAbYX5bG5JPz36kPA3ybVGFpQhUTqbU7XW2jZcvfLr9nzWd9nAYHeQKPYrEPTTxWgAVE4bQxYyy5ryL",
   "explorer": "https://explorer.solana.com/tx/mdcmM7qbmAbYX5bG5JPz36kPA3ybVGFpQhUTqbU7XW2jZcvfLr9nzWd9nAYHeQKPYrEPTTxWgAVE4bQxYyy5ryL?cluster=devnet",
   "ok": true
  },
  {
   "seal": "ML-DSA-44",
   "name": "one changed proof",
   "want": 4,
   "got": 4,
   "cu": 318405,
   "bytes": 1230,
   "signature": "3H1w5TBVp48LmpVbb69GsjvmVtn3DRsBsvmrDbs7f1qzoRau2eiY1jNPqfaMVsNAQb1MUFVFbSGBRfs8CsMWCBMB",
   "explorer": "https://explorer.solana.com/tx/3H1w5TBVp48LmpVbb69GsjvmVtn3DRsBsvmrDbs7f1qzoRau2eiY1jNPqfaMVsNAQb1MUFVFbSGBRfs8CsMWCBMB?cluster=devnet",
   "ok": true
  },
  {
   "seal": "ML-DSA-44",
   "name": "two proofs swapped",
   "want": 4,
   "got": 4,
   "cu": 318405,
   "bytes": 1230,
   "signature": "2Cs8i7RMNHEUihTBUTnZLPf15NKc5CXrtbk3YKmRT4rzMcM8GChfZJRcKGAUbojsmQh3PDi6kadbj29eUhuijGN5",
   "explorer": "https://explorer.solana.com/tx/2Cs8i7RMNHEUihTBUTnZLPf15NKc5CXrtbk3YKmRT4rzMcM8GChfZJRcKGAUbojsmQh3PDi6kadbj29eUhuijGN5?cluster=devnet",
   "ok": true
  },
  {
   "seal": "ML-DSA-44",
   "name": "one proof dropped",
   "want": 4,
   "got": 4,
   "cu": 315705,
   "bytes": 1184,
   "signature": "JJZka8ifYxpZcXv3iVfo3DEVmfLR1v6rr1RCGVu5M676yiHncZ8kpj4T7i96zDcXeNizBksrEnMLtzhif7KcbDh",
   "explorer": "https://explorer.solana.com/tx/JJZka8ifYxpZcXv3iVfo3DEVmfLR1v6rr1RCGVu5M676yiHncZ8kpj4T7i96zDcXeNizBksrEnMLtzhif7KcbDh?cluster=devnet",
   "ok": true
  },
  {
   "seal": "ML-DSA-44",
   "name": "another epoch",
   "want": 4,
   "got": 4,
   "cu": 318451,
   "bytes": 1230,
   "signature": "SenJVdMGiMA4sP4SQDABayZdXiwYqL8MZDmKvvsZBHAFEcAWAPE3LxUxtmbwdY3CX8oxTRsqzM8BEg83JH9BVyL",
   "explorer": "https://explorer.solana.com/tx/SenJVdMGiMA4sP4SQDABayZdXiwYqL8MZDmKvvsZBHAFEcAWAPE3LxUxtmbwdY3CX8oxTRsqzM8BEg83JH9BVyL?cluster=devnet",
   "ok": true
  },
  {
   "seal": "ML-DSA-44",
   "name": "17 proofs the key never signed",
   "want": 4,
   "got": 4,
   "cu": 318375,
   "bytes": 1230,
   "signature": "3JVGXwhuobQY9gQjjfW58JuhBSe3WGwKkwXjwMevLALyB58tBF9442MoVHzuEosSXqzv6KmxpZPhfhNEbFJz1ouT",
   "explorer": "https://explorer.solana.com/tx/3JVGXwhuobQY9gQjjfW58JuhBSe3WGwKkwXjwMevLALyB58tBF9442MoVHzuEosSXqzv6KmxpZPhfhNEbFJz1ouT?cluster=devnet",
   "ok": true
  },
  {
   "seal": "ML-DSA-44",
   "name": "a valid seal by a key that is not pinned",
   "want": 64,
   "got": 64,
   "cu": 44376,
   "bytes": 1230,
   "signature": "4jWsahsziHVBpTq8afF2Bh1n8TBmKChaT4z2snCrj7us5VXfYYBercoeyu6utXLs5syWH53vgYB9Q1xyBLQUqtVs",
   "explorer": "https://explorer.solana.com/tx/4jWsahsziHVBpTq8afF2Bh1n8TBmKChaT4z2snCrj7us5VXfYYBercoeyu6utXLs5syWH53vgYB9Q1xyBLQUqtVs?cluster=devnet",
   "ok": true
  },
  {
   "seal": "ML-DSA-44",
   "name": "the same batch again (REPLAY)",
   "want": 1,
   "got": 1,
   "cu": 1357,
   "bytes": 1230,
   "signature": "WiXK8W9cbZAREJYA21GbK6AYgESvLzfuXEbNuyDEZRhkQdT4f2YVqobguN1Ys3zjJQHDJJJnHV2Hujif4Fzw3ht",
   "explorer": "https://explorer.solana.com/tx/WiXK8W9cbZAREJYA21GbK6AYgESvLzfuXEbNuyDEZRhkQdT4f2YVqobguN1Ys3zjJQHDJJJnHV2Hujif4Fzw3ht?cluster=devnet",
   "ok": true
  },
  {
   "seal": "ML-DSA-44",
   "name": "the pinned key account rewritten",
   "want": 64,
   "got": 64,
   "cu": 45180,
   "bytes": 1230,
   "signature": "4bASX43ja9AqTh1N3xCE7F3bzzGGqnZZx9y8HBVRvjQRvDXfKLyE4V5cFgxVHrZsPRLFKDiQb8R13hCW328WdcY4",
   "explorer": "https://explorer.solana.com/tx/4bASX43ja9AqTh1N3xCE7F3bzzGGqnZZx9y8HBVRvjQRvDXfKLyE4V5cFgxVHrZsPRLFKDiQb8R13hCW328WdcY4?cluster=devnet",
   "ok": true
  }
 ],
 "s1AllAsExpected": true,
 "compare": {
  "falconPQ3GeneralBuildCU": 657980,
  "falconPQ6PreparedCU": 223143,
  "mldsaPQ5CU": 306660,
  "mldsaPQ6PinnedCU": 319121
 },
 "notAudited": true,
 "mainnet": false
}
```

## PQ-6 · deployed from the verifiable build (Dec 21)
Source: `qws-rs/devnet/pq6-verified-deploy.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/devnet/pq6-verified-deploy.json
```json
{
 "what": "qws-pq-seal redeployed on Solana devnet from the CI verifiable build; the on-chain executable hash equals the build hash; then locked.",
 "date": "2026-12-21",
 "cluster": "devnet",
 "program": "6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni",
 "programdata": "E2FTMg8rzureMw8EDo2ox9C2JceY7w44ymNUXNvZVeZ9",
 "deploy_signature": "4eTxB2NjrEbe34eJQ3tvcMbcZpKJFuoeh9qbwEBv3a5rBMxr1YUnx4dAoRX5hViN3UJhtMmZ2pXSFSriheprnddM",
 "last_deployed_slot": 535618904,
 "data_length": 375856,
 "authority": "none",
 "buffers_left": 0,
 "sbpf_e_flags": "03000000",
 "hash": {
  "verifiable_build": "1d9f6df9d13af61e120d739718255109e482e26ff91cd91e9d8b31ee7e60b396",
  "ci_cargo_build_sbf": "1d9f6df9d13af61e120d739718255109e482e26ff91cd91e9d8b31ee7e60b396",
  "keeper_file_before_deploy": "1d9f6df9d13af61e120d739718255109e482e26ff91cd91e9d8b31ee7e60b396",
  "on_chain": "1d9f6df9d13af61e120d739718255109e482e26ff91cd91e9d8b31ee7e60b396"
 },
 "build": {
  "repo": "wen-watt/qws",
  "workflow": ".github/workflows/measure.yml, job verifiable",
  "run": 50880090662,
  "tool": "solana-verify build --library-name qws_pq_seal --arch v3 (image pinned by [workspace.metadata.cli] solana = 4.3.0)"
 },
 "earlier_attempt": {
  "hash": "a6050681fa6414fdce21b4fda1e964ab76c501a2f5ad7d231c010cd62c3947f3",
  "sbpf_e_flags": "00000000",
  "result": "refused at deploy: InvalidAccountData (devnet no longer takes SBPFv0); buffer closed, nothing deployed",
  "fix": "build for SBPFv3 (--arch v3); CI now fails unless e_flags = 03000000"
 },
 "older_program": {
  "program": "Grau9scRs5vrF1X8qXvb5hwNnnWKdSkyJgP7d7rvD2Zu",
  "hash": "8d99733f0b3b6b52062c313c6eca2add45f48d8da9eaffb3c2bd110be735b7c7",
  "note": "keeper build (cargo-build-sbf 4.5.0); it ran the recorded PQ-6 suite (22 of 22) and stays locked"
 },
 "commands": [
  "solana-verify get-executable-hash qws_pq_seal.so",
  "solana program deploy qws_pq_seal.so --program-id seal-v2-id.json",
  "solana-verify get-program-hash -u devnet 6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni",
  "solana program set-upgrade-authority 6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni --final -u devnet"
 ]
}
```

## PQ-6 · the same suite on the verifiable build (Dec 22)
Source: `qws-rs/devnet/pq6-devnet-6nit2t-keeper.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/devnet/pq6-devnet-6nit2t-keeper.json · shown without the setup steps
```json
{
 "run": "PQ-6 devnet (qws-pq-seal: prepared Falcon-512 and ML-DSA-44, pinned keys, S1)",
 "date": "2026-12-21T22:30:03.066Z",
 "qwsProgram": "2GZEBjHFcYdE2s2gavz1uVA296meVqanWeSAWic7qo7C",
 "pqSeal": "6nit2tURBFD5skeD6LL74G58TaWT2qpXXAFhmikp9Cni",
 "k": 17,
 "epoch": 2027,
 "seals": {
  "Falcon-512": {
   "registry": "bugVLL7GGyuC5dkoAiFhMnWG2gw5RCaoE8S5ZkR6Xbp",
   "pin": "Cw1jsMZkL8UQ4EaoaYjmuJDYbGqw7C1eexxUXht63XAu",
   "counts": [
    0,
    0,
    17,
    17
   ],
   "batch": {
    "signature": "GYFAPgMbKiSVqxeU4YGoHyjrVndmVwwQBHv38MEQZiLkadWb3KYyRN9JkwWVUbej44kHgYtwnEraT58D2QLZ1Yx",
    "bytes": 1230,
    "cu": 223287
   }
  },
  "ML-DSA-44": {
   "registry": "9XqHBw2hS7UdCCdF35m7apQDpFWQw91m4a5ej9ccCBfu",
   "pin": "2dsj878zKXN847GwUaNYefE9xr2wmNFKr1q8QDt9KB2M",
   "counts": [
    0,
    0,
    17,
    17
   ],
   "batch": {
    "signature": "5KjW41a85fTNLeX2m3orhL9xPqwY1xKiDR594L5gAmwsgcD7FHnEc5UgVv9hFBTzGhy1PxeGsF3EUFnT77Sv7rDJ",
    "bytes": 1230,
    "cu": 318988
   }
  }
 },
 "s1": [
  {
   "seal": "Falcon-512",
   "name": "no key pinned yet",
   "want": 64,
   "got": 64,
   "cu": 32301,
   "signature": "23fSmcBCpqgTeo9o86vwLDdgq8iUnxYXCbjf8TRe4AvRR6xTKJYXQAis6tVgqUrpUrbo8nTeT2gKSiX3ZZHBLq3w"
  },
  {
   "seal": "Falcon-512",
   "name": "pin without the registry signature",
   "want": 69,
   "got": 69,
   "cu": 1034,
   "signature": "2Hx5N62MbpMa5Z2T1m4UT2Am4vFXPyppYzZnc3NvDJuhJkVAHGcPAjjAcKSgURFdfh2kHi9vA8ZY4DAw76sjUCYW"
  },
  {
   "seal": "Falcon-512",
   "name": "pin a second key",
   "want": 68,
   "got": 68,
   "cu": 11772,
   "signature": "2wcvhsdb9VQX2xcVqQQp9xFGMK18Mzepr3EH2hTD4RmLSkgqNRUYVYJnWpCuxKJz7MDLVq3du7qnU3CzDjBqnJbe"
  },
  {
   "seal": "Falcon-512",
   "name": "one changed proof",
   "want": 4,
   "got": 4,
   "cu": 212737,
   "signature": "3xxrofd2SN251eipUFJkMHJMAmywHUZXdmrSs1wuGxdExd2VmUgPNgfqy1qan9oR7EFP8s5XTqo5fk8K81JGMKFd"
  },
  {
   "seal": "Falcon-512",
   "name": "two proofs swapped",
   "want": 4,
   "got": 4,
   "cu": 212745,
   "signature": "5Q76ci7qi2nimNjxUiLuN43YNHHwaRwvXpjw23EPVsNdS2P3YreV57SnAtu5adpWyrzAsumkuWoJhs7g7urAHSbe"
  },
  {
   "seal": "Falcon-512",
   "name": "one proof dropped",
   "want": 4,
   "got": 4,
   "cu": 210065,
   "signature": "61pPnQNZmaVrh3rSXTGU3MY4nJdvN4xfKHdGB3FLrh8CFSQycyXxru5YpUTnTJfeDo2kuW9zEWEoJNJy62admk7U"
  },
  {
   "seal": "Falcon-512",
   "name": "another epoch",
   "want": 4,
   "got": 4,
   "cu": 222603,
   "signature": "36HEYNe5LqhDSPx9VN3tJurn1ue6c173QqUJcgPNo4gdDkieNBRFmkhUhLcyWXKeJL9iUKSdMQQQu7KcJ9g4S4jY"
  },
  {
   "seal": "Falcon-512",
   "name": "17 proofs the key never signed",
   "want": 4,
   "got": 4,
   "cu": 212705,
   "signature": "51AnpoZvc7KpCn1qwrcVFzSqNrhxYY21KcrHweCuRZ3argqiYYd4vYm3iUFvuoa1Avck8PT4qyp47BTmQqMmm1eB"
  },
  {
   "seal": "Falcon-512",
   "name": "a valid seal by a key that is not pinned",
   "want": 64,
   "got": 64,
   "cu": 34616,
   "signature": "W1jNhgf3UBYUwzb8akTXNGigroJSBxbT3jwQCzhcxym7PD5aPEFtQ3ry85DQyVoFkCoQ7LChuirqhKEUBEM1HFx"
  },
  {
   "seal": "Falcon-512",
   "name": "the same batch again (REPLAY)",
   "want": 1,
   "got": 1,
   "cu": 1357,
   "signature": "4sx8ZKT32X6L3cUbnmrb8vW6z3gKuR8u5b2uGoQ56t25jC1YGWrQrPPt2JXDmSbjMUt1twKUJuKnAUEqXUpQYr4K"
  },
  {
   "seal": "Falcon-512",
   "name": "the pinned key account rewritten",
   "want": 64,
   "got": 64,
   "cu": 35420,
   "signature": "2gZA4u2bE8a7aus8jFRKVJ7kWGFLJJXE3XvhRUqRhqNqFH8T3iJzszi7YfeuMxueQG5NLPgnz9S7nWwViPvFaw6d"
  },
  {
   "seal": "ML-DSA-44",
   "name": "no key pinned yet",
   "want": 64,
   "got": 64,
   "cu": 32301,
   "signature": "5f6qEaZcpR6QJA7hzq8RJ8cbc9ouukphyZ8MNatACD6JKZTDxjsNc69y7rfPWiK3rcnSDNKYi9BhxPJpmT8VwUEv"
  },
  {
   "seal": "ML-DSA-44",
   "name": "pin without the registry signature",
   "want": 69,
   "got": 69,
   "cu": 1034,
   "signature": "35xP3HqbPA8FnMdzeUKrc5Ateiqo16chmtQAA6iPFigwxhjhofE7BFECkA8SL6ZFEPMSBLRPFKzBzFXSFGygRgxc"
  },
  {
   "seal": "ML-DSA-44",
   "name": "pin a second key",
   "want": 68,
   "got": 68,
   "cu": 8698,
   "signature": "2ZsYbqDqUg1WT2Dq6seRwnWBHb1DDZXb5RGGzSkQagBuMZLLpiL6EtzwZ4aig436qQfBguUy8nixiw1RUViMqBWk"
  },
  {
   "seal": "ML-DSA-44",
   "name": "one changed proof",
   "want": 4,
   "got": 4,
   "cu": 318272,
   "signature": "4gNmek5CWTukBQcTjJdDYZGx7xY9h9VejU8RDCMGBwxFtnEC4q3kHQmaD6ijPvqgAC8tU2fQoPzDgkkSND3rGMTn"
  },
  {
   "seal": "ML-DSA-44",
   "name": "two proofs swapped",
   "want": 4,
   "got": 4,
   "cu": 318272,
   "signature": "2xNLdeBwYBQbtTBTyAekaVuHVApKUQaSZooadK7MmUnNjtDqnMVNe1MYJ6vBRJSip17YYadYuqucbZfrDhjbdDwZ"
  },
  {
   "seal": "ML-DSA-44",
   "name": "one proof dropped",
   "want": 4,
   "got": 4,
   "cu": 315572,
   "signature": "2aJMvkhwtWbvFbrQ9zeTvtR8Ru1oHerxuDA7okgrmBKD4ugvwExXDr7AYfj47FPg73frimeJKjXgWUt3jpiqpgDX"
  },
  {
   "seal": "ML-DSA-44",
   "name": "another epoch",
   "want": 4,
   "got": 4,
   "cu": 318318,
   "signature": "5Dhy67dRyQ3rSAhq2AsSHY5848x5JbaSM11iDjsb3Z2PdeCH9RqnvniMhNP3FAzwsn5vtuQZLAy392cMAttpvTPA"
  },
  {
   "seal": "ML-DSA-44",
   "name": "17 proofs the key never signed",
   "want": 4,
   "got": 4,
   "cu": 318242,
   "signature": "527hnP4yu2f4rCbydnXZ93BK9TaFEgnhgJEAuWtqNNG2UHcaoyUPPrxwSrivfCm9TjPh2q2rBuBMpcZmQPD67gX5"
  },
  {
   "seal": "ML-DSA-44",
   "name": "a valid seal by a key that is not pinned",
   "want": 64,
   "got": 64,
   "cu": 44376,
   "signature": "5AvkX6osa5M5JDfwZD4VYRyKp75ttvkxBiUD5THdKUe64gPGbp2GoZobnej9FzWQEpFEEFcw9wYLcEzpfdxbJspo"
  },
  {
   "seal": "ML-DSA-44",
   "name": "the same batch again (REPLAY)",
   "want": 1,
   "got": 1,
   "cu": 1357,
   "signature": "2WusbNuQxuqoP9um7xeYkH4D8J9veABSrzT5ucXJ1atbD5ZVYXFoUHZQwjFhBsA4EXYBWEyjgbdTtG19hZWqri7X"
  },
  {
   "seal": "ML-DSA-44",
   "name": "the pinned key account rewritten",
   "want": 64,
   "got": 64,
   "cu": 45180,
   "signature": "4jePgiEX3vDFMPUfr465Ye3ZJhgjWMyk9AU4NtounWcvsWTVspRkREpwBKp3GoqxisKsNXkksnMCAVd6aHw8qQjX"
  }
 ],
 "s1AllAsExpected": true
}
```

## PQ-6 · Solana VM · 17, 49, 61 proofs, three CI runs; verifiable build
Source: `qws-rs/tests-svm/pq6-vm-ci.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/tests-svm/pq6-vm-ci.json
```json
{
 "run": "PQ-6 in the Solana VM (LiteSVM), three CI runs",
 "date": "2026-12-21",
 "tool": "GitHub Actions in wen-watt/qws, workflow measure.yml: Agave 4.4.2 cargo-build-sbf, litesvm 1.6.0; fresh Falcon key per run, fixed ML-DSA seed",
 "source": "job logs of the runs below, recorded unchanged",
 "runs": [
  {
   "run": "https://github.com/wen-watt/qws/actions/runs/50813388309",
   "rows": [
    {
     "seal": "Falcon-512",
     "k": 17,
     "cu": 223592
    },
    {
     "seal": "ML-DSA-44",
     "k": 17,
     "cu": 319098
    },
    {
     "seal": "Falcon-512",
     "k": 49,
     "cu": 296290
    },
    {
     "seal": "ML-DSA-44",
     "k": 49,
     "cu": 401775
    },
    {
     "seal": "Falcon-512",
     "k": 61,
     "cu": 337318
    },
    {
     "seal": "ML-DSA-44",
     "k": 61,
     "cu": 433195
    }
   ],
   "refusalsAt49": {
    "Falcon-512": {
     "changedProof": 4,
     "unpinnedKey": 64
    },
    "ML-DSA-44": {
     "changedProof": 4,
     "unpinnedKey": null
    }
   },
   "ciBuildSha256": "1d9f6df9d13af61e120d739718255109e482e26ff91cd91e9d8b31ee7e60b396"
  },
  {
   "run": "https://github.com/wen-watt/qws/actions/runs/50814180113",
   "rows": [
    {
     "seal": "Falcon-512",
     "k": 17,
     "cu": 213588
    },
    {
     "seal": "ML-DSA-44",
     "k": 17,
     "cu": 319098
    },
    {
     "seal": "Falcon-512",
     "k": 49,
     "cu": 306150
    },
    {
     "seal": "ML-DSA-44",
     "k": 49,
     "cu": 401775
    },
    {
     "seal": "Falcon-512",
     "k": 61,
     "cu": 327283
    },
    {
     "seal": "ML-DSA-44",
     "k": 61,
     "cu": 433195
    }
   ],
   "refusalsAt49": {
    "Falcon-512": {
     "changedProof": 4,
     "unpinnedKey": 64
    },
    "ML-DSA-44": {
     "changedProof": 4,
     "unpinnedKey": null
    }
   },
   "ciBuildSha256": "1d9f6df9d13af61e120d739718255109e482e26ff91cd91e9d8b31ee7e60b396"
  },
  {
   "run": "https://github.com/wen-watt/qws/actions/runs/50815479999",
   "rows": [
    {
     "seal": "Falcon-512",
     "k": 17,
     "cu": 213487
    },
    {
     "seal": "ML-DSA-44",
     "k": 17,
     "cu": 319098
    },
    {
     "seal": "Falcon-512",
     "k": 49,
     "cu": 296113
    },
    {
     "seal": "ML-DSA-44",
     "k": 49,
     "cu": 401775
    },
    {
     "seal": "Falcon-512",
     "k": 61,
     "cu": 336829
    },
    {
     "seal": "ML-DSA-44",
     "k": 61,
     "cu": 433195
    }
   ],
   "refusalsAt49": {
    "Falcon-512": {
     "changedProof": 4,
     "unpinnedKey": 64
    },
    "ML-DSA-44": {
     "changedProof": 4,
     "unpinnedKey": null
    }
   },
   "ciBuildSha256": "1d9f6df9d13af61e120d739718255109e482e26ff91cd91e9d8b31ee7e60b396"
  }
 ],
 "summary": {
  "mldsa": {
   "17": 319098,
   "49": 401775,
   "61": 433195
  },
  "falconRange": {
   "17": [
    213487,
    223592
   ],
   "49": [
    296113,
    306150
   ],
   "61": [
    327283,
    337318
   ]
  },
  "budget": 1400000,
  "note": "ML-DSA-44 is the same in all three runs (fixed key seed); Falcon-512 varies with each signature. All within the 1,400,000 CU budget: at 8,192 bytes the batch is bound by the 64-instruction trace (61), not by compute."
 },
 "verifiableBuild": {
  "solanaVerify": "solana-verify build, image solanafoundation/solana-verifiable-build (Solana 4.3.0)",
  "hash": "a6050681fa6414fdce21b4fda1e964ab76c501a2f5ad7d231c010cd62c3947f3",
  "devnetProgramHash": "8d99733f0b3b6b52062c313c6eca2add45f48d8da9eaffb3c2bd110be735b7c7",
  "match": false,
  "why": "the devnet program Grau9… was built on the keeper machine before the verifiable build existed; it is locked, so the next deployment comes from the verifiable build"
 },
 "devnet": false,
 "notAudited": true
}
```

## Transaction sizes and B at 8,192 bytes
Source: `qws/pq6-sizes.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws/pq6-sizes.json
```json
{
 "tool": "lab/code/qws/pq6-sizes.mjs: legacy with @solana/web3.js 1.99.0, v1 with @solana/kit 8.7.0 (compileTransaction + getTransactionEncoder)",
 "date": "2026-12-21",
 "layout": "2 compute-budget instructions + k UseProofs of QWS-001 (2 accounts, 41 data bytes) + one qws-pq-seal check (5 accounts: key, signature, instructions sysvar, registry, pin; 34 data bytes); one fee-payer signer",
 "legacy": {
  "limit": 1232,
  "pq5Layout17": 1196,
  "pq6Layout17": 1230,
  "maxKpq5": 17,
  "maxKpq6": 17
 },
 "v1": {
  "sizes": {
   "1": 502,
   "2": 549,
   "17": 1254,
   "61": 3322
  },
  "perProof": 47,
  "fixed": 455,
  "k62": "refused by the encoder: 65 instructions, the maximum is 64"
 },
 "b8192": {
  "bytes": 164,
  "trace": 61,
  "capacity": 64,
  "computeModel": {
   "perProofCU": 2667,
   "falconVerifyCU": 175000,
   "mldsaVerifyCU": 261320,
   "falcon": 459,
   "mldsa": 426,
   "note": "model: per-proof CU = (306,660 - 261,320) / 17 from PQ-5; verify figures published by Blueshift; not measured at this size"
  },
  "B": 61,
  "binds": "trace (64 instructions: 2 budget + 61 UseProofs + 1 check)",
  "sameAt4096": true,
  "computeMeasured": {
   "source": "lab/code/qws-rs/tests-svm/pq6-vm-ci.json (LiteSVM, three CI runs)",
   "at61": {
    "falcon": [
     327283,
     337318
    ],
    "mldsa": 433195
   },
   "at49": {
    "falcon": [
     296113,
     306150
    ],
    "mldsa": 401775
   },
   "note": "both far under 1,400,000 CU: the trace binds"
  }
 }
}
```

## QWS-007 · version 2 in the Solana VM · 37 × 28 + 25 records for each seal (Dec 22, not deployed)
Source: `qws-rs/tests-svm/qws007-vm.json` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-rs/tests-svm/qws007-vm.json
```json
{
 "run": "QWS-007 in LiteSVM",
 "date": "2026-12-22",
 "litesvm": "1.6.0",
 "programSha256": "618fdc76c776e55f2d629faad51e68438a4ed20ad3254710fa94d585e86aaa6c",
 "programBytes": 344120,
 "note": "One-time test keys: the Falcon-512 key is new in every run, the ML-DSA-44 key comes from a fixed test seed. Falcon-512 verification does not cost the same for every signature.",
 "rows": [
  {
   "seal": "Falcon-512",
   "k": 28,
   "bytes": 1221,
   "cuFirst": 191530,
   "cuNearFull": 202225,
   "cuMax": 202575,
   "entriesBeforeLast": 1008,
   "cuAt100000": 222063,
   "largestCall": {
    "k": 319,
    "cu": 625792
   },
   "separatePayer": {
    "k": 25,
    "bytes": 1221,
    "cu": 199575
   },
   "prepareCu": [
    3920
   ],
   "entries": 1061,
   "registrySha256": "d69ba6cdfaebaea5d1b001ed6247ee13191e1032c2503696f565193f0f6d4242",
   "refusals": [
    {
     "case": "one changed proof",
     "code": "0x50",
     "cu": 178771
    },
    {
     "case": "two swapped",
     "code": "0x50",
     "cu": 188657
    },
    {
     "case": "the same seal, another sender",
     "code": "0x50",
     "cu": 178792
    },
    {
     "case": "write to the registry",
     "code": "0x56",
     "cu": 831
    },
    {
     "case": "accepted, then a later instruction fails",
     "code": "0x5f",
     "cu": 191630
    },
    {
     "case": "a recorded proof, sealed again for another sender",
     "code": "0x5a",
     "cu": 2657
    },
    {
     "case": "one proof more than the registry holds",
     "code": "0x5b",
     "cu": 2653
    }
   ]
  },
  {
   "seal": "ML-DSA-44",
   "k": 28,
   "bytes": 1221,
   "cuFirst": 287116,
   "cuNearFull": 298036,
   "cuMax": 298326,
   "entriesBeforeLast": 1008,
   "cuAt100000": 317649,
   "largestCall": {
    "k": 319,
    "cu": 721712
   },
   "separatePayer": {
    "k": 25,
    "bytes": 1221,
    "cu": 295625
   },
   "prepareCu": [
    246852,
    246875,
    246860,
    348115
   ],
   "entries": 1061,
   "registrySha256": "ece201dfde6a52645d95e2210f50c145a4375cf03a5f4e8b52f5844f670c1fdd",
   "refusals": [
    {
     "case": "one changed proof",
     "code": "0x50",
     "cu": 284324
    },
    {
     "case": "two swapped",
     "code": "0x50",
     "cu": 284331
    },
    {
     "case": "the same seal, another sender",
     "code": "0x50",
     "cu": 284310
    },
    {
     "case": "write to the registry",
     "code": "0x56",
     "cu": 831
    },
    {
     "case": "accepted, then a later instruction fails",
     "code": "0x5f",
     "cu": 287216
    },
    {
     "case": "a recorded proof, sealed again for another sender",
     "code": "0x5a",
     "cu": 12417
    },
    {
     "case": "one proof more than the registry holds",
     "code": "0x5b",
     "cu": 12413
    }
   ]
  }
 ]
}
```

## Lean 4 (names only; the file is the proof)
Source: `qws-lean/Binding.lean` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-lean/Binding.lean
```
30 theorems: fits_22, size_22, refuses_23, batch_bound, holders_bound, holders_table, fill_cycle, tau_3, no_replay, full_refuses, never_evict, capture, exposure, nn_bytes_per_proof, nn_lane, nn_epoch_between, binding, other_refused, code4, nothing_written, swap_differs, change_differs, batch_never_evict, devnet_0_to_17, devnet_replay, divisor_17, prepare_total, pin_once, pin_binds, unpinned_refused
```

Source: `qws-lean/Sealed.lean` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-lean/Sealed.lean
```
15 theorems of version 2: set_same, set_other, step_cases, exact_content, once_for_all, every_record_sealed, sealed_only, never_evict, replay_refused, full_refuses, binding_many, every_entry_was_signed, two_batches_accepted, third_sender_refused, write_does_not_make_a_registry
```

Source: `qws-lean/Sorted.lean` · raw: https://raw.githubusercontent.com/wen-watt/qws/main/qws-lean/Sorted.lean
```
28 theorems of version 2, the sorted registry: getD_get, asc_getD, seek_spec, place_spec, place_finds, fill_perm, fill_asc, merge_perm, merge_asc, ins_perm, sorted_perm, ins_le, sorted_le, noTwins_asc, asc_nodup, noTwins_nodup, Same.left, Same.set, accepts_iff, step_same, run_same, sorted_content, sorted_once_for_all, sorted_sealed_only, place_runs, merge_runs, sorted_run, sorted_replay
```
