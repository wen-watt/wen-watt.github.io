#!/usr/bin/env bash
# Second opinions on the 77 theorems.
# check.sh asks Lean's own kernel. This script asks six checkers: Lean's kernel again, replayed twice
# from scratch, and four kernels written apart from it, in three lines of design. With --negative it
# shows that every one of them refuses a false theorem smuggled past the kernel, and names it, while
# the three that read an export accept its true twin, which took the same route; and that a proof
# resting on an extra axiom is refused by the axiom gate (#print axioms) and by the export readers. Every tool here ships with the pinned Lean 4.36.0,
# except lean4lean: set LEAN4LEAN to a build of github.com/digama0/lean4lean, branch arena-v4.36.0.
# The record of a run, and what it does not show: KERNELS.md.
set -euo pipefail
cd "$(dirname "$0")"
T="$(lean --print-prefix)/bin"
MODS=(QWS Binding Sealed Sorted)
W="$(mktemp -d)"
trap 'rm -rf "$W"' EXIT

nanoda_config() {  # only the three standard axioms are permitted. Every export also declares sorryAx (it lives in
  # Init), so a declared axiom that nothing uses is dropped rather than a hard error, and any use of it fails
  cat > "$W/nanoda-$2.json" <<EOF
{"export_file_path": "$1", "use_stdin": false,
 "permitted_axioms": ["propext", "Classical.choice", "Quot.sound"],
 "unpermitted_axiom_hard_error": false, "nat_extension": true, "string_extension": true,
 "print_success_message": true}
EOF
}

lake build
echo "== export: the four modules and everything they import"
lake env "$T/leanexport" "${MODS[@]}" > "$W/qws.ndjson"
echo "lines: $(wc -l < "$W/qws.ndjson")  sha256: $(sha256sum "$W/qws.ndjson" | cut -d' ' -f1)"

echo "== con-leche (Lean; proved never to accept a proof of False)"
"$T/con-leche" --verified "$W/qws.ndjson"
echo "== con-ron (Rust port of con-leche)"
"$T/con-ron" --verified "$W/qws.ndjson"
echo "== nanoda (Rust)"
nanoda_config "$W/qws.ndjson" qws
"$T/nanoda_bin" "$W/nanoda-qws.json"

for m in "${MODS[@]}"; do
  echo "== replay of $m and all it imports, from scratch"
  lake env "$T/leanchecker" --fresh "$m"
  lake env "$T/leanchecker-paranoid" --fresh "$m"
  if [ -n "${LEAN4LEAN:-}" ]; then lake env "$LEAN4LEAN" --fresh "$m"; fi
  echo "accepted: $m"
done
[ -n "${LEAN4LEAN:-}" ] || echo "lean4lean not run: set LEAN4LEAN (see the head of this script)"

if [ "${1:-}" = "--negative" ]; then
  echo "== negative control: a true and a false theorem, both added with the kernel check switched off"
  N="$W/negctl"; mkdir -p "$N"
  cp lean-toolchain "$N/"
  printf 'name = "negctl"\n\n[[lean_lib]]\nname = "NegCtl"\n\n[[lean_lib]]\nname = "AxCtl"\n' > "$N/lakefile.toml"
  cat > "$N/NegCtl.lean" <<'EOF'
import Lean
open Lean Elab Command
-- The same route twice, with the kernel check switched off: a true statement, then a false one.
set_option debug.skipKernelTC true in
run_cmd liftCoreM <| addDecl (.thmDecl { name := `NegCtl.good, levelParams := [], type := mkConst ``True, value := mkConst ``True.intro })
set_option debug.skipKernelTC true in
run_cmd liftCoreM <| addDecl (.thmDecl { name := `NegCtl.bad, levelParams := [], type := mkConst ``False, value := mkConst ``True.intro })
EOF
  cat > "$N/AxCtl.lean" <<'EOF'
