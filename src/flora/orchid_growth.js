// Port of home_flora/orchid_growth.ls: pseudobulbs, stems, aerial roots and
// inflorescence placement from TreeGen nature/epiphytes.js and
// madagascar-flowers.js.
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import * as flora from './orchid.js';
import * as stalk from './flower_stalk.js';
import { add, sub, mul, min, or, range } from '../lambda/core.js';

export const FORMS = ['moth', 'cooktown', 'oncidium', 'cattleya', 'purpurata', 'coccinea', 'sesquipedale', 'eburneum',
  'leonis', 'magdalenae', 'citrata', 'articulata', 'fastuosa', 'viguieri'];

function raceme(p, k, top, j, n) {
  const a = p.chain ? p.phase + 1.27 + j * 2.96 : p.phase + 1.19 + j * 2.32 + (p.low ? 1.786 : 0.0);
  const start = mul(top, p.chain ? 0.29 : 0.758);
  const reach = p.f === 'fastuosa' ? 0.326 : p.tiny ? 0.311 : p.chain ? 0.433 : p.fan ? 0.353 : p.erect ? 0.717 : p.f === 'sesquipedale' ? 0.54 : 0.417;
  const rise = p.f === 'fastuosa' ? -0.296 : p.tiny ? -0.697 : p.chain ? -0.45 : p.low ? 0.22 : p.erect ? 0.703 : 0.19;
  // A pendent raceme leaves the crown below the blades. An upright
  // inflorescence needs enough outward travel to clear the top leaf.
  const arch = p.chain ? 0.054 : p.erect ? 0.181 : 0.108;
  const path = (t) => add(start, m.radial(a, reach * t ** 0.786 + (p.chain ? 0.121 : 0.068) * Math.sin(Math.PI * t), rise * t + arch * Math.sin(Math.PI * t)));
  const spur = p.f === 'sesquipedale' ? 0.578 : p.f === 'articulata' ? 0.297 : p.tiny ? 0.053
    : p.fan ? 0.296 : p.erect ? 0.104 : 0.214;
  const interval = (p.chain ? 0.873 : p.erect ? 0.81 : 0.634) / n;
  const stars = range(0, n - 1).map((i) => {
    const z = k + 8 * i, t = 1 - i * interval;
    const d = p.chain ? a + i * m.TURN + 0.17 * b.signed(p, z)
      : a + (i % 2 === 1 ? 1 : -1) * ((p.erect ? 0.89 : 0.64) + 0.204 * b.signed(p, z));
    const at = path(t), end = add(at, m.radial(d, p.tiny ? 0.062 : p.chain ? 0.134 : 0.088, p.tiny ? -0.011 : 0.016));
    return { root: at, end, parts: flora.star(p, z + 2, end, d, p.w * (p.f === 'sesquipedale' ? 0.84 : 1.0) * (1 + 0.072 * b.signed(p, z + 1)), spur) };
  });
  const tip = stars[0];
  const shoot = stalk.terminal(p, path, 1 - min(0.26, interval), tip.end, tip.parts[0].face,
    (t) => 0.014 - 0.008 * t, 0.008, p.base, { rows: p.chain || p.erect || p.spread < 0.9 ? 15 : 12, steps: p.chain ? 16 : 9, minRows: 7 });
  return [shoot, ...tip.parts, ...stars.slice(1).flatMap((q) =>
    [stalk.lateral(p, q.root, q.end, q.parts[0].face, 0.006, 0.008, p.base, { rows: p.tiny ? 9 : 4 }), ...q.parts])];
}
function madagascar(p) {
  const n = p.fan ? 7 : p.chain ? 6 : p.erect ? 15 : 11;
  const top = mul(m.UP, p.chain ? 0.101 : p.fan || p.low ? 0.22 : 0.556);
  const leaves = range(0, n - 1).map((i) => {
    const q = i / n, at = mul(top, 0.126 + 0.874 * q), k = 1 + i * 4;
    const angle = p.phase + (i % 2) * Math.PI + 0.265 * b.signed(p, k) + 0.24 * Math.sin(i * 0.7) + (p.erect || p.f === 'articulata' ? 1.09 : 0.0);
    const size = (p.chain ? 0.381 : p.fan ? 0.424 : 0.562) * (1 - 0.48 * q * q + 0.11 * b.signed(p, k + 1));
    // Start the short pendant blades inside the outer half of the crown.
    return b.blade(p, k + 3, p.chain ? add(at, m.radial(angle, 0.016)) : at, angle, size, size * (q * (p.fan ? 1.67 : 1.14) - (p.chain ? 0.276 : 0.235)),
      size * (p.chain ? 0.302 : p.fan ? 0.231 : 0.142), p.base, {
        flare: p.fan ? -0.448 : p.chain ? 0.43 : 0.107, arch: size * (p.fan ? 0.36 : 0.244),
        fold: 0.39, twist: 0.266 * b.signed(p, k + 2), power: p.fan ? 0.759 : 0.326, flutter: true,
        rows: 14, minRows: 9, minCols: 5,
      });
  });
  const spikes = !p.flowering ? 0 : p.tiny ? 2 : p.chain || p.erect ? 2 : 1;
  return [b.stem(p, m.ZERO, top, 0.031, 0.023, p.base, { support: true }), ...leaves,
    ...range(0, 4).map((i) => {
      const a = p.phase + m.TURN * i;
      return b.sweep(p, (t) => m.radial(a + 0.27 * Math.sin(6 * t), 0.24 * t, (p.chain ? 0.008 : 0.046) * (1 - t) - 0.069 * t * t),
        (t) => 0.012 - 0.008 * t, m.linear('#b2b698'), { rows: 11, cols: 5, support: true, fine: i % 2 === 0 });
    }),
    ...(spikes === 0 ? [] : range(0, spikes - 1).flatMap((j) => raceme(p, 1 + 4 * n + 8 * p.n * j, top, j, p.n)))];
}
function level(p, k, path, d, i, n) {
  const start = p.moth || p.cane || p.dancing ? 0.39 : 0.61;
  const t = start + (0.98 - start) * i / (n - 1), node = path(t);
  const facing = d + (i % 2 === 1 ? 1 : -1) * (0.93 + 0.29 * b.signed(p, k));
  const size = p.dancing ? 0.209 * (1 - 0.54 * t) : p.w * 0.72;
  const end = add(add(node, mul(m.radial(facing), size)), mul(m.UP, 0.44 * size));
  const head = i === n - 1 ? flora.bud(p, end, facing)
    : p.dancing ? range(0, 2).flatMap((j) => {
      const root = b.mix(node, end, 0.33 + j * 0.33);
      const a = facing + (j % 2 === 1 ? 1.14 : -1.14);
      const pt = add(add(root, mul(m.radial(a), 0.041)), mul(m.UP, 0.024));
      const parts = flora.bloom(p, k + 1 + j * 14, pt, a, p.w * 0.72);
      return [j < 2 ? stalk.lateral(p, root, pt, parts[0].face, 0.0025, 0.001, p.base, { rows: 7, cols: 5 })
        : stalk.terminal(p, (u) => b.mix(node, end, u), 0.66, pt, parts[0].face,
          (u) => 0.004 - 0.0017 * u, 0.001, p.base, { rows: 2, steps: 9, cols: 5 }), ...parts];
    })
    : flora.bloom(p, k + 1, end, facing, p.w * (1 - 0.23 * t));
  if (i === n - 1) return [stalk.terminal(p, path, t - min(0.19, (0.98 - start) / (n - 1)), end, m.radial(facing, 0.8, 0.6),
    (u) => 0.0094 * (1 - 0.75 * u), 0.0023, mul(p.base, 0.69), { rows: 14, minRows: 6 }), ...head];
  if (p.dancing) return head;
  return [stalk.lateral(p, node, end, head[0].face, 0.004, 0.0023, p.base), ...head];
}
function spike(p, k, tip, a, j, n, stride) {
  const d = a + Math.PI * j + 0.31 * b.signed(p, k);
  const reach = (p.moth ? 0.624 : p.dancing ? 0.31 : p.cane ? 0.35 : 0.376) * (0.93 + 0.19 * b.signed(p, k + 1));
  const rise = (p.moth ? 0.79 : p.dancing ? 0.86 : p.cane ? 0.38 : 0.49) * (0.94 + 0.16 * b.signed(p, k + 2));
  const path = (t) => add(add(tip, mul(m.radial(d), reach * t ** (p.moth ? 2.58 : 1.66))),
    mul(m.UP, rise * t * (1 + (p.moth ? 0.64 : 0.19) * (1 - t))));
  return range(0, n - 1).flatMap((i) => level(p, k + 3 + stride * i, path, d, i, n));
}
function cluster(p, acc, i, count) {
  const k = acc.k, a = p.phase + i * m.TURN, r = 0.148 * Math.sqrt(i / count);
  const foot = m.radial(a, r);
  const h = p.moth ? 0.078 : p.cane ? 0.38 + 0.29 * b.draw(p, k) : p.dancing ? 0.145 : 0.325 + 0.079 * b.draw(p, k);
  const tip = m.radial(a, r + h * 0.32, h);
  const base = p.cane
    ? [b.sweep(p, (t) => b.mix(foot, tip, t), (t) => 0.022 * (0.75 + 0.39 * Math.sin(Math.PI * t) + 0.131 * Math.cos(16 * Math.PI * t)),
      b.varied(p, k + 1, p.base), { rows: 32, cols: 8, support: true, minRows: 8 })]
    : p.moth ? []
    : [b.bead(p, b.mix(foot, tip, 0.5), h * (p.dancing ? 0.233 : 0.132), h * 0.55, p.base, { axis: m.unit(sub(tip, foot)), shape: (z) => 1 - 0.32 * z })];
  const start = k + (p.cane ? 2 : p.moth || p.dancing ? 0 : 1);
  const single = ['purpurata', 'coccinea'].includes(p.f);
  const n = single ? 1 : p.moth ? 7 : p.cane ? 6 : p.dancing ? 4 : 2;
  const leaves = range(0, n - 1).map((j) => {
    const z = start + j * 4, d = a + j * Math.PI + 0.237 * b.signed(p, z);
    const size = (p.moth ? 0.362 : p.cane ? 0.224 : p.dancing ? 0.49 : 0.349) * (0.82 + 0.31 * b.draw(p, z + 1));
    const at = b.mix(foot, tip, p.cane ? 0.31 + j * 0.125 : p.moth ? 0.02 + j * 0.16 : 0.91);
    return b.blade(p, z + 3, at, d, size, size * (p.moth ? 0.13 * j - 0.19 : p.cane ? 0.32 : p.dancing ? 0.92 : 0.66),
      size * (p.moth ? 0.31 : p.cane ? 0.151 : p.dancing ? 0.082 : 0.21), p.base, {
        arch: size * 0.28, fold: 0.32, flare: 0.36, twist: 0.38 * b.signed(p, z + 2), power: p.moth ? 0.48 : 0.67,
        flutter: or(p.mount, single), paint: (t, x, c) => mul(c, 1 + 0.076 * Math.cos(18 * x) + 0.051 * Math.sin(11 * t)),
        rows: p.close ? 16 : 10,
      });
  });
  const roots = range(0, p.moth ? 7 : 2).map((j) => {
    const d = a + j * m.TURN;
    return b.sweep(p, (t) => add(add(foot, mul(m.radial(d + Math.sin(t * 7 + i) * 0.24), t * 0.236)), mul(m.UP, 0.046 * t * Math.sin(t * Math.PI) - 0.049 * t * t)),
      (t) => 0.012 * (1 - 0.87 * t), m.linear('#98ad89'), { rows: 10, cols: 5, support: true, minRows: 4, fine: j % 2 === 1 });
  });
  const shoots = !p.flowering ? 0 : p.moth ? p.n : i < (p.dancing ? 2 : 3) ? 1 : 0;
  const levels = p.f === 'coccinea' ? 2 : p.moth ? 7 : p.dancing ? 7 : p.cane ? 5 : 3;
  const stride = p.dancing ? 43 : 15;
  const step = 4 + (levels - 1) * stride, first = start + 4 * n;
  const spikes = shoots === 0 ? [] : range(0, shoots - 1).flatMap((j) => spike(p, first + j * step, tip, a, j, levels, stride));
  return { k: first + shoots * step, parts: [...acc.parts, [...base, ...leaves, ...roots, ...spikes]] };
}
export function grow(settings) {
  const f = settings.m.form;
  const p = { ...settings, f, n: settings.m.count, w: settings.m.width, moth: f === 'moth', cane: f === 'cooktown', dancing: f === 'oncidium',
    tiny: f === 'citrata', chain: ['citrata', 'fastuosa', 'articulata'].includes(f), fan: f === 'leonis', erect: f === 'eburneum', low: f === 'magdalenae' };
  if (['moth', 'cooktown', 'oncidium', 'cattleya', 'purpurata', 'coccinea'].includes(f)) {
    const count = p.moth ? 1 : p.n;
    const batch = range(0, count - 1).reduce((acc, i) => cluster(p, acc, i, count), { k: 1, parts: [] });
    return batch.parts.flat();
  }
  return madagascar(p);
}
