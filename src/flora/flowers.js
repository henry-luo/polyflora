// Port of flora/flowers.ls. Flower organs for the extended
// collections, in a 100 mm local frame.
import * as buds from './buds.js';
import * as crane from './strelitzia.js';
import * as p from './petals.js';
import * as g from './geometry.js';
import * as c from './corollas.js';
import * as special from './special.js';
import * as woodland from './woodland.js';
import * as heads from './composite_head.js';
import * as campion from './campion.js';
import { add, mul, max, min, range } from '../lambda/core.js';

const palette = (v) => ({ tip: v.tip, base: v.base, old: v.old });
const ring = (v, s, n, length, width, angle) =>
  p.ring('flower', { ...palette(v), ...s }, [[n, 1.0, 0.0, length, width, angle + 1.06 * (1.0 - v.opening)]], v.key);
const among = (x, list) => list.includes(x);

// Pea flowers have an upright standard, two wings and a folded keel.
export function pea_blade(v, role) {
  const s = { ...palette(v), point: 0.39, flare: 0.65, fold: 0.22, frill: 0.025 };
  const butterfly = v.id === 'butterfly-pea';
  const mark = butterfly ? p.CREAM : p.mix(v.tip, p.CREAM, 0.91);
  if (role === 'standard') return p.blade({ ...s, base: mark, mark: 'eye', notch: 0.045 }, v.key);
  if (role === 'wing') return p.blade({ ...s, twist: 0.12, tip: p.mix(v.tip, v.base, 0.23) });
  return p.blade({ ...s, fold: 0.09, curl: 0.29, twist: 0.0, tip: mark });
}
function pea(v) {
  const lift = 0.93 * (1.0 - v.opening);
  const butterfly = v.id === 'butterfly-pea';
  return [p.group('flower-banner', pea_blade(v, 'standard'),
    [g.pose([0.0, 0.0, -1.8], Math.PI, 0.32 + lift, butterfly ? 87 : 74, 61, 61)]),
  p.group('flower-wing', pea_blade(v, 'wing'),
    [-1, 1].map((side) => g.pose([side * 2.0, 0.0, 0.25], side * 0.98, 0.72 + lift, 32, 47, 47))),
  p.group('flower-keel', pea_blade(v, 'keel'),
    [-1, 1].map((side) => g.pose([side * 0.64, 0.0, 2.0], side * 0.32, 0.75 + 0.36 * lift, 13, 43, 43)))];
}
function lips(v) {
  const hood = v.form === 'hood';
  const s = { ...palette(v), point: 0.46, fold: 0.27, flare: 0.69 };
  const lift = 0.61 * (1 - v.opening);
  return [p.group('flower-hood', p.blade({ ...s, curl: hood ? 0.66 : 0.37, fold: 0.4 }),
    [-0.34, 0.34].map((a) => g.pose(p.ZERO, Math.PI + a, 0.62 + lift, 54, 58, 58))),
  p.group('flower-lip', p.blade({ ...s, frill: 0.047, base: p.GOLD, mark: 'eye' }),
    [-0.96, 0, 0.96].map((a) => g.pose(p.ZERO, a, 0.64 + lift, 33, 47, 47))),
  p.bead('throat', v.base, 12, 16, 13)];
}
function wild(v) {
  const star = v.form === 'star', cup = v.form === 'cup', crinkle = v.form === 'crinkle';
  const pin = v.form === 'pin', fringe = v.form === 'fringe', spur = v.form === 'spur';
  const twist = among(v.id, ['frangipani', 'crepe-jasmine', 'periwinkle']) ? 0.36 : 0.043;
  const n = v.petals;
  const spec = {
    point: star || spur ? 0.78 : 0.39, flare: star ? 0.08 : 0.78,
    mark: pin || fringe ? 'eye' : crinkle ? 'poppy-light' : 'cleft',
    frill: crinkle ? 0.061 : fringe ? 0.052 : 0.023, twist,
    fold: cup ? 0.24 : 0.11, notch: fringe ? 0.056 : pin ? 0.034 : 0.012,
    curl: cup ? 0.26 : pin ? -0.07 : 0.06,
  };
  const width = v.id === 'frangipani' ? 32 : star ? 22.0 : cup ? 42.0 : n > 10 ? 14.0 : pin ? 162.0 / n : 222.0 / n;
  const center = pin || star || v.form === 'button'
    ? [p.bead('eye', star ? p.CREAM : v.base, 6.1, 4.5, 3.7)]
    : [...p.stamens(v.layout === 'solo' ? 58 : 18, 14, cup ? 25 : 13, 1, p.GOLD, v.key), p.bead('pistil', [0.57, 0.66, 0.21], 4, 7, 6)];
  const extra = spur ? [p.ring('flower-inner', { ...palette(v), tip: p.CREAM, phase: 0.59, fold: 0.3 }, [[5, 1, 2, 26, 17, 0.69]], v.key + 9),
    p.group('spur', g.tube([p.ZERO, [0.0, -21.0, 6.0], [0.0, -35.0, 16.0]], [6, 3, 0.7], 7, v.base),
      Array.from({ length: v.id === 'columbine' || v.genus === 'Aquilegia' ? 5 : 1 }, (_, k) => g.pose(p.ZERO, ((k + 1) * g.TAU) / 5)))] : [];
  return [ring(v, spec, n, 48, width, cup ? 0.54 : crinkle ? 0.29 : 0.13), ...center, ...extra];
}
function marsh_marigold(v) {
  const blade = { ...palette(v), point: 0.41, flare: 0.51, fold: 0.048, curl: -0.055, twist: 0.021, frill: 0.012 };
  const pistils = range(0, 7).map((i) => {
    const a = (i * g.TAU) / 8;
    return g.pose(g.radial(a, 3.8, 8), a, -0.37, 1.68, 5.1, 1.68);
  });
  return [p.bead('receptacle', v.base, 8, 5, 2),
    p.ring('flower-sepal', blade, [[5, 3, 2, 47, 32, 0.2 + 1.16 * (1 - v.opening)]], v.key),
    p.group('pistil', p.ball([0.8, 0.71, 0.16], 8), pistils),
    ...p.stamens(48, 15, 11, 3, p.GOLD, v.key)];
}
// A cushion of tubular florets on an involucre. Share one small fluted mesh
// across the head, including on densely stacked flowering spikes.
function discoid(v) {
  const points = [];
  for (let i = 0; i <= 6; i++)
    for (let j = 0; j <= 9; j++) {
      const u = i / 6.0, a = (j * g.TAU) / 10, rim = u ** 5.0, tooth = j % 2;
      points.push(g.vertex(g.radial(-a, 1.8 + u + rim * (2.7 - 0.9 * tooth) * v.opening, 23 * u + rim * (6 - 5 * tooth)),
        p.mix(mul(v.tip, 0.61), v.tip, u)));
    }
  const floret = g.grid(6, 10, true, points);
  const cells = range(0, 33).map((i) => {
    const a = i * 2.39996, t = Math.sqrt((i + 0.5) / 34);
    return g.pose(g.radial(a, 19 * t, 22 + 11 * Math.sqrt(1 - t * t)), a, -t * (0.35 + 0.47 * v.opening), 1, 0.81 + 0.31 * g.random(v.key + i), 1);
  });
  return [p.bead('receptacle', p.mix(v.green, v.tip, 0.26), 21, 21, 17), p.group('flower-tube', floret, cells)];
}
// Edelweiss carries several small capitula inside a star of felted bracts.
function edelweiss(v) {
  const points = [];
  for (let i = 0; i <= 20; i++)
    for (let j = 0; j <= 10; j++) {
      const u = i / 20.0, d = j / 5.0 - 1, arch = Math.sin(Math.PI * u);
      const w = 0.45 + 9.4 * max(0, arch) ** 0.59 * (0.8 + 0.44 * u);
      points.push(g.vertex([w * d, arch * (2 * d * d + u * d) - 2 * u * u, 47 * u], p.mix(v.green, v.tip, 0.43 + 0.52 * u)));
    }
  const face = g.grid(20, 10, false, points);
  const bracts = range(0, 10).map((i) => {
    const k = i + v.key, outer = i < 7;
    const a = ((outer ? i : (i - 7) * 2 + 0.5) * g.TAU) / 7 + 0.056 * g.random(k + 3);
    const rise = (outer ? 0.04 : 0.25) + 0.16 * g.random(k) + 0.34 * (1 - v.opening);
    const len = (outer ? 0.78 : 0.49) + 0.24 * g.random(k + 18);
    return g.pose(g.radial(a, 4, outer ? 0 : 2), a, rise, 0.72 + 0.28 * g.random(k + 4), len, len);
  });
  const heads = range(0, 6).map((i) => {
    const a = (g.TAU * i) / 6 + 0.18 * g.random(v.key + i), h = i === 0 ? 20 : 15 + 3 * g.random(v.key + i);
    return g.pose(g.radial(a, i === 0 ? 0 : 13.2, h), a, i === 0 ? 0 : -0.39);
  });
  const florets = range(0, 12).map((i) => {
    const u = Math.sqrt(i / 13.0), a = i * 2.4;
    return g.pose(g.radial(a, 5.2 * u, 4.8 - 1.57 * u * u), a, -0.35 * u, 0.88, 1.14 + 1.83 * g.random(v.key + i), 0.88);
  });
  const tuft = p.group('disc', g.velvet(p.ball([0.79, 0.77, 0.51], 11), 390, 0.33, 0.035), [g.pose(p.ZERO, 0, 0, 6.3, 5, 6.3)]);
  const necks = heads.map((m) => {
    const pos = m.slice(12, 15);
    return g.tube([p.ZERO, mul(pos, 0.69), pos], [2.4, 3.5, 4.5], 8, v.green);
  });
  return [p.bead('receptacle', v.green, 7.2, 5, 2), p.single('pedicel', g.merge(necks)),
    p.group('flower-bract', g.velvet(face, 950, 1.13, 0.14), bracts),
    ...p.place([tuft, p.group('floret', p.ball(v.base, 6), florets)], heads)];
}
// The globeflower keeps its petal-like sepals wrapped over the centre even
// at full bloom. Each whorl follows a separate spherical surface.
function globe(v) {
  const layers = range(0, 3).map((k) => {
    const r = 49 - 3.8 * k, n = k === 0 ? 4 : 5;
    const stop = [1.66, 2.40, 2.81, 2.99][k] + 0.055 * (1 - v.opening) - 0.74 * v.wilt;
    const points = [];
    for (let i = 0; i <= 24; i++)
      for (let j = 0; j <= 20; j++) {
        const t = i / 24.0, d = j / 10.0 - 1.0, a = (0.984 * Math.PI * d) / n + 0.29 * t;
        const u = 0.097 + t * stop - 0.39 * t ** 5.0 * d * d + 0.12 * t ** 5.0 * Math.sin(3 * d + 2 * k);
        const grain = Math.cos(23 * d + t), radius = r * (1 + 0.004 * grain * t + (k === 0 ? 0.11 : 0.043) * t ** 6.0);
        const col = p.mix(v.base, v.tip, 0.26 + 0.36 * t + 0.27 * t ** 6.0 + 0.062 * k);
        points.push(g.vertex(g.radial(a, radius * Math.sin(u), 44 - 0.91 * radius * Math.cos(u)), mul(col, 0.977 + 0.021 * grain)));
      }
    const blade = g.grid(24, 20, false, points);
    return p.group('flower-sepal' + k, blade, range(0, n - 1).map((j) =>
      g.pose(p.ZERO, (j * g.TAU) / n + k * 0.72, 0.033 * (g.random(v.key + j) - 0.5))));
  });
  const nectaries = p.ring('nectary', { base: v.base, tip: v.tip, point: 0.69, fold: 0.08 }, [[13, 9, 8, 46, 4, 1.31]], v.key);
  return [p.bead('receptacle', v.base, 13, 9, 3), ...layers, nectaries, ...p.stamens(38, 19, 34, 8, p.GOLD, v.key)];
}
// Keep the white margin on each of the five blades as the bowl opens.
function meadowfoam(v) {
  const points = [];
  for (let i = 0; i <= 23; i++)
    for (let j = 0; j <= 16; j++) {
      const t = i / 23.0, d = j / 8.0 - 1;
      const x = t - (0.19 * d ** 4 + 0.054 * Math.exp(-56 * d * d)) * t ** 6.0;
      const rise = 0.36 + 0.27 * t + (1.0 - v.opening) * 0.86;
      const a = d * (0.53 + 0.076 * Math.sin(Math.PI * t));
      const edge = max(0, min(1, (x - 0.61 + 0.019 * Math.cos(14 * d)) * 26));
      const tone = mul(p.mix(v.base, v.tip, edge), 0.95 + 0.045 * Math.cos(19 * d));
      points.push(g.vertex(g.radial(a, 2 + 56 * x * Math.cos(rise), 3 + 56 * x * Math.sin(rise) + t * d * d * 2), tone));
    }
  const blade = g.grid(23, 16, false, points);
  return [p.bead('calyx', v.green, 6.7, 6, 0), p.bead('ovary', v.base, 4, 6, 6),
    p.group('flower-petal', blade, range(0, 4).map((i) => g.pose(p.ZERO, (i * g.TAU) / 5, 0.12 * (g.random(v.key + i) - 0.5)))),
    ...p.stamens(10, 12, 19, 4, p.GOLD, v.key)];
}
function composite(v) {
  const n = v.origin != null && v.count >= 6 && v.diameter <= 36 ? Math.min(16, v.petals) : v.petals;
  const ray = v.form === 'ray', lotus = v.form === 'lotus', torch = v.form === 'torch';
  const frilly = among(v.form, ['frill', 'pom']);
  const small = v.origin != null && v.count >= 6 && v.diameter <= 36;
  const rows = small && frilly ? 2 : small && ray ? 1 : ray ? (n > 20 ? 2 : 1) : frilly ? 7 : torch ? 6 : v.id === 'sacred-lotus' ? 2 : 4;
  const colors = v.id === 'cape-daisy' ? [0.18, 0.06, 0.34] : among(v.id, ['black-eyed-susan', 'gerbera', 'blanket-flower']) ? [0.24, 0.076, 0.032] : p.GOLD;
  const tiers = Array.from({ length: rows }, (_, j) => {
    const t = j / rows;
    const width = ray ? 168 / n : v.id === 'sacred-lotus' ? 36 : lotus || torch ? 26 : 266 / n;
    const angle = (v.id === 'sacred-lotus' ? 0.23 : 0.0) + (1.0 - v.opening) * 1.11 * (1 - t) + t * (ray ? 0.41 : 1.59);
    return [n, ray ? 13 : 7 - 6 * t, 11 * t, ray ? 37 - 9 * t : 46 - 19 * t, width * (1 - 0.49 * t), angle];
  });
  const petals = tiers.flatMap((row, j) => {
    const t = j / rows;
    const spec = {
      ...palette(v), phase: j * 2.4, tip: p.mix(v.tip, v.base, t * 0.41),
      point: lotus || torch || v.id === 'strawflower' || v.id === 'gazania' ? 0.72 : 0.42,
      curl: torch ? -0.19 : ray ? -0.09 : 0.17,
      frill: frilly ? 0.087 : 0.022, fold: ray ? 0.061 : 0.18,
      flare: frilly ? 1.1 : 0.42, twist: v.id === 'gardenia' ? 0.28 : 0.066,
      mark: among(v.id, ['blanket-flower', 'gazania']) ? 'eye' : '',
    };
    return rows === 1 ? [p.ring('flower0', spec, [row], v.key)] : p.tier('flower' + String(j), spec, tiers, j, v.key + j, v.variation);
  });
  let core;
  if (ray) core = p.disc(small ? 26 : 129, 15, v.id === 'black-eyed-susan' ? 14 : 7, colors, p.mix(colors, p.GOLD, 0.54));
  else if (lotus) core = [...p.stamens(76, 16, 22, 3, p.GOLD, v.key),
    p.single('pod', g.tube([p.ZERO, [0.0, 22.0, 0.0], [0.0, 22.4, 0.0]], [4, 9, 0.1], 22, [0.99, 0.78, 0.14])),
    p.group('seed', p.ball([0.71, 0.5, 0.05], 6), Array.from({ length: 17 }, (_, k) => {
      const i = k + 1;
      return p.scaled(g.radial(i * 2.4, Math.sqrt(i) * 1.82, 22.2), 0, 0, 0.73);
    }))];
  else if (torch) core = [p.ring('flower-spike', { ...palette(v), point: 0.72, fold: 0.26 },
    [[11, 6, 10, 32, 9, 1.21], [8, 4, 12, 35, 8, 1.46], [5, 1, 12, 39, 7, 1.54]], v.key)];
  else core = [p.bead('eye', v.base, 6, 9, 10)];
  return [p.sepals(v.key), ...petals, ...core];
}

