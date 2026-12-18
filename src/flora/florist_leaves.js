// Port of home_flora/florist_leaves.ls. Blade-local length is +Z. The same
// midrib coordinates drive the vein pattern, margin, holes, age curl and the
// true cutouts of adult Monstera.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as ages from './leaf_stages.js';
import * as b from './florist_bloom.js';
import { add, sub, mul, max, min, idiv } from '../lambda/core.js';

function sample(sp, s, age, t, v) {
  const id = sp.id;
  const dusty = id === 'dusty-miller';
  const disk = sp.outline === 'round', heart = id === 'monstera';
  const k = age * 4.1 + s.variationSeed;
  const arc = max(0.0, Math.sin(t * Math.PI));
  const e = Math.abs(v);
  const rib = 7.35 * t - 1.13 * e + 0.25 * e * e + 0.088 * Math.sin(6 * t + k) + 0.057 * v;
  const vein = (0.5 + 0.5 * Math.cos(rib * g.TAU)) ** 9.0;
  const fuzz = Math.sin(67 * t + 3 * v) * Math.cos(52 * v + 4 * t);
  const sinus = 0.5 + 0.5 * Math.cos(31 * t + 0.19 * v + 0.31 * k + 0.4 * Math.sin(9 * t));
  const fringe = dusty ? (0.124 + 0.876 * sinus ** 0.56) * (0.92 + 0.065 * Math.sin(103 * t + v) + 0.04 * Math.cos(142 * t + v))
    : 1 + 0.019 * Math.sin(23 * t + k);
  const shape = disk ? arc ** 0.44 * (1.29 - 0.49 * t)
    : heart ? arc ** 0.54 * (1.34 - 0.73 * t) : dusty ? arc ** 0.38 * (0.55 + 0.65 * t)
    : arc ** (sp.outline === 'lance' ? 0.89 : 0.66) * (1.1 - 0.23 * t);
  const half = (0.004 + 0.5 * shape) * fringe;
  const base = heart ? 0.24 : disk ? 0.073 : 0.0;
  const lobes = (dusty ? -0.052 * fringe * e * arc : 0.0) + base * e ** 1.54 * (1 - t) ** 4.0 * (1 - Math.exp(-38 * t));
  const x = sp.width * (v * half + (dusty || heart ? 0.041 : 0.064) * arc * Math.sin(4 * t + k));
  const depth = 0.052 * e * arc;
  const y = sp.width * (depth + arc * (0.014 * vein + 0.028 * (1 - e) ** 9.0 + 0.028 * v * Math.sin(7 * t + k) + 0.004 * fuzz)) -
    sp.blade * t * t * (heart ? 0.29 : 0.14);
  const c = sp.form === 'greenery' ? p.mix(sp.base, sp.tip, dusty || disk ? 0.79 : 0.71) : [0.23, 0.41, 0.19];
  const color = id === 'baby-blue' && e > 0.98 ? p.mix(c, [0.68, 0.32, 0.33], 0.57) : c;
  const rgb = add(mul(color, 0.89 + 0.087 * t + 0.028 * fuzz + 0.059 * vein + 0.06 * e ** 10.0), mul([0.79, 0.84, 0.58], 0.19 * (1 - e) ** 12.0 + 0.047 * vein));
  const q = ages.point(s, age, t, e, sp.width, sp.blade, [x, y, sp.blade * (t - lobes)], rgb);
  const carry = disk || dusty ? 0.38 : 0.64;
  return g.vertex(q.p, b.paint(p.mix(rgb, q.c, carry)));
}
// Align rows with lateral veins. Slots widen towards the outer edge.
// The shorter, enclosed windows use the same boundaries as the splits.
function station(i, v, age) {
  const segment = min(7, idiv(i, 16));
  const d = Math.abs(v);
  const radius = 0.34 + 0.092 * Math.cos(segment * 3.42 + age + v);
  const gap = age === 2 ? 0.0625 : d >= radius ? 0.05 + 0.082 * (d - radius)
    : d > 0.076 && d < 0.25 ? 0.108 * Math.sin(18 * (d - 0.076)) : 0.024;
  const a = i % 16 === 7 ? 0.5 - gap : i % 16 === 9 ? 0.5 + gap : (i % 16) / 16;
  const q = i === 128 ? 1.0 : (segment + a) / 8;
  return q + (0.19 * d + 0.045 * Math.sin(5 * q + age) * v) * Math.sin(Math.PI * q) * (1.08 - 0.6 * q);
}
function hole(i, d, age) {
  const j = idiv(i, 16);
  const v = Math.abs(d);
  const radius = 0.34 + 0.092 * Math.cos(j * 3.42 + age + d);
  return age !== 2 && (i % 16 === 7 || i % 16 === 8) && j > 0 && j < 7 && (v > radius || (j < 6 && v > 0.076 && v < 0.25));
}
export const midrib = (sp, s, age) => sample(sp, s, age, 0.5, 0.0).p;
export function sheet(sp, s, age) {
  const palm = sp.id === 'monstera';
  const rows = palm ? 128 : sp.id === 'dusty-miller' ? 142 : 38;
  const cols = palm ? 56 : sp.width > 75 ? 22 : 14;
  const points = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) points.push(sample(sp, s, age, palm ? station(i, (2 * j) / cols - 1, age) : i / rows, (2 * j) / cols - 1));
  const mesh = g.grid(rows, cols, false, points);
  if (palm) {
    const indices = [];
    for (let i = 0; i <= rows - 1; i++)
      for (let j = 0; j <= cols - 1; j++) {
        const start = (i * cols + j) * 6;
        if (!hole(i, (2 * j + 1) / cols - 1, age)) indices.push(...mesh.indices.slice(start, start + 6));
      }
    return { ...mesh, indices };
  }
  return sp.id === 'dusty-miller' ? g.velvet(mesh, 1171, 1.26, 0.167) : mesh;
}
function pinna(sp, s, age) {
  const fern = sp.id === 'leatherleaf-fern';
  const n = fern ? 13 : 24;
  const col = p.mix(sp.base, sp.tip, 0.75);
  const hue = age === 2 ? p.mix(col, sp.alt, 0.73 * s.leafAge * 0.01) : age === 3 ? p.mix(col, [0.49, 0.41, 0.17], 0.33 * s.leafAge * 0.01) : col;
  const path = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [4 * t * t, 9 * t - 14 * t * t, 100 * t];
  });
  const side = [];
  for (let i = 1; i <= n - 1; i++)
    for (const sign of [-1, 1]) {
      const t = i / n, key = s.variationSeed + 11 * i + sign;
      const length = (fern ? 24 : 25) * (1.0 - 0.7 * t) * (0.79 + 0.34 * g.random(key));
      side.push(b.blade(path[i], sign * (1.19 - 0.63 * t + 0.16 * Math.sin(key)), length, fern ? 10 - 6 * t : 1.96,
        0.15 * Math.sin(key), -0.091, mul(hue, 0.79), mul(hue, 0.94 + 0.18 * g.random(key + 5)), 0.72, 0.11, fern ? 9 : 4));
    }
  return g.merge([g.stalk(path, Array.from({ length: n + 1 }, (_, i) => 0.93 - (0.87 * i) / n), 5, mul(hue, 0.7), hue), ...side]);
}
function frond(sp, s, i) {
  const k = s.seed + 53 * i;
  const a = 2.399963 * i;
  const n = s.leaves;
  const h = s.height * (0.67 + 0.35 * g.random(k));
  const r = s.spread * (0.69 + 0.51 * g.random(k + 1));
  const path = Array.from({ length: n + 5 }, (_, j) => {
    const t = j / (n + 4);
    return g.radial(a + 0.14 * t, r * (0.047 + 0.95 * t * t), h * t * (1.85 - 0.91 * t));
  });
  const parts = [];
  for (let j = 0; j <= n - 1; j++)
    for (const sign of [-1, 1]) {
      const f = j / n, yaw = a + sign * (1.4 - 0.91 * f);
      const rank = ages.phase(k + j, f), size = s.leafSize * 0.0001 * sp.width * (0.54 - 0.36 * f) * ages.scale(s, k + j, rank);
      parts.push({ age: rank, m: g.pose(p.mix(path[j + 4], path[j + 5], sign === 1 ? 1.0 : 0.67), yaw, 0.36 - 0.47 * f, size, size, size) });
    }
  return {
    parts, focus: path[n + 1],
    stem: g.stalk([...path, add(path[n + 4], mul(sub(path[n + 4], path[n + 3]), 0.23))],
      [...Array.from({ length: n + 5 }, (_, j) => sp.gauge * (1.0 - (0.72 * j) / (n + 4))), 0.018], 8, sp.base, sp.tip),
  };
}
export function fern(sp, s) {
  const shoots = Array.from({ length: s.stems }, (_, i) => frond(sp, s, i));
  const groups = [p.single('stem', g.merge(shoots.map((q) => q.stem)))];
  ages.NAMES.forEach((name, i) => {
    const poses = shoots.flatMap((q) => q.parts.filter((item) => item.age === i).map((item) => item.m));
    if (poses.length > 0) groups.push(p.group(name, pinna(sp, s, i), poses));
  });
  return { species: sp.latin, settings: s, heads: [{ pos: shoots[0].focus }], diameter: sp.diameter, groups };
}

