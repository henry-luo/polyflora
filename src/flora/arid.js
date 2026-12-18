// Port of home_flora/arid.ls. Flora owns all arid presets. Plant2 recipes
// use the same surface emitters, in metres and linear RGB. Flora buffers use
// millimetres and sRGB.
import * as b from '../botany/brush.js';
import * as batch from './mesh_batch.js';
import * as g from './geometry.js';
import * as organic from './variation.js';
import * as ages from './leaf_stages.js';
import * as cactus from './arid_cactus.js';
import * as crowns from './arid_crowns.js';
import * as rosettes from './arid_rosettes.js';
import * as thicket from './arid_thicket.js';
import * as spurge from './arid_spurge.js';
import { add, sub, mul, max, min, sum, len, raise, error } from '../lambda/core.js';

const REPRODUCTIVE = ['saguaro', 'fishhook', 'pear', 'cereus', 'torch', 'lithops', 'mandacaru', 'pachycladus', 'beavertail',
  'lamerei', 'rutenbergianum', 'rosulatum', 'brevicaule', 'densiflorum', 'horombense', 'baronii',
  'vaombe', 'macroclada', 'capitata', 'bellatula', 'rauhii', 'albiflora', 'divaricata', 'fedtschenkoi',
  'blossfeldiana', 'milii', 'lophogona', 'geroldii', 'galapageia', 'thouarsii', 'edmonstonei'];
const reproductive = (f) => REPRODUCTIVE.includes(f);
export const controls = (sp) => [
  ['seed', 'Seed', 1, 999999, 1],
  ['height', 'Plant height (mm)', Math.trunc(sp.height * 0.6), Math.trunc(sp.height * 1.6), max(1, Math.trunc(sp.height * 0.05))],
  ['spread', 'Spread (%)', 65, 155, 5], ['lean', 'Lean (%)', -30, 30, 3],
  ['units', 'Growth units', max(1, Math.trunc(sp.units * 0.7)), max(2, Math.trunc(sp.units * 1.35)), 1],
  ['leafSize', 'Girth / width (%)', 70, 130, 5], ...ages.CONTROLS,
  ...(reproductive(sp.habit) ? [['opening', 'Opening (%)', 0, 100, 5], ['size', 'Bloom size (%)', 65, 135, 5], ['color', 'Bloom colour (%)', 0, 100, 10]] : []),
  ...organic.CONTROLS,
];

function grow(p) {
  const f = p.m.form;
  if (p.cactus) return cactus.grow(p);
  if (rosettes.FORMS.includes(f)) return rosettes.grow(p);
  if (crowns.FORMS.includes(f)) return crowns.grow(p);
  if (thicket.FORMS.includes(f)) return thicket.grow(p);
  if (spurge.FORMS.includes(f)) return spurge.grow(p);
  if (f === 'edmonstonei') return spurge.mat(p);
  return raise(error('Unknown succulent habit ' + f));
}
const settings = (sp, recipe, count, width) =>
  b.settings({ ...recipe, cactus: sp.cactus }, { specimen: { form: sp.habit, count, width } });

