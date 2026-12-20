// Port of flora/species_orchids.ls. Flower coordinates are millimetres in a
// 100 mm reference frame. +Y faces the pollinator and -Z is dorsal. Each
// blade has its own midrib, cross section and twist, including the two
// halves of a fan.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as organic from './variation.js';
import * as bloom from './bloom_stage.js';
import { add, mul, max, min, range } from '../lambda/core.js';

const clamp = (x) => min(1.0, max(0.0, x));
function colour(v, part, t, x, k) {
  const f = v.shape;
  const stripe = Math.cos(22 * x + 0.54 * Math.sin(8 * t + k));
  const vein = 0.974 + 0.022 * stripe;
  const dots = Math.sin(21 * x + 3 * Math.cos(17 * t)) * Math.cos(31 * t + x);
  const field = part === 'lip' ? v.lip : part === 'wing' && f === 'antler' ? [0.76, 0.84, 0.27] : v.tip;
  const body = p.mix(v.base, field, clamp(t * 2.2 + 0.31 * x * x));
  const ink = ['outrigger', 'streamer', 'moustache'].includes(f) && part !== 'lip'
    ? (part === 'wing' && f !== 'moustache' ? clamp(0.14 + dots * 2.0 + 0.41 * t) : clamp(1.4 * stripe - 0.46 + 0.34 * t))
    : f === 'chimaera' && part !== 'lip' ? clamp(0.02 + dots + 0.42 * x * x + 0.56 * t * t)
    : f === 'contorted' ? clamp(dots + 1.18 - 1.34 * t + 0.27 * stripe)
    : f === 'antenna' ? (part === 'lip' ? clamp(1.6 * x * x + t ** 7 - 0.47) : clamp(0.58 + dots + 0.6 * t))
    : part === 'lip' && ['antler', 'tress'].includes(f) ? clamp(1.5 * stripe - 0.5 + 0.21 * x * x)
    : f === 'bonnet' && part === 'hood' ? 0.53 * clamp(stripe - 0.13)
    : f === 'mirror' ? 0.86 * clamp(0.74 - x * x * 4) : 0.0;
  return bloom.faded(mul(p.mix(body, v.ink, ink), vein), v.wilt, t);
}

// The two control points of the projected quadratic are the shoulder and
// tip. Rotate the cross section around the tangent to roll ribbons.
function blade(v, part, hand, cx, cz, dx, dz, width, depth, twist, edge, profile = 'oval', start = [0, 0, 0]) {
  const long = ['string', 'twirl', 'tail'].includes(profile);
  const rows = long ? 40 : 28;
  const cols = long ? 12 : 24;
  const k = v.key + cx + 0.86 * dz + hand;
  const vars = organic.petal(v.variation, k, cx, v.old);
  const points = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const t = i / rows, x = hand * ((j * 2) / cols - 1.0);
      const arc = Math.sin(Math.PI * t), d = Math.abs(x);
      const margin = organic.margin(vars, t, x);
      const wave = Math.sin(23 * t + 1.8 * x + k) + 0.54 * Math.sin(41 * t - 2.8 * x);
      const w = profile === 'string' ? (1 - 0.92 * t ** 3) * (1 - 0.57 * t)
        : profile === 'tail' ? 1.43 * Math.sin(Math.PI * min(0.998, 1.42 * t)) ** 0.68 * (1 - 0.46 * t)
        : profile === 'twirl' ? (0.3 + arc ** 0.63) * (0.62 + 0.53 * t) * (1 - 0.93 * t ** 12)
        : profile === 'club' ? arc ** 0.54 * (0.19 + 2.34 * t ** 2)
        : profile === 'heart' ? arc ** 0.67 * (1.08 + 0.3 * t) + 0.28 * (1 - t)
        : profile === 'sail' ? arc ** 0.46 * (0.44 + 1.1 * t)
        : profile === 'needle' ? arc ** 0.88 * (1.38 - 0.86 * t)
        : arc ** 0.62 * (0.94 + 0.17 * t);
      const rib = width * (0.014 + w) * (1 + 0.036 * edge * wave * d ** 3) * (1 - 0.53 * v.wilt);
      const along = 2 * t * (1 - t);
      const tx = cx + (dx - 2 * cx) * t, tz = cz + (dz - 2 * cz) * t;
      const length = Math.sqrt(tx * tx + tz * tz + 0.001);
      const angle = twist * t + 0.08 * wave * arc;
      const transverse = x * rib * Math.cos(angle);
      const pleat = edge * (d * d * wave * arc + 0.92 * Math.sin(11 * x + k) * t * t * arc ** 0.5);
      const shift = (profile === 'twirl' ? 3.2 * edge * Math.sin(14 * t + k) * arc : 0.0) + transverse;
      const u = t * t + 0.56 * margin * arc;
      const radius = 0.29 + 0.71 * v.opening;
      const px = hand * (cx * along + dx * u) + (tz / length) * shift;
      const pz = cz * along + dz * u - ((hand * tx) / length) * shift;
      const cup = part === 'hood' ? 0.72 : part === 'lip' ? 0.38 : 0.22;
      const py = depth * t + (part === 'wing' ? 3.8 : part === 'lip' ? 6.2 : -2.8) * arc +
        x * rib * Math.sin(angle) + cup * rib * x * x + pleat + 24 * t * (1 - v.opening);
      const pos = add(start, [px * radius, py, pz * radius]);
      points.push(g.vertex(pos, organic.pigment(vars, colour(v, part, t, x, k), t, x)));
    }
  return g.grid(rows, cols, false, points);
}

