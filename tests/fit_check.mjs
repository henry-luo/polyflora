// Check the JavaScript fitter against Homer's native helper. Generates and
// fits presets with catalog.generate + fitting.finish (Plant2 presets with
// compose.generate, which mounts Flora organs on woody hosts), sends every
// fitter query to the native binary and compares the outputs exactly.
//   node tests/fit_check.mjs <mesh-fit binary> id1,id2,...
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as batch from '../src/flora/mesh_batch.js';
import * as catalog from '../src/flora/catalog.js';
import * as fitting from '../src/flora/fitting.js';
import * as compose from '../src/compose.js';

const [binary, list] = process.argv.slice(2);
const dir = mkdtempSync(join(tmpdir(), 'polyflora-fit-'));
function ply(buf) {
  const end = buf.indexOf('end_header\n') + 'end_header\n'.length;
  const header = buf.subarray(0, end).toString().split('\n');
  const streams = [];
  let at = end;
  for (let i = 0; i < header.length; i++) {
    const m = /^element stream\d+ (\d+)$/.exec(header[i]);
    if (!m) continue;
    const n = +m[1], type = header[i + 1].split(' ')[1];
    const size = type === 'double' ? 8 : 4, out = new Array(n);
    for (let k = 0; k < n; k++) out[k] = type === 'double' ? buf.readDoubleLE(at + 8 * k) : buf.readInt32LE(at + 4 * k);
    at += n * size;
    streams.push(out);
  }
  return streams;
}
function diff(a, b, path = '$') {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return `${path}: length ${a.length} vs ${b.length}`;
    let bad = 0, first = null, worst = 0;
    for (let i = 0; i < a.length; i++) {
      if (Array.isArray(a[i])) { const d = diff(a[i], b[i], `${path}[${i}]`); if (d) return d; continue; }
      if (!Object.is(a[i] + 0, b[i] + 0)) { bad++; first ??= i; worst = Math.max(worst, Math.abs(a[i] - b[i])); }
    }
    return bad ? `${path}: ${bad}/${a.length} differ, first [${first}] ${a[first]} vs ${b[first]}, worst ${worst.toExponential(2)}` : null;
  }
  return Object.is(a, b) ? null : `${path}: ${a} vs ${b}`;
}
let queries = 0, failures = 0, fitMs = 0;
batch.observe((args, streams, result) => {
  const file = join(dir, `q${queries++}.json`);
  writeFileSync(file, JSON.stringify(args));
  const out = execFileSync(binary, [file], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  const native = streams ? ply(out) : JSON.parse(out.toString());
  const d = diff(native, result);
  if (d) { failures++; console.log(`  query ${queries - 1} (tag ${args[0]}): ${d}`); }
});
for (const id of list.split(',')) {
  const before = queries, failed = failures, t0 = performance.now();
  let status = 'ok';
  try {
    if (catalog.entry(id)?.owner === 'homer_plant2') compose.generate(compose.recipe(id));
    else fitting.finish(catalog.generate({ id }));
  } catch (e) { status = `ERROR ${e.message}`; }
  const ms = performance.now() - t0;
  fitMs += ms;
  console.log(`${id}: ${queries - before} queries, ${failures - failed} mismatched, ${(ms / 1000).toFixed(1)} s ${status}`);
}
console.log(`TOTAL ${queries} queries, ${failures} mismatched`);
