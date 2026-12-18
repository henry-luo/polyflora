// Port of home_flora/fungi.ls: TreeGen nature/forest-floor.js and
// woodland-fungi.js adapted to the Flora clock. Dimensions are millimetres
// after fitting the entire fruiting colony.
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as g from './geometry.js';
import * as organic from './variation.js';
import * as bloom from './bloom_stage.js';
import * as caps from './pileus.js';
import * as woods from './woodland_fungi.js';
import FUNGI from '../../data/flora/fungi.json' with { type: 'json' };
import { add, mul, min, max, range } from '../lambda/core.js';

export const DATA = FUNGI;
export const controls = (sp) => [
  ['seed', 'Seed', 1, 999999, 1], ['height', 'Mature mm', Math.trunc(sp.height / 2), sp.height * 2, max(1, Math.trunc(sp.height / 20))],
  ['units', 'Fruiting bodies', 1, sp.units * 2, 1], ['spread', 'Spread (%)', 60, 145, 5], ['lean', 'Lean (%)', -20, 20, 2],
];
function settings(sp, opts) {
  const base = { seed: sp.seed, height: sp.height, units: sp.units, spread: 100, lean: 0 };
  const values = {};
  for (const row of controls(sp)) {
    const key = row[0];
    const v = opts[key] == null ? base[key] : opts[key];
    values[key] = Math.trunc(max(row[2], min(row[3], v)));
  }
  return { ...organic.defaults(sp), ...values, id: sp.id, variationSeed: values.seed, bloomStage: min(200, bloom.value(opts)) };
}
// The microscopic phase is shown enlarged in the specimen viewer.
function germ(p, t) {
  const tint = b.mix(p.base, p.accent, 0.36);
  const round = ['puff', 'giant', 'saccate', 'earthstar', 'russula'].includes(p.f);
  const spore = b.bead(p, [0.0, 0.17, 0.0], round ? 0.17 : 0.22 + 0.082 * b.draw(p, 1), 0.17, tint, {
    rows: 20, cols: 33, depth: round ? 1.0 : 0.71,
    shape: (z, a) => 1 + (round ? 0.057 : 0.017) * Math.cos(16 * a + p.phase) * Math.cos(19 * z),
    paint: (s, a, c) => mul(c, 0.87 + 0.21 * s + 0.11 * Math.cos(16 * a) * Math.cos(20 * s)),
  });
  return [spore, ...range(0, 4).filter((j) => t > j * 0.15).flatMap((j) => {
    const a = p.phase + j * m.TURN, reach = t - 0.15 * j;
    const path = (s) => m.radial(a + 0.26 * Math.sin(6 * s + a), 0.08 + s * reach, 0.16 - 0.13 * s + 0.018 * Math.sin(8 * s));
    return [b.sweep(p, path, (s) => 0.029 - 0.021 * s, [0.87, 0.79, 0.65], { rows: 21, cols: 7 }),
      ...range(0, 4).map((i) => [i, 0.21 + 0.14 * i]).filter(([, u]) => reach > u).map(([i, u]) =>
        b.sweep(p, (s) => add(path(u), m.radial(a + (i % 2 === 0 ? 0.93 : -0.93) + 0.17 * Math.sin(s * 7), s * (reach - u) * 0.65, -0.017 * s)),
          (s) => 0.013 - 0.011 * s, [0.84, 0.77, 0.62], { rows: 8, cols: 5 }))];
  })];
}
function buttons(p) {
  const n = p.m.count;
  const v = p.opening;
  return range(0, n - 1).flatMap((i) => {
    const a = p.phase + i * m.TURN;
    const q = m.radial(a, Math.sqrt(i) * 0.43), size = i === 0 ? 1.0 : 0.42 + 0.45 * b.draw(p, i + 2);
    const tip = add(q, m.radial(a, 0.04 * size, (0.18 + v * 0.38) * size));
    const r = size * (0.125 + 0.09 * v);
    return [b.stem(p, q, tip, size * 0.146, size * 0.096, p.base, { rows: 5, cols: 16 }),
      b.bead(p, tip, r, r * (1.18 - 0.3 * v), b.mix(p.base, p.accent, 0.12 + v * 0.8), { rows: 15, cols: 25,
        shape: (z, u) => 1 - 0.16 * z + 0.03 * Math.sin(7 * u + z) })];
  });
}
// A coral develops blunt points, a cup opens from a dimple, and an
// earthstar stays enclosed until the rays separate. None has a pileus.
function primordium(p, i) {
  const k = 1 + 307 * i, a = p.phase + i * m.TURN, q = Math.sqrt(i / p.m.count);
  const v = p.opening, f = p.f;
  const size = (1 - 0.34 * q) * (0.86 + 0.22 * b.draw(p, k));
  const c = b.varied(p, k + 3, p.base);
  if (['spindle', 'white', 'ramaria', 'violet'].includes(f)) {
    const coral = ['ramaria', 'violet'].includes(f);
    const root = m.radial(a, q * (f === 'ramaria' ? 0.148 : f === 'white' ? 0.19 : 0.29));
    const h = size * (0.13 + 0.39 * v), r = p.m.width * (0.62 + v * 0.36);
    const path = (t) => add(root, m.radial(a + 0.28 * Math.sin(5 * t + i), t * h * q * 0.36, h * t));
    return [b.sweep(p, path, (t) => r * (0.77 + 0.41 * t) * (1 - 0.97 * t ** 8), c,
      { rows: 14, cols: 9, tile: 3, paint: (t, d, rgb) => b.mix(rgb, p.accent, t * t) }),
    ...[0, 1].filter((j) => coral && v > 0.28 + 0.21 * j).map((j) => {
      const at = path(0.47 + j * 0.16), reach = (v - 0.22 - 0.19 * j) * h * 1.59;
      return b.sweep(p, (t) => add(at, m.radial(a + j * Math.PI, 0.86 * reach * t, reach * t)),
        (t) => r * min(0.67, reach / r) * (1 - 0.96 * t ** 6), b.mix(c, p.accent, 0.6), { rows: 9, cols: 8, tile: 3 });
    })];
  }
  if (['elfcup', 'orange', 'nest'].includes(f)) {
    const at = m.radial(a, p.m.width * Math.sqrt(i) * (0.38 + 0.47 * v));
    const r = p.m.width * size * (0.28 + 0.31 * v);
    const h = r * (f === 'nest' ? 2.46 : f === 'orange' ? 0.82 : 1.4);
    return [b.patch(25, 38, 3, (u, t) => {
      const d = u * b.TAU, lip = 0.09 + v * v * 0.69;
      const x = t < 0.8 ? t / 0.8 : (1 - t) / 0.2;
      const w = t < 0.8 ? Math.sin(2.82 * x) * 0.61 + lip * x * x * 0.79 : x * (0.193 + lip * 0.79);
      const y = t < 0.8 ? x : 1 - (1 - x) * (0.05 + 0.42 * v * v);
      return [add(at, m.radial(d, r * w * (1 + 0.04 * Math.sin(7 * d + a)), h * (y + 0.024 * w * Math.cos(4 * d)))),
        t < 0.8 ? mul(c, 0.63 + 0.37 * x) : mul(p.accent, 0.41 + 0.59 * x)];
    }, { wrap: true, minRows: 6, minCols: 10 })];
  }
  if (['shelf', 'lingzhi', 'sulphur'].includes(f)) {
    const d = f === 'sulphur' ? 1.2 + 0.43 * Math.sin(a) : 0.7 * a;
    const r = p.m.width * (0.11 + 0.29 * v) * size;
    const root = m.radial(d, f === 'sulphur' ? 0.19 * b.draw(p, k + 2) : 0.037, i * (f === 'lingzhi' ? 0.117 : f === 'sulphur' ? 0.026 : 0.048));
    return [...(f === 'lingzhi' ? [b.stem(p, m.ZERO, root, 0.054, 0.035, c)] : []),
      b.bead(p, add(root, m.radial(d, r * 0.49, r * 0.19)), r, r * (0.81 - 0.45 * v), c, {
        depth: 0.67, angle: d, rows: 16, cols: 27, tile: 3,
        shape: (z, u) => 1 + 0.072 * Math.sin(6 * u + z + a),
        paint: (t, u, rgb) => b.mix(rgb, p.accent, 0.19 + 0.62 * (1 - Math.abs(t * 2 - 1)) ** 3),
      })];
  }
  const mane = f === 'mane', morel = f === 'morel';
  const r = p.m.width * size * (0.38 + 0.39 * v);
  const foot = mane ? m.radial(a, 0.37 * q, 0.31 - 0.21 * q) : m.radial(a, Math.sqrt(i) * p.m.width * 1.39);
  const h = r * (morel ? 1.44 + v : mane || f === 'giant' ? 0.89 : 1.19);
  return [b.bead(p, add(foot, mul(m.UP, h)), r, h, c, {
    rows: 21, cols: 33, tile: 3,
    shape: (z, d) => 1 - 0.13 * z + 0.073 * Math.sin(5 * d + i + z * 4) + 0.058 * v * Math.sin(11 * d + z),
    paint: (t, d, rgb) => b.mix(rgb, p.accent, t * v),
  })];
}
// A continuous displacement field keeps attached scales, gills and flesh
// together. Dehydration buckles the margin and stains exposed tissue.
function tissue(q, w, f) {
  const ink = ['ink', 'greyink'].includes(f);
  const points = q.points.map((pt) => {
    const x = pt.p, y = x[1];
    const grain = Math.sin(53 * x[0] + 35 * y) * Math.cos(41 * x[2] - 14 * y);
    const wave = Math.sin(11 * x[0] + 3 * y) * Math.cos(9 * x[2] + 2 * y);
    const curl = w * (0.085 * wave + 0.023 * grain - 0.094 * y);
    const pos = add(add(x, mul(m.UP, y * curl)), [0.29 * w * y * y, 0.0, 0.08 * w * y * wave]);
    const brown = ink ? [0.027, 0.018, 0.021] : mul([0.19, 0.088, 0.032], 1 + 0.39 * wave);
    const rgb = b.mix(mul(pt.c, 1 + 0.071 * grain + 0.048 * wave), brown, w * (0.68 + 0.17 * grain));
    return { p: pos, c: rgb.map((c) => max(0.0, min(1.0, c))), uv: pt.uv };
  });
  return { ...q, points };
}
export function generate(sp, opts) {
  const s = settings(sp, opts);
  const t = s.bloomStage / 100, w = max(0.0, t - 1);
  const f = sp.habit;
  const young = max(0.0, min(1.0, (t - 0.27) / 0.33));
  const phase = t === 0 ? 'Spore' : t < 0.3 ? 'Germination' : t < 0.6 ? 'Pin' : t < 1 ? 'Expanding' : t === 1 ? 'Mature' : t < 2 ? 'Withering' : 'Withered';
  const scale = t < 0.3 ? 0.007 + 0.048 * t : t < 1 ? 0.022 + 0.978 * ((t - 0.3) / 0.7) ** 1.39 : 1 - 0.41 * w;
  const recipe = { seed: s.seed, height: s.height * scale * 0.001, spread: s.spread * 0.01, lean: s.lean * 0.01,
    variation: 0.62, detail: 'closeup', leaf: sp.leaf, tips: sp.tips, variant: 'natural' };
  const p = { ...b.settings(recipe, { specimen: { count: s.units, width: sp.width, form: f } }), f,
    opening: young, expand: min(1.0, max(0.0, (t - 0.6) / 0.4)), wilt: w };
  const raw = t < 0.3 ? germ(p, t / 0.3)
    : t < 0.6 && (['puff', 'giant', 'morel'].includes(f) || (woods.FORMS.includes(f) && !['oyster', 'pink', 'lemon'].includes(f)))
      ? range(0, s.units - 1).flatMap((i) => primordium(p, i))
    : t < 0.6 ? buttons(p)
    : woods.FORMS.includes(f) ? woods.grow(p) : caps.grow(p);
  const grids = raw.map((q) => tissue(q, w, f));
  const data = b.finish(recipe, grids);
  const mesh = data.foliage;
  const layer = { kind: 'fungus', roughness: ['lingzhi', 'verdigris'].includes(f) ? 0.34 : 0.65,
    mesh: { ...mesh, positions: mesh.positions.map((x) => x * 1000), colors: mesh.colors.map((x) => x ** (1 / 2.2)),
      patchGrids: data.structure.patchGrids }, matrices: [g.pose(m.ZERO, 0.0)] };
  const h = s.height * scale;
  return { fungus: true, species: sp.latin, settings: s, diameter: h, groups: [layer],
    heads: [{ slot: 0, pos: [0.0, h * 0.68, 0.0], axis: [0.24, 0.49, 0.85], diameter: h * 0.63, stage: phase }] };
}
