// Port of home_flora/arid_rosettes.ls: TreeGen nature/arid.js. Fleshy
// leaves use sealed grids with a separate sample for each UV seam. The
// individual rosettes share a growth stream.
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flora from './brush_bloom.js';
import * as relief from './spine_relief.js';
import { add, sub, mul, max, min, range } from '../lambda/core.js';

export const FORMS = ['agave', 'blueAgave', 'zebra', 'aeonium', 'sedum', 'pearls', 'lithops', 'thor'];

function pendant(p, acc, i) {
  const k = acc.k + (i === 0 ? 0 : 1);
  const a = p.phase + i * m.TURN, w = p.m.width;
  const sedum = p.m.form === 'sedum';
  const length = i === 0 ? 1.0 : sedum ? 0.39 + 0.61 * b.draw(p, k - 1) : 0.54 + 0.46 * b.draw(p, k - 1);
  const path = (t) => m.radial(a, 0.045 + 0.22 * Math.sqrt(t) + 0.06 * Math.sin(t * 6 + i) * t, 1 - length * t + (sedum ? 0.032 : 0.066) * Math.sin(b.TAU * t));
  const stem = b.sweep(p, path, p.m.form === 'pearls' ? 0.0033 : 0.006, p.base, { rows: 14, cols: 5 });
  const pearl = p.m.form === 'pearls';
  const n = length * (pearl ? 18 : 61);
  const count = Math.trunc(Math.ceil(n));
  const sites = pearl ? count + Math.trunc(count / 2) : count;
  const leaves = range(0, sites - 1).map((j) => {
    const dir = m.radial(j * m.TURN, 0.8, -0.6);
    const color = b.varied(p, k + 2 * j + 1, b.mix(p.base, p.accent, b.draw(p, k + 2 * j) * 0.44));
    if (pearl)
      return b.bead(p, add(path(j / (sites - 1)), mul(dir, w)), w * (0.91 + 0.11 * b.signed(p, k + j)), w * 1.05, color, {
        axis: dir, blade: true, cols: 10, rows: 7, minCols: 3, closeOnly: j % 3 === 1, fine: j === 0 && i % 2 === 1, shape: (z) => 1 - 0.37 * z ** 8,
        paint: (t, x, c) => mul(c, 0.86 + 0.25 * t - 0.56 * max(0.0, Math.cos(x)) ** 22),
      });
    return b.bead(p, add(path(j / n), mul(dir, w * 1.42 + 0.004)), w * 0.83, w * 1.42, color, {
      axis: dir, blade: true, cols: p.close ? 9 : 5, rows: p.close ? 6 : 4,
      shape: (z, a) => (1 - 0.29 * z) * (1 - 0.32 * z ** 4 + 0.062 * Math.cos(3 * a)),
      fine: j % 4 === 1, closeOnly: j % 14 === 5,
    });
  });
  // Extra close leaves do not advance the growth stream for the next stem.
  return { k: k + count * 2, parts: [...acc.parts, stem, ...leaves] };
}
// Paired lobes share a recessed fissure. Sample the translucent window
// separately from the rounded sides so it survives grazing views.
function lithops(p, acc, i) {
  const a = p.phase + i * m.TURN, k = acc.k;
  const w = p.m.width * (1 + 0.15 * b.signed(p, k + 72));
  const pt = m.radial(a, Math.sqrt(i) * 0.535, 0.0);
  const h = 0.272 + 0.114 * b.draw(p, k);
  const dir = m.radial(a), side = m.radial(a + Math.PI * 0.5);
  const halves = range(0, 1).map((j) => {
    const sign = j * 2 - 1, c = b.varied(p, k + 1 + j, p.base);
    return b.patch(p.close ? 21 : 13, p.close ? 30 : 18, 2, (u, t) => {
      const theta = -u * b.TAU, cap = max(0.0, (t - 0.63) / 0.37);
      const z = t < 0.63 ? (t / 0.63) * 0.81 : 0.81 + 0.19 * Math.sin((cap * Math.PI) / 2);
      const r = (0.57 + 0.47 * Math.sin(t * Math.PI)) * max(0.002, Math.cos((cap * Math.PI) / 2));
      const x = r * Math.cos(theta), y = r * Math.sin(theta);
      const fissure = (0.551 + 0.023 * z) * sign + 0.56 * x;
      const pos = add(add(pt, mul(add(mul(dir, fissure), mul(side, y)), w)), mul(m.UP, z * h + w * (0.033 * y - 0.136 * max(0.0, -x * sign) ** 3)));
      const mark = Math.sin(14 * y + 3 * Math.sin(x * 8 + k)) * Math.cos(12 * x + 4 * y);
      const ink = max(0.0, mark - 0.14) * max(0.0, 1.0 - r ** 7);
      const window = mul(mul(b.mix(c, [0.19, 0.093, 0.044], 0.56 - 0.34 * mark), 1 - 0.92 * ink), r > 0.83 ? 1.53 : 0.84);
      return [pos, b.mix(mul(c, 0.53 + 0.52 * z), window, min(1.0, cap * 5))];
    }, { wrap: true, blade: true, minRows: 6, minCols: 8 });
  });
  const flower = i === 0 ? flora.bloom(p, k + 3, add(pt, mul(m.UP, h - 0.013)), 0.337, p.accent, 24, 2, 0.15, { point: 0.39 }) : { k: k + 3, parts: [] };
  return { k: flower.k, parts: [...acc.parts, ...halves, ...flower.parts] };
}