// Fused petals flare from a narrow tube. The radius and scalloped rim vary independently.
function tube(v, t, a) {
  const f = v.form;
  const angel = v.id === 'angel-trumpet';
  const tobacco = v.id === 'flowering-tobacco';
  const rim = t ** 5.0;
  const lobe = Math.cos(a * v.petals);
  const dry = v.old ? 0.49 * rim * (1 + 0.31 * Math.sin(12 * a)) : 0.0;
  const r = angel ? 3.1 + 7 * t + 12 * t ** 3.0 + rim * (23 + 5.1 * lobe)
    : tobacco ? 2.3 + 3.1 * t + 35 * t ** 10.0 * (0.81 + 0.19 * lobe)
    : f === 'urn' ? 2 + 30 * Math.sin(2.59 * t) + 4 * rim * lobe
    : f === 'bell' ? 4 + 24 * Math.sin(2.1 * t) + rim * (11 + 5 * lobe)
    : f === 'trumpet' ? 7 + 7 * t + rim * (7 + 1.5 * Math.cos(15 * a))
    : f === 'tube' ? 3 + 6 * t + rim * (16 + 4 * lobe)
    : 3 + 9 * t + t ** 3.0 * (34 + 5 * lobe);
  const h = angel ? 126 * t - 17 * rim : tobacco ? 98 * t - 19 * rim : f === 'trumpet' ? 45 * t : f === 'funnel' ? 59 * (1.0 - (1.0 - t) ** 2.1) : 76 * t;
  const stripe = (0.5 + 0.5 * lobe) ** 7.0;
  const offset = angel ? 21 * stripe - 10 : tobacco ? 2.7 * lobe : 6 * lobe;
  // Offset the pale checks up the six ridges of a snake's-head bell.
  let colour;
  if (v.sourceForm === 'fritillary') {
    const check = Math.cos(12 * a + 0.6 * Math.sin(11 * t)) * Math.cos(10 * Math.PI * t + 0.72 * lobe);
    colour = p.mix(mul(v.tip, 0.78), [0.98, 0.79, 0.85], (0.42 + 0.39 * check) * Math.sin(t * Math.PI) ** 0.42);
  } else colour = p.mix(v.base, v.tip, angel ? t ** 0.43 : t * t);
  const color = mul(colour, 0.90 + 0.054 * lobe + 0.016 * Math.cos(28 * a) + 0.018 * Math.cos(49 * a - 7 * t));
  // Spent agapanthus retains narrow, papery florets on the umbel.
  const bleach = v.id === 'agapanthus' ? v.wilt ** 2 : 0.0;
  const flesh = bleach > 0 ? p.mix(color, [0.86, 0.73, 0.49], 0.92 * bleach) : angel ? p.mix(color, [0.73, 0.78, 0.32], stripe * (1 - t) * 0.43) : color;
  return g.vertex(g.radial(-a - 0.46 * t * t, r * (1 - dry) * (1 - (1 - v.opening) * t) * (1 - bleach * t * (0.47 + 0.22 * lobe)), h + rim * (offset - 18 * dry)),
    p.mix(flesh, [0.56, 0.34, 0.12], dry));
}
function tubular(v) {
  const trumpet = v.form === 'trumpet';
  const long = v.id === 'angel-trumpet';
  const sides = v.sourceForm === 'fritillary' ? 96 : long || v.id === 'flowering-tobacco' ? 90 : 48;
  const rows = v.sourceForm === 'fritillary' ? 40 : long ? 34 : 22;
  const extra = trumpet ? [p.ring('flower', { ...palette(v), point: 0.59, fold: 0.14 },
    [[6, 7.3, 0, 44, 31, 0.07 + 0.91 * (1 - v.opening)]], v.key)] : [];
  const points = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= sides - 1; j++) points.push(tube(v, i / rows, (j * g.TAU) / sides));
  return [...extra, p.single('flower-tube', g.grid(rows, sides, true, points)), p.bead('throat', v.base, 2.3, 2, 4),
    ...p.stamens(5, 4.7, long ? 89 : trumpet ? 28 : 43, 1, p.CREAM, v.key)];
}
function filament(v) {
  const flame = v.form === 'flame', puff = v.form === 'puff', fuchsia = v.form === 'fuchsia';
  const n = puff ? 72 : flame ? 10 : 7;
  const h = flame ? 96 : fuchsia ? 96 : puff ? 56 : 74;
  const color = v.id === 'kahili-ginger' || flame ? [0.96, 0.12, 0.036] : v.tip;
  const ends = Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996, t = Math.sqrt((i + 1.0) / n);
    return g.radial(a, t * (puff ? 51 : fuchsia ? 7 : 37), h * (1 - 0.42 * t * t));
  });
  const paths = ends.map((end) => g.tube([p.ZERO, add(mul(end, 0.4), [0.0, 5.0, 0.0]), add(mul(end, 0.79), [0.0, 6.0, 0.0]), end],
    [0.63, 0.51, 0.44, 0.29], 5, color));
  const extra = puff ? [] : fuchsia
    ? [p.single('flower-neck', g.tube([p.ZERO, [0.0, 18.0, 0.0], [0.0, 35.0, 0.0]], [3, 5, 7], 14, v.tip)),
      p.ring('flower', { ...palette(v), point: 0.88, curl: -0.31 }, [[4, 6, 33, 39, 13, 0.56 + (1 - v.opening)]], v.key),
      p.ring('flower-skirt', { base: v.tip, tip: v.base, old: v.old, point: 0.41, fold: 0.28 }, [[4, 3, 33, 31, 18, 1.29]], v.key)]
    : [ring(v, { point: flame ? 0.42 : 0.68, flare: 0.87, frill: 0.045, curl: flame ? 0.08 : -0.51 },
      v.petals, 46, flame ? 33 : v.id === 'kahili-ginger' ? 7 : 10, 0.31)];
  return [...extra, p.single('filament', g.merge(paths)), p.group('anther', p.ball(puff ? v.tip : p.GOLD, 6),
    ends.map((end) => p.scaled(end, 0, 0, puff ? 0.64 : 1.36)))];
}

