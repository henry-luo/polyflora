// Port of home_flora/bromeliads.ls: tank bromeliads. The central well is
// enclosed by overlapping leaf sheaths. Each bract and its flowers share
// an insertion on the rachis.
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as bloom from './brush_bloom.js';
import { add, mul, min, max, range } from '../lambda/core.js';

const amber = m.linear('#ffd149');
const ivory = m.linear('#fff7da');
const violet = m.linear('#7952cd');
const silver = m.linear('#cad5c8');
function paint(p, t, x, c) {
  const edge = Math.abs(x);
  const band = 0.5 + 0.5 * Math.cos(t * (p.zebra ? 55 : 79) + 0.68 * Math.sin(x * 5 + t * 15) + 0.59 * Math.sin(t * 27));
  const dust = (0.84 + 0.13 * Math.cos(x * 34 + t * 71)) * (p.zebra ? 0.18 * band ** 2.1 : 0.13 * band ** 1.6);
  const stripe = p.banded ? b.mix(c, silver, dust + (p.zebra ? 0.31 : 0.12)) : c;
  const blush = p.well && p.flowering ? min(1.0, max(0.0, 2.8 * p.age - 0.41 - t * (p.f === 'sanguinea' ? 0.76 : 1.14))) : 0.0;
  return mul(b.mix(stripe, p.accent, blush), 0.98 + 0.06 * Math.cos(x * 27 + 2 * t) - 0.07 * edge ** 4);
}
function leaf(p, i) {
  const k = 4 * i, t = i / p.n, d = p.phase + i * m.TURN + 0.11 * b.signed(p, k + 1);
  const lift = p.zebra ? 0.71 : p.well ? -0.19 : p.f === 'vase' ? 0.21 : 0.02;
  const angle = lift + (1.48 - lift) * t + 0.13 * b.signed(p, k + 2);
  const span = (p.well ? 0.8 - 0.59 * t : p.zebra ? 0.89 - 0.29 * t : 0.77 - 0.39 * t) * (1 + 0.11 * b.signed(p, k + 3));
  const h = span * Math.sin(angle), r = span * Math.cos(angle);
  const path = (s) => m.radial(d + 0.085 * Math.sin(s * 3 + i), 0.032 + r * s ** 1.48,
    h * s + (p.zebra ? 0.138 : 0.197) * Math.sin(s * Math.PI) * (1 - 0.78 * t));
  const w = p.w * (p.zebra ? 1.62 : p.banded ? 1.22 : 1.08) * (1 - 0.34 * t);
  const q = { ...p, age: t };
  const purple = p.f === 'carolinae', flat = p.f === 'carinata';
  return b.blade(p, k, path(0.0), d, r, h, w, p.base, {
    mid: path, rows: p.banded ? 42 : 19, cols: 8,
    minRows: p.banded ? 10 : purple && t <= 0.2 ? 5 : purple || flat ? 4 : 6,
    minCols: (purple && t > 0.2) || (flat && t > 0.56) ? 2 : 3,
    flutter: true, fold: 0.49, twist: 0.34 * b.signed(p, k + 2), power: p.banded || p.well ? 0.28 : 0.48,
    flare: -0.32, ripple: 0.05, edge: (s, x) => 1 + 0.02 * Math.sin(93 * s + x * 3),
    paint: (s, x, c) => paint(q, s, x, c),
  });
}
function floret(p, k, at, d, c) {
  const axis = m.unit(m.radial(d, 0.32, 1.0));
  const tip = add(at, mul(mul(axis, 0.034), p.bloomScale));
  return [b.stem(p, at, tip, 0.011, 0.008, c, { cols: 5, tile: 2 }),
    ...bloom.bloom(p, k, tip, 0.021 * p.bloomScale * p.opening, c, 3, 1, 0.49, { axis, small: true }).parts];
}
function tank(p) {
  const path = (t) => mul(mul(m.UP, t), 0.236);
  const purple = p.f === 'carolinae';
  // The tiny yellow centres in the recessed violet cluster are visible
  // only close up. Keep three complete corollas and their stalks at L2.
  const head = range(0, 9).flatMap((i) => {
    const d = p.phase + i * m.TURN, at = add(path(1.0), m.radial(d, 0.051 * Math.sqrt(i / 10)));
    const parts = floret(p, 200 + i * 15, at, d, purple ? violet : amber);
    return parts.map((q, j) => (!purple ? q
      : { ...q, flags: q.flags + (j === parts.length - 1 ? b.CLOSE_ONLY : i % 3 === 1 ? 0 : 4096) }));
  });
  const base = b.bead(p, path(0.94), 0.064, 0.027, p.accent);
  const cluster = b.tagged([base, ...head], 'flower', null, p.f);
  return [b.sweep(p, path, 0.031, p.base, { support: true }), { ...cluster[0], face: [0.02, 1.0, 0.05] }, ...cluster.slice(1)];
}
function branch(p, path, i) {
  const t = i / 10, d = p.phase + i * m.TURN, at = path(0.48 + t * 0.46);
  const reach = 0.24 * (1 - 0.82 * t ** 1.5) * p.bloomScale * p.opening;
  const axis = (s) => add(at, m.radial(d, reach * s, 0.094 * s + 0.043 * s * s));
  const bract = b.blade(p, 200 + i, at, d, 0.139 * (1 - t), -0.302 * (1 - t) + 0.056, 0.049, p.accent,
    { arch: 0.052, fold: 0.73, twist: 0.51, flare: -0.44, power: 0.62, tile: 2,
      paint: (s, x, c) => b.mix(c, amber, 0.13 * (1 - s) ** 3) });
  const buds = range(0, 7).map((j) => {
    const a = d + 1.3 * (j % 2 === 0 ? -1 : 1), root = axis(0.13 + j * 0.119);
    const dir = m.unit(add(m.radial(a, 0.47, 0.92), m.radial(d, 0.47)));
    return b.bead(p, add(root, mul(dir, 0.035)), 0.018, 0.049, p.accent, { axis: dir, rows: 6, cols: 6, minCols: 3, tile: 2,
      shape: (z) => 1 - 0.41 * z, paint: (s, a, c) => b.mix(c, amber, min(1.0, s ** 2 * 2.4)) });
  });
  return [bract, b.sweep(p, axis, 0.009, p.accent, { rows: 6, cols: 5 }), ...buds];
}
function spike(p) {
  const flat = p.f === 'carinata', cone = p.f === 'conifera', vase = p.f === 'vase', star = p.f === 'bromeliad';
  const height = p.zebra ? 1.23 : star ? 0.487 : vase ? 0.578 : cone ? 0.765 : 0.93;
  const path = (t) => m.radial(p.phase, 0.052 * t * t, height * t);
  const n = flat ? 19 : vase ? 45 : star ? 21 : cone ? 74 : 41;
  const head = p.zebra ? range(0, 9).flatMap((i) => b.tagged(branch(p, path, i), 'flower', null, p.f))
    : range(0, n - 1).flatMap((i) => {
      const t = i / n, d = p.phase + i * (flat ? Math.PI : m.TURN);
      const at = path(1 - (1 - t) * (flat ? 0.49 : star || vase ? 0.17 : cone ? 0.31 : 0.4));
      const r = p.bloomScale * (flat ? 0.163 : cone ? 0.106 : star ? 0.274 : vase ? 0.212 : 0.051) *
        (1 - (vase || star ? 0.89 * t : 0.72 * t ** 3)) * p.opening;
      const h = (flat ? 0.087 : star ? 0.039 + 0.084 * t : vase ? 0.119 : 0.092) * p.bloomScale;
      const w = flat ? 0.064 : star ? 0.081 : vase ? 0.046 : cone ? 0.034 : 0.023;
      const col = p.f === 'monostachia' && t < 0.59 ? b.mix(p.base, ivory, 0.32) : p.accent;
      const tip = add(at, m.radial(d, r * 0.52, h * 0.54 + 0.03));
      return [b.blade(p, 211 + i, at, d, r, h, w * (1 - 0.32 * t), col, {
        tile: 2, rows: 10, cols: 6, minCols: flat ? 3 : 2, fold: 0.63, arch: cone || flat ? -0.017 : 0.032,
        power: star ? 0.83 : 0.61, twist: flat ? 1.22 : 0.17, flare: -0.26,
        paint: (s, x, c) => (flat || cone ? b.mix(c, amber, min(1.0, (s ** 3) * (0.82 + t * 0.48)))
          : vase ? b.mix(c, ivory, 0.48 * s ** 3) : c),
      }),
      ...((vase || star) && i % 4 === 0 && t > 0.53 ? floret(p, 301 + i * 15, tip, d, vase ? violet : ivory)
        : p.f === 'monostachia' && t < 0.58 && i % 3 === 1 ? floret(p, 301 + i * 15, tip, d, ivory) : [])];
    });
  const sleeve = p.zebra || flat || cone ? p.accent : p.base;
  return [b.sweep(p, path, 0.016, sleeve, { support: true, rows: 14, minRows: 5, paint: (t, a, c) => b.mix(p.base, c, min(1.0, 2 * t)) }),
    ...(p.zebra ? head : b.tagged(head, 'flower', null, p.f))];
}
export function grow(settings) {
  const f = settings.m.form;
  const p = { ...settings, f, n: settings.m.count, w: settings.m.width, well: ['carolinae', 'sanguinea'].includes(f),
    banded: ['vase', 'chantinii'].includes(f), zebra: f === 'chantinii' };
  return [...range(0, p.n - 1).map((i) => leaf(p, i)), ...(!p.flowering ? [] : p.well ? tank(p) : spike(p))];
}
