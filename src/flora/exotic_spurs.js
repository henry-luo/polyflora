// Port of flora/exotic_spurs.ls. Nectar spurs, keels and bilateral
// flowers. In the face plane, X spans the wings and +Z points towards the
// landing platform.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './exotic_surfaces.js';
import { range } from '../lambda/core.js';

const columbine = (v) => [
  ...b.ring(v, 5, 0, [1, 0, 24, 6, 46, -9], 10.1, { point: 0.84, flare: -0.44, wave: 0.65 }),
  ...b.ring(v, 5, Math.PI, [6, 2, 11, 25, 24, 24], 10, { tipWidth: 0.53, point: 0.42, base: v.lip, cup: 0.54 }),
  ...range(0, 4).flatMap((i) => {
    const a = Math.PI + (i * g.TAU) / 5;
    const end = g.radial(a + 0.05, 27, -62 + 3 * Math.sin(i));
    return [b.wire(g.radial(a, 7, 5), g.radial(a, 18, -22), end, 6.1, 0.75, v.tip, v.base, 22, 14),
      b.globe(end, [1.4, 1.96, 1.4], v.base, 8)];
  }),
  ...b.stamens(v, 19, 5, 34, 1.28)];
const barrenwort = (v) => [
  ...b.ring(v, 4, 0.32, [1, 0, 18, -5, 30, -2], 10.8, { point: 0.84, base: v.ink, twist: 0.39 }),
  ...b.ring(v, 4, 1.1, [2, 0, 21, 21, 47, -26], 7.6, { point: 0.97, flare: -1.38, cup: 0.6, twist: 0.65 }),
  ...range(0, 3).map((j) => {
    const a = 1.1 + (j * Math.PI) / 2;
    return b.wire(g.radial(a, 5, 5), g.radial(a, 29, 17), g.radial(a, 48, -28), 4.31, 0.37, v.base, v.tip, 19, 11);
  }),
  ...b.stamens(v, 4, 6, 23, 1.6)];
const flame = (v) => [
  b.wire(p.ZERO, [0, 3, -18], [-8, -13, -54], 6.1, 1.69, v.tip, v.base, 23, 14),
  b.globe([0, 5, 6], [13, 13, 19], v.tip, 22),
  ...b.ring(v, 5, 0, [0, 6, 17, 23, 16, 24], 7.2, { mark: 'tip', tip: v.ink, tipWidth: 0.52, shift: [0, 0, 9], point: 0.54 }),
  ...b.ring(v, 5, 0.62, [0, 11, 7, 28, 10, 28], 5.8, { base: v.ink, tip: v.lip, shift: [0, 0, 9], wave: 0.85 })];
const hearts = (v) => [
  ...[-1, 1].flatMap((s) => {
    const path = range(0, 22).map((i) => {
      const t = i / 22;
      return [s * (13 * Math.sin(3.2 * t) + 7 * t), 4 * Math.sin(3.08 * t), -18 * Math.sin(t * Math.PI) + 37 * t * t];
    });
    return [g.stalk(path, range(0, 22).map((i) => 0.6 + 9.5 * Math.sin(3.14 * (i / 22)) ** 0.53), 17, v.base, v.tip),
      b.blade(v, s * 0.28, [0, 3, 22, 20, 29, 5], 5.2, { shift: [s * 5, 0, 12], sway: s * 9, twist: 1.22 * s, tip: v.lip })];
  }),
  b.globe([0, 6, 23], [5.7, 6, 17], v.lip, 15),
  b.wire(p.ZERO, [0, 8, 17], [0, 2, 47], 3.72, 0.8, v.lip, v.base)];
function cockatoo(v) {
  const path = range(0, 38).map((i) => {
    const t = i / 38;
    return [28 * Math.sin(4.48 * t), 11 * t, 8 - 18 * Math.cos(4.48 * t) + 18 * t];
  });
  return [b.globe([1, 0, -7], [9, 9, 10], v.base, 18),
    g.stalk(path, range(0, 38).map((i) => 0.61 + 14.7 * (1 - (i / 38) ** 3.2) ** 2), 24, v.lip, v.tip),
    ...b.ring(v, 3, 0, [0, 0, 10, 11, 15, 4], 5.8, { shift: [-7, 0, -12], tip: v.base, base: v.green }),
    b.globe([-4, 12, -11], [5, 2, 3.8], v.ink)];
}
const keel = (v) => [
  b.blade(v, 0.19, [0, 0, 39, 29, 69, 4], 12, { sway: 8, cup: 0.98, point: 0.58, twist: 0.43, mark: 'lines' }),
  ...[-1, 1].flatMap((s) => [
    b.blade(v, 0.42 * s, [0, 3, 19, 18, 40, -4], 8.6, { cup: 0.49, point: 0.59, twist: 0.9 * s }),
    b.blade(v, s * 2.4, [0, 1, 32, 8, 26, -1], 10.1, { point: 0.43, sway: s * 7, twist: -1.26 * s })]),
  b.wire(p.ZERO, [-3, 22, 25], [14, 4, 68], 3.5, 0.41, v.base, v.tip, 25, 12)];
