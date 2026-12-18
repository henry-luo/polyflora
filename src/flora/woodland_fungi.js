// Port of home_flora/woodland_fungi.ls: TreeGen nature/woodland-fungi.js
// and bracket forms from forest-floor.js.
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as forks from '../botany/forks.js';
import { add, mul, min, max, range } from '../lambda/core.js';

export const FORMS = ['oyster', 'shelf', 'sulphur', 'pink', 'lemon', 'lingzhi', 'elfcup', 'orange', 'nest',
  'earthstar', 'saccate', 'mane', 'spindle', 'white', 'violet', 'ramaria'];
function cup(p, root, a, r, h, k) {
  const nest = p.f === 'nest', orange = p.f === 'orange';
  const pt = add(root, mul(mul(m.UP, h), nest ? 0.046 : 0.13));
  const wall = nest ? 0.13 : 0.089;
  const bowl = b.patch(32, 60, 3, (u, t) => {
    const d = b.TAU * u, outside = t < 0.5, v = 1 - Math.abs(2 * t - 1);
    const ripple = nest ? 0.039 * Math.cos(19 * d) : (orange ? 0.89 : 1) * (0.081 * Math.cos(5 * d + a) + 0.044 * Math.sin(11 * d - a));
    const span = r * (0.006 + v ** 0.42 * (0.92 + 0.08 * v + ripple) * (outside ? 1 : 1 - wall * (1 - v) ** 0.3)) * (0.61 + 0.39 * p.expand);
    const y = h * (0.69 * v ** (nest ? 1 : 1.63) + (outside ? 0 : 0.14 * (1 - v)) + 0.13 * ripple);
    const edge = b.mix(outside ? p.base : p.accent, [0.91, 0.66, 0.42], v ** 15 * 0.73);
    const tone = 0.45 + 0.67 * v + (nest ? 0.12 * Math.cos(19 * d) : 0.0);
    return [add(pt, m.radial(d, span, y + (orange ? 0.052 : 0.072) * span * Math.cos(a + d))), mul(edge, tone)];
  }, { wrap: true, minRows: 8, minCols: 12 });
  return [b.stem(p, root, pt, r * 0.25, r * 0.313, p.base), bowl,
    ...(!nest ? [] : range(0, 4).map((j) => {
      const pos = add(pt, m.radial(j * m.TURN, r * 0.26 * Math.sqrt(j), h * (0.35 + 0.08 * b.draw(p, k + j))));
      return b.bead(p, pos, r * 0.235, h * 0.084, b.varied(p, k + 6 + j, [0.41, 0.38, 0.28]),
        { axis: m.unit(m.radial(j * m.TURN, 0.37, 0.929)), rows: 5, cols: 9 });
    }))];
}
function golden(p, i, a, k) {
  const q = Math.sqrt(i / p.m.count);
  const r = p.m.width * (0.8 - 0.34 * q + 0.11 * b.signed(p, k)) * (0.51 + 0.49 * p.expand);
  const path = (t) => m.radial(a, q * 0.62 * t, (1 - 0.68 * q) * t);
  const tip = path(1);
  return [
    b.sweep(p, path, (t) => r * (0.21 + 0.21 * t ** 6), p.base, { cols: 24, rows: 15,
      paint: (t, d, c) => mul(c, 0.75 + 0.16 * Math.cos(12 * d)) }),
    b.patch(20, 54, 3, (u, t) => {
      const d = b.TAU * u, v = 1 - Math.abs(2 * t - 1);
      const fold = 0.065 * Math.sin(4 * d + a) + 0.034 * Math.cos(8 * d);
      const tint = t > 0.5 ? p.base : b.mix(p.accent, p.base, 0.17 + 0.32 * v ** 6);
      return [add(tip, m.radial(d, r * (0.005 + v * (1 + fold)),
        r * (0.075 + 0.24 * v + 0.27 * Math.sin(t * b.TAU) + fold * v - 0.12 * Math.cos(d - a) * v))), tint];
    }, { wrap: true, minRows: 6, minCols: 12 }),
  ];
}
function bracket(p, i, a, k) {
  const sulphur = p.f === 'sulphur', ling = p.f === 'lingzhi', tail = p.f === 'shelf';
  const facing = sulphur ? 1.2 + 0.43 * Math.sin(a) + 0.16 * b.signed(p, k) : a * 0.7;
  const r = p.m.width * (0.71 + 0.35 * b.draw(p, k + 1)) * (0.52 + 0.48 * p.expand);
  const root = m.radial(facing, 0.085, i * (sulphur ? 0.061 : ling ? 0.117 : 0.048));
  const cap = b.varied(p, k + 2, p.accent);
  const grid = b.patch(28, 78, 3, (u, t) => {
    const d = facing + (u - 0.5) * (ling ? 3.21 : sulphur ? 2.538 : 2.44);
    const v = 1 - Math.abs(2 * t - 1);
    const fold = sulphur ? 0.16 * Math.sin(5 * d) + 0.041 * Math.cos(21 * d + v)
      : (p.f === 'pink' ? 0.127 : 0.048) * Math.sin(7 * d + 2 * v) + 0.017 * Math.sin(16 * d);
    const x = v + 0.022 * Math.sin(u * 21 + v);
    const stripes = 0.43 + 0.33 * Math.cos(x * 33) + 0.17 * Math.sin(57 * x) + x ** 14;
    const gill = t > 0.5 && !(sulphur || tail || ling) ? 0.036 * Math.sin(26 * d) * v * (1 - v) : 0.0;
    const y = v * ((tail || sulphur || ling ? 0.19 : p.f === 'pink' ? 0.63 : 0.37) + fold * 0.53) + (ling ? 0.15 : 0.082) * Math.sin(b.TAU * t) + gill;
    let pigment;
    if (t > 0.5) pigment = mul(sulphur || ling ? cap : p.f === 'pink' ? b.mix(cap, p.base, 0.42) : p.base, 1 + gill * 19);
    else if (tail) {
      const zone = b.mix([0.025, 0.021, 0.035], cap, v ** 2);
      const band = b.mix(zone, p.base, 0.56 * v * min(1.0, max(0.0, stripes)));
      pigment = b.mix(band, [0.93, 0.89, 0.78], v ** 19);
    } else if (ling) pigment = mul(b.mix(p.base, cap, v ** 9), 0.83 + 0.17 * Math.cos(x * 35));
    else if (sulphur) pigment = b.mix(mul(p.base, [1.0, 0.66, 0.49]), cap, min(1.0, 0.18 + 0.12 * Math.cos(v * 31 + fold * 3) + v ** 6));
    else pigment = b.mix(cap, p.base, v ** 6);
    return [add(root, m.radial(d, r * (0.009 + v * (1 + fold) * (1 - 0.73 * (2 * u - 1) ** 6)), r * y)), mul(pigment, 0.54 + v * 0.54)];
  }, { minRows: 6, minCols: 10 });
  return [b.stem(p, m.ZERO, root, 0.058, 0.042, ling ? p.base : p.accent), grid];
}
function star(p, root, a, r, i, k) {
  const mid = add(root, mul(m.UP, r * 0.78)), lobes = 7 + i % 4, collar = p.f === 'earthstar';
  const earth = collar ? b.mix(p.base, [0.95, 0.86, 0.68], 0.59) : p.base;
  const sac = collar ? b.mix(p.accent, earth, 0.63) : p.accent;
  const top = add(mid, mul(m.UP, 1.51 * r));
  return [
    ...range(0, lobes - 1).map((j) => b.blade(p, k + 2 * j, mid, a + j * b.TAU / lobes, r * 2.45 * (0.46 + 0.54 * p.expand),
      -r * 0.74, r * (collar ? 0.78 : 1.01), earth, {
        arch: r * 0.536, twist: b.signed(p, k + 2 * j + 1) * 0.37, rows: 14, cols: 6, fold: 0.31,
        ripple: 0.065, edge: (t) => (collar ? 1.51 - t : 1.31 - 0.52 * t),
        paint: (t, x, c) => b.mix(c, earth, 0.56 * Math.abs(x) ** 4),
      })),
    ...(collar ? [b.bead(p, mid, r * 1.29, r * 0.35, earth, { rows: 9, cols: 30, shape: (z, d) => 1 + 0.1 * Math.sin(8 * d) })] : []),
    b.bead(p, add(mid, mul(m.UP, r * 0.839)), r * 0.86, r * 0.724, sac, { cols: 28, rows: 21, shape: (z) => 1 - 0.16 * z,
      paint: (t, x, c) => mul(c, 0.71 + 0.32 * t + 0.064 * Math.cos(x * 8)) }),
    b.sweep(p, (t) => add(top, mul(m.UP, r * t * 0.34)), (t) => r * (0.374 - 0.213 * t), p.base, { rows: 6, cols: 19, tile: 3 }),
    b.bead(p, add(top, mul(m.UP, r * 0.345)), r * 0.142, r * 0.025, [0.04, 0.024, 0.017]),
  ];
}
function mane(p, at, r, k) {
  return [b.bead(p, at, r, r * 0.82, p.base, { rows: 12, cols: 18, shape: (z, x) => 1 + 0.068 * Math.sin(x * 5 + z * 7) }),
    ...range(0, 197).map((j) => {
      const y = 1.96 * j / 198 - 1, d = j * m.TURN;
      const pt = add(at, m.radial(d, r * Math.sqrt(1 - y * y) * 0.994, 0.82 * y * r));
      const size = (0.68 + 0.49 * b.draw(p, k + 2 * j) - 0.32 * y) * r * (0.37 + 0.63 * p.expand);
      return b.sweep(p, (t) => add(pt, m.radial(d, size * 0.267 * Math.sin(t * 1.74), -size * t)),
        (t) => r * 0.062 * (1 - 0.972 * t * t), b.varied(p, k + 2 * j + 1, p.accent, 0.17),
        { cols: 6, rows: 6, fine: j % 3 !== 0, tile: 3 });
    })];
}
function fruit(p, i) {
  const k = 1 + 307 * i, a = p.phase + i * m.TURN, q = Math.sqrt(i / p.m.count);
  const h = (1 - 0.34 * q) * (0.86 + 0.22 * b.draw(p, k)), r = p.m.width * h;
  const f = p.f, reach = (0.29 * q + 0.18 * b.draw(p, k + 1)) * (p.f === 'white' ? 0.31 : 1.0);
  if (f === 'ramaria') {
    const root = m.radial(a, 0.148 * q);
    const foot = [0.78, 0.61, 0.48];
    return [b.bead(p, add(root, mul(m.UP, 0.106)), 0.106, 0.19, foot, { rows: 9, cols: 13 }),
      ...forks.tuft(p, 10001 + k, root, a, h * 0.356, r * 1.37, 5, q * 0.54, b.mix(foot, p.base, 0.32))];
  }
  if (f === 'violet') return forks.tuft(p, 10001 + k, m.radial(a, 0.274 * q), a, h * 0.41, r, 4, q * 0.64, p.base);
  if (['elfcup', 'orange', 'nest'].includes(f))
    return cup(p, m.radial(a, p.m.width * Math.sqrt(i) * 1.86), a, r, h * (f === 'nest' ? 1 : f === 'orange' ? 0.295 : 0.71), k);
  if (['earthstar', 'saccate'].includes(f)) return star(p, m.radial(a, q * 2.93), a, r, i, k);
  if (f === 'mane') return mane(p, m.radial(a, q * 0.475, 0.73 - 0.371 * q), r, k);
  if (['spindle', 'white'].includes(f)) return [
    b.sweep(p, (t) => add(m.radial(a, q * (f === 'white' ? 0.19 : 0.31)), m.radial(a + 0.36 * Math.sin(5 * t + i), t * reach, h * t)),
      (t) => r * (0.59 + 0.71 * Math.sin(t * Math.PI * 0.78)) * (1 - 0.984 * t ** (f === 'white' ? 31 : 8)), p.base,
      { rows: 21, cols: 9, minRows: 5, tile: 3, paint: (t) => b.mix(p.base, p.accent, t) })];
  if (f === 'lemon') return golden(p, i, a, k);
  return bracket(p, i, a, k);
}
export const grow = (p) => range(0, p.m.count - 1).flatMap((i) => fruit(p, i));
