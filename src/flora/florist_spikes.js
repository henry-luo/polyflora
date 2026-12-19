// Port of home_flora/florist_spikes.ls. Dense inflorescences. A node in
// local coordinates locates each repeating style, scale or spikelet. Their
// parent is the inserted receptacle.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './florist_bloom.js';
import { add, mul, max, min, truthy } from '../lambda/core.js';

function comb(v) {
  const points = [];
  for (let i = 0; i <= 45; i++)
    for (let j = 0; j <= 143; j++) {
      const t = i / 45, a = (-j * g.TAU) / 144, x = Math.sin(a), z = Math.cos(a);
      const r = 0.047 + 0.953 * t ** 0.77, wave = Math.sin(18 * x + 3 * z + t * 4) + 0.43 * Math.cos(35 * x + 4 * t);
      const top = t ** 2.4, lip = 1 - 0.96 * t ** 18.0;
      const h = (73 - 17 * x * x + 5 * wave + 3.2 * Math.cos(21 * a)) * t;
      const col = p.mix([0.47, 0.38, 0.13], v.base, min(1.0, 1.8 * t));
      points.push(g.vertex([48 * r * x + 2.1 * wave * top, h, r * z * lip * (7 + 15.1 * top) + 7 * wave * top + 1.63 * Math.sin(34 * a) * top],
        mul(p.mix(col, v.tip, top), 0.85 + 0.087 * Math.sin(68 * a + t * 3) + 0.055 * Math.cos(27 * a - t * 17))));
    }
  const skin = g.grid(45, 144, true, points);
  // Dry the crest and its hairs together, as a single composite head.
  return truthy(v.batch) && v.wilt === 0 ? { ...skin, down: [12710, 2.07, 0.41] } : g.velvet(skin, 12710, 2.07, 0.41);
}
function paw(v) {
  const points = [];
  for (let i = 0; i <= 33; i++)
    for (let j = 0; j <= 23; j++) {
      const t = i / 33, a = (-j * g.TAU) / 24, toes = max(0.0, Math.cos(a * 6)), u = t ** 7.0;
      const r = 4 + 10 * min(1.0, t * 4) + 2 * Math.sin(7 * t) + u * (7 + 16 * toes), h = t * 124 + toes * 21 * u;
      const col = p.mix(v.base, v.tip, min(1.0, max(0.0, 5.7 * t - 2.2)));
      points.push(g.vertex(add(g.radial(a, r, h), [0, 0, 46 * t * t]), mul(col, 0.92 + 0.073 * Math.cos(a * 7 + 4 * t))));
    }
  const tube = g.grid(33, 24, true, points);
  return g.merge([g.velvet(tube, 2230, 2, 0.43), b.oval([0, 107, 36], 11.4, 8.1, [0.38, 0.49, 0.12], 10), b.oval([0, 2, 0], 5, 5, v.base),
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => {
      const a = i * 1.047, o = add(g.radial(a, 12, 118), [0, 0, 41]), tip = add(g.radial(a, 19, 142), [0, 0, 54]);
      return [g.tube([o, tip], [0.88, 0.52], 5, p.CREAM), b.oval(tip, 1.29, 4.12, p.GOLD, 6)];
    })]);
}
function pineapple(v) {
  const eyes = Array.from({ length: 103 }, (_, i) => {
    const a = i * 2.399963, y = (i + 0.5) / 103, t = 2 * y - 1;
    const r = 39 * (1 - t ** 2.0) ** 0.49, o = g.radial(a, r, 56 + 55 * t), k = 0.91 + 0.22 * g.random(i);
    return g.pose(o, a, -1.57 + t * 1.18, k, k, k);
  });
  const scale = g.merge([b.oval(p.ZERO, 8.9, 3.4, p.mix(v.base, v.tip, 0.61), 12),
    b.blade([0, 1, 0], 3.14, 20, 11, 0.51, -0.1, v.base, [0.76, 0.48, 0.49], 0.79, 0.23, 12),
    b.oval([0, 3, 0], 2.8, 2.55, v.base, 8), b.oval([0, 5, 0], 1.31, 1.21, [0.67, 0.44, 0.53], 7)]);
  const leaves = Array.from({ length: 28 }, (_, j) => {
    const t = j / 28, a = j * 2.39996;
    return b.blade([0, 106 + t * 17, 0], a, 51 + 32 * t, 20 - 9 * t, 0.77 + 0.74 * t, -0.39 + 0.42 * t, [0.24, 0.28, 0.12], [0.37, 0.56, 0.26], 0.92, 0.24, 13);
  });
  const skirt = Array.from({ length: 11 }, (_, j) => b.blade(p.ZERO, j * 2.4, 77, 27, 0.71, -0.62, v.base, v.tip, 0.91, 0.21, 15));
  return [p.single('flower-head', g.merge([b.oval([0, 56, 0], 40, 57, v.tip, 24), ...skirt, ...leaves])), p.group('flower-scale', scale, eyes)];
}
function style(v, bank, king, k) {
  const h = king ? 22 : bank ? 37 : 36;
  const r = king ? 0.62 : bank ? 0.85 : 0.68;
  const tip = king ? [1, 23, 3] : bank ? [2, 36, 14] : [3, 34, 11];
  const elbow = king ? [0, 17, 0] : bank ? [3, 55, 7] : [0, 27 + 14 * k, 5 + 21 * k];
  const path = Array.from({ length: 12 }, (_, j) => g.cubic(p.ZERO, [0, 0.45 * h, -4], elbow, tip, j / 11));
  const col = king ? [0.94, 0.86, 0.76] : p.mix(v.tip, [1.0, 0.9, 0.26], k);
  const pollen = king ? p.mix([0.68, 0.64, 0.76], p.CREAM, k) : p.GOLD;
  return g.merge([g.stalk(path, Array.from({ length: 12 }, (_, i) => r * (1.34 - i * 0.054)), 5, mul(v.base, 0.94), mul(col, 0.94)),
    b.oval(tip, r * 1.69, r * 3.6, pollen, 5),
    b.blade(p.ZERO, 3.14, h * 0.76, king ? 2.1 : 3.1, 1.46, -0.086, v.base, col, 0.89, 0.19, 7)]);
}
function protea(v) {
  const king = v.id === 'king-protea', bank = v.id === 'banksia';
  const n = king ? 621 : bank ? 697 : 196;
  const r = king ? 26 : bank ? 16 : 21;
  const h = bank ? 166 : king ? 17 : 19;
  const styles = Array.from({ length: n }, (_, i) => {
    const f = (i + 0.4) / n, a = i * 2.399963;
    const w = bank ? 1 - f ** 18.0 : Math.sqrt(f);
    const y = bank ? h * f : (king ? 14 : 18) + h * Math.sqrt(1 - f);
    const angle = bank ? 1.25 - f ** 9.0 : king ? 0.11 * w : 1.57 * f + 0.09 * Math.sin(8 * i);
    const size = (0.82 + 0.22 * g.random(v.key + i)) * (0.66 + 0.34 * v.opening);
    return p.scaled(g.radial(a, w * r, y), a, -angle, size);
  });
  const core = bank ? g.stalk([p.ZERO, [0, 147, 0], [0, 161, 0], [0, 167, 0]], [16.3, 16.5, 12, 0.2], 21, v.base, v.tip)
    : b.oval([0, king ? 14 : 18, 0], r + 0.5, h + 0.5, v.base, 22);
  const bracts = Array.from({ length: (king ? 58 : 11) + 1 }, (_, i) => {
    const t = i / 59, a = 2.399963 * i;
    const o = g.radial(a, king ? 11 + 13 * t : 1, king ? 12 * t : 0);
    const lift = king ? 0.13 + 1.31 * t + 0.27 * (1 - v.opening) : 0.21;
    return b.blade(o, a, king ? 27 + 23 * t : 25, king ? 18 - 6 * t : 11, lift,
      king ? 0.08 - 0.17 * t : -0.47, king ? [0.89, 0.75, 0.56] : p.GREEN,
      king ? p.mix(v.base, v.tip, 1 - t * 0.72) : [0.54, 0.45, 0.22], 0.81, 0.19, 13);
  });
  return [p.single('flower-head', g.merge([core, ...bracts])),
    ...[0, 1, 2].map((j) => p.group('styles' + String(j), style(v, bank, king, 0.11 + 0.26 * j), styles.filter((m, i) => i % 3 === j)))];
}
// A tuft follows a curved rachis. Each awn has its own tapered ribbon,
// split from the rachis with a short, soft bend towards the tip.
function tuft(v, k, grass) {
  const n = grass ? 52 : 24;
  const long = v.id === 'pampas-grass';
  const l = long ? 53 : grass ? 20 : 13;
  const core = g.tube([p.ZERO, [0, l * 0.57, 0], [0, l, 2]], [1.3, 0.85, 0.12], 5, v.base);
  const hairs = Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996 + k, u = i / n, q = g.random(k + i);
    const pos = [0, l * u, 2 * max(0.0, (u - 0.57) / 0.43)];
    const h = l * (grass ? 0.54 + 0.62 * q : 0.48 + 0.23 * q);
    const w = long ? 0.32 : grass ? 0.21 : v.id === 'plumed-celosia' ? 1.23 : 3.41;
    const shade = p.mix(v.base, v.tip, 0.41 + 0.57 * q);
    const points = [];
    for (let j = 0; j <= 5; j++)
      for (const c of [-1, 0, 1]) {
        const t = j / 5, r = w * (0.03 + Math.sin(t * 3.14) ** 0.68);
        points.push(g.vertex(add(add(pos, g.radial(a, t * h * (0.28 + q * 0.15) + 0.27 * r * Math.abs(c), t * h)), g.radial(a + 1.57, c * r, 0)),
          mul(p.mix(shade, v.tip, t), 0.95 + 0.045 * c)));
      }
    return g.grid(5, 2, false, points);
  });
  return g.merge([core, ...hairs]);
}
function plume(v) {
  const grass = ['pampas-grass', 'bunny-tail'].includes(v.id);
  const long = v.id === 'pampas-grass';
  const l = long ? 324 : grass ? 124 : 178;
  const n = long ? 194 : grass ? 248 : 262;
  const r = long ? 6 : grass ? 25 : 14;
  const sp = [];
  for (let i = 0; i <= 31; i++)
    for (let j = 0; j <= 15; j++) {
      const u = i / 31;
      const width = long ? 1.0 - 0.87 * u : grass ? Math.sin(u * 3.14159) ** 0.56 : (1.04 - u) ** 0.71;
      sp.push(g.vertex(g.radial((-j * g.TAU) / 16, 0.14 + r * width, l * u), p.mix(v.base, v.tip, u)));
    }
  const spine = g.grid(31, 16, true, sp);
  const poses = Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n, a = 2.39996 * i, k = v.key + i;
    const width = long ? 1.0 - 0.87 * t : grass ? Math.sin(t * 3.14159) ** 0.56 : (1.04 - t) ** 0.71;
    const angle = (long ? 0.41 : grass ? 0.95 - 0.73 * t : 0.63) * (0.63 + 0.57 * g.random(k));
    const size = (grass ? 0.87 : 1.86) * (0.94 + 0.33 * g.random(k + 8)) * (grass && !long ? 1.0 : 1.05 - 0.57 * t);
    return p.scaled(g.radial(a, width * r * 0.91, l * t), a, -angle, size);
  });
  return [p.single('flower-head', spine), ...[0, 1, 2].map((j) => p.group('tuft' + String(j), tuft(v, 73 * j, grass), poses.filter((m, i) => i % 3 === j)))];
}
function tassel(v) {
  const strands = Array.from({ length: 6 }, (_, i) => {
    const a = 2.399963 * i, l = 310 + 170 * g.random(v.key + i);
    const span = i === 0 ? 126 : 88 + 49 * g.random(i);
    const path = Array.from({ length: 57 }, (_, j) => {
      const t = j / 56;
      return g.radial(a + 0.11 * Math.sin(8 * t + i), span * (1 - (1 - t) ** 7.0) + 6 * Math.sin(15 * t),
        (62 + 47 * Math.sin(3.6 * i)) * Math.sin(t * 4.4) - l * t * t);
    });
    const radii = Array.from({ length: 57 }, (_, j) => {
      const t = j / 56;
      return (3 + 11 * Math.sin(3.14 * t) ** 0.53) * (1 + 0.19 * Math.cos(j * 2.2));
    });
    const cells = [];
    for (let j = 3; j <= 56; j++)
      for (let k = 0; k <= 4; k++) {
        const q = 2.4 * j + k * 1.257, s = 1.02 + 0.39 * g.random(j + k + i);
        cells.push(p.scaled(add(path[j], g.radial(q, radii[j] * 0.88, 0)), q, -1.73, s));
      }
    return { stem: g.stalk(path, radii, 11, mul(v.base, 0.86), mul(v.tip, 0.78)), cells };
  });
  return [p.single('flower-head', g.merge(strands.map((item) => item.stem))), p.group('tassel', tuft(v, 1, false), strands.flatMap((item) => item.cells))];
}
export function build(v) {
  if (v.id === 'cockscomb') return [p.single('flower', comb(v))];
  if (v.id === 'kangaroo-paw') return [p.single('flower', paw(v))];
  if (v.id === 'ornamental-pineapple') return pineapple(v);
  if (['king-protea', 'pincushion-protea', 'banksia'].includes(v.id)) return protea(v);
  if (v.id === 'hanging-amaranthus') return tassel(v);
  return plume(v);
}
