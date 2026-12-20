// Port of flora/cultivars.ls. Horticultural selections use the garden's
// leaf cohorts, contact solver and flowering clock. Only flower shape and
// spike placement are specialised.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as garden from './garden.js';
import * as foliage from './foliage.js';
import * as stages from './stages.js';
import * as bloom from './bloom_stage.js';
import * as fruit from './fruit.js';
import * as exotic from './exotic_heads.js';
import * as spathes from './exotic_spathes.js';
import * as species from './species_orchids.js';
import * as moth from './moth_hybrids.js';
import * as tulip from './tulip_cups.js';
import * as mum from './exhibition_mums.js';
import { add, mul, div, sum, or, truthy, range } from '../lambda/core.js';

function raceme(sp, s) {
  const axes = range(0, s.stems - 1).map((i) => {
    const ax = foliage.axis(sp, s, i);
    return { ...ax, raceme: true, a: i === 0 ? 1.62 : -1.62 + 2.4 * (i - 1), r: s.spread * (1.24 + 0.09 * Math.sin(ax.k)) };
  });
  const sites = axes.flatMap((ax) => range(0, sp.count - 1).map((i) => {
    const t = i / (sp.count - 1.0);
    const sign = i % 2 === 0 ? 1 : -1, u = 0.45 + 0.55 * t, root = foliage.at(ax, u);
    const size = sp.diameter * s.size * 0.0001 * (1 - 0.22 * t * t);
    const a = 0.06 * ax.a - 0.38 * sign + 0.09 * Math.sin(i * 1.3);
    const tilt = 1.39 + 0.2 * t + 0.09 * Math.sin(i * 4.1) + 0.48 * bloom.season(s);
    const dir = g.radial(a, Math.sin(tilt), Math.cos(tilt));
    const pos = add(add(root, g.radial(a, (52 + sign * 12) * size, 0)), [-sign * (24 - 17 * t) * size, sign * (8 + 32 * t) * size, 0.0]);
    return {
      node: u, root, pos, dir, gauge: 1.23 * size + 0.51, steps: 8, arch: 0.12,
      phase: i === sp.count - 1 ? 'bud' : 'open', matrix: p.scaled(pos, a, -tilt, size),
    };
  }));
  const support = foliage.pedicels(axes, sites, [0.29, 0.43, 0.13]);
  return {
    axes: support.axes, branches: support.branches,
    heads: bloom.sites(s, sites).map((q) => ({ pos: q.pos, axis: q.dir, matrix: q.matrix, stage: q.phase, sex: 'bisexual' })),
  };
}
function arrangement(sp, s) {
  if (sp.layout === 'orchid') return raceme(sp, s);
  const q = garden.arrange(sp, s);
  const focus = sp.collection === 'exotics' ? sp.focus : sp.parent === 'orchid' ? 0 : truthy(sp.botanicalSpecies) ? 0.36 * sp.tall : 32;
  return {
    axes: q.axes, branches: [],
    heads: q.heads.map((h) => {
      const y = h.matrix.slice(4, 7);
      return {
        ...h, axis: div(y, Math.sqrt(sum(mul(y, y)))),
        pos: add(h.pos, mul(y, (sp.collection === 'exotics' || sp.parent === 'tulip') && h.stage !== 'fruit' ? focus : sp.parent === 'orchid' ? 0 : 6)),
      };
    }),
  };
}
function flowers(sp, s, phase, poses) {
  const v = stages.profile(sp, s, phase);
  const key = 'flower-' + or(sp.genus, sp.parent) + (phase === 'open' ? '' : '-' + phase);
  if (sp.collection === 'exotics') return [p.group(key, exotic.flower(v), poses)];
  if (sp.parent === 'tulip') return [p.group(key, tulip.flower(v), poses)];
  if (sp.parent === 'chrysanthemum') return [p.group(key, mum.flower(v), poses)];
  if (truthy(sp.exotic) && phase !== 'bud') return [p.group(key, species.flower(v), poses)];
  // Curved margins contract along the sampled chords at mobile detail.
  const wide = sp.wing >= 30 || sp.lipShape === 'fork' || sp.count === 5;
  const mobile = { y: 10, x: sp.count <= 6 ? 8 : 6, width: wide ? 1.022 : 1.0 };
  const mesh = { ...moth.flower(v), samples: [{ y: 15, x: 16 }, mobile] };
  const petals = p.group(key, mesh, poses);
  if (phase === 'bud') return [petals];
  const lip = { ...moth.centre(v), samples: [{ y: 6, x: 5 }, { y: 3, x: 3 }] };
  return [petals, { ...p.group('lip-' + phase, lip, poses), parentHead: key, localPoses: [g.pose(p.ZERO, 0)] }];
}
export function grow(sp, s) {
  const plan = arrangement(sp, s);
  const special = sp.collection === 'exotics' && ['Sarracenia', 'Stapelia'].includes(sp.genus);
  const body = special ? [...foliage.build({ ...sp, bareScape: true }, s, plan.axes, plan.branches), spathes.rosette(sp, s)]
    : foliage.build(sp, s, plan.axes, plan.branches);
  const parts = [...fruit.groups(s, plan.heads.filter((h) => h.stage === 'fruit').map((h) => h.matrix)),
    ...stages.NAMES.flatMap((phase) => {
      const poses = plan.heads.filter((h) => h.stage === phase).map((h) => h.matrix);
      return poses.length > 0 ? flowers(sp, s, phase, poses) : [];
    })];
  return {
    species: sp.latin, commonName: sp.title, settings: s, heads: plan.heads, diameter: sp.diameter * s.size * 0.01,
    petalStyle: sp.collection === 'exotics' ? sp.style : sp.parent === 'tulip' ? 'rib' : sp.parent === 'chrysanthemum' ? 'ray' : moth.style(sp),
    groups: [...body, ...parts],
  };
}
