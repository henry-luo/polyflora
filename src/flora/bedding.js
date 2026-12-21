// Port of flora/bedding.ls: landscape forms. Dimensions in mm. A clump
// shares organ meshes across its shoots and across every instance in a bed.
// The crown radius is in metres.
import * as g from './geometry.js';
import * as p from './petals.js';
import * as tr from '../lambda/scene/transform.js';
import { add, mul, min, max, range, idiv } from '../lambda/core.js';

const form = (id, title, swatch, habit, height, radius, count, bloom, rgb) =>
  ({ id, title, swatch, habit, h: height, w: radius, n: count, b: bloom, rgb, r: radius * 0.00041 });
export const FORMS = [
  form('hosta', 'Hosta', '#82b343', 'hosta', 335, 286, 37, 0, [0.29, 0.53, 0.125]),
  form('patriot', 'Hosta · cream edge', '#d9e991', 'hosta', 540, 484, 62, 0, [0.26, 0.47, 0.135]),
  form('coral', 'Coral bells', '#aa779e', 'coral', 287, 234, 61, 0, [0.535, 0.33, 0.48]),
  form('stipa', 'Feather grass', '#e0d281', 'grass', 570, 390, 900, 0, [0.89, 0.81, 0.52]),
  form('salvia', 'Salvia', '#6c299f', 'spire', 947, 336, 20, 23, [0.423, 0.198, 0.641]),
  form('lavender', 'Lavender', '#a08acc', 'spire', 566, 310, 124, 13, [0.67, 0.56, 0.83]),
  form('rosemary', 'Rosemary', '#66932b', 'needle', 1050, 455, 157, 0, [0.34, 0.55, 0.1]),
  form('coneflower', 'Coneflower', '#ed7966', 'ray', 986, 339, 14, 70, [0.90, 0.373, 0.312]),
  form('susan', 'Black-eyed Susan', '#ffb70f', 'ray', 562, 278, 22, 48, [1.0, 0.68, 0.018]),
  form('dahlia', 'Dahlia', '#ffde44', 'double', 702, 225, 9, 64, [1.0, 0.88, 0.13]),
  form('orange', 'Orange marigold', '#fb7905', 'double', 335, 233, 27, 45, [1.0, 0.43, 0.018]),
  form('lemon', 'Lemon marigold', '#ffcf0a', 'double', 295, 207, 23, 44, [1.0, 0.79, 0.023]),
  form('scarlet', 'Red petunia', '#e6031d', 'funnel', 259, 219, 21, 38, [0.812, 0.014, 0.06]),
  form('velvet', 'Violet petunia', '#6905b7', 'funnel', 230, 210, 21, 41, [0.356, 0.017, 0.629]),
  form('lobelia', 'Lobelia', '#635be7', 'funnel', 160, 215, 156, 16, [0.394, 0.33, 0.83]),
  form('snow', 'Sweet alyssum', '#fffef5', 'spray', 153, 210, 151, 32, [1.0, 1.0, 0.98]),
  form('spurge', 'Cushion spurge', '#dbdf28', 'spray', 410, 254, 43, 36, [0.86, 0.86, 0.1]),
  form('pink', 'Pink phlox', '#fb77be', 'spray', 277, 233, 63, 34, [1.0, 0.33, 0.62]),
  form('blue', 'Blue hydrangea', '#7499ef', 'spray', 472, 300, 11, 99, [0.42, 0.57, 0.97]),
  form('white', 'White hydrangea', '#fffef1', 'spray', 457, 298, 12, 99, [0.99, 0.99, 0.94]),
  form('rose', 'Coral rose', '#ff5054', 'rose', 351, 263, 21, 36, [1.0, 0.307, 0.37]),
  form('damask', 'Damask rose', '#c91b55', 'rose', 491, 297, 17, 53, [0.81, 0.026, 0.26]),
  form('blush', 'Blush rose', '#ffc3dc', 'rose', 483, 290, 15, 53, [1.0, 0.64, 0.78]),
  form('standard', 'Standard rose', '#fffde9', 'standard', 1000, 440, 88, 78, [1.0, 0.99, 0.89]),
  form('clematis', 'Clematis', '#bf9bf5', 'climber', 1600, 359, 51, 63, [0.76, 0.58, 0.92]),
  form('maple', 'Japanese maple', '#823753', 'maple', 1150, 699, 72, 0, [0.42, 0.16, 0.26]),
];
export const variety = (id) => FORMS.filter((sp) => sp.id === id)[0];
const STEM = [0.245, 0.405, 0.106];
const GOLDEN = 2.399963;
const pigment = (point, col) => g.vertex(point, col.map((c) => (c > 1.0 ? 1.0 : c)));
const among = (x, list) => list.includes(x);

