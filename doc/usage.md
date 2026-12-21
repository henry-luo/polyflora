# Using PolyFlora

[Back to the README](../README.md) · [Recipes](#recipes) · [Use the models](#use-the-models) · [Run it locally](#run-it-locally)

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

## Run it locally

### Offline viewer and editor

Extract `polyflora-1.0.0.zip` from [Releases](https://github.com/henry-luo/polyflora/releases) and open `index.html` in a desktop browser with WebGL 2. Keep `polyflora.js` beside it. The editor includes three.js, the generator and all 1,194 previews. It runs directly from disk on one worker. The wiki, gardens and links created by **Share** open on the public site. See the [1.0 release notes](../RELEASE_NOTES.md).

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
npm run test:all    # all 1,083 presets (several minutes)
node tests/levels.mjs --all  # L0–L2 meshes for all 1,194 models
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

This writes `dist/polyflora-1.0.0.zip` and its SHA-256 checksum. The ZIP includes the HTML page, bundled JavaScript, release notes and licences. The build resizes the picker previews to 64 × 64 pixels. Model geometry and export textures keep their original detail.

To test a clean extraction with Puppeteer installed as above, run the following commands on macOS or Linux.

```bash
cd dist
shasum -a 256 -c polyflora-1.0.0.zip.sha256
dest=$(mktemp -d)
unzip -q polyflora-1.0.0.zip -d "$dest"
SITE="file://$dest/polyflora-1.0.0/index.html" node ../tests/viewer.mjs --all
```
