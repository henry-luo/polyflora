// Generates Flora models off the main thread. src/viewer/build.js describes
// the arrays that travel back.
import { build, hasPlacements } from './build.js';
import * as batch from '../flora/mesh_batch.js';
import * as lanes from '../fit/lanes.js';

// Extra fitter threads (src/fit/lanes.js). They need a cross-origin isolated
// page: tools/serve.mjs sends the headers and sw.js adds them on static
// hosts. Dense presets can share whole placements between more helpers.
// Retain the smaller pool for ordinary specimens and honour ?lanes=0.
const asked = new URL(self.location.href).searchParams.get('lanes');
const cores = navigator.hardwareConcurrency || 1;
let poolSize, ready;

self.onmessage = async (event) => {
  const { id, recipe, reportProgress } = event.data;
  const helpers = asked !== null ? +asked : hasPlacements(recipe.plant.id) ? Math.min(lanes.MAX_HELPERS, cores - 1) : Math.min(3, cores - 2);
  if (poolSize !== helpers) {
    poolSize = helpers;
    ready = Promise.race([lanes.startBrowser(helpers), new Promise(resolve => setTimeout(resolve, 3000))]);
  }
  await ready;
  // Let the viewer distinguish a long series of successful fit queries
  // from an unresponsive worker. Thumbnail jobs expect only the final data.
  let last = -Infinity;
  const progress = () => {
    const now = performance.now();
    if (now - last < 1000) return;
    last = now;
    self.postMessage({ id, progress: true });
  };
  if (reportProgress) { progress(); batch.observe(progress); }
  try {
    const { data, transfer } = build(recipe, { levels: event.data.preview ? [] : [1, 2], progress: reportProgress ? progress : null });
    self.postMessage({ id, ...data }, transfer);
  } catch (error) {
    self.postMessage({ id, ok: false, error: String(error?.message ?? error) });
  } finally {
    if (reportProgress) batch.observe(null);
  }
};
