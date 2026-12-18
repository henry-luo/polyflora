# Tests

**Smoke test** (no Homer needed). Builds presets end to end and checks every
mesh, index and instance matrix.

```bash
node tests/smoke.mjs                 # eight presets, one per collection
node tests/smoke.mjs rose,iris       # chosen presets
node tests/smoke.mjs --all           # all 306
```

**Homer parity.** Each `tests/harness/*.mjs` mirrors a Lambda harness in
`tests/homer/`. `parity.sh` runs both on the same preset ids and compares the
JSON numerically (relative tolerance, default 1e-6).

```bash
HOMER_ROOT=../Homer LAMBDA_ROOT=../Lambda tests/parity.sh catalog rose,anthurium
HOMER_ROOT=../Homer LAMBDA_ROOT=../Lambda tests/parity.sh compose sunflower 1e-9
```

**Fitter parity.** Builds and fits presets with the JavaScript fitter and sends
every query to Homer's native helper (`home_flora/temp/mesh-fit`, built by
`home_flora/tools/mesh_fit.sh build`). The two must answer identically.

```bash
node tests/fit_check.mjs ../Homer/home_flora/temp/mesh-fit rose,babys-breath
```
