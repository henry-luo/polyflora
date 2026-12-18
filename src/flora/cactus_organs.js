// Port of home_flora/cactus_organs.ls. Reproductive parts of TreeGen
// nature/arid.js. Named pear and cereus fruit develop from flowers. Keep
// unclassified beads with the host.
import * as b from '../botany/brush.js';
import * as stalk from './flower_stalk.js';
import * as m from '../botany/mesh.js';
import * as flowers from './brush_bloom.js';
import { add, sub, mul, range } from '../lambda/core.js';

function tuna(p, at, d, r) {
  const frame = m.around(d);
  const skin = b.patch(10, 12, 2, (u, t, j, i) => {
    const width = Math.sin(Math.PI * t) ** 0.64 * (0.72 + 0.56 * t);
    const h = 0.81 * t - 0.093 * t ** 11;
    const pt = add(at, mul(add(mul(d, h), mul(m.direction(frame, u * b.TAU), 0.284 * width)), r));
    return [pt, j >= 9 ? m.linear('#895132') : b.mix(p.accent, [0.96, 0.42, 0.17], 0.28 * t)];
  }, { wrap: true, minCols: 4, minRows: 3 });
  const beads = [];
  for (let j = 2; j <= 8; j++)
    for (let i = 0; i <= 3; i++) {
      const pt = skin.points[j * 13 + 3 * i + (j % 3)].p;
      beads.push(b.bead(p, pt, r * 0.022, r * 0.023, p.straw, { rows: 3, cols: 4, closeOnly: true }));
    }
  return b.tagged([skin, ...beads], 'fruit', 'flower', 'pear');
}
export function pad(p, k, tip, axis, r, side) {
  if (p.woody) {
    if (b.draw(p, k) < 0.38) return flowers.bloom(p, k + 1, tip, r * 0.52, m.linear('#ffdb19'), 9, 1, 0.894, { axis, small: true });
    return { k: k + 1, parts: [] };
  }
  if (p.f === 'beavertail') {
    const bloom = flowers.bloom(p, k, tip, r * 0.58, m.linear('#ff7e19'), 9, 2, 1.18, { axis, point: 0.79 });
    // Retain the original 10+9 petal draw span for the next pad.
    return {
      k: k + 95 + (p.close ? 32 : 0),
      // The seven sepals are the calyx of this flower, sharing its pivot.
      parts: b.tagged([...bloom.parts, ...range(0, 6).map((j) =>
        b.blade(p, k + j, tip, m.direction(m.around(axis), (j * b.TAU) / 7), r * 0.46, r * 0.53, r * 0.196, m.linear('#d9401a'), { axis, rows: 6, cols: 4, fine: true }))], 'flower', null, 'bloom'),
    };
  }
  if (b.draw(p, k) > 0.33)
    return {
      k: k + 1,
      parts: [...tuna(p, sub(tip, mul(axis, r * 0.18)), axis, r), ...tuna(p, add(sub(tip, mul(axis, r * 0.23)), mul(side, 0.34 * r)), m.unit(add(axis, mul(side, 0.68))), r * 0.93)],
    };
  return { k: k + 1, parts: [] };
}
export const apples = (p, k, body, r) =>
  range(0, k % 2).flatMap((i) => {
    const a = Math.trunc(b.draw(p, k + i) * p.ribs);
    const row = Math.trunc((body.rows * (5 + i * 2)) / 9);
    const at = body.points[row * (body.cols + 1) + a * Math.trunc(body.cols / p.ribs)].p;
    const d = m.unit(sub(at, body.points[row * (body.cols + 1) + ((a * Math.trunc(body.cols / p.ribs) + Math.trunc(body.cols / 2)) % body.cols)].p));
    const tip = add(at, mul(d, r * 0.87));
    return b.tagged([
      b.bead(p, add(at, mul(d, r * 0.39)), r * 0.443, r * 0.51, p.accent, { axis: d, rows: 9, cols: 12, paint: (t, a, c, pt) => mul(b.mix(c, m.linear('#d6436a'), t), 0.81 + 0.22 * t) }),
      b.stem(p, tip, sub(add(tip, mul(d, r * 0.24)), mul(m.UP, r * 0.23)), r * 0.05, r * 0.01, m.linear('#54352c'), { cols: 4, fine: true }),
    ], 'fruit', 'flower', 'apple');
  });
export const torch = (p, k, body, r) =>
  range(0, 1).flatMap((i) => {
    const row = Math.trunc((0.63 + 0.23 * i + 0.05 * b.signed(p, k + i)) * body.rows);
    const col = Math.trunc(b.draw(p, k + i + 2) * p.ribs) * Math.trunc(body.cols / p.ribs);
    const at = body.points[row * (body.cols + 1) + col].p;
    const d = m.unit(sub(at, body.points[row * (body.cols + 1) + ((col + Math.trunc(body.cols / 2)) % body.cols)].p));
    const path = (t) => add(at, mul(add(mul(d, 2.14 * t), mul(m.UP, 0.47 * t * t)), r));
    return b.tagged([
      b.sweep(p, path, (t) => r * (0.128 + 0.071 * Math.sin(3.14 * t) - 0.092 * t ** 5), p.accent, { rows: 9, cols: 9, paint: (t, x, c, pt) => b.mix(m.linear('#883237'), c, t) }),
      b.stem(p, path(1.0), path(1.17), r * 0.029, r * 0.011, p.straw, { cols: 4, fine: true }),
    ], 'flower', null, 'torch');
  });
export const saguaro = (p, k) =>
  range(0, 8).flatMap((i) => {
    const a = (i * b.TAU) / 9, d = m.radial(a, 0.49, 0.872), pt = m.radial(a, p.w * 0.52, 0.982);
    return [
      b.bead(p, pt, p.w * 0.19, p.w * 0.39, b.mix(p.base, p.straw, 0.34), { axis: d, cols: 7, rows: 5, fine: i % 3 !== 0 }),
      ...(i % 3 === 0 ? flowers.bloom(p, k + 35 * i, add(pt, mul(d, p.w * 0.31)), p.w * 0.465, p.accent, 11, 1, 0.78, { axis: d, small: true, fineHeart: true }).parts : []),
    ];
  });
export function barrel(p, k, n) {
  const draws = 5 * (12 + 10) + (p.close ? 32 : 0);
  return range(0, n - 1).flatMap((i) => {
    const a = i * m.TURN + p.phase;
    const at = add(m.radial(a, 0.29 * p.w, 0.931), m.radial(p.phase, 0.104));
    const tip = add(add(at, mul(m.radial(a), p.w * 0.057)), mul(m.UP, 0.061));
    return [stalk.lateral(p, at, tip, m.UP, 0.026, 0.021, p.base), ...flowers.bloom(p, k + i * draws, tip, p.w * 0.237, b.mix(p.accent, m.linear('#ffbc38'), 0.27), 12, 2, 0.97).parts];
  });
}
