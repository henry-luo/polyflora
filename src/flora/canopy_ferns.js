// Port of home_flora/canopy_ferns.ls: strap leaves in a funnel or lobed
// fronds on arching stipes.
import * as m from '../botany/mesh.js';
import * as b from '../botany/brush.js';
import { mul, or, range } from '../lambda/core.js';

export const FORMS = ['nidus', 'phlebodium', 'microsorum', 'serratum'];
function frond(p, i) {
  const k = 7 * i, a = p.phase + i * m.TURN + 0.19 * b.signed(p, k + 1);
  const f = p.m.form, blue = f === 'phlebodium', paw = f === 'microsorum';
  const lobed = blue || paw, age = i / p.m.count;
  const angle = (blue ? -0.06 : paw ? -0.21 : 0.12) + age * (lobed ? 1.74 : 1.28) + 0.13 * b.signed(p, k + 2);
  const span = (0.98 + 0.19 * b.signed(p, k + 3)) * (1 - 0.49 * age ** 3);
  const width = p.m.width * (blue ? 1.17 : 1.0) * or(p.frondWidth, 1.0) * (1 + 0.16 * b.signed(p, k + 4));
  const bend = 0.16 + 0.31 * b.signed(p, k + 5);
  const axis = (t) => m.radial(a + bend * t, Math.cos(angle) * span * t, span * t * (Math.sin(angle) + (1 - t) * (0.93 - 0.62 * age)));
  const root = blue ? 0.25 : paw ? 0.19 : 0.026;
  const pairs = blue ? 7 : 2 + i % 3;
  const leaf = b.mix(p.base, p.accent, age ** 5 * 0.49);
  const rib = f === 'nidus' ? m.linear('#412b27') : p.accent;
  const blade = b.blade(p, k, axis(root), a, span, 0.0, width, leaf, {
    mid: (t) => axis(root + t * (1 - root)), flutter: true, rows: lobed ? pairs * 8 : 38,
    minRows: lobed ? pairs * 4 : 9, cols: 10, minCols: 3,
    fold: 0.24, ripple: lobed ? 0.13 : 0.24, twist: 0.45 * b.signed(p, k + 6),
    power: lobed ? 0.56 : 0.41, flare: f === 'nidus' ? 0.28 : -0.15,
    edge: (t, x) => (lobed ? 1 - (blue ? 0.86 : 0.68) * Math.abs(x) *
      (0.5 + 0.5 * Math.cos(b.TAU * pairs * t + 0.86 * x + 0.35 * Math.sin(16 * t + i))) ** 2 : 1 + 0.036 * Math.sin(65 * t + 3 * x)),
    paint: (t, x, c) => (Math.abs(x) < 0.05 ? b.mix(c, rib, 0.58)
      : mul(c, 1 + 0.115 * Math.cos(t * 100 - 5 * Math.abs(x)) + 0.09 * Math.sin(12 * t + x))),
  });
  const stem = b.sweep(p, axis, (t) => 0.007 * (1 - 0.89 * t), rib, { rows: 21, cols: 5, minRows: 7, fine: !lobed });
  return [{ ...blade, carry: 1, stipe: true }, stem];
}
export function grow(p) {
  const count = p.variant === 'lush' ? Math.trunc(p.m.count * 1.25) : p.variant === 'sparse' ? Math.trunc(p.m.count * 0.72) : p.m.count;
  const q = { ...p, m: { ...p.m, count }, base: p.variant === 'dry' ? b.mix(p.base, m.linear('#b59852'), 0.52) : p.base };
  return [...range(0, count - 1).flatMap((i) => frond(q, i)), b.bead(q, m.ZERO, 0.065, 0.044, m.linear('#6d502e'))];
}
