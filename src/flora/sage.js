// Port of home_flora/sage.ls. Phlomis russeliana. Separate reusable organ
// surfaces from seeded placements.
import * as organic from './variation.js';
import * as contact from './contact.js';
import * as ages from './leaf_stages.js';
import * as stages from './bloom_stage.js';
import * as g from './geometry.js';
import * as l from './leaf.js';
import * as b from './bloom.js';
import DEFAULTS_DATA from '../../data/flora/defaults.json' with { type: 'json' };
import { add, sub, mul, max, min, sum } from '../lambda/core.js';

export const DEFAULTS = { ...organic.defaults({}), ...ages.DEFAULTS, ...DEFAULTS_DATA };
export const CONTROLS = [
  ['seed', 'Seed', 1, 99999, 1], ['stems', 'Flowering stems', 1, 8, 1],
  ['height', 'Height (mm)', 480, 950, 20], ['spread', 'Spread (mm)', 90, 290, 15],
  ['tiers', 'Whorls per stem', 1, 4, 1], ['spacing', 'Whorl gap (mm)', 75, 150, 5],
  ['bloom', 'Open flowers (%)', 0, 100, 5], ['size', 'Flower scale (%)', 80, 125, 5],
  ['leaves', 'Basal leaves', 8, 46, 3], ['leafSize', 'Leaf scale (%)', 75, 125, 5], ...ages.CONTROLS, ...organic.CONTROLS];
export function settings(options) {
  const out = {};
  for (const row of CONTROLS) {
    const key = row[0];
    const value = options[key] == null ? DEFAULTS[key] : options[key];
    out[key] = Math.trunc(max(row[2], min(row[3], value)));
  }
  return out;
}

const ZERO = [0.0, 0.0, 0.0];
const STEM = [0.50, 0.56, 0.25];
function axis(p, s) {
  const k = p.seed * 127 + s * 71;
  const a = 0.3 + (g.TAU * (s - 1)) / max(1, p.stems - 1) + 0.57 * g.random(k);
  const reach = s === 0 ? 22.0 : p.spread * (0.73 + 0.42 * g.random(k + 1));
  const h = s === 0 ? p.height : p.height * (0.65 + 0.31 * g.random(k + 2));
  return { age: s === 0 ? 0.52 : g.random(k + 31), key: k, a, r: reach, h, step: min(p.spacing, (h * 0.64) / max(1, p.tiers - 1)) };
}
const stem_at = (s, t) => g.radial(s.a + 0.13 * Math.sin(5.0 * t), s.r * (0.23 + 0.77 * t + 0.11 * Math.sin(3.5 * t)), s.h * t);
function stem(s) {
  const points = [];
  for (let i = 0; i <= 24; i++)
    for (let j = 0; j <= 11; j++) {
      const t = i / 24.0, a = 0.0 - (j * g.TAU) / 12.0, r = (3.95 - 1.85 * t) * (1.0 + 0.12 * Math.cos(a * 4));
      points.push(g.vertex(add(stem_at(s, t), g.radial(a, r, 0.0)), mul(STEM, 0.74 + 0.31 * t + 0.12 * Math.cos(a * 4))));
    }
  return g.grid(24, 12, true, points);
}

