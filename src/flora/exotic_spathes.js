// Port of flora/exotic_spathes.ls. Fused, hooded, and pouched structures.
// The spathe remains a continuous sheet around the spadix. Split the seam
// along the overlapping front lip.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './exotic_surfaces.js';
import { add, mul, max, min, range } from '../lambda/core.js';

function sheath(v) {
  const titan = v.genus === 'Amorphophallus', cobra = v.genus === 'Arisaema';
  const n = titan ? 112 : 52;
  const points = [];
  for (let i = 0; i <= 38; i++)
    for (let j = 0; j <= n; j++) {
      const t = i / 38, x = (j * 2) / n - 1, d = Math.abs(x), rim = t ** 5;
      const a = Math.PI - x * (3.61 - 1.14 * t * t) + (cobra ? 0.08 : 0.92 * (t - 0.8));
      const pleat = Math.cos(45 * x + 0.8 * Math.sin(6 * t));
      const fold = 0.045 * pleat + 0.034 * Math.sin(73 * x - 2 * t);
      const size = titan ? 15 + 15 * Math.sin(3.4 * t) + 38 * t ** 5 : cobra ? 11 + 5 * t + 11 * t * t : 6 + 13 * t + 14 * t ** 4;
      const section = size * (1 + fold * (titan ? 1.18 : 0.26) + 0.13 * x) * (0.59 + 0.41 * v.opening);
      const rise = titan ? 61 * t + rim * (3 * pleat + 3 * Math.sin(x * 7) + 2 * Math.sin(82 * x + 1))
        : cobra ? 93 * t - 54 * t * d ** 2 + 9 * Math.sin(t * Math.PI) : 99 * t - 32 * t * d ** 1.4 + 6 * x * t;
      const bend = cobra ? 49 * rim * (1 - d * d) : titan ? 0 : -17 * rim;
      const c = cobra ? p.mix(v.tip, v.base, b.sat(0.99 - 3.1 * t + 0.38 * pleat + 0.4 * d))
        : titan ? p.mix(v.base, v.tip, b.sat(3.4 * t - 1.36))
        : p.mix(v.base, v.tip, b.sat(1.9 * t - 0.38 + 0.22 * d));
      points.push(g.vertex(add(g.radial(a, section, rise), [0, 0, bend]), mul(c, 0.93 + 0.061 * pleat)));
    }
  const hood = g.grid(38, n, false, points);
  if (titan) {
    const spadix = [];
    for (let i = 0; i <= 34; i++)
      for (let j = 0; j <= 35; j++) {
        const t = i / 34, a = (-j * g.TAU) / 36;
        const r = (9 + 3 * Math.sin(t * Math.PI)) * (1 - t ** 4) ** 0.48 + 0.22;
        spadix.push(g.vertex(g.radial(a, r * (1 + 0.03 * Math.sin(9 * a + 4 * t)), 148 * t),
          p.mix(v.ink, v.lip, b.sat(3.2 * t - 0.48 + 0.19 * Math.cos(a * 6 + 12 * t)))));
      }
    return [hood, g.grid(34, 36, true, spadix)];
  }
  if (cobra) return [hood, b.wire(p.ZERO, [0, 43, 5], [0, 50, 10], 6, 5, v.green, v.lip, 18, 14),
    b.globe([0, 53, 10], [13, 14, 13], v.lip, 24)];
  return [hood, b.wire(p.ZERO, [0, 43, 3], [1, 68, 4], 5.1, 2.4, v.green, v.lip, 20, 16),
    b.globe([1, 68, 4], [2.47, 2.68, 2.47], v.lip)];
}
function pipe(v) {
  const points = [];
  for (let i = 0; i <= 38; i++)
    for (let j = 0; j <= 99; j++) {
      const t = i / 38, a = (-j * g.TAU) / 100, d = Math.cos(a);
      const fringe = Math.sin(27 * a + t * 4) + 0.58 * Math.cos(47 * a);
      const r = 6 + 41 * t ** 1.24 + 2 * t * Math.sin(3 * a) + t ** 5 * (0.55 * fringe - 17 * Math.exp(29 * (d - 1)));
      const x = Math.sin(a) * r, z = 11 * t + d * r * (1 + 0.26 * d * t);
      const y = 22 * Math.sin(1.94 * t) + 1.04 * t * fringe + 6 * t * d * d;
      const network = Math.cos(4.9 * x + Math.sin(2 * z)) * Math.sin(1.76 * z + 3 * Math.cos(x * 2));
      const edge = b.sat((t - 0.19) * 7);
      const hue = p.mix(v.tip, v.base, b.sat(1.77 * network - 0.13 + 0.65 * t ** 7));
      points.push(g.vertex([x, y, z], p.mix(d < -0.6 && t > 0.16 ? v.lip : v.ink, hue, edge)));
    }
  return [g.grid(38, 100, true, points), b.globe([0, 2, 0], [5, 4, 6], v.ink)];
}
const canopy = (v) => [
  b.bell(v, 0, 59, 4, 5, 25, 5, 3, 0.08),
  ...b.ring(v, 5, 0.6, [19, 54, 45, 88, 1, 92], 6.74, { cup: -0.36, point: 0.61, twist: 0.24, mark: 'spot' }),
  ...b.ring(v, 5, 0.6, [0, 92, 24, 93, 39, 82], 13.4, { mark: 'lines', wave: 0.4, point: 0.54, cup: -0.34 }),
  b.globe([0, 92, 0], [6, 3, 6], v.tip)];
