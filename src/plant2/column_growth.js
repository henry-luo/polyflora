// Port of plant2/column_growth.ls. Seeded axis hierarchy for candelabra,
// basal clusters and jointed columns. Flora supplies the surface emitter
// and reproductive organs at each axis.
import * as axes from './clonal_growth.js';
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as flowers from '../flora/brush_bloom.js';
import { add, mul, range } from '../lambda/core.js';

function stem(p, main, k, i, column) {
  const a = p.f === 'saguaro' ? axes.offset(p.seed, i + 1, p.n + 1, p.n, p.phase, 1.0) : p.phase + i * m.TURN;
  const w = p.w, u = i / p.n;
  if (p.lava) {
    const reach = 0.08 + 0.66 * Math.sqrt(u) + 0.07 * b.signed(p, k + 31);
    const rise = (1 - 0.46 * u) * (0.704 + 0.276 * b.signed(p, k));
    return column(p, k + 2, (t) => m.radial(a, reach * (0.53 + 0.47 * t) + 0.032 * Math.sin(Math.PI * t), rise * t ** 1.096),
      w * (1 + 0.169 * b.signed(p, k + 1)), 10, i % 3 === 0);
  } else if (p.jointed || p.brazil) {
    const t = p.jointed ? 0.306 + 0.35 * u + 0.04 * b.signed(p, k + 21) : p.f === 'mandacaru' ? 0.24 + 0.38 * u : 0.057 + 0.237 * u;
    const reach = p.jointed ? 0.208 + 0.107 * b.draw(p, k + 13) : (p.blue ? 0.203 : 0.268) * (0.72 + 0.42 * b.draw(p, k));
    const h = (0.98 - t) * (p.jointed ? 0.51 + 0.435 * b.draw(p, k) : 0.53 + 0.45 * b.draw(p, k + 1));
    const base = main(t);
    const arm = (s) => add(base, m.radial(a, reach * (1 - (1 - s) ** (p.jointed ? 2.13 : p.blue ? 4.4 : 4.0)), p.jointed ? h * s : h * s ** (p.blue ? 1.22 : 1.46)));
    const first = column(p, k + (p.jointed ? 1 : 2), arm, w * (p.jointed ? 0.644 : p.blue ? 0.92 : 0.74), p.jointed ? 12 : 13, false);
    let second;
    if (i % 2 === 0 && (p.jointed || p.blue)) {
      const joint = arm(p.jointed ? 0.484 : 0.48);
      second = column(p, first.k, (s) => add(joint, m.radial(a + (p.jointed ? 1.19 : 0.96), (p.jointed ? 0.099 : 0.13) * (1 - (1 - s) ** 3), h * s * (p.jointed ? 0.446 : 0.42))),
        w * (p.jointed ? 0.514 : 0.75), 8, false);
    } else second = { k: first.k, parts: [] };
    let head;
    if (p.blue && i % 3 === 0) {
      const axis = m.radial(a, 0.98, 0.199), foot = add(arm(0.82), mul(axis, w * 0.64));
      const bloom = flowers.bloom(p, second.k, add(foot, mul(axis, w * 0.42)), w * 0.69, m.linear('#fff2bf'), 10, 1, 0.84, { axis, small: true });
      head = { k: bloom.k, parts: [...b.tagged([b.bead(p, add(foot, mul(axis, w * 0.18)), w * 0.37, w * 0.43, m.linear('#996569'), { axis })], 'flower', null, 'bud'), ...bloom.parts] };
    } else if (p.jointed && i % 2 === 0) {
      const pt = add(arm(0.814), m.radial(a, w * 0.585));
      const fruit = b.bead(p, pt, w * 0.263, w * 0.443, p.accent);
      head = { k: second.k, parts: b.tagged([fruit], 'fruit', 'flower', p.f) };
    } else if (p.f === 'mandacaru' && i % 3 === 0) {
      const axis = m.radial(a, 0.8, 0.6), foot = add(arm(0.821), mul(axis, w * 0.39)), tip = add(foot, mul(axis, w * 1.31));
      const bloom = flowers.bloom(p, second.k, tip, w * 0.85, p.accent, 12, 2, 0.768, { axis });
      head = { k: bloom.k, parts: !p.flowering ? [] : [b.sweep(p, (t) => b.mix(foot, tip, t), (t) => w * (0.118 + 0.219 * t ** 3), p.base, { rows: 8, cols: 7 }), ...bloom.parts] };
    } else head = { k: second.k, parts: [] };
    return { k: head.k, parts: [...first.parts, ...second.parts, ...head.parts] };
  } else if (p.f === 'saguaro') {
    const h = 0.21 + u * 0.51 + 0.046 * b.signed(p, k);
    const span = 0.162 + 0.112 * b.draw(p, k + 1);
    const length = (0.87 - h) * (0.69 + 0.35 * b.draw(p, k + 2));
    return column(p, k + 4, (t) => add(main(h), m.radial(a, span * (1 - (1 - t) ** 4) + 0.018 * Math.sin(5 * t) + 0.034 * t, length * t ** 1.8)),
      w * (0.57 + 0.23 * b.draw(p, k + 3)), 12, false);
  }
  const r = Math.sqrt(u);
  const h = i === 0 ? 1.0 : 0.99 - r * 0.24 + b.signed(p, k) * 0.188;
  const z = i === 0 ? k : k + 1;
  return column(p, z + 1, (t) => m.radial(a, r * (w * Math.sqrt(p.n) * 0.91 + t * (p.f === 'pipe' ? 0.275 : 0.128)) + 0.026 * t * t, h * t),
    w * (1 + 0.17 * b.signed(p, z)), p.f === 'wool' ? 17 : 10, i === 0);
}
export function columns(p, column) {
  const main = (t) => (p.jointed ? m.radial(p.phase, 0.024 * Math.sin(4 * t), t) : p.brazil ? [0.018 * Math.sin(4 * t), t, 0.0] : [0.013 * Math.sin(5 * t), t, 0.0]);
  const start = p.jointed || p.brazil || p.f === 'saguaro' ? column(p, 1, main, p.w, p.jointed ? 19 : p.brazil ? 22 : 28, true) : { k: 1, parts: [] };
  let acc = start;
  for (const i of range(0, p.n - 1)) {
    const next = stem(p, main, acc.k, i, column);
    acc = { k: next.k, parts: [...acc.parts, ...next.parts] };
  }
  return acc.parts;
}
