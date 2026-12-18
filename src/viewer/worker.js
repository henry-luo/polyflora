// Generates Flora models off the main thread. Meshes travel back as typed
// arrays: positions and normals in model units (millimetres for Flora,
// metres for Plant2 hosts), linear vertex colours, column-major instance
// matrices, and each Plant2 group's raw RGBA maps (row zero first).
import * as compose from '../compose.js';
import * as lanes from '../fit/lanes.js';

// Extra fitter threads (src/fit/lanes.js). They need a cross-origin isolated
// page: tools/serve.mjs sends the headers and sw.js adds them on static
// hosts. The fitter takes up to four threads, leaving at least one core for
// the page; ?lanes=n on the page address asks for n helpers (0 to 3).
const asked = new URL(self.location.href).searchParams.get('lanes');
const helpers = asked !== null ? +asked : Math.min(lanes.MAX_HELPERS, (navigator.hardwareConcurrency || 1) - 2);
const ready = Promise.race([lanes.startBrowser(helpers), new Promise((resolve) => setTimeout(resolve, 3000))]);

const linear = (c) => {
  const x = c < 0 ? 0 : c > 1 ? 1 : c;
  return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
};
self.onmessage = async (event) => {
  await ready;
  const { id, recipe } = event.data;
  try {
    const t0 = performance.now();
    const model = compose.generate(recipe);
    const ms = performance.now() - t0;
    const transfer = [];
    const groups = model.groups.filter((g) => g.mesh.indices.length > 0 && g.matrices.length > 0).map((g) => {
      const m = g.mesh;
      const positions = Float32Array.from(m.positions), normals = Float32Array.from(m.normals);
      const colors = new Float32Array(m.colors.length);
      const srgb = g.material.encoding !== 'linear';
      for (let i = 0; i < colors.length; i++) colors[i] = srgb ? linear(m.colors[i]) : m.colors[i];
      // Plant2 swatches draw from the centre of their maps (plant2/scene.ls).
      const mat = g.material ?? {};
      const uvs = !m.uvs ? null : mat.uvScale != null ? Float32Array.from(m.uvs, (u) => u * mat.uvScale + mat.uvOffset) : Float32Array.from(m.uvs);
      const indices = Uint32Array.from(m.indices);
      const matrices = new Float32Array(16 * g.matrices.length);
      g.matrices.forEach((mat, i) => matrices.set(mat, 16 * i));
      transfer.push(positions.buffer, normals.buffer, colors.buffer, indices.buffer, matrices.buffer);
      if (uvs) transfer.push(uvs.buffer);
      let material = g.material;
      if (mat.maps != null) {
        const maps = { size: mat.maps.size };
        for (const k of ['albedo', 'normal', 'orm']) if (mat.maps[k] != null) {
          maps[k] = Uint8Array.from(mat.maps[k]);
          transfer.push(maps[k].buffer);
        }
        material = { ...mat, maps, mipmaps: null };
      }
      return { kind: g.kind, positions, normals, colors, uvs, indices, matrices, material };
    });
    const atlas = model.atlas;
    if (atlas) transfer.push(atlas.albedo.buffer, atlas.normal.buffer, atlas.orm.buffer);
    self.postMessage({
      id, ok: true, ms, threads: lanes.size() + 1, groups, atlas, bounds: model.bounds, triangles: model.triangles,
      heads: model.heads ?? [], diameter: model.diameter ?? null, species: model.species ?? null,
      settings: model.settings, metres: model.metres_per_unit, generator: model.generator,
    }, transfer);
  } catch (error) {
    self.postMessage({ id, ok: false, error: String(error?.message ?? error) });
  }
};
