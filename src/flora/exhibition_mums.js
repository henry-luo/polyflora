// Port of flora/exhibition_mums.ls. Each ray is a floret rooted in the
// receptacle. Spiral placement moves from the outer skirt towards the
// centre, where later rays are shorter.
import * as p from './petals.js';
import * as g from './geometry.js';
import * as organic from './variation.js';
import { add, mul, max, min, truthy, range } from '../lambda/core.js';

// Sweep the tube perpendicular to the centreline even when it points
// straight down. Reserve the last part of the grid for the actual hook.
function filament(v, j) {
  const k = v.key + 53 * j, u = (j + 0.5) / v.rays;
  const offset = organic.signed(k + 3);
  const a = j * 2.399963 + 0.11 * organic.signed(k);
  const fall = v.bloomForm === 'Waterfall spider';
  const coil = v.bloomForm === 'Coiled spider';
  const star = v.bloomForm === 'Starburst spider';
  const skirt = fall || coil;
  const n = coil ? 32 : 24;
  const spread = Math.sqrt(1 - u);
  const root = 10 * spread;
  const reach = skirt ? 44 * spread : star ? 49 * (1 - u) ** 0.36 : 53 * (1 - u) ** 0.8;
  const height = fall ? v.loft * u - 48 * (1 - u) ** 1.2
    : coil ? v.loft * u - 31 * (1 - u) ** 2
    : star ? v.loft * (1.61 * u - 0.61) : v.loft * u ** 2 - 9 * (1 - u);
  const turn = skirt ? 0.08 * offset : star ? 0.18 * offset : -0.57 + 0.15 * offset;
  const sweep = coil ? 6.1 : fall ? 2.43 : star ? 3.8 : 2.76;
  const size = v.curl * (0.87 + 0.25 * offset);
  const line = range(0, n).map((i) => {
    const q = i / n;
    const finish = coil ? 0.57 : 0.74;
    const t = min(1.0, q / finish), end = max(0.0, (q - finish) / (1 - finish));
    const theta = end * sweep, arc = Math.sin(Math.PI * t);
    const tip = size * Math.sin(theta), hook = size * (1 - Math.cos(theta));
    const az = a + turn * t * t;
    const run = root + (reach - root) * (skirt ? Math.sin(1.62 * t) : t) +
      (skirt ? 6 * arc : 0) + t * 5 * offset + (skirt ? 4 * end : tip);
    const y = 6 + 3 * u + t * height + (skirt ? 23 : 6) * arc + t * offset * 6 + (skirt ? -tip : hook);
    const r = max(0.42, run);
    return add(g.radial(az, r * (0.22 + 0.78 * v.opening), y + 0.71 * r * (1 - v.opening)),
      g.radial(az + Math.PI / 2, skirt ? hook * (offset > 0 ? 1 : -1) : 2 * offset * end, 0));
  });
  const radii = range(0, n).map((i) => v.rayWidth * (0.84 + 0.12 * offset) * (1 - 0.24 * u) * (1 - 0.35 * (i / n) ** 4));
  return g.stalk(line, radii, 8, v.base, v.tip);
}

