// Port of botany/stroke.ls: TreeGen plants/paint.js. Tile-local coordinates
// in a unit square. The caller composites these ordered strokes in sRGB
// byte space.
import { mul } from '../lambda/core.js';

export const line = (x, y, u, v, r, s, c, tip = null) => ({ x, y, u, v, r, s, c, tip: tip == null ? c : tip });
export const dot = (x, y, r, c) => line(x, y, x, y, r, r, c);
export const side = (i) => (i % 2 === 1 ? 1 : -1);
export function blade(x, y, dx, dy, bow, width, c) {
  const nodes = [];
  for (let j = 0; j <= 7; j++) {
    const t = j / 7;
    nodes.push({ x: x + t * dx, y: y + t * dy + 4 * t * (1 - t) * bow, w: j === 0 ? 0.001 : width * Math.sin(Math.PI * t) ** 0.7 });
  }
  const out = [];
  for (let i = 1; i <= 7; i++) {
    const a = nodes[i - 1], b = nodes[i];
    out.push(line(a.x, a.y, b.x, b.y, a.w, b.w, mul(c, 0.71 + 0.33 * (i / 7)), c));
  }
  return out;
}
