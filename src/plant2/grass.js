// Port of the meadow blades of plant2/grass.ls: TreeGen plants/meadow.js
// and surfaces.js. The draw cursor is independent of tessellation. Grow
// in unit height, then scale each vertex. Flora's meadows grow no Plant2
// seed heads, so heads and the Páramo tussock are not ported.
import * as m from '../botany/mesh.js';
import * as v from '../lambda/scene/camera.js';
import * as rng from '../botany/random.js';
import { add, sub, mul, raise, error } from '../lambda/core.js';

const at = (p, i) => rng.draw(p.seed, i);
const vary = (p, i) => 1.0 + (at(p, i) - 0.5) * p.variation;
const quant = Math.fround;
function vertex(p, pos, c, u, t) {
  // The reference writes a unit-height Float32 buffer, then scales it in place.
  const y = quant(pos[1]) * p.h;
  return {
    projection: p.projection, p: p.projection ? pos : [quant(quant(pos[0]) * p.scale + y * p.drift), quant(y), quant(quant(pos[2]) * p.scale)],
    c, uv: [0.51375 + 0.2225 * u, 0.51375 + 0.2225 * t],
  };
}
function tube(p, base, end, r, tip, c, n) {
  const axes = m.around(m.unit(sub(end, base)));
  const points = [];
  for (let row = 0; row <= 1; row++) for (let i = 0; i <= n; i++) {
    const a = (i * 2.0 * Math.PI) / n;
    const pos = add(row === 0 ? base : end, mul(m.direction(axes, a), row === 0 ? r : tip));
    points.push(vertex(p, pos, mul(c, row === 0 ? 0.91 : 1.08), i / n, row));
  }
  return m.surface(points, 1, n);
}
function ribbon(p, base, dir, reach, rise, arch, width, c, phase, twist, rows, fold, shape, flare) {
  const side = m.unit(v.cross(dir, m.UP));
  const points = [];
  for (let j = 0; j <= rows; j++) for (const x of [-1.0, 0.0, 1.0]) {
    const t = j / rows;
    const half = width * (0.022 + Math.max(0.0, Math.sin(Math.PI * t)) ** shape * (1 + flare * (t - 0.5)));
    const mid = add(add(base, mul(dir, reach * t)), mul(m.UP, rise * t + arch * 4 * t * (1 - t)));
    const a = twist * t * t;
    const pos = add(add(mid, mul(side, x * half * Math.cos(a))), mul(m.UP, half * (fold * x * x + x * Math.sin(a))));
    const light = (0.65 + 0.48 * Math.sqrt(t)) * (1 - 0.11 * Math.abs(x) + 0.045 * Math.sin(x * 12 + phase + t * 6));
    points.push(vertex(p, pos, mul(c, light), (x + 1) * 0.5, t));
  }
  return m.surface(points, rows, 2);
}
function meadow_leaf(p, s, i) {
  const k = 1 + i * 11, a = i * m.TURN + p.phase;
  const outer = Math.sqrt((i + at(p, k)) / p.blades);
  const carpet = s.form === 'carpet';
  const node = (Math.trunc(i / 18) % 10) + 1, bearing = (i % 9) * m.TURN;
  const foot = carpet ? m.radial(bearing, node * 0.073 * s.spread) : m.radial(a, s.spread * outer * (0.09 + 0.14 * at(p, k + 1)));
  const age = outer ** (p.stiff ? 3.1 : 2.36);
  const reach = s.spread * (0.04 + outer ** 1.7 * (0.37 + 0.42 * at(p, k + 2)));
  const direction = add(m.radial(a + 0.63 * (at(p, k + 3) - 0.5)), [p.push / Math.max(0.21, reach), 0.0, 0.0]);
  const rise = s.rise * (0.72 + 0.34 * at(p, k + 4)) * (1 - age * (p.stiff ? 0.69 : 0.96));
  const arch = s.arch * outer * (0.54 + 0.74 * at(p, k + 5));
  const dry = age > (p.lush ? 0.92 : 0.68) + at(p, k + 6) * 0.32;
  const col = mul(add(p.green, mul(sub(dry ? p.straw : p.gold, p.green), dry ? 0.31 + 0.52 * at(p, k + 7) : 0.057 * at(p, k + 7))), vary(p, k + 8));
  const width = s.size * (0.54 + 0.68 * at(p, k + 9));
  const turn = (at(p, k + 10) - 0.5) * (p.stiff ? 0.67 : 1.71);
  return [...(carpet && i % 18 < 9 ? [tube(p, m.radial(bearing, (node - 1) * 0.073 * s.spread), foot, 0.005, 0.004, p.green, 4)] : []),
    ribbon(p, foot, direction, reach, rise, arch, width, col, a, turn, p.stiff ? 6 : 9, s.form === 'spike' ? 0.87 : 0.34, 0.42, -0.65)];
}
export function grow(recipe, s) {
  const h = recipe.height * (recipe.variant === 'short' ? 0.58 : 1.0);
  const lean = recipe.lean + (recipe.variant === 'windswept' ? 0.3 : 0.0);
  const leaf = m.linear(recipe.leaf), seed = m.linear(recipe.tips), straw = m.linear('#bea061');
  const dry = recipe.variant === 'dry', lush = recipe.variant === 'lush';
  const n = Math.trunc(Math.ceil(s.count * recipe.density * (lush ? 1.28 : 1.0)));
  const b = Math.trunc(Math.ceil(s.heads * recipe.density * (recipe.variant === 'seeded' ? 1.65 : lush ? 0.34 : 1.0)));
  if (b > 0) raise(error('Plant2 grass seed heads are not ported to PolyFlora'));
  const p = {
    ...recipe, h, scale: (h * recipe.spread) / s.spread, drift: lean, lush, blades: n, heads: b,
    phase: 2 * Math.PI * at(recipe, 0), stiff: ['fine', 'spike'].includes(s.form), straw,
    push: s.form === 'silk' ? 0.156 : s.form === 'spike' ? 0.11 : 0.0,
    green: dry ? add(leaf, mul(sub(straw, leaf), 0.84)) : leaf, gold: dry ? add(seed, mul(sub(straw, seed), 0.62)) : seed,
  };
  const blades = [];
  for (let i = 0; i <= n - 1; i++) blades.push(...meadow_leaf(p, s, i));
  return { wood: m.EMPTY, foliage: m.merge(blades), leaves: n + b, structure: {}, method: 'meadow' };
}
