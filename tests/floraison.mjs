// Reference counts from the native Flora v2 diagram tests at seed 27.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { catalog, generate, recipe } from '../src/compose.js';
const counts = {
  tulip: [2648,1272,518], daisy: [7488,3778,1794], 'lily-raceme': [19216,8864,3562],
  lavender: [43416,20112,8570], allium: [63864,29256,11794], campion: [26760,12492,5046],
  lily: [3008,1512,598], rose: [8064,3764,1410], orchid: [1800,900,358], cherry: [24000,11100,4502],
  hydrangea: [38736,17724,6890], astilbe: [93936,91024,88770],
};
const forms = catalog.LIBRARY.filter(s => s.collection === 'floraison');
assert.equal(forms.length, 12);
for (const s of forms) {
  const req = recipe(s.id), model = generate(req);
  assert.deepEqual([0,1,2].map(level => generate({ ...req, level }).triangles), counts[s.id.slice(10)]);
  assert.notEqual(catalog.entry(s.legacyId)?.id, s.id);
  const row = model.diagram[0];
  const edited = generate(recipe(s.id, { ['whorl-' + row.id + '-count']: row.count + 1 }));
  assert.deepEqual(edited.heads, model.heads);
  assert.ok(edited.triangles > model.triangles);
  assert.notDeepEqual(generate(recipe(s.id, { seed: 29 })).heads, model.heads);
  if (process.argv[2]) {
    const src = JSON.parse(readFileSync(join(process.argv[2], s.id + '.json')));
    assert.equal(src.groups.length, model.groups.length);
    for (const [i, g] of model.groups.entries()) for (const key of ['positions','normals','colors','uvs','indices','matrices']) {
      const a = g.mesh[key] ?? g.matrices.flat(), ref = src.groups[i], b = ref.mesh[key] ?? ref.matrices.flat();
      assert.equal(a.length, b.length);
      assert.ok(a.every((x,j) => Math.abs(x - b[j]) < 1e-9), s.id + ' ' + key);
    }
  }
}
for (let pattern = 0; pattern <= 8; pattern++) {
  const m = generate(recipe('floraison-rose', { inflorescence: pattern, flowerBranches: 5 }));
  assert.ok(m.heads.length > 0 && m.groups.every(g => g.mesh.positions.every(Number.isFinite)));
}
assert.throws(() => generate(recipe('floraison-rose', { 'whorl-center-count': 9999 })));
console.log('12 Floraison forms, three levels, whorl edits and nine layouts passed');
