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
// The two nearest sites determine the crack width. Track both directly
// instead of allocating and sorting nine distances for each sample.
export function distances(data, u, v, w, h) {
  const x = u * w, y = v * h;
  const i = Math.trunc(Math.floor(x)), k = Math.trunc(Math.floor(y));
  // The three rows use the same wrapped columns and fractional position.
  const col = wrap(i, w), left = (col + w - 1) % w, right = (col + 1) % w, fx = x - i, fy = y - k;
  let first = 1e10, second = 1e10;
  for (let dy = -1; dy <= 1; dy++) {
    const row = wrap(k + dy, h) * 256;
    for (let dx = -1; dx <= 1; dx++) {
      const q = row + (dx < 0 ? left : dx > 0 ? right : col);
      const ax = dx + data[q] - fx, ay = dy + data[(q + 8117) % 65536] - fy;
      const d = ax * ax + ay * ay;
      if (d < first) { second = first; first = d; } else if (d < second) second = d;
    }
  }
  return Math.sqrt(second) - Math.sqrt(first);
}
const sat = (x) => (x < 0.0 ? 0.0 : x > 1.0 ? 1.0 : x);
// Uint8ClampedArray ties round to the even neighbour, including for normals.
export function byte(x) {
  const t = x > 255.0 ? 255.0 : x < 0.0 ? 0.0 : x;
  const i = Math.trunc(t);
  return t - i === 0.5 ? i + (i % 2) : t - i > 0.5 ? i + 1 : i;
}
const cavity = (center, sum, n, d) => 0.22 * sat(((sum * 0.25 - center) * n * 0.013) / d);
// Height was rounded to float32 when the sample entered the row. Keep full
// wrapped derivatives, including both edges of the atlas. Rows are stored
// with row zero first, so row y of the source is row y of each map.
export function relief_maps(n, h, surface, wood) {
  const normal = new Uint8Array(4 * n * n).fill(255);
  const orm = Uint8Array.from(surface);
  const strength = wood ? 0.008 : 0.009;
  const d1 = Math.max(2, Math.trunc(n / 256)), d2 = Math.max(4, Math.trunc(n / 64));
  for (let y = 0; y < n; y++) {
    const row = y * n;
    const down = ((y + n - 1) % n) * n, up = ((y + 1) % n) * n;
    const lo1 = ((y + n - d1) % n) * n, hi1 = ((y + d1) % n) * n;
    const lo2 = ((y + n - d2) % n) * n, hi2 = ((y + d2) % n) * n;
    for (let x = 0; x < n; x++) {
      const j = 4 * (row + x);
      const l = h[row + ((x + n - 1) % n)], r = h[row + ((x + 1) % n)], b = h[down + x], t = h[up + x];
      const dx = (l - r) * n * strength, dy = (b - t) * n * strength;
      const f = 127.0 / Math.sqrt(dx * dx + dy * dy + 1.0);
      normal[j] = byte(128.0 + dx * f);
      normal[j + 1] = byte(128.0 + dy * f);
      normal[j + 2] = byte(128.0 + f);
      if (wood) {
        // The first occlusion radius reads exactly the four normal samples.
        const center = h[row + x];
        const sum1 = h[row + ((x - d1 + n) % n)] + h[row + ((x + d1) % n)] + h[lo1 + x] + h[hi1 + x];
        const sum2 = h[row + ((x - d2 + n) % n)] + h[row + ((x + d2) % n)] + h[lo2 + x] + h[hi2 + x];
        const amount = cavity(center, l + r + b + t, n, 1) + cavity(center, sum1, n, d1) + cavity(center, sum2, n, d2);
        orm[j] = byte(orm[j] * (1.0 - amount));
      }
    }
  }
  return { normal, orm };
}
