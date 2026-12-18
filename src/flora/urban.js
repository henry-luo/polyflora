// Port of home_flora/urban.ls: herbaceous garden plants. Sample a curved
// shoot once, then insert every petiole and pedicel on the segments of
// that same sweep.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as bloom from './bloom_stage.js';
import * as leaf from '../botany/urban_leaves.js';
import * as flowers from '../botany/urban_bloom.js';
import { add, mul, min, max, range } from '../lambda/core.js';

function axis(sp, s, i) {
  const k = s.seed * 131 + i * 47;
  const angle = i * 2.39996 + 0.35 * g.random(k);
  const trail = ['cascade', 'trail-umbel'].includes(sp.habit);
  const mat = sp.habit === 'mat';
  const basal = ['scape', 'panicle'].includes(sp.habit);
  const radial = i === 0 && !trail ? 0.03 : Math.sqrt((i + 1) / s.stems);
  const spread = radial * s.spread * (0.84 + 0.33 * g.random(k + 4)) * (basal ? 0.52 : 1.0);
  const height = s.height * (1.02 - 0.26 * radial ** 2) * (0.86 + 0.22 * g.random(k + 2));
  const wilt = bloom.season(s) * (mat || trail || basal ? 0.25 : 0.87);
  const pts = range(0, 12).map((j) => {
    const t = j / 12;
    const turn = angle + 0.15 * Math.sin(5 * t + k);
    const r = trail ? t * (1.68 - 0.69 * t) : mat ? t : t * (1.36 - 0.36 * t);
    const y = trail ? 1.28 * s.height + height * t * (1.84 - 2.92 * t) : mat ? height * (0.42 * t + 0.16 * Math.sin(7 * t))
      : height * (t - wilt * 0.31 * t ** 4);
    return g.radial(turn, r * spread + 0.18 * height * wilt * t ** 4, y);
  });
  const thick = max(0.78, min(4.8, height * 0.006 + sp.blade * 0.011));
  return { pts, index: i, k, a: angle, gauge: thick,
    stem: g.stalk(pts, range(0, 12).map((j) => thick * (1 - 0.63 * j / 12)), 7, mul(sp.green, 0.65), p.mix(sp.green, [0.57, 0.36, 0.12], 0.74 * wilt)) };
}
function at(ax, t) {
  const j = min(11, Math.trunc(t * 12));
  return p.mix(ax.pts[j], ax.pts[j + 1], 12 * t - j);
}
const PAIRED = ['creeping-jenny', 'trailing-bacopa', 'catmint', 'penstemon', 'coleus', 'bee-balm', 'lambs-ear', 'lesser-periwinkle', 'alternanthera', 'common-chickweed', 'bugleweed'];
function foliage(sp, s, ax) {
  const basal = ['scape', 'panicle'].includes(sp.habit) || sp.id === 'shepherds-purse';
  const paired = PAIRED.includes(sp.id);
  const runner = ['cascade', 'trail-umbel', 'mat'].includes(sp.habit);
  const limit = sp.habit === 'spire' ? 0.62 : sp.habit === 'umbel' ? 0.59 : 0.94;
  const out = [];
  for (const i of range(0, s.leaves - 1))
    for (const side of paired ? [0, 1] : [0]) {
      const u = (i + 0.4) / s.leaves, k = ax.k + i * 41 + side;
      const t = sp.id === 'bugleweed' ? 0.094 + 0.54 * u : basal ? 0.021 + 0.062 * u : sp.habit === 'trail-umbel' ? 0.06 + 0.92 * Math.sqrt(u) : limit * u;
      const pos = at(ax, t);
      const a = basal ? (i * s.stems + ax.index) * 2.399963
        : ax.a + (runner ? (i % 2 === 0 ? 1.11 : -1.11) : paired ? 1.57 * i : 2.4 * i) + Math.PI * side;
      const tilt = basal ? 0.24 + u * (sp.outline === 'strap' ? 1.36 : 0.77) : (runner ? 0.32 : 0.09) + 0.43 * g.random(k + 7);
      const size = basal || runner ? 1.0 : 1.13 - 0.32 * u;
      const sheath = sp.outline === 'strap', trifoliate = sp.outline === 'clover';
      const joint = basal ? add(pos, g.radial(a, sp.spread * (sheath ? 0.17 : 0.71) * (1.0 - 0.68 * u),
          sp.blade * (sheath ? 0.041 : 0.37) * (0.58 + 0.71 * u)))
        : trifoliate ? add(pos, g.radial(a, sp.blade * (0.36 + 0.31 * u), sp.blade * (0.48 + 0.36 * g.random(k))))
        : paired ? add(pos, g.radial(a, ax.gauge * 0.76 * (1 - 0.63 * t), 0)) : pos;
      const blade = leaf.node(sp, s, joint, a, trifoliate ? 0.04 : tilt, u, k, size);
      out.push(!basal && !trifoliate ? blade
        : { ...blade, petiole: g.stalk([pos, joint], [ax.gauge * 0.61, ax.gauge * 0.36], 5, mul(sp.green, 0.69), sp.green) });
    }
  return out;
}
function sites(sp, s, ax) {
  const cluster = ['umbel', 'trail-umbel'].includes(sp.habit);
  const spike = ['spire', 'scape', 'panicle'].includes(sp.habit);
  const runner = ['cascade', 'mat'].includes(sp.habit);
  return range(0, sp.count - 1).map((i) => {
    const k = ax.k + i * 91, u = (i + 0.5) / sp.count;
    const a = ax.a + 2.39996 * i + 0.31 * g.random(k);
    const t = cluster || i === sp.count - 1 ? 1.0 : spike ? 0.61 + 0.39 * u : runner ? 0.22 + 0.78 * u : 0.59 + 0.41 * u;
    const base = at(ax, t), d = sp.diameter;
    const r = cluster ? 1.31 * Math.sqrt(u) * d
      : sp.habit === 'panicle' ? d * (7.8 - 6.2 * u) : spike ? d * (0.49 + 0.24 * g.random(k))
      : i === sp.count - 1 ? 0.0 : d * 0.84;
    const h = cluster ? d * (1.22 - 0.85 * u) : spike ? 0.48 * d : runner ? 0.33 * sp.blade + 0.43 * d
      : (i === sp.count - 1 ? 0.37 : 1.27) * d;
    const tilt = cluster ? 1.16 * u : ['hosta', 'mondo-grass', 'coral-bells'].includes(sp.id) ? 1.87 - 0.43 * u
      : spike ? 1.12 - 0.4 * u : runner && sp.habit !== 'mat' ? 1.09 : 0.29 + 0.59 * g.random(k + 4);
    return flowers.site(s, base, add(base, g.radial(a, r, h)), a, tilt, u, k);
  });
}
// The lower nodes on a shepherd’s purse raceme carry flat, notched
// triangular silicles while the apex is still in bloom.
function purses(s, axes) {
  const age = bloom.season(s);
  const seed = p.mix([0.46, 0.61, 0.17], [0.59, 0.39, 0.15], age);
  const points = [];
  for (let i = 0; i <= 8; i++)
    for (let j = 0; j <= 9; j++) {
      const u = i / 8, a = j * g.TAU / 10;
      const x = Math.cos(a), r = 0.06 + u - 0.31 * u ** 8;
      points.push(g.vertex([x * r, u - 0.22 * u ** 5 * (1 - Math.abs(x)), 0.13 * r * Math.sin(a)], mul(seed, 0.77 + 0.21 * Math.abs(x))));
    }
  const pod = g.grid(8, 10, true, points);
  return p.group('silicle', pod, axes.flatMap((ax) => range(0, 10).map((i) => {
    const a = i * 2.4 + ax.a;
    return g.pose(at(ax, 0.33 + 0.034 * i), a, -0.89, 5, 13, 5);
  })));
}
export function grow(sp, s) {
  const axes = range(0, s.stems - 1).map((i) => axis(sp, s, i));
  const leaves = axes.flatMap((ax) => foliage(sp, s, ax));
  const heads = flowers.build(sp, s, axes.flatMap((ax) => sites(sp, s, ax)));
  return {
    species: sp.latin, settings: s, heads: heads.heads, diameter: sp.diameter * s.size * 0.01,
    groups: [p.single('stem', g.merge([...axes.map((ax) => ax.stem), ...leaves.filter((q) => q.petiole != null).map((q) => q.petiole), ...heads.stalks])),
      ...leaf.groups(sp, s, leaves), ...(sp.id === 'shepherds-purse' && s.bloomStage == null ? [purses(s, axes)] : []), ...heads.flowers],
  };
}