function whorl(p, s, i) {
  const k = s.key + i * 263;
  const t = 1.0 - (i * s.step) / s.h;
  const a = s.a + i * Math.PI * 0.5 + g.random(k + 9) * 0.42;
  const n = 18 + Math.trunc(g.random(k + 14) * 4);
  return { age: min(1.0, s.age * 0.82 + 0.14 * i), pos: stem_at(s, t), a, key: k, level: i, n, scale: p.size * 0.01 * (0.92 + 0.14 * g.random(k + 7)) };
}
// Outer cymes carry the visible corollas. Steeper inner ranks pack the centre.
function floret(p, w, ring, j, n) {
  const k = w.key * 113 + ring * 79 + j * 17;
  const a = w.a + (g.TAU * (j + 0.41 * g.random(k))) / n + 0.62 * ring;
  const tilt = [0.065, 0.30, 0.62, 0.92][ring] + 0.27 * (g.random(k + 2) - 0.5);
  const base = add(w.pos, [0.0, w.scale * (2.5 * ring + 1.4 * g.random(k + 4)), 0.0]);
  const size = w.scale * (0.90 + 0.20 * g.random(k + 3));
  const chance = g.random(k + 6);
  const bloom = p.bloom * 0.01;
  // Stagger whorls without changing the zero and full bloom endpoints.
  const fraction = bloom + (w.age - 0.5) * min(bloom, 1.0 - bloom) * 1.87;
  const opened = ring === 0 && chance < fraction;
  const phase = g.random(k + 8);
  const kind = opened
    ? (phase < 0.025 + 0.61 * w.age ** 3.0 ? 'faded' : g.random(k + 15) < 0.58 * (1.0 - w.age) ** 2.0 ? 'half' : 'flower')
    : ring < 2 && g.random(k + 9) < (1.0 - fraction) * (0.87 - 0.64 * w.age) ? 'bud' : '';
  const width = size * (0.85 + 0.29 * g.random(k + 11));
  const pitch = kind === 'faded' ? tilt - 0.18 : kind === 'half' ? tilt + 0.16 : tilt;
  const breadth = kind === 'faded' ? width * 0.64 : kind === 'half' ? width * 0.81 : width;
  const length = size * (kind === 'half' ? 0.82 : 1.0) * (0.88 + 0.19 * g.random(k + 5));
  return {
    cup: g.pose(base, a, tilt, size, size, size), kind,
    matrix: g.pose(base, a + 0.038 * (g.random(k + 12) - 0.5), pitch, breadth, size, length),
  };
}
function basal(p, i) {
  const k = p.seed * 173 + i * 23;
  const a = i * 2.399963 + g.random(k) * 0.28;
  const t = i / p.leaves;
  const stage = ages.phase(k, i / (p.leaves - 1.0));
  const scale = p.leafSize * 0.01 * (1.14 - 0.38 * t) * ages.scale(p, k, stage);
  const h = 98.0 * scale + 95.0 * t + 23.0 * g.random(k + 2);
  const r = (165.0 - 106.0 * t) * (0.88 + 0.35 * g.random(k + 3));
  const root = g.radial(a, 35.0, 0.0);
  const base = g.radial(a, r, h);
  const tilt = 0.98 * t - 0.1 + 0.32 * (g.random(k + 4) - 0.5);
  // Approach the blade on its own midrib tangent, including the slight
  // upward arch in the first rows of the leaf surface.
  const dir = g.radial(a, Math.cos(tilt + 0.54), Math.sin(tilt + 0.54));
  const d = sub(base, root);
  const handle = sub(base, mul(dir, 0.26 * Math.sqrt(sum(mul(d, d)))));
  const path = [], radii = [];
  for (let j = 0; j <= 12; j++) {
    path.push(g.cubic(root, add(root, g.radial(a, 0.19 * r, h * 0.41)), handle, base, j / 12.0));
    radii.push(3.5 - (1.65 * j) / 12.0);
  }
  return {
    stage, matrix: g.pose(base, a, tilt, scale * (0.82 + 0.28 * g.random(k + 5)), scale, scale),
    stalk: g.stalk(path, radii, 8, mul(STEM, 0.77), STEM),
  };
}
function pair_leaf(p, w, j) {
  const a = w.a + j * Math.PI;
  const k = w.key + j * 51;
  const stage = w.level === 0 ? 2 : w.level > 1 && w.age > 0.71 ? 3 : 0;
  const size = p.leafSize * 0.01 * (0.29 + 0.09 * w.level) * ages.scale(p, k, stage);
  return { stage, matrix: g.pose(w.pos, a, -0.06 - 0.68 * g.random(k + 63), size * (1.0 + 0.27 * g.random(k + 23)), size, size) };
}
const batch = (kind, mesh, matrices) => ({ kind, mesh, matrices });
let ORGAN_CACHE = null;
const organs = () => (ORGAN_CACHE ??= {
  cup: b.calyx(), flower: b.flower(false), half: b.flower(false, true), faded: b.flower(true), bud: b.bud(),
});
export function generate(options) {
  const ORGANS = organs();
  const p = { ...settings(options), ...stages.setting(options) };
  const axes = Array.from({ length: p.stems }, (_, i) => axis(p, i));
  const heads = axes.flatMap((s) => Array.from({ length: p.tiers }, (_, i) => whorl(p, s, i)));
  const sites = heads.flatMap((w) => [w.n, 15, 10, 5].flatMap((n, r) => Array.from({ length: n }, (_, j) => floret(p, w, r, j, n))));
  const corollas = sites.filter((site) => site.kind !== '');
  const phases = stages.sequence(p, corollas.map((q) => (q.kind === 'faded' ? 'fading' : q.kind === 'flower' ? 'open' : q.kind)));
  const leaves = Array.from({ length: p.leaves }, (_, i) => basal(p, i));
  const pairs = heads.flatMap((w) => [0, 1].map((j) => pair_leaf(p, w, j)));
  const stalks = g.merge([g.velvet(g.merge(axes.map(stem)), p.stems * 1800, 0.58, 0.06), ...leaves.map((item) => item.stalk)]);
  const basals = [];
  ['basal', 'broad', 'basal-young', 'basal-aging'].forEach((kind, i) => {
    const mats = leaves.filter((item) => item.stage === i).map((item) => item.matrix);
    if (mats.length > 0) basals.push(batch(kind, l.leaf(2.1 + 3.2 * i, true, p, i), mats));
  });
  const bracts = [];
  for (const i of [0, 2, 3]) {
    const mats = pairs.filter((item) => item.stage === i).map((item) => item.matrix);
    if (mats.length > 0) bracts.push(batch(i === 0 ? 'bract' : i === 2 ? 'bract-young' : 'bract-aging', l.leaf(0.8, false, p, i), mats));
  }
  const flowers = [];
  ['flower', 'half', 'faded', 'bud', 'flower-withered'].forEach((kind, i) => {
    const phase = ['open', 'half', 'fading', 'bud', 'withered'][i];
    const mats = corollas.filter((site, j) => phases[j] === phase).map((site) => site.matrix);
    if (mats.length > 0) flowers.push(i === 4 ? stages.dry(batch(kind, ORGANS.faded, mats), stages.depth(p, phase)) : batch(kind, ORGANS[kind], mats));
  });
  const groups = [batch('stem', stalks, [g.pose(ZERO, 0.0)]),
    ...contact.foliage(basals, { length: 190.0, width: 136.0, solid: false, rows: 80, cols: 25, step: 0.13, flex: false }),
    ...bracts, batch('cup', ORGANS.cup, sites.map((site) => site.cup)), ...flowers];
  return { species: 'Phlomis russeliana', settings: { ...p, id: 'turkish-sage' }, heads, groups };
}
