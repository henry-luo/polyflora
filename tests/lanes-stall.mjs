// node tests/lanes-stall.mjs
// Lose a helper after it has joined a real phlox fit. Keep the deadline
// outside the fitter because a thread blocked in Atomics.wait cannot run timers.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { Worker, parentPort, workerData } from 'node:worker_threads';
import * as compose from '../src/compose.js';
import * as batch from '../src/flora/mesh_batch.js';
import * as lanes from '../src/fit/lanes.js';
import { lane, run } from '../src/fit/mesh_fit.js';

if (!parentPort) {
  const caller = new Worker(new URL(import.meta.url), { workerData: 'caller' });
  const deadline = setTimeout(() => caller.terminate(), 15000);
  try {
    const [code] = await once(caller, 'exit');
    assert.equal(code, 0, 'The fitter stalled');
    console.log('PASS interrupted phlox fit matched the sequential answer');
  } finally { clearTimeout(deadline); }
} else if (workerData === 'caller') {
  const queries = [];
  batch.observe((args, streams, answer) => queries.push([args, answer]));
  compose.generate(compose.recipe('phlox'));
  batch.observe(null);
  const [args, answer] = queries[0];
  const helper = new Worker(new URL(import.meta.url), { workerData: 'helper' });
  const exit = once(helper, 'exit');
  const size = await lanes.start(1, () => ({
    ready: once(helper, 'online'), ping() {}, post: data => helper.postMessage(data),
    terminate: () => helper.terminate(),
  }));
  assert.equal(size, 1);
  assert.deepEqual(run(args), answer);
  assert.equal(lanes.size(), 0);
  assert.deepEqual(await exit, [0]);
} else {
  // Complete one placement before stopping. The caller must detect a
  // stalled participant even though its startup and first result succeeded.
  const search = lanes.Lanes.prototype.search;
  lanes.Lanes.prototype.search = function (...args) {
    search.apply(this, args);
    process.exit(0);
  };
  parentPort.on('message', lane);
}
