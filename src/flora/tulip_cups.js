// Port of flora/tulip_cups.ls. Two offset whorls of three tepals. Peony
// forms continue inward in successively steeper whorls. Distances are in
// the 100 mm flower frame.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as organic from './variation.js';
import { add, mul, max, min, truthy, range } from '../lambda/core.js';

const clamp = (t) => min(1.0, max(0.0, t));
function pigment(v, k, rank, t, x) {
  const d = Math.abs(x);
  const wave = Math.sin(19 * x + 1.75 * t + k) + 0.48 * Math.cos(33 * x + 2 * t);
  const edge = max(t, d * 0.99);
  const pattern = v.pattern;
  const area = pattern === 'green' ? clamp(3.9 - 9 * d - 2.4 * t ** 3 + wave * 0.52) * (1 - t ** 8)
    : pattern === 'flame' && v.shape === 'parrot' ? clamp(3.6 - 5.0 * t + wave * 1.3 + 2.55 * d + 0.74 * Math.cos(7 * x + k))
    : pattern === 'flame' ? clamp(4.3 - 5.5 * t + wave * 0.88 - 2.1 * d * d + 0.72 * Math.cos(7 * x + k))
    : pattern === 'lace' ? clamp(14 * (edge - 0.866 + 0.037 * wave))
    : pattern === 'edge' ? clamp((edge - (v.tiers > 2 ? 0.93 : 0.84)) * 13)
    : pattern === 'ice' && rank < 2 ? 0.97 : 0.0;
  const flesh = p.mix(v.base, v.tip, clamp(t * 1.42 + 0.14 * wave));
  const vein = 0.975 + 0.018 * Math.cos(x * 42 + Math.sin(4 * t) + 0.24 * wave) + 0.02 * Math.cos(x * 8);
  const green = v.stage === 'bud' ? 0.36 + 0.36 * (1 - t) : pattern === 'ice' && rank < 2 ? 0.73 * (1 - t) ** 3 : 0;
  return mul(p.mix(p.mix(flesh, v.ink, area), [0.47, 0.61, 0.19], green), vein);
}
// Model a blade from insertion to rim. Waist, flare and recurvature are
// independent. A reflexed tip travels out and down past the shoulder.
function point(v, rank, a, k, variety, q, x) {
  const bud = v.stage === 'bud', double = v.tiers > 2, parrot = v.shape === 'parrot';
  const fringe = v.shape === 'fringe', lily = v.shape === 'lily', bomb = v.shape === 'bomb';
  const u = rank / (v.tiers - 1.0);
  const aperture = bud ? 0.0 : v.opening;
  const d = Math.abs(x);
  // Shorten the whole outer rib before curving it. Cutting only the height
  // would leave hanging rectangular corners on reflexed petals.
  const cut = parrot ? 0.136 * d ** 3 + 0.072 * (0.5 + 0.5 * Math.sin(22 * x + 1.6 * Math.sin(5 * x + k) + k)) ** 4
    : double ? 0.14 * d ** 3 : lily ? 0.014 * d * d
    : (0.08 + 0.03 * v.point) * d ** 2.5;
  const t = q - cut * q ** 4 * aperture;
  const arc = Math.sin(Math.PI * t);
  const crown = v.shape === 'coronet';
  const rim = t ** 5;
  const wave = Math.sin(11 * x + 6 * t + k) + 0.43 * Math.sin(24 * x - 3 * t + k);
  const roll = v.ripple * wave * (0.39 * d ** 4 * arc + rim * 0.67);
  // Tooth pitch and the split between lobes vary down the exposed margins.
  let extension = 0;
  if (fringe) {
    const depth = double ? 4.7 : v.rimArc < 0.3 ? 6 : 8;
    const pins = (0.5 - 0.5 * Math.cos(31 * Math.PI * x + 0.83 * Math.sin(9 * x + k))) * (0.78 + 0.26 * Math.sin(21 * x + k));
    extension = depth * (rim * pins + d ** 10 * t * (0.53 + 0.43 * Math.cos(21 * Math.PI * t + k)));
  }
  const split = parrot ? 6 * d ** 8 * t * (0.5 + 0.5 * Math.cos(31 * t + k)) ** 3 : 0;
  const depth = double ? 1 - 0.86 * u : 1 - (parrot ? 0.29 : v.shape === 'viridiflora' ? 0.21 : 0.14) * u;
  const height = bomb ? (rank < 2 ? 0.55 : 0.84 + 0.12 * u)
    : double ? 0.68 + 0.32 * u + 0.08 * Math.sin(k) : 1 - 0.07 * u;
  const pinch = lily ? t ** 2.4 : t ** (4.6 - 1.7 * v.point);
  const width = 1.14 * (1.0 - (1.0 - v.rimArc) * pinch) ** (v.shape === 'goblet' ? 0.71 : 1.0) * (1 - 0.013 * split) + 0.003 * extension;
  const scallop = parrot ? (0.075 * Math.sin(15 * t + 2 * x + k) + 0.055 * Math.sin(33 * t + x)) * d ** 4 * t : 0;
  const angle = a + x * width + 0.052 * Math.sin(3 * t + k) + aperture * (v.twist * t * t + scallop + 0.008 * roll);
  const neck = 1 - (1 - t) ** 3.4;
  const waist = t * t * (2.8 - 1.8 * t);
  const curve = v.cup * neck + v.waist * waist + v.flare * t ** (lily ? 4.3 : 3.7);
  const tight = 22.0 * arc ** 0.72 + 1.2 * t;
  const groove = crown ? -14 * t ** 2 * Math.cos(4.9 * x)
    : parrot ? 5.3 * Math.sin(8 * x + 4 * t + k) * t - 2.4 * Math.cos(15 * x) * t
    : v.shape === 'viridiflora' ? 7 * Math.cos(5.2 * x) * t
    : lily ? 3.8 * arc * Math.cos(4 * x) : 1.4 * Math.cos(4 * x) * t;
  const pleat = double ? 3.4 * u * arc * Math.sin(5 * x + t + k) : 0;
  const flare = v.bloomForm === 'Triangular cup' ? 6.2 * Math.cos(x * 4) * t * t
    : bomb && rank >= 2 ? -8 * rim : 0;
  const radius = 1.1 + depth * ((1 - aperture) * tight + aperture * (curve + groove + roll + pleat + flare)) + x * 0.76 * arc;
  const top = v.tall * height * (bud ? 0.82 : 1.0);
  const dip = lily || parrot || double ? 0.0 : 0.041 * v.point;
  const notch = crown ? 7.5 * Math.cos(4.8 * x) * t ** 3 : bomb ? 0.58 * Math.cos(5 * x) * rim : double ? 3.1 * Math.cos(6 * x) * rim : 0;
  const y = top * (t * (0.51 + 0.49 * t) - t ** 3 * d ** 3 * dip * aperture + 0.28 * organic.margin(variety, t, x) * (1 - (lily || bomb ? 0.92 : 0.0) * rim)) +
    aperture * ((lily || bomb ? roll * (1 - 0.89 * rim) : roll) + extension - split - notch - v.turn * t ** 6 * (1 - u)) + 0.25 * u;
  const col = organic.pigment(variety, pigment(v, k, rank, t, x), t, x);
  return g.vertex(g.radial(angle, radius, y), mul(col, 0.82 + 0.16 * neck + 0.042 * Math.sin(2 * k)));
}
// Species tulips have two distinct whorls. In an open star each tepal has
// its own midrib and lateral edges, even at nearly horizontal pitch.
// Profiles give the tip radius, rise, half width, shoulder and return.
function speciesPoint(v, rank, a, k, variety, q, x) {
  const b = rank === 0 ? v.outer : v.inner;
  const form = v.shape;
  const keel = form === 'keel';
  const broad = ['platter', 'tricorn', 'spindle'].includes(form);
  const t = q - q ** 4 * x * x * (broad ? 0.072 : 0.019);
  const arc = Math.sin(Math.PI * t);
  const aperture = v.opening;
  const shoulder = form === 'tricorn' ? Math.sin(4.1 * t) : arc;
  const sweep = form === 'pinwheel' ? 0.55 : form === 'saber' ? -0.24 : 0.05;
  const angle = a + sweep * t * t + 0.026 * Math.sin(4 * t + k);
  const pinch = keel ? (1.41 - 0.71 * t) * arc ** 0.88
    : form === 'ivory' ? arc ** 0.96 * (0.96 + 0.18 * t)
    : broad ? arc ** 0.55 * (0.89 + 0.27 * t)
    : form === 'lance' ? arc ** 0.89 * (1.29 - 0.63 * t)
    : arc ** 0.81 * (0.79 + 0.39 * t);
  const w = (0.014 + pinch) * b[2] * (1 + 0.04 * Math.sin(k + t * 7) + 0.09 * x * arc);
  const roll = keel ? 0.26 * Math.sin(5 * t + k) : form === 'pinwheel' ? 0.73 * t
    : form === 'tricorn' ? 0.48 * Math.sin(8 * t + k) : 0.14 * Math.sin(4 * t + k);
  const fold = keel ? w * (0.8 * Math.abs(x) + 0.27 * Math.sin(5.6 * x) ** 2) * t ** 0.53
    : (form === 'snow' || form === 'spindle' ? 0.59 : 0.31) * x * x * w;
  const vertical = b[1] / (b[0] + b[1]);
  const rib = 0.31 * arc * (1 + Math.cos(11 * x));
  const wave = keel ? -4.0 * arc ** 2 : broad ? 2.1 * Math.sin(8 * t + k) * t : 0.0;
  const r = b[0] * (form === 'lance' || keel ? t ** 2 : t) + b[3] * shoulder + wave - vertical * fold;
  const side = x * w * Math.cos(roll) + 0.43 * wave;
  const up = b[1] * t - b[4] * t ** 3 + (1 - vertical) * fold + x * w * Math.sin(roll) + rib;
  const y = aperture * up + (1 - aperture) * t * max(50, b[1]) + 16 * organic.margin(variety, t, x);
  const pos = add(g.radial(angle, 0.66 + r * aperture + (1 - aperture) * 12 * arc, y + rank * 0.51),
    g.radial(angle + Math.PI / 2, side * (0.39 + 0.61 * aperture), 0));
  const vein = Math.cos(28 * x + 1.4 * Math.sin(4 * t + k));
  const brush = t + 0.16 * x * x + 0.026 * vein;
  const flesh = p.mix(v.base, v.tip, clamp(form === 'ivory' ? 8 * (brush - 0.71) : 2 * t));
  const edge = form === 'spindle' && rank === 0 ? 0.97 * (1 - x ** 8)
    : keel ? clamp(0.62 * x * x + 0.05 * vein)
    : form === 'snow' && rank === 0 ? 0.68 * Math.exp(-14 * x * x)
    : form === 'lance' && rank === 0 ? 0.28 * (1 - x * x) : 0;
  const eye = form === 'saucer' ? clamp(6.8 - 13 * brush + vein) * clamp(t * 9 - 1.5)
    : form === 'ivory' || keel ? 0.0 : clamp(4.6 - 19 * brush);
  const color = mul(p.mix(p.mix(flesh, v.lip, edge), v.ink, eye), 0.966 + 0.031 * vein);
  return g.vertex(pos, organic.pigment(variety, color, t, x));
}
function heart(v) {
  const h = min(36.0, v.tall * 0.41);
  const pollen = v.shape === 'keel' ? [1.0, 0.75, 0.09] : [0.22, 0.08, 0.048];
  const green = [0.74, 0.79, 0.28];
  const points = [];
  for (let i = 0; i <= 13; i++)
    for (let j = 0; j <= 14; j++) {
      const a = (g.TAU * j) / 15, t = i / 13;
      const r = (3.1 + 1.15 * Math.sin(4 * t) + 2.2 * t ** 9) * (1 + 0.19 * Math.cos(3 * a));
      points.push(g.vertex(g.radial(-a, r, t * h), p.mix(green, p.CREAM, t ** 4)));
    }
  return [g.grid(13, 15, true, points),
    ...range(0, 5).flatMap((i) => {
      const a = (g.TAU * i) / 6, end = g.radial(a, 10, h * (0.75 + 0.14 * g.random(v.key + i)));
      const anther = [];
      for (let j = 0; j <= 8; j++)
        for (let k = 0; k <= 7; k++) {
          const t = j / 8;
          anther.push(g.vertex(add(end, g.radial((-k * g.TAU) / 8, 0.08 + 1.63 * Math.sin(Math.PI * t) ** 0.46, (t - 0.25) * h * 0.35)),
            p.mix(pollen, p.GOLD, k % 4 === 0 ? 0.31 : 0.0)));
        }
      return [g.tube([g.radial(a, 2, 0), g.radial(a, 8, 0.31 * h), end], [1.42, 1.05, 0.72], 7, green), g.grid(8, 8, true, anther)];
    })];
}
export function flower(v) {
  if (truthy(v.exotic) && v.stage === 'bud')
    return flower({ ...v, exotic: false, shape: 'goblet', pattern: 'silk', point: 0.7, ripple: 0.48,
      cup: 29, waist: 0, flare: 0, twist: 0.07, turn: 0, rimArc: 0.17, tall: min(76, v.tall + 22) });
  const bud = v.stage === 'bud';
  const rows = bud ? 15 : v.tiers > 2 ? 18 : 24;
  const cols = bud ? 14 : v.shape === 'fringe' ? 64 : v.shape === 'parrot' ? 40 : 24;
  const count = bud ? 2 : v.tiers;
  const petals = [];
  for (let rank = 0; rank <= count - 1; rank++)
    for (let i = 0; i <= 2; i++) {
      const a = (g.TAU * (i + 0.5 * rank)) / 3 + 0.39 + (count > 2 ? 0.43 * rank : 0.046 * Math.sin(rank * 2.7));
      const k = v.key + 37 * rank + 7 * i, variation = organic.petal(v.variation, k, a, v.old);
      const points = [];
      for (let j = 0; j <= rows; j++)
        for (let l = 0; l <= cols; l++)
          points.push(truthy(v.exotic) && !bud ? speciesPoint(v, rank, a, k, variation, j / rows, (2 * l) / cols - 1)
            : point(v, rank, a, k, variation, j / rows, (2 * l) / cols - 1));
      petals.push(g.grid(rows, cols, false, points));
    }
  const rim = v.shape === 'parrot' ? 32 : v.shape === 'fringe' ? 20 : 12;
  const mesh = g.merge([...petals, ...(bud || count > 2 ? [] : heart(v))]);
  return {
    ...mesh, samples: [
      { y: v.shape === 'parrot' ? 18 : v.shape === 'saber' ? 19 : 13, x: rim },
      { y: v.shape === 'parrot' ? 14 : v.shape === 'saber' ? 12 : 9, width: v.shape === 'saber' ? 1.041 : null,
        x: v.shape === 'parrot' ? 23 : v.shape === 'fringe' && count > 2 ? 24 : count > 6 ? 10 : 12 }],
  };
}
