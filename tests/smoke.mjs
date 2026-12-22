// Standalone check (no PolyWorld needed): build presets end to end and verify
// the meshes, instance matrices and fitting. Default is one preset from
// each collection, and the three garden landscapes; pass ids, or --all for
// every preset (several minutes).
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
// The garden page's three landscapes: crown counts, well-formed meshes and
// a file in assets/ for every texture a material samples.
let checks = ids.length;
if (!arg || arg === '--all') {
  const { existsSync } = await import('node:fs');
  const bed = await import('../src/garden/bed.js');
  const scene = await import('../src/garden/scene.js');
  for (const [study, crowns] of [[4, 76], [5, 66], [6, 80]]) {
    checks++;
    const t0 = performance.now();
    const doc = bed.create(study, 20);
    const tree = scene.display(scene.build(doc), scene.orbit(doc, 1), 1200, 800);
    const problems = [], sources = new Map(), used = new Set();
    let meshes = 0;
    const walk = (e) => {
      if (e.$ === 'texture') sources.set(e.id, e.src);
      if (e.$ === 'material') for (const k of ['texture', 'normal-texture', 'metal-rough-texture']) if (e[k]) used.add(e[k]);
      if (e.$ === 'geometry') {
        const n = e.positions.length / 3;
        if (!Number.isInteger(n) || !finite(e.positions) || (e.normals && !finite(e.normals))) problems.push('bad positions/normals');
        if (e.indices && e.indices.some((i) => i < 0 || i >= n)) problems.push('index out of range');
      }
      if (e.$ === 'mesh') {
        meshes++;
        if (e.instances && e.instances.some((m) => m.length !== 16 || !finite(m))) problems.push(`${e.id}: bad instance`);
      }
      for (const c of e._ ?? []) walk(c);
    };
    walk(tree);
    ['235-white-oak', '48-sweetgum', '2-red-maple'].forEach((name, i) => {
      const id = 'grove' + i;
      if (!used.has(id) || sources.get(id) !== `assets/horizon/${name}.png`) problems.push(`wrong Plant tree for ${id}`);
    });
    if (doc.items.length !== crowns) problems.push(`${doc.items.length} crowns, expected ${crowns}`);
    for (const id of used) if (!existsSync(new URL(`../${sources.get(id)}`, import.meta.url))) problems.push(`missing ${sources.get(id) ?? id}`);
    const name = bed.record(doc).id;
    if (problems.length) { failures++; console.log(`FAIL garden ${name}: ${[...new Set(problems)].slice(0, 3).join('; ')}`); }
    else console.log(`ok   garden ${name}: ${crowns} crowns, ${meshes} meshes, ${used.size} textures, ${(performance.now() - t0).toFixed(0)} ms`);
  }
}
console.log(failures ? `${failures} of ${checks} failed` : `all ${checks} passed`);
process.exit(failures ? 1 : 0);
