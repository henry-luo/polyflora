// Port of flora/exotic_bells.ls. Nodding bells, hinged tubes and umbels.
// The junction of each pedicel and its tube is a shared point on the same
// local centreline.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './exotic_surfaces.js';
import { add, sub, mul, range } from '../lambda/core.js';

const paw = (v) => [
  b.wire(p.ZERO, [1, 32, 0], [0, 67, 0], 2.06, 0.81, v.base, v.base),
  ...range(0, 6).flatMap((j) => {
    const h = 8.7 * j, a = j * 2.58 + 0.26 * Math.sin(j), root = [0, h, 0];
    const wrist = add(root, g.radial(a, 14, 7));
    const end = add(root, g.radial(a, 38 - 11 * Math.sin(j), 28 + 5 * Math.sin(13 * j)));
    return [b.wire(root, add(root, g.radial(a, 11, 9)), wrist, 1.95, 2.41, v.base, v.green, 8, 7),
      b.wire(wrist, add(root, g.radial(a, 25, 40 + 11 * Math.cos(j))), end, 2.95, 4.07, v.green, v.tip, 18, 14),
      ...b.ring(v, 6, a, [2, -2, 4, 6, 7, 9], 2.21, { shift: end, base: v.tip, rows: 11, cols: 5, twist: 0.4, sway: 1.9 }),
      ...b.stamens(v, 3, 4, 9, 0.82, end)];
  })];
const spike = (v) => [
  b.wire(p.ZERO, [0, 24, 0], [0, 75, 0], 3.29, 1.45, v.green, v.base),
  ...range(0, 8).flatMap((j) => {
    const a = 2.4 * j, h = 22 + 6 * j, u = j / 8;
    const root = g.radial(a, 6, h);
    const path = range(0, 19).map((k) => {
      const f = k / 19;
      return add(root, g.radial(a, (25 - 8 * u) * f, (-31 + 16 * u) * f * f));
    });
    const tube = g.stalk(path, range(0, 19).map((k) => 3.3 + 4.2 * Math.sin(2.33 * (k / 19))), 14, v.base, v.tip);
    const colors = [];
    for (let k = 0; k <= 19; k++)
      for (let jj = 0; jj <= 14; jj++)
        colors.push(...(k >= 18 ? v.ink : mul(p.mix(v.base, v.tip, b.sat((k - 5) / 6)), 0.93 + 0.07 * Math.cos((6.28 * jj) / 7))));
    return [b.wire([0, h, 0], add(root, [0, 5, 0]), root, 1.3, 1.19, v.green, v.base, 6),
      { ...tube, colors },
      ...b.ring(v, 3, a, [4, 0, 6, -4, 5, -9], 4.75, { shift: add(path[19], [0, 4, 0]), rows: 8, cols: 6, tip: v.lip, base: v.tip })];
  })];
const canna = (v) => [
  ...b.ring(v, 3, 0.3, [0, 0, 17, 8, 36, -6], 6, { tip: v.base, base: v.green, point: 0.93 }),
  b.blade(v, 2.95, [0, 3, 29, 16, 62, -9], 13, { twist: 0.71, wave: 0.53 }),
  b.blade(v, -2.49, [2, 2, 31, 21, 48, 18], 10.8, { twist: -0.91, cup: 0.41, mark: 'lines' }),
  b.blade(v, 1.9, [1, 0, 24, 22, 40, 3], 15, { twist: 0.57, sway: 6, wave: 0.73 }),
  b.blade(v, -0.51, [1, 3, 24, 51, 32, 17], 8.83, { twist: 1.2, tipWidth: 0.43, mark: 'eye' }),
  b.blade(v, 0.61, [0, 0, 16, 24, 23, 43], 4.21, { tip: v.ink, twist: -2.07 }),
  b.wire(p.ZERO, [7, 24, 0], [6, 30, 13], 1.63, 0.91, v.base, v.lip)];