function arm(p, k, at, a, h, reach, w, forks) {
  const side = m.radial(a + Math.PI / 2), bend = b.signed(p, k) * 0.039;
  const path = (t) => add(add(at, m.radial(a, reach * (1 - (1 - t) ** 3), h * t)), mul(side, bend * Math.sin(5 * t) * t));
  const n = 4 + Math.trunc(Math.floor(13 * h + 0.5));
  const tone = b.varied(p, k + 2, b.mix(p.base, p.accent, 0.08 + 0.25 * b.draw(p, k + 1)));
  const stem = b.sweep(p, path, (t) => w * (1 - 0.19 * t - 0.63 * t ** 34) * (1 - 0.046 * Math.cos(t * Math.PI * n + 0.32 * Math.sin(11 * t))), tone, {
    rows: p.close ? n * 3 : n, cols: p.close ? 15 : 10, minRows: 4, minCols: 5,
    sculpt: (pt, c, t, x) => b.mix(pt, c, -0.078 * Math.cos(5 * x)),
    paint: (t, x, c) => mul(b.mix(c, p.accent, t ** 5 * 0.47), 0.79 + 0.22 * t + 0.19 * Math.cos(5 * x)),
  });
  const cap = b.bead(p, path(1.0), w * 0.67, w * 0.81, b.mix(tone, p.accent, 0.47), { rows: 4, cols: 10, tile: 0, fine: true });
  const spines = [];
  if (p.close)
    for (let j = 1; j <= n - 1; j++)
      for (const sign of [-1, 1]) {
        const ray = m.radial(a + (j * b.TAU) / 5);
        const joint = add(path(j / n), mul(ray, w * 0.93));
        spines.push(b.stem(p, joint, add(add(joint, mul(ray, w * 0.62)), mul(m.UP, sign * w * 0.28)), w * 0.107, w * 0.004, m.linear('#582919'), { cols: 3, fine: true, closeOnly: j % 2 === 1 }));
      }
  const children = forks === 0 ? [] : range(0, forks - 1).flatMap((j) => {
    const z = k + 3 + 7 * j, t = 0.19 + (0.46 * (j + b.draw(p, z))) / forks;
    return arm(p, z + 4, path(t), a + (j % 2 === 1 ? -1 : 1) * (0.87 + b.draw(p, z + 1)),
      h * (1 - t) * (0.62 + b.draw(p, z + 2) * 0.43), 0.074 + b.draw(p, z + 3) * 0.095, w * 0.79, 0);
  });
  const buds = k % 3 !== 0 || !p.flowering ? [] : range(0, 4).map((j) => {
    const pt = add(path(0.81 + 0.034 * j), m.radial(j * m.TURN, w * 0.81));
    return b.bead(p, pt, w * 0.38, w * 0.42, m.linear('#b9343d'), { rows: 4, cols: 5, closeOnly: true });
  });
  return [relief.shoot(stem, 1, 'pair', a + b.TAU / 5, b.TAU / 5, 1 / n, 1 / n, n - 1), cap, ...spines, ...buds, ...children];
}
function thorn(p, i) {
  const k = 1 + i * 21 + Math.trunc(i / 2) * 7;
  const a = p.phase + m.TURN * i + b.signed(p, k) * 0.18, u = Math.sqrt(i / p.m.count);
  return arm(p, k + 4, m.radial(a, u * 0.28), a, 0.99 - 0.35 * u * u + b.signed(p, k + 1) * 0.13,
    u * (0.32 + 0.18 * b.draw(p, k + 2)), p.m.width * (0.94 + 0.17 * b.signed(p, k + 3)), 2 + (i % 2));
}

