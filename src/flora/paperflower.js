// Port of home_flora/paperflower.ls. Bougainvillea glabra. A flower group
// consists of three papery bracts, each carrying its own slender perianth on
// the inner face of the midrib.
import * as contact from './contact.js';
import * as g from './geometry.js';
import * as bloom from './bloom_stage.js';
import * as p from './petals.js';
import * as stages from './stages.js';
import * as ages from './leaf_stages.js';
import { add, mul, max, min } from '../lambda/core.js';

function bract(v, j, u, d) {
  const bud = v.stage === 'bud';
  const k = v.key + j * 43;
  const reach = bud ? 0.07 : 0.18 + 0.8 * v.opening;
  const arc = max(0.0, Math.sin(Math.PI * u));
  const edge = Math.abs(d);
  const theta = (j * g.TAU) / 3.0 + 0.23 * u + 0.14 * Math.sin(k);
  const fold = 0.19 + 0.77 * (1 - reach);
  const veins = Math.cos(g.TAU * (5.6 * u - 0.66 * edge - 0.29 * d * d));
  const mid = (1 - edge) ** 8.0;
  const grain = Math.sin(37 * u + 5 * d + k) * Math.cos(18 * d + 7 * u);
  const width = (0.18 + 21.2 * arc ** 0.94 * (1.34 - 0.79 * u)) * (0.76 + 0.25 * reach);
  const sweep = 0.19 * Math.sin(k * 3) + 0.2 * d;
  const x = width * (d * (1 - fold * 0.28) + 0.11 * u * Math.sin(k + u * 4));
  const tilt = 0.52 + 0.24 * g.random(k + 1) + 0.62 * (1 - reach);
  const ripple = 0.76 * veins + 0.24 * grain + 2.11 * edge * edge * Math.sin(12 * u + 3 * d + k);
  const radius = 0.48 + 6.1 * reach * u ** 5.0 + u * (3 + 48 * reach * Math.cos(tilt)) + arc * (5.9 + 1.1 * mid) - fold * width * d * d * 0.87;
  const y = (48 * u + 4.6 * u ** 5.0) * Math.sin(tilt) + arc * (5.2 + 2.8 * d * d) + u * u * (4.6 * Math.sin(k) - 6.7 * reach);
  const rot = theta + sweep * arc * (1 - reach);
  const pos = add(g.radial(rot, radius + arc * ripple, y + arc * (ripple * 0.83 + d * 5.2 * Math.sin(k))), g.radial(rot + 1.570796, x, 0.0));
  const color = p.mix(v.base, v.tip, 0.26 + 0.65 * u + 0.087 * d);
  const shadow = 0.915 - 0.25 * mid - 0.218 * (0.5 + 0.5 * veins) ** 6.0 + 0.039 * grain + 0.034 * d * d;
  return g.vertex(pos, mul(p.mix(color, [0.79, 0.413, 0.209], v.old ? edge ** 4.0 * u * 0.54 : 0.0), shadow));
}

