// Port of flora/garden.ls. Garden, florist and Singapore flowers.
import * as fruit from './fruit.js';
import * as life from '../botany/reproduction.js';
import * as urban from './urban.js';
import * as organic from './variation.js';
import * as vine from './bougainvillea.js';
import * as inflo from './inflorescence.js';
import * as flowerParts from './flowers.js';
import * as ages from './leaf_stages.js';
import * as sprays from './sprays.js';
import * as clusters from './clusters.js';
import * as corollas from './corollas.js';
import * as stages from './stages.js';
import * as g from './geometry.js';
import * as bloom from './bloom_stage.js';
import * as p from './petals.js';
import * as foliage from './foliage.js';
import * as layers from './layers.js';
import * as racemes from './racemes.js';
import * as special from './special.js';
import SPECIES from '../../data/flora/species.json' with { type: 'json' };
import URBAN_DATA from '../../data/flora/urban.json' with { type: 'json' };
import { add, max, min, truthy } from '../lambda/core.js';

export const URBAN = URBAN_DATA;
export const DATA = SPECIES;
export const controls = (sp) => [
  ['seed', 'Seed', 1, 99999, 1], ['stems', 'Flowering stems', 1, 12, 1],
  ['height', 'Height (mm)', Math.trunc(sp.height * 0.67), Math.trunc(sp.height * 1.5), Math.trunc(sp.height * 0.05)],
  ['spread', 'Spread (mm)', Math.trunc(sp.spread * 0.5), Math.trunc(sp.spread * 1.5), Math.trunc(sp.spread * 0.08)],
  ['size', 'Bloom size (%)', 65, 140, 5], ['opening', 'Opening (%)', 25, 100, 5],
  ...(sp.id === 'bougainvillea' ? [['palette', 'Bracts', 0, vine.PALETTES.length - 1, 1, vine.PALETTES]] : []),
  ['color', 'Colour variation (%)', 0, 100, 10],
  ['leaves', ['basal', 'rosette'].includes(sp.habit) ? 'Basal leaves' : 'Leaf nodes', sp.form === 'bloodroot' ? 1 : 3, 48, 1],
  ['leafSize', 'Leaf scale (%)', 65, 135, 5], ...ages.CONTROLS, ...organic.CONTROLS,
];
export function settings(sp, options, rows = null) {
  const defaults = { ...organic.defaults(sp), ...ages.DEFAULTS, seed: 27, opening: 91, color: 100, size: 100, leafSize: 100, ...sp };
  const values = {};
  for (const row of rows == null ? controls(sp) : rows) {
    const key = row[0];
    const value = options[key] == null ? defaults[key] : options[key];
    values[key] = Math.trunc(max(row[2], min(row[3], value)));
  }
  return {
    id: sp.id, ...values, ...bloom.setting(options),
    ...(life.separate(sp.id) ? { sex: life.plant_sex(sp.id, options) } : {}),
  };
}
function head(sp, s, axis, i, phase) {
  const wilt = bloom.depth(s, phase);
  const bend = ['snowdrop', 'daffodil', 'iceland-poppy', 'blue-poppy'].includes(sp.id) || sp.form === 'crane' ? 0.0 : wilt;
  const crane = sp.form === 'crane';
  const droopingBud = phase === 'bud' && sp.budTilt != null;
  const headTilt = droopingBud ? sp.budTilt : sp.tilt;
  const hangingHead = truthy(axis.curved) && headTilt > 1.9;
  const yaw = hangingHead ? (i === 0 ? 1.25 : axis.a) + 0.22 * (g.random(axis.k + 19) - 0.5) : bend > 0 ? (i === 0 ? 0.76 : axis.a) + 0.56 * (g.random(axis.k + 19) - 0.5) : crane ? (i === 0 ? -0.11 : (i % 2 === 0 ? 3.14 : 0.0) + 1.35 * (g.random(axis.k + 23) - 0.5)) : i === 0 ? 0.13 : 0.14 + 1.45 * Math.sin(axis.a);
  const size = sp.diameter * s.size * 0.0001 * (i === 0 ? 1.0 : 0.77 + 0.27 * g.random(axis.k + 3));
  const tilt = sp.tilt * (0.78 + 0.37 * g.random(axis.k + 4));
  const heavy = ['rose', 'cabbage-rose', 'lily', 'dahlia'].includes(sp.id);
  const hanging = heavy ? 2.42 + 0.62 * g.random(axis.k + 13) : 1.63 + 1.21 * g.random(axis.k + 13);
  const pitch = hangingHead ? min(3.04, headTilt + 0.15 * (g.random(axis.k + 4) - 0.5) + 0.15 * wilt)
    : bend > 0 ? p.mix(tilt, hanging, bend)
    : ['iceland-poppy', 'blue-poppy'].includes(sp.id) && phase === 'bud' ? 2.68 : crane ? 0.0 : sp.form === 'nod' ? tilt
    : droopingBud ? headTilt : phase === 'bud' ? tilt * 0.31 : phase === 'withered' ? min(2.91, tilt + 1.12) : phase === 'fading' ? tilt + 0.48 : phase === 'half' ? tilt * 0.71 : tilt;
  const start = droopingBud ? 0.82 : hangingHead ? 0.72 : foliage.neck_start(wilt);
  const pos = truthy(axis.curved) ? foliage.curved_end(axis, start, yaw, pitch)
    : bend > 0 ? foliage.neck(axis, yaw, pitch, bend) : foliage.at(axis, 1.0);
  const scale = size * (phase === 'bud' && sp.collection != null ? 0.78 + 0.2 * g.random(axis.k + 67) : 1.0) * (phase === 'half' ? 0.86 : phase === 'fading' ? 0.94 : 1.0);
  // The camera targets the mouth of tall flowers. The attachment stays at the stalk tip.
  const focus = bend > 0 ? add(pos, g.radial(yaw, scale * 21 * Math.sin(pitch), scale * 21 * Math.cos(pitch)))
    : crane ? add(pos, [40 * scale, 31 * scale, 0.0])
    : ['tulip', 'calla'].includes(sp.id) ? add(pos, g.radial(yaw, scale * 37 * Math.sin(pitch), scale * 37 * Math.cos(pitch))) : pos;
  return { pos: focus, stage: phase, start, sex: s.sex || 'bisexual', matrix: p.scaled(pos, yaw, -pitch, scale) };
}
export function flowers(sp, s, phase, poses) {
  const v = stages.profile(sp, s, phase);
  const parts = sp.collection != null ? flowerParts.build(v)
    : sp.form === 'solo' ? corollas.build(v)
    : sp.form === 'cluster' ? clusters.build(v)
    : sp.id === 'hydrangea' ? special.hydrangea(v)
    : sp.id === 'narcissus' ? special.narcissus(v)
    : phase === 'bud' ? stages.bud(v)
    : ['petunia', 'pansy', 'iris', 'crocus'].includes(sp.id) ? special.simple(v, v.key, v.opening)
    : layers.flower(v, v.key, v.opening);
  return stages.tag(phase, p.place(parts, poses), s);
}
export function generate(sp, options) {
  const s = settings(sp, options);
  if (sp.collection === 'urban') return urban.grow(sp, s);
  return sp.id === 'bougainvillea' ? vine.build(sp, s) : standard(sp, s);
}
export function arrange(sp, s) {
  const phases = bloom.sequence(s, Array.from({ length: s.stems }, (_, i) => stages.stage(s.seed, i, s.stems)));
  const axes = phases.map((phase, i) => foliage.axis(sp, s, i, phase));
  const heads = axes.map((ax, i) => head(sp, s, ax, i, phases[i]));
  const cluster = sp.collection != null && sp.layout !== 'solo' ? inflo.build(sp, s, axes)
    : sp.form === 'spray' ? sprays.build(sp, s, axes)
    : ['foxglove', 'grape-hyacinth', 'bleeding-heart'].includes(sp.id) ? racemes.build(sp, s, axes) : null;
  const shaped = cluster != null ? cluster.axes ?? axes
    : ['snowdrop', 'daffodil', 'iceland-poppy', 'blue-poppy'].includes(sp.id) ? axes
    : axes.map((ax, i) => foliage.direct(ax, heads[i].matrix, heads[i].start));
  return { axes: shaped, heads, cluster };
}
function standard(sp, s) {
  const plan = arrange(sp, s);
  const heads = plan.heads, cluster = plan.cluster, shaped = plan.axes;
  const flower = cluster != null ? cluster.groups : [
    ...fruit.groups(s, heads.filter((h) => h.stage === 'fruit').map((h) => h.matrix)),
    ...stages.NAMES.flatMap((phase) => {
      const poses = heads.filter((h) => h.stage === phase).map((h) => h.matrix);
      return poses.length > 0 ? flowers(sp, s, phase, poses) : [];
    })];
  const body = foliage.build(sp, s, shaped, cluster == null ? [] : cluster.branches);
  return {
    ...(sp.preserveLip === true ? { preserveLip: true } : {}),
    species: sp.latin, settings: s, heads: cluster == null ? heads : [{ pos: cluster.focus, sex: s.sex || 'bisexual', stage: life.bearing(s) && s.bloomStage >= 130 ? 'fruit' : null }], diameter: sp.diameter * s.size * 0.01,
    groups: [...body, ...flower],
  };
}