const ribbons = (v) => range(0, 4).flatMap((j) => {
  const a = (j * g.TAU) / 5, root = g.radial(a, 21, 14 + 7 * Math.sin(a));
  return [b.wire(p.ZERO, g.radial(a, 12, 19), root, 1.62, 1.15, v.green, v.base),
    ...range(0, 5).map((i) => b.blade(v, a + (i * g.TAU) / 6, [0, 0, 17, 18, 28, -5 + 7 * Math.sin(i + j)], 2.4,
      { shift: root, wave: 1.77, turn: 4.8, sway: 2.6, twist: 1.02, mark: 'quill', rows: 22, cols: 7 })),
    ...b.stamens(v, 4, 7, 17, 0.51, root)];
});
const lapageria = (v) => [
  ...b.ring(v, 3, 0, [1, 0, 19, 42, 38, 99], 22.2,
    { cup: 0.61, point: 0.48, tipWidth: 0.86, ink: p.mix(v.tip, v.ink, 0.28), mark: 'spot', wave: 0.22, flare: 0.71, cols: 24, rows: 37 }),
  ...b.ring(v, 3, Math.PI, [0, 0, 15, 51, 33, 93], 21,
    { cup: 0.53, point: 0.51, tipWidth: 0.77, flare: 0.77, twist: -0.1, rows: 34 }),
  ...b.stamens(v, 6, 9, 83, 1.51), b.wire(p.ZERO, [1, 60, 0], [1, 87, 2], 1.57, 0.75, v.green, v.lip)];
const star = (v) => [
  ...b.ring(v, 5, 0, [3, 4, 33, 0, 22, -46], 8.1, { cup: 0.47, point: 0.65, twist: 0.61, wave: 0.58 }),
  ...b.ring(v, 5, 0, [3, 1, 12, 16, 1, 34], 3.47, { tip: v.ink, base: v.base, cup: 0.68 }),
  b.wire(p.ZERO, [0, 23, 0], [0, 46, 0], 1.48, 0.63, v.base, v.lip)];
const candles = (v) => [
  ...b.ring(v, 12, 0.35, [1, 0, 27, 6, 45, 35], 2.67, { sway: 2.71, wave: 0.41, twist: 1.24, mark: 'lines' }),
  ...b.ring(v, 5, 0, [2, 0, 19, 23, 6, 68], 7, { cup: 0.61, point: 0.92, tip: v.ink, mark: 'lines' }),
  b.wire(p.ZERO, [0, 71, 0], [0, 104, 0], 2.58, 1.14, v.base, v.tip, 21, 10),
  ...range(0, 28).flatMap((i) => {
    const a = i * 2.4, y = 62 + i, root = [0, y, 0], end = g.radial(a, 5, y + 3);
    return [b.wire(root, add(end, [0, 1, 0]), end, 0.79, 0.44, v.tip, v.base, 4, 5), b.globe(end, [1.5, 1.1, 1.44], v.lip, 8)];
  })];
const fireworks = (v) => [
  ...range(0, 4).flatMap((i) => {
    const a = (i * g.TAU) / 5, end = g.radial(a, 35, 5 + 6 * Math.cos(i));
    return [b.wire(p.ZERO, g.radial(a, 31, 42), end, 1.37, 0.63, v.base, v.ink, 17, 6),
      b.bell(v, 0, -34, 3, 11, 6, 6, 1.7, 0.03, end),
      ...b.ring(v, 6, a, [4, -31, 4, -41, 10, -37], 3.1, { base: v.ink, tip: v.lip, shift: end, rows: 10, cols: 6 })];
  }),
  ...b.ring(v, 8, 0, [0, 0, 10, 19, 23, 26], 5.11, { tip: v.ink, twist: 0.47, rows: 16, cols: 9 }),
  ...b.stamens({ ...v, lip: v.tip }, 6, 10, 27, 2.97)];
const ruff = (v) => [
  ...b.ring(v, 9, 0.1, [0, 0, 26, 1, 48, -7], 9.7, { tip: v.green, base: v.green, notch: 0.42, tipWidth: 0.55, ripple: 0.17, teeth: 15, cols: 24 }),
  ...b.ring(v, 6, 0.2, [0, 0, 24, 8, 27, 27], 12.1, { tipWidth: 0.28, point: 0.53, wave: 0.4, twist: 0.34 }),
  ...b.stamens(v, 23, 10, 19, 1.12),
  b.globe([0, 9, 0], [5.3, 7.4, 5.3], v.base)];
const nod = (v) => [
  ...b.ring(v, 4, 0.6, [0, 0, 13, 62, 45, 36], 14,
    { wave: 1.03, point: 0.91, mark: 'lines', cup: 0.55, twist: 1.57, flare: -0.77, rows: 35 }),
  ...b.stamens(v, 14, 8, 35, 1.43)];
export function parts(v) {
  const f = v.genus;
  return f === 'Anigozanthos' ? paw(v) : f === 'Lachenalia' ? spike(v)
    : f === 'Canna' ? canna(v) : f === 'Nerine' ? ribbons(v)
    : f === 'Lapageria' ? lapageria(v) : f === 'Primula' ? star(v)
    : f === 'Pavonia' ? candles(v) : f === 'Dichelostemma' ? fireworks(v)
    : f === 'Eranthis' ? ruff(v) : nod(v);
}
