# PolyFlora 1.0

PolyFlora 1.0 brings the full botanical editor to a local browser tab. Start with a garden rose, change the stem count or petal colour, then export the plant for a 3D scene. The editor grows the geometry on your computer from a small recipe.

## Run the offline editor

1. Download **`polyflora-1.0.0.zip`** from the [release assets](https://github.com/henry-luo/polyflora/releases) and extract the whole folder.
2. Open **`index.html`** in a desktop browser with WebGL 2 enabled. Keep `polyflora.js` beside it. You can work offline without installing Node.js, starting a server or cloning the repository.
3. Pick a plant, move a slider and release it to regrow the model. Use **Download GLB** to save it. The arrow beside the button opens the other export options.

The ZIP includes three.js, the generator, preset recipes and small previews. It contains no prebuilt 3D models. The offline editor uses a single worker to place leaves and flowers, so dense plants may take longer to grow than in the [hosted editor](https://henry-luo.github.io/polyflora/).

## Highlights

- **Browse 1,194 models.** Search 1,083 presets across 137 families by English, Chinese or Latin name. Explore another 111 cones and nuts, including 12 with cutaway views.
- **Edit a recipe.** Adjust the seed, shape, colour and weathering. On supported plants, compare Bud, Bloom, Fruit and Wither from the same camera angle. Save a **Recipe JSON** file and reopen it with **Load** to continue editing.
- **Choose the detail level.** Switch between L0 Full, L1 Game, L2 Mobile and L3 Billboard. A billboard export captures the current view as a static two-triangle card.
- **Export for your scene.** The default GLB uses GPU instancing. Choose **GLB (baked)** for tools that lack `EXT_mesh_gpu_instancing` support. Both use metres and the selected level of detail. **Screenshot PNG** saves the current view.

## Online features

**Share** copies a public editor link containing your recipe settings. Opening the link, browsing the [species wiki](https://henry-luo.github.io/polyflora/doc/wiki/) or visiting the [three garden demos](https://henry-luo.github.io/polyflora/garden.html) requires internet access.

PolyFlora is released under the MIT licence. See `LICENSE` and `NOTICE.md` in the ZIP.
