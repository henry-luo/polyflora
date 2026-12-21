# Tests

**Smoke test** (no PolyWorld checkout needed). Builds presets end to end and checks every
mesh, index and instance matrix.

```bash
node tests/smoke.mjs                 # twelve presets, at least one per collection, and the gardens
node tests/smoke.mjs rose,iris       # chosen presets
node tests/smoke.mjs --all           # all 468
```

**PolyWorld parity.** Each `tests/harness/*.mjs` mirrors a Lambda harness in
`tests/lambda/`. `parity.sh` runs both on the same preset ids and compares the
JSON numerically (relative tolerance, default 1e-6).

```bash
POLYWORLD_ROOT=<checkout> LAMBDA_ROOT=../Lambda tests/parity.sh catalog rose,anthurium
POLYWORLD_ROOT=<checkout> LAMBDA_ROOT=../Lambda tests/parity.sh compose sunflower 1e-9
```

`stage` compares the catalog models at another bloom stage, given in `STAGE`:
100 is full bloom, up to 100 is flowering, above 100 fruit and above 200 dry.
Fungi stop at 200.

```bash
STAGE=160 POLYWORLD_ROOT=<checkout> LAMBDA_ROOT=../Lambda tests/parity.sh stage impatiens,amanita-muscaria
```

Two harnesses cover the 26 Plant-hosted presets. `hosted` compares the
finished model, Flora organs and painted textures included (texture PNGs are
decoded to RGBA, row zero first). `host` compares only the woody Plant host
before `compose.hosted` mounts Flora's organs, with its rig links, leaf frames
and organ slots. When the documents list several presets, `compare.mjs` also
prints one line per preset.

```bash
POLYWORLD_ROOT=<checkout> LAMBDA_ROOT=../Lambda tests/parity.sh hosted fuchsia,cherry,sunflower
POLYWORLD_ROOT=<checkout> LAMBDA_ROOT=../Lambda tests/parity.sh host camellia,almond
STAGE=160 POLYWORLD_ROOT=<checkout> LAMBDA_ROOT=../Lambda tests/parity.sh hosted cherry,almond
```

With `STAGE` set, `hosted` grows the presets at that bloom stage, so the
host's canopy carries Plant's own buds, flowers or fruit around the mounted
Flora organs.

`landscape` compares the garden page's scenes. Its ids are PolyWorld's study
numbers: 4 (ribbon), 5 (island) and 6 (rose walk). Each run plants the bed at
seed 20 and compares the whole scene description, from the camera, lights and
textures to the site meshes and every flower instance.

```bash
POLYWORLD_ROOT=<checkout> LAMBDA_ROOT=../Lambda tests/parity.sh landscape 4,5,6
```

**Fitter parity.** Builds and fits presets with the JavaScript fitter (Plant
presets through `compose.generate`, which fits the mounted organs) and sends
every query to PolyWorld's native helper (`flora/temp/mesh-fit`, built by
`flora/tools/mesh_fit.sh build`). The two must answer identically.

```bash
node tests/fit_check.mjs <checkout>/flora/temp/mesh-fit rose,babys-breath
```

**Speed and identity.** `tools/bench.mjs` builds presets in worker threads,
reports time per phase (growth, fitting, surfaces) and fingerprints every
finished model. Compare a change against a saved run; any model that is not
bit-identical is reported.

```bash
node tools/bench.mjs --all --jobs 4 --out before.json
node tools/bench.mjs --all --jobs 4 --base before.json
node tools/bench.mjs --all --jobs 1 --lanes 3 --base before.json   # 4 fitter threads
```

**African marigold.** Check the preset tables against uncached placements and
exercise cache invalidation. Run the optional browser benchmark alongside
`node tools/serve.mjs` with Puppeteer installed. It measures navigation or
a control change through the next completed L0 frame, including startup,
generation, mesh transfer and drawing. The timing report depends on the
machine and network. Set `SITE` to compare with a different server.

```bash
node tests/placements.mjs
node tests/marigold.mjs
FIREFOX_BIN=/path/to/firefox node tests/marigold.mjs
```

**Fitter threads.** `tests/lanes.mjs` builds presets on one thread, keeping
every fit query, then answers each query again with extra fitter threads
(`src/fit/lanes.js`). Every answer must be identical.

```bash
node tests/lanes.mjs                          # five presets, 3 extra threads
node tests/lanes.mjs camellia,scabiosa --lanes 1
node tests/lanes.mjs african-marigold --lanes 6
node tests/lanes-stall.mjs                     # lost trial worker and lost placement worker
```

