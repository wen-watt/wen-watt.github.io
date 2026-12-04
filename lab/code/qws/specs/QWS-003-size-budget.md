# QWS-003 · Post-quantum size budget (fact sheet)

| Parameter set (FIPS 204) | Public key | Signature |
|---|---|---|
| ML-DSA-44 | 1,312 B | 2,420 B |
| ML-DSA-65 | 1,952 B | 3,309 B |
| ML-DSA-87 | 2,592 B | 4,627 B |

Solana transaction limit: 1,232 bytes (legacy, v0); 4,096 bytes (v1, on mainnet in 2026).

Result (see `pqc-size-budget.mjs`): no ML-DSA signature fits a 1,232-byte transaction;
in a v1 transaction only ML-DSA-44 fits, signature plus key, with under 250 bytes left.
Larger sets need the key stored in an account or the data split across transactions.
