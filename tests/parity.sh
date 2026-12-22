#!/bin/sh
# Compare a Lambda harness in a PolyWorld checkout with its JavaScript mirror.
#   POLYWORLD_ROOT=<checkout> LAMBDA_ROOT=../Lambda tests/parity.sh catalog rose,lavender [tolerance]
# Harness names: catalog, compose, garden, succ (succulents), petals, hosted, host,
# landscape (IDS are study numbers 4 to 6),
# and stage (catalog at the bloom stage in STAGE, e.g. STAGE=160 for fruit).
# hosted also takes STAGE, to compare staged canopies.
# The Lambda harness (tests/lambda/) is copied into the checkout's ignored
# flora/temp folder.
set -eu
name=$1; ids=${2:-}; tol=${3:-1e-6}
here=$(cd "$(dirname "$0")" && pwd)
source=$(cd "${POLYWORLD_ROOT:?set POLYWORLD_ROOT to a PolyWorld checkout}" && pwd)
lambda=$(cd "${LAMBDA_ROOT:?set LAMBDA_ROOT to a built Lambda checkout}" && pwd)
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p "$source/flora/temp"
# The harnesses name PolyWorld's Plant folder plant/. In the checkout it may
# carry a version number (the last one with a catalogue), and its modules
# find their data through <FOLDER>_ROOT.
plant=plant
for d in "$source"/plant*/; do [ -f "$d/catalog.ls" ] && plant=$(basename "$d"); done
if [ "$name" = landscape ]; then
  for tree in "$here"/../assets/horizon/*.png; do
    cmp "$tree" "$source/$plant/assets/horizon/$(basename "$tree")"
  done
fi
plant_root="$(echo "$plant" | tr a-z A-Z)_ROOT"
sed "s/~~\.~~\.plant\./~~.~~.$plant./g" "$here/lambda/h_$name.ls" > "$source/flora/temp/h_$name.ls"
js=$name; [ "$name" = succ ] && js=succulents
(cd "$source/flora" &&
  LAMBDA_HOME="$lambda/lmd" LAMBDA_TEMP_DIR="$PWD/temp" LAMBDA_LOG_DIR="$PWD/temp" MEMTRACK_MODE=OFF \
  env "$plant_root=$source/$plant" GARDEN_ASSETS=assets GARDEN_TREE_ASSETS=assets FLORA_V2=1 FLORA_FIT="$PWD/temp/parity_fit.json" IDS="$ids" \
  "$lambda/lambda.exe" run --no-log "temp/h_$name.ls" > "$out/lambda.json")
node "$here/harness/$js.mjs" "$ids" > "$out/js.json"
node "$here/compare.mjs" "$out/lambda.json" "$out/js.json" "$tol"
