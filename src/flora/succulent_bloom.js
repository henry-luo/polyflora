// Port of home_flora/succulent_bloom.ls. Floral poses are measured at the
// receptacle. A scape carries pendent bells, a branched cyme carries
// stars, and cactus tubes grow from the areoles.
import * as fruit from './fruit.js';
import * as g from './geometry.js';
import * as bloom from './bloom_stage.js';
import * as p from './petals.js';
import { add, sub, mul, max, range } from '../lambda/core.js';

const arching = (sp) => sp.bells != null && sp.teeth == null;
// Overlap five curved panels around the closed bud, narrowing to one point.
function closedBell(sp, pigment) {
  const points = [];
  for (let i = 0; i <= 18; i++)
    for (let j = 0; j <= 10; j++) {
      const u = i / 18.0, v = j / 5.0 - 1.0;
      const r = 0.15 + (7.8 + 10.2 * Math.sin(Math.PI * u) ** 0.68) * (1 - u * u);
      const col = p.mix(pigment, sp.rim, 0.19 + 0.25 * u);
      const shade = 0.96 - 0.15 * v * v + 0.03 * Math.cos(v * 9.0);
      points.push(g.vertex(g.radial(-0.66 * v + 0.31 * u, r * (1.0 - 0.12 * v * v + 0.02 * v), 66 * u), mul(col, shade)));
    }
  const mesh = g.grid(18, 10, false, points);
  return p.group('bud', mesh, range(0, 4).map((j) => g.pose(p.ZERO, (g.TAU * j) / 5)));
}
function corolla(sp, s, stage, poses) {
  const cactus = sp.radius != null;
  const bell = sp.bells != null;
  const bud = stage === 2;
  const old = stage >= 3;
  const aperture = s.opening * 0.01 * (bud ? 0.035 : stage === 1 ? 0.48 : old ? 0.72 : 1.0);
  const pigment = p.mix(sp.flower, old ? [0.56, 0.31, 0.18] : [1.0, 0.82, 0.56], old ? 0.51 : stage * s.color * 0.0012);
  const gold = sp.id === 'sand-dollar' ? [0.79, 0.18, 0.12] : [0.99, 0.67, 0.09];
  const col = bud ? p.mix(pigment, sp.skin, 0.42) : pigment;
  const tip = bell && !bud && sp.id !== 'moonstones' ? [1.0, 0.86, 0.32] : col;
  const base = sp.id === 'sand-dollar' ? gold : bell ? col : p.mix(col, gold, 0.7);
  const lily = sp.tube != null;
  const star = ['sand-dollar', 'bishops-cap', 'monks-hood'].includes(sp.id);
  const spec = {
    tip, base, old,
    point: bell ? 0.31 : lily ? 0.92 : star ? 0.52 : cactus ? 0.65 : 0.87,
    fold: bell ? 0.04 : 0.11,
    flare: bell ? -0.47 : 0.16,
    curl: bell ? -0.21 * aperture : (lily ? -0.085 : 0.12) * aperture,
    frill: cactus ? 0.009 : 0.005,
  };
  const pitch = 1.66 - aperture * (bell ? 0.13 : sp.id === 'claret-cup' ? 0.85 : star ? 1.54 : lily ? 1.16 : 1.37);
  // Epiphytic segments end in a stepped tube with narrow, swept-back tepals.
  const rows = sp.hanging ? [[7, 4, 0, 55, 15, 1.55 - aperture], [6, 4, 19, 56, 16, 1.57 - 0.71 * aperture], [5, 3, 39, 49, 14, 1.57 - 0.44 * aperture]]
    : bell ? [[sp.teeth == null ? 5 : 6, 9, 0, 79, 18, pitch]]
    : lily ? [[12, 5, 0, 59, 14, pitch], [11, 4, 4, 54, 18, pitch + 0.23 * aperture], [10, 4, 6, 48, 16, pitch + 0.46 * aperture]]
    : star ? [[14, 5, 1, 51, 14, pitch], [12, 4, 3, 48, 14, pitch + 0.14 * aperture]]
    : cactus ? [[16, 5, 1, 49, 17, pitch], [13, 4, 3, 44, 17, pitch + 0.27 * aperture], [10, 3, 5, 36, 16, pitch + 0.48 * aperture]]
    : [[5, 3, 1, 49, 23, pitch]];
  const tag = ['flower', 'flower-half', 'bud', 'flower-fading', 'flower-withered'][stage];
  const petals = bud && arching(sp) ? closedBell(sp, pigment) : p.ring(tag, spec, rows, s.seed + stage);
  // Fleshy sepals wrap the stalk/bell junction, including unopened tips.
  const calyx = arching(sp)
    ? [p.ring('calyx-' + tag, { base: mul(sp.skin, 0.74), tip: p.mix(sp.skin, sp.rim, 0.27), point: 0.8, flare: -0.44, fold: 0.05, curl: 0.27 },
        [[5, 4, -5, bud ? 36 : 32, 14, 1.04]], s.seed + 11)]
    : [];
  const basepart = p.bead('receptacle-' + tag, arching(sp) ? sp.skin : bell ? col : star ? base : sp.skin, bell ? 11 : 9, star ? 6 : 10, 2);
  const inside = bud ? [] : bell ? [p.bead('throat-' + tag, col, 8.5, 36, 36)]
    : p.stamens(cactus ? 48 : 10, 9, cactus ? 23 : 12, 5, p.GOLD, s.seed).map((group) => ({ ...group, kind: group.kind + '-' + tag }));
  const core = !cactus || bud ? []
    : [p.bead('style-' + tag, [0.86, 0.86, 0.48], 1.9, 16, 18), p.ring('stigma-' + tag, { base: p.CREAM, tip: [0.78, 0.9, 0.36] }, [[7, 0.5, 32, 6, 2.4, 0.82]], s.seed)];
  return p.place([old && s.bloomStage != null ? bloom.dry(petals, bloom.depth(s, stage === 4 ? 'withered' : 'fading')) : petals,
    basepart, ...calyx, ...inside, ...core], poses);
}
export function groups(sp, s, items) {
  const names = ['open', 'half', 'bud', 'fading', 'withered'];
  const phases = bloom.sequence(s, items.map((item) => names[item.stage]));
  const out = [...fruit.groups(s, items.filter((item, j) => phases[j] === 'fruit').map((item) => item.m))];
  names.forEach((stage, i) => {
    const poses = items.filter((item, j) => phases[j] === stage).map((item) => item.m);
    if (poses.length > 0) out.push(...corolla(sp, s, i, poses));
  });
  return out;
}
const stageAt = (t) => (t > 0.84 ? 2 : t > 0.61 ? 1 : t < 0.11 ? 3 : 0);
// Echeveria and Pachyphytum carry a nodding spray. The growing tip
// continues the stalk itself, with only lateral bells on short pedicels.
function arch(sp, s, shoot, a) {
  const span = sp.blade * 2.82;
  const size = s.size * 0.2;
  const laterals = sp.bells - 1;
  const stem = p.mix(sp.skin, [0.77, 0.38, 0.31], 0.68);
  const heel = add(shoot.hi, g.radial(a, 0.15 * span, 0.55 * span));
  const rise = add(heel, mul(sub(heel, shoot.hi), 0.53));
  const end = add(shoot.hi, g.radial(a, 0.64 * span, 0.74 * span));
  const tilt = 1.94 + 0.09 * Math.sin(shoot.k + 2);
  const tangent = g.radial(a, Math.sin(tilt), Math.cos(tilt));
  const handle = sub(end, mul(tangent, 0.21 * span));
  // Subdivide between nodes. Sample the exact same curve for branch roots.
  const steps = 4 * laterals;
  const path = [
    ...range(0, 4).map((i) => p.mix(shoot.hi, heel, i / 5.0)),
    ...range(0, steps).map((i) => g.cubic(heel, rise, handle, end, i / steps)),
    add(end, mul(tangent, 0.52)),
  ];
  const radii = range(0, steps + 6).map((i) => 1.84 - (1.17 * i) / (steps + 6));
  const axis = g.stalk(path, radii, 10, sp.skin, stem);
  const sides = range(0, laterals - 1).map((i) => {
    const t = i / laterals, k = shoot.k + 31 * i;
    const root = path[5 + 4 * i];
    const yaw = a + (i % 2 === 0 ? 1 : -1) * (1.18 - 0.58 * t + 0.23 * g.random(k));
    const pitch = 2.92 - 0.75 * t * t - 0.16 * g.random(k + 1);
    const dir = g.radial(yaw, Math.sin(pitch), Math.cos(pitch));
    const pos = add(root, g.radial(yaw, size * (0.43 - 0.15 * t), size * (0.04 - 0.19 * t)));
    return { m: p.scaled(pos, yaw, -pitch, size * 0.01 * (1.0 - 0.32 * t * t)), stage: stageAt(t), twig: g.pedicel(root, pos, dir, 0.93 - 0.24 * t, stem, 9, 0.08) };
  });
  const terminal = { m: p.scaled(end, a, -tilt, size * 0.0068), stage: 2 };
  return { items: [...sides, terminal], stem: g.merge([axis, ...sides.map((item) => item.twig)]) };
}
function upright(sp, s, shoot, a) {
  const bell = sp.bells != null;
  const aloe = sp.teeth != null;
  const n = bell ? sp.bells : 12;
  const span = sp.blade * (aloe ? (sp.id === 'aloe-vera' ? 2.06 : 4.3) : 1.05);
  const size = (aloe ? 31.0 : sp.habit === 'stone' ? 9.0 : 13.0) * s.size * 0.01;
  const stem = [0.5, 0.61, 0.28];
  const path = range(0, n + 4).map((i) => {
    const f = i < 5 ? (0.68 * i) / 5 : 0.68 + (0.32 * (i - 5)) / (n - 1.0);
    const t = max(0.0, (f - 0.68) / 0.32);
    return add(shoot.hi, g.radial(a, span * (aloe ? 0.11 * f : 0.0), span * (f - (aloe ? 0.0 : 0.085) * t * t)));
  });
  const r = aloe ? 4.3 : 0.86;
  const items = range(0, n - 1).map((i) => {
    const f = i / (n - 1.0), k = shoot.k + i * 31;
    const yaw = a + i * 2.39996;
    const t = bell ? f : g.random(k);
    const stage = stageAt(t);
    const tilt = bell ? 2.75 - 2.63 * t * t : 0.83 * (1 - f);
    const dir = g.radial(yaw, Math.sin(tilt), Math.cos(tilt));
    const pos = add(path[i + 5], g.radial(yaw, size * (bell ? 0.46 : 1.7 * Math.sqrt(1.04 - f)), size * (bell ? 0.33 * t : 0.88 + f * 0.47)));
    return { m: p.scaled(pos, yaw, -tilt, size * 0.01 * (1.0 - 0.32 * t * t)), stage, twig: g.pedicel(path[i + 5], pos, dir, r * 0.44, stem, 5) };
  });
  return {
    items,
    stem: g.merge([g.stalk(path, range(0, n + 4).map((i) => r * (1.12 - (0.88 * i) / (n + 4))), 8, sp.skin, stem), ...items.map((item) => item.twig)]),
  };
}
export function sprays(sp, s, primary) {
  const stems = [];
  primary.forEach((shoot, i) => {
    const a = 1.6 + 0.34 * Math.sin(shoot.k);
    if (i === 0 || (sp.bells == null && i % 3 === 2)) stems.push(arching(sp) ? arch(sp, s, shoot, a) : upright(sp, s, shoot, a));
  });
  return [p.single('scape', g.merge(stems.map((item) => item.stem))), ...groups(sp, s, stems.flatMap((item) => item.items))];
}
