// Port of home_flora/arid_leaf.ls. Sample both faces from one painted
// blade. The underside shares the exact serrated margins, including
// twists, and rounds into the base and tip.
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as v from '../lambda/scene/camera.js';
import { add, mul, max, min } from '../lambda/core.js';

export function blade(p, k, at, angle, size, rise, width, c, opts) {
  const sheet = b.blade(p, k, at, angle, size, rise, width, c, opts);
  const w = sheet.cols, h = sheet.rows;
  const depth = p.tubes ? 0.8 : p.tree || p.bristles || p.narrow ? 0.31 : p.jewel ? 0.062 : 0.17;
  const pts = sheet.points;
  const half = Math.trunc(w / 2);
  const rings = [];
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= 2 * w; i++) {
      const start = j * (w + 1);
      const d = v.subtract(pts[min(h, j + 1) * (w + 1) + half].p, pts[max(j - 1, 0) * (w + 1) + half].p);
      const span = v.subtract(pts[start + w].p, pts[start].p);
      const n = m.unit(v.cross(span, d));
      const thick = Math.sqrt(v.dot(span, span)) * depth * 0.5;
      const u = i <= w ? i : 2 * w - i;
      const t = u / w, y = Math.sqrt(max(0.0, 4 * t * (1 - t)));
      const q = pts[start + u], lower = i > w && i < 2 * w;
      rings.push([add(q.p, mul(n, thick * y * (lower ? -1.42 : 0.58))), lower && p.copper ? b.mix(q.c, [0.49, 0.46, 0.38], 0.76) : mul(q.c, lower ? 0.81 : 1.0)]);
    }
  return b.grid(h, 2 * w, 2, rings, { wrap: true, blade: true, minRows: opts.minRows ?? 3, minCols: max(4, opts.minCols ?? 4) });
}
