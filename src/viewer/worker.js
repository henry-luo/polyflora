// Generates Flora models off the main thread. Meshes travel back as typed
// arrays: positions and normals in model units (millimetres for Flora,
// metres for Plant hosts), linear vertex colours, column-major instance
// matrices, and each Plant group's raw RGBA maps (row zero first).
import { geometry, meshLevel } from './levels.js';
import * as compose from '../compose.js';
import * as batch from '../flora/mesh_batch.js';
import * as lanes from '../fit/lanes.js';

// Extra fitter threads (src/fit/lanes.js). They need a cross-origin isolated
// page: tools/serve.mjs sends the headers and sw.js adds them on static
// hosts. The fitter takes up to four threads, leaving at least one core for
// the page; ?lanes=n on the page address asks for n helpers (0 to 3).
const asked = new URL(self.location.href).searchParams.get('lanes');
const helpers = asked !== null ? +asked : Math.min(lanes.MAX_HELPERS, (navigator.hardwareConcurrency || 1) - 2);
const ready = Promise.race([lanes.startBrowser(helpers), new Promise((resolve) => setTimeout(resolve, 3000))]);

self.onmessage = async (event) => {
  await ready;
  const { id, recipe, reportProgress } = event.data;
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
    const t0 = performance.now();
    const source = compose.prepare(recipe);
    if (reportProgress) progress();
    const model = compose.represent(source);
    const transfer = new Set();
    const parts = model.groups.filter(g => g.mesh.indices.length > 0 && g.matrices.length > 0);
    const groups = parts.map((g) => {
      const mat = g.material ?? {};
      const matrices = new Float32Array(16 * g.matrices.length);
      g.matrices.forEach((mat, i) => matrices.set(mat, 16 * i));
      transfer.add(matrices.buffer);
      let material = g.material;
      if (mat.maps != null) {
        const maps = { size: mat.maps.size };
        for (const k of ['albedo', 'normal', 'orm']) if (mat.maps[k] != null) {
          maps[k] = Uint8Array.from(mat.maps[k]);
          // ORM alpha stores relief height. A canvas premultiplies RGB by
          // alpha, erasing occlusion and roughness wherever height is zero.
          // glTF and MeshStandardMaterial only use the three colour channels.
          if (k === 'orm') for (let i = 3; i < maps[k].length; i += 4) maps[k][i] = 255;
          transfer.add(maps[k].buffer);
        }
        material = { ...mat, maps, mipmaps: null };
      }
      return { kind: g.kind, ...geometry(g), matrices, material };
    });
    const levels = [groups];
    if (groups.length && !event.data.preview) {
      for (const level of [1, 2]) levels.push(meshLevel(source, model, parts, groups, level));
    }
    for (const meshes of levels) for (const g of meshes) {
      for (const key of ['positions', 'normals', 'colors', 'uvs', 'indices']) if (g[key]) transfer.add(g[key].buffer);
    }
    const atlas = model.atlas;
    if (atlas) for (const map of [atlas.albedo, atlas.normal, atlas.orm]) transfer.add(map.buffer);
    const ms = performance.now() - t0;
    self.postMessage({
      id, ok: true, ms, threads: lanes.size() + 1, groups, levels, atlas, bounds: model.bounds, triangles: model.triangles,
      heads: model.heads ?? [], diameter: model.diameter ?? null, species: model.species ?? null,
      settings: model.settings, metres: model.metres_per_unit, generator: model.generator,
    }, [...transfer]);
  } catch (error) {
    self.postMessage({ id, ok: false, error: String(error?.message ?? error) });
  } finally {
    if (reportProgress) batch.observe(null);
  }
};
