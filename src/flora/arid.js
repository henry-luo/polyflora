// Port of home_flora/arid.ls. Flora owns all arid presets. Plant2 recipes
// use the same surface emitters, in metres and linear RGB. Flora buffers use
// millimetres and sRGB.
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as batch from './mesh_batch.js';
import * as stages from './brush_stages.js';
import * as g from './geometry.js';
import * as fitting from './patch_fit.js';
import * as organic from './variation.js';
import * as ages from './leaf_stages.js';
import * as cactus from './arid_cactus.js';
import * as crowns from './arid_crowns.js';
import * as rosettes from './arid_rosettes.js';
import * as thicket from './arid_thicket.js';
import * as spurge from './arid_spurge.js';
import { add, sub, mul, max, min, sum, len, idiv, raise, error } from '../lambda/core.js';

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
  const head = grids[first];
  // Paired bracts and buds can start off centre. Grow the whole
  // assembly about the tip of the stalk immediately preceding it.
  let anchor;
  if (first > 0 && grids[first - 1].mount != null) anchor = grids[first - 1].anchor;
  else if (head.wrap) {
    anchor = [];
    for (let k = 0; k <= 2; k++) {
      const col = [];
      for (let j = 0; j <= head.cols - 1; j++) col.push(head.points[j].p[k]);
      anchor.push(sum(col) / head.cols);
    }
  } else anchor = head.points[idiv(head.cols, 2)].p;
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
function deform(x, t, phase, s) {
  const a = phase + 4.6 * t;
  const skew = s.asymmetry * 0.00053 * t, bend = s.deformation * 0.00038 * x[1];
  const scale = 1 + s.shapeVariation * 0.00065 * Math.sin(a);
  return [x[0] * (scale + skew) + bend * Math.cos(a), x[1], x[2] * (scale - skew) + bend * Math.sin(a)];
}
// Transform the flower tangent through the same continuous deformation
// as the mesh, independently of the tessellation of its stem.
function facing(q, frame, s) {
  const phase = organic.key(s) * 0.27;
  const x = sub(q.anchor, frame.origin), y = add(x, mul(q.axis, 0.0001));
  return m.unit(sub(deform(y, y[1] * frame.height, phase, s), deform(x, x[1] * frame.height, phase, s)));
}
function surface(q, frame, s) {
  const phase = organic.key(s) * 0.27;
  const points = q.points.map((pt) => {
    const x = sub(pt.p, frame.origin);
    const t = x[1] * frame.height;
    const pattern = Math.sin(31 * x[0] * frame.height + 27 * t + phase) * Math.sin(25 * x[2] * frame.height - 43 * t);
    const age = q.organ != null ? 0.0 : (1 - t) ** 3 * s.leafAge * 0.01;
    const wax = q.organ != null ? 0.0 : s.leafColor * 0.001 * t;
    const stain = s.imperfections * 0.004 * max(0.0, pattern * 7 - 5.9);
    const amount = age * (0.09 + s.weathering * 0.005) + stain;
    const d = mul(pt.c, 1.0 + s.irregularity * 0.0013 * pattern);
    const aged = b.mix(d, [0.27, 0.143, 0.055], amount);
    return {
      p: add(frame.origin, deform(x, t, phase, s)),
      c: b.mix(aged, [0.47, 0.61, 0.65], wax), uv: pt.uv,
    };
  });
  return q.mount == null ? { ...q, points } : { ...q, points, axis: facing(q, frame, s) };
}
function parts(p, s) {
  const grids = stages.apply_stage(p, grow({ ...p, flowering: s.opening !== 0 }), s);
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
    patchGrids: q.structure.patchGrids, parts: fitting.parts(ps, p.spread, p.lean),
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
  const body = fitting.body(grids);
  const organs = grids.filter((q) => q.organ != null);
  const bounds = b.frame(p, [...body, ...organs]);
  const main = group(p, body, bounds, 'succulent-body');
  const flowers = organs.length === 0 ? [] : [group(p, organs, bounds, s.bloomStage > 100 ? 'fruit-arid' : 'flower-arid')];
  return result(main, flowers, s, body);
}
export function live(sp, s) {
  const p = params(sp, s);
  // Only the barrel has both deferred spines and flower stalks. Its
  // raw bounds must include the spine tips when mapping the flower axes.
  const grids = parts({ ...p, batch: sp.habit !== 'fishhook' || s.opening === 0 }, s);
  const data = batch.query([batch.SURFACE, p.height, p.spread, p.lean, organic.key(s) * 0.27,
    s.asymmetry * 0.00053, s.deformation * 0.00038, s.shapeVariation * 0.00065, s.leafAge, s.leafColor * 0.001,
    s.imperfections * 0.004, 0.09 + s.weathering * 0.005, s.irregularity * 0.0013,
    grids.length, grids.map((q) => (q.primitive != null ? q.primitive : [0, q.rows, q.cols, q.flags, q.organ != null ? 1 : 0,
      q.points.map((pt) => [pt.p, pt.c, pt.uv])]))], true);
  if (len(data) !== 6 && len(data) !== 12) raise(error('Incomplete surface query'));
  const poses = [g.pose([0, 0, 0], 0.0)];
  const raw = fitting.body(grids);
  let body = raw;
  if (raw.some((q) => q.mount != null)) {
    const frame = b.frame({ ...p, height: 1.0 }, grids);
    body = raw.map((q) => (q.mount == null ? q : { ...q, axis: facing(q, frame, s) }));
  }
  const main = { kind: 'succulent-body', mesh: { ...batch.mesh(data), parts: fitting.parts(body, p.spread, p.lean) }, matrices: poses };
  const flowers = len(data) === 6 ? [] : [{
    kind: s.bloomStage > 100 ? 'fruit-arid' : 'flower-arid',
    mesh: { ...batch.mesh(data, 6), parts: fitting.parts(grids.filter((q) => q.organ != null)) }, matrices: poses,
  }];
  return result(main, flowers, s, body);
}
function result(main, flowers, s, body) {
  // The native builder and the exporter pack body patches in the same
  // order. Retain just the skin indices and the sites used by their spines.
  const skins = body.flatMap((q, i) => (q.spineMap != null ? [{ ...q.spineMap, grid: i }] : []));
  const stem = skins.length === 0 ? main : { ...main, mesh: { ...main.mesh, spineMaps: skins } };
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
    groups: [stem, ...flowers], focus: samples[scores.findIndex((d) => d === nearest)],
    diameter: s.height * (s.id === 'saguaro' ? 0.26 : s.id === 'sesuvium-edmonstonei' ? 1.83 : s.id === 'walking-kalanchoe' ? 1.38 : 0.43),
  };
}
export function geometry(sp, recipe) {
  const p = settings(sp, recipe, sp.units, sp.width);
  const s = { ...organic.defaults(sp), ...ages.DEFAULTS, seed: recipe.seed, bloomStage: recipe.bloomStage, opening: 93, size: 100, color: 100 };
  return b.finish(p, tissues(p, s));
}
