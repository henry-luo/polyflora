// Port of flora/exotic_composites.ls. Dense inflorescences. Distribute
// florets by projected area, keeping anthers, bract tips and the ranks of
// styles at every detail level.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './exotic_surfaces.js';
import { add, sub, mul, range } from '../lambda/core.js';

const brush = (v) => [
  ...b.ring(v, 6, 0, [0, 0, 39, 8, 29, 35], 17, { point: 0.56, mark: 'lines', rows: 18, cols: 13 }),
  b.globe([0, 22, 0], [24, 18, 24], v.tip, 24),
  ...range(0, 107).flatMap((j) => {
    const f = Math.sqrt(j / 108), a = 2.4 * j, y = 71 - 12 * f * f + 4 * Math.sin(37 * j);
    const end = g.radial(a, 38 * f, y);
    return [b.wire(g.radial(a, 20 * f, 18), g.radial(a, 26 * f, y * 0.8), end, 1.59, 0.43, v.base, v.tip, 8, 6),
      b.globe(end, [0.85, 2.37, 0.86], v.lip, 7)];
  })];
function sphere(v) {
  const red = v.genus === 'Scadoxus';
  const n = red ? 118 : 189;
  const out = [b.wire(p.ZERO, [0, 9, 0], [0, 23, 0], 3, 4, v.green, v.base),
    b.globe([0, 23, 0], red ? [18, 18, 18] : [35, 35, 35], v.base, 30)];
  for (let j = 0; j <= n - 1; j++) {
    const t = (j + 0.5) / n, y = 1.0 - t * 1.97;
    const a = j * 2.39996, d = g.radial(a, Math.sqrt(1 - y * y), y);
    const r = red ? 42 + 6 * g.random(j) : 47 + 4 * Math.sin(j);
    const end = add([0, 23, 0], mul(r, d)), axis = g.radial(a + 1.57, 1, 0);
    const root = add([0, 23, 0], mul(red ? 12 : 31, d));
    if (red) {
      out.push(g.stalk([root, sub(end, mul(11, d)), end, add(end, mul(4, d))], [0.72, 0.88, 0.44, 0.32], 6, v.base, v.tip));
      for (let k = 0; k <= 5; k++) {
        const turn = (k * Math.PI) / 3 + 0.27 * j;
        const tangent = [y * Math.sin(a), -Math.sqrt(1 - y * y), y * Math.cos(a)];
        const ray = add(mul(Math.cos(turn), axis), mul(Math.sin(turn), tangent));
        const side = mul(0.72, sub(mul(Math.cos(turn), tangent), mul(Math.sin(turn), axis)));
        const base = sub(end, mul(10, d)), tip = add(add(end, mul(7, ray)), d);
        out.push(g.grid(1, 1, false, [g.vertex(sub(base, side), v.base), g.vertex(add(base, side), v.base),
          g.vertex(sub(tip, mul(0.14, side)), v.tip), g.vertex(add(tip, mul(0.14, side)), v.tip)]));
      }
      out.push(b.globe(add(end, mul(4, d)), [0.74, 0.9, 0.71], v.lip, 6));
    } else {
      out.push(g.stalk([root, sub(end, mul(6, d)), end], [4.2, 3.2, 0.21], 8, v.base, v.tip),
        g.tube([sub(end, mul(6, d)), add(end, mul(2, axis))], [1.17, 0.12], 4, v.lip));
    }
  }
  return out;
}
const protea = (v) => [
  b.globe([0, 38, 0], [26, 32, 26], v.base, 22),
  ...range(0, 3).flatMap((rank) => range(0, 10).map((i) => {
    const a = ((i + rank * 0.39) * g.TAU) / 11, z = rank / 3, y = 4 + 28 * z;
    return b.blade(v, a, [13, y, 43 - 7 * z, y + 21, 38 - 15 * z, 27 + 63 * z], 10.4 - 2 * z,
      { rows: 23, cols: 14, flare: -0.28, point: 0.69, cup: 0.32, base: p.mix(v.green, v.tip, z),
        tip: p.mix(v.tip, v.lip, 0.8 * z * z), mark: 'tip' });
  })),
  ...range(0, 63).map((i) => {
    const a = i * 2.4, f = Math.sqrt(i / 64), r = 23 * f;
    return b.wire(g.radial(a, 0.7 * r, 49), g.radial(a, r, 80), g.radial(a + 0.4, r * 0.89, 92 - 8 * f + 2 * Math.sin(i)), 1.47, 0.5, v.lip, v.ink, 9, 6);
  })];
