// Port of home_flora/meadow.ls. The source recipes for these grasses only
// have distant painted cards. Grow the near blades with Plant2's meadow
// profile and instance Flora plumes on the seeded culms. All placements
// stay in metres.
import * as grass from '../plant2/grass.js';
import * as specimen from '../plant2/specimen.js';
import * as stages from './stages.js';
import * as spikes from './florist_spikes.js';
import * as garden from './garden.js';
import * as g from './geometry.js';
import * as p from './petals.js';
import { add, mul, div } from '../lambda/core.js';

export function grow(host, profile, sp, req) {
  const recipe = host.settings;
  const s = garden.settings(sp, req.plant);
  const pampas = sp.id === 'pampas-grass';
  const blades = grass.grow(recipe, { ...profile.profile, heads: 0, rise: pampas ? 0.67 : 0.52, arch: pampas ? 0.21 : 0.14 });
  const base = specimen.treegen(profile, req, recipe, blades);
  const h = recipe.height;
  const n = s.stems;
  const shoots = [];
  for (let i = 0; i <= n - 1; i++) {
    const k = recipe.seed * 37 + i * 41, a = i * 2.39996 + g.random(k);
    const radius = h * recipe.spread * Math.sqrt(i / n), angle = 0.12 + (0.44 * i) / n;
    const length = h * (pampas ? 0.24 : 0.13) * (0.87 + 0.2 * g.random(k + 1)) * s.size * 0.01;
    const scale = length / (pampas ? 324 : 124), foot = g.radial(a, 0.12 * radius, 0.0);
    const top = g.radial(a, 0.54 * radius, h * (1.0 - 0.19 * g.random(k + 2)) - length);
    const m = p.scaled(top, a, 0.0 - angle, scale), d = div(m.slice(4, 7), scale);
    shoots.push({ m, stem: g.pedicel(foot, top, d, h * (pampas ? 0.0019 : 0.0026), p.GREEN, 13), focus: add(top, mul(d, 0.52 * length)), length });
  }
  const plume = spikes.build(stages.profile(sp, s, 'open'));
  const parts = [p.single('stem', g.merge(shoots.map((q) => q.stem))), ...p.place(plume, shoots.map((q) => q.m))];
  const groups = [...base.groups, ...parts.map((part) => ({ ...part, slots: shoots.map((q, i) => i) }))];
  return {
    ...base, version: 2, groups, hostSettings: recipe, plumes: true,
    bounds: specimen.placed_bounds(groups), diameter: shoots[0].length * 0.62,
    heads: shoots.map((q, i) => ({ pos: q.focus, slot: i, stage: 'open', diameter: q.length * 0.62 })),
  };
}
