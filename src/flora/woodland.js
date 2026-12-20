// Port of flora/woodland.ls. Woodland flowers in the same local 100 mm
// frame as flowers.js.
import * as g from './geometry.js';
import * as p from './petals.js';
import { add, mul, min, max, or, range } from '../lambda/core.js';

export function sorrel(v) {
  const points = [];
  for (let i = 0; i <= 22; i++)
    for (let j = 0; j <= 32; j++) {
      const t = i / 22.0, d = j / 16.0 - 1, run = t - 0.29 * t ** 5.0 * d * d;
      const a = d * (0.46 + 0.14 * Math.sin(2.1 * t)), rise = 0.68 + 0.69 * (1 - v.opening) - 0.48 * run;
      const vein = (0.5 + 0.5 * Math.cos(4 * Math.PI * d)) ** 8.0;
      const tone = p.mix(v.base, v.tip, min(1.0, t * or(v.throatFade, 3.6)));
      points.push(g.vertex(g.radial(a, 2.2 + 48 * run * Math.cos(rise), 2 + 48 * run * Math.sin(rise) + 2.2 * t * d * d),
        p.mix(tone, v.veinColour, 0.61 * vein * Math.sin(Math.PI * t))));
    }
  const petal = g.grid(22, 32, false, points);
  return [p.bead('calyx', v.green, 6, 5, 1),
    p.ring('sepal', { base: v.green, tip: mul(v.green, 1.23), point: 0.92, taperedRim: true },
      [[5, 1, 0, 15, 5, 0.39]], v.key),
    p.group('flower-petal', petal, range(0, 4).map((i) => g.pose(p.ZERO, (i * g.TAU) / 5, 0.09 * (g.random(v.key + i) - 0.5)))),
    p.bead('ovary', v.base, 4, 4, 5), ...p.stamens(10, 4, 11, 3, p.GOLD, v.key)];
}

// Bunchberry's white display is two unequal pairs of bracts. The small
// flowers inside open from the outside of the dome towards its centre.
export function bunchberry(v) {
  const bract = { base: v.base, tip: v.tip, point: 0.71, fold: 0.137, twist: 0.054, flare: 0.18, curl: -0.12, old: v.old };
  const lift = 0.21 + 0.49 * (1 - v.opening);
  const sites = range(0, 18).map((i) => {
    const a = 2.39996 * i, u = Math.sqrt((i + 0.5) / 19);
    const h = 17 - 4 * u * u + 1.5 * g.random(v.key + i);
    return { a, pos: g.radial(a, 15 * u, h), open: u > 1.23 - 0.54 * v.opening };
  });
  const supports = sites.map((s) =>
    g.tube([add([0, 2, 0], mul(s.pos, 0.12)), add([0, 2, 0], mul(s.pos, 0.67)), s.pos], [1.3, 0.95, 1.8], 6, v.base));
  const open = sites.filter((s) => s.open);
  const pollen = open.flatMap((s) => range(0, 3).map((j) => {
    const a = s.a + (j * Math.PI) / 2;
    return g.pose(add(s.pos, g.radial(a, 2.1, 3.6)), a, -0.36, 0.76, 1.92, 0.76);
  }));
  return [p.bead('receptacle', v.green, 7, 4, 1),
    p.ring('flower-bract', bract, [[2, 2, 0, 46, 31, lift]], v.key),
    p.ring('flower-bract-inner', { ...bract, phase: Math.PI / 2 }, [[2, 2, 2, 39, 28, lift + 0.094]], v.key),
    p.single('pedicel', g.merge(supports)),
    p.group('bud', p.ball([0.86, 0.86, 0.56], 8), sites.filter((s) => !s.open).map((s) => g.pose(s.pos, s.a, -0.16, 2.84, 4, 2.84))),
    ...(pollen.length === 0 ? [] : [
      p.group('flower', p.ball([0.82, 0.82, 0.44], 8), open.map((s) => g.pose(s.pos, s.a, 0, 3.1, 2.5, 3.1))),
      p.group('style', p.ball([0.37, 0.19, 0.101], 6), open.map((s) => g.pose(add(s.pos, [0, 3, 0]), s.a, 0, 0.7, 2.4, 0.7))),
      p.group('anther', p.ball([0.99, 0.91, 0.56], 6), pollen)])];
}

