#!/bin/sh
# Compare a Lambda harness in a PolyWorld checkout with its JavaScript mirror.
#   POLYWORLD_ROOT=<checkout> LAMBDA_ROOT=../Lambda tests/parity.sh catalog rose,lavender [tolerance]
# Harness names: catalog, compose, garden, succ (succulents), petals, hosted, host,
# and stage (catalog at the bloom stage in STAGE, e.g. STAGE=160 for fruit).
# hosted also takes STAGE, to compare staged canopies.
# The Lambda harness (tests/lambda/) is copied into the checkout's ignored
# home_flora/temp folder.
set -eu
name=$1; ids=${2:-}; tol=${3:-1e-6}
here=$(cd "$(dirname "$0")" && pwd)
source=$(cd "${POLYWORLD_ROOT:?set POLYWORLD_ROOT to a PolyWorld checkout}" && pwd)
lambda=$(cd "${LAMBDA_ROOT:?set LAMBDA_ROOT to a built Lambda checkout}" && pwd)
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p "$source/home_flora/temp"
cp "$here/lambda/h_$name.ls" "$source/home_flora/temp/"
js=$name; [ "$name" = succ ] && js=succulents
(cd "$source/home_flora" &&
  LAMBDA_HOME="$lambda/lmd" LAMBDA_TEMP_DIR="$PWD/temp" LAMBDA_LOG_DIR="$PWD/temp" MEMTRACK_MODE=OFF \
  FLORA_V2=1 PLANT2_ROOT="$source/plant2" FLORA_FIT="$PWD/temp/parity_fit.json" IDS="$ids" \
  "$lambda/lambda.exe" run --no-log "temp/h_$name.ls" > "$out/lambda.json")
node "$here/harness/$js.mjs" "$ids" > "$out/js.json"
node "$here/compare.mjs" "$out/lambda.json" "$out/js.json" "$tol"