// Successive leaves cup around the pale heart. Ripple mainly along the free
// perimeter, leaving the thick insertion and midrib smooth.
function cabbage_blade(sp, s, k, f) {
  const l = sp.blade * s.leafSize * 0.01 * (1.12 - 0.71 * f) * (1 + 0.00087 * s.leafVariation * Math.sin(k));
  const rise = 0.22 + 0.98 * f;
  const c = f < 0.38 ? p.mix([0.18, 0.34, 0.22], [0.37, 0.49, 0.32], f * 2.4) : p.mix(sp.base, sp.tip, (f - 0.38) * 1.57);
  const lip = f < 0.39 ? [0.47, 0.59, 0.34] : p.mix(sp.tip, sp.alt, f * 0.61);
  const points = [];
  for (let i = 0; i <= 32; i++)
    for (let j = 0; j <= 32; j++) {
      const t = 0.5 - 0.5 * Math.cos((i * Math.PI) / 32), v = j / 16 - 1, e = Math.abs(v);
      const r = max(0.0, Math.sin(3.14 * t)), edge = 0.57 * e ** 3.0 + 0.43 * t ** 3.0;
      const detail = Math.sin(21 * t + 11 * v + k) + 0.57 * Math.cos(35 * t - 22 * v + k) + 0.26 * Math.sin(69 * t + 32 * v);
      const rib = (0.5 + 0.5 * Math.cos(38 * t - 10 * e - 2 * v * v)) ** 8.0;
      const d = l * t * (1 + 0.071 * detail * edge);
      const angle = rise + 0.47 * Math.sin(3.14 * t) * (f - 0.43) - 0.23 * t * t + 0.097 * detail * edge + 0.063 * v * r;
      const width = 0.63 * r ** 0.49 * (0.51 + 0.74 * t);
      const a = v * min(0.97, width / (0.21 + t)) + 0.053 * Math.sin(t * 4 + k);
      const pos = g.radial(a, d * Math.cos(angle), d * Math.sin(angle) + l * r * (0.023 * e * e + 0.009 * rib + 0.024 * (1 - e) ** 8.0));
      const col = p.mix(c, lip, 0.61 * edge + 0.27 * (1 - e) ** 9.0 + 0.084 * rib);
      points.push(g.vertex(add(pos, [0.67 * v, 0.0, 0.0]), b.paint(mul(col, 0.9 + 0.077 * rib + 0.041 * detail))));
    }
  return g.grid(32, 32, false, points);
}
export function cabbage(sp, s) {
  const length = s.preparation === 1 ? 2.75 * s.height : 0.59 * s.height;
  const stem = g.stalk([p.ZERO, [0, length * 0.84, 0], [0, length, 0], [0, length + 1.8, 0], [0, length + 2.8, 0]], [12, 9, 5, 3.7, 0.024], 14, [0.23, 0.36, 0.14], [0.61, 0.45, 0.31]);
  const leaves = Array.from({ length: s.leaves }, (_, j) => {
    const f = j / (s.leaves - 1), k = s.seed + 13 * j + s.variationSeed;
    const tip = [0, length - 0.4366 * s.height * (1 - f), 0];
    return p.group('leaf' + String(j), cabbage_blade(sp, s, k, f), [g.pose(tip, j * 2.399963 + 0.11 * Math.sin(k))]);
  });
  return { species: sp.latin, settings: s, heads: [{ pos: [0, length + 0.23 * sp.blade, 0] }], diameter: sp.diameter, groups: [p.single('stem', stem), ...leaves] };
}
