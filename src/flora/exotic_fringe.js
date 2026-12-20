// Port of flora/exotic_fringe.ls. Each fringe attaches to its own petal.
// Keep filament tips and the ribs of a divided corolla even on the mobile
// representation.
import * as g from './geometry.js';
import * as b from './exotic_surfaces.js';
import * as p from './petals.js';
import { add, sub, mul, range } from '../lambda/core.js';

const passion = (v) => [
  ...b.ring(v, 10, 0.45, [0, 0, 26, 12, 48, -8], 11, { wave: 0.54, twist: 0.3 }),
  b.globe([0, 8, 0], [23, 5, 23], v.ink, 24),
  ...range(0, 92).map((j) => {
    const a = (j * g.TAU) / 93, k = v.key + j, long = j % 3 !== 0;
    const r = long ? 44 + 4 * Math.sin(j * 37) : 28 + g.random(k) * 6;
    const path = range(0, 15).map((i) => {
      const t = i / 15;
      return g.radial(a + 0.056 * Math.sin(10 * t + j) * t, 13 + (r - 13) * t, 11 + 8 * t + 3 * t * Math.sin(t * 19 + j) + 3 * Math.abs(Math.cos(a * 3)));
    });
    const tube = g.tube(path, range(0, 15).map((i) => 0.91 - 0.55 * (i / 15) ** 3), 5, v.ink);
    const colors = [];
    for (let i = 0; i <= 15; i++)
      for (let jj = 0; jj <= 5; jj++) colors.push(...([1, 4, 5, 9, 13, 15].includes(i) ? v.lip : i < 5 ? v.tip : v.ink));
    return { ...tube, colors };
  }),
  b.wire(p.ZERO, [0, 14, 0], [0, 26, 0], 3.6, 2.1, v.base, v.green),
  b.globe([0, 27, 0], [4.5, 5, 4.5], v.base),
  ...range(0, 7).flatMap((i) => {
    const a = i * 2.4, pos = g.radial(a, i < 5 ? 11 : 7, i < 5 ? 23 : 34);
    return [b.wire([0, i < 5 ? 20 : 28, 0], add(pos, [0, 2, 0]), pos, 1.32, 0.69, p.CREAM, v.base),
      b.globe(pos, [2.05, 1.4, 2.64], i < 5 ? v.base : v.tip, 8)];
  })];
const bat = (v) => [
  ...[-1, 1].flatMap((s) => [
    b.blade(v, 2.12 * s, [0, 0, 26, -8, 56, -6], 17, { wave: 0.84, tipWidth: 0.23, twist: -0.31 * s, point: 0.59 }),
    b.blade(v, s * 2.97, [1, -1, 16, 1, 34, -5], 9, { cup: 0.48, tip: v.ink })]),
  ...range(0, 12).flatMap((j) => {
    const a = 2.4 * j, root = g.radial(a, 10 + 10 * g.random(j), 7 + 7 * g.random(2 * j));
    return [b.wire(p.ZERO, sub(mul(root, 0.71), [0, 5, 0]), root, 0.65, 0.47, v.ink, v.base),
      b.globe(root, [3.37, 4.2, 3.8], v.ink, 10),
      ...b.ring(v, 5, a, [1, 1, 3, 4, 4, 3], 1.8, { shift: root, tip: v.lip, rows: 5, cols: 4 })];
  }),
  ...range(0, 12).map((j) => {
    const s = j % 2 === 0 ? 1 : -1, k = v.key + j;
    const x = (j - 6) * 10, h = 75 + 34 * g.random(k);
    const path = range(0, 28).map((i) => {
      const t = i / 28;
      return [x * t + s * (5 + 2.7 * j) * Math.sin(Math.PI * t), 12 * t + 15 * Math.sin(Math.PI * t), h * t * t - 18 * Math.sin(t * Math.PI) * Math.sin(j)];
    });
    return g.stalk(path, range(0, 28).map((i) => 0.55 - (0.42 * i) / 28), 6, v.base, [0.63, 0.38, 0.51]);
  })];
const pendant = (v) => [
  ...b.ring(v, 5, 0, [0, 0, 19, 10, 28, -32], 6.3, { wave: 0.83 }),
  ...range(0, 4).flatMap((j) => range(2, 9).flatMap((k) => [-1, 1].map((s) => {
    const a = (j * g.TAU) / 5, u = k / 11, r = 38 * u - 10 * u * u, y = 20 * u - 52 * u * u;
    return b.blade(v, a + s * 1.0, [0, 0, 7, 1, 15, -10 + 4 * Math.sin(k)], 1.44,
      { shift: g.radial(a, r, y), wave: 0.96, twist: 0.8 * s, rows: 12, cols: 5 });
  }))),
  b.wire(p.ZERO, [0, 45, 0], [6, 85, 4], 1.78, 1.01, v.base, v.tip, 22, 10),
  ...range(0, 28).flatMap((i) => {
    const a = 2.4 * i, u = i / 28, root = [5, 64 + 18 * u, 3];
    const end = add(root, g.radial(a, 12 - 6 * u, 11 * u - 3));
    return [b.wire(root, sub(end, [0, 3, 0]), end, 0.55, 0.25, v.tip, v.base, 5, 5),
      b.globe(end, [1.0, 0.66, 0.98], v.lip, 7)];
  })];