// Cambered, folded blades. The large shade leaves have puckered veins,
// pale margins or dark radial ribs. Petioles start at the heart of the crown.
function blade(sp, large) {
  const rows = large ? 12 : 5;
  const cols = large ? 18 : among(sp.habit, ['needle', 'spire']) ? 2 : 4;
  const scallop = sp.habit === 'coral';
  const green = large || among(sp.habit, ['maple', 'needle']) ? sp.rgb
    : sp.id === 'lavender' ? [0.37, 0.51, 0.33] : among(sp.habit, ['rose', 'standard']) ? [0.184, 0.342, 0.158] : [0.178, 0.356, 0.105];
  const points = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const u = i / rows, t = (j * 2.0) / cols - 1.0, v = Math.abs(t);
      const rib = Math.cos(28.0 * t + 4.1 * u);
      const lobe = Math.sin(14.0 * t + u * 6.0);
      const arch = max(0.0, Math.sin(Math.PI * u));
      const w = 0.012 + arch ** (scallop ? 0.40 : large ? 0.62 : 0.84) * (1.14 - 0.35 * u);
      const x = w * t * (scallop ? 1.0 + 0.22 * lobe : 1.0);
      const z = scallop ? u + 0.13 * lobe * arch - 0.15 * v * arch : large ? u + 0.017 * rib * v * arch : u;
      const y = arch * ((large ? 0.161 : 0.084) + v * v * 0.10 + 0.061 * t + 0.018 * rib) - (large ? 0.085 : 0.012) * u * u;
      const hue = sp.id === 'patriot' && v > 0.79 + 0.068 * lobe ? [0.97, 0.95, 0.56] : green;
      const vein = scallop ? 0.86 - 0.34 * Math.cos(t * 14.2) : j === idiv(cols, 2) ? 1.15 : 0.91 + 0.108 * rib;
      points.push(pigment([x, y, z], mul(hue, (0.37 + 0.60 * u + 0.193 * arch) * vein)));
    }
  return g.grid(rows, cols, false, points);
}
// Hosta scapes carry drooping tubular bells that open at the rim.
function bell() {
  const points = [];
  for (let i = 0; i <= 6; i++)
    for (let j = 0; j <= 11; j++) {
      const u = i / 6.0, a = (j * g.TAU) / 12;
      const r = (0.06 + u * (1.93 - u * 1.22) + 0.29 * u ** 5.0) * (0.95 + 0.13 * Math.cos(a * 6.0));
      points.push(pigment(g.radial(a, r, 1.0 - 2.0 * u + 0.071 * Math.cos(a * 6.0) * u),
        mul(p.mix([0.46, 0.29, 0.5], [0.97, 0.926, 1.0], u), 0.91 + 0.09 * Math.cos(a * 6.0))));
    }
  return g.grid(6, 12, true, points);
}
function crown(sp, k) {
  const coral = sp.habit === 'coral';
  const leaves = range(1, sp.n).map((i) => {
    const a = i * GOLDEN, u = Math.sqrt(i / sp.n);
    const r = sp.w * (0.21 + 0.75 * u) * (0.86 + g.random(i + k) * 0.25);
    const h = sp.h * (1.03 - 0.65 * u * u) * (0.76 + g.random(i + k + 3) * 0.31);
    const at = g.radial(a, r * (coral ? 0.74 : 0.19), h * 0.57);
    const size = sp.w * (coral ? 0.52 : 0.87) * (0.78 + 0.29 * g.random(i + k + 4));
    return { at, m: g.pose(at, a + 0.34 * Math.sin(7 * i), 1.03 - 1.29 * u * u + 0.29 * Math.sin(i * 3), size * (coral ? 0.66 : 0.305), size, size) };
  });
  const stems = leaves.map((q) => g.stalk([p.ZERO, q.at], [3.1, 2.2], 4, mul(STEM, 0.6), STEM));
  const tips = range(1, 3).map((i) => g.radial(GOLDEN * i, sp.w * 0.58, sp.h * (1.5 + i * 0.056)));
  const bells = [];
  for (const q of tips)
    for (let j = 0; j <= 16; j++) {
      const a = j * GOLDEN;
      bells.push(g.pose(add(mul(q, 1.0 - 0.012 * j), g.radial(a, 9.0 + j * 1.83, -1.9 * j)), a, 0.82 + 0.043 * j, 13, 32, 13));
    }
  return [p.single('petioles', g.merge(stems)), p.group('leaves', blade(sp, true), leaves.map((q) => q.m)),
    ...(sp.id === 'patriot' ? [p.single('scapes', g.merge(tips.map((q) => g.stalk([p.ZERO, q], [3.8, 1.9], 5, STEM, [0.7, 0.57, 0.54])))),
      p.group('bells', bell(), bells)] : [])];
}
function feathers(sp, k) {
  return range(0, 2).map((t) => {
    const straw = t === 2;
    const tip = straw ? [0.99, 0.91, 0.69] : t === 0 ? [0.62, 0.7, 0.19] : sp.rgb;
    const points = [];
    for (let i = 0; i <= 10; i++)
      for (let j = 0; j <= 1; j++) {
        const u = i * 0.1;
        points.push(pigment([(j - 0.5) * (straw && i > 6 ? (11.0 - i) * 0.4 : 1.0 - u * 0.95) + 2.0 * u * u,
          u * (1.88 - 0.88 * u - 0.19 * u * u), u * u], p.mix([0.23, 0.39, 0.05], tip, min(1.0, u * 1.21))));
      }
    return p.group('blade', g.grid(10, 1, false, points), range(1, idiv(sp.n, 3)).map((i) => {
      const a = i * GOLDEN + t, d = g.random(i + k + 91 * t);
      return g.pose(g.radial(a, 55.0 * d, 0.0), a, 0.0, 4.8, sp.h * (0.44 + 0.62 * g.random(i + 137 * t + k + 9)), sp.w * (0.15 + 0.96 * d));
    }));
  });
}

