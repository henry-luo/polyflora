// JS mirror of Homer/home_flora/temp/h_compose.ls: composed level-0 models.
import * as compose from '../../src/compose.js';
const slim = (m) => ({
  id: m.id, bounds: m.bounds, triangles: m.triangles,
  groups: m.groups.map((g) => ({
    kind: g.kind, matrices: g.matrices, material: g.material,
    mesh: { positions: g.mesh.positions, normals: g.mesh.normals, colors: g.mesh.colors, uvs: g.mesh.uvs, indices: g.mesh.indices },
  })),
});
const ids = process.argv[2].split(',');
process.stdout.write(JSON.stringify(ids.map((id) => slim(compose.generate(compose.recipe(id, {}, true))))));