function slipper(v) {
  const points = [];
  for (let i = 0; i <= 32; i++)
    for (let j = 0; j <= 51; j++) {
      const t = i / 32, a = (-j * g.TAU) / 52, r = Math.sin(t * 3.12) ** 0.42 + 0.02, u = Math.cos(a);
      const y = 17 * t + (14 + 8 * t) * u * r;
      const z = 53 * t - 4 + 5 * u * t;
      const x = (9 + 24 * t) * r * Math.sin(a);
      const spots = Math.cos(33 * t + 2 * a) * Math.sin(26 * a + 3 * Math.sin(16 * t));
      const c = p.mix(p.mix(v.base, v.tip, 0.12 + 0.85 * t), v.ink, b.sat(4 * t - 2.31 + 0.42 * spots + 1.22 * (1 - t) ** 3));
      points.push(g.vertex([x, y, z], c));
    }
  return [g.grid(32, 52, true, points),
    b.globe([0, 32, 30], [15, 6, 5], v.lip, 22),
    b.globe([0, 4, -7], [10, 9, 10], v.tip, 18),
    b.blade(v, Math.PI, [0, 1, 11, 22, 22, 12], 13, { wave: 0.7, cup: 0.7, tipWidth: 0.25, tip: v.base, mark: 'eye' }),
    ...b.ring(v, 2, 1.57, [0, 4, 6, 16, 11, 9], 4.5, { shift: [0, 0, -5], tip: v.base })];
}
const waratah = (v) => [
  ...b.ring(v, 11, 0, [1, 0, 29, -2, 53, 24], 10.4, { twist: 0.36, rows: 16, cols: 9 }),
  b.globe([0, 21, 0], [34, 26, 34], v.base, 28),
  ...range(0, 90).flatMap((j) => {
    const t = j / 91, a = 2.4 * j;
    const r = 32 * Math.sqrt(t), y = 18 + 26 * Math.sqrt(1 - t);
    const path = range(0, 14).map((i) => {
      const u = i / 14;
      return g.radial(a + 0.085 * u, r + 12 * t * u + 3.4 * Math.sin(6 * u), y + 24 * u - 13 * u ** 4 - 10 * t * u);
    });
    return [g.stalk(path, range(0, 14).map((i) => 1.97 - (1.24 * i) / 14), 7, v.tip, v.lip),
      b.globe(path[14], [1.91, 2.4, 1.78], v.tip, 7)];
  })];
const pitcher = (v) => [
  ...b.ring(v, 5, 0, [0, 0, 44, 0, 46, 24], 18, { point: 0.52, mark: 'lines', cup: 0.56 }),
  ...b.ring(v, 5, Math.PI, [0, 1, 47, 21, 28, 61], 17.5, { flare: 0.59, point: 0.61, twist: 0.16, wave: 0.74 }),
  b.wire(p.ZERO, [0, 19, 0], [0, 45, 0], 3, 2.3, v.green, v.lip),
  b.bell({ ...v, base: v.lip, tip: v.green }, 43, -13, 1, 15, 23, 5, 5, 0.18),
  ...b.stamens(v, 10, 8, 20, 1.4)];