// The pouch runs from the heel over the rolled rim, then down the inside
// wall. The dark inner surface remains visible through the mouth.
function slipper(v, w, h, depth) {
  const flare = v.shape === 'moustache';
  const round = ['shield', 'moccasin'].includes(v.shape);
  const points = [];
  for (let i = 0; i <= 28; i++)
    for (let j = 0; j <= 35; j++) {
      const a = (j * g.TAU) / 36;
      const t = min(1.0, i / 19), inside = max(0.0, (i - 19) / 9);
      const roll = Math.sin(Math.PI * inside);
      const r = 0.014 + Math.sin(t * (round ? 2.38 : 2.16)) ** 0.6 +
        (flare ? 0.32 : 0.11) * t ** 12 - 0.31 * inside - 0.13 * roll;
      const x = w * Math.cos(a) * r;
      const y = depth * (1.28 + Math.sin(a) * r - 0.57 * t ** 3);
      const z = h * (1.0 - 0.86 * t + 0.48 * inside ** 2) + Math.sin(a) * t * 4.4 - roll * 1.8 + 0.62 * Math.sin(5 * a) * t ** 7;
      const vein = 0.9 + 0.09 * Math.cos(a * 14 + 2.5 * t);
      const spots = clamp(2.8 * Math.cos(a * 11 + Math.sin(t * 17)) * Math.sin(34 * t)) ** t ** 4;
      const tint = p.mix(v.lip, v.base, 0.51 * t ** 5 + 0.33 * spots);
      points.push(g.vertex([x, y, z], bloom.faded(mul(tint, 0.86 + 0.14 * vein - 0.61 * inside), v.wilt, 1 - t)));
    }
  return g.grid(28, 36, true, points);
}
function slippers(v) {
  const f = v.shape;
  const broad = f === 'shield';
  const flat = f === 'outrigger';
  const curl = f === 'moustache';
  const trail = f === 'streamer';
  const tall = flat ? 25 : trail ? 36 : curl ? 52 : broad ? 23 : 22;
  const wide = flat ? 8 : trail ? 12 : curl ? 26 : 12;
  return [blade(v, 'hood', 1, 0, -14, 0, -tall, wide, curl ? -7 : 4, 0.0, curl ? 2.7 : 0.6, curl ? 'sail' : 'oval'),
    blade(v, 'sepal', 1, 0, 12, 0, flat ? 19 : 32, wide, -6, 0.0, 0.66),
    ...[-1, 1].map((s) =>
      flat ? blade(v, 'wing', s, 29, -4, 56, 11, 3.55, 5, 1.65, 0.43, 'string')
        : trail ? blade(v, 'wing', s, 49, 6, 23, 186, 4.8, 15, 14.3, 0.84, 'string')
        : curl ? blade(v, 'wing', s, 27, 37, 34, 5, 7.8, 11, 2.95, 1.31, 'twirl')
        : broad ? blade(v, 'wing', s, 26, -11, 54, 1, 23, 12, 0.23, 0.62, 'sail')
        : blade(v, 'wing', s, 21, -7, 49, 9, 7.7, 3, 0.7, 0.68)),
    // Shield-like staminode above the pouch and its short attachment.
    g.stalk([[0, 0, 0], [0, 3, 4], [0, 5, 7], [0, 7, 8]], [2.2, 3.4, 3.6, 2.4], 10, v.base, v.lip),
    blade(v, 'lip', 1, 0, 6, 0, flat ? 7 : 12, flat ? 4 : 6, 7, 0.0, 0.42, 'sail', [0, 7, -1]),
    flat ? slipper(v, 6.6, 22, 7) : trail ? slipper(v, 10.5, 28, 11)
      : curl ? slipper(v, 11, 43, 10) : broad ? slipper(v, 15, 34, 10) : slipper(v, 19, 49, 16)];
}
// Each fringe starts on a continuous side lobe. The egret has short pointed
// feathers, Medusa a spray of independent descending threads. The lobe and
// fingers share their insertion curve as the lip opens.
function fanPoint(v, s, u, t) {
  const lace = v.shape === 'lace', thread = v.shape === 'medusa', wide = v.shape === 'egret';
  const a = lace ? -0.74 + 2.93 * u : wide ? -1.15 + 2.12 * u : -0.81 + 2.08 * u;
  const r = thread ? 5 : lace ? 17 : wide ? 21 : 11;
  const heel = lace ? 2 : wide ? 10 : 4;
  const h = lace ? 23 : wide ? 20 : 13;
  const x = heel + r * Math.cos(a);
  const z = h + r * Math.sin(a);
  const slide = 0.03 + 0.97 * t;
  return [s * x * slide * v.opening, 5 + 6 * t + 2.4 * Math.sin(3.14 * t) + 1.6 * Math.sin(9 * u) * t, (6 + (z - 6) * slide) * v.opening];
}
function fringe(v, s, j, n) {
  const u = (j + 0.5) / n;
  const k = v.key + 37 * j + s;
  const thread = v.shape === 'medusa';
  const wide = v.shape === 'egret';
  const lace = v.shape === 'lace';
  const a = lace ? -0.74 + 2.93 * u : wide ? -1.15 + 2.12 * u : -0.81 + 2.08 * u;
  const root = fanPoint(v, s, u, 0.96);
  const reach = (thread ? 49 : wide ? 16 : lace ? 12 : 24) * (0.81 + 0.36 * g.random(k));
  const steps = thread ? 14 : 8;
  const weight = thread ? 0.47 : wide ? 1.69 : lace ? 0.77 : 1.09;
  const points = [];
  for (let i = 0; i <= steps; i++)
    for (let b = -2; b <= 2; b++) {
      const t = i / steps, x = b * 0.5 * s;
      const r = t * reach, wave = Math.sin(k + 6 * t);
      const w = x * weight * (1 - 0.94 * t ** 1.6);
      const theta = a + (thread ? 0.6 * t * t : lace ? 0.19 * wave : wide ? -0.24 * t : 0.16 * t);
      const y = (thread ? 9 : 3) * t * wave + 1.27 * w * t + 0.18 * x * x;
      const lateral = s * r * Math.cos(theta) + w * Math.sin(theta);
      const z = r * Math.sin(theta) - w * Math.cos(theta) + (thread ? 6 * t : 0);
      points.push(g.vertex(add(root, [lateral * v.opening, y, z * v.opening]), p.mix(v.lip, p.CREAM, 0.2 * t)));
    }
  return g.grid(steps, 4, false, points);
}
function plumes(v) {
  const lace = v.shape === 'lace';
  const thread = v.shape === 'medusa';
  const wide = v.shape === 'egret';
  const n = lace ? 34 : thread ? 18 : wide ? 17 : 21;
  const h = lace ? 38 : thread ? 24 : 31;
  const reach = lace ? 49 : thread ? 19 : wide ? 15 : 26;
  return [blade(v, 'hood', 1, 0, -15, 0, -h, lace ? 9 : 8, 7, 0.0, 0.5),
    ...[-1, 1].flatMap((s) => {
      const lobe = [];
      for (let i = 0; i <= 10; i++)
        for (let j = 0; j <= 30; j++) {
          const u = s === 1 ? 1 - j / 30 : j / 30;
          lobe.push(g.vertex(fanPoint(v, s, u, i / 10), p.mix(v.base, v.lip, i / 10)));
        }
      return [
        blade(v, 'wing', s, reach * 0.65, -9, reach, -12, lace ? 16 : 5, 3, 0.46, 0.71),
        blade(v, 'sepal', s, reach * 0.61, 2, reach, lace ? 21 : 2, lace ? 9 : 4, -4, 0.23, 0.6),
        g.grid(10, 30, false, lobe),
        ...range(0, n - 1).map((j) => fringe(v, s, j, n))];
    }),
    blade(v, 'lip', 1, 0, 24, 0, thread ? 56 : 51, lace ? 18 : thread ? 2 : 5, 12, 0, 0.36),
    ...(lace ? [] : [g.stalk([[0, 2, 0], [0, -8, 5], [0, -18, 15], [2, -26, 32], [6, -34, 52], [8, -41, 68]],
      [2.1, 1.8, 1.54, 1.2, 0.84, 0.12], 8, v.base, v.green)])];
}
function abdomen(v) {
  const mirror = v.shape === 'mirror';
  const duck = v.shape === 'duck';
  const points = [];
  for (let i = 0; i <= 26; i++)
    for (let j = 0; j <= 35; j++) {
      const t = i / 26, a = (j * g.TAU) / 36;
      const lobe = Math.exp(-90 * (t - 0.39) ** 2);
      const amp = 0.012 + Math.sin(Math.PI * t) ** 0.49;
      const w = duck ? 10 : mirror ? 23 : 18;
      const x = Math.cos(a) * amp * (w + (duck ? 0 : 5 * lobe) + 3.4 * t) + (duck ? 15 * t - 2 : 0);
      const y = Math.sin(a) * amp * 12 + 13 + 4.7 * lobe;
      const z = duck ? -21 - 19 * t : 4 + t * (mirror ? 55 : 42);
      const spec = clamp(7 - 9 * ((x * x) / 286 + ((t - 0.56) * 2.5) ** 2));
      const band = mirror ? spec : clamp(1.7 * Math.cos(16 * t + x * x * 0.012) - 0.65 - 0.043 * Math.abs(x));
      const rim = p.mix(v.ink, v.tip, 0.62 * spec);
      const c = duck ? v.lip : mirror ? p.mix(rim, v.lip, spec) : p.mix(v.lip, v.ink, 0.72 * band);
      points.push(g.vertex([x, y, z], mul(c, 0.83 + 0.14 * amp)));
    }
  return g.grid(26, 36, true, points);
}
function mimic(v) {
  const duck = v.shape === 'duck';
  const bee = v.shape === 'bee';
  if (duck) return [abdomen(v),
    g.stalk([[0, 0, 0], [0, 5, -8], [0, 15, -19], [5, 16, -28], [14, 16, -32], [26, 15, -33], [32, 14, -37]],
      [3, 4, 4, 6, 3.6, 2.2, 0.19], 12, v.lip, v.base),
    blade(v, 'hood', 1, 0, 29, -7, 48, 11, 11, 0, 1.2, 'sail'),
    ...[-1, 1].flatMap((s) => [blade(v, 'sepal', s, 25, 32, 11, 52, 6, 8, 0.37, 0.4, 'needle'),
      blade(v, 'wing', s, 14, -9, 30, -22, 3, 2, 0.44, 0.57, 'string')])];
  const hairs = [];
  if (!bee)
    for (const s of [-1, 1])
      for (let j = 0; j <= 22; j++) {
        const a = (Math.PI * j) / 23;
        const root = [s * 22 * Math.sin(a), 16, 31 - 23 * Math.cos(a)];
        const dir = [s * 6 * Math.sin(a), 1.5, -7 * Math.cos(a)];
        hairs.push(g.tube([root, add(root, mul(dir, 0.76)), add(add(root, dir), [0, 1.2, 1.4])], [0.74, 0.49, 0.09], 5, v.ink));
      }
  return [abdomen(v),
    g.stalk([[0, 6, 0], [0, 11, 3], [0, 14, 9], [0, 15, 14]], [3.5, 4, 5.5, 3], 10, v.base, v.lip),
    blade(v, 'hood', 1, 0, -16, 0, bee ? -39 : -24, 14, 12, 0, 0.36),
    ...[-1, 1].flatMap((s) => [blade(v, 'sepal', s, 26, -2, bee ? 48 : 38, bee ? 12 : 1, 13, 3, 0.31, 0.7),
      blade(v, 'wing', s, 8, -1, 14, -14, 4, 12, 0.24, 0.23),
      blade(v, 'lip', s, 18, 2, bee ? 20 : 27, bee ? 19 : 41, 7, 16, 0.5, 0.7)]),
    ...hairs];
}
function exotic(v) {
  const f = v.shape;
  if (['outrigger', 'streamer', 'moustache', 'moccasin', 'shield'].includes(f)) return slippers(v);
  if (['egret', 'comb', 'medusa', 'lace'].includes(f)) return plumes(v);
  if (['bee', 'mirror', 'duck'].includes(f)) return mimic(v);
  if (f === 'antenna') return [
    blade(v, 'hood', 1, 0, -42, 0, -72, 3.4, 2, 0, 0.35, 'club'),
    ...[-1, 1].flatMap((s) => [blade(v, 'wing', s, 10, -36, 27, -65, 4.3, 3, 0.33, 0.28, 'club'),
      blade(v, 'sepal', s, 36, 4, 21, 37, 10.4, 2, 0.9, 2.72, 'twirl')]),
    blade(v, 'lip', 1, 0, 28, 0, 47, 24, 11, 0.24, 2.94, 'sail')];
  if (f === 'antler' || f === 'contorted') return [
    blade(v, 'hood', 1, 0, -18, 0, f === 'antler' ? -20 : -30, 5, 2, 2.6, f === 'antler' ? 0.3 : 2.1, 'twirl'),
    ...[-1, 1].flatMap((s) => [
      f === 'antler' ? blade(v, 'wing', s, 16, -19, 21, -68, 4.6, 6, 6.62, 0.53, 'twirl')
        : blade(v, 'wing', s, 23, -21, 46, -11, 6.1, 7, 5.6, 1.94, 'twirl'),
      f === 'antler' ? blade(v, 'sepal', s, 36, 16, 17, 32, 7, 6, 1.43, 0.48)
        : blade(v, 'sepal', s, 20, 4, 36, 34, 8, -5, 3.6, 1.7, 'twirl')]),
    blade(v, 'lip', 1, 0, 12, 0, f === 'antler' ? 21 : 29, f === 'antler' ? 9 : 17, 15, 0, f === 'antler' ? 1 : 3.23, 'sail')];
  if (f === 'pennant' || f === 'chimaera') return [
    blade(v, 'hood', 1, 3, -24, f === 'pennant' ? 13 : -7, -66, f === 'pennant' ? 10 : 15, 9, 0.47, 0.63, 'tail'),
    ...[-1, 1].map((s) => f === 'pennant' ? blade(v, 'sepal', s, 8, 25, 25, 48, 12, 13, 0.65, 0.59, 'tail')
      : blade(v, 'sepal', s, 23, 9, 48, 38, 16, 9, 0.37, 0.74, 'tail')),
    blade(v, 'lip', 1, 0, 5, 0, f === 'pennant' ? 9 : 15, 7, 12, 0, 0.31, 'sail')];
  if (f === 'heart') return [
    blade(v, 'hood', 1, 0, -21, 0, -47, 3, 0, 0.32, 0.24, 'needle'),
    ...[-1, 1].flatMap((s) => [blade(v, 'wing', s, 22, -12, 56, -5, 3.2, 6, 0.32, 0.31, 'needle'),
      blade(v, 'sepal', s, 21, 10, 49, 39, 3.6, 3, 0.34, 0.26, 'needle')]),
    blade(v, 'lip', 1, 0, 27, 0, 55, 19, 16, 0, 0.3, 'heart')];
  if (f === 'bonnet') return [
    blade(v, 'hood', 1, 0, -21, 0, -46, 18, 12, 0, 0.45),
    ...[-1, 1].flatMap((s) => [blade(v, 'sepal', s, 28, 28, 51, 24, 17, 5, 0.43, 0.64),
      blade(v, 'wing', s, 14, -13, 6, -27, 4.2, 9, 0.24, 0.3)]),
    blade(v, 'lip', 1, 0, 13, 0, 22, 3, 7, 0, 0.28, 'needle'),
    g.stalk([[0, 0, -6], [0, -7, -16], [0, -17, -21], [1, -39, -24]], [6, 5, 2.3, 0.44], 10, v.tip, v.base)];
  return [
    blade(v, 'hood', 1, 0, -34, 1, -55, 3, 4, 0, 0.1, 'string'),
    ...[-1, 1].flatMap((s) => [blade(v, 'wing', s, 42, -18, 58, 19, 4.8, 1, 0.45, 0.3, 'tail'),
      blade(v, 'sepal', s, 23, 6, 31, 60, 4.6, 3, 0.18, 0.22, 'tail')]),
    blade(v, 'lip', 1, 0, 12, 0, 19, 11, 13, 0, 1.41, 'sail')];
}
export function flower(v) {
  const column = ['tress', 'chimaera', 'pennant'].includes(v.shape) ? 0.58 : 1.0;
  const mesh = g.merge([...exotic(v),
    g.stalk([[0, 0, 0], [0, 4, 0], [0, 9, -3], [0, 13, -4], [0, 15, -2], [0, 15.5, -1]],
      mul([3.2, 3.3, 4.2, 4.4, 3.2, 0.5], column), 14, v.base, p.CREAM),
    ...[-1, 1].map((s) => g.tube([[0, 11, -2], [s * 1.6, 14, -3], [s * 1.5, 16, -3], [s * 1.2, 16.6, -3.4]],
      [0.65, 1.4, 1.12, 0.12], 8, p.GOLD))]);
  const filigree = ['egret', 'medusa', 'comb', 'lace'].includes(v.shape);
  // Higher longitudinal sampling preserves the very thin ligules and
  // trailing sepal tips when the view is almost edge on.
  const game = v.shape === 'egret' ? { y: 26, x: 22, width: 1.045 } : { y: 21, x: 16 };
  const mobile = v.shape === 'tress' ? { y: 20, x: 12, width: 1.055 }
    : v.shape === 'egret' ? { y: 20, x: 12, width: 1.03 }
    : v.shape === 'contorted' ? { y: 19, x: 12, width: 1.04 }
    : filigree ? { y: 7, x: 5 } : { y: 14, x: 10 };
  return { ...mesh, samples: [game, mobile] };
}
