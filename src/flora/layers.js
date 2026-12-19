// Port of home_flora/layers.ls. Independent petal rows allow the outer and
// central florets to open differently.
import * as p from './petals.js';
import * as g from './geometry.js';
import { add } from '../lambda/core.js';

// PolyFlora always runs the Flora v2 pipeline (FLORA_V2=1 in PolyWorld).
const V2 = true;
// The spiny central cone has a dark shoulder and narrow amber tips.
// Keep floret placement and petal controls independent.
function cone_disc(k, old) {
  const base = [0.27, 0.063, 0.031];
  const tips = old ? [[0.56, 0.27, 0.08], [0.61, 0.39, 0.15]] : [[1.0, 0.38, 0.02], [1.0, 0.77, 0.09]];
  const cells = Array.from({ length: 309 }, (_, i) => {
    const t = Math.sqrt((i + 0.5) / 309), a = i * 2.399963;
    const width = 0.67 + 0.17 * g.random(i + k), height = 3.5 + 1.1 * g.random(k + i * 31) + 2.3 * t;
    const pos = g.radial(a, 14.1 * t, 14.0 * Math.sqrt(1 - t * t));
    return g.pose(pos, a, -1.1 * t, width, height, width);
  });
  const R = [0.58, 0.96, 0.91, 0.67, 0.37, 0.014];
  const T = [0.0, 0.08, 0.22, 0.72, 1.0, 0.82];
  return [p.bead('receptacle', base, 14.6, 14.4, 0.0),
    ...tips.map((tip, j) => {
      const points = [];
      for (let row = 0; row <= 5; row++)
        for (let b = 0; b <= 5; b++) {
          const tint = p.mix(base, tip, T[row]);
          points.push(g.vertex(g.radial((-b * g.TAU) / 6, R[row], row * 0.25 - 0.25), tint));
        }
      const blade = g.grid(5, 6, true, points);
      return p.group('disc' + String(j), blade, cells.filter((m, i) => (i % 7 === 1) === (j === 1)));
    })];
}
function layered(sp, k, opening) {
  const id = sp.id;
  const mum = id === 'chrysanthemum', peony = id === 'peony', dahlia = id === 'dahlia';
  const butter = id === 'ranunculus', camellia = id === 'camellia';
  const layers = mum ? 11 : peony ? 6 : dahlia ? 8 : butter ? 10 : 3;
  const rows = Array.from({ length: layers }, (_, i) => {
    const t = i / (layers - 1.0), lift = (1.0 - opening) * 1.47;
    const angle = lift * (1.0 - t) + t * 1.35;
    if (mum) return [29 - i * 2, 11.0 - 9.0 * t, 14.0 * t, 42.0 - 24.0 * t, 8.9 - 4.5 * t, angle - 0.38 + 0.50 * t];
    if (peony) return [9 + i, 7.0 - 3.0 * t, 6.0 * t, 45.0 - 22.0 * t, 36.0 - 23.0 * t, angle * 0.81 + 0.04];
    if (dahlia) return [18 - i, 10.0 - 8.0 * t, 11.0 * t, 41.0 - 18.0 * t, 17.5 - 10.5 * t, angle - 0.34 + 0.58 * t];
    if (butter) return [10, 6.0 - 5.0 * t, 6.0 * t, 45.0 - 23.0 * t, 34.0 - 27.0 * t, angle * 0.84 + 0.14];
    if (camellia) return [6 + i, 4.0, 1.7 * i, 47.0 - 13.0 * t, 43.0 - 14.0 * t, 0.03 + angle * 0.50];
    return [17 - i, 9.0, 2.4 * i, 43.0 - 13.0 * t, 16.0, angle * 0.46 - 0.29];
  });
  const profile = mum ? { point: 0.51, flare: 0.13, fold: 0.11, curl: 0.29, twist: 0.045 }
    : peony ? { point: 0.42, flare: 0.69, fold: 0.18, curl: 0.08, twist: 0.172, frill: 0.065, notch: 0.038 }
    : dahlia ? { point: 0.81, flare: -0.14, fold: 0.19, curl: 0.25, twist: 0.025 }
    : butter ? { point: 0.39, flare: 0.82, fold: 0.21, curl: 0.49, frill: 0.028 }
    : camellia ? { point: 0.42, flare: 0.61, fold: 0.14, curl: 0.18, frill: 0.025 }
    : { point: 0.47, flare: 0.84, fold: 0.075, curl: 0.11, notch: 0.028 };
  const petals = rows.flatMap((row, i) => {
    const f = i / layers, color = p.mix(sp.tip, sp.base, f * (V2 ? (peony ? 0.17 : 0.46) : peony ? 0.32 : 0.61));
    return p.tier('flower' + String(i), { ...profile, old: sp.old, tip: color, base: sp.base, phase: i * 2.4 }, rows, i, k + i * 11, sp.variation);
  });
  const middle = camellia || peony ? p.stamens(62, 10.0, 22.0, 2.0, p.GOLD, k)
    : id === 'zinnia' ? p.disc(106, 13.0, 14.0, [0.45, 0.12, 0.035], p.GOLD)
    : [p.bead('heart', sp.base, 5.0, 7.0, 15.0)];
  return [...petals, ...middle];
}
function hibiscus(k) {
  const column = g.tube([p.ZERO, [0.0, 32.0, 0.0], [0.0, 47.0, 3.0]], [2.1, 1.5, 1.0], 9, [0.97, 0.23, 0.21]);
  const forks = [0, 1, 2, 3, 4].map((i) => g.tube([[0.0, 44.0, 2.4], add(g.radial((i * g.TAU) / 5.0, 3.1, 51.0), [0.0, 0.0, 3.0])],
    [0.55, 0.41], 5, [1.0, 0.23, 0.19]));
  return [p.single('style', g.merge([column, ...forks])),
    p.group('stigma', p.ball([0.85, 0.05, 0.08]), [0, 1, 2, 3, 4].map((i) =>
      p.scaled(add(g.radial((i * g.TAU) / 5.0, 3.1, 51.0), [0.0, 0.0, 3.0]), 0.0, 0.0, 1.44))),
    p.group('pollen', p.ball(p.GOLD, 7), Array.from({ length: 64 }, (_, i) =>
      g.pose(add(g.radial(i * 2.4, 2.1, 30.0 + i * 0.23), [0.0, 0.0, i * 0.04]), i * 2.4, -1.32, 0.7, 2.3, 0.78)))];
}
export function flower(sp, k, opening) {
  const id = sp.id;
  const s = { old: sp.old, tip: sp.tip, base: sp.base };
  const lift = (1.0 - opening) * 1.05;
  let core;
  if (id === 'sunflower')
    core = [p.ring('flower', { ...s, point: 0.74, flare: -0.24, twist: 0.093, curl: -0.19 }, [[28, 21, 0, 29, 9, 0.18 + lift], [23, 21, 1, 27, 8, 0.36 + lift]], k),
      ...p.disc(580, 23.0, 6.4, [0.246, 0.12, 0.041], [0.76, 0.37, 0.027])];
  else if (id === 'cosmos')
    core = [p.ring('flower', { ...s, point: 0.34, flare: 1.04, notch: 0.059, frill: 0.027, fold: 0.09 }, [[8, 6, 0, 43, 30, 0.13 + lift]], k),
      ...p.disc(80, 9.2, 4.0, p.GOLD, [1.0, 0.85, 0.18]),
      ...(V2 ? [p.bead('throat', s.base, 15.3, 2.4, -1.2)] : [])];
  else if (id === 'coneflower')
    core = [p.ring('flower', { ...s, point: 0.39, curl: -0.49, notch: 0.035, twist: 0.06 }, [[19, 12, 0, 39, 9.5, 0.12 + lift]], k),
      ...(V2 ? cone_disc(k, sp.old) : p.disc(252, 16.0, 20.0, [0.51, 0.17, 0.036], [0.98, 0.45, 0.04]))];
  else if (id === 'anemone')
    core = [p.ring('flower', { ...s, mark: 'eye', point: 0.42, frill: 0.035, curl: 0.09 }, [[4, 3, 0, 47, 35, 0.14 + lift], [4, 4, 1, 44, 34, 0.29 + lift]], k),
      ...p.disc(100, 10.0, 9.0, [0.103, 0.064, 0.18], [0.32, 0.24, 0.41]),
      ...p.stamens(56, 16.4, 9.0, 1.0, [0.18, 0.11, 0.26], k)];
  else if (id === 'hibiscus')
    core = [p.ring('flower', { ...s, mark: 'eye', point: 0.38, flare: 0.92, frill: 0.053, twist: 0.23 }, [[5, 0, 0, 51, 53, 0.21 + lift]], k), ...hibiscus(k)];
  else core = layered(sp, k, opening);
  return [p.sepals(k), ...core];
}