function banksia(v) {
  const points = [];
  for (let i = 0; i <= 54; i++)
    for (let j = 0; j <= 83; j++) {
      const a = (-g.TAU * j) / 84, t = i / 54;
      const groove = Math.sin(t * 18 * Math.PI + 0.6 * Math.sin(a * 12)) * Math.cos(a * 12);
      const r = (28 + 2.86 * groove) * (0.019 + Math.sin(Math.PI * t) ** 0.32);
      const color = p.mix(v.base, v.ink, b.sat(0.3 - 0.87 * groove));
      points.push(g.vertex(g.radial(a, r, 96 * t), color));
    }
  return [g.grid(54, 84, true, points),
    ...range(0, 11).flatMap((j) => range(0, 8).flatMap((i) => {
      const h = 7 + i * 8.6 + Math.sin(3 * j);
      const a = (j * g.TAU) / 12 + 0.09 * Math.sin(i * 0.74);
      const r = 23 + 5 * Math.sin(i * 0.4);
      const path = range(0, 14).map((k) => {
        const u = k / 14;
        return g.radial(a + 0.11 * Math.sin(u * Math.PI), r - 3 + 18 * Math.sin(u * Math.PI), h + 18 * u - 3.5 * Math.sin(2 * g.TAU * u));
      });
      return [b.wire(g.radial(a, 6, h), g.radial(a, 22, h - 6), path[0], 2.8, 3.1, v.base, p.CREAM, 2, 7),
        g.stalk(path, range(0, 14).map((k) => 2.26 - (0.92 * k) / 14), 6, v.tip, v.ink)];
    }))];
}
// Model the tubular disc separately from the peripheral rays. A bare
// coneflower has no decorative rays, just its pendent green phyllaries.
const disc = (v, r, h, n, c, d) => [
  b.globe([0, 6, 0], [r, 7 + h, r], c, 24),
  ...range(0, n - 1).map((j) => {
    const a = j * 2.4, u = (j + 0.37) / n;
    const z = Math.sqrt(1 - u * u), k = r * z, base = g.radial(a, k * 0.91, 5 + (h + 7) * u);
    const tip = g.radial(a, k * 1.06, 7 + (h + 8) * u + 1.4 * Math.sin(j));
    const w = (1.34 * r) / Math.sqrt(n);
    return g.stalk([base, tip, add(tip, g.radial(a, 1.6 * z, 2.4 * u))], [w, w * 0.82, w * 0.24], 6, c, p.mix(c, d, g.random(j)));
  })];
const cornflower = (v) => [
  ...disc(v, 13, 7, 74, v.ink, v.lip),
  ...range(0, 12).flatMap((j) => {
    const a = (j * g.TAU) / 13, end = g.radial(a, 31, 14 + 3 * Math.cos(j));
    return [b.wire(g.radial(a, 6, 1), g.radial(a, 29, 7), end, 1.12, 3.13, v.base, v.tip, 9, 7),
      ...range(0, 4).map((i) => {
        const f = i / 4;
        return b.blade(v, a + 0.74 * (f - 0.5), [0, 0, 11, 10 * f, 18 + 3 * Math.cos(i), 17 * f - 7], 1.86,
          { shift: end, base: v.tip, twist: 1.7 * f, rows: 12, cols: 5 });
      })];
  }),
  ...range(0, 25).map((i) => {
    const end = g.radial(i * 2.4, 12, 21 + 4 * Math.cos(22 * i));
    return b.wire(p.ZERO, mul(end, 0.74), end, 1.0, 0.39, v.ink, v.lip, 7, 5);
  })];
function daisy(v) {
  const f = v.genus;
  if (f === 'Centaurea') return cornflower(v);
  if (f === 'Rudbeckia') return [...disc(v, 18, 47, 126, v.tip, v.ink),
    ...b.ring(v, 11, 0.17, [1, 1, 29, 4, 44, -25], 6.6, { tip: v.green, base: v.green, cup: 0.49, twist: 0.27 })];
  if (f === 'Carlina') return [
    ...disc(v, 21, 2, 126, v.ink, v.lip),
    ...range(0, 1).flatMap((rank) => range(0, 21).map((j) => {
      const a = ((j + rank * 0.48) * g.TAU) / 22;
      return b.blade(v, a, [12, 0, 39, 6 + rank * 8, 53 - rank * 10, 7 + 3 * Math.sin(j) + 8 * rank], 3.65,
        { point: 0.96, cup: 0.72, flare: -0.58, twist: 0.24, mark: 'ink', rows: 17, cols: 7 });
    }))];
  if (f === 'Helenium') return [
    ...disc(v, 15, 14, 98, v.base, v.lip),
    ...b.ring(v, 8, 0.42, [6, 3, 28, 0, 48, -17], 8.9, { tipWidth: 0.82, point: 0.59, flare: 0.82,
      ripple: 0.16, teeth: 9.42, twist: 0.25, wave: 0.54, cols: 24 })];
  return [...disc(v, 12, 0.2, 84, v.ink, v.base),
    ...range(0, 11).flatMap((i) => {
      const a = (i * g.TAU) / 12, marked = [1, 5, 8].includes(i), pos = g.radial(a, 18, 9);
      return [b.blade(v, a, [5, 0, 25, 13, 52, 12], 8.7, { mark: marked ? 'eyelet' : 'plain', point: 0.77 }),
        ...(marked ? [b.globe(pos, [5, 3.72, 5.05], v.ink, 14), b.globe(add(pos, [1, 3.6, 0]), [1.14, 0.58, 1.14], v.lip, 8)] : [])];
    })];
}
export function parts(v) {
  const f = v.genus;
  return f === 'Haemanthus' ? brush(v) : ['Scadoxus', 'Echinops'].includes(f) ? sphere(v)
    : f === 'Protea' ? protea(v) : f === 'Banksia' ? banksia(v) : daisy(v);
}
