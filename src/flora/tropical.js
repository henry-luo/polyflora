// Port of home_flora/tropical.ls: attached tropical flowers and hanging
// racemes from nature/canopy.js, and the staged banana bunch.
import * as life from '../botany/reproduction.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as flower from './brush_bloom.js';
import { add, sub, mul, range } from '../lambda/core.js';

export function head(p, k, a, tip) {
  if (p.rosette) return flower.bloom(p, k, tip, 0.191, p.accent, 10, 4, 0.85, { point: 0.91, heart: m.linear('#a066da') });
  const spathe = b.blade(p, k, tip, a, 0.131, 0.19, 0.092, p.accent, { fold: 0.51, arch: -0.013, flare: -0.42 });
  const spadix = b.stem(p, tip, add(add(tip, mul(m.radial(a), 0.062)), mul(m.UP, 0.149)), 0.015, 0.009, m.linear('#efce67'), { cols: 12 });
  return { k: k + 1, parts: b.tagged([spathe, spadix], 'flower', null, 'spadix') };
}
export function raceme(p, k, tip) {
  if (p.f === 'climbingRose') return flower.bloom(p, k, tip, 0.038, p.accent, 9, 3, 0.51, { small: true });
  if (p.f === 'ivy' && p.bloomStage != null) {
    const parts = range(0, 10).flatMap((j) => {
      const a = j * m.TURN;
      const pt = add(add(tip, mul(m.radial(a), 0.019 + 0.012 * (j % 2))), mul(m.UP, 0.031 - 0.018 * (j % 2)));
      return [b.stem(p, tip, pt, 0.0013, 0.0008, p.base),
        ...b.tagged([b.bead(p, pt, 0.008, 0.008, [0.024, 0.018, 0.048], { cols: 8, rows: 6 })], 'fruit', 'flower', 'ivy', { at: pt, r: 0.008 })];
    });
    return { k, parts };
  }
  if (['grape', 'wisteria'].includes(p.f)) {
    const fruit = p.f === 'grape';
    const length = fruit ? 0.115 : 0.241;
    const stem = b.stem(p, tip, sub(tip, mul(m.UP, length)), 0.0025, 0.0012, p.base);
    const parts = [];
    for (let j = 0; j <= 30; j++) {
      const pt = add(add(tip, mul(m.UP, (-length * j) / 31)), mul(m.radial(j * m.TURN), 0.026 * (1 - j / 34)));
      if (p.bloomStage != null) parts.push(b.stem(p, sub(tip, mul(m.UP, (length * j) / 31)), pt, 0.0012, 0.0009, p.base));
      parts.push(...b.tagged([b.bead(p, pt, 0.015, fruit ? 0.017 : 0.024, b.varied(p, k + j, p.accent), { cols: 5, rows: 4, fine: j % 3 !== 0 })],
        fruit ? 'fruit' : 'flower', fruit ? 'flower' : null, p.f, { at: pt, r: 0.009 }));
    }
    return { k: k + 31, parts: [stem, ...parts] };
  }
  return { k, parts: [] };
}

// A bunch has proximal hands of pistillate flowers, then the terminal
// staminate bud. Only the ovaries in the hands swell and curve upwards.
export function banana(p) {
  const path = (t) => [0.046 + 0.166 * (1 - (1 - t) ** 4), p.h + 0.29 * t * (0.36 - t), 0];
  const stalk = b.sweep(p, path, (t) => 0.014 - 0.008 * t, p.base, { rows: 18 });
  const fruit = life.progress(p) > 0;
  const col = life.color(p, [0.18, 0.38, 0.018], [0.95, 0.68, 0.043], [0.17, 0.062, 0.016]);
  const length = fruit ? life.scale(p) : 0.17 + p.bloomStage * 0.001;
  const hands = [];
  for (let j = 0; j <= 4; j++)
    for (let i = 0; i <= 11; i++) {
      const a = i * b.TAU / 12 + j * 0.26;
      const at = path(0.58 + 0.067 * j), d = m.radial(a);
      const line = (t) => add(add(at, mul(d, (0.103 - 0.01 * t) * t * length)), mul(m.UP, length * t * (0.047 * t - 0.014)));
      const finger = b.sweep(p, line, (t) => 0.011 * length * (0.25 + 0.78 * Math.sin(t * Math.PI) ** 0.38), col, { rows: 10, cols: 7, tile: 3 });
      const tip = b.bead(p, line(1.0), fruit ? 0.0021 : 0.004, fruit ? 0.002 : 0.007,
        fruit ? [0.13, 0.042, 0.009] : [0.97, 0.82, 0.39], { rows: 4, cols: 6 });
      hands.push(...b.tagged([finger, tip], fruit ? 'fruit' : 'flower', fruit ? 'flower' : null, 'banana',
        { site: 12 * j + i, sex: 'female', maturity: life.progress(p) }));
    }
  const end = path(1.0);
  const male = fruit ? [] : b.tagged([b.bead(p, sub(end, mul(m.UP, 0.049)), 0.03, 0.051, [0.35, 0.029, 0.095],
    { shape: (z, a) => (1 + 0.42 * z) * (1 + 0.06 * Math.sin(17 * z + a)), cols: 16, rows: 16 }),
  ...range(0, 11).map((i) => b.bead(p, add(end, m.radial(i * b.TAU / 12, 0.017, -0.008)), 0.0036, 0.012, [0.96, 0.71, 0.29], { rows: 4, cols: 6 }))],
  'flower', null, 'male-bud', { site: 60, sex: 'male', maturity: 0.0, flowers: 12 });
  return [stalk, ...hands, ...male];
}
