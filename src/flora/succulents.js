// Port of home_flora/succulents.ls. Leafy succulents, columnar cacti and
// the arid TreeGen forms share one preset table.
import * as organic from './variation.js';
import * as layout from './placement.js';
import * as cactus from './cactus.js';
import * as bloom from './succulent_bloom.js';
import * as g from './geometry.js';
import * as stages from './bloom_stage.js';
import * as p from './petals.js';
import * as leaf from './succulent_leaf.js';
import * as ages from './leaf_stages.js';
import * as architecture from '../plant/clonal_growth.js';
import * as arid from './arid.js';
import * as bridge from './plant_bridge.js';
import SUCCULENTS from '../../data/flora/succulents.json' with { type: 'json' };
import ARID from '../../data/flora/arid.json' with { type: 'json' };
import { add, sub, mul, div, max, min, sum, idiv } from '../lambda/core.js';

export const DATA = [...SUCCULENTS, ...ARID];
export function controls(sp) {
  if (sp.units != null) return arid.controls(sp);
  const isCactus = sp.radius != null;
  const pad = sp.habit === 'pad';
  return [['seed', 'Seed', 1, 99999, 1], ['stems', pad ? 'Basal pads' : sp.habit === 'bush' ? 'Branches' : 'Plants / shoots', 1, 12, 1],
    ['height', 'Stem height (mm)', Math.trunc(sp.height * 0.71), Math.trunc(sp.height * 1.5), max(1, Math.trunc(sp.height * 0.05))],
    ['spread', 'Spread (mm)', Math.trunc(sp.spread * 0.72), Math.trunc(sp.spread * 1.5), max(1, Math.trunc(sp.spread * 0.06))],
    ...(sp.flower != null ? [['size', 'Bloom size (%)', 65, 135, 5], ['opening', 'Opening (%)', 0, 100, 5], ['color', 'Bloom colour (%)', 0, 100, 10]] : []),
    ...(isCactus ? [['ribs', pad ? 'Areole columns' : sp.habit === 'nipple' ? 'Spirals' : 'Ribs', max(4, sp.ribs - 2), sp.ribs + 3, 1],
      ['leafSize', 'Girth (%)', 75, 125, 5], ['leafVariation', 'Size variation (%)', 0, 100, 10],
      ['leafColor', 'Skin colour (%)', 0, 100, 10], ['leafAge', 'Corking (%)', 0, 100, 10]]
      : [['leaves', ['pair', 'bush'].includes(sp.habit) && sp.id !== 'panda-plant' ? 'Leaf pairs' : 'Leaves per shoot', max(4, idiv(sp.leaves, 2)), sp.leaves * 2, 1],
        ['leafSize', 'Leaf scale (%)', 70, 125, 5], ...ages.CONTROLS]), ...organic.CONTROLS];
}
function shoot(sp, s, i) {
  const k = s.seed + i * 211;
  // Woody branches share a trunk. Reserve a distinct azimuth for
  // each leader so close settings cannot stack their leaf-bearing tips.
  const a = i === 0 ? g.random(k) * g.TAU
    : sp.habit === 'bush' ? s.seed * 0.61 + (g.TAU * (i - 1 + 0.23 * (g.random(k) - 0.5))) / (s.stems - 1)
    : ['rosette', 'pair', 'trunk'].includes(sp.habit) ? layout.offset(s, i)
    : 2.399963 * i + 0.76 * g.random(k) + s.seed * 0.61;
  const tree = ['tree', 'bush'].includes(sp.habit);
  const basal = sp.habit === 'rosette';
  const trailing = ['ghost-plant', 'moonstones'].includes(sp.id);
  const f = i === 0 ? 1.0 : (trailing ? 0.72 : tree || sp.habit === 'stone' ? 0.83 : 0.52) + s.leafVariation * 0.004 * (g.random(k + 1) - 0.37);
  const requested = i === 0 ? 0.0 : s.spread * (0.8 + 0.27 * g.random(k + 7)) * (i > 6 && basal ? 1.38 : 1.0);
  const lateral = layout.spacing(sp, s, i, f, requested);
  const h = basal ? s.height * f : s.height * (i === 0 ? 1.0 : 0.58 + 0.39 * g.random(k + 4));
  const root = tree ? [0.0, i === 0 ? 0.0 : s.height * (0.2 + 0.23 * g.random(k + 2)), 0.0]
    : g.radial(a, lateral * (basal ? 1.0 : sp.habit === 'trunk' ? 0.27 : 0.42), 0.0);
  const hi = g.radial(a, lateral, h);
  const extent = trailing ? 0.38 : basal ? 0.47 : sp.habit === 'bush' ? 0.36 : ['pair', 'stone'].includes(sp.habit) ? 0.71 : 0.10;
  const lo = add(hi, g.radial(a, basal ? 0.0 : -lateral * extent * 0.36, -h * extent));
  const r = sp.stemRadius != null ? sp.stemRadius * f : tree ? s.height * (i === 0 ? 0.065 : 0.029)
    : sp.width * f * (basal ? 0.25 : sp.id === 'panda-plant' ? 0.27 : sp.habit === 'pair' ? 0.13 : trailing ? 0.24 : 0.19);
  // Retain a thick basal trunk but taper the leafy wood in proportion
  // to blade length. Even a short young pair must emerge from the bark.
  const crown = sp.habit === 'bush' ? min(r, 0.18 * sp.blade * f * s.leafSize * 0.01) : r;
  const bark = trailing ? [0.57, 0.49, 0.39] : sp.id === 'elephant-bush' ? [0.41, 0.18, 0.11] : [0.46, 0.38, 0.27];
  // Trailing rosettes first run across the soil and turn up at the tip.
  const path = [];
  for (let j = 0; j <= 10; j++) {
    const t = j * 0.1, bow = Math.sin(Math.PI * t);
    path.push(sp.habit === 'trunk' ? add(p.mix(root, lo, t), g.radial(a + 0.52, lateral * 0.18 * bow, -h * 0.177 * bow))
      : architecture.leader(s.seed, i, root, lo, g.radial(a + 1.34, 1.0, 0.0), i === 0 || basal ? 0.0 : r * s.deformation * 0.028, t));
  }
  // Taper towards the apical bud inside the last pair of leaves.
  const nodal = trailing || ['stone', 'pair'].includes(sp.habit);
  const internodes = nodal ? max(4, Math.trunc(s.leaves * (0.72 + 0.28 * f))) - 1 : 10;
  const nodes = [];
  if (nodal) {
    for (let j = 0; j <= internodes - 1; j++) for (const d of [0.43, 0.78, 1.0]) nodes.push((j + d) / internodes);
  } else for (let j = 1; j <= 10; j++) nodes.push(j * 0.1);
  const phase = organic.key(s) + k;
  const drift = g.radial(a + phase, min(crown * 0.85, h * extent * 0.19) * s.deformation * 0.01, 0.0);
  const axis = { lo, hi, bow: drift };
  const neck = nodes.map((t) => leaf.axis(axis, t));
  const rings = nodes.map((t) => crown * (1.0 + s.irregularity * 0.00084 * Math.sin(t * 12 + phase) + s.shapeVariation * 0.0008 * Math.sin(phase)) *
    (0.632 - 0.27 * t + 0.019 * Math.sin(t * 29) + (nodal ? (0.012 + 0.005 * Math.sin(t * 37 + k)) * Math.cos(t * internodes * g.TAU + 0.28) : 0.0)));
  // Keep a rounded, living crown behind the youngest leaf bases.
  const tangent = sub(sub(hi, lo), mul(drift, Math.PI));
  const terminal = div(tangent, Math.sqrt(sum(mul(tangent, tangent))));
  const radii = [];
  for (let j = 0; j <= 10; j++)
    radii.push(p.mix(r, crown, (j / 10.0) ** 2.0) * (1.1 - 0.049 * j + 0.062 * Math.cos(j * 2.31) + s.irregularity * 0.00078 * Math.sin(j * 0.87 + phase)));
  const stem = g.stalk([...path, ...neck, add(hi, mul(terminal, crown * 0.21)), add(hi, mul(terminal, crown * 0.32)), add(hi, mul(terminal, crown * 0.36))],
    [...radii, ...rings, crown * 0.291, crown * 0.151, crown * 0.008], 16, p.mix(bark, [0.36, 0.26, 0.18], s.weathering * 0.004), sp.habit === 'tree' ? bark : sp.skin);
  return { ...axis, a, f, k, stem };
}
export const web = (sp, s, groups) => leaf.web(sp, s, Array.from({ length: s.stems }, (_, i) => shoot(sp, s, i)), groups);
function fork(sp, s, main, j) {
  const k = main.k + 41 * j;
  const a = main.a + 2.4 * j + s.asymmetry * 0.004 * organic.signed(k + 980);
  const lo = leaf.axis(main, 0.15 * j);
  const hi = add(lo, g.radial(a, s.spread * (0.28 + 0.27 * g.random(k)), s.height * (0.15 + 0.22 * g.random(k + 1))));
  const r = sp.width * 0.12;
  const d = sub(hi, lo);
  const tip = mul(d, r / Math.sqrt(sum(mul(d, d))));
  const axis = { lo, hi, bow: g.radial(a + 1.57, r * s.asymmetry * 0.011 * organic.signed(organic.key(s) + k), 0.0) };
  const points = [], radii = [];
  for (let q = 0; q <= 7; q++) {
    points.push(leaf.axis(axis, q / 7.0));
    radii.push(r * (1.0 - 0.65 * (q / 7.0) ** 1.38));
  }
  return {
    ...axis, a, k, f: main.f * 0.84,
    stem: g.stalk([...points, add(hi, mul(tip, 0.23)), add(hi, mul(tip, 0.34))], [...radii, r * 0.26, r * 0.01], 12, [0.48, 0.29, 0.2], sp.skin),
  };
}
function leafy(sp, s) {
  const primary = Array.from({ length: s.stems }, (_, i) => shoot(sp, s, i));
  const shoots = sp.habit !== 'bush' ? primary : [...primary, ...primary.flatMap((item) => [1, 2, 3].map((j) => fork(sp, s, item, j)))];
  const flora = sp.flower != null && s.opening > 0 ? bloom.sprays(sp, s, primary) : [];
  const stems = p.single('stem', g.merge(shoots.map((item) => item.stem)));
  return {
    groups: [stems, ...leaf.build(sp, s, shoots), ...flora], focus: add(primary[0].hi, [0.0, sp.blade * 0.28, 0.0]),
    diameter: sp.blade * 1.18 * s.leafSize * 0.01,
  };
}
export function settings(sp, options) {
  const defaults = { ...organic.defaults(sp), ...ages.DEFAULTS, opening: 93, color: 100, size: 100, leafSize: 100, lean: 0, ...sp };
  const values = {};
  for (const row of controls(sp)) {
    const key = row[0];
    const val = options[key] == null ? defaults[key] : options[key];
    values[key] = Math.trunc(max(row[2], min(row[3], val)));
  }
  return { id: sp.id, ...values, ...(values.opening == null ? {} : stages.setting(options)) };
}
export function live(sp, options) {
  const s = settings(sp, options);
  return model(sp, s, arid.live(sp, s));
}
export function generate(sp, options) {
  const s = settings(sp, options);
  const body = sp.units != null ? arid.build(sp, s) : sp.radius != null ? cactus.build(sp, s) : leafy(sp, s);
  return model(sp, s, body);
}
const model = (sp, s, body) =>
  ({ succulent: true, species: sp.latin, settings: s, heads: [{ pos: body.focus }], diameter: body.diameter, groups: body.groups });

export const legacy = (id) => DATA.find((item) => item.plant === id) ?? null;
export function tree(sp, recipe) {
  const item = legacy(sp.id);
  if (item.units != null) return arid.geometry(item, recipe);
  return bridge.geometry(organic.expand(generate(item, { seed: recipe.seed, bloomStage: recipe.bloomStage })), recipe);
}
