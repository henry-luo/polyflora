// Plants one landscape off the main thread: the bed's crowns, the organ
// meshes of its bedding forms and the site, as a scene element tree whose
// numeric arrays travel back as transferred typed arrays. Import maps do
// not reach workers, so nothing here may import three.js.
import * as bed from '../garden/bed.js';
import * as scene from '../garden/scene.js';

// Turn the numeric arrays of a tree into typed arrays, and list their
// buffers for a worker to transfer. Instance matrices are packed end to end.
function pack(e, buffers = []) {
  if (e == null || typeof e !== 'object') return e;
  for (const key of ['positions', 'normals', 'colors', 'uvs']) if (Array.isArray(e[key])) buffers.push((e[key] = new Float32Array(e[key])).buffer);
  if (Array.isArray(e.indices)) buffers.push((e.indices = new Uint32Array(e.indices)).buffer);
  if (Array.isArray(e.instances)) {
    const flat = new Float32Array(e.instances.length * 16);
    e.instances.forEach((m, i) => flat.set(m, i * 16));
    buffers.push((e.instances = flat).buffer);
  }
  for (const c of e._ ?? []) pack(c, buffers);
  return buffers;
}

self.onmessage = ({ data: { study, seed, width, height } }) => {
  try {
    const started = performance.now();
    const doc = bed.create(study, seed);
    const eye = scene.orbit(doc, 1);
    const tree = scene.display(scene.build(doc), eye, width, height);
    const buffers = pack(tree);
    const palette = bed.record(doc).palette.filter((sp) => sp.id !== 'stone')
      .map((sp) => ({ id: sp.id, title: sp.title, swatch: sp.swatch, count: doc.items.filter((p) => p.id === sp.id).length }));
    self.postMessage({ tree, eye, palette, crowns: doc.items.length, ms: performance.now() - started }, buffers);
  } catch (error) {
    // Firefox starts Error.stack with the first frame. Keep the message
    // on the first line for the overlay and the full trace for the console.
    const message = String(error);
    const stack = error?.stack || message;
    self.postMessage({ error: stack.startsWith(message) ? stack : message + '\n' + stack });
  }
};
