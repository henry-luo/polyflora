// JS mirror of Homer/home_flora/temp/h_host.ls: the woody Plant2 host of
// each preset, before compose.hosted mounts Flora's organs on it.
import * as whole from '../../src/flora/whole.js';
import * as trees from '../../src/plant2/catalog.js';
import * as compose from '../../src/compose.js';
const image = (size, bytes) => ({ size, rgba: Array.from(bytes) });
const maps = (m) => (m == null ? null : Object.fromEntries(['albedo', 'normal', 'orm'].map((k) => [k, image(m.size, m[k])])));
const mesh = (b) => ({ positions: b.positions, normals: b.normals, colors: b.colors, uvs: b.uvs, indices: b.indices });
const slim = (m) => ({
  id: m.id, method: m.method, bounds: m.bounds, leaves: m.leaves,
  structure: { rigLinks: m.structure.rigLinks, lodGrids: m.structure.lodGrids, tipCaps: m.structure.tipCaps,
    leafFrames: m.structure.leafFrames, leafLinks: m.structure.leafLinks, organs: m.structure.organs, rootForks: m.structure.rootForks, rootFocus: m.structure.rootFocus ?? null },
  groups: m.groups.map((g) => ({ kind: g.kind, matrices: g.matrices,
    material: g.material == null ? null : { ...g.material, maps: maps(g.material.maps), mipmaps: null }, mesh: mesh(g.mesh) })),
});
const ids = process.argv[2].split(',');
process.stdout.write(JSON.stringify(ids.map((id) => slim(trees.generate(whole.request(compose.recipe(id)).host)))));
