// JS mirror of Homer/home_flora/temp/h_hosted.ls: Plant2-hosted presets at
// level 0. Texture maps become {size, rgba} with row zero first, as
// tests/png.mjs decodes Homer's PNGs. STAGE, if set, is the bloom stage.
import * as compose from '../../src/compose.js';
const image = (size, bytes) => ({ size, rgba: Array.from(bytes) });
const maps = (m) => (m == null ? null : Object.fromEntries(['albedo', 'normal', 'orm'].map((k) => [k, image(m.size, m[k])])));
const mesh = (b) => ({ positions: b.positions, normals: b.normals, colors: b.colors, uvs: b.uvs, indices: b.indices });
const slim = (m) => ({
  id: m.id, method: m.method, bounds: m.bounds, triangles: m.triangles, leaves: m.leaves,
  heads: (m.heads ?? []).map((h) => ({ slot: h.slot, matrix: h.matrix, diameter: h.diameter })),
  produce: m.structure?.produce,
  groups: m.groups.map((g) => ({
    kind: g.kind, matrices: g.matrices, material: g.material == null ? null : { ...g.material, maps: maps(g.material.maps), mipmaps: null },
    slots: g.slots, perSlot: g.perSlot, stage: g.stage, mesh: mesh(g.mesh),
  })),
});
const ids = process.argv[2].split(',');
const stage = process.env.STAGE == null ? null : Number(process.env.STAGE);
const recipe = (id) => {
  const r = compose.recipe(id);
  return stage == null ? r : { ...r, plant: { ...r.plant, bloomStage: stage } };
};
process.stdout.write(JSON.stringify(ids.map((id) => slim(compose.generate(recipe(id))))));