// A single whorl of three green sepals alternates with three petals. Each
// pair of long pollen sacs is carried on its own short filament.
export function trillium(v) {
  const flat = v.flatPetals === true;
  const sepals = { base: mul(v.green, 0.82), tip: mul(v.green, 1.24), phase: Math.PI / 3, point: 0.78, flare: -0.36, fold: 0.09, curl: flat ? -0.06 : -0.16 };
  const petals = { base: v.base, tip: v.old ? v.alt : v.tip, old: v.old, point: 0.72, flare: 0.61,
    taperedRim: true, frill: 0.067, twist: 0.092, fold: 0.14, curl: -0.23 };
  const plate = flat ? { ...petals, flare: -0.23, fold: 0.045, twist: 0.027, curl: -0.11, frill: 0.009, mark: 'veined' } : petals;
  const rise = flat ? 0.27 : 0.62;
  const pollen = flat ? 1.32 : 0.84;
  const stamens = range(0, 5).map((i) => {
    const a = (i * Math.PI) / 3, h = 10 + 2 * g.random(v.key + i);
    return { a, pos: g.radial(a, 8, h) };
  });
  const stalks = stamens.map((q) => g.tube([g.radial(q.a, 3, 1), g.radial(q.a, 7, 6), q.pos], [1.2, 0.89, 0.68], 7, p.CREAM));
  return [p.bead('receptacle', v.green, 6, 4, 1),
    p.ring('sepal', sepals, [[3, 1, 0, flat ? 44 : 38, 14, (flat ? 0.02 : 0.38) + 0.63 * (1 - v.opening)]], v.key),
    p.ring('flower', plate, [[3, 2, 2, 52, flat ? 25 : 38, rise + 0.89 * (1 - v.opening)]], v.key),
    p.bead('ovary', flat ? [0.94, 0.8, 0.33] : [0.69, 0.77, 0.35], flat ? 4.3 : 5.4, 7.5, 8),
    p.single('filament', g.merge(stalks)),
    p.group('anther', p.ball(p.GOLD, 8), stamens.flatMap((q) => [-1, 1].map((side) =>
      g.pose(add(q.pos, g.radial(q.a + Math.PI / 2, side * pollen, 4)), q.a, -0.08, pollen + 0.07, 4.9, pollen + 0.46)))),
    p.group('stigma', p.ball(p.CREAM, 8), range(0, 2).map((i) => {
      const a = (g.TAU * i) / 3;
      return g.pose(g.radial(a, 1.7, 15), a, -0.69, 1.1, 3, 1.1);
    }))];
}

export function bloodroot(v) {
  const spec = { base: p.CREAM, tip: v.tip, old: v.old, point: 0.52, flare: 0.6, fold: 0.047, twist: 0.018, offset: Math.PI / 4, taperedRim: true };
  const angle = 1.28 * (1 - v.opening);
  return [p.bead('receptacle', v.green, 6, 4, 0),
    p.ring('flower', spec, [[4, 2, 2, 50, 21, 0.09 + angle], [4, 2, 3, 42, 19, 0.27 + angle]], v.key),
    p.bead('ovary', [0.71, 0.78, 0.36], 3.4, 8, 8),
    ...p.stamens(28, 10, 18, 3, p.GOLD, v.key)];
}

// Seven rounded lobes fan out from the basal leaf stalk. The two sides of
// the leaf remain folded towards each other while the bud emerges.
export function bloodroot_leaf(sp, s) {
  const fold = s.bloomStage == null ? 0.35 : max(0.24, 1.0 - 0.007 * s.bloomStage);
  const points = [];
  for (let i = 0; i <= 22; i++)
    for (let j = 0; j <= 84; j++) {
      const v = j / 42.0 - 1, t = (i + 0.05) / 22.05;
      const a = 2.11 * v, u = Math.cos(7 * Math.PI * v);
      const margin = 1 - 0.27 * (0.5 - 0.5 * u) ** 3.0 - 0.059 * (0.5 - 0.5 * Math.cos(21 * Math.PI * v)) ** 2.0;
      const r = t * margin * (1 - 0.35 * v * v);
      const vein = (0.5 + 0.5 * u) ** 10.0;
      const x = Math.sin(a) * r, z = r * Math.cos(a);
      const y = Math.abs(x) * fold + 0.041 * t * Math.sin(7 * Math.PI * v) - 0.11 * t * t + 0.018 * vein * t;
      const green = add(mul(sp.green, 0.91 + 0.046 * Math.cos(25 * t - 2 * a)), mul(mul([0.18, 0.17, 0.12], vein), 1 - t * 0.8));
      points.push(g.vertex([sp.width * 0.54 * x, sp.blade * y, sp.blade * z], green));
    }
  return g.grid(22, 84, false, points);
}
