#!/usr/bin/env bash
# The same three checks Lean Directory runs on a proof, run locally:
# 1) the package builds at this commit, 2) only the standard axioms appear, 3) no sorry, native_decide or new axiom.
set -euo pipefail
cd "$(dirname "$0")"
lake build
out="$(lake env lean Axioms.lean; lake env lean AxiomsSealed.lean)"
echo "$out"
if echo "$out" | grep -E "sorryAx|depends on axioms: \[.*\b(ofReduceBool|ofReduceNat)\b" >/dev/null; then echo "FAIL: forbidden axiom"; exit 1; fi
if echo "$out" | grep -oE "\[[^]]*\]" | tr -d '[] ' | tr ',' '\n' | grep -v '^$' | grep -vxE "propext|Classical\.choice|Quot\.sound" >/dev/null; then echo "FAIL: non-standard axiom"; exit 1; fi
if grep -nE "\bsorry\b|native_decide|^axiom |implemented_by|@\[extern" QWS.lean Binding.lean Sealed.lean Sorted.lean; then echo "FAIL: forbidden construct"; exit 1; fi
echo "OK: built, standard axioms only, no sorry, native_decide, new axiom, implemented_by or extern"