function divided(v) {
  const pink = v.genus === 'Dianthus', snow = v.genus === 'Nymphoides';
  const n = snow ? 14 : pink ? 10 : 7;
  const r = pink ? 24 : snow ? 47 : 33;
  const out = [...b.ring(v, 5, 0.32, [1, 1, r * 0.45, 9, r, 7], pink ? 7 : 10,
    { tipWidth: snow ? 0.0 : 0.57, point: snow ? 0.8 : 0.53, flare: 0.76, mark: pink ? 'ink' : 'plain' })];
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= n - 1; j++) {
      const a = 0.32 + (i * g.TAU) / 5;
      const d = (2 * j) / (n - 1) - 1, side = j % 2 === 0 ? 1 : -1;
      const k = v.key + j + 21 * i, wobble = Math.sin(k * 11);
      const root = g.radial(a, snow ? 7 + (37 * j) / n : r * (0.82 - 0.14 * d * d), 7.1);
      const shift = snow ? root : add(root, g.radial(a + 1.57, d * (pink ? 6 : 9), 0));
      if (snow) for (const s of [-1, 1])
        out.push(b.blade(v, a + s * 0.92, [0, 0, 6, 2, 14 - 4 * d * d, 6 + wobble * 3], 1.23,
          { shift: root, base: v.tip, twist: 0.92 * s, wave: 0.95, rows: 8, cols: 4 }));
      else out.push(b.blade(v, a + 0.58 * d, [0, 0, 10, 3, (pink ? 29 : 20) - 5 * d * d + 3 * wobble, side * (pink ? 6 : 2)],
        pink ? 1.12 : 2.65, { shift, sway: pink ? 3.3 * wobble : 0.6,
          twist: 0.49 * side, base: v.tip, rows: pink ? 18 : 10, cols: 5 }));
    }
  return [...out, ...b.stamens(v, 8, 6, 15, 0.89)];
}
const brush = (v) => [
  ...b.ring(v, 5, 0.43, [0, 1, 25, 4, 48, 12], 20, { mark: 'lines', point: 0.44, notch: 0.05, twist: 0.09 }),
  ...range(0, 4).flatMap((j) => range(0, 8).flatMap((i) => {
    const a = (j * g.TAU) / 5 + 0.43 + 0.09 * (i - 4), end = g.radial(a, 18 - 0.34 * Math.abs(i - 4), 11 + Math.cos(i));
    return [b.wire(g.radial(a, 3, 3), g.radial(a, 13, 7), end, 0.67, 0.34, v.green, v.lip, 5, 5),
      b.globe(end, [0.79, 1.03, 0.76], v.lip, 7)];
  })),
  ...b.stamens({ ...v, lip: v.base }, 5, 6, 18, 2.7)];
function gentian(v) {
  const petals = b.ring(v, 4, 0, [12, 43, 26, 69, 48, 61], 17.1, { point: 0.43, flare: 0.38, cup: 0.34, twist: 0.51, tipWidth: 0.25 });
  return [b.bell({ ...v, tip: v.ink }, 0, 49, 8, 13, 20, 4, 3, 0.19), ...petals,
    ...range(0, 3).flatMap((j) => range(0, 14).map((k) => {
      const index = 3 * ((8 + k) * 19 + 18);
      const root = petals[j].positions.slice(index, index + 3);
      return b.blade(v, (j * Math.PI) / 2 + 1.06, [0, 0, 3, 1, 8, 4 + Math.sin(k)], 0.91, { shift: root, base: v.tip, rows: 7, cols: 4 });
    })),
    ...b.stamens(v, 4, 7, 47, 1.8)];
}
const rocket = (v) => [
  b.globe([0, 6, 0], [19, 17, 19], v.base, 22),
  ...range(0, 83).flatMap((i) => {
    const a = 2.4 * i, t = i / 84;
    const root = g.radial(a, 14 * (1 - 0.8 * t), 26 * t - 5), u = 1 - t;
    const path = range(0, 14).map((j) => {
      const f = j / 14;
      return add(root, g.radial(a + 0.08 * f, 23 * f + 30 * u * f * f, f * 21 - 69 * f * f * u + 13 * f ** 8));
    });
    return [g.stalk(path, range(0, 14).map((j) => 0.98 - (0.47 * j) / 14), 6, v.tip, v.lip),
      b.globe(path[14], [0.83, 1.91, 0.81], v.ink, 6)];
  })];
const onion = (v) => [
  b.globe([0, 12, 0], [8, 9, 8], v.green), b.wire(p.ZERO, [0, 5, 0], [0, 11, 0], 1.4, 1.7, v.green, v.green),
  ...range(0, 83).flatMap((i) => {
    const t = i / 84, a = i * 2.4, r = i % 3 === 0 ? 44 + 11 * g.random(i) : 14 + 11 * g.random(i);
    const end = g.radial(a, r * Math.sin(2.75 * t), 12 + r * Math.cos(2.75 * t));
    return [b.wire([0, 12, 0], add(mul(end, 0.55), [0, 3, 0]), end, 0.38, 0.24, v.green, v.ink, 4, 5),
      b.globe(end, [1.1, 1.44, 1.1], v.tip, 6),
      ...range(0, 4).map((k) => g.tube([end, add(end, g.radial((k * g.TAU) / 5, 2.25, 1))], [0.64, 0.1], 4, v.lip))];
  })];
export function parts(v) {
  const f = v.genus;
  return f === 'Passiflora' ? passion(v) : f === 'Tacca' ? bat(v)
    : f === 'Hibiscus' ? pendant(v) : f === 'Parnassia' ? brush(v)
    : f === 'Gentianopsis' ? gentian(v) : f === 'Leucospermum' ? rocket(v)
    : f === 'Allium' ? onion(v) : divided(v);
}
