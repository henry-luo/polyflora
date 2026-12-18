// Port of home_flora/orchid.ls: bilateral flowers in nature/epiphytes.js
// and madagascar-flowers.js. The local side and vertical span the face of
// each flower. Its column grows toward the viewer along the flower axis.
import * as b from '../botany/brush.js';
import * as m from '../botany/mesh.js';
import * as v from '../lambda/scene/camera.js';
import { add, sub, mul, min, max } from '../lambda/core.js';

const clamp = (x) => min(1.0, max(0.0, x));
function tagged(p, parts, axis) {
  const result = b.tagged(parts, 'flower', null, p.f);
  return [{ ...result[0], face: axis }, ...result.slice(1)];
}
export const bud = (p, end, a) =>
  b.tagged([b.bead(p, end, p.w * 0.14, p.w * 0.223, b.mix(p.base, p.accent, 0.42),
    { axis: m.radial(a, 0.8, 0.6), shape: (t, d) => 1 + 0.083 * Math.cos(3 * d) })], 'flower', null, p.f);
export function bloom(p, k, at, angle, radius) {
  const corsage = ['cattleya', 'purpurata'].includes(p.f);
  const r = radius * (1 + 0.096 * b.signed(p, k)) * p.bloomScale;
  const axis = m.unit(m.radial(angle, 1.0, 0.115 + 0.17 * b.signed(p, k + 1)));
  const right = m.radial(angle + Math.PI / 2), top = m.unit(v.cross(right, axis));
  const lip = m.linear(p.f === 'coccinea' ? '#fb641c' : p.f === 'purpurata' ? '#98215d'
    : p.moth ? '#fff3d3' : p.dancing ? '#ffdb28' : p.cane ? '#941057' : '#bc107e');
  const throat = m.linear(p.dancing ? '#a53f19' : '#f9b638');
  const spread = p.moth ? 1.32 : p.dancing ? 1.47 : 1.18;
  const colour = m.linear('#762526');
  const cream = m.linear('#fff7de');
  const parts = [0.0, -2.29, 2.29, -spread, spread].map((a, j) => {
    const sepal = j < 3;
    const d = add(mul(top, Math.cos(a)), mul(right, Math.sin(a)));
    const size = r * (p.dancing ? 0.63 : sepal ? 0.89 : 1.0) * p.opening;
    const w = size * (sepal ? (p.moth ? 0.42 : p.dancing ? 0.28 : 0.223)
      : p.moth ? 0.655 : corsage ? 0.53 : p.cane ? 0.47 : 0.39);
    return b.blade(p, k + 3 + 2 * j, add(at, mul(axis, j * 0.012 * r)), d, size, (0.14 + 0.39 * (1 - p.opening)) * r, w,
      sepal ? mul(p.accent, 0.84) : p.accent, {
        axis, tile: 2, arch: 0.066 * r, flare: p.moth ? 0.39 : 0.51,
        fold: 0.21, power: 0.65, ripple: corsage ? 0.139 : p.dancing ? 0.094 : 0.046,
        twist: b.signed(p, k + 2 + 2 * j) * 0.19, rows: !p.close || p.dancing ? 8 : 16, cols: !p.close || p.dancing ? 6 : 12,
        minRows: p.dancing ? 2 : 3, minCols: 2,
        edge: (t, x) => (corsage && !sepal ? 1 + 0.052 * Math.sin(36 * t + 4 * x) : 1.0),
        paint: (t, x, c) => {
          const vein = Math.cos(23 * x + 1.24 * Math.sin(7 * t));
          const face = mul(c, 1 - 0.22 * (1 - t) ** 2 + 0.062 * vein);
          const spot = Math.sin(t * 16 + x * 4) * Math.cos(x * 12 - t * 6);
          if (p.dancing) return b.mix(face, colour, clamp(1.22 - 0.93 * t + 0.86 * spot));
          if (p.cane) return b.mix(face, cream, 0.35 * (1 - t) ** 3);
          return face;
        },
      });
  });
  // A U-shaped throat rolls out into a flared lip. The two lobes
  // and their notched edge remain connected in every distance mesh.
  const labellum = b.patch(p.dancing ? 8 : 15, p.dancing ? 8 : 16, 2, (u, t) => {
    const x = u * 2 - 1, edge = Math.abs(x), fan = t * t * (3 - 2 * t);
    const skirt = p.dancing ? 0.78 : corsage ? 0.43 : p.moth ? 0.17 : 0.28;
    const spread = (p.dancing ? 0.078 : 0.144) + fan * skirt;
    const width = spread * (1 - 0.53 * t ** 9) * (0.48 + 0.52 * clamp(4 * t));
    const ripple = Math.sin(x * 18 + 6 * t) * (corsage ? 0.067 : 0.024) * fan;
    const tip = (p.dancing ? 1.13 : corsage ? 0.86 : 0.52) * p.opening;
    const drop = tip * (0.23 * t + 0.77 * t * t) * (1 - 0.23 * edge ** 3 - (p.dancing || p.moth ? 0.19 : 0.05) * (1 - edge) ** 4 + ripple);
    const floor = drop - (p.dancing ? 0.055 : 0.232) * x * x * Math.sin(t * Math.PI);
    const depth = 0.06 + 0.55 * Math.sin(t * 1.93) + ripple * edge + 0.1 * x * x * t;
    const vein = Math.cos(24 * x + 2 * Math.sin(t * 6));
    const trim = corsage ? 0.68 * max(t, edge) ** 10 : 0.0;
    const tone = b.mix(b.mix(lip, cream, trim), throat, clamp(1.67 - 1.97 * t - edge + 0.24 * vein));
    const tint = p.moth && t < 0.7 && Math.sin(t * 26 + x * 4) * Math.cos(x * 14 - t * 6) > 0.48 ? colour : tone;
    return [add(at, mul(sub(add(mul(axis, depth), mul(right, x * width)), mul(top, floor)), r)), mul(tint, 0.76 + 0.21 * t + 0.044 * vein)];
  }, { minRows: 3, minCols: p.dancing ? 2 : 4 });
  // Lateral lobes curve around the column. The labellum stays open below it.
  const wings = p.dancing ? [] : [-1, 1].map((side) =>
    b.blade(p, k + 17 + side, sub(at, mul(top, 0.08 * r)), mul(side, right), 0.21 * r, 0.39 * r, 0.16 * r,
      p.moth ? throat : lip, { axis, tile: 2, arch: 0.014 * r, fold: 0.68, twist: side * 0.83,
        rows: 9, cols: 6, closeOnly: true, paint: (t, x, c) => b.mix(c, cream, t * t * 0.62) }));
  return tagged(p, [...parts, labellum, ...wings, b.bead(p, add(at, mul(axis, r * 0.146)), r * 0.095, r * 0.177, p.moth ? cream : throat,
    { axis, rows: 6, cols: 8, fine: true, closeOnly: p.dancing }),
  b.bead(p, add(at, mul(axis, r * 0.309)), r * 0.066, r * 0.064, cream, { axis, rows: 4, cols: 6, closeOnly: true })], axis);
}