// A floret consists of a trajectory from the disc and a folded cross
// section. Shape both independently, so a tubular ray can unroll into a
// spoon, curl at the end or remain closed along its entire length.
function ray(v, j) {
  const u = (j + 0.5) / v.rays, k = v.key + 53 * j;
  const a = j * 2.399963 + 0.11 * organic.signed(k);
  const form = v.bloomForm;
  const cascade = v.shape === 'cascade';
  const incurve = v.shape === 'incurve' || cascade;
  const pom = v.shape === 'pompon';
  const spiral = incurve || pom;
  const spoon = v.shape === 'spoon';
  const oval = form === 'Oval spoon';
  const brush = v.shape === 'brush';
  const tube = spoon || brush || v.shape === 'quill';
  const flat = form === 'Weeping daisy' || v.shape === 'anemone';
  const drape = v.shape === 'reflex' || flat;
  const pointed = ['Pointed double', 'Thread reflex'].includes(form);
  const folded = form === 'Folded incurve';
  const ribbon = form === 'Ribbon cascade';
  const lowDome = form === 'Open incurve';
  const spread = v.disk > 0 ? 1.0 - 0.26 * u : Math.sqrt(1 - u);
  const variation = organic.petal(v.variation, k, a, false);
  const offset = organic.signed(k + 3);
  const root = v.disk > 0 ? v.disk * (0.84 + 0.05 * offset) : 10 * spread;
  const polar = (pom ? 0.43 : lowDome ? 1.31 : 0.77) * (1 - u) + 3.10 * u;
  const reach = spiral ? 46 * Math.sin(polar)
    : brush ? 22 * spread
    : drape ? (v.disk > 0 ? 45 : 39) * spread
    : tube && !spoon ? 51 * (1 - u) ** 0.38 : 52 * spread;
  const lift = spiral ? v.loft * (0.39 - 0.53 * Math.cos(polar))
    : brush ? v.loft * (0.78 + 0.21 * u)
    : v.disk > 0 ? v.loft * (0.27 + 0.73 * u)
    : v.loft * u ** 0.74;
  const drop = ribbon ? 44 : cascade ? 24 : drape ? v.bend * (flat ? 22 : 23) : pointed ? 9 : 0;
  const w = v.rayWidth * (0.94 + 0.14 * offset) * (spiral || v.disk === 0 ? 1 - 0.28 * u : 1.0);
  const steps = spiral ? 26 : 18;
  const cols = tube || spiral ? 8 : 6;
  const color = p.mix(v.tip, v.ink, form === 'Boat double' ? u ** 3 : 0.0);
  const turn = brush ? 0.16 * offset
    : ribbon ? 0.38 : cascade ? -0.31 : drape ? 0.21 * offset : pom ? 0.13 : 0.072 * offset;
  const sign = offset > 0 ? 1 : -1;
  const points = [];
  for (let i = 0; i <= steps; i++)
    for (let b = 0; b <= cols; b++) {
      const x = (b * 2) / cols - 1.0, q = i / steps;
      const t = q - (tube && !spoon ? 0.0 : ribbon || folded ? 0.028 * x * x * q ** 6 : 0.072 * x * x * q ** 5);
      const arc = Math.sin(Math.PI * t);
      const paddle = spoon ? 1.0 / (1 + Math.exp(-48 * (t - (oval ? 0.64 : 0.82)))) : 0.0;
      const bend = tube ? 2.78 - (oval ? 2.02 : 1.65) * paddle
        : pom ? 2.17 : folded ? 1.04 + 0.98 * t : ribbon ? 0.77
        : lowDome ? 0.94 : incurve ? 1.64 : pointed ? 1.18
        : form === 'Boat double' ? 1.71 : 0.89;
      const width = w * (spoon ? (0.22 + 0.8 * paddle) * (1 - 0.91 * q ** (oval ? 15 : 31))
        : brush ? 1.08 - 0.94 * q ** 6
        : tube ? (0.85 + 0.23 * arc) * (form === 'Spiked quill' ? 1 - 0.84 * q ** 8 : 1.0)
        : pom ? 0.06 + t ** 0.7 * (1.14 - 0.23 * q ** 13)
        : folded || ribbon ? 0.12 + t ** 0.61 * (1.2 - 0.42 * q ** 12)
        : lowDome ? 0.05 + 1.2 * arc ** 0.51 * (1 + 0.19 * Math.sin(10 * t + k))
        : incurve ? 0.08 + t ** 0.46 * (1.44 - 0.48 * t ** 5) * (1 - 0.76 * q ** 16)
        : pointed ? 0.04 + arc ** 0.66 * (1.03 + 0.18 * t)
        : 0.05 + arc ** 0.41 * (0.79 + 0.55 * t) * (1 - 0.45 * q ** 13));
      const lateral = width * Math.sin(x * bend);
      const fold = width * (1 - Math.cos(x * bend)) * (tube ? 0.83 : 0.95);
      // The outer skirt falls below the receptacle while the youngest
      // florets still face up. An incurved floret returns toward the axis.
      const sag = drop * (1 - u) ** (ribbon ? 5 : flat ? 1.38 : 2);
      const roll = v.curl * (spiral ? 0.63 : 1.0) * (1 + 0.21 * offset);
      const curl = t ** 4;
      const phi = (cascade ? 4.65 : folded ? 5.3 : spiral ? 3.76 : 2.4) * curl;
      const hook = roll * (1 - Math.cos(phi));
      const flex = organic.margin(variation, t, x);
      const bow = drape ? (flat ? 5 : 14) * spread : spiral ? (pom ? 2 : lowDome ? 0 : 6) : 0;
      const run = root + (reach - root) * (spiral ? Math.sin(1.62 * t) : drape ? Math.sin(1.44 * t) : t) + bow * arc -
        hook * min(1.0, reach / 12) + (incurve ? -0.79 * fold : pom ? 0.64 * fold : 0);
      const y = 6 + 4 * u + t * lift - sag * t ** 2.1 + roll * Math.sin(phi) +
        (spiral ? -2 * arc - 0.18 * fold : drape ? 14 * arc * spread + fold : brush ? fold : 4 * v.bend * arc + fold);
      const r = max(0.52, run + flex * 18 + offset * t * (drape || lowDome || folded ? 6 : cascade ? 4 : 1.6));
      const angle = a + turn * t * t + (pom ? 0.0 : 0.022 * Math.sin(7 * t + k) * arc);
      const twist = ribbon ? 1.29 * Math.sin(3 * t + 0.5) + 0.54 * offset * t : folded || cascade ? sign * 1.05 * t : lowDome ? 0.87 * Math.sin(5 * t + offset)
        : spoon ? 0.73 * offset * t * t : pointed || drape ? 0.9 * offset * t : 0;
      const pos = add(g.radial(angle, r * (0.22 + 0.78 * v.opening), y + (folded || cascade || drape ? 7.2 : 3.6) * offset * t + (1 - v.opening) * 0.71 * r + lateral * Math.sin(twist)),
        g.radial(angle + Math.PI / 2, lateral * Math.cos(twist), 0));
      const tone = ribbon ? t ** 4 * (0.68 + 0.3 * offset) : spoon ? paddle : spiral ? t ** (cascade ? 3.2 : 1.65) : brush ? min(1.0, t * 3.7) : min(1.0, 1.32 * t);
      const pigment = p.mix(v.base, color, tone);
      const ridge = (incurve ? 0.96 + 0.067 * Math.cos(8 * x) : 0.934) + 0.036 * Math.cos(10 * x + t) + 0.036 * offset + 0.029 * x * x;
      const edge = p.mix(pigment, v.ink, v.disk > 0 ? 0.0 : ribbon ? 0.28 * x * x : 0.42 * x * x);
      points.push(g.vertex(pos, organic.pigment(variation, mul(edge, ridge), t, x)));
    }
  return g.grid(steps, cols, false, points);
}
// Individual tubular disc florets on a domed cushion. Each rim has five
// alternating crests. Double forms obscure the disc with inner rays.
function centre(v) {
  const n = v.shape === 'anemone' ? 176 : v.shape === 'pin' ? 114 : 72;
  return range(0, n - 1).map((j) => {
    const a = j * 2.399963, u = Math.sqrt((j + 0.5) / n);
    const h = (['anemone', 'pin'].includes(v.shape) ? 31.0 : 11.0) * (1 - 0.73 * u * u);
    const r = v.disk / Math.sqrt(n), pos = g.radial(a, u * v.disk, 9 + h * 0.71);
    const points = [];
    for (let i = 0; i <= 4; i++)
      for (let b = 0; b <= 9; b++) {
        const t = i / 4;
        const radius = r * (v.shape === 'pin' ? 0.65 + 0.48 * t : 0.52 + 0.65 * t * t);
        const pigment = v.shape === 'pin' ? p.mix([0.8, 0.83, 0.42], v.tip, 0.44 + 0.55 * t)
          : p.mix([0.78, 0.37, 0.016], v.ink, 0.96 * t + 0.038 * Math.sin(a));
        points.push(g.vertex(add(pos, g.radial((-b * g.TAU) / 10, radius,
          -h * 0.89 * (1 - t) + t * (v.shape === 'pin' ? 4.7 + 2.2 * Math.sin(a) + 3.7 * (b % 2) : 1 + 0.9 * (b % 2)))), pigment));
      }
    return g.grid(4, 10, true, points);
  });
}
function cup(v, bud) {
  const r = bud ? 19.0 : max(14.0, v.disk);
  const points = [];
  for (let i = 0; i <= 12; i++)
    for (let j = 0; j <= 27; j++) {
      const t = i / 12, a = (-j * g.TAU) / 28;
      const w = (0.52 + r * Math.sin(Math.PI * t) ** 0.57) * (0.96 + 0.07 * (j % 2));
      const h = bud ? 32 : 13;
      const rgb = p.mix(v.green, bud ? v.tip : v.base, t ** (bud ? 3 : 2));
      points.push(g.vertex(g.radial(a + t * 0.15, w, h * t), mul(rgb, 0.86 + 0.13 * (j % 2))));
    }
  return g.grid(12, 28, true, points);
}
// Inscribed chords through a curved floret lose projected area. Restore
// width around each section's own centre without moving the head or stem.
// Tubes with narrow hooks lose more of their curve than flat ligules.
const breadth = (v) =>
  v.shape === 'brush' ? 1.36
    : v.bloomForm === 'Waterfall spider' ? 1.35
    : v.bloomForm === 'Starburst spider' ? 1.66
    : v.bloomForm === 'Coiled spider' ? 1.54
    : v.bloomForm === 'Swept quill' ? 1.6
    : v.shape === 'quill' ? 1.15
    : v.shape === 'spoon' ? 1.42
    : v.shape === 'cascade' ? 1.31
    : ['incurve', 'pompon'].includes(v.shape) ? 1.24
    : 1.19;