// Three papery bracts enclose three short, cream-coloured flowers.
function paper(v) {
  const show = v.form === 'show';
  const n = show ? 1 : 3;
  const faces = Array.from({ length: n }, (_, j) => {
    const a = (j * g.TAU) / n;
    return g.pose(g.radial(a, 3, 0), a, 0.49 + 0.91 * (1 - v.opening), 36, 46, 46);
  });
  const base = Array.from({ length: n }, (_, j) => {
    const a = (j * g.TAU) / n;
    return g.radial(a, 6, 24 + 3 * Math.sin(a));
  });
  const poses = [];
  for (const end of base) for (let i = 0; i <= 4; i++) poses.push(g.pose(end, (i * g.TAU) / 5, 0.39, 5, 6, 6));
  return [p.group('flower-bract', p.blade({ ...palette(v), point: 0.72, fold: 0.33, curl: 0.15, twist: 0.11 }, v.key), faces),
    p.single('trumpet', g.merge(base.map((end) => g.tube([p.ZERO, mul(end, 0.88), end], [1.8, 1.3, 3.2], 7, p.CREAM)))),
    p.group('flower', p.blade({ tip: show ? p.GOLD : p.CREAM, base: p.GOLD, point: 0.49 }), poses)];
}
// The two sides of a heliconia bract meet in a keel with an upturned tip.
function keel(v, t, d) {
  const taper = Math.sin(Math.PI * t);
  const edge = d * d * taper;
  const hanging = v.layout === 'pendant';
  const lip = hanging ? [0.81, 0.91, 0.17] : v.id === 'lobster-claw' ? [0.39, 0.68, 0.09] : p.GOLD;
  const pigment = p.mix(v.base, v.tip, min(1.0, 2.3 * t));
  const col = p.mix(pigment, lip, min(1.0, max(0.0, 7.0 * t - 5.2 + 0.42 * edge)));
  const h = hanging ? 15 * t - 46 * t * t : 35 * t * t - 14 * t;
  return g.vertex([d * (0.23 + 11 * taper), h + 22 * edge - 4 * taper, t * (79 - 8 * d * d * taper)], mul(col, 0.84 + 0.15 * d * d));
}
function heliconia(v) {
  const tilt = v.layout === 'pendant' ? -0.56 : 0.33;
  const pitch = tilt + (1 - v.opening) * 0.67;
  const points = [];
  for (let i = 0; i <= 28; i++) for (let j = 0; j <= 16; j++) points.push(keel(v, i / 28.0, j / 8.0 - 1));
  const bract = g.grid(28, 16, false, points);
  return [p.group('flower-bract', bract, [g.pose(p.ZERO, 0, pitch)]),
    p.group('flower-tip', p.ball(p.GOLD, 10), [0, 1, 2].map((i) => g.pose([i * 4.7 - 4.7, 13.0, 9.0], 0, pitch + 0.58 + 0.21 * i, 1.95, 2.1, 14)))];
}
function ginger(v) {
  const broad = v.id === 'shampoo-ginger' || v.id === 'siam-tulip';
  const spec = { ...palette(v), point: broad ? 0.45 : 0.68, fold: 0.33, curl: 0.31, twist: 0.073 };
  const tongue = v.id === 'wax-ginger' && v.stage === 'open' ? [p.ring('flower-lip',
    { base: [0.92, 0.13, 0.01], tip: p.GOLD, point: 0.65, fold: 0.4 }, [[3, 5.5, 1, 42, 9, 1.27]], v.key)] : [];
  return [p.group('flower-bract', p.blade(spec), [g.pose(p.ZERO, 0.0, 0.41 + (1 - v.opening) * 0.37, broad ? 61 : 49, 55, 55)]), ...tongue,
    p.bead('flower-core', v.base, 4.4, 8.4, 9.4)];
}
// Protective green whorl hugs the base of a flower instead of a bare stalk tip.
function cup(v) {
  const long = v.id === 'angel-trumpet';
  const narrow = among(v.form, ['funnel', 'pin', 'tube', 'bell', 'hood', 'lip', 'pea']);
  const h = long ? 41 : narrow ? 13 : 6;
  const r = long ? 6.3 : narrow ? 4.8 : 8.7;
  const n = v.form === 'ray' ? 12 : 5;
  const points = [];
  for (let i = 0; i <= 12; i++)
    for (let j = 0; j <= 29; j++) {
      const a = (j * g.TAU) / 30, t = i / 12.0, ridge = Math.cos(n * a), tip = t ** 4.0;
      points.push(g.vertex(g.radial(-a, r * (0.28 + 0.79 * t ** 0.55 + 0.08 * ridge * t), h * (t + tip * 0.17 * ridge) - 2),
        mul([0.31, 0.47, 0.135], 0.65 + 0.34 * t + 0.11 * ridge)));
    }
  return p.single('calyx', g.grid(12, 30, true, points));
}
// The stalk enters the top of the nodding tube. The five lobes turn back
// alongside the stalk, leaving room for its curve.
function cyclamen(v) {
  const points = [];
  for (let i = 0; i <= 24; i++)
    for (let j = 0; j <= 12; j++) {
      const u = i / 24.0, d = j / 6.0 - 1, w = 5.0 * (1 - u) + 13.0 * Math.sin(Math.PI * u) ** 0.74;
      const twist = 0.51 * u + 0.17 * d;
      const y = 12 - 76 * u * (0.43 + 0.57 * v.opening) + 3.1 * d * d * Math.sin(Math.PI * u);
      const reach = 6 + 13 * Math.sin(u * 1.64) + 9 * u * u + 1.9 * d * d - 2.4 * v.wilt * u;
      points.push(g.vertex(add(g.radial(0.26 * u, reach + w * d * Math.sin(twist), y), [w * d * Math.cos(twist), 0, 0]),
        mul(p.mix(v.base, v.tip, min(1.0, 7 * u)), 0.98 - 0.08 * d * d)));
    }
  const lobes = g.grid(24, 12, false, points);
  const ring = [];
  for (let i = 0; i <= 10; i++)
    for (let j = 0; j <= 29; j++) {
      const t = i / 10.0;
      ring.push(g.vertex(g.radial((-j * g.TAU) / 30, 3 + 3 * t + 2 * Math.sin(Math.PI * t), 12 * t), p.mix(v.tip, v.base, t)));
    }
  const throat = g.grid(10, 30, true, ring);
  return [p.bead('calyx', [0.32, 0.38, 0.15], 4.0, 3.3, 0.8), p.single('flower-tube', throat),
    p.group('flower', lobes, range(0, 4).map((i) => g.pose(p.ZERO, (i * g.TAU) / 5, 0.0, 1.0, 0.89 + 0.15 * g.random(v.key + i), 1.0)))];
}
// A short tapered ovary seats the two whorls on the arched pedicel. The
// lower folded lip shares their base and opens towards the ground.
function ground_orchid(v) {
  const hue = p.mix(v.tip, [0.61, 0.14, 0.66], 0.37);
  const tint = { tip: hue, base: p.mix(hue, v.base, 0.34), point: 0.72, fold: 0.19, old: v.old };
  const lift = 0.86 * (1 - v.opening);
  const points = [];
  for (let i = 0; i <= 22; i++)
    for (let j = 0; j <= 18; j++) {
      const u = i / 22.0, d = j / 9.0 - 1, edge = Math.abs(d), r = 1.2 + 14 * Math.sin(u * 2.1);
      const ridges = Math.cos(5 * Math.PI * d) * Math.sin(Math.PI * u);
      const y = 8 + 53 * u - 15 * u * u + 3 * edge * Math.sin(3 * u);
      const z = -4 - 24 * u * u + 16 * edge * edge * Math.sin(3 * u) + 1.6 * ridges + 1.8 * Math.sin(25 * d) * u ** 6.0;
      const c = p.mix(v.base, hue, min(1.0, d * d + u ** 6.0));
      points.push(g.vertex([r * d, y, z], mul(c, 0.92 + 0.075 * ridges)));
    }
  const lip = g.grid(22, 18, false, points);
  return [cup(v),
    p.ring('flower-sepal', tint, [[3, 1.5, 6, 49, 16, 0.38 + lift]], v.key),
    p.group('flower-wing', p.blade({ ...tint, point: 0.48, fold: 0.28 }),
      [-1, 1].map((sign) => g.pose([0.0, 7.0, 0.0], 1.13 * sign, 0.55 + lift, 26, 43, 43))),
    p.single('flower-lip', lip), p.bead('throat', v.base, 4.4, 12, 15)];
}
function snow(v) {
  const snowdrop = v.id === 'snowdrop';
  const outer = { ...palette(v), tip: p.CREAM, base: [0.76, 0.85, 0.49], point: 0.47, curl: -0.16, fold: 0.16 };
  const inside = snowdrop ? [p.ring('flower-inner', { ...outer, tip: p.GREEN, base: p.CREAM, notch: 0.056 }, [[3, 3, 15, 31, 19, 1.49]], v.key)] : [];
  return [p.bead('ovary', [0.32, 0.53, 0.13], 9, 12, 7),
    p.ring('flower', { ...outer, phase: 1.047 }, [[snowdrop ? 3 : 6, 3, 15, 58, 24, 0.86 + 0.61 * (1 - v.opening)]], v.key),
    ...inside, ...p.stamens(6, 5, 25, 16, p.GOLD, v.key)];
}
function single(v) {
  const f = v.form;
  if (f === 'rose') return c.build(v);
  if (f === 'spathe') return c.build({ ...v, id: 'calla' });
  if (f === 'iris') return special.simple({ ...v, id: 'iris' }, v.key, v.opening);
  if (among(f, ['lily', 'recurved'])) return c.lily(v);
  if (f === 'nod') return snow(v);
  if (f === 'pea') return pea(v);
  if (f === 'discoid') return discoid(v);
  if (among(f, ['lip', 'hood'])) return lips(v);
  if (among(f, ['ray', 'pom', 'frill', 'double', 'lotus', 'torch'])) return composite(v);
  if (among(f, ['bell', 'urn', 'tube', 'trumpet', 'funnel'])) return tubular(v);
  if (among(f, ['puff', 'flame', 'spider', 'fuchsia'])) return filament(v);
  if (among(f, ['paper', 'show'])) return paper(v);
  if (f === 'beak') return heliconia(v);
  if (f === 'cone') return ginger(v);
  if (f === 'butterfly')
    return [ring(v, { point: 0.41, flare: 0.88, frill: 0.048, mark: 'eye', twist: 0.18 }, v.petals, 47, 48, 0.32),
      p.ring('flower-fins', { ...palette(v), point: 0.86, phase: 0.8 }, [[3, 1, 2, 60, 9, 0.3]], v.key),
      p.single('style', g.tube([p.ZERO, [0.0, 33.0, 0.0], [0.0, 57.0, 13.0]], [1.2, 1.0, 1.5], 6, v.base))];
  return wild(v);
}
export function build(v) {
  if (v.form === 'crane') return crane.build(v);
  if (v.stage === 'bud') return buds.build(v);
  if (v.form === 'crocus') return special.simple({ ...v, id: 'crocus' }, v.key, v.opening);
  if (v.form === 'trillium') return woodland.trillium(v);
  if (v.form === 'sorrel') return woodland.sorrel(v);
  if (v.form === 'bloodroot') return woodland.bloodroot(v);
  if (v.form === 'bunchberry') return woodland.bunchberry(v);
  if (v.form === 'edelweiss') return edelweiss(v);
  if (v.form === 'globe') return globe(v);
  if (v.form === 'meadowfoam') return meadowfoam(v);
  if (v.form === 'marshMarigold') return marsh_marigold(v);
  if (v.form === 'ligulate') return heads.ligulate(v);
  if (v.form === 'campion') return campion.build(v);
  if (v.genus === 'Bletilla' && v.mount === 'curved') return ground_orchid(v);
  if (v.genus === 'Cyclamen' && v.mount === 'curved') return cyclamen(v);
  if (among(v.form, ['spathe', 'lily', 'recurved', 'beak', 'cone', 'torch', 'rose', 'iris', 'nod', 'lotus', 'paper', 'show', 'puff'])) return single(v);
  return [cup(v), ...single(v)];
}
