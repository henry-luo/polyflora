# Using PolyFlora

[Back to the README](../README.md) · [Recipes](#recipes) · [Use the models](#use-the-models) · [Command line](#command-line) · [Run it locally](#run-it-locally)

## Recipes

A recipe names a preset and any settings you changed. Omitted settings use the preset's defaults, and every value is clamped to its slider's range. Lengths are millimetres.

```json
{
  "version": 2,
  "generator": "flora",
  "standalone": true,
  "plant": { "id": "rose", "seed": 27, "stems": 7, "tint": [0.85, 0.2, 0.42] }
}
```

`"standalone": true` grows one of the 26 Plant-hosted plants as Flora's own specimen; other presets ignore it. Each preset lists its settings as `[key, label, min, max, step]` in `catalog.LIBRARY[i].controls`. Two optional top-level fields set the surface: `"textures": false` turns off the tissue atlas, and `"resolution"` sets the atlas size to 64, 128 (the default), 256 or 512.

## Use the models

**GLB.** Each organ group (stem, leaf stages, flower stages, buds, fruit) becomes one mesh with vertex colours (`COLOR_0`) and a shared 128-pixel tissue atlas for base colour, normal, occlusion and roughness. A Plant host adds its wood and foliage meshes with their own painted textures; the leaf cards use an alpha cutout. The instanced export keeps one copy of each organ and its placements. If your tool does not read `EXT_mesh_gpu_instancing`, use **GLB (baked)**.

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const gltf = await new GLTFLoader().loadAsync('rose-27.glb');
scene.add(gltf.scene);
```

**In code.** The same modules run in the browser and in Node 22 or later:

```js
import * as compose from './src/compose.js';

const model = compose.generate(compose.recipe('lavender', { stems: 9 }));
for (const group of model.groups) {
  // group.mesh: positions, normals, colours, uvs, indices
  // group.matrices: column-major 4×4 instance poses
  // Units: model.metres_per_unit (0.001 for Flora, 1 for Plant hosts)
  console.log(group.kind, group.matrices.length);
}
```

In the viewer, `window.polyflora` exposes the scene, the current state and the catalogue for scripting from the console.

## Command line

The npm package installs a `polyflora` command for Node.js 22 or later. Run `polyflora help <command>` for the full list of options.

```bash
npm install -g polyflora    # or prefix each command with npx
```

### Find a model

`list` prints every model. `query` prints the models that match all of its words and filters. Words match the start of any word in a model's ID, English, Chinese or Latin name, other common names, family, order or groups. Case and accents don't matter, and Chinese names match anywhere. The best name matches come first.

```bash
polyflora query rose
polyflora query --alias "jerusalem sage"           # other common names only
polyflora query --group cacti --family cactaceae   # groups and families match a name or its start
polyflora list --kind cone --ids                   # plant, fungus, cone or nut
polyflora info lavender                            # names, facts, links and settings
polyflora groups                                   # Floristry, Cacti, Orchids, Wildflowers, Cones…
```

`--json` prints each record with its `id`, `title`, `latin`, `zh`, `family`, `order`, `groups`, `also` (other common names), `kind` and `hosted` (grown on a Plant host). `--ids` prints one ID per line for scripts. A misspelt ID gets suggestions, such as `rose` for `rosee`.

### Export GLB and PNG

```bash
polyflora export rose                                         # rose-27.glb, L0 with GPU instancing
polyflora export rose --level 2 --baked -o rose-mobile.glb    # merged instances
polyflora export rose --stage fruit --set stems=9 --seed 42   # change the recipe
polyflora export my-rose.flora.json -o my-rose.glb            # a recipe saved from the editor
polyflora export lavender -f png -s 1600x900 --view front --background transparent
polyflora query --group orchids --ids | xargs polyflora export -f png -o orchids/
```

| Option | Effect |
|---|---|
| `-f`, `--format` | `glb` or `png`. Without it, the extension of `--out` decides, else GLB. |
| `-o`, `--out` | A file; a directory, for several models or with a trailing `/`; or `-` for standard output. Without it, files are named as the editor's downloads, such as `rose-27-L1-baked.glb`, in the current folder. PNG names add the view unless it is three-quarter. |
| `-l`, `--level` | `0` full, `1` game, `2` mobile or `3` billboard. |
| `--baked` | GLB only: merge every instance into one mesh per organ group, for tools without `EXT_mesh_gpu_instancing`. |
| `--set key=value` | Change a recipe setting. Repeat it for more settings. `polyflora info <id>` lists the keys and ranges. |
| `--seed`, `--stage`, `--tint` | The seed; `bud`, `bloom`, `fruit` or `wither` (or 0–300); and a petal tint such as `d8336b`. |
| `--standalone`, `--no-textures`, `--resolution` | As the [recipe fields](#recipes) of the same names. |
| `-s`, `--size` | PNG size, such as `1024` (the default) or `1600x900`, up to 8192 pixels. |
| `--view` | `three-quarter` (the editor's view), `front`, `side`, `back` or `top`, at the editor's framing distance. |
| `--background` | `studio` (the editor's backdrop), `transparent` or a colour such as `#ffffff`. |
| `--lighting`, `--no-ground` | `open` or `forest` light; no floor shadow or ground. |
| `--threads` | Fitter threads, 1–4 (default 4). The models are identical on any count. |
| `--json`, `-q` | Print a JSON summary of the files written; print no progress lines. |

GLB export at L0–L2 runs in Node. It uses the editor's meshes and materials and writes the same glTF as **Download GLB**, with identical geometry and texture pixels. PNG images and L3 billboards are drawn by the editor itself in a headless browser, with its lights, backdrop and framing. The command looks for a browser in this order: `--browser <path>`; the `POLYFLORA_BROWSER`, `PUPPETEER_EXECUTABLE_PATH` or `CHROME_PATH` variable; an installed Chrome, Chromium, Edge or Brave; and a browser downloaded by Puppeteer. Where there is none, run `npx @puppeteer/browsers install chrome-headless-shell@stable` and pass the path that it prints. The browser runs without a window and talks to PolyFlora over a pipe, so no port is opened. Several models in one command share one browser.

A recipe file must be a Flora v2 recipe. Explicit Plant host settings work in GLB export at L0–L2. The editor replaces them with the preset's own host, so PNG and billboard export stop with an error instead.

### Open the editor

```bash
polyflora ui                     # http://localhost:8080, or the next free port
polyflora ui rose --set stems=9  # open a plant with recipe changes
polyflora ui --port 9000 --no-open
```

The package serves the editor with its own copy of three.js, so it works offline. It sends the cross-origin isolation headers that let the fitter use extra threads. The species wiki and garden links open the public site. `--host 0.0.0.0` lets other computers on your network open the editor. Without HTTPS, their browsers grow plants on a single thread.

### Use from Node

```js
import { query, info, exportGLB, exportPNG, Renderer, makeRecipe } from 'polyflora';
import { writeFile } from 'node:fs/promises';

console.log(query({ group: 'cacti', limit: 3 }).map(r => r.id));
await writeFile('rose.glb', await exportGLB('rose', { level: 1, set: { stems: 9 } }));
await writeFile('agave.png', await exportPNG('queen-agave', { width: 800, height: 600, view: 'front' }));

// Draw many images with one browser.
const renderer = await Renderer.open();
for (const id of ['rose', 'tulip']) {
  const { bytes } = await renderer.render(makeRecipe(id), { format: 'png', background: 'transparent' });
  await writeFile(`${id}.png`, bytes);
}
await renderer.close();
```

`polyflora/library` exports the search functions alone. `polyflora/compose` and the other `polyflora/src/…` modules run in the browser as well as in Node.

## Run it locally

### Offline viewer and editor

Extract `polyflora-1.0.1.zip` from [Releases](https://github.com/henry-luo/polyflora/releases) and open `index.html` in a desktop browser with WebGL 2. Keep `polyflora.js` beside it. The editor includes three.js, the generator and all 1,206 previews. It runs directly from disk on one worker. The wiki, gardens and links created by **Share** open on the public site. See the [1.0.1 release notes](../RELEASE_NOTES.md).

### Run the source checkout

You need a browser with WebGL 2, module workers and JSON import attributes, such as Chrome or Edge 123+, Safari 17.2+ or Firefox 138+. The tools and tests need Node.js 22 or later.

```bash
git clone https://github.com/henry-luo/polyflora.git
cd polyflora
node tools/serve.mjs
```

Then open <http://localhost:8080>, or <http://localhost:8080/garden.html> for the garden demos. Any static file server works, for example `python3 -m http.server`. The checkout uses module workers and loads three.js from a CDN. Serve this copy of `index.html` over HTTP.

The fitter uses extra threads only when the page is cross-origin isolated, since they share memory. `tools/serve.mjs` sends the two headers this needs. Where a server cannot send them, as on GitHub Pages, the small service worker `sw.js` adds them, and the first visit reloads once. It normally uses up to four threads. African marigold uses up to seven for dense leaves and petals, leaving a core for the page. Add `?lanes=0` to the address (`http://localhost:8080/?lanes=0#rose`) to fit on one thread, or `?lanes=n` for n extra threads (at most 6). The viewer's status line shows the time and the number of threads used.

```bash
npm test            # builds 12 presets and the three gardens, and checks the meshes
npm run test:all    # all 1,095 presets (several minutes)
node tests/levels.mjs --all  # L0–L2 meshes for all 1,206 models
```

The library loads 112 × 112 transparent WebP previews as you scroll. The previews in `docs/cards/` come from the L0 models. To verify the viewer or rebuild these files, leave the server running and use a second terminal. Set `PORT` if the server uses a port other than 8080.

```bash
npm install --no-save --package-lock=false puppeteer@24
node tests/viewer.mjs --all   # include every preview in the browser check
node tools/thumbnails.mjs rose cone-26   # omit IDs to rebuild all previews
```

## Build the offline ZIP

From the repository root with Node.js 22 or later, run the following commands.

```bash
npm ci
npm run release
```

This writes `dist/polyflora-1.0.1.zip` and its SHA-256 checksum. The ZIP includes the HTML page, bundled JavaScript, release notes and licences. The build resizes the picker previews to 64 × 64 pixels. Model geometry and export textures keep their original detail.

To test a clean extraction with Puppeteer installed as above, run the following commands on macOS or Linux.

```bash
cd dist
shasum -a 256 -c polyflora-1.0.1.zip.sha256
dest=$(mktemp -d)
unzip -q polyflora-1.0.1.zip -d "$dest"
SITE="file://$dest/polyflora-1.0.1/index.html" node ../tests/viewer.mjs --all
```