// The tube widens into a small five-lobed cream rim. Other tubes in
// the same triad may still be closed or already spent.
function tube(v, j, u, a, openTube) {
  const theta = (j * g.TAU) / 3.0 + 0.14 * Math.sin(v.key + j * 43);
  const lip = u ** 11.0;
  const pleat = Math.cos(5 * a);
  const length = openTube ? 27 + 4 * Math.sin(v.key + 2 * j) : 15 + 4 * Math.cos(v.key + j);
  const neck = 1.07 + 0.43 * u + 0.32 * Math.sin(3.6 * u);
  const flare = openTube ? (3.25 + 0.46 * pleat + 0.62 * Math.cos(10 * a)) * lip : 0.52 * Math.sin(3.12 * u) - 1.16 * lip;
  const pos = add(g.radial(theta, 1.15 + u * 6.4 + 1.65 * u * u, length * u + lip * (0.57 * pleat - 1.4)), g.radial(-a, neck + flare + 0.093 * pleat, 0.0));
  const cream = p.mix([0.91, 0.62, 0.13], p.CREAM, min(1.0, lip * 3.5));
  const col = openTube && u > 0.78 ? cream : p.mix(v.base, v.old ? [0.43, 0.19, 0.091] : v.tip, u * 0.42);
  return g.vertex(pos, mul(col, 0.93 + 0.06 * pleat));
}
// Only the open rims need enough vertices to resolve all five lobes.
function perianth(v, j) {
  const opened = !v.old && (j === 0 || (j === 1 && v.stage === 'alternate'));
  const n = opened ? 20 : 8;
  const rows = opened ? 10 : 6;
  const points = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= n - 1; c++) points.push(tube(v, j, 1.0 - (1.0 - r / rows) ** 1.9, (g.TAU * c) / n, opened));
  return g.grid(rows, n, true, points);
}
function triad(v, poses) {
  const bud = v.stage === 'bud';
  const sheets = g.merge([0, 1, 2].map((j) => {
    const points = [];
    for (let r = 0; r <= 18; r++) for (let c = 0; c <= 12; c++) points.push(bract(v, j, r / 18.0, c / 6.0 - 1.0));
    return g.grid(18, 12, false, points);
  }));
  const tubes = bud ? [] : [p.group('flower', g.merge([0, 1, 2].map((j) => perianth(v, j))), poses)];
  return stages.tag(v.stage, [p.group(bud ? 'bud' : 'flower-bract', sheets, poses), ...tubes], v.variation);
}

function blade(sp, s, stage, t, d) {
  const arc = max(0.0, Math.sin(Math.PI * t));
  const e = Math.abs(d);
  const rib = (1 - e) ** 9.0;
  const vein = (0.5 + 0.5 * Math.cos(g.TAU * (6 * t - 0.59 * e - 0.47 * d * d))) ** 6.0;
  const w = sp.width * (0.004 + 0.52 * arc ** 0.72 * (1.24 - 0.56 * t));
  const x = w * (d + 0.085 * arc * Math.sin(stage * 4 + t * 4));
  const y = sp.blade * (0.097 * arc - 0.18 * t * t) + w * (0.059 * e - 0.14 * d * d + 0.029 * rib - 0.013 * vein + 0.048 * d * Math.sin(6 * t + stage));
  const col = add(mul([0.119, 0.328, 0.15], 0.84 + t * 0.21 + 0.069 * Math.sin(18 * d + 37 * t)), mul([0.24, 0.27, 0.106], rib * 0.61 + 0.41 * vein));
  return ages.point(s, stage, t, e, sp.width, sp.blade, [x, y, t * sp.blade], col);
}
export function foliage(sp, s, leaves) {
  const groups = [];
  ages.NAMES.forEach((kind, i) => {
    const mats = leaves.filter((leaf) => leaf.stage === i).map((leaf) => leaf.m);
    if (mats.length === 0) return;
    const points = [];
    for (let r = 0; r <= 20; r++) for (let c = 0; c <= 12; c++) points.push(blade(sp, s, i, r / 20.0, c / 6.0 - 1.0));
    groups.push(p.group(kind, g.grid(20, 12, false, points), mats));
  });
  return contact.foliage(groups, { length: sp.blade, width: sp.width, solid: false, rows: 20, cols: 13, step: 0.14, flex: true }, sp.batch === true);
}
// Interpolate pigments before applying the normal life-stage tints.
// Geometry, attachment transforms and cream rims are independent of colour.
function pigment(sp, s, tone, paint) {
  const strength = s.palette === 0 ? s.color * 0.01 : 1.0;
  if (tone === 1) return sp;
  return { ...sp, base: p.mix(sp.base, paint.base, strength), tip: p.mix(sp.tip, paint.tip, strength), alt: p.mix(sp.alt, paint.alt, strength) };
}
export function clusters(sp, s, raw, palettes) {
  const sites = bloom.sites(s, raw);
  const out = [];
  palettes.forEach((paint, tone) => {
    if (!(tone > 0)) return;
    for (const phase of stages.NAMES) {
      const mats = sites.filter((site) => site.tone === tone && site.phase === phase).map((site) => site.m);
      if (mats.length === 0) continue;
      for (const part of triad(stages.profile(pigment(sp, s, tone, paint), s, phase), mats))
        out.push(s.palette !== 0 || tone === 1 ? part : { ...part, kind: part.kind + '-' + paint.title });
    }
  });
  return out;
}
