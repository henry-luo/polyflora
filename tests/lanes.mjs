#!/usr/bin/env node
// Fitter lanes must not change any answer. Builds presets on one thread,
// keeping every fit query, then answers each query again with extra fitter
// threads (src/fit/lanes.js) and compares the two answers exactly.
//   node tests/lanes.mjs [id1,id2,...] [--lanes 3]   (at most 3 helpers)
import * as compose from '../src/compose.js';
import * as batch from '../src/flora/mesh_batch.js';
import * as lanes from '../src/fit/lanes.js';
import { run } from '../src/fit/mesh_fit.js';

const argv = process.argv.slice(2);
const at = argv.indexOf('--lanes');
const helpers = at >= 0 ? +argv[at + 1] : 3;
const ids = (argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--lanes') ?? 'rose,delphinium,fuchsia,iris,golden-chain').split(',');

const same = (a, b) => {
  if (typeof a === 'number') return typeof b === 'number' && (a === b || (a !== a && b !== b));
  if (a === null || typeof a !== 'object') return a === b;
  if (b === null || typeof b !== 'object' || a.length !== b.length) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => same(a[k], b[k]));
};

let failed = 0, total = 0;
for (const id of ids) {
  const queries = [];
  batch.observe((args, streams, result) => queries.push([args, result]));
  compose.represent(compose.prepare(compose.recipe(id)));
  batch.observe(null);
  if ((await lanes.startNode(helpers)) !== Math.min(helpers, lanes.MAX_HELPERS)) throw new Error('could not start fitter lanes');
  const threads = lanes.size() + 1;
  let bad = 0, t1 = 0, tn = 0;
  for (const [args, want] of queries) {
    const t0 = performance.now();
    const got = run(args);
    tn += performance.now() - t0;
    if (!same(got, want)) bad++;
  }
  lanes.stop();
  for (const [args] of queries) { const t0 = performance.now(); run(args); t1 += performance.now() - t0; }
  total += queries.length; failed += bad;
  console.log(`${id.padEnd(22)} ${String(queries.length).padStart(3)} queries  ${bad ? `${bad} DIFFER` : 'identical'}  ` +
    `${(t1 / 1000).toFixed(2)} s on 1 thread, ${(tn / 1000).toFixed(2)} s on ${threads}`);
}
console.log(failed ? `${failed} of ${total} answers differ` : `all ${total} answers identical`);
process.exit(failed ? 1 : 0);
