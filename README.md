# PolyFlora

Procedural flowers, cut stems, succulents, cacti, garden plants, wildflowers, orchids and other epiphytes, and mushrooms, grown in your browser with [three.js](https://threejs.org). Pick one of **1,083 presets** or 111 cones and nuts, edit its recipe, orbit the result and export it as glTF. Every model is generated locally in a Web Worker. There is no build step and nothing to install.

**[Open the live demo](https://henry-luo.github.io/polyflora/)** · [Rose](https://henry-luo.github.io/polyflora/#rose) · [Queen Victoria agave](https://henry-luo.github.io/polyflora/#queen-agave) · [Golden barrel](https://henry-luo.github.io/polyflora/#golden-barrel) · [Cherry tree](https://henry-luo.github.io/polyflora/#cherry) · **[Species wiki](https://henry-luo.github.io/polyflora/doc/wiki/)** · **[Gardens](https://henry-luo.github.io/polyflora/garden.html)**

PolyFlora is part of [PolyWorld](https://github.com/henry-luo/polyworld), an open library that aims to become the largest collection of procedural 3D models: photorealistic, physically and biologically accurate, modular, highly configurable, animated and rich in metadata, and as easy for AI agents to use as for people. PolyFlora releases **Flora**, PolyWorld's flower and garden-plant generator. Flora is developed in [Lambda Script](https://github.com/henry-luo/lambda) and ported here, module by module, to plain JavaScript. Its sibling, [PolyPlant](https://github.com/henry-luo/polyplant), does the same for Plant, PolyWorld's generator of trees, shrubs and grasses.

**[Garden demos](https://henry-luo.github.io/polyflora/garden.html)**: three planted landscapes grown from Flora's bedding forms. Click a picture to walk around it in 3D.

| | | |
|:-:|:-:|:-:|
| [![Ribbon: a curving border along a timber fence](docs/images/garden-ribbon.jpg)](https://henry-luo.github.io/polyflora/garden.html#ribbon) | [![Island: a sunny island bed by a drive](docs/images/garden-island.jpg)](https://henry-luo.github.io/polyflora/garden.html#island) | [![Rose walk: standard roses in a long curved island bed](docs/images/garden-walk.jpg)](https://henry-luo.github.io/polyflora/garden.html#walk) |
| [Ribbon](https://henry-luo.github.io/polyflora/garden.html#ribbon) · fence border | [Island](https://henry-luo.github.io/polyflora/garden.html#island) · sunny island | [Rose walk](https://henry-luo.github.io/polyflora/garden.html#walk) · curved island |

| | | | | |
|:-:|:-:|:-:|:-:|:-:|
| ![Garden rose](docs/images/rose.jpg) | ![Bougainvillea](docs/images/bougainvillea.jpg) | ![Queen Victoria agave](docs/images/queen-agave.jpg) | ![King protea](docs/images/king-protea.jpg) | ![Sunflower](docs/images/sunflower.jpg) |
| Garden rose | Bougainvillea | Queen Victoria agave | King protea | Sunflower |
| ![Baby's breath](docs/images/babys-breath.jpg) | ![Golden barrel cactus](docs/images/golden-barrel.jpg) | ![Lavender](docs/images/lavender.jpg) | ![Pink and peach garden tulips](docs/images/tulip.jpg) | ![Turkish sage](docs/images/turkish-sage.jpg) |
| Baby's breath | Golden barrel | Lavender | Garden tulip | Turkish sage |
| ![Snapdragon](docs/images/snapdragon.jpg) | ![Pansy](docs/images/pansy.jpg) | ![Crown anemone](docs/images/anemone.jpg) | ![African lily](docs/images/agapanthus.jpg) | ![Zinnia](docs/images/zinnia.jpg) |
| Snapdragon | Pansy | Crown anemone | African lily | Zinnia |

**[Explore 264 flower forms](doc/flower-forms.md)** in colour and with a neutral material. Ten close-up studies show how PolyFlora shapes tulip rims, chrysanthemum rays, orchid lips, filaments and spurs.

| Colour | Neutral |
|:--:|:--:|
| [![Atlas of 264 flower forms in colour](doc/flower-forms-colour.jpg)](doc/flower-forms-colour.jpg) | [![The same 264 flower forms in a neutral material](doc/flower-forms-neutral.jpg)](doc/flower-forms-neutral.jpg) |

## What makes PolyFlora different

| | |
|---|---|
| **Photorealistic** | Physically based materials, with light passing through the leaves. The 26 Plant-hosted species paint their own bark and leaf textures. |
| **True to life** | 1,083 presets in 137 botanical families, each grown through **Bud**, **Bloom**, **Fruit** and **Wither** from the same seed. Named cultivars, such as the tulip 'Queen of Night', cut stems and dried bunches, and 111 cones and nuts, twelve of which open in cutaway. |
| **Collision-free** | A triangle-level fitter poses every leaf, flower, bud and fruit so that no two organs pass through each other. |
| **Modular** | Flora shares PolyWorld's botany modules with Plant. 26 presets grow Flora's flowers and fruit on a whole plant from Plant, and the gardens plant 26 bedding forms together. |
| **Highly configurable** | Every preset is a recipe: the seed, stems, height, spread, bloom size and opening, ageing, weathering, cultivar tint and more. Share the result as a link or as JSON. |
| **Rich in metadata** | English, Chinese and Latin names, botanical family and order, and a wiki page with a facts table, an article and, for 1,066 presets, a reference photo. |
| **Human and AI friendly** | ES modules that run in the browser and in Node, with no build step. The results are deterministic: fitting on several threads gives the same models, bit for bit, as fitting on one. |

## What you can do

<table>
  <tr>
    <th scope="row" align="left">Browse</th>
    <td>1,083 presets in 137 botanical families, plus groups such as Floristry, Succulents, Cacti, Orchids, Bromeliads, Ferns, Fungi, Wildflowers, Urban gardens, Exotic species, Cones and Nuts. Search by English, Chinese (中文) or Latin name.</td>
  </tr>
  <tr>
    <th scope="row" align="left">Edit</th>
    <td>Change any preset's recipe: seed, stems, height, spread, bloom size and opening, leaf nodes and scale, colour variation, ageing, weathering, asymmetry and more. Cut flowers also come as a cut stem, a bunch or a dried bunch, and bougainvillea has nine bract palettes. A cultivar tint recolours petals and bracts.</td>
  </tr>
  <tr>
    <th scope="row" align="left">Grow without collisions</th>
    <td>Leaves, flowers, buds and fruit are posed so their triangles do not intersect. A triangle-level fitter tries rotations and scales around each organ's attachment point.</td>
  </tr>
  <tr>
    <th scope="row" align="left">Export</th>
    <td>GLB with instanced organs (<code>EXT_mesh_gpu_instancing</code>), baked GLB with every instance merged, recipe JSON and PNG screenshots. Models are in metres.</td>
  </tr>
  <tr>
    <th scope="row" align="left">Share</th>
    <td>Click <strong>Share</strong> to copy a link to your preset and recipe changes, for example <code>#rose&amp;stems=7&amp;tint=d8336b</code>.</td>
  </tr>
  <tr>
    <th scope="row" align="left">Script</th>
    <td>The generator is a set of ES modules. Call <code>compose.generate(recipe)</code> in the browser or in Node.</td>
  </tr>
  <tr>
    <th scope="row" align="left">Visit a garden</th>
    <td>The <a href="https://henry-luo.github.io/polyflora/garden.html">garden demos</a> plant three landscapes from 26 bedding forms: a ribbon border along a fence, a driveway island and a rose walk, with 76, 66 and 80 crowns. Each opens from its reference camera and grows in a second or two. Orbit, pan and zoom around it.</td>
  </tr>
  <tr>
    <th scope="row" align="left">Read</th>
    <td>The <a href="https://henry-luo.github.io/polyflora/doc/wiki/">species wiki</a> has a page for each of the 1,083 presets, with a facts table and the live 3D model. Every page also has notes on the species, and 1,066 have a photo. Where no free photo of a named cultivar exists, the page shows a similar plant of the same species, or no photo: 17 tulip and chrysanthemum cultivars have none. The cones and nuts have no pages of their own.</td>
  </tr>
</table>

## Start here

**[PolyFlora 1.0 offline editor](RELEASE_NOTES.md)** · Extract `polyflora-1.0.0.zip` from [Releases](https://github.com/henry-luo/polyflora/releases) and open `index.html`. The ZIP includes all 1,194 presets and previews. It runs without a server or a network connection.

1. Open the [live demo](https://henry-luo.github.io/polyflora/), or [run PolyFlora locally](doc/usage.md#run-it-locally).
2. Pick a thumbnail or name on the left. Filter by family or group, or search for `月季`, `Rosa`, `cactus` or `dried`.
3. Move a slider. The plant regrows when you release it. **Randomise** picks a new seed and variation seed, and **Reset** restores the preset.
4. Click **Download GLB** in the top bar. Open the arrow menu for a baked GLB, [recipe JSON](doc/usage.md#recipes) or PNG screenshot. Use **Load** next to **Recipe** to reopen a saved recipe.

### Life stage

Choose **Bud**, **Bloom**, **Fruit** or **Wither** below the plant name. The plant regrows with the same seed, camera and level of detail. **Fruit** is available for presets with modelled fruit, capsules or seed heads. **Reset** restores the preset's original stage.

Shared links and recipe JSON keep the stage in `plant.bloomStage`. The four buttons select 0, 100, 200 and 300 respectively. Loading an intermediate value preserves it until you choose a stage. Non-flowering specimens omit these buttons. Cones and nuts keep their continuous **Stage** slider.

### View and export detail

Each preset, shared link and imported recipe opens at **L0 Full**. The default view frames the entire specimen in **Open daylight** against a **Studio** background. Switch to **Forest light** for a stronger directional light or **Plain** to choose a solid background colour. **Focus bloom** cycles through the available flower heads on a 3D mesh.

| Level | What you see and export |
|---|---|
| **L0 Full** | All the fitted organs and surface detail. |
| **L1 Game** | Fewer triangles along the original stems, leaf blades and flower surfaces. |
| **L2 Mobile** | Coarser surfaces with the same instance placements. The triangle count depends on the plant. |
| **L3 Billboard** | A two-triangle plane with a transparent 512 × 512 image. Orbiting or auto-rotating updates that image from L0. The GLB stores a static image of the chosen angle. |

Both [GLB options](doc/usage.md#use-the-models) export the selected level. The viewer keeps the level when you edit a slider. **Frame plant** returns to the full view. The species wiki opens the selected plant’s page, or the index for cones and nuts.

## The flora library

| Collection | Presets | Examples |
|---|---:|---|
| Garden plants | 583 | rose, sunflower, lavender, peony, foxglove, lupin, iris, hydrangea, bougainvillea, Bolander's lily, western columbine |
| Floristry | 50 | anthurium, king protea, baby's breath, pampas grass, eucalyptus, ornamental cabbage |
| Succulents and cacti | 127 | Queen Victoria agave, golden barrel, echeveria, houseleek, pachypodium, euphorbia, Christmas cactus, chollas |
| Turkish sage | 1 | *Phlomis russeliana*, the first Flora model |
| Exotic flowers | 60 | flame lily, giant granadilla, black bat flower, titan arum, purple pitcher plant, waratah, tall kangaroo paw, blood lily, winter aconite |
| Orchids, tulips and chrysanthemums | 100 | 40 orchids (moth orchid hybrids such as 'Storyline', and species orchids), 30 tulips such as 'Queen of Night' and species tulips, 30 chrysanthemums such as the exhibition form 'Derek Bircumshaw' |
| Cones and nuts | 111 | 47 conifer cones, such as Douglas fir, and 64 nuts and acorns; twelve can be shown in cutaway |

455 of the garden plants and succulents were imported into PolyWorld from the PlantGen and ProcThreeTree collections. They grow through Flora's garden and desert generators like the other presets.

In PolyWorld, 26 of these plants grow on a whole-plant host from Plant, PolyWorld's TreeGen-based plant generator (released as [PolyPlant](https://github.com/henry-luo/polyplant)), and PolyFlora grows them the same way:

| Plant host | Presets |
|---|---|
| Crop | sunflower |
| Kitchen-garden carrot | Queen Anne's lace |
| Fern | leatherleaf fern |
| Wild grass, with Plant's own blades and plumes | pampas grass, hare's-tail grass |
| Climbing rose | Banks' rose |
| Woody shrub, with Flora's flowers mounted on it | bigleaf hydrangea, king protea, fuchsia, ixora, dog rose, Japanese quince, banksia, mock orange, gardenia, lilac, camellia, firebush, rugosa rose, forsythia, pincushion protea |
| Woody tree, with Flora's flowers or fruit mounted on it | cherry, golden chain, southern magnolia, silk tree, almond |

The woody hosts paint their own bark and leaf textures. Flora fits its flowers to the host's flower cards and replaces them, keeping the native card wherever a flower would collide. Tick **Standalone Flora specimen**, or add `"standalone": true` to the recipe, to see Flora's own specimen of these plants instead.

## The species wiki

`doc/wiki/` holds one static page per preset, plus an index with a search box. Each page shows a photo of the real plant, about 150–200 words on it, a facts table and the PolyFlora model in a frame (`?embed#id`, the viewer without its panels). Plant pages cover description, origin, cultivation and uses; fungus pages cover description, habitat and range, edibility, and uses and culture. A preset without a text says "No description yet."

- **Text.** `doc/wiki/text/<id>.md` holds each page's facts as `key: value` lines (`order`, `native`, `type`, `size`, `flowering`, `hardiness`, `light`, `also`, `photo`; fungi use `habitat`, `season` and `edibility` in place of `flowering`, `hardiness` and `light`), then a `---` line, then the article in light Markdown. `[[id]]` or `[[id|words]]` links to another page.
- **Photos.** `node tools/wiki-photos.mjs` finds a photo on Wikimedia Commons for each species that lacks one and records it, with its author and licence, in `doc/wiki/photos.json`. The pages link to the photos on Commons, and each caption credits its author. To choose a different photo, add `photo: File:Name.jpg` to the species' facts and run the tool again with its id, for example `node tools/wiki-photos.mjs rose`. `photo: none` keeps a species without a photo when no correct free one exists. It pauses between requests to stay within Wikimedia's rate limit, so a full `--refresh` takes several minutes.
- **Pages.** `node tools/wiki.mjs` writes the pages, the index and `wiki.css` from the texts, the photos and the preset catalogue. `--check` lists presets without a text or photo.

The wiki's text is under the MIT licence with the rest of PolyFlora. Each photo keeps its own licence, given in its caption.

## Model standards

PolyFlora follows [the standards that every PolyWorld model shares](https://github.com/henry-luo/polyworld#one-standard-for-every-model), with PolyPlant, PolyAqua and PolyAnimal.

| | |
|---|---|
| **One catalogue** | Each preset has a stable ID, such as `rose` or `queen-agave`, and one entry in [PolyWorld's shared catalogue](https://github.com/henry-luo/polyworld#one-catalog). A species that Plant and Flora can both grow resolves to that one entry, and every cone and nut points back to the tree that bears it. |
| **Levels of detail** | **L0 Full**, **L1 Game** and **L2 Mobile** come from Flora's surface grids, with the same instance placements at every level, and **L3 Billboard** is captured from L0. Every level keeps the plant's silhouette. |
| **Units and axes** | Metres, right-handed, Y up. |
| **Format** | glTF 2.0 with physically based materials. Instanced organs use `EXT_mesh_gpu_instancing`, and the baked GLB merges every instance for tools without it. |
| **Provenance** | [NOTICE.md](NOTICE.md) credits the ProcThreeTree brushes and forms and the SeedThree textures. Each wiki photo credits its author and licence. |

## Quality and testing

PolyFlora goes through [PolyWorld's model QA](https://github.com/henry-luo/polyworld#model-qa-and-testing): automatic checks that measure every preset, then a review by eye against the real plant.

| Check | What it proves |
|---|---|
| **Parity with PolyWorld** | `tests/parity.sh` compares PolyFlora's models with PolyWorld's for the same recipes. Fitted models match to within 2e-9, the 26 Plant-hosted plants to within 3e-10 and the three gardens to within 2e-8. [More below](#how-polyflora-follows-polyworld). |
| **Collision-free organs** | `tests/fit_check.mjs` confirms that the fitter returns exactly what PolyWorld's native fitter returns. `node tools/bench.mjs --all` fingerprints every model, to confirm that fitting on several threads stays bit-identical. |
| **Grow every preset** | `npm run test:all` grows all 1,083 presets end to end and checks their meshes, instance matrices and fitting. |
| **Levels of detail** | `node tests/levels.mjs --all` checks the L0, L1 and L2 meshes of all 1,194 models. |
| **Viewer and gardens** | `node tests/viewer.mjs --all` checks the viewer and every preview in a headless browser. `tests/switch.mjs` switches plants while requests are in flight, and `tests/garden.mjs` checks orbiting in the gardens. |
| **Wiki** | `node tools/wiki.mjs --check` lists any preset without an article or a photo. |

Tests cannot tell whether a flower looks right, so PolyWorld also compares models with photographs of the real species: the silhouette, proportions, colours and surface detail, at every level and life stage. The [species wiki](https://henry-luo.github.io/polyflora/doc/wiki/) shows a photo beside every live model, so anyone can make the same comparison.

## How PolyFlora follows PolyWorld

Flora is developed in PolyWorld, in Lambda Script, with Radiant as its viewer. PolyFlora is synchronised and released from there.

- **One module per source.** `src/flora/garden.js` is `flora/garden.ls`, with the same functions in the same order. The first comment of each module names its source, so a sync ports only the diffs of the files that changed. `src/lambda/` holds the small part of Lambda's runtime the ports rely on.
- **The fitter.** In PolyWorld, organ fitting runs in a native C++ helper (`mesh_fit.cpp`). `src/fit/` ports it, including libc++'s `nth_element`, so the collision hierarchy groups triangles in the same way. The port adds JavaScript-only speedups, listed at the top of `src/fit/mesh_fit.js`, that leave every answer unchanged. On a cross-origin isolated page, and in Node, it shares trial poses across threads (`src/fit/lanes.js`). Dense batches can also divide whole organs among workers. Each worker checks every relevant earlier placement before accepting a trial, preserving the single-threaded result. Measured the same way, all 306 presets now generate about nine times faster than in PolyFlora 0.1.0; on an 8-core laptop the slowest takes about 4 s on one thread and 2.3 s on four. `node tools/bench.mjs --all --out times.json` times every preset and fingerprints each model; run it again with `--base times.json` after a change, to confirm that every model is still bit-identical (`--lanes n` adds n fitter threads per job, at most 6).
- **Interactive edits.** The editor keeps a bounded cache of recent placement queries. It reuses a fit only when the full numeric input matches. African marigold also ships with preset placement indices in `data/flora/placements.json`. The worker checks the preset geometry before using them and still builds the full meshes, materials and export data locally. After changing the generator or solver, regenerate this file with `node tools/placements.mjs` and verify it with `node tests/placements.mjs`.
- **Tracking.** `sync.json` records a hash of every PolyWorld source and data file as last ported. `node tools/sync.mjs status --source <checkout>` lists the sources that have changed since. `node tools/sync.mjs data` copies the JSON tables, and `node tools/sync.mjs mark` records a finished sync. PolyWorld's sources are not public yet, so these tools are for maintainers with a PolyWorld checkout.
- **Parity.** Before a release the ports are compared with PolyWorld's output for the same recipes (`tests/harness/` holds the JavaScript side). For this release, generated meshes and poses match PolyWorld to within 1e-6 for all 156 garden, 50 florist, 59 arid, 43 epiphyte, 33 urban, 36 fungus and 50 wildflower presets, apart from the leaf poses noted below. The 162 epiphyte, urban, fungus and wildflower presets also match at bud, fruiting and withering stages (`tests/parity.sh stage`). Fitted, surfaced models at the default bloom stage (`tests/parity.sh compose`) match to within 2e-9 for all 442 Flora presets, with the same exceptions. The 26 Plant-hosted presets, with their painted bark and leaf textures and mounted Flora organs, match PolyWorld to within 3e-10 (`tests/parity.sh hosted`). Every fitter query from all 468 presets returned exactly what the native helper returns (`tests/fit_check.mjs`). The latest sync added the imported presets, the cones and nuts, and changes to existing generators; a sample of 25 imported and changed presets, 9 cones and nuts (whole and in cutaway) and 4 Plant-hosted presets matches PolyWorld to within 3e-10, including bud and fruit stages. Queen Anne's lace, which now grows on Plant's kitchen-garden carrot, matches to within 6e-12 at its default stage and when flowering, fruiting and dry (`tests/parity.sh hosted`). The most recent sync added 60 exotic flowers and 100 cultivated orchids, tulips and chrysanthemums, new flower forms such as campion, crocus, edelweiss, trillium and bloodroot, and seed capsules on the epiphytic orchids. All 160 new presets and 18 presets that use the new forms match PolyWorld to within 2e-9 (`tests/parity.sh catalog`). Six orchids with seed capsules and 12 other presets also match at bud, fruiting and dry stages, and four Plant-hosted presets match at their default stage, the cherry and almond also when fruiting. The three garden landscapes match PolyWorld's scene descriptions at seed 20, with every crown, organ mesh, instance, site mesh, light and camera within 2e-8 (`tests/parity.sh landscape 4,5,6`).

### Known differences

- JavaScript's `Math.sin`, `Math.cos` and `Math.pow` can differ from the C library in the last bit. Contact solving amplifies a few of these near-ties, so a small number of leaves in the rose, damask rose, wisteria, butterfly pea, Mexican snowball and some leafy succulents can sit at slightly different angles than in PolyWorld.
- PolyWorld's version 3 Flora recipes, which grow a plant through its botanical lifecycle, are not ported. They stop with a "not ported" error.
- PolyFlora ports the Plant routes that the 26 hosted presets use, at their default settings. Other Plant paths (palms, conifers, bananas, orchard trees, spices, growth simulation, habits other than natural, close-up crowns, shader graphs and editable rebuilds) stop with a "not ported" error.
- The garden page draws PolyWorld's scene descriptions with three.js instead of Radiant. It decodes vertex colours from sRGB and scales light intensities by π, as Radiant does. Radiant's soft backlighting of leaves is not drawn, so the beds are a little darker, and the distant tree cards are a little lighter. PolyWorld's other garden studies, its editor and its stones are not ported.
- The generator API returns full detail. The viewer derives its own lower levels using Flora’s surface grids, cone and nut builders, and [PolyPlant’s](https://github.com/henry-luo/polyplant) sampling and lighting code. Reduced meshes reuse the L0 fit without repeating collision repair. PolyWorld’s card atlases, spine relief panels, foliage mip chains and wind animation are outside this release.

## Project structure

```
index.html            viewer page (importmap for three.js)
garden.html           garden demos: three planted landscapes
src/
  compose.js          recipe → fitted, surfaced specimen
  flora/              Flora generators, one module per flora/*.ls
  botany/             shared organ, patch and brush geometry (botany/*.ls)
  plant/             Plant hosts (plant/*.ls): the routes of the 26 hosted presets
  garden/             the three landscapes: layout, site, fittings and scene (garden/*.ls)
  fit/                organ fitter (port of the native mesh_fit helper; lanes.js adds threads)
  lambda/             Lambda runtime helpers used by the ports
  viewer/             three.js scene, page logic and generator workers, for the viewer and the gardens
data/                 preset tables copied from PolyWorld
assets/               ground and horizon textures for the gardens
tests/                smoke test and PolyWorld parity harnesses
tools/                local server, PolyWorld sync and wiki builder
doc/usage.md          recipes, model usage and local setup
doc/flower-forms.md   colour and neutral atlases, close-ups and design notes
doc/wiki/             species wiki: generated pages, text/ sources and photos.json
docs/images/          gallery renders
```

## The PolyWorld family

| Project | Subjects | Models |
|---|---|---:|
| [PolyPlant](https://github.com/henry-luo/polyplant) | Trees, shrubs, grasses, ferns, crops and climbers | 978 |
| [PolyFlora](https://github.com/henry-luo/polyflora) | Flowers, succulents, cacti, orchids, wildflowers, mushrooms, cones and nuts | 1,194 |
| [PolyAqua](https://github.com/henry-luo/polyaqua) | Fish, corals, invertebrates, marine mammals, water plants and aquarium scenery | 626 |
| [PolyAnimal](https://github.com/henry-luo/polyanimal) | Insects, arachnids, molluscs, reptiles, amphibians, myriapods and crustaceans, with their life stages | 1,553 |

PolyWorld's shared catalogue holds 6,421 models, and 2,098 of them are still to be released. Coming soon are **PolyGarden**, to design gardens and walk through them, **PolyInterior**, with 600 interior designs from around the world, and **PolyStudio**, an offline editor for every PolyWorld model, developed in Lambda Script. [Read more on PolyWorld](https://github.com/henry-luo/polyworld#coming-soon).

## Credits

Many of Flora's botanical brushes, its random generator and several arid forms are ports of [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) (TreeGen Studio) by SamG-Coder and contributors, made by way of PolyWorld's Plant. [NOTICE.md](NOTICE.md) has its MIT licence. The gardens' ground and horizon textures come from [SeedThree](https://github.com/SkyeShark/SeedThree) by SkyeShark, also under the MIT licence. The viewer uses [three.js](https://threejs.org).

## Licence

[MIT](LICENSE)
