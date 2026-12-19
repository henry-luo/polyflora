// Standalone check (no PolyWorld needed): build presets end to end and verify
// the meshes, instance matrices and fitting. Default is one preset from
// each collection; pass ids, or --all for every preset (several minutes).
//   node tests/smoke.mjs [--all | id1,id2,...]
import * as compose from '../src/compose.js';

const arg = process.argv[2];
const ids = arg === '--all' ? compose.catalog.LIBRARY.map((p) => p.id)
  : arg ? arg.split(',') : ['rose', 'lavender', 'king-protea', 'babys-breath', 'queen-agave', 'golden-barrel', 'turkish-sage', 'bougainvillea',
    'phalaenopsis-amabilis', 'amanita-muscaria', 'rudbeckia-fulgida', 'impatiens'];
const finite = (a) => a.every(Number.isFinite);
let failures = 0;
for (const id of ids) {
  const t0 = performance.now();
  try {
    const m = compose.generate(compose.recipe(id));
    const problems = [];
    if (!m.groups.length) problems.push('no groups');
    for (const g of m.groups) {
      const n = g.mesh.positions.length / 3;
      if (!Number.isInteger(n) || !finite(g.mesh.positions) || !finite(g.mesh.normals)) problems.push(`${g.kind}: bad positions/normals`);
      if (g.mesh.colors.length !== 3 * n) problems.push(`${g.kind}: colour count`);
      if (g.mesh.uvs && g.mesh.uvs.length !== 2 * n) problems.push(`${g.kind}: uv count`);
      if (g.mesh.indices.some((i) => i < 0 || i >= n)) problems.push(`${g.kind}: index out of range`);
      if (g.matrices.some((mat) => mat.length !== 16 || !finite(mat))) problems.push(`${g.kind}: bad matrix`);
    }
    if (m.blocked) problems.push(`${m.blocked} blocked placements`);
    const ms = (performance.now() - t0).toFixed(0);
    if (problems.length) { failures++; console.log(`FAIL ${id}: ${problems.slice(0, 3).join('; ')}`); }
    else console.log(`ok   ${id}: ${m.triangles.toLocaleString('en')} triangles, ${m.groups.length} groups, ${ms} ms`);
  } catch (e) {
    failures++;
    console.log(`FAIL ${id}: ${e.message}`);
  }
}
console.log(failures ? `${failures} of ${ids.length} failed` : `all ${ids.length} passed`);
process.exit(failures ? 1 : 0);
