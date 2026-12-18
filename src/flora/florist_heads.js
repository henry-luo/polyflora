// Port of home_flora/florist_heads.ls. Layered corollas and compound heads.
// Keep the broad petals separate for contact folding. Tiny florets use a
// shared local mesh rooted on the head.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as b from './florist_bloom.js';
import { add, max } from '../lambda/core.js';

export function double_bloom(v) {
  const aster = v.id === 'china-aster';
  const peony = v.id === 'herbaceous-peony';
  const n = aster ? 8 : peony ? 8 : 3;
  const rows = Array.from({ length: n }, (_, i) => {
    const q = i / (n - 1), lift = (1 - v.opening) * (1 - q);
    if (aster) return [30 - 2 * i, 13 - 10 * q, 8 * q, 40 - 19 * q, 7 - 3 * q, 0.03 + q * 1.31 + lift];
    if (peony) return [7 + i, 9 - 6 * q, 9 * q, 46 - 16 * q, 56 - 34 * q, 0.04 + 1.19 * q + lift];
    return [5, 6 - 4 * q, 4 * q, 49 - 12 * q, 62 - 29 * q, 0.27 + q * 0.69 + lift];
  });
  const profile = aster ? { point: 0.76, flare: 0.07, fold: 0.29, curl: 0.31, twist: 0.08 }
    : peony ? { point: 0.43, flare: 0.72, fold: 0.17, curl: 0.16, twist: 0.16, frill: 0.061, notch: 0.027 }
    : { point: 0.42, flare: 0.61, fold: 0.19, curl: 0.29, twist: 0.084, frill: 0.043, notch: 0.017 };
  const petals = Array.from({ length: n }, (_, i) =>
    p.tier('flower' + String(i), { ...profile, base: v.base, tip: p.mix(v.tip, v.base, (0.27 * i) / n), old: v.old }, rows, i, v.key + 18 * i, v.variation)).flat();
  return [p.bead('calyx', p.GREEN, aster ? 15 : 10, 5, -1),
    p.ring('sepal', { base: [0.23, 0.36, 0.116], tip: p.GREEN, point: 0.89, flare: -0.38, curl: -0.17 },
      [[aster ? 17 : 5, 4, -3, peony ? 19 : 26, peony ? 15 : 6, aster ? 0.24 : 0.12]], v.key),
    ...petals, ...p.stamens(peony ? 40 : 9, 5, aster ? 13 : 22, 1, p.GOLD, v.key)];
}
function floret(v, r, spiny) {
  const color = v.id === 'billy-buttons' ? [1.0, 0.87, 0.091] : p.mix(v.tip, p.CREAM, 0.26);
  const length = spiny ? r * 4.8 : v.id === 'scabiosa' ? r * 2.21 : r * 2.52;
  const points = [];
  for (let i = 0; i <= 6; i++)
    for (let j = 0; j <= 9; j++) {
      const t = i / 6, a = (-j * g.TAU) / 10, u = Math.cos(5 * a), rad = r * (0.42 + 0.66 * t + 0.17 * t * t * u);
      points.push(g.vertex(g.radial(a, rad, length * t + r * 0.51 * t * t * u), p.mix(v.base, color, t).map((x) => x * (0.9 + 0.09 * u))));
    }
  const core = g.grid(6, 10, true, points);
  return g.merge([core, ...[0, 1, 2].flatMap((i) => {
    const a = i * 2.094, tip = g.radial(a, 0.62 * r, length + 0.68 * r);
    return [g.tube([g.radial(a, r * 0.61, length * 0.59), tip], [r * 0.095, r * 0.06], 4, color),
      b.oval(tip, 0.16 * r, 0.22 * r, spiny ? p.CREAM : p.GOLD, 4)];
  })]);
}
function globe(v) {
  const sea = v.id === 'sea-holly', ball = v.id === 'billy-buttons', paper = v.id === 'globe-amaranth';
  const ast = v.id === 'astrantia';
  const r = ast ? 14 : sea ? 12 : ball || paper ? 39 : 25;
  const h = ast ? 7 : sea ? 17 : ball ? 38 : paper ? 46 : 14;
  const height = ball || paper ? h - 1 : h * 0.55;
  const n = ast ? 95 : ball ? 562 : paper ? 215 : 124;
  const pos = Array.from({ length: n }, (_, j) => {
    const t = (j + 0.5) / n, a = j * 2.399963 + (ball ? 0.011 : 0.044) * Math.sin(j * 6.1), y = 1 - (ball || paper ? 1.94 : 1.45) * t;
    const w = Math.sqrt(1 - y * y), s = 0.82 + 0.29 * g.random(j + v.key);
    return p.scaled(g.radial(a, r * w, height + h * y), a, -Math.acos(y), s);
  });
  const points = ast ? g.merge([g.tube([p.ZERO, [0, 11, 0]], [0.51, 0.31], 5, p.CREAM),
    b.oval([0, 11, 0], 1.31, 1.64, p.mix(v.tip, p.CREAM, 0.61), 6),
    ...[0, 1, 2, 3, 4].map((i) => b.blade([0, 11, 0], i * 1.257, 2.71, 1.7, 0.61, 0.21, v.tip, p.CREAM, 0.51, 0.11, 5))])
    : paper ? g.merge([0, 1, 2].map((i) => b.blade(p.ZERO, 2.094 * i, 18, 10, 1.12, -0.17, v.base, v.tip, 0.84, 0.27, 6)))
    : floret(v, sea ? 1.74 : ball ? 2.84 : 3.99, sea);
  let ring;
  if (sea) ring = Array.from({ length: 10 }, (_, j) => {
    const a = j * 2.39996;
    const out = [b.blade(p.ZERO, a, 46, 9, 0.21, -0.27, v.base, v.tip, 0.91, 0.24)];
    for (let k = 1; k <= 4; k++)
      for (const sign of [-1, 1]) {
        const t = k / 6;
        out.push(b.blade(g.radial(a, 44 * t, 9 * t - 12 * t * t), a + sign * 0.64, 9, 1.87, 0.14, 0.0, v.base, v.tip));
      }
    return out;
  }).flat();
  else if (ball || paper) ring = [0, 1, 2, 3].map((i) => b.blade(p.ZERO, i * 1.57, 21, 10, 0.72, -0.13, p.GREEN, [0.57, 0.58, 0.27]));
  else ring = Array.from({ length: 19 }, (_, j) => {
    const a = j * 2.39996;
    return b.blade(g.radial(a, 6, 1), a, 44 + 5 * Math.sin(j * 3.56), ast ? 10 : 16,
      0.22 + 0.54 * (1 - v.opening) + 0.167 * Math.sin(j), ast ? 0.11 : -0.18,
      ast ? p.CREAM : v.base, v.tip, ast ? 0.94 : 0.41, 0.113, 12);
  });
  return [p.single('flower-head', g.merge([b.oval([0, height, 0], r, h, ast ? v.tip : v.base, 19), ...ring])),
    p.group('florets', points, pos)];
}
function lace(v) {
  const rays = Array.from({ length: 31 }, (_, i) => {
    const a = 2.399963 * i, t = Math.sqrt(i / 31);
    const reach = 44 * t * (0.47 + 0.53 * v.opening), h = 45 - 10 * t * t + 3 * g.random(i);
    const tip = g.radial(a, reach, h);
    return { pos: tip, stem: g.pedicel(p.ZERO, tip, g.radial(a, t * 0.57, 1 - t * 0.21), 0.46, p.GREEN, 6) };
  });
  const umbel = g.merge(Array.from({ length: 14 }, (_, j) => {
    const a = 2.4 * j, t = Math.sqrt(j / 14), end = g.radial(a, 8.5 * t, 7 - 2 * t);
    return [g.tube([p.ZERO, end], [0.16, 0.093], 4, p.GREEN),
      ...[0, 1, 2, 3, 4].map((q) => b.blade(end, q * 1.257, 2.12, 2.14, 0.13, 0.16, v.base, v.tip, 0.43, 0.16, 4)),
      b.oval(end, 0.71, 0.94, p.CREAM, 4)];
  }).flat());
  return [p.single('flower-head', g.merge([...rays.map((r) => r.stem),
    b.oval(add(rays[0].pos, [0, 8.2, 0]), 1.44, 1.23, [0.23, 0.056, 0.115], 8),
    ...Array.from({ length: 11 }, (_, j) => b.blade(p.ZERO, j * 2.4, 24, 2.3, -0.51, 0.11, p.GREEN, [0.41, 0.52, 0.21]))])),
  p.group('umbel', umbel, rays.map((r, i) => g.pose(r.pos, i * 2.4, -0.33 * Math.sqrt(i / 31))))];
}
// Unopened umbels are a cage of gently incurved green rays.
function folded_lace(v) {
  const mesh = g.merge(Array.from({ length: 34 }, (_, j) => {
    const a = j * 2.39996, f = Math.sqrt((j + 1) / 34);
    const head = g.radial(a, 13 * f, 42 + 4 * g.random(j));
    const mid = g.radial(a, 25 * f, 19);
    const path = Array.from({ length: 11 }, (_, i) => g.cubic(p.ZERO, mid, add(mid, [0, 16, 0]), head, i / 10));
    return [g.stalk(path, Array.from({ length: 11 }, (_, i) => 0.76 - 0.025 * i), 6, p.GREEN, [0.51, 0.64, 0.25]),
      ...[0, 1, 2, 3, 4, 5].map((k) => b.oval(add(head, g.radial(k * 1.047, 1.84, 0.92 * Math.sin(k))), 1.29, 2.51, [0.71, 0.77, 0.43], 6))];
  }).flat());
  return [p.single('bud', mesh)];
}
export const build = (v) => (v.id === 'queen-annes-lace' ? (v.stage === 'bud' ? folded_lace(v) : lace(v)) : globe(v));
