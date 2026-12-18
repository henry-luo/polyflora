#!/usr/bin/env node
// Time preset generation and fingerprint the results.
//   node tools/bench.mjs [--all | id1,id2,...] [--jobs 4] [--lanes 0] [--out bench.json] [--base old.json]
// Each preset runs in a worker thread: prepare (growth, fitting, mounting),
// the fitter's share of it, and represent (surfaces and atlas). The hash
// covers every number, string and typed array of the finished model, so two
// runs agree only if the models are bit-identical (-0 counts as 0).
// --base compares hashes and times with an earlier --out file. --lanes n
// gives each job n extra fitter threads (src/fit/lanes.js).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';

if (isMainThread) {
  const args = process.argv.slice(2);
  const option = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
  const jobs = +option('--jobs', Math.max(1, Math.min(4, cpus().length - 2)));
  const out = option('--out', null);
  const laneCount = +option('--lanes', 0);
  const base = option('--base', null);
  const old = base ? JSON.parse(readFileSync(base, 'utf8')) : {};
  const { LIBRARY } = await import('../src/flora/catalog.js');
  const ids = args[0] === '--all' || !args[0] ? LIBRARY.map((p) => p.id) : args[0].split(',');
  // Longest first (from --base) keeps the pool busy to the end.
  ids.sort((a, b) => (old[b]?.ms ?? 0) - (old[a]?.ms ?? 0));
  const results = {};
  let next = 0, done = 0;
  const t0 = performance.now();
  await Promise.all(Array.from({ length: Math.min(jobs, ids.length) }, () => new Promise((resolve) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { lanes: laneCount } });
    const send = () => (next < ids.length ? worker.postMessage(ids[next++]) : (worker.terminate(), resolve()));
    worker.on('message', (r) => {
      results[r.id] = r;
      done++;
      const was = old[r.id];
      const note = r.error ? `ERROR ${r.error}` : `${r.ms.toFixed(0).padStart(6)} ms  prepare ${r.prepare.toFixed(0)}  fit ${r.fit.toFixed(0)} (${r.queries})  surface ${r.represent.toFixed(0)}` +
        (was ? `  was ${was.ms.toFixed(0)} ms${was.hash === r.hash ? '' : '  HASH CHANGED'}` : '');
      console.log(`[${done}/${ids.length}] ${r.id.padEnd(26)} ${note}`);
      send();
    });
    send();
  })));
  const list = Object.values(results);
  const total = list.reduce((s, r) => s + (r.ms ?? 0), 0);
  console.log(`\n${list.length} presets, ${(total / 1000).toFixed(1)} s of generation, ${((performance.now() - t0) / 1000).toFixed(1)} s wall with ${jobs} jobs` +
    `${laneCount ? ` of ${laneCount + 1} fitter threads each` : ''}.`);
  console.log('Slowest:', list.filter((r) => r.ms).sort((a, b) => b.ms - a.ms).slice(0, 12).map((r) => `${r.id} ${(r.ms / 1000).toFixed(1)}s`).join(', '));
  if (base) {
    const changed = list.filter((r) => old[r.id] && old[r.id].hash !== r.hash).map((r) => r.id);
    const before = list.reduce((s, r) => s + (old[r.id]?.ms ?? 0), 0);
    console.log(`Against ${base}: ${changed.length ? `${changed.length} changed: ${changed.join(', ')}` : 'all hashes identical'}; time ${(before / 1000).toFixed(1)} s -> ${(total / 1000).toFixed(1)} s.`);
  }
  const errors = list.filter((r) => r.error).length;
  if (errors) console.log(`${errors} failed`);
  if (out) writeFileSync(out, JSON.stringify(Object.fromEntries(Object.entries(results).sort()), null, 1) + '\n');
} else {
  const compose = await import('../src/compose.js');
  const batch = await import('../src/flora/mesh_batch.js');
  if (workerData.lanes) await (await import('../src/fit/lanes.js')).startNode(workerData.lanes);
  let fit = 0, queries = 0;
  batch.observe((args, streams, result, ms) => { fit += ms; queries++; });
  parentPort.on('message', (id) => {
    fit = 0; queries = 0;
    try {
      const t0 = performance.now();
      const source = compose.prepare(compose.recipe(id));
      const t1 = performance.now();
      const model = compose.represent(source);
      const t2 = performance.now();
      parentPort.postMessage({ id, ms: t2 - t0, prepare: t1 - t0, represent: t2 - t1, fit, queries, triangles: model.triangles, hash: fingerprint(model) });
    } catch (e) {
      parentPort.postMessage({ id, error: e.message });
    }
  });
}

function fingerprint(value) {
  const h = createHash('sha256');
  const f64 = new Float64Array(1);
  const walk = (v) => {
    if (v === null || v === undefined) h.update(v === null ? 'n' : 'u');
    else if (typeof v === 'number') { f64[0] = v === 0 ? 0 : v; h.update('d'); h.update(new Uint8Array(f64.buffer)); }
    else if (typeof v === 'string') { h.update(`s${v.length}:`); h.update(v); }
    else if (typeof v === 'boolean') h.update(v ? 't' : 'f');
    else if (ArrayBuffer.isView(v)) {
      // Hash typed arrays by value so a change of element type alone is visible.
      h.update(`T${v.constructor.name}${v.length}:`);
      if (v instanceof Float32Array || v instanceof Float64Array) { const c = v.slice(); for (let i = 0; i < c.length; i++) if (c[i] === 0) c[i] = 0; h.update(new Uint8Array(c.buffer)); }
      else h.update(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
    } else if (Array.isArray(v)) { h.update(`a${v.length}[`); for (const x of v) walk(x); h.update(']'); }
    else if (typeof v === 'object') {
      const keys = Object.keys(v).filter((k) => v[k] !== undefined).sort();
      h.update(`o${keys.length}{`);
      for (const k of keys) { h.update(`${k}=`); walk(v[k]); }
      h.update('}');
    } else h.update(String(v));
  };
  walk(value);
  return h.digest('hex').slice(0, 24);
}