// Unit corollas. Funnel lobes share a tube. The composite heads have
// overlapping rows of individually cupped petals around the receptacle.
function trumpet(sp) {
  const points = [];
  for (let i = 0; i <= 5; i++)
    for (let j = 0; j <= 19; j++) {
      const a = (g.TAU * j) / 20.0, t = i / 5.0, wave = Math.cos(a * 5.0);
      const r = (0.045 + t ** 1.86) * (0.91 + 0.091 * wave);
      points.push(pigment(g.radial(0.0 - a, r, 0.77 * (1 - (1 - t) ** 3.0) + 0.095 * t * t * Math.sin(a * 5.0 + 1.0)),
        i === 0 && sp.id === 'lobelia' ? [0.98, 0.99, 1.0] : mul(sp.rgb, (0.1 + 1.0 * t ** 0.6) * (0.95 + 0.084 * wave))));
    }
  return g.grid(5, 20, true, points);
}
function rosette(sp) {
  const ray = among(sp.habit, ['ray', 'climber']);
  const rose = among(sp.habit, ['rose', 'standard']);
  const n = sp.habit === 'climber' ? 7 : ray ? 15 : rose ? 28 : 32;
  const petals = range(0, n - 1).map((i) => {
    const a = i * GOLDEN, v = ray ? 0.0 : i / n;
    const size = (1.0 - v * 0.84) * (0.93 + 0.14 * g.random(i));
    const col = mul(sp.rgb, 0.77 + 0.29 * g.random(i + 12));
    const points = [];
    for (let j = 0; j <= 4; j++)
      for (let m = 0; m <= 4; m++) {
        const t = j * 0.25, b = m * 0.5 - 1.0;
        const r = size * (0.06 + 0.94 * t - (rose ? 0.24 : 0.1) * t ** 4.0 * b * b);
        const sweep = sp.habit === 'climber' ? 0.52 : ray ? 0.245 : rose ? 0.84 : 0.47;
        const theta = a + sweep * b * (0.43 + 0.67 * Math.sin(t * 2.36)) + v * 0.48 * t;
        const y = ray ? 0.18 * t - 0.39 * t * t + 0.106 * t * b * b + 0.12 * t * Math.sin(i * 9.0)
          : t * (0.93 + 0.17 * v) + size * (0.12 * b + 0.08 * b * b + 0.09 * Math.sin(i * 5.0 + 3.0 * b) - 0.44 * t ** 4.0);
        points.push(pigment(g.radial(theta, r, y), mul(col, 0.53 + 0.62 * t - 0.068 * b * b)));
      }
    return g.grid(4, 4, false, points);
  });
  const core = sp.habit === 'climber' ? [0.93, 0.85, 0.54] : sp.id === 'coneflower' ? [0.65, 0.21, 0.06] : [0.22, 0.12, 0.04];
  const disc = [];
  if (ray) {
    const points = [];
    for (let i = 0; i <= 6; i++)
      for (let j = 0; j <= 17; j++) {
        const a = (g.TAU * j) / 18.0, t = i / 6.0;
        points.push(pigment(g.radial(0.0 - a, 0.34 * Math.cos(t * 1.567), (sp.id === 'coneflower' ? 0.48 : 0.236) * t - 0.04),
          mul(core, 0.73 + 0.56 * g.random(i * 17 + j))));
      }
    disc.push(g.grid(6, 18, true, points));
  }
  return g.merge([...petals, ...disc]);
}
// Scatter florets on a dome, or in diminishing whorls on a tapered raceme.
function florets(sp) {
  const spike = sp.habit === 'spire';
  const n = spike ? 75 : sp.b > 60 ? 60 : 13;
  const petal = spike ? 1 : 4;
  const parts = [];
  for (let i = 0; i <= n - 1; i++)
    for (let j = 0; j <= petal - 1; j++) {
      const a = i * GOLDEN, t = i / n, b = j * 1.57 + i, k = g.random(i + 37);
      const origin = spike ? g.radial(a, (0.66 - 0.45 * t) * (0.45 + 0.43 * k), t)
        : g.radial(a, 0.84 * Math.sqrt(t), 0.69 * Math.sqrt(1.0 - t) + 0.12 * k);
      const m = g.pose(origin, spike ? a : b, spike ? 0.01 : 0.25 + 0.31 * Math.sin(i + j));
      const scale = spike ? 0.9 - 0.38 * t : sp.b > 60 ? 0.165 : 0.271;
      const c = mul(sp.rgb, 0.84 + 0.39 * k);
      const points = [];
      for (let v = 0; v <= 2; v++)
        for (let l = 0; l <= 2; l++) {
          const x = l - 1.0, u = v / 2.0;
          const w = scale * (v === 0 ? 0.11 : v === 1 ? 0.55 : 0.36);
          points.push(pigment(tr.point(m, [x * w, (spike ? 0.041 : 0.14 * scale) * (x * x + u), scale * (u - 0.1 * x * x)]),
            mul(c, 0.59 + u * 0.52)));
        }
      parts.push(g.grid(2, 2, false, points));
    }
  return g.merge(parts);
}
function clump(sp, k) {
  const spike = sp.habit === 'spire';
  const climbing = sp.habit === 'climber';
  const tree = among(sp.habit, ['standard', 'maple']);
  const fine = sp.habit === 'needle' || sp.id === 'lavender';
  const leg = tree ? sp.h * (sp.habit === 'maple' ? 0.43 : 0.65) : 0.0;
  const base = [0.0, leg, 0.0];
  const spikeSize = sp.id === 'lavender' ? 0.25 : 0.37;
  const shots = range(1, sp.n).map((i) => {
    const a = i * GOLDEN + 0.26 * Math.sin(i * k), d = Math.sqrt(i / sp.n);
    const h = climbing ? sp.h * (0.35 + (0.63 * i) / sp.n) : tree ? sp.h * (sp.habit === 'maple' ? 0.76 + 0.45 * g.random(i + k) - 0.27 * d
      : 0.86 + 0.36 * Math.cos(2.65 * d * d) + 0.077 * g.random(i + k))
      : sp.h * (0.854 + 0.267 * g.random(i + k) - d * d * (among(sp.habit, ['ray', 'spire', 'double']) ? 0.17 : 0.36));
    const top = climbing ? [sp.w * Math.sin(i * 6.8), h, 68.0 * Math.sin(i)] : sp.habit === 'standard'
      ? g.radial(a, sp.w * (0.84 + 0.15 * g.random(17 * i + k)) * Math.sqrt(1.0 - ((2.0 * i) / sp.n - 1.0) ** 2.0), sp.h * (0.95 + 0.32 * ((2.0 * i) / sp.n - 1.0)))
      : g.radial(a, sp.w * d * (0.9 + 0.18 * g.random(17 * i + k)), h);
    const elbow = add(p.mix(base, top, 0.66), g.radial(a, sp.w * d * (tree ? 0.28 : climbing ? 0.03 : 0.16), 0.0));
    const end = spike ? p.mix(elbow, top, 0.02) : top;
    const b = sp.b * (0.68 + 0.41 * g.random(k + i * 5));
    return { a, d, top, b, end, elbow };
  });
  const stalks = shots.map((q) => {
    const r = tree ? 6.5 : fine || sp.b < 32 ? 1.98 : 3.5;
    return g.stalk([base, q.elbow, q.top], [r, r * 0.74, r * 0.44], 4, tree ? [0.31, 0.22, 0.16] : mul(STEM, 0.57), STEM);
  });
  const count = fine ? 28 : climbing ? 16 : tree || sp.b > 60 ? 21 : sp.n > 50 ? 6 : 18;
  const length = fine ? 93 : sp.habit === 'maple' ? 118 : tree ? 107 : among(sp.id, ['snow', 'lobelia']) ? 64
    : among(sp.habit, ['rose', 'double', 'funnel']) ? 92 : min(165.0, sp.w * 0.56);
  const leaves = [];
  shots.forEach((q, i) => {
    for (let j = 0; j <= count - 1; j++) {
      const u = (j + 0.3) / count;
      const t = tree ? 0.38 + 0.60 * u : (among(sp.habit, ['spire', 'ray', 'double']) ? 0.77 : 0.96) * u;
      const pos = t < 0.66 ? p.mix(base, q.elbow, t / 0.66) : p.mix(q.elbow, q.top, (t - 0.66) / 0.34);
      const size = length * (0.65 + 0.43 * g.random(i * 61 + j)) * (1.0 - 0.21 * u);
      leaves.push(g.pose(pos, q.a + j * GOLDEN, 0.08 + 0.65 * Math.sin(i * 35 + j) + (fine ? 0.72 : 0.0),
        size * (fine ? 0.065 : among(sp.habit, ['double', 'ray']) ? 0.154 : sp.habit === 'maple' ? 0.20 : 0.32), size, size));
    }
  });
  const heads = sp.b === 0 ? [] : [p.group('flowers', spike || sp.habit === 'spray' ? florets(sp)
    : sp.habit === 'funnel' ? trumpet(sp) : rosette(sp),
  shots.map((q, i) => {
    const tilt = climbing ? -1.25 : spike ? -0.19 * q.d + 0.17 * Math.cos(i)
      : (sp.habit === 'ray' ? 0.05 : -0.48) * q.d - 0.44 * g.random(i * 3 + k);
    return g.pose(q.end, climbing ? 0.3 * Math.sin(i) : q.a, tilt, q.b, spike ? sp.h * spikeSize * (0.78 + 0.29 * g.random(i + k)) : q.b, q.b);
  }))];
  return [p.single('stems', g.merge([...stalks, ...(tree
    ? [g.stalk([p.ZERO, base], [22.0, 14.0], 9, [0.24, 0.15, 0.08], [0.45, 0.33, 0.18])] : [])])),
  p.group('leaf', blade(sp, false), leaves), ...heads];
}
export const groups = (sp, seed) =>
  sp.habit === 'grass' ? feathers(sp, seed) : among(sp.habit, ['hosta', 'coral']) ? crown(sp, seed) : clump(sp, seed);
