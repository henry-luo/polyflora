// Port of home_flora/succulent_leaf.ls. Each leaf is a solid loft along +Z.
// The upper face cups around the midline, while the rounded underside
// stores water. The same surface locates the teeth.
import * as organic from './variation.js';
import * as contact from './contact.js';
import * as layout from './placement.js';
import * as g from './geometry.js';
import * as p from './petals.js';
import * as ages from './leaf_stages.js';
import * as tr from '../lambda/scene/transform.js';
import { add, sub, mul, max, min, range } from '../lambda/core.js';

const sat = (x) => min(1.0, max(0.0, x));
function section(outline, u) {
  const b = Math.sin(Math.PI * u);
  const t = 1.0 - u;
  if (outline === 'spear') return (0.69 + 0.4 * Math.sin(3.7 * u + 0.3)) * t ** 0.56;
  if (outline === 'sword') return b ** 0.76 * (1.16 - 0.31 * u) + 0.36 * t ** 5.0;
  if (outline === 'point') return (1.23 - 0.55 * u) * b ** 0.87 + 0.44 * t ** 4.0;
  if (outline === 'diamond') return (0.45 + u) * b ** 0.85 + 0.29 * t ** 3.0;
  if (outline === 'scoop') return b ** 0.62 * (0.85 + 0.32 * u) + 0.4 * t ** 4.0;
  if (outline === 'disc') return b ** 0.51 * (0.56 + 0.77 * u) + 0.15 * t ** 4.0;
  if (outline === 'spoon') return b ** 0.49 * (0.29 + 1.18 * u) + 0.21 * t ** 3.0;
  if (outline === 'window') return b ** 0.31 * (0.66 + 0.55 * u) + 0.39 * t ** 3.0;
  return b ** 0.5 * (0.69 + 0.52 * u) + 0.24 * t ** 3.0;
}
function pigment(sp, s, stage, u, x, y, noise) {
  const d = Math.abs(x);
  const edge = d ** 18.0;
  const stripe = Math.sin(u * 75.0 + 1.45 * x * x + 0.4 * Math.sin(x * 13.0));
  const ink = sp.bands ? sat((stripe + noise * 0.61 - 0.46) * 3.5) * (y < 0 ? 0.94 : 0.29)
    : sp.id === 'queen-agave' ? max(edge, sat(1.0 - Math.abs(d - 0.78 + 0.67 * u) * 10.0) * sat((0.81 - u) * 13.0))
    : sp.id === 'panda-plant' ? sat(1.58 * d ** 7.0 + u ** 6.0 - 0.45 + 0.49 * Math.sin(42 * u + 6 * x))
    : sp.id === 'flapjack' ? sat(0.91 * u ** 3.0 + 0.61 * edge)
    : sp.id === 'wax-agave' || sp.profile === 'egg' ? sat(1.5 * u ** 6.0 + 0.27 * edge * u)
    : sp.id === 'aloe-vera' ? max(edge, sat(6 * (noise - 0.36)) * 0.32)
    : sp.profile === 'window' ? sat(4.0 * u - 2.48) * (0.43 + 0.39 * Math.cos(17.0 * x + 2.0 * u))
    : sat(edge * (sp.teeth != null ? 0.7 : 0.52) + u ** 10.0);
  const age = s.leafAge * 0.01;
  const tint = stage === 3 ? [0.74, 0.42, 0.19] : stage === 2 ? [0.67, 0.85, 0.39] : [0.15, 0.39, 0.28];
  const shift = stage === 3 ? 0.32 * age : stage === 2 ? (sp.id === 'tree-aeonium' ? 0.64 : 0.26) : stage === 1 ? 0.16 : 0.0;
  const mature = p.mix(sp.skin, tint, shift * s.leafColor * 0.01);
  const tone = p.mix(mature, sp.rim, ink * (stage === 2 ? 0.65 : 1.0));
  const patch = Math.sin(22 * u + 2 * x + stage) * Math.cos(12 * x + u);
  const shade = 0.64 + 0.25 * Math.sin(2.1 * u) + 0.042 * y + 0.084 * noise + 0.019 * patch;
  return mul(tone, shade);
}
function surface(sp, s, stage, u, a) {
  const x = Math.sin(a), y = Math.cos(a);
  const noise = g.random(33.1 * u + stage * 17.4 + a * 11) - 0.5;
  // Clasping bases narrow inside the crown. Keep full blade width at the rim.
  const tight = ['rosette', 'tree', 'trunk'].includes(sp.habit);
  const crowded = tight ? min(0.8, (sp.width * s.leaves) / (sp.blade * 22))
    : ['pair', 'bush'].includes(sp.habit) ? min(0.48, (sp.depth * s.leaves * s.leafSize * 0.006) / s.height) : 0.0;
  const neck = 1.0 - crowded * (1.0 - u) ** 3.0;
  const w = section(sp.profile, u) * neck + 0.001;
  const plump = ['egg', 'window'].includes(sp.profile);
  const flesh = plump ? w : Math.sin(Math.PI * u) ** 0.54 + 0.42 * (1 - u) ** 4.0;
  const belly = plump ? y : y > 0 ? y * 0.58 : y * 1.28;
  const fold = plump ? 0.006 : sp.profile === 'spear' ? 0.24 : 0.115;
  const lift = sp.bend + (stage === 3 ? -0.079 : stage === 2 ? 0.062 : 0.0) * s.leafAge * 0.01;
  const ridge = sp.bands && y < 0 ? 0.038 * w * sat((Math.sin(u * 75.0 + 1.45 * x * x) - 0.25) * 2.0) : 0.0;
  const z = ['spoon', 'scoop'].includes(sp.profile) && sp.id !== 'panda-plant' ? u + 0.045 * u ** 22.0 : u;
  const arch = sp.profile === 'sword' ? 0.132 * Math.sin(3.75 * u) + 0.053 * x * w * Math.sin(4 * u + stage) : 0.0;
  const bend = sp.blade * (lift * u * u + 0.013 * Math.sin(9 * u + stage) * w + arch);
  // A fleshy oval heel expands inside the stem, then blends into the
  // sculpted blade. Limit its radius by the distance from the shoot axis so
  // opposite pairs and the tightly stacked spiral can still separate.
  const density = min(1.0, (s.leaves * sp.width) / (18.0 * sp.blade));
  const neckRun = tight ? 0.23 + 0.22 * density : sp.habit === 'stone' ? 0.31 : 0.18;
  const flare = min(1.0, u / neckRun);
  const spread = flare * flare * (3.0 - 2.0 * flare);
  const run = sp.blade * (z + 0.004 * (1 - u));
  const room = tight ? (1.0 - 0.67 * density) * min(1.0, 47.0 / s.leaves) : 1.0;
  const clasp = ['ghost-plant', 'moonstones'].includes(sp.id) || sp.habit === 'stone';
  const reach = run * (clasp ? 1.36 : tight ? 0.89 : 0.79) * room;
  const halfWidth = sp.width * (sp.profile === 'sword' ? 0.27 : 0.162);
  const halfDepth = min(sp.depth * 0.22, halfWidth * 0.84);
  const heelX = (reach * halfWidth) / Math.sqrt(reach * reach + halfWidth * halfWidth);
  const rise = reach * (sp.id === 'ghost-plant' ? 0.84 : clasp ? 0.55 : tight ? 0.44 : 0.61);
  const heelY = (rise * halfDepth) / Math.sqrt(rise * rise + halfDepth * halfDepth);
  const pos = [
    (1 - spread) * heelX * x + spread * sp.width * w * (x * 0.5 + 0.045 * Math.sin(4 * u + stage)),
    (1 - spread) * heelY * y + spread * (bend + sp.width * (fold * x * x * w - ridge + 0.029 * w * x * Math.sin(stage + 5 * u)) + sp.depth * 0.5 * flesh * belly * (plump ? 1.0 : neck)),
    run,
  ];
  // Pressure marks and uneven water storage affect the exposed flesh. The
  // planted heel and the root of each spine remain on this same loft.
  const k = organic.key(s) + stage * 41 + (s.variant ?? 0) * 73;
  const phase = Math.sin(k);
  const free = u * u * spread;
  const side = sp.width * free * s.asymmetry * 0.00067 * phase;
  const twist = sp.width * w * x * free * s.deformation * 0.0011 * Math.cos(k);
  const ripple = sp.depth * w * spread * s.irregularity * 0.00053 * Math.sin(14 * u + 5 * x + k);
  const bruise = stage === 3 || (stage === 1 && phase > 0.25)
    ? organic.spot((u - 0.68 - 0.12 * phase) * 8) * organic.spot((x - 0.48 * phase) * 3) * max(0.0, y) * s.imperfections * 0.01 : 0.0;
  const wear = stage === 3 ? s.weathering * 0.0028 * (u ** 6.0 + x ** 10.0) : 0.0;
  const tone = pigment(sp, s, stage, u, x, y, noise);
  const stretch = 1.0 + s.shapeVariation * 0.00086 * spread * Math.cos(k + 2);
  const height = pos[1] + twist + ripple - sp.depth * 0.21 * bruise;
  return g.vertex([pos[0] * stretch + side, height, run], p.mix(tone, [0.53, 0.34, 0.18], min(0.89, wear + bruise)));
}
function leaf(sp, s, stage) {
  const rows = sp.bands ? 74 : 34;
  const cols = sp.bands || sp.spike || sp.profile === 'window' ? 40 : 24;
  const points = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols - 1; j++) {
      const u = 0.5 - 0.499997 * Math.cos((Math.PI * i) / rows);
      points.push(surface(sp, s, stage, u, (g.TAU * j) / cols));
    }
  const skin = g.grid(rows, cols, true, points);
  const blade = sp.fuzz != null ? g.velvet(skin, sp.fuzz, sp.width * 0.035, sp.width * 0.0025) : skin;
  const teeth = [];
  if (sp.teeth != null)
    for (let i = 1; i <= sp.teeth; i++)
      for (const side of [-1.0, 1.0]) {
        const u = i / (sp.teeth + 1.0), q = surface(sp, s, stage, u, side * Math.PI * 0.5).p;
        const a = sp.width * (0.027 + g.random(i) * 0.033) * (1.2 - u * 0.54);
        teeth.push(g.stalk([sub(q, [side * 0.22 * a, 0.0, 0.0]), add(q, [side * 0.63 * a, 0.03 * a, 0.19 * a]), add(q, [side * a, 0.18 * a, 0.99 * a])],
          [0.52 * a, 0.28 * a, 0.012 * a], 5, mul(sp.rim, 0.79), sp.rim));
      }
  const tip = surface(sp, s, stage, 0.993, 0.0).p;
  const spike = sp.spike
    ? [g.stalk([tip, add(tip, [0.0, sp.blade * 0.009, sp.blade * 0.033]), add(tip, [0.0, sp.blade * 0.013, sp.blade * 0.099])],
        [0.046 * sp.width, 0.022 * sp.width, 0.08], 8, [0.32, 0.2, 0.11], [0.095, 0.062, 0.046])]
    : [];
  return g.merge([blade, ...teeth, ...spike]);
}
// The nodes, fork origins and leaf insertions sample the same curve.
export const axis = (shoot, t) => add(p.mix(shoot.lo, shoot.hi, t), mul(shoot.bow, Math.sin(Math.PI * t)));
// Axillary pairs turn by a quarter turn per node. Rosettes spiral from old to young.
function blades(sp, s, shoot) {
  const paired = sp.id !== 'panda-plant' && ['bush', 'pair'].includes(sp.habit);
  const rosette = sp.id !== 'panda-plant' && !paired && sp.habit !== 'stone';
  const n = max(4, Math.trunc(s.leaves * (0.72 + 0.28 * shoot.f)));
  const out = [];
  for (let i = 0; i <= n - 1; i++)
    for (let side = 0; side <= (paired ? 1 : 0); side++) {
      const t = i / (n - 1.0), k = shoot.k + i * 7 + side * 2;
      const stage = i === 0 ? 3 : i === n - 1 ? 2 : ages.phase(k, t);
      const angle = shoot.a + side * Math.PI + i * (paired ? Math.PI * 0.5 : 2.399963) + (rosette || paired ? 0.046 : 0.155) * (g.random(k) - 0.5);
      const incline = layout.rank(sp, s, paired, t, angle, shoot, g.random(k + 1) - 0.5);
      const tilt = sp.profile === 'spear' ? incline * 0.83 - 0.096 : incline;
      const density = rosette || paired ? min(1.0, (sp.width * n * s.leafSize * 0.01) / (sp.blade * (paired ? 6 : 16))) : 0.0;
      const compact = rosette ? 0.091 : sp.id === 'flapjack' ? 0.083 : paired ? 0.051 : 0.0;
      const room = sp.id === 'flapjack' && shoot.f < 1 ? min(1.0, 0.52 + (0.51 * s.spread) / (sp.blade * s.leafSize * 0.01)) : 1.0;
      const size = room * (1 - compact * density) * shoot.f * s.leafSize * 0.01 * (1.0 + s.leafVariation * 0.0027 * (g.random(k + 3) - 0.5)) *
        (1.0 - (rosette ? 0.75 : 0.55) * t ** (sp.id === 'saucer-plant' ? 0.86 : 5.0));
      const origin = axis(shoot, t);
      const fit = rosette && n > 70 ? 0.82 : 1.0;
      const pose = g.pose(origin, angle, tilt, size * (1.0 - density * compact) * (0.94 + 0.1 * g.random(k + 5)) * fit, size * fit, size);
      out.push({ stage, m: pose });
    }
  return out;
}
// Silk joins the solved leaf tips. The spiral has a single blade per root.
const webPose = (groups, item) => {
  for (const group of groups)
    for (const m of group.matrices) if (m[12] === item.m[12] && m[13] === item.m[13] && m[14] === item.m[14]) return m;
  return undefined;
};
export function build(sp, s, shoots) {
  const items = shoots.flatMap((shoot) => blades(sp, s, shoot));
  const groups = [];
  ages.NAMES.forEach((kind, stage) => {
    const poses = items.filter((item) => item.stage === stage).map((item) => item.m);
    const n = !sp.web && poses.length > 5 && organic.active(s) ? 2 : 1;
    if (poses.length === 0) return;
    for (let v = 0; v <= n - 1; v++)
      groups.push({
        kind: organic.variant(kind, v), mesh: leaf(sp, { ...s, variant: v }, stage),
        matrices: poses.filter((m, j) => j % n === v),
        roughness: ['jade', 'elephant-bush', 'jelly-bean', 'window-haworthia'].includes(sp.id) ? 0.39 : 0.63,
      });
  });
  const supports = shoots.map((shoot) => contact.segment(shoot.lo, shoot.hi, sp.width * 0.065 * shoot.f));
  const spec = {
    length: sp.blade, width: sp.width, stems: supports, rows: sp.bands ? 74 : 34, solid: true,
    cols: sp.bands || sp.spike || sp.profile === 'window' ? 40 : 24,
    step: ['rosette', 'tree', 'trunk'].includes(sp.habit) ? 0.107 : 0.167, flex: sp.depth < sp.blade * 0.24 && !sp.web,
  };
  const corrected = contact.foliage(groups, spec, sp.batch === true && !sp.web);
  return [...corrected, ...(sp.web ? [web(sp, s, shoots, corrected)] : [])];
}
export function web(sp, s, shoots, corrected) {
  const silk = shoots.flatMap((shoot) => {
    const leaves = blades(sp, s, shoot);
    const tips = leaves.map((item) => tr.point(webPose(corrected, item), surface(sp, s, item.stage, 0.999, 0.0).p));
    const out = [];
    for (let i = Math.trunc(tips.length / 3); i <= tips.length - 4; i++)
      for (let j = 1; j <= 3; j++) {
        const a = tips[i], b = tips[min(tips.length - 1, i + 2 + j)];
        out.push(g.tube([a, add(p.mix(a, b, 0.29), [0.0, -0.19, 0.0]), add(p.mix(a, b, 0.64), [0.0, -0.32 * g.random(i + j), 0.0]), b], [0.041, 0.012, 0.011, 0.045], 3, [0.81, 0.84, 0.78]));
      }
    return out;
  });
  return p.single('silk', g.merge(silk));
}
