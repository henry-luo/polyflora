// Exercise all three mesh levels using the same fitted source as the viewer.
import assert from 'node:assert/strict';
import * as compose from '../src/compose.js';
import { geometry, meshLevel } from '../src/viewer/levels.js';

const all = [...compose.catalog.LIBRARY, ...compose.catalog.ORGANS].map(p => p.id);
const args = process.argv.slice(2);
const ids = args.includes('--all') ? all : args.length ? args : [
  'rose', 'lavender', 'queen-agave', 'golden-barrel', 'amanita-muscaria',
  'phalaenopsis-amabilis', 'sunflower', 'cherry', 'pampas-grass', 'leatherleaf-fern', 'cone-26',
];
let failed = 0;
for (const id of ids) {
  try {
    const source = compose.prepare(compose.recipe(id));
    const model = compose.represent(source);
    const parts = model.groups.filter(g => g.mesh.indices.length && g.matrices.length);
    const full = parts.map(geometry);
    const counts = [0, 1, 2].map(level => {
      const meshes = level ? meshLevel(source, model, parts, full, level) : full;
      assert.equal(meshes.length, full.length);
      return meshes.reduce((total, mesh, i) => {
        const n = mesh.positions.length / 3;
        const label = id + ' ' + parts[i].kind + ' L' + level;
        assert.ok(n > 0 && Number.isInteger(n) && mesh.indices.length % 3 === 0 && mesh.indices.length > 0, label);
        assert.ok(mesh.indices.every(k => k < n), label + ' bad index');
        for (const key of ['positions', 'normals', 'colors', 'uvs']) {
          if (key === 'uvs' && !full[i].uvs) continue;
          assert.equal(mesh[key]?.length, (key === 'uvs' ? 2 : 3) * n, label + ' ' + key);
          assert.ok(mesh[key].every(Number.isFinite), label + ' nonfinite ' + key);
        }
        return total + mesh.indices.length / 3 * parts[i].matrices.length;
      }, 0);
    });
    assert.equal(counts[0], model.triangles);
    assert.ok(counts[0] > counts[1] && counts[1] > counts[2], 'Triangle counts ' + counts);
    console.log(id, counts.join('/'));
  } catch (e) {
    console.error('FAIL', id, e.message);
    failed++;
  }
}
console.log(ids.length - failed, 'of', ids.length, 'passed');
if (failed) process.exitCode = 1;
