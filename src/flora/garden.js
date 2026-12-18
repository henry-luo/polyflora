// Port of home_flora/garden.ls. Garden, florist and Singapore flowers.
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
import * as p from './petals.js';
import * as foliage from './foliage.js';
import * as layers from './layers.js';
import * as racemes from './racemes.js';
import * as special from './special.js';
import SPECIES from '../../data/flora/species.json' with { type: 'json' };
import { add, max, min } from '../lambda/core.js';

export const DATA = SPECIES;
export const controls = (sp) => [
  ['seed', 'Seed', 1, 99999, 1], ['stems', 'Flowering stems', 1, 12, 1],
  ['height', 'Height (mm)', Math.trunc(sp.height * 0.67), Math.trunc(sp.height * 1.5), Math.trunc(sp.height * 0.05)],
  ['spread', 'Spread (mm)', Math.trunc(sp.spread * 0.5), Math.trunc(sp.spread * 1.5), Math.trunc(sp.spread * 0.08)],
  ['size', 'Bloom size (%)', 65, 140, 5], ['opening', 'Opening (%)', 25, 100, 5],
  ...(sp.id === 'bougainvillea' ? [['palette', 'Bracts', 0, vine.PALETTES.length - 1, 1, vine.PALETTES]] : []),
  ['color', 'Colour variation (%)', 0, 100, 10],
  ['leaves', ['basal', 'rosette'].includes(sp.habit) ? 'Basal leaves' : 'Leaf nodes', 3, 48, 1],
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
  return { id: sp.id, ...values };
}
function head(sp, s, axis, i) {
  const pos = foliage.at(axis, 1.0);
  const crane = sp.form === 'crane';
  const yaw = crane ? (i === 0 ? -0.11 : (i % 2 === 0 ? 3.14 : 0.0) + 1.35 * (g.random(axis.k + 23) - 0.5)) : i === 0 ? 0.13 : 0.14 + 1.45 * Math.sin(axis.a);
  const size = sp.diameter * s.size * 0.0001 * (i === 0 ? 1.0 : 0.77 + 0.27 * g.random(axis.k + 3));
  const phase = stages.stage(s.seed, i, s.stems);
  const tilt = sp.tilt * (0.78 + 0.37 * g.random(axis.k + 4));
  const pitch = ['iceland-poppy', 'blue-poppy'].includes(sp.id) && phase === 'bud' ? 2.68 : crane ? 0.0 : sp.form === 'nod' ? tilt
    : phase === 'bud' ? tilt * 0.31 : phase === 'fading' ? tilt + 0.48 : phase === 'half' ? tilt * 0.71 : tilt;
  const scale = size * (phase === 'bud' && sp.collection != null ? 0.78 + 0.2 * g.random(axis.k + 67) : 1.0) * (phase === 'half' ? 0.86 : phase === 'fading' ? 0.94 : 1.0);
  // The camera targets the mouth of tall flowers. The attachment stays at the stalk tip.
  const focus = crane ? add(pos, [40 * scale, 31 * scale, 0.0])
    : ['tulip', 'calla'].includes(sp.id) ? add(pos, g.radial(yaw, scale * 37 * Math.sin(pitch), scale * 37 * Math.cos(pitch))) : pos;
  return { pos: focus, stage: phase, matrix: p.scaled(pos, yaw, -pitch, scale) };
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
  return stages.tag(phase, p.place(parts, poses));
}
export function generate(sp, options) {
  const s = settings(sp, options);
  return sp.id === 'bougainvillea' ? vine.build(sp, s) : standard(sp, s);
}
function standard(sp, s) {
  const axes = Array.from({ length: s.stems }, (_, i) => foliage.axis(sp, s, i));
  const heads = axes.map((ax, i) => head(sp, s, ax, i));
  const cluster = sp.collection != null && sp.layout !== 'solo' ? inflo.build(sp, s, axes)
    : sp.form === 'spray' ? sprays.build(sp, s, axes)
    : ['foxglove', 'grape-hyacinth', 'bleeding-heart'].includes(sp.id) ? racemes.build(sp, s, axes) : null;
  const flower = cluster != null ? cluster.groups : stages.NAMES.flatMap((phase) => {
    const poses = heads.filter((h) => h.stage === phase).map((h) => h.matrix);
    return poses.length > 0 ? flowers(sp, s, phase, poses) : [];
  });
  const shaped = cluster != null ? cluster.axes ?? axes
    : ['snowdrop', 'daffodil', 'iceland-poppy', 'blue-poppy'].includes(sp.id) ? axes
    : axes.map((ax, i) => foliage.direct(ax, heads[i].matrix));
  const body = foliage.build(sp, s, shaped, cluster == null ? [] : cluster.branches);
  return {
    species: sp.latin, settings: s, heads: cluster == null ? heads : [{ pos: cluster.focus }], diameter: sp.diameter * s.size * 0.01,
    groups: [...body, ...flower],
  };
}