// Exhibition rays with split ends, asymmetric ligules and recurved spoons.
// A spiral sets the insertion order. The angle of the initial tube changes
// continuously from the oldest to the youngest florets.
function exhibitionRay(v, j) {
  const f = v.shape, u = (j + 0.5) / v.rays, k = v.key + 37 * j;
  const sign = organic.signed(k + 15);
  const angle = j * 2.399963 + 0.072 * sign;
  const split = f === 'trumpet' || f === 'plume' || f === 'torch';
  const hair = f === 'thistle', pin = f === 'pin', canoe = f === 'canoe';
  const ribbon = f === 'roll', stick = f === 'match', whirl = f === 'whirl';
  const spoon = stick || whirl;
  const wire = f === 'whisker';
  const disc = v.disk > 0;
  const height = pin ? 0.0 : canoe ? 0.13 + 1.16 * u : whirl ? 0.1 + 0.37 * u
    : stick ? -0.19 + 1.37 * u : ribbon ? -0.77 + 0.97 * u
    : hair ? -0.5 + 1.89 * u : f === 'plume' ? -0.15 + 1.58 * u
    : f === 'torch' ? -0.33 + 1.86 * u : -0.74 + 2.25 * u;
  const pitch = height + (hair ? 0.38 : canoe ? 0.05 : 0.11) * sign + 1.18 * (1 - v.opening);
  const axis = Math.cos(pitch), rise = Math.sin(pitch);
  const root = disc ? 0.88 * v.disk : 9 * Math.sqrt(1 - u);
  const length = (pin ? 24 : canoe ? 33 - 8 * u : whirl ? 37 : stick ? 39 - 7 * u
    : ribbon ? 41 - 10 * u : hair ? 36 - 8 * u : wire ? 46 - 3 * u
    : f === 'torch' ? 46 - 22 * u : 41 - 6 * u) * (1 + (hair || pin ? 0.23 : 0.1) * sign);
  const curl = ribbon ? 5.48 + sign * 0.44 : wire ? 3.23 : f === 'trumpet' ? 1.84 : 0;
  const bend = ribbon ? 6.2 : wire ? 2.3 : 1.72;
  const kappa = ribbon ? 0.58 : wire ? 0.82 : f === 'trumpet' ? 0.89 : 1.0;
  const spiral = whirl ? 0.97 : hair ? 0.7 * sign : canoe ? 0.17
    : ribbon ? sign * 0.21 : f === 'torch' ? 0.25 + 0.29 * sign : 0.08 * sign;
  const rows = ribbon ? 28 : wire || split ? 24 : 18;
  const cols = split ? 14 : pin ? 8 : 10;
  const width = v.rayWidth * (1 + 0.13 * sign);
  const points = [];
  for (let i = 0; i <= rows; i++)
    for (let b = 0; b <= cols; b++) {
      const x = (b * 2) / cols - 1, q = i / rows;
      const notch = f === 'plume' ? (0.11 + 0.05 * sign) * (0.5 + 0.5 * Math.cos(4 * Math.PI * x)) ** 2
        : f === 'torch' ? 0.14 * organic.spot(x * 3)
        : f === 'trumpet' ? 0.06 * (0.5 + 0.5 * Math.cos(3 * Math.PI * x)) ** 2
        : spoon || canoe || ribbon ? 0.05 * x * x : 0;
      const t = q - notch * q ** 8, arc = Math.sin(Math.PI * t);
      const straight = min(1.0, t / kappa);
      const end = curl === 0 ? 0.0 : max(0.0, t - kappa) / (1.0 - kappa);
      const phi = end * curl, hook = bend * (1 - Math.cos(phi));
      const run = length * straight + bend * Math.sin(phi);
      const back = ribbon ? 11 * Math.sin(Math.PI * straight) - 7 * straight ** 3 : hair ? 6.8 * Math.sin(7 * t + k) * arc
        : whirl ? 8 * arc : wire ? 2 * arc : canoe ? -5 * arc
        : stick ? -4 * arc : 3.6 * Math.sin(5 * t + k) * arc;
      const radius = root + run * axis - back * rise;
      const y = 7.7 + 3 * u + run * rise + back * axis;
      const a = angle + spiral * t * t + (hair ? 0.34 * Math.sin(6 * t + k) * arc : 0);
      const flare = 1 / (1 + Math.exp((spoon ? 49 : 28) * ((whirl ? 0.69 : 0.79) - t)));
      const roll = ribbon ? 0.74 + 1.52 * (1 - t) : hair ? 0.44 + 0.78 * t : canoe ? 1.34
        : f === 'plume' ? 2.2 - 1.42 * t : split || spoon ? 2.95 - 1.78 * flare : 2.95;
      const size = width * (ribbon ? 0.28 + arc ** 0.51 * 0.37
        : canoe ? 0.05 + arc ** 0.7 * (0.68 + 0.46 * t)
        : hair ? (0.18 + arc ** 0.9) * (1.15 - 0.88 * t)
        : spoon ? (0.16 + 0.87 * flare) * (1 - 0.89 * q ** 15)
        : f === 'trumpet' ? 0.53 + 0.88 * flare
        : f === 'plume' ? 0.36 + 0.74 * t
        : f === 'torch' ? 0.44 + 0.32 * arc + 0.23 * flare : 0.72 + 0.18 * arc);
      const left = Math.sin(roll * x) * size, fold = (0.67 - Math.cos(roll * x)) * size;
      const spin = ribbon ? 1.24 * sign * t : hair ? 5.31 * t * sign
        : canoe ? -0.39 * t : spoon ? 0.74 * sign * t : split ? 1.97 * t * sign : 0.0;
      // A rolled ligule turns sideways as it loops back on itself.
      const cant = ribbon ? sign * 1.48 : wire ? sign * 1.63 : 0.0;
      const side = left * Math.cos(spin) + fold * Math.sin(spin) + hook * Math.sin(cant);
      const lift = (fold * Math.cos(spin) - left * Math.sin(spin)) * Math.cos(phi) + hook * Math.cos(cant);
      const pos = add(g.radial(a, radius - lift * rise, y + lift * axis), g.radial(a + Math.PI / 2, side, 0));
      const dye = stick ? flare : ribbon ? t * t : pin ? 0.31 * t ** 5 : hair ? 0.54 + 0.39 * Math.sin(4 * t + k) : t;
      const rgb = p.mix(v.base, pin ? v.lip : v.tip, dye);
      const edge = canoe ? Math.abs(x) ** 9 : f === 'torch' ? 0.46 * t ** 4 : 0.053 * x * x;
      points.push(g.vertex(pos, mul(p.mix(rgb, v.lip, edge), 0.949 + 0.031 * sign + 0.02 * Math.cos(11 * x))));
    }
  return g.grid(rows, cols, false, points);
}
function exhibition(v) {
  const f = v.shape;
  const mesh = g.merge([cup(v, false), ...range(0, v.rays - 1).map((i) => exhibitionRay(v, i)),
    ...(v.disk > 0 ? centre(v) : [])]);
  const game = f === 'whisker' ? { y: 21, x: 10 } : f === 'roll' ? { y: 20, x: 8 } : f === 'plume' ? { y: 16, x: 12 } : { y: 15, x: 8 };
  const mobile = f === 'match' ? { y: 7, x: 5, width: 1.11 } : ['pin', 'canoe'].includes(f) ? { y: 5, x: 4 }
    : f === 'whirl' ? { y: 7, x: 5 } : f === 'roll' ? { y: 9, x: 4, width: 1.16 }
    : f === 'whisker' ? { y: 8, x: 4, width: 1.15 } : f === 'thistle' ? { y: 8, x: 4 }
    : f === 'plume' ? { y: 6, x: 5 } : f === 'trumpet' ? { y: 6, x: 5, width: 1.19 } : { y: 6, x: 4 };
  return { ...mesh, samples: [game, mobile] };
}
export function flower(v) {
  if (truthy(v.exotic) && v.stage !== 'bud') return exhibition(v);
  const bud = v.stage === 'bud';
  const swept = v.shape === 'spider' || v.bloomForm === 'Swept quill';
  const parts = bud ? [cup(v, true)]
    : [cup(v, false), ...range(0, v.rays - 1).map((i) => (swept ? filament(v, i) : ray(v, i))),
      ...(v.disk > 0 ? centre(v) : [])];
  const mobile = swept ? { y: v.bloomForm === 'Coiled spider' ? 8 : v.bloomForm === 'Starburst spider' ? 7 : 6, x: 4 }
    : v.bloomForm === 'Fluted spoon' ? { y: 6, x: 3 } : v.shape === 'quill' ? { y: 5, x: 4 }
    : v.shape === 'brush' ? { y: 4, x: 3 } : v.stems === 3 ? { y: 4, x: 2 } : v.disk > 0 ? { y: 5, x: 3 } : { y: 6, x: 3 };
  const game = swept ? { y: 21, x: 8 } : v.shape === 'brush' ? { y: 12, x: 8 }
    : v.bloomForm === 'Open incurve' ? { y: 18, x: 8 } : { y: 12, x: 6 };
  const mesh = g.merge(parts);
  return { ...mesh, samples: [game, { ...mobile, width: breadth(v) }] };
}