// Keep every petal of a tagged flower on the same growth clock and pivot.
function organ(grids, i, s) {
  const q = grids[i], first = i - q.organ.part;
  const anchor = grids[first].points[0].p;
  const stage = g.random(organic.key(s) + first);
  const scale = s.size * 0.01 * (0.42 + 0.58 * min(1.0, s.opening * 0.012 + 0.42 * (stage - 0.5)));
  const tint = s.color * 0.01;
  return {
    ...q, points: q.points.map((pt) => ({
      ...pt, p: add(anchor, mul(sub(pt.p, anchor), scale)), c: add(mul(pt.c, tint), mul([0.94, 0.88, 0.68], max(pt.c) * (1 - tint))),
    })),
  };
}
// Deform before computing normals. The same map covers the full plant,
// even where tissue boundaries split it into separate material groups.
function surface(q, frame, s) {
  const phase = organic.key(s) * 0.27;
  const points = q.points.map((pt) => {
    const x = sub(pt.p, frame.origin);
    const t = x[1] * frame.height, a = phase + 4.6 * t;
    const skew = s.asymmetry * 0.00053 * t, bend = s.deformation * 0.00038 * x[1];
    const scale = 1 + s.shapeVariation * 0.00065 * Math.sin(a);
    const pattern = Math.sin(31 * x[0] * frame.height + 27 * t + phase) * Math.sin(25 * x[2] * frame.height - 43 * t);
    const age = q.organ != null ? 0.0 : (1 - t) ** 3 * s.leafAge * 0.01;
    const wax = q.organ != null ? 0.0 : s.leafColor * 0.001 * t;
    const stain = s.imperfections * 0.004 * max(0.0, pattern * 7 - 5.9);
    const amount = age * (0.09 + s.weathering * 0.005) + stain;
    const d = mul(pt.c, 1.0 + s.irregularity * 0.0013 * pattern);
    const aged = b.mix(d, [0.27, 0.143, 0.055], amount);
    return {
      p: add(frame.origin, [x[0] * (scale + skew) + bend * Math.cos(a), x[1], x[2] * (scale - skew) + bend * Math.sin(a)]),
      c: b.mix(aged, [0.47, 0.61, 0.65], wax), uv: pt.uv,
    };
  });
  return { ...q, points };
}
function parts(p, s) {
  const grids = grow({ ...p, flowering: s.opening !== 0 });
  const out = [];
  grids.forEach((q, i) => {
    if (q.organ == null || s.opening !== 0) out.push(q.organ == null ? q : organ(grids, i, s));
  });
  return out;
}
function tissues(p, s) {
  const ps = parts(p, s);
  const frame = b.frame({ ...p, height: 1.0 }, ps);
  return ps.map((q) => surface(q, frame, s));
}
function group(p, ps, bounds, kind) {
  const q = b.finish(p, ps, bounds);
  const m = q.foliage;
  const mesh = {
    ...m, positions: m.positions.map((x) => x * 1000), colors: m.colors.map((z) => min(1.0, max(0.0, z) ** (1.0 / 2.2))),
    patchGrids: q.structure.patchGrids,
  };
  return { kind, mesh, matrices: [g.pose([0, 0, 0], 0.0)] };
}
function params(sp, s) {
  const recipe = {
    aligned: true, seed: s.seed, height: s.height * 0.001, spread: s.spread * 0.01, lean: s.lean * 0.01,
    variation: s.leafVariation * 0.01, detail: 'closeup', leaf: sp.leaf, tips: sp.tips, variant: 'natural',
  };
  return settings(sp, recipe, s.units, sp.width * s.leafSize * 0.01);
}
export function build(sp, s) {
  const p = params(sp, s);
  const grids = tissues(p, s);
  const body = grids.filter((q) => q.organ == null);
  const organs = grids.filter((q) => q.organ != null);
  const bounds = b.frame(p, [...body, ...organs]);
  const main = group(p, body, bounds, 'succulent-body');
  const flowers = organs.length === 0 ? [] : [group(p, organs, bounds, 'flower-arid')];
  return result(main, flowers, s);
}
export function live(sp, s) {
  const p = params(sp, s);
  const grids = parts({ ...p, batch: true }, s);
  const data = batch.query([batch.SURFACE, p.height, p.spread, p.lean, organic.key(s) * 0.27,
    s.asymmetry * 0.00053, s.deformation * 0.00038, s.shapeVariation * 0.00065, s.leafAge, s.leafColor * 0.001,
    s.imperfections * 0.004, 0.09 + s.weathering * 0.005, s.irregularity * 0.0013,
    grids.length, grids.map((q) => (q.primitive != null ? q.primitive : [0, q.rows, q.cols, q.flags, q.organ != null ? 1 : 0,
      q.points.map((pt) => [pt.p, pt.c, pt.uv])]))], true);
  if (len(data) !== 6 && len(data) !== 12) raise(error('Incomplete surface query'));
  const poses = [g.pose([0, 0, 0], 0.0)];
  const main = { kind: 'succulent-body', mesh: batch.mesh(data), matrices: poses };
  const flowers = len(data) === 6 ? [] : [{ kind: 'flower-arid', mesh: batch.mesh(data, 6), matrices: poses }];
  return result(main, flowers, s);
}
function result(main, flowers, s) {
  const pos = main.mesh.positions;
  const samples = [];
  for (let i = 0; i <= Math.trunc((Math.trunc(pos.length / 3) - 1) / 17); i++) {
    const k = i * 51;
    samples.push([pos[k], pos[k + 1], pos[k + 2]]);
  }
  const target = s.id === 'saguaro' ? [s.height * s.lean * 0.01, s.height * 0.937, 0.0] : [0.0, s.height * 0.65, s.height * 0.22];
  const scores = samples.map((pt) => {
    const d = sub(pt, target);
    return sum(mul(d, d));
  });
  const nearest = min(scores);
  return {
    groups: [main, ...flowers], focus: samples[scores.findIndex((d) => d === nearest)],
    diameter: s.height * (s.id === 'saguaro' ? 0.26 : s.id === 'sesuvium-edmonstonei' ? 1.83 : s.id === 'walking-kalanchoe' ? 1.38 : 0.43),
  };
}
export function geometry(sp, recipe) {
  const p = settings(sp, recipe, sp.units, sp.width);
  const s = { ...organic.defaults(sp), ...ages.DEFAULTS, seed: recipe.seed, opening: 93, size: 100, color: 100 };
  return b.finish(p, tissues(p, s));
}
