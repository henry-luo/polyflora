// Port of the lattice and value noise of plant2/surface_grid.ls. Bark
// painting, leaf atlases and stroke relief come with the woody hosts.
import * as rng from '../botany/random.js';

const wrap = (i, n) => ((i % n) + n) % n;
export function sample(data, u, v, w, h) {
  const x = u * w, y = v * h;
  const i = Math.trunc(Math.floor(x)), k = Math.trunc(Math.floor(y));
  const l = wrap(i, w), r = (l + 1) % w, d = wrap(k, h) * 256, t = (d + 256) % (h * 256);
  const dx = x - i, dy = y - k;
  const a = dx * dx * (3.0 - 2.0 * dx), b = dy * dy * (3.0 - 2.0 * dy);
  const left = data[d + l], above = data[t + l];
  const lo = left + (data[d + r] - left) * a;
  const hi = above + (data[t + r] - above) * a;
  return lo + (hi - lo) * b;
}
export function lattice(seed) {
  const out = new Float64Array(65536);
  for (let k = 0; k < 65536; k++) out[k] = Math.fround(rng.draw(seed + 13, k));
  return out;
}