function leaf(p, k, at, s, i, j) {
  const f = p.m.form, t = i / p.m.count, zebra = p.m.form === 'zebra';
  const a = p.phase + i * m.TURN + j + 0.044 * b.signed(p, k + 357);
  const l = s * (1 - (p.sword ? 0.31 : p.wide ? 0.81 : 0.48) * t ** 3) * (0.94 + b.draw(p, k) * 0.12);
  const h = l * ((p.wide ? -0.17 : zebra ? 0.43 : p.tequila ? 0.175 : 0.09) + (p.wide ? 0.87 * t * t : 1.23 * t) + 0.055 * b.signed(p, k + 1)), r = l * (1 - t * 0.87);
  const c = b.varied(p, k + 2, p.base);
  const dir = m.radial(a), side = m.radial(a + Math.PI / 2);
  const mid = (u) => add(add(sub(at, mul(m.UP, p.wide ? (1 - t) * 0.024 : 0.0)), mul(dir, r * (u + 0.06 * Math.sin(u * Math.PI)))),
    mul(m.UP, h * u + (p.sword ? (p.tequila ? 0.063 : 0.22) * (1 - t) + 0.047 * Math.sin(i * 7) : -0.066) * l * Math.sin(Math.PI * u)));
  // A rosette shares a crown, not a full blade cross-section. Ease
  // out of the insertion before opening the fleshy margins.
  const neck = (u) => min(1.0, 0.026 + u * (zebra ? 1.42 : p.wide ? 1.86 : 2.62));
  const width = (u) => s * p.m.width * neck(u) * (0.012 + (zebra ? (1 - u) ** 0.71 * (1.09 + 0.46 * Math.sin(Math.PI * u))
    : p.wide ? Math.sin(Math.PI * u) ** 0.38 * (0.49 + u) * 1.61
    : (0.7 + 0.48 * Math.sin(u * Math.PI)) * (1 - u) ** 0.52));
  const blade = b.patch(zebra && p.close ? 48 : p.close ? 16 : 10, p.close ? 12 : 8, 2, (x, u, jj, ii) => {
    const q = Math.cos(x * b.TAU), y = -Math.sin(x * b.TAU), w = width(u);
    // Fasciata has raised, broken transverse stripes on the outer face.
    const band = zebra && y < 0
      ? max(0.0, Math.cos(72 * u + 1.95 * q * q + 0.36 * Math.sin(q * 12 + u * 35 + k))) ** 1.36 * Math.sqrt(-y) * (u > 0.88 || Math.sin(q * 73 + jj * 18 + ii * 4) > 0.91 ? 0.14 : 1.0)
      : 0.0;
    const thick = p.sword ? 0.21 * y - 0.078 * (1 - q * q) : zebra ? y * 0.49 - 0.162 * band : p.wide ? 0.167 * y : 0.27 * y;
    const pt = add(add(add(mid(u), mul(side, w * q)), mul(m.UP, w * (0.27 * q * q + thick))), mul(dir, -w * thick * t));
    const amount = f === 'aeonium' ? 0.93 * t ** 9 : zebra ? min(1.0, 1.77 * band)
      : p.wide ? min(1.0, u ** 5 + 0.39 * Math.abs(q) ** 8) : p.sword ? 0.066 * u : 0.25 * u;
    return [pt, mul(b.mix(c, p.accent, amount), 0.62 + 0.49 * u + 0.12 * y)];
  }, {
    wrap: true, minRows: 4, minCols: zebra || p.wide ? 4 : 5,
    fine: (p.wide && i % 4 === 1 && t > 0.5) || (zebra && t > 0.8 && i % 3 === 1) || (p.sword && i % 6 === 3 && t > 0.67),
  });
  const teeth = [];
  if (p.sword && p.close)
    for (let z = 1; z <= 14; z++)
      for (const sign of [-1, 1]) {
        const pt = blade.points[z * (blade.cols + 1) + (sign === 1 ? 0 : Math.trunc(blade.cols / 2))].p;
        const scale = (p.tequila ? 0.006 : 0.009) + 0.004 * b.signed(p, k + 123 + z);
        teeth.push(b.sweep(p, (v) => add(pt, mul(add(mul(side, sign * v), mul(dir, 1.3 * v * v - 0.58 * v)), scale)), (v) => 0.004 * (1 - 0.97 * v), p.horn,
          { rows: 3, cols: 4, fine: true, closeOnly: z % 3 !== 0 }));
      }
  const point = p.sword ? [b.stem(p, mid(0.975), add(mid(1.0), mul(sub(mid(1.0), mid(0.94)), 0.72)), 0.007, 0.0002, p.horn, { cols: 5, fine: true })] : [];
  return [{ ...blade, blade: true, carry: teeth.length + point.length }, ...teeth, ...point];
}
function rosette(p, j) {
  const aeonium = p.m.form === 'aeonium';
  const k = 1 + j * 3 * p.m.count + (aeonium ? 0 : j);
  const at = aeonium ? m.radial(j * m.TURN, 0.404 * Math.sqrt(j), 0.93 - 0.111 * j)
    : m.radial(j * m.TURN, j === 0 ? 0.0 : 0.72 + 0.08 * b.draw(p, k - 1));
  const stem = aeonium ? [b.sweep(p, (t) => add(mul(at, t), m.radial(j * m.TURN, 0.069 * Math.sin(Math.PI * t))), (t) => 0.044 - 0.019 * t + 0.002 * Math.sin(53 * t), m.linear('#986949'),
    { rows: 21, cols: 9, paint: (t, a, c) => mul(c, 0.93 + 0.16 * Math.cos(56 * t + a * 2)) })] : [];
  const s = aeonium ? 0.359 : 1.0;
  return [...stem, ...range(0, p.m.count - 1).flatMap((i) => leaf(p, k + i * 3, at, s, i, j))];
}
export function grow(settings) {
  const f = settings.m.form;
  const p = { ...settings, wide: f === 'aeonium' };
  const n = p.m.count;
  if (f === 'blueAgave') return rosette({ ...p, tequila: true, sword: true, horn: m.linear('#774333'), base: m.linear('#739699') }, 0);
  if (f === 'agave') return rosette({ ...p, sword: true, horn: m.linear('#66341f'), base: m.linear('#729292') }, 0);
  if (f === 'thor') return range(0, n - 1).flatMap((i) => thorn(p, i));
  if (['pearls', 'sedum', 'lithops'].includes(f))
    return range(0, n - 1).reduce((acc, i) => (f === 'lithops' ? lithops(p, acc, i) : pendant(p, acc, i)), { k: 1, parts: [] }).parts;
  const stems = f === 'aeonium' ? 5 : 1;
  return range(0, stems - 1).flatMap((i) => rosette(p, i));
}
