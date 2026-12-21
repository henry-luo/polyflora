// Start loading the generator graph in parallel with three.js and WebGL
// setup. The editor takes ownership once it can send the first recipe.
function spawn(retry) {
  const url = new URL('./worker.js', import.meta.url);
  const lanes = retry ? '0' : new URLSearchParams(location.search).get('lanes');
  if (lanes !== null) url.searchParams.set('lanes', lanes);
  return new Worker(url, { type: 'module' });
}

let initial;
try {
  initial = spawn(false);
  initial.onerror = () => { initial?.terminate(); initial = null; };
} catch {
  // A synchronous error will go through the editor's normal retry path.
}

export function generator(retry) {
  const worker = initial ?? spawn(retry);
  initial = null;
  return worker;
}
