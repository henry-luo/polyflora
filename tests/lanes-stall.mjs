// node tests/lanes-stall.mjs
// Lose a helper during a trial or a whole placement. Keep the deadline
// outside the fitter because a thread blocked in Atomics.wait cannot run timers.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { Worker, parentPort, workerData } from 'node:worker_threads';
import * as compose from '../src/compose.js';
import * as batch from '../src/flora/mesh_batch.js';
import * as lanes from '../src/fit/lanes.js';
import { lane, run } from '../src/fit/mesh_fit.js';

if (!parentPort) {
  for (const id of ['phlox', 'african-marigold']) await interrupted(id);
} else if (workerData === 'helper') {
  // Exit before publishing a claimed placement in the dense queue.
  const distribute = lanes.Lanes.prototype.distribute;
  lanes.Lanes.prototype.distribute = function (order, entries) {
    distribute.call(this, order, entries, () => process.exit(0));
  };
  // For trial-sharing batches, exit just after completing one placement.
  const search = lanes.Lanes.prototype.search;
  lanes.Lanes.prototype.search = function (...args) {
    search.apply(this, args);
    process.exit(0);
  };
  parentPort.on('message', lane);
} else {
  await check(workerData);
}

async function interrupted(id) {
  const caller = new Worker(new URL(import.meta.url), { workerData: id });
  const deadline = setTimeout(() => caller.terminate(), 15000);
  try {
    const [code] = await once(caller, 'exit');
    assert.equal(code, 0, 'The fitter stalled');
    console.log('PASS interrupted', id, 'fit matched the sequential answer');
  } finally { clearTimeout(deadline); }
}

async function check(id) {
  const queries = [];
  batch.observe((args, streams, answer) => queries.push([args, answer]));
  compose.generate(compose.recipe(id));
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
}
