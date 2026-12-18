// Port of home_flora/pileus.ls: TreeGen forest-floor.js fungi. One shared
// point evaluator keeps warts on the cap, registers the lamellae and
// closes the rolled margin.
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import { add, mul, min, max, range } from '../lambda/core.js';

function cap(p, t, d, below) {
  const wave = 0.68 * Math.sin(d * 6 + p.i) + 0.32 * Math.cos(d * 13 - 2 * t);
  const rim = p.funnel ? 0.13 : p.f === 'deceiver' ? 0.092 : 0.035;
  const width = p.r * (0.003 + 0.997 * t) * (1 + rim * wave) * (0.59 + 0.41 * p.expand - 0.16 * p.wilt);
  const folds = p.funnel ? 0.044 : 0.012;
  const gills = p.f === 'bolete' ? 0.0 : 0.019 * Math.sin(d * (p.funnel ? 26 : 52));
  const dome = p.f === 'panther' ? 0.184 : p.f === 'deceiver' ? 0.107 : p.f === 'bolete' ? 0.293
    : p.f === 'bonnet' ? 0.092 + 0.27 * (1 - p.expand) : p.f === 'parasol' ? 0.224
    : ['russula', 'indigo'].includes(p.f) ? 0.145 : p.f === 'agaric' ? 0.138 + 0.143 * (1 - p.h) : 0.295;
  const crown = p.f === 'bonnet' ? 1 - t ** 3 : Math.sqrt(max(0.0, 1 - t * t));
  const dip = p.f === 'bonnet' ? -0.071 * (1 - t) ** 2 : p.f === 'russula' ? -0.108 * (1 - t * t) ** 2
    : p.f === 'indigo' ? -0.13 * (1 - t) ** 3 : p.f === 'parasol' ? 0.095 * (1 - t) ** 7 : 0.0;
  const top = p.funnel ? 0.15 * t ** 1.5 : dome * crown + dip;
  const lower = p.funnel ? 0.27 * t ** 1.7 - 0.12 : -0.043 * (1 - t);
  const y = (below ? lower + gills * (1 - t) : top) + (0.016 + folds * t) * wave * t -
    (1 - p.expand) * 0.24 * t * t + p.wilt * (0.13 * Math.sin(d * 7 + p.i) - 0.18) * t ** 3;
  return add(p.tip, m.radial(d, width, p.h * y));
}
function pigment(p, t, d) {
  const z = Math.sin(19 * d + t * 4) * Math.cos(15 * t + 3 * Math.sin(7 * d));
  const margin = p.f === 'russula' ? [0.49, 0.013, 0.038] : p.f === 'agaric' ? [1.0, 0.25, 0.028] : p.base;
  const colour = p.f === 'russula' ? mul([0.82, 0.047, 0.134], 0.59 + 0.48 * t + 0.095 * Math.cos(65 * d) * t ** 6)
    : p.f === 'verdigris' ? b.mix([0.051, 0.161, 0.151], [0.46, 0.46, 0.3], (1 - t) ** 2)
    : p.f === 'panther' ? b.mix(p.color, [0.76, 0.43, 0.28], 0.29)
    : p.f === 'agaric' ? b.mix([0.32, 0.014, 0.006], p.color, 0.32 + t * 0.61)
    : p.f === 'bolete' ? b.mix(p.color, [0.83, 0.49, 0.16], 0.19 + 0.49 * t * t)
    : p.f === 'indigo' ? b.mix(p.color, p.base, 0.42 + 0.41 * Math.sin(37 * t + z))
    : p.f === 'shiitake' ? b.mix(p.color, p.base, max(0.0, 1 - 9 * Math.abs(z)) * 0.68)
    : p.f === 'parasol' ? b.mix(p.color, [0.18, 0.084, 0.036], max(0.0, z) ** 2 + (1 - t) ** 6)
    : p.color;
  return mul(b.mix(colour, margin, t ** 16 * 0.61), 1.08 - 0.23 * t + 0.077 * Math.sin(d * 6) + 0.086 * z);
}
function cap_grids(p) {
  const veil = ['agaric', 'panther', 'verdigris'].includes(p.f);
  const n = p.f === 'panther' ? 185 : p.f === 'verdigris' ? 114 : 43;
  const spots = !veil ? [] : range(0, n - 1).map((j) => {
    const k = p.k + 2 + 3 * j;
    const t = p.f === 'verdigris' ? 0.995 - 0.63 * b.draw(p, k) ** 6 : Math.sqrt((j + 0.1 + 0.7 * b.draw(p, k)) / n) * 0.97;
    const at = cap(p, t, m.TURN * j + 0.47 * b.signed(p, k + 1), false);
    const r = p.r * (0.014 + 0.061 * b.draw(p, k + 2)) * (['panther', 'verdigris'].includes(p.f) ? 0.69 : 1.0);
    return b.bead(p, at, r, 0.41 * r, [0.96, 0.90, 0.77], { cols: 8, rows: 5, fine: true,
      shape: (z, x) => 1 + 0.16 * Math.cos(5 * x + j) - 0.95 * z });
  });
  return [
    b.patch(21, 80, 3, (u, t) => [cap(p, t, u * b.TAU, false), pigment(p, t, u * b.TAU)], { wrap: true, minRows: 6, minCols: 12 }),
    b.patch(9, p.f === 'bolete' ? 48 : 156, 3, (u, t) => {
      const d = u * b.TAU;
      return [cap(p, 1 - t, d, true), mul(p.base, 0.86 - 0.23 * t + 0.125 * Math.cos(d * (p.funnel ? 26 : 52)))];
    }, { wrap: true, minRows: 4, minCols: 12 }),
    ...spots,
  ];
}
// Irregular recessed pits and raised ribs on Morchella, tapering scales
// above the dark deliquescent margin on Coprinus.
function ridge(z, d) {
  const v = z * 11 + 0.76 * Math.cos(6 * d + 3 * z);
  return Math.abs(Math.sin(v) * Math.sin(7 * d + 0.46 * Math.sin(9 * z + 3 * d) + 0.56 * Math.cos(3 * d + v)));
}
function inkcap(p) {
  const shag = p.f === 'ink';
  const height = p.h * (shag ? 0.53 : 0.39);
  const width = p.r * (shag ? 1.45 : 1.13);
  const path = (d, t) => {
    const flute = 0.033 * Math.sin(29 * d + 1.3 * t);
    const span = width * (1.1 - 0.24 * t + flute) * Math.sqrt(max(0.0001, 1 - t ** 3));
    return add(p.tip, m.radial(d, span, height * (t - 0.21 + 0.051 * Math.sin(9 * d) * (1 - t) ** 5)));
  };
  const body = b.patch(33, 91, 3, (u, t) => {
    const d = u * b.TAU;
    const edge = t - (shag ? 0.14 : 0.047) - 0.39 * p.wilt + 0.048 * Math.sin(13 * d);
    const cap = mul(b.mix(p.color, [0.26, 0.153, 0.085], t ** 15), 0.9 + 0.13 * Math.cos(29 * d));
    return [path(d, t), b.mix([0.009, 0.005, 0.012], cap, min(1.0, max(0.0, edge * 6)))];
  }, { wrap: true, minRows: 6, minCols: 12 });
  return [body, ...(!shag ? [] : range(0, 144).map((j) => {
    const t = 0.21 + 0.756 * j / 145, d = j * m.TURN + 0.11 * b.signed(p, j);
    const shade = min(1.0, max(0.0, (t - 0.17 - 0.42 * p.wilt) * 6));
    return b.blade(p, j, path(d, t), d, 0.16 * width, -0.13 * height, width * 0.214,
      b.mix([0.032, 0.025, 0.04], [0.98, 0.95, 0.89], shade),
      { rows: 5, cols: 3, fold: 0.46, arch: 0.013, flare: -0.48, fine: true, tile: 3 });
  }))];
}
function tall(p) {
  const morel = p.f === 'morel', puff = ['puff', 'giant'].includes(p.f), giant = p.f === 'giant';
  const l = p.h * (giant ? 0.49 : puff ? 0.38 : morel ? 0.34 : 0.29);
  const center = add(p.tip, mul(m.UP, l * (giant ? 0.91 : 0.79)));
  const body = b.bead(p, center, p.r, l, puff ? p.base : p.color, {
    rows: morel ? 63 : 34, cols: morel ? 87 : 65,
    shape: (z, d) => (morel ? 1 - 0.24 * z - 0.21 * ridge(z, d) + 0.061 * Math.cos(d * 4 + 6 * z)
      : 1 + 0.12 * z + 0.044 * Math.sin(d * 5 + 3 * z)),
    paint: (t, d, c) => (morel ? b.mix([0.066, 0.033, 0.012], p.base, (1 - ridge(Math.sin(Math.PI * (t - 0.5)), d)) ** 2)
      : mul(c, 0.81 + 0.24 * t)),
  });
  const scales = p.f !== 'puff' ? [] : range(0, 171).map((i) => {
    const z = 1.58 * i / 172 - 0.59, a = i * m.TURN;
    const axis = m.unit(m.radial(a, 1.0, 0.95 * z));
    const r = p.r * Math.sqrt(1 - z * z) * (1 + 0.12 * z + 0.044 * Math.sin(a * 5 + 3 * z));
    const at = add(center, m.radial(a, r, l * z));
    return b.bead(p, at, p.r * 0.036, p.r * (0.048 + 0.049 * z), p.base,
      { axis, rows: 3, cols: 5, fine: true, shape: (v) => 1 - 0.74 * v });
  });
  return [body, ...scales];
}
// The hollow black trumpet flares continuously from the foot.
function trumpet(p, foot, a, h, r) {
  return b.patch(42, 58, 3, (u, t) => {
    const d = u * b.TAU, v = 1 - Math.abs(2 * t - 1);
    const wave = 0.17 * Math.sin(5 * d + a) + 0.056 * Math.cos(11 * d);
    const flare = r * (0.136 + v ** 4 * (0.74 + 0.26 * p.expand + wave));
    const stem = m.radial(a + 0.32 * v, 0.16 * Math.sin(4 * v), h * v);
    const c = t < 0.5 ? b.mix(p.base, [0.32, 0.35, 0.38], v * 0.54) : mul(p.accent, 0.32 + 1.24 * v ** 3);
    return [add(add(foot, stem), m.radial(d, flare * (t < 0.5 ? 1 : 0.79 + 0.21 * v), wave * h * 0.46 * v ** 4)), c];
  }, { wrap: true, minRows: 8, minCols: 12 });
}
function mushroom(p, i) {
  const a = p.phase + i * m.TURN, k = i * 503 + 1;
  const f = p.f, capColour = b.varied(p, k, p.accent);
  const h = i === 0 ? 1.0 : 0.52 + 0.41 * b.draw(p, k + 1);
  const r = p.m.width * h * (f === 'bonnet' ? 1.29 : f === 'morel' ? 1.16 : ['chanterelle', 'cinnabar'].includes(f) ? 1.27 : 1.0);
  const long = ['morel', 'ink', 'greyink', 'puff', 'giant'].includes(f);
  const foot = m.radial(a, Math.sqrt(i) * p.m.width * (f === 'ink' ? 2.19 : long ? 1.53 : 1.32));
  if (f === 'trumpet') return [trumpet(p, foot, a, h, r)];
  const shaft = f === 'shiitake' ? 0.49 : f === 'parasol' ? 1.17 : ['chanterelle', 'cinnabar'].includes(f) ? 0.46
    : f === 'morel' ? 0.325 : f === 'giant' ? 0.095 : f === 'puff' ? 0.34 : long ? 0.51 : f === 'bolete' ? 0.57 : 0.76;
  const path = (t) => add(foot, m.radial(a, h * (0.09 * t + 0.046 * Math.sin(t * Math.PI)), t * h * shaft));
  const tip = path(1);
  const q = { ...p, base: f === 'deceiver' ? b.mix(p.base, [0.62, 0.35, 0.65], 0.43) : p.base, i, k, h, r, tip, color: capColour,
    funnel: ['chanterelle', 'cinnabar', 'trumpet'].includes(f) };
  if (f === 'giant') return tall(q);
  const thick = h * (f === 'shiitake' ? 0.119 : f === 'russula' ? 0.115 : ['chanterelle', 'cinnabar'].includes(f) ? 0.101
    : f === 'puff' ? 0.228 : ['bolete', 'giant'].includes(f) ? 0.169
    : ['ink', 'greyink', 'deceiver', 'bonnet', 'parasol'].includes(f) ? 0.036 : 0.078);
  const stem = b.sweep(p, path, (t) => thick * (1.25 - 0.58 * t + 0.16 * Math.cos(t * 6)), p.base, {
    rows: 15, cols: 22, minRows: 4,
    paint: (t, d, c) => mul(f === 'parasol' ? [0.31, 0.16, 0.079] : c, 0.69 + 0.26 * t + 0.077 * Math.sin(15 * d + 4 * t) +
      (f === 'parasol' ? 0.42 * Math.sin(23 * t + 3 * Math.sin(d * 4)) : f === 'bolete' ? 0.16 * Math.cos(17 * d + 3 * Math.sin(14 * t)) : 0.0)),
  });
  const ring = ['agaric', 'panther', 'caesar', 'olive', 'parasol', 'verdigris'].includes(f) ? [
    b.sweep(p, (t) => path(0.62 + 0.17 * t), (t) => thick * (2.06 - 1.22 * t), p.base,
      { rows: 6, cols: 31, sculpt: (pt, o, t, x) => add(pt, mul(m.UP, 0.017 * h * Math.sin(8 * x) * (1 - t))) })] : [];
  const volva = ['caesar', 'olive', 'panther', 'agaric'].includes(f) ? [
    b.bead(p, path(0.11), thick * 1.69, h * 0.118, [0.84, 0.78, 0.67], { rows: 10, cols: 17,
      shape: (z, d) => 1 + 0.13 * Math.sin(4 * d + 5 * z) })] : [];
  return [stem, ...ring, ...volva, ...(['ink', 'greyink'].includes(f) ? inkcap(q) : long ? tall(q) : cap_grids(q))];
}
export const grow = (p) => range(0, p.m.count - 1).flatMap((i) => mushroom(p, i));
