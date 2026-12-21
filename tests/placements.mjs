// Recompute stored answers independently. Verify that editing a single input
// invalidates the live cache even below the precision of the preset checksum.
import assert from 'node:assert/strict';
import * as compose from '../src/compose.js';
import * as batch from '../src/flora/mesh_batch.js';
import { Input } from '../src/fit/vec.js';
import { signature, PlacementCache } from '../src/viewer/placements.js';
import presets from '../data/flora/placements.json' with { type: 'json' };

for (const [id, table] of Object.entries(presets)) {
  const cache = new PlacementCache();
  const seen = new Set();
  batch.observe((args, streams, result) => {
    if (args[0] >= 10000 || result.length < 256) return;
    const data = new Input(args).data;
    cache.presets = table;
    const miss = () => assert.fail('Missing preset or stale placement data for ' + id);
    assert.deepEqual(cache.lookup(data, miss), result);
    seen.add(signature(data));

    cache.presets = null;
    assert.deepEqual(cache.lookup(data.slice(), miss), result);
    const changed = data.slice();
    changed[changed.length - 1] += 1e-10;
    assert.deepEqual(cache.lookup(changed, () => [-1]), [-1]);
  });
  for (const bloomStage of [100, 300]) compose.prepare(compose.recipe(id, { bloomStage }));
  batch.observe(null);
  assert.deepEqual(seen, new Set(Object.keys(table)));
  console.log(id, seen.size, 'placement tables matched the sequential solver');
}