export function star(p, k, at, a, radius, spur) {
  const r = radius * p.bloomScale * p.opening;
  const warm = p.f === 'viguieri', ivory = m.linear('#fffbea'), pollen = m.linear('#f6b82e');
  const axis = m.unit(m.radial(a, 1.0, p.tiny ? -0.23 : 0.171));
  const side = m.radial(a + Math.PI / 2), vertical = v.cross(side, axis);
  const parts = [0.0, -2.39, 2.39, -1.24, 1.24, Math.PI].map((d, i) => {
    const lip = i === 5, angle = d + (p.erect ? Math.PI : 0.0);
    const dir = add(mul(vertical, Math.cos(angle)), mul(side, Math.sin(angle)));
    const w = lip ? (p.tiny ? 0.35 : p.erect ? 0.48 : warm ? 0.42 : 0.375) : warm ? 0.077 : p.tiny ? 0.304 : p.chain ? 0.196
      : p.low && i >= 3 ? 0.418 : p.erect ? 0.108 : p.fan ? 0.209 : 0.157;
    const span = lip && (p.erect || warm) ? 0.854 : i > 2 ? 0.79 : 1.0;
    return b.blade(p, k + i, at, dir, r * span, r * (lip ? 0.483 : i > 2 ? 0.124 : -0.121), r * w, lip ? ivory : p.accent, {
      axis, power: lip && warm ? 1.15 : lip || p.tiny ? 0.57 : 0.87, flare: lip && warm ? -0.79 : lip ? 0.71 : p.tiny ? 0.37 : -0.31,
      arch: r * (lip ? -0.13 : 0.11), fold: lip ? 0.39 : 0.157, twist: lip ? 0.0 : 0.191 * Math.sin(angle),
      tile: 2, flutter: true, rows: p.tiny ? 7 : p.erect ? 11 : 13, cols: p.tiny ? 4 : p.erect ? 7 : 8,
      minRows: p.tiny ? 2 : 3, minCols: lip ? 2 : 1,
      edge: (t, x) => (lip ? 1 + 0.091 * Math.sin(17 * t + x) : 1.0),
      paint: (t, x, c) => (lip ? b.mix(c, warm || p.erect ? p.accent : pollen, 0.52 * (1 - t) ** 4) : mul(c, 1.0 + 0.08 * Math.cos(x * 16 + t * 2))),
    });
  });
  const path = (t) => sub(add(sub(at, mul(axis, r * 0.521 * Math.sin(Math.PI * t))), mul(side, spur * 0.17 * Math.sin(5.92 * t))), mul(m.UP, spur * t ** 1.28));
  return tagged(p, [...parts, b.bead(p, add(at, mul(axis, 0.143 * r)), 0.107 * r, 0.179 * r, p.chain ? b.mix(ivory, pollen, 0.54) : ivory,
    { axis, rows: 6, cols: 8, closeOnly: p.tiny, fine: true }),
  { ...b.sweep(p, path, (t) => r * (0.063 - 0.041 * t), b.mix(p.accent, ivory, 0.61),
    { rows: p.tiny ? 6 : 17, cols: 5, minRows: p.tiny ? 2 : 6, tile: 2, fine: p.tiny, closeOnly: p.tiny }), spur: true }], axis);
}