-- A proof that type-checks, but rests on an axiom beyond the three standard ones.
axiom AxCtl.cheat : False
theorem AxCtl.viaAxiom : 1 = 2 := absurd AxCtl.cheat id
EOF
  printf 'import AxCtl\n#print axioms AxCtl.viaAxiom\n' > "$N/PrintAxioms.lean"
  (cd "$N" && lake build NegCtl AxCtl >/dev/null)
  must_refuse() {  # $1: what the refusal must say (the name of the false theorem or axiom, or def_eq for nanoda, which names no declaration)
    local want="$1"; shift
    if (cd "$N" && "$@") > "$W/refusal.log" 2>&1; then echo "FAIL: accepted: $*"; exit 1; fi
    if ! grep -q -- "$want" "$W/refusal.log"; then echo "FAIL: refused, but not for the reason under test: $*"; cat "$W/refusal.log"; exit 1; fi
    echo "refused, as it must: $* :: $(grep -m1 -E 'mismatch|def_eq|axiom|not found' "$W/refusal.log" | cut -c1-110)"
  }
  must_accept() {
    if ! (cd "$N" && "$@") > "$W/accept.log" 2>&1; then echo "FAIL: refused: $*"; cat "$W/accept.log"; exit 1; fi
    echo "accepted, as it must: $*"
  }
  must_refuse NegCtl.bad lake env "$T/leanchecker" NegCtl
  must_refuse NegCtl.bad lake env "$T/leanchecker-paranoid" NegCtl
  if [ -n "${LEAN4LEAN:-}" ]; then must_refuse NegCtl.bad lake env "$LEAN4LEAN" NegCtl; fi
  (cd "$N" && lake env "$T/leanexport" NegCtl -- NegCtl.good) > "$W/good.ndjson"
  (cd "$N" && lake env "$T/leanexport" NegCtl -- NegCtl.bad) > "$W/neg.ndjson"
  nanoda_config "$W/good.ndjson" good
  nanoda_config "$W/neg.ndjson" neg
  must_accept "$T/con-leche" --verified "$W/good.ndjson"
  must_accept "$T/con-ron" --verified "$W/good.ndjson"
  must_accept "$T/nanoda_bin" "$W/nanoda-good.json"
  must_refuse NegCtl.bad "$T/con-leche" --verified "$W/neg.ndjson"
  must_refuse NegCtl.bad "$T/con-ron" --verified "$W/neg.ndjson"
  must_refuse def_eq "$T/nanoda_bin" "$W/nanoda-neg.json"

  echo "== axiom control: a well-typed proof that rests on an extra axiom"
  # A kernel checks that each proof has its type; an axiom is a declaration it accepts. Whether only the three
  # standard axioms are used is a separate gate: Lean's #print axioms (check.sh), and the readers of an export.
  if (cd "$N" && lake env lean PrintAxioms.lean) 2>&1 | grep -q 'AxCtl.cheat'; then
    echo "refused by Lean's axiom gate (#print axioms, the gate of check.sh): AxCtl.viaAxiom depends on AxCtl.cheat"
  else echo "FAIL: #print axioms did not name AxCtl.cheat"; exit 1; fi
  for c in "$T/leanchecker" "$T/leanchecker-paranoid" ${LEAN4LEAN:+"$LEAN4LEAN"}; do
    if (cd "$N" && lake env "$c" AxCtl) >/dev/null 2>&1; then echo "accepted, by design (the type checks; the axiom gate is #print axioms): $c"
    else echo "refused: $c"; fi
  done
  (cd "$N" && lake env "$T/leanexport" AxCtl -- AxCtl.viaAxiom) > "$W/ax.ndjson"
  nanoda_config "$W/ax.ndjson" ax
  must_refuse "non-standard axiom" "$T/con-leche" --verified "$W/ax.ndjson"
  must_refuse "non-standard axiom" "$T/con-ron" --verified "$W/ax.ndjson"
  must_refuse "AxCtl.cheat" "$T/nanoda_bin" "$W/nanoda-ax.json"
fi

echo "OK: every checker accepted the 77 theorems${1:+; every checker refused the false one, and the gate refused the extra axiom}"