const parrot = (v) => [
  b.blade(v, 3.14, [0, 0, 31, 28, 62, 5], 10.1, { mark: 'flame', turn: 12, sway: -9, cup: 0.73, flare: -0.85 }),
  ...[-1, 1].flatMap((s) => [
    b.blade(v, 2.59 * s, [1, 0, 21, 4, 29, 28], 6.8, { cup: 0.62, tip: v.lip, twist: s * 1.15 }),
    b.blade(v, s * 1.72, [0, 0, 19, 3, 29, -12], 5.0, { sway: s * 7, twist: 1.12 * s })]),
  b.wire(p.ZERO, [-19, 19, -14], [-12, 5, -54], 4.1, 0.35, v.base, v.tip, 18, 10)];
const rabbit = (v) => [
  ...[-1, 1].map((s) => b.blade(v, s * 2.74, [0, 0, 19, 7, 43, -3], 6.4, { point: 0.5, cup: 0.41, sway: -s * 3, flare: 0.71 })),
  b.blade(v, 0, [2, 4, 21, 27, 44, 13], 23.3, { point: 0.46, flare: 0.95, tipWidth: 0.48, notch: 0.11, wave: 0.41, mark: 'iris' }),
  b.wire(p.ZERO, [12, -14, 39], [-17, -11, 72], 5, 0.55, v.base, v.tip, 26, 12),
  b.globe([0, 7, 0], [9, 3, 4], v.base)];
const violet = (v) => [
  ...[-1, 1].flatMap((s) => [
    b.blade(v, 2.6 * s, [0, 1, 16, 9, 51, 2], 18, { tip: v.ink, base: v.base, point: 0.43, wave: 0.64, sway: s * 4, twist: s * 0.44 }),
    b.blade(v, 1.24 * s, [0, 1, 21, 13, 49, 10], 18, { point: 0.47, mark: 'lines', wave: 0.48 })]),
  b.blade(v, 0, [0, 2, 29, 14, 47, 6], 19, { point: 0.58, mark: 'lines', tipWidth: 0.31, notch: 0.12 }),
  b.globe([0, 8, 0], [5, 6, 6], v.lip),
  b.wire([0, 0, 2], [0, -12, 6], [0, -11, 15], 3, 2, v.base, v.tip)];
const butterfly = (v) => [
  ...[-1, 1].flatMap((s) => [
    b.blade(v, s * 2.59, [0, 0, 23, 8, 41, 0], 13, { mark: 'ink', tipWidth: 0.31, notch: 0.33, twist: 0.38 * s }),
    b.blade(v, s * 1.35, [0, 0, 21, 7, 48, 3], 8.4, { point: 0.5, tipWidth: 0.33, notch: 0.43, twist: 0.67 * s })]),
  b.blade(v, Math.PI, [0, 2, 21, 6, 47, -1], 12.4, { base: p.CREAM, mark: 'ink', point: 0.59 }),
  b.blade(v, 0, [1, 1, 18, 21, 42, 24], 10.4, { mark: 'quill', tipWidth: 0.78, cup: 1.03, notch: 0.14 }),
  ...b.stamens(v, 5, 4, 13, 1.62)];
export function parts(v) {
  const f = v.genus;
  return f === 'Aquilegia' ? columbine(v) : f === 'Epimedium' ? barrenwort(v)
    : f === 'Tropaeolum' ? flame(v) : f === 'Dicentra' ? hearts(v)
    : f === 'Impatiens' ? cockatoo(v) : f === 'Clianthus' ? keel(v)
    : f === 'Lotus' ? parrot(v) : f === 'Utricularia' ? rabbit(v)
    : f === 'Viola' ? violet(v) : butterfly(v);
}
