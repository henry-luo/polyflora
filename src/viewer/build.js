// Grow a recipe into the typed arrays that the viewer worker posts and the
// Node exporter reads: positions and normals in model units (millimetres for
// Flora, metres for Plant hosts), linear vertex colours, column-major
// instance matrices, and each Plant group's raw RGBA maps (row zero first).
import { geometry, meshLevel } from './levels.js';
import * as compose from '../compose.js';
import * as batch from '../flora/mesh_batch.js';
import { PlacementCache } from './placements.js';
import presets from '../../data/flora/placements.json' with { type: 'json' };
import * as lanes from '../fit/lanes.js';

const cache = new PlacementCache();
batch.useCache(cache);

// Dense presets ship their default placements, so they can share whole
// placements between more helpers.
export const hasPlacements = (id) => presets[id] != null;

// `levels` lists the reduced mesh levels (1, 2) to build beside L0, and
// `progress` is called between the fitting and surfacing phases.
// Returns the message data and the buffers it can transfer.
export function build(recipe, { levels = [1, 2], progress = null } = {}) {
  const t0 = performance.now();
  const baked = presets[recipe.plant.id];
  const defaults = baked && [0, 100, 200, 300].includes(recipe.plant.bloomStage ?? 100) &&
    Object.keys(recipe.plant).every(k => k === 'id' || k === 'tint' || k === 'bloomStage');
  cache.presets = defaults ? baked : null;
  const source = compose.prepare(recipe);
  progress?.();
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
  // levels[n] holds the meshes of level n, in the order of `groups`.
  const meshes = [groups];
  if (groups.length) for (const level of levels) meshes[level] = meshLevel(source, model, parts, groups, level);
  for (const list of meshes) for (const g of list ?? []) {
    for (const key of ['positions', 'normals', 'colors', 'uvs', 'indices']) if (g[key]) transfer.add(g[key].buffer);
  }
  const atlas = model.atlas;
  if (atlas) for (const map of [atlas.albedo, atlas.normal, atlas.orm]) transfer.add(map.buffer);
  const data = {
    ok: true, ms: performance.now() - t0, threads: lanes.size() + 1, groups, levels: meshes, atlas, bounds: model.bounds,
    triangles: model.triangles, heads: model.heads ?? [], diameter: model.diameter ?? null, species: model.species ?? null,
    settings: model.settings, metres: model.metres_per_unit, generator: model.generator,
  };
  return { data, transfer: [...transfer] };
}
