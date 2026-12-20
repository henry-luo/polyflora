// Port of flora/epiphytes.ls: one growth path for standalone Flora
// specimens and Plant branch mounts. Grids stay in local coordinates
// until the entire plant has been shaped.
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as g from './geometry.js';
import * as patches_fit from './patch_fit.js';
import * as bloom from './bloom_stage.js';
import * as stages from './brush_stages.js';
import * as organic from './variation.js';
import * as ages from './leaf_stages.js';
import * as orchids from './orchid_growth.js';
import * as capsules from './orchid_capsules.js';
import * as andes from './andean_orchids.js';
import * as air from './air_rosettes.js';
import * as ferns from './canopy_ferns.js';
import * as tanks from './bromeliads.js';
import EPIPHYTES from '../../data/flora/epiphytes.json' with { type: 'json' };
import { add, sub, mul, min, max, or, idiv } from '../lambda/core.js';

export const DATA = EPIPHYTES;
export const legacy = (id) => DATA.find((sp) => sp.plant === id);
const fern = (sp) => (sp.groups ?? []).includes('Ferns');
export const controls = (sp) => [
  ['seed', 'Seed', 1, 999999, 1],
  ['height', 'Plant height (mm)', Math.trunc(sp.height * 0.6), Math.trunc(sp.height * 1.6), max(1, Math.trunc(sp.height * 0.05))],
  ['spread', 'Spread (%)', 65, 155, 5], ['lean', 'Lean (%)', -30, 30, 3],
  ['units', 'Growth count', max(1, Math.trunc(sp.units * 0.7)), max(2, Math.trunc(sp.units * 1.35)), 1],
  ['leafSize', 'Girth / width (%)', 70, 130, 5], ...ages.CONTROLS,
  ...(fern(sp) ? [] : [['opening', 'Opening (%)', 0, 100, 5], ['size', 'Bloom size (%)', 65, 135, 5], ['color', 'Bloom colour (%)', 0, 100, 10]]),
  ...organic.CONTROLS,
];
function settings(sp, opts) {
  const base = { ...organic.defaults(sp), ...ages.DEFAULTS, leafColor: 35, leafAge: 37, seed: sp.seed, height: sp.height,
    units: sp.units, spread: 100, lean: 0, opening: 100, size: 100, color: 100, leafSize: 100 };
  const values = {};
  for (const row of controls(sp)) {
    const key = row[0];
    const value = opts[key] == null ? base[key] : opts[key];
    values[key] = Math.trunc(max(row[2], min(row[3], value)));
  }
  return { id: sp.id, ...values, ...(fern(sp) ? {} : bloom.setting(opts)) };
}
function grow(p) {
  const f = p.m.form;
  if (orchids.FORMS.includes(f)) return orchids.grow(p);
  if (andes.FORMS.includes(f)) return andes.grow(p);
  if (air.FORMS.includes(f)) return air.grow(p);
  if (ferns.FORMS.includes(f)) return ferns.grow(p);
  return tanks.grow(p);
}
// Apply the same continuous deformation at both sides of an insertion.
// A mounted plant must keep the origin on its supporting branch.
function deform(x, s, a) {
  const y = x[1], drift = s.deformation * y * 0.00067;
  const skew = s.asymmetry * 0.00085 * Math.sin(a), scale = 1 + s.shapeVariation * 0.00089 * Math.cos(a);
  return [x[0] * (scale + skew) + drift * Math.cos(a), y, x[2] * (scale - skew) + drift * Math.sin(a)];
}
function tissue(p, q, s) {
  const phase = organic.key(s) * 0.127;
  const flower = q.organ != null;
  const tint = s.color == null ? 1.0 : s.color * 0.01;
  const points = q.points.map((pt) => {
    const x = pt.p, y = x[1];
    const a = phase + 4.2 * y;
    const noise = Math.sin(27 * x[0] + a + 31 * y) * Math.sin(38 * x[2] - 22 * y);
    const fade = flower ? 0.0 : s.leafAge * (0.00032 + 0.000017 * s.weathering) * max(0.0, 1.0 - y);
    const stain = s.imperfections * 0.0024 * max(0.0, noise * 8 - 7);
    const c = mul(pt.c, 1 + noise * s.irregularity * 0.0011);
    const rgb = flower ? b.mix(mul([1.0, 0.91, 0.78], max(c)), c, tint) : mul(c, [1.0, 1.0, (0.91 + 0.003 * s.leafColor)]);
    return { p: deform(x, s, a), c: b.mix(rgb, [0.245, 0.124, 0.042], stain + fade).map((z) => min(1.0, max(0.0, z))), uv: pt.uv };
  });
  if (q.mount == null) return { ...q, points };
  const x = q.anchor, y = add(x, mul(q.axis, 0.0001));
  return { ...q, points, axis: m.unit(sub(deform(y, s, phase + 4.2 * y[1]), deform(x, s, phase + 4.2 * x[1]))) };
}
function patches(sp, recipe, s) {
  const p = b.settings(recipe, { specimen: { form: sp.habit, count: s.units, width: sp.width * s.leafSize * 0.01 } });
  const params = { ...p, flowering: s.opening !== 0, bloomScale: or(s.size, 100) * 0.01, opening: 0.42 + or(s.opening, 100) * 0.0058 };
  const raw = grow(params);
  // Keep the reproductive frame constant across ripening. Shortening a
  // nectar spur into a capsule must not resize the entire parent plant.
  const calibrated = s.bloomStage > 100 && params.flowering && capsules.dimensions(sp.id) != null;
  const frame = calibrated ? b.frame(recipe, raw.map((q) => tissue(p, q, s))) : null;
  const parts = stages.apply_stage({ ...params, capsuleFrame: frame }, raw, s);
  return { grids: parts.filter((q) => q.organ == null || params.flowering).map((q) => tissue(p, q, s)), frame };
}
export function tree(sp, recipe) {
  const item = legacy(sp.id);
  const s = settings(item, { seed: recipe.seed, bloomStage: recipe.bloomStage });
  const r = sp.kind !== 'fern' ? recipe : { ...recipe, spread: recipe.spread * recipe.frondArch, frondWidth: recipe.frondWidth };
  const model = patches(item, r, s);
  return b.finish(r, model.grids, model.frame);
}
function layer(p, grids, bounds, kind) {
  const data = b.finish(p, grids, bounds);
  const mesh = data.foliage;
  // Brush uses stem / leaf / petal / fruit. Flora uses leaf / petal / skin / stem.
  const uv = [];
  for (let i = 0; i <= idiv(mesh.uvs.length, 2) - 1; i++) {
    const u = mesh.uvs[2 * i], v = mesh.uvs[2 * i + 1];
    const tile = Math.trunc(u * 2) + 2 * Math.trunc(v * 2), panel = [3, 0, 1, 2][tile];
    uv.push(u + 0.5 * (panel % 2 - tile % 2), v + 0.5 * (idiv(panel, 2) - idiv(tile, 2)));
  }
  return {
    kind, mesh: { ...mesh, positions: mesh.positions.map((x) => x * 1000), uvs: uv, parts: patches_fit.parts(grids, p.spread, p.lean),
      colors: mesh.colors.map((x) => x ** (1.0 / 2.2)), patchGrids: data.structure.patchGrids },
    matrices: [g.pose(m.ZERO, 0.0)],
  };
}
function focus(grids, frame, lean) {
  const coords = [0, 1, 2].map((k) => grids.flatMap((q) => (q.spur !== true ? q.points.map((pt) => pt.p[k]) : [])));
  const lo = coords.map((x) => min(x)), hi = coords.map((x) => max(x));
  const d = sub(mul(add(lo, hi), 0.5), frame.origin), y = d[1] * frame.height;
  const axis = or(grids[0].face, [0.28, 0.75, 0.83]);
  return { pos: mul([d[0] * frame.scale + lean * y, y, d[2] * frame.scale], 1000), axis,
    diameter: 1000 * max(mul(sub(hi, lo), [frame.scale, frame.height, frame.scale])) };
}
export function generate(sp, opts) {
  const s = settings(sp, opts);
  const recipe = { seed: s.seed, height: s.height * 0.001, spread: s.spread * 0.01, lean: s.lean * 0.01,
    variation: s.leafVariation * 0.01, detail: 'closeup', leaf: sp.leaf, tips: sp.tips, variant: 'natural' };
  const model = patches(sp, recipe, s);
  const grids = model.grids;
  const frame = model.frame ?? b.frame(recipe, grids);
  const body = patches_fit.body(grids);
  const flowers = grids.filter((q) => q.organ != null);
  const layers = [layer(recipe, body, frame, 'leaf-epiphyte'),
    ...(flowers.length === 0 ? [] : [layer(recipe, flowers, frame, s.bloomStage > 100 ? 'fruit-epiphyte' : 'flower-epiphyte')])];
  const heads = flowers.flatMap((q, i) => (q.organ.part === 0 ? [focus(flowers.slice(i, i + q.organ.grids), frame, recipe.lean)] : []));
  const choices = heads.length === 0 ? [focus([body[0]], frame, recipe.lean)] : heads;
  const biggest = max(choices.map((h) => h.diameter));
  const targets = choices
    .map((h) => ({ h, score: sp.habit === 'citrata' ? h.pos[2] - h.pos[1] : h.pos[2] }))
    .filter(({ h }) => h.diameter > 0.44 * biggest)
    .sort((x, y) => y.score - x.score)
    .map(({ h }) => ({ ...h, diameter: model.frame != null ? h.diameter
      : max(s.height * (['blush', 'spanish', 'baccifera'].includes(sp.habit) ? 0.165 : 0.09), h.diameter) }));
  return { epiphyte: true, species: sp.latin, settings: s, heads: targets, diameter: targets[0].diameter, groups: layers };
}
