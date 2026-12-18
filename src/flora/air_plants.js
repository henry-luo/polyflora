// Port of home_flora/air_plants.ls: attached flowers and fruit of
// TreeGen's epiphytes.
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flower from './brush_bloom.js';
import { add, sub, mul, idiv, range } from '../lambda/core.js';

export const mistletoe = (p, at, k) =>
  (k % 4 === 0 ? flower.bloom(p, k + 20, at, 0.034 * p.bloomScale * p.opening, p.white, 6, 1, 0.56,
    { small: true, axis: m.radial(p.phase + k, 0.97, 0.24) }).parts
    : b.tagged([b.bead(p, at, 0.014, 0.016, p.accent, { rows: 5, cols: 6 })], 'fruit', 'flower', p.f));
function pendant(p, k, i) {
  const a = p.phase + i * m.TURN, h = 0.34 + b.signed(p, k) * 0.078;
  const path = (t) => m.radial(a, 0.86 * t, h * t + 0.27 * Math.sin(Math.PI * t) - 0.394 * t * t);
  const parts = range(0, 5).flatMap((j) => {
    const at = path(0.763 + j * 0.044), d = a + j * m.TURN, z = k + 1 + j + 15 * idiv(j + 2, 3);
    const tip = sub(add(at, mul(m.radial(d), 0.053)), mul(m.UP, 0.063));
    return [b.blade(p, z, at, d, 0.053, -0.063, 0.018, p.accent, { fold: 0.92 }),
      ...(j % 3 !== 0 ? [] : flower.bloom(p, z + 1, tip, 0.036 * p.bloomScale * p.opening, m.linear('#db5397'), 3, 1, 0.62,
        { axis: m.unit(m.radial(a, 1.0, -0.35)), small: true }).parts)];
  });
  return [b.sweep(p, path, 0.006, p.accent, { rows: 10, minRows: 6 }),
    ...b.tagged([{ ...parts[0], face: m.radial(a, 1.0, 0.29) }, ...parts.slice(1)], 'flower', null, p.f)];
}
export const rosette = (p, k) => range(0, 6).flatMap((i) => pendant(p, k + 37 * i, i));

// Silver rosettes carry a raised inflorescence. In ball moss it is
// reduced to a few scattered violet flowers among the curling leaves.
function plume(p, k) {
  const xeric = p.f === 'xeric', ball = p.f === 'recurvata';
  const high = xeric ? 1.14 : ball ? 0.43 : 0.84;
  const color = m.linear(xeric ? '#cc7753' : ball ? '#a99477' : '#c56680');
  const tip = m.linear(xeric ? '#c8ce54' : ball ? '#8e62b8' : '#b73384');
  const path = (t) => m.radial(p.phase, 0.14 * t * t, t * high);
  const n = xeric ? 7 : ball ? 3 : 5;
  const parts = range(0, n - 1).flatMap((j) => {
    const a = p.phase + j * m.TURN, at = path(0.64 + 0.35 * j / n);
    const span = (xeric ? 0.29 : 0.084) * p.bloomScale, d = m.radial(a, span * 0.53, span);
    return [b.stem(p, at, add(at, d), 0.009, 0.004, color),
      ...range(0, ball ? 1 : 5).map((i) => {
        const t = i / 6;
        return b.blade(p, k + j * 7 + i, add(at, mul(d, t)), a + 0.54 * (i % 2 === 0 ? 1 : -1), span * 0.33, span * 0.46,
          span * 0.099, b.mix(color, tip, t), { fold: 0.92, tile: 2, rows: 7, cols: 4 });
      }),
      ...(!xeric && j % 2 === 0 ? flower.bloom(p, k + 80 + j * 15, add(at, d), 0.031 * p.bloomScale * p.opening,
        m.linear('#a57bcb'), 3, 1, 0.44, { small: true }).parts : [])];
  });
  return [b.sweep(p, path, xeric ? 0.019 : 0.008, color, { rows: 9, cols: 6 }), ...b.tagged(parts, 'flower', null, p.f)];
}
export function tillandsia(p, k) {
  const violet = m.linear('#6737ab');
  const stride = p.close ? 47 : 15;
  if (p.f === 'quill') {
    const parts = range(0, 22).flatMap((j) => {
      const t = j / 23, d = p.phase + Math.PI * j, at = mul(m.UP, 0.44 + t * 0.58);
      const z = k + j + stride * (j <= 7 ? 0 : j <= 10 ? 1 : j <= 15 ? 2 : 3);
      let bloom = [];
      if ([7, 10, 15].includes(j)) {
        const axis = m.unit(m.radial(d + 0.54, 0.93, 0.367)), pt = add(at, mul(axis, 0.174));
        bloom = [b.stem(p, at, pt, 0.011, 0.007, violet), ...flower.bloom(p, z + 1, pt, 0.148 * p.bloomScale * p.opening, violet, 3, 1, 0.21,
          { axis, heart: m.linear('#ffedbf'), point: 0.55 }).parts];
      }
      return [b.blade(p, z, at, d, 0.185 * p.bloomScale * (1 - 0.83 * t ** 3), 0.153, 0.086, p.accent,
        { minCols: 4, fold: 0.64, twist: 1.18, tile: 2, arch: -0.042 }), ...bloom];
    });
    return [b.stem(p, m.ZERO, m.UP, 0.02, 0.008, p.base), ...b.tagged(parts, 'flower', null, p.f)];
  }
  if (p.f === 'blush') return range(0, 3).flatMap((i) => {
    const d = i * m.TURN, root = m.radial(d, 0.019, 0.46);
    const end = add(root, m.radial(d, 0.057, (0.428 + i * 0.042) * p.bloomScale));
    const scale = p.bloomScale * p.opening;
    const lobes = range(0, 2).map((j) => {
      const a = d + j * b.TAU / 3;
      return b.blade(p, k + 3 * i + j, sub(end, mul(m.UP, 0.064)), a, 0.033 * scale, 0.099 * scale, 0.029 * scale, violet,
        { tile: 2, fold: 0.72, twist: 0.39, arch: 0.024, rows: 9, cols: 6 });
    });
    const stamens = range(0, 5).flatMap((j) => {
      const a = d + j * b.TAU / 6;
      const tip = add(end, m.radial(a, 0.021 * scale, (0.08 + 0.014 * Math.sin(j * 4)) * scale));
      return [b.stem(p, end, tip, 0.0026, 0.0018, p.white, { cols: 4, fine: true }),
        b.bead(p, tip, 0.0045, 0.011, m.linear('#ffd642'), { rows: 4, cols: 5, fine: true })];
    });
    return b.tagged([b.stem(p, root, end, 0.031 * scale, 0.023 * scale, violet, { tile: 2, rows: 6, cols: 10 }),
      ...lobes, ...stamens, b.stem(p, end, add(end, mul(m.UP, 0.111 * scale)), 0.004, 0.002, p.white)], 'flower', null, p.f);
  });
  return plume(p, k);
}