function star(v) {
  const points = [];
  for (let i = 0; i <= 35; i++)
    for (let j = 0; j <= 119; j++) {
      const a = (-g.TAU * j) / 120, t = i / 35, ridge = 0.5 + 0.5 * Math.cos(5 * a);
      const r = t * (19 + 37 * ridge ** 3.7) + 0.37;
      const band = Math.sin(2.96 * r + 3 * Math.cos(14 * a + 0.38 * r));
      const h = 6 * Math.sin(3.1 * t) + 5 * t ** 3 * (1 - ridge) + 0.48 * t * band - 3 * t * t * ridge;
      const c = p.mix(v.tip, v.ink, b.sat(0.19 + 0.33 * band - 0.16 * t));
      points.push(g.vertex(g.radial(a, r, h), p.mix(v.base, c, b.sat(2.6 * t - 0.25))));
    }
  return [g.grid(35, 120, true, points),
    ...b.ring(v, 5, 0.61, [1, 3, 6, 16, 9, 10], 2.36, { base: v.lip, tip: v.ink, rows: 13, cols: 9 }),
    b.globe([0, 6, 0], [4.1, 6, 4.1], v.ink)];
}
export function parts(v) {
  const f = v.genus;
  if (f === 'Aristolochia') return pipe(v);
  if (f === 'Ceropegia') return canopy(v);
  if (f === 'Calceolaria') return slipper(v);
  if (f === 'Telopea') return waratah(v);
  if (f === 'Sarracenia') return pitcher(v);
  if (f === 'Stapelia') return star(v);
  if (f === 'Trillium') return [
    ...b.ring(v, 3, 0, [0, 0, 31, 6, 34, -35], 8, { tip: v.green, base: v.green, twist: -0.39 }),
    ...b.ring(v, 3, Math.PI, [0, 0, 31, 31, 0.31, 62], 13, { cup: 0.37, twist: 0.31, mark: 'lines' }),
    ...b.stamens(v, 6, 4, 23, 2.4)];
  return sheath(v);
}

// Pitchers and four-angled succulent shoots replace ordinary leaf blades.
// One open tube turns back inside the pitcher lip, with a taller dorsal hood.
export function rosette(sp, s) {
  const urn = sp.genus === 'Sarracenia';
  const points = [];
  for (let i = 0; i <= 34; i++)
    for (let j = 0; j <= 27; j++) {
      const a = (-g.TAU * j) / 28;
      const t = urn ? min(i / 27, 1.0) : i / 34;
      const inside = urn ? max(0.0, (i - 27) / 7) : 0.0;
      const crest = Math.cos(4 * a), hood = max(0.0, Math.cos(a)) ** 1.7;
      const ribs = Math.sin(11 * a + 2 * t);
      const length = sp.blade * (t - 0.39 * inside + 0.25 * hood * t ** 8);
      const r = urn ? 3 + 22 * Math.sin(t * 2.48) ** 1.25 + 5 * t ** 11 - 9 * inside + 0.8 * ribs * t ** 6
        : (7 + 3.4 * crest + 0.85 * Math.sin(48 * t) * crest) * (1.0 - 0.98 * t ** 8) ** 0.42;
      const spot = 0.67 + 0.23 * Math.cos(a * 7 + 2 * t) + 0.13 * ribs;
      const c = urn ? mul(p.mix(sp.green, sp.tip, b.sat(0.11 + t * t * spot + 0.3 * t ** 12)), 1 - 0.84 * inside)
        : mul(sp.green, 1.03 + 0.21 * crest + 0.048 * ribs);
      points.push(g.vertex(g.radial(a, r, length), c));
    }
  const body = g.grid(34, 28, true, points);
  const poses = range(0, s.leaves - 1).map((j) => {
    const a = (g.TAU * j) / s.leaves, u = s.leafSize * 0.01 * (0.86 + 0.14 * g.random(s.seed + j));
    return g.pose(g.radial(a, urn ? 13 : 21, 2), a, urn ? -0.78 + 0.19 * Math.sin(j) : -0.26, u, u, u);
  });
  return p.group('leaf-rosette', { ...body, samples: [{ y: 19, x: 16 }, { y: 12, x: 12 }] }, poses);
}
